import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPushServerEnv } from "@/shared/config/serverEnv";

/**
 * Cliente con la service role key: BYPASEA RLS. Solo para el dispatcher del servidor.
 * Nunca importar desde componentes cliente ni exponer la clave con prefijo NEXT_PUBLIC.
 */
export function createAdminClient(): SupabaseClient {
  if (typeof window !== "undefined") throw new Error("createAdminClient no puede usarse en el navegador");
  const env = getPushServerEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
