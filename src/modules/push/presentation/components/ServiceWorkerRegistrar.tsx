"use client";

import { useEffect } from "react";

/** Registra /sw.js (push + notificationclick). Sin UI. updateViaCache:none: el SW nuevo se detecta siempre. */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((e) => {
      console.warn("[push] no se pudo registrar el service worker", e);
    });
  }, []);
  return null;
}
