import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListSkeleton } from "@/shared/ui/Skeleton";
import { PushPermissionCard } from "@/modules/push";
import { RestTimerSection } from "@/modules/rest-timer";
import { formatDayLabel } from "@/shared/lib/dates/santiago";
import { Badge } from "@/shared/ui/Badge";
import { Card, CardBody } from "@/shared/ui/Card";
import { getSessionView } from "../../application/getSessionView";
import { createWorkoutDeps } from "../createDeps";
import { HiddenWhenFocused, SessionFocusProvider } from "./SessionFocus";
import { SessionLogger } from "./SessionLogger";
import { SessionSettings } from "./SessionSettings";

/** Lee sesion y datos: renderizar dentro de <Suspense>. Inexistente o ajena -> 404. */
export async function SessionSection({ id }: { id: string }) {
  const deps = await createWorkoutDeps();
  const result = await getSessionView(deps, id);
  if (!result.ok) notFound();
  const { session, blocks, addable, weightStepKg, volumeKg } = result.value;

  return (
    <SessionFocusProvider>
      <div className="flex flex-col gap-8">
        <HiddenWhenFocused>
          <Card variant="stamped">
            <CardBody className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-3xl uppercase">{session.routineName ?? "Sesión libre"}</h2>
                <Badge tone={session.finishedAt ? "neutral" : "accent"}>{session.finishedAt ? "Terminada" : "En curso"}</Badge>
              </div>
              <p className="text-muted-fg">{formatDayLabel(session.performedOn)}</p>
              <p className="tabular-nums text-muted-fg">
                {session.sets.length} series · Volumen {volumeKg.toLocaleString("es-CL")} kg
              </p>
              {session.notes && <p>{session.notes}</p>}
            </CardBody>
          </Card>
        </HiddenWhenFocused>

        <section aria-labelledby="descanso" className="flex flex-col gap-4">
          <h2 id="descanso" className="sr-only">
            Cronómetro de descanso
          </h2>
          <Suspense fallback={<ListSkeleton rows={2} />}>
            <RestTimerSection sessionId={session.id} />
          </Suspense>
          <PushPermissionCard hideWhenActive />
        </section>

        <SessionLogger sessionId={session.id} blocks={blocks} addable={addable} weightStepKg={weightStepKg} />

        <HiddenWhenFocused>
          <section aria-labelledby="ajustes-sesion" className="flex flex-col gap-4">
            <h2 id="ajustes-sesion" className="text-4xl">
              Sesión
            </h2>
            <SessionSettings
              sessionId={session.id}
              performedOn={session.performedOn}
              notes={session.notes}
              finished={session.finishedAt !== null}
              today={deps.today}
            />
          </section>
        </HiddenWhenFocused>
      </div>
    </SessionFocusProvider>
  );
}
