"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { signInAction } from "../actions";
import { AuthFormMessage } from "./AuthFormMessage";

export function SignInForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(signInAction, initialActionState);
  const e = state.fieldErrors ?? {};

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Input label="Email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} error={e.email} />
      <Input label="Contraseña" name="password" type="password" autoComplete="current-password" error={e.password} />
      <AuthFormMessage state={state} />
      <Button type="submit" size="lg" fullWidth loading={pending}>
        Entrar
      </Button>
      <div className="flex flex-col items-center gap-2 text-sm">
        <Link href="/recuperar" className="underline underline-offset-4">
          ¿Olvidaste tu contraseña?
        </Link>
        <p>
          ¿No tienes cuenta?{" "}
          <Link href="/crear-cuenta" className="font-bold underline underline-offset-4">
            Crear cuenta
          </Link>
        </p>
      </div>
    </form>
  );
}
