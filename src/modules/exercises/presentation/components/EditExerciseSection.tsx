import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth";
import { createClient } from "@/shared/lib/supabase/server";
import { getExercise } from "../../application/getExercise";
import { SupabaseExerciseRepository } from "../../infrastructure/SupabaseExerciseRepository";
import { ExerciseForm } from "./ExerciseForm";

/** Lee sesion y datos: renderizar dentro de <Suspense>. Inexistente o ajeno -> 404. */
export async function EditExerciseSection({ id }: { id: string }) {
  const user = await requireUser();
  const repo = new SupabaseExerciseRepository(await createClient());
  const result = await getExercise({ repo, userId: user.id }, id);
  if (!result.ok) notFound();
  return <ExerciseForm exercise={result.value} />;
}
