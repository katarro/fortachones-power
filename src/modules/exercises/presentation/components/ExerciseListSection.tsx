import Link from "next/link";
import { requireUser } from "@/modules/auth";
import { cn } from "@/shared/lib/cn";
import { createClient } from "@/shared/lib/supabase/server";
import { listExercises } from "../../application/listExercises";
import type { ExerciseStatus } from "../../domain/Exercise";
import { SupabaseExerciseRepository } from "../../infrastructure/SupabaseExerciseRepository";
import { ExerciseList } from "./ExerciseList";

const TABS: { status: ExerciseStatus; label: string; href: string }[] = [
  { status: "active", label: "Activos", href: "/ejercicios" },
  { status: "archived", label: "Archivados", href: "/ejercicios?estado=archivados" },
];

/** Lee sesion y datos: renderizar dentro de <Suspense>. */
export async function ExerciseListSection({ status }: { status: ExerciseStatus }) {
  const user = await requireUser();
  const repo = new SupabaseExerciseRepository(await createClient());
  const exercises = await listExercises({ repo, userId: user.id }, status);

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filtro de ejercicios" className="grid grid-cols-2 border-[3px] border-border">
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
      <ExerciseList exercises={exercises} archived={status === "archived"} />
    </div>
  );
}
