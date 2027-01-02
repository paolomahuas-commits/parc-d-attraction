// Le Grand Prix des karts : des circuits dessinés à la volée (tracé, taille, relief, étages), une
// course réglable et des karts qui glissent le long des bords au lieu de s'y coincer.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { conifer, canopy, tinted, foliage, bark } from '../arbres.js';
import { PLUS } from '../layout.js';
import { glow, cloth, ball, cone, ring, beam, swag } from '../park/kit.js';
import { signpost } from '../park/attractions.js';
import { occupy } from '../park/plaine.js';
import { paint, box, cyl, put, group, bake, board, white, dark, chrome, gold, wood, neighbour, seatAt, wrap, clamp, pick } from './outils.js';

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
// Les grands circuits ont leur propre vallée, à l'écart du parc.
export const VALLEE = { x: -2400, z: -1700, r: 430 };
const STOREY = 6.6; // assez haut pour que la vue de derrière passe entre deux étages

// ---------- Les tracés ----------
// Des points sur un rectangle de 2 sur 2 ; on les lisse ensuite jusqu'à ce que tous les virages passent.
const polar = (f, n = 48) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, r = f(a); return [Math.cos(a) * r, Math.sin(a) * r]; });
export const SHAPES = [
  { name: 'Grand Prix', pts: () => [[-1, -0.85], [-0.3, -1], [0.55, -0.95], [0.98, -0.55], [0.9, 0.05], [0.45, 0.2], [0.28, 0.6], [0.5, 1], [0.05, 1], [-0.4, 0.9], [-0.55, 0.25], [-0.95, 0.55], [-1, -0.1]] },
  { name: 'anneau de vitesse', pts: () => polar(() => 1) },
  { name: 'haricot', pts: () => [[-1, -0.4], [-0.7, -1], [0, -0.95], [0.7, -1], [1, -0.4], [1, 0.5], [0.72, 1], [0.35, 0.72], [0, 0.18], [-0.35, 0.72], [-0.72, 1], [-1, 0.5]] },
  { name: 'trèfle', pts: () => polar((a) => 1 + 0.3 * Math.cos(3 * a + 0.5)) },
  { name: 'étoile', pts: () => polar((a) => 1 + 0.2 * Math.cos(5 * a), 80) },
  { name: 'huit à pont', cross: true, pts: () => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2; return [Math.sin(a), Math.sin(2 * a) * 0.95]; }) },
  // Jamais deux fois le même.
  { name: 'au hasard', pts: () => { const w = Array.from({ length: 4 }, () => [(Math.random() * 0.34), Math.random() * 7]); return polar((a) => 1 + w.reduce((s, [k, o], i) => s + (k / (1 + i * 0.35)) * Math.cos((i + 2) * a + o), 0), 80); } },
];
const SAFE = SHAPES[2];

