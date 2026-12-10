import type { Alarm, Clock, RemoteRestTimers, Scheduler, ScreenAwake, TimerStorage } from "../domain/ports";
import {
  attachTimerId,
  IDLE,
  markRinged,
  parseStoredTimer,
  pauseTimer,
  reconcile,
  remainingMs,
  resumeTimer,
  serializeTimer,
  shouldRing,
  startTimer,
  type TimerState,
} from "../domain/restTimerState";

export interface TimerSnapshot {
  state: TimerState;
  /** Milisegundos restantes en este instante (0 si no corre). */
  remainingMs: number;
  /** Aviso no bloqueante (p. ej. no se pudo programar el push de pantalla bloqueada). */
  warning: string | null;
}

export interface RestTimerControllerDeps {
  clock: Clock;
  storage: TimerStorage;
  alarm: Alarm;
  awake: ScreenAwake;
  remote: RemoteRestTimers;
  scheduler: Scheduler;
  /** Frecuencia de refresco de la pantalla. La exactitud NO depende de ella (se usa endAt). */
  tickMs?: number;
  /**
   * true si la pantalla esta visible. En segundo plano la alarma de la pagina NO se oye ni vibra,
   * asi que al terminar alli NO se cancela el aviso push del servidor (es el que avisa).
   */
  isForeground?: () => boolean;
}

const REMOTE_WARNING =
  "No pudimos programar el aviso para pantalla bloqueada. El cronómetro sigue funcionando con la app abierta.";

export const IDLE_SNAPSHOT: TimerSnapshot = { state: IDLE, remainingMs: 0, warning: null };

/**
 * Orquesta cronometro + alarma + wake lock + aviso push del servidor.
 * Es independiente de React: expone subscribe/getSnapshot (useSyncExternalStore).
 */
export class RestTimerController {
  private state: TimerState = IDLE;
  private warning: string | null = null;
  private snapshot: TimerSnapshot = IDLE_SNAPSHOT;
  private listeners = new Set<() => void>();
  private tickHandle: unknown = null;
  /** Invalida respuestas del servidor que llegan tras cancelar/reiniciar. */
  private generation = 0;

  constructor(private readonly deps: RestTimerControllerDeps) {}

