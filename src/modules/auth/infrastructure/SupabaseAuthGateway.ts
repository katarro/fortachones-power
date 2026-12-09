import type { AuthError, SupabaseClient } from "@supabase/supabase-js";
import { err, ok, type Result } from "@/shared/lib/result";
import type { AuthGateway, SignUpParams } from "../domain/AuthGateway";
import type { GatewayError } from "../domain/authErrors";

const fromAuthError = (e: AuthError): GatewayError => ({
  code: e.code,
  status: e.status,
  message: e.message,
});

export class SupabaseAuthGateway implements AuthGateway {
  constructor(private readonly client: SupabaseClient) {}

  private async guard<T>(fn: () => Promise<Result<T, GatewayError>>): Promise<Result<T, GatewayError>> {
    try {
      return await fn();
    } catch (e) {
      console.error("[auth] fallo inesperado", e);
      return err({ code: "network_error", message: e instanceof Error ? e.message : undefined });
    }
  }

  signUp({ email, password, displayName, emailRedirectTo }: SignUpParams) {
    return this.guard(async () => {
      const { data, error } = await this.client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo, data: { display_name: displayName } },
      });
      if (error) return err(fromAuthError(error));
      // Con confirmacion activa, un correo ya registrado no da error: devuelve un usuario sin identities.
      if (data.user && (data.user.identities?.length ?? 0) === 0) {
        return err({ code: "user_already_exists" });
      }
      return ok({ needsEmailConfirmation: data.session === null });
    });
  }

  signInWithPassword(params: { email: string; password: string }) {
    return this.guard(async () => {
      const { error } = await this.client.auth.signInWithPassword(params);
      return error ? err(fromAuthError(error)) : ok(undefined);
    });
  }

  signOut() {
    return this.guard(async () => {
      const { error } = await this.client.auth.signOut();
      return error ? err(fromAuthError(error)) : ok(undefined);
    });
  }

  requestPasswordReset({ email, redirectTo }: { email: string; redirectTo: string }) {
    return this.guard(async () => {
      const { error } = await this.client.auth.resetPasswordForEmail(email, { redirectTo });
      return error ? err(fromAuthError(error)) : ok(undefined);
    });
  }

  updatePassword(password: string) {
    return this.guard(async () => {
      const { error } = await this.client.auth.updateUser({ password });
      return error ? err(fromAuthError(error)) : ok(undefined);
    });
  }
}
