// Les gestes de chaque façon de se promener : deux boutons, et une figure quand on saute deux fois.
import { sound } from './audio.js';

export const TURBO = 1.6;

// « time » : durée en secondes ; « air » : figure à faire en l'air ; « points » : ce qu'elle rapporte.
const act = (id, name, time, more = {}) => ({ id, name, time, points: 0, ...more });
const bell = act('bell', 'Sonnette', 0.6);
const horn = act('horn', 'Klaxon', 0.8);
const wheelie = act('wheelie', 'Roue arrière', 1.8, { points: 150, risk: 0.78 });

export const ACTIONS = {
  walk: [act('wave', 'Saluer', 1.8), act('dance', 'Danser', 3.6, { points: 100 }), act('salto', 'Salto', 0.72, { air: true, points: 250, risk: 0.8 })],
  rollers: [act('pirouette', 'Pirouette', 1.2, { points: 150, risk: 0.78 }), act('arabesque', 'Arabesque', 2.4, { points: 120, risk: 0.8 }), act('split', 'Grand écart', 0.72, { air: true, points: 250, risk: 0.8 })],
  skate: [act('kickflip', 'Kickflip', 0.66, { hop: 8, points: 200, risk: 0.8 }), act('manual', 'Manual', 2.2, { points: 120, risk: 0.8 }), act('tour', '360', 0.72, { air: true, points: 250, risk: 0.8 })],
  trott: [bell, wheelie, act('barspin', 'Tour de guidon', 0.72, { air: true, points: 250, risk: 0.8 })],
  velo: [bell, wheelie, act('nohands', 'Sans les mains', 2.4, { points: 150, risk: 0.8 })],
  scooter: [horn, wheelie, act('tour', 'Tour complet', 0.8, { air: true, points: 250, risk: 0.8 })],
  auto: [horn, act('lights', 'Appels de phares', 1.4), act('toupie', 'Toupie', 1.4, { points: 180, risk: 0.75 })],
  cheval: [act('rear', 'Se cabrer', 1.8, { points: 150, risk: 0.72 }), act('pet', 'Caresser', 2.4), act('tour', 'Pirouette', 1.1, { points: 180, risk: 0.78 })],
  tapis: [act('wave', 'Saluer', 1.8), act('lights', 'Poussière d’étoiles', 1.4), act('tour', 'Pirouette', 1.1, { air: true, points: 250, risk: 0.82 })],
  jetpack: [act('wave', 'Saluer', 1.8), act('lights', 'Signal', 1.4), act('tour', 'Vrille', 0.9, { air: true, points: 250, risk: 0.82 })],
  // À la place du passager : en voiturette, puis en tandem.
  passager: [act('wave', 'Saluer', 1.8), horn],
  porte: [act('wave', 'Saluer', 1.8), bell],
};

// Les gestes de la roue : expressions et danses, à pied.
export const EMOTES = {
  rire: act('rire', 'Rire', 2.4),
  surprise: act('surprise', 'Surprise', 2),
  joie: act('joie', 'Joie', 2.2),
  peur: act('peur', 'Peur', 2.2),
  parc: act('dance', 'Danse du parc', 3.6, { points: 100 }),
  twist: act('twist', 'Twist', 6, { points: 100 }),
  disco: act('disco', 'Disco', 6, { points: 100 }),
  valse: act('valse', 'Valse', 6, { points: 100 }),
  robot: act('robot', 'Danse du robot', 6, { points: 100 }),
  wave: act('wave', 'Saluer', 1.8),
  tape: act('tape', 'Tape là', 1.3),
  lancer: act('lancer', 'Lancer', 0.6),
};
export const DANCES = new Set(['dance', 'twist', 'disco', 'valse', 'robot']);
// Les figures qu'on tient en équilibre, au lieu de les rattraper d'un bouton.
export const BALANCE = new Set(['manual', 'wheelie', 'nohands', 'arabesque']);

export function fallSound() {
  sound.cue('Chute');
  sound.tone(420, 0.5, { type: 'triangle', gain: 0.12, to: 90 });
  sound.hiss(0.3, { freq: 260, q: 1, gain: 0.5, delay: 0.35 });
}

export function moveSound(id) {
  if (id === 'bell') sound.cue('Sonnette');
  else if (id === 'horn') sound.cue('Klaxon');
  // Le claquement de la planche reste un bruitage ordinaire.
  if (id === 'kickflip') return sound.clack();
  sound.action(() => playMove(id));
}

function playMove(id) {
  if (id === 'bell') for (const delay of [0, 0.14, 0.42, 0.56]) sound.tone(2100, 0.2, { type: 'triangle', gain: 0.1, delay });
  else if (id === 'horn') for (const delay of [0, 0.34]) for (const f of [392, 494]) sound.tone(f, 0.26, { type: 'square', gain: 0.07, delay });
  else if (id === 'rear') {
    sound.tone(1150, 0.35, { type: 'sawtooth', gain: 0.07, to: 800 });
    for (let i = 0; i < 6; i++) sound.tone(900 - i * 90, 0.13, { type: 'sawtooth', gain: 0.06, to: 600 - i * 70, delay: 0.3 + i * 0.1 });
  } else if (id === 'pet') for (let i = 0; i < 3; i++) sound.hiss(0.14, { freq: 340, q: 2, gain: 0.25, delay: 0.4 + i * 0.55 });
  else if (id === 'lights') for (let i = 0; i < 4; i++) sound.tone(1500, 0.03, { type: 'square', gain: 0.04, delay: i * 0.3 });
  else if (id === 'wave') [0, 2, 4].forEach((n, i) => sound.marimba(n + 2, 0.1, i * 0.09));
  else if (id === 'dance') [0, 2, 4, 2, 5, 4, 2, 0, 3, 5, 7, 5].forEach((n, i) => sound.marimba(n, 0.11, i * 0.27));
  else sound.tone(260, 0.45, { to: 900, gain: 0.05, type: 'triangle' });
}
