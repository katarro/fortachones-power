import { z } from "zod";

export const MIN_REST_SECONDS = 5;
export const MAX_REST_SECONDS = 3600;
export const DEFAULT_REST_SECONDS = 180;

const TOTAL_MESSAGE = "El descanso debe estar entre 5 s y 60 min.";

/** Entero escrito por el usuario (vacio/NaN rechazados). */
const whole = (message: string) =>
  z.preprocess(
    (v) => {
      if (typeof v === "number") return v;
      if (typeof v !== "string" || v.trim() === "") return Number.NaN;
      return Number(v.trim());
    },
    z.number({ error: message }).refine(Number.isFinite, message),
  );

/** Duracion total en segundos (mismo CHECK que profiles.rest_seconds). */
export const restSecondsSchema = whole(TOTAL_MESSAGE).pipe(
  z.number().int(TOTAL_MESSAGE).min(MIN_REST_SECONDS, TOTAL_MESSAGE).max(MAX_REST_SECONDS, TOTAL_MESSAGE),
);

/** Formulario de ajustes: minutos + segundos -> total en segundos. */
export const restInputSchema = z
  .object({
    minutes: whole("Ingresa los minutos.").pipe(
      z.number().int("Los minutos deben ser un número entero.").min(0, "Los minutos no pueden ser negativos.").max(60, "Máximo 60 minutos."),
    ),
    seconds: whole("Ingresa los segundos.").pipe(
      z.number().int("Los segundos deben ser un número entero.").min(0, "Los segundos no pueden ser negativos.").max(59, "Los segundos van de 0 a 59."),
    ),
  })
  .transform((v, ctx) => {
    const total = v.minutes * 60 + v.seconds;
    if (total < MIN_REST_SECONDS || total > MAX_REST_SECONDS) {
      ctx.addIssue({ code: "custom", message: TOTAL_MESSAGE, path: ["total"] });
      return z.NEVER;
    }
    return total;
  });

export const idSchema = z.uuid();

/** Inicio de un cronometro: duracion + sesion opcional ("" o null = sin sesion). */
export const startTimerSchema = z.object({
  durationSeconds: restSecondsSchema,
  sessionId: z.union([z.literal("").transform(() => null), z.null(), z.uuid()]),
});
