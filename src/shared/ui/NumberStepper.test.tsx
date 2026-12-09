import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { NumberStepper } from "./NumberStepper";

function Harness({ initial = 60, min = 0, max = 100 }) {
  const [v, setV] = useState(initial);
  return <NumberStepper label="Peso" value={v} onChange={setV} step={2.5} min={min} max={max} />;
}

describe("NumberStepper", () => {
  it("suma y resta el paso sin errores de coma flotante", async () => {
    render(<Harness initial={60} />);
    const input = screen.getByRole("textbox", { name: /Peso/ });
    await userEvent.click(screen.getByRole("button", { name: /Sumar/ }));
    expect(input).toHaveValue("62,5");
    await userEvent.click(screen.getByRole("button", { name: /Restar/ }));
    await userEvent.click(screen.getByRole("button", { name: /Restar/ }));
    expect(input).toHaveValue("57,5");
  });

  it("respeta min y max", async () => {
    render(<Harness initial={1} min={0} max={2} />);
    await userEvent.click(screen.getByRole("button", { name: /Restar/ }));
    expect(screen.getByRole("textbox", { name: /Peso/ })).toHaveValue("0");
    expect(screen.getByRole("button", { name: /Restar/ })).toBeDisabled();
  });

  it("acepta coma decimal al escribir", async () => {
    render(<Harness initial={0} />);
    const input = screen.getByRole("textbox", { name: /Peso/ });
    await userEvent.clear(input);
    await userEvent.type(input, "62,5");
    expect(input).toHaveValue("62,5");
  });

  it("usa teclado decimal", () => {
    render(<Harness />);
    expect(screen.getByRole("textbox", { name: /Peso/ })).toHaveAttribute("inputmode", "decimal");
  });
});
