"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { signUpAction } from "../actions";
import { AuthFormMessage } from "./AuthFormMessage";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, initialActionState);
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <Input label="Nombre" name="displayName" autoComplete="name" defaultValue={v.displayName} error={e.displayName} />
      <Input label="Email" name="email" type="email" autoComplete="email" defaultValue={v.email} error={e.email} />
      <Input
        label="Contraseña"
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
        Crear cuenta
      </Button>
      <p className="text-center text-sm">
        ¿Ya tienes cuenta?{" "}
        <Link href="/entrar" className="font-bold underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </form>
  );
}
