import type { PlannedRoutine } from "./WorkoutSession";

/**
 * Estado de un dia de la semana:
 * - rest: sin rutina asignada y sin series registradas.
 * - pending: hay rutina asignada y aun no se registra nada de ella.
 * - partial: se registro algo, pero no todos los ejercicios planificados.
 * - done: todos los ejercicios planificados tienen al menos una serie.
 * - free: sin rutina asignada, pero se entreno (sesion libre).
 */
export type DayStatus = "rest" | "pending" | "partial" | "done" | "free";

/** Ejercicio realizado en un dia (agregado de todas las sesiones del dia). */
export interface DoneExercise {
  exerciseId: string;
  name: string;
  setCount: number;
  /** Σ reps x kg, incluidos los dropsets. */
  volumeKg: number;
  /** Planificado ese dia por alguna rutina (false = ejercicio extra). */
  planned: boolean;
}

export interface DaySessionView {
  id: string;
  routineId: string | null;
  routineName: string | null;
  finishedAt: string | null;
  setCount: number;
  volumeKg: number;
}

export interface DayView {
  /** YYYY-MM-DD (Santiago). */
  date: string;
  /** 1 = lunes ... 7 = domingo. */
  weekday: number;
  isToday: boolean;
  status: DayStatus;
  /** Rutinas asignadas al dia, solo con ejercicios activos. */
  planned: PlannedRoutine[];
  sessions: DaySessionView[];
  /** Ejercicios con series ese dia (planificados primero, luego extras). */
  exercises: DoneExercise[];
  totals: { exerciseCount: number; setCount: number; volumeKg: number };
}

export interface WeekView {
  start: string;
  end: string;
  /** Siempre 7 dias, lunes a domingo. */
  days: DayView[];
  /** La semana contiene a hoy. */
  isCurrent: boolean;
  prevStart: string;
  nextStart: string;
  totals: { sessionCount: number; setCount: number; volumeKg: number; trainedDays: number };
}

/** Rutina activa con los dias ISO (1-7) en que se hace. */
export interface ScheduledRoutine {
  plan: PlannedRoutine;
  weekdays: number[];
}