const lengthOf = (p) => p.reduce((s, a, i) => s + Math.hypot(p[(i + 1) % p.length][0] - a[0], p[(i + 1) % p.length][1] - a[1]), 0);
// Le même contour, en « n » points également espacés.
function even(p, n) {
  const total = lengthOf(p), out = [];
  let i = 0, done = 0, a = p[0], b = p[1 % p.length], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let k = 0; k < n; k++) {
    const want = (k / n) * total;
    while (done + seg < want && i < p.length - 1) {
      done += seg;
      i++;
      a = p[i];
      b = p[(i + 1) % p.length];
      seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    const u = seg ? (want - done) / seg : 0;
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  return out;
}
const fit = (p, hx, hz) => {
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return p.map(([x, z]) => [((x - x0) / (x1 - x0) - 0.5) * 2 * hx, ((z - z0) / (z1 - z0) - 0.5) * 2 * hz]);
};
// Le rayon du virage en chaque point (positif ou négatif selon le côté).
const bendsOf = (p, j = 3) => p.map((q, i) => {
  const n = p.length, a = p[(i - j + n) % n], b = p[(i + j) % n];
  const t1 = Math.atan2(q[0] - a[0], q[1] - a[1]), t2 = Math.atan2(b[0] - q[0], b[1] - q[1]);
  const turn = wrap(t2 - t1), d = (Math.hypot(q[0] - a[0], q[1] - a[1]) + Math.hypot(b[0] - q[0], b[1] - q[1])) / 2;
  return Math.abs(turn) < 1e-4 ? 1e4 : d / turn;
});
function contour(shape, hx, hz, tight) {
  let p = new THREE.CatmullRomCurve3(shape.pts().map(([x, z]) => new THREE.Vector3(x * hx, 0, z * hz)), true, 'centripetal').getPoints(400).slice(0, -1).map((v) => [v.x, v.z]);
  p = fit(even(p, 360), hx, hz);
  for (let round = 0; round < 80; round++) {
    if (Math.min(...bendsOf(p).map(Math.abs)) >= tight) break;
    for (let k = 0; k < 14; k++) p = p.map((q, i) => { const a = p[(i + 359) % 360], b = p[(i + 1) % 360]; return [(a[0] + b[0]) / 4 + q[0] / 2, (a[1] + b[1]) / 4 + q[1] / 2]; });
    p = fit(even(p, 360), hx, hz);
  }
  // Le départ se fait au milieu de la partie la plus droite.
  const bend = bendsOf(p).map((r) => 1 / Math.abs(r));
  let best = 0, least = Infinity;
  for (let i = 0; i < 360; i++) {
    let sum = 0;
    for (let k = -26; k <= 20; k++) sum += bend[(i + k + 360) % 360] * (shape.cross && Math.hypot(...p[i]) < hx * 0.35 ? 9 : 1);
    if (sum < least - 1e-6) (least = sum), (best = i);
  }
  return [...p.slice(best), ...p.slice(0, best)];
}

// La piste : des points tous les « step » mètres, avec leur direction, leur côté et leur hauteur.
export function course({ shape = 0, size = 0, floors = 0, at = { x: 0, z: 0 } } = {}) {
  const S = SIZES[size], width = S.width, kind = SHAPES[shape];
  const storeys = Math.max(0, [0, 0, 1, 2, 3, 5][floors]), spiral = storeys > 0 && !kind.cross;
  const gap = spiral ? width / 2 + 0.9 : 0;
  const hx = S.w - width / 2 - gap, hz = S.d - width / 2 - gap, tight = Math.max(width * 0.72, 5.2) + gap;
  const plot = (def) => {
    const base = contour(def, hx, hz, tight);
    if (!spiral) return base.map((q) => [...q, 0]);
    // Deux anneaux côte à côte : on monte à l'intérieur, on redescend à l'extérieur.
    const M = base.length, laps = storeys * 2, out = [];
    let area = 0;
    base.forEach((q, i) => { const b = base[(i + 1) % M]; area += q[0] * b[1] - b[0] * q[1]; });
    for (let i = 0; i < M * laps; i++) {
      const u = i / M, q = base[i % M], a = base[(i + M - 1) % M], b = base[(i + 1) % M];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = ((b[1] - a[1]) / l) * Math.sign(area), nz = (-(b[0] - a[0]) / l) * Math.sign(area);
      const swap = Math.min(0.12, 30 / lengthOf(base));
      const side = -1 + 2 * smooth(storeys - swap, storeys + swap, u) - (u > laps - swap ? 2 * smooth(laps - swap, laps + swap, u) : 0) + (u < swap ? 2 - 2 * smooth(-swap, swap, u) : 0);
      const tri = u < storeys ? u : laps - u;
      out.push([q[0] + nx * gap * side, q[1] + nz * gap * side, tri * STOREY]);
    }
    return out;
  };
  let pts = plot(kind), line;
  const lay = () => {
    const total = lengthOf(pts), step = clamp(total / 2600, 0.6, 1.5), N = Math.round(total / step);
    const xy = even(pts, N);
    // La hauteur suit la même abscisse.
    let acc = 0, j = 0, seg = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
    const ys = xy.map((_, k) => {
      const want = (k / N) * total;
      while (acc + seg < want && j < pts.length - 1) {
        acc += seg;
        j++;
        const b = pts[(j + 1) % pts.length];
        seg = Math.hypot(b[0] - pts[j][0], b[1] - pts[j][1]);
      }
      return pts[j][2] + (pts[(j + 1) % pts.length][2] - pts[j][2]) * (seg ? (want - acc) / seg : 0);
    });
    line = xy.map(([x, z], i) => ({ p: new THREE.Vector3(at.x + x, ys[i], at.z + z) }));
    line.step = total / N;
  };
  lay();
  // Un tracé tiré au sort qui se touche, ou qui tourne trop sec, est remplacé par un autre.
  const sharp = () => bendsOf(line.map((q) => [q.p.x, q.p.z]), Math.max(2, Math.round(2.4 / line.step))).some((r) => Math.abs(r) < 3.7);
  for (let tries = 0; tries < 12 && !kind.cross && (clash(line, width) || (shape === SHAPES.length - 1 && sharp())); tries++) {
    pts = plot(tries < 11 && shape === SHAPES.length - 1 ? kind : SAFE);
    lay();
  }
  const N = line.length, step = line.step, total = N * step;
  const calm = (i) => smooth(14, 34, Math.min(i, N - i) * step); // plat autour du départ
  if (floors === 1) line.forEach((q, i) => {
    const a = (i / N) * Math.PI * 2, waves = Math.max(2, Math.round(total / 90));
    q.p.y += calm(i) * S.hill * (0.5 - 0.5 * Math.cos(a * waves) + 0.35 * (1 - Math.cos(a * (waves + 3))));
  });
  if (kind.cross) {
    // Le second passage enjambe le premier, d'autant plus haut que l'on a demandé d'étages.
    let one = 0, two = 0, near = Infinity;
    for (let i = 0; i < N; i++) for (let k = i + Math.round(N / 5); k < Math.min(N, i + Math.round(N * 0.8)); k++) {
      const d = Math.hypot(line[i].p.x - line[k].p.x, line[i].p.z - line[k].p.z);
      if (d < near) (near = d), (one = i), (two = k);
    }
    const reach = Math.min(total * 0.2, 130), tall = Math.min(5.6 + 3.4 * Math.max(0, storeys - 1), reach * 0.3);
    line.forEach((q, i) => {
      const d = Math.min(Math.abs(i - two), N - Math.abs(i - two)) * step, e = Math.min(Math.abs(i - one), N - Math.abs(i - one)) * step;
      if (floors === 1) q.p.y *= smooth(reach * 0.5, reach, Math.min(d, e));
      q.p.y += tall * (1 - smooth(width * 0.9, reach, d));
    });
  }
  // On arrondit les changements de pente, puis on mesure directions et côtés.
  const soft = Math.round(5 / step);
  for (let pass = 0; pass < 2; pass++) {
    const y = line.map((q) => q.p.y);
    line.forEach((q, i) => { let s = 0; for (let k = -soft; k <= soft; k++) s += y[(i + k + N) % N]; q.p.y = s / (2 * soft + 1); });
  }
  const bend = bendsOf(line.map((q) => [q.p.x, q.p.z]), Math.max(2, Math.round(2.4 / step)));
  line.forEach((q, i) => {
    const a = line[(i + N - 1) % N].p, b = line[(i + 1) % N].p;
    q.t = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
    q.side = new THREE.Vector3(q.t.z, 0, -q.t.x);
    q.yaw = Math.atan2(q.t.x, q.t.z);
    q.slope = (b.y - a.y) / (2 * step);
    q.bend = bend[i];
  });
  return Object.assign(line, { step, width, total, size, spiral, storeys, hx: S.w, hz: S.d, at });
}
// Deux tronçons qui ne se suivent pas et qui se touchent, à la même hauteur.
export function clash(line, width) {
  const N = line.length, step = line.step, hop = Math.max(1, Math.round(1.6 / step)), skip = Math.round((width * 2.6) / step);
  for (let i = 0; i < N; i += hop) for (let k = i + skip; k < N; k += hop) {
    if (N - k + i < skip) break;
    const a = line[i].p, b = line[k].p;
    if (Math.abs(a.y - b.y) < 4 && Math.hypot(a.x - b.x, a.z - b.z) < width + 0.5) return Math.hypot(a.x - b.x, a.z - b.z);
  }
  return 0;
}
// La place prise par chaque taille : demi-largeur, demi-profondeur, largeur de piste, hauteur des collines.
export const SIZES = [
  { name: 'dans le parc', w: 26, d: 18, width: 7.4, hill: 1.5, fast: 1 },
  { name: 'grand', w: 56, d: 38, width: 9.6, hill: 4, fast: 1.2 },
  { name: 'très grand', w: 88, d: 60, width: 10.4, hill: 7, fast: 1.35 },
  { name: 'immense', w: 140, d: 92, width: 11.5, hill: 11, fast: 1.5 },
  { name: 'le plus long du monde', w: 220, d: 150, width: 13, hill: 16, fast: 1.7 },
];

// ---------- Les décors ----------
const RAINBOW = ['#ff5f6d', '#ff9f43', '#ffe14a', '#5ad469', '#3ec6ff', '#5f7bff', '#b66bff'];
const THEMES = [
  { name: 'campagne', grass: '#7cb85a', dark: '#5f9c46', road: '#565268', wall: ['#e2475f', '#fff7ef'], deco: 'arbre' },
  { name: 'désert', grass: '#e0bd7c', dark: '#c99a58', road: '#8a6a50', wall: ['#e2642f', '#fff1d8'], deco: 'cactus' },
  { name: 'neige', grass: '#eef4ff', dark: '#cddcf2', road: '#8fa6c6', wall: ['#3f7fd8', '#ffffff'], deco: 'sapin' },
  { name: 'nuit néon', grass: '#241b52', dark: '#1a1440', road: '#2c2552', wall: ['#3ee8ff', '#ff4fd8'], neon: true, deco: 'neon' },
  { name: 'automne', grass: '#c0833e', dark: '#9a5f28', road: '#5a4a44', wall: ['#c8382f', '#ffe0a8'], deco: 'automne' },
  { name: 'volcan', grass: '#3a2f3a', dark: '#2a2029', road: '#4a4048', wall: ['#ff7a1c', '#2a2029'], neon: true, deco: 'volcan' },
  { name: 'arc-en-ciel', grass: '#bfe3ff', dark: '#a6d3f6', road: '#ffffff', wall: ['#ffffff', '#ffd23f'], rainbow: true, deco: 'bonbon' },
];
const flat = (color) => paint(color, { rough: 0.95, side: THREE.DoubleSide });

// Dessine la piste : bandes, vibreurs, talus, tabliers, garde-corps et piliers.
function draw(line, theme, root) {
  const N = line.length, W = line.width / 2, { step } = line;
  const strip = (pair, a, ya, b, yb, when) => {
    const v = [], index = [];
    for (let i = 0; i < N; i++) {
      if (when && !when(i)) continue;
      const at = v.length / 3;
      for (const q of [line[i], line[(i + 1) % N]]) for (const [o, y] of [[a, ya], [b, yb]]) {
        v.push(q.p.x + q.side.x * o, y === null ? -0.05 : q.p.y + y, q.p.z + q.side.z * o);
      }
      index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    }
    if (!v.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const mesh = put(root, g, pair, [0, 0, 0]);
    mesh.receiveShadow = true;
    return mesh;
  };
  const every = (m) => Math.max(1, Math.round(m / step));
  const up = (i) => line[i].p.y > 0.35, high = (i) => line[i].p.y > 2.4;
  if (theme.rainbow) RAINBOW.forEach((c, k) => strip(flat(c), -W, 0.09, W, 0.09, (i) => Math.floor(i / every(2.4)) % 7 === k));
  else strip(flat(theme.road), -W, 0.09, W, 0.09);
  const white1 = flat('#fff7ef');
  for (const s of [-1, 1]) {
    strip(white1, s * (W - 0.55), 0.105, s * (W - 0.35), 0.105);
    // Le vibreur, en couleurs alternées, puis le garde-corps là où la piste est en hauteur.
    const tint = theme.neon ? theme.wall.map((c) => glow(c, 0.9, 2)) : theme.wall.map(flat);
    tint.forEach((pair, k) => {
      const mine = (i) => Math.floor(i / every(1.8)) % 2 === k;
      strip(pair, s * (W - 0.3), 0.11, s * (W + 0.35), 0.16, mine);
      strip(pair, s * (W + 0.3), 0.1, s * (W + 0.3), 0.72, (i) => up(i) && mine(i));
    });
    strip(flat(theme.dark), s * (W + 0.3), 0.14, s * (W + 1), null, (i) => !high(i) && line[i].p.y > 0.02);
    strip(flat('#8d86a0'), s * (W + 0.32), 0.1, s * (W + 0.32), -0.45, high);
  }
  strip(flat('#77708a'), -W - 0.32, -0.45, W + 0.32, -0.45, high);
  strip(flat('#ffd23f'), -0.09, 0.105, 0.09, 0.105, (i) => i % every(5) < every(1.6));

  // Un plan au sol, pour savoir si une place est libre : la distance à la piste la plus proche.
  const clear = (x, z, top = Infinity, skip = -1) => {
    let d = Infinity;
    for (let i = 0; i < N; i += 2) if (line[i].p.y < top && (skip < 0 || Math.min(Math.abs(i - skip), N - Math.abs(i - skip)) * step > 12)) d = Math.min(d, Math.hypot(line[i].p.x - x, line[i].p.z - z));
    return d - W;
  };
  const still = group(root);
  const pillar = paint('#b9b2c8', { rough: 0.8 });
  for (let i = 0; i < N; i += every(line.spiral ? 15 : 9)) {
    const q = line[i];
    if (!high(i)) continue;
    if (line.spiral) {
      // Un seul pilier entre les deux anneaux porte tous les étages, posé au plus haut passage.
      const lap = N / (line.storeys * 2);
      if (i < N / 2 - lap || i >= N / 2) continue;
      const u = (i % lap) / lap;
      if (u < 0.14 || u > 0.86) continue;
      const out = [1, -1].map((s) => [q.p.x + q.side.x * s * (W + 0.9), q.p.z + q.side.z * s * (W + 0.9)]).find(([x, z]) => clear(x, z) < 1.4 && clear(x, z) > 0.35);
      if (out) put(still, cyl(0.42, 0.5, q.p.y, 12), pillar, [out[0], q.p.y / 2, out[1]]);
    } else for (const s of [-1, 1]) {
      const x = q.p.x + q.side.x * s * (W - 0.2), z = q.p.z + q.side.z * s * (W - 0.2);
      if (clear(x, z, q.p.y - 2, i) > 0.8) put(still, cyl(0.3, 0.38, q.p.y - 0.4, 10), pillar, [x, (q.p.y - 0.4) / 2, z]);
    }
  }
  // Les flèches qui annoncent les virages serrés, du côté extérieur.
  for (let i = 0; i < N; i += every(4.5)) {
    const q = line[i], r = q.bend;
    if (Math.abs(r) > (line.size ? 26 : 13) || Math.min(i, N - i) * step < 12) continue;
    const s = r > 0 ? -1 : 1, x = q.p.x + q.side.x * s * (W + 1.5), z = q.p.z + q.side.z * s * (W + 1.5);
    if (line.some((o) => Math.hypot(o.p.x - x, o.p.z - z) < W + 0.9 && Math.abs(o.p.y - q.p.y) < 5)) continue;
    const g = group(still, x, high(i) ? q.p.y : Math.max(0, q.p.y - 0.4), z, q.yaw + Math.PI);
    put(g, box(1.7, 0.9, 0.1), paint(theme.neon ? '#1a1440' : '#26222e'), [0, 1.15, 0]);
    for (const e of [-0.35, 0.35]) put(g, box(0.5, 0.16, 0.06), glow('#ffe14a', 0.9, 1.8), [e, 1.29, 0.07], [0, 0, s * 0.7]), put(g, box(0.5, 0.16, 0.06), glow('#ffe14a', 0.9, 1.8), [e, 1.01, 0.07], [0, 0, -s * 0.7]);
    beam(g, [0, 0, 0], [0, 0.8, 0], 0.07, dark(), 6);
  }
  bake(still, { cast: line.size < 2 });
  return clear;
}

// Les arbres, cactus, tubes de lumière… autour de la piste, jamais dessus ni sur les lieux réservés.
function plant(line, theme, root, clear, taken) {
  const g = group(root), far = line.size > 0;
  const spots = [];
  const span = far ? 1.5 : 1, want = far ? 130 : 26;
  for (let n = 0; n < want * 9 && spots.length < want; n++) {
    const a = n * 2.39996, r = Math.sqrt((n + 0.5) / (want * 9));
    const x = line.at.x + Math.cos(a) * r * line.hx * 1.42 * span, z = line.at.z + Math.sin(a) * r * line.hz * 1.42 * span;
    if (!far && (Math.abs(x - line.at.x) > line.hx - 0.6 || Math.abs(z - line.at.z) > line.hz - 0.6)) continue;
    if (clear(x, z) < (far ? 3.4 : 1.1) || taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 1.6) || spots.some((t) => Math.hypot(t[0] - x, t[1] - z) < (far ? 9 : 3))) continue;
    spots.push([x, z, n]);
  }
  spots.forEach(([x, z, n], i) => {
    const k = far ? 1.6 + ((n * 7) % 10) / 7 : 1, kind = theme.deco;
    if (kind === 'cactus') {
      const green = paint('#3f8a4a', { rough: 0.9 });
      put(g, cyl(0.24 * k, 0.28 * k, 1.9 * k, 8), green, [x, 0.95 * k, z]);
      put(g, ball(0.24 * k, 8, 6), green, [x, 1.9 * k, z]);
      for (const s of [-1, 1]) beam(g, [x, (0.9 + s * 0.15) * k, z], [x + s * 0.6 * k, 1.1 * k, z], 0.13 * k, green), beam(g, [x + s * 0.6 * k, 1.1 * k, z], [x + s * 0.6 * k, 1.6 * k, z], 0.13 * k, green);
      if (i % 4 === 0) put(g, ball(0.7 * k, 8, 6), paint('#b0784a', { rough: 1 }), [x + 1.4 * k, 0.2 * k, z + k], null, [1, 0.6, 1.3]);
    } else if (kind === 'neon') {
      const tone = glow(['#3ee8ff', '#ff4fd8', '#5aff9a', '#ffe14a'][i % 4], 1.3, 3);
      put(g, cyl(0.12 * k, 0.12 * k, 2 * k, 6), tone, [x, k, z]);
      if (i % 3 === 0) put(g, ring(0.9 * k, 0.09 * k, 24), tone, [x, 2.9 * k, z], [Math.PI / 2, 0, i]);
    } else if (kind === 'volcan') {
      put(g, cone(1.1 * k, 1.6 * k, 7), paint('#4a3a42', { rough: 1 }), [x, 0.8 * k, z], [0, i, 0]);
      put(g, ball(0.34 * k, 8, 6), glow('#ff7a1c', 1.5, 3), [x, 1.5 * k, z]);
    } else if (kind === 'bonbon') {
      const c = RAINBOW[i % 7];
      put(g, cyl(0.08 * k, 0.08 * k, 2 * k, 6), white(), [x, k, z]);
      put(g, cyl(0.75 * k, 0.75 * k, 0.24 * k, 18).rotateX(Math.PI / 2), paint(c, { rough: 0.25 }), [x, 2.5 * k, z], [0, i, 0]);
      put(g, ring(0.42 * k, 0.07 * k, 20), white(), [x, 2.5 * k, z], [Math.PI / 2, 0, i]);
    } else if (far) {
      // Au loin, des silhouettes simples : on en met beaucoup sans ralentir le jeu.
      const pine = kind === 'sapin' || (kind === 'arbre' && i % 3 === 0);
      put(g, cyl(0.2 * k, 0.28 * k, 1.5 * k, 6), paint('#7a5230', { rough: 1 }), [x, 0.75 * k, z]);
      const green = kind === 'automne' ? ['#e2642f', '#ffb52e', '#c8382f'][i % 3] : kind === 'sapin' ? '#dfeaf6' : ['#3f9a4a', '#57b35a', '#6fbf52'][i % 3];
      if (pine) for (let f = 0; f < 3; f++) put(g, cone((1.5 - f * 0.4) * k, 1.5 * k, 8), paint(f || kind !== 'sapin' ? green : '#4f8a68', { rough: 0.9 }), [x, (1.8 + f * 0.85) * k, z]);
      else put(g, ball(1.25 * k, 9, 7), paint(green, { rough: 0.9 }), [x, 2.3 * k, z]), put(g, ball(0.85 * k, 8, 6), paint(green, { rough: 0.9 }), [x + 0.8 * k, 1.9 * k, z + 0.4 * k]);
    } else if (kind === 'sapin') put(g, conifer(true, 1 + (i % 3)), bark(), [x, 0, z], [0, i, 0], [0.26, 0.26, 0.26]);
    else if (i % 2 || kind === 'automne') {
      const tone = kind === 'automne' ? ['#e2642f', '#ffb52e', '#c8382f'][i % 3] : ['#58a84e', '#ff9cc4', '#7cc25a'][i % 3];
      const clump = canopy([[0, 1.55, 0, 0.7], [0.4, 1.25, 0.2, 0.42]], 5 + (i % 3), { density: 44, card: 0.44 });
      put(g, cyl(0.12, 0.18, 1.1, 8), paint('#6a4a30', { rough: 1 }), [x, 0.55, z]);
      put(g, tinted(clump.crown, tone), bark(), [x, 0, z]);
      put(g, tinted(clump.leaves, tone), foliage(), [x, 0, z]);
    } else for (let f = 0; f < 7; f++) put(g, ball(0.17, 7, 5), paint(['#ff7ab8', '#ffd23f', '#ffffff', '#e2475f'][f % 4]), [x + Math.cos(f * 2.4) * (0.15 + f * 0.09), 0.24, z + Math.sin(f * 2.4) * (0.15 + f * 0.09)]), f || put(g, ball(0.7, 9, 6), paint('#4f9a4a', { rough: 1 }), [x, 0, z], null, [1, 0.35, 1]);
  });
  bake(g, { cast: !far });
}

// La vallée des grands circuits : le sol, des collines tout autour, des montgolfières.
function valley(theme, root) {
  const g = group(root, VALLEE.x, 0, VALLEE.z);
  put(g, cyl(VALLEE.r, VALLEE.r, 0.4, 80), paint(theme.grass, { rough: 1 }), [0, -0.24, 0]);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, r = VALLEE.r - 30 + ((i * 37) % 50), h = 34 + ((i * 53) % 46);
    if (theme.deco === 'volcan' || theme.deco === 'sapin') put(g, cone(h * 1.25, h * 1.7, 7), paint(i % 2 ? theme.dark : theme.grass, { rough: 1 }), [Math.cos(a) * r, h * 0.7, Math.sin(a) * r], [0, i, 0]);
    else put(g, ball(h * 1.3, 14, 9), paint(i % 2 ? theme.dark : theme.grass, { rough: 1 }), [Math.cos(a) * r, -h * 0.35, Math.sin(a) * r], null, [1, 0.8, 1]);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 90 + ((i * 61) % 220), y = 60 + ((i * 31) % 50), x = Math.cos(a) * r, z = Math.sin(a) * r;
    put(g, ball(7, 18, 14), cloth(RAINBOW[i % 7], '#fff7ef', 10), [x, y, z], null, [1, 1.15, 1]);
    put(g, box(2.2, 1.6, 2.2), wood(), [x, y - 11, z]);
    for (const s of [-1, 1]) beam(g, [x + s, y - 10.2, z], [x + s * 3, y - 6, z], 0.06, dark(), 4);
  }
  bake(g, { cast: false });
}

