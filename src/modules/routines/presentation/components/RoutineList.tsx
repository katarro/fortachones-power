import Link from "next/link";
import { Badge } from "@/shared/ui/Badge";
import { buttonVariants } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { plannedExercises, type Routine } from "../../domain/Routine";
import { formatWeekdays } from "../../domain/Weekday";
import { archiveRoutineAction, deleteRoutineAction, restoreRoutineAction } from "../actions";
import { RoutineActionButton } from "./RoutineActionButton";

export function RoutineList({ routines, archived }: { routines: Routine[]; archived: boolean }) {
  if (routines.length === 0) {
    return (
      <Card variant="flat">
        <CardBody>
          <p className="text-muted-fg">
            {archived ? "No tienes rutinas archivadas." : "Aún no tienes rutinas. Crea la primera."}
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {routines.map((routine) => {
        const count = plannedExercises(routine).length;
        const fields = { id: routine.id };
        return (
          <li key={routine.id}>
            <Card>
              <CardBody className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl uppercase">{routine.name}</h2>
                  <Badge tone={archived ? "neutral" : "accent"}>
                    {count} {count === 1 ? "ejercicio" : "ejercicios"}
                  </Badge>
                </div>
                <p className="text-muted-fg">{formatWeekdays(routine.weekdays)}</p>
                <div className="flex flex-wrap items-start gap-3">
                  <Link
                    href={`/rutinas/${routine.id}/editar`}
                    className={buttonVariants({ variant: "secondary" })}
                    aria-label={`Editar ${routine.name}`}
                  >
                    Editar
                  </Link>
                  <RoutineActionButton
                    action={archived ? restoreRoutineAction : archiveRoutineAction}
                    fields={fields}
                    label={archived ? "Restaurar" : "Archivar"}
                    ariaLabel={`${archived ? "Restaurar" : "Archivar"} ${routine.name}`}
                  />
                  {/* Borrar solo desde archivadas: el paso previo de archivar evita borrados accidentales. */}
                  {archived && (
                    <RoutineActionButton
                      action={deleteRoutineAction}
                      fields={fields}
                      label="Eliminar"
                      ariaLabel={`Eliminar ${routine.name} definitivamente`}
                      variant="danger"
                    />
                  )}
                </div>
              </CardBody>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
