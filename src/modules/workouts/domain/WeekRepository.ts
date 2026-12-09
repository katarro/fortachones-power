import type { ScheduledRoutine } from "./WeekView";
import type { WorkoutSession } from "./WorkoutSession";

/** Lectura de lo planificado para toda la semana en una sola consulta (rutinas activas con sus dias). */
export interface WeekPlanSource {
  /** Rutinas activas que tienen al menos un dia asignado. */
  listScheduled(): Promise<ScheduledRoutine[]>;
}

/** Lectura de lo realizado en un rango de fechas (inclusive) en una sola consulta. */
export interface WeekSessionSource {
  /** Sesiones con series y bajadas cuyo performed_on esta entre start y end. */
  listSessionsBetween(start: string, end: string): Promise<WorkoutSession[]>;
}
