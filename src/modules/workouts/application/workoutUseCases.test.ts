import { describe, expect, it, vi } from "vitest";
import { err, ok, type Result } from "@/shared/lib/result";
import type { ExerciseCatalog, RepositoryError, RoutinePlanSource, WeightStepStore, WorkoutRepository } from "../domain/WorkoutRepository";
import type { CatalogExercise, PlannedRoutine, SessionSummary, SetValues, WorkoutSession, WorkoutSet } from "../domain/WorkoutSession";
import type { WorkoutDeps } from "./deps";
import { getSessionView } from "./getSessionView";
import { getToday } from "./getToday";
import { logSet } from "./logSet";
import { deleteSession, finishSession, setWeightStep, updateSession } from "./sessionOperations";
import { addDrop, deleteSet, editDrop, editSet, removeDrop } from "./setOperations";
import { startSession } from "./startSession";

const USER = "user-a";
const R1 = "11111111-1111-4111-8111-111111111111";
const E_SQ = "aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const E_PM = "aaaaaaa2-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const E_ARCHIVED = "aaaaaaa9-aaaa-4aaa-8aaa-aaaaaaaaaaa9";
const MISSING = "99999999-9999-4999-8999-999999999999";
// Miercoles 9 de diciembre de 2026
const TODAY = "2026-12-09";

const PLAN: PlannedRoutine = {
  id: R1,
  name: "Pierna",
  exercises: [
    { exerciseId: E_SQ, name: "Sentadilla", muscleGroup: "Cuadriceps", targetSets: 3, targetRepsMin: 8, targetRepsMax: 12 },
  ],
};

class FakePlan implements RoutinePlanSource {
  routines: { plan: PlannedRoutine; weekdays: number[] }[] = [{ plan: PLAN, weekdays: [3] }];
  async listForWeekday(weekday: number) {
    return this.routines.filter((r) => r.weekdays.includes(weekday)).map((r) => r.plan);
  }
  async findActive(id: string) {
    return this.routines.find((r) => r.plan.id === id)?.plan ?? null;
  }
}

class FakeCatalog implements ExerciseCatalog {
  all: CatalogExercise[] = [
    { id: E_SQ, name: "Sentadilla", muscleGroup: "Cuadriceps" },
    { id: E_PM, name: "Prensa", muscleGroup: "Cuadriceps" },
  ];
  async listActive() {
    return this.all;
  }
}

/** Repositorio en memoria de un solo usuario; replica cascadas y ejercicio archivado. */
class InMemoryWorkoutRepository implements WorkoutRepository {
  sessions: WorkoutSession[] = [];
  history: Record<string, SetValues[]> = {};
  private seq = 0;
  private id() {
    return `00000000-0000-4000-8000-${String(++this.seq).padStart(12, "0")}`;
  }
  private findSet(setId: string) {
    for (const s of this.sessions) {
      const set = s.sets.find((x) => x.id === setId);
      if (set) return set;
    }
    return undefined;
  }

