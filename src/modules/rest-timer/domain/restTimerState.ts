import { z } from "zod";

/**
 * Maquina de estados del cronometro. TODO se deriva de una hora de fin ABSOLUTA (endAt, ms epoch):
 * no hay contadores acumulativos, asi que un setInterval estrangulado en segundo plano no desvia el tiempo.
 */

/** Si el descanso termino hace mas de esto cuando se detecta (app en segundo plano), no se hace sonar tarde. */
export const LATE_RING_WINDOW_MS = 30_000;
/** Un descanso terminado hace mas de esto se descarta al restaurar. */
export const STALE_AFTER_MS = 10 * 60_000;

export type IdleTimer = { status: "idle" };
export type RunningTimer = {
  status: "running";
  endAt: number;
  durationMs: number;
  /** Id del aviso push programado en el servidor (null si aun no se confirmo o fallo). */
  timerId: string | null;
  sessionId: string | null;
};
export type PausedTimer = {
  status: "paused";
  remainingMs: number;
  durationMs: number;
  sessionId: string | null;
};
export type FinishedTimer = {
  status: "finished";
  endedAt: number;
  durationMs: number;
  sessionId: string | null;
  /** true cuando la alarma ya sono (o se omitio por llegar tarde): nunca suena dos veces. */
  ringed: boolean;
};
export type TimerState = IdleTimer | RunningTimer | PausedTimer | FinishedTimer;

export const IDLE: IdleTimer = { status: "idle" };

export function startTimer(now: number, durationSeconds: number, sessionId: string | null): RunningTimer {
  const durationMs = durationSeconds * 1000;
  return { status: "running", endAt: now + durationMs, durationMs, timerId: null, sessionId };
}

export function remainingMs(state: TimerState, now: number): number {
  if (state.status === "running") return Math.max(0, state.endAt - now);
  if (state.status === "paused") return state.remainingMs;
  return 0;
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.status !== "running") return state;
  return { status: "paused", remainingMs: remainingMs(state, now), durationMs: state.durationMs, sessionId: state.sessionId };
}

export function resumeTimer(state: TimerState, now: number): TimerState {
  if (state.status !== "paused") return state;
  return {
    status: "running",
    endAt: now + state.remainingMs,
    durationMs: state.durationMs,
    timerId: null,
    sessionId: state.sessionId,
  };
}

/** Pasa a terminado si la hora de fin ya llego. Es idempotente y no depende de cuantas veces se llame. */
export function reconcile(state: TimerState, now: number): TimerState {
  if (state.status === "running" && now >= state.endAt) {
    return { status: "finished", endedAt: state.endAt, durationMs: state.durationMs, sessionId: state.sessionId, ringed: false };
  }
  return state;
}

export function attachTimerId(state: TimerState, endAt: number, timerId: string): TimerState {
  // Solo si sigue siendo el mismo cronometro (misma hora de fin).
  if (state.status === "running" && state.endAt === endAt) return { ...state, timerId };
  return state;
}

/** Suena si termino, aun no sono y no llegamos demasiado tarde. */
export function shouldRing(state: TimerState, now: number): boolean {
  return state.status === "finished" && !state.ringed && now - state.endedAt <= LATE_RING_WINDOW_MS;
}

export function markRinged(state: TimerState): TimerState {
  return state.status === "finished" ? { ...state, ringed: true } : state;
}

export const isActive = (state: TimerState) => state.status === "running" || state.status === "paused";

// --- Persistencia (localStorage) ---------------------------------------------------------------

export const STORAGE_KEY = "fortachones.restTimer.v1";

const nullableId = z.string().max(64).nullable();
const storedSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("idle") }),
  z.object({
    status: z.literal("running"),
    endAt: z.number().finite(),
    durationMs: z.number().positive(),
    timerId: nullableId,
    sessionId: nullableId,
  }),
  z.object({
    status: z.literal("paused"),
    remainingMs: z.number().nonnegative(),
    durationMs: z.number().positive(),
    sessionId: nullableId,
  }),
  z.object({
    status: z.literal("finished"),
    endedAt: z.number().finite(),
    durationMs: z.number().positive(),
    sessionId: nullableId,
    ringed: z.boolean(),
  }),
]);

export const serializeTimer = (state: TimerState): string | null => (state.status === "idle" ? null : JSON.stringify(state));

/** Lee lo guardado: invalido -> idle; terminado hace mucho -> idle. No suena nada aqui. */
export function parseStoredTimer(raw: string | null, now: number): TimerState {
  if (!raw) return IDLE;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return IDLE;
  }
  const parsed = storedSchema.safeParse(json);
  if (!parsed.success) return IDLE;
  const state = reconcile(parsed.data, now);
  if (state.status === "finished" && now - state.endedAt > STALE_AFTER_MS) return IDLE;
  return state;
}
