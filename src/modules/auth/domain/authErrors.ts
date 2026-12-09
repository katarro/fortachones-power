/** Error crudo que entrega el gateway (independiente de Supabase). */
export interface GatewayError {
  code?: string;
  status?: number;
  message?: string;
}

/** Error de dominio con mensaje listo para mostrar. */
export interface AuthFailure {
  code: string;
  message: string;
}

const MESSAGES: Record<string, string> = {
  user_already_exists: "Ya existe una cuenta con ese correo. Entra o recupera tu contraseña.",
  email_exists: "Ya existe una cuenta con ese correo. Entra o recupera tu contraseña.",
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Aún no confirmas tu correo. Revisa tu bandeja de entrada (y la carpeta de spam).",
  over_email_send_rate_limit: "Se enviaron demasiados correos. Espera unos minutos e inténtalo de nuevo.",
  over_request_rate_limit: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
  weak_password: "La contraseña es demasiado débil. Usa al menos 8 caracteres.",
  same_password: "La nueva contraseña debe ser distinta de la actual.",
  signup_disabled: "El registro está deshabilitado por ahora.",
  user_banned: "Esta cuenta está suspendida.",
  session_not_found: "Tu sesión o enlace expiró. Solicita uno nuevo.",
  session_expired: "Tu sesión o enlace expiró. Solicita uno nuevo.",
  otp_expired: "El enlace expiró o ya fue usado. Solicita uno nuevo.",
  flow_state_not_found: "El enlace expiró o ya fue usado. Solicita uno nuevo.",
  flow_state_expired: "El enlace expiró o ya fue usado. Solicita uno nuevo.",
  network_error: "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
};

export const GENERIC_AUTH_MESSAGE = "Ocurrió un error inesperado. Inténtalo de nuevo.";

/** Traduce un error del gateway a un mensaje claro en espanol. */
export function toAuthFailure(error: GatewayError): AuthFailure {
  let code = error.code ?? "unknown";
  if (!error.code && error.status === 429) code = "over_request_rate_limit";
  return { code, message: MESSAGES[code] ?? GENERIC_AUTH_MESSAGE };
}
