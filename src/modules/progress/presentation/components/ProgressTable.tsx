import type { WeeklyPoint } from "../../domain/WeeklyPoint";
import { fullWeekLabel } from "../weekLabel";

const fmt = (n: number | null, unit: string) =>
  n === null ? "Sin registros" : `${n.toLocaleString("es-CL", { maximumFractionDigits: 2 })} ${unit}`;

/** Alternativa accesible a los graficos: los mismos datos en una tabla. */
export function ProgressTable({ points }: { points: WeeklyPoint[] }) {
  return (
    <details className="border-[3px] border-border bg-surface">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-display uppercase tracking-wider">
        Ver datos en tabla
      </summary>
      <div className="overflow-x-auto border-t-[3px] border-border">
        <table className="w-full text-left tabular-nums">
          <caption className="sr-only">Peso máximo y volumen por semana</caption>
          <thead>
            <tr className="border-b-[3px] border-border font-display text-sm uppercase">
              <th scope="col" className="px-3 py-2">Semana</th>
              <th scope="col" className="px-3 py-2">Peso máx.</th>
              <th scope="col" className="px-3 py-2">Volumen</th>
            </tr>
          </thead>
          <tbody>
            {[...points].reverse().map((p) => (
              <tr key={p.weekStart} className="not-last:border-b-2 not-last:border-border">
                <th scope="row" className="px-3 py-2 font-normal">{fullWeekLabel(p.weekStart)}</th>
                <td className="px-3 py-2">{fmt(p.maxWeightKg, "kg")}</td>
                <td className="px-3 py-2">{fmt(p.volumeKg, "kg")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
