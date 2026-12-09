export type PushUiState =
  | "unsupported"
  | "needs_install" // iPhone/iPad: solo funciona con la app en la pantalla de inicio (iOS 16.4+)
  | "not_configured" // faltan las claves VAPID en este despliegue
  | "denied"
  | "prompt"
  | "granted";

export interface PushEnvironment {
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
  isIOS: boolean;
  isStandalone: boolean;
  permission: "default" | "granted" | "denied";
  hasVapidKey: boolean;
}

/** Decide que mostrar al usuario segun lo que ofrece el dispositivo. Pura: se prueba sin navegador. */
export function resolvePushState(env: PushEnvironment): PushUiState {
  // En iOS, Safari normal no expone PushManager: solo existe dentro de la app instalada.
  if (env.isIOS && !env.isStandalone) return "needs_install";
  if (!env.hasServiceWorker || !env.hasPushManager || !env.hasNotification) return "unsupported";
  if (!env.hasVapidKey) return "not_configured";
  if (env.permission === "denied") return "denied";
  return env.permission === "granted" ? "granted" : "prompt";
}

/** Clave VAPID (base64url) -> bytes para pushManager.subscribe. */
export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
