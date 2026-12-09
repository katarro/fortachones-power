import { err, ok, type Result } from "@/shared/lib/result";
import type { ScheduledTimer } from "../domain/RestTimerRepository";
import { idSchema, startTimerSchema } from "../domain/restSeconds.schema";
import { restTimerError, type RestTimerError } from "../domain/restTimerErrors";
import type { RestTimerDeps } from "./deps";

/** Programa el aviso push del descanso (cancela el pendiente anterior). */
export async function startRestTimer(
  deps: RestTimerDeps,
  input: { durationSeconds: unknown; sessionId: unknown },
): Promise<Result<ScheduledTimer, RestTimerError>> {
  const parsed = startTimerSchema.safeParse(input);
  if (!parsed.success) return err(restTimerError("validation", parsed.error.issues[0]?.message));
  const res = await deps.timers.start(parsed.data);
  return res.ok ? ok(res.value) : err(restTimerError(res.error.code));
}

/** Cancela el aviso pendiente (al cancelar, pausar o terminar en primer plano). */
export async function cancelRestTimer(deps: RestTimerDeps, id: unknown): Promise<Result<void, RestTimerError>> {
  if (!idSchema.safeParse(id).success) return err(restTimerError("not_found"));
  await deps.timers.cancel(id as string);
  return ok(undefined);
}
