import { describe, expect, it } from "vitest";
import type { DueTimerQueue, PushSender, SubscriptionDirectory } from "../domain/ports";
import type { CompleteOutcome, DueTimer, PushPayload, SendResult, StoredSubscription } from "../domain/pushTypes";
import { dispatchDueTimers } from "./dispatchDueTimers";

const sub = (n: number): StoredSubscription => ({ endpoint: `https://push.example/${n}`, p256dh: "p", authSecret: "a" });

/** Cola en memoria con la misma semantica que claim_due_rest_timers: pending -> sending, una sola vez. */
class FakeQueue implements DueTimerQueue {
  rows: { timer: DueTimer; status: "pending" | "sending" | "sent" | "failed" }[] = [];
  completed: Record<string, CompleteOutcome> = {};
  add(id: string, userId = "u1", sessionId: string | null = null) {
    this.rows.push({ timer: { id, userId, sessionId, attempts: 0 }, status: "pending" });
  }
  async claimDue(limit: number) {
    const due = this.rows.filter((r) => r.status === "pending").slice(0, limit);
    due.forEach((r) => {
      r.status = "sending";
      r.timer.attempts++;
    });
    return due.map((r) => ({ ...r.timer }));
  }
  async complete(id: string, outcome: CompleteOutcome) {
    this.completed[id] = outcome;
    const row = this.rows.find((r) => r.timer.id === id)!;
    row.status = outcome === "sent" ? "sent" : outcome === "failed" ? "failed" : "pending";
  }
}
class FakeDirectory implements SubscriptionDirectory {
  byUser: Record<string, StoredSubscription[]> = {};
  deleted: string[] = [];
  async listForUser(userId: string) {
    return this.byUser[userId] ?? [];
  }
  async deleteByEndpoint(endpoint: string) {
    this.deleted.push(endpoint);
    for (const k of Object.keys(this.byUser)) this.byUser[k] = this.byUser[k].filter((s) => s.endpoint !== endpoint);
  }
}
class FakeSender implements PushSender {
  sent: { endpoint: string; payload: PushPayload }[] = [];
  results: Record<string, SendResult> = {};
  async send(s: StoredSubscription, payload: PushPayload) {
    this.sent.push({ endpoint: s.endpoint, payload });
    return this.results[s.endpoint] ?? { ok: true as const };
  }
}

function setup() {
  const queue = new FakeQueue();
  const subscriptions = new FakeDirectory();
  const sender = new FakeSender();
  return { queue, subscriptions, sender, run: () => dispatchDueTimers({ queue, subscriptions, sender }) };
}

describe("dispatchDueTimers", () => {
  it("envia el push con tag de reemplazo y URL de la sesion", async () => {
    const { queue, subscriptions, sender, run } = setup();
    queue.add("t1", "u1", "sess-1");
    subscriptions.byUser.u1 = [sub(1)];
    const summary = await run();
    expect(summary).toMatchObject({ claimed: 1, sent: 1, failed: 0, retried: 0 });
    expect(sender.sent).toEqual([
      { endpoint: "https://push.example/1", payload: { title: "Descanso terminado", body: "Vuelve a tu siguiente serie.", tag: "rest-timer", url: "/hoy/sesion/sess-1" } },
    ]);
    expect(queue.completed.t1).toBe("sent");
  });

  it("IDEMPOTENCIA: ejecuciones repetidas (o simultaneas) no repiten el aviso", async () => {
    const { queue, subscriptions, sender, run } = setup();
    queue.add("t1");
    subscriptions.byUser.u1 = [sub(1)];
    const [a, b] = await Promise.all([run(), run()]);
    const c = await run();
    expect(a.claimed + b.claimed + c.claimed).toBe(1);
    expect(sender.sent).toHaveLength(1);
  });

  it("envia a todos los dispositivos del usuario y cuenta como enviado si llega a alguno", async () => {
    const { queue, subscriptions, sender, run } = setup();
    queue.add("t1");
    subscriptions.byUser.u1 = [sub(1), sub(2)];
    sender.results[sub(1).endpoint] = { ok: false, gone: false, transient: true, status: 503 };
    const summary = await run();
    expect(sender.sent).toHaveLength(2);
    expect(summary.sent).toBe(1);
  });

  it("404/410: borra la suscripcion caducada y no reintenta", async () => {
    const { queue, subscriptions, sender, run } = setup();
    queue.add("t1");
    subscriptions.byUser.u1 = [sub(1)];
    sender.results[sub(1).endpoint] = { ok: false, gone: true, transient: false, status: 410 };
    const summary = await run();
    expect(subscriptions.deleted).toEqual([sub(1).endpoint]);
    expect(subscriptions.byUser.u1).toEqual([]);
    expect(summary).toMatchObject({ failed: 1, removedSubscriptions: 1, sent: 0 });
    expect(queue.completed.t1).toBe("failed");
  });

  it("falla transitoria (429/5xx/red): queda para reintento y luego sale una sola vez", async () => {
    const { queue, subscriptions, sender, run } = setup();
    queue.add("t1");
    subscriptions.byUser.u1 = [sub(1)];
    sender.results[sub(1).endpoint] = { ok: false, gone: false, transient: true, status: 503 };
    expect((await run()).retried).toBe(1);
    expect(queue.rows[0].status).toBe("pending");
    delete sender.results[sub(1).endpoint];
    expect((await run()).sent).toBe(1);
    expect((await run()).claimed).toBe(0);
  });

  it("sin suscripciones: se cierra como fallido (solo queda la alarma en primer plano)", async () => {
    const { queue, run, sender } = setup();
    queue.add("t1");
    const summary = await run();
    expect(summary.failed).toBe(1);
    expect(sender.sent).toHaveLength(0);
  });

  it("una excepcion inesperada no tumba a los demas temporizadores", async () => {
    const { queue, subscriptions, sender, run } = setup();
    queue.add("t1", "u1");
    queue.add("t2", "u2");
    subscriptions.byUser.u1 = [sub(1)];
    subscriptions.byUser.u2 = [sub(2)];
    const original = sender.send.bind(sender);
    sender.send = async (s, p) => {
      if (s.endpoint === sub(1).endpoint) throw new Error("boom");
      return original(s, p);
    };
    const summary = await run();
    expect(queue.completed).toEqual({ t1: "retry", t2: "sent" });
    expect(summary).toMatchObject({ claimed: 2, sent: 1, retried: 1 });
  });

  it("sin temporizadores vencidos no hace nada", async () => {
    const { run, sender } = setup();
    expect(await run()).toEqual({ claimed: 0, sent: 0, failed: 0, retried: 0, removedSubscriptions: 0 });
    expect(sender.sent).toHaveLength(0);
  });
});
