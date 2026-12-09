"use client";

import { useState } from "react";
import type { SetValues } from "../../domain/WorkoutSession";

/** Estado del borrador de una serie (reps y peso). */
export function useSetDraft(initial: SetValues) {
  const [reps, setReps] = useState(initial.reps);
  const [weightKg, setWeightKg] = useState(initial.weightKg);

  return { reps, weightKg, setReps, setWeightKg };
}
