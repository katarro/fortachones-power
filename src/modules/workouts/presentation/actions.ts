"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readFormFields, type ActionState } from "@/shared/lib/formState";
import type { Result } from "@/shared/lib/result";
import type { WorkoutDeps } from "../application/deps";
import { getSessionPath } from "../domain/paths";
import { deleteSession, finishSession, setWeightStep, updateSession } from "../application/sessionOperations";
import { addDrop, deleteSet, editDrop, editSet, removeDrop } from "../application/setOperations";
import { logSet } from "../application/logSet";
import { startSession } from "../application/startSession";
import { idSchema, startSessionSchema } from "../domain/workout.schema";
import { GENERIC_WORKOUT_MESSAGE, type WorkoutError } from "../domain/workoutErrors";
import { createWorkoutDeps } from "./createDeps";

const TODAY_PATH = "/hoy";

const unexpected = (values?: Record<string, string>): ActionState => ({
  status: "error",
  message: GENERIC_WORKOUT_MESSAGE,
  values,
});

/** Ejecuta un caso de uso: errores esperados -> mensaje en espanol; inesperados -> generico + log. */
async function run(
  label: string,
  sessionId: string,
  execute: (deps: WorkoutDeps) => Promise<Result<unknown, WorkoutError>>,
  values?: Record<string, string>,
): Promise<ActionState> {
  const deps = await createWorkoutDeps();

  let result;
  try {
    result = await execute(deps);
  } catch (e) {
    console.error(`[workouts] ${label}`, e);
    return unexpected(values);
  }
  if (!result.ok) return { status: "error", message: result.error.message, values };

  revalidatePath(TODAY_PATH);
  // Solo se revalida una ruta de sesion con un id bien formado.
  if (idSchema.safeParse(sessionId).success) revalidatePath(getSessionPath(sessionId));
  return { status: "success" };
}

export async function startSessionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { routineId } = readFormFields(formData, ["routineId"]);
  const parsed = startSessionSchema.safeParse({ routineId });
  if (!parsed.success) return { status: "error", message: "Esa rutina no existe o está archivada." };

  const deps = await createWorkoutDeps();
  let result;
  try {
    result = await startSession(deps, parsed.data.routineId);
  } catch (e) {
    console.error("[workouts] startSessionAction", e);
    return unexpected();
  }
  if (!result.ok) return { status: "error", message: result.error.message };

  revalidatePath(TODAY_PATH);
  redirect(getSessionPath(result.value.id));
}

export async function logSetAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId", "exerciseId", "reps", "weightKg"]);
  return run("logSetAction", f.sessionId, (deps) => logSet(deps, { sessionId: f.sessionId, exerciseId: f.exerciseId, reps: f.reps, weightKg: f.weightKg }), { reps: f.reps, weightKg: f.weightKg });
}

export async function updateSetAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId", "setId", "reps", "weightKg"]);
  return run("updateSetAction", f.sessionId, (deps) => editSet(deps, f.setId, f.reps, f.weightKg));
}

export async function deleteSetAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId", "setId"]);
  return run("deleteSetAction", f.sessionId, (deps) => deleteSet(deps, f.setId));
}

export async function addDropAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId", "setId", "reps", "weightKg"]);
  return run("addDropAction", f.sessionId, (deps) => addDrop(deps, { sessionId: f.sessionId, setId: f.setId, reps: f.reps, weightKg: f.weightKg }));
}

export async function updateDropAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId", "dropId", "reps", "weightKg"]);
  return run("updateDropAction", f.sessionId, (deps) => editDrop(deps, f.dropId, f.reps, f.weightKg));
}

export async function deleteDropAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId", "dropId"]);
  return run("deleteDropAction", f.sessionId, (deps) => removeDrop(deps, f.dropId));
}

export async function finishSessionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId", "finished"]);
  return run("finishSessionAction", f.sessionId, (deps) => finishSession(deps, f.sessionId, f.finished === "1"));
}

export async function updateSessionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId", "performedOn", "notes"]);
  const state = await run("updateSessionAction", f.sessionId, (deps) => updateSession(deps, f.sessionId, { performedOn: f.performedOn, notes: f.notes }), {
    performedOn: f.performedOn,
    notes: f.notes,
  });
  return state.status === "success" ? { ...state, message: "Cambios guardados.", values: { performedOn: f.performedOn, notes: f.notes } } : state;
}

export async function deleteSessionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const f = readFormFields(formData, ["sessionId"]);
  const state = await run("deleteSessionAction", f.sessionId, (deps) => deleteSession(deps, f.sessionId));
  if (state.status === "success") redirect(TODAY_PATH);
  return state;
}

export async function setWeightStepAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { weightStepKg } = readFormFields(formData, ["weightStepKg"]);
  const deps = await createWorkoutDeps();

  let result;
  try {
    result = await setWeightStep(deps, weightStepKg);
  } catch (e) {
    console.error("[workouts] setWeightStepAction", e);
    return unexpected({ weightStepKg });
  }
  if (!result.ok) {
    return { status: "error", fieldErrors: { weightStepKg: result.error.message }, values: { weightStepKg } };
  }
  revalidatePath(TODAY_PATH);
  return { status: "success", message: "Paso guardado.", values: { weightStepKg } };
}
