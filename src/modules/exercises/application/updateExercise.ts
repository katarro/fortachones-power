import { err, ok, type Result } from "@/shared/lib/result";
import type { Exercise } from "../domain/Exercise";
import { exerciseIdSchema, type ExerciseInput } from "../domain/exercise.schema";
import { exerciseError, type ExerciseError } from "../domain/exerciseErrors";
import type { ExerciseDeps } from "./listExercises";

export async function updateExercise(
  deps: ExerciseDeps,
  id: string,
  input: ExerciseInput,
): Promise<Result<Exercise, ExerciseError>> {
  if (!exerciseIdSchema.safeParse(id).success) return err(exerciseError("not_found"));
  const result = await deps.repo.update(id, input);
  return result.ok ? ok(result.value) : err(exerciseError(result.error.code));
}
