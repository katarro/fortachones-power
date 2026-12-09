import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { WorkoutSet } from "../../domain/WorkoutSession";
import { SetRow } from "./SetRow";

vi.mock("../actions", () => ({
  deleteSetAction: vi.fn(async () => ({ status: "success" })),
  updateSetAction: vi.fn(),
  updateDropAction: vi.fn(),
  deleteDropAction: vi.fn(),
}));

const SET: WorkoutSet = {
  id: "s1",
  exerciseId: "e1",
  exerciseName: "Press banca",
  muscleGroup: "Pecho",
  position: 2,
  reps: 9,
  weightKg: 62.5,
  createdAt: "2026-12-09T10:00:00Z",
  exerciseArchived: false,
  drops: [],
};

const renderRow = (set: WorkoutSet = SET) =>
  render(
    <ul>
      <SetRow sessionId="sess" set={set} weightStepKg={2.5} />
    </ul>,
  );

describe("SetRow", () => {
  it("muestra reps y peso destacados", () => {
    renderRow();
    expect(screen.getByText("Serie 2")).toBeTruthy();
    expect(screen.getByText((_, el) => el?.tagName === "P" && el.textContent === "9 reps × 62,5 kg")).toBeTruthy();
  });

  it("no ofrece agregar dropsets", () => {
    renderRow();
    expect(screen.queryByText(/dropset/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /dropset/i })).toBeNull();
  });

  it("Borrar pide confirmacion y Cancelar la descarta", () => {
    renderRow();
    fireEvent.click(screen.getByRole("button", { name: "Borrar serie 2 de Press banca" }));
    expect(screen.getByText(/¿Borrar la serie 2 de Press banca\?/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Confirmar borrado de la serie 2 de Press banca" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("button", { name: /Confirmar borrado/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Borrar serie 2 de Press banca" })).toBeTruthy();
  });

  it("avisa que tambien se borran los dropsets existentes y muestra los guardados", () => {
    renderRow({ ...SET, drops: [{ id: "d1", position: 1, reps: 8, weightKg: 50 }] });
    expect(screen.getByText("Dropset 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Borrar serie 2 de Press banca" }));
    expect(screen.getByText(/También se borrarán sus dropsets/)).toBeTruthy();
  });
});
