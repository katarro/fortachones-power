import type { SupabaseClient } from "@supabase/supabase-js";
import type { PushSubscriptionStore } from "../domain/ports";
import type { PushSubscriptionInput } from "../domain/pushSubscription.schema";

/** Suscripciones del usuario autenticado: alta por RPC (security definer) y baja con RLS. */
export class SupabasePushSubscriptionStore implements PushSubscriptionStore {
  constructor(private readonly client: SupabaseClient) {}

  async save(subscription: PushSubscriptionInput, userAgent: string | null): Promise<void> {
    const { error } = await this.client.rpc("save_push_subscription", {
      p_endpoint: subscription.endpoint,
      p_p256dh: subscription.keys.p256dh,
      p_auth_secret: subscription.keys.auth,
      p_user_agent: userAgent,
    });
    if (error) throw error;
  }

  async remove(endpoint: string): Promise<void> {
    const { error } = await this.client.from("push_subscriptions").delete().eq("endpoint", endpoint);
    if (error) throw error;
  }
}
