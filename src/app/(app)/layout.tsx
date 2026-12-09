import { Suspense } from "react";
import { ServiceWorkerRegistrar } from "@/modules/push";
import { RestTimerProvider } from "@/modules/rest-timer";
import { BottomNav } from "@/shared/ui/BottomNav";

// El layout es estatico; cada pagina lee la sesion dentro de su propio <Suspense>.
// BottomNav usa usePathname(): en rutas con segmentos dinamicos (/ejercicios/[id]/editar) el
// pathname solo se conoce en runtime, asi que va en Suspense con una barra vacia de relleno.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <RestTimerProvider>
      <ServiceWorkerRegistrar />
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-28 pt-6">{children}</div>
      <Suspense
        fallback={<div aria-hidden className="fixed inset-x-0 bottom-0 z-40 h-16 border-t-[3px] border-border bg-bg" />}
      >
        <BottomNav />
      </Suspense>
    </RestTimerProvider>
  );
}
