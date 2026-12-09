import type { SetValues } from "./WorkoutSession";

/** 62.5 -> "62,5" (coma decimal). */
export const formatKg = (n: number) => String(n).replace(".", ",");

/** "11 × 60 kg". */
export const formatSetValues = (v: SetValues) => `${v.reps} × ${formatKg(v.weightKg)} kg`;

/** "3 × 8-12" o "3 × 10". */
export function formatTarget(t: { sets: number; repsMin: number; repsMax: number }) {
  const reps = t.repsMin === t.repsMax ? `${t.repsMin}` : `${t.repsMin}-${t.repsMax}`;
  return `${t.sets} × ${reps}`;
}

const ORDINALS = ["1ra", "2da", "3ra", "4ta", "5ta", "6ta", "7ma", "8va", "9na", "10ma"];

/** 1 -> "1ra", 2 -> "2da"... (femenino, para "serie"); pasada la 10ma cae en "11ª". */
export const formatSetOrdinal = (n: number) => ORDINALS[n - 1] ?? `${n}ª`;

/** "1ra serie: 10 × 50 kg" (n = posicion 1-based). */
export const formatOrdinalSet = (n: number, v: SetValues) => `${formatSetOrdinal(n)} serie: ${formatSetValues(v)}`;
