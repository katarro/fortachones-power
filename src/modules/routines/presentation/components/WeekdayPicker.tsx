import { cn } from "@/shared/lib/cn";
import { WEEKDAYS } from "../../domain/Weekday";

/** Casillas L-D (cada una >=44px). Sin JS propio: los valores viajan como varios campos "weekdays". */
export function WeekdayPicker({ selected, error }: { selected: readonly number[]; error?: string }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 font-display text-sm uppercase tracking-wider">Días de la semana</legend>
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((day) => (
          <label key={day.value} className="relative block">
            <input
              type="checkbox"
              name="weekdays"
              value={day.value}
              defaultChecked={selected.includes(day.value)}
              aria-label={day.label}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "flex min-h-12 cursor-pointer select-none items-center justify-center border-[3px] border-border bg-surface font-display text-sm uppercase",
                "peer-checked:bg-accent peer-checked:text-accent-fg peer-focus-visible:outline-[3px] peer-focus-visible:outline-focus",
              )}
            >
              {day.short.charAt(0)}
            </span>
          </label>
        ))}
      </div>
      <p className="text-sm text-muted-fg">Opcional. Puedes asignar la rutina a varios días o a ninguno.</p>
      {error && (
        <p role="alert" className="text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
