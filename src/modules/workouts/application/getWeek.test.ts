import { describe, expect, it, vi } from "vitest";
import type { WeekPlanSource, WeekSessionSource } from "../domain/WeekRepository";
import type { ScheduledRoutine } from "../domain/WeekView";
import type { WorkoutSession } from "../domain/WorkoutSession";
import { getWeek, type WeekDeps } from "./getWeek";

const PLAN: ScheduledRoutine = {
  plan: {
    id: "r1",
    name: "Pierna",
    exercises: [{ exerciseId: "e1", name: "Sentadilla", muscleGroup: "Cuadriceps", targetSets: 3, targetRepsMin: 8, targetRepsMax: 12 }],
  },
  weekdays: [1, 3],
};

const SESSION: WorkoutSession = {
  id: "s1",
  routineId: "r1",
  routineName: "Pierna",
  performedOn: "2026-12-07",
  startedAt: "2026-12-07T13:00:00Z",
  finishedAt: null,
  notes: null,
  sets: [
    {
      id: "set1",
      exerciseId: "e1",
      exerciseName: "Sentadilla",
      muscleGroup: "Cuadriceps",
      position: 1,
      reps: 10,
      weightKg: 100,
      createdAt: "2026-12-07T13:05:00Z",
      exerciseArchived: false,
      drops: [{ id: "d1", position: 1, reps: 8, weightKg: 80 }],
    },
  ],
};

class FakeSource implements WeekPlanSource, WeekSessionSource {
  listScheduled = vi.fn(async () => [PLAN]);
  listSessionsBetween = vi.fn(async (start: string, end: string) =>
    [SESSION].filter((s) => s.performedOn >= start && s.performedOn <= end),
  );
}

const deps = (source = new FakeSource(), today = "2026-12-09"): WeekDeps => ({
  plan: source,
  sessions: source,
  userId: "user-a",
  today,
});

describe("getWeek", () => {
  it("lee planificado y realizado con una consulta cada uno, acotada al rango de la semana", async () => {
    const source = new FakeSource();
    const week = await getWeek(deps(source));
    expect(source.listScheduled).toHaveBeenCalledTimes(1);
    expect(source.listSessionsBetween).toHaveBeenCalledTimes(1);
    expect(source.listSessionsBetween).toHaveBeenCalledWith("2026-12-07", "2026-12-13");
    expect(week.start).toBe("2026-12-07");
  });

  it("compone planificado vs realizado (volumen con dropsets)", async () => {
    const week = await getWeek(deps());
    const [lunes, , miercoles] = week.days;
    expect(lunes.status).toBe("done");
    expect(lunes.totals).toEqual({ exerciseCount: 1, setCount: 1, volumeKg: 1640 });
    expect(miercoles.status).toBe("pending");
    expect(miercoles.isToday).toBe(true);
  });

  it("navega a otra semana con ?semana y consulta ese rango", async () => {
    const source = new FakeSource();
    const week = await getWeek(deps(source), "2026-12-17");
    expect(source.listSessionsBetween).toHaveBeenCalledWith("2026-12-14", "2026-12-20");
    expect(week.isCurrent).toBe(false);
    expect(week.totals.sessionCount).toBe(0);
  });

  it("un parametro invalido cae a la semana actual", async () => {
    const source = new FakeSource();
    const week = await getWeek(deps(source), "2026-02-30");
    expect(week.start).toBe("2026-12-07");
    expect(week.isCurrent).toBe(true);
  });

  it("propaga los fallos del repositorio", async () => {
    const source = new FakeSource();
    source.listSessionsBetween.mockRejectedValueOnce(new Error("db"));
    await expect(getWeek(deps(source))).rejects.toThrow("db");
  });
});
