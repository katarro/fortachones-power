import { requireUser } from "@/modules/auth";
import { currentSantiagoDate } from "@/shared/lib/dates/now";
import { createClient } from "@/shared/lib/supabase/server";
import type { WeekDeps } from "../application/getWeek";
import { SupabaseWeekSource } from "../infrastructure/SupabaseWeekSource";

/** Raiz de composicion de la vista semanal. Lee cookies y reloj: usar dentro de <Suspense>. */
export async function createWeekDeps(): Promise<WeekDeps> {
  const user = await requireUser();
  const source = new SupabaseWeekSource(await createClient());
  return { userId: user.id, today: await currentSantiagoDate(), plan: source, sessions: source };
}
