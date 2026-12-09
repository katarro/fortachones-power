import { Button } from "@/shared/ui/Button";
import { Select } from "@/shared/ui/Select";
import type { ProgressExercise } from "../../domain/WeeklyPoint";

interface Props {
  exercises: ProgressExercise[];
  selectedId: string;
  range: number;
  options: readonly number[];
}

/** Formulario GET nativo: funciona sin JS y deja el estado en la URL. Server Component. */
export function ProgressFilters({ exercises, selectedId, range, options }: Props) {
  return (
    <form method="get" action="/progreso" className="flex flex-col gap-3" aria-label="Filtros de progreso">
      <Select
        label="Ejercicio"
        name="ejercicio"
        defaultValue={selectedId}
        options={exercises.map((e) => ({ value: e.id, label: e.archived ? `${e.name} (archivado)` : e.name }))}
      />
      <Select
        label="Rango"
        name="semanas"
        defaultValue={String(range)}
        options={options.map((n) => ({ value: String(n), label: `Últimas ${n} semanas` }))}
      />
      <Button type="submit" fullWidth>
        Ver progreso
      </Button>
    </form>
  );
}
