import { err, ok, type Result } from "@/shared/lib/result";
import { idSchema, sessionEditSchema, weightStepSchema } from "../domain/workout.schema";
import { workoutError, type WorkoutError } from "../domain/workoutErrors";
import type { WorkoutDeps } from "./deps";

type Done = Result<void, WorkoutError>;

/** Cambia fecha (no futura, segun el reloj del servidor en Santiago) y notas. */
export async function updateSession(deps: WorkoutDeps, id: string, input: { performedOn: unknown; notes: unknown }): Promise<Done> {
  if (!idSchema.safeParse(id).success) return err(workoutError("not_found"));
  const parsed = sessionEditSchema.safeParse(input);
  if (!parsed.success) return err(workoutError("validation", parsed.error.issues[0]?.message));
  // YYYY-MM-DD compara bien como texto.
  if (parsed.data.performedOn > deps.today) return err(workoutError("future_date"));
  const res = await deps.repo.updateSession(id, parsed.data);
  return res.ok ? ok(undefined) : err(workoutError(res.error.code));
}

/** Termina (true) o reabre (false) la sesion. */
export async function finishSession(deps: WorkoutDeps, id: string, finished: boolean): Promise<Done> {
  if (!idSchema.safeParse(id).success) return err(workoutError("not_found"));
  const res = await deps.repo.setFinished(id, finished);
  return res.ok ? ok(undefined) : err(workoutError(res.error.code));
}

/** Borra la sesion con todas sus series y dropsets. */
export async function deleteSession(deps: WorkoutDeps, id: string): Promise<Done> {
  if (!idSchema.safeParse(id).success) return err(workoutError("not_found"));
  const res = await deps.repo.deleteSession(id);
  return res.ok ? ok(undefined) : err(workoutError(res.error.code));
}

/** Paso de los botones +/- del peso (kg). */
export async function setWeightStep(deps: WorkoutDeps, raw: unknown): Promise<Result<number, WorkoutError>> {
  const parsed = weightStepSchema.safeParse(raw);
  if (!parsed.success) return err(workoutError("validation", parsed.error.issues[0]?.message));
  await deps.weightStep.set(parsed.data);
  return ok(parsed.data);
}
