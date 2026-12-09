import { describe, expect, it } from "vitest";
import { toFieldErrors } from "@/shared/lib/formState";
import { exerciseSchema } from "./exercise.schema";

const valid = { name: "  Press banca ", muscleGroup: "Pecho", targetSets: "4", targetRepsMin: "6", targetRepsMax: "10" };

function errorsOf(input: Record<string, unknown>) {
  const r = exerciseSchema.safeParse(input);
  if (r.success) return {};
  return toFieldErrors(r.error); // primer mensaje por campo, igual que la Server Action
}

describe("exerciseSchema", () => {
  it("acepta datos válidos, recorta el nombre y convierte números", () => {
    const r = exerciseSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).toEqual({ name: "Press banca", muscleGroup: "Pecho", targetSets: 4, targetRepsMin: 6, targetRepsMax: 10 });
    }
  });

  it("acepta los bordes (1 y 20 series, 1 y 100 reps, min = max)", () => {
    expect(exerciseSchema.safeParse({ ...valid, targetSets: "1", targetRepsMin: "1", targetRepsMax: "1" }).success).toBe(true);
    expect(exerciseSchema.safeParse({ ...valid, targetSets: "20", targetRepsMin: "100", targetRepsMax: "100" }).success).toBe(true);
  });

  it("exige nombre y limita a 80 caracteres", () => {
    expect(errorsOf({ ...valid, name: "   " }).name).toBe("Ingresa el nombre del ejercicio.");
    expect(errorsOf({ ...valid, name: "x".repeat(81) }).name).toMatch(/80 caracteres/);
    expect(exerciseSchema.safeParse({ ...valid, name: "x".repeat(80) }).success).toBe(true);
  });

  it("rechaza grupos fuera de la lista cerrada", () => {
    expect(errorsOf({ ...valid, muscleGroup: "Cerebro" }).muscleGroup).toBe("Elige un grupo muscular.");
    expect(errorsOf({ ...valid, muscleGroup: undefined }).muscleGroup).toBe("Elige un grupo muscular.");
  });

  it("valida rangos de series", () => {
    expect(errorsOf({ ...valid, targetSets: "0" }).targetSets).toMatch(/al menos 1/);
    expect(errorsOf({ ...valid, targetSets: "21" }).targetSets).toMatch(/superar 20/);
    expect(errorsOf({ ...valid, targetSets: "" }).targetSets).toBe("Ingresa las series.");
    expect(errorsOf({ ...valid, targetSets: "abc" }).targetSets).toMatch(/número entero/);
    expect(errorsOf({ ...valid, targetSets: "2.5" }).targetSets).toMatch(/número entero/);
  });

  it("valida rangos de reps y que max >= min", () => {
    expect(errorsOf({ ...valid, targetRepsMin: "0" }).targetRepsMin).toMatch(/al menos 1/);
    expect(errorsOf({ ...valid, targetRepsMax: "101" }).targetRepsMax).toMatch(/superar 100/);
    expect(errorsOf({ ...valid, targetRepsMin: "12", targetRepsMax: "8" }).targetRepsMax).toBe(
      "El máximo no puede ser menor que el mínimo.",
    );
  });
});
