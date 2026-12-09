import { describe, expect, it } from "vitest";
import { buildWeek, dayStatus } from "./buildWeek";
import type { ScheduledRoutine } from "./WeekView";
import type { PlannedRoutine, WorkoutSession, WorkoutSet } from "./WorkoutSession";

const E_SQ = "e-sq";
const E_PM = "e-pm";
const E_BP = "e-bp";

const exercise = (id: string, name: string) => ({
  exerciseId: id,
  name,
  muscleGroup: "Otro",
  targetSets: 3,
  targetRepsMin: 8,
  targetRepsMax: 12,
});

const PIERNA: PlannedRoutine = { id: "r-pierna", name: "Pierna", exercises: [exercise(E_SQ, "Sentadilla"), exercise(E_PM, "Prensa")] };
const PECHO: PlannedRoutine = { id: "r-pecho", name: "Pecho", exercises: [exercise(E_BP, "Press banca")] };
const VACIA: PlannedRoutine = { id: "r-vacia", name: "Vacía", exercises: [] };

// Lunes y miercoles: Pierna. Viernes: Pecho.
const SCHEDULED: ScheduledRoutine[] = [
  { plan: PIERNA, weekdays: [1, 3] },
  { plan: PECHO, weekdays: [5] },
];

let seq = 0;
const set = (exerciseId: string, reps: number, weightKg: number, drops: [number, number][] = []): WorkoutSet => ({
  id: `s${++seq}`,
  exerciseId,
  exerciseName: exerciseId === E_SQ ? "Sentadilla" : exerciseId === E_PM ? "Prensa" : exerciseId === E_BP ? "Press banca" : "Extra",
  muscleGroup: "Otro",
  position: 1,
  reps,
  weightKg,
  createdAt: "2026-12-07T10:00:00Z",
  exerciseArchived: false,
  drops: drops.map(([r, w], i) => ({ id: `d${seq}-${i}`, position: i + 1, reps: r, weightKg: w })),
});

const session = (id: string, performedOn: string, sets: WorkoutSet[], routineId: string | null = null, startedAt = `${performedOn}T10:00:00Z`): WorkoutSession => ({
  id,
  routineId,
  routineName: routineId,
  performedOn,
  startedAt,
  finishedAt: null,
  notes: null,
  sets,
});

// Semana del lunes 7 al domingo 13 de diciembre de 2026; hoy = miercoles 9.
const build = (sessions: WorkoutSession[], today = "2026-12-09", weekStart = "2026-12-09") =>
  buildWeek({ weekStart, today, scheduled: SCHEDULED, sessions });

describe("dayStatus", () => {
  const ids = (...v: string[]) => new Set(v);
  it("descanso, libre y pendiente", () => {
    expect(dayStatus({ hasRoutines: false, plannedExerciseIds: ids(), doneExerciseIds: ids() })).toBe("rest");
    expect(dayStatus({ hasRoutines: false, plannedExerciseIds: ids(), doneExerciseIds: ids("x") })).toBe("free");
    expect(dayStatus({ hasRoutines: true, plannedExerciseIds: ids("a"), doneExerciseIds: ids() })).toBe("pending");
  });
  it("parcial y hecho", () => {
    expect(dayStatus({ hasRoutines: true, plannedExerciseIds: ids("a", "b"), doneExerciseIds: ids("a") })).toBe("partial");
    expect(dayStatus({ hasRoutines: true, plannedExerciseIds: ids("a", "b"), doneExerciseIds: ids("b", "a", "x") })).toBe("done");
  });
  it("hacer solo ejercicios fuera de lo planificado es parcial", () => {
    expect(dayStatus({ hasRoutines: true, plannedExerciseIds: ids("a"), doneExerciseIds: ids("x") })).toBe("partial");
  });
  it("rutina sin ejercicios activos: hecho con cualquier serie", () => {
    expect(dayStatus({ hasRoutines: true, plannedExerciseIds: ids(), doneExerciseIds: ids("x") })).toBe("done");
    expect(dayStatus({ hasRoutines: true, plannedExerciseIds: ids(), doneExerciseIds: ids() })).toBe("pending");
  });
});

