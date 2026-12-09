/** Segundos -> { minutes, seconds }. */
export function splitSeconds(total: number): { minutes: number; seconds: number } {
  const t = Math.max(0, Math.round(total));
  return { minutes: Math.floor(t / 60), seconds: t % 60 };
}

/** Reloj m:ss de una cuenta regresiva (redondea hacia arriba: 0:00 solo al terminar). */
export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const { minutes, seconds } = splitSeconds(totalSeconds);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Texto legible: "3 min", "1 min 30 s", "45 s". */
export function formatDuration(totalSeconds: number): string {
  const { minutes, seconds } = splitSeconds(totalSeconds);
  if (minutes === 0) return `${seconds} s`;
  if (seconds === 0) return `${minutes} min`;
  return `${minutes} min ${seconds} s`;
}
