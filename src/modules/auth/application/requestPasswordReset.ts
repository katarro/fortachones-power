import { err, ok, type Result } from "@/shared/lib/result";
import type { AuthGateway } from "../domain/AuthGateway";
import { toAuthFailure, type AuthFailure } from "../domain/authErrors";
import type { RequestResetInput } from "../domain/schemas";

/** No revela si el correo existe: Supabase responde igual en ambos casos. */
export async function requestPasswordReset(
  { gateway, siteUrl }: { gateway: AuthGateway; siteUrl: string },
  input: RequestResetInput,
): Promise<Result<void, AuthFailure>> {
  const result = await gateway.requestPasswordReset({
    email: input.email,
    redirectTo: `${siteUrl}/auth/confirm?next=/nueva-clave`,
  });
  return result.ok ? ok(undefined) : err(toAuthFailure(result.error));
}
