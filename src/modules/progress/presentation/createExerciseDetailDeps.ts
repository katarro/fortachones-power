import { requireUser } from "@/modules/auth";
import { createClient } from "@/shared/lib/supabase/server";
import type { ExerciseDetailDeps } from "../application/getExerciseDetail";
import { SupabaseExerciseDetailRepository } from "../infrastructure/SupabaseExerciseDetailRepository";

/** Raiz de composicion del detalle. Lee cookies: usar dentro de <Suspense>. Exige sesion (DAL). */
export async function createExerciseDetailDeps(): Promise<ExerciseDetailDeps> {
  await requireUser();
  return { repo: new SupabaseExerciseDetailRepository(await createClient()) };
}
