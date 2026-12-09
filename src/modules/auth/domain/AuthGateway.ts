import type { Result } from "@/shared/lib/result";
import type { GatewayError } from "./authErrors";

export interface SignUpParams {
  email: string;
  password: string;
  displayName: string;
  emailRedirectTo: string;
}

/** Puerto de autenticacion: los casos de uso dependen de esto, no de Supabase. */
export interface AuthGateway {
  /** needsEmailConfirmation=false si el proyecto no exige confirmar y ya hay sesion. */
  signUp(params: SignUpParams): Promise<Result<{ needsEmailConfirmation: boolean }, GatewayError>>;
  signInWithPassword(params: { email: string; password: string }): Promise<Result<void, GatewayError>>;
  signOut(): Promise<Result<void, GatewayError>>;
  requestPasswordReset(params: { email: string; redirectTo: string }): Promise<Result<void, GatewayError>>;
  updatePassword(password: string): Promise<Result<void, GatewayError>>;
}
