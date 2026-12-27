// Ce que l'on peut installer sur les étages des manèges : huit ensembles au choix.
import { applyStyle } from '../core.js';
import { paint, glow, ball, cyl, cone, box, put, group, beam } from './kit.js';

export const THINGS = ['rien de plus', 'ballons', 'lanternes', 'jardin fleuri', 'fanfare', 'salon de thé', 'sapins et cadeaux', 'moulins à vent', 'étoiles'];

const TINTS = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#8b4fc4', '#ff7ab8'];
const tint = (i) => paint(TINTS[i % TINTS.length], { rough: 0.4 });
const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 });

const BUILD = {
  ballons(g, n) {
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * 0.32, y = 1.45 + (k % 2) * 0.45;
      beam(g, [0, 0, 0], [x, y - 0.25, 0], 0.012, paint('#fff7ef'), 4);
      put(g, ball(0.27, 14, 10), tint(n + k), [x, y, 0], null, [1, 1.2, 1]);
    }
  },
  lanternes(g, n) {
    put(g, cyl(0.05, 0.07, 1.3, 8), gold(), [0, 0.65, 0]);
    put(g, box(0.34, 0.42, 0.34, 0.08), glow(['#ffd98a', '#ff9ac2', '#9ad9ff'][n % 3], 1, 2.6), [0, 1.5, 0]);
    put(g, cone(0.3, 0.2, 4), tint(n), [0, 1.82, 0], [0, Math.PI / 4, 0]);
  },
  'jardin fleuri'(g, n) {
    put(g, box(1, 0.3, 0.4, 0.05), paint('#9a6a3c', { rough: 0.9 }), [0, 0.15, 0]);
    for (let k = 0; k < 5; k++) {
      const x = (k - 2) * 0.2, y = 0.55 + (k % 2) * 0.18;
      put(g, cyl(0.015, 0.015, y - 0.25, 5), paint('#3f8a4a'), [x, (y + 0.25) / 2, 0]);
      put(g, ball(0.11, 10, 8), tint(n + k), [x, y, 0]);
      put(g, ball(0.045, 8, 6), paint('#ffd23f'), [x, y, 0.1]);
    }
  },
  fanfare(g, n) {
    put(g, cyl(0.16, 0.22, 0.6, 10), tint(n), [0, 0.5, 0]);
    put(g, ball(0.17, 12, 10), paint('#f2c29b'), [0, 0.98, 0]);
    put(g, cyl(0.12, 0.14, 0.22, 10), paint('#2b3a78'), [0, 1.2, 0]);
    if (n % 2) {
      put(g, cyl(0.28, 0.28, 0.26, 16), paint('#fff7ef'), [0, 0.45, 0.34], [Math.PI / 2, 0, 0]);
      put(g, cyl(0.29, 0.29, 0.06, 16), tint(n + 2), [0, 0.45, 0.49], [Math.PI / 2, 0, 0]);
    } else {
      put(g, cyl(0.03, 0.03, 0.5, 8), gold(), [0, 0.86, 0.35], [Math.PI / 2, 0, 0]);
      put(g, cone(0.14, 0.22, 14), gold(), [0, 0.86, 0.66], [-Math.PI / 2, 0, 0]);
    }
  },
  'salon de thé'(g, n) {
    put(g, cyl(0.05, 0.05, 0.62, 8), gold(), [0, 0.31, 0]);
    put(g, cyl(0.45, 0.45, 0.06, 18), paint('#fff7ef'), [0, 0.64, 0]);
    put(g, ball(0.14, 12, 10), tint(n), [0, 0.8, 0], null, [1, 0.8, 1]);
    for (const s of [-1, 1]) {
      put(g, box(0.3, 0.08, 0.3, 0.03), tint(n + 1), [s * 0.66, 0.4, 0]);
      put(g, box(0.06, 0.46, 0.3, 0.02), tint(n + 1), [s * 0.82, 0.63, 0]);
    }
    put(g, cyl(0.025, 0.025, 1.5, 6), gold(), [0, 1.4, 0]);
    put(g, cone(0.75, 0.3, 10), tint(n + 3), [0, 2.2, 0]);
  },
  'sapins et cadeaux'(g, n) {
    put(g, cyl(0.07, 0.09, 0.3, 8), paint('#8a5a30'), [-0.2, 0.15, 0]);
    for (let k = 0; k < 3; k++) put(g, cone(0.42 - k * 0.1, 0.5, 9), paint('#2f8a4c', { rough: 0.9 }), [-0.2, 0.52 + k * 0.3, 0]);
    put(g, ball(0.09, 8, 6), glow('#ffd23f', 1, 2.4), [-0.2, 1.42, 0]);
    put(g, box(0.34, 0.34, 0.34, 0.03), tint(n), [0.38, 0.17, 0]);
    put(g, box(0.08, 0.36, 0.36, 0.01), gold(), [0.38, 0.18, 0]);
    put(g, box(0.22, 0.22, 0.22, 0.02), tint(n + 2), [0.36, 0.45, 0]);
  },
  'moulins à vent'(g, n) {
    put(g, cyl(0.03, 0.03, 1.5, 6), paint('#fff7ef'), [0, 0.75, 0]);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + n;
      put(g, box(0.4, 0.2, 0.03, 0.01), tint(n + k), [Math.cos(a) * 0.22, 1.5 + Math.sin(a) * 0.22, 0.05], [0, 0, a]);
    }
    put(g, ball(0.07, 8, 6), gold(), [0, 1.5, 0.09]);
  },
  'étoiles'(g, n) {
    put(g, cyl(0.035, 0.035, 1.2 + (n % 3) * 0.3, 6), gold(), [0, 0.6 + (n % 3) * 0.15, 0]);
    const y = 1.45 + (n % 3) * 0.3, color = ['#ffe27a', '#8fe8ff', '#ff9ae0'][n % 3];
    for (const turn of [0, Math.PI / 4]) put(g, box(0.34, 0.34, 0.08, 0.02), glow(color, 1.4, 3), [0, y, 0], [0, 0, turn]);
  },
};

// « places » : [x, y, z, orientation] ; un objet de la sorte choisie à chacune.
export function furnish(parent, kind, places) {
  const build = BUILD[THINGS[kind]];
  if (!build) return;
  places.forEach(([x, y, z, ry = 0], n) => {
    const g = group(parent, x, y, z);
    g.rotation.y = ry;
    build(g, n);
  });
  applyStyle(parent);
}
