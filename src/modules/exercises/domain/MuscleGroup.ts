/** Lista cerrada de grupos musculares. El valor se guarda tal cual en la BD (CHECK en exercises). */
export const MUSCLE_GROUPS = [
  "Pecho",
  "Espalda",
  "Hombros",
  "Biceps",
  "Triceps",
  "Antebrazo",
  "Cuadriceps",
  "Isquios",
  "Gluteos",
  "Pantorrilla",
  "Core",
  "Cardio",
  "Otro",
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

const LABELS: Record<MuscleGroup, string> = {
  Pecho: "Pecho",
  Espalda: "Espalda",
  Hombros: "Hombros",
  Biceps: "Bíceps",
  Triceps: "Tríceps",
  Antebrazo: "Antebrazo",
  Cuadriceps: "Cuádriceps",
  Isquios: "Isquios",
  Gluteos: "Glúteos",
  Pantorrilla: "Pantorrilla",
  Core: "Core",
  Cardio: "Cardio",
  Otro: "Otro",
};

/** Texto para mostrar (con tildes). */
export const muscleGroupLabel = (group: MuscleGroup): string => LABELS[group];
