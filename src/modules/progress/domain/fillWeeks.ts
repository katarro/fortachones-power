import { addDays, weekRange } from "@/shared/lib/dates/santiago";
import type { WeeklyAggregate, WeeklyPoint } from "./WeeklyPoint";

/** Lunes de cada semana de las `weeks` ultimas (la actual incluida), en orden ascendente. */
export function listWeekStarts(today: string, weeks: number): string[] {
  const current = weekRange(today).start;
  return Array.from({ length: weeks }, (_, i) => addDays(current, -7 * (weeks - 1 - i)));
}

/** Rellena las semanas sin datos con null para que el grafico muestre huecos y no ceros. */
export function fillWeeks(weekStarts: string[], rows: WeeklyAggregate[]): WeeklyPoint[] {
  const byWeek = new Map(rows.map((r) => [r.weekStart, r]));
  return weekStarts.map((weekStart) => {
    const row = byWeek.get(weekStart);
    return { weekStart, maxWeightKg: row?.maxWeightKg ?? null, volumeKg: row?.volumeKg ?? null };
  });
}
