import Link from "next/link";
import { notFound } from "next/navigation";
import { ExerciseStatusButton, muscleGroupLabel, type MuscleGroup } from "@/modules/exercises";
import { cn } from "@/shared/lib/cn";
import { muscleGroupTextClass } from "@/shared/theme/muscleGroupColor";
import { Badge } from "@/shared/ui/Badge";
import { buttonVariants } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { getExerciseDetail } from "../../application/getExerciseDetail";
import { createExerciseDetailDeps } from "../createExerciseDetailDeps";
import { longDateText, weightText } from "../detailFormat";
import { ExerciseHistory } from "./ExerciseHistory";
import { ExerciseTrendChart } from "./ExerciseTrendChart";
import { SessionCard } from "./SessionCard";

/** Lee sesión y datos: renderizar dentro de <Suspense>. Id mal formado, inexistente o ajeno -> 404. */
export async function ExerciseDetailSection({ id }: { id: string }) {
  const view = await getExerciseDetail(await createExerciseDetailDeps(), id);
  if (view.kind === "not_found") notFound();

  const { exercise, record, lastMark, trend, history } = view;
  const reps =
    exercise.targetRepsMin === exercise.targetRepsMax
      ? `${exercise.targetRepsMin}`
      : `${exercise.targetRepsMin}-${exercise.targetRepsMax}`;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/ejercicios" className="inline-flex min-h-11 items-center font-display uppercase tracking-wider underline">
        ← Ejercicios
      </Link>

      <Card variant="stamped">
        <CardBody className="flex flex-col gap-3">
          <h1 className="break-words text-4xl">{exercise.name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <p className={cn("font-display text-xl uppercase", muscleGroupTextClass(exercise.muscleGroup))}>
              {muscleGroupLabel(exercise.muscleGroup as MuscleGroup)}
            </p>
            {exercise.archived && <Badge>Archivado</Badge>}
          </div>
          <p className="tabular-nums text-muted-fg">
            Objetivo: {exercise.targetSets} series × {reps} reps
          </p>
          <div className="flex flex-wrap items-start gap-3">
            <Link
              href={`/ejercicios/${exercise.id}/editar`}
              className={buttonVariants({ variant: "secondary" })}
              aria-label={`Editar ${exercise.name}`}
            >
              Editar
            </Link>
            <ExerciseStatusButton id={exercise.id} archived={exercise.archived} name={exercise.name} />
          </div>
        </CardBody>
      </Card>

      {record === null || lastMark === null ? (
        <Card>
          <CardBody className="flex flex-col gap-4">
            <p className="font-display text-2xl uppercase">Aún sin registros</p>
            <p className="text-muted-fg">
              Todavía no has hecho {exercise.name}. Cuando registres series en una sesión aparecerán aquí tu récord,
              tu última marca y el historial.
            </p>
            {!exercise.archived && (
              <Link href="/hoy" className={buttonVariants({ fullWidth: true })}>
                Ir a Hoy
              </Link>
            )}
          </CardBody>
        </Card>
      ) : (
        <>
          <Card variant="stamped">
            <CardBody className="flex flex-col gap-1">
              <h2 className="font-display text-2xl uppercase">Récord</h2>
              <p className="font-display text-4xl tabular-nums">
                {weightText(record.weightKg)} × {record.reps}
              </p>
              <p className="text-muted-fg">
                Mayor peso; a igual peso, más repeticiones. Incluye dropsets. Logrado el {longDateText(record.performedOn)}.
              </p>
            </CardBody>
          </Card>

          <section aria-labelledby="ultima-marca" className="flex flex-col gap-3">
            <h2 id="ultima-marca" className="font-display text-2xl uppercase">
              Última marca
            </h2>
            <SessionCard session={lastMark} heading="h3" />
          </section>

          {trend.length >= 2 && <ExerciseTrendChart peaks={trend} />}

          <section aria-labelledby="historial" className="flex flex-col gap-3">
            <h2 id="historial" className="font-display text-2xl uppercase">
              Historial
            </h2>
            <ExerciseHistory exerciseId={exercise.id} initial={history} />
          </section>
        </>
      )}
    </div>
  );
}
