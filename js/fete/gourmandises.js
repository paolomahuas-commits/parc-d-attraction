// Les spécialités du marché gourmand (134) : ce que le promeneur tient en main avant de le déguster.
import { THREE } from '../core.js';
import { paint, box, cyl, ball, cone, ring, put } from '../park/kit.js';

export const FOODS = { gaufre: '#d8933a', churros: '#c9772e', glace: '#ff7ab8', popcorn: '#fff2c0', fraises: '#7a3f2a', bretzel: '#8a5a2a', limonade: '#ffe14d', chocolat: '#7a4a2a' };

export function makeFood(kind, up, food) {
  const color = paint(FOODS[kind], { rough: 0.8 });
  food.position.y = 0.13;
  if (kind === 'chocolat') {
    // Une tasse fumante, son anse et trois petites guimauves.
    put(food, cyl(0.085, 0.07, 0.16, 14), paint('#e2475f', { rough: 0.3 }), [0, 0, 0]);
    put(food, cyl(0.072, 0.072, 0.02, 14), color, [0, 0.078, 0]);
    put(food, ring(0.045, 0.012, 14).rotateX(Math.PI / 2), paint('#e2475f', { rough: 0.3 }), [0.1, 0, 0]);
    for (const [x, z] of [[-0.02, 0.01], [0.025, -0.015], [0.005, 0.035]]) put(food, box(0.028, 0.022, 0.028, 0.006), paint('#ffffff'), [x, 0.095, z]);
  } else if (kind === 'gaufre') {
    put(food, box(0.2, 0.24, 0.05), color, [0, 0, 0]);
    for (let i = -1; i <= 1; i++) { put(food, box(0.2, 0.012, 0.064), paint('#b9722a'), [0, i * 0.065, 0]); put(food, box(0.012, 0.24, 0.064), paint('#b9722a'), [i * 0.055, 0, 0]); }
  } else if (kind === 'churros') {
    for (let i = -1; i <= 1; i++) put(food, cyl(0.022, 0.022, 0.3, 6), color, [i * 0.035, 0.04, 0], [0, 0, i * 0.22]);
    put(up, cyl(0.07, 0.03, 0.14, 10), paint('#e2475f'), [0, 0.03, 0]);
  } else if (kind === 'glace') {
    put(up, cyl(0.075, 0.005, 0.19, 10), paint('#d8a25a', { rough: 0.9 }), [0, 0.06, 0]);
    put(food, ball(0.095, 12, 10), color, [0, 0.07, 0]);
    put(food, ball(0.075, 12, 10), paint('#fff0c0'), [0, 0.17, 0]);
    put(food, ball(0.03), paint('#d81f3c'), [0, 0.25, 0]);
  } else if (kind === 'popcorn') {
    put(up, cyl(0.1, 0.07, 0.18, 8), paint('#e2475f'), [0, 0.06, 0]);
    for (let i = 0; i < 12; i++) put(food, ball(0.04, 7, 5), color, [Math.cos(i * 2.4) * 0.06, 0.04 + (i % 3) * 0.03, Math.sin(i * 2.4) * 0.06]);
  } else if (kind === 'fraises') {
    put(up, cyl(0.008, 0.008, 0.3, 5), paint('#e8d0a0'), [0, 0.1, 0]);
    for (let i = 0; i < 3; i++) put(food, ball(0.055, 10, 8), i % 2 ? paint('#d81f3c') : color, [0, i * 0.085, 0]);
  } else if (kind === 'bretzel') {
    put(food, ring(0.085, 0.026, 20), color, [0, 0.05, 0], [Math.PI / 2, 0, 0]);
    put(food, ring(0.045, 0.02, 16), color, [-0.038, 0.03, 0.01], [Math.PI / 2, 0, 0]);
    put(food, ring(0.045, 0.02, 16), color, [0.038, 0.03, 0.01], [Math.PI / 2, 0, 0]);
  } else {
    put(food, cyl(0.07, 0.055, 0.2, 12), paint('#ffe14d', { rough: 0.15 }), [0, 0.03, 0]);
    put(food, cyl(0.009, 0.009, 0.24, 6), paint('#e2475f'), [0.025, 0.14, 0], [0, 0, -0.25]);
    put(food, ball(0.045, 8, 6), paint('#ffd23a'), [-0.055, 0.14, 0], null, [1, 1, 0.3]);
  }
}

// ---------- Gaufres et bretzels composés ----------
// Chaque forme dessine la pâte et renvoie les endroits, sur la face, où poser les garnitures.
function waffle(g, form) {
  const dough = paint('#d8933a', { rough: 0.8 }), line = paint('#b9722a');
  const grid = (w, h) => {
    for (let i = -1; i <= 1; i++) {
      put(g, box(w, 0.012, 0.058), line, [0, (i * h) / 3.4, 0]);
      put(g, box(0.012, h, 0.058), line, [(i * w) / 3.4, 0, 0]);
    }
  };
  const spots = (w, h) => {
    const out = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) out.push([(i - 1) * w * 0.3 + (j % 2 ? 0.012 : -0.012), (j - 1.5) * h * 0.23]);
    return out;
  };
  if (form === 'ronde') {
    put(g, cyl(0.13, 0.13, 0.05, 26), dough, [0, 0, 0], [Math.PI / 2, 0, 0]);
    grid(0.17, 0.17);
    return spots(0.18, 0.18);
  }
  if (form === 'coeur') {
    for (const side of [-1, 1]) put(g, cyl(0.075, 0.075, 0.05, 20), dough, [side * 0.06, 0.045, 0], [Math.PI / 2, 0, 0]);
    put(g, box(0.135, 0.135, 0.05), dough, [0, -0.015, 0], [0, 0, Math.PI / 4]);
    grid(0.12, 0.12);
    return spots(0.2, 0.17);
  }
  if (form === 'etoile') {
    put(g, cyl(0.082, 0.082, 0.05, 20), dough, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      put(g, cone(0.052, 0.12, 4), dough, [Math.sin(a) * 0.115, Math.cos(a) * 0.115, 0], [0, 0, -a], [1, 1, 0.6]);
    }
    grid(0.1, 0.1);
    return spots(0.15, 0.15);
  }
  const [w, h] = form === 'longue' ? [0.12, 0.32] : [0.22, 0.22];
  put(g, box(w, h, 0.05, 0.012), dough, [0, 0, 0]);
  grid(w, h);
  return spots(w, h);
}

