import { err, ok, type Result } from "@/shared/lib/result";
import type { Exercise } from "../domain/Exercise";
import type { ExerciseInput } from "../domain/exercise.schema";
import { exerciseError, type ExerciseError } from "../domain/exerciseErrors";
import type { ExerciseDeps } from "./listExercises";

export async function createExercise(
  deps: ExerciseDeps,
  input: ExerciseInput,
): Promise<Result<Exercise, ExerciseError>> {
  const result = await deps.repo.create(deps.userId, input);
  return result.ok ? ok(result.value) : err(exerciseError(result.error.code));
}
