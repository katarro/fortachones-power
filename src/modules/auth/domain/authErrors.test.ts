import { describe, expect, it } from "vitest";
import { GENERIC_AUTH_MESSAGE, toAuthFailure } from "./authErrors";

describe("toAuthFailure", () => {
  it.each([
    ["user_already_exists", /Ya existe una cuenta/],
    ["email_exists", /Ya existe una cuenta/],
    ["invalid_credentials", /incorrectos/],
    ["email_not_confirmed", /confirmas tu correo/],
    ["over_email_send_rate_limit", /demasiados correos/],
    ["weak_password", /débil/],
    ["same_password", /distinta/],
    ["otp_expired", /expiró/],
    ["network_error", /conectar/],
  ])("traduce %s", (code, pattern) => {
    expect(toAuthFailure({ code }).message).toMatch(pattern);
  });

  it("status 429 sin código se trata como límite de intentos", () => {
    expect(toAuthFailure({ status: 429 }).code).toBe("over_request_rate_limit");
  });

  it("código desconocido da mensaje genérico sin filtrar el texto original", () => {
    const f = toAuthFailure({ code: "boom", message: "internal secret" });
    expect(f.message).toBe(GENERIC_AUTH_MESSAGE);
  });
});
