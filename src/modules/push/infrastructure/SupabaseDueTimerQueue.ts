import type { SupabaseClient } from "@supabase/supabase-js";
import type { DueTimerQueue } from "../domain/ports";
import type { CompleteOutcome, DueTimer } from "../domain/pushTypes";

interface ClaimRow {
  timer_id: string;
  timer_user_id: string;
  timer_session_id: string | null;
  timer_attempts: number;
}

/** claim_due_rest_timers / complete_rest_timer: funciones SQL solo ejecutables por service_role. */
export class SupabaseDueTimerQueue implements DueTimerQueue {
  constructor(private readonly admin: SupabaseClient) {}

  async claimDue(limit: number): Promise<DueTimer[]> {
    const { data, error } = await this.admin.rpc("claim_due_rest_timers", { p_limit: limit });
    if (error) throw error;
    return ((data ?? []) as ClaimRow[]).map((r) => ({
      id: r.timer_id,
      userId: r.timer_user_id,
      sessionId: r.timer_session_id,
      attempts: Number(r.timer_attempts),
    }));
  }

  async complete(id: string, outcome: CompleteOutcome): Promise<void> {
    const { error } = await this.admin.rpc("complete_rest_timer", { p_id: id, p_outcome: outcome });
    if (error) throw error;
  }
}
