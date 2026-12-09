"use client";

import { useActionState } from "react";
import { initialActionState, type ActionState } from "@/shared/lib/formState";
import { Button, type ButtonProps } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";

interface RoutineActionButtonProps {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Valores enviados como campos ocultos (ids, direccion). */
  fields: Record<string, string>;
  label: string;
  /** Texto accesible que identifica el objetivo ("Archivar Pierna"). */
  ariaLabel: string;
  variant?: ButtonProps["variant"];
  disabled?: boolean;
  className?: string;
}

/** Boton de formulario para una accion de servidor sin campos propios (archivar, quitar, mover...). */
export function RoutineActionButton({
  action,
  fields,
  label,
  ariaLabel,
  variant = "secondary",
  disabled,
  className,
}: RoutineActionButtonProps) {
  const [state, formAction, pending] = useActionState(action, initialActionState);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" variant={variant} loading={pending} disabled={disabled} aria-label={ariaLabel} className={className}>
        {label}
      </Button>
      <FieldError>{state.status === "error" ? state.message : undefined}</FieldError>
    </form>
  );
}
