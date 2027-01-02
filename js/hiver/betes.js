// Les bêtes des neiges et les petits personnages de givre : chiens de traîneau de toutes races, rennes,
// pingouins, renards, hiboux, lapins. Chacune est soudée en une ou deux pièces pour rester légère.
import { THREE } from '../core.js';
import { paint, box, cyl, cone, ball, put, group, bake } from '../park/kit.js';

const INK = '#1a1b22';
const fur = (c) => paint(c, { rough: 0.95 });

// ---------- Les chiens ----------
// « size » : la taille au garrot ; « ears » et « tail » : leur port ; « mask » : le masque clair du visage.
// « vite », « souffle » et « agile » : ce que la race change vraiment pendant la course.
export const RACES = [
  ['Huskies', { coats: [['#59606d', '#f6f8fb'], ['#3a3f4a', '#f6f8fb'], ['#a0623a', '#fbf3e8']], eyes: '#5fc4ff', mask: true, ears: 'up', tail: 'curl', size: 1, vite: 1.06, souffle: 1, agile: 1.05, mot: 'vifs et endurants' }],
  ['Malamutes', { coats: [['#33343b', '#e6e0d6'], ['#6d5a4c', '#efe6d8']], eyes: '#8a5a2a', mask: true, ears: 'up', tail: 'curl', size: 1.18, fluff: 1.15, vite: 0.94, souffle: 1.35, agile: 0.88, mot: 'très puissants, jamais fatigués' }],
  ['Samoyèdes', { coats: [['#fdfcf7', '#ffffff']], eyes: '#2a2018', ears: 'up', tail: 'plume', size: 1.02, fluff: 1.28, smile: true, vite: 0.97, souffle: 1.15, agile: 1, mot: 'de gros nuages souriants' }],
  ['Chiens du Groenland', { coats: [['#b0773f', '#f3e5cb'], ['#8b8f98', '#f4f4f2']], eyes: '#5a3a1c', ears: 'up', tail: 'curl', size: 1.1, fluff: 1.08, vite: 1, souffle: 1.25, agile: 0.94, mot: 'les plus solides' }],
  ['Labradors', { coats: [['#e6bd72', '#f6dfae'], ['#4a2f22', '#5f3d2c'], ['#26262b', '#33333a']], eyes: '#2a1c10', ears: 'down', tail: 'long', size: 1.02, vite: 1, souffle: 1, agile: 1, mot: 'joyeux et réguliers' }],
  ['Dalmatiens', { coats: [['#fbfbf8', '#ffffff']], eyes: '#3a2a1c', ears: 'down', earTint: '#1f1f25', spots: true, tail: 'long', size: 1, slim: true, vite: 1.14, souffle: 0.78, agile: 1.08, mot: 'des fusées vite essoufflées' }],
  ['Bergers allemands', { coats: [['#2b2724', '#c68a4b']], eyes: '#4a2d14', saddle: '#c68a4b', ears: 'up', tail: 'long', size: 1.1, vite: 1.04, souffle: 1.05, agile: 1.02, mot: 'précis et attentifs' }],
  ['Corgis', { coats: [['#d98a44', '#fff8ee']], eyes: '#2a1c10', mask: true, ears: 'up', bigEars: true, tail: 'none', size: 0.74, legs: 0.5, smile: true, vite: 0.84, souffle: 1.1, agile: 1.35, mot: 'petites pattes, grands virages' }],
  ['Loups blancs', { coats: [['#dfe5ee', '#ffffff'], ['#c3ccd9', '#f4f7fb']], eyes: '#ffc531', mask: true, ears: 'up', tail: 'plume', size: 1.2, fluff: 1.05, vite: 1.12, souffle: 1.05, agile: 0.96, mot: 'silencieux et rapides' }],
  ['Joyeux mélange', { mix: true, vite: 1, souffle: 1.05, agile: 1, mot: 'un chien de chaque race' }],
];

