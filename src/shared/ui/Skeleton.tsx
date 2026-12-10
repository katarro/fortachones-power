import type { HTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

/** Bloque gris pulsante; respeta prefers-reduced-motion. */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("border-[3px] border-border bg-surface-2 motion-safe:animate-pulse", className)} {...props} />;
}

/** Fallback para listas de tarjetas (ejercicios, rutinas, semana, progreso). */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando" className="flex flex-col gap-4">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-20 w-full" />
      ))}
    </div>
  );
}

/** Fallback para formularios y vistas de detalle. */
export function FormSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando" className="flex flex-col gap-5">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-12 w-full" />
        </div>
      ))}
      <Skeleton className="h-14 w-full" />
    </div>
  );
}
