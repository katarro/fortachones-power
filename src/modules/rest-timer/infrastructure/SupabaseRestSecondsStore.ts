import type { SupabaseClient } from "@supabase/supabase-js";
import type { RestSecondsStore } from "../domain/RestTimerRepository";
import { DEFAULT_REST_SECONDS } from "../domain/restSeconds.schema";

/** profiles.rest_seconds del usuario autenticado (RLS: solo su fila; GRANT update por columna). */
export class SupabaseRestSecondsStore implements RestSecondsStore {
  constructor(
    private readonly client: SupabaseClient,
    private readonly userId: string,
  ) {}

  async get(): Promise<number> {
    const { data, error } = await this.client
      .from("profiles")
      .select("rest_seconds")
      .eq("id", this.userId)
      .maybeSingle<{ rest_seconds: number }>();
    if (error) throw error;
    return data ? Number(data.rest_seconds) : DEFAULT_REST_SECONDS;
  }

  async set(seconds: number): Promise<void> {
    const { data, error } = await this.client.from("profiles").update({ rest_seconds: seconds }).eq("id", this.userId).select("id");
    if (error) throw error;
    if (!data || data.length === 0) throw new Error("profile_not_found");
  }
}
