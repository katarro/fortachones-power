import { err, ok, type Result } from "@/shared/lib/result";
import { restInputSchema } from "../domain/restSeconds.schema";
import { restTimerError, type RestTimerError } from "../domain/restTimerErrors";
import type { RestTimerDeps } from "./deps";

/** Duracion de descanso guardada del usuario (segundos). */
export const getRestSeconds = (deps: RestTimerDeps): Promise<number> => deps.seconds.get();

/** Valida minutos + segundos en el servidor y guarda el total. */
export async function setRestSeconds(deps: RestTimerDeps, raw: { minutes: unknown; seconds: unknown }): Promise<Result<number, RestTimerError & { field: string }>> {
  const parsed = restInputSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return err({ ...restTimerError("validation", issue?.message), field: String(issue?.path[0] ?? "total") });
  }
  await deps.seconds.set(parsed.data);
  return ok(parsed.data);
}
