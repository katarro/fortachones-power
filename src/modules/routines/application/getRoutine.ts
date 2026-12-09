import { err, ok, type Result } from "@/shared/lib/result";
import type { Routine } from "../domain/Routine";
import { routineIdSchema } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

/** Un id mal formado o ajeno es indistinguible de uno inexistente (not_found). */
export async function getRoutine(deps: RoutineDeps, id: string): Promise<Result<Routine, RoutineError>> {
  if (!routineIdSchema.safeParse(id).success) return err(routineError("not_found"));
  const found = await deps.repo.findById(id);
  return found ? ok(found) : err(routineError("not_found"));
}
