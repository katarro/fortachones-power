import { getRestSeconds } from "../../application/restSeconds";
import { createRestTimerDeps } from "../createDeps";
import { RestSecondsForm } from "./RestSecondsForm";
import { RestTimerPanel } from "./RestTimerPanel";

/** Ajustes de /hoy: duracion del descanso. Lee sesion: renderizar dentro de <Suspense>. */
export async function RestSecondsSettings() {
  const restSeconds = await getRestSeconds(await createRestTimerDeps());
  return <RestSecondsForm restSeconds={restSeconds} />;
}

/** Cronometro de la sesion, con la duracion configurada. Lee sesion: renderizar dentro de <Suspense>. */
export async function RestTimerSection({ sessionId }: { sessionId: string }) {
  const restSeconds = await getRestSeconds(await createRestTimerDeps());
  return <RestTimerPanel restSeconds={restSeconds} sessionId={sessionId} />;
}
