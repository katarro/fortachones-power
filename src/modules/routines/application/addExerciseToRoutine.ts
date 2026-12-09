import { err, ok, type Result } from "@/shared/lib/result";
import { exerciseIdSchema, routineIdSchema } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

/** Agrega al final un ejercicio ACTIVO del usuario. Sin duplicados dentro de la rutina. */
export async function addExerciseToRoutine(
  deps: RoutineDeps,
  routineId: string,
  exerciseId: string,
): Promise<Result<void, RoutineError>> {
  if (!routineIdSchema.safeParse(routineId).success) return err(routineError("not_found"));
  if (!exerciseIdSchema.safeParse(exerciseId).success) return err(routineError("exercise_unavailable"));

  const exercise = await deps.catalog.findActive(exerciseId);
  if (!exercise) return err(routineError("exercise_unavailable"));

  const result = await deps.repo.addExercise(routineId, exerciseId);
  return result.ok ? ok(undefined) : err(routineError(result.error.code));
}
