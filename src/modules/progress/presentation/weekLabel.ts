import { addDays, formatRangeLabel } from "@/shared/lib/dates/santiago";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "7 dic": fecha corta para el eje X. */
export function shortDateLabel(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** "7 dic": lunes de la semana, corto para el eje X. */
export const shortWeekLabel = shortDateLabel;

/** "7 – 13 de diciembre": semana completa para la tabla. */
export function fullWeekLabel(weekStart: string): string {
  return formatRangeLabel(weekStart, addDays(weekStart, 6));
}
