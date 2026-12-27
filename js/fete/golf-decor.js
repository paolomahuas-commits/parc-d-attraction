// Ce que l'on voit d'un parcours de mini-golf : le tapis, les rebords, les pièges et les obstacles,
// chacun aux couleurs de son thème (classique, pirates, espace, bonbons).
import { THREE, applyStyle } from '../core.js';
import { bake } from '../park/kit.js';
import { paint, box, cyl, ball, cone, ring, put, group, board, gold, white, dark, wood, glow } from './outils.js';
import { HALF_U, HALF_V, border, hillAt } from './golf-parcours.js';

const LOOKS = [
  { felt: '#3f9d52', curb: '#a0673a', sand: '#e6cf8a', water: '#3fb6d8', sign: '#2f6b45', hill: ['#8a5a3a', '#ff7a2e'], loop: ['#e2475f', '#ffc531'], mill: ['#f2ead8', '#c0453a'] },
  { felt: '#c29460', curb: '#5a3a22', sand: '#ecd29a', water: '#2f9fc4', sign: '#7a3a22', hill: ['#d9b877', '#ffd23f'], loop: ['#8a5a2a', '#e8d9a8'], mill: ['#e8d9a8', '#5a3a22'] },
  { felt: '#2b3266', curb: '#aab4d6', sand: '#8d86a8', water: '#4a6cd8', sign: '#2a2f6a', hill: ['#7a5ad0', '#8fe0ff'], loop: ['#4affd2', '#b28bff'], mill: ['#aab4d6', '#4a3a8a'] },
  { felt: '#f7b9d4', curb: '#e2475f', sand: '#c07a2c', water: '#5a3420', sign: '#c0457a', hill: ['#fff6ee', '#ff7ab8'], loop: ['#ff7ab8', '#ffffff'], mill: ['#ffd9ea', '#3fc4e0'] },
  { felt: '#4f7f3a', curb: '#6a4a2a', sand: '#d9c27a', water: '#2f8a78', sign: '#2a5a30', hill: ['#8a8f6a', '#ffd23a'], loop: ['#3f9a45', '#ffd23a'], mill: ['#d9c27a', '#6a4a2a'] },
];
const SWEETS = ['#e2475f', '#ffd23a', '#2fbf6a', '#3f7fd8', '#ff8fd0', '#ff9a3a'];
const flat = (r, n = 26) => new THREE.CircleGeometry(r, n);
const TURN = [-Math.PI / 2, 0, 0];

// L'obstacle rond : champignon, tonneau, astéroïde ou bonbon.
const bump = (g, theme, u, v, rad, k) => {
  const R = rad * 0.62;
  if (theme === 1) {
    put(g, cyl(R * 0.9, R * 0.9, 0.52, 14), wood(), [u, 0.33, v]);
    put(g, cyl(R, R, 0.2, 14), paint('#8a5a2a', { rough: 0.8 }), [u, 0.33, v]);
    for (const y of [0.16, 0.5]) put(g, ring(R * 0.94, 0.025, 18), dark(), [u, y, v]);
  } else if (theme === 2) {
    put(g, ball(R * 1.05, 7, 5), paint('#8f8aa6', { rough: 1 }), [u, 0.34, v], [k, k * 1.7, 0.4], [1, 0.85, 1]);
    for (let n = 0; n < 4; n++) put(g, ball(R * 0.22, 6, 4), paint('#5f5a78', { rough: 1 }), [u + Math.cos(n * 1.7 + k) * R * 0.75, 0.38 + Math.sin(n * 2.3) * R * 0.5, v + Math.sin(n * 1.7 + k) * R * 0.75]);
  } else if (theme === 3) {
    const color = paint(SWEETS[k % 6], { rough: 0.25 });
    if (rad > 0.38) {
      put(g, cyl(R, R, 0.2, 16), white(), [u, 0.17, v]);
      put(g, cyl(0.035, 0.035, 0.85, 8), white(), [u, 0.68, v]);
      put(g, cyl(R * 1.1, R * 1.1, 0.09, 20), color, [u, 1.18, v], [0, 0, Math.PI / 2]);
      for (const n of [0.75, 0.4]) put(g, ring(R * n, 0.03, 20), white(), [u + 0.06, 1.18, v], [0, 0, Math.PI / 2]);
    } else {
      put(g, ball(R * 1.02, 14, 10), color, [u, 0.08, v], null, [1, 1.45, 1]);
      for (let n = 0; n < 7; n++) put(g, ball(0.02, 5, 4), white(), [u + Math.cos(n * 0.9) * R * 0.75, 0.28 + (n % 3) * 0.08, v + Math.sin(n * 0.9) * R * 0.75]);
    }
  } else if (theme === 4) {
    // Une tête de pierre moussue.
    put(g, cyl(R * 0.9, R, 0.5, 9), paint('#8a8f6a', { rough: 1 }), [u, 0.32, v]);
    put(g, ball(R * 0.92, 9, 7), paint('#5f7a40', { rough: 1 }), [u, 0.57, v], null, [1, 0.5, 1]);
    for (const e of [-0.35, 0.35]) put(g, ball(R * 0.14, 6, 5), dark(), [u + e * R, 0.4, v + R * 0.9]);
  } else {
    put(g, cyl(rad * 0.45, rad * 0.6, 0.5, 12), paint('#f2ead8'), [u, 0.3, v]);
    put(g, ball(rad, 16, 10), paint('#d8453f', { rough: 0.6 }), [u, 0.55, v], null, [1, 0.55, 1]);
    for (let n = 0; n < 6; n++) put(g, ball(rad * 0.13, 6, 5), white(), [u + Math.cos(n * 1.047) * rad * 0.62, 0.72, v + Math.sin(n * 1.047) * rad * 0.62], null, [1, 0.4, 1]);
  }
};

