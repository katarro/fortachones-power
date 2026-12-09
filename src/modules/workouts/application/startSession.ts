import { err, ok, type Result } from "@/shared/lib/result";
import { idSchema } from "../domain/workout.schema";
import { workoutError, type WorkoutError } from "../domain/workoutErrors";
import type { WorkoutDeps } from "./deps";

/**
 * Inicia una sesion hoy, desde una rutina activa (routineId) o libre (null).
 * Si ya hay una abierta hoy con el mismo origen la retoma (evita duplicados por doble toque).
 * Terminada una, se puede iniciar otra el mismo dia.
 */
export async function startSession(
  deps: WorkoutDeps,
  routineId: string | null,
): Promise<Result<{ id: string; resumed: boolean }, WorkoutError>> {
  if (routineId !== null) {
    if (!idSchema.safeParse(routineId).success) return err(workoutError("routine_unavailable"));
    const routine = await deps.plan.findActive(routineId);
    if (!routine) return err(workoutError("routine_unavailable"));
  }

  const open = await deps.repo.findOpenSession(deps.today, routineId);
  if (open) return ok({ id: open.id, resumed: true });

  const created = await deps.repo.createSession({ routineId, performedOn: deps.today });
  if (!created.ok) return err(workoutError(created.error.code));
  return ok({ id: created.value.id, resumed: false });
}
