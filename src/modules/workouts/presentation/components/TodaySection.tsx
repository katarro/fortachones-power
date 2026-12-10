import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/shared/ui/Skeleton";
import { PushPermissionCard } from "@/modules/push";
import { RestSecondsSettings } from "@/modules/rest-timer";
import { formatDayLabel } from "@/shared/lib/dates/santiago";
import { Badge } from "@/shared/ui/Badge";
import { buttonVariants } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { getToday } from "../../application/getToday";
import { formatTarget } from "../../domain/format";
import { getSessionPath } from "../../domain/paths";
import type { SessionSummary } from "../../domain/WorkoutSession";
import { createWorkoutDeps } from "../createDeps";
import { StartSessionButton } from "./StartSessionButton";
import { WeightStepForm } from "./WeightStepForm";

const openSessionOf = (sessions: SessionSummary[], routineId: string | null) =>
  sessions.find((s) => s.finishedAt === null && s.routineId === routineId);

const resumeClasses = buttonVariants({ size: "lg", fullWidth: true });

/** Lee sesion, reloj y datos: renderizar dentro de <Suspense>. */
export async function TodaySection() {
  const today = await getToday(await createWorkoutDeps());
  const freeOpen = openSessionOf(today.sessions, null);

  return (
    <div className="flex flex-col gap-8">
      <p className="font-display text-2xl uppercase text-muted-fg">{formatDayLabel(today.date)}</p>

      <section aria-labelledby="planificado" className="flex flex-col gap-4">
        <h2 id="planificado" className="text-4xl">
          Te toca
        </h2>
        {today.planned.length === 0 ? (
          <Card variant="flat">
            <CardBody className="flex flex-col gap-3">
              <p className="text-muted-fg">Hoy no tienes una rutina asignada. Puedes asignar una o entrenar libre.</p>
              <Link href="/rutinas" className={buttonVariants({ variant: "secondary", fullWidth: true })}>
                Mis rutinas
              </Link>
            </CardBody>
          </Card>
        ) : (
          <ul className="flex flex-col gap-4">
            {today.planned.map((routine) => {
              const open = openSessionOf(today.sessions, routine.id);
              return (
                <li key={routine.id}>
                  <Card>
                    <CardBody className="flex flex-col gap-4">
                      <h3 className="font-display text-2xl uppercase">{routine.name}</h3>
                      {routine.exercises.length === 0 ? (
                        <p className="text-muted-fg">Esta rutina no tiene ejercicios activos.</p>
                      ) : (
                        <ul className="flex flex-col gap-1">
                          {routine.exercises.map((ex) => (
                            <li key={ex.exerciseId} className="flex justify-between gap-3">
                              <span>{ex.name}</span>
                              <span className="tabular-nums text-muted-fg">
                                {formatTarget({ sets: ex.targetSets, repsMin: ex.targetRepsMin, repsMax: ex.targetRepsMax })}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {open ? (
                        <Link href={getSessionPath(open.id)} className={resumeClasses}>
                          Continuar {routine.name}
                        </Link>
                      ) : (
                        <StartSessionButton routineId={routine.id} label={`Iniciar ${routine.name}`} />
                      )}
                    </CardBody>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}

        {freeOpen ? (
          <Link href={getSessionPath(freeOpen.id)} className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
            Continuar sesión libre
          </Link>
        ) : (
          <StartSessionButton routineId="" label="Sesión libre" variant="secondary" />
        )}
      </section>

      {today.sessions.length > 0 && (
        <section aria-labelledby="sesiones-hoy" className="flex flex-col gap-4">
          <h2 id="sesiones-hoy" className="text-4xl">
            Sesiones de hoy
          </h2>
          <ul className="flex flex-col gap-3">
            {today.sessions.map((s) => (
              <li key={s.id}>
                <Link href={getSessionPath(s.id)} className="block">
                  <Card variant="flat">
                    <CardBody className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-col">
                        <span className="font-display text-xl uppercase">{s.routineName ?? "Sesión libre"}</span>
                        <span className="tabular-nums text-muted-fg">{s.setCount} series</span>
                      </div>
                      <Badge tone={s.finishedAt ? "neutral" : "accent"}>{s.finishedAt ? "Terminada" : "En curso"}</Badge>
                    </CardBody>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="ajustes" className="flex flex-col gap-4">
        <h2 id="ajustes" className="text-4xl">
          Ajustes
        </h2>
        <Card variant="flat">
          <CardBody>
            <WeightStepForm weightStepKg={today.weightStepKg} />
          </CardBody>
        </Card>
        <Card variant="flat">
          <CardBody className="flex flex-col gap-3">
            <h3 className="font-display text-xl uppercase">Tiempo de descanso</h3>
            <Suspense fallback={<ListSkeleton rows={2} />}>
              <RestSecondsSettings />
            </Suspense>
          </CardBody>
        </Card>
        <PushPermissionCard />
      </section>
    </div>
  );
}
