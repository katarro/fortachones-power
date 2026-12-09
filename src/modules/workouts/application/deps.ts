import type { ExerciseCatalog, RoutinePlanSource, WeightStepStore, WorkoutRepository } from "../domain/WorkoutRepository";

/** Puertos y contexto de los casos de uso. `today` = fecha de Santiago ya calculada en el servidor (YYYY-MM-DD). */
export interface WorkoutDeps {
  repo: WorkoutRepository;
  plan: RoutinePlanSource;
  catalog: ExerciseCatalog;
  weightStep: WeightStepStore;
  userId: string;
  today: string;
}
