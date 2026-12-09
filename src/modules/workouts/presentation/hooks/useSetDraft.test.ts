import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSetDraft } from "./useSetDraft";

describe("useSetDraft", () => {
  it("arranca con los valores iniciales", () => {
    const { result } = renderHook(() => useSetDraft({ reps: 8, weightKg: 60 }));
    expect(result.current.reps).toBe(8);
    expect(result.current.weightKg).toBe(60);
  });

  it("permite cambiar reps y peso", () => {
    const { result } = renderHook(() => useSetDraft({ reps: 8, weightKg: 60 }));
    act(() => {
      result.current.setReps(11);
      result.current.setWeightKg(62.5);
    });
    expect(result.current.reps).toBe(11);
    expect(result.current.weightKg).toBe(62.5);
  });
});
