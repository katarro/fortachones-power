import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/shared/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string | null;
}

/** Usuario de la sesion (valida el JWT con getClaims) o null. Leer cookies: usar dentro de <Suspense>. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // getClaims() lee la hora (expiracion del JWT): debe ejecutarse en tiempo de request, no en el prerender.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub, email: typeof data.claims.email === "string" ? data.claims.email : null };
});

/** DAL: exige sesion; sin ella redirige a /entrar. Llamar en cada pagina/accion privada. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar");
  return user;
}

/** Nombre a mostrar del perfil (RLS: solo el propio). */
export async function getDisplayName(user: SessionUser): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
  return data?.display_name ?? user.email?.split("@")[0] ?? "Atleta";
}
