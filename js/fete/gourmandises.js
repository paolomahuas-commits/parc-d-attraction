// Les spécialités du marché gourmand (134) : ce que le promeneur tient en main avant de le déguster.
import { THREE, mat } from '../core.js';
import { paint, box, cyl, ball, cone, ring, beam, put } from '../park/kit.js';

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

// ---------- Les belles matières ----------
// Le verre : on voit au travers, même soudé au décor.
let pane = null;
export const clear = () => {
  if (!pane) { pane = mat('#dff4ff', { realColor: '#eafaff', rough: 0.05, metal: 0.1 }); for (const m of [pane.toon, pane.real]) Object.assign(m, { transparent: true, opacity: 0.3, depthWrite: false }); }
  return pane;
};
// Un tout petit grain, sans arête arrondie : il y en a des centaines.
const grain = (a, b = a, c = a) => new THREE.BoxGeometry(a, b, c);
// Un cordon de pâte lisse, plus ou moins épais selon l'endroit : « thick(k) » multiplie le rayon.
export function dough(points, r, thick = () => 1, { closed = false, n = 44, sides = 8 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2] ?? 0)), closed), geo = new THREE.TubeGeometry(curve, n, r, sides, closed), at = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const c = curve.getPointAt(closed ? (i / n) % 1 : i / n), k = thick(i / n);
    for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j; v.fromBufferAttribute(at, q).sub(c).multiplyScalar(k).add(c); at.setXYZ(q, v.x, v.y, v.z); }
  }
  geo.computeVertexNormals();
  return geo;
}
// Une tranche d'agrume : l'écorce, la peau blanche et ses quartiers. Elle fait face à z.
export function slice(g, [x, y, z], r, rind = '#ffc61a', flesh = '#ffe14d', rot = [0, 0, 0]) {
  const s = new THREE.Group();
  s.position.set(x, y, z);
  s.rotation.set(...rot);
  g.add(s);
  put(s, cyl(r, r, r * 0.22, 20).rotateX(Math.PI / 2), paint(rind, { rough: 0.5 }), [0, 0, 0]);
  put(s, cyl(r * 0.88, r * 0.88, r * 0.26, 20).rotateX(Math.PI / 2), paint('#fffbe6', { rough: 0.7 }), [0, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    put(s, new THREE.CylinderGeometry(r * 0.72, r * 0.72, r * 0.3, 3, 1, false, -0.3, 0.6).rotateX(Math.PI / 2), paint(flesh, { rough: 0.25 }), [Math.cos(a) * r * 0.07, Math.sin(a) * r * 0.07, 0], [0, 0, a]);
  }
  return s;
}
// Une paille rayée, un peu penchée.
function strawOf(g, x, y, z, long, color, lean = -0.2) {
  const s = new THREE.Group();
  s.position.set(x, y, z);
  s.rotation.z = lean;
  g.add(s);
  for (let i = 0; i < 8; i++) put(s, cyl(0.0085, 0.0085, long / 8, 8), paint(i % 2 ? '#ffffff' : color, { rough: 0.4 }), [0, (i + 0.5) * (long / 8), 0]);
}
// Une vraie fraise, la pointe en bas : sa chair, ses graines et sa collerette ; « dip » la trempe.
const berryShape = (k = 1, from = 0, to = 1) => new THREE.LatheGeometry(Array.from({ length: 10 }, (_, i) => { const u = from + ((to - from) * i) / 9; return new THREE.Vector2(Math.max(0.0005, 0.036 * Math.sin(Math.PI * Math.min(1, u * 0.62 + 0.02)) ** 0.85 * (u > 0.86 ? 1 - ((u - 0.86) / 0.14) ** 2 * 0.55 : 1) * k), -0.048 + u * 0.09); }), 14);
export function strawberry(g, dip = null, lines = null) {
  put(g, berryShape(), paint('#dc1f38', { rough: 0.25 }), [0, 0, 0]);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, u = 0.5 + (i % 5) * 0.09, r = 0.0355 * Math.sin(Math.PI * (u * 0.62 + 0.02)) ** 0.85; put(g, ball(0.0026, 4, 2), paint('#ffe08a', { rough: 0.5 }), [Math.cos(a) * r, -0.048 + u * 0.09, Math.sin(a) * r], null, [1, 1.7, 1]); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; put(g, cone(0.008, 0.034, 5), paint('#3f9a3a', { rough: 0.8 }), [Math.cos(a) * 0.017, 0.043, Math.sin(a) * 0.017], [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25], [1, 1, 0.5]); }
  put(g, cyl(0.0025, 0.003, 0.02, 5), paint('#5cae4a'), [0, 0.053, 0]);
  if (!dip) return;
  // Le chocolat nappe les deux tiers, avec ses coulures.
  const coat = paint(dip, { rough: 0.15 });
  put(g, berryShape(1.07, 0, 0.62), coat, [0, -0.002, 0]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; put(g, ball(0.0125, 6, 4), coat, [Math.cos(a) * 0.0275, 0.006 + (i % 3) * 0.006, Math.sin(a) * 0.0275], null, [1, 1 + (i % 2) * 0.6, 0.8]); }
  if (lines) for (let i = 0; i < 4; i++) put(g, new THREE.TorusGeometry(0.019 + i * 0.0045, 0.0018, 5, 16), paint(lines, { rough: 0.2 }), [0, -0.034 + i * 0.011, 0], [Math.PI / 2 + 0.28, 0, 0]);
}

