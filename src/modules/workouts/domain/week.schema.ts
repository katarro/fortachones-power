import { z } from "zod";
import { isValidIsoDate, weekRange } from "@/shared/lib/dates/santiago";

const MIN_DATE = "2000-01-01";
const MAX_DATE = "2100-12-31";

/** ?semana=YYYY-MM-DD: fecha real dentro de un rango razonable. Se normaliza al lunes de esa semana. */
export const weekParamSchema = z
  .string()
  .refine(isValidIsoDate)
  .refine((v) => v >= MIN_DATE && v <= MAX_DATE)
  .transform((v) => weekRange(v).start);

/**
 * Lunes de la semana pedida. Cualquier valor ausente, repetido o invalido cae a la semana actual
 * (nunca falla la pagina por un parametro de la URL).
 */
export function resolveWeekStart(raw: unknown, today: string): string {
  const parsed = weekParamSchema.safeParse(raw);
  return parsed.success ? parsed.data : weekRange(today).start;
}
