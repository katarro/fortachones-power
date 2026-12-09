import { describe, expect, it } from "vitest";
import { restInputSchema, restSecondsSchema, startTimerSchema } from "./restSeconds.schema";

const SESSION = "11111111-1111-4111-8111-111111111111";

describe("restSecondsSchema", () => {
  it.each([5, 180, 3600, "90", " 45 "])("acepta %s", (v) => {
    expect(restSecondsSchema.safeParse(v).success).toBe(true);
  });
  it.each([4, 3601, 0, -1, 1.5, "", "abc", null, undefined])("rechaza %s con mensaje en español", (v) => {
    const r = restSecondsSchema.safeParse(v);
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toMatch(/descanso|5 s|60 min/i);
  });
});

describe("restInputSchema (minutos + segundos)", () => {
  it("suma el total", () => {
    expect(restInputSchema.parse({ minutes: "3", seconds: "0" })).toBe(180);
    expect(restInputSchema.parse({ minutes: 1, seconds: 30 })).toBe(90);
    expect(restInputSchema.parse({ minutes: 0, seconds: 5 })).toBe(5);
    expect(restInputSchema.parse({ minutes: 60, seconds: 0 })).toBe(3600);
  });
  it("rechaza menos de 5 s y mas de 60 min en el campo 'total'", () => {
    for (const input of [{ minutes: 0, seconds: 4 }, { minutes: 0, seconds: 0 }, { minutes: 60, seconds: 1 }]) {
      const r = restInputSchema.safeParse(input);
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues[0].path[0]).toBe("total");
        expect(r.error.issues[0].message).toBe("El descanso debe estar entre 5 s y 60 min.");
      }
    }
  });
  it("valida cada campo", () => {
    const r = restInputSchema.safeParse({ minutes: "x", seconds: 75 });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.path[0])).toEqual(expect.arrayContaining(["minutes", "seconds"]));
    expect(restInputSchema.safeParse({ minutes: 1.5, seconds: 0 }).success).toBe(false);
    expect(restInputSchema.safeParse({ minutes: -1, seconds: 30 }).success).toBe(false);
  });
});

describe("startTimerSchema", () => {
  it("acepta sesion uuid, vacia o null", () => {
    expect(startTimerSchema.parse({ durationSeconds: 180, sessionId: SESSION }).sessionId).toBe(SESSION);
    expect(startTimerSchema.parse({ durationSeconds: 180, sessionId: "" }).sessionId).toBeNull();
    expect(startTimerSchema.parse({ durationSeconds: 180, sessionId: null }).sessionId).toBeNull();
  });
  it("rechaza sesion mal formada y duracion fuera de rango", () => {
    expect(startTimerSchema.safeParse({ durationSeconds: 180, sessionId: "no-uuid" }).success).toBe(false);
    expect(startTimerSchema.safeParse({ durationSeconds: 2, sessionId: null }).success).toBe(false);
  });
});
