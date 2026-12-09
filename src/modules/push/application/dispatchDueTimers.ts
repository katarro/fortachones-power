import { buildRestPayload } from "../domain/restPayload";
import type { DueTimerQueue, PushSender, SubscriptionDirectory } from "../domain/ports";
import type { CompleteOutcome, DueTimer } from "../domain/pushTypes";

export interface DispatchDeps {
  queue: DueTimerQueue;
  subscriptions: SubscriptionDirectory;
  sender: PushSender;
  /** Maximo de temporizadores por ejecucion. */
  batchSize?: number;
}

export interface DispatchSummary {
  claimed: number;
  sent: number;
  failed: number;
  retried: number;
  removedSubscriptions: number;
}

/**
 * Envia el push de los temporizadores vencidos.
 * Idempotencia: claimDue solo entrega cada temporizador a UNA ejecucion (pending -> sending), asi que
 * llamadas repetidas o concurrentes del cron no duplican el aviso. Cada uno se cierra en sent/failed/retry.
 */
export async function dispatchDueTimers(deps: DispatchDeps): Promise<DispatchSummary> {
  const timers = await deps.queue.claimDue(deps.batchSize ?? 25);
  const summary: DispatchSummary = { claimed: timers.length, sent: 0, failed: 0, retried: 0, removedSubscriptions: 0 };

  await Promise.all(
    timers.map(async (timer) => {
      let outcome: CompleteOutcome;
      try {
        outcome = await deliver(deps, timer, summary);
      } catch (e) {
        console.error("[push] dispatch", timer.id, e);
        outcome = "retry";
      }
      try {
        await deps.queue.complete(timer.id, outcome);
      } catch (e) {
        console.error("[push] complete", timer.id, e);
      }
      if (outcome === "sent") summary.sent++;
      else if (outcome === "failed") summary.failed++;
      else summary.retried++;
    }),
  );
  return summary;
}

async function deliver(deps: DispatchDeps, timer: DueTimer, summary: DispatchSummary): Promise<CompleteOutcome> {
  const subs = await deps.subscriptions.listForUser(timer.userId);
  if (subs.length === 0) return "failed"; // sin permiso/suscripcion: solo queda la alarma en primer plano

  const payload = buildRestPayload(timer);
  const results = await Promise.all(
    subs.map(async (sub) => {
      const res = await deps.sender.send(sub, payload);
      if (!res.ok && res.gone) {
        // 404/410: suscripcion caducada o revocada.
        await deps.subscriptions.deleteByEndpoint(sub.endpoint).catch((e) => console.error("[push] delete subscription", e));
        summary.removedSubscriptions++;
      }
      return res;
    }),
  );

  if (results.some((r) => r.ok)) return "sent";
  return results.some((r) => !r.ok && r.transient) ? "retry" : "failed";
}
