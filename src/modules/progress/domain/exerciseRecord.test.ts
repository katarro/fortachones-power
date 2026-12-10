import { describe, expect, it } from "vitest";
import type { HistorySession, SessionPeak } from "./ExerciseDetail";
import { computeRecord, isBetterLift, lastMark, sessionVolumeKg, toEntry } from "./exerciseRecord";

const peak = (performedOn: string, weightKg: number, reps: number, startedAt = `${performedOn}T10:00:00+00:00`): SessionPeak => ({
  sessionId: `s-${performedOn}-${startedAt}`,
  performedOn,
  startedAt,
  weightKg,
  reps,
});

const session = (id: string, performedOn: string, startedAt: string, sets: HistorySession["sets"] = []): HistorySession => ({
  sessionId: id,
  performedOn,
  startedAt,
  sets,
});

describe("isBetterLift", () => {
  it("mas peso gana aunque tenga menos reps", () => {
    expect(isBetterLift({ weightKg: 100, reps: 1 }, { weightKg: 90, reps: 12 })).toBe(true);
  });
  it("a igual peso gana el de mas reps; empate exacto no es mejor", () => {
    expect(isBetterLift({ weightKg: 100, reps: 6 }, { weightKg: 100, reps: 5 })).toBe(true);
    expect(isBetterLift({ weightKg: 100, reps: 5 }, { weightKg: 100, reps: 5 })).toBe(false);
  });
});

describe("computeRecord", () => {
  it("sin picos => null", () => {
    expect(computeRecord([])).toBeNull();
  });

  it("mayor peso, con su fecha", () => {
    const r = computeRecord([peak("2026-11-01", 80, 10), peak("2026-11-08", 100, 3), peak("2026-11-15", 90, 8)]);
    expect(r).toEqual({ weightKg: 100, reps: 3, performedOn: "2026-11-08" });
  });

  it("desempata por mas reps (sin 1RM estimado)", () => {
    const r = computeRecord([peak("2026-11-01", 100, 5), peak("2026-11-08", 100, 8), peak("2026-11-15", 100, 6)]);
    expect(r).toEqual({ weightKg: 100, reps: 8, performedOn: "2026-11-08" });
  });

  it("un dropset de mayor peso que la serie principal cuenta (el pico ya lo incluye)", () => {
    // Pico de la sesion = dropset de 110 kg frente a la serie de 60 kg.
    const r = computeRecord([peak("2026-12-03", 100, 10), peak("2026-12-05", 110, 6)]);
    expect(r).toEqual({ weightKg: 110, reps: 6, performedOn: "2026-12-05" });
  });

  it("mismo peso y reps repetido: gana la primera fecha, sin importar el orden de entrada", () => {
    const peaks = [peak("2026-12-05", 100, 5), peak("2026-11-01", 100, 5), peak("2026-11-20", 100, 5)];
    expect(computeRecord(peaks)?.performedOn).toBe("2026-11-01");
  });

  it("mismo dia: desempata por hora de inicio", () => {
    const r = computeRecord([
      peak("2026-11-01", 100, 5, "2026-11-01T18:00:00+00:00"),
      peak("2026-11-01", 100, 5, "2026-11-01T09:00:00+00:00"),
    ]);
    expect(r?.performedOn).toBe("2026-11-01");
  });

  it("peso 0 (peso corporal) tambien es record si es lo unico", () => {
    expect(computeRecord([peak("2026-11-01", 0, 12), peak("2026-11-02", 0, 15)])).toEqual({
      weightKg: 0,
      reps: 15,
      performedOn: "2026-11-02",
    });
  });
});

describe("lastMark", () => {
  it("sin sesiones => null", () => {
    expect(lastMark([])).toBeNull();
  });

  it("la sesion mas reciente por fecha, sin depender del orden", () => {
    const a = session("a", "2026-12-01", "2026-12-01T10:00:00+00:00");
    const b = session("b", "2026-12-05", "2026-12-05T10:00:00+00:00");
    const c = session("c", "2026-12-03", "2026-12-03T10:00:00+00:00");
    expect(lastMark([a, b, c])?.sessionId).toBe("b");
    expect(lastMark([c, a, b])?.sessionId).toBe("b");
  });

  it("el mismo dia gana la que empezo mas tarde", () => {
    const am = session("am", "2026-12-05", "2026-12-05T09:00:00+00:00");
    const pm = session("pm", "2026-12-05", "2026-12-05T19:00:00+00:00");
    expect(lastMark([pm, am])?.sessionId).toBe("pm");
  });
});

describe("sessionVolumeKg / toEntry", () => {
  it("suma reps x kg de series y dropsets", () => {
    const s = session("a", "2026-12-05", "2026-12-05T10:00:00+00:00", [
      { position: 1, reps: 10, weightKg: 100, drops: [{ position: 1, reps: 12, weightKg: 80 }] },
      { position: 2, reps: 8, weightKg: 100, drops: [] },
    ]);
    expect(sessionVolumeKg(s)).toBe(1000 + 960 + 800);
    expect(toEntry(s).volumeKg).toBe(2760);
  });

  it("evita ruido de coma flotante", () => {
    const s = session("a", "2026-12-05", "2026-12-05T10:00:00+00:00", [
      { position: 1, reps: 3, weightKg: 0.1, drops: [] },
    ]);
    expect(sessionVolumeKg(s)).toBe(0.3);
  });

  it("sin series => 0", () => {
    expect(sessionVolumeKg({ sets: [] })).toBe(0);
  });
});
