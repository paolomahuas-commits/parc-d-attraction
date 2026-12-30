// Ce avec quoi l'on bâtit sur la plage : les briques de sable, les châteaux entiers, leurs
// décorations et le décor posé autour. « +z » est la façade, tournée vers le bâtisseur.
import { THREE } from '../core.js';
import { paint, box, cyl, ball, cone, ring, put, group, beam, glow, gold, white, dark, wood, COLORS } from './outils.js';

// Les couleurs de sable au choix : humide, sec et ombre.
export const SANDS = [{ name: 'doré', tones: ['#d9b877', '#ecd29a', '#b8925a'] }, { name: 'blanc', tones: ['#e4ddcb', '#f7f3e8', '#c4bba4'] }, { name: 'noir', tones: ['#4a4550', '#6a6470', '#322e38'] }, { name: 'rose', tones: ['#e59aa4', '#f7bfc4', '#bf7280'] }, { name: 'rouge', tones: ['#b8603a', '#d98256', '#8a4228'] }];
let sand = 0;
export const useSand = (i) => { sand = i; };
export const wet = () => paint(SANDS[sand].tones[0], { rough: 1 }), pale = () => paint(SANDS[sand].tones[1], { rough: 1 }), deep = () => paint(SANDS[sand].tones[2], { rough: 1 });

export const flag = (g, x, y, z, color = '#e2475f') => {
  put(g, cyl(0.015, 0.015, 0.5, 5), dark(), [x, y + 0.25, z]);
  put(g, box(0.28, 0.17, 0.02, 0.004), paint(color), [x + 0.15, y + 0.41, z]);
};
export const tower = (g, x, z, r, h, roof) => {
  put(g, cyl(r * 0.85, r, h, 12), wet(), [x, h / 2, z]);
  for (let i = 0; i < 6; i++) put(g, box(r * 0.42, r * 0.4, r * 0.32, 0.015), pale(), [x + Math.cos(i * 1.047) * r * 0.72, h + r * 0.18, z + Math.sin(i * 1.047) * r * 0.72], [0, -i * 1.047 + Math.PI / 2, 0]);
  put(g, box(r * 0.36, r * 0.55, 0.04), deep(), [x, h * 0.55, z + r * 0.93]);
  if (roof) put(g, cone(r * 0.82, r * 1.5, 12), paint(roof, { rough: 0.8 }), [x, h + r * 0.95, z]);
};
export const wall = (g, x, z, len, ry, h = 0.42) => {
  const w = group(g, x, 0, z, ry);
  put(w, box(len, h, 0.22, 0.02), wet(), [0, h / 2, 0]);
  for (let i = 0; i < Math.floor(len / 0.24); i++) if (i % 2 === 0) put(w, box(0.17, 0.13, 0.24, 0.01), pale(), [-len / 2 + 0.14 + i * 0.24, h + 0.06, 0]);
};
const arch = (g, x, y, z, w, h) => {
  put(g, box(w, h, 0.06, 0.01), deep(), [x, y + h / 2, z]);
  put(g, cyl(w / 2, w / 2, 0.06, 16), deep(), [x, y + h, z], [Math.PI / 2, 0, 0]);
};
// Des ronds d'obstacle le long d'un mur, pour que la cour reste accessible.
const along = (x1, z1, x2, z2, h, n = 5) => Array.from({ length: n }, (_, i) => [x1 + ((x2 - x1) * i) / (n - 1), z1 + ((z2 - z1) * i) / (n - 1), 0.2, h]);

