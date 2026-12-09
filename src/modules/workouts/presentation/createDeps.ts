import { requireUser } from "@/modules/auth";
import { currentSantiagoDate } from "@/shared/lib/dates/now";
import { createClient } from "@/shared/lib/supabase/server";
import type { WorkoutDeps } from "../application/deps";
import { SupabaseExerciseCatalog } from "../infrastructure/SupabaseExerciseCatalog";
import { SupabaseRoutinePlanSource } from "../infrastructure/SupabaseRoutinePlanSource";
import { SupabaseWeightStepStore } from "../infrastructure/SupabaseWeightStepStore";
import { SupabaseWorkoutRepository } from "../infrastructure/SupabaseWorkoutRepository";

/**
 * Raiz de composicion: sesion (DAL) -> cliente Supabase -> repositorios, y la fecha de hoy en Santiago
 * calculada en el servidor. Lee cookies y reloj: usar dentro de <Suspense> o de una accion.
 */
export async function createWorkoutDeps(): Promise<WorkoutDeps> {
  const user = await requireUser();
  const client = await createClient();
  return {
    userId: user.id,
    today: await currentSantiagoDate(),
    repo: new SupabaseWorkoutRepository(client),
    plan: new SupabaseRoutinePlanSource(client),
    catalog: new SupabaseExerciseCatalog(client),
    weightStep: new SupabaseWeightStepStore(client, user.id),
  };
}
