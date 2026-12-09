"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/Button";
import { formatSetValues } from "../../domain/format";
import type { WorkoutSet } from "../../domain/WorkoutSession";
import { deleteDropAction, updateDropAction } from "../actions";
import { SetValuesForm } from "./SetValuesForm";
import { WorkoutActionButton } from "./WorkoutActionButton";

/**
 * Dropsets (bajadas) ya guardados de una serie: editar y quitar. La UI no ofrece agregar dropsets nuevos
 * (el caso de uso addDrop sigue disponible en el dominio).
 */
export function DropList({
  sessionId,
  set,
  weightStepKg,
}: {
  sessionId: string;
  set: WorkoutSet;
  weightStepKg: number;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const label = `serie ${set.position} de ${set.exerciseName}`;

  if (set.drops.length === 0) return null;

  return (
    <div className="flex flex-col gap-3 border-l-[3px] border-border pl-3">
      <ul className="flex flex-col gap-3">
        {set.drops.map((drop) => (
          <li key={drop.id} className="flex flex-col gap-2">
            {editingId === drop.id ? (
              <SetValuesForm
                action={updateDropAction}
                fields={{ sessionId, dropId: drop.id }}
                initial={drop}
                weightStepKg={weightStepKg}
                submitLabel="Guardar dropset"
                onDone={() => setEditingId(null)}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="tabular-nums">
                  <span className="font-display uppercase text-muted-fg">Dropset {drop.position}</span>{" "}
                  <span className="font-bold">{formatSetValues(drop)}</span>
                </p>
                <div className="flex gap-2">
                  <Button variant="secondary" aria-label={`Editar dropset ${drop.position} de la ${label}`} onClick={() => setEditingId(drop.id)}>
                    Editar
                  </Button>
                  <WorkoutActionButton
                    action={deleteDropAction}
                    fields={{ sessionId, dropId: drop.id }}
                    label="Quitar"
                    ariaLabel={`Quitar dropset ${drop.position} de la ${label}`}
                    variant="danger"
                  />
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
