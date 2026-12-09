/** Puertos del controlador del cronometro (el navegador los implementa; los tests usan falsos). */
export interface Clock {
  now(): number;
}

export interface TimerStorage {
  read(): string | null;
  write(value: string | null): void;
}

export interface Alarm {
  /** Debe llamarse dentro de un gesto del usuario: desbloquea el audio (iOS/Chrome). */
  unlock(): void;
  ring(): void;
  stop(): void;
}

/** Mantiene la pantalla encendida mientras corre (Screen Wake Lock, si el navegador lo ofrece). */
export interface ScreenAwake {
  acquire(): void;
  release(): void;
}

export type RemoteStartResult = { ok: true; timerId: string } | { ok: false; message: string };

/** Aviso push programado en el servidor. */
export interface RemoteRestTimers {
  start(input: { durationSeconds: number; sessionId: string | null }): Promise<RemoteStartResult>;
  cancel(timerId: string): Promise<void>;
}

export interface Scheduler {
  setInterval(fn: () => void, ms: number): unknown;
  clearInterval(handle: unknown): void;
}
