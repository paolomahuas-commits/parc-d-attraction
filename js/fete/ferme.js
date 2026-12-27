// La ferme : trente-deux animaux de dix-sept espèces, chacun dans son enclos, qui vivent leur vie.
// Près de l'un d'eux, la croix sert à le nourrir, le caresser, faire ce qu'il sait faire et l'appeler.
import { THREE, rng, applyStyle } from '../core.js';
import { Particles } from '../effects.js';
import { collect, beacon, bit } from './epreuves.js';
import { FETE } from '../layout.js';
import { bake } from '../park/kit.js';
import { Horse } from '../horse.js';
import { paint, glow, box, cyl, ball, cone, ring, beam, put, group, actor, poses, spot, railing, patch, disc, banner, board, gold, white, dark, wood } from './outils.js';
import { sound } from '../audio.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = THREE.MathUtils.clamp;
const fluff = () => paint('#f4f1ea', { rough: 1 });
const pink = () => paint('#f2a5b4', { rough: 0.8 });
const orange = () => paint('#ffa630', { rough: 0.7 });
const straw = () => paint('#e3c25a', { rough: 1 });

// name : « la vache » ; a : « à la vache » ; food : ce qu'on lui donne ; act : ce qu'il sait faire.
const SPECIES = {
  vache: { name: 'la vache', a: 'à la vache', r: 0.8, walk: 0.5, graze: 0.95, food: ['du foin', 'hay'], act: 'Traire', reach: 1.3 },
  veau: { name: 'le veau', a: 'au veau', r: 0.5, walk: 0.7, graze: 0.95, food: ['un biberon', 'bottle'], act: 'Brosser', reach: 0.8 },
  mouton: { name: 'le mouton', a: 'au mouton', r: 0.55, walk: 0.6, graze: 1, food: ['de l’herbe', 'hay'], act: 'Tondre', reach: 0.9 },
  agneau: { name: 'l’agneau', a: 'à l’agneau', r: 0.32, walk: 0.8, graze: 1, food: ['un biberon', 'bottle'], act: 'Porter', reach: 0.55, hold: 0.42 },
  chevre: { name: 'la chèvre', a: 'à la chèvre', r: 0.45, walk: 0.8, graze: 0.9, food: ['des feuilles', 'leaves'], act: 'Faire sauter', reach: 0.85 },
  cochon: { name: 'le cochon', a: 'au cochon', r: 0.55, walk: 0.55, graze: 0.5, food: ['des épluchures', 'scraps'], act: 'Arroser', reach: 0.95 },
  porcelet: { name: 'le porcelet', a: 'au porcelet', r: 0.3, walk: 0.9, graze: 0.5, food: ['une pomme', 'apple'], act: 'Porter', reach: 0.55, hold: 0.36 },
  cheval: { name: 'le cheval', a: 'au cheval', r: 0.85, walk: 0.8, graze: 1.05, food: ['une carotte', 'carrot'], act: 'Faire trotter', reach: 1.55 },
  poney: { name: 'le poney', a: 'au poney', r: 0.65, walk: 0.8, graze: 1.05, food: ['une pomme', 'apple'], act: 'Monter', reach: 1.15 },
  ane: { name: 'l’âne', a: 'à l’âne', r: 0.6, walk: 0.55, graze: 1, food: ['du foin', 'hay'], act: 'Brosser', reach: 1.1 },
  poule: { name: 'la poule', a: 'à la poule', r: 0.24, walk: 0.6, graze: 1.15, food: ['du grain', 'grain'], act: 'Ramasser l’œuf', reach: 0.45 },
  coq: { name: 'le coq', a: 'au coq', r: 0.28, walk: 0.65, graze: 1.05, food: ['du grain', 'grain'], act: 'Faire chanter', reach: 0.5 },
  poussin: { name: 'le poussin', a: 'au poussin', r: 0.13, walk: 0.55, graze: 0.9, food: ['des graines', 'grain'], act: 'Porter', reach: 0.25, hold: 0.12 },
  canard: { name: 'le canard', a: 'au canard', r: 0.3, walk: 0.55, graze: 0.8, food: ['du pain', 'bread'], act: 'Faire plonger', reach: 0.55 },
  lapin: { name: 'le lapin', a: 'au lapin', r: 0.24, walk: 0.9, graze: 0.7, food: ['une carotte', 'carrot'], act: 'Porter', reach: 0.45, hold: 0.24 },
  chien: { name: 'le chien', a: 'au chien', r: 0.42, walk: 1, graze: 0.4, food: ['des croquettes', 'scraps'], act: 'Lancer la balle', reach: 0.8 },
  chat: { name: 'le chat', a: 'au chat', r: 0.28, walk: 0.8, graze: 0.4, food: ['du lait', 'milk'], act: 'Jouer à la pelote', reach: 0.55 },
};
// Les quatre corvées : ce qu'il reste à faire donne un but à la visite.
const CHORES = [
  ['repas', 'Animaux nourris', 6], ['oeufs', 'Œufs ramassés', 3], ['lait', 'Bouteilles de lait', 2], ['laine', 'Toisons tondues', 2],
];

// ---------- Les modèles ----------
// Des pattes articulées à la hanche : elles se balancent quand l'animal marche.
function legs(g, x, z, h, r, pair, hoof = dark()) {
  return [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const leg = group(g, sx * x, h, sz * z);
    put(leg, cyl(r, r * 0.85, h, 7), pair, [0, -h / 2, 0]);
    put(leg, cyl(r * 0.95, r * 1.05, h * 0.14, 7), hoof, [0, -h * 0.93, 0]);
    return leg;
  });
}
const eyes = (head, x, y, z, r = 0.035) => {
  for (const s of [-1, 1]) put(head, ball(r, 8, 6), paint('#111111'), [s * x, y, z]);
};
// Deux pattes d'oiseau.
const stalks = (g, x, h) => [-1, 1].map((s) => {
  const leg = group(g, s * x, h, 0);
  put(leg, cyl(h * 0.09, h * 0.09, h, 5), orange(), [0, -h / 2, 0]);
  put(leg, box(h * 0.45, h * 0.1, h * 0.6, 0.008), orange(), [0, -h * 0.96, h * 0.18]);
  return leg;
});

