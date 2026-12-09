import { describe, expect, it, vi } from "vitest";
import { err, ok, type Result } from "@/shared/lib/result";
import type { Exercise, ExerciseData, ExerciseStatus } from "../domain/Exercise";
import type { ExerciseRepository, RepositoryError } from "../domain/ExerciseRepository";
import { archiveExercise, restoreExercise } from "./archiveExercise";
import { createExercise } from "./createExercise";
import { getExercise } from "./getExercise";
import { listExercises, type ExerciseDeps } from "./listExercises";
import { updateExercise } from "./updateExercise";

const USER = "user-a";
const ID_1 = "11111111-1111-4111-8111-111111111111";
const MISSING = "99999999-9999-4999-8999-999999999999";

/** Repositorio en memoria de un solo usuario; replica la unicidad de nombre entre activos. */
class InMemoryExerciseRepository implements ExerciseRepository {
  rows: Exercise[] = [];
  private seq = 0;

  private duplicate(name: string, exceptId?: string) {
    return this.rows.some(
      (r) => r.id !== exceptId && r.archivedAt === null && r.name.toLowerCase() === name.toLowerCase(),
    );
  }

  async list(status: ExerciseStatus) {
    return this.rows
      .filter((r) => (status === "active") === (r.archivedAt === null))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  async findById(id: string) {
    return this.rows.find((r) => r.id === id) ?? null;
  }
  async create(_userId: string, data: ExerciseData): Promise<Result<Exercise, RepositoryError>> {
    if (this.duplicate(data.name)) return err({ code: "duplicate_name" });
    const row: Exercise = { id: this.seq++ === 0 ? ID_1 : crypto.randomUUID(), archivedAt: null, ...data };
    this.rows.push(row);
    return ok(row);
  }
  async update(id: string, data: ExerciseData): Promise<Result<Exercise, RepositoryError>> {
    const row = this.rows.find((r) => r.id === id);
    if (!row) return err({ code: "not_found" });
    if (row.archivedAt === null && this.duplicate(data.name, id)) return err({ code: "duplicate_name" });
    Object.assign(row, data);
    return ok(row);
  }
  async setArchived(id: string, archived: boolean): Promise<Result<Exercise, RepositoryError>> {
    const row = this.rows.find((r) => r.id === id);
    if (!row) return err({ code: "not_found" });
    if (!archived && this.duplicate(row.name, id)) return err({ code: "duplicate_name" });
    row.archivedAt = archived ? "2026-12-09T00:00:00.000Z" : null;
    return ok(row);
  }
}

const input = { name: "Press banca", muscleGroup: "Pecho", targetSets: 4, targetRepsMin: 6, targetRepsMax: 10 } as const;

function setup() {
  const repo = new InMemoryExerciseRepository();
  const deps: ExerciseDeps = { repo, userId: USER };
  return { repo, deps };
}

describe("createExercise", () => {
  it("crea y devuelve el ejercicio activo", async () => {
    const { deps, repo } = setup();
    const r = await createExercise(deps, input);
    expect(r.ok && r.value).toMatchObject({ name: "Press banca", archivedAt: null });
    expect(repo.rows).toHaveLength(1);
  });

  it("pasa el userId de la sesión al repositorio", async () => {
    const { deps, repo } = setup();
    const spy = vi.spyOn(repo, "create");
    await createExercise(deps, input);
    expect(spy).toHaveBeenCalledWith(USER, input);
  });

  it("rechaza nombre repetido (sin distinguir mayúsculas) entre activos", async () => {
    const { deps } = setup();
    await createExercise(deps, input);
    const r = await createExercise(deps, { ...input, name: "PRESS BANCA" });
    expect(!r.ok && r.error.code).toBe("duplicate_name");
    expect(!r.ok && r.error.message).toMatch(/Ya tienes un ejercicio activo/);
  });

  it("permite reutilizar el nombre de uno archivado", async () => {
    const { deps } = setup();
    const created = await createExercise(deps, input);
    if (created.ok) await archiveExercise(deps, created.value.id);
    expect((await createExercise(deps, input)).ok).toBe(true);
  });

  it("propaga fallos de infraestructura como excepción", async () => {
    const { deps, repo } = setup();
    vi.spyOn(repo, "create").mockRejectedValue(new Error("db caída"));
    await expect(createExercise(deps, input)).rejects.toThrow("db caída");
  });
});

describe("listExercises", () => {
  it("separa activos y archivados, ordenados por nombre", async () => {
    const { deps } = setup();
    await createExercise(deps, { ...input, name: "Sentadilla" });
    const b = await createExercise(deps, { ...input, name: "Dominadas" });
    await createExercise(deps, { ...input, name: "Remo" });
    if (b.ok) await archiveExercise(deps, b.value.id);

    expect((await listExercises(deps, "active")).map((e) => e.name)).toEqual(["Remo", "Sentadilla"]);
    expect((await listExercises(deps, "archived")).map((e) => e.name)).toEqual(["Dominadas"]);
  });

  it("devuelve lista vacía si no hay ejercicios", async () => {
    const { deps } = setup();
    expect(await listExercises(deps, "active")).toEqual([]);
  });
});

describe("getExercise", () => {
  it("encuentra por id", async () => {
    const { deps } = setup();
    const c = await createExercise(deps, input);
    const r = await getExercise(deps, c.ok ? c.value.id : "");
    expect(r.ok).toBe(true);
  });

  it("inexistente o con id mal formado: not_found sin consultar la BD en el segundo caso", async () => {
    const { deps, repo } = setup();
    const spy = vi.spyOn(repo, "findById");
    expect((await getExercise(deps, MISSING)).ok).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1);
    const bad = await getExercise(deps, "no-es-uuid");
    expect(!bad.ok && bad.error.code).toBe("not_found");
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe("updateExercise", () => {
  it("edita los campos", async () => {
    const { deps } = setup();
    await createExercise(deps, input);
    const r = await updateExercise(deps, ID_1, { ...input, name: "Press inclinado", targetSets: 5 });
    expect(r.ok && r.value).toMatchObject({ name: "Press inclinado", targetSets: 5 });
  });

  it("permite guardar sin cambiar el nombre (no choca consigo mismo)", async () => {
    const { deps } = setup();
    await createExercise(deps, input);
    expect((await updateExercise(deps, ID_1, { ...input, targetSets: 3 })).ok).toBe(true);
  });

  it("rechaza renombrar a un nombre activo existente", async () => {
    const { deps } = setup();
    await createExercise(deps, input);
    await createExercise(deps, { ...input, name: "Remo" });
    const r = await updateExercise(deps, ID_1, { ...input, name: "remo" });
    expect(!r.ok && r.error.code).toBe("duplicate_name");
  });

  it("ajeno/inexistente o id inválido: not_found", async () => {
    const { deps } = setup();
    const a = await updateExercise(deps, MISSING, input);
    const b = await updateExercise(deps, "x", input);
    expect(!a.ok && a.error.code).toBe("not_found");
    expect(!b.ok && b.error.code).toBe("not_found");
  });
});

describe("archiveExercise / restoreExercise", () => {
  it("archiva y restaura", async () => {
    const { deps } = setup();
    await createExercise(deps, input);
    const a = await archiveExercise(deps, ID_1);
    expect(a.ok && a.value.archivedAt).not.toBeNull();
    const r = await restoreExercise(deps, ID_1);
    expect(r.ok && r.value.archivedAt).toBeNull();
  });

  it("restaurar con nombre ya activo da mensaje específico", async () => {
    const { deps } = setup();
    await createExercise(deps, input);
    await archiveExercise(deps, ID_1);
    await createExercise(deps, input);
    const r = await restoreExercise(deps, ID_1);
    expect(!r.ok && r.error.code).toBe("duplicate_name");
    expect(!r.ok && r.error.message).toMatch(/No se puede restaurar/);
  });

  it("not_found para ajeno, inexistente o id inválido", async () => {
    const { deps } = setup();
    for (const id of [MISSING, "x"]) {
      const a = await archiveExercise(deps, id);
      const r = await restoreExercise(deps, id);
      expect(!a.ok && a.error.code).toBe("not_found");
      expect(!r.ok && r.error.code).toBe("not_found");
    }
  });
});
