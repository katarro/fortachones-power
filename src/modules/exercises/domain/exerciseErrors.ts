/** Errores de negocio esperados. Lo inesperado se lanza como excepcion y la accion lo registra. */
export type ExerciseErrorCode = "duplicate_name" | "not_found";

export interface ExerciseError {
  code: ExerciseErrorCode;
  message: string;
}

export const GENERIC_EXERCISE_MESSAGE = "No pudimos completar la acción. Inténtalo de nuevo en unos minutos.";

const MESSAGES: Record<ExerciseErrorCode, string> = {
  duplicate_name: "Ya tienes un ejercicio activo con ese nombre.",
  not_found: "No encontramos ese ejercicio.",
};

export const exerciseError = (code: ExerciseErrorCode, message?: string): ExerciseError => ({
  code,
  message: message ?? MESSAGES[code],
});