  // --- suscripcion ---------------------------------------------------------------------------
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): TimerSnapshot => this.snapshot;

  // --- ciclo de vida ---------------------------------------------------------------------------
  /** Restaura lo guardado (recarga, volver a la app). Suena solo si termino hace poco y aun no sono. */
  hydrate(): void {
    this.state = parseStoredTimer(this.deps.storage.read(), this.deps.clock.now());
    this.afterChange({ persist: false });
    this.settle();
  }

  /** Recalcula con la hora actual (visibilitychange, focus, pageshow, tick). */
  reconcileNow(): void {
    if (this.state.status === "running") this.settle();
    else this.publish();
  }

  /** Otra pestana cambio el estado guardado. */
  syncFromStorage(): void {
    this.state = parseStoredTimer(this.deps.storage.read(), this.deps.clock.now());
    this.afterChange({ persist: false });
  }

  // --- acciones del usuario (llamar desde un gesto: desbloquean el audio) -----------------------
  start(durationSeconds: number, sessionId: string | null): void {
    this.deps.alarm.unlock();
    this.deps.alarm.stop();
    this.cancelRemote();
    this.state = startTimer(this.deps.clock.now(), durationSeconds, sessionId);
    this.warning = null;
    this.afterChange();
    this.scheduleRemote(durationSeconds);
  }

  pause(): void {
    if (this.state.status !== "running") return;
    this.cancelRemote();
    this.state = pauseTimer(this.state, this.deps.clock.now());
    this.afterChange();
  }

  resume(): void {
    if (this.state.status !== "paused") return;
    this.deps.alarm.unlock();
    this.state = resumeTimer(this.state, this.deps.clock.now());
    this.warning = null;
    this.afterChange();
    if (this.state.status === "running") this.scheduleRemote(Math.max(5, Math.ceil(remainingMs(this.state, this.deps.clock.now()) / 1000)));
  }

  /** Empieza de nuevo con la misma duracion. */
  restart(): void {
    if (this.state.status === "idle") return;
    this.start(this.state.durationMs / 1000, this.state.sessionId);
  }

  /** Cancela el cronometro (y el aviso pendiente); para la alarma si sonaba. */
  cancel(): void {
    this.cancelRemote();
    this.deps.alarm.stop();
    this.state = IDLE;
    this.warning = null;
    this.afterChange();
  }

  /** Alias de cancel() para "Detener alarma" cuando ya termino. */
  dismiss(): void {
    this.cancel();
  }

  // --- internos --------------------------------------------------------------------------------
  /** Aplica reconcile; si termino ahora, hace sonar UNA vez y cancela el aviso del servidor. */
  private settle(): void {
    const now = this.deps.clock.now();
    const previous = this.state;
    const next = reconcile(previous, now);
    const justFinished = previous.status === "running" && next.status === "finished";
    // Solo cancela el push si el usuario esta mirando la app (la alarma local si se oye).
    // En segundo plano el push es el unico aviso fiable: dejarlo salir.
    // Se cancela antes de reemplazar el estado: aun conoce timerId.
    if (justFinished && (this.deps.isForeground?.() ?? true)) this.cancelRemote();
    this.state = next;

    if (this.state.status === "finished" && !this.state.ringed) {
      // Otra pestana pudo sonar antes: si lo guardado ya dice "sono", no repetir.
      const stored = parseStoredTimer(this.deps.storage.read(), now);
      if (stored.status === "finished" && stored.ringed && stored.endedAt === this.state.endedAt) {
        this.state = stored;
      } else if (shouldRing(this.state, now)) {
        this.deps.alarm.ring();
        this.state = markRinged(this.state);
      } else {
        this.state = markRinged(this.state);
      }
    }
    this.afterChange();
  }

  private afterChange(opts: { persist: boolean } = { persist: true }): void {
    if (opts.persist) {
      try {
        this.deps.storage.write(serializeTimer(this.state));
      } catch {
        // almacenamiento bloqueado: el cronometro sigue funcionando en memoria
      }
    }
    if (this.state.status === "running") {
      this.deps.awake.acquire();
      this.startTicking();
    } else {
      this.deps.awake.release();
      this.stopTicking();
    }
    this.publish();
  }

  private publish(): void {
    this.snapshot = { state: this.state, remainingMs: remainingMs(this.state, this.deps.clock.now()), warning: this.warning };
    this.listeners.forEach((l) => l());
  }

  private startTicking(): void {
    if (this.tickHandle !== null) return;
    this.tickHandle = this.deps.scheduler.setInterval(() => this.settle(), this.deps.tickMs ?? 250);
  }

  private stopTicking(): void {
    if (this.tickHandle === null) return;
    this.deps.scheduler.clearInterval(this.tickHandle);
    this.tickHandle = null;
  }

  private scheduleRemote(durationSeconds: number): void {
    if (this.state.status !== "running") return;
    const generation = ++this.generation;
    const endAt = this.state.endAt;
    const sessionId = this.state.sessionId;

    this.deps.remote
      .start({ durationSeconds, sessionId })
      .then((res) => {
        if (!res.ok) {
          if (generation === this.generation) {
            this.warning = res.message || REMOTE_WARNING;
            this.publish();
          }
          return;
        }
        const stillCurrent = generation === this.generation && this.state.status === "running" && this.state.endAt === endAt;
        if (!stillCurrent) {
          // Se cancelo/termino mientras el servidor respondia: no dejar un aviso huerfano.
          void this.deps.remote.cancel(res.timerId).catch(() => undefined);
          return;
        }
        this.state = attachTimerId(this.state, endAt, res.timerId);
        try {
          this.deps.storage.write(serializeTimer(this.state));
        } catch {
          // ignorar
        }
        this.publish();
      })
      .catch(() => {
        if (generation === this.generation) {
          this.warning = REMOTE_WARNING;
          this.publish();
        }
      });
  }

  /** Cancela el aviso programado (si ya se conoce su id) e invalida respuestas en vuelo. */
  private cancelRemote(): void {
    this.generation++;
    if (this.state.status === "running" && this.state.timerId) {
      void this.deps.remote.cancel(this.state.timerId).catch(() => undefined);
    }
  }
}
