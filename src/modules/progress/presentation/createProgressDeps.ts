import { requireUser } from "@/modules/auth";
import { currentSantiagoDate } from "@/shared/lib/dates/now";
import { createClient } from "@/shared/lib/supabase/server";
import type { ProgressDeps } from "../application/getProgress";
import { SupabaseProgressRepository } from "../infrastructure/SupabaseProgressRepository";

/** Raiz de composicion del progreso. Lee cookies y reloj: usar dentro de <Suspense>. */
export async function createProgressDeps(): Promise<ProgressDeps> {
  const user = await requireUser();
  const repo = new SupabaseProgressRepository(await createClient());
  return { repo, userId: user.id, today: await currentSantiagoDate() };
}
