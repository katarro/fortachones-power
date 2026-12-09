import { describe, expect, it } from "vitest";
import type { PushSubscriptionStore } from "../domain/ports";
import type { PushSubscriptionInput } from "../domain/pushSubscription.schema";
import { INVALID_SUBSCRIPTION_MESSAGE, removePushSubscription, savePushSubscription } from "./subscriptions";

class FakeStore implements PushSubscriptionStore {
  saved: { sub: PushSubscriptionInput; ua: string | null }[] = [];
  removed: string[] = [];
  async save(sub: PushSubscriptionInput, ua: string | null) {
    this.saved.push({ sub, ua });
  }
  async remove(endpoint: string) {
    this.removed.push(endpoint);
  }
}
const valid = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: { p256dh: "BPk", auth: "xyz" }, expirationTime: null };

describe("suscripciones push", () => {
  it("guarda una suscripcion valida (ignora campos extra)", async () => {
    const store = new FakeStore();
    const r = await savePushSubscription({ store }, valid, "UA");
    expect(r.ok).toBe(true);
    expect(store.saved[0]).toEqual({ sub: { endpoint: valid.endpoint, keys: valid.keys }, ua: "UA" });
  });
  it.each([
    [{}],
    [{ endpoint: "http://inseguro.test/x", keys: { p256dh: "a", auth: "b" } }],
    [{ endpoint: "https://ok.test/x", keys: { p256dh: "", auth: "b" } }],
    [{ endpoint: "https://ok.test/x" }],
    [null],
  ])("rechaza %j en español", async (input) => {
    const store = new FakeStore();
    const r = await savePushSubscription({ store }, input, null);
    expect(r).toEqual({ ok: false, error: INVALID_SUBSCRIPTION_MESSAGE });
    expect(store.saved).toHaveLength(0);
  });
  it("elimina por endpoint valido y rechaza basura", async () => {
    const store = new FakeStore();
    expect((await removePushSubscription({ store }, valid.endpoint)).ok).toBe(true);
    expect(store.removed).toEqual([valid.endpoint]);
    expect((await removePushSubscription({ store }, 42)).ok).toBe(false);
  });
});
