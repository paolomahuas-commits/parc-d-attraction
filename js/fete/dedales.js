// Les deux dédales que l'on parcourt à pied : le labyrinthe (cinq longueurs, cinq univers) et le
// palais des glaces (trois difficultés). On choisit à l'entrée ; le dédale se reconstruit.
import { THREE, applyStyle, rng, canvasTexture, mat, settings } from '../core.js';
import { FETE, PLUS } from '../layout.js';
import { bakeByArea } from '../park/kit.js';
import { paint, box, cyl, ball, cone, put, group, board, glow, gold, white, dark, chrome, wood, stone, leaf, banner } from './outils.js';
import { Humanoid } from '../humanoid.js';
import { sound } from '../audio.js';

const tmp = new THREE.Vector3();

// Remplace des obstacles en cours de partie : la grille du parc les reclasse aussitôt.
export function swapSolids(walk, old, next) {
  const out = new Set(old);
  for (let i = walk.solids.length - 1; i >= 0; i--) if (out.has(walk.solids[i])) walk.solids.splice(i, 1);
  walk.solids.push(...next);
  walk.grid.dirty();
}

// Un dédale tiré au sort : entrée au milieu du côté d'en haut, sortie en bas. On en essaie plusieurs
// et l'on garde celui dont le bon chemin est le plus long.
export function carve(cols, rows, seed, tries = 8) {
  let best = null;
  for (let n = 0; n < tries; n++) {
    const r = rng(seed + n * 977);
    const open = Array.from({ length: cols * rows }, () => new Set()), seen = new Set([0]), stack = [0];
    while (stack.length) {
      const k = stack[stack.length - 1], i = k % cols, j = Math.floor(k / cols);
      const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen.has(b * cols + a));
      if (!next.length) { stack.pop(); continue; }
      const [a, b] = next[Math.floor(r() * next.length)], m = b * cols + a;
      open[k].add(m);
      open[m].add(k);
      seen.add(m);
      stack.push(m);
    }
    const gate = Math.floor(cols / 2), from = gate;
    const dist = new Array(cols * rows).fill(-1), queue = [from];
    dist[from] = 0;
    while (queue.length) {
      const k = queue.shift();
      for (const m of open[k]) if (dist[m] < 0) (dist[m] = dist[k] + 1), queue.push(m);
    }
    let out = 0;
    for (let i = 1; i < cols; i++) if (dist[(rows - 1) * cols + i] > dist[(rows - 1) * cols + out]) out = i;
    const length = dist[(rows - 1) * cols + out];
    if (!best || length > best.length) best = { open, gate, out, length };
  }
  return best;
}

// Les murs d'un dédale sous forme de segments, à partir de ses passages.
export function walls({ open, gate, out }, cols, rows, x0, z0, cw, cd) {
  const list = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < cols; i++) {
    const wall = j === 0 ? i !== gate : j === rows ? i !== out : !open[(j - 1) * cols + i].has(j * cols + i);
    if (wall) list.push({ along: true, x: x0 + (i + 0.5) * cw, z: z0 + j * cd, len: cw, edge: j === 0 || j === rows });
  }
  for (let i = 0; i <= cols; i++) for (let j = 0; j < rows; j++) {
    const wall = i === 0 || i === cols || !open[j * cols + i - 1].has(j * cols + i);
    if (wall) list.push({ along: false, x: x0 + i * cw, z: z0 + (j + 0.5) * cd, len: cd, edge: i === 0 || i === cols });
  }
  return list;
}

// Une enseigne « Entrée » ou « Sortie » au-dessus d'un passage, avec ses flèches au sol.
function doorway(parent, x, z, width, height, name, color) {
  const half = width / 2 + 0.2;
  for (const s of [-half, half]) {
    put(parent, cyl(0.16, 0.2, height + 0.6, 10), paint(color, { rough: 0.6 }), [x + s, (height + 0.6) / 2, z]);
    put(parent, ball(0.24), glow(color, 1.1, 2.8), [x + s, height + 0.8, z]);
  }
  put(parent, box(width + 0.7, 0.18, 0.18), gold(), [x, height + 0.5, z]);
  for (const turn of [0, Math.PI]) {
    const plate = board(name, color, Math.max(2.2, width), 0.7);
    plate.position.set(x, height + 1.05, z);
    plate.rotation.y = turn;
    plate.translateZ(0.07);
    parent.add(plate);
  }
  for (let k = 0; k < 3; k++) put(parent, cone(0.42, 0.7, 3), glow(color, 0.7, 2), [x, 0.09, z - 1.5 + k * 1.1], [Math.PI / 2, 0, 0], [1, 1, 0.08]);
}

