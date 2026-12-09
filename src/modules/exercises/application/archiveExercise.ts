import { err, ok, type Result } from "@/shared/lib/result";
import type { Exercise } from "../domain/Exercise";
import { exerciseIdSchema } from "../domain/exercise.schema";
import { exerciseError, type ExerciseError } from "../domain/exerciseErrors";
import type { ExerciseDeps } from "./listExercises";

export async function archiveExercise(deps: ExerciseDeps, id: string): Promise<Result<Exercise, ExerciseError>> {
  return setArchived(deps, id, true);
}

/** Restaurar falla con duplicate_name si ya hay un ejercicio activo con el mismo nombre. */
export async function restoreExercise(deps: ExerciseDeps, id: string): Promise<Result<Exercise, ExerciseError>> {
  const result = await setArchived(deps, id, false);
  if (!result.ok && result.error.code === "duplicate_name") {
    return err(
      exerciseError(
        "duplicate_name",
        "No se puede restaurar: ya tienes un ejercicio activo con ese nombre. Renómbralo o archívalo primero.",
      ),
    );
  }
  return result;
}

async function setArchived(
  deps: ExerciseDeps,
  id: string,
  archived: boolean,
): Promise<Result<Exercise, ExerciseError>> {
  if (!exerciseIdSchema.safeParse(id).success) return err(exerciseError("not_found"));
  const result = await deps.repo.setArchived(id, archived);
  return result.ok ? ok(result.value) : err(exerciseError(result.error.code));
}
