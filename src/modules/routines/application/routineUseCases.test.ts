import { describe, expect, it, vi } from "vitest";
import { err, ok, type Result } from "@/shared/lib/result";
import type { CatalogExercise, ExerciseCatalog } from "../domain/ExerciseCatalog";
import type { Routine, RoutineData, RoutineStatus } from "../domain/Routine";
import type { RepositoryError, RoutineRepository } from "../domain/RoutineRepository";
import { addExerciseToRoutine } from "./addExerciseToRoutine";
import { archiveRoutine, restoreRoutine } from "./archiveRoutine";
import { createRoutine } from "./createRoutine";
import { deleteRoutine } from "./deleteRoutine";
import { getRoutine } from "./getRoutine";
import { listAddableExercises } from "./listAddableExercises";
import { listRoutines, type RoutineDeps } from "./listRoutines";
import { moveRoutineExercise } from "./moveRoutineExercise";
import { removeExerciseFromRoutine } from "./removeExerciseFromRoutine";
import { updateRoutine } from "./updateRoutine";

const USER = "user-a";
const R1 = "11111111-1111-4111-8111-111111111111";
const MISSING = "99999999-9999-4999-8999-999999999999";
const E1 = "aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const E2 = "aaaaaaa2-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const E3 = "aaaaaaa3-aaaa-4aaa-8aaa-aaaaaaaaaaa3";
const ARCHIVED = "aaaaaaa9-aaaa-4aaa-8aaa-aaaaaaaaaaa9";

/** Catalogo falso: E1-E3 activos, ARCHIVED existe pero no es activo (no se devuelve). */
class FakeCatalog implements ExerciseCatalog {
  private all: CatalogExercise[] = [
    { id: E1, name: "Press banca", muscleGroup: "Pecho" },
    { id: E2, name: "Remo", muscleGroup: "Espalda" },
    { id: E3, name: "Sentadilla", muscleGroup: "Cuadriceps" },
  ];
  async listActive() {
    return this.all;
  }
  async findActive(id: string) {
    return this.all.find((e) => e.id === id) ?? null;
  }
}

/** Repositorio en memoria de un solo usuario; replica unicidad de nombre, de ejercicio y reorden. */
class InMemoryRoutineRepository implements RoutineRepository {
  rows: Routine[] = [];
  private seq = 0;

  private duplicate(name: string, exceptId?: string) {
    return this.rows.some(
      (r) => r.id !== exceptId && r.archivedAt === null && r.name.toLowerCase() === name.toLowerCase(),
    );
  }
  private find(id: string) {
    return this.rows.find((r) => r.id === id);
  }

