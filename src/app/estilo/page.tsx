import type { Metadata } from "next";
import { BottomNav } from "@/shared/ui/BottomNav";
import { Badge } from "@/shared/ui/Badge";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";
import { StylePlayground } from "./_components/StylePlayground";

export const metadata: Metadata = { title: "Muestra de estilo | Fortachones Power" };

const SWATCHES = [
  ["bg", "bg-bg"],
  ["surface", "bg-surface"],
  ["surface-2", "bg-surface-2"],
  ["fg", "bg-fg"],
  ["muted-fg", "bg-muted-fg"],
  ["accent", "bg-accent"],
  ["danger", "bg-danger"],
  ["success", "bg-success"],
  ["focus", "bg-focus"],
  ["chart-1", "bg-chart-1"],
  ["chart-2", "bg-chart-2"],
  ["chart-grid", "bg-chart-grid"],
] as const;

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center gap-3 text-2xl">
        <span className="border-[3px] border-border bg-accent px-2 text-accent-fg">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function EstiloPage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 pb-28 pt-6">
        <header className="flex flex-col gap-4">
          <div className="stencil-tape h-3 border-[3px] border-border" aria-hidden />
          <h1 className="text-5xl sm:text-6xl">Fortachones Power</h1>
          <p className="text-muted-fg">
            Muestra de estilo. Cambia el tema para revisar todo en claro, oscuro y sistema.
          </p>
          <ThemeToggle className="self-start" />
        </header>

        <Section n="01" title="Tipografía">
          <Card>
            <CardBody className="flex flex-col gap-2">
              <h1 className="text-4xl">Titular Anton 4xl</h1>
              <h2 className="text-2xl">Subtítulo con Ñ y tildes: Pecho, Bíceps</h2>
              <h3 className="text-xl">Etiqueta h3</h3>
              <p>Texto base Archivo. Sentadilla 4 x 8-12 con 62,5 kg.</p>
              <p className="text-sm text-muted-fg">Texto secundario (muted) 0123456789</p>
            </CardBody>
          </Card>
        </Section>

        <Section n="02" title="Tokens de color">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {SWATCHES.map(([name, cls]) => (
              <div key={name} className="flex flex-col border-[3px] border-border bg-surface">
                <div className={`h-12 border-b-[3px] border-border ${cls}`} />
                <span className="px-2 py-1 text-xs font-bold">{name}</span>
              </div>
            ))}
          </div>
        </Section>

        <StylePlayground />

        <Section n="06" title="Tarjetas y etiquetas">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <h3 className="text-xl">Press de banca</h3>
              </CardHeader>
              <CardBody className="flex flex-wrap gap-2">
                <Badge>Pecho</Badge>
                <Badge tone="accent">Récord</Badge>
                <Badge tone="success">Hecho</Badge>
                <Badge tone="danger">Pendiente</Badge>
              </CardBody>
            </Card>
            <Card variant="stamped">
              <CardBody>
                <h3 className="text-xl">Sellada</h3>
                <p className="text-sm text-muted-fg">Cinta stencil y sombra dura.</p>
              </CardBody>
            </Card>
          </div>
        </Section>
      </main>
      <BottomNav />
    </>
  );
}
