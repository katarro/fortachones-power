/** Peso y repeticiones de un levantamiento (serie principal o dropset). */
export interface Lift {
  weightKg: number;
  reps: number;
}

export interface HistoryDrop extends Lift {
  /** 1..10, ascendente. */
  position: number;
}

export interface HistorySet extends Lift {
  position: number;
  drops: HistoryDrop[];
}

/** Una sesion en que se hizo el ejercicio, con solo las series de ese ejercicio. */
export interface HistorySession {
  sessionId: string;
  /** Fecha local de Santiago, YYYY-MM-DD. */
  performedOn: string;
  /** ISO 8601. Desempata sesiones del mismo dia. */
  startedAt: string;
  sets: HistorySet[];
}

/** Sesion lista para mostrar: incluye el volumen (peso x reps, con dropsets). */
export interface HistoryEntry extends HistorySession {
  volumeKg: number;
}

/** Mejor levantamiento de una sesion (mayor peso, desempate por reps), series principales y dropsets. */
export interface SessionPeak extends Lift {
  sessionId: string;
  performedOn: string;
  startedAt: string;
}

export interface ExerciseRecord extends Lift {
  performedOn: string;
}

/** Datos del ejercicio que muestra el detalle (activo o archivado). */
export interface ExerciseInfo {
  id: string;
  name: string;
  /** Valor de la lista cerrada de modules/exercises. */
  muscleGroup: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  archived: boolean;
}

export interface HistoryPage {
  sessions: HistoryEntry[];
  /** id de la ultima sesion de la pagina si hay mas antiguas; null si no quedan. */
  nextCursor: string | null;
}
