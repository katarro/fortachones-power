"use client";

import { useActionState, useState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import { Input } from "@/shared/ui/Input";
import { deleteSessionAction, finishSessionAction, updateSessionAction } from "../actions";
import { WorkoutActionButton } from "./WorkoutActionButton";

interface SessionSettingsProps {
  sessionId: string;
  performedOn: string;
  notes: string | null;
  finished: boolean;
  /** Hoy en Santiago (calculado en servidor): tope del selector de fecha. */
  today: string;
}

/** Terminar/reabrir, editar fecha y notas, y borrar la sesion (con confirmacion). */
export function SessionSettings({ sessionId, performedOn, notes, finished, today }: SessionSettingsProps) {
  const [state, formAction, pending] = useActionState(updateSessionAction, initialActionState);
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <WorkoutActionButton
        action={finishSessionAction}
        fields={{ sessionId, finished: finished ? "0" : "1" }}
        label={finished ? "Reabrir sesión" : "Terminar sesión"}
        ariaLabel={finished ? "Reabrir sesión" : "Terminar sesión"}
        variant={finished ? "secondary" : "primary"}
        size="lg"
        fullWidth
      />

      <form action={formAction} className="flex flex-col gap-3">
        <input type="hidden" name="sessionId" value={sessionId} />
        <Input
          label="Fecha"
          name="performedOn"
          type="date"
          max={today}
          defaultValue={state.values?.performedOn ?? performedOn}
          error={state.fieldErrors?.performedOn}
        />
        <label className="flex flex-col gap-1.5">
          <span className="font-display text-sm uppercase tracking-wider">Notas</span>
          <textarea
            name="notes"
            rows={3}
            maxLength={500}
            defaultValue={state.values?.notes ?? notes ?? ""}
            className="w-full border-[3px] border-border bg-surface px-3 py-2 text-base text-fg"
          />
        </label>
        {state.status === "success" && (
          <p role="status" className="font-bold text-success">
            {state.message}
          </p>
        )}
        <FieldError>{state.status === "error" ? state.message : undefined}</FieldError>
        <Button type="submit" variant="secondary" loading={pending}>
          Guardar fecha y notas
        </Button>
      </form>

      {confirming ? (
        <div className="flex flex-col gap-3 border-[3px] border-danger p-3">
          <p className="font-bold">Se borrarán la sesión, sus series y dropsets. No se puede deshacer.</p>
          <WorkoutActionButton
            action={deleteSessionAction}
            fields={{ sessionId }}
            label="Sí, borrar sesión"
            ariaLabel="Confirmar borrar sesión"
            variant="danger"
            size="lg"
            fullWidth
          />
          <Button variant="ghost" fullWidth onClick={() => setConfirming(false)}>
            Cancelar
          </Button>
        </div>
      ) : (
        <Button variant="danger" fullWidth onClick={() => setConfirming(true)}>
          Borrar sesión
        </Button>
      )}
    </div>
  );
}
