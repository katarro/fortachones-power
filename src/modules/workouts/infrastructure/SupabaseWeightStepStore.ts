import type { SupabaseClient } from "@supabase/supabase-js";
import type { WeightStepStore } from "../domain/WorkoutRepository";

const DEFAULT_STEP_KG = 2.5;

/** profiles.weight_step_kg del usuario autenticado (RLS: solo su fila; el trigger la crea al registrarse). */
export class SupabaseWeightStepStore implements WeightStepStore {
  constructor(
    private readonly client: SupabaseClient,
    private readonly userId: string,
  ) {}

  async get(): Promise<number> {
    const { data, error } = await this.client
      .from("profiles")
      .select("weight_step_kg")
      .eq("id", this.userId)
      .maybeSingle<{ weight_step_kg: number | string }>();
    if (error) throw error;
    return data ? Number(data.weight_step_kg) : DEFAULT_STEP_KG;
  }

  async set(stepKg: number): Promise<void> {
    const { data, error } = await this.client
      .from("profiles")
      .update({ weight_step_kg: stepKg })
      .eq("id", this.userId)
      .select("id");
    if (error) throw error;
    if (!data || data.length === 0) throw new Error("profile_not_found");
  }
}