// Le chien regarde vers +z, les pattes au sol. Rend le groupe et ses articulations.
export function dog(race, i = 0) {
  let R = race;
  if (R.mix) R = RACES[i % (RACES.length - 1)][1];
  const [coat, belly] = R.coats[i % R.coats.length], f = R.fluff ?? 1, tall = (R.legs ?? 1) * 0.42, slim = R.slim ? 0.86 : 1;
  const g = new THREE.Group(), torso = group(g, 0, tall + 0.14, 0), C = fur(coat), L = fur(belly), S = R.saddle ? fur(R.saddle) : C;
  // Le corps : le poitrail, le ventre et la croupe ; le dessous est plus clair.
  put(torso, ball(0.2, 16, 12).scale(0.98 * f * slim, 1.08 * f, 1.15), C, [0, 0.03, 0.22]);
  put(torso, ball(0.19, 16, 12).scale(0.9 * f * slim, 0.95 * f, 1.75), C, [0, 0.03, -0.04]);
  put(torso, ball(0.17, 14, 10).scale(0.98 * f * slim, 1.05 * f, 1), S, [0, 0.03, -0.3]);
  put(torso, ball(0.17, 14, 10).scale(0.86 * f * slim, 0.9 * f, 1.9), L, [0, -0.05, 0.04]);
  put(torso, ball(0.14, 12, 10).scale(0.95 * f, 1.15 * f, 0.8), L, [0, 0, 0.34]);
  put(torso, cyl(0.11 * f, 0.16 * f, 0.3, 12), C, [0, 0.2, 0.36], [0.62, 0, 0]);
  // La tête : le crâne, le masque, le museau, la truffe, les yeux et les oreilles.
  const head = group(torso, 0, 0.37, 0.47);
  put(head, ball(0.145, 16, 12).scale(1.02 * f, 0.94, 1), C, [0, 0, 0]);
  if (R.mask) for (const s of [-1, 1]) put(head, ball(0.085, 12, 10).scale(0.85, 1.05, 0.72), L, [s * 0.062, -0.022, 0.085]);
  put(head, ball(0.075, 12, 10).scale(0.95, 0.82, 1.55), R.mask || !R.saddle ? L : fur(INK), [0, -0.045, 0.16]);
  put(head, ball(0.03, 10, 8).scale(1.2, 0.85, 0.9), paint(INK, { rough: 0.3 }), [0, -0.018, 0.272]);
  put(head, box(0.055, 0.012, 0.07, 0.004), paint(R.smile ? '#ff7f8f' : '#3a2226'), [0, -0.1, 0.2], [0.25, 0, 0]);
  if (i % 3 === 0 || R.smile) put(head, ball(0.03, 8, 6).scale(0.8, 0.3, 1.5), paint('#ff7f8f'), [0, -0.115, 0.225], [0.5, 0, 0]);
  for (const s of [-1, 1]) {
    put(head, ball(0.024, 9, 7), paint(R.eyes, { rough: 0.15 }), [s * 0.06, 0.03, 0.122]);
    put(head, ball(0.013, 7, 5), paint(INK, { rough: 0.1 }), [s * 0.061, 0.03, 0.14]);
    const tint = R.earTint ? fur(R.earTint) : C;
    if (R.ears === 'up') {
      const k = R.bigEars ? 1.45 : 1;
      put(head, cone(0.055 * k, 0.15 * k, 8).scale(1, 1, 0.55), tint, [s * 0.088, 0.14 + (k - 1) * 0.05, -0.02], [-0.1, 0, -s * 0.16]);
      put(head, cone(0.032 * k, 0.1 * k, 7).scale(1, 1, 0.5), paint('#f0b6ac'), [s * 0.086, 0.13 + (k - 1) * 0.05, 0.004], [-0.1, 0, -s * 0.16]);
    } else put(head, ball(0.07, 10, 8).scale(0.4, 1.25, 0.85), tint, [s * 0.142, -0.01, -0.01], [0.1, 0, s * 0.2]);
  }
  // Les taches, toutes différentes d'un chien à l'autre.
  if (R.spots) for (let k = 0; k < 17; k++) {
    const a = k * 2.4 + i, z = -0.36 + ((k * 7 + i * 3) % 17) * 0.043;
    put(torso, ball(0.032 + (k % 3) * 0.009, 7, 5).scale(1, 1, 1.2), fur(INK), [Math.cos(a) * 0.163 * slim, 0.04 + Math.sin(a) * 0.168, z]);
  }
  // Le harnais, de la couleur choisie (posé par l'attelage).
  const belt = group(torso);
  bake(torso);
  const tail = group(g, 0, tall + 0.24, -0.42);
  if (R.tail === 'curl') put(tail, new THREE.TorusGeometry(0.11, 0.05 * f, 8, 16, Math.PI * 1.35), C, [0, 0.12, 0.02], [0, Math.PI / 2, 0]);
  else if (R.tail === 'plume') put(tail, ball(0.1, 12, 9).scale(0.85 * f, 0.85 * f, 2.5), C, [0, 0.1, -0.14], [0.7, 0, 0]);
  else if (R.tail === 'long') put(tail, cyl(0.022, 0.045, 0.44, 8), C, [0, 0.1, -0.16], [-0.95, 0, 0]);
  else put(tail, ball(0.06, 8, 6), C, [0, 0, 0]);
  bake(tail);
  const legs = [[-0.1, 0.27], [0.1, 0.27], [-0.1, -0.3], [0.1, -0.3]].map(([x, z], k) => {
    const leg = group(g, x * f * slim, tall + 0.08, z), back = k > 1;
    put(leg, ball(0.085, 10, 8).scale(0.85 * f, 1.25, back ? 1.25 : 1), back ? S : C, [0, -0.02, 0]);
    put(leg, cyl(0.05, 0.034, tall, 8), S, [0, -tall * 0.5, back ? -0.02 : 0]);
    put(leg, ball(0.046, 8, 6).scale(1, 0.7, 1.35), L, [0, -tall - 0.05, 0.02]);
    return bake(leg);
  });
  g.scale.setScalar(R.size * 1.12);
  g.userData = { legs, torso, tail, belt, race: R, tall, phase: i * 1.7, base: g.scale.x };
  return g;
}

