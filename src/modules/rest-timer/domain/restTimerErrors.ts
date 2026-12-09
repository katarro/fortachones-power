export type RestTimerErrorCode = "validation" | "session_not_found" | "not_found";

export interface RestTimerError {
  code: RestTimerErrorCode;
  message: string;
}

export const GENERIC_REST_TIMER_MESSAGE = "No pudimos completar la acción. Inténtalo de nuevo en unos minutos.";

const MESSAGES: Record<RestTimerErrorCode, string> = {
  validation: "Revisa los valores ingresados.",
  session_not_found: "No encontramos esa sesión de entrenamiento.",
  not_found: "No encontramos ese cronómetro.",
};

export const restTimerError = (code: RestTimerErrorCode, message?: string): RestTimerError => ({
  code,
  message: message ?? MESSAGES[code],
});