function model(kind, g) {
  const body = group(g), skin = group(body), out = { body, head: null, legs: [], wool: null, tail: null };
  const head = (y, z) => (out.head = group(body, 0, y, z));
  const tail = (y, z) => (out.tail = group(body, 0, y, z));
  if (kind === 'vache' || kind === 'veau') {
    const coat = kind === 'veau' ? paint('#ecd8bb') : white(), spots = kind === 'veau' ? paint('#8a5a36') : dark();
    put(skin, box(0.85, 0.75, 1.5, 0.3), coat, [0, 1, 0]);
    for (const [px, py, pz] of [[0.42, 1.1, 0.2], [-0.42, 0.95, -0.3], [0.2, 1.37, -0.4], [-0.15, 1.36, 0.35]]) put(skin, ball(0.24, 10, 8), spots, [px, py, pz], null, [0.3, 1, 1.2]);
    if (kind === 'vache') put(skin, ball(0.2, 10, 8), pink(), [0, 0.6, -0.35], null, [1.1, 0.85, 1]);
    out.legs = legs(g, 0.28, 0.5, 0.68, 0.09, coat);
    put(tail(1.28, -0.74), cyl(0.025, 0.025, 0.7, 5), coat, [0, -0.33, -0.06], [0.16, 0, 0]);
    put(out.tail, ball(0.07, 8, 6), spots, [0, -0.68, -0.12]);
    const h = head(1.2, 0.66);
    put(h, box(0.36, 0.36, 0.36, 0.14), coat, [0, 0.08, 0.1], [-0.3, 0, 0]);
    put(h, box(0.46, 0.42, 0.48, 0.15), coat, [0, 0.2, 0.37]);
    put(h, box(0.42, 0.22, 0.22, 0.08), pink(), [0, 0.1, 0.66]);
    for (const s of [-1, 1]) {
      put(h, ball(0.1, 8, 6), coat, [s * 0.3, 0.3, 0.26], [0, 0, s * 0.5], [1.5, 0.6, 0.5]);
      if (kind === 'vache') put(h, cone(0.05, 0.22, 7), paint('#e8d8b0'), [s * 0.17, 0.5, 0.3], [0, 0, -s * 0.35]);
      put(h, ball(0.025, 6, 5), dark(), [s * 0.08, 0.1, 0.775]);
    }
    eyes(h, 0.15, 0.27, 0.62);
  } else if (kind === 'mouton' || kind === 'agneau') {
    put(skin, ball(0.42, 14, 10), paint('#f1ddd0', { rough: 1 }), [0, 0.72, 0], null, [0.95, 0.85, 1.3]);
    out.wool = group(body);
    put(out.wool, ball(0.55, 12, 10), fluff(), [0, 0.72, 0], null, [0.95, 0.85, 1.25]);
    for (let i = 0; i < 12; i++) put(out.wool, ball(0.2, 8, 6), fluff(), [Math.cos(i * 2.1) * 0.37, 0.95 + Math.sin(i * 3.7) * 0.12, Math.sin(i * 1.3) * 0.52]);
    out.legs = legs(g, 0.24, 0.36, 0.44, 0.065, dark());
    const h = head(0.88, 0.56);
    put(h, ball(0.22, 12, 10), dark(), [0, 0.12, 0.2], null, [0.85, 1, 1.15]);
    put(h, ball(0.13, 8, 6), fluff(), [0, 0.34, 0.14]);
    for (const s of [-1, 1]) put(h, ball(0.09, 8, 6), dark(), [s * 0.23, 0.16, 0.12], [0, 0, s * -0.4], [1.6, 0.55, 0.6]);
    eyes(h, 0.1, 0.17, 0.43);
    put(tail(0.8, -0.68), ball(0.12, 8, 6), fluff(), [0, 0, 0]);
  } else if (kind === 'chevre') {
    const coat = paint('#c9b8a2', { rough: 1 });
    put(skin, box(0.46, 0.46, 0.92, 0.2), coat, [0, 0.72, 0]);
    out.legs = legs(g, 0.17, 0.3, 0.54, 0.05, coat);
    put(tail(0.95, -0.46), cone(0.07, 0.24, 6), coat, [0, 0.06, -0.04], [-0.7, 0, 0]);
    const h = head(0.86, 0.38);
    put(h, box(0.2, 0.36, 0.22, 0.08), coat, [0, 0.14, 0.06], [0.45, 0, 0]);
    put(h, box(0.24, 0.24, 0.36, 0.1), coat, [0, 0.34, 0.22]);
    put(h, cone(0.05, 0.18, 6), white(), [0, 0.16, 0.33], [Math.PI, 0, 0]);
    for (const s of [-1, 1]) {
      put(h, cone(0.035, 0.3, 7), paint('#6e5a40'), [s * 0.08, 0.55, 0.1], [-0.7, 0, -s * 0.25]);
      put(h, ball(0.08, 8, 6), coat, [s * 0.19, 0.38, 0.14], null, [1.6, 0.45, 0.7]);
    }
    eyes(h, 0.121, 0.38, 0.31, 0.028);
  } else if (kind === 'cochon' || kind === 'porcelet') {
    const coat = pink();
    put(skin, ball(0.45, 16, 12), coat, [0, 0.6, 0], null, [1, 0.92, 1.35]);
    out.legs = legs(g, 0.24, 0.34, 0.3, 0.085, coat, paint('#b86b7c'));
    const h = head(0.66, 0.5);
    put(h, ball(0.28, 14, 10), coat, [0, 0.06, 0.16]);
    put(h, cyl(0.13, 0.14, 0.14, 12), paint('#e88ea0'), [0, 0.01, 0.45], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      put(h, ball(0.02, 6, 5), dark(), [s * 0.045, 0.01, 0.525]);
      put(h, cone(0.1, 0.2, 4), coat, [s * 0.18, 0.33, 0.14], [0.35, 0, -s * 0.4]);
    }
    eyes(h, 0.12, 0.15, 0.39);
    put(tail(0.72, -0.62), ring(0.09, 0.025, 14), paint('#e88ea0'), [0, 0, -0.04], [0, 0, Math.PI / 2]);
  } else if (kind === 'ane') {
    const coat = paint('#8f8a94', { rough: 1 });
    put(skin, box(0.58, 0.56, 1.15, 0.24), coat, [0, 0.96, 0]);
    put(skin, box(0.5, 0.2, 0.9, 0.1), paint('#e7e2da'), [0, 0.72, 0]);
    out.legs = legs(g, 0.2, 0.4, 0.72, 0.07, coat);
    put(tail(1.16, -0.58), cyl(0.02, 0.02, 0.5, 5), coat, [0, -0.22, -0.04], [0.2, 0, 0]);
    put(out.tail, ball(0.08, 8, 6), dark(), [0, -0.48, -0.09]);
    const h = head(1.12, 0.5);
    put(h, box(0.26, 0.5, 0.3, 0.1), coat, [0, 0.2, 0.08], [0.5, 0, 0]);
    put(h, box(0.3, 0.3, 0.48, 0.12), coat, [0, 0.46, 0.32], [0.25, 0, 0]);
    put(h, box(0.27, 0.24, 0.18, 0.08), paint('#e7e2da'), [0, 0.38, 0.55], [0.25, 0, 0]);
    put(h, box(0.08, 0.42, 0.16, 0.03), dark(), [0, 0.42, -0.02], [0.5, 0, 0]);
    for (const s of [-1, 1]) {
      put(h, cone(0.085, 0.44, 8), coat, [s * 0.13, 0.82, 0.18], [0, 0, -s * 0.28], [1, 1, 0.5]);
      put(h, ball(0.025, 6, 5), dark(), [s * 0.07, 0.38, 0.645]);
    }
    eyes(h, 0.152, 0.54, 0.4);
  } else if (kind === 'poule' || kind === 'coq') {
    const rooster = kind === 'coq', coat = rooster ? paint('#c4552d', { rough: 0.9 }) : white();
    const s = rooster ? 1.18 : 1;
    put(skin, ball(0.2 * s, 12, 10), coat, [0, 0.34 * s, -0.02], null, [0.9, 0.9, 1.25]);
    for (const x of [-1, 1]) put(skin, ball(0.12 * s, 10, 8), rooster ? paint('#8a3a22') : paint('#e8ded0'), [x * 0.15 * s, 0.35 * s, -0.04], null, [0.35, 0.7, 1.2]);
    if (rooster) for (const [i, c] of ['#1f8a6a', '#24406e', '#1f8a6a'].entries()) put(skin, cone(0.06, 0.42, 6), paint(c, { rough: 0.5 }), [(i - 1) * 0.07, 0.56, -0.28], [-0.75 - i * 0.12, 0, (i - 1) * 0.25], [1, 1, 0.45]);
    else put(skin, cone(0.1, 0.2, 8), coat, [0, 0.45, -0.24], [-0.85, 0, 0], [1, 1, 0.5]);
    out.legs = stalks(g, 0.08 * s, 0.2 * s);
    const h = head(0.44 * s, 0.14 * s);
    put(h, cyl(0.07 * s, 0.09 * s, 0.18 * s, 8), rooster ? orange() : coat, [0, 0.05 * s, 0.03], [0.3, 0, 0]);
    put(h, ball(0.11 * s, 10, 8), rooster ? paint('#e0782f') : coat, [0, 0.17 * s, 0.07 * s]);
    put(h, cone(0.045, 0.11, 6), paint('#ffb52e'), [0, 0.16 * s, 0.21 * s], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < (rooster ? 3 : 2); i++) put(h, ball((rooster ? 0.055 : 0.038), 8, 6), paint('#e2475f'), [0, (0.29 - (i % 2) * -0.015) * s, (0.02 + i * 0.05) * s]);
    put(h, ball(0.035, 8, 6), paint('#e2475f'), [0, 0.09 * s, 0.15 * s], null, [0.7, 1.3, 0.7]);
    eyes(h, 0.085 * s, 0.2 * s, 0.13 * s, 0.022);
  } else if (kind === 'poussin') {
    const coat = paint('#ffdc4a', { rough: 1 });
    put(skin, ball(0.1, 10, 8), coat, [0, 0.14, 0], null, [1, 0.9, 1.1]);
    out.legs = stalks(g, 0.04, 0.07);
    const h = head(0.2, 0.05);
    put(h, ball(0.07, 10, 8), coat, [0, 0.04, 0.02]);
    put(h, cone(0.022, 0.05, 5), orange(), [0, 0.035, 0.1], [Math.PI / 2, 0, 0]);
    eyes(h, 0.045, 0.06, 0.068, 0.012);
  } else if (kind === 'canard') {
    const coat = paint('#fdfaf2', { rough: 0.7 });
    put(skin, ball(0.24, 12, 10), coat, [0, 0.14, -0.02], null, [0.85, 0.72, 1.35]);
    put(skin, cone(0.09, 0.22, 8), coat, [0, 0.24, -0.34], [-0.95, 0, 0], [1, 1, 0.55]);
    const h = head(0.2, 0.18);
    put(h, cyl(0.06, 0.08, 0.24, 8), coat, [0, 0.1, 0.03], [0.2, 0, 0]);
    put(h, ball(0.11, 10, 8), coat, [0, 0.25, 0.07]);
    put(h, box(0.11, 0.045, 0.15, 0.015), orange(), [0, 0.22, 0.2]);
    eyes(h, 0.085, 0.28, 0.13, 0.022);
  } else if (kind === 'lapin') {
    const coat = paint(g.id % 3 === 0 ? '#f4f1ea' : g.id % 3 === 1 ? '#b59a7c' : '#8d8694', { rough: 1 });
    put(skin, ball(0.19, 12, 10), coat, [0, 0.21, -0.03], null, [0.95, 0.95, 1.2]);
    out.legs = legs(g, 0.09, 0.11, 0.1, 0.035, coat, coat);
    put(tail(0.25, -0.26), ball(0.07, 8, 6), white(), [0, 0, 0]);
    const h = head(0.3, 0.13);
    put(h, ball(0.13, 12, 10), coat, [0, 0.07, 0.07]);
    for (const s of [-1, 1]) {
      put(h, ball(0.05, 8, 6), coat, [s * 0.06, 0.31, 0.02], [-0.15, 0, -s * 0.18], [0.85, 3.2, 0.5]);
      put(h, ball(0.028, 8, 6), pink(), [s * 0.06, 0.31, 0.046], [-0.15, 0, -s * 0.18], [0.8, 3.4, 0.4]);
    }
    put(h, ball(0.022, 6, 5), pink(), [0, 0.07, 0.2]);
    eyes(h, 0.075, 0.11, 0.17, 0.022);
  } else if (kind === 'chien') {
    const coat = paint('#b9763c', { rough: 1 });
    put(skin, box(0.36, 0.36, 0.74, 0.16), coat, [0, 0.5, 0]);
    put(skin, box(0.3, 0.2, 0.24, 0.09), white(), [0, 0.46, 0.3]);
    out.legs = legs(g, 0.13, 0.26, 0.36, 0.055, coat, white());
    put(tail(0.64, -0.37), cyl(0.028, 0.045, 0.36, 7), coat, [0, 0.14, -0.08], [-0.55, 0, 0]);
    const h = head(0.66, 0.34);
    put(h, ball(0.19, 12, 10), coat, [0, 0.14, 0.1]);
    put(h, box(0.16, 0.13, 0.2, 0.055), white(), [0, 0.09, 0.29]);
    put(h, ball(0.045, 8, 6), dark(), [0, 0.12, 0.4]);
    for (const s of [-1, 1]) put(h, ball(0.09, 8, 6), paint('#7a4a22', { rough: 1 }), [s * 0.19, 0.14, 0.06], [0, 0, s * 0.35], [0.45, 1.5, 0.9]);
    eyes(h, 0.075, 0.2, 0.26, 0.028);
  } else {
    const coat = paint('#f09a3e', { rough: 1 });
    put(skin, box(0.24, 0.24, 0.52, 0.11), coat, [0, 0.32, 0]);
    for (const z of [-0.12, 0.04, 0.18]) put(skin, box(0.25, 0.1, 0.05, 0.02), paint('#c46a20'), [0, 0.4, z]);
    out.legs = legs(g, 0.08, 0.18, 0.23, 0.036, coat, white());
    put(tail(0.4, -0.26), cyl(0.03, 0.035, 0.42, 7), coat, [0, 0.19, -0.05], [-0.25, 0, 0]);
    const h = head(0.42, 0.24);
    put(h, ball(0.14, 12, 10), coat, [0, 0.1, 0.06]);
    put(h, ball(0.065, 8, 6), white(), [0, 0.06, 0.17], null, [1.2, 0.8, 0.8]);
    put(h, ball(0.02, 6, 5), pink(), [0, 0.085, 0.228]);
    for (const s of [-1, 1]) put(h, cone(0.055, 0.12, 4), coat, [s * 0.085, 0.24, 0.05], [0, 0, -s * 0.25]);
    eyes(h, 0.058, 0.13, 0.175, 0.022);
  }
  // Les pièces d'un même membre sont soudées : trente animaux ne pèsent pas lourd à dessiner.
  for (const part of [skin, out.head, out.wool, out.tail, ...out.legs]) if (part) bake(part);
  return out;
}

