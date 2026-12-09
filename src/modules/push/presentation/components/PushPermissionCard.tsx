"use client";

import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { resolvePushState, urlBase64ToUint8Array, type PushUiState } from "../../domain/pushSupport";
import { removePushSubscriptionAction, savePushSubscriptionAction } from "../actions";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function readState(): PushUiState {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  const hasNotification = "Notification" in window;
  return resolvePushState({
    hasServiceWorker: "serviceWorker" in navigator,
    hasPushManager: "PushManager" in window,
    hasNotification,
    isIOS,
    isStandalone: standalone,
    permission: hasNotification ? Notification.permission : "default",
    hasVapidKey: VAPID_PUBLIC_KEY.length > 0,
  });
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

/**
 * Pide permiso de notificaciones SOLO al pulsar el boton (gesto del usuario) y registra la suscripcion push.
 * Sin permiso queda solo el aviso en primer plano (alarma con la app abierta).
 */
export function PushPermissionCard({ hideWhenActive = false }: { hideWhenActive?: boolean }) {
  const [uiState, setUiState] = useState<PushUiState | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const state = readState();
      let isSubscribed = false;
      if (state === "granted") {
        try {
          const sub = await currentSubscription();
          isSubscribed = sub !== null;
          // Renueva en el servidor (idempotente): cubre suscripciones rotadas o cuenta cambiada en este dispositivo.
          if (sub) await savePushSubscriptionAction(sub.toJSON());
        } catch {
          // sin SW listo: se muestra como no suscrito
        }
      }
      if (!cancelled) {
        setUiState(state);
        setSubscribed(isSubscribed);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setUiState(readState());
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const sub =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) }));
      const res = await savePushSubscriptionAction(sub.toJSON());
      if (res.status === "error") {
        setError(res.message);
        return;
      }
      setUiState("granted");
      setSubscribed(true);
    } catch (e) {
      console.warn("[push] activar avisos", e);
      setError("No pudimos activar los avisos en este dispositivo.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const sub = await currentSubscription();
      if (sub) {
        await removePushSubscriptionAction(sub.endpoint);
        await sub.unsubscribe();
      }
      setSubscribed(false);
    } catch (e) {
      console.warn("[push] desactivar avisos", e);
      setError("No pudimos desactivar los avisos.");
    } finally {
      setBusy(false);
    }
  }

  if (uiState === null) return null;
  // En la pantalla de sesion no ocupa lugar cuando ya esta todo listo.
  if (hideWhenActive && uiState === "granted" && subscribed) return null;

  return (
    <Card variant="flat">
      <CardBody className="flex flex-col gap-3">
        <h3 className="font-display text-xl uppercase">Aviso con pantalla bloqueada</h3>
        <PushMessage state={uiState} subscribed={subscribed} />
        {uiState === "prompt" && (
          <Button variant="secondary" size="lg" fullWidth loading={busy} onClick={enable}>
            Activar avisos
          </Button>
        )}
        {uiState === "granted" && !subscribed && (
          <Button variant="secondary" size="lg" fullWidth loading={busy} onClick={enable}>
            Activar avisos en este dispositivo
          </Button>
        )}
        {uiState === "granted" && subscribed && (
          <Button variant="ghost" fullWidth loading={busy} onClick={disable}>
            Desactivar avisos
          </Button>
        )}
        {error && (
          <p role="alert" className="font-bold text-danger">
            {error}
          </p>
        )}
        <p className="text-sm text-muted-fg">
          El sonido de la notificación lo decide el sistema (y el modo silencio o No molestar del teléfono). Si no concedes el permiso,
          el descanso solo suena con la app abierta.
        </p>
      </CardBody>
    </Card>
  );
}

function PushMessage({ state, subscribed }: { state: PushUiState; subscribed: boolean }) {
  switch (state) {
    case "needs_install":
      return (
        <p>
          En iPhone y iPad los avisos solo funcionan con la app añadida a la pantalla de inicio (iOS 16.4 o superior): toca Compartir y
          luego &quot;Añadir a pantalla de inicio&quot;, abre la app desde ese icono y vuelve aquí para activarlos.
        </p>
      );
    case "unsupported":
      return <p>Este navegador no admite avisos push. El descanso sonará solo con la app abierta.</p>;
    case "not_configured":
      return <p>Los avisos con pantalla bloqueada no están configurados en este servidor. El descanso sonará solo con la app abierta.</p>;
    case "denied":
      return (
        <p role="status">
          Bloqueaste las notificaciones. Para recibir el aviso con la pantalla bloqueada, permítelas en los ajustes del navegador o de
          la app y recarga. Mientras tanto el descanso suena solo con la app abierta.
        </p>
      );
    case "granted":
      return subscribed ? (
        <p role="status" className="font-bold text-success">
          Avisos activados: te notificaremos al terminar el descanso aunque bloquees el teléfono.
        </p>
      ) : (
        <p>Tienes el permiso, pero este dispositivo aún no está registrado.</p>
      );
    default:
      return <p>Activa los avisos para que el teléfono te notifique al terminar el descanso aunque esté bloqueado o la app en segundo plano.</p>;
  }
}
