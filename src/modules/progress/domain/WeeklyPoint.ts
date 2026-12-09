/** Un punto semanal del grafico. null = semana sin registros (hueco, no cero). */
export interface WeeklyPoint {
  /** Lunes de la semana (YYYY-MM-DD, Santiago). */
  weekStart: string;
  maxWeightKg: number | null;
  volumeKg: number | null;
}

/** Fila agregada que devuelve el repositorio: solo semanas con datos. */
export interface WeeklyAggregate {
  weekStart: string;
  maxWeightKg: number;
  volumeKg: number;
}

/** Ejercicio elegible en el selector. */
export interface ProgressExercise {
  id: string;
  name: string;
  archived: boolean;
}
