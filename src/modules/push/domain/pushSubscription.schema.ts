import { z } from "zod";

/** Lo que entrega PushSubscription.toJSON() del navegador. */
export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string({ error: "Suscripción no válida." })
    .max(2048, "Suscripción no válida.")
    .refine((v) => v.startsWith("https://"), "Suscripción no válida."),
  keys: z.object({
    p256dh: z.string().min(1, "Suscripción no válida.").max(256, "Suscripción no válida."),
    auth: z.string().min(1, "Suscripción no válida.").max(128, "Suscripción no válida."),
  }),
});
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export const endpointSchema = pushSubscriptionSchema.shape.endpoint;
