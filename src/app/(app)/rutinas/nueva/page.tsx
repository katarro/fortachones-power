import type { Metadata } from "next";
import { RoutineForm } from "@/modules/routines";

export const metadata: Metadata = { title: "Nueva rutina | Fortachones Power" };

// La sesion se exige en la Server Action y en proxy.ts; la pagina es estatica.
export default function NuevaRutinaPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Nueva rutina</h1>
      <RoutineForm />
    </div>
  );
}
