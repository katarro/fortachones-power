import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/shared/ui/Skeleton";
import { SessionSection } from "@/modules/workouts";
import { buttonVariants } from "@/shared/ui/Button";

export const metadata: Metadata = { title: "Entrenamiento | Fortachones Power" };

export default function SesionPage({ params }: PageProps<"/hoy/sesion/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Entrenamiento</h1>
      <Suspense fallback={<ListSkeleton />}>
        <SessionWithParams params={params} />
      </Suspense>
      <Link href="/hoy" className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
        Volver a Hoy
      </Link>
    </div>
  );
}

async function SessionWithParams({ params }: { params: PageProps<"/hoy/sesion/[id]">["params"] }) {
  const { id } = await params;
  return <SessionSection id={id} />;
}
