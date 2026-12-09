import { WebPushError } from "web-push";
import { describe, expect, it, vi } from "vitest";
import type { PushPayload, StoredSubscription } from "../domain/pushTypes";
import { WebPushSender } from "./WebPushSender";

const vapid = { subject: "mailto:a@b.cl", publicKey: "pub", privateKey: "priv" };
const sub: StoredSubscription = { endpoint: "https://push.example/1", p256dh: "p", authSecret: "a" };
const payload: PushPayload = { title: "T", body: "B", tag: "rest-timer", url: "/hoy" };
const fail = (status: number) => new WebPushError("x", status, {}, "", sub.endpoint);

describe("WebPushSender (cliente falso)", () => {
  it("envia el payload JSON con VAPID, TTL corto y urgencia alta", async () => {
    const client = vi.fn().mockResolvedValue({ statusCode: 201 });
    const res = await new WebPushSender(vapid, client).send(sub, payload);
    expect(res).toEqual({ ok: true });
    const [subscription, body, options] = client.mock.calls[0];
    expect(subscription).toEqual({ endpoint: sub.endpoint, keys: { p256dh: "p", auth: "a" } });
    expect(JSON.parse(body)).toEqual(payload);
    expect(options).toMatchObject({ vapidDetails: vapid, TTL: 120, urgency: "high", topic: "rest-timer" });
  });

  it.each([404, 410])("%i -> suscripcion caducada (gone)", async (status) => {
    const client = vi.fn().mockRejectedValue(fail(status));
    expect(await new WebPushSender(vapid, client).send(sub, payload)).toEqual({ ok: false, gone: true, transient: false, status });
  });

  it.each([429, 500, 503])("%i -> transitorio, no se borra", async (status) => {
    const client = vi.fn().mockRejectedValue(fail(status));
    expect(await new WebPushSender(vapid, client).send(sub, payload)).toEqual({ ok: false, gone: false, transient: true, status });
  });

  it.each([400, 401, 403, 413])("%i -> permanente, sin reintento ni borrado", async (status) => {
    const client = vi.fn().mockRejectedValue(fail(status));
    expect(await new WebPushSender(vapid, client).send(sub, payload)).toEqual({ ok: false, gone: false, transient: false, status });
  });

  it("error de red sin codigo HTTP -> transitorio", async () => {
    const client = vi.fn().mockRejectedValue(new Error("ECONNRESET"));
    expect(await new WebPushSender(vapid, client).send(sub, payload)).toEqual({ ok: false, gone: false, transient: true });
  });
});
