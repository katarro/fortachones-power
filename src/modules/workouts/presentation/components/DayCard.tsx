import Link from "next/link";
import { formatDayLabel } from "@/shared/lib/dates/santiago";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/Badge";
import { buttonVariants } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { formatTarget } from "../../domain/format";
import { getSessionPath } from "../../domain/paths";
import type { DayStatus, DayView } from "../../domain/WeekView";
import { StartSessionButton } from "./StartSessionButton";

const STATUS: Record<DayStatus, { label: string; tone: "neutral" | "accent" | "success" | "danger" }> = {
  rest: { label: "Descanso", tone: "neutral" },
  pending: { label: "Pendiente", tone: "accent" },
  partial: { label: "Parcial", tone: "danger" },
  done: { label: "Hecho", tone: "success" },
  free: { label: "Libre", tone: "neutral" },
};

const linkClasses = buttonVariants({ variant: "secondary", fullWidth: true });

/** Un dia de la semana: lo planificado frente a lo realizado. Server Component (solo enlaces y el boton de iniciar). */
export function DayCard({ day }: { day: DayView }) {
  const status = STATUS[day.status];
  const hasContent = day.planned.length > 0 || day.sessions.length > 0;
  const headingId = `dia-${day.date}`;
  const openSessionOf = (routineId: string) => day.sessions.find((s) => s.routineId === routineId && s.finishedAt === null);

  return (
    <Card
      variant={day.isToday ? "stamped" : "flat"}
      aria-labelledby={headingId}
      aria-current={day.isToday ? "date" : undefined}
      className={cn(day.isToday && "border-accent")}
    >
      <CardBody className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id={headingId} className="font-display text-2xl uppercase">
            {formatDayLabel(day.date)}
          </h3>
          <div className="flex items-center gap-2">
            {day.isToday && <Badge tone="accent">Hoy</Badge>}
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
        </div>

        {!hasContent && <p className="text-muted-fg">Día de descanso. Sin rutina asignada ni entrenamientos.</p>}

        {day.planned.length > 0 && (
          <section aria-label={`Planificado el ${formatDayLabel(day.date)}`} className="flex flex-col gap-3">
            <h4 className="font-display text-sm uppercase tracking-widest text-muted-fg">Planificado</h4>
            {day.planned.map((routine) => {
              const open = openSessionOf(routine.id);
              return (
                <div key={routine.id} className="flex flex-col gap-2">
                  <p className="font-display text-xl uppercase">{routine.name}</p>
                  {routine.exercises.length === 0 ? (
                    <p className="text-muted-fg">Sin ejercicios activos.</p>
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
                  {day.isToday &&
                    (open ? (
                      <Link href={getSessionPath(open.id)} className={buttonVariants({ fullWidth: true })}>
                        Continuar {routine.name}
                      </Link>
                    ) : (
                      <StartSessionButton routineId={routine.id} label={`Iniciar ${routine.name}`} />
                    ))}
                </div>
              );
            })}
          </section>
        )}

        {day.sessions.length > 0 && (
          <section aria-label={`Realizado el ${formatDayLabel(day.date)}`} className="flex flex-col gap-3">
            <h4 className="font-display text-sm uppercase tracking-widest text-muted-fg">Realizado</h4>
            <p className="tabular-nums text-muted-fg">
              {day.totals.exerciseCount} {day.totals.exerciseCount === 1 ? "ejercicio" : "ejercicios"} · {day.totals.setCount} series ·
              Volumen {day.totals.volumeKg.toLocaleString("es-CL")} kg
            </p>
            {day.exercises.length > 0 && (
              <ul className="flex flex-col gap-1">
                {day.exercises.map((ex) => (
                  <li key={ex.exerciseId} className="flex justify-between gap-3">
                    <span>
                      {ex.name}
                      {!ex.planned && day.planned.length > 0 && <span className="text-muted-fg"> (extra)</span>}
                    </span>
                    <span className="tabular-nums text-muted-fg">
                      {ex.setCount} {ex.setCount === 1 ? "serie" : "series"} · {ex.volumeKg.toLocaleString("es-CL")} kg
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <ul className="flex flex-col gap-2">
              {day.sessions.map((s) => (
                <li key={s.id}>
                  <Link href={getSessionPath(s.id)} className={linkClasses}>
                    {s.routineName ?? "Sesión libre"} · {s.setCount} {s.setCount === 1 ? "serie" : "series"}
                    {s.finishedAt === null ? " · En curso" : ""}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {day.isToday && day.planned.length === 0 && (
          <Link href="/hoy" className={linkClasses}>
            Ir a Hoy
          </Link>
        )}
      </CardBody>
    </Card>
  );
}
