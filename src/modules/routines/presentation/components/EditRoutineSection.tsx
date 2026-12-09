import { notFound } from "next/navigation";
import { getRoutine } from "../../application/getRoutine";
import { listAddableExercises } from "../../application/listAddableExercises";
import { createRoutineDeps } from "../createDeps";
import { AddExerciseForm } from "./AddExerciseForm";
import { RoutineExerciseList } from "./RoutineExerciseList";
import { RoutineForm } from "./RoutineForm";

/** Lee sesion y datos: renderizar dentro de <Suspense>. Inexistente o ajena -> 404. */
export async function EditRoutineSection({ id }: { id: string }) {
  const deps = await createRoutineDeps();

  const routine = await getRoutine(deps, id);
  if (!routine.ok) notFound();
  const addable = await listAddableExercises(deps, id);
  if (!addable.ok) notFound();

  return (
    <div className="flex flex-col gap-8">
      <RoutineForm routine={routine.value} />
      <section aria-labelledby="ejercicios-rutina" className="flex flex-col gap-4">
        <h2 id="ejercicios-rutina" className="text-4xl">
          Ejercicios
        </h2>
        <RoutineExerciseList routineId={routine.value.id} exercises={routine.value.exercises} />
        <AddExerciseForm
          routineId={routine.value.id}
          options={addable.value.map((e) => ({ value: e.id, label: e.name }))}
        />
      </section>
    </div>
  );
}
