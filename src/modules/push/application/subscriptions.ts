import { err, ok, type Result } from "@/shared/lib/result";
import type { PushSubscriptionStore } from "../domain/ports";
import { endpointSchema, pushSubscriptionSchema } from "../domain/pushSubscription.schema";

export const INVALID_SUBSCRIPTION_MESSAGE = "No pudimos registrar este dispositivo. Vuelve a activar los avisos.";

export async function savePushSubscription(
  deps: { store: PushSubscriptionStore },
  raw: unknown,
  userAgent: string | null,
): Promise<Result<void, string>> {
  const parsed = pushSubscriptionSchema.safeParse(raw);
  if (!parsed.success) return err(INVALID_SUBSCRIPTION_MESSAGE);
  await deps.store.save(parsed.data, userAgent);
  return ok(undefined);
}

export async function removePushSubscription(deps: { store: PushSubscriptionStore }, endpoint: unknown): Promise<Result<void, string>> {
  const parsed = endpointSchema.safeParse(endpoint);
  if (!parsed.success) return err(INVALID_SUBSCRIPTION_MESSAGE);
  await deps.store.remove(parsed.data);
  return ok(undefined);
}
