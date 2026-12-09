import type { MuscleGroup } from "./MuscleGroup";

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  /** ISO 8601 o null si esta activo. */
  archivedAt: string | null;
}

/** Datos editables de un ejercicio (ya validados). */
export type ExerciseData = Pick<
  Exercise,
  "name" | "muscleGroup" | "targetSets" | "targetRepsMin" | "targetRepsMax"
>;

export type ExerciseStatus = "active" | "archived";
