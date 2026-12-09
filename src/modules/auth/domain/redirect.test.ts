import { describe, expect, it } from "vitest";
import { sanitizeNext } from "./redirect";

describe("sanitizeNext", () => {
  it("acepta rutas internas", () => {
    expect(sanitizeNext("/semana")).toBe("/semana");
    expect(sanitizeNext("/ejercicios/12?x=1")).toBe("/ejercicios/12?x=1");
  });
  it.each([null, undefined, "", "hoy", "//evil.com", "https://evil.com", "/\\evil.com", "/a\nb"])(
    "rechaza %j",
    (v) => expect(sanitizeNext(v as string | null | undefined)).toBe("/hoy"),
  );
});
