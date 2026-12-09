import { describe, expect, it } from "vitest";
import { formatClock, formatDuration, splitSeconds } from "./format";

describe("format", () => {
  it("splitSeconds", () => {
    expect(splitSeconds(180)).toEqual({ minutes: 3, seconds: 0 });
    expect(splitSeconds(95)).toEqual({ minutes: 1, seconds: 35 });
    expect(splitSeconds(-3)).toEqual({ minutes: 0, seconds: 0 });
  });
  it("formatClock redondea hacia arriba: 0:00 solo al llegar a 0", () => {
    expect(formatClock(180_000)).toBe("3:00");
    expect(formatClock(179_001)).toBe("3:00");
    expect(formatClock(1)).toBe("0:01");
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(-500)).toBe("0:00");
    expect(formatClock(65_000)).toBe("1:05");
  });
  it("formatDuration", () => {
    expect(formatDuration(180)).toBe("3 min");
    expect(formatDuration(90)).toBe("1 min 30 s");
    expect(formatDuration(45)).toBe("45 s");
  });
});
