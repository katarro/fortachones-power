import { err, ok, type Result } from "@/shared/lib/result";
import type { Routine } from "../domain/Routine";
import { routineIdSchema, type RoutineInput } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

export async function updateRoutine(
  deps: RoutineDeps,
  id: string,
  input: RoutineInput,
): Promise<Result<Routine, RoutineError>> {
  if (!routineIdSchema.safeParse(id).success) return err(routineError("not_found"));
  const result = await deps.repo.update(id, input);
  return result.ok ? ok(result.value) : err(routineError(result.error.code));
}
