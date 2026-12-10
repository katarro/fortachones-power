import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/shared/ui/Skeleton";
import { EditRoutineSection } from "@/modules/routines";
import { buttonVariants } from "@/shared/ui/Button";

export const metadata: Metadata = { title: "Editar rutina | Fortachones Power" };

export default function EditarRutinaPage({ params }: PageProps<"/rutinas/[id]/editar">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Editar rutina</h1>
      <Suspense fallback={<FormSkeleton />}>
        <EditWithParams params={params} />
      </Suspense>
      <Link href="/rutinas" className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
        Volver a rutinas
      </Link>
    </div>
  );
}

async function EditWithParams({ params }: { params: PageProps<"/rutinas/[id]/editar">["params"] }) {
  const { id } = await params;
  return <EditRoutineSection id={id} />;
}
