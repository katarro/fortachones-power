import Link from "next/link";
import { Badge } from "@/shared/ui/Badge";
import { buttonVariants } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import type { Exercise } from "../../domain/Exercise";
import { muscleGroupLabel } from "../../domain/MuscleGroup";
import { ExerciseStatusButton } from "./ExerciseStatusButton";

const repsLabel = (e: Exercise) =>
  e.targetRepsMin === e.targetRepsMax ? `${e.targetRepsMin}` : `${e.targetRepsMin}-${e.targetRepsMax}`;

export function ExerciseList({ exercises, archived }: { exercises: Exercise[]; archived: boolean }) {
  if (exercises.length === 0) {
    return (
      <Card variant="flat">
        <CardBody>
          <p className="text-muted-fg">
            {archived ? "No tienes ejercicios archivados." : "Aún no tienes ejercicios. Crea el primero."}
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {exercises.map((exercise) => (
        <li key={exercise.id}>
          <Card>
            <CardBody className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl uppercase">
                  <Link href={`/ejercicios/${exercise.id}`} className="underline-offset-4 hover:underline">
                    {exercise.name}
                  </Link>
                </h2>
                <Badge tone={archived ? "neutral" : "accent"}>{muscleGroupLabel(exercise.muscleGroup)}</Badge>
              </div>
              <p className="tabular-nums text-muted-fg">
                {exercise.targetSets} series × {repsLabel(exercise)} reps
              </p>
              <div className="flex flex-wrap items-start gap-3">
                <Link
                  href={`/ejercicios/${exercise.id}`}
                  className={buttonVariants({ variant: "secondary" })}
                  aria-label={`Ver detalle de ${exercise.name}`}
                >
                  Detalle
                </Link>
                <Link
                  href={`/ejercicios/${exercise.id}/editar`}
                  className={buttonVariants({ variant: "secondary" })}
                  aria-label={`Editar ${exercise.name}`}
                >
                  Editar
                </Link>
                <ExerciseStatusButton id={exercise.id} archived={archived} name={exercise.name} />
              </div>
            </CardBody>
          </Card>
        </li>
      ))}
    </ul>
  );
}
