import {
  exerciseDetailIdSchema,
  HISTORY_PAGE_SIZE,
  historyPageInputSchema,
  TREND_POINTS,
} from "../domain/exerciseDetail.schema";
import type { ExerciseInfo, ExerciseRecord, HistoryEntry, HistoryPage, SessionPeak } from "../domain/ExerciseDetail";
import type { ExerciseDetailRepository } from "../domain/ExerciseDetailRepository";
import { computeRecord, lastMark, toEntry } from "../domain/exerciseRecord";

export interface ExerciseDetailDeps {
  repo: ExerciseDetailRepository;
}

export type ExerciseDetailView =
  /** Id mal formado, inexistente o ajeno (indistinguibles): la pagina responde 404. */
  | { kind: "not_found" }
  | {
      kind: "ok";
      exercise: ExerciseInfo;
      record: ExerciseRecord | null;
      lastMark: HistoryEntry | null;
      /** Peso maximo por sesion, cronologico, solo las ultimas TREND_POINTS. */
      trend: SessionPeak[];
      history: HistoryPage;
    };

/** Pide una sesion de mas para saber si quedan antiguas sin una consulta de conteo. */
async function fetchPage(deps: ExerciseDetailDeps, exerciseId: string, after: string | null): Promise<HistoryPage> {
  const rows = await deps.repo.historyPage(exerciseId, HISTORY_PAGE_SIZE + 1, after);
  const hasMore = rows.length > HISTORY_PAGE_SIZE;
  const sessions = rows.slice(0, HISTORY_PAGE_SIZE).map(toEntry);
  return { sessions, nextCursor: hasMore ? sessions[sessions.length - 1].sessionId : null };
}

/**
 * Detalle de un ejercicio: datos, record, ultima marca, tendencia e historial (primera pagina).
 * La existencia se comprueba primero (la RLS oculta lo ajeno); despues las dos consultas van en paralelo.
 */
export async function getExerciseDetail(deps: ExerciseDetailDeps, rawId: unknown): Promise<ExerciseDetailView> {
  const id = exerciseDetailIdSchema.safeParse(rawId);
  if (!id.success) return { kind: "not_found" };
  const exercise = await deps.repo.findExercise(id.data);
  if (!exercise) return { kind: "not_found" };

  const [peaks, history] = await Promise.all([deps.repo.sessionPeaks(exercise.id), fetchPage(deps, exercise.id, null)]);
  // La pagina esta ordenada de la mas reciente a la mas antigua: la ultima marca es la primera.
  return {
    kind: "ok",
    exercise,
    record: computeRecord(peaks),
    lastMark: lastMark(history.sessions),
    trend: peaks.slice(-TREND_POINTS),
    history,
  };
}

export type LoadHistoryResult = { ok: true; page: HistoryPage } | { ok: false; message: string };

/** "Cargar mas": valida la entrada en servidor. Un ejercicio ajeno devuelve una pagina vacia (RLS). */
export async function loadHistoryPage(deps: ExerciseDetailDeps, raw: unknown): Promise<LoadHistoryResult> {
  const parsed = historyPageInputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "No se pudo cargar el historial. Recarga la página." };
  return { ok: true, page: await fetchPage(deps, parsed.data.exerciseId, parsed.data.after) };
}
