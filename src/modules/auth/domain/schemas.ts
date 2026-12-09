import { z } from "zod";

const email = z
  .string({ error: "Ingresa tu correo." })
  .trim()
  .toLowerCase()
  .min(1, "Ingresa tu correo.")
  .pipe(z.email({ error: "Ingresa un correo válido." }));

const newPassword = z
  .string({ error: "Ingresa una contraseña." })
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(72, "La contraseña no puede superar los 72 caracteres.");

const confirmPassword = z.string({ error: "Repite la contraseña." }).min(1, "Repite la contraseña.");

const passwordsMatch = (data: { password: string; confirmPassword: string }) =>
  data.password === data.confirmPassword;
const mismatch = { path: ["confirmPassword"], error: "Las contraseñas no coinciden." };

export const signUpSchema = z
  .object({
    displayName: z
      .string({ error: "Ingresa tu nombre." })
      .trim()
      .min(1, "Ingresa tu nombre.")
      .max(60, "El nombre no puede superar los 60 caracteres."),
    email,
    password: newPassword,
    confirmPassword,
  })
  .refine(passwordsMatch, mismatch);

export const signInSchema = z.object({
  email,
  password: z.string({ error: "Ingresa tu contraseña." }).min(1, "Ingresa tu contraseña."),
});

export const requestResetSchema = z.object({ email });

export const updatePasswordSchema = z
  .object({ password: newPassword, confirmPassword })
  .refine(passwordsMatch, mismatch);

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type RequestResetInput = z.infer<typeof requestResetSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
