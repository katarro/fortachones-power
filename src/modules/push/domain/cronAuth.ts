import { timingSafeEqual } from "node:crypto";

/** Comprueba "Authorization: Bearer <secreto>" en tiempo constante. */
export function isAuthorizedCron(header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const match = /^Bearer (.+)$/.exec(header);
  if (!match) return false;
  const given = Buffer.from(match[1]);
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
