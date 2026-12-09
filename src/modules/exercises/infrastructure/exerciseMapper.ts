import type { Exercise, ExerciseData } from "../domain/Exercise";
import type { MuscleGroup } from "../domain/MuscleGroup";

/** Fila de public.exercises tal como la devuelve PostgREST. */
export interface ExerciseRow {
  id: string;
  name: string;
  muscle_group: string;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  archived_at: string | null;
}

export const EXERCISE_COLUMNS = "id, name, muscle_group, target_sets, target_reps_min, target_reps_max, archived_at";

export function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    muscleGroup: row.muscle_group as MuscleGroup,
    targetSets: row.target_sets,
    targetRepsMin: row.target_reps_min,
    targetRepsMax: row.target_reps_max,
    archivedAt: row.archived_at,
  };
}

export function toRowData(data: ExerciseData) {
  return {
    name: data.name,
    muscle_group: data.muscleGroup,
    target_sets: data.targetSets,
    target_reps_min: data.targetRepsMin,
    target_reps_max: data.targetRepsMax,
  };
}
