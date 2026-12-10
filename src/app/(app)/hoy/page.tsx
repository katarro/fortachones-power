import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/shared/ui/Skeleton";
import { getDisplayName, requireUser, SignOutButton } from "@/modules/auth";
import { TodaySection } from "@/modules/workouts";
import { buttonVariants } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";

export const metadata: Metadata = { title: "Hoy | Fortachones Power" };

export default function HoyPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Hoy</h1>
      {/* Sesion y reloj son de runtime: dentro de Suspense (Cache Components). */}
      <Suspense fallback={<ListSkeleton />}>
        <TodaySection />
      </Suspense>
      <Link href="/rutinas" className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
        Mis rutinas
      </Link>
      <Suspense fallback={null}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const user = await requireUser();
  const name = await getDisplayName(user);
  return (
    <Card variant="flat">
      <CardBody className="flex flex-col gap-3">
        <p className="font-display text-xl uppercase">Hola, {name}</p>
        <p className="text-muted-fg">Sesión iniciada como {user.email}.</p>
        <SignOutButton />
      </CardBody>
    </Card>
  );
}
