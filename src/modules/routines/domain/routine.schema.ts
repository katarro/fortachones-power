import { z } from "zod";

export const routineSchema = z.object({
  name: z
    .string({ error: "Ingresa el nombre de la rutina." })
    .trim()
    .min(1, "Ingresa el nombre de la rutina.")
    .max(60, "El nombre no puede superar los 60 caracteres."),
  // Checkboxes: llegan como lista de "1".."7". Se normaliza (sin repetidos, ordenado). Vacio = sin dias.
  weekdays: z
    .array(z.string().regex(/^[1-7]$/, "Elige días válidos de la semana."), { error: "Elige días válidos de la semana." })
    .transform((list) => [...new Set(list.map(Number))].sort((a, b) => a - b)),
});

export type RoutineInput = z.infer<typeof routineSchema>;

export const routineIdSchema = z.uuid();
export const exerciseIdSchema = z.uuid();
export const moveDirectionSchema = z.enum(["up", "down"]);
