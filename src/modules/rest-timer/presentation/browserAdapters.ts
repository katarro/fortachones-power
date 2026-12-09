import type { Alarm, Clock, Scheduler, ScreenAwake, TimerStorage } from "../domain/ports";
import { STORAGE_KEY } from "../domain/restTimerState";

export const systemClock: Clock = { now: () => Date.now() };

export const browserScheduler: Scheduler = {
  setInterval: (fn, ms) => window.setInterval(fn, ms),
  clearInterval: (handle) => window.clearInterval(handle as number),
};

/** localStorage con try/catch: modo privado o bloqueado -> el cronometro sigue en memoria. */
export const localTimerStorage: TimerStorage = {
  read() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  },
  write(value) {
    try {
      if (value === null) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // ignorar
    }
  },
};

/**
 * Alarma con Web Audio. El AudioContext se crea/reanuda dentro del gesto del boton de inicio (unlock):
 * sin eso iOS y Chrome bloquean el sonido cuando llega el momento de sonar.
 * No suena en segundo plano con la pantalla bloqueada: eso lo cubre el push.
 */
export class WebAudioAlarm implements Alarm {
  private ctx: AudioContext | null = null;
  private stopTimer: number | null = null;
  private nodes: OscillatorNode[] = [];

  unlock(): void {
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx ??= new Ctor();
      void this.ctx.resume();
      // Un buffer silencioso termina de desbloquear el contexto en iOS.
      const buffer = this.ctx.createBuffer(1, 1, 22050);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.ctx.destination);
      source.start(0);
    } catch {
      // sin audio disponible: queda la vibracion y la notificacion
    }
  }

  ring(): void {
    this.stop();
    try {
      navigator.vibrate?.([400, 150, 400, 150, 800]);
    } catch {
      // vibrate puede lanzar sin gesto reciente
    }
    const ctx = this.ctx;
    if (!ctx) return;
    void ctx.resume();
    const start = ctx.currentTime + 0.05;
    // 8 pitidos dobles (~7 s) y se detiene solo: nunca queda sonando indefinidamente.
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 2; j++) {
        const t = start + i * 0.9 + j * 0.28;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = j === 0 ? 880 : 1175;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.25);
        this.nodes.push(osc);
      }
    }
    this.stopTimer = window.setTimeout(() => this.stop(), 8000);
  }

  stop(): void {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    for (const node of this.nodes) {
      try {
        node.stop();
      } catch {
        // ya detenido
      }
    }
    this.nodes = [];
    try {
      navigator.vibrate?.(0);
    } catch {
      // ignorar
    }
  }
}

/** Screen Wake Lock: se vuelve a pedir al volver a la pestana (el navegador lo libera al ocultarse). */
export class WakeLockScreenAwake implements ScreenAwake {
  private sentinel: WakeLockSentinel | null = null;
  private wanted = false;
  private listening = false;

  acquire(): void {
    this.wanted = true;
    this.listen();
    void this.request();
  }

  release(): void {
    this.wanted = false;
    const s = this.sentinel;
    this.sentinel = null;
    void s?.release().catch(() => undefined);
  }

  private listen() {
    if (this.listening || typeof document === "undefined") return;
    this.listening = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && this.wanted) void this.request();
    });
  }

  private async request() {
    if (!this.wanted || this.sentinel || !("wakeLock" in navigator) || document.visibilityState !== "visible") return;
    try {
      const sentinel = await navigator.wakeLock.request("screen");
      sentinel.addEventListener("release", () => {
        if (this.sentinel === sentinel) this.sentinel = null;
      });
      if (this.wanted) this.sentinel = sentinel;
      else void sentinel.release().catch(() => undefined);
    } catch {
      // bateria baja o politica del navegador: no es critico
    }
  }
}
