"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Chart, type ChartSeries } from "@/shared/ui/Chart";
import { Input } from "@/shared/ui/Input";
import { NumberStepper } from "@/shared/ui/NumberStepper";

const DATA = [
  { semana: "S1", peso: 60, volumen: 1800 },
  { semana: "S2", peso: 62.5, volumen: 2100 },
  { semana: "S3", peso: null, volumen: null },
  { semana: "S4", peso: 65, volumen: 2400 },
  { semana: "S5", peso: 67.5, volumen: 2250 },
  { semana: "S6", peso: 70, volumen: 2700 },
];

const SERIES: ChartSeries[] = [
  { key: "volumen", label: "Volumen (kg)", kind: "bar", token: "chart-2" },
  { key: "peso", label: "Peso máximo (kg)", kind: "line", token: "chart-1" },
];

function Heading({ n, title }: { n: string; title: string }) {
  return (
    <h2 className="flex items-center gap-3 text-2xl">
      <span className="border-[3px] border-border bg-accent px-2 text-accent-fg">{n}</span>
      {title}
    </h2>
  );
}

export function StylePlayground() {
  const [kg, setKg] = useState(62.5);
  const [reps, setReps] = useState(8);

  return (
    <>
      <section className="flex flex-col gap-4">
        <Heading n="03" title="Botones" />
        <Card>
          <CardBody className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-3">
              <Button>Primario</Button>
              <Button variant="secondary">Secundario</Button>
              <Button variant="ghost">Fantasma</Button>
              <Button variant="danger">Borrar</Button>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg">Grande</Button>
              <Button loading>Cargando</Button>
              <Button disabled>Inactivo</Button>
            </div>
            <Button size="lg" fullWidth>
              Terminar entrenamiento
            </Button>
          </CardBody>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <Heading n="04" title="Campos" />
        <Card>
          <CardBody className="flex flex-col gap-4">
            <Input label="Nombre" placeholder="Press de banca" hint="Máximo 80 caracteres" />
            <Input label="Email" type="email" defaultValue="correo-invalido" error="Ingresa un email válido." />
            <Input label="Deshabilitado" disabled defaultValue="No editable" />
            <NumberStepper label="Peso" unit="kg" value={kg} onChange={setKg} step={2.5} min={0} max={999.99} />
            <NumberStepper label="Reps" value={reps} onChange={setReps} inputMode="numeric" min={1} max={999} />
            <NumberStepper label="Con error" value={0} onChange={() => {}} min={1} error="Mínimo 1." />
          </CardBody>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <Heading n="05" title="Gráfico" />
        <Card>
          <CardBody>
            <Chart
              data={DATA}
              xKey="semana"
              series={SERIES}
              label="Progreso semanal: peso máximo y volumen. La semana 3 no tiene datos."
            />
          </CardBody>
        </Card>
      </section>
    </>
  );
}
