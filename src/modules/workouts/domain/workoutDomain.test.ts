import { describe, expect, it } from "vitest";
import { formatOrdinalSet, formatSetOrdinal } from "./format";
import { nextPosition } from "./nextPosition";
import { prefillSource } from "./prefill";
import { emptyBlock, sessionBlocks } from "./sessionBlocks";
import { sessionVolume, setVolume } from "./volume";
import type { PlannedRoutine, WorkoutSet } from "./WorkoutSession";

const set = (over: Partial<WorkoutSet> & Pick<WorkoutSet, "exerciseId" | "position">): WorkoutSet => ({
  id: `${over.exerciseId}-${over.position}`,
  exerciseName: over.exerciseId.toUpperCase(),
  muscleGroup: "Pecho",
  reps: 10,
  weightKg: 50,
  createdAt: "2026-12-09T10:00:00Z",
  exerciseArchived: false,
  drops: [],
  ...over,
});

describe("nextPosition", () => {
  it("empieza en 1 y usa maximo + 1 aunque haya huecos", () => {
    expect(nextPosition([])).toBe(1);
    expect(nextPosition([1, 2, 3])).toBe(4);
    expect(nextPosition([1, 3])).toBe(4);
  });
});

describe("volume", () => {
  it("suma reps x kg de la serie y de sus dropsets", () => {
    const s = set({
      exerciseId: "a",
      position: 1,
      reps: 10,
      weightKg: 60,
      drops: [
        { id: "d1", position: 1, reps: 8, weightKg: 50 },
        { id: "d2", position: 2, reps: 6, weightKg: 40 },
      ],
    });
    expect(setVolume(s)).toBe(600 + 400 + 240);
    expect(sessionVolume([s, set({ exerciseId: "b", position: 1, reps: 3, weightKg: 0 })])).toBe(1240);
  });

  it("evita ruido de coma flotante", () => {
    expect(setVolume({ reps: 3, weightKg: 0.1, drops: [] })).toBe(0.3);
  });
});

describe("prefillSource", () => {
  it("usa la ultima serie (mayor posicion) de la sesion actual", () => {
    const sets = [
      { position: 2, reps: 9, weightKg: 62.5 },
      { position: 1, reps: 11, weightKg: 60 },
    ];
    expect(prefillSource(sets, [{ reps: 1, weightKg: 1 }])).toEqual({ reps: 9, weightKg: 62.5 });
  });

  it("si es la primera serie usa la ultima del entrenamiento anterior", () => {
    expect(prefillSource([], [{ reps: 12, weightKg: 55 }, { reps: 10, weightKg: 57.5 }])).toEqual({ reps: 10, weightKg: 57.5 });
  });

  it("sin historial devuelve null", () => {
    expect(prefillSource([], [])).toBeNull();
  });
});

describe("ordinales de serie", () => {
  it("formatea 1ra, 2da, 3ra, 4ta... y cae en Nª pasada la 10ma", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(formatSetOrdinal)).toEqual([
      "1ra", "2da", "3ra", "4ta", "5ta", "6ta", "7ma", "8va", "9na", "10ma",
    ]);
    expect(formatSetOrdinal(11)).toBe("11ª");
  });

  it("arma la linea de una serie", () => {
    expect(formatOrdinalSet(1, { reps: 10, weightKg: 50 })).toBe("1ra serie: 10 × 50 kg");
    expect(formatOrdinalSet(2, { reps: 9, weightKg: 62.5 })).toBe("2da serie: 9 × 62,5 kg");
  });
});

describe("sessionBlocks", () => {
  const plan: PlannedRoutine = {
    id: "r1",
    name: "Pierna",
    exercises: [
      { exerciseId: "sq", name: "Sentadilla", muscleGroup: "Cuadriceps", targetSets: 3, targetRepsMin: 8, targetRepsMax: 12 },
      { exerciseId: "pm", name: "Prensa", muscleGroup: "Cuadriceps", targetSets: 3, targetRepsMin: 10, targetRepsMax: 10 },
    ],
  };

  it("lista los planificados en orden, sin series, con valores iniciales del objetivo", () => {
    const blocks = sessionBlocks({ sets: [] }, plan, {});
    expect(blocks.map((b) => b.exerciseId)).toEqual(["sq", "pm"]);
    expect(blocks[0].initial).toEqual({ reps: 8, weightKg: 0 });
    expect(blocks[0].lastTime).toEqual([]);
    expect(blocks[0].muscleGroup).toBe("Cuadriceps");
    expect(blocks[0].target).toEqual({ sets: 3, repsMin: 8, repsMax: 12 });
  });

  it("precarga desde el entrenamiento anterior y luego desde la sesion actual", () => {
    const last = { sq: [{ reps: 10, weightKg: 80 }, { reps: 9, weightKg: 82.5 }] };
    expect(sessionBlocks({ sets: [] }, plan, last)[0].initial).toEqual({ reps: 9, weightKg: 82.5 });

    const current = [set({ exerciseId: "sq", position: 1, reps: 11, weightKg: 82.5 })];
    const block = sessionBlocks({ sets: current }, plan, last)[0];
    expect(block.initial).toEqual({ reps: 11, weightKg: 82.5 });
    expect(block.lastTime).toEqual(last.sq);
  });

  it("agrega al final los ejercicios libres por orden de su primera serie", () => {
    const sets = [
      set({ exerciseId: "z", position: 1, createdAt: "2026-12-09T11:00:00Z" }),
      set({ exerciseId: "y", position: 1, createdAt: "2026-12-09T10:00:00Z" }),
      set({ exerciseId: "sq", position: 1 }),
    ];
    expect(sessionBlocks({ sets }, plan, {}).map((b) => b.exerciseId)).toEqual(["sq", "pm", "y", "z"]);
  });

  it("sin rutina (sesion libre) solo muestra lo registrado", () => {
    expect(sessionBlocks({ sets: [] }, null, {})).toEqual([]);
  });

  it("emptyBlock usa la ultima vez o 10 reps a 0 kg", () => {
    expect(emptyBlock("a", "A", "Pecho", []).initial).toEqual({ reps: 10, weightKg: 0 });
    const block = emptyBlock("a", "A", "Espalda", [{ reps: 5, weightKg: 100 }, { reps: 4, weightKg: 100 }]);
    expect(block.initial).toEqual({ reps: 4, weightKg: 100 });
    expect(block.muscleGroup).toBe("Espalda");
  });

  it("un ejercicio libre toma el grupo muscular de sus series", () => {
    const sets = [set({ exerciseId: "y", position: 1, muscleGroup: "Core" })];
    expect(sessionBlocks({ sets }, null, {})[0].muscleGroup).toBe("Core");
  });
});
