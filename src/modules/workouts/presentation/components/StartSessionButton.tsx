"use client";

import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button, type ButtonProps } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import { startSessionAction } from "../actions";

/** Inicia una sesion de hoy (de una rutina o libre) y abre su pantalla. routineId vacio = libre. */
export function StartSessionButton({
  routineId,
  label,
  variant = "primary",
}: {
  routineId: string;
  label: string;
  variant?: ButtonProps["variant"];
}) {
  const [state, formAction, pending] = useActionState(startSessionAction, initialActionState);
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="routineId" value={routineId} />
      <Button type="submit" size="lg" fullWidth variant={variant} loading={pending}>
        {label}
      </Button>
      <FieldError>{state.status === "error" ? state.message : undefined}</FieldError>
    </form>
  );
}
