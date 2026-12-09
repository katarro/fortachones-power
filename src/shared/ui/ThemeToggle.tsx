"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/shared/lib/cn";

const OPTIONS = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
  { value: "system", label: "Sistema" },
] as const;

const subscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  // El tema solo se conoce en el cliente: evita desajuste de hidratacion.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  return (
    <div
      role="radiogroup"
      aria-label="Tema de color"
      className={cn("inline-flex border-[3px] border-border bg-surface", className)}
    >
      {OPTIONS.map((o) => {
        const selected = mounted && theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(o.value)}
            className={cn(
              "min-h-11 min-w-11 px-3 font-display text-sm uppercase tracking-wider not-last:border-r-[3px] not-last:border-border",
              selected ? "bg-accent text-accent-fg" : "bg-transparent text-fg",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
