import type { RestSecondsStore, RestTimerRepository } from "../domain/RestTimerRepository";

export interface RestTimerDeps {
  seconds: RestSecondsStore;
  timers: RestTimerRepository;
  userId: string;
}
