// Les activités du Parc des neiges, construites avec lui à la première visite.
import { glisse } from './glisse.js';

const ACTIVITIES = [glisse];

export function activities(deps) {
  const { park, say } = deps;
  const updaters = [];
  const ctx = {
    ...deps,
    updaters,
    toast: (guest, text) => say(text),
    zone: (fn) => park.plus.ctx.zones.unshift(fn),
    play: (guest) => park.fete.playPlace(guest),
  };
  for (const build of ACTIVITIES) build(ctx);
  return { update: (dt, time, walkers) => updaters.forEach((u) => u(dt, time, walkers)) };
}
