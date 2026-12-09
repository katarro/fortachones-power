import { err, ok, type Result } from "@/shared/lib/result";
import { nextPosition } from "../domain/nextPosition";
import { idSchema, setValuesSchema } from "../domain/workout.schema";
import { workoutError, type WorkoutError } from "../domain/workoutErrors";
import { MAX_DROPS_PER_SET } from "../domain/WorkoutSession";
import type { WorkoutDeps } from "./deps";

type Done = Result<void, WorkoutError>;

const invalidValues = (message?: string) => err(workoutError("validation", message));

/** Edita reps y peso de una serie. Un id invalido o ajeno es not_found. */
export async function editSet(deps: WorkoutDeps, setId: string, reps: unknown, weightKg: unknown): Promise<Done> {
  if (!idSchema.safeParse(setId).success) return err(workoutError("not_found"));
  const values = setValuesSchema.safeParse({ reps, weightKg });
  if (!values.success) return invalidValues(values.error.issues[0]?.message);
  const res = await deps.repo.updateSet(setId, values.data);
  return res.ok ? ok(undefined) : err(workoutError(res.error.code));
}

/** Borra una serie junto con sus dropsets. */
export async function deleteSet(deps: WorkoutDeps, setId: string): Promise<Done> {
  if (!idSchema.safeParse(setId).success) return err(workoutError("not_found"));
  const res = await deps.repo.deleteSet(setId);
  return res.ok ? ok(undefined) : err(workoutError(res.error.code));
}

/** Agrega una bajada al final de las de la serie (maximo 10). */
export async function addDrop(
  deps: WorkoutDeps,
  input: { sessionId: string; setId: string; reps: unknown; weightKg: unknown },
): Promise<Result<{ id: string }, WorkoutError>> {
  if (!idSchema.safeParse(input.sessionId).success || !idSchema.safeParse(input.setId).success) {
    return err(workoutError("not_found"));
  }
  const values = setValuesSchema.safeParse({ reps: input.reps, weightKg: input.weightKg });
  if (!values.success) return invalidValues(values.error.issues[0]?.message);

  const session = await deps.repo.findSession(input.sessionId);
  const set = session?.sets.find((s) => s.id === input.setId);
  if (!set) return err(workoutError("not_found"));
  if (set.drops.length >= MAX_DROPS_PER_SET) return err(workoutError("too_many_drops"));

  const added = await deps.repo.addDrop(set.id, nextPosition(set.drops.map((d) => d.position)), values.data);
  if (!added.ok) return err(workoutError(added.error.code));
  return ok({ id: added.value });
}

export async function editDrop(deps: WorkoutDeps, dropId: string, reps: unknown, weightKg: unknown): Promise<Done> {
  if (!idSchema.safeParse(dropId).success) return err(workoutError("not_found"));
  const values = setValuesSchema.safeParse({ reps, weightKg });
  if (!values.success) return invalidValues(values.error.issues[0]?.message);
  const res = await deps.repo.updateDrop(dropId, values.data);
  return res.ok ? ok(undefined) : err(workoutError(res.error.code));
}

export async function removeDrop(deps: WorkoutDeps, dropId: string): Promise<Done> {
  if (!idSchema.safeParse(dropId).success) return err(workoutError("not_found"));
  const res = await deps.repo.deleteDrop(dropId);
  return res.ok ? ok(undefined) : err(workoutError(res.error.code));
}
