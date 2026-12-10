import type { Metadata } from "next";
import { Suspense } from "react";
import { ExerciseDetailSection } from "@/modules/progress";

export const metadata: Metadata = { title: "Detalle de ejercicio | Fortachones Power" };

export default function EjercicioDetallePage({ params }: PageProps<"/ejercicios/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      {/* Sesión y params son de runtime: dentro de Suspense (Cache Components). */}
      <Suspense fallback={<p aria-busy="true">Cargando…</p>}>
        <DetailWithParams params={params} />
      </Suspense>
    </div>
  );
}

async function DetailWithParams({ params }: { params: PageProps<"/ejercicios/[id]">["params"] }) {
  const { id } = await params;
  return <ExerciseDetailSection id={id} />;
}