// L'obstacle qui bouge : ballon, boulet, soucoupe ou bille de gomme.
const mover = (parent, theme, m, k) => {
  const g = group(parent);
  const r = m.r;
  if (theme === 1) {
    put(g, ball(r, 16, 12), paint('#2a2d36', { rough: 0.35, metal: 0.6 }), [0, 0, 0]);
    put(g, ball(r * 0.2, 6, 5), white(), [r * 0.55, r * 0.6, r * 0.35]);
  } else if (theme === 2) {
    put(g, ball(r * 1.15, 16, 10), paint('#c9cfe4', { rough: 0.2, metal: 0.8 }), [0, -r * 0.3, 0], null, [1, 0.42, 1]);
    put(g, ball(r * 0.55, 12, 10), glow('#4affd2', 0.8, 1.8), [0, r * 0.05, 0]);
    for (let n = 0; n < 6; n++) put(g, ball(r * 0.1, 6, 5), glow('#ffd23a', 1, 2), [Math.cos(n * 1.047) * r, -r * 0.3, Math.sin(n * 1.047) * r]);
  } else if (theme === 3) {
    put(g, ball(r, 16, 12), paint(SWEETS[(k + 2) % 6], { rough: 0.1 }), [0, 0, 0]);
    put(g, ring(r * 0.99, 0.02, 24), white(), [0, 0, 0]);
  } else if (theme === 4) {
    // Une noix de coco qui roule.
    put(g, ball(r, 14, 10), paint('#7a5230', { rough: 1 }), [0, 0, 0]);
    for (const [x, y] of [[-0.3, 0.35], [0.3, 0.35], [0, -0.05]]) put(g, ball(r * 0.16, 6, 5), paint('#3a2416'), [x * r, y * r, r * 0.9]);
  } else {
    put(g, ball(r, 16, 12), paint('#e2475f', { rough: 0.4 }), [0, 0, 0]);
    put(g, ring(r * 0.99, r * 0.14, 24), white(), [0, 0, 0]);
  }
  return g;
};

