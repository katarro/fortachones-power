import { err, ok, type Result } from "@/shared/lib/result";
import type { CatalogExercise } from "../domain/ExerciseCatalog";
import { routineIdSchema } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

/** Ejercicios activos que aun no estan en la rutina. */
export async function listAddableExercises(
  deps: RoutineDeps,
  routineId: string,
): Promise<Result<CatalogExercise[], RoutineError>> {
  if (!routineIdSchema.safeParse(routineId).success) return err(routineError("not_found"));
  const [routine, active] = await Promise.all([deps.repo.findById(routineId), deps.catalog.listActive()]);
  if (!routine) return err(routineError("not_found"));
  const used = new Set(routine.exercises.map((e) => e.exerciseId));
  return ok(active.filter((e) => !used.has(e.id)));
}
