import type { Result } from "@/shared/lib/result";

/** Preferencia del usuario: duracion del descanso en segundos (profiles.rest_seconds). */
export interface RestSecondsStore {
  get(): Promise<number>;
  set(seconds: number): Promise<void>;
}

export interface ScheduledTimer {
  id: string;
  /** Instante (ms epoch) en que el servidor enviara el push. */
  fireAt: number;
}

export type RestTimerRepositoryError = { code: "session_not_found" };

/** Temporizadores con aviso push programado en el servidor (tabla rest_timers). */
export interface RestTimerRepository {
  /** Cancela el pendiente anterior del usuario y programa el nuevo. */
  start(input: { durationSeconds: number; sessionId: string | null }): Promise<Result<ScheduledTimer, RestTimerRepositoryError>>;
  /** Cancela un pendiente propio (idempotente: si ya salio o no existe, no hace nada). */
  cancel(id: string): Promise<void>;
}
