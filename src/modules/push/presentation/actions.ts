"use server";

import { headers } from "next/headers";
import { requireUser } from "@/modules/auth";
import { createClient } from "@/shared/lib/supabase/server";
import { removePushSubscription, savePushSubscription } from "../application/subscriptions";
import { SupabasePushSubscriptionStore } from "../infrastructure/SupabasePushSubscriptionStore";

export type PushActionResult = { status: "success" } | { status: "error"; message: string };

const GENERIC = "No pudimos completar la acción. Inténtalo de nuevo en unos minutos.";

async function createStore() {
  await requireUser();
  return { store: new SupabasePushSubscriptionStore(await createClient()) };
}

/** Registra (o renueva) la suscripcion push de este dispositivo. Idempotente. */
export async function savePushSubscriptionAction(subscription: unknown): Promise<PushActionResult> {
  const deps = await createStore();
  const userAgent = (await headers()).get("user-agent");
  try {
    const res = await savePushSubscription(deps, subscription, userAgent);
    return res.ok ? { status: "success" } : { status: "error", message: res.error };
  } catch (e) {
    console.error("[push] savePushSubscriptionAction", e);
    return { status: "error", message: GENERIC };
  }
}

export async function removePushSubscriptionAction(endpoint: unknown): Promise<PushActionResult> {
  const deps = await createStore();
  try {
    const res = await removePushSubscription(deps, endpoint);
    return res.ok ? { status: "success" } : { status: "error", message: res.error };
  } catch (e) {
    console.error("[push] removePushSubscriptionAction", e);
    return { status: "error", message: GENERIC };
  }
}