  async list(status: RoutineStatus) {
    return this.rows
      .filter((r) => (status === "active") === (r.archivedAt === null))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  async findById(id: string) {
    return this.find(id) ?? null;
  }
  async create(_userId: string, data: RoutineData): Promise<Result<Routine, RepositoryError>> {
    if (this.duplicate(data.name)) return err({ code: "duplicate_name" });
    const row: Routine = {
      id: this.seq++ === 0 ? R1 : crypto.randomUUID(),
      name: data.name,
      archivedAt: null,
      weekdays: data.weekdays,
      exercises: [],
    };
    this.rows.push(row);
    return ok(row);
  }
  async update(id: string, data: RoutineData): Promise<Result<Routine, RepositoryError>> {
    const row = this.find(id);
    if (!row) return err({ code: "not_found" });
    if (row.archivedAt === null && this.duplicate(data.name, id)) return err({ code: "duplicate_name" });
    row.name = data.name;
    row.weekdays = data.weekdays;
    return ok(row);
  }
  async setArchived(id: string, archived: boolean): Promise<Result<Routine, RepositoryError>> {
    const row = this.find(id);
    if (!row) return err({ code: "not_found" });
    if (!archived && this.duplicate(row.name, id)) return err({ code: "duplicate_name" });
    row.archivedAt = archived ? "2026-12-09T00:00:00.000Z" : null;
    return ok(row);
  }
  async delete(id: string): Promise<Result<void, RepositoryError>> {
    if (!this.find(id)) return err({ code: "not_found" });
    this.rows = this.rows.filter((r) => r.id !== id);
    return ok(undefined);
  }
  async addExercise(routineId: string, exerciseId: string): Promise<Result<void, RepositoryError>> {
    const row = this.find(routineId);
    if (!row) return err({ code: "not_found" });
    if (row.exercises.some((e) => e.exerciseId === exerciseId)) return err({ code: "duplicate_exercise" });
    row.exercises.push({
      exerciseId,
      position: row.exercises.length + 1,
      name: exerciseId,
      muscleGroup: "Pecho",
      targetSets: 3,
      targetRepsMin: 8,
      targetRepsMax: 12,
      archived: false,
    });
    return ok(undefined);
  }
  async removeExercise(routineId: string, exerciseId: string): Promise<Result<void, RepositoryError>> {
    const row = this.find(routineId);
    if (!row || !row.exercises.some((e) => e.exerciseId === exerciseId)) return err({ code: "not_found" });
    row.exercises = row.exercises.filter((e) => e.exerciseId !== exerciseId);
    return ok(undefined);
  }
  async reorderExercises(routineId: string, ids: string[]): Promise<Result<void, RepositoryError>> {
    const row = this.find(routineId);
    if (!row) return err({ code: "not_found" });
    const current = row.exercises.map((e) => e.exerciseId).sort();
    if (JSON.stringify([...ids].sort()) !== JSON.stringify(current)) return err({ code: "invalid_order" });
    row.exercises = ids.map((id, i) => ({ ...row.exercises.find((e) => e.exerciseId === id)!, position: i + 1 }));
    return ok(undefined);
  }
}

const input = { name: "Pierna", weekdays: [1, 4] };

function setup() {
  const repo = new InMemoryRoutineRepository();
  const deps: RoutineDeps = { repo, catalog: new FakeCatalog(), userId: USER };
  return { repo, deps };
}

const order = (r: Routine | undefined) => r?.exercises.map((e) => e.exerciseId);

describe("createRoutine", () => {
  it("crea la rutina con sus días y pasa el userId de la sesión", async () => {
    const { deps, repo } = setup();
    const spy = vi.spyOn(repo, "create");
    const r = await createRoutine(deps, input);
    expect(r.ok && r.value).toMatchObject({ name: "Pierna", weekdays: [1, 4], archivedAt: null });
    expect(spy).toHaveBeenCalledWith(USER, input);
  });

  it("permite 0 días y 7 días, y varias rutinas el mismo día", async () => {
    const { deps } = setup();
    expect((await createRoutine(deps, { name: "A", weekdays: [] })).ok).toBe(true);
    expect((await createRoutine(deps, { name: "B", weekdays: [1, 2, 3, 4, 5, 6, 7] })).ok).toBe(true);
    expect((await createRoutine(deps, { name: "C", weekdays: [1] })).ok).toBe(true);
  });

  it("rechaza nombre repetido (sin distinguir mayúsculas) entre activas", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    const r = await createRoutine(deps, { ...input, name: "PIERNA" });
    expect(!r.ok && r.error.code).toBe("duplicate_name");
    expect(!r.ok && r.error.message).toMatch(/Ya tienes una rutina activa/);
  });

  it("permite reutilizar el nombre de una archivada", async () => {
    const { deps } = setup();
    const c = await createRoutine(deps, input);
    if (c.ok) await archiveRoutine(deps, c.value.id);
    expect((await createRoutine(deps, input)).ok).toBe(true);
  });

  it("propaga fallos de infraestructura como excepción", async () => {
    const { deps, repo } = setup();
    vi.spyOn(repo, "create").mockRejectedValue(new Error("db caída"));
    await expect(createRoutine(deps, input)).rejects.toThrow("db caída");
  });
});

