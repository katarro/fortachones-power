"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button, buttonVariants } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import { Input } from "@/shared/ui/Input";
import { Select } from "@/shared/ui/Select";
import type { Exercise } from "../../domain/Exercise";
import { MUSCLE_GROUPS, muscleGroupLabel } from "../../domain/MuscleGroup";
import { createExerciseAction, updateExerciseAction } from "../actions";

const GROUP_OPTIONS = MUSCLE_GROUPS.map((g) => ({ value: g, label: muscleGroupLabel(g) }));
const NUMERIC = { type: "text", inputMode: "numeric", pattern: "[0-9]*", autoComplete: "off" } as const;

/** Crea (sin `exercise`) o edita (con `exercise`). El servidor siempre revalida. */
export function ExerciseForm({ exercise }: { exercise?: Exercise }) {
  const editing = exercise !== undefined;
  const [state, formAction, pending] = useActionState(
    editing ? updateExerciseAction : createExerciseAction,
    initialActionState,
  );
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};
  const value = (key: string, fallback: string) => v[key] ?? fallback;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {editing && <input type="hidden" name="id" value={exercise.id} />}
      <Input
        label="Nombre"
        name="name"
        autoComplete="off"
        maxLength={80}
        defaultValue={value("name", exercise?.name ?? "")}
        error={e.name}
      />
      <Select
        label="Grupo muscular"
        name="muscleGroup"
        options={GROUP_OPTIONS}
        defaultValue={value("muscleGroup", exercise?.muscleGroup ?? "Pecho")}
        error={e.muscleGroup}
      />
      <Input
        label="Series objetivo"
        name="targetSets"
        {...NUMERIC}
        defaultValue={value("targetSets", String(exercise?.targetSets ?? 3))}
        error={e.targetSets}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Reps mínimas"
          name="targetRepsMin"
          {...NUMERIC}
          defaultValue={value("targetRepsMin", String(exercise?.targetRepsMin ?? 8))}
          error={e.targetRepsMin}
        />
        <Input
          label="Reps máximas"
          name="targetRepsMax"
          {...NUMERIC}
          defaultValue={value("targetRepsMax", String(exercise?.targetRepsMax ?? 12))}
          error={e.targetRepsMax}
        />
      </div>
      <FieldError>{state.message}</FieldError>
      <Button type="submit" size="lg" fullWidth loading={pending}>
        {editing ? "Guardar cambios" : "Crear ejercicio"}
      </Button>
      <Link href="/ejercicios" className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
        Cancelar
      </Link>
    </form>
  );
}
