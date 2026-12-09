import type { SetValues } from "./WorkoutSession";

/**
 * Valores con los que arranca el formulario de la proxima serie: la ultima serie del ejercicio en la sesion
 * actual (la de mayor posicion); si aun no hay, la ultima serie del entrenamiento anterior
 * (`lastWorkoutSets` va ordenado por posicion). null si no hay ninguna.
 */
export function prefillSource(
  currentSessionSets: readonly (SetValues & { position: number })[],
  lastWorkoutSets: readonly SetValues[],
): SetValues | null {
  if (currentSessionSets.length > 0) {
    const last = currentSessionSets.reduce((a, b) => (b.position > a.position ? b : a));
    return { reps: last.reps, weightKg: last.weightKg };
  }
  const last = lastWorkoutSets.at(-1);
  return last ? { reps: last.reps, weightKg: last.weightKg } : null;
}
