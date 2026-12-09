import { describe, expect, it } from "vitest";
import { addDays, formatDayLabel, formatRangeLabel, isoWeekday, isValidIsoDate, todayInSantiago, weekRange } from "./santiago";

describe("todayInSantiago", () => {
  it("usa el dia local de Chile, no el UTC (verano UTC-3)", () => {
    // 2026-01-15 02:30 UTC = 2026-01-14 23:30 en Santiago
    expect(todayInSantiago(new Date("2026-01-15T02:30:00Z"))).toBe("2026-01-14");
  });

  it("usa UTC-4 en invierno", () => {
    // 2026-07-15 03:30 UTC = 2026-07-14 23:30 en Santiago
    expect(todayInSantiago(new Date("2026-07-15T03:30:00Z"))).toBe("2026-07-14");
    expect(todayInSantiago(new Date("2026-07-15T04:00:00Z"))).toBe("2026-07-15");
  });

  it("domingo 23:30 en Chile sigue siendo domingo aunque en UTC ya sea lunes", () => {
    const sundayNight = new Date("2026-01-12T02:30:00Z"); // domingo 11 ene 23:30 Santiago
    expect(todayInSantiago(sundayNight)).toBe("2026-01-11");
    expect(isoWeekday(todayInSantiago(sundayNight))).toBe(7);
    expect(weekRange(todayInSantiago(sundayNight)).start).toBe("2026-01-05");
  });

  it("cambios de horario (abril y septiembre) no desplazan el dia", () => {
    // Fin de DST: sab 4 abr 2026 24:00 -> dom 5 abr 2026 retrocede una hora
    expect(todayInSantiago(new Date("2026-04-05T02:59:00Z"))).toBe("2026-04-04");
    expect(todayInSantiago(new Date("2026-04-05T04:00:00Z"))).toBe("2026-04-05");
    // Inicio de DST: sab 5 sep 2026 24:00 -> dom 6 sep 2026 adelanta una hora
    expect(todayInSantiago(new Date("2026-09-06T03:59:00Z"))).toBe("2026-09-05");
    expect(todayInSantiago(new Date("2026-09-06T04:00:00Z"))).toBe("2026-09-06");
  });
});

describe("isValidIsoDate", () => {
  it("acepta fechas reales y rechaza inexistentes o mal formadas", () => {
    expect(isValidIsoDate("2026-02-28")).toBe(true);
    expect(isValidIsoDate("2028-02-29")).toBe(true);
    expect(isValidIsoDate("2026-02-29")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("2026-1-1")).toBe(false);
    expect(isValidIsoDate("hoy")).toBe(false);
  });
});

describe("isoWeekday", () => {
  it("1 = lunes ... 7 = domingo", () => {
    expect(isoWeekday("2026-12-07")).toBe(1);
    expect(isoWeekday("2026-12-09")).toBe(3);
    expect(isoWeekday("2026-12-13")).toBe(7);
  });
});

describe("weekRange / addDays", () => {
  it("la semana va de lunes a domingo", () => {
    expect(weekRange("2026-12-09")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
    expect(weekRange("2026-12-07")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
    expect(weekRange("2026-12-13")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
  });

  it("cruza mes y anio", () => {
    expect(weekRange("2027-01-01")).toEqual({ start: "2026-12-28", end: "2027-01-03" });
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("es estable en las semanas con cambio de horario", () => {
    expect(weekRange("2026-04-05")).toEqual({ start: "2026-03-30", end: "2026-04-05" });
    expect(weekRange("2026-09-06")).toEqual({ start: "2026-08-31", end: "2026-09-06" });
  });

  it("falla con fechas invalidas", () => {
    expect(() => weekRange("2026-02-30")).toThrow(RangeError);
  });
});

describe("formatDayLabel", () => {
  it("formatea en espanol", () => {
    expect(formatDayLabel("2026-12-09")).toBe("Miércoles 9 de diciembre");
  });
});

describe("formatRangeLabel", () => {
  it("colapsa el mes cuando es el mismo", () => {
    expect(formatRangeLabel("2026-12-07", "2026-12-13")).toBe("7 – 13 de diciembre");
  });

  it("muestra ambos meses cuando la semana los cruza", () => {
    expect(formatRangeLabel("2026-11-30", "2026-12-06")).toBe("30 de noviembre – 6 de diciembre");
  });
});
