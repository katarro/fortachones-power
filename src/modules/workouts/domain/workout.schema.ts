import { z } from "zod";

/** Numero escrito por el usuario: acepta coma decimal ("62,5") y rechaza vacio/NaN. */
const decimal = (message: string) =>
  z.preprocess(
    (v) => {
      if (typeof v === "number") return v;
      if (typeof v !== "string" || v.trim() === "") return Number.NaN;
      return Number(v.trim().replace(",", "."));
    },
    z.number({ error: message }).refine(Number.isFinite, message),
  );

/** Reps: entero 1-999 (igual que el CHECK de la BD). */
export const repsSchema = decimal("Ingresa las repeticiones.").pipe(
  z
    .number()
    .int("Las repeticiones deben ser un número entero.")
    .min(1, "Las repeticiones deben ser al menos 1.")
    .max(999, "Las repeticiones no pueden superar 999."),
);

/** Peso en kg: 0-999,99 con hasta 2 decimales (numeric(6,2)). */
export const weightSchema = decimal("Ingresa el peso en kg.").pipe(
  z
    .number()
    .min(0, "El peso no puede ser negativo.")
    .max(999.99, "El peso no puede superar 999,99 kg.")
    .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, "Usa como máximo 2 decimales."),
);

export const setValuesSchema = z.object({ reps: repsSchema, weightKg: weightSchema });
export type SetValuesInput = z.infer<typeof setValuesSchema>;

export const idSchema = z.uuid();

/** Fecha de calendario real YYYY-MM-DD. */
export const isoDateSchema = z
  .string({ error: "Ingresa una fecha válida." })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresa una fecha válida.")
  .refine((s) => {
    const [y, m, d] = s.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }, "Ingresa una fecha válida.");

export const sessionEditSchema = z.object({
  performedOn: isoDateSchema,
  notes: z
    .string()
    .trim()
    .max(500, "Las notas no pueden superar los 500 caracteres.")
    .transform((s) => (s === "" ? null : s)),
});
export type SessionEditInput = z.infer<typeof sessionEditSchema>;

/** routineId vacio = sesion libre. */
export const startSessionSchema = z.object({
  routineId: z.union([z.literal("").transform(() => null), z.uuid()]),
});

/** Paso +/- del peso: >0 y hasta 99,99 (numeric(4,2)), con hasta 2 decimales. */
export const weightStepSchema = decimal("Ingresa el paso en kg.").pipe(
  z
    .number()
    .gt(0, "El paso debe ser mayor que 0.")
    .max(99.99, "El paso no puede superar 99,99 kg.")
    .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, "Usa como máximo 2 decimales."),
);
