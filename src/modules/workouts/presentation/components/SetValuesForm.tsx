"use client";

import { useActionState, useEffect, useRef } from "react";
import { initialActionState, type ActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import { NumberStepper } from "@/shared/ui/NumberStepper";
import type { SetValues } from "../../domain/WorkoutSession";
import { useSetDraft } from "../hooks/useSetDraft";

interface SetValuesFormProps {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Campos ocultos (sessionId, exerciseId, setId...). */
  fields: Record<string, string>;
  initial: SetValues;
  /** Paso de los botones +/- del peso (profiles.weight_step_kg). */
  weightStepKg: number;
  submitLabel: string;
  onDone?: () => void;
  onCancel?: () => void;
}

/** Formulario de reps + peso con steppers, teclado numerico. Sirve para series y dropsets. */
export function SetValuesForm({
  action,
  fields,
  initial,
  weightStepKg,
  submitLabel,
  onDone,
  onCancel,
}: SetValuesFormProps) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const draft = useSetDraft(initial);

  // Avisa una sola vez por resultado exitoso.
  const handled = useRef<ActionState | null>(null);
  useEffect(() => {
    if (state.status === "success" && handled.current !== state) {
      handled.current = state;
      onDone?.();
    }
  }, [state, onDone]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <input type="hidden" name="reps" value={draft.reps} />
      <input type="hidden" name="weightKg" value={draft.weightKg} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <NumberStepper
          label="Repeticiones"
          value={draft.reps}
          onChange={draft.setReps}
          step={1}
          min={1}
          max={999}
          inputMode="numeric"
        />
        <NumberStepper
          label="Peso"
          unit="kg"
          value={draft.weightKg}
          onChange={draft.setWeightKg}
          step={weightStepKg}
          min={0}
          max={999.99}
          inputMode="decimal"
        />
      </div>

      <FieldError>{state.status === "error" ? state.message : undefined}</FieldError>
      <div className="flex flex-col gap-3">
        <Button type="submit" size="lg" fullWidth loading={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" fullWidth onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
