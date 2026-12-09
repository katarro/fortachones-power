export const DEFAULT_AFTER_LOGIN = "/hoy";

/** Solo acepta rutas internas relativas (evita open redirect). */
export function sanitizeNext(next: string | null | undefined, fallback = DEFAULT_AFTER_LOGIN): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  return next;
}
