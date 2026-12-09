import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProgressRepository } from "../domain/ProgressRepository";
import type { ProgressExercise, WeeklyAggregate } from "../domain/WeeklyPoint";

interface ExerciseRow {
  id: string;
  name: string;
  archived_at: string | null;
  workout_sets: { count: number }[];
}

interface AggregateRow {
  week_start: string;
  max_weight: number | string;
  volume: number | string;
}

/** La RLS limita todo al usuario; aqui no se repite el filtro por user_id. */
export class SupabaseProgressRepository implements ProgressRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listSelectableExercises(): Promise<ProgressExercise[]> {
    // Una consulta: el conteo embebido usa workout_sets_exercise_idx y evita N consultas por ejercicio archivado.
    const { data, error } = await this.client
      .from("exercises")
      .select("id, name, archived_at, workout_sets(count)")
      .order("name", { ascending: true });
    if (error) throw error;
    return (data as unknown as ExerciseRow[])
      .filter((r) => r.archived_at === null || (r.workout_sets[0]?.count ?? 0) > 0)
      .map((r) => ({ id: r.id, name: r.name, archived: r.archived_at !== null }));
  }

  async weeklyAggregate(exerciseId: string, from: string, to: string): Promise<WeeklyAggregate[]> {
    const { data, error } = await this.client.rpc("exercise_weekly_progress", {
      p_exercise_id: exerciseId,
      p_from: from,
      p_to: to,
    });
    if (error) throw error;
    return (data as AggregateRow[]).map((r) => ({
      weekStart: r.week_start,
      maxWeightKg: Number(r.max_weight),
      volumeKg: Number(r.volume),
    }));
  }
}
