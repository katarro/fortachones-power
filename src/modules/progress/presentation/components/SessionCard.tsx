import { Card, CardBody } from "@/shared/ui/Card";
import type { HistoryEntry } from "../../domain/ExerciseDetail";
import { liftText, longDateText, weightText } from "../detailFormat";

/** Una sesion del ejercicio: fecha, series (reps × kg), dropsets y volumen. */
export function SessionCard({ session, heading: Heading = "h3" }: { session: HistoryEntry; heading?: "h2" | "h3" }) {
  return (
    <Card variant="flat">
      <CardBody className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Heading className="font-display text-xl uppercase">{longDateText(session.performedOn)}</Heading>
          <p className="tabular-nums text-muted-fg">Volumen: {weightText(session.volumeKg)}</p>
        </div>
        <ol className="flex flex-col gap-2">
          {session.sets.map((set) => (
            <li key={set.position} className="flex flex-col gap-1 tabular-nums">
              <p>
                <span className="font-display uppercase text-muted-fg">Serie {set.position}</span>{" "}
                <span className="font-bold">{liftText(set)}</span>
              </p>
              {set.drops.length > 0 && (
                <ul className="flex flex-col gap-1 border-l-[3px] border-border pl-3">
                  {set.drops.map((drop) => (
                    <li key={drop.position}>
                      <span className="font-display uppercase text-muted-fg">Dropset {drop.position}</span>{" "}
                      <span className="font-bold">{liftText(drop)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </CardBody>
    </Card>
  );
}
