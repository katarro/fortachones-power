export interface SetDrop {
  id: string;
  /** 1..10, ascendente. */
  position: number;
  reps: number;
  weightKg: number;
}

export interface WorkoutSet {
  id: string;
  exerciseId: string;
  exerciseName: string;
  /** Grupo muscular del ejercicio (texto de la lista cerrada). */
  muscleGroup: string;
  /** Posicion dentro de (sesion, ejercicio), 1..n. */
  position: number;
  reps: number;
  weightKg: number;
  /** ISO 8601. Ordena los ejercicios libres por el momento de su primera serie. */
  createdAt: string;
  /** El ejercicio se archivo despues de registrar la serie. */
  exerciseArchived: boolean;
  drops: SetDrop[];
}

export interface WorkoutSession {
  id: string;
  /** null = sesion libre (o la rutina se borro despues). */
  routineId: string | null;
  routineName: string | null;
  /** Fecha local de Santiago, YYYY-MM-DD. */
  performedOn: string;
  startedAt: string;
  /** null = sesion abierta. */
  finishedAt: string | null;
  notes: string | null;
  /** Todas las series; sin orden garantizado entre ejercicios. */
  sets: WorkoutSet[];
}

/** Fila resumida para listas ("sesiones de hoy"). */
export interface SessionSummary {
  id: string;
  routineId: string | null;
  routineName: string | null;
  performedOn: string;
  startedAt: string;
  finishedAt: string | null;
  setCount: number;
}

/** Reps y peso de una serie (o bajada), ya validados. */
export interface SetValues {
  reps: number;
  weightKg: number;
}

/** Ejercicio planificado por una rutina (solo activos). Objetivos ya resueltos (override o los del ejercicio). */
export interface PlannedExercise {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
}

export interface PlannedRoutine {
  id: string;
  name: string;
  /** Solo ejercicios activos, en el orden de la rutina. */
  exercises: PlannedExercise[];
}

/** Ejercicio activo elegible para una sesion libre. */
export interface CatalogExercise {
  id: string;
  name: string;
  muscleGroup: string;
}

export const MAX_DROPS_PER_SET = 10;