describe("buildWeek", () => {
  it("devuelve 7 dias de lunes a domingo y normaliza cualquier fecha al lunes", () => {
    const w = build([], "2026-12-09", "2026-12-13");
    expect(w.start).toBe("2026-12-07");
    expect(w.end).toBe("2026-12-13");
    expect(w.days.map((d) => d.date)).toEqual([
      "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13",
    ]);
    expect(w.days.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("marca solo hoy y detecta la semana actual", () => {
    const w = build([]);
    expect(w.days.filter((d) => d.isToday).map((d) => d.date)).toEqual(["2026-12-09"]);
    expect(w.isCurrent).toBe(true);
    const other = build([], "2026-12-20", "2026-12-09");
    expect(other.isCurrent).toBe(false);
    expect(other.days.some((d) => d.isToday)).toBe(false);
  });

  it("calcula semana anterior y siguiente", () => {
    const w = build([]);
    expect(w.prevStart).toBe("2026-11-30");
    expect(w.nextStart).toBe("2026-12-14");
  });

  it("asigna lo planificado por dia de la semana", () => {
    const w = build([]);
    expect(w.days.map((d) => d.planned.map((r) => r.id))).toEqual([
      ["r-pierna"], [], ["r-pierna"], [], ["r-pecho"], [], [],
    ]);
    expect(w.days.map((d) => d.status)).toEqual(["pending", "rest", "pending", "rest", "pending", "rest", "rest"]);
  });

  it("varias rutinas el mismo dia, ordenadas por nombre", () => {
    const w = buildWeek({
      weekStart: "2026-12-07",
      today: "2026-12-07",
      scheduled: [
        { plan: PIERNA, weekdays: [1] },
        { plan: PECHO, weekdays: [1] },
      ],
      sessions: [],
    });
    expect(w.days[0].planned.map((r) => r.name)).toEqual(["Pecho", "Pierna"]);
  });

  it("agrega ejercicios, series y volumen incluyendo dropsets", () => {
    const sessions = [
      session("a", "2026-12-07", [set(E_SQ, 10, 100), set(E_SQ, 8, 100, [[6, 80]]), set(E_PM, 12, 50)], "r-pierna"),
    ];
    const lunes = build(sessions).days[0];
    // 10x100 + (8x100 + 6x80) + 12x50 = 1000 + 1280 + 600
    expect(lunes.totals).toEqual({ exerciseCount: 2, setCount: 3, volumeKg: 2880 });
    expect(lunes.exercises).toEqual([
      { exerciseId: E_PM, name: "Prensa", setCount: 1, volumeKg: 600, planned: true },
      { exerciseId: E_SQ, name: "Sentadilla", setCount: 2, volumeKg: 2280, planned: true },
    ]);
    expect(lunes.status).toBe("done");
  });

  it("une las series de varias sesiones del mismo dia", () => {
    const sessions = [
      session("a", "2026-12-07", [set(E_SQ, 10, 100)], "r-pierna", "2026-12-07T09:00:00Z"),
      session("b", "2026-12-07", [set(E_PM, 10, 50)], null, "2026-12-07T18:00:00Z"),
    ];
    const lunes = build(sessions).days[0];
    expect(lunes.status).toBe("done");
    expect(lunes.sessions.map((s) => s.id)).toEqual(["b", "a"]); // mas reciente primero
    expect(lunes.totals.setCount).toBe(2);
  });

  it("parcial cuando falta un ejercicio planificado", () => {
    const w = build([session("a", "2026-12-07", [set(E_SQ, 10, 100)], "r-pierna")]);
    expect(w.days[0].status).toBe("partial");
  });

  it("sin planificar con entrenamiento libre", () => {
    const w = build([session("a", "2026-12-08", [set("e-x", 10, 20)])]);
    const martes = w.days[1];
    expect(martes.status).toBe("free");
    expect(martes.exercises[0]).toMatchObject({ name: "Extra", planned: false });
  });

  it("ejercicios extra van despues de los planificados", () => {
    const w = build([session("a", "2026-12-07", [set("e-x", 5, 10), set(E_SQ, 10, 100)], "r-pierna")]);
    expect(w.days[0].exercises.map((e) => e.planned)).toEqual([true, false]);
  });

  it("ignora sesiones fuera de la semana", () => {
    const w = build([session("a", "2026-12-06", [set(E_SQ, 10, 100)]), session("b", "2026-12-14", [set(E_SQ, 10, 100)])]);
    expect(w.totals).toEqual({ sessionCount: 0, setCount: 0, volumeKg: 0, trainedDays: 0 });
  });

  it("totales semanales", () => {
    const w = build([
      session("a", "2026-12-07", [set(E_SQ, 10, 100), set(E_PM, 10, 50)], "r-pierna"),
      session("b", "2026-12-09", [set(E_SQ, 5, 100)], "r-pierna"),
      session("c", "2026-12-09", [set(E_PM, 5, 40)], "r-pierna"),
    ]);
    expect(w.totals).toEqual({ sessionCount: 3, setCount: 4, volumeKg: 1000 + 500 + 500 + 200, trainedDays: 2 });
  });

  it("sin ruido de coma flotante en el volumen", () => {
    const w = build([session("a", "2026-12-07", [set(E_SQ, 3, 0.1), set(E_SQ, 3, 0.1), set(E_SQ, 3, 0.1)], "r-pierna")]);
    expect(w.days[0].totals.volumeKg).toBe(0.9);
  });

  it("rutina sin ejercicios activos: pendiente y luego hecho con cualquier serie", () => {
    const scheduled = [{ plan: VACIA, weekdays: [1] }];
    const base = { weekStart: "2026-12-07", today: "2026-12-07", scheduled };
    expect(buildWeek({ ...base, sessions: [] }).days[0].status).toBe("pending");
    expect(buildWeek({ ...base, sessions: [session("a", "2026-12-07", [set("e-x", 5, 10)])] }).days[0].status).toBe("done");
  });

  it("cambio de horario: abril y septiembre mantienen 7 dias consecutivos", () => {
    for (const weekStart of ["2026-04-05", "2026-09-06", "2026-03-30", "2026-08-31"]) {
      const w = buildWeek({ weekStart, today: weekStart, scheduled: [], sessions: [] });
      expect(w.days).toHaveLength(7);
      expect(w.days.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(w.days[0].date <= weekStart && weekStart <= w.days[6].date).toBe(true);
    }
  });

  it("domingo 23:30 en Chile sigue en la semana que termina ese domingo", () => {
    // hoy = domingo 13; la semana va del 7 al 13 y hoy es el ultimo dia
    const w = build([], "2026-12-13", "2026-12-13");
    expect(w.days[6].isToday).toBe(true);
    expect(w.start).toBe("2026-12-07");
  });
});