// ---------- Les châteaux entiers ----------
// « r » : l'encombrement ; « walk » : les obstacles [x, z, rayon, hauteur] ; « tips » : les sommets.
export const MODELS = [
  {
    name: 'Château médiéval', r: 1.85,
    make(g, r) {
      put(g, box(3.1, 0.12, 3.1, 0.03), pale(), [0, 0.06, 0]);
      wall(g, 0, -1.3, 2.4, 0, 0.6);
      wall(g, -1.3, 0, 2.4, Math.PI / 2, 0.6);
      wall(g, 1.3, 0, 2.4, Math.PI / 2, 0.6);
      for (const s of [-1, 1]) wall(g, s * 0.85, 1.3, 0.72, 0, 0.6);
      for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) tower(g, x, z, 0.3, 0.9, COLORS[Math.floor(r() * 6)]);
      // La porte fortifiée et ses deux tourelles.
      for (const s of [-1, 1]) tower(g, s * 0.4, 1.34, 0.2, 0.85, '#e2475f');
      put(g, box(0.62, 0.22, 0.3, 0.02), wet(), [0, 0.72, 1.34]);
      arch(g, 0, 0.1, 1.24, 0.34, 0.34);
      // Le donjon et ses guetteurs.
      tower(g, 0, -0.35, 0.55, 1.4, '#3f7fd8');
      for (const s of [-1, 1]) tower(g, s * 0.55, -0.7, 0.16, 1.65, '#8b4fc4');
      flag(g, 0, 2.3, -0.35);
      // Deux maisons dans la cour.
      for (const [x, z] of [[-0.75, 0.55], [0.75, 0.45]]) {
        put(g, box(0.4, 0.3, 0.34, 0.02), wet(), [x, 0.27, z]);
        put(g, cone(0.33, 0.24, 4), deep(), [x, 0.54, z], [0, Math.PI / 4, 0]);
      }
    },
    walk: [...along(-1.3, -1.3, 1.3, -1.3, 0.9, 7), ...along(-1.3, -0.9, -1.3, 1.3, 0.9, 6), ...along(1.3, -0.9, 1.3, 1.3, 0.9, 6), [-0.9, 1.3, 0.24, 0.7], [0.9, 1.3, 0.24, 0.7], [-0.42, 1.34, 0.2, 1], [0.42, 1.34, 0.2, 1], [0, -0.35, 0.55, 2]],
    tips: [[-1.3, 1.42, -1.3], [1.3, 1.42, -1.3], [-1.3, 1.42, 1.3], [1.3, 1.42, 1.3], [-0.55, 1.93, -0.7], [0.55, 1.93, -0.7]],
  },
  {
    name: 'Palais d’Orient', r: 1.8,
    make(g) {
      put(g, cyl(1.72, 1.8, 0.14, 8), pale(), [0, 0.07, 0], [0, Math.PI / 8, 0]);
      put(g, box(1.6, 0.75, 1.4, 0.04), wet(), [0, 0.5, -0.15]);
      put(g, cyl(0.56, 0.56, 0.22, 20), pale(), [0, 0.98, -0.15]);
      put(g, ball(0.62, 22, 16), pale(), [0, 1.3, -0.15], null, [1, 1.05, 1]);
      put(g, cyl(0.05, 0.14, 0.2, 10), gold(), [0, 2.0, -0.15]);
      put(g, cone(0.05, 0.36, 8), gold(), [0, 2.24, -0.15]);
      for (const x of [-0.65, 0.65]) for (const z of [-0.7, 0.4]) {
        put(g, cyl(0.17, 0.17, 0.2, 12), wet(), [x, 0.98, z]);
        put(g, ball(0.19, 12, 10), pale(), [x, 1.16, z], null, [1, 1.2, 1]);
        put(g, cone(0.03, 0.18, 6), gold(), [x, 1.46, z]);
      }
      // Les quatre minarets.
      for (const x of [-1.25, 1.25]) for (const z of [-1.05, 0.95]) {
        put(g, cyl(0.11, 0.16, 1.9, 12), wet(), [x, 1.05, z]);
        for (const y of [1.15, 1.85]) put(g, cyl(0.2, 0.18, 0.09, 12), pale(), [x, y, z]);
        put(g, ball(0.17, 12, 10), pale(), [x, 2.12, z], null, [1, 1.35, 1]);
        put(g, cone(0.035, 0.28, 6), gold(), [x, 2.46, z]);
      }
      arch(g, 0, 0.14, 0.56, 0.44, 0.34);
      for (const x of [-0.56, 0.56]) arch(g, x, 0.14, 0.56, 0.22, 0.28);
      // Le bassin devant la porte.
      put(g, box(0.5, 0.03, 0.75, 0.01), paint('#3fb6d8', { rough: 0.1 }), [0, 0.155, 1.2]);
      for (const s of [-0.29, 0.29]) put(g, box(0.07, 0.07, 0.8, 0.015), wet(), [s, 0.16, 1.2]);
    },
    walk: [[0, -0.15, 0.95, 1.6], [-1.25, -1.05, 0.18, 2.2], [1.25, -1.05, 0.18, 2.2], [-1.25, 0.95, 0.18, 2.2], [1.25, 0.95, 0.18, 2.2]],
    tips: [[-1.25, 2.58, -1.05], [1.25, 2.58, -1.05], [-1.25, 2.58, 0.95], [1.25, 2.58, 0.95]],
  },
  {
    name: 'Château de conte de fées', r: 1.7,
    make(g) {
      put(g, cyl(1.45, 1.7, 0.3, 28), pale(), [0, 0.15, 0]);
      const spires = [[0, -0.25, 0.36, 2.2, '#ff7ab8'], [-0.6, 0, 0.25, 1.55, '#8b4fc4'], [0.6, 0, 0.25, 1.75, '#3f7fd8'], [-0.35, -0.75, 0.22, 1.95, '#3f7fd8'], [0.38, -0.72, 0.2, 1.4, '#8b4fc4'], [-0.75, 0.75, 0.19, 0.95, '#ff7ab8'], [0.75, 0.75, 0.19, 0.95, '#ff7ab8']];
      for (const [x, z, rad, h, roof] of spires) {
        tower(g, x, z, rad, h, roof);
        put(g, ball(0.045, 8, 6), gold(), [x, h + rad * 1.75, z]);
        put(g, cyl(rad * 1.12, rad * 0.9, 0.09, 14), pale(), [x, h - 0.06, z]);
      }
      put(g, box(1.1, 0.7, 0.6, 0.03), wet(), [0, 0.6, 0.05]);
      for (let i = 0; i < 5; i++) put(g, box(0.13, 0.14, 0.62, 0.015), pale(), [-0.44 + i * 0.22, 1.02, 0.05]);
      wall(g, 0, 0.75, 1.3, 0, 0.45);
      arch(g, 0, 0.12, 0.87, 0.3, 0.26);
      // Les marches et le cœur.
      for (let i = 0; i < 4; i++) put(g, box(0.5 - i * 0.04, 0.07, 0.2, 0.01), deep(), [0, 0.035 + i * 0.07, 1.62 - i * 0.18]);
      for (const s of [-0.055, 0.055]) put(g, ball(0.075, 10, 8), paint('#e2475f', { rough: 0.3 }), [s, 1.62, 0.13]);
      put(g, cone(0.108, 0.14, 12), paint('#e2475f', { rough: 0.3 }), [0, 1.52, 0.13], [Math.PI, 0, 0]);
    },
    walk: [[0, -0.3, 0.8, 2], [-0.62, 0, 0.3, 1.6], [0.62, 0, 0.3, 1.8], [-0.75, 0.75, 0.24, 1.1], [0.75, 0.75, 0.24, 1.1], [-0.3, 0.75, 0.2, 0.6], [0.3, 0.75, 0.2, 0.6]],
    tips: [[0, 2.86, -0.25], [-0.6, 2.02, 0], [0.6, 2.22, 0], [-0.35, 2.36, -0.75], [0.38, 1.76, -0.72]],
  },
  {
    name: 'Fort des pirates', r: 1.8,
    make(g) {
      // Un navire de sable : la coque, la proue en pointe, le château arrière.
      put(g, box(1.5, 0.14, 2.3, 0.03), pale(), [0, 0.07, -0.25]);
      for (const s of [-1, 1]) {
        wall(g, s * 0.85, -0.3, 2.2, Math.PI / 2, 0.55);
        wall(g, s * 0.43, 1.22, 1.18, -s * -0.77, 0.55);
      }
      put(g, box(1.85, 0.95, 0.55, 0.05), wet(), [0, 0.47, -1.42]);
      for (let i = 0; i < 6; i++) put(g, box(0.18, 0.16, 0.6, 0.015), pale(), [-0.75 + i * 0.3, 1.02, -1.42]);
      for (const x of [-0.45, 0, 0.45]) arch(g, x, 0.45, -1.13, 0.16, 0.18);
      // Le mât, sa voile et le pavillon noir.
      put(g, cyl(0.055, 0.075, 2.6, 10), wood(), [0, 1.3, -0.15]);
      put(g, cyl(0.03, 0.03, 1.4, 8), wood(), [0, 1.85, -0.15], [0, 0, Math.PI / 2]);
      put(g, box(1.3, 0.85, 0.04, 0.02), paint('#f2ead8', { rough: 0.9 }), [0, 1.42, -0.1]);
      for (const y of [1.2, 1.55]) put(g, box(1.31, 0.12, 0.05, 0.01), paint('#e2475f'), [0, y, -0.1]);
      put(g, box(0.75, 0.46, 0.03, 0.008), dark(), [0.4, 2.42, -0.15]);
      for (const z of [-0.17, -0.13]) {
        put(g, ball(0.09, 10, 8), white(), [0.4, 2.47, z], null, [1, 1, 0.3]);
        for (const a of [-0.6, 0.6]) put(g, box(0.3, 0.035, 0.012, 0.004), white(), [0.4, 2.33, z], [0, 0, a]);
        for (const x of [0.37, 0.43]) put(g, ball(0.022, 6, 4), dark(), [x, 2.49, z + (z > -0.15 ? 0.03 : -0.03)]);
      }
      // Les canons, les tonneaux et le coffre.
      for (const s of [-1, 1]) for (const z of [-0.75, 0.25]) {
        put(g, cyl(0.08, 0.11, 0.5, 12), dark(), [s * 0.98, 0.45, z], [0, 0, s * -Math.PI / 2]);
        put(g, ball(0.09, 8, 6), dark(), [s * 1.25, 0.09, z + 0.25]);
      }
      for (const [x, z] of [[-0.45, 0.55], [-0.2, 0.75]]) put(g, cyl(0.14, 0.14, 0.34, 12), wood(), [x, 0.31, z]);
      put(g, box(0.42, 0.24, 0.28, 0.03), wood(), [0.42, 0.26, 0.55]);
      put(g, box(0.44, 0.08, 0.3, 0.03), gold(), [0.42, 0.42, 0.55]);
      put(g, box(0.22, 0.05, 0.8, 0.01), wood(), [0, 0.5, 2.05]);
    },
    walk: [...along(-0.85, -1.35, -0.85, 0.8, 0.7, 7), ...along(0.85, -1.35, 0.85, 0.8, 0.7, 7), ...along(-0.85, 0.85, 0, 1.65, 0.7, 4), ...along(0.85, 0.85, 0, 1.65, 0.7, 4), ...along(-0.5, -1.42, 0.5, -1.42, 1.1, 3), [0, -0.15, 0.14, 2.6]],
    tips: [[-0.8, 1.1, -1.42], [0.8, 1.1, -1.42], [0, 2.65, -0.15]],
  },
];

