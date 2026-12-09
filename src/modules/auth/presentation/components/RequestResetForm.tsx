"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { requestResetAction } from "../actions";
import { AuthFormMessage } from "./AuthFormMessage";

export function RequestResetForm() {
  const [state, formAction, pending] = useActionState(requestResetAction, initialActionState);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <AuthFormMessage state={state} />
      <Button type="submit" size="lg" fullWidth loading={pending}>
        Enviar enlace
      </Button>
      <p className="text-center text-sm">
        <Link href="/entrar" className="underline underline-offset-4">
          Volver a entrar
        </Link>
      </p>
    </form>
  );
}
