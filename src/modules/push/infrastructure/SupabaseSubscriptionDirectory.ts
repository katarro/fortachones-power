import type { SupabaseClient } from "@supabase/supabase-js";
import type { SubscriptionDirectory } from "../domain/ports";
import type { StoredSubscription } from "../domain/pushTypes";

export class SupabaseSubscriptionDirectory implements SubscriptionDirectory {
  constructor(private readonly admin: SupabaseClient) {}

  async listForUser(userId: string): Promise<StoredSubscription[]> {
    const { data, error } = await this.admin
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth_secret")
      .eq("user_id", userId);
    if (error) throw error;
    return ((data ?? []) as { endpoint: string; p256dh: string; auth_secret: string }[]).map((r) => ({
      endpoint: r.endpoint,
      p256dh: r.p256dh,
      authSecret: r.auth_secret,
    }));
  }

  async deleteByEndpoint(endpoint: string): Promise<void> {
    const { error } = await this.admin.from("push_subscriptions").delete().eq("endpoint", endpoint);
    if (error) throw error;
  }
}
