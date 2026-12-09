import { addDays } from "@/shared/lib/dates/santiago";
import { fillWeeks, listWeekStarts } from "../domain/fillWeeks";
import { exerciseParamSchema, resolveRange, type RangeWeeks } from "../domain/progress.schema";
import type { ProgressRepository } from "../domain/ProgressRepository";
import type { ProgressExercise, WeeklyPoint } from "../domain/WeeklyPoint";

export interface ProgressDeps {
  repo: ProgressRepository;
  userId: string;
  /** Fecha de Santiago ya calculada en el servidor. */
  today: string;
}

export type ProgressView =
  /** El usuario no tiene ejercicios con los que consultar progreso. */
  | { kind: "no_exercises" }
  /** Ejercicio inexistente, ajeno o archivado sin historial: la pagina responde 404. */
  | { kind: "not_found" }
  | {
      kind: "ok";
      exercises: ProgressExercise[];
      selected: ProgressExercise;
      range: RangeWeeks;
      points: WeeklyPoint[];
      hasData: boolean;
    };

/**
 * Progreso semanal de un ejercicio. Sin ?ejercicio usa el primero activo. La pertenencia se comprueba contra la
 * lista que ya filtra la RLS, asi un id ajeno nunca llega a la consulta agregada.
 */
export async function getProgress(
  deps: ProgressDeps,
  input: { rawExercise?: unknown; rawRange?: unknown },
): Promise<ProgressView> {
  const range = resolveRange(input.rawRange);
  const exercises = await deps.repo.listSelectableExercises();

  let selected: ProgressExercise | undefined;
  if (input.rawExercise === undefined) {
    selected = exercises.find((e) => !e.archived) ?? exercises[0];
    if (!selected) return { kind: "no_exercises" };
  } else {
    const parsed = exerciseParamSchema.safeParse(input.rawExercise);
    selected = parsed.success ? exercises.find((e) => e.id === parsed.data) : undefined;
    if (!selected) return { kind: "not_found" };
  }

  const weekStarts = listWeekStarts(deps.today, range);
  const rows = await deps.repo.weeklyAggregate(selected.id, weekStarts[0], addDays(weekStarts[range - 1], 6));
  const points = fillWeeks(weekStarts, rows);
  return { kind: "ok", exercises, selected, range, points, hasData: rows.length > 0 };
}
