import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton } from "@/shared/ui/Skeleton";
import { EditExerciseSection } from "@/modules/exercises";

export const metadata: Metadata = { title: "Editar ejercicio | Fortachones Power" };

export default function EditarEjercicioPage({ params }: PageProps<"/ejercicios/[id]/editar">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Editar ejercicio</h1>
      <Suspense fallback={<FormSkeleton />}>
        <EditWithParams params={params} />
      </Suspense>
    </div>
  );
}

async function EditWithParams({ params }: { params: PageProps<"/ejercicios/[id]/editar">["params"] }) {
  const { id } = await params;
  return <EditExerciseSection id={id} />;
}