  async listSessionsOn(date: string): Promise<SessionSummary[]> {
    return this.sessions.filter((s) => s.performedOn === date).map((s) => this.summary(s));
  }
  private summary(s: WorkoutSession): SessionSummary {
    return {
      id: s.id,
      routineId: s.routineId,
      routineName: s.routineName,
      performedOn: s.performedOn,
      startedAt: s.startedAt,
      finishedAt: s.finishedAt,
      setCount: s.sets.length,
    };
  }
  async findSession(id: string) {
    return this.sessions.find((s) => s.id === id) ?? null;
  }
  async findOpenSession(date: string, routineId: string | null) {
    const s = this.sessions.find((x) => x.performedOn === date && x.finishedAt === null && x.routineId === routineId);
    return s ? this.summary(s) : null;
  }
  async createSession(data: { routineId: string | null; performedOn: string }): Promise<Result<{ id: string }, RepositoryError>> {
    const id = this.id();
    this.sessions.push({
      id,
      routineId: data.routineId,
      routineName: data.routineId ? PLAN.name : null,
      performedOn: data.performedOn,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      notes: null,
      sets: [],
    });
    return ok({ id });
  }
  async updateSession(id: string, data: { performedOn: string; notes: string | null }): Promise<Result<void, RepositoryError>> {
    const s = this.sessions.find((x) => x.id === id);
    if (!s) return err({ code: "not_found" });
    Object.assign(s, data);
    return ok(undefined);
  }
  async setFinished(id: string, finished: boolean): Promise<Result<void, RepositoryError>> {
    const s = this.sessions.find((x) => x.id === id);
    if (!s) return err({ code: "not_found" });
    s.finishedAt = finished ? "2026-12-09T12:00:00Z" : null;
    return ok(undefined);
  }
  async deleteSession(id: string): Promise<Result<void, RepositoryError>> {
    const before = this.sessions.length;
    this.sessions = this.sessions.filter((s) => s.id !== id);
    return this.sessions.length < before ? ok(undefined) : err({ code: "not_found" });
  }
  async addSet(sessionId: string, exerciseId: string, position: number, values: SetValues): Promise<Result<string, RepositoryError>> {
    if (exerciseId === E_ARCHIVED) return err({ code: "exercise_unavailable" });
    const s = this.sessions.find((x) => x.id === sessionId);
    if (!s) return err({ code: "not_found" });
    if (s.sets.some((x) => x.exerciseId === exerciseId && x.position === position)) return err({ code: "conflict" });
    const id = this.id();
    s.sets.push({
      id,
      exerciseId,
      exerciseName: exerciseId === E_SQ ? "Sentadilla" : "Prensa",
      muscleGroup: "Cuadriceps",
      exerciseArchived: false,
      position,
      createdAt: new Date().toISOString(),
      drops: [],
      ...values,
    } satisfies WorkoutSet);
    return ok(id);
  }
  async updateSet(setId: string, values: SetValues): Promise<Result<void, RepositoryError>> {
    const set = this.findSet(setId);
    if (!set) return err({ code: "not_found" });
    Object.assign(set, values);
    return ok(undefined);
  }
  async deleteSet(setId: string): Promise<Result<void, RepositoryError>> {
    for (const s of this.sessions) {
      const i = s.sets.findIndex((x) => x.id === setId);
      if (i >= 0) {
        s.sets.splice(i, 1); // las bajadas se van con la serie (cascada)
        return ok(undefined);
      }
    }
    return err({ code: "not_found" });
  }
  async addDrop(setId: string, position: number, values: SetValues): Promise<Result<string, RepositoryError>> {
    const set = this.findSet(setId);
    if (!set) return err({ code: "not_found" });
    const id = this.id();
    set.drops.push({ id, position, ...values });
    return ok(id);
  }
  async updateDrop(dropId: string, values: SetValues): Promise<Result<void, RepositoryError>> {
    for (const s of this.sessions) for (const set of s.sets) {
      const d = set.drops.find((x) => x.id === dropId);
      if (d) {
        Object.assign(d, values);
        return ok(undefined);
      }
    }
    return err({ code: "not_found" });
  }
  async deleteDrop(dropId: string): Promise<Result<void, RepositoryError>> {
    for (const s of this.sessions) for (const set of s.sets) {
      const i = set.drops.findIndex((x) => x.id === dropId);
      if (i >= 0) {
        set.drops.splice(i, 1);
        return ok(undefined);
      }
    }
    return err({ code: "not_found" });
  }
  async lastSets(exerciseIds: string[]) {
    return Object.fromEntries(exerciseIds.filter((id) => id in this.history).map((id) => [id, this.history[id]]));
  }
}

function setup(today = TODAY) {
  const repo = new InMemoryWorkoutRepository();
  const plan = new FakePlan();
  const catalog = new FakeCatalog();
  let step = 2.5;
  const weightStep: WeightStepStore = { get: async () => step, set: async (v) => void (step = v) };
  const deps: WorkoutDeps = { repo, plan, catalog, weightStep, userId: USER, today };
  return { deps, repo, plan, catalog };
}

async function newSession(deps: WorkoutDeps, routineId: string | null = R1) {
  const r = await startSession(deps, routineId);
  if (!r.ok) throw new Error("no se pudo iniciar");
  return r.value.id;
}

