"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

const icon = (d: string) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className="size-6"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="square"
  >
    <path d={d} />
  </svg>
);

const ITEMS: { href: string; label: string; icon: ReactNode }[] = [
  { href: "/hoy", label: "Hoy", icon: icon("M4 4h16v16H4zM4 9h16M9 4v5") },
  { href: "/semana", label: "Semana", icon: icon("M3 6h18M3 12h18M3 18h18") },
  { href: "/ejercicios", label: "Ejercicios", icon: icon("M2 12h4M18 12h4M6 6v12M18 6v12M6 12h12") },
  { href: "/progreso", label: "Progreso", icon: icon("M3 20h18M6 16v-4M11 16V8M16 16v-6") },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-border bg-bg pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-4">
        {ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href} className="not-last:border-r-[3px] not-last:border-border">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 font-display text-xs uppercase tracking-wider",
                  active ? "bg-accent text-accent-fg" : "text-fg",
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
