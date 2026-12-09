"use client";

import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import { archiveExerciseAction, restoreExerciseAction } from "../actions";

/** Archiva o restaura un ejercicio (reversible, sin confirmacion). */
export function ExerciseStatusButton({ id, archived, name }: { id: string; archived: boolean; name: string }) {
  const [state, formAction, pending] = useActionState(
    archived ? restoreExerciseAction : archiveExerciseAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="secondary" loading={pending} aria-label={`${archived ? "Restaurar" : "Archivar"} ${name}`}>
        {archived ? "Restaurar" : "Archivar"}
      </Button>
      <FieldError>{state.status === "error" ? state.message : undefined}</FieldError>
    </form>
  );
}
