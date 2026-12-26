// Les voyages en grand huit : liste, construction à la demande et passage de l'un à l'autre.
import { THREE, applyStyle } from '../core.js';
import { Confetti } from '../effects.js';
import { RideWorld } from './kit.js';
import { motionTime } from '../creatures.js';
import { sound } from '../audio.js';
import { drive, frame } from '../track.js';
import nuages from './w-nuages.js';
import ocean from './w-ocean.js';
import espace from './w-espace.js';
import dinos from './w-dinos.js';
import neige from './w-neige.js';
import canyonDef from './w-canyon.js';
import villeDef from './w-ville.js';
import foretDef from './w-foret.js';
import extra from './w-extra.js';
import merveilles from './merveilles.js';

export const RIDES = [nuages, ocean, espace, dinos, neige, canyonDef, villeDef, foretDef, ...extra, ...merveilles];

// Durée réelle d'un voyage, calculée en parcourant son tracé.
export function durationOf(def) {
  const track = def.track(), tmp = frame();
  let s = 13, v = 0, time = 0;
  while (s < track.length - 6 && time < 900) {
    v = drive(track, s, v, 1 / 30, tmp);
    s += v / 30;
    time += 1 / 30;
  }
  return time;
}

export class Voyages {
  constructor(renderer, events) {
    this.renderer = renderer;
    this.events = events;
    this.index = 0;
    this.world = null;
    this.cache = new Map();
    this.speed = 1;
  }

  get def() { return RIDES[this.index]; }

  // Construit le monde au premier passage ; on n'en garde que deux en mémoire.
  build(index) {
    let w = this.cache.get(index);
    if (!w) {
      w = new RideWorld(RIDES[index], this.renderer, (scene) => ({ confetti: new Confetti(scene, 700) }));
      w.onArrive = () => this.events.arrive?.(w);
      w.onRestart = () => this.events.restart?.(w);
    }
    this.cache.delete(index);
    this.cache.set(index, w);
    while (this.cache.size > 2) {
      const [old, gone] = this.cache.entries().next().value;
      gone.dispose();
      this.cache.delete(old);
    }
    return w;
  }

  select(index) {
    const n = RIDES.length;
    const next = ((index % n) + n) % n;
    if (this.world) this.world.audible = false;
    this.index = next;
    this.world = this.build(next);
    this.world.reset();
    this.world.speedFactor = this.speed;
    this.world.audible = true;
    applyStyle(this.world.scene);
    this.events.change?.();
    return this.world;
  }

  setSpeed(speed) {
    this.speed = speed;
    if (this.world) this.world.speedFactor = speed;
  }

  update(dt, time, dusk) {
    const w = this.world;
    motionTime.value = time;
    w.setDusk(dusk);
    w.update(dt, time);
    w.confetti?.update(dt);
  }

  leave() {
    if (this.world) this.world.audible = false;
    sound.wind(0);
  }
}

export { THREE };
