"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/modules/auth";
import { readFormFields, toFieldErrors, type ActionState } from "@/shared/lib/formState";
import { createClient } from "@/shared/lib/supabase/server";
import { archiveExercise, restoreExercise } from "../application/archiveExercise";
import { createExercise } from "../application/createExercise";
import type { ExerciseDeps } from "../application/listExercises";
import { updateExercise } from "../application/updateExercise";
import { exerciseSchema } from "../domain/exercise.schema";
import { GENERIC_EXERCISE_MESSAGE, type ExerciseError } from "../domain/exerciseErrors";
import { SupabaseExerciseRepository } from "../infrastructure/SupabaseExerciseRepository";

const FORM_FIELDS = ["name", "muscleGroup", "targetSets", "targetRepsMin", "targetRepsMax"] as const;
const LIST_PATH = "/ejercicios";

// Raiz de composicion: sesion (DAL) -> cliente Supabase -> repositorio -> caso de uso.
async function createDeps(): Promise<ExerciseDeps> {
  const user = await requireUser();
  return { userId: user.id, repo: new SupabaseExerciseRepository(await createClient()) };
}

const unexpected = (values?: Record<string, string>): ActionState => ({
  status: "error",
  message: GENERIC_EXERCISE_MESSAGE,
  values,
});

export async function createExerciseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const deps = await createDeps();
  const raw = readFormFields(formData, FORM_FIELDS);
  const parsed = exerciseSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values: raw };

  let result;
  try {
    result = await createExercise(deps, parsed.data);
  } catch (e) {
    console.error("[exercises] createExerciseAction", e);
    return unexpected(raw);
  }
  if (!result.ok) return fromError(result.error, raw);

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function updateExerciseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const deps = await createDeps();
  const raw = readFormFields(formData, ["id", ...FORM_FIELDS]);
  const parsed = exerciseSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values: raw };

  let result;
  try {
    result = await updateExercise(deps, raw.id, parsed.data);
  } catch (e) {
    console.error("[exercises] updateExerciseAction", e);
    return unexpected(raw);
  }
  if (!result.ok) return fromError(result.error, raw);

  revalidatePath(LIST_PATH);
  redirect(LIST_PATH);
}

export async function archiveExerciseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return toggleArchived(formData, archiveExercise);
}

export async function restoreExerciseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return toggleArchived(formData, restoreExercise);
}

async function toggleArchived(
  formData: FormData,
  changeStatus: typeof archiveExercise,
): Promise<ActionState> {
  const deps = await createDeps();
  const { id } = readFormFields(formData, ["id"]);

  let result;
  try {
    result = await changeStatus(deps, id);
  } catch (e) {
    console.error("[exercises] toggleArchived", e);
    return unexpected();
  }
  if (!result.ok) return { status: "error", message: result.error.message };

  revalidatePath(LIST_PATH);
  // El detalle muestra la marca de archivado y la accion contraria.
  revalidatePath("/ejercicios/[id]", "page");
  return { status: "success" };
}

function fromError(error: ExerciseError, values: Record<string, string>): ActionState {
  // El nombre repetido se muestra junto al campo.
  if (error.code === "duplicate_name") return { status: "error", fieldErrors: { name: error.message }, values };
  return { status: "error", message: error.message, values };
}
