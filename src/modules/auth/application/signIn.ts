import { err, ok, type Result } from "@/shared/lib/result";
import type { AuthGateway } from "../domain/AuthGateway";
import { toAuthFailure, type AuthFailure } from "../domain/authErrors";
import type { SignInInput } from "../domain/schemas";

export async function signIn(
  { gateway }: { gateway: AuthGateway },
  input: SignInInput,
): Promise<Result<void, AuthFailure>> {
  const result = await gateway.signInWithPassword(input);
  return result.ok ? ok(undefined) : err(toAuthFailure(result.error));
}
