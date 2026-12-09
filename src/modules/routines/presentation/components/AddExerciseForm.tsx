"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button, buttonVariants } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import { Select } from "@/shared/ui/Select";
import { addExerciseAction } from "../actions";

export interface AddableOption {
  value: string;
  label: string;
}

/** Agrega un ejercicio activo que aun no esta en la rutina. */
export function AddExerciseForm({ routineId, options }: { routineId: string; options: AddableOption[] }) {
  const [state, formAction, pending] = useActionState(addExerciseAction, initialActionState);

  if (options.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-muted-fg">No tienes más ejercicios activos para agregar.</p>
        <Link href="/ejercicios/nuevo" className={buttonVariants({ variant: "secondary", fullWidth: true })}>
          Crear ejercicio
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="routineId" value={routineId} />
      <Select label="Agregar ejercicio" name="exerciseId" options={options} />
      <FieldError>{state.status === "error" ? state.message : undefined}</FieldError>
      <Button type="submit" size="lg" fullWidth loading={pending}>
        Agregar a la rutina
      </Button>
    </form>
  );
}
