// Le mini-parc de glisse : rampes, table, tremplins, marches et barre, pour les rollers et le skateboard.
import { THREE, mat, mesh, canvasTexture, rng, applyStyle } from '../core.js';
import { SKATE } from '../layout.js';
import { paint, glow, box, cyl, ball, put, group, beam, board, lamps, swag, bake, bakeByArea } from './kit.js';
import { Visitor } from './crowd.js';

const rand = rng(233);
const between = (a, b) => a + rand() * (b - a);
// ---------- Le relief (u, v : écarts au centre du parc de glisse) ----------
// Le parc se rebâtit : chaque élément donne son emprise, sa hauteur en tout point, et les bords d'où l'on
// décolle. La physique et le dessin lisent la même liste : ce que l'on voit est ce que l'on roule.
export const GLISSE = { modules: [], lips: [], rails: [], bars: [], U: 24, V: 14, high: 1.73 };
const smooth = (t) => Math.max(0, Math.min(1, t));

export function skateFloor(x, z, y = 0) {
  const u = x - SKATE.x, v = z - SKATE.z;
  if (Math.abs(u) > SKATE.w / 2 + 0.4 || Math.abs(v) > SKATE.d / 2) return 0;
  let h = 0;
  for (const m of GLISSE.modules) if (u >= m.u0 && u <= m.u1 && v >= m.v0 && v <= m.v1) h = Math.max(h, m.h(u, v));
  // La barre ne porte que celui qui saute dessus.
  for (const r of GLISSE.rails) if (y >= r.h - 0.12 && r.h > h && off(r, u, v) < 0.42) h = r.h;
  return h;
}
function off(r, u, v) {
  const du = r.u1 - r.u0, dv = r.v1 - r.v0, k = ((u - r.u0) * du + (v - r.v0) * dv) / (du * du + dv * dv);
  return k < 0 || k > 1 ? 9 : Math.hypot(u - r.u0 - du * k, v - r.v0 - dv * k);
}
// Franchit-on le bord d'une rampe en la montant ? Alors on décolle, avec la pente du bord.
export function skateLip(x0, z0, x1, z1) {
  const u0 = x0 - SKATE.x, u1 = x1 - SKATE.x, v0 = z0 - SKATE.z, v1 = z1 - SKATE.z;
  if (Math.abs(u1) > SKATE.w / 2 + 1 || Math.abs(v1) > SKATE.d / 2) return null;
  for (const l of GLISSE.lips) {
    if (l.round) {
      const a = Math.hypot(u0 - l.u, (v0 - l.v) / l.ratio), b = Math.hypot(u1 - l.u, (v1 - l.v) / l.ratio);
      if ((a - l.at) * l.dir < 0 && (b - l.at) * l.dir >= 0) return l;
      continue;
    }
    const a = l.axis === 'u' ? u0 : v0, b = l.axis === 'u' ? u1 : v1, c = l.axis === 'u' ? v1 : u1;
    if (c >= l.from && c <= l.to && (a - l.at) * l.dir < 0 && (b - l.at) * l.dir >= 0) return l;
  }
  return null;
}
export function onRail(x, z, y) {
  const u = x - SKATE.x, v = z - SKATE.z;
  if (y < 0.2 || Math.abs(u) > SKATE.w / 2 || Math.abs(v) > SKATE.d / 2) return false;
  return GLISSE.rails.some((r) => Math.abs(y - r.h) < 0.06 && off(r, u, v) < 0.42);
}

