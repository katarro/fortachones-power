import { z } from "zod";

/** Sesiones por pagina del historial. */
export const HISTORY_PAGE_SIZE = 10;

/** Ultimos puntos del grafico de peso maximo por sesion. */
export const TREND_POINTS = 30;

/** /ejercicios/[id]: solo formato; que sea del usuario lo decide la RLS (ajeno = inexistente). */
export const exerciseDetailIdSchema = z.uuid();

/** Entrada de "cargar mas": ejercicio y cursor (id de la ultima sesion ya cargada). */
export const historyPageInputSchema = z.object({
  exerciseId: z.uuid(),
  after: z.uuid().nullable(),
});
export type HistoryPageInput = z.infer<typeof historyPageInputSchema>;