// ---------- La course ----------
const COL = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#8b4fc4', '#ff7ab8', '#3ec6c6', '#f4f1ea', '#ff7a1c', '#6b7cff', '#a8d84a', '#8a5a3c'];
const NAMES = ['Vous', 'Tom', 'Zoé', 'Malik', 'Lina', 'Hugo', 'Nour', 'Sacha', 'Inès', 'Léo', 'Jade', 'Noé'];
const ROUNDS = [1, 2, 3, 5, 10, Infinity], RIVALS = [0, 2, 4, 7, 11];
const LEVELS = [['promenade', 0.52], ['facile', 0.68], ['normal', 0.8], ['difficile', 0.94], ['champion', 1.06]];
const ENGINES = [['tranquille', 0.75], ['normal', 1], ['rapide', 1.3], ['très rapide', 1.65], ['fusée', 2.1]];
const HELP = [['aucune', 0], ['légère', 0.5], ['normale', 1], ['forte', 2.4], ['le kart tourne seul', 9]];
const THINGS = ['rien', 'plaques de turbo', 'tremplins', 'bananes', 'boîtes surprises', 'tout à la fois'];

export function karts(ctx) {
  const still = group(ctx.still), c = PLUS.karts;
  const spot = { x: c.x - 8, z: c.z - c.d / 2 - 3 };
  signpost(ctx.root, still, spot.x + 3, spot.z, 'Le Grand Prix', '#d99a06', Math.PI);
  put(still, box(5, 0.3, 2.4), paint('#c98a50'), [spot.x, 0.15, spot.z + 1.6]);
  // L'entrée : deux mâts rayés et leur guirlande.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) put(still, cyl(0.16, 0.16, 0.8, 10), paint(k % 2 ? '#fff7ef' : '#e2475f'), [spot.x + s * 3.4, 0.4 + k * 0.8, spot.z + 2]);
    put(still, ball(0.28), gold(), [spot.x + s * 3.4, 4.2, spot.z + 2]);
  }
  ctx.bulbs.push(...swag([spot.x - 3.4, 4, spot.z + 2], [spot.x + 3.4, 4, spot.z + 2], 9, 0.6));

  // Ce qui change de place avec le circuit : portique, podium, tribune.
  const gate = group(ctx.moving);
  const posts = [-1, 1].map((s) => { const g = group(gate); put(g, cyl(0.2, 0.26, 5.2, 10), dark(), [0, 2.6, 0]); put(g, ball(0.34), gold(), [0, 5.4, 0]); g.userData.s = s; return g; });
  const boards = [0, Math.PI].map((turn) => { const b = board('Grand Prix', '#d99a06', 8, 1.5); b.rotation.y = turn + Math.PI; b.position.y = 4.5; b.translateZ(0.08); gate.add(b); return b; });
  const lights = [-1.2, 0, 1.2].map((x) => { const g = group(gate, x, 3.4, 0); const red = put(g, ball(0.3), glow('#ff3a3a', 1.6, 3), [0, 0, 0]), green = put(g, ball(0.3), glow('#3aff6a', 1.6, 3), [0, 0, 0]), off = put(g, ball(0.3), dark(), [0, 0, 0]); return { red, green, off }; });
  const podium = group(ctx.moving);
  const steps = [[0, 1.4, '#ffd23f'], [-1.9, 1, '#d8dce8'], [1.9, 0.7, '#c98a50']].map(([x, h, color]) => { put(podium, box(1.8, h, 1.6, 0.08), paint(color, { rough: 0.35, metal: 0.4 }), [x, h / 2, 0]); return { x, h }; });
  bake(podium);
  const winners = group(podium);
  const stand = group(ctx.moving), seatsOf = group(stand);
  for (let r = 0; r < 3; r++) put(seatsOf, box(7.4, 0.5 + r * 0.55, 1), paint(['#3f7fd8', '#fff7ef', '#e2475f'][r]), [0, (0.5 + r * 0.55) / 2, -r]);
  put(seatsOf, box(7.8, 0.14, 3.8), cloth('#e2475f', '#fff4e4', 14), [0, 4.1, -1], [0.12, 0, 0]);
  for (const x of [-3.7, 3.7]) for (const z of [0.5, -2.5]) put(seatsOf, cyl(0.08, 0.08, 4.1, 8), dark(), [x, 2.05, z]);
  bake(seatsOf);
  const crowd = Array.from({ length: 7 }, (_, i) => neighbour(stand, -2.9 + (i * 2.3) % 6.4, 0.62 + (i % 3) * 0.55, -(i % 3)));
  const solids = [{ x: 1e5, z: 0, hw: 3, hd: 1, tall: 1.4 }, { x: 1e5, z: 0, r: 3.4, tall: 4 }, { x: 1e5, z: 0, r: 0.3, tall: 5 }, { x: 1e5, z: 0, r: 0.3, tall: 5 }];
  ctx.solids.push(...solids);

  // ---------- Les karts ----------
  const tyre = paint('#26222e', { rough: 0.9 });
  const makeKart = (color, i) => {
    const g = group(ctx.moving);
    g.rotation.order = 'YXZ';
    const shape = group(g), body = paint(color, { rough: 0.25, metal: 0.3 });
    put(shape, box(1.25, 0.24, 1.9, 0.1), body, [0, 0.34, 0]);
    put(shape, box(0.85, 0.26, 0.6, 0.12), body, [0, 0.52, 0.72]);
    put(shape, box(0.8, 0.6, 0.16, 0.07), dark(), [0, 0.75, -0.62]);
    put(shape, box(1.5, 0.12, 0.3, 0.05), dark(), [0, 0.34, 1.02]);
    put(shape, box(1.4, 0.08, 0.34), body, [0, 0.98, -0.86]);
    put(shape, ring(0.22, 0.04, 16).rotateX(-0.9), chrome(), [0, 0.78, 0.36]);
    for (const [wx, wz, r] of [[-0.72, 0.62, 0.24], [0.72, 0.62, 0.24], [-0.76, -0.6, 0.3], [0.76, -0.6, 0.3]]) put(shape, cyl(r, r, 0.3, 16).rotateZ(Math.PI / 2), tyre, [wx, r + 0.04, wz]);
    bake(shape);
    const pilot = group(g);
    neighbour(pilot, 0, 0.55, -0.34);
    return { g, shape, pilot, color, i, x: 0, y: 0, z: 0, yaw: 0, v: 0, s: 0, at: 0, done: 0, skill: 1, lane: 0, want: 0, turbo: 0, drift: 0, spin: 0, slow: 0, guard: 0, h: 0, vy: 0, bump: 0, pitch: 0 };
  };
  const field = COL.slice(0, 5).map(makeKart);
  const [me, pal] = field;
  const seats = [seatAt(me.g, 0, 0.02, -0.34), seatAt(pal.g, 0, 0.02, -0.34)];

  // ---------- Le circuit en cours ----------
  const set = { shape: 0, size: 0, floors: 0, theme: 0, laps: 3, rivals: 4, level: 2, engine: 1, help: 2, things: 0 };
  let line = null, root = null, items = [];
  const geos = (o) => o?.traverse((m) => m.isMesh && m.geometry.dispose());
  const roomFor = (clear, r, near, taken) => {
    let best = null, least = Infinity;
    const n = 26, big = line.size ? 1.25 : 1;
    for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) {
      const x = line.at.x + (i / n - 0.5) * 2 * (line.hx * big - r * 0.6), z = line.at.z + (k / n - 0.5) * 2 * (line.hz * big - r * 0.6);
      const d = Math.hypot(x - near.x, z - near.z);
      if (d < least && clear(x, z) > r + 0.4 && !taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + r)) (least = d), (best = { x, z, r });
    }
    return best;
  };
  const place = (object, at, solid) => {
    object.visible = Boolean(at);
    Object.assign(solid, { x: at && !line.size ? at.x : 1e5, z: at ? at.z : 0 });
    if (!at) return;
    let q = line[0], d = Infinity;
    for (const o of line) { const e = Math.hypot(o.p.x - at.x, o.p.z - at.z); if (e < d) (d = e), (q = o); }
    object.position.set(at.x, 0, at.z);
    object.rotation.y = Math.atan2(q.p.x - at.x, q.p.z - at.z);
  };
  // Ce que l'on trouve sur la piste, réparti tout du long, loin du départ.
  const scatter = () => {
    const g = group(root);
    items = [];
    const mix = set.things === 5 ? [1, 2, 3, 4] : set.things ? [set.things] : [];
    if (!mix.length) return;
    const count = clamp(Math.round(line.total / 32), 4, 44);
    for (let n = 0; n < count; n++) {
      const kind = mix[n % mix.length], i = Math.round(((n + 0.7) / (count + 0.4)) * line.length) % line.length, q = line[i];
      const lanes = kind === 4 ? [-0.55, 0, 0.55] : [[-0.5, 0.5, 0][n % 3]];
      for (const e of lanes) {
        const off = e * (line.width / 2 - 1), h = group(g, q.p.x + q.side.x * off, q.p.y + 0.1, q.p.z + q.side.z * off, q.yaw);
        h.rotation.order = 'YXZ';
        h.rotation.x = -Math.atan(q.slope);
        if (kind === 1) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) put(h, box(1.1, 0.05, 0.32), glow('#3ee8ff', 1.3, 2.8), [s * 0.42, 0.04, k * 0.75 - 0.7], [0, s * 0.7, 0]);
        else if (kind === 2) {
          put(h, box(2.8, 0.12, 2.4), paint('#ffb52e', { rough: 0.5 }), [0, 0.32, 0], [-0.3, 0, 0]);
          for (const s of [-0.7, 0.7]) put(h, box(0.5, 0.13, 2.4), paint('#fff7ef'), [s, 0.33, 0], [-0.3, 0, 0]);
          put(h, box(2.7, 0.62, 0.2), dark(), [0, 0.31, 1.05]);
        } else if (kind === 3) for (let k = 0; k < 3; k++) put(h, new THREE.TorusGeometry(0.42, 0.11, 7, 10, 1.7), paint('#ffe14a', { rough: 0.5 }), [0, 0.05, 0], [0, (k * Math.PI * 2) / 3, 0.25]);
        else {
          put(h, box(1, 1, 1, 0.12), glow(RAINBOW[(n * 2 + Math.round(e * 2) + 2) % 7], 0.5, 1.1), [0, 0.95, 0]);
          put(h, ring(0.2, 0.07, 14, 4.2), white(), [0, 1.1, 0.52], [Math.PI / 2, 0, 0]);
          put(h, ball(0.08), white(), [0, 0.66, 0.53]);
        }
        bake(h, { cast: false });
        items.push({ kind, at: i, off, g: h, gone: 0 });
      }
    }
  };
  const build = () => {
    geos(root);
    root?.removeFromParent();
    root = group(ctx.moving);
    const far = set.size > 0, theme = THEMES[set.theme], at = far ? VALLEE : c;
    line = course({ ...set, at: { x: at.x, z: at.z } });
    occupy('karts', far, ctx.moving);
    if (far) valley(theme, root);
    else if (set.theme) put(root, cyl(1, 1, 0.1, 64), paint(theme.grass, { rough: 1 }), [c.x, 0.01, c.z], null, [c.w / 2 + 1.5, 1, c.d / 2 + 1.5]);
    const clear = draw(line, theme, root);
    // Le damier et le portique du départ.
    const q = line[0], W = line.width / 2, chess = group(root, q.p.x, q.p.y + 0.11, q.p.z, q.yaw), cols = Math.floor(line.width);
    for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) put(chess, box(0.98, 0.02, 0.5), (i + j) % 2 ? white() : dark(), [(i - (cols - 1) / 2) * 0.98, 0, j * 0.5 - 0.5]);
    bake(chess, { cast: false });
    gate.position.copy(q.p);
    gate.rotation.y = q.yaw;
    posts.forEach((p, i) => {
      p.position.x = p.userData.s * (W + 0.7);
      gate.updateMatrixWorld(true);
      p.getWorldPosition(tmp);
      Object.assign(solids[2 + i], { x: far ? 1e5 : tmp.x, z: tmp.z });
    });
    boards.forEach((b) => b.scale.set((line.width + 1) / 8, 1.1, 1));
    const taken = [{ x: q.p.x, z: q.p.z, r: 3 }];
    const a = roomFor(clear, 2.7, q.p, taken);
    if (a) taken.push(a);
    const b = roomFor(clear, 3.9, q.p, taken);
    if (b) taken.push(b);
    place(podium, a, solids[0]);
    place(stand, b, solids[1]);
    solids[0].hw = solids[0].hd = 1.9;
    plant(line, theme, root, clear, taken);
    scatter();
    applyStyle(root);
  };

  // ---------- Les voitures au départ ----------
  let clock = 0, phase = 'idle', finished = 0, text = '';
  const racing = (k) => k === me || (k === pal && pal.used) || k.i <= set.rivals;
  const grid = () => {
    while (field.length <= set.rivals) { const k = makeKart(COL[field.length], field.length); applyStyle(k.g); field.push(k); }
    let n = 0;
    for (const k of field) {
      k.g.visible = racing(k);
      if (!k.g.visible) continue;
      const back = Math.round((3 + Math.floor(n / 2) * 2.8) / line.step), at = (line.length - back) % line.length, q = line[at], s = (n++ % 2 ? 1 : -1) * line.width * 0.21;
      Object.assign(k, { x: q.p.x + q.side.x * s, z: q.p.z + q.side.z * s, y: q.p.y, yaw: q.yaw, v: 0, at, s: -back, done: 0, lane: s, want: s, turbo: 0, drift: 0, spin: 0, slow: 0, guard: 0, h: 0, vy: 0, skill: 0.93 + Math.random() * 0.12 });
      k.g.position.set(k.x, k.y, k.z);
      k.g.rotation.y = k.yaw;
    }
  };
  const ready = () => { grid(); clock = 3.99; phase = 'count'; finished = 0; text = ''; winners.clear(); };
  const rank = (k) => 1 + field.filter((o) => o !== k && racing(o) && (k.done ? o.done && o.done < k.done : o.done || o.s > k.s)).length;
  const nth = (n) => `${n}${n === 1 ? 'er' : 'e'}`;
  const nameOf = (k) => (k === pal && pal.used ? 'Joueur 2' : NAMES[k.i]);
  const kartOf = (g) => (g.riding === ride ? me : pal);

  const ride = {
    id: 'karts', name: 'Le Grand Prix des karts', pose: 'car', spot, places: 1, placeName: 'Place', distance: 8, eyeHeight: 1.35, eyeAhead: 0.3, roll: 0.5, noSpeed: true, place() {},
    seat: seats[0], drives: true, boost: true, yaw: 0, starts: true, actName: 'Klaxonner', speed: 0, pitch0: 0.32,
    board() { pal.used = false; pal.pilot.visible = true; ready(); return 0; },
    leave() {
      phase = 'idle';
      winners.clear();
      // Personne au volant : le circuit revient dans le parc.
      if (set.size) { set.size = set.floors = 0; for (const o of ride.options) if (o.id === 'parcours' || o.id === 'etages') o.at = 0; build(); }
      grid();
    },
    second() {
      return {
        seat: seats[1],
        get yaw() { return pal.yaw; },
        get speed() { return Math.abs(pal.v); },
        board() { pal.used = true; pal.pilot.visible = false; ready(); },
        leave() { pal.used = false; pal.pilot.visible = true; pal.g.visible = racing(pal); },
        rehide() { pal.pilot.visible = false; },
      };
    },
    act() { if (phase === 'finished' && field.every((k) => k.done || (k !== me && !(k === pal && pal.used)))) ready(); else sound.horn('auto'); },
    gestes: {
      up: { label: 'Turbo', run: (g) => { const k = kartOf(g); if (k.turbo > -2.5) return; k.turbo = 1.6; sound.hiss(1.2, { freq: 500, q: 0.8, gain: 0.3, to: 3000 }); } },
      // Un dérapage bien mené se termine par un petit coup de turbo.
      down: { label: 'Dérapage', run: (g) => { const k = kartOf(g); if (k.drift > 0) return; k.drift = 0.9; g.rider.move('derape'); sound.hiss(0.8, { freq: 1800, q: 2, gain: 0.25, to: 900 }); } },
    },
    hud() {
      if (phase === 'count') return `Départ dans ${Math.max(1, Math.ceil(clock))}. Manche vers l’avant pour accélérer.`;
      if (phase === 'finished') return `${text} Klaxonnez pour recourir.`;
      const lap = Math.max(1, Math.floor(me.s / line.length) + 1);
      return `Tour ${lap}${set.laps < 1e3 ? `/${set.laps}` : ''}${set.rivals || pal.used ? `  ·  ${nth(rank(me))}` : ''}`;
    },
  };
  const again = () => { build(); if (phase !== 'idle') ready(); else grid(); };
  const metres = () => `${Math.round(line.total / 10) * 10} m par tour`;

  // Les modèles : des pièces ajoutées à la coque de son propre kart.
  const extras = [null, 'bolide', 'buggy', 'fusee', 'formule'].map((kind) => {
    const g = group(me.g);
    if (kind === 'bolide') {
      put(g, box(0.5, 0.12, 1, 0.05), paint('#ffd23f', { rough: 0.3 }), [0, 0.6, 0.9]);
      put(g, box(1.8, 0.07, 0.4), paint('#26222e', { rough: 0.7 }), [0, 1.3, -0.95]);
      for (const s of [-0.6, 0.6]) put(g, box(0.08, 0.5, 0.2), paint('#26222e', { rough: 0.7 }), [s, 1.05, -0.95]);
      for (const s of [-0.8, 0.8]) put(g, box(0.2, 0.14, 1.2, 0.05), paint('#ffd23f', { rough: 0.3 }), [s, 0.42, 0]);
    } else if (kind === 'buggy') {
      const bar = paint('#d5dae4', { rough: 0.2, metal: 0.85 });
      for (const s of [-0.58, 0.58]) {
        beam(g, [s, 0.45, -0.7], [s, 1.85, -0.6], 0.05, bar);
        beam(g, [s, 1.85, -0.6], [s, 1.85, 0.15], 0.05, bar);
        beam(g, [s, 1.85, 0.15], [s, 0.55, 0.75], 0.05, bar);
      }
      for (const z of [-0.6, 0.15]) beam(g, [-0.58, 1.85, z], [0.58, 1.85, z], 0.05, bar);
      for (const [wx, wz] of [[-0.9, 0.62], [0.9, 0.62], [-0.94, -0.6], [0.94, -0.6]]) put(g, new THREE.TorusGeometry(0.28, 0.12, 8, 18), paint('#26222e', { rough: 1 }), [wx, 0.36, wz], [0, Math.PI / 2, 0]);
      for (const s of [-0.3, 0.3]) put(g, ball(0.11), glow('#fff6c8', 1.2, 2.6), [s, 1.95, 0.15]);
    } else if (kind === 'formule') {
      // Une monoplace : nez effilé, grands ailerons et pneus larges.
      const body = paint('#ffffff', { rough: 0.2, metal: 0.3 }), trim = paint('#3f7fd8', { rough: 0.3 });
      put(g, cone(0.3, 1.3, 14), body, [0, 0.55, 1.5], [Math.PI / 2, 0, 0]);
      put(g, box(2, 0.07, 0.42), trim, [0, 0.4, 1.95]);
      put(g, box(1.7, 0.09, 0.55), trim, [0, 1.45, -1.05]);
      for (const s of [-0.8, 0.8]) put(g, box(0.09, 0.95, 0.5), body, [s, 1.05, -1.05]);
      for (const [wx, wz] of [[-1.05, 0.85], [1.05, 0.85], [-1.1, -0.75], [1.1, -0.75]]) put(g, cyl(0.36, 0.36, 0.42, 18).rotateZ(Math.PI / 2), paint('#26222e', { rough: 1 }), [wx, 0.38, wz]);
      put(g, ball(0.2, 12, 10), trim, [0, 1.05, -0.62], null, [1, 1.2, 1]);
    } else if (kind === 'fusee') {
      put(g, cone(0.42, 1, 20), paint('#e2475f', { rough: 0.25, metal: 0.4 }), [0, 0.52, 1.45], [Math.PI / 2, 0, 0]);
      for (const s of [-0.62, 0.62]) {
        put(g, cyl(0.2, 0.26, 0.9, 14).rotateX(Math.PI / 2), paint('#d5dae4', { rough: 0.2, metal: 0.85 }), [s, 0.66, -0.9]);
        put(g, cone(0.17, 0.55, 12), glow('#ff9a3c', 1.6, 3), [s, 0.66, -1.6], [-Math.PI / 2, 0, 0]);
        put(g, box(0.08, 0.6, 0.6), paint('#e2475f', { rough: 0.3 }), [s, 1.05, -0.75]);
      }
    }
    g.visible = !kind;
    return g;
  });
  const option = (id, title, names, at, pickOne) => ({ id, title, names, at, usual: at, set: pickOne });
  ride.options = [
    option('circuit', 'Tracé', SHAPES.map((s) => s.name), 0, (i) => { set.shape = i; again(); ctx.events.say(ride, `Nouveau tracé : ${metres()}.`); }),
    option('parcours', 'Taille du circuit', SIZES.map((s) => s.name), 0, (i) => {
      set.size = i;
      if (!i && set.floors > 1) { set.floors = 0; ride.options.find((o) => o.id === 'etages').at = 0; }
      again();
      ctx.events.say(ride, `${i ? 'Vallée des grands circuits' : 'Circuit du parc'} : ${metres()}.`);
    }),
    option('etages', 'Relief et étages', ['à plat', 'collines', 'un étage', 'deux étages', 'trois étages', 'cinq étages'], 0, (i) => {
      set.floors = i;
      // Les étages demandent de la place : on part dans la vallée.
      if (i > 1 && !set.size) { set.size = 1; ride.options.find((o) => o.id === 'parcours').at = 1; }
      again();
      ctx.events.say(ride, i > 1 ? `On monte par l’intérieur, on redescend par l’extérieur : ${metres()}.` : i ? 'Des bosses et des creux tout du long !' : 'Tout plat.');
    }),
    option('decor', 'Décor', THEMES.map((t) => t.name), 0, (i) => { set.theme = i; again(); }),
    option('kart', 'Mon kart', ['classique', 'bolide', 'buggy', 'fusée', 'monoplace'], 0, (i) => { extras.forEach((g, k) => (g.visible = k === i)); applyStyle(extras[i]); }),
    option('tours', 'Longueur de la course', ROUNDS.map((n) => (n > 99 ? 'sans fin' : `${n} tour${n > 1 ? 's' : ''}`)), 2, (i) => { set.laps = ROUNDS[i]; if (phase !== 'idle') ready(); }),
    option('pilotes', 'Adversaires', RIVALS.map((n) => (n ? `${n} adversaires` : 'aucun')), 2, (i) => { set.rivals = RIVALS[i]; if (phase !== 'idle') ready(); else grid(); }),
    option('niveau', 'Niveau des adversaires', LEVELS.map((l) => l[0]), 2, (i) => { set.level = i; }),
    option('puissance', 'Moteur', ENGINES.map((e) => e[0]), 1, (i) => { set.engine = i; }),
    option('objets', 'Sur la piste', THINGS, 0, (i) => { set.things = i; again(); }),
    option('conduite', 'Aide au volant', HELP.map((h) => h[0]), 2, (i) => { set.help = i; }),
  ];

  // Une boîte surprise : quelque chose arrive, à celui qui l'ouvre ou aux autres.
  const surprise = (k, human) => {
    const what = pick(['turbo', 'bouclier', 'eclair', 'saut', 'turbo']);
    if (what === 'turbo') k.turbo = 2.6;
    else if (what === 'bouclier') k.guard = 9;
    else if (what === 'saut') k.vy = 7.5;
    else for (const o of field) if (o !== k && racing(o) && o.guard <= 0) o.slow = 2.4;
    if (human) {
      sound.star();
      ctx.events.say(ride, { turbo: 'Grand turbo !', bouclier: 'Bouclier : bananes et éclairs sont sans effet.', saut: 'Un saut de géant !', eclair: 'Un éclair ralentit tous les autres !' }[what]);
    }
  };
  const finish = (k, human) => {
    k.done = ++finished;
    if (!human) return;
    const total = field.filter(racing).length, place = k.done;
    text = total > 1 ? `Arrivée : ${nth(place)} sur ${total} ! ${place <= 3 ? 'Vous montez sur le podium.' : 'La prochaine sera la bonne.'}` : 'Course terminée, bravo !';
    if (k === me) phase = 'finished';
    sound.star();
    if (place <= 3) ctx.effects.confetti.burst(tmp.set(k.x, k.y + 2, k.z), 160, 8, 1);
    winners.clear();
    const order = field.filter(racing).sort((a, b) => rank(a) - rank(b)).slice(0, 3);
    order.forEach((o, n) => {
      const v = neighbour(winners, steps[n].x, steps[n].h + 0.76, 0);
      v.legs.forEach((leg) => (leg.rotation.x = 0));
      v.arms.forEach((arm, s) => arm.rotation.set(0, 0, (s ? 1 : -1) * 2.6));
    });
    applyStyle(winners);
    ctx.events.say(ride, `${text} ${total > 1 ? `Vainqueur : ${nameOf(order[0])}.` : ''}`);
  };

  build();
  grid();
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), entry = on.get(ride), N = line.length, { step } = line, W = line.width / 2;
    if (!mine) phase = 'idle';
    if (phase === 'count' && !ride.waiting) {
      const before = Math.ceil(clock);
      clock -= dt;
      if (Math.ceil(clock) < before) sound.tone(clock > 0 ? 440 : 880, 0.3, { type: 'square', gain: 0.1 });
      if (clock <= 0) phase = 'race';
    }
    lights.forEach((l, i) => {
      const lit = phase === 'count' && clock < 3.99 - i;
      l.red.visible = lit;
      l.green.visible = phase === 'race';
      l.off.visible = !lit && phase !== 'race';
    });
    const go = phase !== 'count', fast = SIZES[set.size].fast * ENGINES[set.engine][1];
    const walkers = phase === 'idle' ? ctx.walkers?.() ?? [] : [];
    for (const it of items) {
      if (it.gone > 0 && (it.gone -= dt) <= 0) it.g.visible = true;
      if (it.kind === 4) it.g.rotation.y += dt * 1.5;
    }
    for (const k of field) {
      if (!k.g.visible) continue;
      const human = mine && !k.done && (k === me || (k === pal && pal.used));
      const ctl = k === me ? entry?.main : entry?.duo, q = line[k.at];
      k.slow -= dt;
      k.guard -= dt;
      const limp = k.slow > 0 || k.spin > 0 ? 0.45 : 1;
      if (human) {
        const gas = go ? (k.turbo > 0 || ctl?.boost || (ctl?.y ?? 0) > 0.15 ? 1 : (ctl?.y ?? 0) < -0.15 ? -1 : 0) : 0;
        const top = (k.turbo > 0 ? 20 : ctl?.boost ? 15 : 12) * fast * limp * (1 - clamp(q.slope, -0.3, 0.3) * 0.5);
        if (gas > 0) k.v += (top - k.v) * (k.turbo > 0 ? 3 : 1.3) * dt;
        else if (gas < 0) k.v = Math.max(-4, k.v - 14 * dt);
        else k.v -= k.v * 1.4 * dt;
        const steer = ctl?.x ?? 0, help = HELP[set.help][1];
        // Plus on roule vite, plus le volant est doux : le kart ne part plus en travers.
        k.yaw -= steer * dt * 2.6 * clamp(Math.abs(k.v) / 5, 0, 1) * clamp(16 / Math.max(16, k.v), 0.55, 1) * (k.drift > 0 ? 1.45 : 1) * Math.sign(k.v || 1);
        if (k.v > 1.5 && help && (Math.abs(steer) < 0.1 || help > 5)) {
          const goal = line[(k.at + Math.round((4 + k.v * 0.45) / step)) % N], keep = help > 5 ? 0 : clamp(k.lane, -W + 1.6, W - 1.6) * 0.85;
          const turn = wrap(Math.atan2(goal.p.x + goal.side.x * keep - k.x, goal.p.z + goal.side.z * keep - k.z) - k.yaw);
          k.yaw += help > 5 ? clamp(turn, -3.4 * dt, 3.4 * dt) : turn * Math.min(1, dt * help);
        }
      } else if (go) {
        // Les autres visent un point devant eux, freinent dans les virages et changent de file pour doubler.
        const look = Math.round((3.5 + k.v * 0.4) / step), goal = line[(k.at + look) % N];
        let tight = 1e4;
        for (let j = 0; j < 5; j++) tight = Math.min(tight, Math.abs(line[(k.at + Math.round((j * (2 + k.v * 0.3)) / step)) % N].bend));
        if (Math.random() < dt * 0.35) k.want = (Math.random() - 0.5) * 2 * (W - 1.5);
        const ahead = field.find((o) => o !== k && o.g.visible && Math.abs(o.y - k.y) < 2 && o.s - k.s > 0 && (o.s - k.s) * step < 5 && Math.abs(o.lane - k.lane) < 1.5);
        if (ahead) k.want = clamp(ahead.lane + (ahead.lane > 0 ? -2.2 : 2.2), -W + 1.3, W - 1.3);
        const gx = goal.p.x + goal.side.x * k.want, gz = goal.p.z + goal.side.z * k.want;
        k.yaw += clamp(wrap(Math.atan2(gx - k.x, gz - k.z) - k.yaw), -3.4 * dt, 3.4 * dt);
        let pace = phase === 'idle' ? 6 : k.done ? 5 : 15 * fast * LEVELS[set.level][1] * k.skill * (k.turbo > 0 ? 1.4 : 1);
        // Un peu d'élastique : la course reste serrée, sauf contre les champions.
        if (phase === 'race' && set.level < 4) pace *= 1 - clamp(((k.s - me.s) * step) / 260, -0.14, 0.2);
        pace = Math.min(pace, Math.sqrt(tight * 22 * Math.max(1, fast)) * (0.5 + LEVELS[set.level][1] * 0.62)) * limp;
        for (const { walk } of walkers) {
          const dx = walk.pos.x - k.x, dz = walk.pos.z - k.z;
          if (walk.pos.y < k.y + 2 && Math.hypot(dx, dz) < 5 && dx * Math.sin(k.yaw) + dz * Math.cos(k.yaw) > 0) pace = 0, k.v *= 1 - dt * 6;
        }
        k.v += (pace - k.v) * dt * 1.4;
      } else k.v = 0;
      k.x += Math.sin(k.yaw) * k.v * dt;
      k.z += Math.cos(k.yaw) * k.v * dt;
      // Un kart ne traverse pas l'autre ; sous un pont, ils ne se voient pas.
      for (const o of field) {
        if (o === k) break;
        const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz);
        if (!o.g.visible || d < 0.01 || d > 1.6 || Math.abs(k.y - o.y) > 2) continue;
        const shove = (1.6 - d) / d / 2;
        k.x += dx * shove;
        k.z += dz * shove;
        o.x -= dx * shove;
        o.z -= dz * shove;
      }
      // Où en est-on ? Le point de la piste le plus proche, en cherchant autour du précédent.
      const reach = Math.ceil((4 + Math.abs(k.v) * dt * 2) / step);
      let best = 0, near = Infinity;
      for (let j = -reach; j <= reach; j++) {
        const p = line[(k.at + j + N) % N].p, d = (p.x - k.x) ** 2 + (p.z - k.z) ** 2;
        if (d < near) (near = d), (best = j);
      }
      const was = k.s;
      k.at = (k.at + best + N) % N;
      k.s += best;
      const r = line[k.at], along = clamp(((k.x - r.p.x) * r.t.x + (k.z - r.p.z) * r.t.z) / step, -1, 1);
      const next = line[(k.at + (along < 0 ? N - 1 : 1)) % N], u = Math.abs(along);
      // Les bords : on glisse le long, sans se retourner ni rester collé.
      const sx = r.side.x + (next.side.x - r.side.x) * u, sz = r.side.z + (next.side.z - r.side.z) * u;
      const px = r.p.x + (next.p.x - r.p.x) * u, pz = r.p.z + (next.p.z - r.p.z) * u, max = W - 0.75;
      k.lane = (k.x - px) * sx + (k.z - pz) * sz;
      k.bump -= dt;
      if (Math.abs(k.lane) > max) {
        const side = Math.sign(k.lane);
        k.x -= sx * (k.lane - side * max);
        k.z -= sz * (k.lane - side * max);
        k.lane = side * max;
        const lean = wrap(k.yaw - r.yaw), into = k.v * Math.sin(lean) * side;
        if (into > 0) {
          const along2 = Math.abs(lean) > Math.PI / 2 ? r.yaw + Math.PI : r.yaw;
          k.yaw += wrap(along2 - side * (k.v < 0 ? -0.04 : 0.04) - k.yaw) * Math.min(1, dt * 9);
          k.v -= k.v * Math.min(0.5, (into / Math.max(4, Math.abs(k.v))) * dt * 5);
          if (human && into > 4 && k.bump <= 0) (k.bump = 0.6), sound.boing();
        }
      }
      // Les sauts, puis ce que l'on trouve sur la piste.
      const ground = r.p.y + (next.p.y - r.p.y) * u + 0.07;
      if (k.vy || k.h > 0) {
        k.vy -= 15 * dt;
        k.h += k.vy * dt;
        if (k.h <= 0) (k.h = k.vy = 0), human && sound.boing();
      }
      k.y = ground + Math.max(0, k.h);
      if (phase === 'race') for (const it of items) {
        if (it.gone > 0) continue;
        let d = Math.abs(it.at - k.at);
        d = Math.min(d, N - d) * step;
        if (d > 1.3 || Math.abs(it.off - k.lane) > (it.kind === 2 ? 1.7 : 1.15) || k.h > 1) continue;
        if (it.kind === 1) { if (human && k.turbo <= 0) sound.hiss(0.8, { freq: 500, q: 0.8, gain: 0.25, to: 2600 }); k.turbo = Math.max(k.turbo, 1.1); }
        else if (it.kind === 2) { if (k.h <= 0 && k.v > 4) (k.vy = Math.min(9, 4 + k.v * 0.16)), human && sound.tone(320, 0.35, { type: 'triangle', gain: 0.1, to: 760 }); }
        else {
          it.gone = 5;
          it.g.visible = false;
          if (it.kind === 4) surprise(k, human);
          else if (k.guard <= 0) (k.spin = 1), human && sound.boing();
        }
      }
      if (phase !== 'idle' && !k.done && was < set.laps * N && k.s >= set.laps * N) finish(k, human);
      else if (human && phase === 'race' && Math.floor(k.s / N) > Math.floor(was / N) && k.s > N / 2 && k === me) ctx.events.say(ride, k.s >= (set.laps - 1) * N ? 'Dernier tour !' : `Tour ${Math.floor(k.s / N) + 1} !`);
      k.turbo -= dt;
      k.spin = Math.max(0, k.spin - dt);
      if (k.drift > 0 && (k.drift -= dt) <= 0) (k.drift = 0), k.v > 6 && (k.turbo = Math.max(k.turbo, 0.7));
      k.g.position.set(k.x, k.y - 0.07, k.z);
      k.pitch += (-Math.atan(r.slope) * Math.cos(wrap(k.yaw - r.yaw)) - clamp(k.vy, -4, 6) * 0.05 - k.pitch) * Math.min(1, dt * 10);
      // En dérapage, l'arrière chasse et la gomme fume ; sur une banane, on fait la toupie.
      k.g.rotation.set(k.pitch, k.yaw + Math.sin(Math.min(1, k.drift / 0.9) * Math.PI) * 0.75 + k.spin * Math.PI * 4, 0);
      if (human && (k.drift > 0 || k.turbo > 0) && Math.random() < 0.7) {
        tmp.set(k.x - Math.sin(k.yaw) * 1.2, k.y + 0.3, k.z - Math.cos(k.yaw) * 1.2);
        ctx.effects.spray.emit(tmp, tmp2.set((Math.random() - 0.5) * 2, 0.6 + Math.random(), (Math.random() - 0.5) * 2), k.turbo > 0 ? '#ffb52e' : '#e9e6f0', 0.4, 0.8);
      }
    }
    // Les spectateurs se lèvent quand un kart passe devant eux.
    crowd.forEach((v, i) => v.arms.forEach((arm, s) => { const joy = phase === 'race' ? Math.max(0, Math.sin(time * 5 + i * 1.7)) : 0; arm.rotation.set(-1.1 * (1 - joy), 0, (s ? 1 : -1) * (0.12 + joy * 2.4)); }));
    ride.yaw = me.yaw;
    ride.speed = Math.abs(me.v);
    me.pilot.visible = !mine;
  });
  ride.karts = { get line() { return line; }, field, set, get phase() { return phase; } };
  ctx.rides.push(ride);
}
