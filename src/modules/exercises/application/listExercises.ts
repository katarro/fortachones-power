import type { Exercise, ExerciseStatus } from "../domain/Exercise";
import type { ExerciseRepository } from "../domain/ExerciseRepository";

export interface ExerciseDeps {
  repo: ExerciseRepository;
  userId: string;
}

export async function listExercises(deps: ExerciseDeps, status: ExerciseStatus): Promise<Exercise[]> {
  return deps.repo.list(status);
}
