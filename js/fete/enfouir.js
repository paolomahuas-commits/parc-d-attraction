// S'ensevelir : vingt façons de se couvrir de sable, l'une après l'autre. Le personnage est couché les
// pieds en 0 et la tête vers -z (environ -1,7). « pose » dit comment il se tient sous le sable.
import { THREE } from '../core.js';
import { paint, cyl, ball, cone, ring, put, group } from './outils.js';
import { wet, pale, deep, flag, tower } from './sable-modeles.js';

const shell = (g, x, y, z, i = 0) => put(g, ball(0.07, 7, 5), paint(['#fff0d8', '#ff9fbf', '#ffb27a'][i % 3], { rough: 0.3 }), [x, y, z], [0, i, 0], [0.7, 0.45, 1.3]);
const heap = (g, x, z, r, h = 0.6, mat = pale(), long = 1) => put(g, ball(r, 14, 10), mat, [x, 0.02, z], null, [1, h, long]);
const feet = (g) => { for (const s of [-1, 1]) heap(g, s * 0.15, -0.02, 0.22, 1.55, pale(), 1.2); };
const legs = (g) => { heap(g, 0, -0.42, 0.4, 1.15, pale(), 1.5); heap(g, 0, 0, 0.3, 1.45, wet()); };
const body = (g) => {
  put(g, ball(0.5, 16, 12), pale(), [0, 0.04, -0.66], null, [1.05, 0.98, 1.75]);
  heap(g, 0, 0.06, 0.3, 1.1, wet());
};
const shells = (g) => { for (let i = 0; i < 6; i++) shell(g, Math.sin(i * 2.4) * 0.28, 0.52 + Math.cos(i) * 0.02, -0.35 - i * 0.15, i); };
// Une paille qui dépasse, pour respirer quand tout est couvert.
const straw = (g, x, y, z) => {
  put(g, cyl(0.028, 0.028, 0.42, 8), paint('#e2475f'), [x, y + 0.2, z], [0.25, 0, 0]);
  put(g, ring(0.03, 0.01, 10), paint('#fff7ef'), [x, y + 0.4, z + 0.05]);
};

