export interface StoredSubscription {
  endpoint: string;
  p256dh: string;
  authSecret: string;
}

/** Temporizador vencido reclamado por el dispatcher (ya marcado 'sending'). */
export interface DueTimer {
  id: string;
  userId: string;
  sessionId: string | null;
  attempts: number;
}

export type CompleteOutcome = "sent" | "failed" | "retry";

export interface PushPayload {
  title: string;
  body: string;
  /** Mismo tag = la notificacion nueva reemplaza a la anterior. */
  tag: string;
  url: string;
}

export type SendResult =
  | { ok: true }
  /** gone = 404/410: la suscripcion caduco y hay que borrarla. transient = 429/5xx/red: reintentable. */
  | { ok: false; gone: boolean; transient: boolean; status?: number };
