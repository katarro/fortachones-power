import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FormSkeleton } from "@/shared/ui/Skeleton";
import { AuthCard, getSessionUser, UpdatePasswordForm } from "@/modules/auth";

export const metadata: Metadata = { title: "Nueva contraseña | Fortachones Power" };

export default function NuevaClavePage() {
  return (
    <AuthCard title="Nueva contraseña" description="Elige una contraseña nueva para tu cuenta.">
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <RecoveryForm />
      </Suspense>
    </AuthCard>
  );
}

// Solo se llega con la sesión temporal que crea el enlace de recuperación.
async function RecoveryForm() {
  const user = await getSessionUser();
  if (!user) redirect("/recuperar");
  return <UpdatePasswordForm />;
}
