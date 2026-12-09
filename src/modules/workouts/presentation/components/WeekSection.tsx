import Link from "next/link";
import { formatDayLabel, formatRangeLabel } from "@/shared/lib/dates/santiago";
import { Badge } from "@/shared/ui/Badge";
import { buttonVariants } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { getWeek } from "../../application/getWeek";
import { createWeekDeps } from "../createWeekDeps";
import { DayCard } from "./DayCard";

const weekPath = (start: string) => `/semana?semana=${start}`;
const navClasses = buttonVariants({ variant: "secondary", fullWidth: true });

/** Lee sesion, reloj y datos: renderizar dentro de <Suspense>. `rawWeek` = valor crudo de ?semana. */
export async function WeekSection({ rawWeek }: { rawWeek?: unknown }) {
  const week = await getWeek(await createWeekDeps(), rawWeek);
  const today = week.days.find((d) => d.isToday)?.date ?? null;

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Cambiar de semana" className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Link href={weekPath(week.prevStart)} className={navClasses} rel="prev">
            ← Anterior
          </Link>
          <Link href={weekPath(week.nextStart)} className={navClasses} rel="next">
            Siguiente →
          </Link>
        </div>
        {!week.isCurrent && (
          <Link href="/semana" className={buttonVariants({ fullWidth: true })}>
            Esta semana
          </Link>
        )}
      </nav>

      <Card variant="stamped">
        <CardBody className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-3xl uppercase">{formatRangeLabel(week.start, week.end)}</h2>
            <Badge tone={week.isCurrent ? "accent" : "neutral"}>{week.isCurrent ? "Esta semana" : "Otra semana"}</Badge>
          </div>
          <p className="tabular-nums text-muted-fg">
            {week.totals.trainedDays} {week.totals.trainedDays === 1 ? "día" : "días"} entrenados · {week.totals.setCount} series ·
            Volumen {week.totals.volumeKg.toLocaleString("es-CL")} kg
          </p>
          {today && <p className="text-muted-fg">Hoy: {formatDayLabel(today)}</p>}
        </CardBody>
      </Card>

      <ol className="flex flex-col gap-4" aria-label="Días de la semana">
        {week.days.map((day) => (
          <li key={day.date}>
            <DayCard day={day} />
          </li>
        ))}
      </ol>
    </div>
  );
}
