import { z } from "zod";
import { MUSCLE_GROUPS } from "./MuscleGroup";

/** Entero obligatorio dentro de [min, max]; acepta texto del formulario. */
const intField = (requiredMsg: string, invalidMsg: string, min: number, max: number) =>
  z
    .string({ error: requiredMsg })
    .trim()
    .min(1, requiredMsg)
    .regex(/^\d+$/, invalidMsg)
    .transform(Number)
    .pipe(
      z
        .number({ error: invalidMsg })
        .min(min, `Debe ser al menos ${min}.`)
        .max(max, `No puede superar ${max}.`),
    );

export const exerciseSchema = z
  .object({
    name: z
      .string({ error: "Ingresa el nombre del ejercicio." })
      .trim()
      .min(1, "Ingresa el nombre del ejercicio.")
      .max(80, "El nombre no puede superar los 80 caracteres."),
    muscleGroup: z.enum(MUSCLE_GROUPS, { error: "Elige un grupo muscular." }),
    targetSets: intField("Ingresa las series.", "Las series deben ser un número entero.", 1, 20),
    targetRepsMin: intField("Ingresa las repeticiones mínimas.", "Las repeticiones deben ser un número entero.", 1, 100),
    targetRepsMax: intField("Ingresa las repeticiones máximas.", "Las repeticiones deben ser un número entero.", 1, 100),
  })
  .refine((d) => d.targetRepsMax >= d.targetRepsMin, {
    path: ["targetRepsMax"],
    error: "El máximo no puede ser menor que el mínimo.",
  });

export type ExerciseInput = z.infer<typeof exerciseSchema>;

export const exerciseIdSchema = z.uuid();
