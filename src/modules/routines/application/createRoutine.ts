import { err, ok, type Result } from "@/shared/lib/result";
import type { Routine } from "../domain/Routine";
import type { RoutineInput } from "../domain/routine.schema";
import { routineError, type RoutineError } from "../domain/routineErrors";
import type { RoutineDeps } from "./listRoutines";

export async function createRoutine(deps: RoutineDeps, input: RoutineInput): Promise<Result<Routine, RoutineError>> {
  const result = await deps.repo.create(deps.userId, input);
  return result.ok ? ok(result.value) : err(routineError(result.error.code));
}