// Un village, à défendre contre la marée en plus des quatre grands châteaux.
export const VILLAGE = {
  name: 'Village de sable',
  make(g) {
    put(g, box(3, 0.1, 3, 0.03), pale(), [0, 0.05, 0]);
    for (const [x, z, k] of [[-0.95, -0.7, 1], [0.9, -0.85, 0.85], [-0.9, 0.75, 0.9], [0.95, 0.65, 1.1], [0, 1.05, 0.75]]) {
      put(g, box(0.62 * k, 0.45 * k, 0.55 * k, 0.02), wet(), [x, 0.1 + 0.22 * k, z]);
      put(g, cone(0.52 * k, 0.36 * k, 4), deep(), [x, 0.1 + 0.63 * k, z], [0, Math.PI / 4, 0]);
      put(g, box(0.13 * k, 0.22 * k, 0.04), deep(), [x, 0.1 + 0.11 * k, z + 0.28 * k]);
    }
    tower(g, 0, -0.1, 0.36, 1.35, '#e2475f');
    flag(g, 0, 1.85, -0.1);
  },
};

// Chaque pièce : son nom, sa forme, son encombrement et sa hauteur (on peut empiler par-dessus).
export const SHAPES = [
  {
    name: 'Château fort', r: 1.35, top: 0.55,
    make(g, r) {
      put(g, box(2, 0.14, 2, 0.03), pale(), [0, 0.07, 0]);
      for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) tower(g, x, z, 0.28, 0.75, COLORS[Math.floor(r() * 6)]);
      wall(g, 0, -0.85, 1.3, 0);
      wall(g, -0.85, 0, 1.3, Math.PI / 2);
      wall(g, 0.85, 0, 1.3, Math.PI / 2);
      for (const x of [-0.5, 0.5]) wall(g, x, 0.85, 0.42, 0);
      put(g, box(0.5, 0.16, 0.3, 0.02), wet(), [0, 0.5, 0.85]);
      tower(g, 0, -0.15, 0.4, 1.05, '#3f7fd8');
      flag(g, 0, 2, -0.15);
    },
  },
  {
    name: 'Donjon', r: 0.65, top: 1.2,
    make(g) { tower(g, 0, 0, 0.55, 1.15); for (const s of [-0.5, 0.5]) tower(g, s, 0.35, 0.18, 0.55, '#8b4fc4'); },
  },
  { name: 'Tour pointue', r: 0.34, top: 0.95, make(g, r) { tower(g, 0, 0, 0.3, 0.75, COLORS[Math.floor(r() * 6)]); } },
  { name: 'Muraille', r: 0.6, top: 0.42, make(g) { wall(g, 0, 0, 1.3, 0); } },
  {
    name: 'Pyramide', r: 1, top: 1.05,
    make(g) { for (let i = 0; i < 6; i++) put(g, box(1.7 - i * 0.27, 0.18, 1.7 - i * 0.27, 0.015), i % 2 ? pale() : wet(), [0, 0.09 + i * 0.18, 0]); put(g, cone(0.12, 0.2, 4), gold(), [0, 1.18, 0]); },
  },
  {
    name: 'Palais à coupoles', r: 1.15, top: 0.7,
    make(g) {
      put(g, box(1.5, 0.6, 1.1, 0.04), wet(), [0, 0.3, 0]);
      put(g, ball(0.45, 14, 10), pale(), [0, 0.62, 0], null, [1, 0.9, 1]);
      put(g, cone(0.07, 0.3, 8), gold(), [0, 1.14, 0]);
      for (const x of [-0.88, 0.88]) {
        put(g, cyl(0.13, 0.15, 1.15, 10), wet(), [x, 0.57, 0.3]);
        put(g, ball(0.18, 10, 8), pale(), [x, 1.2, 0.3], null, [1, 1.3, 1]);
      }
      for (const x of [-0.42, 0, 0.42]) put(g, box(0.18, 0.32, 0.04), deep(), [x, 0.18, 0.56]);
    },
  },
  {
    name: 'Tortue de sable', r: 0.85, top: 0.45,
    make(g) {
      put(g, ball(0.6, 14, 10), wet(), [0, 0.02, 0], null, [1, 0.7, 1.15]);
      for (let i = 0; i < 6; i++) put(g, ball(0.16, 8, 6), pale(), [Math.cos(i * 1.047) * 0.3, 0.36, Math.sin(i * 1.047) * 0.34], null, [1, 0.35, 1]);
      put(g, ball(0.2, 10, 8), pale(), [0, 0.18, 0.82]);
      for (const x of [-0.07, 0.07]) put(g, ball(0.035), dark(), [x, 0.27, 0.98]);
      for (const [x, z] of [[-0.62, 0.38], [0.62, 0.38], [-0.55, -0.5], [0.55, -0.5]]) put(g, ball(0.22, 8, 6), pale(), [x, 0.05, z], null, [1.2, 0.35, 0.8]);
    },
  },
  {
    name: 'Sirène', r: 1, top: 0.35,
    make(g) {
      put(g, ball(0.26, 10, 8), pale(), [0, 0.16, -0.6]);
      put(g, ball(0.3, 10, 8), wet(), [0, 0.1, -0.2], null, [1, 0.6, 1.5]);
      for (let i = 0; i < 5; i++) put(g, ball(0.25 - i * 0.03, 10, 8), paint('#6fc7b0', { rough: 1 }), [Math.sin(i * 0.7) * 0.18, 0.09, 0.2 + i * 0.22], null, [1, 0.55, 1.2]);
      for (const s of [-1, 1]) put(g, cone(0.16, 0.36, 6), paint('#6fc7b0'), [s * 0.16, 0.06, 1.36], [Math.PI / 2, 0, -s * 0.8], [1, 1, 0.3]);
      for (let i = 0; i < 9; i++) put(g, ball(0.09, 7, 5), paint('#e8a23a'), [Math.cos(i * 0.6) * 0.34, 0.07, -0.75 - Math.abs(Math.sin(i * 0.9)) * 0.14]);
    },
  },
  { name: 'Drapeau', r: 0.1, top: 0, make(g, r) { flag(g, 0, 0, 0, COLORS[Math.floor(r() * 6)]); put(g, ball(0.09), pale(), [0, 0.02, 0]); } },
  {
    name: 'Coquillage', r: 0.18, top: 0.08,
    make(g, r) { const c = ['#ff9fbf', '#fff0d8', '#ffb27a'][Math.floor(r() * 3)]; for (let i = 0; i < 5; i++) put(g, ball(0.09, 8, 6), paint(c, { rough: 0.3 }), [Math.sin((i - 2) * 0.55) * 0.13, 0.04, Math.cos((i - 2) * 0.55) * 0.13], [0, (i - 2) * 0.55, 0], [0.55, 0.35, 1.4]); },
  },
  {
    name: 'Douve', r: 1.9, top: 0, ground: true,
    make(g) {
      put(g, new THREE.RingGeometry(1.45, 1.85, 40), paint('#3fb6d8', { rough: 0.15 }), [0, 0.07, 0], [-Math.PI / 2, 0, 0]);
      for (const r of [1.43, 1.87]) put(g, ring(r, 0.07, 40), wet(), [0, 0.07, 0]);
    },
  },
];