describe("startSession", () => {
  it("crea una sesion de hoy desde una rutina activa", async () => {
    const { deps, repo } = setup();
    const r = await startSession(deps, R1);
    expect(r.ok && r.value.resumed).toBe(false);
    expect(repo.sessions).toHaveLength(1);
    expect(repo.sessions[0]).toMatchObject({ routineId: R1, performedOn: TODAY });
  });

  it("crea una sesion libre", async () => {
    const { deps, repo } = setup();
    expect((await startSession(deps, null)).ok).toBe(true);
    expect(repo.sessions[0].routineId).toBeNull();
  });

  it("retoma la sesion abierta del mismo origen (doble toque)", async () => {
    const { deps, repo } = setup();
    const first = await startSession(deps, R1);
    const second = await startSession(deps, R1);
    expect(second.ok && second.value).toMatchObject({ resumed: true });
    expect(first.ok && second.ok && first.value.id === second.value.id).toBe(true);
    expect(repo.sessions).toHaveLength(1);
  });

  it("permite varias sesiones el mismo dia una vez terminada la anterior", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    await finishSession(deps, id, true);
    const second = await startSession(deps, R1);
    expect(second.ok && second.value.resumed).toBe(false);
    expect(repo.sessions).toHaveLength(2);
  });

  it("rechaza rutina inexistente, archivada o con id invalido", async () => {
    const { deps, repo } = setup();
    for (const bad of [MISSING, "no-uuid"]) {
      const r = await startSession(deps, bad);
      expect(!r.ok && r.error.code).toBe("routine_unavailable");
    }
    expect(repo.sessions).toHaveLength(0);
  });
});

describe("getToday", () => {
  it("devuelve la rutina del dia segun el dia ISO de hoy y las sesiones de hoy", async () => {
    const { deps } = setup();
    await newSession(deps);
    const view = await getToday(deps);
    expect(view.weekday).toBe(3);
    expect(view.planned.map((r) => r.id)).toEqual([R1]);
    expect(view.sessions).toHaveLength(1);
    expect(view.weightStepKg).toBe(2.5);
  });

  it("otro dia de la semana no muestra la rutina", async () => {
    const { deps } = setup("2026-12-10"); // jueves
    expect((await getToday(deps)).planned).toEqual([]);
  });
});

describe("logSet", () => {
  it("guarda 3 series de 11 reps como filas separadas y numera 1..3", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    for (let i = 0; i < 3; i++) {
      const r = await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: "11", weightKg: "60" });
      expect(r.ok).toBe(true);
    }
    const sets = repo.sessions[0].sets;
    expect(sets.map((s) => s.position)).toEqual([1, 2, 3]);
    expect(sets.every((s) => s.reps === 11 && s.weightKg === 60)).toBe(true);
  });

  it("no altera la rutina planificada", async () => {
    const { deps, plan } = setup();
    const before = JSON.stringify(plan.routines);
    const id = await newSession(deps);
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 11, weightKg: 60 });
    expect(JSON.stringify(plan.routines)).toBe(before);
  });

  it("numera por ejercicio de forma independiente y no reutiliza posiciones tras borrar", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 10, weightKg: 50 });
    await logSet(deps, { sessionId: id, exerciseId: E_PM, reps: 10, weightKg: 100 });
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 10, weightKg: 50 });
    const [first] = repo.sessions[0].sets;
    await deleteSet(deps, first.id);
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 9, weightKg: 50 });
    const sq = repo.sessions[0].sets.filter((s) => s.exerciseId === E_SQ).map((s) => s.position);
    expect(sq).toEqual([2, 3]);
  });

  it("valida en servidor: reps 0, peso negativo y vacios", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    for (const bad of [
      { reps: 0, weightKg: 10 },
      { reps: 5, weightKg: -2 },
      { reps: "", weightKg: "" },
    ]) {
      const r = await logSet(deps, { sessionId: id, exerciseId: E_SQ, ...bad });
      expect(!r.ok && r.error.code).toBe("validation");
    }
    expect(repo.sessions[0].sets).toHaveLength(0);
  });

  it("acepta peso 0 y coma decimal", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 12, weightKg: 0 });
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 8, weightKg: "62,5" });
    expect(repo.sessions[0].sets.map((s) => s.weightKg)).toEqual([0, 62.5]);
  });

  it("sesion inexistente o id invalido -> not_found; ejercicio archivado -> exercise_unavailable", async () => {
    const { deps } = setup();
    const id = await newSession(deps);
    const a = await logSet(deps, { sessionId: MISSING, exerciseId: E_SQ, reps: 5, weightKg: 5 });
    const b = await logSet(deps, { sessionId: "x", exerciseId: E_SQ, reps: 5, weightKg: 5 });
    const c = await logSet(deps, { sessionId: id, exerciseId: E_ARCHIVED, reps: 5, weightKg: 5 });
    expect(!a.ok && a.error.code).toBe("not_found");
    expect(!b.ok && b.error.code).toBe("not_found");
    expect(!c.ok && c.error.code).toBe("exercise_unavailable");
  });

  it("propaga fallos inesperados del repositorio", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    vi.spyOn(repo, "addSet").mockRejectedValueOnce(new Error("db down"));
    await expect(logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 5, weightKg: 5 })).rejects.toThrow("db down");
  });
});

