/** Dia ISO: 1 = lunes ... 7 = domingo (igual que routine_days.weekday). */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const WEEKDAYS: readonly { value: Weekday; label: string; short: string }[] = [
  { value: 1, label: "Lunes", short: "Lun" },
  { value: 2, label: "Martes", short: "Mar" },
  { value: 3, label: "Miércoles", short: "Mié" },
  { value: 4, label: "Jueves", short: "Jue" },
  { value: 5, label: "Viernes", short: "Vie" },
  { value: 6, label: "Sábado", short: "Sáb" },
  { value: 7, label: "Domingo", short: "Dom" },
];

/** Texto corto de los dias asignados: "Lun, Mié, Vie". */
export function formatWeekdays(days: readonly number[]): string {
  if (days.length === 0) return "Sin días asignados";
  if (days.length === 7) return "Todos los días";
  return WEEKDAYS.filter((d) => days.includes(d.value))
    .map((d) => d.short)
    .join(", ");
}