// ---------- Le décor ----------
function scenery(ctx, c, x0, x1, z0, z1) {
  const at = (dx, dz) => [c.x + dx, c.z + dz];
  const lawn = paint('#6c9a47', { rough: 1 }), r = rng(933);
  patch(ctx, c.x, c.z, 36, 40, paint('#97734c', { rough: 1 }), 0.02);
  for (const [dx, dz, w, d, pair] of [
    [-13, 11.5, 9.6, 16.6, lawn], [-1.5, 11.25, 12.6, 17.1, lawn], [11.5, 6.75, 12.6, 8.1, lawn], [-1.5, -11.25, 12.6, 17.1, paint('#c9a85a', { rough: 1 })], [11.5, -11.25, 12.6, 17.1, lawn],
  ]) patch(ctx, ...at(dx, dz), w, d, pair, 0.035);
  patch(ctx, c.x, c.z, 36, 4.4, paint('#cbb08a', { rough: 1 }), 0.045);
  for (let i = 0; i < 260; i++) {
    const [x, z] = at(-17.5 + r() * 35, (r() < 0.5 ? -1 : 1) * (2.8 + r() * 16.8));
    put(ctx.still, cone(0.05 + r() * 0.04, 0.14 + r() * 0.12, 4), paint(r() < 0.5 ? '#8fbf4f' : '#e3c25a', { rough: 1 }), [x, 0.1, z]);
  }
  // Les clôtures : « a » et « b » sont les deux bouts, « gaps » les passages (le long de la clôture).
  const fence = (ax, az, bx, bz, gaps = []) => {
    const along = az === bz, from = along ? ax : az, to = along ? bx : bz;
    let start = from;
    for (const [g0, g1] of [...gaps, [to, to]]) {
      if (g0 - start > 0.3) {
        const [x, z] = along ? at(start, az) : at(ax, start), [x2, z2] = along ? at(g0, az) : at(ax, g0);
        railing(ctx, x, z, x2, z2);
      }
      start = g1;
    }
  };
  fence(-18, -20, 18, -20);
  fence(-18, 20, 18, 20);
  fence(-18, -20, -18, 20);
  fence(18, -20, 18, 20, [[-2.6, 2.6]]);
  fence(-18, 3, -8, 3, [[-14.6, -11.4]]);
  fence(-8, 3, -8, 20);
  fence(-8, 2.5, 5, 2.5, [[-3.4, 0.2]]);
  fence(5, 2.5, 5, 20);
  fence(5, 2.5, 18, 2.5, [[9.4, 12.8]]);
  fence(5, 11, 18, 11, [[6.4, 9.2], [13, 15.8]]);
  fence(11, 11, 11, 20);
  fence(-8, -2.5, 5, -2.5, [[-3.4, 0.2]]);
  fence(-8, -20, -8, -2.5);
  fence(5, -20, 5, -2.5);
  fence(5, -2.5, 18, -2.5, [[9.4, 12.8]]);
  // La grange et son silo.
  const [bx, bz] = at(-13, -13);
  put(ctx.still, box(8, 4, 7), paint('#c0453a', { rough: 0.85 }), [bx, 2, bz]);
  for (const side of [-1, 1]) {
    put(ctx.still, box(5, 0.25, 7.7), paint('#5a4a52', { rough: 0.9 }), [bx + side * 2.1, 5.1, bz], [0, 0, -side * 0.52]);
    put(ctx.still, box(1.1, 1.1, 0.12), paint('#f4e6c8'), [bx + side * 2.7, 2.2, bz + 3.54]);
    put(ctx.still, box(0.9, 0.9, 0.16), paint('#2b3350'), [bx + side * 2.7, 2.2, bz + 3.55]);
  }
  put(ctx.still, box(2.6, 2.8, 0.15), paint('#f4e6c8'), [bx, 1.4, bz + 3.55]);
  for (const a of [0.75, -0.75]) put(ctx.still, box(0.18, 3.6, 0.06), paint('#c0453a'), [bx, 1.4, bz + 3.66], [0, 0, a]);
  put(ctx.still, cyl(0.04, 0.04, 1.2, 6), dark(), [bx, 6.9, bz]);
  put(ctx.still, box(0.7, 0.08, 0.04), gold(), [bx, 7.3, bz]);
  put(ctx.still, cone(0.14, 0.28, 4), gold(), [bx + 0.45, 7.3, bz], [0, 0, -Math.PI / 2]);
  ctx.solids.push({ x: bx, z: bz, hw: 4.1, hd: 3.6, tall: 6 });
  const [sx, sz] = at(-16.3, -18.3);
  put(ctx.still, cyl(1.4, 1.4, 6, 20), paint('#d9dee6', { rough: 0.4, metal: 0.5 }), [sx, 3, sz]);
  put(ctx.still, ball(1.4, 20, 10), paint('#c0453a'), [sx, 6, sz], null, [1, 0.7, 1]);
  for (let i = 1; i < 5; i++) put(ctx.still, ring(1.43, 0.05, 28), dark(), [sx, i * 1.3, sz]);
  ctx.solids.push({ x: sx, z: sz, r: 1.5, tall: 7 });
  // Les bottes de paille.
  for (let i = 0; i < 6; i++) {
    const [x, z] = at(-12 + (i % 3) * 1.3, -18.4);
    put(ctx.still, cyl(0.6, 0.6, 1, 16), straw(), [x, 0.6 + Math.floor(i / 3) * 1.05, z], [Math.PI / 2, 0, 0]);
  }
  ctx.solids.push({ x: c.x - 10.7, z: c.z - 18.4, hw: 2, hd: 0.7 });
  // Le poulailler sur pilotis, avec son échelle.
  const [px, pz] = at(-1.5, -18);
  for (const dx of [-1.1, 1.1]) for (const dz of [-0.7, 0.7]) put(ctx.still, cyl(0.08, 0.08, 0.7, 7), wood(), [px + dx, 0.35, pz + dz]);
  put(ctx.still, box(2.6, 1.3, 1.8, 0.05), paint('#e8b23e'), [px, 1.35, pz]);
  for (const side of [-1, 1]) put(ctx.still, box(3, 0.12, 1.3), paint('#c0453a'), [px, 2.3, pz + side * 0.5], [side * 0.55, 0, 0]);
  put(ctx.still, box(0.5, 0.6, 0.06), dark(), [px, 1.1, pz + 0.92]);
  put(ctx.still, box(0.55, 0.07, 1.5), wood(), [px, 0.42, pz + 1.5], [0.6, 0, 0]);
  for (let i = 0; i < 4; i++) put(ctx.still, box(0.55, 0.05, 0.08), dark(), [px, 0.14 + i * 0.18, pz + 2.02 - i * 0.28]);
  ctx.solids.push({ x: px, z: pz, hw: 1.4, hd: 1.1, tall: 2.6 });
  // Le clapier, la niche et la botte du chat.
  const [hx, hz] = at(7.8, -18.6);
  put(ctx.still, box(3, 0.9, 1.2, 0.04), wood(), [hx, 0.85, hz]);
  put(ctx.still, box(3.2, 0.12, 1.4), paint('#5a4a52'), [hx, 1.36, hz]);
  for (let i = 0; i < 12; i++) put(ctx.still, cyl(0.015, 0.015, 0.62, 4), white(), [hx - 1.3 + i * 0.236, 0.85, hz + 0.62]);
  for (const dx of [-1.35, 1.35]) put(ctx.still, box(0.12, 0.42, 1.1), dark(), [hx + dx, 0.2, hz]);
  ctx.solids.push({ x: hx, z: hz, hw: 1.6, hd: 0.7 });
  const [kx, kz] = at(15.8, -18.3);
  put(ctx.still, box(1.5, 1, 1.4, 0.05), paint('#3f7fd8'), [kx, 0.5, kz]);
  for (const side of [-1, 1]) put(ctx.still, box(1.1, 0.1, 1.6), paint('#c0453a'), [kx + side * 0.42, 1.26, kz], [0, 0, -side * 0.7]);
  put(ctx.still, box(0.6, 0.7, 0.06), dark(), [kx, 0.36, kz + 0.72]);
  ctx.solids.push({ x: kx, z: kz, hw: 0.85, hd: 0.8 });
  const [cx, cz] = at(12, -18.6);
  put(ctx.still, box(1.4, 0.6, 0.9, 0.12), straw(), [cx, 0.3, cz]);
  ctx.solids.push({ x: cx, z: cz, hw: 0.75, hd: 0.5 });
  // Les abreuvoirs.
  for (const [dx, dz] of [[-16.2, 18.6], [-5.8, 18.6], [15.8, 4]]) {
    const [x, z] = at(dx, dz);
    put(ctx.still, box(2, 0.5, 0.7, 0.08), wood(), [x, 0.25, z]);
    put(ctx.still, box(1.8, 0.04, 0.52, 0.01), paint('#5fc0ea', { rough: 0.1, metal: 0.3 }), [x, 0.5, z]);
    ctx.solids.push({ x, z, hw: 1.05, hd: 0.4, h: 0.55 });
  }
  // La boue des cochons et la mare des canards.
  disc(ctx, ...at(8, 16), 2.3, paint('#5e4228', { rough: 0.4 }), 0.055);
  disc(ctx, ...at(14.5, 15.5), 2.7, paint('#3a9fd2', { rough: 0.08, metal: 0.35 }), 0.06);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    put(ctx.still, ball(0.16 + r() * 0.12, 8, 6), paint('#9c94ae', { rough: 1 }), [c.x + 14.5 + Math.cos(a) * 2.8, 0.06, c.z + 15.5 + Math.sin(a) * 2.8], null, [1, 0.6, 1]);
  }
  banner(ctx, x1 + 0.3, c.z, 'La Ferme', '#8a5a2a', Math.PI / 2, 6.4);
}

