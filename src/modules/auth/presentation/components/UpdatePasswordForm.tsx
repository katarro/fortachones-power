"use client";

import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { updatePasswordAction } from "../actions";
import { AuthFormMessage } from "./AuthFormMessage";

export function UpdatePasswordForm() {
  const [state, formAction, pending] = useActionState(updatePasswordAction, initialActionState);
  const e = state.fieldErrors ?? {};

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <Input
        label="Nueva contraseña"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="Mínimo 8 caracteres."
        error={e.password}
      />
      <Input
        label="Repite la contraseña"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        error={e.confirmPassword}
      />
      <AuthFormMessage state={state} />
      <Button type="submit" size="lg" fullWidth loading={pending}>
        Guardar contraseña
      </Button>
    </form>
  );
}