// ---------- Les univers du labyrinthe ----------
const skins = new Map();
function skin(key, w, h, draw) {
  if (!skins.has(key)) {
    const pair = mat('#ffffff', { map: canvasTexture(w, h, draw), rough: 0.9 });
    skins.set(key, pair);
  }
  return skins.get(key);
}
const bricks = (base, joint, rows) => (g, w, h) => {
  g.fillStyle = joint;
  g.fillRect(0, 0, w, h);
  const bh = h / rows, r = rng(12);
  for (let j = 0; j < rows; j++) for (let i = -1; i < 4; i++) {
    const bw = w / 3, x = i * bw + (j % 2 ? bw / 2 : 0);
    g.fillStyle = base;
    g.fillRect(x + 2, j * bh + 2, bw - 4, bh - 4);
    for (let k = 0; k < 14; k++) {
      g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)';
      g.fillRect(x + r() * bw, j * bh + r() * bh, 3 + r() * 6, 2 + r() * 3);
    }
  }
};
const hedge = (g, w, h) => {
  g.fillStyle = '#2f6e3a';
  g.fillRect(0, 0, w, h);
  const r = rng(33);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = ['#3f8a4a', '#2a5e33', '#54a052', '#367a42'][Math.floor(r() * 4)];
    g.beginPath();
    g.ellipse(r() * w, r() * h, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, 7);
    g.fill();
  }
};
const candy = (g, w, h) => {
  g.fillStyle = '#fff0f6';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ff6fa8';
  for (let x = -h; x < w + h; x += 48) {
    g.beginPath();
    g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 24 - h, h); g.lineTo(x - h, h);
    g.fill();
  }
};

export const UNIVERSES = [
  {
    id: 'jardin', name: 'Le jardin', sub: 'De hautes haies fleuries', floor: '#c9b48f', wall: () => skin('haie', 256, 256, hedge),
    crown(g, w, r) {
      for (let k = 0; k < 4; k++) put(g, ball(0.1, 7, 5), paint(['#ff7ab8', '#fff7ef', '#ffd23a', '#e2475f'][Math.floor(r() * 4)]), [(r() - 0.5) * (w - 0.3), 0.08, (r() - 0.5) * 0.3]);
    },
    post: (g, x, z, h) => { put(g, box(0.66, h + 0.2, 0.66, 0.08), stone(), [x, (h + 0.2) / 2, z]); put(g, ball(0.3), leaf(), [x, h + 0.45, z]); },
  },
  {
    id: 'temple', name: 'Le temple des sables', sub: 'Pierres, torches et mystère', floor: '#d9b877', wall: () => skin('temple', 256, 256, bricks('#c9a05e', '#8a6a38', 6)),
    crown(g, w, r) {
      put(g, box(w, 0.18, 0.66, 0.03), paint('#a8803f', { rough: 1 }), [0, 0.09, 0]);
      if (r() < 0.22) for (const s of [-0.34, 0.34]) {
        put(g, cyl(0.04, 0.03, 0.4, 6), wood(), [0, -0.9, s]);
        put(g, cone(0.11, 0.3, 8), glow('#ff9a2e', 1.4, 3.2), [0, -0.58, s]);
      }
    },
    post: (g, x, z, h) => { put(g, cyl(0.38, 0.46, h + 0.3, 8), paint('#b48c4a', { rough: 1 }), [x, (h + 0.3) / 2, z]); put(g, cone(0.5, 0.5, 4), gold(), [x, h + 0.55, z]); },
  },
  {
    id: 'banquise', name: 'La banquise', sub: 'Blocs de glace et neige', floor: '#eef6ff', wall: () => skin('banquise', 256, 256, bricks('#bfe6fa', '#eaf8ff', 4)),
    crown(g, w, r) {
      put(g, box(w, 0.22, 0.68, 0.1), white(), [0, 0.09, 0]);
      if (r() < 0.3) put(g, cone(0.2, 0.7, 7), white(), [(r() - 0.5) * (w - 0.6), 0.5, 0]);
    },
    post: (g, x, z, h) => { put(g, cyl(0.34, 0.44, h, 7), paint('#d6f2ff', { rough: 0.1, metal: 0.4 }), [x, h / 2, z]); put(g, cone(0.34, 0.8, 7), glow('#bfeaff', 0.8, 2.4), [x, h + 0.4, z]); },
  },
  {
    id: 'espace', name: 'La station spatiale', sub: 'Couloirs de métal et néons', floor: '#232846', wall: () => skin('espace', 256, 256, bricks('#4a5274', '#1d2240', 3)),
    crown(g, w, r) {
      const color = r() < 0.5 ? '#3fe6ff' : '#ff4fd8';
      for (const s of [-0.27, 0.27]) put(g, box(w - 0.2, 0.07, 0.04), glow(color, 1.2, 2.8), [0, -0.55, s]);
      put(g, box(w, 0.14, 0.62, 0.03), dark(), [0, 0.07, 0]);
    },
    post: (g, x, z, h) => { put(g, cyl(0.34, 0.34, h + 0.2, 10), chrome(), [x, (h + 0.2) / 2, z]); put(g, ball(0.2), glow('#3fe6ff', 1.4, 3), [x, h + 0.35, z]); },
  },
  {
    id: 'bonbons', name: 'Le pays des bonbons', sub: 'Sucres d’orge et sucettes', floor: '#ffd9e8', wall: () => skin('bonbons', 256, 256, candy),
    crown(g, w, r) {
      put(g, cyl(0.24, 0.24, w, 10), paint('#fff7ef'), [0, 0.04, 0], [0, 0, Math.PI / 2]);
      if (r() < 0.3) {
        const x = (r() - 0.5) * (w - 0.8), color = ['#e2475f', '#3f7fd8', '#2fbf6a', '#8b4fc4'][Math.floor(r() * 4)];
        put(g, cyl(0.04, 0.04, 0.6, 6), white(), [x, 0.5, 0]);
        put(g, cyl(0.34, 0.34, 0.12, 18), paint(color, { rough: 0.2 }), [x, 1.05, 0], [Math.PI / 2, 0, 0]);
      }
    },
    post: (g, x, z, h) => { put(g, cyl(0.34, 0.4, h + 0.2, 12), paint('#ff8fbf'), [x, (h + 0.2) / 2, z]); put(g, ball(0.42), paint(['#2fbf6a', '#ffd23a', '#8b4fc4'][Math.abs(Math.round(x + z)) % 3], { rough: 0.2 }), [x, h + 0.55, z]); },
  },
];
export const LENGTHS = [
  { name: 'Très court', cells: 5 }, { name: 'Court', cells: 7 }, { name: 'Moyen', cells: 9 }, { name: 'Long', cells: 11 }, { name: 'Très long', cells: 13 },
];

