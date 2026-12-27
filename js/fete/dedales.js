// Les deux dédales que l'on parcourt à pied : le labyrinthe (cinq longueurs, cinq univers) et le
// palais des glaces (trois difficultés). On choisit à l'entrée ; le dédale se reconstruit.
import { THREE, applyStyle, rng, canvasTexture, mat, settings } from '../core.js';
import { FETE, PLUS } from '../layout.js';
import { bake, bakeByArea } from '../park/kit.js';
import { Visitor, everyone } from '../park/crowd.js';
import { paint, box, cyl, ball, cone, ring, put, group, board, glow, gold, white, dark, chrome, wood, stone, leaf, banner } from './outils.js';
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
    const map = canvasTexture(w, h, draw, [1, 1]);
    const pair = mat('#ffffff', { map, rough: 0.9 });
    // La même peinture en transparence, pour regarder à travers les murs.
    const ghost = mat('#ffffff', { map, rough: 0.9 });
    for (const m of [ghost.toon, ghost.real]) Object.assign(m, { transparent: true, opacity: 0.2, depthWrite: false });
    skins.set(key, { pair, ghost });
  }
  return skins.get(key);
}
// Les murs et le sol répètent leur dessin tous les trois mètres au lieu de l'étirer.
function tiled(sx, sy, sz, tile = 3) {
  const geo = new THREE.BoxGeometry(sx, sy, sz), uv = geo.attributes.uv;
  const faces = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  faces.forEach(([w, h], f) => {
    for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, (uv.getX(f * 4 + k) * w) / tile, (uv.getY(f * 4 + k) * h) / tile);
  });
  return geo;
}

const speckle = (g, w, h, seed, n, colors, size = 6) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    g.beginPath();
    g.ellipse(r() * w, r() * h, 1 + r() * size, 1 + r() * size * 0.6, r() * 3, 0, 7);
    g.fill();
  }
};
const fill = (g, w, h, color) => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
};
const crack = (g, w, h, seed, n, color, width) => {
  const r = rng(seed);
  g.strokeStyle = color;
  g.lineWidth = width;
  for (let i = 0; i < n; i++) {
    let x = r() * w, y = r() * h;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) g.lineTo((x += (r() - 0.5) * 60), (y += (r() - 0.5) * 60));
    g.stroke();
  }
};
const bricks = (base, joint, rows) => (g, w, h) => {
  fill(g, w, h, joint);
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
  fill(g, w, h, '#2f6e3a');
  speckle(g, w, h, 33, 900, ['#3f8a4a', '#2a5e33', '#54a052', '#367a42'], 7);
  speckle(g, w, h, 34, 26, ['#ff9ec4', '#fff7ef', '#ffd23a'], 4);
};
const gingerbread = (g, w, h) => {
  bricks('#b9763c', '#fff6e8', 4)(g, w, h);
  const r = rng(61), colors = ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffd23a', '#8b4fc4', '#ff8a2a'];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {
    const x = (i + 0.5 + (j % 2 ? 0.5 : 0)) * (w / 3), y = (j + 0.5) * (h / 4);
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    g.beginPath();
    g.arc(x % w, y, 11, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.beginPath();
    g.arc((x % w) - 3, y - 3, 3.5, 0, 7);
    g.fill();
  }
};
const panels = (g, w, h) => {
  fill(g, w, h, '#1d2240');
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = (i * w) / 2, y = (j * h) / 2;
    g.fillStyle = (i + j) % 2 ? '#4a5274' : '#56608a';
    g.fillRect(x + 4, y + 4, w / 2 - 8, h / 2 - 8);
    g.fillStyle = '#c9d2f0';
    for (const [dx, dy] of [[12, 12], [w / 2 - 16, 12], [12, h / 2 - 16], [w / 2 - 16, h / 2 - 16]]) g.fillRect(x + dx, y + dy, 5, 5);
  }
  g.fillStyle = '#3fe6ff';
  g.fillRect(0, h * 0.5 - 3, w, 6);
  g.fillStyle = '#ff4fd8';
  g.fillRect(w * 0.18, h * 0.2, w * 0.14, 5);
  g.fillRect(w * 0.66, h * 0.72, w * 0.2, 5);
};
const bamboo = (g, w, h) => {
  fill(g, w, h, '#3b4a1c');
  const r = rng(71);
  for (let i = 0; i < 9; i++) {
    const x = (i * w) / 9;
    g.fillStyle = ['#8fae3c', '#a9bd4a', '#7d9a30', '#b9a84a'][Math.floor(r() * 4)];
    g.fillRect(x + 2, 0, w / 9 - 4, h);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(x + 6, 0, 4, h);
    g.fillStyle = '#4d5c1e';
    for (let y = r() * 60; y < h; y += 70) g.fillRect(x + 1, y, w / 9 - 2, 5);
  }
  speckle(g, w, h, 72, 60, ['#2f7d38', '#46a04a', '#1f5c2a'], 12);
};
const basalt = (g, w, h) => {
  bricks('#2b2430', '#120d14', 5)(g, w, h);
  crack(g, w, h, 81, 9, '#ff6a1a', 4);
  crack(g, w, h, 81, 9, '#ffd27a', 1.4);
};
const castleWall = (g, w, h) => {
  bricks('#9a94a8', '#55506a', 5)(g, w, h);
  speckle(g, w, h, 91, 40, ['rgba(74,122,62,0.55)', 'rgba(52,96,50,0.5)'], 9);
};

