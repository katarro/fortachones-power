/** Ejercicio activo del usuario tal como lo necesita una rutina. */
export interface CatalogExercise {
  id: string;
  name: string;
  muscleGroup: string;
}

/**
 * Puerto de solo lectura hacia el catalogo de ejercicios del usuario. Lo implementa Supabase leyendo
 * `exercises`; asi el modulo de rutinas no depende de la infraestructura del modulo de ejercicios.
 */
export interface ExerciseCatalog {
  /** Solo activos, ordenados por nombre. */
  listActive(): Promise<CatalogExercise[]>;
  /** null si no existe, es ajeno o esta archivado. */
  findActive(id: string): Promise<CatalogExercise | null>;
}
