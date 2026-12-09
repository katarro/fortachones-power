import { muscleGroupLabel, type MuscleGroup } from "@/modules/exercises";
import { Badge } from "@/shared/ui/Badge";
import { Card, CardBody } from "@/shared/ui/Card";
import type { RoutineExercise } from "../../domain/Routine";
import { moveExerciseAction, removeExerciseAction } from "../actions";
import { RoutineActionButton } from "./RoutineActionButton";

const repsLabel = (e: RoutineExercise) =>
  e.targetRepsMin === e.targetRepsMax ? `${e.targetRepsMin}` : `${e.targetRepsMin}-${e.targetRepsMax}`;

/** Ejercicios de la rutina en orden, con subir/bajar/quitar. Los archivados se marcan: no se planifican. */
export function RoutineExerciseList({ routineId, exercises }: { routineId: string; exercises: RoutineExercise[] }) {
  if (exercises.length === 0) {
    return (
      <Card variant="flat">
        <CardBody>
          <p className="text-muted-fg">Esta rutina aún no tiene ejercicios. Agrega el primero abajo.</p>
        </CardBody>
      </Card>
    );
  }

  return (
    <ol className="flex flex-col gap-4">
      {exercises.map((exercise, index) => {
        const fields = { routineId, exerciseId: exercise.exerciseId };
        return (
          <li key={exercise.exerciseId}>
            <Card variant={exercise.archived ? "flat" : "default"}>
              <CardBody className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-2xl uppercase">
                    <span className="tabular-nums text-muted-fg">{index + 1}. </span>
                    {exercise.name}
                  </h3>
                  <Badge tone={exercise.archived ? "neutral" : "accent"}>
                    {muscleGroupLabel(exercise.muscleGroup as MuscleGroup)}
                  </Badge>
                </div>
                {exercise.archived ? (
                  <p className="text-sm font-bold text-muted-fg">
                    Archivado: no aparece en tu planificación. Quítalo de la rutina o restáuralo en Ejercicios.
                  </p>
                ) : (
                  <p className="tabular-nums text-muted-fg">
                    {exercise.targetSets} series × {repsLabel(exercise)} reps
                  </p>
                )}
                <div className="flex flex-wrap items-start gap-3">
                  <RoutineActionButton
                    action={moveExerciseAction}
                    fields={{ ...fields, direction: "up" }}
                    label="Subir"
                    ariaLabel={`Subir ${exercise.name}`}
                    disabled={index === 0}
                  />
                  <RoutineActionButton
                    action={moveExerciseAction}
                    fields={{ ...fields, direction: "down" }}
                    label="Bajar"
                    ariaLabel={`Bajar ${exercise.name}`}
                    disabled={index === exercises.length - 1}
                  />
                  <RoutineActionButton
                    action={removeExerciseAction}
                    fields={fields}
                    label="Quitar"
                    ariaLabel={`Quitar ${exercise.name} de la rutina`}
                  />
                </div>
              </CardBody>
            </Card>
          </li>
        );
      })}
    </ol>
  );
}
