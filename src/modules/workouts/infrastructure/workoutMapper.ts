import type { PlannedRoutine, SessionSummary, WorkoutSession, WorkoutSet } from "../domain/WorkoutSession";

/** Filas tal como las devuelve PostgREST (numeric llega como number). */
export interface DropRow {
  id: string;
  position: number;
  reps: number;
  weight_kg: number;
}

export interface SetRow {
  id: string;
  exercise_id: string;
  position: number;
  reps: number;
  weight_kg: number;
  created_at: string;
  exercises: { name: string; muscle_group: string; archived_at: string | null } | null;
  set_drops: DropRow[];
}

export interface SessionRow {
  id: string;
  routine_id: string | null;
  performed_on: string;
  started_at: string;
  finished_at: string | null;
  notes: string | null;
  routines: { name: string } | null;
  workout_sets: SetRow[];
}

export const SESSION_COLUMNS =
  "id, routine_id, performed_on, started_at, finished_at, notes, routines(name), " +
  "workout_sets(id, exercise_id, position, reps, weight_kg, created_at, exercises(name, muscle_group, archived_at), " +
  "set_drops(id, position, reps, weight_kg))";

export const SUMMARY_COLUMNS =
  "id, routine_id, performed_on, started_at, finished_at, routines(name), workout_sets(count)";

export interface SummaryRow {
  id: string;
  routine_id: string | null;
  performed_on: string;
  started_at: string;
  finished_at: string | null;
  routines: { name: string } | null;
  workout_sets: { count: number }[];
}

const num = (v: number | string) => Number(v);

function toSet(row: SetRow): WorkoutSet {
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    exerciseName: row.exercises?.name ?? "Ejercicio",
    muscleGroup: row.exercises?.muscle_group ?? "Otro",
    exerciseArchived: row.exercises?.archived_at != null,
    position: row.position,
    reps: row.reps,
    weightKg: num(row.weight_kg),
    createdAt: row.created_at,
    drops: [...row.set_drops]
      .sort((a, b) => a.position - b.position)
      .map((d) => ({ id: d.id, position: d.position, reps: d.reps, weightKg: num(d.weight_kg) })),
  };
}

export function toSession(row: SessionRow): WorkoutSession {
  return {
    id: row.id,
    routineId: row.routine_id,
    routineName: row.routines?.name ?? null,
    performedOn: row.performed_on,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    notes: row.notes,
    sets: row.workout_sets.map(toSet),
  };
}

export function toSummary(row: SummaryRow): SessionSummary {
  return {
    id: row.id,
    routineId: row.routine_id,
    routineName: row.routines?.name ?? null,
    performedOn: row.performed_on,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    setCount: row.workout_sets[0]?.count ?? 0,
  };
}

/** Rutina con dias y ejercicios embebidos. Los overrides de la rutina (null) heredan los del ejercicio. */
export interface PlanRow {
  id: string;
  name: string;
  routine_exercises: {
    position: number;
    target_sets: number | null;
    target_reps_min: number | null;
    target_reps_max: number | null;
    exercises: {
      id: string;
      name: string;
      muscle_group: string;
      target_sets: number;
      target_reps_min: number;
      target_reps_max: number;
      archived_at: string | null;
    } | null;
  }[];
}

export const PLAN_COLUMNS =
  "id, name, routine_exercises(position, target_sets, target_reps_min, target_reps_max, " +
  "exercises(id, name, muscle_group, target_sets, target_reps_min, target_reps_max, archived_at))";

export function toPlannedRoutine(row: PlanRow): PlannedRoutine {
  return {
    id: row.id,
    name: row.name,
    exercises: [...row.routine_exercises]
      .filter((re) => re.exercises !== null && re.exercises.archived_at === null)
      .sort((a, b) => a.position - b.position)
      .map((re) => {
        const ex = re.exercises!;
        return {
          exerciseId: ex.id,
          name: ex.name,
          muscleGroup: ex.muscle_group,
          targetSets: re.target_sets ?? ex.target_sets,
          targetRepsMin: re.target_reps_min ?? ex.target_reps_min,
          targetRepsMax: re.target_reps_max ?? ex.target_reps_max,
        };
      }),
  };
}
