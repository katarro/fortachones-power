import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("dispara onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Guardar</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("loading deshabilita y marca aria-busy", () => {
    render(<Button loading>Guardar</Button>);
    const b = screen.getByRole("button");
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute("aria-busy", "true");
  });

  it("tiene alto minimo de 44px (min-h-11) por defecto y 56px en lg", () => {
    const { rerender } = render(<Button>A</Button>);
    expect(screen.getByRole("button")).toHaveClass("min-h-11");
    rerender(<Button size="lg">A</Button>);
    expect(screen.getByRole("button")).toHaveClass("min-h-14");
  });
});
