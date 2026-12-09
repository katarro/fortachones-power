"use server";

import { redirect } from "next/navigation";
import { getEnv } from "@/shared/config/env";
import { readFormFields, toFieldErrors, type ActionState } from "@/shared/lib/formState";
import { createClient } from "@/shared/lib/supabase/server";
import { requestPasswordReset } from "../application/requestPasswordReset";
import { signIn } from "../application/signIn";
import { signOut } from "../application/signOut";
import { signUp } from "../application/signUp";
import { updatePassword } from "../application/updatePassword";
import { GENERIC_AUTH_MESSAGE } from "../domain/authErrors";
import { sanitizeNext } from "../domain/redirect";
import { requestResetSchema, signInSchema, signUpSchema, updatePasswordSchema } from "../domain/schemas";
import { SupabaseAuthGateway } from "../infrastructure/SupabaseAuthGateway";
import { getSessionUser } from "../infrastructure/requireUser";

// Raiz de composicion: cliente Supabase -> gateway -> caso de uso.
async function createGateway() {
  return new SupabaseAuthGateway(await createClient());
}

const unexpected = (values?: Record<string, string>): ActionState => ({
  status: "error",
  message: GENERIC_AUTH_MESSAGE,
  values,
});

export async function signUpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = readFormFields(formData, ["displayName", "email", "password", "confirmPassword"]);
  const values = { displayName: raw.displayName, email: raw.email };
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  }

  let result;
  try {
    result = await signUp({ gateway: await createGateway(), siteUrl: getEnv().NEXT_PUBLIC_SITE_URL }, parsed.data);
  } catch (e) {
    console.error("[auth] signUpAction", e);
    return unexpected(values);
  }

  if (!result.ok) return { status: "error", message: result.error.message, values };
  if (!result.value.needsEmailConfirmation) redirect("/hoy");
  return {
    status: "success",
    message: `Te enviamos un correo a ${parsed.data.email}. Abre el enlace para confirmar tu cuenta y entrar.`,
  };
}

export async function signInAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = readFormFields(formData, ["email", "password", "next"]);
  const values = { email: raw.email };
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  }

  let result;
  try {
    result = await signIn({ gateway: await createGateway() }, parsed.data);
  } catch (e) {
    console.error("[auth] signInAction", e);
    return unexpected(values);
  }

  if (!result.ok) return { status: "error", message: result.error.message, values };
  redirect(sanitizeNext(raw.next));
}

export async function requestResetAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = readFormFields(formData, ["email"]);
  const values = { email: raw.email };
  const parsed = requestResetSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  }

  let result;
  try {
    result = await requestPasswordReset(
      { gateway: await createGateway(), siteUrl: getEnv().NEXT_PUBLIC_SITE_URL },
      parsed.data,
    );
  } catch (e) {
    console.error("[auth] requestResetAction", e);
    return unexpected(values);
  }

  if (!result.ok) return { status: "error", message: result.error.message, values };
  return {
    status: "success",
    message: "Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña.",
  };
}

export async function updatePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) redirect("/recuperar");

  const raw = readFormFields(formData, ["password", "confirmPassword"]);
  const parsed = updatePasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  }

  let result;
  try {
    result = await updatePassword({ gateway: await createGateway() }, parsed.data);
  } catch (e) {
    console.error("[auth] updatePasswordAction", e);
    return unexpected();
  }

  if (!result.ok) return { status: "error", message: result.error.message };
  redirect("/hoy");
}

export async function signOutAction(): Promise<void> {
  try {
    await signOut({ gateway: await createGateway() });
  } catch (e) {
    console.error("[auth] signOutAction", e);
  }
  redirect("/entrar");
}
