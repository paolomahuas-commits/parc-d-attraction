// 263 et 266. Chaque manège se fait entendre depuis l'endroit où il se trouve, jamais deux fois pareil.
import { sound } from './audio.js';
import { comfort } from './confort.js';

const any = (a, b) => a + Math.random() * (b - a);
const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880];
const VOICES = {
  // La ritournelle d'orgue.
  orgue: (g) => {
    let i = Math.floor(any(0, 4));
    for (let k = 0; k < 6; k++) {
      i = Math.max(0, Math.min(SCALE.length - 1, i + Math.round(any(-2, 2))));
      sound.tone(SCALE[i], 0.24, { type: 'square', gain: 0.028 * g, delay: k * 0.17 });
    }
  },
  // La grande armature qui grince en tournant.
  roue: (g) => {
    sound.tone(any(150, 210), 0.9, { type: 'sine', gain: 0.07 * g, to: any(90, 130) });
    sound.hiss(0.5, { freq: any(500, 800), q: 3, gain: 0.08 * g });
  },
  // Le souffle de ce qui passe vite.
  souffle: (g) => sound.hiss(any(0.7, 1.2), { freq: any(260, 420), to: any(1100, 1700), q: 1.3, gain: 0.3 * g }),
  // Les chocs et les klaxons.
  autos: (g) => {
    sound.tone(any(130, 180), 0.2, { type: 'triangle', gain: 0.2 * g, to: any(300, 420) });
    if (Math.random() < 0.4) for (const f of [392, 311]) sound.tone(f * any(0.97, 1.03), 0.25, { type: 'square', gain: 0.035 * g, delay: 0.3 });
  },
  // La montée, la chute, les cris.
  frissons: (g) => {
    sound.hiss(0.8, { freq: 500, to: 160, q: 1, gain: 0.22 * g });
    for (let k = 0; k < 3; k++) sound.tone(any(620, 900), any(0.4, 0.7), { type: 'sine', gain: 0.03 * g, to: any(980, 1350), delay: 0.2 + k * any(0.05, 0.14) });
  },
  // Les rails qui claquent.
  rails: (g) => {
    for (let k = 0; k < 9; k++) sound.hiss(0.035, { freq: any(800, 1100), q: 5, gain: 0.2 * g, delay: k * any(0.085, 0.1) });
    sound.tone(any(70, 95), 0.9, { type: 'sawtooth', gain: 0.035 * g, to: 55 });
  },
  eau: (g) => sound.hiss(any(0.8, 1.3), { freq: any(1800, 2600), to: 500, type: 'lowpass', gain: 0.22 * g }),
};
const KIND = {
  carrousel: 'orgue', tasses: 'orgue', petite: 'orgue', roue: 'roue', fleurs: 'roue', lucioles: 'roue', nuages: 'roue', titan: 'roue',
  chaises: 'souffle', pirate: 'souffle', pieuvre: 'souffle', chenille: 'souffle', tyrolienne: 'souffle', soufflerie: 'souffle', toboggan: 'souffle',
  autos: 'autos', karts: 'autos', chute: 'frissons', catapulte: 'frissons', elastique: 'frissons', fantome: 'frissons',
  grand: 'rails', mine: 'rails', faucon: 'rails', rafting: 'eau', aquagliss: 'eau',
};

export class Ambiance {
  constructor(park) {
    this.points = park.allRides.filter((r) => KIND[r.id]).map((r) => {
      const at = r.centre ?? r.spot;
      return at && { x: at.x, z: at.z, voice: VOICES[KIND[r.id]] };
    }).filter(Boolean);
    this.wait = 2;
  }

  // « ear » : la position d'écoute ; les trois manèges les plus proches se relaient.
  update(dt, ear) {
    if ((this.wait -= dt) > 0) return;
    this.wait = any(0.9, 1.8);
    const near = this.points.map((p) => ({ p, d: Math.hypot(p.x - ear.x, p.z - ear.z) })).filter((q) => q.d < 42).sort((a, b) => a.d - b.d).slice(0, 3);
    if (!near.length || !comfort.crowd) return;
    const { p } = near[Math.floor(Math.random() * near.length)];
    sound.at(p.x, p.z, () => p.voice(comfort.crowd), 42);
  }
}
