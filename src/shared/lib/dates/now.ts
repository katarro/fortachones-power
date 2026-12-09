import { io } from "next/cache";
import { todayInSantiago } from "./santiago";

/** Hoy en Santiago segun el reloj del servidor. Con Cache Components el reloj solo se lee en request time (io()). */
export async function currentSantiagoDate(): Promise<string> {
  await io();
  return todayInSantiago(new Date());
}
