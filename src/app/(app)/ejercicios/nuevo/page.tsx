import type { Metadata } from "next";
import { ExerciseForm } from "@/modules/exercises";

export const metadata: Metadata = { title: "Nuevo ejercicio | Fortachones Power" };

// La sesion se exige en la Server Action y en proxy.ts; la pagina es estatica.
export default function NuevoEjercicioPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Nuevo ejercicio</h1>
      <ExerciseForm />
    </div>
  );
}
