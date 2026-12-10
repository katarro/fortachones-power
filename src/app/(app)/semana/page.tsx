import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@/shared/ui/Skeleton";
import { WeekSection } from "@/modules/workouts";

export const metadata: Metadata = { title: "Semana | Fortachones Power" };

export default function SemanaPage({ searchParams }: PageProps<"/semana">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Semana</h1>
      {/* Sesion, reloj y searchParams son de runtime: dentro de Suspense (Cache Components). */}
      <Suspense fallback={<ListSkeleton />}>
        <WeekWithParams searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WeekWithParams({ searchParams }: { searchParams: PageProps<"/semana">["searchParams"] }) {
  const params = await searchParams;
  return <WeekSection rawWeek={params.semana} />;
}
