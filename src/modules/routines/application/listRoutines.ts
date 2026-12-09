import type { ExerciseCatalog } from "../domain/ExerciseCatalog";
import type { Routine, RoutineStatus } from "../domain/Routine";
import type { RoutineRepository } from "../domain/RoutineRepository";

export interface RoutineDeps {
  repo: RoutineRepository;
  catalog: ExerciseCatalog;
  userId: string;
}

export async function listRoutines(deps: RoutineDeps, status: RoutineStatus): Promise<Routine[]> {
  return deps.repo.list(status);
}