export function maze(ctx) {
  const c = FETE.labyrinthe, SIZE = 29, H = 3;
  const all = group(ctx.root);
  let now = null, solids = [], size = 1, universe = 0, tries = 0;

  const build = (walk) => {
    tries++;
    const N = LENGTHS[size].cells, S = Math.min(3.4, SIZE / N), x0 = c.x - (N * S) / 2, z0 = c.z - (N * S) / 2;
    const look = UNIVERSES[universe], plan = carve(N, N, 20261 + size * 101 + universe * 13 + tries * 7919);
    all.clear();
    const g = group(all);
    put(g, box(N * S + 1, 0.06, N * S + 1, 0.01), paint(look.floor, { rough: 1 }), [c.x, 0.04, c.z]);
    const next = [];
    const r = rng(99 + tries);
    for (const w of walls(plan, N, N, x0, z0, S, S)) {
      const lx = w.along ? w.len + 0.5 : 0.5, lz = w.along ? 0.5 : w.len + 0.5;
      put(g, box(lx, H, lz, 0.1), look.wall(), [w.x, H / 2, w.z]);
      const top = group(g, w.x, H, w.z, w.along ? 0 : Math.PI / 2);
      look.crown(top, w.len, r);
      next.push({ x: w.x, z: w.z, hw: lx / 2, hd: lz / 2, h: H, tall: H });
    }
    for (const [px, pz] of [[x0, z0], [x0 + N * S, z0], [x0, z0 + N * S], [x0 + N * S, z0 + N * S]]) look.post(g, px, pz, H);
    const inX = x0 + (plan.gate + 0.5) * S, outX = x0 + (plan.out + 0.5) * S;
    doorway(g, inX, z0, S - 0.5, H, 'Entrée', '#2fbf6a');
    doorway(g, outX, z0 + N * S, S - 0.5, H, 'Sortie', '#e2475f');
    bakeByArea(all, 40);
    applyStyle(all);
    // La coupe de l'arrivée tourne au-dessus de la sortie.
    const prize = put(all, new THREE.OctahedronGeometry(0.42), glow('#ffd23a', 1.2, 2.8), [outX, H + 2.1, z0 + N * S]);
    applyStyle(prize);
    now = { N, S, x0, z0, plan, prize, start: { x: inX, z: z0 - 1.8 }, end: { x: outX, z: z0 + N * S + 0.4 } };
    ctx.points.labyrinthe = now.start;
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
  };
  build(null);

  // Le pupitre : au nord, à côté de l'entrée.
  const desk = { x: c.x - 5.5, z: c.z - SIZE / 2 - 0.9 };
  banner(ctx, desk.x - 4, desk.z, 'Le Labyrinthe', '#2fae5f', 0, 4.6);
  put(ctx.still, cyl(0.5, 0.6, 1.1, 12), wood(), [desk.x, 0.55, desk.z]);
  put(ctx.still, box(1.1, 0.08, 0.8), paint('#fff0d8'), [desk.x, 1.18, desk.z], [0.25, 0, 0]);
  ctx.solids.push({ x: desk.x, z: desk.z, r: 0.6 });
  const records = () => JSON.parse(localStorage.getItem('parc.dedales') || '{}');
  const choose = (guest) => ctx.open('menu', guest, {
    title: 'Le labyrinthe', text: 'Choisissez d’abord la longueur du parcours.',
    items: LENGTHS.map((l, i) => ({
      label: l.name, sub: records()[i] ? `Record : ${records()[i]} s` : `${l.cells} cases de côté`,
      run: () => ctx.open('menu', guest, {
        title: l.name, text: 'Choisissez maintenant un univers.',
        items: UNIVERSES.map((u, k) => ({ label: u.name, sub: u.sub, run: () => { size = i; universe = k; build(guest.walk); ctx.open('toast', guest, 'Le labyrinthe est prêt. L’entrée est sous l’enseigne verte.'); } })),
      }),
    })),
  });
  ctx.spots.push({ kind: 'use', x: desk.x, z: desk.z - 1.1, r: 1.3, label: 'Choisir le labyrinthe', verb: 'Choisir', use: choose, fete: true });

  const timers = new Map();
  ctx.updaters.push((dt, time) => {
    const { N, S, x0, z0, prize, end } = now;
    prize.rotation.y = time * 1.6;
    for (const { walk, guest } of ctx.walkers()) {
      const p = walk.pos, inside = p.x > x0 && p.x < x0 + N * S && p.z > z0 && p.z < z0 + N * S;
      // La caméra reste dans le couloir, derrière l'épaule.
      if (inside) walk.indoor = { dist: 3.6, by: 'labyrinthe' };
      else if (walk.indoor?.by === 'labyrinthe') walk.indoor = null;
      const t = timers.get(walk);
      if (inside && t === undefined) { timers.set(walk, 0); ctx.open('maze', guest, { start: true }); }
      else if (t >= 0) {
        timers.set(walk, t + dt);
        if (p.z > z0 + N * S - 0.2 && Math.abs(p.x - end.x) < S / 2) {
          const s = Math.round((t + dt) * 10) / 10, best = records();
          const record = !best[size] || s < best[size];
          if (record) (best[size] = s), localStorage.setItem('parc.dedales', JSON.stringify(best));
          ctx.open('maze', guest, { time: s, record });
          ctx.effects.confetti.burst(tmp.set(end.x, 2.4, end.z), 120, 5, 0.6);
          timers.set(walk, -1);
        }
      }
      if (!inside) timers.delete(walk);
    }
  });
}

