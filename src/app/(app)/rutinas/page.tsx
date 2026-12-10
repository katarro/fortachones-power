import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/shared/ui/Skeleton";
import { RoutineListSection } from "@/modules/routines";
import { buttonVariants } from "@/shared/ui/Button";

export const metadata: Metadata = { title: "Rutinas | Fortachones Power" };

export default function RutinasPage({ searchParams }: PageProps<"/rutinas">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Rutinas</h1>
      <Link href="/rutinas/nueva" className={buttonVariants({ size: "lg", fullWidth: true })}>
        Nueva rutina
      </Link>
      {/* Sesion y searchParams son de runtime: dentro de Suspense (Cache Components). */}
      <Suspense fallback={<ListSkeleton />}>
        <ListWithFilter searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ListWithFilter({ searchParams }: { searchParams: PageProps<"/rutinas">["searchParams"] }) {
  const params = await searchParams;
  return <RoutineListSection status={params.estado === "archivadas" ? "archived" : "active"} />;
}
