import type { Routine, RoutineExercise } from "../domain/Routine";

interface ExerciseEmbed {
  id: string;
  name: string;
  muscle_group: string;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  archived_at: string | null;
}

/** Fila de public.routines con sus relaciones embebidas, tal como la devuelve PostgREST. */
export interface RoutineRow {
  id: string;
  name: string;
  archived_at: string | null;
  routine_days: { weekday: number }[];
  routine_exercises: { exercise_id: string; position: number; exercises: ExerciseEmbed | null }[];
}

export const ROUTINE_COLUMNS =
  "id, name, archived_at, routine_days(weekday), " +
  "routine_exercises(exercise_id, position, exercises(id, name, muscle_group, target_sets, target_reps_min, target_reps_max, archived_at))";

export function toRoutine(row: RoutineRow): Routine {
  const exercises: RoutineExercise[] = row.routine_exercises
    .filter((re) => re.exercises !== null)
    .map((re) => {
      const ex = re.exercises as ExerciseEmbed;
      return {
        exerciseId: re.exercise_id,
        position: re.position,
        name: ex.name,
        muscleGroup: ex.muscle_group,
        targetSets: ex.target_sets,
        targetRepsMin: ex.target_reps_min,
        targetRepsMax: ex.target_reps_max,
        archived: ex.archived_at !== null,
      };
    })
    .sort((a, b) => a.position - b.position);

  return {
    id: row.id,
    name: row.name,
    archivedAt: row.archived_at,
    weekdays: row.routine_days.map((d) => d.weekday).sort((a, b) => a - b),
    exercises,
  };
}