export function farm(ctx) {
  const c = FETE.ferme, x0 = c.x - 18, x1 = c.x + 18, z0 = c.z - 20, z1 = c.z + 20;
  scenery(ctx, c, x0, x1, z0, z1);
  const r = rng(4071);
  const pen = (a, b, d, e) => ({ x0: c.x + a, x1: c.x + b, z0: c.z + d, z1: c.z + e });
  const PENS = {
    paddock: pen(-17.2, -8.8, 3.8, 19.2), vaches: pen(-7.2, 4.2, 3.4, 19.2), moutons: pen(5.8, 17.2, 3.3, 10.2), cochons: pen(5.8, 10.2, 11.8, 19.2),
    mare: { x: c.x + 14.5, z: c.z + 15.5, r: 2.2, water: true }, poules: pen(-7.2, 4.2, -15.4, -3.4), petits: pen(5.8, 17.2, -16.4, -3.4),
  };
  // Les abreuvoirs : les animaux les contournent.
  const blocks = [[-16.2, 18.6, 1.1], [-5.8, 18.6, 1.1], [15.8, 4, 1.1]].map(([dx, dz, rad]) => ({ x: c.x + dx, z: c.z + dz, r: rad }));
  const inside = (p, x, z, m) => (p.r
    ? (() => {
      const d = Math.hypot(x - p.x, z - p.z), k = d > p.r - m ? (p.r - m) / d : 1;
      return [p.x + (x - p.x) * k, p.z + (z - p.z) * k];
    })()
    : [clamp(x, p.x0 + m, p.x1 - m), clamp(z, p.z0 + m, p.z1 - m)]);
  const anywhere = (p, m) => (p.r
    ? inside(p, p.x + (r() - 0.5) * 2 * p.r, p.z + (r() - 0.5) * 2 * p.r, m)
    : [p.x0 + m + r() * (p.x1 - p.x0 - 2 * m), p.z0 + m + r() * (p.z1 - p.z0 - 2 * m)]);

  const animals = [];
  const add = (kind, where, horse = null) => {
    const spec = SPECIES[kind], p = PENS[where];
    const g = group(ctx.moving);
    let parts;
    if (horse) {
      const h = new Horse(horse);
      h.group.scale.setScalar(kind === 'poney' ? 0.68 : 0.92);
      g.add(h.group);
      parts = { horse: h, body: h.group, head: null, legs: [], wool: null, tail: null };
    } else parts = model(kind, g);
    const [x, z] = anywhere(p, spec.r + 0.3);
    const a = { kind, spec, g, parts, pen: p, x, z, y: 0, heading: r() * 6.28, target: null, wait: r() * 4, phase: r() * 6.28, gait: 0, moving: 0, happy: 0, eating: 0, brushed: 0, follow: 0, leader: null, act: null, holder: null, rider: null, fedAt: -99, ready: 0, egg: 0 };
    g.position.set(x, 0, z);
    g.rotation.y = a.heading;
    animals.push(a);
    return a;
  };
  add('cheval', 'paddock', { coat: '#7a4a2a', mane: '#20140c', sock: '#f2ece2' });
  add('poney', 'paddock', { coat: '#d9a86c', mane: '#fff1cf', tack: true, blanket: '#3f7fd8' });
  add('ane', 'paddock');
  for (const k of ['vache', 'vache', 'veau']) add(k, 'vaches');
  for (const k of ['mouton', 'mouton', 'agneau', 'chevre', 'chevre']) add(k, 'moutons');
  for (const k of ['cochon', 'cochon', 'porcelet', 'porcelet']) add(k, 'cochons');
  for (let i = 0; i < 3; i++) add('canard', 'mare');
  for (const k of ['poule', 'poule', 'poule', 'poule', 'coq', 'poussin', 'poussin', 'poussin', 'poussin']) add(k, 'poules');
  for (const k of ['lapin', 'lapin', 'lapin', 'chien', 'chat']) add(k, 'petits');

  // ---------- Les objets et les petits éclats ----------
  const prop = (make) => {
    const g = group(ctx.moving);
    make(g);
    g.visible = false;
    return g;
  };
  const FOODS = {
    hay: (g) => { for (let i = 0; i < 16; i++) put(g, box(0.34, 0.025, 0.025, 0.006), straw(), [Math.cos(i * 2.4) * 0.14, 0.03 + (i % 5) * 0.025, Math.sin(i * 1.7) * 0.14], [0, i * 1.3, 0]); },
    leaves: (g) => { for (let i = 0; i < 10; i++) put(g, ball(0.09, 6, 4), paint(i % 2 ? '#4f9a3a' : '#79bd4a'), [Math.cos(i * 2.4) * 0.16, 0.04 + (i % 3) * 0.03, Math.sin(i * 2.4) * 0.16], [0, i, 0.4], [1, 0.25, 0.6]); },
    grain: (g) => { for (let i = 0; i < 26; i++) put(g, ball(0.022, 5, 4), paint('#f0cf58'), [Math.cos(i * 2.4) * 0.22 * ((i % 7) / 6), 0.02, Math.sin(i * 2.4) * 0.22 * ((i % 7) / 6)]); },
    scraps: (g) => {
      put(g, cyl(0.2, 0.15, 0.1, 14), paint('#8b4fc4'), [0, 0.05, 0]);
      for (let i = 0; i < 9; i++) put(g, box(0.07, 0.05, 0.07, 0.015), paint(['#e2475f', '#8fbf4f', '#ffb52e'][i % 3]), [Math.cos(i * 2.4) * 0.09, 0.12, Math.sin(i * 2.4) * 0.09], [0, i, 0]);
    },
    carrot: (g) => {
      put(g, cone(0.055, 0.32, 8), orange(), [0, 0.06, 0], [Math.PI / 2, 0, 0.5]);
      for (let i = 0; i < 3; i++) put(g, cone(0.025, 0.16, 5), paint('#4f9a3a'), [(i - 1) * 0.03, 0.08, -0.2], [-1.3, (i - 1) * 0.5, 0]);
    },
    apple: (g) => { put(g, ball(0.09, 10, 8), paint('#e2475f', { rough: 0.3 }), [0, 0.09, 0]); put(g, cyl(0.008, 0.008, 0.07, 4), wood(), [0, 0.2, 0]); },
    bread: (g) => { for (let i = 0; i < 6; i++) put(g, box(0.09, 0.05, 0.08, 0.025), paint('#d9a05a'), [Math.cos(i * 2.4) * 0.2, 0.08, Math.sin(i * 2.4) * 0.2], [0, i, 0]); },
    bottle: (g) => {
      put(g, cyl(0.07, 0.07, 0.24, 10), white(), [0, 0.55, 0], [-1.1, 0, 0]);
      put(g, cone(0.04, 0.1, 8), pink(), [0, 0.63, -0.14], [-1.1, 0, 0]);
    },
    milk: (g) => { put(g, cyl(0.17, 0.12, 0.08, 14), paint('#3f7fd8'), [0, 0.04, 0]); put(g, cyl(0.14, 0.14, 0.02, 14), white(), [0, 0.085, 0]); },
  };
  const foods = Object.fromEntries(Object.entries(FOODS).map(([k, make]) => [k, Array.from({ length: 2 }, () => ({ g: prop(make), owner: null }))]));
  const serve = (a) => {
    const slots = foods[a.spec.food[1]], slot = slots.find((s) => !s.g.visible) ?? slots[0];
    slot.owner = a;
    slot.g.visible = true;
    const reach = a.spec.reach;
    slot.g.position.set(a.x + Math.sin(a.heading) * reach, a.pen.water ? 0.06 : 0, a.z + Math.cos(a.heading) * reach);
  };

  const bucket = prop((g) => {
    put(g, cyl(0.2, 0.15, 0.3, 14), paint('#c9d0dc', { rough: 0.3, metal: 0.7 }), [0, 0.15, 0]);
    put(g, ring(0.2, 0.02, 20), dark(), [0, 0.3, 0]);
  });
  const milk = put(bucket, cyl(0.17, 0.17, 0.02, 14), white(), [0, 0.31, 0]);
  const eggProp = prop((g) => put(g, ball(0.09, 10, 8), paint('#fff4e0', { rough: 0.4 }), [0, 0, 0], null, [1, 1.3, 1]));
  const ballProp = prop((g) => put(g, ball(0.11, 12, 10), paint('#e2475f', { rough: 0.4 }), [0, 0, 0]));
  const yarn = prop((g) => {
    put(g, ball(0.13, 10, 8), paint('#8b4fc4', { rough: 1 }), [0, 0, 0]);
    for (let i = 0; i < 4; i++) put(g, ring(0.133, 0.012, 18), paint('#b98ae8'), [0, 0, 0], [i * 0.8, 0, i * 1.1]);
  });

  // Les éclats : cœurs, gouttes, flocons de laine et bulles.
  const BITS = {
    heart: () => (g) => { for (const s of [-1, 1]) put(g, ball(0.06, 8, 6), paint('#ff5c8a', { glow: [0.4, 1] }), [s * 0.042, 0.025, 0]); put(g, cone(0.095, 0.13, 4), paint('#ff5c8a', { glow: [0.4, 1] }), [0, -0.05, 0], [Math.PI, Math.PI / 4, 0], [1, 1, 0.6]); },
    drop: () => (g) => put(g, ball(0.045, 6, 5), paint('#7fd0ff', { rough: 0.1, glow: [0.3, 0.7] }), [0, 0, 0], null, [1, 1.6, 1]),
    tuft: () => (g) => put(g, ball(0.09, 7, 5), fluff(), [0, 0, 0]),
    bubble: () => (g) => put(g, ball(0.05, 7, 5), paint('#dff4ff', { glow: [0.5, 0.8] }), [0, 0, 0]),
  };
  const sparks = Object.fromEntries(Object.entries(BITS).map(([k, make]) => [k, { next: 0, list: Array.from({ length: k === 'heart' ? 14 : 24 }, () => ({ g: prop(make()), life: 0, v: new THREE.Vector3(), fall: 0 })) }]));
  const burst = (kind, x, y, z, n, { spread = 0.5, up = 1, fall = 0, life = 1.2 } = {}) => {
    const set = sparks[kind];
    for (let i = 0; i < n; i++) {
      const s = set.list[set.next++ % set.list.length];
      s.g.position.set(x + (r() - 0.5) * spread, y + (r() - 0.5) * 0.2, z + (r() - 0.5) * spread);
      s.v.set((r() - 0.5) * spread, up * (0.5 + r() * 0.6), (r() - 0.5) * spread);
      s.fall = fall;
      s.life = life * (0.7 + r() * 0.6);
      s.g.visible = true;
    }
  };
  const top = (a) => ({ cheval: 2.1, poney: 1.6, vache: 1.9, veau: 1.3, mouton: 1.45, chevre: 1.5, ane: 2, cochon: 1.2 }[a.kind] ?? 0.75);
  const hearts = (a, n = 4) => burst('heart', a.x, a.y + top(a), a.z, n, { up: 0.8 });

  // ---------- Les corvées ----------
  let done = {};
  const goals = () => CHORES.map(([key, label, goal]) => `${label} : ${done[key] ?? 0} sur ${goal}`);
  // Rend la fin de phrase à dire, et donne la récompense quand tout est fait.
  const count = (guest, key) => {
    const [, label, goal] = CHORES.find((k) => k[0] === key);
    if ((done[key] ?? 0) >= goal) return '';
    done[key] = (done[key] ?? 0) + 1;
    if (CHORES.every(([k, , g]) => (done[k] ?? 0) >= g)) {
      done = {};
      ctx.open('reward', guest, { n: 40, text: 'Toutes les corvées sont faites. Le fermier vous remercie.' });
    }
    return ` ${label} : ${Math.min(goal, done[key] ?? goal)} sur ${goal}.`;
  };
  const say = (guest, text) => ctx.open('toast', guest, text);
  const [bx, bz] = [x1 + 1.7, c.z + 5.4];
  put(ctx.still, cyl(0.07, 0.09, 1.3, 8), wood(), [bx, 0.65, bz]);
  const plate = board('Corvées', '#8a5a2a', 1.5, 0.6);
  plate.position.set(bx, 1.55, bz);
  plate.rotation.y = Math.PI / 2;
  ctx.root.add(plate);
  ctx.solids.push({ x: bx, z: bz, r: 0.2 });
  spot(ctx, bx + 0.9, bz, 'Voir les corvées de la ferme', 'Voir', (guest) => ctx.open('menu', guest, {
    title: 'Les corvées de la ferme',
    text: 'Faites les quatre corvées pour gagner 40 jetons. Près d’un animal, la croix propose ce que vous pouvez faire.',
    items: goals().map((label) => ({ label, sub: '', run: () => {} })),
  }), 1.2);

  // ---------- Les actions ----------
  const who = new Map(); // ce que fait chaque promeneur : porter un animal, ou monter le poney.
  const state = (walk) => who.get(walk) ?? who.set(walk, {}).get(walk);
  const face = (a, pos) => { a.turnTo = Math.atan2(pos.x - a.x, pos.z - a.z); };
  const busy = (a, guest) => {
    if (!a.act) return false;
    say(guest, 'Un instant, l’animal est déjà occupé.');
    return true;
  };

  const feed = (a, walk, guest, time) => {
    if (busy(a, guest)) return;
    serve(a);
    a.eating = 3.5;
    a.target = null;
    sound.hiss(0.25, { freq: 2200, gain: 0.14 });
    setTimeout(() => sound.animal(a.kind), 500);
    const meal = time - a.fedAt > 25;
    if (meal) a.fedAt = time;
    hearts(a, 3);
    say(guest, `Vous donnez ${a.spec.food[0]} ${a.spec.a}.${meal ? count(guest, 'repas') : ''}`);
  };
  const pet = (a, walk, guest) => {
    a.happy = 1.6;
    if (!a.holder && !a.rider) face(a, walk.pos);
    sound.animal(a.kind);
    hearts(a);
    say(guest, `Vous caressez ${a.spec.name}.`);
    ctx.open('animal', guest, a.kind);
  };
  const call = (a, walk, guest) => {
    if (a.follow > 0) {
      a.follow = 0;
      say(guest, `Vous laissez ${a.spec.name} tranquille.`);
      return;
    }
    a.follow = 18;
    a.leader = walk;
    a.act = null;
    a.happy = 0.7;
    sound.voice('youhou');
    setTimeout(() => sound.animal(a.kind), 600);
    say(guest, `Vous appelez ${a.spec.name}, qui vient vers vous.`);
  };
  const carry = (a, walk, guest) => {
    a.holder = walk;
    a.act = a.target = null;
    a.follow = 0;
    walk.stance = { kind: 'carry', wide: clamp(a.spec.r * 0.55, 0.09, 0.2) };
    state(walk).carry = { a, stance: walk.stance };
    sound.animal(a.kind);
    say(guest, `Vous prenez ${a.spec.name} dans les bras. Croix vers le bas pour reposer.`);
  };
  const release = (walk, guest) => {
    const held = state(walk).carry;
    if (!held) return;
    const a = held.a;
    delete state(walk).carry;
    a.holder = null;
    if (walk.stance === held.stance) walk.stance = null;
    const x = walk.pos.x + Math.sin(walk.facing) * 0.7, z = walk.pos.z + Math.cos(walk.facing) * 0.7;
    const [px, pz] = inside(a.pen, x, z, a.spec.r + 0.15);
    // Posé hors de chez lui, il y retourne d'un bond.
    if (Math.hypot(px - x, pz - z) > 0.2) a.act = { name: 'leap', t: 0, dur: 0.8, from: [x, z], to: [px, pz], height: 1.6 };
    else [a.x, a.z] = [px, pz];
    a.y = 0;
    if (guest) say(guest, `Vous reposez ${a.spec.name}.`);
  };
  // Sur le poney : le manche le conduit dans l'enclos, A ou la croix vers le bas pour descendre.
  const mount = (a, walk, guest) => {
    a.rider = walk;
    a.act = a.target = null;
    a.follow = 0;
    const paddock = a.pen;
    const stance = {
      kind: 'pony',
      bounce: 0,
      drive: (dt, input, w) => {
        if (input.jump) return void dismount(w, guest);
        const push = Math.min(1, Math.hypot(input.mx, input.my));
        a.moving = 0;
        if (push > 0.2) {
          const sin = Math.sin(w.camYaw), cos = Math.cos(w.camYaw);
          const want = Math.atan2(input.mx * cos - input.my * sin, -input.mx * sin - input.my * cos);
          a.heading += wrap(want - a.heading) * Math.min(1, dt * 4);
          const speed = 3.2 * push, [x, z] = inside(paddock, a.x + Math.sin(a.heading) * speed * dt, a.z + Math.cos(a.heading) * speed * dt, 0.7);
          a.moving = Math.hypot(x - a.x, z - a.z) / Math.max(dt, 1e-4);
          [a.x, a.z] = [x, z];
        }
        stance.bounce = a.parts.horse.body.position.y * 0.68;
        w.pos.set(a.x, 0, a.z);
        w.facing = a.heading;
      },
    };
    walk.stance = stance;
    walk.pos.set(a.x, 0, a.z);
    walk.facing = a.heading;
    state(walk).ride = { a, stance };
    sound.animal('poney');
    say(guest, 'En selle ! Le manche guide le poney, A pour descendre.');
  };
  const dismount = (walk, guest) => {
    const ride = state(walk).ride;
    if (!ride) return;
    delete state(walk).ride;
    ride.a.rider = null;
    ride.a.wait = 4;
    if (walk.stance === ride.stance) {
      walk.stance = null;
      const [x, z] = inside(ride.a.pen, ride.a.x + Math.cos(ride.a.heading) * 1.2, ride.a.z - Math.sin(ride.a.heading) * 1.2, 0.3);
      walk.pos.set(x, 0, z);
      if (guest) say(guest, 'Vous descendez du poney.');
    }
  };

  const special = (a, walk, guest, time) => {
    if (a.kind === 'agneau' || a.kind === 'porcelet' || a.kind === 'poussin' || a.kind === 'lapin') return carry(a, walk, guest);
    if (a.kind === 'poney') return mount(a, walk, guest);
    if (busy(a, guest)) return;
    a.target = null;
    a.follow = 0;
    if (a.kind === 'vache') {
      if (time < a.ready) return say(guest, 'La vache vient d’être traite. Revenez dans un moment.');
      a.act = { name: 'milk', t: 0, dur: 2.8, guest };
      sound.animal('vache');
    } else if (a.kind === 'mouton') {
      if (time < a.ready) return say(guest, 'La laine n’a pas encore repoussé.');
      a.act = { name: 'shear', t: 0, dur: 1.8, guest };
      sound.animal('mouton');
    } else if (a.kind === 'veau' || a.kind === 'ane') {
      a.brushed = 2.6;
      sound.hiss(0.6, { freq: 4200, gain: 0.12 });
      hearts(a, 3);
      say(guest, `Vous brossez ${a.spec.name}.`);
    } else if (a.kind === 'chevre') {
      a.act = { name: 'jump', t: 0, dur: 1.2 };
      sound.animal('chevre');
      say(guest, 'Hop ! Quel saut.');
    } else if (a.kind === 'cochon') {
      a.act = { name: 'wash', t: 0, dur: 3 };
      sound.splash();
      setTimeout(() => sound.animal('cochon'), 700);
      say(guest, 'Une bonne douche : le cochon se roule de joie.');
    } else if (a.kind === 'cheval') {
      const p = a.pen;
      a.act = { name: 'trot', t: 0, dur: 30, at: 0, path: [[p.x1 - 1.2, p.z0 + 1.2], [p.x1 - 1.2, p.z1 - 2.2], [p.x0 + 1.2, p.z1 - 2.2], [p.x0 + 1.2, p.z0 + 1.2], [(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2]] };
      sound.animal('cheval');
      say(guest, 'Le cheval part au trot faire le tour de l’enclos.');
    } else if (a.kind === 'poule') {
      if (time < a.ready) return say(guest, 'Pas d’œuf pour l’instant. Revenez dans un moment.');
      a.act = { name: 'egg', t: 0, dur: 2.2, guest };
      sound.animal('poule');
    } else if (a.kind === 'coq') {
      a.act = { name: 'crow', t: 0, dur: 1.9 };
      sound.animal('coq');
      say(guest, 'Cocorico !');
    } else if (a.kind === 'canard') {
      a.act = { name: 'dive', t: 0, dur: 2.4 };
      sound.splash();
      say(guest, 'Plouf ! Le canard plonge la tête la première.');
    } else if (a.kind === 'chien') {
      const f = walk.facing, [x, z] = inside(a.pen, walk.pos.x + Math.sin(f) * 7, walk.pos.z + Math.cos(f) * 7, 0.6);
      walk.perform?.(0);
      a.act = { name: 'fetch', t: 0, dur: 20, step: 'fly', from: [walk.pos.x, walk.pos.z], to: [x, z], walk, guest };
      ballProp.visible = true;
      say(guest, 'La balle est partie, le chien s’élance.');
    } else if (a.kind === 'chat') {
      const [x, z] = anywhere(a.pen, 0.8);
      a.act = { name: 'yarn', t: 0, dur: 6, from: [walk.pos.x, walk.pos.z], to: [x, z] };
      yarn.visible = true;
      sound.animal('chat');
      say(guest, 'La pelote roule, le chat la prend en chasse.');
    }
  };

  // Avance vers un point ; rend vrai une fois arrivé.
  const go = (a, x, z, speed, dt, near = 0.15) => {
    const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz);
    if (d < near) return true;
    const turn = wrap(Math.atan2(dx, dz) - a.heading);
    a.heading += turn * Math.min(1, dt * 6);
    const step = Math.min(d, speed * dt * Math.max(0, Math.cos(turn)));
    a.x += Math.sin(a.heading) * step;
    a.z += Math.cos(a.heading) * step;
    a.moving = step / Math.max(dt, 1e-4);
    return false;
  };

  const perform = (a, dt, time) => {
    const act = a.act, k = Math.min(1, (act.t += dt) / act.dur);
    if (act.name === 'milk') {
      const side = a.heading + Math.PI / 2;
      bucket.visible = true;
      bucket.position.set(a.x + Math.sin(side) * 0.55 - Math.sin(a.heading) * 0.35, 0, a.z + Math.cos(side) * 0.55 - Math.cos(a.heading) * 0.35);
      milk.position.y = 0.04 + k * 0.26;
      if (Math.floor(act.t * 3) !== Math.floor((act.t - dt) * 3)) sound.hiss(0.14, { freq: 3000 + r() * 800, gain: 0.1 });
      if (k === 1) {
        bucket.visible = false;
        a.ready = time + 40;
        hearts(a, 3);
        say(act.guest, `Un seau de lait frais.${count(act.guest, 'lait')}`);
      }
    } else if (act.name === 'shear') {
      if (Math.floor(act.t * 9) !== Math.floor((act.t - dt) * 9)) {
        burst('tuft', a.x, 1, a.z, 2, { spread: 0.9, up: 1.2, fall: 5, life: 0.9 });
        sound.click(0.6);
      }
      a.parts.wool.scale.setScalar(Math.max(0.01, 1 - k));
      a.parts.wool.position.y = k * 0.7;
      if (k === 1) {
        a.parts.wool.visible = false;
        a.ready = time + 45;
        say(act.guest, `Une belle toison de laine.${count(act.guest, 'laine')}`);
      }
    } else if (act.name === 'jump') {
      a.y = Math.sin(k * Math.PI) * 1.3;
      a.heading += dt * (Math.PI * 2 / act.dur);
    } else if (act.name === 'leap') {
      a.x = act.from[0] + (act.to[0] - act.from[0]) * k;
      a.z = act.from[1] + (act.to[1] - act.from[1]) * k;
      a.y = Math.sin(k * Math.PI) * act.height;
    } else if (act.name === 'wash') {
      if (k < 0.8) burst('drop', a.x, 1.9, a.z, 2, { spread: 0.8, up: 0, fall: 8, life: 0.55 });
      if (k === 1) hearts(a);
    } else if (act.name === 'trot') {
      const [x, z] = act.path[act.at];
      if (go(a, x, z, 3.6, dt, 0.5) && ++act.at >= act.path.length) {
        a.act = null;
        a.wait = 3;
        hearts(a, 3);
        return;
      }
    } else if (act.name === 'egg') {
      if (act.t > 0.9) {
        eggProp.visible = true;
        eggProp.position.set(a.x - Math.sin(a.heading) * 0.34, 0.12 + Math.max(0, act.t - 1.5) * 1.6, a.z - Math.cos(a.heading) * 0.34);
      }
      if (k === 1) {
        eggProp.visible = false;
        a.ready = time + 30;
        sound.note(9, 0.2);
        say(act.guest, `Un œuf tout chaud dans le panier.${count(act.guest, 'oeufs')}`);
      }
    } else if (act.name === 'dive') {
      if (Math.floor(act.t * 6) !== Math.floor((act.t - dt) * 6)) burst('bubble', a.x, 0.15, a.z, 2, { spread: 0.5, up: 0.5, life: 0.8 });
    } else if (act.name === 'fetch') {
      const w = act.walk;
      if (act.step === 'fly') {
        const u = Math.min(1, act.t / 0.9);
        ballProp.position.set(act.from[0] + (act.to[0] - act.from[0]) * u, 0.12 + Math.sin(u * Math.PI) * 2.4 + (1 - u) * 1.2, act.from[1] + (act.to[1] - act.from[1]) * u);
        if (u === 1) act.step = 'run';
      } else if (act.step === 'run') {
        if (go(a, act.to[0], act.to[1], 4.2, dt, 0.45)) act.step = 'back';
      } else {
        const [x, z] = inside(a.pen, w.pos.x, w.pos.z, 0.5);
        const arrived = go(a, x, z, 3.4, dt, 0.9);
        ballProp.position.set(a.x + Math.sin(a.heading) * 0.56, 0.72, a.z + Math.cos(a.heading) * 0.56);
        if (arrived) {
          ballProp.visible = false;
          a.act = null;
          a.happy = 1.4;
          a.wait = 4;
          sound.animal('chien');
          hearts(a);
          say(act.guest, 'Bon chien : il rapporte la balle.');
          return;
        }
      }
    } else if (act.name === 'yarn') {
      const u = Math.min(1, act.t / 1.8), e = 1 - (1 - u) ** 3;
      const x = act.from[0] + (act.to[0] - act.from[0]) * e, z = act.from[1] + (act.to[1] - act.from[1]) * e;
      const [yx, yz] = inside(a.pen, x, z, 0.3);
      yarn.position.set(yx, 0.14, yz);
      yarn.rotation.x = e * 14;
      if (act.t > 0.5 && !act.caught) act.caught = go(a, yx, yz, 3, dt, 0.4);
      else if (act.caught) {
        a.y = Math.abs(Math.sin(act.t * 7)) * 0.2 * (1 - k);
        yarn.position.x += Math.sin(act.t * 9) * 0.12;
      }
      if (k === 1) {
        yarn.visible = false;
        hearts(a, 3);
      }
    }
    if (k === 1) {
      a.act = null;
      a.y = 0;
      a.wait = 3;
    }
  };

  const animate = (a, dt, time) => {
    const spec = a.spec, parts = a.parts, t = time + a.phase;
    const speed = a.moving, k = Math.min(1, speed / Math.max(0.4, spec.walk));
    a.gait += dt * (speed > 0.05 ? 3 + speed * 3.2 / Math.max(0.3, spec.r * 1.6) : 0);
    const eating = a.eating > 0, grazing = !speed && !a.happy && !a.holder && !a.rider ? Math.max(0, Math.sin(t * 0.33)) : 0;
    let lean = 0, roll = a.brushed > 0 ? Math.sin(a.brushed * 11) * 0.09 : 0, stretch = 0;
    if (a.act?.name === 'wash') roll = Math.sin(a.act.t * 7) * 0.45;
    if (a.act?.name === 'dive') lean = Math.sin(Math.min(1, a.act.t / a.act.dur) * Math.PI) ** 0.5 * 1.35;
    if (a.act?.name === 'crow') stretch = Math.sin(Math.min(1, a.act.t / a.act.dur) * Math.PI) ** 0.4;
    a.g.position.set(a.x, a.pen.water && !a.act?.height ? 0.02 + Math.sin(t * 2) * 0.015 : a.y, a.z);
    a.g.rotation.y = a.heading;
    if (parts.horse) {
      const h = parts.horse;
      h.gait(a.gait * 1.5, speed > 2.4 ? 0.75 : Math.min(0.35, k * 0.35), time + a.phase, { neigh: a.happy > 0.6 ? 0.5 : 0 });
      h.neck.rotation.x += eating ? spec.graze + Math.sin(time * 9) * 0.07 : grazing * spec.graze * 0.9;
      return;
    }
    const hop = a.happy > 0 ? Math.abs(Math.sin(a.happy * 9)) * spec.r * 0.35 : 0;
    parts.body.position.y = hop + Math.abs(Math.sin(a.gait)) * 0.03 * k;
    parts.body.rotation.set(lean, 0, roll);
    parts.legs.forEach((leg, i) => {
      const step = parts.legs.length === 2 ? (i ? -1 : 1) : [1, -1, -1, 1][i];
      leg.rotation.x = Math.sin(a.gait) * 0.55 * k * step;
    });
    const bird = a.kind === 'poule' || a.kind === 'coq' || a.kind === 'poussin';
    if (parts.head) {
      const peck = bird ? Math.abs(Math.sin(t * 7)) : 0.85 + Math.sin(time * 9) * 0.12;
      parts.head.rotation.x = stretch ? -0.75 * stretch : eating ? spec.graze * peck : a.happy ? -0.3 : grazing * spec.graze * (bird ? Math.abs(Math.sin(t * 6)) : 1);
      parts.head.rotation.y = !eating && !grazing && !speed ? Math.sin(t * 0.8) * 0.35 : 0;
    }
    if (parts.tail) {
      const wag = a.kind === 'chien' ? (a.happy > 0 || a.follow > 0 || a.act ? 13 : 3) : 2;
      parts.tail.rotation.z = Math.sin(t * wag) * (a.kind === 'chien' ? 0.6 : 0.2);
    }
  };

  // ---------- La parure des bêtes et la saison de la ferme ----------
  let outfit = 0, season = 0;
  const dressUp = (i) => {
    outfit = i;
    for (const a of animals) {
      a.deco?.removeFromParent();
      a.deco = null;
      const head = a.parts.head ?? a.parts.horse?.neck;
      if (!i || !head || a.kind === 'poussin') continue;
      a.g.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(head);
      const mid = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
      const wide = clamp(Math.min(size.x, size.z), 0.12, 0.42), ahead = new THREE.Vector3(Math.sin(a.heading), 0, Math.cos(a.heading));
      const at = mid.clone();
      if (i === 2 || i === 4) at.y = bounds.max.y - 0.02;
      else at.addScaledVector(ahead, wide * 0.55).y -= size.y * (i === 1 ? 0.22 : 0.42);
      const deco = group(head);
      head.worldToLocal(at);
      deco.position.copy(at);
      deco.scale.setScalar(1 / head.getWorldScale(new THREE.Vector3()).x);
      if (i === 1) {
        const red = paint('#e2475f', { rough: 0.6 });
        put(deco, ball(wide * 0.16, 8, 6), red, [0, 0, 0]);
        for (const side of [-1, 1]) put(deco, cone(wide * 0.3, wide * 0.55, 8), red, [side * wide * 0.32, 0, 0], [0, 0, (side * Math.PI) / 2]);
      } else if (i === 2) {
        put(deco, cyl(wide * 0.75, wide * 0.75, 0.025, 16), straw(), [0, 0, 0]);
        put(deco, cyl(wide * 0.36, wide * 0.44, wide * 0.45, 14), straw(), [0, wide * 0.23, 0]);
        put(deco, cyl(wide * 0.45, wide * 0.45, wide * 0.1, 14), paint('#e2475f'), [0, wide * 0.08, 0]);
      } else if (i === 3) {
        put(deco, cyl(wide * 0.14, wide * 0.3, wide * 0.42, 12), gold(), [0, -wide * 0.2, 0]);
        put(deco, ball(wide * 0.09, 8, 6), dark(), [0, -wide * 0.44, 0]);
      } else {
        // Une couronne de fleurs.
        for (let k = 0; k < 9; k++) {
          const t = (k / 9) * Math.PI * 2, petal = paint(['#ff6fae', '#ffd23f', '#ffffff', '#b07cff'][k % 4], { rough: 0.6 });
          put(deco, ball(wide * 0.14, 8, 6), petal, [Math.sin(t) * wide * 0.5, wide * 0.08, Math.cos(t) * wide * 0.5]);
          put(deco, ball(wide * 0.09, 6, 5), paint('#3f9a45', { rough: 1 }), [Math.sin(t + 0.35) * wide * 0.5, wide * 0.02, Math.cos(t + 0.35) * wide * 0.5]);
        }
      }
      applyStyle(deco);
      a.deco = deco;
    }
  };
  const sceneries = [null, null, null, null, null];
  const sceneryOf = (i) => {
    const g = group(ctx.root), r = rng(911 + i);
    if (i === 1) {
      const leaf = ['#c8621f', '#e08a2a', '#b5432a', '#e8b53a'];
      for (let k = 0; k < 420; k++) put(g, box(0.22, 0.015, 0.16, 0.004), paint(leaf[k % 4], { rough: 1 }), [c.x - 17 + r() * 34, 0.04, c.z - 19 + r() * 38], [0, r() * 6, 0]);
      for (const [dx, dz] of [[-15, 2.4], [-10, -2.5], [-2, 2.6], [4, -2.6], [12, 2.5], [16.5, -1.5], [-16, -18], [15, 19]]) {
        put(g, ball(0.42, 14, 10), orange(), [c.x + dx, 0.3, c.z + dz], null, [1.1, 0.75, 1.1]);
        put(g, cyl(0.05, 0.07, 0.2, 6), wood(), [c.x + dx, 0.66, c.z + dz]);
        put(g, ball(0.22, 10, 8), orange(), [c.x + dx + 0.55, 0.17, c.z + dz + 0.2], null, [1.1, 0.75, 1.1]);
      }
    } else if (i === 3) {
      // Le printemps : des fleurs partout et des papillons.
      const petals = ['#ff6fae', '#ffd23f', '#ffffff', '#b07cff', '#ff8a5a'];
      for (let k = 0; k < 260; k++) {
        const x = c.x - 17 + r() * 34, z = c.z - 19 + r() * 38;
        put(g, cyl(0.012, 0.012, 0.22, 4), paint('#3f9a45', { rough: 1 }), [x, 0.11, z]);
        put(g, ball(0.085, 8, 6), paint(petals[k % 5], { rough: 0.6 }), [x, 0.24, z], null, [1, 0.6, 1]);
        put(g, ball(0.035, 6, 5), paint('#ffc531'), [x, 0.29, z]);
      }
      for (let k = 0; k < 26; k++) {
        const x = c.x - 16 + r() * 32, y = 0.8 + r() * 1.4, z = c.z - 18 + r() * 36, tone = paint(petals[(k + 1) % 5], { rough: 0.5 });
        for (const side of [-1, 1]) put(g, ball(0.11, 8, 6), tone, [x + side * 0.1, y, z], [0, 0, side * 0.6], [1, 0.15, 0.75]);
      }
    } else if (i === 4) {
      // La fête au village : des lampions tendus au-dessus de la ferme et des bottes de paille.
      for (const dz of [-14, -6, 4, 12]) {
        for (const dx of [-16, 16]) put(g, cyl(0.08, 0.1, 4.4, 8), wood(), [c.x + dx, 2.2, c.z + dz]);
        for (let k = 0; k <= 16; k++) {
          const x = c.x - 16 + k * 2, y = 4.3 - Math.sin((k / 16) * Math.PI) * 0.7;
          if (k < 16) beam(g, [x, y, c.z + dz], [x + 2, 4.3 - Math.sin(((k + 1) / 16) * Math.PI) * 0.7, c.z + dz], 0.015, dark(), 4);
          if (k % 2) put(g, ball(0.24, 10, 8), glow(['#ff6a5a', '#ffd23f', '#5ad6ff', '#7dff9a'][(k >> 1) % 4], 0.9, 2.4), [x, y - 0.3, c.z + dz], null, [1, 1.15, 1]);
        }
      }
      for (const [dx, dz] of [[-14, 2.5], [-6, -2.6], [7, 2.6], [15, -2.4]]) put(g, cyl(0.55, 0.55, 0.8, 16), straw(), [c.x + dx, 0.55, c.z + dz], [0, r() * 3, Math.PI / 2]);
    } else {
      const snow = paint('#f4f8fc', { rough: 0.95 });
      put(g, box(36, 0.02, 40, 0.005), paint('#e9eef5', { rough: 1 }), [c.x, 0.03, c.z]);
      for (let k = 0; k < 60; k++) put(g, ball(0.4 + r() * 0.5, 10, 8), snow, [c.x - 17 + r() * 34, 0.02, c.z - 19 + r() * 38], null, [1.3, 0.22, 1.1]);
      const sx = c.x - 6, sz = c.z + 1.8;
      for (const [y, rad] of [[0.45, 0.5], [1.15, 0.36], [1.68, 0.26]]) put(g, ball(rad, 16, 12), snow, [sx, y, sz]);
      put(g, cone(0.06, 0.34, 8), orange(), [sx, 1.68, sz + 0.34], [Math.PI / 2, 0, 0]);
      for (const e of [-0.09, 0.09]) put(g, ball(0.035), dark(), [sx + e, 1.76, sz + 0.23]);
      put(g, cyl(0.17, 0.2, 0.32, 12), paint('#e2475f'), [sx, 2.02, sz]);
    }
    bake(g);
    applyStyle(g);
    return g;
  };
  const seasonTo = (i) => {
    season = i;
    if (i && !sceneries[i]) sceneries[i] = sceneryOf(i);
    sceneries.forEach((g, k) => g && (g.visible = k === i));
  };
  const air = new Particles(ctx.moving, { capacity: 260, size: 0.2, gravity: 0.35, drag: 1.2, floor: 0 });

  // ---------- Les défis de la ferme ----------
  const EGGS = [[-14, 1.6], [-9, -2.1], [-4, 2.2], [2, -1.5], [9, 2.1], [15, -2.2], [-13, 8], [-12, 15], [-3, 9], [2, 15], [8, 7], [13, 7], [-3, -9], [1, -12], [9, -9], [14, -13], [-10, -1], [6, 0.4]];
  const defis = [
    {
      id: 'moutons', name: 'Rentrez les moutons', kind: 'monde', verb: 'Sauter', low: true,
      rule: 'Cinq moutons se promènent dans l’allée. Ils vous fuient : poussez-les tous dans le cercle doré.',
      result: (run) => `Temps : ${run.score.toFixed(1).replace('.', ',')} s`,
      start(run) {
        const walk = run.p.walk;
        walk.stance = null;
        walk.pos.set(c.x + 13, 0, c.z);
        walk.vel.set(0, 0, 0);
        walk.facing = -Math.PI / 2;
        walk.camYaw = Math.PI / 2;
        walk.camPitch = 0.5;
        run.clock = 0;
        run.goal = { x: c.x - 11.5, z: c.z };
        const ring = bit(new THREE.Group(), new THREE.TorusGeometry(2.4, 0.12, 8, 48).rotateX(Math.PI / 2), '#ffd23f', run.goal.x, 0.12, run.goal.z, 1);
        run.add(ring);
        for (let i = 0; i < 5; i++) {
          const g = new THREE.Group();
          const parts = model('mouton', g);
          applyStyle(g);
          g.position.set(c.x - 1 + i * 2.2, 0, c.z + ((i * 1.7) % 3) - 1.5);
          run.add(g, { sheep: true, parts, heading: i, gait: 0, home: false });
        }
      },
      action(run) { run.p.padJump = true; },
      update(run, dt) {
        const p = run.p.walk.pos;
        run.clock += dt;
        let home = 0;
        for (const t of run.things) {
          if (!t.sheep) continue;
          const at = t.mesh.position;
          const dp = Math.hypot(at.x - p.x, at.z - p.z), dg = Math.hypot(at.x - run.goal.x, at.z - run.goal.z);
          let vx = 0, vz = 0;
          if (!t.home && dg < 2.3) (t.home = true), sound.animal('mouton'), sound.note(9, 0.14);
          if (t.home) {
            home++;
            if (dg > 1.6) (vx = (run.goal.x - at.x) / dg), (vz = (run.goal.z - at.z) / dg);
          } else if (dp < 4.2) {
            // Il s'enfuit à l'opposé, d'autant plus vite que vous êtes près.
            const k = (1.3 + (4.2 - dp) * 0.65) / (dp || 1);
            vx = (at.x - p.x) * k;
            vz = (at.z - p.z) * k;
          } else {
            vx = Math.sin(t.heading + run.clock * 0.4) * 0.25;
            vz = Math.cos(t.heading * 2 + run.clock * 0.3) * 0.25;
          }
          at.x = clamp(at.x + vx * dt, c.x - 15, c.x + 14);
          at.z = clamp(at.z + vz * dt, c.z - 2.6, c.z + 2.6);
          const pace = Math.hypot(vx, vz);
          if (pace > 0.1) t.mesh.rotation.y = Math.atan2(vx, vz);
          t.gait += dt * pace * 5;
          t.parts.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(t.gait) * 0.55 * Math.min(1, pace) * [1, -1, -1, 1][i]));
        }
        run.status(`${home} / 5 rentrés`, `${run.clock.toFixed(1).replace('.', ',')} s`);
        if (home >= 5) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(true, 'Tout le troupeau est rentré !');
        } else if (run.clock > 90) run.end(false, 'Les moutons ont gagné');
      },
    },
    {
      id: 'traite', name: 'La traite en rythme', kind: 'jauge', goal: 6, unit: 'Seaux de lait',
      rule: 'Appuyez quand le repère est dans le vert : chaque bon geste remplit un seau. Trois ratés et la vache s’en va.',
      result: (run) => `Seaux de lait : ${run.score}`,
    },
    collect({
      id: 'oeufs', name: 'La chasse aux œufs', time: 90, reach: 1.05,
      rule: 'Dix œufs sont cachés dans la ferme. Trouvez-les tous avant la fin du temps.',
      what: 'Œufs',
      spots: () => [...EGGS].sort(() => Math.random() - 0.5).slice(0, 10).map(([dx, dz]) => ({ x: c.x + dx, y: 0.3, z: c.z + dz })),
      make: (i) => beacon(['#fff6e0', '#ffd23f', '#8fe0ff', '#ff9ac4'][i % 4], (g) => (bit(g, new THREE.SphereGeometry(0.2, 12, 10), ['#fff6e0', '#ffd23f', '#8fe0ff', '#ff9ac4'][i % 4], 0, 0, 0, 0.45).scale.y = 1.35)),
    }),
  ];
  const settings = () => [
    { id: 'parure', title: 'Parure des animaux', names: ['aucune', 'ruban', 'chapeau', 'cloche', 'couronne de fleurs'], at: outfit, set: (i) => dressUp(i) },
    { id: 'saison', title: 'Saison', names: ['été', 'automne', 'hiver', 'printemps', 'fête au village'], at: season, set: (i) => seasonTo(i) },
  ];

  // La croix : haut pour caresser puis soigner, bas pour appeler, Y pour nourrir.
  const clock = { t: 0 };
  ctx.zones.push((p) => {
    const walk = p.walk, s = state(walk), guest = p.guest;
    const act = (label, run) => ({ label, run });
    const outside = walk.pos.y > 1.6 || walk.pos.x < x0 - 1 || walk.pos.x > x1 + 1 || walk.pos.z < z0 - 1 || walk.pos.z > z1 + 1;
    // Le lieu ne dépend pas de la hauteur : on peut sauter sans interrompre un défi.
    const within = walk.pos.x > x0 - 1 && walk.pos.x < x1 + 1 && walk.pos.z > z0 - 1 && walk.pos.z < z1 + 1;
    const place = walk.hero.id === 'walk' && !guest.riding && within ? { id: 'ferme', name: 'La ferme', settings: settings(), defis } : undefined;
    if (s.ride) return { place, up: act('Caresser', () => pet(s.ride.a, walk, guest)), down: act('Descendre', () => dismount(walk, guest)) };
    if (s.carry) {
      const a = s.carry.a;
      return { place, up: act('Caresser', () => pet(a, walk, guest)), down: act('Reposer', () => release(walk, guest)), y: act('Nourrir', () => say(guest, `Reposez d’abord ${a.spec.name} pour lui donner à manger.`)) };
    }
    if (outside || walk.pos.y > 1) return place ? { place } : null;
    let best = null, near = 1.9;
    for (const a of animals) {
      if (a.holder || a.rider) continue;
      const d = Math.hypot(a.x - walk.pos.x, a.z - walk.pos.z) - a.spec.r;
      if (d < near) (near = d), (best = a);
    }
    if (!best) return place ? { place } : null;
    // Une caresse d'abord ; dans les secondes qui suivent, le même bouton fait ce que l'animal sait faire.
    const again = clock.t - (best.petted ?? -99) < 8;
    return {
      place,
      up: again
        ? act(best.spec.act, () => { best.petted = -99; special(best, walk, guest, clock.t); })
        : act('Caresser', () => { pet(best, walk, guest); best.petted = clock.t; }),
      down: act(best.follow > 0 ? 'Laisser' : 'Appeler', () => call(best, walk, guest)),
      y: act('Nourrir', () => feed(best, walk, guest, clock.t)),
    };
  });

  const welcomed = new Set();
  ctx.updaters.push((dt, time) => {
    clock.t = time;
    const walkers = [...ctx.walkers()];
    air.update(dt);
    if (season && walkers.some(({ walk }) => Math.abs(walk.pos.x - c.x) < 30 && Math.abs(walk.pos.z - c.z) < 30) && Math.random() < dt * 24) {
      air.emit(new THREE.Vector3(c.x - 17 + Math.random() * 34, 5 + Math.random() * 3, c.z - 19 + Math.random() * 38), new THREE.Vector3((Math.random() - 0.5) * 0.7, -0.7, (Math.random() - 0.5) * 0.7), [null, ['#c8621f', '#e8b53a'], ['#ffffff'], ['#ffd1e6', '#ffffff'], ['#ff4f6a', '#ffd23f', '#5aff9a', '#3ee8ff']][season][Math.floor(Math.random() * 4) % [1, 2, 1, 2, 4][season]], 7);
    }
    // Porter ou monter s'arrête tout seul si l'on a changé de moyen de transport ou de lieu.
    for (const [walk, s] of who) {
      if (s.carry && walk.stance !== s.carry.stance) release(walk);
      if (s.ride && walk.stance !== s.ride.stance) dismount(walk);
      if (s.carry && Math.hypot(walk.pos.x - c.x, walk.pos.z - c.z) > 40) release(walk);
    }
    if (!walkers.some((w) => Math.hypot(w.walk.pos.x - c.x, w.walk.pos.z - c.z) < 90)) return;
    for (const { walk, guest } of walkers) {
      if (welcomed.has(walk) || walk.pos.x < x0 || walk.pos.x > x1 || walk.pos.z < z0 || walk.pos.z > z1) continue;
      welcomed.add(walk);
      say(guest, 'Bienvenue à la ferme. Près d’un animal : haut le caresse puis le soigne, bas l’appelle, Y le nourrit.');
    }
    for (const a of animals) {
      a.happy = Math.max(0, a.happy - dt);
      a.eating = Math.max(0, a.eating - dt);
      a.brushed = Math.max(0, a.brushed - dt);
      // La laine repousse.
      if (a.parts.wool && !a.act && a.ready && time > a.ready - 6) {
        a.parts.wool.visible = true;
        a.parts.wool.position.y = 0;
        const grown = clamp(1 - (a.ready - time) / 6, 0.6, 1);
        a.parts.wool.scale.setScalar(grown);
        a.parts.wool.position.y = 0.72 * (1 - grown);
        if (grown === 1) a.ready = 0;
      }
      if (a.holder) {
        const w = a.holder, f = w.facing;
        a.x = w.pos.x + Math.sin(f) * 0.34;
        a.z = w.pos.z + Math.cos(f) * 0.34;
        a.y = w.pos.y + 1.08 - (a.spec.hold ?? 0.3);
        a.heading = f + 1.35;
        a.moving = 0;
        animate(a, dt, time);
        continue;
      }
      if (a.rider) {
        animate(a, dt, time);
        continue;
      }
      a.moving = 0;
      if (a.act) perform(a, dt, time);
      else if (a.follow > 0) {
        a.follow -= dt;
        const to = a.leader.pos, [x, z] = inside(a.pen, to.x, to.z, a.spec.r + 0.15);
        if (Math.hypot(to.x - a.x, to.z - a.z) > a.spec.r + 1 && !a.eating) go(a, x, z, a.spec.walk * 2.4, dt, 0.25);
        else face(a, to);
      } else if (!a.eating && !a.brushed && !a.happy) {
        if (a.target) {
          if (go(a, a.target[0], a.target[1], a.spec.walk, dt) || (a.patience -= dt) < 0) {
            a.target = null;
            a.wait = 1.5 + r() * 6;
          }
        } else if ((a.wait -= dt) <= 0) {
          a.target = anywhere(a.pen, a.spec.r + 0.25);
          a.patience = 10;
        }
      }
      if (a.turnTo !== undefined) {
        const gap = wrap(a.turnTo - a.heading);
        a.heading += gap * Math.min(1, dt * 5);
        if (Math.abs(gap) < 0.04) delete a.turnTo;
      }
    }
    // Les bêtes ne se traversent pas, ni entre elles ni les abreuvoirs, et le promeneur non plus.
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      if (a.holder || a.rider || a.act?.height) continue;
      for (let j = i + 1; j < animals.length; j++) {
        const b = animals[j];
        if (b.holder || b.rider || a.pen !== b.pen) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = (a.spec.r + b.spec.r) * 0.9;
        if (d >= min || d < 1e-4) continue;
        const push = (min - d) / 2 / d, ka = b.spec.r / (a.spec.r + b.spec.r);
        a.x -= dx * push * 2 * ka;
        a.z -= dz * push * 2 * ka;
        b.x += dx * push * 2 * (1 - ka);
        b.z += dz * push * 2 * (1 - ka);
      }
      for (const o of blocks) {
        const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz), min = o.r + a.spec.r * 0.6;
        if (d < min && d > 1e-4) (a.x += (dx / d) * (min - d)), (a.z += (dz / d) * (min - d));
      }
      [a.x, a.z] = inside(a.pen, a.x, a.z, a.spec.r * 0.8);
      for (const { walk } of walkers) {
        if (walk.pos.y > 0.8 || walk.stance?.drive) continue;
        const dx = walk.pos.x - a.x, dz = walk.pos.z - a.z, d = Math.hypot(dx, dz), min = a.spec.r * 0.85 + 0.32;
        if (d < min && d > 1e-4) (walk.pos.x += (dx / d) * (min - d)), (walk.pos.z += (dz / d) * (min - d));
      }
      animate(a, dt, time);
    }
    for (const slots of Object.values(foods)) for (const slot of slots) if (slot.g.visible && !slot.owner.eating) slot.g.visible = false;
    for (const set of Object.values(sparks)) {
      for (const s of set.list) {
        if (!s.g.visible) continue;
        s.life -= dt;
        s.v.y -= s.fall * dt;
        s.g.position.addScaledVector(s.v, dt);
        if (s.life <= 0 || s.g.position.y < 0.02) s.g.visible = false;
      }
    }
  });

  ctx.animals = animals;
  const farmer = actor(ctx.moving, c.x + 16, c.z - 1.7, Math.PI / 2);
  ctx.updaters.push((dt, time) => poses.wave(farmer, time * 0.35));
  ctx.solids.push({ x: c.x + 16, z: c.z - 1.7, r: 0.4 });
  ctx.points.ferme = { x: x1 + 3, z: c.z };
}