function pretzel(g, form) {
  const dough = paint('#8a5a2a', { rough: 0.45 });
  // Un cordon de pâte : des boules serrées le long d'un tracé.
  const cord = (points, r) => points.map(([x, y, z = 0]) => (put(g, ball(r, 8, 6), dough, [x, y, z]), [x, y]));
  const steps = (n, at) => Array.from({ length: n }, (_, i) => at(i / (n - 1), i));
  if (form === 'baton') {
    put(g, cyl(0.035, 0.035, 0.32, 10), dough, [0, 0, 0]);
    for (const y of [-0.16, 0.16]) put(g, ball(0.035, 10, 8), dough, [0, y, 0]);
    return steps(12, (k, i) => [(i % 2 ? 0.014 : -0.014), -0.14 + 0.28 * k]);
  }
  if (form === 'torsade') {
    cord(steps(26, (k, i) => [Math.sin(i * 0.8) * 0.032, -0.16 + 0.32 * k, Math.cos(i * 0.8) * 0.02]), 0.032);
    cord(steps(26, (k, i) => [-Math.sin(i * 0.8) * 0.032, -0.16 + 0.32 * k, -Math.cos(i * 0.8) * 0.02]), 0.032);
    return steps(12, (k, i) => [(i % 2 ? 0.035 : -0.035), -0.14 + 0.28 * k]);
  }
  if (form === 'coeur') {
    return cord(steps(44, (k) => {
      const t = k * Math.PI * 2;
      return [0.0085 * 16 * Math.sin(t) ** 3, 0.0085 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.02];
    }), 0.027);
  }
  if (form === 'anneau') {
    put(g, ring(0.105, 0.036, 28), dough, [0, 0, 0], [Math.PI / 2, 0, 0]);
    return steps(14, (k, i) => [Math.cos((i / 14) * Math.PI * 2) * 0.105, Math.sin((i / 14) * Math.PI * 2) * 0.105]);
  }
  put(g, ring(0.11, 0.032, 26), dough, [0, 0.02, 0], [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) put(g, ring(0.052, 0.025, 18), dough, [side * 0.048, -0.01, 0.012], [Math.PI / 2, 0, 0]);
  return [...steps(10, (k, i) => [Math.cos((i / 10) * Math.PI * 2) * 0.11, 0.02 + Math.sin((i / 10) * Math.PI * 2) * 0.11]), [-0.048, 0.04], [0.048, 0.04], [-0.048, -0.06], [0.048, -0.06]];
}

// Les garnitures se partagent les endroits libres : poudre, filet, morceaux ou nuage de crème.
function garnish(g, spots, toppings, depth) {
  const n = Math.max(1, toppings.length);
  toppings.forEach(({ color, style }, t) => {
    const pair = paint(color, { rough: style === 'filet' ? 0.2 : 0.6 });
    spots.forEach(([x, y], i) => {
      if (i % n !== t) return;
      const z = depth + t * 0.004, turn = (i * 2.4) % Math.PI;
      if (style === 'filet') put(g, box(0.062, 0.016, 0.014, 0.006), pair, [x, y, z], [0, 0, turn * 0.5 - 0.7]);
      else if (style === 'morceaux') put(g, ball(0.022, 9, 7), pair, [x, y, z + 0.006], null, [1, 1, 0.7]);
      else if (style === 'nuage') {
        put(g, ball(0.03, 9, 7), pair, [x, y, z + 0.008]);
        put(g, ball(0.018, 8, 6), pair, [x, y + 0.012, z + 0.028]);
      } else for (let k = 0; k < 3; k++) put(g, ball(0.008, 5, 4), pair, [x + Math.cos(turn + k * 2.1) * 0.018, y + Math.sin(turn + k * 2.1) * 0.018, z + 0.002]);
    });
  });
}

// La commande entière, en éventail : chaque pièce se mange à son tour (« userData.units »).
export function makePastry(kind, o, food) {
  const n = o.number ?? 1, k = o.size ?? 1;
  food.position.y = 0.09 + 0.05 * k;
  food.userData.units = Array.from({ length: n }, (_, i) => {
    const g = new THREE.Group(), off = i - (n - 1) / 2;
    food.add(g);
    g.position.set(off * 0.055 * k, -Math.abs(off) * 0.012 * k, i * 0.075 * k);
    g.rotation.z = -off * 0.24;
    g.scale.setScalar(k);
    g.userData.k = k;
    const spots = (kind === 'gaufre' ? waffle : pretzel)(g, o.form);
    garnish(g, spots, o.toppings ?? [], kind === 'gaufre' ? 0.032 : 0.036);
    return g;
  });
  return kind === 'gaufre' ? '#d8933a' : '#8a5a2a';
}
