"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface SessionFocusValue {
  /** Ejercicio en modo enfoque, o null si se ve toda la sesion. */
  focusedId: string | null;
  setFocusedId: (id: string | null) => void;
}

const SessionFocusContext = createContext<SessionFocusValue | null>(null);

/**
 * Estado cliente del "modo enfoque" de la sesion. Vive por encima del resumen, los ejercicios y los ajustes
 * para que todos puedan ocultarse sin recargar ni navegar.
 */
export function SessionFocusProvider({ children }: { children: ReactNode }) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const value = useMemo(() => ({ focusedId, setFocusedId }), [focusedId]);
  return <SessionFocusContext value={value}>{children}</SessionFocusContext>;
}

export function useSessionFocus(): SessionFocusValue {
  const ctx = useContext(SessionFocusContext);
  if (!ctx) throw new Error("useSessionFocus debe usarse dentro de <SessionFocusProvider>.");
  return ctx;
}

/**
 * Oculta su contenido mientras hay un ejercicio enfocado. Usa `hidden` (no desmonta) para conservar
 * borradores y estado interno de lo que esta dentro.
 */
export function HiddenWhenFocused({ children }: { children: ReactNode }) {
  const { focusedId } = useSessionFocus();
  return <div hidden={focusedId !== null}>{children}</div>;
}
