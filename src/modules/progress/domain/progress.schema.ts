import { z } from "zod";

export const RANGE_OPTIONS = [8, 12, 26] as const;
export type RangeWeeks = (typeof RANGE_OPTIONS)[number];
export const DEFAULT_RANGE: RangeWeeks = 12;

/** ?ejercicio=<uuid>. Solo formato; que sea del usuario lo decide la lista filtrada por RLS. */
export const exerciseParamSchema = z.uuid();

/** ?semanas=8|12|26. */
export const rangeParamSchema = z.enum(["8", "12", "26"]).transform((v) => Number(v) as RangeWeeks);

/** Rango pedido; cualquier valor ausente, repetido o invalido cae al valor por defecto. */
export function resolveRange(raw: unknown): RangeWeeks {
  const parsed = rangeParamSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_RANGE;
}
