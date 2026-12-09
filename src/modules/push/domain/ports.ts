import type { CompleteOutcome, DueTimer, PushPayload, SendResult, StoredSubscription } from "./pushTypes";
import type { PushSubscriptionInput } from "./pushSubscription.schema";

/** Suscripciones del usuario autenticado (cliente con RLS). */
export interface PushSubscriptionStore {
  save(subscription: PushSubscriptionInput, userAgent: string | null): Promise<void>;
  remove(endpoint: string): Promise<void>;
}

/** Acceso de servidor (service role) a las suscripciones de cualquier usuario. */
export interface SubscriptionDirectory {
  listForUser(userId: string): Promise<StoredSubscription[]>;
  deleteByEndpoint(endpoint: string): Promise<void>;
}

/** Cola de temporizadores vencidos (claim atomico: un temporizador solo lo toma un dispatcher). */
export interface DueTimerQueue {
  claimDue(limit: number): Promise<DueTimer[]>;
  complete(id: string, outcome: CompleteOutcome): Promise<void>;
}

export interface PushSender {
  send(subscription: StoredSubscription, payload: PushPayload): Promise<SendResult>;
}
