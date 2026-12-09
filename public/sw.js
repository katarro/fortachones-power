/* Service worker de Fortachones Power: avisos Web Push (pantalla bloqueada) y clic en la notificacion.
 * No cachea nada: la app sigue siendo 100% en linea. Se sirve como /sw.js con scope "/". */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

/** Solo rutas internas: nunca abrir una URL arbitraria que venga en el payload. */
function safePath(url) {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/hoy";
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" && data.title ? data.title : "Descanso terminado";
  const options = {
    body: typeof data.body === "string" ? data.body : "Vuelve a tu siguiente serie.",
    icon: "/icon-192.png",
    badge: "/badge-72.png",
    // Mismo tag: una notificacion nueva reemplaza a la anterior (y renotify vuelve a avisar).
    tag: typeof data.tag === "string" && data.tag ? data.tag : "rest-timer",
    renotify: true,
    // Queda en pantalla hasta que el usuario la toque (donde el sistema lo permita).
    requireInteraction: true,
    // El sonido lo decide el sistema; silent:false pide el sonido/vibracion por defecto.
    silent: false,
    vibrate: [400, 150, 400, 150, 800],
    timestamp: Date.now(),
    data: { url: safePath(data.url) },
  };
  // userVisibleOnly: SIEMPRE hay que mostrar una notificacion al recibir un push.
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(safePath(event.notification.data && event.notification.data.url), self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin) {
          await client.focus();
          if ("navigate" in client && client.url !== target) {
            try {
              await client.navigate(target);
            } catch {
              // navegar no siempre esta permitido: con enfocar basta
            }
          }
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