// Les sols : un dessin propre à chaque univers, répété tous les quatre mètres.
const gravel = (g, w, h) => { fill(g, w, h, '#c9b48f'); speckle(g, w, h, 3, 700, ['#b39d76', '#dccaa6', '#a58f6a'], 4); speckle(g, w, h, 4, 40, ['#6fa04a', '#88b45a'], 7); };
const sandTiles = (g, w, h) => {
  fill(g, w, h, '#a98a52');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) % 2 ? '#dcbb7c' : '#d1ae6e';
    g.fillRect(i * (w / 4) + 2, j * (h / 4) + 2, w / 4 - 4, h / 4 - 4);
  }
  g.strokeStyle = 'rgba(122,92,48,0.55)';
  g.lineWidth = 3;
  for (const [x, y] of [[32, 32], [160, 96], [96, 224], [224, 160]]) {
    g.beginPath();
    g.arc(x, y, 14, 0, 7);
    g.moveTo(x - 18, y + 20);
    g.lineTo(x + 18, y + 20);
    g.moveTo(x, y - 14);
    g.lineTo(x, y + 14);
    g.stroke();
  }
};
const snow = (g, w, h) => { fill(g, w, h, '#eef6ff'); speckle(g, w, h, 5, 260, ['#ffffff', '#d8ecfb'], 8); crack(g, w, h, 6, 5, '#9fd0ee', 2); };
const deck = (g, w, h) => {
  fill(g, w, h, '#232846');
  g.strokeStyle = '#4a5478';
  g.lineWidth = 4;
  for (let v = 0; v <= w; v += w / 4) {
    g.beginPath();
    g.moveTo(v, 0); g.lineTo(v, h); g.moveTo(0, v); g.lineTo(w, v);
    g.stroke();
  }
  g.fillStyle = '#3fe6ff';
  for (const [x, y] of [[64, 64], [192, 192]]) g.fillRect(x - 6, y - 6, 12, 12);
};
const cookies = (g, w, h) => {
  const tones = ['#ffd9e8', '#d8f5e4', '#fff2c4', '#e4dcff'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = tones[(i + j * 3) % 4];
    g.fillRect(i * (w / 4), j * (h / 4), w / 4, h / 4);
  }
  speckle(g, w, h, 7, 160, ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffb52e', '#8b4fc4'], 4);
};
const earth = (g, w, h) => { fill(g, w, h, '#6b4a2c'); speckle(g, w, h, 8, 420, ['#5a3d22', '#7d5a36', '#4d351f'], 8); speckle(g, w, h, 9, 80, ['#4f8a34', '#6fa843', '#38702c'], 12); };
const cobbles = (g, w, h) => {
  fill(g, w, h, '#4f4b5c');
  const r = rng(10);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    g.fillStyle = ['#8f8a9e', '#7d788c', '#a29db0'][Math.floor(r() * 3)];
    g.beginPath();
    g.ellipse((i + 0.5 + (j % 2) * 0.5) * (w / 8), (j + 0.5) * (h / 8), w / 19 + r() * 2, h / 20 + r() * 2, r(), 0, 7);
    g.fill();
  }
};
const lava = (g, w, h) => { fill(g, w, h, '#2a2026'); speckle(g, w, h, 11, 300, ['#1a1318', '#3a2c34'], 9); crack(g, w, h, 12, 14, '#ff5a14', 6); crack(g, w, h, 12, 14, '#ffc45a', 2); };

const TINTS = ['#e2475f', '#3f7fd8', '#2fbf6a', '#8b4fc4', '#ffb52e'];
const tint = (r) => TINTS[Math.floor(r() * TINTS.length)];

