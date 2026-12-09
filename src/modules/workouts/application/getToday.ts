import { isoWeekday } from "@/shared/lib/dates/santiago";
import type { PlannedRoutine, SessionSummary } from "../domain/WorkoutSession";
import type { WorkoutDeps } from "./deps";

export interface TodayView {
  date: string;
  /** 1 = lunes ... 7 = domingo. */
  weekday: number;
  /** Rutinas activas asignadas a hoy. */
  planned: PlannedRoutine[];
  /** Sesiones de hoy, mas recientes primero. */
  sessions: SessionSummary[];
  weightStepKg: number;
}

export async function getToday(deps: WorkoutDeps): Promise<TodayView> {
  const weekday = isoWeekday(deps.today);
  const [planned, sessions, weightStepKg] = await Promise.all([
    deps.plan.listForWeekday(weekday),
    deps.repo.listSessionsOn(deps.today),
    deps.weightStep.get(),
  ]);
  return { date: deps.today, weekday, planned, sessions, weightStepKg };
}
