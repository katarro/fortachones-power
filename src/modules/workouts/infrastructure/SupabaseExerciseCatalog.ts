import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExerciseCatalog } from "../domain/WorkoutRepository";
import type { CatalogExercise } from "../domain/WorkoutSession";

interface CatalogRow {
  id: string;
  name: string;
  muscle_group: string;
}

/** Lectura de `exercises` activos; la RLS limita todo al usuario autenticado. */
export class SupabaseExerciseCatalog implements ExerciseCatalog {
  constructor(private readonly client: SupabaseClient) {}

  async listActive(): Promise<CatalogExercise[]> {
    const { data, error } = await this.client
      .from("exercises")
      .select("id, name, muscle_group")
      .is("archived_at", null)
      .order("name", { ascending: true });
    if (error) throw error;
    return (data as unknown as CatalogRow[]).map((r) => ({ id: r.id, name: r.name, muscleGroup: r.muscle_group }));
  }
}