export const UNIVERSES = [
  {
    id: 'jardin', name: 'Le jardin', sub: 'De hautes haies fleuries', floor: () => skin('sol-jardin', 256, 256, gravel), wall: () => skin('haie', 256, 256, hedge),
    crown(g, w, r) {
      for (let k = 0; k < 4; k++) put(g, ball(0.1, 7, 5), paint(['#ff7ab8', '#fff7ef', '#ffd23a', '#e2475f'][Math.floor(r() * 4)]), [(r() - 0.5) * (w - 0.3), 0.08, (r() - 0.5) * 0.3]);
    },
    post: (g, x, z, h) => { put(g, box(0.66, h + 0.2, 0.66, 0.08), stone(), [x, (h + 0.2) / 2, z]); put(g, ball(0.3), leaf(), [x, h + 0.45, z]); },
    prop(g, r) {
      if (r() < 0.5) {
        put(g, cyl(0.24, 0.17, 0.34, 12), paint('#c4643c', { rough: 0.9 }), [0, 0.17, 0]);
        put(g, ball(0.24, 10, 8), leaf(), [0, 0.45, 0]);
        for (let k = 0; k < 5; k++) put(g, ball(0.07, 7, 5), paint(tint(r)), [Math.cos(k * 1.3) * 0.18, 0.55 + r() * 0.12, Math.sin(k * 1.3) * 0.18]);
      } else {
        put(g, cyl(0.09, 0.11, 0.3, 10), paint('#fff3dd'), [0, 0.15, 0]);
        put(g, ball(0.25, 14, 10), paint('#e2475f', { rough: 0.4 }), [0, 0.32, 0], null, [1, 0.6, 1]);
        for (let k = 0; k < 5; k++) put(g, ball(0.045, 6, 5), white(), [Math.cos(k * 1.26) * 0.16, 0.42, Math.sin(k * 1.26) * 0.16]);
      }
    },
  },
  {
    id: 'temple', name: 'Le temple des sables', sub: 'Pierres, torches et mystère', floor: () => skin('sol-temple', 256, 256, sandTiles), wall: () => skin('temple', 256, 256, bricks('#c9a05e', '#8a6a38', 6)),
    crown(g, w, r) {
      put(g, box(w, 0.18, 0.66, 0.03), paint('#a8803f', { rough: 1 }), [0, 0.09, 0]);
      if (r() < 0.22) for (const s of [-0.34, 0.34]) {
        put(g, cyl(0.04, 0.03, 0.4, 6), wood(), [0, -0.5, s]);
        put(g, cone(0.11, 0.3, 8), glow('#ff9a2e', 1.4, 3.2), [0, -0.18, s]);
      }
    },
    post: (g, x, z, h) => { put(g, cyl(0.38, 0.46, h + 0.3, 8), paint('#b48c4a', { rough: 1 }), [x, (h + 0.3) / 2, z]); put(g, cone(0.5, 0.5, 4), gold(), [x, h + 0.55, z]); },
    prop(g, r) {
      if (r() < 0.55) {
        put(g, ball(0.24, 14, 10), paint('#b5542f', { rough: 0.7 }), [0, 0.3, 0], null, [1, 1.25, 1]);
        put(g, cyl(0.11, 0.09, 0.14, 12), paint('#b5542f', { rough: 0.7 }), [0, 0.65, 0]);
        put(g, cyl(0.245, 0.245, 0.05, 16), gold(), [0, 0.32, 0]);
      } else {
        put(g, box(0.34, 0.2, 0.34, 0.02), paint('#b48c4a', { rough: 1 }), [0, 0.1, 0]);
        put(g, cone(0.24, 0.55, 4), gold(), [0, 0.47, 0]);
      }
    },
  },
  {
    id: 'banquise', name: 'La banquise', sub: 'Blocs de glace et neige', floor: () => skin('sol-banquise', 256, 256, snow), wall: () => skin('banquise', 256, 256, bricks('#bfe6fa', '#eaf8ff', 4)),
    crown(g, w, r) {
      put(g, box(w, 0.22, 0.68, 0.1), white(), [0, 0.09, 0]);
      if (r() < 0.3) put(g, cone(0.2, 0.7, 7), white(), [(r() - 0.5) * (w - 0.6), 0.5, 0]);
    },
    post: (g, x, z, h) => { put(g, cyl(0.34, 0.44, h, 7), paint('#d6f2ff', { rough: 0.1, metal: 0.4 }), [x, h / 2, z]); put(g, cone(0.34, 0.8, 7), glow('#bfeaff', 0.8, 2.4), [x, h + 0.4, z]); },
    prop(g, r) {
      if (r() < 0.5) {
        // Un manchot.
        put(g, ball(0.2, 14, 10), dark(), [0, 0.32, 0], null, [1, 1.5, 1]);
        put(g, ball(0.16, 12, 9), white(), [0, 0.3, 0.07], null, [0.95, 1.45, 0.9]);
        put(g, ball(0.15, 12, 9), dark(), [0, 0.68, 0]);
        put(g, cone(0.05, 0.14, 8), paint('#ff9a2e'), [0, 0.67, 0.17], [Math.PI / 2, 0, 0]);
        for (const x of [-0.05, 0.05]) put(g, ball(0.022, 6, 5), white(), [x, 0.72, 0.13]);
      } else {
        put(g, ball(0.28, 14, 10), white(), [0, 0.22, 0]);
        put(g, ball(0.19, 12, 9), white(), [0, 0.58, 0]);
        put(g, cone(0.035, 0.18, 7), paint('#ff8a2a'), [0, 0.58, 0.24], [Math.PI / 2, 0, 0]);
      }
    },
  },
  {
    id: 'espace', name: 'La station spatiale', sub: 'Couloirs de métal et néons', floor: () => skin('sol-espace', 256, 256, deck), wall: () => skin('espace', 256, 256, panels),
    crown(g, w, r) {
      const color = r() < 0.5 ? '#3fe6ff' : '#ff4fd8';
      for (const s of [-0.29, 0.29]) put(g, box(w - 0.2, 0.07, 0.04), glow(color, 1.2, 2.8), [0, -0.35, s]);
      put(g, box(w, 0.14, 0.62, 0.03), dark(), [0, 0.07, 0]);
    },
    post: (g, x, z, h) => { put(g, cyl(0.34, 0.34, h + 0.2, 10), chrome(), [x, (h + 0.2) / 2, z]); put(g, ball(0.2), glow('#3fe6ff', 1.4, 3), [x, h + 0.35, z]); },
    prop(g, r) {
      if (r() < 0.5) {
        put(g, box(0.44, 0.4, 0.44, 0.05), chrome(), [0, 0.2, 0]);
        put(g, box(0.34, 0.05, 0.45, 0.01), glow('#3fe6ff', 1.2, 2.8), [0, 0.3, 0]);
        put(g, box(0.3, 0.26, 0.3, 0.05), dark(), [0, 0.53, 0]);
      } else {
        // Un petit robot.
        put(g, box(0.34, 0.36, 0.24, 0.07), white(), [0, 0.34, 0]);
        put(g, ball(0.17, 14, 10), chrome(), [0, 0.66, 0]);
        for (const x of [-0.06, 0.06]) put(g, ball(0.035, 8, 6), glow('#3fe6ff', 1.6, 3), [x, 0.68, 0.15]);
        for (const x of [-0.12, 0.12]) put(g, cyl(0.06, 0.06, 0.16, 8), dark(), [x, 0.08, 0]);
        put(g, cyl(0.012, 0.012, 0.18, 6), chrome(), [0, 0.89, 0]);
        put(g, ball(0.04, 8, 6), glow('#ff4fd8', 1.6, 3), [0, 0.99, 0]);
      }
    },
  },
  {
    id: 'bonbons', name: 'Le pays des bonbons', sub: 'Pain d’épices et sucreries', floor: () => skin('sol-bonbons', 256, 256, cookies), wall: () => skin('bonbons', 256, 256, gingerbread),
    crown(g, w, r) {
      // Un glaçage qui coule, semé de boules de gomme.
      put(g, cyl(0.3, 0.3, w, 10), paint('#fff7ef'), [0, 0.02, 0], [0, 0, Math.PI / 2]);
      for (let k = 0; k < 5; k++) put(g, ball(0.09, 8, 6), paint('#fff7ef'), [(r() - 0.5) * (w - 0.3), -0.17 - r() * 0.12, r() < 0.5 ? 0.25 : -0.25], null, [1, 1.7, 0.6]);
      for (let k = 0; k < 3; k++) put(g, ball(0.13, 9, 7), paint(tint(r), { rough: 0.25 }), [(r() - 0.5) * (w - 0.5), 0.34, 0]);
    },
    post: (g, x, z, h) => { put(g, cyl(0.34, 0.4, h + 0.2, 12), paint('#fff7ef'), [x, (h + 0.2) / 2, z]); for (let y = 0.4; y < h; y += 0.6) put(g, ring(0.38, 0.05, 20), paint('#e2475f'), [x, y, z]); put(g, ball(0.42), paint(['#2fbf6a', '#ffd23a', '#8b4fc4'][Math.abs(Math.round(x + z)) % 3], { rough: 0.2 }), [x, h + 0.55, z]); },
    prop(g, r) {
      const color = tint(r);
      if (r() < 0.55) {
        put(g, cyl(0.035, 0.035, 0.75, 6), white(), [0, 0.37, 0]);
        put(g, cyl(0.26, 0.26, 0.1, 20), paint(color, { rough: 0.2 }), [0, 0.95, 0], [Math.PI / 2, 0, 0]);
        put(g, cyl(0.13, 0.13, 0.11, 16), white(), [0, 0.95, 0], [Math.PI / 2, 0, 0]);
      } else {
        put(g, ball(0.27, 14, 10), paint(color, { rough: 0.2 }), [0, 0.18, 0], null, [1, 0.9, 1]);
        put(g, ball(0.15, 12, 9), paint(tint(r), { rough: 0.2 }), [0, 0.48, 0]);
      }
    },
  },
  {
    id: 'jungle', name: 'La jungle', sub: 'Bambous, lianes et grandes feuilles', floor: () => skin('sol-jungle', 256, 256, earth), wall: () => skin('jungle', 256, 256, bamboo),
    crown(g, w, r) {
      for (let k = 0; k < 6; k++) put(g, ball(0.34, 8, 6), paint(['#2f7d38', '#46a04a', '#1f6a30'][k % 3], { rough: 0.95 }), [(r() - 0.5) * (w - 0.2), 0.04 + r() * 0.12, (r() - 0.5) * 0.3], [0, r() * 3, 0], [1.1, 0.45, 0.8]);
      if (r() < 0.35) for (let k = 0; k < 5; k++) put(g, ball(0.08, 7, 5), leaf(), [(r() - 0.5) * 0.3, -0.2 - k * 0.24, 0.32]);
      if (r() < 0.3) put(g, ball(0.14, 10, 8), paint(r() < 0.5 ? '#ff5d97' : '#ffb52e'), [(r() - 0.5) * (w - 0.6), 0.3, 0]);
    },
    post: (g, x, z, h) => {
      // Un totem.
      const n = Math.max(2, Math.round(h / 0.9));
      for (let k = 0; k < n; k++) {
        const y = (k + 0.5) * (h / n);
        put(g, box(0.72, h / n - 0.06, 0.72, 0.1), paint(['#a0522d', '#c4763c', '#8a5a2a'][k % 3], { rough: 0.9 }), [x, y, z]);
        for (const s of [-0.15, 0.15]) for (const face of [-0.38, 0.38]) put(g, ball(0.07, 8, 6), white(), [x + s, y + 0.08, z + face]);
      }
      put(g, cone(0.55, 0.6, 6), paint('#e2475f'), [x, h + 0.3, z]);
    },
    prop(g, r) {
      if (r() < 0.6) {
        for (let k = 0; k < 7; k++) put(g, ball(0.3, 8, 6), paint(k % 2 ? '#3f9a44' : '#57b552', { rough: 0.9 }), [Math.cos(k * 0.9) * 0.14, 0.24, Math.sin(k * 0.9) * 0.14], [0, -k * 0.9, 0.6], [1, 0.16, 0.42]);
      } else {
        // Une grenouille.
        put(g, ball(0.22, 12, 9), paint('#4fc04a', { rough: 0.4 }), [0, 0.16, 0], null, [1.1, 0.75, 1]);
        for (const x of [-0.1, 0.1]) {
          put(g, ball(0.08, 10, 8), paint('#4fc04a', { rough: 0.4 }), [x, 0.34, 0.08]);
          put(g, ball(0.035, 8, 6), dark(), [x, 0.36, 0.15]);
        }
      }
    },
  },
  {
    id: 'chateau', name: 'Le château fort', sub: 'Remparts, bannières et flambeaux', floor: () => skin('sol-chateau', 256, 256, cobbles), wall: () => skin('chateau', 256, 256, castleWall),
    crown(g, w, r) {
      const n = Math.max(2, Math.round(w / 0.8));
      for (let k = 0; k < n; k++) put(g, box((w / n) * 0.55, 0.34, 0.6, 0.02), paint('#8f8aa0', { rough: 0.95 }), [-w / 2 + (k + 0.5) * (w / n), 0.17, 0]);
      if (r() < 0.25) {
        const color = r() < 0.5 ? '#e2475f' : '#3f7fd8';
        for (const s of [-0.29, 0.29]) {
          put(g, box(0.6, 0.9, 0.04, 0.01), paint(color), [0, -0.62, s]);
          put(g, ball(0.11, 8, 6), gold(), [0, -0.55, s * 1.08], null, [1, 1, 0.4]);
        }
      }
    },
    post: (g, x, z, h) => {
      put(g, cyl(0.5, 0.55, h + 0.5, 12), paint('#8f8aa0', { rough: 0.95 }), [x, (h + 0.5) / 2, z]);
      put(g, cone(0.66, 0.8, 12), paint('#3f5fb8'), [x, h + 0.9, z]);
      put(g, ball(0.09, 8, 6), gold(), [x, h + 1.35, z]);
    },
    prop(g, r) {
      if (r() < 0.5) {
        put(g, cyl(0.22, 0.22, 0.52, 14), wood(), [0, 0.26, 0]);
        for (const y of [0.1, 0.42]) put(g, ring(0.225, 0.022, 18), dark(), [0, y, 0]);
      } else {
        put(g, cyl(0.04, 0.05, 0.8, 6), dark(), [0, 0.4, 0]);
        put(g, cyl(0.16, 0.09, 0.12, 10), dark(), [0, 0.84, 0]);
        put(g, cone(0.13, 0.36, 8), glow('#ff9a2e', 1.4, 3.2), [0, 1.08, 0]);
      }
    },
  },
  {
    id: 'volcan', name: 'Le volcan', sub: 'Basalte noir et coulées de lave', floor: () => skin('sol-volcan', 256, 256, lava), wall: () => skin('volcan', 256, 256, basalt),
    crown(g, w, r) {
      for (let k = 0; k < 4; k++) put(g, ball(0.3, 6, 4), paint('#2b2430', { rough: 1 }), [(r() - 0.5) * (w - 0.3), 0.04, 0], [r(), r() * 3, r()], [1, 0.6 + r() * 0.6, 0.9]);
      if (r() < 0.4) put(g, cone(0.14, 0.55, 5), glow(r() < 0.5 ? '#ff6a1a' : '#ff2f55', 1.4, 3.2), [(r() - 0.5) * (w - 0.6), 0.34, 0], [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5]);
    },
    post: (g, x, z, h) => {
      put(g, cyl(0.26, 0.6, h + 0.3, 9), paint('#33272e', { rough: 1 }), [x, (h + 0.3) / 2, z]);
      put(g, ball(0.23, 10, 8), glow('#ff6a1a', 1.6, 3.4), [x, h + 0.34, z]);
    },
    prop(g, r) {
      if (r() < 0.55) {
        for (let k = 0; k < 4; k++) put(g, cone(0.09, 0.4 + r() * 0.3, 5), glow(k % 2 ? '#ff6a1a' : '#ffd23a', 1.2, 3), [Math.cos(k * 1.6) * 0.12, 0.26, Math.sin(k * 1.6) * 0.12], [Math.sin(k * 1.6) * 0.35, 0, -Math.cos(k * 1.6) * 0.35]);
      } else {
        for (let k = 0; k < 3; k++) put(g, ball(0.2 - k * 0.04, 6, 4), paint('#3a2c34', { rough: 1 }), [k * 0.05, 0.14 + k * 0.22, 0], [r(), r() * 3, r()]);
      }
    },
  },
];
export const LENGTHS = [
  { name: 'Très court', cells: 5 }, { name: 'Court', cells: 7 }, { name: 'Moyen', cells: 9 }, { name: 'Long', cells: 11 }, { name: 'Très long', cells: 13 },
];
export const HEIGHTS = [{ name: 'bas', h: 1.4 }, { name: 'moyens', h: 3 }, { name: 'hauts', h: 4.5 }, { name: 'très bas', h: 0.8 }, { name: 'géants', h: 8 }];
const BY_WALL = [3, 0, 1, 2, 4]; // du plus bas au plus haut

