"use server";

import { revalidatePath } from "next/cache";
import { readFormFields, type ActionState } from "@/shared/lib/formState";
import { cancelRestTimer, startRestTimer } from "../application/scheduledTimers";
import { setRestSeconds } from "../application/restSeconds";
import { formatDuration } from "../domain/format";
import { GENERIC_REST_TIMER_MESSAGE } from "../domain/restTimerErrors";
import { createRestTimerDeps } from "./createDeps";

export type StartTimerActionResult = { status: "success"; timerId: string } | { status: "error"; message: string };

export async function setRestSecondsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { minutes, seconds } = readFormFields(formData, ["minutes", "seconds"]);
  const values = { minutes, seconds };
  const deps = await createRestTimerDeps();

  let result;
  try {
    result = await setRestSeconds(deps, { minutes, seconds });
  } catch (e) {
    console.error("[rest-timer] setRestSecondsAction", e);
    return { status: "error", message: GENERIC_REST_TIMER_MESSAGE, values };
  }
  if (!result.ok) return { status: "error", fieldErrors: { [result.error.field]: result.error.message }, values };

  // El descanso se lee en /hoy y en la pagina de sesion.
  revalidatePath("/hoy", "layout");
  return { status: "success", message: `Descanso guardado: ${formatDuration(result.value)}.`, values };
}

/** Programa el aviso push del descanso. Lo llama el cliente al iniciar el cronometro. */
export async function startRestTimerAction(input: { durationSeconds: number; sessionId: string | null }): Promise<StartTimerActionResult> {
  const deps = await createRestTimerDeps();
  try {
    const result = await startRestTimer(deps, input);
    if (!result.ok) return { status: "error", message: result.error.message };
    return { status: "success", timerId: result.value.id };
  } catch (e) {
    console.error("[rest-timer] startRestTimerAction", e);
    return { status: "error", message: GENERIC_REST_TIMER_MESSAGE };
  }
}

/** Cancela el aviso pendiente (cancelar, pausar o terminar en primer plano). */
export async function cancelRestTimerAction(timerId: string): Promise<void> {
  const deps = await createRestTimerDeps();
  try {
    await cancelRestTimer(deps, timerId);
  } catch (e) {
    console.error("[rest-timer] cancelRestTimerAction", e);
  }
}