// Le galop : les pattes avant puis les pattes arrière, le dos qui ondule. À l'arrêt, il attend en
// remuant la queue. « air » : plus haut que le sol, les pattes se tendent.
export function gallop(d, v, time, air = 0) {
  const u = d.userData, k = Math.min(1, v / 7), w = time * (5 + v * 0.95) + u.phase, swing = k * 0.85;
  u.legs.forEach((leg, i) => {
    const back = i > 1, a = w + (i % 2 ? 0.55 : 0) + (back ? Math.PI * 0.9 : 0);
    leg.rotation.x = air > 0.12 ? (back ? 0.9 : -0.9) : Math.sin(a) * swing;
  });
  u.torso.rotation.x = Math.sin(w + 0.6) * 0.09 * k;
  u.torso.position.y = u.tall + 0.14 + Math.abs(Math.sin(w)) * 0.05 * k + Math.sin(time * 3 + u.phase) * 0.006;
  u.tail.rotation.y = Math.sin(time * (k > 0.1 ? 6 : 11) + u.phase) * (k > 0.1 ? 0.15 : 0.5);
  u.tail.position.y = u.tall + 0.24 + Math.abs(Math.sin(w)) * 0.05 * k;
}

// ---------- Les autres ----------
export function deer(red = false, k = 0) {
  const g = new THREE.Group(), coat = fur(['#8b5e3c', '#a07048', '#77503a'][k % 3]), light = fur('#efe0c8'), horn = paint('#d9c39a', { rough: 0.8 });
  put(g, ball(0.34, 16, 12).scale(0.85, 0.95, 1.6), coat, [0, 1.12, 0]);
  put(g, ball(0.26, 12, 10).scale(0.8, 0.8, 1.5), light, [0, 1, 0]);
  put(g, cyl(0.13, 0.2, 0.7, 10), coat, [0, 1.5, 0.58], [0.55, 0, 0]);
  put(g, ball(0.2, 12, 10).scale(1, 1.3, 0.8), light, [0, 1.35, 0.55]);
  put(g, ball(0.17, 14, 10).scale(0.85, 0.9, 1.35), coat, [0, 1.86, 0.82]);
  put(g, ball(0.1, 10, 8).scale(0.95, 0.85, 1.3), light, [0, 1.8, 1]);
  put(g, ball(red ? 0.07 : 0.045, 10, 8), paint(red ? '#ff3b3b' : INK, red ? { glow: [1.2, 3] } : {}), [0, 1.84, 1.13]);
  put(g, ball(0.09, 8, 6).scale(0.8, 1.2, 0.7), light, [0, 1.25, -0.56]);
  for (const s of [-1, 1]) {
    put(g, ball(0.028, 8, 6), paint(INK, { rough: 0.2 }), [s * 0.12, 1.92, 0.93]);
    put(g, ball(0.07, 8, 6).scale(1.5, 0.6, 0.5), coat, [s * 0.22, 1.96, 0.7], [0, 0, s * 0.3]);
    const way = [[0.07, 2, 0.74], [0.26, 2.3, 0.6], [0.34, 2.62, 0.66], [0.28, 2.86, 0.82]];
    for (let j = 0; j < 3; j++) stick(g, way[j], way[j + 1], 0.03 - j * 0.005, horn, s);
    stick(g, way[1], [0.3, 2.42, 0.86], 0.018, horn, s);
    stick(g, way[2], [0.5, 2.78, 0.58], 0.016, horn, s);
    for (const z of [0.36, -0.38]) {
      put(g, cyl(0.075, 0.045, 0.95, 8), coat, [s * 0.17, 0.52, z]);
      put(g, cyl(0.055, 0.06, 0.1, 8), paint(INK), [s * 0.17, 0.05, z]);
    }
  }
  return bake(g);
}
function stick(g, a, b, r, pair, s) {
  const from = new THREE.Vector3(a[0] * s, a[1], a[2]), to = new THREE.Vector3(b[0] * s, b[1], b[2]), d = to.clone().sub(from);
  const m = put(g, cyl(r * 0.8, r, d.length(), 6), pair, from.clone().addScaledVector(d, 0.5).toArray());
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}

