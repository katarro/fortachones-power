import { handleDispatchRequest } from "@/modules/push/presentation/dispatchHandler";

// Solo POST: lo invoca pg_cron/pg_net con Bearer CRON_SECRET (ver supabase/migrations/20261209180300_*).
export async function POST(request: Request) {
  return handleDispatchRequest(request);
}
