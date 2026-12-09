export interface RoutineExercise {
  /** Id del ejercicio (no de la fila de routine_exercises). */
  exerciseId: string;
  /** 1..n, ascendente. */
  position: number;
  name: string;
  /** Valor de la lista cerrada de grupos musculares (ver modulo exercises). */
  muscleGroup: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  /** El ejercicio se archivo despues de agregarlo: se oculta de lo planificado. */
  archived: boolean;
}

export interface Routine {
  id: string;
  name: string;
  /** ISO 8601 o null si esta activa. */
  archivedAt: string | null;
  /** Dias ISO 1-7, ordenados y sin repetir. */
  weekdays: number[];
  /** Todos los ejercicios guardados (incluye archivados), ordenados por position. */
  exercises: RoutineExercise[];
}

/** Datos editables de una rutina (ya validados). */
export interface RoutineData {
  name: string;
  weekdays: number[];
}

export type RoutineStatus = "active" | "archived";

export type MoveDirection = "up" | "down";

/** Lo que se planifica de verdad: sin ejercicios archivados. */
export function plannedExercises(routine: Pick<Routine, "exercises">): RoutineExercise[] {
  return routine.exercises.filter((e) => !e.archived);
}

/**
 * Nuevo orden de ids tras mover uno una posicion. Devuelve null si el id no esta en la lista;
 * si ya esta en el borde devuelve el mismo orden.
 */
export function moveInOrder(ids: readonly string[], id: string, direction: MoveDirection): string[] | null {
  const from = ids.indexOf(id);
  if (from === -1) return null;
  const to = direction === "up" ? from - 1 : from + 1;
  const next = [...ids];
  if (to < 0 || to >= next.length) return next;
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
