import { describe, expect, it } from "vitest";
import { exerciseDetailIdSchema, HISTORY_PAGE_SIZE, historyPageInputSchema } from "./exerciseDetail.schema";

const ID = "3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a01";

describe("exerciseDetailIdSchema", () => {
  it("acepta un uuid", () => {
    expect(exerciseDetailIdSchema.safeParse(ID).success).toBe(true);
  });
  it.each(["", "basura", "123", ID + "x", null, undefined, 5, [ID]])("rechaza %j", (raw) => {
    expect(exerciseDetailIdSchema.safeParse(raw).success).toBe(false);
  });
});

describe("historyPageInputSchema", () => {
  it("acepta cursor nulo (primera pagina) o uuid", () => {
    expect(historyPageInputSchema.safeParse({ exerciseId: ID, after: null }).success).toBe(true);
    expect(historyPageInputSchema.safeParse({ exerciseId: ID, after: ID }).success).toBe(true);
  });
  it("rechaza ids mal formados, cursor ausente o tipos distintos", () => {
    for (const bad of [
      { exerciseId: "x", after: null },
      { exerciseId: ID, after: "x" },
      { exerciseId: ID },
      { exerciseId: ID, after: 3 },
      null,
      "texto",
    ]) {
      expect(historyPageInputSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
  it("el tamano de pagina es razonable (la RPC admite hasta 50 + 1)", () => {
    expect(HISTORY_PAGE_SIZE).toBeGreaterThan(0);
    expect(HISTORY_PAGE_SIZE + 1).toBeLessThanOrEqual(51);
  });
});
