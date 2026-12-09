import { err, ok, type Result } from "@/shared/lib/result";
import type { AuthGateway } from "../domain/AuthGateway";
import { toAuthFailure, type AuthFailure } from "../domain/authErrors";
import type { SignUpInput } from "../domain/schemas";

export interface SignUpDeps {
  gateway: AuthGateway;
  siteUrl: string;
}

export async function signUp(
  { gateway, siteUrl }: SignUpDeps,
  input: SignUpInput,
): Promise<Result<{ needsEmailConfirmation: boolean }, AuthFailure>> {
  const result = await gateway.signUp({
    email: input.email,
    password: input.password,
    displayName: input.displayName,
    emailRedirectTo: `${siteUrl}/auth/confirm?next=/hoy`,
  });
  return result.ok ? ok(result.value) : err(toAuthFailure(result.error));
}
