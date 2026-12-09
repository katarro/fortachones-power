import type { DueTimer, PushPayload } from "./pushTypes";

export const REST_TIMER_TAG = "rest-timer";

export function buildRestPayload(timer: Pick<DueTimer, "sessionId">): PushPayload {
  return {
    title: "Descanso terminado",
    body: "Vuelve a tu siguiente serie.",
    tag: REST_TIMER_TAG,
    url: timer.sessionId ? `/hoy/sesion/${timer.sessionId}` : "/hoy",
  };
}
