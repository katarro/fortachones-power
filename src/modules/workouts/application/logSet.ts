import { err, ok, type Result } from "@/shared/lib/result";
import { nextPosition } from "../domain/nextPosition";
import { idSchema, setValuesSchema } from "../domain/workout.schema";
import { workoutError, type WorkoutError } from "../domain/workoutErrors";
import type { WorkoutDeps } from "./deps";

export interface LogSetInput {
  sessionId: string;
  exerciseId: string;
  /** Crudos (strings del formulario o numeros): se validan aqui, el servidor siempre revalida. */
  reps: unknown;
  weightKg: unknown;
}

/** Guarda una serie realizada (una fila por serie) al final de las del ejercicio en la sesion. */
export async function logSet(deps: WorkoutDeps, input: LogSetInput): Promise<Result<{ id: string }, WorkoutError>> {
  if (!idSchema.safeParse(input.sessionId).success || !idSchema.safeParse(input.exerciseId).success) {
    return err(workoutError("not_found"));
  }
  const values = setValuesSchema.safeParse({ reps: input.reps, weightKg: input.weightKg });
  if (!values.success) return err(workoutError("validation", values.error.issues[0]?.message));

  const session = await deps.repo.findSession(input.sessionId);
  if (!session) return err(workoutError("not_found"));

  const position = nextPosition(session.sets.filter((s) => s.exerciseId === input.exerciseId).map((s) => s.position));
  const added = await deps.repo.addSet(session.id, input.exerciseId, position, values.data);
  if (!added.ok) return err(workoutError(added.error.code));
  return ok({ id: added.value });
}
