import type { ZodError } from "zod";

/** Estado devuelto por las Server Actions de formularios (useActionState). */
export type ActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Valores no sensibles para repoblar el formulario tras un error. */
  values?: Record<string, string>;
};

export const initialActionState: ActionState = { status: "idle" };

/** Primer mensaje de error por campo. */
export function toFieldErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** Lee campos de texto de un FormData (ignora archivos). */
export function readFormFields(formData: FormData, keys: readonly string[]) {
  const out: Record<string, string> = {};
  for (const key of keys) {
    const v = formData.get(key);
    out[key] = typeof v === "string" ? v : "";
  }
  return out;
}
