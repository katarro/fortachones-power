import type { SupabaseClient } from "@supabase/supabase-js";
import type { WeekPlanSource, WeekSessionSource } from "../domain/WeekRepository";
import type { ScheduledRoutine } from "../domain/WeekView";
import type { WorkoutSession } from "../domain/WorkoutSession";
import { PLAN_COLUMNS, SESSION_COLUMNS, toPlannedRoutine, toSession, type PlanRow, type SessionRow } from "./workoutMapper";

type ScheduledRow = PlanRow & { routine_days: { weekday: number }[] };

/**
 * Lecturas de la semana. Cada una es UNA consulta PostgREST con recursos embebidos (sin N+1);
 * la RLS limita todo al usuario, asi que no se repite el filtro por user_id.
 */
export class SupabaseWeekSource implements WeekPlanSource, WeekSessionSource {
  constructor(private readonly client: SupabaseClient) {}

  async listScheduled(): Promise<ScheduledRoutine[]> {
    // !inner descarta las rutinas sin dias; sin filtro sobre el embebido devuelve todos sus dias.
    const { data, error } = await this.client
      .from("routines")
      .select(`${PLAN_COLUMNS}, routine_days!inner(weekday)`)
      .is("archived_at", null)
      .order("name", { ascending: true });
    if (error) throw error;
    return (data as unknown as ScheduledRow[]).map((row) => ({
      plan: toPlannedRoutine(row),
      weekdays: row.routine_days.map((d) => d.weekday),
    }));
  }

  async listSessionsBetween(start: string, end: string): Promise<WorkoutSession[]> {
    // Usa el indice workout_sessions (user_id, performed_on desc, started_at desc).
    const { data, error } = await this.client
      .from("workout_sessions")
      .select(SESSION_COLUMNS)
      .gte("performed_on", start)
      .lte("performed_on", end)
      .order("performed_on", { ascending: true })
      .order("started_at", { ascending: false });
    if (error) throw error;
    return (data as unknown as SessionRow[]).map(toSession);
  }
}
