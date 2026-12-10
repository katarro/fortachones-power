import { Card, CardBody } from "@/shared/ui/Card";
import { Chart } from "@/shared/ui/Chart";
import type { SessionPeak } from "../../domain/ExerciseDetail";
import { shortDateLabel } from "../weekLabel";

/** Peso máximo por sesión (una serie, un eje). Los mismos datos están en el historial de abajo. */
export function ExerciseTrendChart({ peaks }: { peaks: SessionPeak[] }) {
  const data = peaks.map((p) => ({ session: shortDateLabel(p.performedOn), maxWeight: p.weightKg }));
  return (
    <Card>
      <CardBody className="flex flex-col gap-3">
        <h2 className="font-display text-2xl uppercase">Peso máximo por sesión</h2>
        <Chart
          data={data}
          xKey="session"
          height={220}
          label={`Gráfico de línea del peso máximo por sesión en kilos, últimas ${peaks.length} sesiones. Los mismos datos están en el historial de abajo.`}
          series={[{ key: "maxWeight", label: "Peso máximo", kind: "line", token: "chart-1", unit: "kg" }]}
        />
      </CardBody>
    </Card>
  );
}