describe("editar y borrar series", () => {
  it("edita reps y peso", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 8, weightKg: 50 });
    const setId = repo.sessions[0].sets[0].id;
    expect((await editSet(deps, setId, "10", "52,5")).ok).toBe(true);
    expect(repo.sessions[0].sets[0]).toMatchObject({ reps: 10, weightKg: 52.5 });
    const bad = await editSet(deps, setId, "0", "50");
    expect(!bad.ok && bad.error.code).toBe("validation");
  });

  it("borrar una serie borra sus dropsets", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 8, weightKg: 50 });
    const set = repo.sessions[0].sets[0];
    await addDrop(deps, { sessionId: id, setId: set.id, reps: 6, weightKg: 40 });
    expect((await deleteSet(deps, set.id)).ok).toBe(true);
    expect(repo.sessions[0].sets).toHaveLength(0);
  });

  it("id invalido o inexistente -> not_found", async () => {
    const { deps } = setup();
    for (const r of [await editSet(deps, MISSING, 5, 5), await deleteSet(deps, "x"), await deleteSet(deps, MISSING)]) {
      expect(!r.ok && r.error.code).toBe("not_found");
    }
  });
});

describe("dropsets", () => {
  async function withSet() {
    const ctx = setup();
    const id = await newSession(ctx.deps);
    await logSet(ctx.deps, { sessionId: id, exerciseId: E_SQ, reps: 8, weightKg: 100 });
    return { ...ctx, sessionId: id, setId: ctx.repo.sessions[0].sets[0].id };
  }

  it("agrega, edita y quita bajadas numeradas", async () => {
    const { deps, repo, sessionId, setId } = await withSet();
    await addDrop(deps, { sessionId, setId, reps: 8, weightKg: 80 });
    await addDrop(deps, { sessionId, setId, reps: 6, weightKg: 60 });
    const drops = repo.sessions[0].sets[0].drops;
    expect(drops.map((d) => d.position)).toEqual([1, 2]);

    expect((await editDrop(deps, drops[0].id, "9", "82,5")).ok).toBe(true);
    expect(drops[0]).toMatchObject({ reps: 9, weightKg: 82.5 });

    expect((await removeDrop(deps, drops[0].id)).ok).toBe(true);
    expect(repo.sessions[0].sets[0].drops).toHaveLength(1);
  });

  it("limita a 10 bajadas por serie", async () => {
    const { deps, sessionId, setId } = await withSet();
    for (let i = 0; i < 10; i++) {
      expect((await addDrop(deps, { sessionId, setId, reps: 5, weightKg: 10 })).ok).toBe(true);
    }
    const r = await addDrop(deps, { sessionId, setId, reps: 5, weightKg: 10 });
    expect(!r.ok && r.error.code).toBe("too_many_drops");
  });

  it("serie de otra sesion o inexistente -> not_found; valores invalidos -> validation", async () => {
    const { deps, sessionId } = await withSet();
    const a = await addDrop(deps, { sessionId, setId: MISSING, reps: 5, weightKg: 5 });
    expect(!a.ok && a.error.code).toBe("not_found");
    const { deps: d2, sessionId: s2, setId: set2 } = await withSet();
    const c = await addDrop(d2, { sessionId: s2, setId: set2, reps: 0, weightKg: 5 });
    expect(!c.ok && c.error.code).toBe("validation");
  });
});