export function maze(ctx) {
  const c = FETE.labyrinthe, SIZE = 29;
  const all = group(ctx.root), keep = group(ctx.moving);
  let now = null, solids = [], size = 1, universe = 0, height = 1, tries = 0, seeThrough = 0, shell = null;
  // Des boucles pour semer le gardien ; « stale » : à refermer dès qu'il n'y a plus personne.
  let braided = false, stale = false;

  const build = (walk) => {
    const N = LENGTHS[size].cells, S = Math.min(3.4, SIZE / N), x0 = c.x - (N * S) / 2, z0 = c.z - (N * S) / 2;
    const look = UNIVERSES[universe], H = HEIGHTS[height].h;
    // Le tracé ne change que si l'on demande un autre parcours : on peut redécorer sans se perdre.
    const plan = carve(N, N, 20261 + size * 101 + tries * 7919);
    if (braided) {
      // On perce le fond des impasses : on peut alors tourner en rond autour du gardien.
      const pick = rng(5 + tries);
      for (let k = 0; k < N * N; k++) {
        if (plan.open[k].size > 1) continue;
        const i = k % N, j = Math.floor(k / N);
        const beyond = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !plan.open[k].has(b * N + a));
        if (!beyond.length) continue;
        const [a, b] = beyond[Math.floor(pick() * beyond.length)];
        plan.open[k].add(b * N + a);
        plan.open[b * N + a].add(k);
      }
    }
    all.clear();
    keep.clear();
    const g = group(all);
    const wide = N * S + 1;
    put(g, tiled(wide, 0.06, wide, 4), look.floor().pair, [c.x, 0.04, c.z]);
    const next = [];
    const r = rng(99 + tries);
    // Les murs à part : on peut les rendre transparents un instant.
    const inner = group(all);
    for (const w of walls(plan, N, N, x0, z0, S, S)) {
      const lx = w.along ? w.len + 0.5 : 0.5, lz = w.along ? 0.5 : w.len + 0.5;
      put(inner, tiled(lx, H, lz), look.wall().pair, [w.x, H / 2, w.z]);
      const top = group(g, w.x, H, w.z, w.along ? 0 : Math.PI / 2);
      look.crown(top, w.len, r);
      next.push({ x: w.x, z: w.z, hw: lx / 2, hd: lz / 2, h: H, tall: H });
    }
    for (const [px, pz] of [[x0, z0], [x0 + N * S, z0], [x0, z0 + N * S], [x0 + N * S, z0 + N * S]]) look.post(g, px, pz, H);
    const inX = x0 + (plan.gate + 0.5) * S, outX = x0 + (plan.out + 0.5) * S;
    // Des objets assortis dans les coins : au fond des impasses, et ici ou là.
    const pr = rng(7 + universe * 31 + tries);
    for (let k = 0; k < N * N; k++) {
      const i = k % N, j = Math.floor(k / N);
      if (k === plan.gate || (j === N - 1 && i === plan.out) || (plan.open[k].size > 1 && pr() > 0.16)) continue;
      const x = x0 + (i + 0.5) * S + (pr() < 0.5 ? -1 : 1) * (S / 2 - 0.62);
      const z = z0 + (j + 0.5) * S + (pr() < 0.5 ? -1 : 1) * (S / 2 - 0.62);
      const thing = group(g, x, 0, z, pr() * Math.PI * 2);
      look.prop(thing, pr);
      next.push({ x, z, r: 0.27, h: 0.8 });
    }
    doorway(g, inX, z0, S - 0.5, Math.max(2.4, H), 'Entrée', '#2fbf6a');
    doorway(g, outX, z0 + N * S, S - 0.5, Math.max(2.4, H), 'Sortie', '#e2475f');
    bakeByArea(g, 40);
    bake(inner);
    applyStyle(all);
    shell = inner;
    seeThrough = 0;
    // La coupe de l'arrivée tourne au-dessus de la sortie.
    const prize = put(all, new THREE.OctahedronGeometry(0.42), glow('#ffd23a', 1.2, 2.8), [outX, Math.max(2.4, H) + 2.1, z0 + N * S]);
    applyStyle(prize);
    now = { N, S, H, x0, z0, plan, prize, start: { x: inX, z: z0 - 1.8 }, end: { x: outX, z: z0 + N * S + 0.4 } };
    ctx.points.labyrinthe = now.start;
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
  };
  build(null);

  const ghost = (on) => {
    const look = UNIVERSES[universe].wall();
    shell.traverse((m) => {
      if (m.userData.pair !== (on ? look.pair : look.ghost)) return;
      m.userData.pair = on ? look.ghost : look.pair;
      m.castShadow = !on;
    });
    applyStyle(shell);
  };

  // « side » : à deux, chacun part d'un côté de l'entrée.
  const toStart = (walk, side = 0) => {
    walk.pos.set(now.start.x + side, 0, now.start.z);
    walk.vel.set(0, 0, 0);
    walk.facing = 0;
    walk.camYaw = Math.PI;
    walk.camPitch = 0.36;
  };
  const inside = (p, margin = 0) => p.x > now.x0 - margin && p.x < now.x0 + now.N * now.S + margin && p.z > now.z0 - margin && p.z < now.z0 + now.N * now.S + margin;
  const cellOf = (p) => {
    const { N, S, x0, z0 } = now;
    return THREE.MathUtils.clamp(Math.floor((p.z - z0) / S), 0, N - 1) * N + THREE.MathUtils.clamp(Math.floor((p.x - x0) / S), 0, N - 1);
  };
  const centre = (k) => ({ x: now.x0 + ((k % now.N) + 0.5) * now.S, z: now.z0 + (Math.floor(k / now.N) + 0.5) * now.S });
  // Les distances, en cases, depuis une case donnée.
  const distances = (from) => {
    const dist = new Array(now.N * now.N).fill(-1), queue = [from];
    dist[from] = 0;
    while (queue.length) {
      const k = queue.shift();
      for (const m of now.plan.open[k]) if (dist[m] < 0) (dist[m] = dist[k] + 1), queue.push(m);
    }
    return dist;
  };
  const escaped = (p) => p.z > now.z0 + now.N * now.S - 0.2 && Math.abs(p.x - now.end.x) < now.S / 2;

  // ---------- Les gestes ----------
  const flags = group(ctx.moving);
  const plant = (p) => {
    const flag = group(flags, p.walk.pos.x, 0, p.walk.pos.z, p.walk.facing);
    put(flag, cyl(0.03, 0.03, 1.5, 6), wood(), [0, 0.75, 0]);
    put(flag, box(0.55, 0.34, 0.03, 0.01), glow(p.n === 2 ? '#3f7fd8' : '#e2475f', 0.8, 2.2), [0.29, 1.3, 0]);
    put(flag, ball(0.07, 8, 6), gold(), [0, 1.53, 0]);
    applyStyle(flag);
    if (flags.children.length > 24) flags.remove(flags.children[0]);
    sound.click(2);
  };
  const gestes = {
    up: {
      label: 'Grand saut',
      run: (p) => {
        if (!p.walk.onGround) return;
        p.walk.vy = 17;
        p.walk.rooted = 1.4;
        sound.boing();
      },
    },
    down: {
      label: 'Voir à travers',
      run: (p) => {
        if (seeThrough <= 0) ghost(true);
        seeThrough = 3;
        sound.star();
        ctx.open('toast', p.guest, 'Les murs deviennent transparents trois secondes.');
      },
    },
  };

  // ---------- Les réglages ----------
  const remake = (p, text, shuffle) => {
    const was = inside(p.walk.pos);
    build(p.walk);
    if (shuffle && was) toStart(p.walk);
    ctx.open('toast', p.guest, text);
  };
  const settings = () => [
    { id: 'univers', title: 'Univers', names: UNIVERSES.map((u) => u.name), at: universe, set: (i, p) => ((universe = i), remake(p, UNIVERSES[i].sub + '.')) },
    { id: 'longueur', title: 'Parcours', names: LENGTHS.map((l) => l.name), at: size, set: (i, p) => ((size = i), tries++, flags.clear(), remake(p, `Un nouveau dédale de ${LENGTHS[i].cells} cases de côté.`, true)) },
    { id: 'murs', title: 'Murs', names: BY_WALL.map((k) => HEIGHTS[k].name), at: BY_WALL.indexOf(height), set: (i, p) => ((height = BY_WALL[i]), remake(p, `Des murs ${HEIGHTS[height].name} !`)) },
  ];

  // ---------- Les défis ----------
  const sideOf = (run) => (run.match ? (run.p.n === 1 ? -0.55 : 0.55) : 0);
  const begin = (run) => {
    if (stale && !braided) (stale = false), build(run.p.walk);
    flags.clear();
    toStart(run.p.walk, sideOf(run));
    run.clock = 0;
    run.size = size;
  };
  const clockText = (t) => `${t.toFixed(1).replace('.', ',')} s`;
  const defis = [
    {
      id: 'chrono', name: 'Contre la montre', kind: 'monde', verb: 'Saut', low: true,
      rule: 'Traversez le labyrinthe de l’entrée à la sortie rouge le plus vite possible.',
      result: (run) => `Temps : ${clockText(run.score)}`,
      start: begin,
      action(run) {
        gestes.up.run(run.p);
      },
      update(run, dt) {
        run.clock += dt;
        run.status('Trouvez la sortie rouge', clockText(run.clock));
        if (escaped(run.p.walk.pos)) {
          run.score = Math.round(run.clock * 10) / 10;
          ctx.effects.confetti.burst(tmp.set(now.end.x, 2.4, now.end.z), 120, 5, 0.6);
          run.end(true, 'Sorti !');
        }
      },
    },
    {
      id: 'cles', name: 'Les trois clés', kind: 'monde', verb: 'Saut', low: true,
      rule: 'Ramassez les trois clés d’or cachées dans les impasses, puis sortez.',
      result: (run) => `Temps : ${clockText(run.score)}`,
      start(run) {
        begin(run);
        const from = distances(now.plan.gate);
        const ends = from.map((d, k) => ({ k, d })).filter((c) => c.k !== now.plan.gate && now.plan.open[c.k].size === 1).sort((a, b) => b.d - a.d);
        const chosen = [];
        // Des clés éloignées les unes des autres.
        for (const e of ends) {
          if (chosen.length >= 3) break;
          const here = centre(e.k);
          if (chosen.every((k) => Math.hypot(centre(k).x - here.x, centre(k).z - here.z) > now.S * 2.4)) chosen.push(e.k);
        }
        for (const e of ends) if (chosen.length < 3 && !chosen.includes(e.k)) chosen.push(e.k);
        while (chosen.length < 3) chosen.push(Math.floor(Math.random() * now.N * now.N));
        const gilt = new THREE.MeshStandardMaterial({ color: '#ffd23a', emissive: '#ffb52e', emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.25 });
        for (const k of chosen) {
          const key = new THREE.Group(), at = centre(k);
          const bow = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 20), gilt);
          bow.position.y = 0.28;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8), gilt);
          const bit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.06), gilt);
          bit.position.set(0.1, -0.2, 0);
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7, 8), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.35, depthWrite: false }));
          beam.position.y = 3.6;
          key.add(bow, stem, bit, beam);
          key.position.set(at.x, 1, at.z);
          run.add(key);
        }
        run.score = 0;
        run.got = 0;
      },
      action(run) {
        gestes.up.run(run.p);
      },
      update(run, dt) {
        run.clock += dt;
        const p = run.p.walk.pos;
        for (const thing of [...run.things]) {
          thing.mesh.rotation.y += dt * 2.4;
          if (Math.hypot(thing.mesh.position.x - p.x, thing.mesh.position.z - p.z) > 0.9 || p.y > 1.2) continue;
          run.drop(thing);
          run.got++;
          sound.star();
        }
        run.status(run.got < 3 ? `Clés : ${run.got}/3` : 'Filez vers la sortie rouge', clockText(run.clock));
        if (run.got >= 3 && escaped(p)) {
          run.score = Math.round(run.clock * 10) / 10;
          ctx.effects.confetti.burst(tmp.set(now.end.x, 2.4, now.end.z), 120, 5, 0.6);
          run.end(true, 'Sorti avec les trois clés !');
        }
      },
    },
    {
      id: 'gardien', name: 'Le gardien', kind: 'monde', verb: 'Saut', low: true,
      rule: 'Le gardien vous poursuit. Contournez-le par les boucles et gagnez la sortie : attrapé trois fois, c’est perdu.',
      result: (run) => `Temps : ${clockText(run.score)}`,
      start(run) {
        // À deux, le second entre dans le même dédale.
        if (!run.shared.maze) (run.shared.maze = true), (braided = true), build(run.p.walk);
        begin(run);
        run.lives = 3;
        const guard = new Visitor(keep, { scale: 1.2, wear: { top: '#4a2f8a', pants: '#1d1838', cap: '#ffd23f' } });
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9), new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb52e', emissiveIntensity: 2 }));
        lamp.position.set(0, -0.62, 0.06);
        guard.arms[1].add(lamp);
        run.guard = guard;
        run.post = () => {
          // Il repart du côté de la sortie.
          run.cell = (now.N - 1) * now.N + now.plan.out;
          run.goal = run.cell;
          const at = centre(run.cell);
          guard.group.position.set(at.x, 0, at.z);
          run.wait = 3.5;
        };
        run.post();
      },
      action(run) {
        gestes.up.run(run.p);
      },
      update(run, dt) {
        run.clock += dt;
        const p = run.p.walk.pos, guard = run.guard, at = guard.group.position;
        if (run.wait > 0) run.wait -= dt;
        else {
          const mine = inside(p, 0.4) ? cellOf(p) : now.plan.gate;
          let goal = centre(run.goal);
          // Arrivé dans votre case, il vient à vous ; il sort même devant l'entrée.
          const porch = mine === now.plan.gate && Math.abs(p.x - now.start.x) < now.S / 2 - 0.3;
          if (run.cell === mine && run.goal === mine && (inside(p) || porch)) goal = { x: p.x, z: p.z };
          else if (Math.hypot(goal.x - at.x, goal.z - at.z) < 0.12) {
            run.cell = run.goal;
            const dist = distances(mine);
            for (const m of now.plan.open[run.cell]) if (dist[m] >= 0 && dist[m] < dist[run.goal]) run.goal = m;
            goal = centre(run.goal);
          }
          const dx = goal.x - at.x, dz = goal.z - at.z, d = Math.hypot(dx, dz);
          const speed = Math.min(3, 2 + run.clock * 0.015);
          if (d > 0.05) {
            const step = Math.min(d, speed * dt);
            at.x += (dx / d) * step;
            at.z += (dz / d) * step;
            guard.group.rotation.y = Math.atan2(dx, dz);
          }
        }
        const swing = run.wait > 0 ? 0 : Math.sin(run.clock * 8) * 0.55;
        guard.legs.forEach((leg, i) => leg.rotation.set(i ? swing : -swing, 0, 0));
        guard.arms.forEach((arm, i) => arm.rotation.set(i ? -0.9 : swing, 0, 0));
        if (run.wait <= 0 && Math.hypot(at.x - p.x, at.z - p.z) < 0.85 && p.y < 1.5) {
          run.lives--;
          run.flash();
          sound.boing();
          if (run.lives > 0) {
            toStart(run.p.walk, sideOf(run));
            run.post();
          }
        }
        run.status(run.wait > 0 ? 'Le gardien se prépare…' : 'Le gardien arrive !', clockText(run.clock));
        if (run.lives <= 0) run.end(false, 'Attrapé trois fois');
        else if (escaped(p)) {
          run.score = Math.round(run.clock * 10) / 10;
          ctx.effects.confetti.burst(tmp.set(now.end.x, 2.4, now.end.z), 120, 5, 0.6);
          run.end(true, 'Vous avez semé le gardien !');
        }
      },
      stop(run) {
        if (run.alone) (braided = false), (stale = true);
        keep.remove(run.guard.group);
        const at = everyone.indexOf(run.guard);
        if (at >= 0) everyone.splice(at, 1);
      },
    },
  ];

  const place = () => ({ id: 'labyrinthe', name: 'Le labyrinthe', settings: settings(), defis, gestes });
  ctx.zones.push((p) => {
    const at = p.walk.pos;
    if (p.walk.hero.id !== 'walk' || p.guest.riding || p.walk.stance) return null;
    if (Math.abs(at.x - c.x) > SIZE / 2 + 1.5 || at.z < c.z - SIZE / 2 - 3.5 || at.z > c.z + SIZE / 2 + 2.5) return null;
    return { place: place(), y: { label: 'Planter un fanion', run: () => plant(p) } };
  });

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
        items: UNIVERSES.map((u, k) => ({ label: u.name, sub: u.sub, run: () => { size = i; universe = k; tries++; flags.clear(); build(guest.walk); ctx.open('toast', guest, 'Le labyrinthe est prêt. L’entrée est sous l’enseigne verte.'); } })),
      }),
    })),
  });
  ctx.spots.push({ kind: 'use', x: desk.x, z: desk.z - 1.1, r: 1.3, label: 'Choisir le labyrinthe', verb: 'Choisir', use: choose, fete: true });

  const timers = new Map();
  ctx.updaters.push((dt, time) => {
    const { N, S, x0, z0, prize, end } = now;
    prize.rotation.y = time * 1.6;
    if (seeThrough > 0 && (seeThrough -= dt) <= 0) ghost(false);
    const walkers = ctx.walkers();
    if (stale && !braided && walkers.length && !walkers.some((w) => inside(w.walk.pos, 0.5))) {
      stale = false;
      build(walkers[0].walk);
      return;
    }
    for (const { walk, guest } of walkers) {
      const p = walk.pos, within = p.x > x0 && p.x < x0 + N * S && p.z > z0 && p.z < z0 + N * S;
      // La caméra reste dans le couloir ; pendant un grand saut, elle regarde par-dessus les murs.
      if (within && p.y > 1) walk.indoor = { dist: 9, pitch: 0.8, by: 'labyrinthe' };
      else if (within) walk.indoor = { dist: 3.6, squeeze: true, by: 'labyrinthe' };
      else if (walk.indoor?.by === 'labyrinthe') walk.indoor = null;
      const t = timers.get(walk);
      if (within && t === undefined) { timers.set(walk, 0); ctx.open('maze', guest, { start: true }); }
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
      if (!within) timers.delete(walk);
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