// ---------- Les éléments ----------
export const PLANS = ['Le classique', 'Le grand bol', 'La rue', 'Les vagues', 'Le half-pipe', 'Le volcan', 'Les montagnes', 'Au hasard'];
// La largeur d'une courbe de hauteur H : plus elle est haute, plus elle se redresse.
const bend = (H) => { const R = H * Math.max(1.6, 2.6 - H * 0.24); return { R, D: Math.sqrt(R * R - (R - H) ** 2) }; };
export function plan(kind, [U, V], k, seed) {
  const modules = [], lips = [], rails = [], bars = [], r = rng(seed * 7 + 3), H = 1.73 * k, low = Math.min(1.9, 0.9 * (0.55 + k * 0.45));
  const add = (m) => { modules.push(m); return m; };
  const spring = (slope, more = {}) => ({ slope, max: 8 + H * 1.5, quarter: false, ...more });
  // Une grande courbe contre un bord (axe u ou v), et sa plateforme.
  const quarter = (axis, s, half, high = H, mid = 0, end = axis === 'u' ? U : V) => {
    const { R, D } = bend(high), face = end - D, span = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    const spread = ([a, b], c, d) => (axis === 'u' ? { u0: a, u1: b, v0: c, v1: d } : { u0: c, u1: d, v0: a, v1: b });
    const t = (u, v) => s * (axis === 'u' ? u : v);
    add({ ...spread(span(face, end), mid - half, mid + half), h: (u, v) => R - Math.sqrt(Math.max(0, R * R - smooth((t(u, v) - face) / D) ** 2 * D * D)), look: 'wood', n: axis === 'u' ? [20, 1] : [1, 20] });
    add({ ...spread(span(end, end + 1.8), mid - half, mid + half), h: () => high, look: 'concrete', n: [1, 1] });
    lips.push(spring(1.35, { axis, at: s * end, dir: s, from: mid - half, to: mid + half, quarter: true, high }));
    const p = (a, c, y) => (axis === 'u' ? [s * a, y, c] : [c, y, s * a]);
    bars.push({ a: p(end, mid - half, high + 0.03), b: p(end, mid + half, high + 0.03), r: 0.09 });
    bars.push({ a: p(end + 1.75, mid - half, high + 1), b: p(end + 1.75, mid + half, high + 1), r: 0.05, posts: high });
  };
  // Un tremplin : il monte vers « dir ».
  const kicker = (u, v, axis, dir, high = low * 1.25, len = 2.2 + high, wide = 3) => {
    const a = axis === 'u' ? u : v, c = axis === 'u' ? v : u, [f, t] = [a - len / 2, a + len / 2], up = (q) => smooth(dir > 0 ? (q - f) / len : (t - q) / len) ** 1.5 * high;
    add(axis === 'u' ? { u0: f, u1: t, v0: c - wide / 2, v1: c + wide / 2, h: (x) => up(x), look: 'wood', n: [12, 1] } : { u0: c - wide / 2, u1: c + wide / 2, v0: f, v1: t, h: (x, y) => up(y), look: 'wood', n: [1, 12] });
    const at = dir > 0 ? t : f;
    lips.push(spring(0.85, { axis, at, dir, from: c - wide / 2, to: c + wide / 2 }));
    bars.push(axis === 'u' ? { a: [at, high + 0.02, c - wide / 2], b: [at, high + 0.02, c + wide / 2], r: 0.06 } : { a: [c - wide / 2, high + 0.02, at], b: [c + wide / 2, high + 0.02, at], r: 0.06 });
  };
  // Une table : deux pentes et un plateau, et une barre dessus si on le veut.
  const table = (u, v, flat, run, half, high = low, bar = false) => {
    add({ u0: u - flat - run, u1: u + flat + run, v0: v - half, v1: v + half, h: (x) => high * smooth((flat + run - Math.abs(x - u)) / run), look: 'concrete', n: [34, 1], flat: true });
    for (const s of [-1, 1]) { bars.push({ a: [u - flat, high + 0.02, v + s * half], b: [u + flat, high + 0.02, v + s * half], r: 0.06 }); lips.push(spring(0.55, { axis: 'u', at: u - s * flat, dir: s, from: v - half, to: v + half })); }
    if (bar) rail(u - flat * 0.9, v, u + flat * 0.9, v, high + 0.5, high);
  };
  const pyramid = (u, v, a, high = low * 1.2) => {
    const top = a * 0.35;
    add({ u0: u - a, u1: u + a, v0: v - a, v1: v + a, h: (x, y) => high * smooth((a - Math.max(Math.abs(x - u), Math.abs(y - v))) / (a - top)), look: 'concrete', n: [20, 20], flat: true });
    for (const s of [-1, 1]) for (const axis of ['u', 'v']) lips.push(spring(0.7, { axis, at: (axis === 'u' ? u : v) - s * top, dir: s, from: (axis === 'u' ? v : u) - top, to: (axis === 'u' ? v : u) + top }));
  };
  const rail = (u0, v0, u1, v1, h = 0.45 + low * 0.15, foot = 0) => rails.push({ u0, v0, u1, v1, h, foot });
  // Des marches, un palier et une pente pour redescendre ; une barre suit le côté.
  const stairs = (u, v, dir, half = 2.1) => {
    const n = Math.max(3, Math.round(3 + k)), rise = Math.min(0.34, low / n * 1.15), step = 0.8, top = n * rise, run = n * step, all = run + 1.6 + top * 2.6, f = u - all / 2;
    const t = (x) => (dir > 0 ? x - f : u + all / 2 - x);
    add({ u0: f, u1: f + all, v0: v - half, v1: v + half, look: 'concrete', stairs: { n, rise, step, top, run, all, dir, f }, h: (x) => { const q = t(x); return q < run ? (Math.floor(q / step) + 1) * rise : q < run + 1.6 ? top : top * smooth((all - q) / (top * 2.6)); } });
  };
  const spine = (u, half, high = H * 0.8, mid = 0) => {
    const { R, D } = bend(high);
    add({ u0: u - D, u1: u + D, v0: mid - half, v1: mid + half, h: (x) => R - Math.sqrt(Math.max(0, R * R - (D - Math.abs(x - u)) ** 2)), look: 'wood', n: [30, 1] });
    for (const s of [-1, 1]) lips.push(spring(1.05, { axis: 'u', at: u - s * 0.05, dir: s, from: mid - half, to: mid + half }));
    bars.push({ a: [u, high + 0.02, mid - half], b: [u, high + 0.02, mid + half], r: 0.1 });
  };
  const waves = (v, half, count, a = low * 0.8, from = -U + 7, to = U - 7) => {
    const L = (to - from) / count;
    add({ u0: from, u1: to, v0: v - half, v1: v + half, h: (x) => a * Math.sin(((x - from) / L) * Math.PI) ** 2, look: 'concrete', n: [count * 12, 1] });
    for (let i = 0; i < count; i++) for (const s of [-1, 1]) lips.push(spring(0.5, { axis: 'u', at: from + (i + 0.5) * L, dir: s, from: v - half, to: v + half }));
  };
  // Un relief rond : « line » donne la hauteur selon la distance au centre (de 0 à far).
  const round = (u, v, ratio, line, look) => {
    const far = line.at(-1)[0];
    const h = (x, y) => { const d = Math.hypot(x - u, (y - v) / ratio); for (let i = 1; i < line.length; i++) if (d <= line[i][0]) { const [a, p] = line[i - 1], [b, q] = line[i]; return p + ((q - p) * (d - a)) / (b - a || 1); } return 0; };
    add({ u0: u - far, u1: u + far, v0: v - far * ratio, v1: v + far * ratio, h, look, round: { u, v, ratio, line } });
  };
  const curve = (from, high, n = 9) => { const { R, D } = bend(high); return Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * D; return [from + t, R - Math.sqrt(Math.max(0, R * R - t * t))]; }); };
  const bank = () => { if (V <= 13) add({ u0: -Math.min(U, 19), u1: Math.min(U, 19), v0: 13.5, v1: 17, h: (x, y) => 1.15 * smooth((y - 13.5) / 2.8), look: 'concrete', n: [1, 10], flat: true }); };
  const ends = (high = H) => { for (const s of [-1, 1]) quarter('u', s, V - 2.5, high); };
  const wide = U / 24;

  const bits = [(u, v) => kicker(u, v, 'u', r() < 0.5 ? 1 : -1), (u, v) => table(u, v, 1.4, 1.6, 1.8, low, r() < 0.6), (u, v) => pyramid(u, v, 2.7), (u, v) => rail(u - 2.8, v, u + 2.8, v), (u, v) => stairs(u, v, r() < 0.5 ? 1 : -1, 1.8), (u, v) => { rail(u - 2.4, v - 1.4, u + 2.4, v - 1.4, 0.4); rail(u - 2.4, v + 1.4, u + 2.4, v + 1.4, 0.75); }, (u, v) => kicker(u, v, 'v', r() < 0.5 ? 1 : -1)];
  if (kind === 0) {
    ends();
    table(0, 0, 3.5 * wide, 2.6 * wide, 2.5);
    kicker(-12.4 * wide, -V + 3.2, 'u', 1);
    if (U > 15) kicker(12.4 * wide, V - 4.5, 'u', -1);
    if (U > 15) stairs(8 * wide, -V + 3, 1);
    rail(-10 * wide, V - 5, 3 * wide, V - 5);
    bank();
  } else if (kind === 1) {
    // Le bol : une pente douce mène à sa margelle, et l'on plonge dedans.
    const ratio = Math.min(0.72, (V - 0.3) / (U - 1)), high = H * 1.15, { D } = bend(high), rim = U - 1 - high * 2.1 - 1.3, floor = Math.max(2.5, rim - D), curl = curve(floor, high);
    const edge = curl.at(-1)[0];
    round(0, 0, ratio, [[0, 0], ...curl, [edge + 1.3, high], [edge + 1.3 + high * 2.1, 0]], 'wood');
    lips.push(spring(1.35, { round: true, u: 0, v: 0, ratio, at: edge, dir: 1, quarter: true, high }));
    lips.push(spring(0.35, { round: true, u: 0, v: 0, ratio, at: edge + 1.3, dir: -1 }));
    bars.push({ ring: [0, 0, edge, ratio], y: high + 0.03, r: 0.09 });
  } else if (kind === 2) {
    quarter('u', 1, V - 3, H * 0.8);
    stairs(-U * 0.45, -V + 3.6, 1);
    if (U > 15) stairs(U * 0.3, V - 4, -1);
    table(0, 0, 2.6 * wide + 0.6, 2, 2, low, true);
    rail(-U * 0.75, V - 3.4, -U * 0.25, V - 3.4);
    rail(-U * 0.72, 1.2, -U * 0.4, -1.6, 0.42);
    rail(U * 0.22, -V + 3.4, U * 0.55, -V + 3.4, 0.7);
    kicker(-U * 0.85, 0, 'u', 1);
    kicker(U * 0.42, 0.5, 'u', -1);
    bank();
  } else if (kind === 3) {
    ends(H * 0.9);
    const rows = V > 10 ? 3 : 2, gap = ((V - 3) * 2) / rows;
    for (let i = 0; i < rows; i++) waves((i - (rows - 1) / 2) * gap, gap * 0.34, Math.max(3, Math.round((U * 2 - 14) / (i % 2 ? 7.5 : 5.5))), low * (i % 2 ? 1.25 : 0.8));
  } else if (kind === 4) {
    for (const s of [-1, 1]) quarter('v', s, U - 2, H * 1.15, 0, V - (s > 0 ? 0 : 0));
    rail(-U * 0.4, 0, U * 0.4, 0, 0.5);
  } else if (kind === 5) {
    const high = H * 1.25, a = Math.min(V - 1, U * 0.42, high * 1.9 + 3.2), crater = Math.max(1.4, a * 0.3);
    round(0, 0, 1, [[0, high * 0.45], [crater * 0.55, high * 0.5], [crater, high], [crater + 0.5, high], ...Array.from({ length: 8 }, (_, i) => { const t = (i + 1) / 8; return [crater + 0.5 + t * (a - crater - 0.5), high * (1 - t) ** 1.6]; })], 'wood');
    lips.push(spring(1.05, { round: true, u: 0, v: 0, ratio: 1, at: crater + 0.5, dir: -1 }), spring(0.9, { round: true, u: 0, v: 0, ratio: 1, at: crater, dir: 1 }));
    bars.push({ ring: [0, 0, crater + 0.25, 1], y: high + 0.03, r: 0.1 });
    for (const s of [-1, 1]) quarter('u', s, Math.min(V - 2.5, 7));
    if (U > 18) for (const [s, q] of [[-1, 1], [1, -1]]) kicker(s * (a + 4), q * (V - 3), 'u', -s);
    bank();
  } else if (kind === 6) {
    ends();
    spine(0, V - 2.5);
    if (U > 18) for (const s of [-1, 1]) { pyramid(s * U * 0.38, -V * 0.42, 2.8); rail(s * U * 0.26, V * 0.5, s * U * 0.5, V * 0.5); }
    bank();
  } else {
    ends(H * (0.7 + r() * 0.5));
    const cols = Math.max(2, Math.floor((U * 2 - 13) / 8.5)), rows = V > 9 ? 2 : 1;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) bits[Math.floor(r() * bits.length)]((i - (cols - 1) / 2) * 8.6, rows > 1 ? (j ? 1 : -1) * V * 0.45 : 0);
    bank();
  }
  return { modules, lips, rails, bars, U, V, high: H };
}

