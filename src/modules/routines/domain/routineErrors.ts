/** Errores de negocio esperados. Lo inesperado se lanza como excepcion y la accion lo registra. */
export type RoutineErrorCode =
  | "duplicate_name"
  | "not_found"
  | "duplicate_exercise"
  | "exercise_unavailable"
  | "invalid_order";

export interface RoutineError {
  code: RoutineErrorCode;
  message: string;
}

export const GENERIC_ROUTINE_MESSAGE = "No pudimos completar la acción. Inténtalo de nuevo en unos minutos.";

const MESSAGES: Record<RoutineErrorCode, string> = {
  duplicate_name: "Ya tienes una rutina activa con ese nombre.",
  not_found: "No encontramos esa rutina.",
  duplicate_exercise: "Ese ejercicio ya está en la rutina.",
  exercise_unavailable: "Ese ejercicio no existe o está archivado.",
  invalid_order: "No pudimos reordenar los ejercicios. Recarga la página e inténtalo de nuevo.",
};

export const routineError = (code: RoutineErrorCode, message?: string): RoutineError => ({
  code,
  message: message ?? MESSAGES[code],
});
