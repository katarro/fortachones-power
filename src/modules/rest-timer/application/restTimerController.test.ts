import { describe, expect, it, vi } from "vitest";
import type { Alarm, RemoteRestTimers, RemoteStartResult, Scheduler, ScreenAwake, TimerStorage } from "../domain/ports";
import { RestTimerController } from "./restTimerController";

const T0 = 1_800_000_000_000;

class FakeClock {
  t = T0;
  now = () => this.t;
}
class FakeStorage implements TimerStorage {
  value: string | null = null;
  read() {
    return this.value;
  }
  write(v: string | null) {
    this.value = v;
  }
}
class FakeAlarm implements Alarm {
  unlocked = 0;
  rings = 0;
  stops = 0;
  unlock() {
    this.unlocked++;
  }
  ring() {
    this.rings++;
  }
  stop() {
    this.stops++;
  }
}
class FakeAwake implements ScreenAwake {
  held = false;
  acquire() {
    this.held = true;
  }
  release() {
    this.held = false;
  }
}
class FakeRemote implements RemoteRestTimers {
  started: { durationSeconds: number; sessionId: string | null }[] = [];
  cancelled: string[] = [];
  private seq = 0;
  next: (() => Promise<RemoteStartResult>) | null = null;
  async start(input: { durationSeconds: number; sessionId: string | null }): Promise<RemoteStartResult> {
    this.started.push(input);
    if (this.next) return this.next();
    return { ok: true, timerId: `timer-${++this.seq}` };
  }
  async cancel(id: string) {
    this.cancelled.push(id);
  }
}
/** Planificador manual: el test decide cuando "late" el intervalo (y puede NO hacerlo, como en segundo plano). */
class ManualScheduler implements Scheduler {
  fn: (() => void) | null = null;
  setInterval(fn: () => void) {
    this.fn = fn;
    return 1;
  }
  clearInterval() {
    this.fn = null;
  }
}

