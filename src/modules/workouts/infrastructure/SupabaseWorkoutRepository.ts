import type { SupabaseClient } from "@supabase/supabase-js";
import { err, ok, type Result } from "@/shared/lib/result";
import type { RepositoryError, WorkoutRepository } from "../domain/WorkoutRepository";
import type { SessionSummary, SetValues, WorkoutSession } from "../domain/WorkoutSession";
import {
  SESSION_COLUMNS,
  SUMMARY_COLUMNS,
  toSession,
  toSummary,
  type SessionRow,
  type SummaryRow,
} from "./workoutMapper";

const UNIQUE_VIOLATION = "23505";
const FK_VIOLATION = "23503";
const RAISE_EXCEPTION = "P0001";

// Nombres de constraint definidos en la migracion create_workout_log.
const SET_EXERCISE_FK = "workout_sets_exercise_fk";
const SET_SESSION_FK = "workout_sets_session_fk";
const SESSION_ROUTINE_FK = "workout_sessions_routine_fk";
const DROP_SET_FK = "set_drops_set_fk";

const toRow = (v: SetValues) => ({ reps: v.reps, weight_kg: v.weightKg });

/** La RLS de la BD limita todo al usuario autenticado; aqui no se repite el filtro por user_id. */
export class SupabaseWorkoutRepository implements WorkoutRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listSessionsOn(date: string): Promise<SessionSummary[]> {
    const { data, error } = await this.client
      .from("workout_sessions")
      .select(SUMMARY_COLUMNS)
      .eq("performed_on", date)
      .order("started_at", { ascending: false });
    if (error) throw error;
    return (data as unknown as SummaryRow[]).map(toSummary);
  }

  async findSession(id: string): Promise<WorkoutSession | null> {
    const { data, error } = await this.client
      .from("workout_sessions")
      .select(SESSION_COLUMNS)
      .eq("id", id)
      .maybeSingle<SessionRow>();
    if (error) throw error;
    return data ? toSession(data) : null;
  }

  async findOpenSession(date: string, routineId: string | null): Promise<SessionSummary | null> {
    const base = this.client
      .from("workout_sessions")
      .select(SUMMARY_COLUMNS)
      .eq("performed_on", date)
      .is("finished_at", null);
    const filtered = routineId === null ? base.is("routine_id", null) : base.eq("routine_id", routineId);
    const { data, error } = await filtered.order("started_at", { ascending: false }).limit(1).maybeSingle<SummaryRow>();
    if (error) throw error;
    return data ? toSummary(data) : null;
  }

  async createSession(data: {
    routineId: string | null;
    performedOn: string;
  }): Promise<Result<{ id: string }, RepositoryError>> {
    const res = await this.client
      .from("workout_sessions")
      .insert({ routine_id: data.routineId, performed_on: data.performedOn })
      .select("id")
      .single<{ id: string }>();
    if (res.error) {
      if (res.error.code === FK_VIOLATION && res.error.message.includes(SESSION_ROUTINE_FK)) {
        return err({ code: "routine_unavailable" });
      }
      throw res.error;
    }
    return ok({ id: res.data.id });
  }

  async updateSession(id: string, data: { performedOn: string; notes: string | null }): Promise<Result<void, RepositoryError>> {
    return this.updateOne("workout_sessions", id, { performed_on: data.performedOn, notes: data.notes });
  }

  async setFinished(id: string, finished: boolean): Promise<Result<void, RepositoryError>> {
    return this.updateOne("workout_sessions", id, { finished_at: finished ? new Date().toISOString() : null });
  }

  async deleteSession(id: string): Promise<Result<void, RepositoryError>> {
    return this.deleteOne("workout_sessions", id);
  }

  async addSet(
    sessionId: string,
    exerciseId: string,
    position: number,
    values: SetValues,
  ): Promise<Result<string, RepositoryError>> {
    const res = await this.client
      .from("workout_sets")
      .insert({ session_id: sessionId, exercise_id: exerciseId, position, ...toRow(values) })
      .select("id")
      .single<{ id: string }>();
    if (!res.error) return ok(res.data.id);

    const { code, message } = res.error;
    if (code === UNIQUE_VIOLATION) return err({ code: "conflict" });
    if (code === RAISE_EXCEPTION && message.includes("exercise_not_active")) return err({ code: "exercise_unavailable" });
    if (code === FK_VIOLATION) {
      if (message.includes(SET_EXERCISE_FK)) return err({ code: "exercise_unavailable" });
      if (message.includes(SET_SESSION_FK)) return err({ code: "not_found" });
    }
    throw res.error;
  }

  async updateSet(setId: string, values: SetValues): Promise<Result<void, RepositoryError>> {
    return this.updateOne("workout_sets", setId, toRow(values));
  }

  async deleteSet(setId: string): Promise<Result<void, RepositoryError>> {
    return this.deleteOne("workout_sets", setId);
  }

  async addDrop(setId: string, position: number, values: SetValues): Promise<Result<string, RepositoryError>> {
    const res = await this.client
      .from("set_drops")
      .insert({ set_id: setId, position, ...toRow(values) })
      .select("id")
      .single<{ id: string }>();
    if (!res.error) return ok(res.data.id);

    const { code, message } = res.error;
    if (code === UNIQUE_VIOLATION) return err({ code: "conflict" });
    if (code === FK_VIOLATION && message.includes(DROP_SET_FK)) return err({ code: "not_found" });
    throw res.error;
  }

  async updateDrop(dropId: string, values: SetValues): Promise<Result<void, RepositoryError>> {
    return this.updateOne("set_drops", dropId, toRow(values));
  }

  async deleteDrop(dropId: string): Promise<Result<void, RepositoryError>> {
    return this.deleteOne("set_drops", dropId);
  }

  async lastSets(exerciseIds: string[], excludeSessionId: string): Promise<Record<string, SetValues[]>> {
    if (exerciseIds.length === 0) return {};
    const { data, error } = await this.client.rpc("last_exercise_sets", {
      p_exercise_ids: exerciseIds,
      p_exclude_session_id: excludeSessionId,
    });
    if (error) throw error;
    const out: Record<string, SetValues[]> = {};
    const rows = data as { exercise_id: string; set_position: number; reps: number; weight_kg: number | string }[];
    for (const row of [...rows].sort((a, b) => a.set_position - b.set_position)) {
      (out[row.exercise_id] ??= []).push({ reps: row.reps, weightKg: Number(row.weight_kg) });
    }
    return out;
  }

  /** Sin filas = no existe o la RLS lo oculta (indistinguible a proposito). */
  private async updateOne(
    table: string,
    id: string,
    patch: Record<string, unknown>,
  ): Promise<Result<void, RepositoryError>> {
    const { data, error } = await this.client.from(table).update(patch).eq("id", id).select("id");
    if (error) throw error;
    return data && data.length > 0 ? ok(undefined) : err({ code: "not_found" });
  }

  private async deleteOne(table: string, id: string): Promise<Result<void, RepositoryError>> {
    const { data, error } = await this.client.from(table).delete().eq("id", id).select("id");
    if (error) throw error;
    return data && data.length > 0 ? ok(undefined) : err({ code: "not_found" });
  }
}