const trapsOf = (g, live, theme, look, h) => {
  for (const [u, v, r] of h.sand) {
    put(g, flat(r), paint(look.sand, { rough: theme === 3 ? 0.15 : 1 }), [u, 0.074, v], TURN);
    put(g, ring(r, 0.025, 36), paint(theme === 3 ? '#8a5218' : '#cdb36a', { rough: 1 }), [u, 0.076, v]);
    for (let n = 0; n < 9; n++) put(g, ball(0.03, 6, 4), paint(theme === 3 ? '#e9b45a' : '#c9ad66'), [u + Math.cos(n * 2.4) * r * 0.72 * ((n % 3) / 3 + 0.34), 0.08, v + Math.sin(n * 2.4) * r * 0.72 * ((n % 3) / 3 + 0.34)]);
  }
  for (const [u, v, r] of h.water) {
    put(g, flat(r), paint(look.water, { rough: 0.08 }), [u, 0.078, v], TURN);
    put(g, ring(r, 0.04, 40), paint(theme === 3 ? '#8a5a3a' : '#e8f4f8', { rough: 0.4 }), [u, 0.085, v]);
    for (const n of [0.66, 0.36]) put(g, ring(r * n, 0.012, 28), paint(theme === 3 ? '#7a4a2c' : '#a8e4f2', { rough: 0.2 }), [u, 0.083, v]);
  }
  for (const [u, v, r, reach] of h.noir) {
    put(g, flat(r, 30), paint('#04020a', { rough: 1 }), [u, 0.082, v], TURN);
    put(g, ring(r, 0.05, 36), glow('#b06aff', 1, 2.2), [u, 0.09, v]);
    put(g, ring(r * 0.6, 0.018, 24), glow('#6a3ad0', 0.8, 1.8), [u, 0.09, v]);
    put(g, ring((r + reach) / 2, 0.012, 40), glow('#4a2a9a', 0.6, 1.4), [u, 0.076, v]);
  }
  for (const [u, v, r, du, dv] of h.boost) {
    const a = Math.atan2(dv, du), pad = group(g, u, 0, v, -a);
    put(pad, box(r * 1.7, 0.02, r * 1.5, 0.008), paint(theme === 3 ? '#2a1a22' : '#1d2150', { rough: 0.6 }), [0, 0.074, 0]);
    for (let n = -1; n <= 1; n++) for (const s of [-1, 1]) put(pad, box(r * 0.55, 0.02, 0.09, 0.008), glow('#ffd23a', 1, 2), [n * r * 0.48, 0.09, s * r * 0.24], [0, s * 0.72, 0]);
  }
  const eddies = [];
  for (const [u, v, r] of h.swirl) {
    const spin = group(live, u, 0, v);
    for (let n = 0; n < 9; n++) {
      const arm = put(spin, new THREE.TorusGeometry(r * (0.3 + (n % 3) * 0.3), 0.022, 5, 18, 1.3), white(), [0, 0.085 + (n % 3) * 0.002, 0], [-Math.PI / 2, 0, 0]);
      arm.rotation.z = n * 2.1;
    }
    eddies.push(spin);
  }
  return eddies;
};

const pipesOf = (g, theme, h) => {
  for (const p of h.pipes) {
    const tint = p.portal ? glow(p.color, 0.9, 2) : paint(p.color, { rough: 0.4, metal: 0.3 });
    for (const [u, v] of p.cannon ? [p.in] : [p.in, p.out]) {
      put(g, ring(0.3, p.portal ? 0.06 : 0.09, 22), tint, [u, 0.36, v], [0, 0, Math.PI / 2]);
      put(g, flat(0.28, 20), paint(p.portal ? '#140a2a' : '#111111', { side: THREE.DoubleSide }), [u, 0.36, v], [0, Math.PI / 2, 0]);
    }
    if (p.portal) continue;
    if (p.cannon) {
      // La bouche du canon, à la sortie, tournée vers où il tire.
      const a = Math.atan2(p.to[1], p.to[0]), at = group(g, p.out[0] - Math.cos(a) * 0.45, 0, p.out[1] - Math.sin(a) * 0.45, -a);
      put(at, cyl(0.19, 0.25, 0.75, 16), paint('#2a2d36', { rough: 0.3, metal: 0.7 }), [0, 0.36, 0], [0, 0, -Math.PI / 2]);
      put(at, ring(0.2, 0.035, 18), dark(), [0.38, 0.36, 0], [0, 0, Math.PI / 2]);
      for (const z of [-0.27, 0.27]) put(at, cyl(0.2, 0.2, 0.08, 14), wood(), [-0.1, 0.2, z], [Math.PI / 2, 0, 0]);
      continue;
    }
    // Le tuyau passe par-dessus la piste.
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(p.in[0] + 0.05, 0.36, p.in[1]), new THREE.Vector3((p.in[0] + p.out[0]) / 2, 1.5, (p.in[1] + p.out[1]) / 2), new THREE.Vector3(p.out[0] - 0.05, 0.36, p.out[1])]);
    put(g, new THREE.TubeGeometry(path, 24, 0.16, 10), tint, [0, 0, 0]);
  }
};