export function penguin(scarf = null, hat = null) {
  const g = new THREE.Group(), black = paint('#232a3c', { rough: 0.5 }), white = paint('#ffffff', { rough: 0.6 }), beak = paint('#ff9a2e', { rough: 0.5 });
  put(g, ball(0.3, 16, 14).scale(0.95, 1.32, 0.9), black, [0, 0.44, 0]);
  put(g, ball(0.26, 16, 12).scale(0.9, 1.25, 0.8), white, [0, 0.42, 0.085]);
  put(g, ball(0.2, 16, 12), black, [0, 0.9, 0.01]);
  for (const s of [-1, 1]) {
    put(g, ball(0.095, 12, 9).scale(0.9, 1.1, 0.6), white, [s * 0.075, 0.9, 0.145]);
    put(g, ball(0.03, 8, 6), paint(INK, { rough: 0.15 }), [s * 0.08, 0.93, 0.198]);
    put(g, ball(0.16, 10, 8).scale(0.3, 1.5, 0.75), black, [s * 0.31, 0.5, 0], [0, 0, s * 0.35]);
    put(g, ball(0.1, 10, 7).scale(0.9, 0.35, 1.35), beak, [s * 0.11, 0.04, 0.1]);
  }
  put(g, cone(0.05, 0.14, 8), beak, [0, 0.87, 0.25], [Math.PI / 2, 0, 0]);
  if (scarf) {
    put(g, new THREE.TorusGeometry(0.19, 0.05, 8, 18).rotateX(Math.PI / 2), paint(scarf), [0, 0.74, 0.01]);
    put(g, box(0.09, 0.28, 0.04, 0.02), paint(scarf), [0.12, 0.6, 0.27], [-0.1, 0, 0.1]);
  }
  if (hat) {
    put(g, ball(0.2, 14, 10).scale(1, 0.75, 1), paint(hat), [0, 1.03, 0]);
    put(g, ball(0.065, 8, 6), white, [0, 1.2, 0]);
  }
  return bake(g);
}

