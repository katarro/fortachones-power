import { addDays, formatRangeLabel } from "@/shared/lib/dates/santiago";
import { Card, CardBody } from "@/shared/ui/Card";
import { Chart } from "@/shared/ui/Chart";
import type { WeeklyPoint } from "../../domain/WeeklyPoint";
import { shortWeekLabel } from "../weekLabel";

/** Dos graficos de una sola serie (un eje cada uno; nunca doble eje). Las semanas sin datos son huecos. */
export function ProgressCharts({ points }: { points: WeeklyPoint[] }) {
  const data = points.map((p) => ({
    week: shortWeekLabel(p.weekStart),
    maxWeight: p.maxWeightKg,
    volume: p.volumeKg,
  }));
  const span = formatRangeLabel(points[0].weekStart, addDays(points[points.length - 1].weekStart, 6));

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardBody className="flex flex-col gap-3">
          <h3 className="font-display text-2xl uppercase">Peso máximo por semana</h3>
          <Chart
            data={data}
            xKey="week"
            height={260}
            label={`Gráfico de línea del peso máximo semanal en kilos, ${span}. Los mismos datos están en la tabla de abajo.`}
            series={[{ key: "maxWeight", label: "Peso máximo", kind: "line", token: "chart-1", unit: "kg" }]}
          />
        </CardBody>
      </Card>
      <Card>
        <CardBody className="flex flex-col gap-3">
          <h3 className="font-display text-2xl uppercase">Volumen por semana</h3>
          <Chart
            data={data}
            xKey="week"
            height={260}
            label={`Gráfico de barras del volumen semanal (peso por repeticiones) en kilos, ${span}. Los mismos datos están en la tabla de abajo.`}
            series={[{ key: "volume", label: "Volumen", kind: "bar", token: "chart-2", unit: "kg" }]}
          />
        </CardBody>
      </Card>
    </div>
  );
}
