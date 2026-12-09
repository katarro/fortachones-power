import { err, ok, type Result } from "@/shared/lib/result";
import { moveInOrder, type MoveDirection } from "../domain/Routine";
import { exerciseIdSchema, routineIdSchema } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

/** Sube o baja un ejercicio una posicion. En el borde no hace nada (no es error). */
export async function moveRoutineExercise(
  deps: RoutineDeps,
  routineId: string,
  exerciseId: string,
  direction: MoveDirection,
): Promise<Result<void, RoutineError>> {
  if (!routineIdSchema.safeParse(routineId).success || !exerciseIdSchema.safeParse(exerciseId).success) {
    return err(routineError("not_found"));
  }
  const routine = await deps.repo.findById(routineId);
  if (!routine) return err(routineError("not_found"));

  const current = routine.exercises.map((e) => e.exerciseId);
  const next = moveInOrder(current, exerciseId, direction);
  if (!next) return err(routineError("not_found"));
  if (next.every((id, i) => id === current[i])) return ok(undefined);

  const result = await deps.repo.reorderExercises(routineId, next);
  return result.ok ? ok(undefined) : err(routineError(result.error.code));
}
