import { z } from "zod";

/**
 * Variables SOLO de servidor para el aviso push. Nunca llevan prefijo NEXT_PUBLIC ni se importan desde el cliente.
 * Se validan al usarlas (no al importar) para no romper build ni tests.
 */
const pushServerEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ error: "NEXT_PUBLIC_SUPABASE_URL debe ser una URL valida" }),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(40, "Falta NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
  VAPID_PRIVATE_KEY: z.string().min(20, "Falta VAPID_PRIVATE_KEY"),
  VAPID_SUBJECT: z
    .string()
    .regex(/^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/, "VAPID_SUBJECT debe ser mailto:correo@dominio o una URL https"),
  CRON_SECRET: z.string().min(16, "CRON_SECRET debe tener al menos 16 caracteres"),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "Falta SUPABASE_SERVICE_ROLE_KEY"),
});

export type PushServerEnv = z.infer<typeof pushServerEnvSchema>;

export function getPushServerEnv(): PushServerEnv {
  const parsed = pushServerEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT,
    CRON_SECRET: process.env.CRON_SECRET,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => i.message).join("; ");
    throw new Error(`Variables de entorno del aviso push invalidas (ver .env.example): ${detail}`);
  }
  return parsed.data;
}