const hillOf = (g, theme, look, k) => {
  put(g, cyl(k.flat, k.r, k.h, 36, 1), paint(look.hill[0], { rough: theme === 3 ? 0.6 : 1 }), [k.u, k.h / 2 + 0.06, k.v]);
  const edge = theme === 2 ? glow(look.hill[1], 0.8, 1.8) : paint(look.hill[1], { glow: [0.5, 1.6] });
  put(g, ring(k.flat + 0.06, 0.06, 28), edge, [k.u, k.h + 0.06, k.v]);
  for (let n = 0; n < 7; n++) {
    const x = k.u + Math.sin(n * 0.9) * (k.r + k.flat) / 2, z = k.v + Math.cos(n * 0.9) * (k.r + k.flat) / 2;
    if (theme === 3) put(g, box(0.16, 0.035, 0.05, 0.012), paint(SWEETS[n % 6]), [x, k.h / 2 + 0.085, z], [0, n * 2.3, 0]);
    else put(g, box(0.09, 0.03, k.r - k.flat, 0.012), edge, [x, k.h / 2 + 0.08, z], [Math.atan2(k.h, k.r - k.flat), n * 0.9, 0, 'YXZ']);
  }
};

const millOf = (g, live, theme, look) => {
  const walls = paint(look.mill[0]), roof = paint(look.mill[1]);
  for (const side of [-1, 1]) put(g, box(1.3, 1.5, 0.75, 0.05), walls, [0, 0.75, side * 0.85]);
  put(g, box(1.3, 1.1, 2.5, 0.05), walls, [0, 1.7, 0]);
  if (theme === 3) {
    // La machine à bonbons : son globe rempli de billes de gomme.
    put(g, cyl(0.7, 0.85, 0.25, 20), roof, [0, 2.38, 0]);
    for (let n = 0; n < 34; n++) put(g, ball(0.17, 8, 6), paint(SWEETS[n % 6], { rough: 0.15 }), [Math.cos(n * 2.4) * 0.55 * Math.sin((n / 33) * 2.4 + 0.4), 2.62 + (n / 33) * 0.95, Math.sin(n * 2.4) * 0.55 * Math.sin((n / 33) * 2.4 + 0.4)]);
    put(g, cone(0.3, 0.22, 16), roof, [0, 3.75, 0]);
  } else put(g, cone(1.5, 1, 4), roof, [0, 2.75, 0], [0, Math.PI / 4, 0]);
  for (const z of [-0.85, 0.85]) put(g, box(0.05, 0.4, 0.3, 0.01), dark(), [-0.68, 1.75, z]);
  // Les ailes, du côté du départ : une pale passe devant le tunnel à chaque quart de tour.
  const wheel = group(live, -0.78, 1.72, 0);
  for (let n = 0; n < 4; n++) {
    const arm = group(wheel);
    arm.rotation.x = (n * Math.PI) / 2;
    put(arm, box(0.06, 1.55, 0.09, 0.02), wood(), [0, -0.78, 0]);
    put(arm, box(0.03, 0.95, 0.34, 0.01), theme === 3 ? paint(SWEETS[n], { rough: 0.3 }) : white(), [0, -1.05, 0.16]);
  }
  put(wheel, ball(0.16, 10, 8), gold(), [-0.04, 0, 0]);
  return wheel;
};

const loopOf = (g, look) => {
  const rail = paint(look.loop[0], { rough: 0.4 });
  for (const v of [-0.3, 0.3]) put(g, ring(0.95, 0.07, 40), rail, [0, 1.02, v], [Math.PI / 2, 0, 0]);
  for (let n = 0; n < 16; n++) {
    const a = (n / 16) * Math.PI * 2;
    put(g, box(0.22, 0.04, 0.62, 0.01), paint(look.loop[1], { rough: 0.5 }), [Math.sin(a) * 0.95, 1.02 - Math.cos(a) * 0.95, 0], [0, 0, a]);
  }
  for (const u of [-1.05, 1.05]) for (const v of [-0.36, 0.36]) put(g, cyl(0.05, 0.05, 1.1, 8), white(), [u, 0.55, v]);
};

