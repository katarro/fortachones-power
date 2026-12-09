import type { ProgressExercise, WeeklyAggregate } from "./WeeklyPoint";

/** Puerto de lectura del progreso. Lo implementa Supabase en infrastructure y un falso en los tests. */
export interface ProgressRepository {
  /** Ejercicios activos y archivados con historial, ordenados por nombre. */
  listSelectableExercises(): Promise<ProgressExercise[]>;
  /** Agregado semanal solo de las semanas con datos, entre from y to (inclusive), orden ascendente. */
  weeklyAggregate(exerciseId: string, from: string, to: string): Promise<WeeklyAggregate[]>;
}
