import type { Result } from "@/shared/lib/result";
import type { WorkoutErrorCode } from "./workoutErrors";
import type {
  CatalogExercise,
  PlannedRoutine,
  SessionSummary,
  SetDrop,
  SetValues,
  WorkoutSession,
  WorkoutSet,
} from "./WorkoutSession";

/** Fallo esperado del repositorio. Los fallos de infraestructura se lanzan como excepcion. */
export type RepositoryError = { code: WorkoutErrorCode };

/** Puerto de persistencia de lo realizado. Lo implementa Supabase y una version en memoria en los tests. */
export interface WorkoutRepository {
  /** Sesiones de una fecha, mas recientes primero. */
  listSessionsOn(date: string): Promise<SessionSummary[]>;
  /** Con sus series y bajadas. null si no existe o no es del usuario. */
  findSession(id: string): Promise<WorkoutSession | null>;
  /** Sesion abierta (sin terminar) de esa fecha y rutina (null = libre), la mas reciente. */
  findOpenSession(date: string, routineId: string | null): Promise<SessionSummary | null>;
  createSession(data: { routineId: string | null; performedOn: string }): Promise<Result<{ id: string }, RepositoryError>>;
  updateSession(id: string, data: { performedOn: string; notes: string | null }): Promise<Result<void, RepositoryError>>;
  /** Termina (true) o reabre (false) la sesion. */
  setFinished(id: string, finished: boolean): Promise<Result<void, RepositoryError>>;
  /** Borra la sesion con sus series y bajadas. */
  deleteSession(id: string): Promise<Result<void, RepositoryError>>;

  /** exercise_unavailable si esta archivado o no existe; conflict si otra serie tomo la posicion. */
  addSet(
    sessionId: string,
    exerciseId: string,
    position: number,
    values: SetValues,
  ): Promise<Result<WorkoutSet["id"], RepositoryError>>;
  updateSet(setId: string, values: SetValues): Promise<Result<void, RepositoryError>>;
  /** Borra la serie con sus bajadas. */
  deleteSet(setId: string): Promise<Result<void, RepositoryError>>;

  addDrop(setId: string, position: number, values: SetValues): Promise<Result<SetDrop["id"], RepositoryError>>;
  updateDrop(dropId: string, values: SetValues): Promise<Result<void, RepositoryError>>;
  deleteDrop(dropId: string): Promise<Result<void, RepositoryError>>;

  /**
   * Todas las series (por posicion) del ultimo entrenamiento previo de cada ejercicio, excluyendo la sesion
   * indicada. Ejercicios sin historial no aparecen.
   */
  lastSets(exerciseIds: string[], excludeSessionId: string): Promise<Record<string, SetValues[]>>;
}

/** Rutinas planificadas (solo lectura). Lo implementa Supabase leyendo routines y sus relaciones. */
export interface RoutinePlanSource {
  /** Rutinas activas asignadas a un dia ISO (1-7), por nombre. */
  listForWeekday(weekday: number): Promise<PlannedRoutine[]>;
  /** Rutina activa por id; null si no existe, esta archivada o no es del usuario. */
  findActive(id: string): Promise<PlannedRoutine | null>;
}

/** Ejercicios activos del usuario (solo lectura). */
export interface ExerciseCatalog {
  listActive(): Promise<CatalogExercise[]>;
}

/** Paso configurable de los botones +/- del peso (profiles.weight_step_kg). */
export interface WeightStepStore {
  get(): Promise<number>;
  set(stepKg: number): Promise<void>;
}
