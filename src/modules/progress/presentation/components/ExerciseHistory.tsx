"use client";

import { useState, useTransition } from "react";
import { Button } from "@/shared/ui/Button";
import { FieldError } from "@/shared/ui/FieldError";
import type { HistoryPage } from "../../domain/ExerciseDetail";
import { loadMoreHistoryAction } from "../actions";
import { SessionCard } from "./SessionCard";

/** Historial por sesion (la mas reciente primero) con "Cargar más" por cursor. La primera pagina llega del servidor. */
export function ExerciseHistory({ exerciseId, initial }: { exerciseId: string; initial: HistoryPage }) {
  const [sessions, setSessions] = useState(initial.sessions);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const loadMore = () => {
    startTransition(async () => {
      setError(null);
      const result = await loadMoreHistoryAction(exerciseId, cursor);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSessions((prev) => {
        const seen = new Set(prev.map((s) => s.sessionId));
        return [...prev, ...result.page.sessions.filter((s) => !seen.has(s.sessionId))];
      });
      setCursor(result.page.nextCursor);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {sessions.map((session) => (
          <li key={session.sessionId}>
            <SessionCard session={session} />
          </li>
        ))}
      </ul>
      {cursor !== null && (
        <Button variant="secondary" size="lg" fullWidth loading={pending} onClick={loadMore}>
          Cargar más
        </Button>
      )}
      <FieldError>{error ?? undefined}</FieldError>
    </div>
  );
}
