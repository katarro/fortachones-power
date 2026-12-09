import { err, ok, type Result } from "@/shared/lib/result";
import { sessionBlocks, type ExerciseBlock } from "../domain/sessionBlocks";
import { sessionVolume } from "../domain/volume";
import { idSchema } from "../domain/workout.schema";
import { workoutError, type WorkoutError } from "../domain/workoutErrors";
import type { CatalogExercise, SetValues, WorkoutSession } from "../domain/WorkoutSession";
import type { WorkoutDeps } from "./deps";

export interface SessionView {
  session: WorkoutSession;
  blocks: ExerciseBlock[];
  /** Ejercicios activos que aun no estan en la sesion (para agregarlos). */
  addable: (CatalogExercise & { lastTime: SetValues[] })[];
  weightStepKg: number;
  volumeKg: number;
}

/** Un id mal formado o ajeno es indistinguible de uno inexistente (not_found). */
export async function getSessionView(deps: WorkoutDeps, id: string): Promise<Result<SessionView, WorkoutError>> {
  if (!idSchema.safeParse(id).success) return err(workoutError("not_found"));
  const session = await deps.repo.findSession(id);
  if (!session) return err(workoutError("not_found"));

  // La rutina puede haberse archivado: entonces se muestra solo lo registrado.
  const [plan, catalog, weightStepKg] = await Promise.all([
    session.routineId ? deps.plan.findActive(session.routineId) : Promise.resolve(null),
    deps.catalog.listActive(),
    deps.weightStep.get(),
  ]);

  const exerciseIds = new Set<string>([
    ...(plan?.exercises.map((e) => e.exerciseId) ?? []),
    ...session.sets.map((s) => s.exerciseId),
    ...catalog.map((e) => e.id),
  ]);
  const lastSets = await deps.repo.lastSets([...exerciseIds], session.id);

  const blocks = sessionBlocks(session, plan, lastSets);
  const inSession = new Set(blocks.map((b) => b.exerciseId));
  return ok({
    session,
    blocks,
    addable: catalog.filter((e) => !inSession.has(e.id)).map((e) => ({ ...e, lastTime: lastSets[e.id] ?? [] })),
    weightStepKg,
    volumeKg: sessionVolume(session.sets),
  });
}
