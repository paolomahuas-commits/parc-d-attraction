// Les activités du Parc des neiges, construites avec lui à la première visite.
import { glisse } from './glisse.js';
import { saut } from './saut.js';
import { bataille } from './bataille.js';
import { biathlon } from './biathlon.js';
import { patin } from './patin.js';
import { hockey } from './hockey.js';

const ACTIVITIES = [glisse, saut, bataille, biathlon, patin, hockey];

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
