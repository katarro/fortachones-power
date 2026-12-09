"use client";

import { useActionState } from "react";
import { initialActionState, type ActionState } from "@/shared/lib/formState";
import { Button, type ButtonProps } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";

interface WorkoutActionButtonProps {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Valores enviados como campos ocultos (ids). */
  fields: Record<string, string>;
  label: string;
  /** Texto accesible que identifica el objetivo ("Borrar serie 2 de Sentadilla"). */
  ariaLabel: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  fullWidth?: boolean;
  className?: string;
}

/** Boton de formulario para una accion de servidor sin campos propios (borrar, terminar, iniciar...). */
export function WorkoutActionButton({
  action,
  fields,
  label,
  ariaLabel,
  variant = "secondary",
  size,
  fullWidth,
  className,
}: WorkoutActionButtonProps) {
  const [state, formAction, pending] = useActionState(action, initialActionState);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" variant={variant} size={size} fullWidth={fullWidth} loading={pending} aria-label={ariaLabel} className={className}>
        {label}
      </Button>
      <FieldError>{state.status === "error" ? state.message : undefined}</FieldError>
    </form>
  );
}
