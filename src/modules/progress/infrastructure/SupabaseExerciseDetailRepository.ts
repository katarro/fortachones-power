import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExerciseInfo, HistorySession, SessionPeak } from "../domain/ExerciseDetail";
import type { ExerciseDetailRepository } from "../domain/ExerciseDetailRepository";

interface ExerciseRow {
  id: string;
  name: string;
  muscle_group: string;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  archived_at: string | null;
}

interface LiftJson {
  position: number;
  reps: number;
  weight_kg: number | string;
}

interface HistoryRow {
  session_id: string;
  performed_on: string;
  started_at: string;
  sets: (LiftJson & { drops: LiftJson[] })[];
}

interface PeakRow {
  session_id: string;
  performed_on: string;
  started_at: string;
  weight_kg: number | string;
  reps: number;
}

const lift = (l: LiftJson) => ({ position: l.position, reps: l.reps, weightKg: Number(l.weight_kg) });

/** La RLS limita todo al usuario; aqui no se repite el filtro por user_id. */
export class SupabaseExerciseDetailRepository implements ExerciseDetailRepository {
  constructor(private readonly client: SupabaseClient) {}

  async findExercise(id: string): Promise<ExerciseInfo | null> {
    const { data, error } = await this.client
      .from("exercises")
      .select("id, name, muscle_group, target_sets, target_reps_min, target_reps_max, archived_at")
      .eq("id", id)
      .maybeSingle<ExerciseRow>();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      name: data.name,
      muscleGroup: data.muscle_group,
      targetSets: data.target_sets,
      targetRepsMin: data.target_reps_min,
      targetRepsMax: data.target_reps_max,
      archived: data.archived_at !== null,
    };
  }

  async sessionPeaks(exerciseId: string): Promise<SessionPeak[]> {
    const { data, error } = await this.client.rpc("exercise_session_peaks", { p_exercise_id: exerciseId });
    if (error) throw error;
    return (data as PeakRow[]).map((r) => ({
      sessionId: r.session_id,
      performedOn: r.performed_on,
      startedAt: r.started_at,
      weightKg: Number(r.weight_kg),
      reps: r.reps,
    }));
  }

  async historyPage(exerciseId: string, limit: number, afterSessionId: string | null): Promise<HistorySession[]> {
    // Una sola consulta: sesiones paginadas con series y dropsets embebidos (sin N+1).
    const { data, error } = await this.client.rpc("exercise_history", {
      p_exercise_id: exerciseId,
      p_limit: limit,
      p_after_session_id: afterSessionId,
    });
    if (error) throw error;
    return (data as HistoryRow[]).map((r) => ({
      sessionId: r.session_id,
      performedOn: r.performed_on,
      startedAt: r.started_at,
      sets: r.sets.map((s) => ({ ...lift(s), drops: s.drops.map(lift) })),
    }));
  }
}
