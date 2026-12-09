import type { SupabaseClient } from "@supabase/supabase-js";
import { err, ok, type Result } from "@/shared/lib/result";
import type { RestTimerRepository, RestTimerRepositoryError, ScheduledTimer } from "../domain/RestTimerRepository";

/** Violacion de FK (sesion ajena o inexistente). */
const FK_VIOLATION = "23503";

export class SupabaseRestTimerRepository implements RestTimerRepository {
  constructor(private readonly client: SupabaseClient) {}

  async start(input: { durationSeconds: number; sessionId: string | null }): Promise<Result<ScheduledTimer, RestTimerRepositoryError>> {
    const { data, error } = await this.client.rpc("start_rest_timer", {
      p_duration_seconds: input.durationSeconds,
      p_session_id: input.sessionId,
    });
    if (error) {
      if (error.code === FK_VIOLATION) return err({ code: "session_not_found" });
      throw error;
    }
    const row = (Array.isArray(data) ? data[0] : data) as { timer_id: string; timer_fire_at: string } | undefined;
    if (!row) throw new Error("start_rest_timer sin resultado");
    return ok({ id: row.timer_id, fireAt: Date.parse(row.timer_fire_at) });
  }

  async cancel(id: string): Promise<void> {
    // RLS: solo filas propias y pendientes; si ya salio o no existe, 0 filas y sin error.
    const { error } = await this.client.from("rest_timers").update({ status: "cancelled" }).eq("id", id).eq("status", "pending");
    if (error) throw error;
  }
}