export const SIZES = [{ name: 'mini', k: 0.38 }, { name: 'petit', k: 0.6 }, { name: 'moyen', k: 1 }, { name: 'géant', k: 2.3 }, { name: 'colossal', k: 3.5 }];
export const DECOS = ['aucune', 'fanions', 'coquillages', 'pont-levis', 'lumières', 'toutes'];
export const AROUNDS = ['aucun', 'île au trésor', 'désert', 'banquise', 'volcan'];

// ---------- Les décorations ----------
// Posées autour d'un ouvrage d'encombrement « R », et sur ses sommets « tips ».
export function decorate(g, which, R, tips) {
  const want = (name) => which === 'toutes' || which === name;
  const front = R + 0.12;
  const around = (n, rad, run) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      // La façade reste libre pour le pont.
      if (want('pont-levis') && Math.cos(a) > 0.85) continue;
      run(Math.sin(a) * rad, Math.cos(a) * rad, i, a);
    }
  };
  const dot = Math.max(0.6, Math.min(1.2, R));
  if (want('fanions')) {
    around(10, R + 0.22, (x, z, i) => {
      put(g, cyl(0.014, 0.014, 0.62 * dot, 5), white(), [x, 0.31 * dot, z]);
      put(g, cone(0.09 * dot, 0.26 * dot, 3), paint(COLORS[i % 6]), [x + 0.13 * dot, 0.55 * dot, z], [0, 0, -Math.PI / 2], [1, 1, 0.15]);
    });
    tips.forEach(([x, y, z], i) => flag(g, x, y - 0.1, z, COLORS[(i + 2) % 6]));
  }
  if (want('coquillages')) {
    around(18, R + 0.06, (x, z, i, a) => {
      const c = paint(['#ff9fbf', '#fff0d8', '#ffb27a'][i % 3], { rough: 0.25 });
      for (let n = -2; n <= 2; n++) put(g, ball(0.055 * dot, 7, 5), c, [x + Math.cos(a) * n * 0.028, 0.06, z - Math.sin(a) * n * 0.028], [0, a + n * 0.5, 0], [0.55, 0.45, 1.5]);
    });
    for (const [x, z] of [[-R * 0.72, R * 0.82], [R * 0.9, R * 0.45], [R * 0.2, -R - 0.25]]) {
      for (let n = 0; n < 5; n++) put(g, cone(0.055 * dot, 0.2 * dot, 6), paint('#ff7a3a', { rough: 0.8 }), [x + Math.sin(n * 1.257) * 0.09 * dot, 0.08, z + Math.cos(n * 1.257) * 0.09 * dot], [Math.PI / 2, 0, -n * 1.257, 'YXZ'], [1, 1, 0.45]);
    }
  }
  if (want('pont-levis')) {
    const w = 0.5 * dot, from = R * 0.72, to = front + 0.62 * dot;
    put(g, box(w * 2.4, 0.02, 0.34 * dot, 0.008), paint('#3fb6d8', { rough: 0.1 }), [0, 0.06, front + 0.24 * dot]);
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      put(g, box(w, 0.045, (to - from) / 6.4, 0.01), wood(), [0, 0.22 - t * 0.12, from + (to - from) * t]);
    }
    for (const s of [-1, 1]) {
      put(g, box(0.08 * dot, 0.75 * dot, 0.08 * dot, 0.015), wet(), [s * w * 0.66, 0.38 * dot, from]);
      beam(g, [s * w * 0.55, 0.72 * dot, from], [s * w * 0.48, 0.14, to - 0.06], 0.012 * dot, dark(), 5);
    }
  }
  if (want('lumières')) {
    around(14, R + 0.14, (x, z, i) => {
      put(g, cyl(0.012, 0.012, 0.16, 5), dark(), [x, 0.08, z]);
      put(g, ball(0.05 * dot, 8, 6), glow(['#ffd23f', '#ff8fd0', '#7dd8ff'][i % 3], 1.4, 2.4), [x, 0.19, z]);
    });
    for (const [x, y, z] of tips) put(g, ball(0.07, 8, 6), glow('#ffe28a', 1.6, 2.8), [x, y + 0.08, z]);
  }
}

