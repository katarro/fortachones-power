/** Fecha local de America/Santiago ("YYYY-MM-DD"). Dominio puro: sin leer el reloj; recibe el instante. */
export const SANTIAGO_TIME_ZONE = "America/Santiago";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// en-CA formatea como YYYY-MM-DD.
const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SANTIAGO_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Dia calendario de Santiago en el instante dado. El llamador decide el instante (en servidor, tras `await io()`). */
export function todayInSantiago(now: Date): string {
  return dayFormatter.format(now);
}

/** true si es una fecha de calendario real con formato YYYY-MM-DD (rechaza 2026-02-30). */
export function isValidIsoDate(value: string): boolean {
  const m = ISO_DATE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

function toUtc(value: string): Date {
  if (!isValidIsoDate(value)) throw new RangeError(`Fecha invalida: ${value}`);
  const [y, mo, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d));
}

const fromUtc = (date: Date) => date.toISOString().slice(0, 10);

/** Suma dias a una fecha de calendario. Aritmetica en UTC: inmune al cambio de horario. */
export function addDays(value: string, days: number): string {
  const date = toUtc(value);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

/** Dia ISO de una fecha: 1 = lunes ... 7 = domingo (igual que routine_days.weekday). */
export function isoWeekday(value: string): number {
  const day = toUtc(value).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Semana ISO (lunes a domingo) que contiene la fecha. */
export function weekRange(value: string): { start: string; end: string } {
  const start = addDays(value, -(isoWeekday(value) - 1));
  return { start, end: addDays(start, 6) };
}

const WEEKDAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const MONTH_NAMES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** "Miércoles 9 de diciembre". */
export function formatDayLabel(value: string): string {
  const date = toUtc(value);
  return `${WEEKDAY_NAMES[isoWeekday(value) - 1]} ${date.getUTCDate()} de ${MONTH_NAMES[date.getUTCMonth()]}`;
}

/** "7 – 13 de diciembre" (mismo mes) o "30 de noviembre – 6 de diciembre". */
export function formatRangeLabel(start: string, end: string): string {
  const a = toUtc(start);
  const b = toUtc(end);
  const endText = `${b.getUTCDate()} de ${MONTH_NAMES[b.getUTCMonth()]}`;
  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) {
    return `${a.getUTCDate()} – ${endText}`;
  }
  return `${a.getUTCDate()} de ${MONTH_NAMES[a.getUTCMonth()]} – ${endText}`;
}
