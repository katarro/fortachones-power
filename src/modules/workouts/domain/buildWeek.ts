import { addDays, isoWeekday, weekRange } from "@/shared/lib/dates/santiago";
import { sessionVolume } from "./volume";
import type { DayStatus, DayView, DoneExercise, ScheduledRoutine, WeekView } from "./WeekView";
import type { PlannedRoutine, WorkoutSession } from "./WorkoutSession";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Estado del dia segun lo planificado (ids de ejercicios activos) y lo realizado. */
export function dayStatus(args: {
  hasRoutines: boolean;
  plannedExerciseIds: ReadonlySet<string>;
  doneExerciseIds: ReadonlySet<string>;
}): DayStatus {
  const { hasRoutines, plannedExerciseIds, doneExerciseIds } = args;
  const anyDone = doneExerciseIds.size > 0;
  if (!hasRoutines) return anyDone ? "free" : "rest";
  if (!anyDone) return "pending";
  // Rutina sin ejercicios activos: cualquier serie cuenta como hecho.
  if (plannedExerciseIds.size === 0) return "done";
  for (const id of plannedExerciseIds) if (!doneExerciseIds.has(id)) return "partial";
  return "done";
}

function buildDay(date: string, today: string, routines: PlannedRoutine[], sessions: WorkoutSession[]): DayView {
  const plannedIds = new Set(routines.flatMap((r) => r.exercises.map((e) => e.exerciseId)));
  const byExercise = new Map<string, DoneExercise>();

  for (const session of sessions) {
    for (const set of session.sets) {
      const volume = sessionVolume([set]);
      const current = byExercise.get(set.exerciseId);
      if (current) {
        current.setCount += 1;
        current.volumeKg = round2(current.volumeKg + volume);
      } else {
        byExercise.set(set.exerciseId, {
          exerciseId: set.exerciseId,
          name: set.exerciseName,
          setCount: 1,
          volumeKg: volume,
          planned: plannedIds.has(set.exerciseId),
        });
      }
    }
  }

  const exercises = [...byExercise.values()].sort(
    (a, b) => Number(b.planned) - Number(a.planned) || a.name.localeCompare(b.name, "es"),
  );
  const setCount = exercises.reduce((acc, e) => acc + e.setCount, 0);
  const volumeKg = round2(exercises.reduce((acc, e) => acc + e.volumeKg, 0));

  return {
    date,
    weekday: isoWeekday(date),
    isToday: date === today,
    status: dayStatus({
      hasRoutines: routines.length > 0,
      plannedExerciseIds: plannedIds,
      doneExerciseIds: new Set(byExercise.keys()),
    }),
    planned: routines,
    // Mas recientes primero, igual que "Sesiones de hoy".
    sessions: [...sessions]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .map((s) => ({
        id: s.id,
        routineId: s.routineId,
        routineName: s.routineName,
        finishedAt: s.finishedAt,
        setCount: s.sets.length,
        volumeKg: sessionVolume(s.sets),
      })),
    exercises,
    totals: { exerciseCount: exercises.length, setCount, volumeKg },
  };
}

/**
 * Compone la semana (lunes a domingo) que contiene `weekStart` a partir de lo planificado y lo realizado.
 * Funcion pura: no lee el reloj; `today` llega ya calculado en Santiago.
 */
export function buildWeek(args: {
  weekStart: string;
  today: string;
  scheduled: readonly ScheduledRoutine[];
  sessions: readonly WorkoutSession[];
}): WeekView {
  const { start, end } = weekRange(args.weekStart);
  const days: DayView[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i);
    const weekday = i + 1;
    const routines = args.scheduled
      .filter((r) => r.weekdays.includes(weekday))
      .map((r) => r.plan)
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
    days.push(
      buildDay(
        date,
        args.today,
        routines,
        args.sessions.filter((s) => s.performedOn === date),
      ),
    );
  }

  const withSets = days.filter((d) => d.totals.setCount > 0);
  return {
    start,
    end,
    days,
    isCurrent: args.today >= start && args.today <= end,
    prevStart: addDays(start, -7),
    nextStart: addDays(start, 7),
    totals: {
      sessionCount: days.reduce((acc, d) => acc + d.sessions.length, 0),
      setCount: days.reduce((acc, d) => acc + d.totals.setCount, 0),
      volumeKg: round2(days.reduce((acc, d) => acc + d.totals.volumeKg, 0)),
      trainedDays: withSets.length,
    },
  };
}