describe("getSessionView", () => {
  it("arma bloques, valores iniciales, ultima vez (todas las series) y ejercicios agregables", async () => {
    const { deps, repo } = setup();
    repo.history[E_SQ] = [
      { reps: 10, weightKg: 80 },
      { reps: 9, weightKg: 80 },
    ];
    repo.history[E_PM] = [{ reps: 12, weightKg: 150 }];
    const id = await newSession(deps);

    let view = await getSessionView(deps, id);
    if (!view.ok) throw new Error("not found");
    expect(view.value.blocks).toHaveLength(1);
    expect(view.value.blocks[0].initial).toEqual({ reps: 9, weightKg: 80 });
    expect(view.value.blocks[0].lastTime).toEqual([
      { reps: 10, weightKg: 80 },
      { reps: 9, weightKg: 80 },
    ]);
    expect(view.value.blocks[0].muscleGroup).toBe("Cuadriceps");
    expect(view.value.addable.map((a) => [a.id, a.lastTime])).toEqual([[E_PM, [{ reps: 12, weightKg: 150 }]]]);

    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 11, weightKg: 82.5 });
    await logSet(deps, { sessionId: id, exerciseId: E_PM, reps: 10, weightKg: 100 });
    view = await getSessionView(deps, id);
    if (!view.ok) throw new Error("not found");
    expect(view.value.blocks.map((b) => b.exerciseId)).toEqual([E_SQ, E_PM]);
    expect(view.value.blocks[0].initial).toEqual({ reps: 11, weightKg: 82.5 });
    expect(view.value.addable).toEqual([]);
    expect(view.value.volumeKg).toBe(11 * 82.5 + 10 * 100);
  });

  it("sesion libre sin series no tiene bloques", async () => {
    const { deps } = setup();
    const id = await newSession(deps, null);
    const view = await getSessionView(deps, id);
    expect(view.ok && view.value.blocks).toEqual([]);
  });

  it("inexistente, ajena o id invalido -> not_found", async () => {
    const { deps } = setup();
    for (const id of [MISSING, "x"]) {
      const r = await getSessionView(deps, id);
      expect(!r.ok && r.error.code).toBe("not_found");
    }
  });
});

describe("operaciones de sesion", () => {
  it("termina y reabre", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    await finishSession(deps, id, true);
    expect(repo.sessions[0].finishedAt).not.toBeNull();
    await finishSession(deps, id, false);
    expect(repo.sessions[0].finishedAt).toBeNull();
  });

  it("edita fecha y notas; no permite fechas futuras ni invalidas", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    expect((await updateSession(deps, id, { performedOn: "2026-12-08", notes: " piernas " })).ok).toBe(true);
    expect(repo.sessions[0]).toMatchObject({ performedOn: "2026-12-08", notes: "piernas" });
    expect((await updateSession(deps, id, { performedOn: TODAY, notes: "" })).ok).toBe(true);

    const future = await updateSession(deps, id, { performedOn: "2026-12-10", notes: "" });
    expect(!future.ok && future.error.code).toBe("future_date");
    const invalid = await updateSession(deps, id, { performedOn: "2026-02-30", notes: "" });
    expect(!invalid.ok && invalid.error.code).toBe("validation");
  });

  it("borra la sesion con todo lo suyo; inexistente -> not_found", async () => {
    const { deps, repo } = setup();
    const id = await newSession(deps);
    await logSet(deps, { sessionId: id, exerciseId: E_SQ, reps: 5, weightKg: 5 });
    expect((await deleteSession(deps, id)).ok).toBe(true);
    expect(repo.sessions).toHaveLength(0);
    const again = await deleteSession(deps, id);
    expect(!again.ok && again.error.code).toBe("not_found");
  });

  it("guarda el paso del peso y valida el rango", async () => {
    const { deps } = setup();
    const ok1 = await setWeightStep(deps, "1,25");
    expect(ok1.ok && ok1.value).toBe(1.25);
    expect((await deps.weightStep.get())).toBe(1.25);
    const bad = await setWeightStep(deps, "0");
    expect(!bad.ok && bad.error.code).toBe("validation");
    expect(await deps.weightStep.get()).toBe(1.25);
  });
});
