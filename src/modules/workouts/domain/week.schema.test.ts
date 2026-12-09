import { describe, expect, it } from "vitest";
import { resolveWeekStart, weekParamSchema } from "./week.schema";

const TODAY = "2026-12-09"; // miercoles; semana actual = lunes 2026-12-07

describe("weekParamSchema", () => {
  it("normaliza cualquier dia al lunes de su semana", () => {
    expect(weekParamSchema.parse("2026-12-13")).toBe("2026-12-07");
    expect(weekParamSchema.parse("2026-12-07")).toBe("2026-12-07");
  });
  it("rechaza fechas inexistentes, formatos raros y fuera de rango", () => {
    for (const v of ["2026-02-30", "2026-13-01", "hoy", "2026-1-5", "", "1999-12-31", "2101-01-01"]) {
      expect(weekParamSchema.safeParse(v).success, v).toBe(false);
    }
  });
});

describe("resolveWeekStart", () => {
  it("usa la semana pedida si es valida", () => {
    expect(resolveWeekStart("2026-11-25", TODAY)).toBe("2026-11-23");
  });
  it("cae a la semana actual con valores ausentes, repetidos o invalidos", () => {
    expect(resolveWeekStart(undefined, TODAY)).toBe("2026-12-07");
    expect(resolveWeekStart(["2026-11-25", "2026-11-26"], TODAY)).toBe("2026-12-07");
    expect(resolveWeekStart("basura", TODAY)).toBe("2026-12-07");
    expect(resolveWeekStart("2026-02-30", TODAY)).toBe("2026-12-07");
  });
});
