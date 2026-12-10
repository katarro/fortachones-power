"use server";

import { loadHistoryPage } from "../application/getExerciseDetail";
import type { HistoryPage } from "../domain/ExerciseDetail";
import { createExerciseDetailDeps } from "./createExerciseDetailDeps";

export type LoadMoreResult = { ok: true; page: HistoryPage } | { ok: false; message: string };

/** "Cargar más" del historial. La entrada llega del cliente: se valida con Zod en el caso de uso. */
export async function loadMoreHistoryAction(exerciseId: string, after: string | null): Promise<LoadMoreResult> {
  const deps = await createExerciseDetailDeps();
  try {
    return await loadHistoryPage(deps, { exerciseId, after });
  } catch (e) {
    console.error("[progress] loadMoreHistoryAction", e);
    return { ok: false, message: "No se pudo cargar el historial. Inténtalo de nuevo." };
  }
}
