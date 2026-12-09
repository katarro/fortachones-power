"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button, buttonVariants } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import { Input } from "@/shared/ui/Input";
import type { Routine } from "../../domain/Routine";
import { createRoutineAction, updateRoutineAction } from "../actions";
import { WeekdayPicker } from "./WeekdayPicker";

/** Crea (sin `routine`) o edita nombre y dias (con `routine`). El servidor siempre revalida. */
export function RoutineForm({ routine }: { routine?: Routine }) {
  const editing = routine !== undefined;
  const [state, formAction, pending] = useActionState(
    editing ? updateRoutineAction : createRoutineAction,
    initialActionState,
  );
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};
  const selected =
    v.weekdays !== undefined
      ? v.weekdays.split(",").filter(Boolean).map(Number)
      : (routine?.weekdays ?? []);

  return (
    // key: tras un error o guardado se remonta para que las casillas reflejen los valores devueltos.
    <form
      key={state.values?.weekdays ?? "initial"}
      action={formAction}
      noValidate
      className="flex flex-col gap-4"
    >
      {editing && <input type="hidden" name="id" value={routine.id} />}
      <Input
        label="Nombre"
        name="name"
        autoComplete="off"
        maxLength={60}
        defaultValue={v.name ?? routine?.name ?? ""}
        error={e.name}
      />
      <WeekdayPicker selected={selected} error={e.weekdays} />
      <FieldError>{state.status === "error" ? state.message : undefined}</FieldError>
      {state.status === "success" && state.message && (
        <p role="status" className="font-bold text-success">
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth loading={pending}>
        {editing ? "Guardar cambios" : "Crear rutina"}
      </Button>
      {!editing && (
        <Link href="/rutinas" className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
          Cancelar
        </Link>
      )}
    </form>
  );
}