// ---------- Le décor autour ----------
const palm = (g, x, z) => {
  for (let i = 0; i < 6; i++) put(g, cyl(0.07 - i * 0.005, 0.085 - i * 0.005, 0.36, 8), paint('#9a6a3a', { rough: 1 }), [x + i * i * 0.014, 0.18 + i * 0.32, z], [0, 0, -i * 0.045]);
  const top = [x + 0.42, 2.0, z];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    put(g, ball(0.42, 8, 6), paint(i % 2 ? '#3f9a45' : '#57b450', { rough: 1 }), [top[0] + Math.cos(a) * 0.36, top[1] - 0.08, top[2] + Math.sin(a) * 0.36], [0, -a, -0.35], [1, 0.1, 0.3]);
  }
  for (const s of [-0.1, 0.09]) put(g, ball(0.09, 8, 6), paint('#6a4a2a'), [top[0] + s, top[1] - 0.14, top[2] + s * 0.6]);
};
const chest = (g, x, z) => {
  put(g, box(0.56, 0.3, 0.36, 0.04), wood(), [x, 0.19, z]);
  put(g, cyl(0.18, 0.18, 0.56, 14), paint('#8a5a2a', { rough: 0.7 }), [x, 0.36, z - 0.08], [-0.6, 0, Math.PI / 2], [1, 1, 0.7]);
  for (let i = 0; i < 12; i++) put(g, cyl(0.06, 0.06, 0.025, 10), gold(), [x + Math.cos(i * 1.9) * (0.1 + (i % 4) * 0.1), 0.36 - (i % 4) * 0.09, z + Math.sin(i * 1.9) * (0.08 + (i % 4) * 0.08)]);
};
const boat = (g, x, z, ry) => {
  const b = group(g, x, 0, z, ry);
  put(b, ball(0.45, 14, 10), wood(), [0, 0.14, 0], null, [0.7, 0.42, 1.6]);
  put(b, ball(0.36, 14, 10), paint('#5a3a22'), [0, 0.24, 0], null, [0.62, 0.22, 1.5]);
  for (const s of [-1, 1]) put(b, box(0.7, 0.025, 0.07, 0.01), paint('#e8d9a8'), [s * 0.34, 0.31, 0], [0, s * 0.35, s * -0.2]);
};
const cactus = (g, x, z, s) => {
  const green = paint('#3f8a4f', { rough: 0.9 });
  put(g, cyl(0.1 * s, 0.11 * s, 0.9 * s, 10), green, [x, 0.45 * s, z]);
  put(g, ball(0.1 * s, 10, 8), green, [x, 0.9 * s, z]);
  for (const side of [-1, 1]) {
    put(g, cyl(0.06 * s, 0.06 * s, 0.26 * s, 8), green, [x + side * 0.17 * s, (0.42 + side * 0.08) * s, z], [0, 0, Math.PI / 2]);
    put(g, cyl(0.06 * s, 0.06 * s, 0.32 * s, 8), green, [x + side * 0.28 * s, (0.57 + side * 0.08) * s, z]);
    put(g, ball(0.06 * s, 8, 6), green, [x + side * 0.28 * s, (0.73 + side * 0.08) * s, z]);
  }
};
const camel = (g, x, z, ry) => {
  const c = group(g, x, 0, z, ry), fur = paint('#c08a4a', { rough: 1 });
  put(c, ball(0.3, 12, 10), fur, [0, 0.62, 0], null, [0.75, 0.75, 1.35]);
  for (const hz of [-0.14, 0.16]) put(c, ball(0.14, 10, 8), fur, [0, 0.85, hz], null, [0.85, 1.1, 0.85]);
  for (const lx of [-0.13, 0.13]) for (const lz of [-0.24, 0.24]) put(c, cyl(0.04, 0.035, 0.55, 6), fur, [lx, 0.28, lz]);
  put(c, cyl(0.07, 0.09, 0.5, 8), fur, [0, 0.86, 0.48], [0.6, 0, 0]);
  put(c, ball(0.12, 10, 8), fur, [0, 1.09, 0.66], null, [0.8, 0.85, 1.25]);
  for (const lx of [-0.05, 0.05]) put(c, ball(0.022, 6, 4), dark(), [lx, 1.14, 0.76]);
  put(c, box(0.4, 0.08, 0.2, 0.02), paint('#e2475f'), [0, 0.82, 0.02]);
};
const penguin = (g, x, z, ry) => {
  const p = group(g, x, 0, z, ry), black = paint('#22262e', { rough: 0.6 });
  put(p, ball(0.17, 12, 10), black, [0, 0.27, 0], null, [1, 1.45, 0.9]);
  put(p, ball(0.14, 12, 10), white(), [0, 0.25, 0.06], null, [0.9, 1.4, 0.75]);
  put(p, ball(0.11, 12, 10), black, [0, 0.57, 0]);
  put(p, cone(0.035, 0.11, 8), paint('#ff9a2e'), [0, 0.55, 0.13], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    put(p, ball(0.022, 6, 4), white(), [s * 0.045, 0.6, 0.09]);
    put(p, ball(0.1, 8, 6), black, [s * 0.18, 0.28, 0], [0, 0, s * 0.3], [0.22, 1.1, 0.6]);
    put(p, box(0.1, 0.035, 0.15, 0.01), paint('#ff9a2e'), [s * 0.07, 0.03, 0.08]);
  }
};
const disc = (g, rad, color, y, rough = 1) => put(g, new THREE.CircleGeometry(rad, 40), paint(color, { rough }), [0, y, 0], [-Math.PI / 2, 0, 0]);

