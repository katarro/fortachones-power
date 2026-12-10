import { describe, expect, it, vi } from "vitest";
import { HISTORY_PAGE_SIZE, TREND_POINTS } from "../domain/exerciseDetail.schema";
import type { ExerciseInfo, HistorySession, SessionPeak } from "../domain/ExerciseDetail";
import type { ExerciseDetailRepository } from "../domain/ExerciseDetailRepository";
import { getExerciseDetail, loadHistoryPage } from "./getExerciseDetail";

const ID = "3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a01";
const AJENO = "3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6aff";

const EXERCISE: ExerciseInfo = {
  id: ID,
  name: "Press banca",
  muscleGroup: "Pecho",
  targetSets: 4,
  targetRepsMin: 6,
  targetRepsMax: 10,
  archived: false,
};

/** Sesion n (1 = la mas antigua) con una serie de 100 kg x n y, en la 3, un dropset. */
const day = (n: number) => `2026-11-${String(n).padStart(2, "0")}`;
const sessionN = (n: number): HistorySession => ({
  sessionId: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  performedOn: day(n),
  startedAt: `${day(n)}T10:00:00+00:00`,
  sets: [
    {
      position: 1,
      reps: n,
      weightKg: 100,
      drops: n === 3 ? [{ position: 1, reps: 10, weightKg: 50 }] : [],
    },
  ],
});
const peakN = (n: number): SessionPeak => ({
  sessionId: sessionN(n).sessionId,
  performedOn: day(n),
  startedAt: `${day(n)}T10:00:00+00:00`,
  weightKg: 100,
  reps: n,
});

/** Repositorio falso con N sesiones; respeta limite y cursor como la RPC (mas reciente primero). */
class FakeRepo implements ExerciseDetailRepository {
  constructor(
    private total: number,
    private exercise: ExerciseInfo | null = EXERCISE,
  ) {}
  findExercise = vi.fn(async (id: string) => (this.exercise && id === this.exercise.id ? this.exercise : null));
  sessionPeaks = vi.fn(async () => Array.from({ length: this.total }, (_, i) => peakN(i + 1)));
  historyPage = vi.fn(async (_id: string, limit: number, after: string | null) => {
    const all = Array.from({ length: this.total }, (_, i) => sessionN(this.total - i)); // desc
    const start = after === null ? 0 : all.findIndex((s) => s.sessionId === after) + 1;
    return all.slice(start, start + limit);
  });
}

