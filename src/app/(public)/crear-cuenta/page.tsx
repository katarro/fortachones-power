import type { Metadata } from "next";
import { AuthCard, SignUpForm } from "@/modules/auth";

export const metadata: Metadata = { title: "Crear cuenta | Fortachones Power" };

export default function CrearCuentaPage() {
  return (
    <AuthCard title="Crear cuenta" description="Registra tus rutinas y tu progreso.">
      <SignUpForm />
    </AuthCard>
  );
}
