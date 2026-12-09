import { weekRange } from "@/shared/lib/dates/santiago";
import { buildWeek } from "../domain/buildWeek";
import { resolveWeekStart } from "../domain/week.schema";
import type { WeekPlanSource, WeekSessionSource } from "../domain/WeekRepository";
import type { WeekView } from "../domain/WeekView";

/** Puertos y contexto de la vista semanal. `today` = fecha de Santiago ya calculada en el servidor. */
export interface WeekDeps {
  plan: WeekPlanSource;
  sessions: WeekSessionSource;
  userId: string;
  today: string;
}

/** Semana pedida (?semana) o la actual: una consulta de lo planificado y una de lo realizado, en paralelo. */
export async function getWeek(deps: WeekDeps, rawWeek?: unknown): Promise<WeekView> {
  const weekStart = resolveWeekStart(rawWeek, deps.today);
  const { start, end } = weekRange(weekStart);
  const [scheduled, sessions] = await Promise.all([
    deps.plan.listScheduled(),
    deps.sessions.listSessionsBetween(start, end),
  ]);
  return buildWeek({ weekStart: start, today: deps.today, scheduled, sessions });
}
