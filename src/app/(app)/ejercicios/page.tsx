import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/shared/ui/Skeleton";
import { ExerciseListSection } from "@/modules/exercises";
import { buttonVariants } from "@/shared/ui/Button";

export const metadata: Metadata = { title: "Ejercicios | Fortachones Power" };

export default function EjerciciosPage({ searchParams }: PageProps<"/ejercicios">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Ejercicios</h1>
      <Link href="/ejercicios/nuevo" className={buttonVariants({ size: "lg", fullWidth: true })}>
        Nuevo ejercicio
      </Link>
      <Link href="/rutinas" className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
        Mis rutinas
      </Link>
      {/* Sesion y searchParams son de runtime: dentro de Suspense (Cache Components). */}
      <Suspense fallback={<ListSkeleton />}>
        <ListWithFilter searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ListWithFilter({ searchParams }: { searchParams: PageProps<"/ejercicios">["searchParams"] }) {
  const params = await searchParams;
  return <ExerciseListSection status={params.estado === "archivados" ? "archived" : "active"} />;
}
