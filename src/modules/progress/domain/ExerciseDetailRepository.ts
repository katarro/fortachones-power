import type { ExerciseInfo, HistorySession, SessionPeak } from "./ExerciseDetail";

/** Puerto de lectura del detalle de ejercicio. Lo implementa Supabase en infrastructure y un falso en los tests. */
export interface ExerciseDetailRepository {
  /** Activo o archivado; null si no existe o no es del usuario. */
  findExercise(id: string): Promise<ExerciseInfo | null>;
  /** Mejor levantamiento de cada sesion, en orden cronologico ascendente. */
  sessionPeaks(exerciseId: string): Promise<SessionPeak[]>;
  /** Hasta `limit` sesiones, de la mas reciente a la mas antigua, posteriores al cursor (id de sesion). */
  historyPage(exerciseId: string, limit: number, afterSessionId: string | null): Promise<HistorySession[]>;
}