describe("listRoutines / getRoutine", () => {
  it("separa activas y archivadas, ordenadas por nombre", async () => {
    const { deps } = setup();
    await createRoutine(deps, { name: "Torso", weekdays: [] });
    const b = await createRoutine(deps, { name: "Brazos", weekdays: [] });
    await createRoutine(deps, { name: "Pierna", weekdays: [] });
    if (b.ok) await archiveRoutine(deps, b.value.id);
    expect((await listRoutines(deps, "active")).map((r) => r.name)).toEqual(["Pierna", "Torso"]);
    expect((await listRoutines(deps, "archived")).map((r) => r.name)).toEqual(["Brazos"]);
  });

  it("lista vacía si no hay rutinas", async () => {
    expect(await listRoutines(setup().deps, "active")).toEqual([]);
  });

  it("getRoutine: encuentra por id; inexistente o mal formado es not_found sin consultar el segundo", async () => {
    const { deps, repo } = setup();
    await createRoutine(deps, input);
    expect((await getRoutine(deps, R1)).ok).toBe(true);
    const spy = vi.spyOn(repo, "findById");
    expect((await getRoutine(deps, MISSING)).ok).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1);
    const bad = await getRoutine(deps, "no-es-uuid");
    expect(!bad.ok && bad.error.code).toBe("not_found");
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe("updateRoutine", () => {
  it("cambia nombre y reemplaza los días", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    const r = await updateRoutine(deps, R1, { name: "Pierna pesada", weekdays: [2] });
    expect(r.ok && r.value).toMatchObject({ name: "Pierna pesada", weekdays: [2] });
  });

  it("quitar todos los días es válido", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    const r = await updateRoutine(deps, R1, { name: "Pierna", weekdays: [] });
    expect(r.ok && r.value.weekdays).toEqual([]);
  });

  it("guardar sin cambiar el nombre no choca consigo misma; renombrar a otra activa sí", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    await createRoutine(deps, { name: "Torso", weekdays: [] });
    expect((await updateRoutine(deps, R1, { name: "Pierna", weekdays: [3] })).ok).toBe(true);
    const r = await updateRoutine(deps, R1, { name: "torso", weekdays: [] });
    expect(!r.ok && r.error.code).toBe("duplicate_name");
  });

  it("ajena/inexistente o id inválido: not_found", async () => {
    const { deps } = setup();
    for (const id of [MISSING, "x"]) {
      const r = await updateRoutine(deps, id, input);
      expect(!r.ok && r.error.code).toBe("not_found");
    }
  });
});

describe("archiveRoutine / restoreRoutine / deleteRoutine", () => {
  it("archiva y restaura", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    const a = await archiveRoutine(deps, R1);
    expect(a.ok && a.value.archivedAt).not.toBeNull();
    const r = await restoreRoutine(deps, R1);
    expect(r.ok && r.value.archivedAt).toBeNull();
  });

  it("restaurar con nombre ya activo da mensaje específico", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    await archiveRoutine(deps, R1);
    await createRoutine(deps, input);
    const r = await restoreRoutine(deps, R1);
    expect(!r.ok && r.error.code).toBe("duplicate_name");
    expect(!r.ok && r.error.message).toMatch(/No se puede restaurar/);
  });

  it("borra la rutina; ajena, inexistente o inválida da not_found", async () => {
    const { deps, repo } = setup();
    await createRoutine(deps, input);
    expect((await deleteRoutine(deps, R1)).ok).toBe(true);
    expect(repo.rows).toHaveLength(0);
    for (const id of [R1, MISSING, "x"]) {
      const d = await deleteRoutine(deps, id);
      const a = await archiveRoutine(deps, id);
      expect(!d.ok && d.error.code).toBe("not_found");
      expect(!a.ok && a.error.code).toBe("not_found");
    }
  });
});

