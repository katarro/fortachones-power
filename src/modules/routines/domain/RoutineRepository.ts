import type { Result } from "@/shared/lib/result";
import type { Routine, RoutineData, RoutineStatus } from "./Routine";
import type { RoutineErrorCode } from "./routineErrors";

/** Fallo esperado del repositorio. Los fallos de infraestructura se lanzan como excepcion. */
export type RepositoryError = { code: RoutineErrorCode };

/** Puerto de persistencia. Lo implementa Supabase en infrastructure y una version en memoria en los tests. */
export interface RoutineRepository {
  /** Ordenadas por nombre, con dias y ejercicios. */
  list(status: RoutineStatus): Promise<Routine[]>;
  findById(id: string): Promise<Routine | null>;
  /** Crea la rutina y asigna sus dias. */
  create(userId: string, data: RoutineData): Promise<Result<Routine, RepositoryError>>;
  /** Cambia nombre y reemplaza los dias. */
  update(id: string, data: RoutineData): Promise<Result<Routine, RepositoryError>>;
  /** Archiva (true) o restaura (false). */
  setArchived(id: string, archived: boolean): Promise<Result<Routine, RepositoryError>>;
  delete(id: string): Promise<Result<void, RepositoryError>>;
  /** Agrega al final. duplicate_exercise si ya esta; exercise_unavailable si esta archivado o no existe. */
  addExercise(routineId: string, exerciseId: string): Promise<Result<void, RepositoryError>>;
  removeExercise(routineId: string, exerciseId: string): Promise<Result<void, RepositoryError>>;
  /** `orderedExerciseIds` debe tener exactamente los ejercicios de la rutina; si no, invalid_order. */
  reorderExercises(routineId: string, orderedExerciseIds: string[]): Promise<Result<void, RepositoryError>>;
}
