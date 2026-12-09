import { describe, expect, it } from "vitest";
import { routineSchema } from "./routine.schema";

describe("routineSchema", () => {
  it("acepta nombre y días, normalizando (sin repetidos, ordenados)", () => {
    const r = routineSchema.safeParse({ name: "  Pierna  ", weekdays: ["5", "1", "5", "3"] });
    expect(r.success && r.data).toEqual({ name: "Pierna", weekdays: [1, 3, 5] });
  });

  it("permite no asignar días (0 días)", () => {
    const r = routineSchema.safeParse({ name: "Libre", weekdays: [] });
    expect(r.success && r.data.weekdays).toEqual([]);
  });

  it("permite los 7 días", () => {
    const r = routineSchema.safeParse({ name: "Full", weekdays: ["1", "2", "3", "4", "5", "6", "7"] });
    expect(r.success && r.data.weekdays).toHaveLength(7);
  });

  it("rechaza nombre vacío o solo espacios", () => {
    for (const name of ["", "   "]) {
      const r = routineSchema.safeParse({ name, weekdays: [] });
      expect(!r.success && r.error.issues[0].message).toBe("Ingresa el nombre de la rutina.");
    }
  });

  it("rechaza nombre de más de 60 caracteres y acepta justo 60", () => {
    expect(routineSchema.safeParse({ name: "a".repeat(61), weekdays: [] }).success).toBe(false);
    expect(routineSchema.safeParse({ name: "a".repeat(60), weekdays: [] }).success).toBe(true);
  });

  it("rechaza días fuera de 1-7 o no numéricos", () => {
    for (const bad of ["0", "8", "x", "1.5", ""]) {
      const r = routineSchema.safeParse({ name: "Pecho", weekdays: [bad] });
      expect(r.success).toBe(false);
    }
  });

  it("rechaza si falta el campo weekdays", () => {
    expect(routineSchema.safeParse({ name: "Pecho" }).success).toBe(false);
  });
});
