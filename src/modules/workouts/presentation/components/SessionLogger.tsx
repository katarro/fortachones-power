"use client";

import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/Button";
import { Select } from "@/shared/ui/Select";
import { emptyBlock, type ExerciseBlock } from "../../domain/sessionBlocks";
import type { CatalogExercise, SetValues } from "../../domain/WorkoutSession";
import { ExerciseLogger } from "./ExerciseLogger";
import { useSessionFocus } from "./SessionFocus";

type AddableExercise = CatalogExercise & { lastTime: SetValues[] };

/**
 * Ejercicios de la sesion + agregar uno mas. Un ejercicio agregado se guarda recien con su primera serie;
 * mientras tanto vive en el estado del cliente.
 */
export function SessionLogger({
  sessionId,
  blocks,
  addable,
  weightStepKg,
}: {
  sessionId: string;
  blocks: ExerciseBlock[];
  addable: AddableExercise[];
  weightStepKg: number;
}) {
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [choice, setChoice] = useState("");
  const { focusedId, setFocusedId } = useSessionFocus();

  const saved = new Set(blocks.map((b) => b.exerciseId));
  const pending: ExerciseBlock[] = pickedIds
    .filter((id) => !saved.has(id))
    .flatMap((id) => {
      const ex = addable.find((a) => a.id === id);
      return ex ? [emptyBlock(ex.id, ex.name, ex.muscleGroup, ex.lastTime)] : [];
    });

  const shown = new Set([...saved, ...pending.map((b) => b.exerciseId)]);
  const options = addable.filter((a) => !shown.has(a.id)).map((a) => ({ value: a.id, label: a.name }));

  const all = [...blocks, ...pending];
  const focusing = focusedId !== null;

  // Si el ejercicio enfocado desaparece (p. ej. se borro su ultima serie), volver a la vista completa.
  const focusedExists = focusedId !== null && all.some((b) => b.exerciseId === focusedId);
  useEffect(() => {
    if (focusedId !== null && !focusedExists) setFocusedId(null);
  }, [focusedId, focusedExists, setFocusedId]);

  return (
    <div className="flex flex-col gap-6">
      {all.length === 0 && (
        <p hidden={focusing} className="text-muted-fg">
          Aún no hay ejercicios. Agrega el primero para empezar a registrar series.
        </p>
      )}
      {all.map((block) => {
        const isFocused = block.exerciseId === focusedId;
        return (
          // `hidden` (no desmonta): los borradores de reps/peso sobreviven al alternar.
          <div key={block.exerciseId} hidden={focusing && !isFocused}>
            <ExerciseLogger
              sessionId={sessionId}
              block={block}
              weightStepKg={weightStepKg}
              focused={isFocused}
              onToggleFocus={() => setFocusedId(isFocused ? null : block.exerciseId)}
            />
          </div>
        );
      })}

      {options.length > 0 ? (
        <div hidden={focusing} className="flex flex-col gap-3">
          <Select
            label="Agregar ejercicio"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
            options={[{ value: "", label: "Elige un ejercicio" }, ...options]}
          />
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            disabled={choice === ""}
            onClick={() => {
              setPickedIds((ids) => [...ids, choice]);
              setChoice("");
              // El selector queda oculto en enfoque; por si se agregara igual, salir del enfoque.
              setFocusedId(null);
            }}
          >
            Agregar a la sesión
          </Button>
        </div>
      ) : (
        <p hidden={focusing} className="text-muted-fg">
          No hay más ejercicios activos para agregar.
        </p>
      )}
    </div>
  );
}
