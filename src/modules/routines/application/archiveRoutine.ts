import { err, ok, type Result } from "@/shared/lib/result";
import type { Routine } from "../domain/Routine";
import { routineIdSchema } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

export async function archiveRoutine(deps: RoutineDeps, id: string): Promise<Result<Routine, RoutineError>> {
  return setArchived(deps, id, true);
}

/** Restaurar falla con duplicate_name si ya hay una rutina activa con el mismo nombre. */
export async function restoreRoutine(deps: RoutineDeps, id: string): Promise<Result<Routine, RoutineError>> {
  const result = await setArchived(deps, id, false);
  if (!result.ok && result.error.code === "duplicate_name") {
    return err(
      routineError(
        "duplicate_name",
        "No se puede restaurar: ya tienes una rutina activa con ese nombre. Renómbrala o archívala primero.",
      ),
    );
  }
  return result;
}

async function setArchived(deps: RoutineDeps, id: string, archived: boolean): Promise<Result<Routine, RoutineError>> {
  if (!routineIdSchema.safeParse(id).success) return err(routineError("not_found"));
  const result = await deps.repo.setArchived(id, archived);
  return result.ok ? ok(result.value) : err(routineError(result.error.code));
}