export const PATTERNS = [
  // 1 à 3 : les pieds, les jambes, puis tout le corps.
  { pose: 'back', make: feet },
  { pose: 'back', make: legs },
  { pose: 'back', make(g) { body(g); shells(g); } },
  // 4 : la tête aussi, avec la paille.
  { pose: 'back', make(g) { body(g); heap(g, 0, -1.66, 0.34, 1.75); straw(g, 0, 0.56, -1.66); shells(g); } },
  // 5 : on se retourne sur le ventre.
  { pose: 'belly', make(g) { body(g); for (let i = 0; i < 7; i++) shell(g, (i % 2 - 0.5) * 0.12, 0.5 + 0.03 * Math.sin((i / 6) * Math.PI), -1.1 + i * 0.16, i); for (const s of [-1, 1]) heap(g, s * 0.2, -0.3, 0.2, 1.7, wet()); } },
  // 6 : les coudes dehors, les mains derrière la tête.
  { pose: 'elbows', make(g) { put(g, ball(0.34, 14, 10), pale(), [0, 0.03, -0.62], null, [1, 1.3, 2]); heap(g, 0, 0.06, 0.28, 1.1, wet()); } },
  // 7 : les genoux qui sortent.
  { pose: 'knees', make(g) { heap(g, 0, -1, 0.44, 0.95, pale(), 1.2); for (const s of [-1, 1]) heap(g, s * 0.17, -0.4, 0.2, 1.25, wet(), 1.1); } },
  // 8 : en sirène.
  {
    pose: 'back',
    make(g) {
      heap(g, 0, -0.85, 0.42, 1, pale(), 1.3);
      const tail = paint('#6fc7b0', { rough: 1 });
      for (let i = 0; i < 6; i++) put(g, ball(0.3 - i * 0.033, 12, 9), tail, [Math.sin(i * 0.8) * 0.06, 0.14, -0.4 + i * 0.19], null, [1, 0.75, 1.15]);
      for (const s of [-1, 1]) put(g, cone(0.2, 0.52, 7), tail, [s * 0.22, 0.08, 0.82], [Math.PI / 2, 0, -s * 0.85], [1, 1, 0.28]);
      for (const s of [-1, 1]) shell(g, s * 0.16, 0.46, -1.12, 1);
    },
  },
  // 9 : en tortue.
  {
    pose: 'back',
    make(g) {
      body(g);
      put(g, ball(0.6, 16, 10), paint('#8a9a4a', { rough: 0.9 }), [0, 0.22, -0.66], null, [1.05, 0.72, 1.3]);
      for (let i = 0; i < 7; i++) put(g, ball(0.17, 8, 6), paint('#6d7c34', { rough: 0.9 }), [i ? Math.cos(i * 1.047) * 0.34 : 0, i ? 0.55 : 0.66, -0.66 + (i ? Math.sin(i * 1.047) * 0.46 : 0)], null, [1, 0.3, 1]);
      for (const [x, z] of [[-0.66, -1.1], [0.66, -1.1], [-0.62, -0.2], [0.62, -0.2]]) heap(g, x, z, 0.2, 0.4, wet(), 1.3);
    },
  },
  // 10 : en étoile de mer.
  {
    pose: 'star',
    make(g) {
      heap(g, 0, -0.9, 0.46, 1.15, pale(), 1.25);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.PI;
        for (let k = 1; k <= 4; k++) put(g, ball(0.27 - k * 0.04, 10, 8), paint('#e8a06a', { rough: 1 }), [Math.sin(a) * k * 0.22, 0.2, -0.95 + Math.cos(a) * k * 0.24], null, [1, 0.95, 1]);
      }
    },
  },
  // 11 : un château sur le ventre.
  { pose: 'back', make(g) { body(g); for (const [x, z, h] of [[0, -0.75, 0.34], [-0.2, -0.45, 0.22], [0.2, -0.45, 0.22]]) { const t = group(g, 0, 0.44, 0); tower(t, x, z, 0.14, h, '#3f7fd8'); } flag(g, 0, 0.9, -0.75); } },
  // 12 : des muscles de champion.
  {
    pose: 'back',
    make(g) {
      body(g);
      for (const s of [-1, 1]) {
        put(g, ball(0.23, 12, 10), wet(), [s * 0.19, 0.48, -1.08], null, [1, 0.75, 0.9]);
        put(g, ball(0.2, 12, 10), pale(), [s * 0.6, 0.12, -0.98], null, [1, 0.9, 1.6]);
        put(g, ball(0.14, 10, 8), pale(), [s * 0.72, 0.1, -0.55], null, [1, 0.8, 1.5]);
      }
      for (let i = 0; i < 6; i++) put(g, ball(0.08, 8, 6), deep(), [((i % 2) - 0.5) * 0.17, 0.53, -0.78 + Math.floor(i / 2) * 0.16], null, [1, 0.5, 1]);
    },
  },
  // 13 : en momie.
  { pose: 'back', make(g) { body(g); for (let i = 0; i < 7; i++) { const z = -1.3 + i * 0.22, k = Math.sqrt(Math.max(0.05, 1 - ((z + 0.66) / 0.875) ** 2)); put(g, new THREE.TorusGeometry(1, 0.06, 6, 32), deep(), [0, 0.04, z], null, [0.535 * k, 0.5 * k, 1]); } heap(g, 0, -1.68, 0.3, 1.5); straw(g, 0, 0.46, -1.68); } },
  // 14 : en robe de princesse.
  {
    pose: 'back',
    make(g) {
      const silk = paint('#f2b0c4', { rough: 1 }), hem = paint('#fff0d8', { rough: 1 });
      for (let i = 0; i < 5; i++) put(g, ball(0.3 + i * 0.06, 16, 10), silk, [0, 0.03, -0.84 + i * 0.215], null, [1.1, 1.45 - i * 0.125, 0.8]);
      for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; put(g, ball(0.1, 8, 6), hem, [Math.sin(a) * 0.55, 0.05, 0.08 + Math.cos(a) * 0.3], null, [1, 0.6, 1]); }
      heap(g, 0, -1.02, 0.3, 1, wet(), 1.1);
      for (let i = 0; i < 9; i++) shell(g, Math.sin(i * 1.9) * (0.1 + i * 0.03), 0.52 - Math.abs(i - 5) * 0.012, -0.8 + i * 0.11, i);
    },
  },
  // 15 : assis, ensablé jusqu'à la taille.
  { pose: 'sit', make(g) { heap(g, 0, 0.45, 0.42, 0.75, pale(), 1.5); heap(g, 0, 0, 0.42, 0.7, wet()); for (let i = 0; i < 4; i++) shell(g, (i - 1.5) * 0.14, 0.33, 0.45 + (i % 2) * 0.2, i); } },
  // 16 : debout dans un trou, ensablé jusqu'au cou.
  { pose: 'neck', make(g) { put(g, ball(0.55, 18, 12), pale(), [0, -0.12, 0], null, [1, 0.72, 1]); put(g, ring(0.36, 0.06, 26), wet(), [0, 0.2, 0]); for (let i = 0; i < 5; i++) shell(g, Math.cos(i * 1.26) * 0.42, 0.2, Math.sin(i * 1.26) * 0.42, i); } },
  // 17 : la tête la première : seuls les pieds dépassent.
  { pose: 'upside', make(g) { put(g, ball(0.62, 18, 12), pale(), [0, -0.05, 0], null, [1, 0.9, 1]); heap(g, 0.5, 0.3, 0.2, 0.7, wet()); } },
  // 18 : en crabe.
  {
    pose: 'back',
    make(g) {
      body(g);
      const red = paint('#d9674a', { rough: 0.9 });
      put(g, ball(0.42, 14, 10), red, [0, 0.36, -0.66], null, [1.2, 0.55, 1]);
      for (const s of [-1, 1]) {
        put(g, cyl(0.04, 0.05, 0.26, 8), red, [s * 0.14, 0.62, -0.9], [-0.4, 0, -s * 0.2]);
        put(g, ball(0.07, 9, 7), paint('#fff7ef'), [s * 0.17, 0.75, -0.95]);
        put(g, ball(0.033, 7, 5), paint('#33294a'), [s * 0.17, 0.75, -1.01]);
        put(g, ball(0.24, 10, 8), red, [s * 0.74, 0.18, -1.02], null, [0.85, 0.6, 1.2]);
        put(g, cone(0.1, 0.3, 7), red, [s * 0.74, 0.2, -1.34], [-Math.PI / 2, 0, 0]);
        for (let i = 0; i < 3; i++) put(g, cyl(0.03, 0.045, 0.42, 6), red, [s * 0.66, 0.1, -0.7 + i * 0.22], [0, 0, s * 1.25]);
      }
    },
  },
  // 19 : en volcan.
  {
    pose: 'back', smoke: true,
    make(g) {
      body(g);
      put(g, cyl(0.14, 0.46, 0.5, 18), wet(), [0, 0.68, -0.66]);
      put(g, cyl(0.135, 0.15, 0.06, 18), paint('#ff5a2a', { glow: [0.5, 1.2] }), [0, 0.94, -0.66]);
      for (let i = 0; i < 4; i++) put(g, ball(0.05, 7, 5), paint('#ff7a3a', { glow: [0.3, 0.8] }), [Math.cos(i * 1.7) * 0.2, 0.78 - i * 0.07, -0.66 + Math.sin(i * 1.7) * 0.2], null, [1, 2, 1]);
    },
  },
  // 20 : enseveli tout entier sous une dune, avec un fanion.
  { pose: 'back', make(g) { put(g, ball(0.82, 20, 14), pale(), [0, -0.02, -1], null, [1, 1, 1.5]); heap(g, 0.55, -0.2, 0.3, 0.8, wet()); straw(g, 0, 0.66, -1.62); flag(g, 0, 0.76, -0.9, '#ffc531'); } },
];