// ---------- 54. Le palais des glaces ----------
export const PALACES = [
  { name: 'Facile', sub: 'Un petit dédale de verre', cols: 6, rows: 5, mirror: 3 },
  { name: 'Difficile', sub: 'Plus long, plus de reflets', cols: 8, rows: 7, mirror: 3 },
  { name: 'Expert', sub: 'Immense, presque tout en verre', cols: 10, rows: 9, mirror: 7 },
];

export function icePalace(ctx) {
  const c = PLUS.glaces, W = 20, D = 19, H = 2.8;
  const all = group(ctx.root);
  const glass = mat('#bfeaff', { rough: 0.02, metal: 0.6 });
  for (const m of [glass.toon, glass.real]) Object.assign(m, { transparent: true, opacity: 0.22, depthWrite: false });
  const silver = () => paint('#dfe8f8', { rough: 0.04, metal: 0.95 });
  let now = null, solids = [], level = 1, tries = 0;

  const build = (walk) => {
    tries++;
    const { cols, rows, mirror } = PALACES[level];
    const cw = W / cols, cd = D / rows, x0 = c.x - W / 2, z0 = c.z - D / 2, x1 = x0 + W, z1 = z0 + D;
    const plan = carve(cols, rows, 54 + level * 31 + tries * 101, 14);
    all.clear();
    const solid = group(all), panes = group(all);
    const floor = [paint('#2a2f52', { rough: 0.15, metal: 0.4 }), paint('#c9d4f0', { rough: 0.15, metal: 0.4 })];
    for (let i = 0; i < cols * 2; i++) for (let j = 0; j < rows * 2; j++) put(solid, box(cw / 2 - 0.02, 0.08, cd / 2 - 0.02, 0.01), floor[(i + j) % 2], [x0 + (i + 0.5) * (cw / 2), 0.05, z0 + (j + 0.5) * (cd / 2)]);
    const mirrors = [], next = [];
    let count = 0;
    // On entre côté fête (en bas) et l'on sort de l'autre côté : le plan est retourné.
    for (const w of walls(plan, cols, rows, x0, z0, cw, cd)) {
      const z = 2 * c.z - w.z, along = w.along, len = w.len;
      const isMirror = w.edge ? false : count++ % mirror === 1;
      const size = [along ? len : 0.08, H - 0.3, along ? 0.08 : len];
      if (isMirror) {
        put(solid, box(...size, 0.02), silver(), [w.x, H / 2, z]);
        mirrors.push({ along, x: w.x, z, half: len / 2 });
      } else {
        const m = put(panes, box(...size, 0.02), glass, [w.x, H / 2, z]);
        m.castShadow = false;
      }
      for (const y of [0.12, H - 0.08]) put(solid, box(along ? len : 0.14, 0.12, along ? 0.14 : len, 0.02), w.edge ? paint('#7c4fc0') : gold(), [w.x, y, z]);
      for (const s of [-len / 2, len / 2]) put(solid, cyl(0.08, 0.08, H, 8), chrome(), [w.x + (along ? s : 0), H / 2, z + (along ? 0 : s)]);
      // La caméra passe devant les miroirs ; les vitres se laissent traverser du regard.
      next.push({ x: w.x, z, hw: along ? len / 2 : 0.08, hd: along ? 0.08 : len / 2, ...(isMirror ? { tall: H } : {}) });
    }
    const inX = x0 + (plan.gate + 0.5) * cw, outX = x0 + (plan.out + 0.5) * cw;
    doorway(solid, inX, z1, cw - 0.3, H, 'Entrée', '#2fbf6a');
    doorway(solid, outX, z0, cw - 0.3, H, 'Sortie', '#e2475f');
    bakeByArea(solid, 40);
    applyStyle(all);
    // L'étoile à ramasser : au fond d'un cul-de-sac éloigné de la sortie.
    let far = 0;
    for (let i = 0; i < cols; i++) if (Math.abs(i - plan.out) > Math.abs(far - plan.out)) far = i;
    const star = group(all, x0 + (far + 0.5) * cw, 1.3, z0 + cd / 2);
    const shape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, d = i % 2 ? 0.18 : 0.42;
      return new THREE.Vector2(Math.cos(a) * d, Math.sin(a) * d);
    }));
    put(star, new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06), glow('#ffd23f', 1.3, 2.8), [0, 0, 0]);
    applyStyle(star);
    now = { x0, z0, x1, z1, mirrors, star, inX, outX, cw };
    ctx.points.glaces = { x: inX, z: z1 + 2 };
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
  };
  build(null);

  const desk = { x: c.x + 5.5, z: c.z + D / 2 + 2 };
  banner(ctx, c.x - 6, c.z + D / 2 + 3.4, 'Le Palais des Glaces', '#7c4fc0', 0, 6.4);
  put(ctx.still, cyl(0.5, 0.6, 1.1, 12), silver(), [desk.x, 0.55, desk.z]);
  put(ctx.still, ball(0.24), glow('#8fe0ff', 1.2, 2.8), [desk.x, 1.3, desk.z]);
  ctx.solids.push({ x: desk.x, z: desk.z, r: 0.6 });
  ctx.spots.push({
    kind: 'use', x: desk.x, z: desk.z + 1.3, r: 1.6, label: 'Choisir la difficulté du palais', verb: 'Choisir', fete: true,
    use: (guest) => ctx.open('menu', guest, {
      title: 'Le Palais des Glaces', text: 'Entrez sous l’enseigne verte, ressortez sous l’enseigne rouge. L’étoile cachée vaut un bonus.',
      items: PALACES.map((p, i) => ({ label: p.name, sub: p.sub, run: () => { level = i; build(guest.walk); ctx.open('toast', guest, 'Le palais est prêt. Entrez sous l’enseigne verte.'); } })),
    }),
  });

  // Les reflets : des doubles du promeneur, de l'autre côté du miroir.
  const doubles = [0, 1, 2].map(() => {
    const body = new Humanoid({ scale: 0.94, outline: 0.009 });
    const holder = group(ctx.moving);
    holder.add(body.group);
    holder.visible = false;
    return { body, holder, look: '' };
  });
  const copy = (from, to) => {
    for (let i = 0; i < from.children.length && i < to.children.length; i++) {
      const a = from.children[i], b = to.children[i];
      b.position.copy(a.position);
      b.quaternion.copy(a.quaternion);
      b.scale.copy(a.scale);
      if (a.children.length) copy(a, b);
    }
  };
  const timers = new Map();
  ctx.updaters.push((dt, time) => {
    const { x0, z0, x1, z1, mirrors, star, outX, cw } = now;
    const walkers = ctx.walkers();
    star.rotation.y = time * 1.6;
    star.position.y = 1.3 + Math.sin(time * 2.4) * 0.12;
    let who = null;
    for (const w of walkers) {
      const p = w.walk.pos, inside = p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
      if (inside) { w.walk.indoor = { dist: 4, by: 'glaces' }; who ??= w; }
      else if (w.walk.indoor?.by === 'glaces') w.walk.indoor = null;
      const t = timers.get(w.walk);
      // Le chronomètre part à l'entrée (côté fête) et s'arrête à la sortie.
      if (t === undefined) {
        if (inside && p.z > z1 - 3) { timers.set(w.walk, 0); ctx.open('toast', w.guest, 'Trouvez la sortie rouge, de l’autre côté. Le chronomètre tourne.'); }
      } else if (t >= 0) {
        timers.set(w.walk, t + dt);
        if (star.visible && Math.hypot(p.x - star.position.x, p.z - star.position.z) < 1) {
          star.visible = false;
          sound.star();
          w.walk.score += 400;
          ctx.open('toast', w.guest, 'L’étoile cachée ! Trouvez maintenant la sortie.');
        }
        if (p.z < z0 + 0.2 && Math.abs(p.x - outX) < cw / 2) {
          timers.set(w.walk, -1);
          sound.cheer();
          ctx.effects.confetti.burst(tmp.set(outX, 2.4, z0), 140, 5, 0.5, '#ffd23f', 3);
          ctx.open('reward', w.guest, { n: 15, text: `Sorti du palais en ${Math.round(t + dt)} secondes !` });
        }
      }
      if (!inside && (timers.get(w.walk) === -1 || Math.hypot(p.x - c.x, p.z - c.z) > 18)) timers.delete(w.walk), (star.visible = true);
    }
    if (!who) {
      for (const d of doubles) d.holder.visible = false;
      return;
    }
    const hero = who.walk.hero.rider, p = who.walk.pos;
    // Les trois miroirs les plus proches renvoient son image.
    const near = mirrors.map((m) => {
      const across = m.along ? p.z - m.z : p.x - m.x, along = m.along ? p.x - m.x : p.z - m.z;
      return { m, across, along, d: Math.abs(across) + Math.max(0, Math.abs(along) - m.half) * 2 };
    }).filter((o) => o.d < 4.5).sort((a, b) => a.d - b.d).slice(0, doubles.length);
    doubles.forEach((d, i) => {
      const n = near[i];
      d.holder.visible = Boolean(n);
      if (!n) return;
      const key = JSON.stringify(hero.look);
      if (d.look !== key) (d.look = key), d.body.restyle(hero.look), applyStyle(d.body.group);
      copy(hero.group, d.body.group);
      const facing = who.walk.facing;
      // Le reflet : une image retournée, de l'autre côté de la glace.
      d.holder.position.set(n.m.along ? p.x : 2 * n.m.x - p.x, p.y, n.m.along ? 2 * n.m.z - p.z : p.z);
      d.holder.scale.set(-1, 1, 1);
      d.holder.rotation.y = n.m.along ? Math.PI - facing : -facing;
      d.body.group.position.set(0, 0, 0);
      d.body.group.rotation.set(0, 0, 0);
    });
  });
}
