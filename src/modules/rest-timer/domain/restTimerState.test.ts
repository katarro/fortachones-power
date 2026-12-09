import { describe, expect, it } from "vitest";
import {
  attachTimerId,
  IDLE,
  LATE_RING_WINDOW_MS,
  markRinged,
  parseStoredTimer,
  pauseTimer,
  reconcile,
  remainingMs,
  resumeTimer,
  serializeTimer,
  shouldRing,
  startTimer,
  STALE_AFTER_MS,
} from "./restTimerState";

const T0 = 1_800_000_000_000;

describe("hora de fin absoluta", () => {
  it("el restante depende solo de endAt, no de cuantas veces se consulte", () => {
    const s = startTimer(T0, 180, null);
    expect(s.endAt).toBe(T0 + 180_000);
    expect(remainingMs(s, T0)).toBe(180_000);
    expect(remainingMs(s, T0 + 60_000)).toBe(120_000);
    // "Salto" de 5 min con la pestana congelada: sigue siendo exacto y nunca negativo.
    expect(remainingMs(s, T0 + 300_000)).toBe(0);
  });

  it("reconcile termina exactamente en endAt y es idempotente", () => {
    const s = startTimer(T0, 10, "s1");
    expect(reconcile(s, T0 + 9_999)).toBe(s);
    const f = reconcile(s, T0 + 10_000);
    expect(f).toMatchObject({ status: "finished", endedAt: T0 + 10_000, ringed: false, sessionId: "s1" });
    expect(reconcile(f, T0 + 99_000)).toBe(f);
  });
});

describe("pausa y reanudacion", () => {
  it("congela el restante y al reanudar fija una nueva hora de fin", () => {
    const running = startTimer(T0, 60, null);
    const paused = pauseTimer(running, T0 + 20_000);
    expect(paused).toMatchObject({ status: "paused", remainingMs: 40_000 });
    // Pasa el tiempo pausado: no cambia.
    expect(remainingMs(paused, T0 + 600_000)).toBe(40_000);
    const resumed = resumeTimer(paused, T0 + 600_000);
    expect(resumed).toMatchObject({ status: "running", endAt: T0 + 640_000, timerId: null });
  });
  it("pausar/reanudar fuera de estado no hace nada", () => {
    expect(pauseTimer(IDLE, T0)).toBe(IDLE);
    expect(resumeTimer(startTimer(T0, 5, null), T0)).toMatchObject({ status: "running" });
  });
});

describe("alarma una sola vez", () => {
  const finished = reconcile(startTimer(T0, 10, null), T0 + 10_000);
  it("suena si acaba de terminar", () => {
    expect(shouldRing(finished, T0 + 10_200)).toBe(true);
  });
  it("no suena tras marcarla como sonada", () => {
    expect(shouldRing(markRinged(finished), T0 + 10_200)).toBe(false);
  });
  it("no suena si se detecta demasiado tarde (el push ya aviso)", () => {
    expect(shouldRing(finished, T0 + 10_000 + LATE_RING_WINDOW_MS + 1)).toBe(false);
    expect(shouldRing(finished, T0 + 10_000 + LATE_RING_WINDOW_MS)).toBe(true);
  });
});

describe("attachTimerId", () => {
  it("solo se adjunta al mismo cronometro", () => {
    const s = startTimer(T0, 60, null);
    expect(attachTimerId(s, s.endAt, "abc")).toMatchObject({ timerId: "abc" });
    expect(attachTimerId(s, s.endAt + 1, "abc")).toBe(s);
    expect(attachTimerId(IDLE, 0, "abc")).toBe(IDLE);
  });
});

describe("persistencia", () => {
  it("ida y vuelta de cada estado", () => {
    const running = startTimer(T0, 60, "s");
    expect(parseStoredTimer(serializeTimer(running), T0 + 1000)).toEqual(running);
    const paused = pauseTimer(running, T0 + 1000);
    expect(parseStoredTimer(serializeTimer(paused), T0 + 5000)).toEqual(paused);
    expect(serializeTimer(IDLE)).toBeNull();
  });
  it("tras recargar con la hora de fin pasada queda terminado (sin sonar aun)", () => {
    const raw = serializeTimer(startTimer(T0, 60, null));
    expect(parseStoredTimer(raw, T0 + 61_000)).toMatchObject({ status: "finished", ringed: false });
  });
  it("descarta terminados antiguos, basura y JSON invalido", () => {
    const raw = serializeTimer(startTimer(T0, 60, null));
    expect(parseStoredTimer(raw, T0 + 60_000 + STALE_AFTER_MS + 1)).toBe(IDLE);
    expect(parseStoredTimer("{no json", T0)).toBe(IDLE);
    expect(parseStoredTimer(JSON.stringify({ status: "running", endAt: "x" }), T0)).toBe(IDLE);
    expect(parseStoredTimer(null, T0)).toBe(IDLE);
  });
});