describe("addExerciseToRoutine", () => {
  it("agrega al final solo ejercicios activos", async () => {
    const { deps, repo } = setup();
    await createRoutine(deps, input);
    expect((await addExerciseToRoutine(deps, R1, E1)).ok).toBe(true);
    expect((await addExerciseToRoutine(deps, R1, E2)).ok).toBe(true);
    expect(order(repo.rows[0])).toEqual([E1, E2]);
  });

  it("rechaza ejercicios archivados, ajenos, inexistentes o con id inválido sin tocar el repositorio", async () => {
    const { deps, repo } = setup();
    await createRoutine(deps, input);
    const spy = vi.spyOn(repo, "addExercise");
    for (const id of [ARCHIVED, MISSING, "x"]) {
      const r = await addExerciseToRoutine(deps, R1, id);
      expect(!r.ok && r.error.code).toBe("exercise_unavailable");
    }
    expect(spy).not.toHaveBeenCalled();
  });

  it("no permite el mismo ejercicio dos veces", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    await addExerciseToRoutine(deps, R1, E1);
    const r = await addExerciseToRoutine(deps, R1, E1);
    expect(!r.ok && r.error.code).toBe("duplicate_exercise");
    expect(!r.ok && r.error.message).toMatch(/ya está en la rutina/);
  });

  it("rutina ajena/inexistente o inválida: not_found", async () => {
    const { deps } = setup();
    for (const id of [MISSING, "x"]) {
      const r = await addExerciseToRoutine(deps, id, E1);
      expect(!r.ok && r.error.code).toBe("not_found");
    }
  });
});

describe("removeExerciseFromRoutine", () => {
  it("quita el ejercicio sin tocar los demás", async () => {
    const { deps, repo } = setup();
    await createRoutine(deps, input);
    await addExerciseToRoutine(deps, R1, E1);
    await addExerciseToRoutine(deps, R1, E2);
    expect((await removeExerciseFromRoutine(deps, R1, E1)).ok).toBe(true);
    expect(order(repo.rows[0])).toEqual([E2]);
  });

  it("not_found si no está, rutina inexistente o ids inválidos", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    for (const [r, e] of [[R1, E3], [MISSING, E1], ["x", E1], [R1, "x"]] as const) {
      const res = await removeExerciseFromRoutine(deps, r, e);
      expect(!res.ok && res.error.code).toBe("not_found");
    }
  });
});

describe("moveRoutineExercise", () => {
  async function withThree() {
    const ctx = setup();
    await createRoutine(ctx.deps, input);
    for (const e of [E1, E2, E3]) await addExerciseToRoutine(ctx.deps, R1, e);
    return ctx;
  }

  it("sube y baja un ejercicio", async () => {
    const { deps, repo } = await withThree();
    await moveRoutineExercise(deps, R1, E3, "up");
    expect(order(repo.rows[0])).toEqual([E1, E3, E2]);
    await moveRoutineExercise(deps, R1, E1, "down");
    expect(order(repo.rows[0])).toEqual([E3, E1, E2]);
  });

  it("en el borde no hace nada ni llama al repositorio", async () => {
    const { deps, repo } = await withThree();
    const spy = vi.spyOn(repo, "reorderExercises");
    expect((await moveRoutineExercise(deps, R1, E1, "up")).ok).toBe(true);
    expect((await moveRoutineExercise(deps, R1, E3, "down")).ok).toBe(true);
    expect(spy).not.toHaveBeenCalled();
    expect(order(repo.rows[0])).toEqual([E1, E2, E3]);
  });

  it("ejercicio que no está en la rutina, rutina inexistente o ids inválidos: not_found", async () => {
    const { deps } = await withThree();
    for (const [r, e] of [[R1, MISSING], [MISSING, E1], ["x", E1], [R1, "x"]] as const) {
      const res = await moveRoutineExercise(deps, r, e, "up");
      expect(!res.ok && res.error.code).toBe("not_found");
    }
  });

  it("propaga invalid_order del repositorio", async () => {
    const { deps, repo } = await withThree();
    vi.spyOn(repo, "reorderExercises").mockResolvedValue(err({ code: "invalid_order" }));
    const r = await moveRoutineExercise(deps, R1, E2, "up");
    expect(!r.ok && r.error.code).toBe("invalid_order");
  });
});

describe("listAddableExercises", () => {
  it("devuelve los activos que aún no están en la rutina", async () => {
    const { deps } = setup();
    await createRoutine(deps, input);
    await addExerciseToRoutine(deps, R1, E2);
    const r = await listAddableExercises(deps, R1);
    expect(r.ok && r.value.map((e) => e.id)).toEqual([E1, E3]);
  });

  it("not_found si la rutina no existe o el id es inválido", async () => {
    const { deps } = setup();
    for (const id of [MISSING, "x"]) {
      const r = await listAddableExercises(deps, id);
      expect(!r.ok && r.error.code).toBe("not_found");
    }
  });
});
