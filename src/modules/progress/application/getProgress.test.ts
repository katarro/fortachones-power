import { describe, expect, it, vi } from "vitest";
import type { ProgressRepository } from "../domain/ProgressRepository";
import type { ProgressExercise, WeeklyAggregate } from "../domain/WeeklyPoint";
import { getProgress, type ProgressDeps } from "./getProgress";

const SENTADILLA: ProgressExercise = { id: "3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a01", name: "Sentadilla", archived: false };
const REMO: ProgressExercise = { id: "3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a02", name: "Remo", archived: true };
const AJENO = "3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6aff";

class FakeRepo implements ProgressRepository {
  constructor(
    private exercises: ProgressExercise[] = [REMO, SENTADILLA],
    private rows: WeeklyAggregate[] = [],
  ) {}
  listSelectableExercises = vi.fn(async () => this.exercises);
  weeklyAggregate = vi.fn(async (_id: string, from: string, to: string) =>
    this.rows.filter((r) => r.weekStart >= from && r.weekStart <= to),
  );
}

const deps = (repo: FakeRepo): ProgressDeps => ({ repo, userId: "user-a", today: "2026-12-09" });

describe("getProgress", () => {
  it("sin ?ejercicio elige el primero activo y usa 12 semanas", async () => {
    const repo = new FakeRepo();
    const view = await getProgress(deps(repo), {});
    expect(view.kind).toBe("ok");
    if (view.kind !== "ok") return;
    expect(view.selected.id).toBe(SENTADILLA.id);
    expect(view.range).toBe(12);
    expect(view.points).toHaveLength(12);
    expect(view.points[11].weekStart).toBe("2026-12-07");
    expect(view.hasData).toBe(false);
  });

  it("consulta el rango exacto (lunes inicial a domingo final) y rellena huecos", async () => {
    const repo = new FakeRepo([SENTADILLA], [
      { weekStart: "2026-11-30", maxWeightKg: 100, volumeKg: 3000 },
      { weekStart: "2026-12-07", maxWeightKg: 105, volumeKg: 3500 },
    ]);
    const view = await getProgress(deps(repo), { rawExercise: SENTADILLA.id, rawRange: "8" });
    expect(repo.weeklyAggregate).toHaveBeenCalledWith(SENTADILLA.id, "2026-10-19", "2026-12-13");
    if (view.kind !== "ok") throw new Error("esperaba ok");
    expect(view.points).toHaveLength(8);
    expect(view.hasData).toBe(true);
    expect(view.points[5]).toEqual({ weekStart: "2026-11-23", maxWeightKg: null, volumeKg: null });
    expect(view.points[7].maxWeightKg).toBe(105);
  });

  it("permite un ejercicio archivado con historial", async () => {
    const view = await getProgress(deps(new FakeRepo()), { rawExercise: REMO.id, rawRange: "26" });
    expect(view.kind === "ok" && view.selected.archived).toBe(true);
    expect(view.kind === "ok" && view.points).toHaveLength(26);
  });

  it("ejercicio ajeno, inexistente o con formato invalido => not_found sin consultar el agregado", async () => {
    const repo = new FakeRepo();
    for (const raw of [AJENO, "no-es-uuid", ["x"], ""]) {
      expect((await getProgress(deps(repo), { rawExercise: raw })).kind, String(raw)).toBe("not_found");
    }
    expect(repo.weeklyAggregate).not.toHaveBeenCalled();
  });

  it("sin ejercicios => no_exercises", async () => {
    expect((await getProgress(deps(new FakeRepo([])), {})).kind).toBe("no_exercises");
  });

  it("un rango invalido cae a 12", async () => {
    const view = await getProgress(deps(new FakeRepo()), { rawRange: "99" });
    expect(view.kind === "ok" && view.range).toBe(12);
  });

  it("propaga los fallos del repositorio", async () => {
    const repo = new FakeRepo();
    repo.weeklyAggregate.mockRejectedValueOnce(new Error("db"));
    await expect(getProgress(deps(repo), {})).rejects.toThrow("db");
  });
});
