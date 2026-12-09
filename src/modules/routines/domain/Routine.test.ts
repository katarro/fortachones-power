import { describe, expect, it } from "vitest";
import { moveInOrder, plannedExercises, type Routine, type RoutineExercise } from "./Routine";
import { formatWeekdays } from "./Weekday";

const ex = (id: string, archived = false): RoutineExercise => ({
  exerciseId: id,
  position: 1,
  name: id,
  muscleGroup: "Pecho",
  targetSets: 3,
  targetRepsMin: 8,
  targetRepsMax: 12,
  archived,
});

describe("plannedExercises", () => {
  it("oculta los ejercicios archivados y conserva el orden", () => {
    const routine: Pick<Routine, "exercises"> = { exercises: [ex("a"), ex("b", true), ex("c")] };
    expect(plannedExercises(routine).map((e) => e.exerciseId)).toEqual(["a", "c"]);
  });
});

describe("moveInOrder", () => {
  it("sube y baja una posición", () => {
    expect(moveInOrder(["a", "b", "c"], "b", "up")).toEqual(["b", "a", "c"]);
    expect(moveInOrder(["a", "b", "c"], "b", "down")).toEqual(["a", "c", "b"]);
  });

  it("en los bordes devuelve el mismo orden", () => {
    expect(moveInOrder(["a", "b"], "a", "up")).toEqual(["a", "b"]);
    expect(moveInOrder(["a", "b"], "b", "down")).toEqual(["a", "b"]);
  });

  it("devuelve null si el id no está y no muta la entrada", () => {
    const ids = ["a", "b"];
    expect(moveInOrder(ids, "z", "up")).toBeNull();
    moveInOrder(ids, "a", "down");
    expect(ids).toEqual(["a", "b"]);
  });
});

describe("formatWeekdays", () => {
  it("formatea 0, algunos y todos los días", () => {
    expect(formatWeekdays([])).toBe("Sin días asignados");
    expect(formatWeekdays([5, 1, 3])).toBe("Lun, Mié, Vie");
    expect(formatWeekdays([1, 2, 3, 4, 5, 6, 7])).toBe("Todos los días");
  });
});
