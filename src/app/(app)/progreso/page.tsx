import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@/shared/ui/Skeleton";
import { ProgressSection } from "@/modules/progress";

export const metadata: Metadata = { title: "Progreso | Fortachones Power" };

export default function ProgresoPage({ searchParams }: PageProps<"/progreso">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Progreso</h1>
      {/* Sesion, reloj y searchParams son de runtime: dentro de Suspense (Cache Components). */}
      <Suspense fallback={<ListSkeleton />}>
        <ProgressWithParams searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProgressWithParams({ searchParams }: { searchParams: PageProps<"/progreso">["searchParams"] }) {
  const params = await searchParams;
  return <ProgressSection rawExercise={params.ejercicio} rawRange={params.semanas} />;
}
