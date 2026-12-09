import type { SupabaseClient } from "@supabase/supabase-js";
import type { RoutinePlanSource } from "../domain/WorkoutRepository";
import type { PlannedRoutine } from "../domain/WorkoutSession";
import { PLAN_COLUMNS, toPlannedRoutine, type PlanRow } from "./workoutMapper";

/** Lectura de lo planificado (routines, routine_days, routine_exercises); la RLS limita todo al usuario. */
export class SupabaseRoutinePlanSource implements RoutinePlanSource {
  constructor(private readonly client: SupabaseClient) {}

  async listForWeekday(weekday: number): Promise<PlannedRoutine[]> {
    // !inner filtra las rutinas por el dia sin traer los demas dias.
    const { data, error } = await this.client
      .from("routines")
      .select(`${PLAN_COLUMNS}, routine_days!inner(weekday)`)
      .is("archived_at", null)
      .eq("routine_days.weekday", weekday)
      .order("name", { ascending: true });
    if (error) throw error;
    return (data as unknown as PlanRow[]).map(toPlannedRoutine);
  }

  async findActive(id: string): Promise<PlannedRoutine | null> {
    const { data, error } = await this.client
      .from("routines")
      .select(PLAN_COLUMNS)
      .eq("id", id)
      .is("archived_at", null)
      .maybeSingle<PlanRow>();
    if (error) throw error;
    return data ? toPlannedRoutine(data) : null;
  }
}
