"use client";

import { useEffect } from "react";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { formatClock, formatDuration } from "../../domain/format";
import { useRestTimer } from "./RestTimerProvider";

interface RestTimerPanelProps {
  /** Duracion configurada del descanso (segundos, viene del perfil). */
  restSeconds: number;
  sessionId: string;
}

const STATUS_TEXT = {
  idle: "Listo para descansar",
  running: "Descanso en curso",
  paused: "Descanso en pausa",
  finished: "¡Descanso terminado! A la siguiente serie.",
} as const;

/** Cuenta regresiva grande del descanso entre series. */
export function RestTimerPanel({ restSeconds, sessionId }: RestTimerPanelProps) {
  const { snapshot, controller, registerPanel } = useRestTimer();
  const { state } = snapshot;

  useEffect(() => registerPanel(), [registerPanel]);

  const label = state.status === "idle" ? formatClock(restSeconds * 1000) : formatClock(snapshot.remainingMs);
  const finished = state.status === "finished";

  return (
    <Card variant="stamped">
      <CardBody className="flex flex-col gap-4">
        <h2 className="font-display text-2xl uppercase">Descanso</h2>

        {/* role=timer no anuncia cada segundo; el estado se anuncia solo cuando cambia. */}
        <p
          role="timer"
          aria-live="off"
          aria-label={`Tiempo de descanso ${label}`}
          className={`text-center font-display text-8xl tabular-nums leading-none ${finished ? "text-accent" : ""}`}
        >
          {label}
        </p>
        <p role="status" className="text-center font-bold">
          {STATUS_TEXT[state.status]}
        </p>

        {state.status === "idle" && (
          <Button size="lg" fullWidth onClick={() => controller.start(restSeconds, sessionId)}>
            Iniciar descanso · {formatDuration(restSeconds)}
          </Button>
        )}

        {state.status === "running" && (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" size="lg" onClick={() => controller.pause()}>
              Pausar
            </Button>
            <Button variant="secondary" size="lg" onClick={() => controller.restart()}>
              Reiniciar
            </Button>
            <Button variant="danger" size="lg" className="col-span-2" onClick={() => controller.cancel()}>
              Cancelar
            </Button>
          </div>
        )}

        {state.status === "paused" && (
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" onClick={() => controller.resume()}>
              Reanudar
            </Button>
            <Button variant="secondary" size="lg" onClick={() => controller.restart()}>
              Reiniciar
            </Button>
            <Button variant="danger" size="lg" className="col-span-2" onClick={() => controller.cancel()}>
              Cancelar
            </Button>
          </div>
        )}

        {finished && (
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" onClick={() => controller.restart()}>
              Reiniciar
            </Button>
            <Button variant="secondary" size="lg" onClick={() => controller.dismiss()}>
              Detener alarma
            </Button>
          </div>
        )}

        {snapshot.warning && (
          <p role="alert" className="font-bold text-danger">
            {snapshot.warning}
          </p>
        )}
        <p className="text-sm text-muted-fg">
          Con la app abierta suena la alarma y vibra. Con la pantalla bloqueada o la app en segundo plano avisa una notificación
          (actívala abajo).
        </p>
      </CardBody>
    </Card>
  );
}
