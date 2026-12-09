import { describe, expect, it } from "vitest";
import { sessionEditSchema, setValuesSchema, startSessionSchema, weightStepSchema } from "./workout.schema";

describe("setValuesSchema", () => {
  it("acepta valores validos como numero o texto", () => {
    expect(setValuesSchema.parse({ reps: 11, weightKg: 60 })).toEqual({ reps: 11, weightKg: 60 });
    expect(setValuesSchema.parse({ reps: "8", weightKg: "62.5" })).toEqual({ reps: 8, weightKg: 62.5 });
  });

  it("tolera coma decimal", () => {
    expect(setValuesSchema.parse({ reps: "10", weightKg: "62,5" }).weightKg).toBe(62.5);
  });

  it("acepta peso 0 (peso corporal) y los maximos", () => {
    expect(setValuesSchema.safeParse({ reps: 1, weightKg: 0 }).success).toBe(true);
    expect(setValuesSchema.safeParse({ reps: 999, weightKg: 999.99 }).success).toBe(true);
  });

  it.each([
    [{ reps: 0, weightKg: 10 }, "al menos 1"],
    [{ reps: 1000, weightKg: 10 }, "999"],
    [{ reps: 2.5, weightKg: 10 }, "entero"],
    [{ reps: 8, weightKg: -1 }, "negativo"],
    [{ reps: 8, weightKg: 1000 }, "999,99"],
    [{ reps: 8, weightKg: "62,555" }, "2 decimales"],
  ])("rechaza %j", (input, fragment) => {
    const r = setValuesSchema.safeParse(input);
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toContain(fragment);
  });

  it("rechaza vacio y texto no numerico con mensaje en espanol", () => {
    const empty = setValuesSchema.safeParse({ reps: "", weightKg: "" });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues.map((i) => i.message)).toEqual(
        expect.arrayContaining(["Ingresa las repeticiones.", "Ingresa el peso en kg."]),
      );
    }
    expect(setValuesSchema.safeParse({ reps: "abc", weightKg: "x" }).success).toBe(false);
  });
});

describe("sessionEditSchema", () => {
  it("acepta fecha real y normaliza notas vacias a null", () => {
    expect(sessionEditSchema.parse({ performedOn: "2026-12-09", notes: "  " })).toEqual({
      performedOn: "2026-12-09",
      notes: null,
    });
    expect(sessionEditSchema.parse({ performedOn: "2026-12-09", notes: " buen dia " }).notes).toBe("buen dia");
  });

  it("rechaza fechas inexistentes, mal formadas y notas largas", () => {
    expect(sessionEditSchema.safeParse({ performedOn: "2026-02-30", notes: "" }).success).toBe(false);
    expect(sessionEditSchema.safeParse({ performedOn: "09/12/2026", notes: "" }).success).toBe(false);
    expect(sessionEditSchema.safeParse({ performedOn: "2026-12-09", notes: "x".repeat(501) }).success).toBe(false);
  });
});

describe("startSessionSchema", () => {
  it("vacio = sesion libre; uuid = rutina; otra cosa se rechaza", () => {
    expect(startSessionSchema.parse({ routineId: "" })).toEqual({ routineId: null });
    const id = "11111111-1111-4111-8111-111111111111";
    expect(startSessionSchema.parse({ routineId: id })).toEqual({ routineId: id });
    expect(startSessionSchema.safeParse({ routineId: "nope" }).success).toBe(false);
  });
});

describe("weightStepSchema", () => {
  it("acepta pasos positivos con hasta 2 decimales", () => {
    expect(weightStepSchema.parse("2,5")).toBe(2.5);
    expect(weightStepSchema.parse("0.25")).toBe(0.25);
    expect(weightStepSchema.parse(5)).toBe(5);
  });

  it("rechaza 0, negativos, enormes y demasiados decimales", () => {
    for (const bad of ["0", "-2.5", "100", "1,555", "", "abc"]) {
      expect(weightStepSchema.safeParse(bad).success).toBe(false);
    }
  });
});
