import type { SetValues, WorkoutSet } from "./WorkoutSession";

const volumeOf = (v: SetValues) => v.reps * v.weightKg;

/** Volumen de una serie: reps x kg de la serie principal mas el de sus bajadas. */
export function setVolume(set: Pick<WorkoutSet, "reps" | "weightKg" | "drops">): number {
  return round2(volumeOf(set) + set.drops.reduce((acc, d) => acc + volumeOf(d), 0));
}

export function sessionVolume(sets: readonly Pick<WorkoutSet, "reps" | "weightKg" | "drops">[]): number {
  return round2(sets.reduce((acc, s) => acc + setVolume(s), 0));
}

// Evita ruido de coma flotante (0.1 * 3) al mostrar.
const round2 = (n: number) => Math.round(n * 100) / 100;
