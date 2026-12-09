import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { err, ok, type Result } from "@/shared/lib/result";
import type { Routine, RoutineData, RoutineStatus } from "../domain/Routine";
import type { RepositoryError, RoutineRepository } from "../domain/RoutineRepository";
import { ROUTINE_COLUMNS, toRoutine, type RoutineRow } from "./routineMapper";

const UNIQUE_VIOLATION = "23505";
const FK_VIOLATION = "23503";
const NO_DATA_FOUND = "P0002";
const INVALID_PARAMETER = "22023";
const RAISE_EXCEPTION = "P0001";

// Nombres de constraint definidos en la migracion create_routines.
const ROUTINE_EXERCISE_UNIQUE = "routine_exercises_routine_exercise_key";
const ROUTINE_FK = "routine_exercises_routine_fk";
const EXERCISE_FK = "routine_exercises_exercise_fk";

/** La RLS de la BD limita todo al usuario autenticado; aqui no se repite el filtro por user_id. */
export class SupabaseRoutineRepository implements RoutineRepository {
  constructor(private readonly client: SupabaseClient) {}

  async list(status: RoutineStatus): Promise<Routine[]> {
    const query = this.client.from("routines").select(ROUTINE_COLUMNS);
    const filtered = status === "active" ? query.is("archived_at", null) : query.not("archived_at", "is", null);
    const { data, error } = await filtered.order("name", { ascending: true });
    if (error) throw error;
    return (data as unknown as RoutineRow[]).map(toRoutine);
  }

  async findById(id: string): Promise<Routine | null> {
    const { data, error } = await this.client
      .from("routines")
      .select(ROUTINE_COLUMNS)
      .eq("id", id)
      .maybeSingle<RoutineRow>();
    if (error) throw error;
    return data ? toRoutine(data) : null;
  }

  async create(userId: string, data: RoutineData): Promise<Result<Routine, RepositoryError>> {
    const res = await this.client
      .from("routines")
      .insert({ user_id: userId, name: data.name })
      .select("id")
      .single<{ id: string }>();
    if (res.error) {
      if (res.error.code === UNIQUE_VIOLATION) return err({ code: "duplicate_name" });
      throw res.error;
    }

    const id = res.data.id;
    const days = await this.replaceDays(id, data.weekdays);
    if (days.error) {
      // Sin transaccion entre ambas llamadas: se deshace la rutina para no dejarla a medias.
      await this.client.from("routines").delete().eq("id", id);
      throw days.error;
    }
    return this.reload(id);
  }

  async update(id: string, data: RoutineData): Promise<Result<Routine, RepositoryError>> {
    const res = await this.client
      .from("routines")
      .update({ name: data.name })
      .eq("id", id)
      .select("id")
      .maybeSingle<{ id: string }>();
    if (res.error) {
      if (res.error.code === UNIQUE_VIOLATION) return err({ code: "duplicate_name" });
      throw res.error;
    }
    // Sin filas: no existe o RLS lo oculta (indistinguible a proposito).
    if (!res.data) return err({ code: "not_found" });

    const days = await this.replaceDays(id, data.weekdays);
    if (days.error) {
      if (days.error.code === NO_DATA_FOUND) return err({ code: "not_found" });
      throw days.error;
    }
    return this.reload(id);
  }

  async setArchived(id: string, archived: boolean): Promise<Result<Routine, RepositoryError>> {
    const res = await this.client
      .from("routines")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("id", id)
      .select("id")
      .maybeSingle<{ id: string }>();
    if (res.error) {
      if (res.error.code === UNIQUE_VIOLATION) return err({ code: "duplicate_name" });
      throw res.error;
    }
    if (!res.data) return err({ code: "not_found" });
    return this.reload(id);
  }

  async delete(id: string): Promise<Result<void, RepositoryError>> {
    const { data, error } = await this.client.from("routines").delete().eq("id", id).select("id");
    if (error) throw error;
    return data && data.length > 0 ? ok(undefined) : err({ code: "not_found" });
  }

  async addExercise(routineId: string, exerciseId: string): Promise<Result<void, RepositoryError>> {
    const last = await this.client
      .from("routine_exercises")
      .select("position")
      .eq("routine_id", routineId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle<{ position: number }>();
    if (last.error) throw last.error;

    const { error } = await this.client
      .from("routine_exercises")
      .insert({ routine_id: routineId, exercise_id: exerciseId, position: (last.data?.position ?? 0) + 1 });
    if (!error) return ok(undefined);

    if (error.code === UNIQUE_VIOLATION && error.message.includes(ROUTINE_EXERCISE_UNIQUE)) {
      return err({ code: "duplicate_exercise" });
    }
    if (error.code === FK_VIOLATION) {
      return err({ code: error.message.includes(EXERCISE_FK) ? "exercise_unavailable" : "not_found" });
    }
    if (error.code === RAISE_EXCEPTION && error.message.includes("exercise_not_active")) {
      return err({ code: "exercise_unavailable" });
    }
    // Un FK de rutina ajena tambien cae aqui sin nombre reconocible: se trata como not_found.
    if (error.message.includes(ROUTINE_FK)) return err({ code: "not_found" });
    throw error;
  }

  async removeExercise(routineId: string, exerciseId: string): Promise<Result<void, RepositoryError>> {
    const { data, error } = await this.client
      .from("routine_exercises")
      .delete()
      .eq("routine_id", routineId)
      .eq("exercise_id", exerciseId)
      .select("exercise_id");
    if (error) throw error;
    return data && data.length > 0 ? ok(undefined) : err({ code: "not_found" });
  }

  async reorderExercises(routineId: string, orderedExerciseIds: string[]): Promise<Result<void, RepositoryError>> {
    const { error } = await this.client.rpc("reorder_routine_exercises", {
      p_routine_id: routineId,
      p_exercise_ids: orderedExerciseIds,
    });
    if (!error) return ok(undefined);
    if (error.code === INVALID_PARAMETER) return err({ code: "invalid_order" });
    throw error;
  }

  private async replaceDays(routineId: string, weekdays: number[]): Promise<{ error: PostgrestError | null }> {
    const { error } = await this.client.rpc("set_routine_days", { p_routine_id: routineId, p_weekdays: weekdays });
    return { error };
  }

  private async reload(id: string): Promise<Result<Routine, RepositoryError>> {
    const routine = await this.findById(id);
    return routine ? ok(routine) : err({ code: "not_found" });
  }
}
