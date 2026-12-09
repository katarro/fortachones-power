import type { Result } from "@/shared/lib/result";
import type { Exercise, ExerciseData, ExerciseStatus } from "./Exercise";
import type { ExerciseErrorCode } from "./exerciseErrors";

/** Fallo esperado del repositorio. Los fallos de infraestructura se lanzan como excepcion. */
export type RepositoryError = { code: ExerciseErrorCode };

/** Puerto de persistencia. Lo implementa Supabase en infrastructure y una version en memoria en los tests. */
export interface ExerciseRepository {
  /** Ordenados por nombre. */
  list(status: ExerciseStatus): Promise<Exercise[]>;
  findById(id: string): Promise<Exercise | null>;
  create(userId: string, data: ExerciseData): Promise<Result<Exercise, RepositoryError>>;
  update(id: string, data: ExerciseData): Promise<Result<Exercise, RepositoryError>>;
  /** Archiva (true) o restaura (false). not_found si no existe o no es del usuario. */
  setArchived(id: string, archived: boolean): Promise<Result<Exercise, RepositoryError>>;
}
