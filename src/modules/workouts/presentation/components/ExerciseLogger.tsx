"use client";

import { useEffect, useRef } from "react";
import { muscleGroupTextClass } from "@/shared/theme/muscleGroupColor";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { formatOrdinalSet, formatTarget } from "../../domain/format";
import type { ExerciseBlock } from "../../domain/sessionBlocks";
import { logSetAction } from "../actions";
import { SetRow } from "./SetRow";
import { SetValuesForm } from "./SetValuesForm";

/** Un ejercicio de la sesion: sus series registradas y el formulario de la proxima serie. */
export function ExerciseLogger({
  sessionId,
  block,
  weightStepKg,
  focused = false,
  onToggleFocus,
}: {
  sessionId: string;
  block: ExerciseBlock;
  weightStepKg: number;
  /** Modo enfoque activo en este ejercicio. */
  focused?: boolean;
  onToggleFocus?: () => void;
}) {
  const headingId = `ej-${block.exerciseId}`;
  const sectionRef = useRef<HTMLElement>(null);
  const wasFocused = useRef(false);

  // Al entrar o salir del enfoque el layout cambia: devolver este ejercicio a la vista.
  useEffect(() => {
    if (focused === wasFocused.current) return;
    wasFocused.current = focused;
    sectionRef.current?.scrollIntoView?.({ block: "start" });
  }, [focused]);

  return (
    <section ref={sectionRef} aria-labelledby={headingId} className="scroll-mt-4">
      <Card>
        <CardHeader className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <h3
              id={headingId}
              className={`min-w-0 break-words font-display text-2xl uppercase ${muscleGroupTextClass(block.muscleGroup)}`}
            >
              {block.name}
            </h3>
            {onToggleFocus && (
              <Button
                variant={focused ? "primary" : "secondary"}
                size="md"
                className="min-w-11 shrink-0 px-3 text-base"
                aria-pressed={focused}
                aria-label={
                  focused
                    ? `Ver todo: salir del modo enfoque de ${block.name}`
                    : `Enfocar ${block.name}: mostrar solo este ejercicio`
                }
                onClick={onToggleFocus}
              >
                <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square">
                  {focused ? (
                    <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
                  ) : (
                    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                  )}
                </svg>
                <span>{focused ? "Ver todo" : "Enfocar"}</span>
              </Button>
            )}
          </div>
          <div>
            <Badge tone={block.sets.length > 0 ? "accent" : "neutral"}>
              {block.sets.length}
              {block.target ? ` / ${block.target.sets}` : ""} series
            </Badge>
          </div>
          {block.target && <p className="tabular-nums text-muted-fg">Objetivo {formatTarget(block.target)} reps</p>}
          {block.lastTime.length > 0 && (
            <div className="text-sm text-muted-fg">
              <p className="font-bold">Última vez:</p>
              <ul className="tabular-nums">
                {block.lastTime.map((values, i) => (
                  <li key={i}>{formatOrdinalSet(i + 1, values)}</li>
                ))}
              </ul>
            </div>
          )}
        </CardHeader>
        <CardBody className="flex flex-col gap-5">
          {block.sets.length > 0 && (
            <ul className="flex flex-col gap-3">
              {block.sets.map((set) => (
                <SetRow key={set.id} sessionId={sessionId} set={set} weightStepKg={weightStepKg} />
              ))}
            </ul>
          )}
          <div className="flex flex-col gap-3">
            <p className="font-display text-lg uppercase">Serie {block.sets.length + 1}</p>
            <SetValuesForm
              action={logSetAction}
              fields={{ sessionId, exerciseId: block.exerciseId }}
              initial={block.initial}
              weightStepKg={weightStepKg}
              submitLabel="Guardar serie"
            />
          </div>
        </CardBody>
      </Card>
    </section>
  );
}
