import { err, ok, type Result } from "@/shared/lib/result";
import { routineIdSchema } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

/** Borra la rutina con sus dias y ejercicios. Los ejercicios del catalogo no se tocan. */
export async function deleteRoutine(deps: RoutineDeps, id: string): Promise<Result<void, RoutineError>> {
  if (!routineIdSchema.safeParse(id).success) return err(routineError("not_found"));
  const result = await deps.repo.delete(id);
  return result.ok ? ok(undefined) : err(routineError(result.error.code));
}
