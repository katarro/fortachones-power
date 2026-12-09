import { err, ok, type Result } from "@/shared/lib/result";
import { exerciseIdSchema, routineIdSchema } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

/** Quita el ejercicio de la rutina (incluso si esta archivado). No borra el ejercicio. */
export async function removeExerciseFromRoutine(
  deps: RoutineDeps,
  routineId: string,
  exerciseId: string,
): Promise<Result<void, RoutineError>> {
  if (!routineIdSchema.safeParse(routineId).success || !exerciseIdSchema.safeParse(exerciseId).success) {
    return err(routineError("not_found"));
  }
  const result = await deps.repo.removeExercise(routineId, exerciseId);
  return result.ok ? ok(undefined) : err(routineError(result.error.code));
}
