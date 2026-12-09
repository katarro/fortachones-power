import { sendNotification, WebPushError } from "web-push";
import type { PushSender } from "../domain/ports";
import type { PushPayload, SendResult, StoredSubscription } from "../domain/pushTypes";

export interface VapidConfig {
  subject: string;
  publicKey: string;
  privateKey: string;
}

type SendFn = typeof sendNotification;

/** Envia con la libreria web-push. El cliente se inyecta para poder probarlo sin red. */
export class WebPushSender implements PushSender {
  constructor(
    private readonly vapid: VapidConfig,
    private readonly client: SendFn = sendNotification,
  ) {}

  async send(subscription: StoredSubscription, payload: PushPayload): Promise<SendResult> {
    try {
      await this.client(
        { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.authSecret } },
        JSON.stringify(payload),
        {
          vapidDetails: this.vapid,
          // Un aviso de descanso caduca rapido: si el movil esta apagado, que no llegue minutos despues.
          TTL: 120,
          urgency: "high",
          topic: payload.tag.slice(0, 32),
        },
      );
      return { ok: true };
    } catch (e) {
      const status = e instanceof WebPushError ? e.statusCode : (e as { statusCode?: number }).statusCode;
      if (typeof status === "number") {
        const gone = status === 404 || status === 410;
        // 429 y 5xx: el servicio push esta saturado o caido; 4xx restantes (400/401/403/413) no se arreglan reintentando.
        const transient = status === 429 || status >= 500;
        return { ok: false, gone, transient, status };
      }
      // Sin codigo HTTP: error de red/timeout -> reintentable.
      return { ok: false, gone: false, transient: true };
    }
  }
}
