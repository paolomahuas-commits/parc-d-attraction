// Figures hypnotiques : mandalas, galaxies, rubans… Chaque fonction pose ses dominos dans un plan.
import { Layout } from './dominoes.js';

export const rainbow = (k) => `hsl(${Math.round((((k % 1) + 1) % 1) * 360)}, 85%, 55%)`;
export const PARTY = ['#ff3b6b', '#ff8a1f', '#ffc531', '#3ccf6e', '#18b6c9', '#3f7bff', '#8d5bff', '#e65bd0'];
const TAU = Math.PI * 2;
const polar = (cx, cz, r, a) => [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
const curve = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

// Pose un chemin et donne les numéros des dominos ajoutés, pour y brancher d'autres files.
function laid(L, points, options) {
  const begin = L.d.length;
  const path = L.path(points, options);
  return { ...path, begin, end: L.d.length };
}
function nearest(L, path, x, z) {
  let best = path.begin, gap = Infinity;
  for (let i = path.begin; i < path.end; i++) {
    const d = Math.hypot(L.d[i].x - x, L.d[i].z - z);
    if (d < gap) (gap = d), (best = i);
  }
  return best;
}
// Cercle central d'où partent les branches.
function hub(L, cx, cz, r, color, from = null) {
  const ring = laid(L, curve(24, (k) => polar(cx, cz, r, k * (TAU - 0.62 / r))), { color, from });
  return ring;
}

// Anneaux concentriques : l'onde gagne l'extérieur et fait le tour de chacun, des deux côtés.
export function mandala(L, cx, cz, { rings = 6, step = 1.9, wave = 0, petals = 8, hue = 0 } = {}) {
  let previous = null, first = null, x = 0.3;
  for (let i = 0; i < rings; i++) {
    const R = 2.2 + i * step;
    const radius = (a) => R * (1 + wave * (Math.cos(a * petals) - 1) * 0.5);
    const at = radius(0);
    const spoke = L.path([[cx + x, cz], [cx + at, cz]], { color: '#fff4e0', from: previous });
    first ??= spoke.first;
    previous = spoke.last;
    x = at + 0.55;
    const color = rainbow(hue + i / rings);
    for (const side of [-1, 1]) {
      const a0 = 0.65 / at, a1 = Math.PI - 0.34 / R;
      const arc = L.path(curve(48, (k) => {
        const a = a0 + (a1 - a0) * k;
        return polar(cx, cz, radius(a), a * side);
      }), { color });
      L.link(spoke.last, arc.first);
    }
  }
  return { first };
}

// Rayons qui jaillissent d'un anneau, puis se dédoublent comme un bouquet de feu d'artifice.
export function sunburst(L, cx, cz, { rays = 22, radius = 12, hue = 0 } = {}) {
  const ring = hub(L, cx, cz, 2.3, '#fff4e0');
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * (TAU - 0.3) + 0.05;
    const color = rainbow(hue + i / rays);
    const ray = L.path([polar(cx, cz, 2.95, a), polar(cx, cz, radius, a)], { color });
    L.link(nearest(L, ring, ...polar(cx, cz, 2.3, a)), ray.first);
    const spread = Math.PI / rays * 0.55;
    for (const side of [-1, 1]) {
      const fork = L.path([polar(cx, cz, radius + 0.55, a + side * spread * 0.35), polar(cx, cz, radius + 2.6, a + side * spread), polar(cx, cz, radius + 5.6, a + side * spread)], { color });
      L.link(ray.last, fork.first);
    }
  }
  return { first: ring.first };
}

// Bras spiraux d'une galaxie, allumés l'un après l'autre par le noyau.
export function galaxy(L, cx, cz, { arms = 6, radius = 17, twist = 2.3, hue = 0 } = {}) {
  const ring = hub(L, cx, cz, 2, '#fff4e0');
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * TAU + 0.15;
    const arm = L.path(curve(40, (k) => polar(cx, cz, 2.65 + (radius - 2.65) * k, a + twist * k)), { color: (u) => rainbow(hue + i / arms + u * 0.18) });
    L.link(nearest(L, ring, ...polar(cx, cz, 2, a)), arm.first);
  }
  return { first: ring.first };
}

// Fleur : des pétales qui partent du cœur et y reviennent.
export function flower(L, cx, cz, { petals = 8, radius = 13, hue = 0.9 } = {}) {
  const ring = hub(L, cx, cz, 2.1, '#ffd23f');
  const half = Math.PI / petals;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU + 0.2;
    const shape = [[2.75, -0.45], [radius * 0.45, -0.72], [radius * 0.78, -0.62], [radius * 0.98, -0.28], [radius, 0], [radius * 0.98, 0.28], [radius * 0.78, 0.62], [radius * 0.45, 0.72], [2.75, 0.45]];
    const petal = L.path(shape.map(([r, w]) => polar(cx, cz, r, a + w * half)), { color: (u) => rainbow(hue + i / petals * 0.45 + Math.sin(u * Math.PI) * 0.12) });
    L.link(nearest(L, ring, ...polar(cx, cz, 2.1, a - half * 0.5)), petal.first);
  }
  return { first: ring.first };
}

