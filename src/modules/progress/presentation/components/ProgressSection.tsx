import Link from "next/link";
import { notFound } from "next/navigation";
import { addDays, formatRangeLabel } from "@/shared/lib/dates/santiago";
import { buttonVariants } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { getProgress } from "../../application/getProgress";
import { RANGE_OPTIONS } from "../../domain/progress.schema";
import { createProgressDeps } from "../createProgressDeps";
import { ProgressCharts } from "./ProgressCharts";
import { ProgressFilters } from "./ProgressFilters";
import { ProgressTable } from "./ProgressTable";

const kg = (n: number) => `${n.toLocaleString("es-CL", { maximumFractionDigits: 2 })} kg`;

/** Lee sesion, reloj y datos: renderizar dentro de <Suspense>. Valores crudos de ?ejercicio y ?semanas. */
export async function ProgressSection({ rawExercise, rawRange }: { rawExercise?: unknown; rawRange?: unknown }) {
  const view = await getProgress(await createProgressDeps(), { rawExercise, rawRange });
  if (view.kind === "not_found") notFound();

  if (view.kind === "no_exercises") {
    return (
      <Card variant="stamped">
        <CardBody className="flex flex-col gap-4">
          <p className="font-display text-2xl uppercase">Aún no hay nada que medir</p>
          <p className="text-muted-fg">Crea un ejercicio y registra tu primer entrenamiento para ver tu progreso semanal.</p>
          <Link href="/ejercicios/nuevo" className={buttonVariants({ fullWidth: true })}>
            Crear ejercicio
          </Link>
        </CardBody>
      </Card>
    );
  }

  const { exercises, selected, range, points, hasData } = view;
  const last = points[points.length - 1].weekStart;
  const rangeLabel = formatRangeLabel(points[0].weekStart, addDays(last, 6));
  const withData = points.filter((p) => p.maxWeightKg !== null);
  const best = withData.reduce<number | null>((m, p) => (m === null || p.maxWeightKg! > m ? p.maxWeightKg : m), null);
  const total = withData.reduce((sum, p) => sum + (p.volumeKg ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <ProgressFilters exercises={exercises} selectedId={selected.id} range={range} options={RANGE_OPTIONS} />

      <Card variant="stamped">
        <CardBody className="flex flex-col gap-2">
          <h2 className="font-display text-3xl uppercase">{selected.name}</h2>
          <p className="text-muted-fg">
            Últimas {range} semanas · {rangeLabel}
            {selected.archived && " · Ejercicio archivado"}
          </p>
          {hasData && best !== null && (
            <p className="tabular-nums">
              Mejor peso: {kg(best)} · Volumen total: {kg(total)} · Semanas con registros: {withData.length} de {range}
            </p>
          )}
          <Link
            href={`/ejercicios/${selected.id}`}
            className={buttonVariants({ variant: "secondary", className: "self-start" })}
            aria-label={`Ver detalle de ${selected.name}`}
          >
            Ver detalle
          </Link>
        </CardBody>
      </Card>

      {hasData ? (
        <>
          <ProgressCharts points={points} />
          <ProgressTable points={points} />
        </>
      ) : (
        <Card>
          <CardBody className="flex flex-col gap-2">
            <p className="font-display text-2xl uppercase">Sin registros</p>
            <p className="text-muted-fg">
              No hay series de {selected.name} en las últimas {range} semanas. Prueba con un rango mayor o registra un
              entrenamiento en Hoy.
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
