"use client";

import { useActionState, useState } from "react";
import { initialActionState } from "@/shared/lib/formState";
import { Button } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import { NumberStepper } from "@/shared/ui/NumberStepper";
import { formatDuration, splitSeconds } from "../../domain/format";
import { MAX_REST_SECONDS, MIN_REST_SECONDS } from "../../domain/restSeconds.schema";
import { setRestSecondsAction } from "../actions";

/** Duracion del descanso (minutos y segundos con +/-). Se guarda en el perfil. */
export function RestSecondsForm({ restSeconds }: { restSeconds: number }) {
  const [state, formAction, pending] = useActionState(setRestSecondsAction, initialActionState);
  const initial = splitSeconds(restSeconds);
  const [minutes, setMinutes] = useState(initial.minutes);
  const [seconds, setSeconds] = useState(initial.seconds);

  const total = minutes * 60 + seconds;
  const outOfRange = total < MIN_REST_SECONDS || total > MAX_REST_SECONDS;
  const localError = outOfRange ? "El descanso debe estar entre 5 s y 60 min." : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="minutes" value={minutes} />
      <input type="hidden" name="seconds" value={seconds} />
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
        <NumberStepper
          label="Minutos"
          value={minutes}
          onChange={setMinutes}
          min={0}
          max={60}
          step={1}
          inputMode="numeric"
          error={state.fieldErrors?.minutes}
        />
        <NumberStepper
          label="Segundos"
          value={seconds}
          onChange={setSeconds}
          min={0}
          max={59}
          step={5}
          inputMode="numeric"
          error={state.fieldErrors?.seconds}
        />
      </div>
      <p className="text-sm text-muted-fg">
        Descanso entre series: <strong className="text-fg">{outOfRange ? "—" : formatDuration(total)}</strong> (de 5 s a 60 min).
      </p>
      <FieldError>{localError ?? state.fieldErrors?.total}</FieldError>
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
      <Button type="submit" variant="secondary" loading={pending} disabled={outOfRange}>
        Guardar descanso
      </Button>
    </form>
  );
}
