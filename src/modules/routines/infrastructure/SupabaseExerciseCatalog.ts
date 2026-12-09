import type { SupabaseClient } from "@supabase/supabase-js";
import type { CatalogExercise, ExerciseCatalog } from "../domain/ExerciseCatalog";

interface CatalogRow {
  id: string;
  name: string;
  muscle_group: string;
}

const COLUMNS = "id, name, muscle_group";
const toCatalogExercise = (r: CatalogRow): CatalogExercise => ({ id: r.id, name: r.name, muscleGroup: r.muscle_group });

/** Lectura de `exercises`; la RLS limita todo al usuario autenticado. */
export class SupabaseExerciseCatalog implements ExerciseCatalog {
  constructor(private readonly client: SupabaseClient) {}

  async listActive(): Promise<CatalogExercise[]> {
    const { data, error } = await this.client
      .from("exercises")
      .select(COLUMNS)
      .is("archived_at", null)
      .order("name", { ascending: true });
    if (error) throw error;
    return (data as unknown as CatalogRow[]).map(toCatalogExercise);
  }

  async findActive(id: string): Promise<CatalogExercise | null> {
    const { data, error } = await this.client
      .from("exercises")
      .select(COLUMNS)
      .eq("id", id)
      .is("archived_at", null)
      .maybeSingle<CatalogRow>();
    if (error) throw error;
    return data ? toCatalogExercise(data) : null;
  }
}