// Le décor « which » autour d'un ouvrage d'encombrement « R ». L'angle 0 est la façade.
export function surround(g, which, R) {
  if (which === 'aucun') return;
  const rim = R + 1.5, s = R > 3 ? 1.6 : 1;
  const spot = (a, d = R + 0.85) => [Math.sin(a) * d, Math.cos(a) * d];
  if (which === 'île au trésor') {
    disc(g, rim, '#3fb6d8', 0.042, 0.1);
    disc(g, R + 0.75, '#ecd29a', 0.047);
    put(g, ring(R + 0.75, 0.05, 48), paint('#ffffff', { rough: 0.4 }), [0, 0.05, 0]);
    const palms = group(g, ...[spot(2.45)[0], 0, spot(2.45)[1]]);
    palms.scale.setScalar(s);
    palm(palms, 0, 0);
    chest(group(g, spot(-2.3)[0], 0, spot(-2.3)[1], 0.8), 0, 0);
    boat(g, ...spot(1.25, rim - 0.35), 0.3);
    for (const a of [0.8, -1.3, 3.6]) put(g, ball(0.14, 8, 6), paint('#9c94ae', { rough: 1 }), [spot(a, R + 0.65)[0], 0.08, spot(a, R + 0.65)[1]], null, [1.2, 0.7, 1]);
  } else if (which === 'désert') {
    disc(g, rim, '#e2ad5c', 0.045);
    for (const [a, w, h] of [[2.2, 0.9, 0.32], [3.3, 1.2, 0.44], [4.1, 0.8, 0.28], [1.5, 0.6, 0.2]]) {
      const [x, z] = spot(a, R + 1.05);
      put(g, ball(w * s * 0.75, 16, 8), paint('#edc377', { rough: 1 }), [x, 0, z], [0, a, 0], [1.4, (h / w) * 0.9, 0.7]);
    }
    cactus(g, ...spot(1.95), s);
    cactus(g, ...spot(-2.6), 0.75 * s);
    const herd = group(g, spot(-1.5)[0], 0, spot(-1.5)[1]);
    herd.scale.setScalar(s);
    camel(herd, 0, 0, 0.4);
    const [px, pz] = spot(-2.05, R + 1.05);
    put(g, cone(0.55 * s, 0.7 * s, 4), paint('#d99a4a', { rough: 1 }), [px, 0.35 * s, pz], [0, Math.PI / 4, 0]);
  } else if (which === 'volcan') {
    disc(g, rim, '#3a3038', 0.045);
    disc(g, R + 0.75, '#5a4650', 0.049);
    const [vx, vz] = spot(3.1, R + 0.95), hill = group(g, vx, 0, vz);
    hill.scale.setScalar(s);
    put(hill, cyl(0.2, 0.8, 1.15, 14), paint('#4a3b40', { rough: 1 }), [0, 0.57, 0]);
    put(hill, ring(0.2, 0.05, 20).rotateX(Math.PI / 2), glow('#ff7a1f', 1.2, 2.6), [0, 1.16, 0]);
    for (let i = 0; i < 4; i++) put(hill, box(0.07, 0.62, 0.05, 0.02), glow(i % 2 ? '#ff4a1f' : '#ffb020', 1, 2.2), [Math.sin(i * 1.7) * 0.4, 0.72, Math.cos(i * 1.7) * 0.4], [Math.cos(i * 1.7) * -0.48, 0, Math.sin(i * 1.7) * 0.48]);
    for (let i = 0; i < 6; i++) put(hill, ball(0.1 + (i % 3) * 0.04, 8, 6), paint('#8a8490', { rough: 1 }), [Math.sin(i * 2.2) * 0.14 * (i % 3), 1.35 + i * 0.17, Math.cos(i * 2.2) * 0.14]);
    // Des coulées qui rejoignent l'ouvrage, et des roches noires tout autour.
    for (const a of [2.4, 3.8]) put(g, box(0.16, 0.02, 0.9, 0.008), glow('#ff5a1f', 0.9, 2), [spot(a, R + 0.7)[0], 0.062, spot(a, R + 0.7)[1]], [0, a, 0]);
    for (let i = 0; i < 10; i++) {
      const [x, z] = spot(-2 + i * 0.44, rim - 0.3);
      put(g, ball(0.1 + (i % 3) * 0.05, 7, 5), paint('#22202a', { rough: 1 }), [x, 0.09, z], [i, i * 2, 0], [1.2, 0.8, 1]);
    }
  } else {
    disc(g, rim, '#3f9fcf', 0.042, 0.1);
    disc(g, rim - 0.3, '#eef7ff', 0.047, 0.35);
    for (let i = 0; i < 9; i++) {
      const [x, z] = spot(0.7 + i * 0.6, rim - 0.42);
      put(g, box(0.34, 0.14 + (i % 3) * 0.11, 0.3, 0.05), paint('#bfe4ff', { rough: 0.15 }), [x, 0.12, z], [0, i * 1.3, (i % 2) * 0.12]);
    }
    const [ix, iz] = spot(-2.5, R + 0.8), igloo = group(g, ix, 0, iz, Math.atan2(-ix, -iz));
    igloo.scale.setScalar(s);
    put(igloo, ball(0.55, 18, 10), white(), [0, 0.04, 0], null, [1, 0.85, 1]);
    for (const y of [0.16, 0.32]) put(igloo, ring(Math.sqrt(0.55 * 0.55 - (y / 0.85) ** 2), 0.012, 28), paint('#bfe4ff'), [0, y + 0.02, 0]);
    put(igloo, cyl(0.22, 0.22, 0.34, 14), white(), [0, 0.08, 0.55], [Math.PI / 2, 0, 0]);
    put(igloo, new THREE.CircleGeometry(0.16, 16), dark(), [0, 0.1, 0.73]);
    for (const [a, turn] of [[1.55, -1.2], [2.1, 2.6], [-1.35, 1]]) penguin(g, ...spot(a), turn);
  }
}