// Construit les six trous d'un parcours à leurs places. Ce qui bouge reste à part.
export function buildCourse(ctx, holes, theme) {
  const look = LOOKS[theme];
  const still = group(ctx.root), live = group(ctx.root);
  const built = { still, live, theme, blades: [], movers: [], eddies: [], solids: [], lamps: null };
  holes.forEach((h, i) => {
    const turn = h.turn > 0 ? 0 : Math.PI;
    const g = group(still, h.x, 0, h.z, turn), m = group(live, h.x, 0, h.z, turn);
    const felt = paint(look.felt, { rough: 1 }), curb = paint(look.curb, { rough: 0.8 });
    put(g, box(HALF_U * 2, 0.06, HALF_V * 2, 0.01), felt, [0, 0.04, 0]);
    // Le grain du tapis : planches, étoiles ou vermicelles.
    if (theme === 1) for (let n = -4; n <= 4; n++) put(g, box(HALF_U * 2 - 0.2, 0.006, 0.02, 0.002), paint('#9a6f40', { rough: 1 }), [0, 0.071, n * 0.72]);
    if (theme === 2) for (let n = 0; n < 46; n++) put(g, ball(0.018 + (n % 3) * 0.006, 5, 4), glow('#ffffff', 0.5, 1.6), [Math.sin(n * 7.1) * 4.8, 0.071, Math.cos(n * 3.7) * 3.2]);
    if (theme === 3) for (let n = 0; n < 60; n++) put(g, box(0.09, 0.008, 0.025, 0.003), paint(SWEETS[n % 6]), [Math.sin(n * 5.3) * 4.8, 0.073, Math.cos(n * 2.9) * 3.2], [0, n * 1.3, 0]);
    for (const [u1, v1, u2, v2] of [...border, ...h.walls]) {
      const len = Math.hypot(u2 - u1, v2 - v1), ry = -Math.atan2(v2 - v1, u2 - u1);
      put(g, box(len + 0.16, 0.24, 0.16, 0.04), curb, [(u1 + u2) / 2, 0.14, (v1 + v2) / 2], [0, ry, 0]);
      // Les rebords de sucre d'orge sont rayés.
      if (theme === 3) for (let n = 0.3; n < len - 0.15; n += 0.55) put(g, box(0.18, 0.246, 0.166, 0.03), white(), [u1 + ((u2 - u1) * n) / len, 0.14, v1 + ((v2 - v1) * n) / len], [0, ry, 0]);
    }
    // Le tapis de départ, le godet et son fanion numéroté.
    put(g, box(0.7, 0.02, 1, 0.01), dark(), [h.tee[0], 0.08, h.tee[1]]);
    const top = hillAt(h, h.cup[0], h.cup[1]);
    put(g, cyl(h.hole - 0.01, h.hole - 0.01, 0.02, 20), paint('#0d1a12', { rough: 1 }), [h.cup[0], top + 0.084, h.cup[1]]);
    put(g, ring(h.hole, 0.022, 24), white(), [h.cup[0], top + 0.097, h.cup[1]]);
    put(g, cyl(0.022, 0.022, 1.3, 6), white(), [h.cup[0] + 0.2, top + 0.7, h.cup[1]]);
    if (theme === 1) {
      put(g, box(0.5, 0.32, 0.02, 0.005), dark(), [h.cup[0] + 0.47, top + 1.2, h.cup[1]]);
      for (const z of [-0.015, 0.015]) put(g, ball(0.07, 8, 6), white(), [h.cup[0] + 0.47, top + 1.23, h.cup[1] + z], null, [1, 1, 0.3]);
    } else put(g, box(0.5, 0.3, 0.02, 0.005), paint(SWEETS[i % 6]), [h.cup[0] + 0.47, top + 1.2, h.cup[1]]);
    for (let k = 0; k <= i; k++) put(g, ball(0.028, 6, 5), theme === 1 ? gold() : white(), [h.cup[0] + 0.3 + (k % 3) * 0.14, top + 1.1 - Math.floor(k / 3) * 0.1, h.cup[1] + 0.022]);

    h.bumps.forEach(([u, v, rad], k) => bump(g, theme, u, v, rad, i + k));
    built.eddies.push(...trapsOf(g, m, theme, look, h));
    h.movers.forEach((data, k) => built.movers.push({ hole: h, data, mesh: mover(m, theme, data, i + k) }));
    pipesOf(g, theme, h);
    if (h.hill) hillOf(g, theme, look, h.hill);
    if (h.mill) {
      built.blades.push({ hole: h, mesh: millOf(g, m, theme, look) });
      for (const side of [-1, 1]) built.solids.push({ x: h.x, z: h.z + side * 1.1 * h.turn, hw: 0.7, hd: 0.65, tall: 2.8 });
    }
    if (h.loop) loopOf(g, look);
    if (h.chest) {
      const [u, v] = h.chest;
      put(g, box(0.62, 0.34, 0.68, 0.04), wood(), [u, 0.24, v]);
      put(g, cyl(0.31, 0.31, 0.68, 16), paint('#8a5a2a', { rough: 0.7 }), [u, 0.41, v], [Math.PI / 2, 0, 0], [1, 1, 0.6]);
      for (const z of [-0.2, 0.2]) put(g, box(0.66, 0.4, 0.07, 0.02), gold(), [u, 0.3, v + z]);
      for (let n = 0; n < 6; n++) put(g, cyl(0.07, 0.07, 0.02, 10), gold(), [u + Math.cos(n) * 0.55, 0.082, v + Math.sin(n * 2) * 0.55]);
    }
    for (const [u, v] of h.mast ?? []) {
      put(g, cyl(0.07, 0.09, 2.8, 10), wood(), [u, 1.4, v]);
      put(g, box(0.05, 1, 1.15, 0.01), paint('#f2ead8'), [u, 1.85, v]);
      put(g, box(0.06, 0.28, 0.48, 0.01), dark(), [u, 2.85, v + 0.24]);
      const [x, z] = [h.x + u * h.turn, h.z + v * h.turn];
      built.solids.push({ x, z, hw: 0.14, hd: 0.14, tall: 2.8 });
    }

    // Le panneau du trou.
    const plate = board(`${i + 1}. ${h.name}`, look.sign, 2.6, 0.55);
    const px = h.x - 3.2 * h.turn, pz = h.z - (HALF_V + 0.45) * h.turn;
    plate.position.set(px, 0.75, pz);
    plate.rotation.y = h.turn > 0 ? Math.PI : 0;
    live.add(plate);
    const back = plate.clone();
    back.rotation.y += Math.PI;
    live.add(back);
    for (const side of [-1, 1]) put(still, cyl(0.04, 0.04, 0.6, 6), wood(), [px + side, 0.3, pz]);
  });
  bake(still);
  applyStyle(still);
  applyStyle(live);
  return built;
}

// La nuit, les bordures et les godets s'allument.
export function lampsFor(ctx, holes) {
  const lamps = group(ctx.root);
  holes.forEach((h, n) => {
    const g = group(lamps, h.x, 0, h.z, h.turn > 0 ? 0 : Math.PI);
    const line = glow(['#4affd2', '#ff6ad5', '#ffd23a', '#6fb4ff', '#8dff6a', '#ff9a3a'][n], 1.4, 2.6);
    for (const [u1, v1, u2, v2] of border) put(g, box(Math.hypot(u2 - u1, v2 - v1), 0.04, 0.06, 0.01), line, [(u1 + u2) / 2, 0.28, (v1 + v2) / 2], [0, -Math.atan2(v2 - v1, u2 - u1), 0]);
    const top = hillAt(h, h.cup[0], h.cup[1]);
    put(g, ring(h.hole + 0.07, 0.035, 24), line, [h.cup[0], top + 0.1, h.cup[1]]);
    put(g, ball(0.09, 8, 6), line, [h.cup[0] + 0.2, top + 1.42, h.cup[1]]);
  });
  bake(lamps);
  applyStyle(lamps);
  return lamps;
}