// ---------- Les styles ----------
export const STYLES = [
  ['Bois et couleurs', { slab: '#a9a6b2', grain: ['#9d9aa6', '#b6b3bf'], spots: ['#e2475f', '#ffc531', '#3f7fd8', '#2fbf6a', '#ff7ab8', '#8b4fc4'], wood: '#c98a50', concrete: '#b9b4c4', coping: '#e2475f', around: '#6a9a4c' }],
  ['Béton brut', { slab: '#8f9298', grain: ['#868990', '#9a9da3'], spots: ['#7c8088', '#a3a6ac'], wood: '#b3b6bb', concrete: '#9ea2a8', coping: '#3d4048', around: '#7d8a66' }],
  ['Nuit fluo', { slab: '#1b1838', grain: ['#211d44', '#171430'], spots: ['#ff3da8', '#3df0ff', '#9bff3d', '#8a5aff'], wood: '#2c2660', concrete: '#353070', coping: '#3df0ff', around: '#2c2454', glow: true }],
  ['Bonbon', { slab: '#ffd9ec', grain: ['#ffcfe6', '#ffe4f2'], spots: ['#ff8fc4', '#8fe0ff', '#fff08f', '#b8a4ff'], wood: '#ff9ccb', concrete: '#a8ecdc', coping: '#ffffff', around: '#b4e08c' }],
  ['Plage', { slab: '#f0dcae', grain: ['#e8d29c', '#f7e6c0'], spots: ['#ff9a5a', '#3fc8d8', '#ffffff'], wood: '#3fc0d0', concrete: '#fff2d4', coping: '#ff7a4a', around: '#ecd79a' }],
  ['Jungle', { slab: '#6f8a5a', grain: ['#67824f', '#7a9665'], spots: ['#3f7a3a', '#c8d04a', '#8a5a2a'], wood: '#8a6238', concrete: '#9aa57a', coping: '#f0c030', around: '#3f7a36' }],
  ['Volcan', { slab: '#4a3c44', grain: ['#433640', '#54444c'], spots: ['#ff5a2a', '#ffb02a', '#7a2a2a'], wood: '#6a4a48', concrete: '#5a4a52', coping: '#ff7a2a', around: '#4a3a34', glow: true }],
];
const groundMap = ({ U, V, modules }, look) => canvasTexture(1040, 680, (g, W, H) => {
  const r = rng(31), X = (u) => (u / SKATE.w + 0.5) * W, Y = (v) => (v / SKATE.d + 0.5) * H;
  // Autour de la dalle, quand le parc est plus petit : un tapis de verdure.
  g.fillStyle = look.around;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},0.09)`; g.fillRect(r() * W, r() * H, 2, 5); }
  g.save();
  g.beginPath();
  g.roundRect(X(-U - 2), Y(-V - 2), X(U + 2) - X(-U - 2), Y(V + 2) - Y(-V - 2), 26);
  g.roundRect(X(-4), 0, X(4) - X(-4), Y(-V) , 0);
  g.clip();
  g.fillStyle = look.slab;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 4200; i++) { g.fillStyle = look.grain[i % 2]; g.fillRect(r() * W, r() * H, 2, 2); }
  for (let i = 0; i < 9; i++) { g.fillStyle = look.spots[i % look.spots.length]; g.globalAlpha = look.glow ? 0.42 : 0.55; g.beginPath(); g.arc(X((r() * 2 - 1) * U), Y((r() * 2 - 1) * V), 26 + r() * 56, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  // Les joints de la dalle, et un liseré au pied de chaque élément.
  g.strokeStyle = 'rgba(0,0,0,0.12)';
  g.lineWidth = 2;
  for (let u = -24; u <= 24; u += 4) { g.beginPath(); g.moveTo(X(u), 0); g.lineTo(X(u), H); g.stroke(); }
  for (let v = -16; v <= 16; v += 4) { g.beginPath(); g.moveTo(0, Y(v)); g.lineTo(W, Y(v)); g.stroke(); }
  g.fillStyle = look.coping;
  for (const m of modules) {
    if (m.round) { g.beginPath(); const far = m.round.line.at(-1)[0] + 0.35; g.ellipse(X(m.round.u), Y(m.round.v), (far / SKATE.w) * W, ((far * m.round.ratio) / SKATE.d) * H, 0, 0, 7); g.fill(); if (m.round.line[1][1] === 0) { const near = m.round.line[1][0]; g.fillStyle = look.spots[1]; g.beginPath(); g.ellipse(X(m.round.u), Y(m.round.v), (near / SKATE.w) * W, ((near * m.round.ratio) / SKATE.d) * H, 0, 0, 7); g.fill(); g.fillStyle = look.coping; } } else g.fillRect(X(m.u0 - 0.22), Y(m.v0 - 0.22), X(m.u1 + 0.22) - X(m.u0 - 0.22), Y(m.v1 + 0.22) - Y(m.v0 - 0.22));
  }
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.setLineDash([26, 22]);
  g.beginPath();
  g.roundRect(X(-U - 1.4), Y(-V - 1.4), X(U + 1.4) - X(-U - 1.4), Y(V + 1.4) - Y(-V - 1.4), 20);
  g.stroke();
  g.restore();
});

// Un élément en volume : son dessus suit la hauteur, ses flancs descendent au sol.
function solidOf(parent, m, pair, coping) {
  const X = SKATE.x, Z = SKATE.z;
  if (m.round) {
    const { u, v, ratio, line } = m.round, g = new THREE.LatheGeometry(line.map(([d, h]) => new THREE.Vector2(d, h)), 72);
    g.scale(1, 1, ratio);
    g.computeVertexNormals();
    return put(parent, g, pair, [X + u, 0.02, Z + v]);
  }
  if (m.stairs) {
    const { n, rise, step, top, run, all, dir, f } = m.stairs, mid = (m.v0 + m.v1) / 2, w = m.v1 - m.v0, at = (q) => (dir > 0 ? f + q : f + all - q);
    for (let i = 0; i < n; i++) {
      put(parent, new THREE.BoxGeometry(step, (i + 1) * rise, w), pair, [X + at((i + 0.5) * step), ((i + 1) * rise) / 2, Z + mid]);
      put(parent, new THREE.BoxGeometry(0.08, 0.05, w), coping, [X + at(i * step + 0.04), (i + 1) * rise + 0.005, Z + mid]);
    }
    put(parent, new THREE.BoxGeometry(1.6, top, w), pair, [X + at(run + 0.8), top / 2, Z + mid]);
    return solidOf(parent, { u0: Math.min(at(run + 1.6), at(all)), u1: Math.max(at(run + 1.6), at(all)), v0: m.v0, v1: m.v1, h: m.h, n: [2, 1], flat: true }, pair, coping);
  }
  const [nu, nv] = m.n, pos = [], uv = [], index = [], e = 1e-4;
  const U = (i) => Math.min(m.u1 - e, Math.max(m.u0 + e, m.u0 + ((m.u1 - m.u0) * i) / nu)), V = (j) => Math.min(m.v1 - e, Math.max(m.v0 + e, m.v0 + ((m.v1 - m.v0) * j) / nv));
  const point = (u, y, v) => { pos.push(X + u, y, Z + v); uv.push(u / 4, (v + y) / 4); return pos.length / 3 - 1; };
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) point(U(i), m.h(U(i), V(j)), V(j));
  const id = (i, j) => i * (nv + 1) + j;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) index.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1));
  const side = (list) => { for (let i = 0; i < list.length - 1; i++) { const [a, b] = [list[i], list[i + 1]], q = [point(a[0], 0, a[1]), point(a[0], m.h(...a), a[1]), point(b[0], m.h(...b), b[1]), point(b[0], 0, b[1])]; index.push(q[0], q[2], q[1], q[0], q[3], q[2]); } };
  const us = Array.from({ length: nu + 1 }, (_, i) => U(i)), vs = Array.from({ length: nv + 1 }, (_, j) => V(j));
  side(us.map((u) => [u, V(0)]).reverse());
  side(us.map((u) => [u, V(nv)]));
  side(vs.map((v) => [U(0), v]));
  side(vs.map((v) => [U(nu), v]).reverse());
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  if (m.flat) g = g.toNonIndexed();
  g.computeVertexNormals();
  return put(parent, g, pair, [0, 0, 0]);
}

export function buildSkate(parent, solids, grid) {
  const root = group(parent);
  const still = group(root), moving = group(root);
  const benches = [], bulbs = [];
  const at = (u, v, y = 0) => [SKATE.x + u, y, SKATE.z + v];
  const block = (u, v, r, h) => solids.push({ x: SKATE.x + u, z: SKATE.z + v, r, ...(h ? { h } : {}) });
  const metal = paint('#e3e7ef', { rough: 0.25, metal: 0.85 });
  const dark = paint('#2f2a45', { rough: 0.6, metal: 0.3 });
  const ground = mesh(new THREE.PlaneGeometry(SKATE.w + 1, SKATE.d + 1).rotateX(-Math.PI / 2), mat('#ffffff', { realColor: '#c4bfb8', rough: 0.9 }), { parent: root, pos: [SKATE.x, 0.05, SKATE.z], cast: false });
  ground.geometry.deleteAttribute('color');

  // Ce que l'on personnalise : plan, hauteur, taille et style. Tout se rebâtit sur place.
  const slots = Array.from({ length: 10 }, () => { const q = { x: SKATE.x, z: SKATE.z, hw: 0.1, hd: 0.1, h: 0.3, ghost: true }; solids.push(q); return q; });
  let built = null, map = null;
  function rebuild({ kind = 0, size = [24, 13], high = 1, style = 0, seed = 1 } = {}) {
    Object.assign(GLISSE, plan(kind, size, high, seed));
    built?.traverse((o) => o.geometry?.dispose());
    built?.removeFromParent();
    built = group(root);
    const look = STYLES[style][1], pairs = { wood: paint(look.wood, { rough: 0.7, side: THREE.DoubleSide }), concrete: paint(look.concrete, { rough: 0.85, side: THREE.DoubleSide }) }, coping = look.glow ? glow(look.coping, 0.9, 2.4) : paint(look.coping, { rough: 0.3, metal: 0.6 });
    for (const m of GLISSE.modules) solidOf(built, m, pairs[m.look], coping);
    const P = ([u, y, v]) => [SKATE.x + u, y, SKATE.z + v];
    for (const q of GLISSE.bars) {
      if (q.ring) { const [u, v, d, ratio] = q.ring; put(built, new THREE.TorusGeometry(d, q.r, 8, 72).rotateX(Math.PI / 2).scale(1, 1, ratio), coping, [SKATE.x + u, q.y, SKATE.z + v]); continue; }
      beam(built, P(q.a), P(q.b), q.r, q.posts === undefined ? coping : metal, 8);
      if (q.posts === undefined) continue;
      const n = Math.max(1, Math.round(Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) / 2.6));
      for (let i = 0; i <= n; i++) put(built, cyl(0.05, 0.05, 1, 6), metal, [SKATE.x + q.a[0] + ((q.b[0] - q.a[0]) * i) / n, q.posts + 0.5, SKATE.z + q.a[2] + ((q.b[2] - q.a[2]) * i) / n]);
    }
    GLISSE.rails.forEach((q) => {
      beam(built, [SKATE.x + q.u0, q.h - 0.05, SKATE.z + q.v0], [SKATE.x + q.u1, q.h - 0.05, SKATE.z + q.v1], 0.07, coping, 10);
      const len = Math.hypot(q.u1 - q.u0, q.v1 - q.v0), n = Math.max(1, Math.round(len / 2.2)), tall = q.h - q.foot - 0.1;
      for (let i = 0; i <= n; i++) { const t = 0.04 + (i / n) * 0.92; put(built, cyl(0.06, 0.08, tall, 8), dark, [SKATE.x + q.u0 + (q.u1 - q.u0) * t, q.foot + tall / 2, SKATE.z + q.v0 + (q.v1 - q.v0) * t]); }
    });
    // Les barres droites posées au sol arrêtent celui qui ne saute pas.
    slots.forEach((q, i) => {
      const o = GLISSE.rails.filter((e) => !e.foot && e.v0 === e.v1)[i];
      q.ghost = !o;
      if (o) Object.assign(q, { x: SKATE.x + (o.u0 + o.u1) / 2, z: SKATE.z + o.v0, hw: Math.abs(o.u1 - o.u0) / 2, hd: 0.14, h: o.h - 0.13 });
    });
    grid?.dirty();
    map?.dispose();
    map = groundMap(GLISSE, look);
    for (const m of Object.values(ground.userData.pair)) { m.map = map; m.needsUpdate = true; }
    bake(built);
    applyStyle(built);
    reloop();
  }

  // Les murs peints du fond.
  const graffiti = (word, hue) => canvasTexture(512, 224, (g, W, H) => {
    g.fillStyle = `hsl(${hue},55%,62%)`;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 64; i++) {
      g.fillStyle = `hsl(${(hue + between(40, 320)) % 360},85%,${between(48, 70)}%)`;
      g.beginPath();
      g.arc(between(0, W), between(0, H), between(8, 34), 0, Math.PI * 2);
      g.fill();
    }
    g.font = '900 108px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 20;
    g.strokeStyle = '#1d1a2e';
    g.strokeText(word, W / 2, H / 2 + 4);
    g.fillStyle = '#fff7ef';
    g.fillText(word, W / 2, H / 2 + 4);
  });
  [['ROULE !', 200], ['SKATE', 330], ['ROLLER', 40], ['GLISSE', 130]].forEach(([word, hue], i) => {
    const u = -15 + i * 10;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(9.9, 4.2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: graffiti(word, hue), color: '#d8d4d0', side: THREE.DoubleSide }));
    wall.position.set(SKATE.x + u, 2.1, SKATE.z + 17.2);
    root.add(wall);
    put(still, box(10, 0.18, 0.3, 0.05), dark, at(u, 17.25, 4.25));
  });
  for (let u = -20; u <= 20; u += 1.6) block(u, 17.9, 0.9, 4.2);

  // La clôture basse, ouverte face au parc.
  const rail = paint('#12b5a5', { rough: 0.4 });
  const fenceLine = (a, b) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    for (let i = 0; i <= n; i++) {
      const u = a[0] + ((b[0] - a[0]) * i) / n, v = a[1] + ((b[1] - a[1]) * i) / n;
      put(still, cyl(0.07, 0.07, 1, 8), rail, at(u, v, 0.5));
      put(still, ball(0.11, 8, 6), paint('#ffc531', { rough: 0.3 }), at(u, v, 1.04));
      block(u, v, 0.3, 1);
      if (i < n) {
        const nu = a[0] + ((b[0] - a[0]) * (i + 1)) / n, nv = a[1] + ((b[1] - a[1]) * (i + 1)) / n;
        for (const y of [0.45, 0.85]) beam(still, at(u, v, y), at(nu, nv, y), 0.035, rail, 6);
        block((u + nu) / 2, (v + nv) / 2, 0.75, 1);
      }
    }
  };
  fenceLine([-26.4, -17.4], [-4, -17.4]);
  fenceLine([4, -17.4], [26.4, -17.4]);
  for (const s of [-26.4, 26.4]) fenceLine([s, -17.4], [s, 17.4]);

  // Le portique d'entrée, les enceintes et les réverbères.
  for (const s of [-4, 4]) {
    put(still, cyl(0.22, 0.28, 4.6, 12), paint('#8b4fc4'), at(s, -17.4, 2.3));
    put(still, ball(0.34), glow('#ffe9a8', 0.5, 2.3), at(s, -17.4, 4.9));
    block(s, -17.4, 0.4);
  }
  const title = board('Skatepark', '#8b4fc4', 7.4, 1.5);
  title.position.set(SKATE.x, 4.2, SKATE.z - 17.4);
  title.rotation.y = Math.PI;
  const back = title.clone();
  back.rotation.y = 0;
  root.add(title, back);
  for (const p of swag(at(-4, -17.4, 4.6), at(4, -17.4, 4.6), 26, 0.3)) bulbs.push(p);
  const speakers = [];
  for (const [u, v] of [[-23, -15], [23, -15], [-23, 14.5], [23, 14.5]]) {
    put(still, box(1.3, 1.8, 0.8, 0.1), dark, at(u, v, 0.9));
    for (const y of [0.55, 1.35]) speakers.push(put(moving, cyl(0.34, 0.34, 0.08, 18).rotateX(Math.PI / 2), metal, at(u, v + (v < 0 ? 0.42 : -0.42), y)));
    block(u, v, 0.85, 1.8);
  }
  for (const [u, v] of [[-24.5, -14], [-12, -16.2], [12, -16.2], [24.5, -14], [-24.5, 15.5], [24.5, 15.5]]) {
    put(still, cyl(0.08, 0.12, 4.4, 8), dark, at(u, v, 2.2));
    put(still, box(0.9, 0.34, 0.5, 0.1), glow('#e8f6ff', 0.35, 2.4), at(u, v, 4.55));
    block(u, v, 0.22);
  }
  // Des bancs pour regarder.
  const bench = (u, v, ry) => {
    const x = SKATE.x + u, z = SKATE.z + v;
    benches.push({ x, z, ry });
    const g = group(still, x, 0.05, z, ry);
    put(g, box(1.9, 0.11, 0.6), paint('#b9793f', { rough: 0.75 }), [0, 0.345, 0]);
    put(g, box(1.9, 0.46, 0.09), paint('#b9793f', { rough: 0.75 }), [0, 0.79, -0.3], [-0.12, 0, 0]);
    for (const s of [-0.8, 0.8]) put(g, box(0.1, 0.3, 0.55), dark, [s, 0.15, 0]);
    for (const o of [-0.65, 0, 0.65]) solids.push({ x: x + Math.cos(ry) * o, z: z - Math.sin(ry) * o, r: 0.42, h: 0.75 });
  };
  bench(-12, -15.6, 0);
  bench(-7.5, -15.6, 0);
  bench(18.5, -15.6, 0);

  // Des patineurs qui tournent dans le parc, et des spectateurs qui les encouragent.
  let loop = null, length = 1;
  const skaters = [];
  const reloop = () => {
    const { U, V } = GLISSE, n = 12;
    loop = new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, k = i % 2 ? 0.62 : 0.9; return new THREE.Vector3(SKATE.x + Math.cos(a) * (U - 2.5) * k, 0, SKATE.z + Math.sin(a) * (V - 1.5) * k); }), true, 'centripetal');
    length = loop.getLength();
  };
  function crew(count) {
    while (skaters.length < count) {
      const i = skaters.length, who = new Visitor(moving, { scale: 1 + (i % 3) * 0.08 }), deck = group(who.group), color = paint(['#e2475f', '#2fbf6a', '#3f7fd8', '#ffc531', '#8b4fc4'][i % 5], { rough: 0.35 });
      put(deck, box(0.34, 0.05, 1.05, 0.02), color, [0, -0.04, 0]);
      for (const s of [-0.13, 0.13]) for (const d of [-0.36, 0.36]) put(deck, cyl(0.055, 0.055, 0.05, 10).rotateZ(Math.PI / 2), dark, [s, -0.085, d]);
      applyStyle(who.group);
      skaters.push({ who, deck, d: 0, v: 6, hop: 0, next: between(3, 8), y: 0 });
    }
    skaters.forEach((sk, i) => { sk.on = sk.who.group.visible = i < count; sk.d = (i / Math.max(1, count)) * length; });
  }
  rebuild();
  crew(3);
  const spectators = [[-17, -15.4, 0.2], [-2.5, 15, Math.PI], [15, -15.4, -0.1]].map(([u, v, ry]) => new Visitor(moving).stand(SKATE.x + u, SKATE.z + v, ry, 'cheer'));

  lamps(still, bulbs);
  bakeByArea(still);

  const p = new THREE.Vector3(), t = new THREE.Vector3();
  function update(dt, time, who, crowd) {
    const players = who.other ? [who, who.other] : [who];
    const near = players.some((w) => Math.hypot(w.x - SKATE.x, w.z - SKATE.z) < 75);
    moving.visible = near;
    if (!near) return;
    for (const sk of skaters) {
      if (!sk.on) continue;
      loop.getPointAt((sk.d % length) / length, p);
      loop.getTangentAt((sk.d % length) / length, t);
      // On ne fonce pas sur le promeneur : on freine devant lui.
      const blocked = players.some((w) => {
        const dx = w.x - p.x, dz = w.z - p.z;
        return w.y < 3 && Math.hypot(dx, dz) < 2.6 && dx * t.x + dz * t.z > 0;
      });
      sk.v += ((blocked ? 0 : 6) - sk.v) * Math.min(1, dt * 4);
      sk.d += sk.v * dt;
      const ground = skateFloor(p.x, p.z, sk.y);
      sk.y += (ground - sk.y) * Math.min(1, dt * 14);
      sk.next -= dt;
      if (sk.next <= 0 && sk.v > 3) { sk.hop = 0.8; sk.next = between(4, 9); }
      sk.hop = Math.max(0, sk.hop - dt);
      const air = sk.hop > 0 ? Math.sin((1 - sk.hop / 0.8) * Math.PI) : 0;
      const g = sk.who.group;
      g.position.set(p.x, sk.y + 0.19 + air * 0.9, p.z);
      g.rotation.y = Math.atan2(t.x, t.z);
      sk.deck.rotation.z = air * Math.PI * 2 * (sk.hop > 0 ? 1 - sk.hop / 0.8 : 0);
      sk.who.legs[0].rotation.x = -0.25 - air * 0.5;
      sk.who.legs[1].rotation.x = 0.25 + air * 0.5;
      sk.who.arms[0].rotation.set(0, 0, -0.5 - air * 1.6);
      sk.who.arms[1].rotation.set(0, 0, 0.5 + air * 1.6);
    }
    for (const s of spectators) s.update(dt, time, who, crowd);
    speakers.forEach((s, i) => s.scale.setScalar(1 + Math.max(0, Math.sin(time * 12.5 + i)) * 0.12));
  }
  return { benches, update, rebuild, crew };
}