function setup(storage = new FakeStorage()) {
  const clock = new FakeClock();
  const alarm = new FakeAlarm();
  const awake = new FakeAwake();
  const remote = new FakeRemote();
  const scheduler = new ManualScheduler();
  const controller = new RestTimerController({ clock, storage, alarm, awake, remote, scheduler });
  return { clock, storage, alarm, awake, remote, scheduler, controller };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("RestTimerController", () => {
  it("iniciar: desbloquea el audio con el gesto, mantiene pantalla y programa el push", async () => {
    const { controller, alarm, awake, remote } = setup();
    controller.start(180, "s1");
    await flush();
    expect(alarm.unlocked).toBe(1);
    expect(awake.held).toBe(true);
    expect(remote.started).toEqual([{ durationSeconds: 180, sessionId: "s1" }]);
    expect(controller.getSnapshot().state).toMatchObject({ status: "running", timerId: "timer-1", sessionId: "s1" });
    expect(controller.getSnapshot().remainingMs).toBe(180_000);
  });

  it("suena UNA vez al llegar a la hora de fin y cancela el push pendiente", async () => {
    const { controller, clock, alarm, remote, scheduler, awake } = setup();
    controller.start(10, null);
    await flush();
    clock.t = T0 + 9_900;
    scheduler.fn?.();
    expect(alarm.rings).toBe(0);
    clock.t = T0 + 10_100;
    scheduler.fn?.();
    scheduler.fn?.(); // ticks repetidos
    controller.reconcileNow();
    expect(alarm.rings).toBe(1);
    expect(controller.getSnapshot().state).toMatchObject({ status: "finished", ringed: true });
    expect(remote.cancelled).toEqual(["timer-1"]);
    expect(awake.held).toBe(false);
  });

  it("segundo plano: el intervalo se congela, pero al volver se recalcula con la hora de fin", async () => {
    const { controller, clock, alarm } = setup();
    controller.start(60, null);
    await flush();
    // La pestana estuvo oculta 61 s sin ningun tick; al volver (visibilitychange) se reconcilia.
    clock.t = T0 + 61_000;
    controller.reconcileNow();
    expect(controller.getSnapshot().state.status).toBe("finished");
    expect(alarm.rings).toBe(1);
  });

  it("si vuelve mucho despues, queda terminado pero NO suena tarde (ya avisó el push)", async () => {
    const { controller, clock, alarm } = setup();
    controller.start(60, null);
    await flush();
    clock.t = T0 + 60_000 + 120_000;
    controller.reconcileNow();
    expect(controller.getSnapshot().state).toMatchObject({ status: "finished", ringed: true });
    expect(alarm.rings).toBe(0);
  });

  it("recarga: restaura desde localStorage con la hora de fin y sigue contando", async () => {
    const first = setup();
    first.controller.start(120, "s1");
    await flush();
    const second = setup(first.storage);
    second.clock.t = T0 + 30_000;
    second.controller.hydrate();
    expect(second.controller.getSnapshot().state).toMatchObject({ status: "running", sessionId: "s1", timerId: "timer-1" });
    expect(second.controller.getSnapshot().remainingMs).toBe(90_000);
    expect(second.awake.held).toBe(true);
  });

  it("recarga tras terminar hace poco: suena una vez; otra recarga no repite", async () => {
    const first = setup();
    first.controller.start(10, null);
    await flush();
    const second = setup(first.storage);
    second.clock.t = T0 + 12_000;
    second.controller.hydrate();
    expect(second.alarm.rings).toBe(1);
    const third = setup(first.storage);
    third.clock.t = T0 + 13_000;
    third.controller.hydrate();
    expect(third.alarm.rings).toBe(0);
  });

  it("dos pestanas: si la otra ya hizo sonar la alarma, esta no la repite", async () => {
    const a = setup();
    a.controller.start(10, null);
    await flush();
    const b = setup(a.storage);
    b.clock.t = T0 + 5_000;
    b.controller.hydrate(); // b corre con el mismo estado guardado
    a.clock.t = T0 + 10_100;
    a.controller.reconcileNow();
    expect(a.alarm.rings).toBe(1);
    b.clock.t = T0 + 10_150;
    b.controller.reconcileNow();
    expect(b.alarm.rings).toBe(0);
    expect(b.controller.getSnapshot().state).toMatchObject({ status: "finished", ringed: true });
  });

  it("pausar cancela el push; reanudar programa otro con el tiempo restante", async () => {
    const { controller, clock, remote } = setup();
    controller.start(60, null);
    await flush();
    clock.t = T0 + 20_000;
    controller.pause();
    expect(remote.cancelled).toEqual(["timer-1"]);
    expect(controller.getSnapshot()).toMatchObject({ remainingMs: 40_000 });
    clock.t = T0 + 500_000;
    controller.resume();
    await flush();
    expect(remote.started.at(-1)).toEqual({ durationSeconds: 40, sessionId: null });
    expect(controller.getSnapshot().state).toMatchObject({ status: "running", endAt: T0 + 540_000, timerId: "timer-2" });
  });

  it("cancelar: vuelve a idle, borra lo guardado, para la alarma y cancela el push", async () => {
    const { controller, storage, remote, alarm, awake } = setup();
    controller.start(60, null);
    await flush();
    controller.cancel();
    expect(controller.getSnapshot().state.status).toBe("idle");
    expect(storage.value).toBeNull();
    expect(remote.cancelled).toEqual(["timer-1"]);
    expect(alarm.stops).toBeGreaterThan(0);
    expect(awake.held).toBe(false);
  });

  it("cancelar antes de que el servidor responda no deja un push huerfano", async () => {
    const { controller, remote } = setup();
    let resolve!: (v: RemoteStartResult) => void;
    remote.next = () => new Promise((r) => (resolve = r));
    controller.start(60, null);
    controller.cancel(); // aun no se conoce el id
    resolve({ ok: true, timerId: "late-id" });
    await flush();
    expect(remote.cancelled).toEqual(["late-id"]);
    expect(controller.getSnapshot().state.status).toBe("idle");
  });

  it("reiniciar usa la misma duracion y reemplaza el push anterior", async () => {
    const { controller, clock, remote } = setup();
    controller.start(90, "s1");
    await flush();
    clock.t = T0 + 30_000;
    controller.restart();
    await flush();
    expect(remote.cancelled).toEqual(["timer-1"]);
    expect(remote.started.at(-1)).toEqual({ durationSeconds: 90, sessionId: "s1" });
    expect(controller.getSnapshot().remainingMs).toBe(90_000);
  });

  it("si el servidor falla, el cronometro sigue y se muestra un aviso", async () => {
    const { controller, remote } = setup();
    remote.next = async () => ({ ok: false, message: "No pudimos programar el aviso." });
    controller.start(60, null);
    await flush();
    expect(controller.getSnapshot().state.status).toBe("running");
    expect(controller.getSnapshot().warning).toBe("No pudimos programar el aviso.");
    remote.next = async () => {
      throw new Error("red caida");
    };
    controller.start(60, null);
    await flush();
    expect(controller.getSnapshot().warning).toMatch(/pantalla bloqueada/);
  });

  it("notifica a los suscriptores y el tick refresca el restante", async () => {
    const { controller, clock, scheduler } = setup();
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.start(60, null);
    await flush();
    listener.mockClear();
    clock.t = T0 + 1_000;
    scheduler.fn?.();
    expect(listener).toHaveBeenCalled();
    expect(controller.getSnapshot().remainingMs).toBe(59_000);
  });
});
