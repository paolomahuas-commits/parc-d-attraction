// La plaine des géants : un grand pré à l'écart, où les manèges et la mer de balles prennent leur
// taille géante, jusqu'à 200 mètres, sans rien écraser dans le parc.
import { applyStyle } from '../core.js';
import { PLAINE } from '../layout.js';
import { paint, cyl, cone, ball, box, put, group, bake } from './kit.js';

// « fence » : jusqu'où l'on peut y marcher (la mer de balles géante le resserre à son bord).
export const fence = { x: PLAINE.x, z: PLAINE.z, r: PLAINE.r };
const users = new Set();
// Vide, la plaine n'existe pas : une position restée là-bas est ramenée dans le parc.
export const inPlaine = (p) => users.size > 0 && Math.hypot(p.x - PLAINE.x, p.z - PLAINE.z) < PLAINE.r + 80;
let root = null;

// Un pré, des cercles de distance, quatre mâts rayés de 50, 100, 150 et 200 mètres, et tout petits au
// loin : des arbres et des maisons, pour mesurer d'un coup d'œil.
function build(parent) {
  root = group(parent);
  const still = group(root, PLAINE.x, 0, PLAINE.z);
  put(still, cyl(PLAINE.r, PLAINE.r, 0.4, 96), paint('#86c25e', { rough: 1 }), [0, -0.2, 0]);
  [[125, '#d9c48f'], [250, '#d9c48f']].forEach(([r, color]) => {
    for (let i = 0; i < r; i++) {
      const a = (i / r) * Math.PI * 2;
      put(still, box(3.2, 0.06, 1.4), paint(color, { rough: 1 }), [Math.cos(a) * r, 0.02, Math.sin(a) * r], [0, -a - Math.PI / 2, 0]);
    }
  });
  [50, 100, 150, 200].forEach((h, n) => {
    const a = Math.PI / 4 + (n * Math.PI) / 2, x = Math.cos(a) * 180, z = Math.sin(a) * 180;
    for (let y = 0; y < h; y += 10) put(still, cyl(1.1, 1.1, 10, 10), paint(y % 20 ? '#fff7ef' : '#e2475f'), [x, y + 5, z]);
    put(still, ball(2.4, 14, 10), paint('#ffd23f', { rough: 0.3 }), [x, h + 2, z]);
  });
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996, r = 270 + ((i * 37) % 130), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (i % 9 === 0) {
      put(still, box(5, 4, 4), paint(['#ffe0a8', '#ffc2cf', '#bfe3ff'][i % 3]), [x, 2, z], [0, -a, 0]);
      put(still, cone(4, 2.6, 4), paint('#c94f4f'), [x, 5.3, z], [0, Math.PI / 4 - a, 0]);
    } else {
      put(still, cyl(0.35, 0.5, 2.4, 6), paint('#8a5a30'), [x, 1.2, z]);
      put(still, ball(2.1, 8, 6), paint(i % 2 ? '#3f9a4a' : '#57b35a', { rough: 0.9 }), [x, 3.8, z]);
    }
  }
  bake(still);
  applyStyle(root);
}

export function occupy(key, on, parent) {
  if (on) {
    users.add(key);
    if (!root) build(parent);
  } else users.delete(key);
  if (root) root.visible = users.size > 0;
}