// Tornade : la spirale se resserre, les dominos grandissent, une tour géante conclut.
export function tornado(L, cx, cz, { radius = 15, turns = 4, from = null, color = null } = {}) {
  const spiral = L.path(curve(200, (k) => polar(cx, cz, radius - (radius - 3.4) * k, k * turns * TAU)), { h: (u) => 0.55 + u * u * 1.9, gap: 0.58, color: color ?? ((u) => rainbow(u * 3)), from });
  // Dernière ligne droite vers le centre, où la pièce finale attend.
  const end = L.d[spiral.last];
  const a = Math.atan2(end.z - cz, end.x - cx);
  const tower = L.add(cx + Math.cos(a) * 1.1, cz + Math.sin(a) * 1.1, Math.atan2(-Math.cos(a), -Math.sin(a)), 4.2, '#ffd23f');
  L.link(spiral.last, tower);
  return { first: spiral.first, last: tower };
}

// Rubans ondulés lancés en décalé : une grande vague traverse le plateau.
export function ribbons(L, cx, cz, { count = 9, length = 30, amp = 1.3, spacing = 1.9, hue = 0 } = {}) {
  const x0 = cx - length / 2;
  const half = ((count - 1) * spacing) / 2;
  const feed = laid(L, [[x0, cz - half], [x0, cz + half]], { color: '#fff4e0' });
  let longest = null;
  for (let i = 0; i < count; i++) {
    const z = cz - half + i * spacing;
    const ribbon = L.path(curve(40, (k) => [x0 + 0.65 + length * k, z + Math.sin(k * TAU * 1.5) * amp * Math.min(1, k * 4)]), { color: (u) => rainbow(hue + i / count + u * 0.25) });
    L.link(nearest(L, feed, x0, z), ribbon.first);
    longest = ribbon;
  }
  return { first: feed.first, last: longest.last };
}

// Chapelet de cercles : chacun s'ouvre en deux et se referme avant de passer au suivant.
export function beads(L, start, radii, { from = null, hue = 0 } = {}) {
  let [x, z] = start, previous = from, first = null;
  // Sans file d'arrivée, une pièce d'entrée lance les deux moitiés du premier cercle.
  if (previous == null) first = previous = L.add(x - 0.6, z, Math.PI / 2, 1, '#fff4e0');
  radii.forEach((r, i) => {
    const cx = x + r;
    const color = rainbow(hue + i / radii.length);
    const gate = 0.36 / r;
    const top = L.path(curve(40, (k) => polar(cx, z, r, Math.PI + gate + (Math.PI - 2 * gate) * k)), { color, from: previous });
    const low = L.path(curve(40, (k) => polar(cx, z, r, Math.PI - gate - (Math.PI - 2 * gate) * k)), { color, from: previous });
    first ??= top.first;
    const joint = L.add(cx + r + 0.15, z, Math.PI / 2, 1, '#fff4e0');
    L.link(top.last, joint);
    L.link(low.last, joint);
    previous = joint;
    x = cx + r + 0.75;
  });
  return { first, last: previous };
}

// Labyrinthe : une seule file qui remplit tout un carré.
export function maze(L, cx, cz, { rows = 14, length = 26, spacing = 1.7, from = null, color = null } = {}) {
  const points = [];
  const x0 = cx - length / 2, z0 = cz - ((rows - 1) * spacing) / 2, r = spacing / 2;
  for (let i = 0; i < rows; i++) {
    const z = z0 + i * spacing, dir = i % 2 ? -1 : 1;
    const a = dir > 0 ? x0 : x0 + length, b = dir > 0 ? x0 + length : x0;
    for (let k = 0; k <= 8; k++) points.push([a + (b - a) * (k / 8), z]);
    if (i < rows - 1) for (const t of [0.25, 0.5, 0.75]) points.push([b + dir * Math.sin(t * Math.PI) * r, z + r - Math.cos(t * Math.PI) * r]);
  }
  const path = L.path(points, { color: color ?? ((u) => rainbow(u * 4)), from });
  return { first: path.first, last: path.last };
}

// Une figure tirée au sort : la graine décide de tout.
export function surprise(seed) {
  let s = (seed * 48271) % 2147483647 || 1;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  for (let i = 0; i < 4; i++) r();
  const L = new Layout();
  const hue = r();
  const kind = int(0, 5);
  let chain;
  if (kind === 0) chain = mandala(L, 0, 0, { rings: int(4, 7), step: 1.8 + r() * 0.5, wave: r() * 0.22, petals: int(4, 9), hue });
  else if (kind === 1) chain = sunburst(L, 0, 0, { rays: int(12, 22), radius: 9 + r() * 6, hue });
  else if (kind === 2) chain = galaxy(L, 0, 0, { arms: int(3, 7), radius: 13 + r() * 7, twist: (r() < 0.5 ? -1 : 1) * (1.4 + r() * 2), hue });
  else if (kind === 3) chain = flower(L, 0, 0, { petals: int(5, 10), radius: 10 + r() * 5, hue });
  else if (kind === 4) chain = ribbons(L, 0, 0, { count: int(6, 12), length: 22 + r() * 16, amp: 0.6 + r() * 1.1, hue });
  else chain = beads(L, [-22, 0], Array.from({ length: int(5, 7) }, () => 1.6 + r() * 2.6), { hue });
  L.starts.push(chain.first);
  return L;
}
