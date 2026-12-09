/**
 * Clase de texto (token semantico de globals.css) por grupo muscular. Reutilizable en toda la app.
 * Las claves son los valores de la lista cerrada de modules/exercises (MuscleGroup); un test verifica que esten todas.
 * Literales completos para que Tailwind los detecte; los colores viven solo en globals.css (--muscle-*).
 */
const TEXT_CLASS: Record<string, string> = {
  Pecho: "text-muscle-pecho",
  Espalda: "text-muscle-espalda",
  Hombros: "text-muscle-hombros",
  Biceps: "text-muscle-biceps",
  Triceps: "text-muscle-triceps",
  Antebrazo: "text-muscle-antebrazo",
  Cuadriceps: "text-muscle-cuadriceps",
  Isquios: "text-muscle-isquios",
  Gluteos: "text-muscle-gluteos",
  Pantorrilla: "text-muscle-pantorrilla",
  Core: "text-muscle-core",
  Cardio: "text-muscle-cardio",
  Otro: "text-muscle-otro",
};

/** Clase de color de texto del grupo; un valor desconocido cae en "Otro". */
export function muscleGroupTextClass(group: string): string {
  return TEXT_CLASS[group] ?? TEXT_CLASS.Otro;
}
