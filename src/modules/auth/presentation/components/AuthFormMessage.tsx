import { FieldError } from "@/shared/ui/FieldError";
import type { ActionState } from "@/shared/lib/formState";

/** Mensaje a nivel de formulario: error (rojo) o confirmacion (bloque sellado). */
export function AuthFormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  if (state.status === "success") {
    return (
      <p role="status" className="border-[3px] border-border bg-accent p-3 font-bold text-accent-fg">
        {state.message}
      </p>
    );
  }
  return <FieldError>{state.message}</FieldError>;
}
