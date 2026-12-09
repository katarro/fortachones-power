import { describe, expect, it } from "vitest";
import { requestResetSchema, signInSchema, signUpSchema, updatePasswordSchema } from "./schemas";

const valid = { displayName: "  Ana  ", email: " ANA@Mail.com ", password: "12345678", confirmPassword: "12345678" };

describe("signUpSchema", () => {
  it("normaliza nombre y email", () => {
    const r = signUpSchema.parse(valid);
    expect(r.displayName).toBe("Ana");
    expect(r.email).toBe("ana@mail.com");
  });

  it("rechaza email inválido con mensaje en español", () => {
    const r = signUpSchema.safeParse({ ...valid, email: "nope" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("Ingresa un correo válido.");
  });

  it("exige mínimo 8 caracteres (7 falla, 8 pasa)", () => {
    expect(signUpSchema.safeParse({ ...valid, password: "1234567", confirmPassword: "1234567" }).success).toBe(false);
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  it("rechaza contraseñas de más de 72 caracteres", () => {
    const long = "a".repeat(73);
    expect(signUpSchema.safeParse({ ...valid, password: long, confirmPassword: long }).success).toBe(false);
  });

  it("exige que la confirmación coincida y marca confirmPassword", () => {
    const r = signUpSchema.safeParse({ ...valid, confirmPassword: "87654321" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["confirmPassword"]);
    expect(r.error?.issues[0].message).toBe("Las contraseñas no coinciden.");
  });

  it("rechaza nombre vacío o de más de 60 caracteres", () => {
    expect(signUpSchema.safeParse({ ...valid, displayName: "   " }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, displayName: "a".repeat(61) }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, displayName: "a".repeat(60) }).success).toBe(true);
  });

  it("campos ausentes (null de FormData) dan mensaje claro", () => {
    const r = signUpSchema.safeParse({ displayName: null, email: null, password: null, confirmPassword: null });
    expect(r.success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("no exige longitud mínima al entrar", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
  it("rechaza contraseña vacía", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("requestResetSchema / updatePasswordSchema", () => {
  it("valida email", () => {
    expect(requestResetSchema.safeParse({ email: "x" }).success).toBe(false);
    expect(requestResetSchema.safeParse({ email: "x@y.cl" }).success).toBe(true);
  });
  it("valida nueva contraseña y confirmación", () => {
    expect(updatePasswordSchema.safeParse({ password: "12345678", confirmPassword: "12345678" }).success).toBe(true);
    expect(updatePasswordSchema.safeParse({ password: "12345678", confirmPassword: "1234567x" }).success).toBe(false);
    expect(updatePasswordSchema.safeParse({ password: "short", confirmPassword: "short" }).success).toBe(false);
  });
});
