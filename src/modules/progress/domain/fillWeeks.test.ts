import { describe, expect, it } from "vitest";
import { fillWeeks, listWeekStarts } from "./fillWeeks";

describe("listWeekStarts", () => {
  it("lista los lunes de las N ultimas semanas, la actual al final", () => {
    expect(listWeekStarts("2026-12-09", 3)).toEqual(["2026-11-23", "2026-11-30", "2026-12-07"]);
  });
  it("el domingo 23:30 de Chile aun pertenece a la semana que empezo el lunes anterior", () => {
    expect(listWeekStarts("2026-12-13", 1)).toEqual(["2026-12-07"]);
    expect(listWeekStarts("2026-12-14", 1)).toEqual(["2026-12-14"]);
  });
  it("cruza el cambio de horario (septiembre) sin saltarse ni repetir semanas", () => {
    const weeks = listWeekStarts("2026-09-30", 4);
    expect(weeks).toEqual(["2026-09-07", "2026-09-14", "2026-09-21", "2026-09-28"]);
  });
  it("cruza el cambio de anio", () => {
    expect(listWeekStarts("2027-01-05", 3)).toEqual(["2026-12-21", "2026-12-28", "2027-01-04"]);
  });
});

describe("fillWeeks", () => {
  const weeks = ["2026-11-23", "2026-11-30", "2026-12-07"];
  it("rellena con null las semanas sin datos (hueco, no cero)", () => {
    const points = fillWeeks(weeks, [{ weekStart: "2026-11-30", maxWeightKg: 80, volumeKg: 2400 }]);
    expect(points).toEqual([
      { weekStart: "2026-11-23", maxWeightKg: null, volumeKg: null },
      { weekStart: "2026-11-30", maxWeightKg: 80, volumeKg: 2400 },
      { weekStart: "2026-12-07", maxWeightKg: null, volumeKg: null },
    ]);
  });
  it("conserva un cero real (peso corporal) distinto de la ausencia de datos", () => {
    const [p] = fillWeeks(["2026-12-07"], [{ weekStart: "2026-12-07", maxWeightKg: 0, volumeKg: 0 }]);
    expect(p).toEqual({ weekStart: "2026-12-07", maxWeightKg: 0, volumeKg: 0 });
  });
  it("ignora filas fuera del rango y sin filas devuelve todo vacio", () => {
    expect(fillWeeks(weeks, [{ weekStart: "2020-01-06", maxWeightKg: 1, volumeKg: 1 }]).every((p) => p.maxWeightKg === null)).toBe(true);
    expect(fillWeeks([], [])).toEqual([]);
  });
});