// ---------- Gaufres et bretzels composés ----------
// Chaque forme dessine la pâte et renvoie les endroits, sur la face, où poser les garnitures.
function waffle(g, form) {
  const dough = paint('#d8933a', { rough: 0.8 }), line = paint('#b9722a');
  const grid = (w, h) => {
    for (let i = -1; i <= 1; i++) {
      put(g, grain(w, 0.012, 0.058), line, [0, (i * h) / 3.4, 0]);
      put(g, grain(0.012, h, 0.058), line, [(i * w) / 3.4, 0, 0]);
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

// Le nœud du bretzel : deux oreilles, un ventre épais, les bouts croisés qui retombent dessus.
const KNOT = [[0.5, -0.6, 0.16], [0.3, -0.22, 0.13], [0, 0.1, 0.1], [-0.34, 0.5, 0.02], [-0.72, 0.64, 0], [-1, 0.24, 0], [-0.86, -0.36, 0], [-0.44, -0.76, 0], [0, -0.86, 0], [0.44, -0.76, 0], [0.86, -0.36, 0], [1, 0.24, 0], [0.72, 0.64, 0], [0.34, 0.5, -0.02], [0, 0.1, -0.1], [-0.3, -0.22, 0.06], [-0.5, -0.6, 0.16]];
function pretzel(g, form) {
  const crust = paint('#9a5a22', { rough: 0.25 }), crumb = paint('#f0cf96', { rough: 0.9 });
  const steps = (n, at) => Array.from({ length: n }, (_, i) => at(i / (n - 1), i));
  // L'entaille claire, là où la pâte s'est ouverte en cuisant.
  const split = (x, y, z, w, turn = 0) => put(g, ball(0.01, 10, 6), crumb, [x, y, z], [0, 0, turn], [w / 0.01, 0.75, 0.4]);
  if (form === 'baton') {
    put(g, dough([[0, -0.17], [0.004, -0.06], [-0.004, 0.06], [0, 0.17]], 0.036, (k) => 0.55 + Math.sin(Math.PI * k) ** 0.4 * 0.5), crust, [0, 0, 0]);
    for (let i = 0; i < 4; i++) split(0, -0.1 + i * 0.066, 0.033, 0.026, 0.6);
    return steps(12, (k, i) => [(i % 2 ? 0.016 : -0.016), -0.14 + 0.28 * k]);
  }
  if (form === 'torsade') {
    for (const s of [0, Math.PI]) put(g, dough(steps(18, (k) => [Math.sin(k * 11 + s) * 0.03, -0.17 + 0.34 * k, Math.cos(k * 11 + s) * 0.02]), 0.03, (k) => 0.5 + Math.sin(Math.PI * k) ** 0.4 * 0.55), crust, [0, 0, 0]);
    return steps(12, (k, i) => [(i % 2 ? 0.03 : -0.03), -0.14 + 0.28 * k]);
  }
  if (form === 'coeur') {
    const heart = steps(33, (k) => {
      const t = k * Math.PI * 2;
      return [0.0085 * 16 * Math.sin(t) ** 3, 0.0085 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.02];
    });
    put(g, dough(heart.slice(0, -1), 0.029, () => 1, { closed: true }), crust, [0, 0, 0]);
    return heart.filter((_, i) => i % 2);
  }
  if (form === 'anneau') {
    put(g, ring(0.105, 0.036, 28), crust, [0, 0, 0], [Math.PI / 2, 0, 0]);
    return steps(14, (k, i) => [Math.cos((i / 14) * Math.PI * 2) * 0.105, Math.sin((i / 14) * Math.PI * 2) * 0.105]);
  }
  const at = (p) => [p[0] * 0.135, p[1] * 0.135 + 0.01, p[2] * 0.2];
  put(g, dough(KNOT.map(at), 0.027, (k) => 0.55 + 0.75 * Math.sin(Math.PI * k) ** 1.3, { n: 64 }), crust, [0, 0, 0]);
  split(0, -0.11, 0.03, 0.042);
  return [3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 1, 15].map((n) => at(KNOT[n])).map(([x, y]) => [x, y]);
}

// Les garnitures se partagent les endroits libres : poudre, filet, morceaux ou nuage de crème.
function garnish(g, spots, toppings, depth) {
  const n = Math.max(1, toppings.length);
  toppings.forEach(({ color, style }, t) => {
    const pair = paint(color, { rough: style === 'filet' ? 0.2 : 0.6 });
    spots.forEach(([x, y], i) => {
      if (i % n !== t) return;
      const z = depth + t * 0.004, turn = (i * 2.4) % Math.PI;
      if (style === 'filet') put(g, grain(0.052, 0.012, 0.014), pair, [x, y, z - 0.004], [0, 0, -0.6 + Math.sin(i * 2.4) * 0.15]);
      else if (style === 'morceaux') put(g, ball(0.022, 9, 7), pair, [x, y, z + 0.006], null, [1, 1, 0.7]);
      else if (style === 'nuage') {
        put(g, ball(0.03, 9, 7), pair, [x, y, z + 0.008]);
        put(g, ball(0.018, 8, 6), pair, [x, y + 0.012, z + 0.028]);
      } else for (let k = 0; k < 3; k++) put(g, grain(0.0125), pair, [x + Math.cos(turn + k * 2.1) * 0.018, y + Math.sin(turn + k * 2.1) * 0.018, z + 0.002]);
    });
  });
}

// Plusieurs pièces tenues en éventail ; chacune se mange à son tour (« userData.units »).
function fan(food, n, k, build, spread = 0.055) {
  food.userData.units = Array.from({ length: n }, (_, i) => {
    const g = new THREE.Group(), off = i - (n - 1) / 2;
    food.add(g);
    g.position.set(off * spread * k, -Math.abs(off) * 0.012 * k, i * 0.075 * k);
    g.rotation.z = -off * 0.24;
    g.scale.setScalar(k);
    g.userData.k = k;
    build(g, i);
    return g;
  });
}

// La commande de gaufres ou de bretzels composés.
export function makePastry(kind, o, food) {
  const k = o.size ?? 1;
  food.position.y = 0.09 + 0.05 * k;
  fan(food, o.number ?? 1, k, (g) => {
    const spots = (kind === 'gaufre' ? waffle : pretzel)(g, o.form);
    garnish(g, spots, o.toppings ?? [], kind === 'gaufre' ? 0.032 : 0.03);
  });
  return kind === 'gaufre' ? '#d8933a' : '#8a5a2a';
}

// ---------- Toutes les autres gourmandises ----------
const BRIGHT = ['#e2475f', '#ffb52e', '#3fbf6a', '#3f7fd8', '#8b4fc4', '#ff7ab8'];
const hue = (color, i) => (color === 'multi' ? BRIGHT[i % BRIGHT.length] : color);
const straw = () => paint('#e8d0a0', { rough: 0.8 });

// Un décor posé sur le dessus d'une boule (pomme, glace, mousse) de rayon « r » centrée en « y ».
function sprinkle(g, toppings, r, y, x = 0, z = 0) {
  toppings.forEach(({ color, style }, t) => {
    for (let i = t; i < 18; i += toppings.length) {
      const a = i * 2.4, h = 0.3 + (i % 6) * 0.13, s = Math.sqrt(1 - h * h), pair = paint(hue(color, i), { rough: 0.5 });
      const at = [x + Math.cos(a) * s * r, y + h * r, z + Math.sin(a) * s * r];
      if (style === 'filet') put(g, grain(r * 0.55, r * 0.12, r * 0.12), pair, at, [0, -a, Math.cos(a) * 0.6]);
      else if (style === 'cube') put(g, box(r * 0.26, r * 0.22, r * 0.26, r * 0.07), pair, at, [a, a, 0]);
      else put(g, ball(r * (style === 'morceaux' ? 0.17 : style === 'nuage' ? 0.3 : 0.085), 6, 5), pair, at);
    }
  });
}

// Le pop-corn : le récipient reste droit, les grains disparaissent bouchée après bouchée.
function popcorn(o, up, food) {
  const k = o.size ?? 1, red = paint('#e2475f', { rough: 0.6 }), white = paint('#fff7ef', { rough: 0.6 });
  const corn = { sucre: '#fff2c0', sale: '#ffe9a0', caramel: '#d8912c', beurre: '#ffd45a', chocolat: '#7a4a2a', multi: 'multi' }[o.gout] ?? '#fff2c0';
  const form = o.forme;
  if (form === 'cornet') {
    put(up, cyl(0.1 * k, 0.008, 0.22 * k, 12), red, [0, 0.04 * k, 0]);
    put(up, cyl(0.103 * k, 0.09 * k, 0.03 * k, 12), white, [0, 0.13 * k, 0]);
  } else if (form === 'gobelet') {
    put(up, cyl(0.095 * k, 0.07 * k, 0.17 * k, 16), red, [0, 0.06 * k, 0]);
    put(up, cyl(0.089 * k, 0.082 * k, 0.05 * k, 16), white, [0, 0.07 * k, 0]).scale.setScalar(1.04);
  } else if (form === 'seau') {
    put(up, cyl(0.13 * k, 0.095 * k, 0.17 * k, 20), paint('#3f7fd8', { rough: 0.5 }), [0, 0.06 * k, 0]);
    put(up, ring(0.133 * k, 0.008 * k, 24), white, [0, 0.145 * k, 0]);
    put(up, new THREE.TorusGeometry(0.135 * k, 0.006 * k, 6, 20, Math.PI), straw(), [0, 0.14 * k, 0]);
  } else if (form === 'sac') {
    put(up, box(0.16 * k, 0.2 * k, 0.11 * k, 0.012), paint('#c99a62', { rough: 0.95 }), [0, 0.045 * k, 0]);
    put(up, box(0.1 * k, 0.07 * k, 0.012, 0.003), red, [0, 0.045 * k, 0.057 * k]);
  } else {
    put(up, box(0.17 * k, 0.19 * k, 0.11 * k, 0.008), white, [0, 0.05 * k, 0]);
    for (let i = -1; i <= 1; i++) for (const side of [-1, 1]) put(up, box(0.03 * k, 0.19 * k, 0.006), red, [i * 0.058 * k, 0.05 * k, side * 0.056 * k]);
  }
  food.position.y = 0.15 * k - 0.005;
  const wide = (form === 'seau' ? 0.115 : form === 'sac' || form === 'boite' ? 0.078 : 0.09) * k;
  const n = Math.min(64, Math.round(18 * k * k));
  const spot = (i, lift = 0) => {
    const a = i * 2.4, q = Math.sqrt((i + 0.5) / n);
    return [Math.cos(a) * q * wide, (1 - q * q) * 0.075 * k + (i % 3) * 0.012 * k + lift, Math.sin(a) * q * wide];
  };
  for (let i = 0; i < n; i++) put(food, ball(0.028 + 0.004 * (i % 3), 6, 5), paint(hue(corn, i), { rough: 0.85 }), spot(i));
  (o.toppings ?? []).forEach(({ color, style }, t) => {
    for (let i = t; i < n; i += 3) {
      const pair = paint(hue(color, i), { rough: 0.4 });
      if (style === 'filet') put(food, box(0.05, 0.008, 0.01, 0.003), pair, spot(i, 0.034), [0, i * 1.7, 0.3]);
      else if (style === 'cube') put(food, box(0.026, 0.022, 0.026, 0.008), pair, spot(i, 0.032), [i, i, 0]);
      else put(food, ball(0.017, 6, 5), pair, spot(i, 0.034));
    }
  });
  food.userData.bites = Math.max(4, Math.round(5 * k));
  return corn === 'multi' ? BRIGHT[1] : corn;
}

// Les fraises trempées, présentées de cinq façons ; une bouchée par fraise.
function strawberries(o, up, food) {
  const n = o.size ?? 5, form = o.forme;
  const at = [];
  if (form === 'barquette') {
    const cols = Math.ceil(Math.sqrt(n * 1.6)), rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) at.push([((i % cols) - (cols - 1) / 2) * 0.08, 0, (Math.floor(i / cols) - (rows - 1) / 2) * 0.08]);
    put(up, box(cols * 0.086, 0.035, rows * 0.086, 0.01), paint('#c99a62', { rough: 0.9 }), [0, -0.035, 0]);
  } else if (form === 'cornet' || form === 'coupe') {
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt(i) * 0.033;
      at.push([Math.cos(i * 2.4) * q, 0.07 - q * 0.45 + (i % 2) * 0.01, Math.sin(i * 2.4) * q]);
    }
    if (form === 'cornet') put(up, cyl(0.115, 0.008, 0.2, 14), paint('#e2475f', { rough: 0.6 }), [0, 0.06, 0]);
    else {
      const glassy = paint('#bfe8ff', { rough: 0.08, metal: 0.3 });
      put(up, cyl(0.12, 0.05, 0.09, 18), glassy, [0, 0.12, 0]);
      put(up, cyl(0.014, 0.014, 0.09, 8), glassy, [0, 0.04, 0]);
      put(up, cyl(0.06, 0.06, 0.012, 16), glassy, [0, -0.005, 0]);
    }
  } else if (form === 'bouquet') {
    for (let i = 0; i < n; i++) {
      const q = 0.05 + Math.sqrt((i + 0.5) / n) * 0.11, a = i * 2.4;
      at.push([Math.cos(a) * q, 0.14 - q * 0.4, Math.sin(a) * q * 0.7]);
    }
    for (const p of at) beam(up, [0, -0.02, 0], [p[0], p[1] + 0.12, p[2]], 0.005, straw(), 4);
    put(up, cyl(0.085, 0.02, 0.13, 12), paint('#ff9ab8', { rough: 0.8 }), [0, 0.02, 0]);
  } else {
    const cols = Math.ceil(n / 5);
    for (let i = 0; i < n; i++) at.push([(Math.floor(i / 5) - (cols - 1) / 2) * 0.085, (i % 5) * 0.078, 0]);
    for (let c = 0; c < cols; c++) put(up, cyl(0.006, 0.006, 0.52, 5), straw(), [(c - (cols - 1) / 2) * 0.085, 0.2, 0]);
  }
  food.position.y = form === 'bouquet' ? 0.13 : form === 'coupe' ? 0.14 : 0.12;
  food.userData.units = at.map((p, i) => {
    const g = new THREE.Group();
    g.position.set(...p);
    g.userData.k = 1;
    food.add(g);
    strawberry(g, o.chocolat, o.toppings?.length ? null : o.chocolat === '#fff0d8' ? '#5a2c16' : '#fff0d8');
    g.rotation.y = i * 1.3;
    (o.toppings ?? []).forEach(({ color }) => {
      for (let q = 0; q < 22; q++) { const a = q * 2.4, u = 0.1 + (q % 7) * 0.075, r = 0.0385 * Math.sin(Math.PI * (u * 0.62 + 0.02)) ** 0.85; put(g, grain(0.0055, 0.0055, 0.011), paint(hue(color, q), { rough: 0.5 }), [Math.cos(a) * r, -0.05 + u * 0.09, Math.sin(a) * r], [q, a, 0]); }
    });
    return g;
  });
  food.userData.per = 1;
  up.scale.setScalar(1.9);
  return '#d81f3c';
}

function loveApples(o, up, food) {
  const k = o.size ?? 1;
  food.position.y = 0.06 + 0.17 * k;
  fan(food, o.number ?? 1, k, (g) => {
    put(g, cyl(0.009, 0.009, 0.2, 6), straw(), [0, -0.13, 0]);
    put(g, ball(0.075, 16, 12), paint(o.color, { rough: 0.08, metal: 0.25 }), [0, 0, 0]);
    put(g, cyl(0.008, 0.008, 0.035, 5), paint('#3f8f3a'), [0, 0.085, 0]);
    sprinkle(g, o.toppings ?? [], 0.078, 0);
  }, 0.14);
  return o.color;
}

function floss(o, up, food) {
  const k = o.size ?? 1;
  food.position.y = 0.1 + 0.25 * k;
  fan(food, 1, k, (g) => {
    put(g, cyl(0.009, 0.009, 0.26, 6), paint('#fff7ef'), [0, -0.19, 0]);
    let i = 0;
    const tuft = (x, y, z, r) => put(g, ball(r, 10, 8), paint(hue(o.color === 'multi' ? 'multi' : o.color, i++), { rough: 1 }), [x, y, z]);
    if (o.forme === 'coeur') {
      for (const s of [-1, 1]) tuft(s * 0.07, 0.05, 0, 0.09);
      tuft(0, -0.01, 0, 0.09);
      tuft(0, -0.075, 0, 0.055);
    } else if (o.forme === 'fleur') {
      for (let p = 0; p < 6; p++) tuft(Math.cos((p / 6) * Math.PI * 2) * 0.11, Math.sin((p / 6) * Math.PI * 2) * 0.11, 0, 0.065);
      put(g, ball(0.06, 10, 8), paint('#ffe48a', { rough: 1 }), [0, 0, 0.03]);
    } else if (o.forme === 'tour') {
      for (let p = 0; p < 5; p++) tuft(0, -0.07 + p * 0.095, 0, 0.11 - p * 0.016);
    } else if (o.forme === 'ourson') {
      tuft(0, 0, 0, 0.12);
      for (const s of [-1, 1]) tuft(s * 0.095, 0.1, 0, 0.055);
      for (const s of [-1, 1]) put(g, ball(0.014, 8, 6), paint('#1d2150'), [s * 0.045, 0.025, 0.115]);
      put(g, ball(0.028, 8, 6), paint('#8a5a2a'), [0, -0.025, 0.118]);
    } else {
      tuft(0, 0, 0, 0.11);
      for (let p = 0; p < 6; p++) tuft(Math.cos(p * 2.4) * 0.085, ((p % 3) - 1) * 0.06, Math.sin(p * 2.4) * 0.085, 0.07);
    }
  });
  return o.color === 'multi' ? '#ff9ac0' : o.color;
}

function churros(o, up, food) {
  const n = o.size ?? 6, dough = paint('#c9772e', { rough: 0.8 }), form = o.forme;
  put(up, cyl(0.085 + n * 0.003, 0.03, 0.15, 14), paint('#e2475f', { rough: 0.6 }), [0, 0.02, 0]);
  food.position.y = 0.14;
  food.userData.units = Array.from({ length: n }, (_, i) => {
    const g = new THREE.Group(), q = Math.sqrt(i) * 0.022, a = i * 2.4;
    g.position.set(Math.cos(a) * q, (i % 3) * 0.012, Math.sin(a) * q * 0.7);
    g.rotation.set(Math.sin(a) * q * 3, 0, -Math.cos(a) * q * 4);
    g.userData.k = 1;
    food.add(g);
    const dot = (x, y, r = 0.015) => put(g, ball(r, 6, 5), dough, [x, y, 0]);
    let tip = [0, 0.1];
    if (form === 'boucle') {
      put(g, ring(0.042, 0.015, 16), dough, [0, 0.07, 0], [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) put(g, cyl(0.015, 0.015, 0.11, 6), dough, [s * 0.015, -0.005, 0], [0, 0, s * 0.3]);
    } else if (form === 'coeur') {
      for (let k = 0; k < 24; k++) {
        const t = (k / 24) * Math.PI * 2;
        dot(0.0036 * 16 * Math.sin(t) ** 3, 0.0036 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.07, 0.013);
      }
    } else if (form === 'spirale') {
      for (let k = 0; k < 26; k++) dot(Math.cos(k * 0.55) * (0.008 + k * 0.0015), 0.07 + Math.sin(k * 0.55) * (0.008 + k * 0.0015), 0.012);
      put(g, cyl(0.013, 0.013, 0.09, 6), dough, [0.02, 0, 0]);
    } else {
      const long = form === 'mini' ? 0.09 : 0.24;
      put(g, cyl(0.017, 0.017, long, 6), dough, [0, long / 2 - 0.08, 0]);
      tip = [0, long - 0.08];
    }
    (o.toppings ?? []).forEach(({ color, style }, t) => {
      const pair = paint(color, { rough: style === 'poudre' ? 0.8 : 0.2 }), y = tip[1] - 0.015 - t * 0.035;
      if (style === 'poudre') for (let k = 0; k < 8; k++) put(g, ball(0.0055, 4, 3), pair, [Math.cos(k * 2.4) * 0.019, y - k * 0.006, Math.sin(k * 2.4) * 0.019]);
      else if (style === 'nuage') put(g, ball(0.027, 8, 6), pair, [0, y + 0.02, 0]);
      else put(g, cyl(0.021, 0.021, 0.034, 8), pair, [0, y, 0]);
    });
    return g;
  });
  food.userData.per = 1;
  return '#c9772e';
}

// La limonade : un vrai verre transparent, ses glaçons, sa tranche de fruit, sa menthe et sa paille rayée.
const FRUIT = { '#ffe14d': ['#ffc61a', '#ffe14d'], '#ff6a8a': null, '#5fd8a8': ['#5aa82a', '#c8ea6a'], '#ffb46a': ['#ff8a3a', '#ffb46a'] };
function lemonade(o, up, food) {
  const k = o.size ?? 1, form = o.forme ?? 'verre', color = o.color ?? '#ffe14d';
  const juice = paint(color, { rough: 0.1 }), deep = paint(`#${new THREE.Color(color).multiplyScalar(0.82).getHexString()}`, { rough: 0.1 }), froth = paint('#fffdf0', { rough: 0.8 });
  food.position.y = 0.06 + 0.08 * k;
  fan(food, 1, k, (g) => {
    let top = 0.085, wide = 0.055;
    if (form === 'bouteille') {
      const shape = [[0.001, -0.1], [0.055, -0.1], [0.058, -0.08], [0.058, 0.04], [0.045, 0.085], [0.024, 0.115], [0.022, 0.165], [0.026, 0.168]].map((p) => new THREE.Vector2(...p));
      put(g, new THREE.LatheGeometry(shape.map((p) => new THREE.Vector2(p.x * 0.9, Math.min(0.1, p.y * 0.98))), 18), juice, [0, 0, 0]);
      put(g, new THREE.LatheGeometry(shape, 20), clear(), [0, 0, 0]);
      put(g, cyl(0.0595, 0.0595, 0.07, 20), paint('#fffaf0', { rough: 0.7 }), [0, -0.025, 0]);
      for (const y of [0.012, -0.062]) put(g, cyl(0.0602, 0.0602, 0.008, 20), deep, [0, y, 0]);
      if (FRUIT[color] !== null) slice(g, [0, -0.025, 0.059], 0.026, ...(FRUIT[color] ?? []));
      else { const b = new THREE.Group(); b.position.set(0, -0.025, 0.058); b.scale.setScalar(0.7); g.add(b); strawberry(b); }
      top = 0.15;
      wide = 0.016;
    } else if (form === 'coco') {
      put(g, ball(0.09, 18, 12), paint('#7a4a2a', { rough: 0.95 }), [0, 0, 0]);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, h = -0.8 + (i / 26) * 1.5, r = Math.sqrt(1 - h * h) * 0.091; put(g, grain(0.004, 0.03, 0.004), paint('#a87a4a', { rough: 1 }), [Math.cos(a) * r, h * 0.091, Math.sin(a) * r], [0, a, h]); }
      put(g, cyl(0.066, 0.06, 0.02, 20), paint('#fffaf0'), [0, 0.072, 0]);
      put(g, cyl(0.052, 0.052, 0.022, 20), juice, [0, 0.076, 0]);
      // La petite ombrelle.
      put(g, cyl(0.002, 0.002, 0.12, 5), paint('#e8d0a0'), [-0.045, 0.13, 0.01], [0, 0, 0.35]);
      for (let i = 0; i < 8; i++) put(g, new THREE.ConeGeometry(0.052, 0.026, 3, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4), paint(i % 2 ? '#fff7ef' : '#ff5f8f', { side: THREE.DoubleSide }), [-0.066, 0.187, 0.01], [0, 0, 0.35]);
      top = 0.085;
      wide = 0.045;
    } else {
      const jar = form === 'bocal', low = jar ? 0.066 : 0.046, high = jar ? 0.068 : 0.064;
      put(g, cyl(high - 0.006 - (jar ? 0 : 0.003), low - 0.004, 0.165, 20), juice, [0, 0, 0]);
      put(g, cyl(low - 0.002, low - 0.005, 0.045, 20), deep, [0, -0.0605, 0]);
      put(g, new THREE.CylinderGeometry(high, low, 0.2, 22, 1, true), clear(), [0, 0.01, 0]);
      put(g, cyl(low, low * 0.96, 0.012, 22), clear(), [0, -0.092, 0]);
      put(g, ring(high, 0.0035, 26), clear(), [0, 0.11, 0]);
      if (jar) {
        for (const y of [0.088, 0.1]) put(g, ring(high + 0.001, 0.004, 26), paint('#d8dde6', { metal: 0.85, rough: 0.2 }), [0, y, 0]);
        put(g, new THREE.TorusGeometry(0.042, 0.0085, 8, 18, Math.PI), clear(), [high - 0.002, 0.005, 0], [0, 0, -Math.PI / 2]);
      }
      // L'écume et les bulles qui montent le long du verre.
      put(g, cyl(high - 0.0095, high - 0.0095, 0.006, 20), froth, [0, 0.083, 0]);
      put(g, cyl(high - 0.018, high - 0.018, 0.008, 18), juice, [0, 0.0835, 0]);
      for (let i = 0; i < 14; i++) { const a = i * 2.4, y = -0.06 + ((i * 0.37) % 1) * 0.13, r = low + (high - low) * ((y + 0.09) / 0.2) - 0.006; put(g, ball(0.0032 + (i % 3) * 0.001, 6, 5), froth, [Math.cos(a) * r, y, Math.sin(a) * r]); }
      // La tranche à cheval sur le bord.
      if (FRUIT[color] !== null) slice(g, [-high + 0.004, 0.118, 0.012], 0.036, ...(FRUIT[color] ?? []), [0, 0.5, 0.2]);
      else { const b = new THREE.Group(); b.position.set(-high + 0.002, 0.118, 0.012); b.rotation.z = 0.5; g.add(b); strawberry(b); }
      wide = high - 0.022;
    }
    for (let i = 0; i < (o.ice ?? 0); i++) { const q = Math.sqrt((i + 0.5) / Math.max(3, o.ice)) * wide; put(g, box(0.027, 0.027, 0.027, 0.005), paint('#e9fbff', { rough: 0.05 }), [Math.cos(i * 2.4) * q, top + 0.006 + (i % 2) * 0.01 + (i > 4 ? 0.016 : 0), Math.sin(i * 2.4) * q], [i, i * 0.7, 0.3]); }
    if (color === '#5fd8a8' || color === '#ffe14d') for (let i = 0; i < 4; i++) put(g, ball(0.016, 8, 6), paint('#3fa84a', { rough: 0.7 }), [0.018 + Math.cos(i * 1.6) * 0.014, top + 0.028 + (i % 2) * 0.008, 0.026 + Math.sin(i * 1.6) * 0.012], [0.4, i * 1.6, 0.5], [1, 0.25, 0.6]);
    strawOf(g, 0.012, top - 0.02, 0, 0.16, color === '#ff6a8a' ? '#3f7fd8' : '#e2475f');
  });
  return color;
}

function iceCream(o, up, food) {
  const form = o.forme, scoops = o.scoops ?? ['#ffe9a8'], n = o.number ?? 1;
  const k = form === 'geant' ? 1.5 : 1;
  food.position.y = 0.13;
  fan(food, n, k, (g) => {
    if (form === 'pot') {
      put(g, cyl(0.098, 0.075, 0.1, 16), paint('#ff7ab8', { rough: 0.7 }), [0, -0.02, 0]);
      put(g, box(0.016, 0.12, 0.008, 0.003), straw(), [0.07, 0.09, 0], [0, 0, -0.35]);
    } else if (form === 'coupe') {
      const glassy = paint('#bfe8ff', { rough: 0.08, metal: 0.3 });
      put(g, cyl(0.11, 0.045, 0.07, 18), glassy, [0, 0, 0]);
      put(g, cyl(0.012, 0.012, 0.08, 8), glassy, [0, -0.07, 0]);
      put(g, cyl(0.05, 0.05, 0.012, 16), glassy, [0, -0.11, 0]);
    } else {
      put(g, cyl(0.085, 0.005, 0.2, 10), paint(form === 'choco' ? '#5a3018' : '#d8a25a', { rough: 0.9 }), [0, -0.075, 0]);
      if (form === 'geant') put(g, ring(0.085, 0.014, 18), paint('#5a3018'), [0, 0.025, 0]);
    }
    scoops.forEach((color, i) => put(g, ball(0.088 - i * 0.008, 14, 10), paint(color, { rough: 0.6 }), [0, 0.05 + i * 0.11, 0]));
    const last = scoops.length - 1;
    sprinkle(g, o.toppings ?? [], 0.09 - last * 0.008, 0.05 + last * 0.11);
  }, 0.14);
  return scoops[0];
}

// Le chocolat chaud : une tasse ronde et sa soucoupe, un filet de mousse et la vapeur qui s'en échappe.
function cocoa(o, up, food) {
  const k = o.size ?? 1, glaze = paint('#e2475f', { rough: 0.15 }), white = paint('#fff7ef', { rough: 0.2 }), drink = paint(o.color, { rough: 0.12 });
  food.position.y = 0.07 + 0.06 * k;
  fan(food, 1, k, (g) => {
    const bowl = [[0.001, -0.08], [0.045, -0.08], [0.05, -0.072], [0.072, -0.045], [0.084, 0], [0.087, 0.05], [0.089, 0.082], [0.085, 0.086], [0.08, 0.082], [0.077, 0.05]].map((p) => new THREE.Vector2(...p));
    put(g, new THREE.LatheGeometry(bowl, 26), glaze, [0, 0, 0]);
    put(g, cyl(0.0875, 0.0862, 0.022, 26), white, [0, 0.03, 0]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; put(g, ball(0.0085, 8, 6), paint('#ffc531', { rough: 0.3 }), [Math.cos(a) * 0.087, 0.03, Math.sin(a) * 0.087]); }
    put(g, new THREE.TorusGeometry(0.036, 0.0095, 8, 18, Math.PI * 1.15), glaze, [0.085, 0.008, 0], [0, 0, -Math.PI * 0.575]);
    put(g, cyl(0.1, 0.05, 0.012, 26), white, [0, -0.084, 0]);
    put(g, ring(0.1, 0.004, 28), glaze, [0, -0.078, 0]);
    put(g, cyl(0.08, 0.08, 0.006, 24), drink, [0, 0.072, 0]);
    put(g, new THREE.TorusGeometry(0.073, 0.006, 6, 26).rotateX(Math.PI / 2), paint(`#${new THREE.Color(o.color).lerp(new THREE.Color('#fff2dc'), 0.45).getHexString()}`, { rough: 0.7 }), [0, 0.075, 0]);
    sprinkle(g, o.toppings ?? [], 0.07, 0.07);
  });
  return o.color;
}

// La crêpe, pliée comme on l'a demandé, ses garnitures sur le dessus.
function crepes(o, up, food) {
  const k = o.size ?? 1, form = o.forme, dough = paint(o.sel === 'sale' ? '#c99248' : '#e8b45a', { rough: 0.85 });
  food.position.y = 0.09 + 0.05 * k;
  fan(food, o.number ?? 1, k, (g) => {
    let spots;
    const grid = (w, h, y = 0) => Array.from({ length: 12 }, (_, i) => [((i % 3) - 1) * w * 0.3, y + (Math.floor(i / 3) - 1.5) * h * 0.23]);
    if (form === 'triangle') {
      put(g, cyl(0.15, 0.15, 0.03, 3), dough, [0, 0, 0], [Math.PI / 2, Math.PI, 0]);
      spots = grid(0.14, 0.15, -0.01);
    } else if (form === 'rouleau') {
      put(g, cyl(0.048, 0.048, 0.3, 14), dough, [0, 0, 0]);
      put(g, cyl(0.053, 0.053, 0.11, 14), paint('#fff7ef'), [0, -0.09, 0]);
      spots = grid(0.06, 0.3, 0.02);
    } else if (form === 'carre') {
      put(g, box(0.2, 0.2, 0.04, 0.014), dough, [0, 0, 0]);
      spots = grid(0.2, 0.2);
    } else if (form === 'plat') {
      put(g, cyl(0.15, 0.15, 0.022, 26), dough, [0, 0, 0], [Math.PI / 2, 0, 0]);
      spots = grid(0.22, 0.22);
    } else {
      put(g, cyl(0.12, 0.012, 0.24, 14), dough, [0, -0.01, 0], null, [1, 1, 0.45]);
      put(g, cyl(0.07, 0.014, 0.12, 12), paint('#fff7ef'), [0, -0.075, 0]);
      spots = grid(0.16, 0.08, 0.08);
    }
    garnish(g, spots, o.toppings ?? [], form === 'rouleau' ? 0.05 : form === 'cornet' ? 0.056 : 0.024);
  }, 0.075);
  return '#e8b45a';
}

// Les marrons chauds : des marrons fendus, dans ce que l'on a choisi pour les porter.
function chestnuts(o, up, food) {
  const n = o.size ?? 8, paper = paint('#e8d3a8', { rough: 0.95 }), red = paint('#c0405a', { rough: 0.8 }), form = o.forme;
  const shell = paint({ miel: '#a8581c', vanille: '#8a5a34', cannelle: '#7a3a18', sel: '#6a4028' }[o.cuisson] ?? '#5f3318', { rough: 0.35 }), flesh = paint('#f0cf8a', { rough: 0.8 });
  const k = 0.85 + n * 0.022, wide = form === 'panier' || form === 'barquette' ? 0.115 * k : 0.085 * k;
  let base = 0.13 * k;
  if (form === 'panier') {
    put(up, cyl(0.13 * k, 0.1 * k, 0.1 * k, 18), paint('#b8834a', { rough: 1 }), [0, 0.05 * k, 0]);
    for (const y of [0.02, 0.055, 0.09]) put(up, ring(0.118 * k + y * 0.12, 0.01 * k, 22), paint('#8a5a30', { rough: 1 }), [0, y * k, 0]);
    put(up, new THREE.TorusGeometry(0.125 * k, 0.009 * k, 6, 22, Math.PI), paint('#8a5a30', { rough: 1 }), [0, 0.1 * k, 0]);
    base = 0.1 * k;
  } else if (form === 'barquette') {
    put(up, box(0.25 * k, 0.07 * k, 0.17 * k, 0.012), red, [0, 0.05 * k, 0]);
    put(up, box(0.26 * k, 0.014, 0.18 * k, 0.004), paint('#fff7ef'), [0, 0.088 * k, 0]);
    base = 0.09 * k;
  } else if (form === 'bol') {
    put(up, new THREE.SphereGeometry(0.11 * k, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paint('#2f6fb8', { rough: 0.3 }), [0, 0.12 * k, 0]);
    put(up, ring(0.108 * k, 0.009 * k, 22), paint('#fff7ef', { rough: 0.3 }), [0, 0.12 * k, 0]);
    base = 0.12 * k;
  } else if (form === 'sac') {
    put(up, box(0.17 * k, 0.2 * k, 0.11 * k, 0.014), paper, [0, 0.03 * k, 0]);
    put(up, box(0.172 * k, 0.05 * k, 0.112 * k, 0.01), red, [0, 0.03 * k, 0]);
  } else {
    put(up, cyl(0.1 * k, 0.008, 0.26 * k, 14), paper, [0, 0.02 * k, 0]);
    put(up, cyl(0.103 * k, 0.088 * k, 0.04 * k, 14), red, [0, 0.13 * k, 0]);
  }
  food.position.y = base;
  food.userData.per = Math.max(1, Math.round(8 / n));
  food.userData.units = Array.from({ length: n }, (_, i) => {
    const g = new THREE.Group(), q = Math.sqrt((i + 0.5) / n), a = i * 2.4;
    food.add(g);
    g.position.set(Math.cos(a) * q * wide, (1 - q * q) * 0.06 * k + 0.008, Math.sin(a) * q * wide);
    g.rotation.set(a * 0.3, a, 0.3);
    g.userData.k = 1;
    put(g, ball(0.032, 10, 8), shell, [0, 0, 0], null, [1.1, 0.85, 1]);
    put(g, box(0.05, 0.012, 0.012, 0.004), flesh, [0, 0.022, 0.012], [0, 0.5, 0]);
    put(g, box(0.012, 0.012, 0.05, 0.004), flesh, [0, 0.022, 0.012], [0, 0.5, 0]);
    sprinkle(g, (o.toppings ?? []).slice(0, 1 + (i % 2)), 0.03, 0);
    return g;
  });
  return '#a8581c';
}

// La boule à neige : on la garde à la main, on la secoue, et la neige retombe sur son décor.
function snowGlobe(o, up, food) {
  const k = o.size ?? 1, base = paint(o.socle ?? '#8a5a34', { rough: 0.5, metal: o.socle === '#ffc531' ? 0.6 : 0 }), white = paint('#ffffff', { rough: 0.9 });
  food.scale.setScalar(k);
  food.position.y = 0.05;
  put(food, cyl(0.082, 0.1, 0.055, 24), base, [0, 0, 0]);
  put(food, ring(0.084, 0.007, 26), paint('#ffe08a', { rough: 0.3, metal: 0.6 }), [0, 0.03, 0]);
  put(food, new THREE.SphereGeometry(0.1, 20, 8, 0, Math.PI * 2, 0, 0.9), white, [0, -0.005, 0]);
  const red = paint('#e2475f'), wood = paint('#a8703c'), green = paint('#2f8a4a');
  const s = o.scene ?? 'sapin', at = (geo, pair, x, y, z, rot, sc) => put(food, geo, pair, [x, y + 0.088, z], rot, sc);
  if (s === 'bonhomme') {
    at(ball(0.03, 12, 10), white, 0, 0.022, 0);
    at(ball(0.021, 12, 10), white, 0, 0.066, 0);
    at(cone(0.005, 0.022, 7).rotateX(Math.PI / 2), paint('#ff8a1f'), 0, 0.066, 0.028);
    at(cyl(0.02, 0.02, 0.004, 12), paint('#22242e'), 0, 0.085, 0);
    at(cyl(0.013, 0.013, 0.022, 12), paint('#22242e'), 0, 0.097, 0);
    at(ring(0.02, 0.006, 16), red, 0, 0.05, 0);
  } else if (s === 'chalet') {
    at(box(0.07, 0.04, 0.055, 0.003), wood, 0, 0.02, 0);
    for (const e of [-1, 1]) at(box(0.056, 0.008, 0.07, 0.002), white, e * 0.02, 0.054, 0, [0, 0, -e * 0.7]);
    at(box(0.016, 0.016, 0.003), paint('#ffd86a', { rough: 0.3 }), 0.016, 0.024, 0.028);
    at(box(0.013, 0.026, 0.003), red, -0.014, 0.013, 0.028);
  } else if (s === 'roue') {
    at(ring(0.042, 0.003, 30).rotateX(Math.PI / 2), red, 0, 0.056, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      at(cyl(0.0014, 0.0014, 0.042, 4), white, Math.sin(a) * 0.021, 0.056 + Math.cos(a) * 0.021, 0, [0, 0, -a]);
      at(ball(0.007, 8, 6), paint(BRIGHT[i % 6]), Math.sin(a) * 0.042, 0.056 + Math.cos(a) * 0.042, 0.002);
    }
    for (const e of [-1, 1]) at(cyl(0.002, 0.003, 0.062, 5), paint('#ffffff'), e * 0.014, 0.028, 0.004, [0, 0, e * 0.47]);
  } else if (s === 'carrousel') {
    at(cyl(0.04, 0.042, 0.008, 20), red, 0, 0.006, 0);
    at(cone(0.046, 0.028, 16), red, 0, 0.066, 0);
    at(cyl(0.005, 0.005, 0.05, 8), paint('#ffd23a'), 0, 0.032, 0);
    for (let i = 0; i < 6; i++) at(box(0.007, 0.014, 0.018, 0.003), paint(BRIGHT[i]), Math.sin(i * 1.05) * 0.03, 0.03, Math.cos(i * 1.05) * 0.03, [0, i * 1.05 + 1.57, 0]);
    at(ball(0.006, 8, 6), paint('#ffd23a'), 0, 0.083, 0);
  } else if (s === 'chateau') {
    at(box(0.05, 0.036, 0.03, 0.002), paint('#b8c8e8'), 0, 0.018, 0);
    for (const [x, h] of [[-0.03, 0.05], [0.03, 0.05], [0, 0.068]]) {
      at(cyl(0.011, 0.012, h, 12), paint('#d6e2f8'), x, h / 2, x ? 0.006 : -0.008);
      at(cone(0.015, 0.026, 12), paint('#3f7fd8'), x, h + 0.013, x ? 0.006 : -0.008);
    }
  } else if (s === 'renne') {
    at(ball(0.018, 10, 8), wood, 0, 0.042, 0, null, [1, 0.9, 1.5]);
    for (const x of [-0.01, 0.01]) for (const z of [-0.018, 0.018]) at(cyl(0.003, 0.003, 0.034, 5), wood, x, 0.017, z);
    at(ball(0.012, 10, 8), wood, 0, 0.068, 0.028);
    at(ball(0.004, 6, 5), red, 0, 0.068, 0.041);
    for (const e of [-1, 1]) at(cyl(0.0014, 0.002, 0.024, 5), paint('#5a3a20'), e * 0.01, 0.086, 0.024, [0, 0, -e * 0.5]);
  } else {
    for (let i = 0; i < 3; i++) at(cone(0.038 - i * 0.009, 0.038, 12), green, 0, 0.026 + i * 0.022, 0);
    at(cyl(0.005, 0.006, 0.014, 6), wood, 0, 0.004, 0);
    at(ball(0.007, 8, 6), paint('#ffd23a', { rough: 0.3 }), 0, 0.094, 0);
    for (let i = 0; i < 9; i++) at(ball(0.004, 6, 5), paint(BRIGHT[i % 6]), Math.cos(i * 2.4) * (0.034 - i * 0.0026), 0.018 + i * 0.007, Math.sin(i * 2.4) * (0.034 - i * 0.0026));
  }
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 18), new THREE.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0.1, depthWrite: false }));
  glass.position.y = 0.125;
  food.add(glass);
  // Les flocons : secoués, ils tourbillonnent, puis se posent.
  const tints = { or: '#ffd23a', multi: 'multi', argent: '#cfe0ff', rose: '#ff9ac8' }[o.flocons] ?? '#ffffff';
  const flakes = Array.from({ length: 34 }, (_, i) => {
    const m = put(food, ball(0.0042, 5, 4), paint(hue(tints, i), { rough: 0.6 }));
    return { m, a: i * 2.4, r: 0.02 + ((i * 37) % 70) / 1000, y: 0.03 + ((i * 53) % 60) / 1000, v: 0.018 + (i % 5) * 0.006 };
  });
  let wild = 2.4;
  food.userData.shake = () => (wild = 3.2);
  food.userData.live = (dt) => {
    wild = Math.max(0, wild - dt);
    const stir = Math.min(1, wild);
    for (const f of flakes) {
      f.a += dt * (0.4 + stir * 7);
      f.y += dt * (wild > 1.6 ? 0.13 : -f.v);
      if (f.y > 0.17) f.y = 0.17;
      const low = 0.078 + Math.max(0, 0.02 - f.r * 0.25);
      if (f.y < low) f.y = low;
      const room = Math.sqrt(Math.max(0, 0.098 ** 2 - (f.y - 0.125) ** 2)), r = Math.min(f.r, room);
      f.m.position.set(Math.cos(f.a) * r, f.y, Math.sin(f.a) * r);
    }
  };
  food.userData.live(0);
  return '#bfe8ff';
}

const TREATS = { marrons: chestnuts, boule: snowGlobe, popcorn, fraises: strawberries, pommes: loveApples, barbe: floss, churros, limonade: lemonade, glace: iceCream, chocolat: cocoa, crepes };

// La commande composée au comptoir, quelle qu'elle soit.
export function makeTreat(kind, o, up, food) {
  return TREATS[kind] ? TREATS[kind](o, up, food) : makePastry(kind, o, food);
}
