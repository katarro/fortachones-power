import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton } from "@/shared/ui/Skeleton";
import { AuthCard, SignInForm } from "@/modules/auth";
import { sanitizeNext } from "@/modules/auth/domain/redirect";
import { FieldError } from "@/shared/ui/FieldError";

export const metadata: Metadata = { title: "Entrar | Fortachones Power" };

export default function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <AuthCard title="Entrar" description="Retoma tu entrenamiento.">
      {/* searchParams se lee en runtime: va dentro de Suspense (Cache Components). */}
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <SignInWithParams searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function SignInWithParams({ searchParams }: { searchParams: PageProps<"/entrar">["searchParams"] }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? sanitizeNext(params.next) : undefined;
  const linkError = params.error === "enlace";
  return (
    <div className="flex flex-col gap-4">
      {linkError && <FieldError>El enlace expiró o no es válido. Solicita uno nuevo o entra con tu contraseña.</FieldError>}
      <SignInForm next={next} />
    </div>
  );
}
