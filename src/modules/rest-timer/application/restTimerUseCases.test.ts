import { describe, expect, it } from "vitest";
import { err, ok, type Result } from "@/shared/lib/result";
import type { RestSecondsStore, RestTimerRepository, RestTimerRepositoryError, ScheduledTimer } from "../domain/RestTimerRepository";
import type { RestTimerDeps } from "./deps";
import { getRestSeconds, setRestSeconds } from "./restSeconds";
import { cancelRestTimer, startRestTimer } from "./scheduledTimers";

const SESSION = "11111111-1111-4111-8111-111111111111";
const TIMER = "22222222-2222-4222-8222-222222222222";

class FakeSeconds implements RestSecondsStore {
  value = 180;
  async get() {
    return this.value;
  }
  async set(s: number) {
    this.value = s;
  }
}
class FakeTimers implements RestTimerRepository {
  pending: { id: string; durationSeconds: number; sessionId: string | null }[] = [];
  cancelled: string[] = [];
  knownSessions = new Set([SESSION]);
  async start(input: { durationSeconds: number; sessionId: string | null }): Promise<Result<ScheduledTimer, RestTimerRepositoryError>> {
    if (input.sessionId && !this.knownSessions.has(input.sessionId)) return err({ code: "session_not_found" });
    // Replica start_rest_timer: el nuevo reemplaza al pendiente.
    this.cancelled.push(...this.pending.map((p) => p.id));
    this.pending = [{ id: TIMER, ...input }];
    return ok({ id: TIMER, fireAt: 1_800_000_182_000 });
  }
  async cancel(id: string) {
    this.cancelled.push(id);
    this.pending = this.pending.filter((p) => p.id !== id);
  }
}

function deps() {
  const seconds = new FakeSeconds();
  const timers = new FakeTimers();
  const d: RestTimerDeps = { seconds, timers, userId: "user-a" };
  return { d, seconds, timers };
}

describe("setRestSeconds", () => {
  it("guarda el total validado en el servidor", async () => {
    const { d, seconds } = deps();
    const r = await setRestSeconds(d, { minutes: "2", seconds: "30" });
    expect(r).toEqual({ ok: true, value: 150 });
    expect(seconds.value).toBe(150);
    expect(await getRestSeconds(d)).toBe(150);
  });
  it.each([
    [{ minutes: 0, seconds: 4 }, "total"],
    [{ minutes: 61, seconds: 0 }, "minutes"],
    [{ minutes: 1, seconds: 60 }, "seconds"],
    [{ minutes: "", seconds: "" }, "minutes"],
  ])("rechaza %j sin escribir (campo %s)", async (input, field) => {
    const { d, seconds } = deps();
    const r = await setRestSeconds(d, input);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.field).toBe(field);
      expect(r.error.message).toMatch(/\S/);
    }
    expect(seconds.value).toBe(180);
  });
});

describe("startRestTimer / cancelRestTimer", () => {
  it("programa el aviso y devuelve el id", async () => {
    const { d, timers } = deps();
    const r = await startRestTimer(d, { durationSeconds: 180, sessionId: SESSION });
    expect(r).toEqual({ ok: true, value: { id: TIMER, fireAt: 1_800_000_182_000 } });
    expect(timers.pending).toHaveLength(1);
  });
  it("iniciar otro reemplaza el pendiente (uno solo por usuario)", async () => {
    const { d, timers } = deps();
    await startRestTimer(d, { durationSeconds: 60, sessionId: null });
    await startRestTimer(d, { durationSeconds: 90, sessionId: null });
    expect(timers.pending).toHaveLength(1);
    expect(timers.pending[0].durationSeconds).toBe(90);
  });
  it("valida duracion y sesion; sesion ajena -> error en español", async () => {
    const { d } = deps();
    const bad = await startRestTimer(d, { durationSeconds: 3, sessionId: null });
    expect(bad.ok).toBe(false);
    const badSession = await startRestTimer(d, { durationSeconds: 60, sessionId: "xx" });
    expect(badSession.ok).toBe(false);
    const foreign = await startRestTimer(d, { durationSeconds: 60, sessionId: "99999999-9999-4999-8999-999999999999" });
    expect(foreign).toMatchObject({ ok: false, error: { code: "session_not_found", message: "No encontramos esa sesión de entrenamiento." } });
  });
  it("cancelar es idempotente y rechaza ids mal formados", async () => {
    const { d, timers } = deps();
    await startRestTimer(d, { durationSeconds: 60, sessionId: null });
    expect((await cancelRestTimer(d, TIMER)).ok).toBe(true);
    expect((await cancelRestTimer(d, TIMER)).ok).toBe(true);
    expect(timers.pending).toHaveLength(0);
    expect(await cancelRestTimer(d, "no-uuid")).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
