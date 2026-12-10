import { formatDayLabel } from "@/shared/lib/dates/santiago";

/** 62.5 -> "62,5" (coma decimal; sin Intl para no desajustar la hidratacion). */
export const kgText = (n: number): string => String(Math.round(n * 100) / 100).replace(".", ",");

/** "62,5 kg". */
export const weightText = (n: number): string => `${kgText(n)} kg`;

/** "10 × 62,5 kg". */
export const liftText = (l: { reps: number; weightKg: number }): string => `${l.reps} × ${weightText(l.weightKg)}`;

/** "Miércoles 9 de diciembre de 2026" a partir de la fecha de Santiago (YYYY-MM-DD). */
export const longDateText = (isoDate: string): string => `${formatDayLabel(isoDate)} de ${isoDate.slice(0, 4)}`;
