"use client";

import { Button } from "@/shared/ui/Button";

export default function EjerciciosError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-5xl">Ups</h1>
      <p role="alert" className="font-bold text-danger">
        No pudimos cargar tus ejercicios. Inténtalo de nuevo.
      </p>
      <Button onClick={() => retry()}>Reintentar</Button>
    </div>
  );
}