export function fox(white = false) {
  const g = new THREE.Group(), coat = fur(white ? '#f6f8fc' : '#e2702c'), light = fur('#fffaf2'), dark = fur(white ? '#c3cddb' : '#33211c');
  put(g, ball(0.16, 14, 10).scale(0.85, 0.95, 1.7), coat, [0, 0.36, 0]);
  put(g, ball(0.12, 10, 8).scale(0.9, 1.2, 0.8), light, [0, 0.35, 0.2]);
  put(g, ball(0.13, 14, 10).scale(1.05, 0.9, 1), coat, [0, 0.56, 0.3]);
  put(g, cone(0.065, 0.2, 9), light, [0, 0.53, 0.45], [Math.PI / 2, 0, 0]);
  put(g, ball(0.024, 8, 6), paint(INK), [0, 0.535, 0.55]);
  put(g, ball(0.1, 12, 9).scale(0.9, 0.9, 2.3), coat, [0.05, 0.36, -0.42], [0.25, 0.3, 0]);
  put(g, ball(0.075, 10, 8).scale(0.9, 0.9, 1.5), light, [0.13, 0.42, -0.63], [0.25, 0.3, 0]);
  for (const s of [-1, 1]) {
    put(g, cone(0.055, 0.15, 6).scale(1, 1, 0.5), coat, [s * 0.085, 0.71, 0.28], [0, 0, -s * 0.15]);
    put(g, ball(0.018, 7, 5), paint(INK), [s * 0.06, 0.59, 0.415]);
    for (const z of [0.15, -0.17]) put(g, cyl(0.035, 0.026, 0.3, 7), dark, [s * 0.075, 0.15, z]);
  }
  return bake(g);
}

export function owl() {
  const g = new THREE.Group(), white = fur('#f8fafd'), grey = fur('#aeb9c9');
  put(g, ball(0.2, 14, 12).scale(1, 1.3, 0.95), white, [0, 0.26, 0]);
  put(g, ball(0.17, 14, 12).scale(1.08, 0.95, 1), white, [0, 0.56, 0.01]);
  for (const s of [-1, 1]) {
    put(g, ball(0.06, 10, 8).scale(1, 1, 0.5), paint('#ffc531', { rough: 0.2 }), [s * 0.065, 0.59, 0.145]);
    put(g, ball(0.03, 8, 6), paint(INK, { rough: 0.1 }), [s * 0.065, 0.59, 0.172]);
    put(g, ball(0.13, 10, 8).scale(0.35, 1.5, 0.9), grey, [s * 0.19, 0.27, -0.02], [0, 0, s * 0.1]);
    put(g, cone(0.04, 0.09, 6), grey, [s * 0.1, 0.73, 0.02], [0, 0, -s * 0.3]);
  }
  put(g, cone(0.025, 0.07, 6), paint('#3a3a44'), [0, 0.53, 0.19], [Math.PI * 0.75, 0, 0]);
  for (let i = 0; i < 6; i++) put(g, box(0.05, 0.015, 0.01), grey, [(i % 3 - 1) * 0.08, 0.2 + Math.floor(i / 3) * 0.1, 0.185]);
  return bake(g);
}

export function bunny(k = 0) {
  const g = new THREE.Group(), coat = fur(['#ffffff', '#e9e2d8', '#d3dbe7'][k % 3]), pink = paint('#ffb9c4');
  put(g, ball(0.15, 12, 10).scale(0.95, 0.95, 1.25), coat, [0, 0.15, 0]);
  put(g, ball(0.1, 12, 10), coat, [0, 0.31, 0.14]);
  put(g, ball(0.05, 8, 6), fur('#ffffff'), [0, 0.17, -0.19]);
  put(g, ball(0.016, 6, 5), pink, [0, 0.31, 0.24]);
  for (const s of [-1, 1]) {
    put(g, ball(0.045, 10, 8).scale(0.6, 2.3, 0.4), coat, [s * 0.045, 0.48, 0.1], [-0.15, 0, -s * 0.12]);
    put(g, ball(0.026, 8, 6).scale(0.6, 2.4, 0.3), pink, [s * 0.046, 0.48, 0.117], [-0.15, 0, -s * 0.12]);
    put(g, ball(0.016, 7, 5), paint(INK), [s * 0.05, 0.34, 0.215]);
    put(g, ball(0.05, 8, 6).scale(0.8, 0.5, 1.5), coat, [s * 0.09, 0.03, 0.08]);
  }
  return bake(g);
}
