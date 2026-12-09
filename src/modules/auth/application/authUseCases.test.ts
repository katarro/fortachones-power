import { describe, expect, it, vi } from "vitest";
import { err, ok } from "@/shared/lib/result";
import type { AuthGateway } from "../domain/AuthGateway";
import { requestPasswordReset } from "./requestPasswordReset";
import { signIn } from "./signIn";
import { signOut } from "./signOut";
import { signUp } from "./signUp";
import { updatePassword } from "./updatePassword";

function fakeGateway(overrides: Partial<AuthGateway> = {}): AuthGateway {
  return {
    signUp: vi.fn(async () => ok({ needsEmailConfirmation: true })),
    signInWithPassword: vi.fn(async () => ok(undefined)),
    signOut: vi.fn(async () => ok(undefined)),
    requestPasswordReset: vi.fn(async () => ok(undefined)),
    updatePassword: vi.fn(async () => ok(undefined)),
    ...overrides,
  };
}
const siteUrl = "https://app.test";

describe("signUp", () => {
  const input = { displayName: "Ana", email: "a@b.cl", password: "12345678", confirmPassword: "12345678" };

  it("envía el redirect de confirmación y el nombre", async () => {
    const gateway = fakeGateway();
    const r = await signUp({ gateway, siteUrl }, input);
    expect(r).toEqual(ok({ needsEmailConfirmation: true }));
    expect(gateway.signUp).toHaveBeenCalledWith({
      email: "a@b.cl",
      password: "12345678",
      displayName: "Ana",
      emailRedirectTo: "https://app.test/auth/confirm?next=/hoy",
    });
  });

  it("mapea email ya usado a mensaje en español", async () => {
    const gateway = fakeGateway({ signUp: async () => err({ code: "user_already_exists" }) });
    const r = await signUp({ gateway, siteUrl }, input);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toMatch(/Ya existe una cuenta/);
  });

  it("mapea límite de envíos", async () => {
    const gateway = fakeGateway({ signUp: async () => err({ code: "over_email_send_rate_limit" }) });
    const r = await signUp({ gateway, siteUrl }, input);
    if (!r.ok) expect(r.error.message).toMatch(/demasiados correos/);
  });
});

describe("signIn", () => {
  it("credenciales inválidas y email sin confirmar", async () => {
    const a = await signIn({ gateway: fakeGateway({ signInWithPassword: async () => err({ code: "invalid_credentials" }) }) }, { email: "a@b.cl", password: "x" });
    const b = await signIn({ gateway: fakeGateway({ signInWithPassword: async () => err({ code: "email_not_confirmed" }) }) }, { email: "a@b.cl", password: "x" });
    expect(!a.ok && a.error.message).toMatch(/incorrectos/);
    expect(!b.ok && b.error.message).toMatch(/confirmas tu correo/);
  });
  it("éxito", async () => {
    expect((await signIn({ gateway: fakeGateway() }, { email: "a@b.cl", password: "x" })).ok).toBe(true);
  });
});

describe("requestPasswordReset / updatePassword / signOut", () => {
  it("usa el redirect hacia /nueva-clave", async () => {
    const gateway = fakeGateway();
    await requestPasswordReset({ gateway, siteUrl }, { email: "a@b.cl" });
    expect(gateway.requestPasswordReset).toHaveBeenCalledWith({
      email: "a@b.cl",
      redirectTo: "https://app.test/auth/confirm?next=/nueva-clave",
    });
  });
  it("updatePassword pasa solo la contraseña y mapea same_password", async () => {
    const gateway = fakeGateway({ updatePassword: vi.fn(async () => err({ code: "same_password" })) });
    const r = await updatePassword({ gateway }, { password: "12345678", confirmPassword: "12345678" });
    expect(gateway.updatePassword).toHaveBeenCalledWith("12345678");
    expect(!r.ok && r.error.message).toMatch(/distinta/);
  });
  it("signOut propaga fallo como mensaje genérico", async () => {
    const r = await signOut({ gateway: fakeGateway({ signOut: async () => err({ code: "x" }) }) });
    expect(r.ok).toBe(false);
  });
});
