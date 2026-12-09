import { err, ok, type Result } from "@/shared/lib/result";
import type { AuthGateway } from "../domain/AuthGateway";
import { toAuthFailure, type AuthFailure } from "../domain/authErrors";
import type { UpdatePasswordInput } from "../domain/schemas";

export async function updatePassword(
  { gateway }: { gateway: AuthGateway },
  input: UpdatePasswordInput,
): Promise<Result<void, AuthFailure>> {
  const result = await gateway.updatePassword(input.password);
  return result.ok ? ok(undefined) : err(toAuthFailure(result.error));
}
