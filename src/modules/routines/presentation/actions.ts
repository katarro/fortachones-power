"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readFormFields, toFieldErrors, type ActionState } from "@/shared/lib/formState";
import { addExerciseToRoutine } from "../application/addExerciseToRoutine";
import { archiveRoutine, restoreRoutine } from "../application/archiveRoutine";
import { createRoutine } from "../application/createRoutine";
import { deleteRoutine } from "../application/deleteRoutine";
import type { RoutineDeps } from "../application/listRoutines";
import { moveRoutineExercise } from "../application/moveRoutineExercise";
import { removeExerciseFromRoutine } from "../application/removeExerciseFromRoutine";
import { updateRoutine } from "../application/updateRoutine";
import { moveDirectionSchema, routineSchema } from "../domain/routine.schema";
import { GENERIC_ROUTINE_MESSAGE, type RoutineError } from "../domain/routineErrors";
import { createRoutineDeps } from "./createDeps";

const LIST_PATH = "/rutinas";
const editPath = (id: string) => `/rutinas/${id}/editar`;

const unexpected = (values?: Record<string, string>): ActionState => ({
  status: "error",
  message: GENERIC_ROUTINE_MESSAGE,
  values,
});

/** Campos del formulario de rutina; los dias llegan como varios valores "weekdays". */
function readRoutineForm(formData: FormData) {
  const raw = readFormFields(formData, ["id", "name"]);
  const days = formData.getAll("weekdays").filter((v): v is string => typeof v === "string");
  const values = { ...raw, weekdays: days.join(",") };
  const parsed = routineSchema.safeParse({ name: raw.name, weekdays: days });
  return { id: raw.id, values, parsed };
}

export async function createRoutineAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const deps = await createRoutineDeps();
  const { values, parsed } = readRoutineForm(formData);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };

  let result;
  try {
    result = await createRoutine(deps, parsed.data);
  } catch (e) {
    console.error("[routines] createRoutineAction", e);
    return unexpected(values);
  }
  if (!result.ok) return fromError(result.error, values);

  revalidatePath(LIST_PATH);
  // Los ejercicios se agregan en la pantalla de edicion.
  redirect(editPath(result.value.id));
}

export async function updateRoutineAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const deps = await createRoutineDeps();
  const { id, values, parsed } = readRoutineForm(formData);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };

  let result;
  try {
    result = await updateRoutine(deps, id, parsed.data);
  } catch (e) {
    console.error("[routines] updateRoutineAction", e);
    return unexpected(values);
  }
  if (!result.ok) return fromError(result.error, values);

  revalidatePath(LIST_PATH);
  revalidatePath(editPath(id));
  return { status: "success", message: "Cambios guardados.", values };
}

export async function archiveRoutineAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runById(formData, archiveRoutine, "archiveRoutineAction");
}

export async function restoreRoutineAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runById(formData, restoreRoutine, "restoreRoutineAction");
}

export async function deleteRoutineAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runById(formData, deleteRoutine, "deleteRoutineAction");
}

export async function addExerciseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { routineId, exerciseId } = readFormFields(formData, ["routineId", "exerciseId"]);
  if (!exerciseId) return { status: "error", message: "Elige un ejercicio para agregar." };
  return runOnExercise(routineId, (deps) => addExerciseToRoutine(deps, routineId, exerciseId), "addExerciseAction");
}

export async function removeExerciseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { routineId, exerciseId } = readFormFields(formData, ["routineId", "exerciseId"]);
  return runOnExercise(
    routineId,
    (deps) => removeExerciseFromRoutine(deps, routineId, exerciseId),
    "removeExerciseAction",
  );
}

export async function moveExerciseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { routineId, exerciseId, direction } = readFormFields(formData, ["routineId", "exerciseId", "direction"]);
  const dir = moveDirectionSchema.safeParse(direction);
  if (!dir.success) return { status: "error", message: GENERIC_ROUTINE_MESSAGE };
  return runOnExercise(
    routineId,
    (deps) => moveRoutineExercise(deps, routineId, exerciseId, dir.data),
    "moveExerciseAction",
  );
}

type ByIdUseCase = (deps: RoutineDeps, id: string) => Promise<{ ok: true } | { ok: false; error: RoutineError }>;

/** Acciones sobre una rutina completa (archivar, restaurar, borrar). */
async function runById(formData: FormData, execute: ByIdUseCase, label: string): Promise<ActionState> {
  const deps = await createRoutineDeps();
  const { id } = readFormFields(formData, ["id"]);

  let result;
  try {
    result = await execute(deps, id);
  } catch (e) {
    console.error(`[routines] ${label}`, e);
    return unexpected();
  }
  if (!result.ok) return { status: "error", message: result.error.message };

  revalidatePath(LIST_PATH);
  return { status: "success" };
}

/** Acciones sobre los ejercicios de una rutina (agregar, quitar, mover). */
async function runOnExercise(
  routineId: string,
  run: (deps: RoutineDeps) => Promise<{ ok: true } | { ok: false; error: RoutineError }>,
  label: string,
): Promise<ActionState> {
  const deps = await createRoutineDeps();

  let result;
  try {
    result = await run(deps);
  } catch (e) {
    console.error(`[routines] ${label}`, e);
    return unexpected();
  }
  if (!result.ok) return { status: "error", message: result.error.message };

  revalidatePath(LIST_PATH);
  revalidatePath(editPath(routineId));
  return { status: "success" };
}

function fromError(error: RoutineError, values: Record<string, string>): ActionState {
  // El nombre repetido se muestra junto al campo.
  if (error.code === "duplicate_name") return { status: "error", fieldErrors: { name: error.message }, values };
  return { status: "error", message: error.message, values };
}

