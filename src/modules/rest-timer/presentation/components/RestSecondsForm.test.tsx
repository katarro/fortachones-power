import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions", () => ({ setRestSecondsAction: vi.fn() }));

import { RestSecondsForm } from "./RestSecondsForm";

describe("RestSecondsForm", () => {
  it("parte de la duracion guardada y envia minutos y segundos", () => {
    const { container } = render(<RestSecondsForm restSeconds={150} />);
    expect(screen.getByRole("textbox", { name: /^Minutos/ })).toHaveValue("2");
    expect(screen.getByRole("textbox", { name: /^Segundos/ })).toHaveValue("30");
    expect(container.querySelector('input[name="minutes"]')).toHaveValue("2");
    expect(container.querySelector('input[name="seconds"]')).toHaveValue("30");
    expect(screen.getByText("2 min 30 s")).toBeInTheDocument();
  });

  it("los botones +/- ajustan (segundos de 5 en 5, minutos de 1 en 1)", () => {
    render(<RestSecondsForm restSeconds={180} />);
    fireEvent.click(screen.getByRole("button", { name: /Sumar 5 a Segundos/ }));
    fireEvent.click(screen.getByRole("button", { name: /Restar 1 a Minutos/ }));
    expect(screen.getByRole("textbox", { name: /^Minutos/ })).toHaveValue("2");
    expect(screen.getByRole("textbox", { name: /^Segundos/ })).toHaveValue("5");
    expect(screen.getByText("2 min 5 s")).toBeInTheDocument();
  });

  it("valida el rango 5 s - 60 min y bloquea el guardado", () => {
    render(<RestSecondsForm restSeconds={5} />);
    fireEvent.click(screen.getByRole("button", { name: /Restar 5 a Segundos/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("El descanso debe estar entre 5 s y 60 min.");
    expect(screen.getByRole("button", { name: "Guardar descanso" })).toBeDisabled();
  });
});
