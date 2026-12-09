import { describe, expect, it } from "vitest";
import { isAuthorizedCron } from "./cronAuth";
import { resolvePushState, urlBase64ToUint8Array, type PushEnvironment } from "./pushSupport";
import { buildRestPayload } from "./restPayload";

describe("isAuthorizedCron", () => {
  const secret = "s3cr3t-de-prueba-0123456789abcdef";
  it("acepta solo el Bearer exacto", () => {
    expect(isAuthorizedCron(`Bearer ${secret}`, secret)).toBe(true);
    expect(isAuthorizedCron(`Bearer ${secret}x`, secret)).toBe(false);
    expect(isAuthorizedCron(`Bearer ${secret.slice(0, -1)}`, secret)).toBe(false);
    expect(isAuthorizedCron(secret, secret)).toBe(false);
    expect(isAuthorizedCron(`bearer ${secret}`, secret)).toBe(false);
    expect(isAuthorizedCron(null, secret)).toBe(false);
    expect(isAuthorizedCron("Bearer ", secret)).toBe(false);
  });
  it("sin secreto configurado nunca autoriza", () => {
    expect(isAuthorizedCron("Bearer ", "")).toBe(false);
    expect(isAuthorizedCron("Bearer x", "")).toBe(false);
  });
});

describe("buildRestPayload", () => {
  it("abre la sesion si existe, si no /hoy; mismo tag para reemplazar", () => {
    expect(buildRestPayload({ sessionId: "abc" })).toMatchObject({ url: "/hoy/sesion/abc", tag: "rest-timer" });
    expect(buildRestPayload({ sessionId: null }).url).toBe("/hoy");
  });
});

describe("resolvePushState", () => {
  const base: PushEnvironment = {
    hasServiceWorker: true,
    hasPushManager: true,
    hasNotification: true,
    isIOS: false,
    isStandalone: false,
    permission: "default",
    hasVapidKey: true,
  };
  it("iPhone fuera de la pantalla de inicio -> instrucciones de instalacion", () => {
    expect(resolvePushState({ ...base, isIOS: true, hasPushManager: false })).toBe("needs_install");
  });
  it("iPhone con la app instalada -> se puede pedir permiso", () => {
    expect(resolvePushState({ ...base, isIOS: true, isStandalone: true })).toBe("prompt");
  });
  it("navegador sin soporte, sin claves, bloqueado, pendiente y concedido", () => {
    expect(resolvePushState({ ...base, hasPushManager: false })).toBe("unsupported");
    expect(resolvePushState({ ...base, hasVapidKey: false })).toBe("not_configured");
    expect(resolvePushState({ ...base, permission: "denied" })).toBe("denied");
    expect(resolvePushState(base)).toBe("prompt");
    expect(resolvePushState({ ...base, permission: "granted" })).toBe("granted");
  });
});

describe("urlBase64ToUint8Array", () => {
  it("decodifica base64url sin relleno", () => {
    expect(Array.from(urlBase64ToUint8Array("AQID"))).toEqual([1, 2, 3]);
    expect(Array.from(urlBase64ToUint8Array("-_8"))).toEqual([251, 255]);
  });
});
