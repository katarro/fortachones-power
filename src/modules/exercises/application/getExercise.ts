import { err, ok, type Result } from "@/shared/lib/result";
import type { Exercise } from "../domain/Exercise";
import { exerciseIdSchema } from "../domain/exercise.schema";
import { exerciseError, type ExerciseError } from "../domain/exerciseErrors";
import type { ExerciseDeps } from "./listExercises";

/** Un id mal formado o ajeno es indistinguible de uno inexistente (not_found). */
export async function getExercise(deps: ExerciseDeps, id: string): Promise<Result<Exercise, ExerciseError>> {
  if (!exerciseIdSchema.safeParse(id).success) return err(exerciseError("not_found"));
  const found = await deps.repo.findById(id);
  return found ? ok(found) : err(exerciseError("not_found"));
}
