import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ExerciseBlock } from "../../domain/sessionBlocks";
import type { CatalogExercise, SetValues } from "../../domain/WorkoutSession";
import { HiddenWhenFocused, SessionFocusProvider } from "./SessionFocus";
import { SessionLogger } from "./SessionLogger";

vi.mock("../actions", () => ({
  logSetAction: vi.fn(),
  deleteSetAction: vi.fn(),
  updateSetAction: vi.fn(),
  updateDropAction: vi.fn(),
  deleteDropAction: vi.fn(),
}));

const block = (id: string, name: string): ExerciseBlock => ({
  exerciseId: id,
  name,
  muscleGroup: "Pecho",
  target: null,
  sets: [],
  lastTime: [],
  initial: { reps: 10, weightKg: 0 },
});

const BLOCKS = [block("e1", "Press banca"), block("e2", "Remo")];
const ADDABLE: (CatalogExercise & { lastTime: SetValues[] })[] = [
  { id: "e3", name: "Sentadilla", muscleGroup: "Pierna", lastTime: [] } as CatalogExercise & { lastTime: SetValues[] },
];

const renderSession = (blocks: ExerciseBlock[] = BLOCKS) =>
  render(
    <SessionFocusProvider>
      <HiddenWhenFocused>
        <p>Resumen de la sesión</p>
      </HiddenWhenFocused>
      <SessionLogger sessionId="sess" blocks={blocks} addable={ADDABLE} weightStepKg={2.5} />
    </SessionFocusProvider>,
  );

const focusButton = (name: string) => screen.getByRole("button", { name: new RegExp(`^(Enfocar|Ver todo).*${name}`) });

describe("modo enfoque", () => {
  it("cada ejercicio ofrece Enfocar, sin presionar", () => {
    renderSession();
    for (const name of ["Press banca", "Remo"]) {
      const btn = focusButton(name);
      expect(btn.getAttribute("aria-pressed")).toBe("false");
      expect(btn.textContent).toContain("Enfocar");
    }
  });

  it("al enfocar muestra solo ese ejercicio y oculta el resto de secciones", () => {
    renderSession();
    fireEvent.click(focusButton("Press banca"));

    expect(screen.getByRole("region", { name: "Press banca" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Remo" })).toBeNull();
    expect(screen.getByText("Resumen de la sesión")).not.toBeVisible();
    expect(screen.getByLabelText("Agregar ejercicio")).not.toBeVisible();

    const btn = focusButton("Press banca");
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.textContent).toContain("Ver todo");
  });

  it("Ver todo restaura la vista completa", () => {
    renderSession();
    fireEvent.click(focusButton("Press banca"));
    fireEvent.click(focusButton("Press banca"));

    expect(screen.getByRole("region", { name: "Press banca" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Remo" })).toBeVisible();
    expect(screen.getByText("Resumen de la sesión")).toBeVisible();
    expect(screen.getByLabelText("Agregar ejercicio")).toBeVisible();
    expect(focusButton("Press banca").getAttribute("aria-pressed")).toBe("false");
  });

  it("conserva el borrador de reps al alternar, incluso en un ejercicio oculto", () => {
    renderSession();
    const remo = within(screen.getByRole("region", { name: "Remo" }));
    fireEvent.change(remo.getByLabelText("Repeticiones"), { target: { value: "7" } });

    fireEvent.click(focusButton("Press banca"));
    fireEvent.click(focusButton("Press banca"));

    const remoAgain = within(screen.getByRole("region", { name: "Remo" }));
    expect((remoAgain.getByLabelText("Repeticiones") as HTMLInputElement).value).toBe("7");
  });

  it("al enfocar hace scroll al ejercicio", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    renderSession();
    fireEvent.click(focusButton("Remo"));
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it("si el ejercicio enfocado desaparece, vuelve a la vista completa", () => {
    const { rerender } = renderSession();
    fireEvent.click(focusButton("Remo"));
    rerender(
      <SessionFocusProvider>
        <HiddenWhenFocused>
          <p>Resumen de la sesión</p>
        </HiddenWhenFocused>
        <SessionLogger sessionId="sess" blocks={[BLOCKS[0]]} addable={ADDABLE} weightStepKg={2.5} />
      </SessionFocusProvider>,
    );
    expect(screen.getByRole("region", { name: "Press banca" })).toBeVisible();
    expect(screen.getByText("Resumen de la sesión")).toBeVisible();
  });
});
