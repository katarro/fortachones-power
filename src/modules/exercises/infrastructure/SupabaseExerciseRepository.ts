import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { err, ok, type Result } from "@/shared/lib/result";
import type { Exercise, ExerciseData, ExerciseStatus } from "../domain/Exercise";
import type { ExerciseRepository, RepositoryError } from "../domain/ExerciseRepository";
import { EXERCISE_COLUMNS, toExercise, toRowData, type ExerciseRow } from "./exerciseMapper";

const UNIQUE_VIOLATION = "23505";

/** La RLS de la BD limita todo al usuario autenticado; aqui no se repite el filtro por user_id. */
export class SupabaseExerciseRepository implements ExerciseRepository {
  constructor(private readonly client: SupabaseClient) {}

  async list(status: ExerciseStatus): Promise<Exercise[]> {
    const query = this.client.from("exercises").select(EXERCISE_COLUMNS);
    const filtered = status === "active" ? query.is("archived_at", null) : query.not("archived_at", "is", null);
    const { data, error } = await filtered.order("name", { ascending: true });
    if (error) throw error;
    return (data as unknown as ExerciseRow[]).map(toExercise);
  }

  async findById(id: string): Promise<Exercise | null> {
    const { data, error } = await this.client
      .from("exercises")
      .select(EXERCISE_COLUMNS)
      .eq("id", id)
      .maybeSingle<ExerciseRow>();
    if (error) throw error;
    return data ? toExercise(data) : null;
  }

  async create(userId: string, data: ExerciseData): Promise<Result<Exercise, RepositoryError>> {
    const res = await this.client
      .from("exercises")
      .insert({ user_id: userId, ...toRowData(data) })
      .select(EXERCISE_COLUMNS)
      .single<ExerciseRow>();
    return this.toResult(res.data, res.error);
  }

  async update(id: string, data: ExerciseData): Promise<Result<Exercise, RepositoryError>> {
    const res = await this.client
      .from("exercises")
      .update(toRowData(data))
      .eq("id", id)
      .select(EXERCISE_COLUMNS)
      .maybeSingle<ExerciseRow>();
    return this.toResult(res.data, res.error);
  }

  async setArchived(id: string, archived: boolean): Promise<Result<Exercise, RepositoryError>> {
    const res = await this.client
      .from("exercises")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("id", id)
      .select(EXERCISE_COLUMNS)
      .maybeSingle<ExerciseRow>();
    return this.toResult(res.data, res.error);
  }

  private toResult(row: ExerciseRow | null, error: PostgrestError | null): Result<Exercise, RepositoryError> {
    if (error) {
      if (error.code === UNIQUE_VIOLATION) return err({ code: "duplicate_name" });
      throw error;
    }
    // update/select sin filas: no existe o RLS lo oculta (indistinguible a proposito).
    return row ? ok(toExercise(row)) : err({ code: "not_found" });
  }
}
