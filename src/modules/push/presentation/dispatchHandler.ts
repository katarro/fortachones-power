import { getPushServerEnv } from "@/shared/config/serverEnv";
import { dispatchDueTimers } from "../application/dispatchDueTimers";
import { isAuthorizedCron } from "../domain/cronAuth";
import { createAdminClient } from "../infrastructure/adminClient";
import { SupabaseDueTimerQueue } from "../infrastructure/SupabaseDueTimerQueue";
import { SupabaseSubscriptionDirectory } from "../infrastructure/SupabaseSubscriptionDirectory";
import { WebPushSender } from "../infrastructure/WebPushSender";

const noStore = { "Cache-Control": "no-store" };

/**
 * POST /api/push/dispatch. Lo llama pg_cron (via pg_net) cada pocos segundos con
 * "Authorization: Bearer $CRON_SECRET". Sin secreto valido -> 401 y no se toca la BD.
 */
export async function handleDispatchRequest(request: Request): Promise<Response> {
  let env;
  try {
    env = getPushServerEnv();
  } catch (e) {
    console.error("[push] dispatch: configuracion incompleta", e);
    return Response.json({ error: "not_configured" }, { status: 503, headers: noStore });
  }

  if (!isAuthorizedCron(request.headers.get("authorization"), env.CRON_SECRET)) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  }

  try {
    const admin = createAdminClient();
    const summary = await dispatchDueTimers({
      queue: new SupabaseDueTimerQueue(admin),
      subscriptions: new SupabaseSubscriptionDirectory(admin),
      sender: new WebPushSender({
        subject: env.VAPID_SUBJECT,
        publicKey: env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        privateKey: env.VAPID_PRIVATE_KEY,
      }),
    });
    return Response.json(summary, { headers: noStore });
  } catch (e) {
    console.error("[push] dispatch", e);
    return Response.json({ error: "dispatch_failed" }, { status: 500, headers: noStore });
  }
}
