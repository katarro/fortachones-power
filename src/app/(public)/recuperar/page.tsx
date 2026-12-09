import type { Metadata } from "next";
import { AuthCard, RequestResetForm } from "@/modules/auth";

export const metadata: Metadata = { title: "Recuperar contraseña | Fortachones Power" };

export default function RecuperarPage() {
  return (
    <AuthCard title="Recuperar contraseña" description="Te enviaremos un enlace a tu correo.">
      <RequestResetForm />
    </AuthCard>
  );
}
