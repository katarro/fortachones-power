"use client";

import { useState, type KeyboardEvent } from "react";
import { Button } from "@/shared/ui/Button";
import { formatKg } from "../../domain/format";
import { setVolume } from "../../domain/volume";
import type { WorkoutSet } from "../../domain/WorkoutSession";
import { deleteSetAction, updateSetAction } from "../actions";
import { DropList } from "./DropList";
import { SetValuesForm } from "./SetValuesForm";
import { WorkoutActionButton } from "./WorkoutActionButton";

/** Una serie registrada: ver (reps y peso destacados), editar y borrar con confirmacion. */
export function SetRow({ sessionId, set, weightStepKg }: { sessionId: string; set: WorkoutSet; weightStepKg: number }) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const confirmId = `borrar-${set.id}`;
  const target = `serie ${set.position} de ${set.exerciseName}`;

  if (editing) {
    return (
      <li className="flex flex-col gap-3">
        <p className="font-display text-lg uppercase">Editar serie {set.position}</p>
        <SetValuesForm
          action={updateSetAction}
          fields={{ sessionId, setId: set.id }}
          initial={set}
          weightStepKg={weightStepKg}
          submitLabel="Guardar cambios"
          onDone={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  const onConfirmKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") setConfirmingDelete(false);
  };

  return (
    <li className="flex flex-col gap-3 border-t-[3px] border-border pt-3 first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-1">
        <p className="font-display text-xl uppercase text-muted-fg">Serie {set.position}</p>
        <p className="flex flex-wrap items-baseline gap-x-2 font-display uppercase leading-none tabular-nums">
          <span className="text-5xl">{set.reps}</span> <span className="text-xl text-muted-fg">reps</span>{" "}
          <span className="text-3xl text-muted-fg">×</span> <span className="text-5xl">{formatKg(set.weightKg)}</span>{" "}
          <span className="text-xl text-muted-fg">kg</span>
        </p>
        {set.drops.length > 0 && (
          <p className="tabular-nums text-sm text-muted-fg">Vol. {setVolume(set).toLocaleString("es-CL")} kg</p>
        )}
      </div>

      {confirmingDelete ? (
        <div
          role="group"
          aria-labelledby={confirmId}
          onKeyDown={onConfirmKeyDown}
          className="flex flex-col gap-3 border-[3px] border-border bg-surface-2 p-3"
        >
          <p id={confirmId} role="alert" className="font-bold">
            ¿Borrar la {target}?
            {set.drops.length > 0 && " También se borrarán sus dropsets."} No se puede deshacer.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" autoFocus onClick={() => setConfirmingDelete(false)}>
              Cancelar
            </Button>
            <WorkoutActionButton
              action={deleteSetAction}
              fields={{ sessionId, setId: set.id }}
              label="Confirmar"
              ariaLabel={`Confirmar borrado de la ${target}`}
              variant="danger"
              fullWidth
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" aria-label={`Editar ${target}`} onClick={() => setEditing(true)}>
            Editar
          </Button>
          <Button variant="danger" aria-label={`Borrar ${target}`} onClick={() => setConfirmingDelete(true)}>
            Borrar
          </Button>
        </div>
      )}

      <DropList sessionId={sessionId} set={set} weightStepKg={weightStepKg} />
    </li>
  );
}
