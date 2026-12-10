import type { ExerciseRecord, HistoryEntry, HistorySession, Lift, SessionPeak } from "./ExerciseDetail";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Volumen de una sesion: reps x kg de cada serie principal mas el de sus dropsets. */
export function sessionVolumeKg(session: Pick<HistorySession, "sets">): number {
  const total = session.sets.reduce(
    (acc, s) => acc + s.reps * s.weightKg + s.drops.reduce((d, x) => d + x.reps * x.weightKg, 0),
    0,
  );
  return round2(total);
}

export const toEntry = (session: HistorySession): HistoryEntry => ({ ...session, volumeKg: sessionVolumeKg(session) });

/** Mejor levantamiento: mayor peso; a igual peso, mas reps. Sin 1RM estimado. */
export const isBetterLift = (a: Lift, b: Lift): boolean =>
  a.weightKg > b.weightKg || (a.weightKg === b.weightKg && a.reps > b.reps);

/** Orden cronologico: fecha y, el mismo dia, hora de inicio. */
const chronological = (a: { performedOn: string; startedAt: string }, b: { performedOn: string; startedAt: string }) =>
  a.performedOn.localeCompare(b.performedOn) || a.startedAt.localeCompare(b.startedAt);

/**
 * Record = mayor peso con desempate por reps, contando series principales y dropsets (los picos ya los incluyen).
 * Si el mismo peso x reps se logro varias veces, la fecha es la primera en que se logro.
 */
export function computeRecord(peaks: readonly SessionPeak[]): ExerciseRecord | null {
  let best: SessionPeak | null = null;
  for (const p of peaks) {
    if (best === null || isBetterLift(p, best) || (!isBetterLift(best, p) && chronological(p, best) < 0)) best = p;
  }
  return best && { weightKg: best.weightKg, reps: best.reps, performedOn: best.performedOn };
}

/** Ultima marca: la sesion mas reciente en que se hizo el ejercicio (o null si nunca). */
export function lastMark<T extends HistorySession>(sessions: readonly T[]): T | null {
  return sessions.reduce<T | null>((latest, s) => (latest === null || chronological(s, latest) > 0 ? s : latest), null);
}
