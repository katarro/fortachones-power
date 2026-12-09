import { requireUser } from "@/modules/auth";
import { createClient } from "@/shared/lib/supabase/server";
import type { RestTimerDeps } from "../application/deps";
import { SupabaseRestSecondsStore } from "../infrastructure/SupabaseRestSecondsStore";
import { SupabaseRestTimerRepository } from "../infrastructure/SupabaseRestTimerRepository";

/** Raiz de composicion: sesion (DAL) -> cliente Supabase -> puertos. Lee cookies: usar dentro de <Suspense> o una accion. */
export async function createRestTimerDeps(): Promise<RestTimerDeps> {
  const user = await requireUser();
  const client = await createClient();
  return {
    userId: user.id,
    seconds: new SupabaseRestSecondsStore(client, user.id),
    timers: new SupabaseRestTimerRepository(client),
  };
}
