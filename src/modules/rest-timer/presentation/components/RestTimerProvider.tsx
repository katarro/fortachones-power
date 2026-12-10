"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button, buttonVariants } from "@/shared/ui/Button";
import { IDLE_SNAPSHOT, RestTimerController, type TimerSnapshot } from "../../application/restTimerController";
import { formatClock } from "../../domain/format";
import { cancelRestTimerAction, startRestTimerAction } from "../actions";
import { browserScheduler, localTimerStorage, systemClock, WakeLockScreenAwake, WebAudioAlarm } from "../browserAdapters";

interface RestTimerContextValue {
  snapshot: TimerSnapshot;
  controller: RestTimerController;
  /** El panel grande avisa que esta montado: el mini indicador global se oculta. */
  registerPanel: () => () => void;
}

const RestTimerContext = createContext<RestTimerContextValue | null>(null);

export function useRestTimer(): RestTimerContextValue {
  const ctx = useContext(RestTimerContext);
  if (!ctx) throw new Error("useRestTimer debe usarse dentro de <RestTimerProvider>");
  return ctx;
}

function createBrowserController() {
  return new RestTimerController({
    clock: systemClock,
    storage: localTimerStorage,
    alarm: new WebAudioAlarm(),
    awake: new WakeLockScreenAwake(),
    scheduler: browserScheduler,
    isForeground: () => typeof document === "undefined" || document.visibilityState === "visible",
    remote: {
      start: async (input) => {
        const res = await startRestTimerAction(input);
        return res.status === "success" ? { ok: true, timerId: res.timerId } : { ok: false, message: res.message };
      },
      cancel: (timerId) => cancelRestTimerAction(timerId),
    },
  });
}

/**
 * Vive en el layout de (app): el cronometro sigue y suena aunque se navegue entre pantallas.
 * El estado se restaura al recargar desde localStorage (hora de fin absoluta).
 */
export function RestTimerProvider({ children }: { children: ReactNode }) {
  // El constructor no toca window: es seguro crearlo en el render del servidor.
  const [controller] = useState(createBrowserController);
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, () => IDLE_SNAPSHOT);
  const [panelCount, setPanelCount] = useState(0);

  useEffect(() => {
    controller.hydrate();
    // En segundo plano los timers se congelan: al volver se recalcula con la hora de fin absoluta.
    const resync = () => controller.reconcileNow();
    const onVisibility = () => {
      if (document.visibilityState === "visible") resync();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith("fortachones.restTimer")) controller.syncFromStorage();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", resync);
    window.addEventListener("focus", resync);
    window.addEventListener("storage", onStorage);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", resync);
      window.removeEventListener("focus", resync);
      window.removeEventListener("storage", onStorage);
    };
  }, [controller]);

  const registerPanel = useCallback(() => {
    setPanelCount((n) => n + 1);
    return () => setPanelCount((n) => n - 1);
  }, []);

  const value = useMemo(() => ({ snapshot, controller, registerPanel }), [snapshot, controller, registerPanel]);

  return (
    <RestTimerContext.Provider value={value}>
      {children}
      {panelCount === 0 && <RestTimerPill />}
    </RestTimerContext.Provider>
  );
}

/** Indicador compacto cuando hay un descanso en curso y el panel grande no esta en pantalla. */
function RestTimerPill() {
  const { snapshot, controller } = useRestTimer();
  const { state } = snapshot;
  if (state.status === "idle") return null;

  const href = state.sessionId ? `/hoy/sesion/${state.sessionId}` : "/hoy";
  const finished = state.status === "finished";

  return (
    <div className="fixed inset-x-0 bottom-20 z-40 mx-auto flex w-full max-w-2xl justify-center px-4">
      <div className="flex w-full items-center justify-between gap-3 border-[3px] border-border bg-surface px-3 py-2 shadow-block">
        <Link href={href} className="flex min-h-11 flex-1 flex-col justify-center">
          <span className="font-display text-sm uppercase tracking-wider text-muted-fg">
            {finished ? "Descanso terminado" : state.status === "paused" ? "Descanso en pausa" : "Descanso"}
          </span>
          <span className="font-display text-2xl tabular-nums">{formatClock(snapshot.remainingMs)}</span>
        </Link>
        {finished ? (
          <Button size="md" onClick={() => controller.dismiss()}>
            Detener
          </Button>
        ) : (
          <Link href={href} className={buttonVariants({ variant: "secondary", size: "md" })}>
            Ver
          </Link>
        )}
      </div>
    </div>
  );
}
