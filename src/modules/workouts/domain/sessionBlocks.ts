import { prefillSource } from "./prefill";
import type { PlannedRoutine, SetValues, WorkoutSession, WorkoutSet } from "./WorkoutSession";

export interface ExerciseBlock {
  exerciseId: string;
  name: string;
  /** Grupo muscular (colorea el titulo); "Otro" si no se conoce. */
  muscleGroup: string;
  /** Objetivo de la rutina; null para ejercicios agregados libremente. */
  target: { sets: number; repsMin: number; repsMax: number } | null;
  /** Series de este ejercicio en la sesion, por posicion. */
  sets: WorkoutSet[];
  /** Valores con los que arranca el formulario de la proxima serie. */
  initial: SetValues;
  /** Todas las series del entrenamiento anterior de este ejercicio, por posicion (informativo). */
  lastTime: SetValues[];
}

const DEFAULT_REPS = 10;

/** Bloque vacio de un ejercicio agregado a mano a la sesion (aun sin series). */
export function emptyBlock(
  exerciseId: string,
  name: string,
  muscleGroup: string,
  lastTime: SetValues[],
): ExerciseBlock {
  return {
    exerciseId,
    name,
    muscleGroup,
    target: null,
    sets: [],
    lastTime,
    initial: prefillSource([], lastTime) ?? { reps: DEFAULT_REPS, weightKg: 0 },
  };
}

/**
 * Ejercicios de una sesion: primero los planificados por la rutina (activos, en su orden), luego los que
 * solo tienen series (libres o archivados despues), por el momento de su primera serie.
 */
export function sessionBlocks(
  session: Pick<WorkoutSession, "sets">,
  plan: PlannedRoutine | null,
  lastSets: Record<string, SetValues[]>,
): ExerciseBlock[] {
  const byExercise = new Map<string, WorkoutSet[]>();
  for (const set of session.sets) {
    const list = byExercise.get(set.exerciseId) ?? [];
    list.push(set);
    byExercise.set(set.exerciseId, list);
  }

  const make = (
    exerciseId: string,
    name: string,
    muscleGroup: string,
    target: ExerciseBlock["target"],
  ): ExerciseBlock => {
    const sets = [...(byExercise.get(exerciseId) ?? [])].sort((a, b) => a.position - b.position);
    const lastTime = lastSets[exerciseId] ?? [];
    return {
      exerciseId,
      name,
      muscleGroup,
      target,
      sets,
      lastTime,
      initial: prefillSource(sets, lastTime) ?? { reps: target?.repsMin ?? DEFAULT_REPS, weightKg: 0 },
    };
  };

  const blocks: ExerciseBlock[] = [];
  const planned = new Set<string>();
  for (const ex of plan?.exercises ?? []) {
    planned.add(ex.exerciseId);
    blocks.push(
      make(ex.exerciseId, ex.name, ex.muscleGroup, { sets: ex.targetSets, repsMin: ex.targetRepsMin, repsMax: ex.targetRepsMax }),
    );
  }

  const extras = [...byExercise.entries()]
    .filter(([id]) => !planned.has(id))
    .map(([id, sets]) => ({
      id,
      name: sets[0].exerciseName,
      muscleGroup: sets[0].muscleGroup,
      firstAt: sets.reduce((min, s) => (s.createdAt < min ? s.createdAt : min), sets[0].createdAt),
    }))
    .sort((a, b) => a.firstAt.localeCompare(b.firstAt));
  for (const extra of extras) blocks.push(make(extra.id, extra.name, extra.muscleGroup, null));

  return blocks;
}
