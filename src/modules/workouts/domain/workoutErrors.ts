/** Errores de negocio esperados. Lo inesperado se lanza como excepcion y la accion lo registra. */
export type WorkoutErrorCode =
  | "not_found"
  | "routine_unavailable"
  | "exercise_unavailable"
  | "future_date"
  | "too_many_drops"
  | "conflict"
  | "validation";

export interface WorkoutError {
  code: WorkoutErrorCode;
  message: string;
}

export const GENERIC_WORKOUT_MESSAGE = "No pudimos completar la acción. Inténtalo de nuevo en unos minutos.";

const MESSAGES: Record<WorkoutErrorCode, string> = {
  not_found: "No encontramos ese registro. Puede que ya se haya borrado.",
  routine_unavailable: "Esa rutina no existe o está archivada.",
  exercise_unavailable: "Ese ejercicio no existe o está archivado.",
  future_date: "La fecha del entrenamiento no puede ser futura.",
  too_many_drops: "Una serie admite como máximo 10 dropsets.",
  validation: "Revisa los valores ingresados.",
  conflict: "Se guardó otro cambio al mismo tiempo. Inténtalo de nuevo.",
};

export const workoutError = (code: WorkoutErrorCode, message?: string): WorkoutError => ({
  code,
  message: message ?? MESSAGES[code],
});
