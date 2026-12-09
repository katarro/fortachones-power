import { requireUser } from "@/modules/auth";
import { createClient } from "@/shared/lib/supabase/server";
import type { RoutineDeps } from "../application/listRoutines";
import { SupabaseExerciseCatalog } from "../infrastructure/SupabaseExerciseCatalog";
import { SupabaseRoutineRepository } from "../infrastructure/SupabaseRoutineRepository";

/** Raiz de composicion: sesion (DAL) -> cliente Supabase -> repositorio/catalogo. Lee cookies: usar dentro de <Suspense> o de una accion. */
export async function createRoutineDeps(): Promise<RoutineDeps> {
  const user = await requireUser();
  const client = await createClient();
  return { userId: user.id, repo: new SupabaseRoutineRepository(client), catalog: new SupabaseExerciseCatalog(client) };
}
