import { err, ok, type Result } from "@/shared/lib/result";
import type { AuthGateway } from "../domain/AuthGateway";
import { toAuthFailure, type AuthFailure } from "../domain/authErrors";

export async function signOut({ gateway }: { gateway: AuthGateway }): Promise<Result<void, AuthFailure>> {
  const result = await gateway.signOut();
  return result.ok ? ok(undefined) : err(toAuthFailure(result.error));
}
