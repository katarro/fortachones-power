import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import { listRoutines } from "../../application/listRoutines";
import type { RoutineStatus } from "../../domain/Routine";
import { createRoutineDeps } from "../createDeps";
import { RoutineList } from "./RoutineList";

const TABS: { status: RoutineStatus; label: string; href: string }[] = [
  { status: "active", label: "Activas", href: "/rutinas" },
  { status: "archived", label: "Archivadas", href: "/rutinas?estado=archivadas" },
];

/** Lee sesion y datos: renderizar dentro de <Suspense>. */
export async function RoutineListSection({ status }: { status: RoutineStatus }) {
  const routines = await listRoutines(await createRoutineDeps(), status);

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filtro de rutinas" className="grid grid-cols-2 border-[3px] border-border">
        {TABS.map((tab) => (
          <Link
            key={tab.status}
            href={tab.href}
            aria-current={tab.status === status ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center justify-center font-display uppercase tracking-wider not-last:border-r-[3px] not-last:border-border",
              tab.status === status ? "bg-accent text-accent-fg" : "bg-surface text-fg",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <RoutineList routines={routines} archived={status === "archived"} />
    </div>
  );
}
