import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const startAction = vi.fn();
const cancelAction = vi.fn();
vi.mock("../actions", () => ({
  startRestTimerAction: (...a: unknown[]) => startAction(...a),
  cancelRestTimerAction: (...a: unknown[]) => cancelAction(...a),
  setRestSecondsAction: vi.fn(),
}));

import { RestTimerPanel } from "./RestTimerPanel";
import { RestTimerProvider } from "./RestTimerProvider";

const SESSION = "11111111-1111-4111-8111-111111111111";

function renderPanel(restSeconds = 180) {
  return render(
    <RestTimerProvider>
      <RestTimerPanel restSeconds={restSeconds} sessionId={SESSION} />
    </RestTimerProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(new Date("2026-12-09T15:00:00Z"));
  window.localStorage.clear();
  startAction.mockResolvedValue({ status: "success", timerId: "t-1" });
  cancelAction.mockResolvedValue(undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("RestTimerPanel", () => {
  it("muestra la duracion configurada y el boton de iniciar (>=44px por clase min-h-14)", () => {
    renderPanel(180);
    expect(screen.getByRole("timer")).toHaveTextContent("3:00");
    expect(screen.getByRole("status")).toHaveTextContent("Listo para descansar");
    expect(screen.getByRole("button", { name: /Iniciar descanso · 3 min/ })).toBeInTheDocument();
  });

  it("cuenta regresiva basada en la hora de fin y termina en 0:00 con aviso de estado", async () => {
    renderPanel(10);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Iniciar descanso/ }));
    });
    expect(startAction).toHaveBeenCalledWith({ durationSeconds: 10, sessionId: SESSION });
    expect(screen.getByRole("status")).toHaveTextContent("Descanso en curso");

    // Se salta el reloj 4 s de golpe (como al volver de segundo plano): el restante sigue exacto.
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByRole("timer")).toHaveTextContent("0:06");

    await act(async () => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.getByRole("timer")).toHaveTextContent("0:00");
    expect(screen.getByRole("status")).toHaveTextContent("¡Descanso terminado!");
    // El aviso push pendiente se cancela al terminar en primer plano.
    expect(cancelAction).toHaveBeenCalledWith("t-1");
    expect(screen.getByRole("button", { name: "Detener alarma" })).toBeInTheDocument();
  });

  it("pausar, reanudar y cancelar", async () => {
    renderPanel(60);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Iniciar descanso/ }));
    });
    await act(async () => {
      vi.advanceTimersByTime(20_000);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
    });
    expect(screen.getByRole("status")).toHaveTextContent("Descanso en pausa");
    expect(screen.getByRole("timer")).toHaveTextContent("0:40");
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByRole("timer")).toHaveTextContent("0:40");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Reanudar" }));
    });
    expect(screen.getByRole("status")).toHaveTextContent("Descanso en curso");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    });
    expect(screen.getByRole("status")).toHaveTextContent("Listo para descansar");
    expect(window.localStorage.getItem("fortachones.restTimer.v1")).toBeNull();
  });

  it("restaura el cronometro tras recargar (localStorage con hora de fin)", async () => {
    const first = renderPanel(120);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Iniciar descanso/ }));
    });
    first.unmount();
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    renderPanel(120);
    expect(screen.getByRole("timer")).toHaveTextContent("1:30");
    expect(screen.getByRole("status")).toHaveTextContent("Descanso en curso");
  });

  it("si no se puede programar el push, avisa sin detener el cronometro", async () => {
    startAction.mockResolvedValue({ status: "error", message: "No pudimos programar el aviso." });
    renderPanel(60);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Iniciar descanso/ }));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos programar el aviso.");
    expect(screen.getByRole("status")).toHaveTextContent("Descanso en curso");
  });
});