describe("getExerciseDetail", () => {
  it("id mal formado, inexistente o ajeno => not_found sin consultar historial ni picos", async () => {
    const repo = new FakeRepo(3);
    for (const raw of ["basura", "", undefined, ["x"], AJENO]) {
      expect((await getExerciseDetail({ repo }, raw)).kind, String(raw)).toBe("not_found");
    }
    expect(repo.sessionPeaks).not.toHaveBeenCalled();
    expect(repo.historyPage).not.toHaveBeenCalled();
  });

  it("nunca hecho: ok con record, ultima marca e historial vacios", async () => {
    const view = await getExerciseDetail({ repo: new FakeRepo(0) }, ID);
    if (view.kind !== "ok") throw new Error("esperaba ok");
    expect(view.record).toBeNull();
    expect(view.lastMark).toBeNull();
    expect(view.history).toEqual({ sessions: [], nextCursor: null });
    expect(view.trend).toEqual([]);
  });

  it("ultima marca = sesion mas reciente; record con desempate por reps; volumen con dropsets", async () => {
    const view = await getExerciseDetail({ repo: new FakeRepo(3) }, ID);
    if (view.kind !== "ok") throw new Error("esperaba ok");
    expect(view.lastMark?.performedOn).toBe(day(3));
    expect(view.lastMark?.volumeKg).toBe(3 * 100 + 10 * 50);
    expect(view.record).toEqual({ weightKg: 100, reps: 3, performedOn: day(3) });
    expect(view.history.sessions.map((s) => s.performedOn)).toEqual([day(3), day(2), day(1)]);
    expect(view.history.nextCursor).toBeNull();
  });

  it("exactamente una pagina completa => sin 'cargar mas'", async () => {
    const view = await getExerciseDetail({ repo: new FakeRepo(HISTORY_PAGE_SIZE) }, ID);
    if (view.kind !== "ok") throw new Error("esperaba ok");
    expect(view.history.sessions).toHaveLength(HISTORY_PAGE_SIZE);
    expect(view.history.nextCursor).toBeNull();
  });

  it("mas de una pagina: pide una de mas, devuelve el tamano de pagina y el cursor es la ultima sesion", async () => {
    const repo = new FakeRepo(HISTORY_PAGE_SIZE + 5);
    const view = await getExerciseDetail({ repo }, ID);
    if (view.kind !== "ok") throw new Error("esperaba ok");
    expect(repo.historyPage).toHaveBeenCalledWith(ID, HISTORY_PAGE_SIZE + 1, null);
    expect(view.history.sessions).toHaveLength(HISTORY_PAGE_SIZE);
    expect(view.history.nextCursor).toBe(view.history.sessions[HISTORY_PAGE_SIZE - 1].sessionId);
  });

  it("la tendencia se limita a los ultimos puntos y el record usa todas las sesiones", async () => {
    const view = await getExerciseDetail({ repo: new FakeRepo(TREND_POINTS + 5) }, ID);
    if (view.kind !== "ok") throw new Error("esperaba ok");
    expect(view.trend).toHaveLength(TREND_POINTS);
    expect(view.trend[TREND_POINTS - 1].performedOn).toBe(day(TREND_POINTS + 5));
  });

  it("un ejercicio archivado se muestra", async () => {
    const repo = new FakeRepo(1, { ...EXERCISE, archived: true });
    const view = await getExerciseDetail({ repo }, ID);
    expect(view.kind === "ok" && view.exercise.archived).toBe(true);
  });

  it("propaga los fallos del repositorio", async () => {
    const repo = new FakeRepo(2);
    repo.sessionPeaks.mockRejectedValueOnce(new Error("db"));
    await expect(getExerciseDetail({ repo }, ID)).rejects.toThrow("db");
  });
});

describe("loadHistoryPage (cargar mas)", () => {
  it("recorre todas las paginas por cursor sin repetir ni saltar sesiones", async () => {
    const total = HISTORY_PAGE_SIZE * 2 + 3;
    const repo = new FakeRepo(total);
    const seen: string[] = [];
    let after: string | null = null;
    for (let guard = 0; guard < 10; guard++) {
      const res = await loadHistoryPage({ repo }, { exerciseId: ID, after });
      if (!res.ok) throw new Error("esperaba ok");
      seen.push(...res.page.sessions.map((s) => s.performedOn));
      if (res.page.nextCursor === null) break;
      after = res.page.nextCursor;
    }
    expect(seen).toHaveLength(total);
    expect(new Set(seen).size).toBe(total);
    expect(seen).toEqual([...seen].sort().reverse());
  });

  it("entrada invalida => error en espanol sin consultar", async () => {
    const repo = new FakeRepo(3);
    for (const raw of [{ exerciseId: "x", after: null }, { exerciseId: ID, after: "x" }, null, {}]) {
      const res = await loadHistoryPage({ repo }, raw);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.message).toMatch(/historial/);
    }
    expect(repo.historyPage).not.toHaveBeenCalled();
  });

  it("ejercicio ajeno (la RLS devuelve vacio) => pagina vacia", async () => {
    const repo = new FakeRepo(3);
    repo.historyPage.mockResolvedValueOnce([]);
    const res = await loadHistoryPage({ repo }, { exerciseId: AJENO, after: null });
    expect(res).toEqual({ ok: true, page: { sessions: [], nextCursor: null } });
  });
});
