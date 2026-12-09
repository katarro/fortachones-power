"use client";

import { useId, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { FieldError } from "./FieldError";

export interface NumberStepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  /** "decimal" para pesos, "numeric" para repeticiones. */
  inputMode?: "decimal" | "numeric";
  error?: string;
  disabled?: boolean;
  className?: string;
}

function decimalsOf(n: number) {
  const s = String(n);
  const i = s.indexOf(".");
  return i === -1 ? 0 : s.length - i - 1;
}

const fmt = (n: number) => String(n).replace(".", ",");

function clamp(v: number, min?: number, max?: number) {
  let r = v;
  if (min !== undefined) r = Math.max(min, r);
  if (max !== undefined) r = Math.min(max, r);
  return r;
}

const stepButton =
  "press inline-flex size-12 shrink-0 select-none items-center justify-center border-[3px] border-border bg-surface font-display text-3xl leading-none text-fg disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none";

export function NumberStepper({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
  unit,
  inputMode = "decimal",
  error,
  disabled,
  className,
}: NumberStepperProps) {
  const id = useId();
  // Mientras se escribe se conserva el texto tal cual (p. ej. "62,"); al salir se normaliza.
  const [draft, setDraft] = useState<string | null>(null);
  const precision = Math.max(decimalsOf(step), decimalsOf(value));

  const commit = (next: number) =>
    onChange(Number(clamp(next, min, max).toFixed(precision)));

  const display = draft ?? fmt(value);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-display text-sm uppercase tracking-wider">
        {label}
        {unit && <span className="ml-1 text-muted-fg">({unit})</span>}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Restar ${fmt(step)} a ${label}`}
          className={stepButton}
          disabled={disabled || (min !== undefined && value <= min)}
          onClick={() => commit(value - step)}
        >
          −
        </button>
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          value={display}
          onChange={(e) => {
            setDraft(e.target.value);
            const parsed = Number(e.target.value.replace(",", "."));
            if (e.target.value.trim() !== "" && Number.isFinite(parsed)) {
              onChange(clamp(parsed, min, max));
            }
          }}
          onBlur={() => setDraft(null)}
          className={cn(
            "min-h-12 w-full min-w-0 border-[3px] bg-surface px-2 text-center font-display text-2xl text-fg disabled:opacity-50",
            error ? "border-danger" : "border-border",
          )}
        />
        <button
          type="button"
          aria-label={`Sumar ${fmt(step)} a ${label}`}
          className={stepButton}
          disabled={disabled || (max !== undefined && value >= max)}
          onClick={() => commit(value + step)}
        >
          +
        </button>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}
