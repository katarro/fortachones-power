"use client";

import { useActionState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { formatKg } from "../../domain/format";
import { setWeightStepAction } from "../actions";

/** Paso (kg) de los botones +/- del peso. Se guarda en el perfil. */
export function WeightStepForm({ weightStepKg }: { weightStepKg: number }) {
  const [state, formAction, pending] = useActionState(setWeightStepAction, initialActionState);
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <Input
        label="Paso del peso (kg)"
        name="weightStepKg"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={state.values?.weightStepKg ?? formatKg(weightStepKg)}
        hint="Cuánto suman o restan los botones + y − del peso."
        error={state.fieldErrors?.weightStepKg}
      />
      {state.status === "success" && (
        <p role="status" className="font-bold text-success">
          {state.message}
        </p>
      )}
      {state.status === "error" && !state.fieldErrors && (
        <p role="alert" className="font-bold text-danger">
          {state.message}
        </p>
      )}
      <Button type="submit" variant="secondary" loading={pending}>
        Guardar paso
      </Button>
    </form>
  );
}
