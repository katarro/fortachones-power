import { describe, expect, it } from "vitest";
import { DEFAULT_RANGE, exerciseParamSchema, resolveRange } from "./progress.schema";

describe("exerciseParamSchema", () => {
  it("acepta un uuid y rechaza el resto", () => {
    expect(exerciseParamSchema.safeParse("3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a7b").success).toBe(true);
    for (const v of ["", "abc", "1; drop table", 42, null, ["3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a7b"]]) {
      expect(exerciseParamSchema.safeParse(v).success, String(v)).toBe(false);
    }
  });
});

describe("resolveRange", () => {
  it("acepta 8, 12 y 26", () => {
    expect(resolveRange("8")).toBe(8);
    expect(resolveRange("12")).toBe(12);
    expect(resolveRange("26")).toBe(26);
  });
  it("cae a 12 con valores ausentes, repetidos o invalidos", () => {
    for (const v of [undefined, "", "10", "-8", "8.5", "abc", ["8", "12"]]) {
      expect(resolveRange(v), String(v)).toBe(DEFAULT_RANGE);
    }
  });
});
