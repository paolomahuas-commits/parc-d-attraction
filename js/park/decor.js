// Le décor au sol : mosaïques, parterres, bancs et réverbères, et les trois places des grandes roues
// (un village gourmand, un jardin fleuri et une aire de jeux).
import { dressCounter } from '../fete/vitrines.js';
import { THREE, mat, mesh, instanced, setInstance, rng, canvasTexture } from '../core.js';
import { WHEELS, PLAZA_RADIUS, LAGOON, WORLD_RADIUS, CYCLEWAY, inBeach, CHATEAU } from '../layout.js';
import { paint, glow, cloth, box, cyl, ball, cone, ring, put, group, beam, bake, board, lamps, swag, bakeByArea } from './kit.js';
import { Visitor } from './crowd.js';
import { canopy, tinted, foliage, bark } from '../arbres.js';

const WOOD = () => paint('#b9793f', { rough: 0.75 }), DARK = () => paint('#3a3352', { rough: 0.6, metal: 0.3 });
const WHITE = () => paint('#fbf6ee'), GOLD = () => paint('#ffc531', { rough: 0.3, metal: 0.6 }), STONE = () => paint('#d9d0c4', { rough: 0.9 });
const LEAF = () => paint('#3f8a3f', { rough: 1 });
const PETALS = ['#ff5f9e', '#ffd23f', '#ff7a45', '#b06cff', '#ffffff', '#ff4f5e', '#5ab0ff'];

// Une rosace de pavés peints, posée à plat.
export function mosaic(parent, x, z, radius, colors, petals = 12) {
  const map = canvasTexture(1024, 1024, (g, w) => {
    const c = w / 2;
    const disc = (r, color) => { g.fillStyle = color; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill(); };
    disc(c - 4, colors[0]);
    disc(c - 34, colors[1]);
    disc(c - 64, colors[0]);
    for (const [n, long, wide, color] of [[petals, c - 90, 62, colors[2]], [petals, c - 170, 46, colors[3]], [8, c - 290, 38, colors[1]]]) {
      g.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (n === 8 ? 0 : (long < c - 100 ? Math.PI / n : 0));
        g.beginPath();
        g.moveTo(c, c);
        g.lineTo(c + Math.cos(a - wide / 500) * long * 0.55, c + Math.sin(a - wide / 500) * long * 0.55);
        g.lineTo(c + Math.cos(a) * long, c + Math.sin(a) * long);
        g.lineTo(c + Math.cos(a + wide / 500) * long * 0.55, c + Math.sin(a + wide / 500) * long * 0.55);
        g.fill();
      }
    }
    disc(96, colors[0]);
    disc(64, colors[2]);
    // Des joints entre les pavés.
    g.strokeStyle = 'rgba(60,40,30,0.28)';
    g.lineWidth = 3;
    for (let r = 70; r < c - 10; r += 46) {
      g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke();
      const n = Math.round(r / 11);
      for (let i = 0; i < n; i++) {
        const a = ((i + (r % 92 ? 0.5 : 0)) / n) * Math.PI * 2;
        g.beginPath(); g.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r); g.lineTo(c + Math.cos(a) * (r + 46), c + Math.sin(a) * (r + 46)); g.stroke();
      }
    }
  });
  const pair = mat('#ffffff', { map, realColor: '#cfc6bc', rough: 0.85 });
  for (const m of [pair.toon, pair.real]) Object.assign(m, { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mesh(new THREE.CircleGeometry(radius, 72).rotateX(-Math.PI / 2), pair, { parent, pos: [x, 0.075, z], cast: false });
}

// Une marelle tracée à la craie.
function hopscotch(still, x, z, ry) {
  const g = group(still, x, 0, z, ry);
  const cells = [[0, 0], [0, 1], [0, 2], [-0.5, 3], [0.5, 3], [0, 4], [-0.5, 5], [0.5, 5], [0, 6]];
  cells.forEach(([u, v], i) => put(g, box(0.92, 0.012, 0.92, 0.004), paint(PETALS[i % PETALS.length], { rough: 1 }), [u, 0.062, v]));
}

export function buildDecor(parent, world, free, solids) {
  const root = group(parent);
  const still = group(root), moving = group(root);
  const updaters = [], bulbs = [], flowers = [], bushes = [], visitors = [], snacks = [];
  const rand = rng(1907);
  const block = (x, z, r, h) => solids.push({ x, z, r, ...(h ? { h } : {}) });
  // Comme dans la vie : on saute par-dessus, ou l'on atterrit dessus.
  const perch = (x, z, r, top) => solids.push({ x, z, r, top, step: top <= 0.45 ? 0.45 : 0.06 });

  // ---------- Les briques du décor ----------
  const benches = [];
  const bench = (x, z, ry) => {
    benches.push({ x, z, ry });
    const g = group(still, x, 0, z, ry);
    put(g, box(1.9, 0.11, 0.6), WOOD(), [0, 0.395, 0]);
    put(g, box(1.9, 0.46, 0.09), WOOD(), [0, 0.83, -0.3], [-0.12, 0, 0]);
    for (const s of [-0.8, 0.8]) put(g, box(0.1, 0.35, 0.55), DARK(), [s, 0.175, 0]);
    for (const o of [-0.65, 0, 0.65]) block(x + Math.cos(ry) * o, z - Math.sin(ry) * o, 0.42, 0.75);
  };
  const lamp = (x, z) => {
    put(still, cyl(0.07, 0.11, 3.4, 8), DARK(), [x, 1.7, z]);
    put(still, cyl(0.2, 0.14, 0.16, 10), GOLD(), [x, 3.42, z]);
    put(still, ball(0.26), glow('#ffe9a8', 0.3, 2.2), [x, 3.66, z]);
    put(still, cone(0.3, 0.22, 10), DARK(), [x, 3.96, z]);
    block(x, z, 0.24);
  };
  const planter = (x, z, size = 1, tone = Math.floor(rand() * PETALS.length)) => {
    put(still, cyl(0.55 * size, 0.42 * size, 0.55 * size, 12), paint('#c4673f', { rough: 0.85 }), [x, 0.28 * size, z]);
    put(still, ball(0.46 * size, 10, 7), LEAF(), [x, 0.62 * size, z], null, [1, 0.65, 1]);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, d = Math.sqrt(i / 11) * 0.42 * size;
      flowers.push([x + Math.cos(a) * d, 0.82 * size + rand() * 0.12 - d * 0.25, z + Math.sin(a) * d, 0.75 * size, tone]);
    }
    perch(x, z, 0.55 * size, 0.74 * size);
  };
  // Un parterre rond bordé de pierres.
  const bed = (x, z, r) => {
    put(still, cyl(r, r, 0.16, 24), paint('#6b4a32', { rough: 1 }), [x, 0.08, z]);
    put(still, ring(r, 0.12, 36), STONE(), [x, 0.16, z]);
    const inner = Math.floor(rand() * PETALS.length);
    const count = Math.round(r * r * 26);
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996, d = Math.sqrt((i + 0.5) / count) * (r - 0.2);
      const tone = d < r * 0.45 ? inner : (inner + 2 + (d > r * 0.75 ? 2 : 0)) % PETALS.length;
      flowers.push([x + Math.cos(a) * d, 0.3 + rand() * 0.14 + (r - d) * 0.12, z + Math.sin(a) * d, 0.8 + rand() * 0.5, tone]);
    }
    block(x, z, r, 0.55);
  };
  const bush = (x, z, s) => {
    bushes.push([x, z, s]);
    block(x, z, s * 0.8, s);
  };
  // Les arbres taillés : boules empilées, spirale ou cœur.
  const topiary = (x, z, kind) => {
    put(still, cyl(0.45, 0.36, 0.45, 10), STONE(), [x, 0.23, z]);
    put(still, cyl(0.07, 0.09, 1.2, 6), paint('#6b4a32'), [x, 0.9, z]);
    const lobes = kind === 0 ? [[0, 1.05, 0, 0.6], [0, 1.85, 0, 0.43], [0, 2.45, 0, 0.29]]
      : kind === 1 ? Array.from({ length: 7 }, (_, i) => [Math.cos(i * 1.7) * 0.13, 0.9 + i * 0.28, Math.sin(i * 1.7) * 0.13, 0.52 - i * 0.052])
      : [[-0.32, 2.05, 0, 0.46], [0.32, 2.05, 0, 0.46], [0, 1.62, 0, 0.5], [0, 1.18, 0, 0.26]];
    const leafy = canopy(lobes, 40 + kind, { density: 62, card: 0.34 });
    put(still, tinted(leafy.crown, '#4c9440'), bark(), [x, 0, z]);
    put(still, tinted(leafy.leaves, '#6ab04a'), foliage(), [x, 0, z]);
    block(x, z, 0.55);
  };
  const vendor = (x, z, ry) => visitors.push(new Visitor(moving, { scale: 1.12 }).stand(x, z, ry, 'vendor'));
  // Un chalet à comptoir, avec son auvent rayé et son enseigne.
  const sells = { Gaufres: ['gaufre', 'Commander une gaufre'], Glaces: ['glace', 'Composer une glace'], Limonade: ['limonade', 'Prendre une limonade'], Churros: ['churros', 'Prendre des churros'] };
  const chalet = (x, z, ry, name, color, goods) => {
    const g = group(still, x, 0, z, ry);
    if (sells[name]) snacks.push({ kind: 'snack', snack: sells[name][0], label: sells[name][1], x: x + Math.sin(ry) * 2.5, z: z + Math.cos(ry) * 2.5, r: 1.2 });
    if (name === 'Gaufres') waffleHouse(g);
    else if (name === 'Glaces') parlour(g);
    else booth(g, color, goods, sells[name]?.[0]);
    const sign = board(name, color, 2.9, 0.7);
    const high = name === 'Gaufres' || name === 'Glaces' ? 3.55 : 3.95;
    sign.position.set(x + Math.sin(ry) * (high < 3.9 ? 1.72 : 0), high, z + Math.cos(ry) * (high < 3.9 ? 1.72 : 0));
    sign.rotation.y = ry;
    root.add(sign);
    for (const p of swag([-1.7, 2.75, 1.45], [1.7, 2.75, 1.45], 9, 0.12)) {
      const w = new THREE.Vector3(...p).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      bulbs.push([w.x + x, w.y, w.z + z]);
    }
    vendor(x - Math.sin(ry) * 0.2, z - Math.cos(ry) * 0.2, ry);
    solids.push({ x, z, r: 1.95, tall: 4 });
  };

  // La gaufrerie : une maison de brique, des fers qui chauffent et une gaufre géante sur le toit.
  const waffleHouse = (g) => {
    const brick = paint('#b4573a', { rough: 0.95 }), mortar = paint('#d9b99a', { rough: 1 }), crust = paint('#d8933a', { rough: 0.7 }), deep = paint('#a8651f', { rough: 0.8 });
    put(g, box(3.5, 0.16, 2.7), WOOD(), [0, 0.08, 0]);
    put(g, box(3.2, 2.7, 0.14), paint('#fff0d8'), [0, 1.5, -1.15]);
    for (const s of [-1.55, 1.55]) {
      put(g, box(0.16, 2.7, 2.3), paint('#fff0d8'), [s, 1.5, 0]);
      put(g, box(0.24, 2.85, 0.24), WOOD(), [s, 1.55, 1.15]);
    }
    // Le comptoir de briques, en quinconce.
    put(g, box(3.3, 1.0, 0.42), mortar, [0, 0.6, 1.03]);
    for (let row = 0; row < 5; row++) for (let i = 0; i < 7; i++) {
      const bx = -1.42 + i * 0.47 + (row % 2) * 0.2;
      if (bx < 1.55) put(g, box(0.41, 0.16, 0.08, 0.02), brick, [bx, 0.21 + row * 0.195, 1.27]);
    }
    put(g, box(3.6, 0.1, 0.72), WOOD(), [0, 1.14, 1.1]);
    // Deux fers à gaufre et des piles toutes chaudes.
    for (const sx of [-1.05, 0.05]) {
      put(g, cyl(0.34, 0.36, 0.12, 20), DARK(), [sx, 1.26, 1.08]);
      put(g, box(0.4, 0.04, 0.4, 0.02), crust, [sx, 1.34, 1.08]);
      for (let k = -1; k <= 1; k++) { put(g, box(0.4, 0.012, 0.03), deep, [sx, 1.365, 1.08 + k * 0.1]); put(g, box(0.03, 0.012, 0.4), deep, [sx + k * 0.1, 1.365, 1.08]); }
      put(g, cyl(0.27, 0.27, 0.06, 20), DARK(), [sx, 1.52, 0.8], [-1.25, 0, 0]);
      put(g, box(0.07, 0.07, 0.2, 0.02), WOOD(), [sx, 1.8, 0.72], [-0.3, 0, 0]);
    }
    for (let i = 0; i < 4; i++) put(g, box(0.34, 0.07, 0.34, 0.015), i % 2 ? deep : crust, [0.72, 1.23 + i * 0.075, 1.1], [0, i * 0.2, 0]);
    for (const [jx, color] of [[1.16, '#5a2f16'], [1.42, '#c22e4a']]) {
      put(g, cyl(0.11, 0.11, 0.26, 12), paint(color, { rough: 0.15 }), [jx, 1.32, 1.1]);
      put(g, cyl(0.12, 0.12, 0.05, 12), WHITE(), [jx, 1.47, 1.1]);
    }
    // L'auvent festonné.
    for (let i = 0; i < 9; i++) {
      const c = i % 2 ? WHITE() : paint('#c97a2c'), ax = -1.6 + i * 0.4;
      put(g, box(0.4, 0.06, 0.8), c, [ax, 2.74, 1.5], [0.42, 0, 0]);
      put(g, ball(0.2, 10, 6), c, [ax, 2.56, 1.87], null, [1, 0.62, 0.3]);
    }
    // Le toit, et sa gaufre géante.
    for (const s of [-1, 1]) put(g, box(3.9, 0.14, 1.7), paint('#8a4a2a', { rough: 0.9 }), [0, 3.14, s * 0.7], [s * 0.5, 0, 0]);
    put(g, box(1.7, 1.7, 0.24, 0.14), crust, [0, 4.5, 0]);
    for (let k = -2; k <= 2; k++) { put(g, box(1.56, 0.09, 0.3), deep, [0, 4.5 + k * 0.32, 0]); put(g, box(0.09, 1.56, 0.3), deep, [k * 0.32, 4.5, 0]); }
    put(g, ball(0.34, 14, 10), WHITE(), [0.05, 5.45, 0], null, [1.3, 0.8, 0.8]);
    put(g, ball(0.16, 12, 10), paint('#d81f3c', { rough: 0.3 }), [0.1, 5.78, 0]);
  };

  // Le glacier : une vitrine pleine de bacs, un dôme à côtes et un cornet en enseigne.
  const parlour = (g) => {
    const mint = paint('#a8e6d8', { rough: 0.6 }), rose = paint('#ff9ec4', { rough: 0.6 }), steel = paint('#cfd6e4', { rough: 0.25, metal: 0.7 });
    put(g, box(3.5, 0.16, 2.7), paint('#f2e9ff'), [0, 0.08, 0]);
    put(g, box(3.2, 2.7, 0.14), mint, [0, 1.5, -1.15]);
    for (const s of [-1.55, 1.55]) {
      put(g, box(0.14, 2.7, 2.3), mint, [s, 1.5, 0]);
      put(g, cyl(0.1, 0.1, 2.8, 12), WHITE(), [s, 1.55, 1.18]);
      for (let k = 0; k < 7; k++) put(g, ring(0.105, 0.028, 14), rose, [s, 0.45 + k * 0.38, 1.18]);
    }
    put(g, box(3.3, 0.86, 0.5), rose, [0, 0.55, 1.02]);
    for (let i = 0; i < 6; i++) put(g, ball(0.19, 12, 8), i % 2 ? WHITE() : mint, [-1.35 + i * 0.54, 0.62, 1.27], null, [1, 1, 0.3]);
    // Les bacs, avec leurs boules.
    put(g, box(3.3, 0.14, 0.66), steel, [0, 1.07, 1.1]);
    ['#ffe9a8', '#ff8fb0', '#a8d878', '#7a4a2a', '#7a6ad0', '#ffb36a'].forEach((color, i) => {
      const bx = -1.35 + i * 0.54;
      put(g, box(0.46, 0.1, 0.48, 0.02), steel, [bx, 1.17, 1.1]);
      for (const [dx, dz, r] of [[-0.09, 0.06, 0.13], [0.09, 0.03, 0.12], [0, -0.1, 0.13]]) put(g, ball(r, 12, 9), paint(color, { rough: 0.75 }), [bx + dx, 1.22, 1.1 + dz], null, [1, 0.75, 1]);
    });
    put(g, box(3.34, 0.05, 0.05), steel, [0, 1.5, 1.45]);
    // Le dôme à côtes et le grand cornet.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      put(g, new THREE.SphereGeometry(2.0, 5, 8, a, Math.PI / 6 + 0.02, 0, Math.PI / 2), i % 2 ? rose : WHITE(), [0, 2.86, 0], null, [1, 0.52, 0.86]);
    }
    put(g, cone(0.42, 1.25, 16), paint('#d9a15a', { rough: 0.85 }), [0, 4.45, 0], [Math.PI, 0, 0]);
    put(g, ball(0.48, 16, 12), rose, [0, 5.15, 0]);
    put(g, ball(0.36, 16, 12), paint('#fff1b8'), [0, 5.68, 0]);
    put(g, ball(0.13, 10, 8), paint('#d81f3c', { rough: 0.3 }), [0, 6.08, 0]);
  };

  // Les autres chalets à comptoir, avec leur auvent rayé.
  const booth = (g, color, goods, kind) => {
    put(g, box(3.4, 0.16, 2.6), WOOD(), [0, 0.08, 0]);
    put(g, box(3.2, 2.7, 0.14), paint('#fbf1e2'), [0, 1.5, -1.15]);
    for (const s of [-1.55, 1.55]) {
      put(g, box(0.14, 2.7, 2.3), paint('#fbf1e2'), [s, 1.5, 0]);
      put(g, box(0.16, 2.8, 0.16), WOOD(), [s, 1.5, 1.15]);
    }
    put(g, box(3.3, 1.0, 0.45), paint(color), [0, 0.6, 1.05]);
    put(g, box(3.5, 0.09, 0.65), WOOD(), [0, 1.14, 1.1]);
    for (const s of [-1, 1]) put(g, box(3.8, 0.12, 1.75), paint(color), [0, 3.15, s * 0.72], [s * 0.45, 0, 0]);
    for (let i = 0; i < 8; i++) put(g, box(0.42, 0.06, 1.0), i % 2 ? WHITE() : paint(color), [-1.47 + i * 0.42, 2.62, 1.68], [0.4, 0, 0]);
    if (kind) dressCounter(g, kind, color, { w: 3.25, y: 1.185, z: 1.08, front: 1.275, wall: -1.07, crown: [0, 4.5, 0], side: 1, slateAt: 0.5 });
    else for (let i = 0; i < 5; i++) goods(g, -1.1 + i * 0.55, i);
  };

  // ---------- La place centrale et les carrefours ----------
  mosaic(root, 0, 0, 7.6, ['#c98a5a', '#f1dfc0', '#d9596f', '#3f8fb0'], 16);
  hopscotch(still, -5.5, 15, 0.3);
  hopscotch(still, 6, -9, -2.6);
  // Des empreintes dorées qui mènent à la fête.
  for (let i = 0; i < 9; i++) put(still, box(0.34, 0.012, 0.56, 0.12), paint('#ffc531', { rough: 0.6 }), [i % 2 ? 0.35 : -0.35, 0.082, -8.6 - i * 1.0], [0, i % 2 ? -0.12 : 0.12, 0]);

  // ---------- Le long des allées : réverbères, bancs, jardinières ----------
  // Rien devant le portail du château ni sur son allée.
  const gateway = (x, z) => Math.hypot(x - CHATEAU.x, z - CHATEAU.z) < 8 || (Math.abs(x - CHATEAU.x) < 3.4 && z > CHATEAU.z - 12.5 && z < CHATEAU.z);
  world.routes.forEach((route, n) => {
    const curve = new THREE.CatmullRomCurve3(route.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const length = curve.getLength(), count = Math.floor(length / 5.2);
    for (let i = 1; i <= count; i++) {
      const k = i / (count + 1), p = curve.getPointAt(k), t = curve.getTangentAt(k);
      const side = (i + n) % 2 ? 1 : -1, x = p.x - t.z * side * 3.1, z = p.z + t.x * side * 3.1;
      if (!free(x, z, 0.9) || Math.hypot(x, z) < PLAZA_RADIUS + 1 || gateway(x, z)) continue;
      const what = (i + n * 2) % 4;
      // Jamais un réverbère au milieu d'une autre allée, là où deux chemins se rejoignent.
      if ((what === 0 || what === 2) && world.pathSamples.some((q) => Math.hypot(x - q.x, z - q.z) < 2.75)) continue;
      if (what === 0 || what === 2) lamp(x, z);
      else if (what === 1) bench(x, z, Math.atan2(t.z * side, -t.x * side));
      else planter(x, z);
    }
  });

  // ---------- Les pelouses : parterres, buissons, arbres taillés ----------
  let placed = 0;
  for (let tries = 0; placed < 120 && tries < 2500; tries++) {
    const a = rand() * Math.PI * 2, d = PLAZA_RADIUS + 4 + Math.sqrt(rand()) * 68;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const what = placed % 6;
    const r = what === 0 ? 1.3 + rand() * 0.9 : 0.9;
    if (!free(x, z, r + 0.4) || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + 4) continue;
    if (gateway(x, z)) { placed++; continue; }
    if (what === 0) bed(x, z, r);
    else if (what === 1) topiary(x, z, placed % 3);
    else bush(x, z, 0.6 + rand() * 0.55);
    placed++;
  }
  // ---------- Les nouveaux quartiers, jusqu'au fond du parc ----------
  let far = 0;
  for (let tries = 0; far < 190 && tries < 6000; tries++) {
    const a = rand() * Math.PI * 2, d = 78 + Math.sqrt(rand()) * 100;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x, z) > WORLD_RADIUS - 3) continue;
    const what = far % 7;
    const r = what === 0 ? 1.3 + rand() * 0.9 : 0.9;
    if (!free(x, z, r + 0.4) || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + 4 || world.pathSamples.some((p) => Math.hypot(x - p.x, z - p.z) < r + 2.6)) continue;
    if (what === 0) bed(x, z, r);
    else if (what === 1) topiary(x, z, far % 3);
    else if (what === 6 && far % 2) lamp(x, z);
    else bush(x, z, 0.6 + rand() * 0.6);
    far++;
  }
  // Des bancs le long de la piste cyclable, tournés vers elle.
  {
    const curve = new THREE.CatmullRomCurve3(CYCLEWAY.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
    const length = curve.getLength();
    for (let at = 12, n = 0; at < length; at += 31, n++) {
      const p = curve.getPointAt(at / length), t = curve.getTangentAt(at / length);
      const side = n % 2 ? 1 : -1, x = p.x - t.z * side * 4.4, z = p.z + t.x * side * 4.4;
      if (free(x, z, 1) && !world.pathSamples.some((q) => Math.hypot(x - q.x, z - q.z) < 3)) bench(x, z, Math.atan2(t.z * side, -t.x * side));
    }
  }

  // Une promenade au bord du lagon : barrière blanche, bancs et réverbères.
  for (let a = Math.PI - 0.95; a <= Math.PI + 0.95; a += 0.038) {
    const x = LAGOON.x + Math.cos(a) * (LAGOON.r + 3.6), z = LAGOON.z + Math.sin(a) * (LAGOON.r + 3.6);
    const nx = LAGOON.x + Math.cos(a + 0.038) * (LAGOON.r + 3.6), nz = LAGOON.z + Math.sin(a + 0.038) * (LAGOON.r + 3.6);
    if (inBeach(a - 0.02) || inBeach(a + 0.06)) continue; // la barrière s'ouvre sur la plage
    // Quatre passages pour descendre se baigner.
    if ([-0.66, -0.33, 0, 0.74].some((gap) => Math.abs(a + 0.019 - Math.PI - gap) < 0.06)) continue;
    put(still, box(0.14, 0.9, 0.14), WHITE(), [x, 0.45, z]);
    put(still, ball(0.1), GOLD(), [x, 0.96, z]);
    for (const y of [0.42, 0.78]) beam(still, [x, y, z], [nx, y, nz], 0.04, WHITE(), 5);
    block(x, z, 0.2, 0.95);
    block((x + nx) / 2, (z + nz) / 2, 0.8, 0.95);
  }
  for (const a of [-0.62, -0.2, 0.22, 0.64]) {
    const at = (d, o) => [LAGOON.x - Math.cos(a + o) * d, LAGOON.z - Math.sin(a + o) * d];
    const [bx, bz] = at(LAGOON.r + 5.4, 0);
    if (free(bx, bz, 1)) bench(bx, bz, Math.atan2(LAGOON.x - bx, LAGOON.z - bz));
    const [lx, lz] = at(LAGOON.r + 5, 0.07);
    if (free(lx, lz, 0.4)) lamp(lx, lz);
  }

  // ---------- Les places des grandes roues ----------
  const [big, garden, play] = WHEELS;
  // Une place pavée : un disque, deux anneaux de couleur et l'estrade sous la roue.
  const square = (spec, floor, rim, stones) => {
    put(still, cyl(spec.deck, spec.deck, 0.06, 56), paint(floor, { rough: 0.95 }), [spec.x, 0.03, spec.z]);
    mosaic(root, spec.x, spec.z, spec.deck - 0.7, stones, 14);
    put(still, ring(spec.deck - 0.4, 0.14, 72), paint(rim), [spec.x, 0.07, spec.z]);
    put(still, ring(spec.deck * 0.7, 0.09, 72), paint(rim), [spec.x, 0.066, spec.z]);
    const face = Math.atan2(-spec.x, -spec.z), k = spec.R / 19;
    const deck = group(still, spec.x, 0, spec.z, face);
    put(deck, box(4.6 + 3 * k, 0.5, 4.2 + 1.4 * k), WOOD(), [0, 0.25, 0]);
    for (let i = 0; i < 3; i++) put(deck, box(2.4, 0.16, 0.4), WOOD(), [0, 0.42 - i * 0.14, 2.3 + 0.7 * k + i * 0.36]);
    // Le guichet des billets et la file, à côté du cercle d'embarquement.
    const at = (u, v) => [spec.x + Math.sin(face) * v + Math.cos(face) * u, spec.z + Math.cos(face) * v - Math.sin(face) * u];
    const reach = spec.R * 0.42 + 1.8;
    const [tx, tz] = at(4.8, reach + 2.2);
    const booth = group(still, tx, 0, tz, face - 0.5);
    put(booth, box(1.8, 2.3, 1.5), paint(rim), [0, 1.15, 0]);
    put(booth, box(1.1, 0.8, 0.1), glow('#fff1c0', 0.25, 1.6), [0, 1.55, 0.76]);
    put(booth, box(1.4, 0.08, 0.35), WOOD(), [0, 1.1, 0.86]);
    put(booth, cone(1.55, 1.0, 4), WHITE(), [0, 2.8, 0], [0, Math.PI / 4, 0]);
    put(booth, ball(0.16), GOLD(), [0, 3.4, 0]);
    const sign = board('Billets', rim, 1.6, 0.5);
    sign.position.set(tx + Math.sin(face - 0.5) * 0.8, 2.2, tz + Math.cos(face - 0.5) * 0.8);
    sign.rotation.y = face - 0.5;
    root.add(sign);
    solids.push({ x: tx, z: tz, r: 1.3, tall: 3.4 });
    for (const u of [-2.3, 2.3]) {
      let last = null;
      for (let v = reach + 0.6; v <= reach + 3.2; v += 1.3) {
        const [x, z] = at(u, v);
        put(still, cyl(0.06, 0.09, 1.0, 8), GOLD(), [x, 0.5, z]);
        put(still, ball(0.1), GOLD(), [x, 1.04, z]);
        if (last) beam(still, [last[0], 0.95, last[1]], [x, 0.95, z], 0.035, paint('#c0245a'), 5);
        block(x, z, 0.18, 1.05);
        last = [x, z];
      }
    }
    return { face, at };
  };
  // Autour de la place : un point à l'angle « a » (0 = derrière la roue) et à la distance « d ».
  const around = (spec, face, a, d) => [spec.x + Math.sin(face + Math.PI + a) * d, spec.z + Math.cos(face + Math.PI + a) * d];
  const look = (spec, x, z) => Math.atan2(spec.x - x, spec.z - z);
  // Des mâts et leurs guirlandes, tout autour.
  const garland = (spec, face, from, to, n) => {
    let last = null;
    for (let i = 0; i <= n; i++) {
      const [x, z] = around(spec, face, from + ((to - from) * i) / n, spec.deck - 0.5);
      put(still, cyl(0.08, 0.12, 4.6, 8), DARK(), [x, 2.3, z]);
      put(still, ball(0.18), GOLD(), [x, 4.7, z]);
      block(x, z, 0.24);
      if (last) for (const p of swag([last[0], 4.5, last[1]], [x, 4.5, z], 14, 0.7)) bulbs.push(p);
      last = [x, z];
    }
  };

  // Le village gourmand de la grande roue.
  {
    const { face } = square(big, '#c9a27a', '#d9596f', ['#c39a72', '#e3c9a6', '#d39284', '#d8b48c']);
    const treats = (colors, shape) => (g, x, i) => put(g, shape(), paint(colors[i % colors.length]), [x, 1.36, 1.05]);
    const shops = [
      [-1.15, 'Gaufres', '#c97a2c', treats(['#e8b45a', '#d99a3f'], () => box(0.32, 0.1, 0.32))],
      [-0.68, 'Glaces', '#3f9bd8', treats(['#ffb0d8', '#a8e6c0', '#fff1b8'], () => ball(0.16, 10, 8))],
      [-0.21, 'Limonade', '#3f9a57', treats(['#ffd23f', '#ff7a45', '#8fd14f'], () => cyl(0.11, 0.09, 0.34, 10))],
      [0.26, 'Churros', '#b8502e', treats(['#c98a3f'], () => cyl(0.05, 0.05, 0.42, 6))],
      [0.73, 'Peluches', '#7c5cd6', treats(['#ff7ab8', '#ffd23f', '#12d0bc', '#4aa8ff'], () => ball(0.2, 10, 8))],
      [1.2, 'Souvenirs', '#e2475f', treats(['#4aa8ff', '#ffc531', '#ff4f8b'], () => cone(0.16, 0.32, 10))],
    ];
    for (const [a, name, color, goods] of shops) {
      const [x, z] = around(big, face, a, 14);
      chalet(x, z, look(big, x, z), name, color, goods);
    }
    for (const a of [-1.75, 1.75]) {
      for (const [da, d] of [[0, 13.6], [0.24, 14.4], [-0.22, 12]]) {
        const [x, z] = around(big, face, a + da, d);
        put(still, cyl(0.62, 0.62, 0.07, 18), WHITE(), [x, 0.8, z]);
        put(still, cyl(0.06, 0.08, 0.8, 8), DARK(), [x, 0.4, z]);
        put(still, cyl(0.03, 0.03, 1.5, 6), DARK(), [x, 1.5, z]);
        put(still, cone(1.05, 0.55, 14), cloth(PETALS[Math.floor(rand() * 4)], '#fff7ef', 14), [x, 2.42, z]);
        for (const s of [-1, 1]) put(still, cyl(0.24, 0.24, 0.5, 10), WOOD(), [x + s * 0.95, 0.25, z]);
        block(x, z, 1.1, 0.9);
      }
    }
    // Un cornet géant, pour annoncer les glaces.
    const [ix, iz] = around(big, face, 2.4, 14);
    put(still, cone(1.1, 3.4, 18), paint('#d9a15a', { rough: 0.8 }), [ix, 1.7, iz], [Math.PI, 0, 0]);
    for (const [y, r, color] of [[3.8, 1.25, '#ff8fc0'], [5.1, 0.98, '#a8e6c0'], [6.1, 0.72, '#fff1b8']]) put(still, ball(r, 18, 14), paint(color), [ix, y, iz]);
    put(still, ball(0.3), paint('#e2303f', { rough: 0.2 }), [ix, 6.95, iz]);
    block(ix, iz, 1.2);
    garland(big, face, -2.3, 2.3, 9);
    for (const a of [-2.5, -1.4, 1.4, 2.6]) { const [x, z] = around(big, face, a, 16); planter(x, z, 1.2); }
  }

  // Le jardin fleuri de la roue des fleurs.
  {
    const { face } = square(garden, '#cbb493', '#7c5cd6', ['#bfa888', '#e6d8c0', '#b29fd0', '#9fbf8a']);
    // Un kiosque à musique, avec son accordéoniste.
    const [kx, kz] = around(garden, face, 0, 9);
    put(still, cyl(2.1, 2.3, 0.45, 8), STONE(), [kx, 0.23, kz]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      put(still, cyl(0.07, 0.07, 2.5, 8), WHITE(), [kx + Math.cos(a) * 1.9, 1.7, kz + Math.sin(a) * 1.9]);
    }
    put(still, cone(2.6, 1.3, 8), paint('#7c5cd6'), [kx, 3.6, kz]);
    put(still, ball(0.2), GOLD(), [kx, 4.4, kz]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8, b = a + Math.PI / 4;
      for (const p of swag([kx + Math.cos(a) * 1.95, 2.9, kz + Math.sin(a) * 1.95], [kx + Math.cos(b) * 1.95, 2.9, kz + Math.sin(b) * 1.95], 6, 0.25)) bulbs.push(p);
    }
    const turn = look(garden, kx, kz);
    new Visitor(still, { scale: 1.12 }).stand(kx, kz, turn, 'watch').group.position.set(kx, 0.45, kz);
    const squeeze = group(still, kx, 0.45, kz, turn);
    for (let i = 0; i < 7; i++) put(squeeze, box(0.035, 0.36, 0.2), paint(i % 2 ? '#fbf6ee' : '#2e2a45'), [-0.12 + i * 0.04, 1.22, 0.3]);
    for (const s of [-1, 1]) put(squeeze, box(0.1, 0.42, 0.24), paint('#c0245a', { rough: 0.3 }), [s * 0.2, 1.22, 0.3]);
    solids.push({ x: kx, z: kz, r: 2.35, tall: 4.6 });
    for (const a of [-2.2, -1.5, -0.85, 0.85, 1.5, 2.2]) {
      // Une arche fleurie.
      const [x, z] = around(garden, face, a, 10.4);
      const ry = look(garden, x, z), arch = group(still, x, 0, z, ry);
      for (let i = 0; i <= 14; i++) {
        const t = (i / 14) * Math.PI, px = Math.cos(t) * 1.3, py = 1.6 + Math.sin(t) * 1.3;
        put(arch, ball(0.3, 8, 6), LEAF(), [px, py, 0]);
        const w = new THREE.Vector3(px, py, 0.26).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        flowers.push([x + w.x, w.y, z + w.z, 1.3, i % PETALS.length]);
      }
      for (const s of [-1.3, 1.3]) {
        for (let y = 0.3; y < 1.6; y += 0.42) put(arch, ball(0.3, 8, 6), LEAF(), [s, y, 0]);
        block(x + Math.cos(ry) * s, z - Math.sin(ry) * s, 0.36);
      }
    }
    for (const a of [-1.85, -1.17, -0.45, 0.45, 1.17, 1.85]) { const [x, z] = around(garden, face, a, 11); bed(x, z, 1.0); }
    for (const a of [2.6]) { const [x, z] = around(garden, face, a, 10.5); topiary(x, z, 2); }
    for (const a of [-0.55, 0.55]) { const [x, z] = around(garden, face, a, 9); bench(x, z, look(garden, x, z)); }
    garland(garden, face, -2.5, 2.5, 8);
  }

  // L'aire de jeux de la petite roue : toboggan, balançoires, tape-cul et chevaux à ressort.
  {
    const { face } = square(play, '#e2c48f', '#12b5a5', ['#d3b581', '#f0dcb4', '#86c7bb', '#e7ac8a']);
    const rubber = paint('#d9635a', { rough: 1 });
    // Balançoires qui se balancent.
    const [sx, sz] = around(play, face, -0.85, 8);
    const sry = look(play, sx, sz);
    const frame = group(still, sx, 0, sz, sry);
    put(frame, box(4.6, 0.04, 2.6), rubber, [0, 0.08, 0]);
    for (const s of [-2, 2]) for (const t of [-1, 1]) beam(frame, [s, 0, t * 0.9], [s, 2.8, 0], 0.09, paint('#3f7fd8'));
    beam(frame, [-2.1, 2.8, 0], [2.1, 2.8, 0], 0.09, paint('#3f7fd8'));
    const rack = group(moving, sx, 0, sz, sry);
    for (const [i, u] of [-0.9, 0.9].entries()) {
      const swing = group(rack, u, 2.8, 0);
      for (const s of [-0.28, 0.28]) beam(swing, [s, 0, 0], [s, -2.1, 0], 0.018, DARK(), 5);
      put(swing, box(0.7, 0.08, 0.32), WOOD(), [0, -2.1, 0]);
      const kid = new Visitor(swing, { scale: 0.7 }).stand(0, 0, 0, 'watch');
      kid.group.position.set(0, -2.1 - 0.55, 0.02);
      for (const leg of kid.legs) leg.rotation.x = -1.4;
      bake(swing);
      updaters.push((dt, t) => { swing.rotation.x = Math.sin(t * 2.1 + i * 1.8) * 0.55; });
    }
    for (const o of [-1.6, 0, 1.6]) block(sx + Math.cos(sry) * o, sz - Math.sin(sry) * o, 0.9, 1.0);
    // Toboggan.
    const [tx, tz] = around(play, face, 0.05, 8);
    const slide = group(still, tx, 0, tz, look(play, tx, tz) + Math.PI / 2);
    put(slide, box(3.8, 0.04, 2.0), rubber, [0, 0.08, 0]);
    for (const s of [-0.45, 0.45]) {
      beam(slide, [-1.5, 0, s], [-0.9, 2.0, s], 0.06, paint('#ffc531'));
      beam(slide, [-0.6, 1.8, s], [1.7, 0.25, s], 0.09, paint('#e2475f'));
      beam(slide, [-0.9, 0, s], [-0.9, 2.5, s], 0.06, paint('#ffc531'));
    }
    put(slide, box(0.55, 0.09, 1.0), WOOD(), [-0.82, 2.0, 0]);
    put(slide, box(2.75, 0.07, 0.82), paint('#ff7a45', { rough: 0.3, metal: 0.3 }), [0.55, 1.05, 0], [0, 0, -0.593]);
    for (let i = 0; i < 5; i++) put(slide, box(0.08, 0.06, 0.9), WOOD(), [-1.42 + i * 0.12, 0.35 + i * 0.38, 0]);
    block(tx, tz, 1.7, 1.2);
    // Tape-cul.
    const [bx, bz] = around(play, face, 0.95, 8);
    put(still, cone(0.3, 0.6, 4), DARK(), [bx, 0.3, bz]);
    const see = group(moving, bx, 0.62, bz, look(play, bx, bz) + Math.PI / 2);
    const plank = group(see);
    put(plank, box(3.4, 0.09, 0.4), paint('#7c5cd6'), [0, 0, 0]);
    for (const s of [-1, 1]) {
      const kid = new Visitor(plank, { scale: 0.68 }).stand(s * 1.4, 0, -s * Math.PI / 2, 'cheer');
      kid.group.position.set(s * 1.4, -0.5, 0);
      for (const leg of kid.legs) leg.rotation.x = -1.4;
    }
    bake(plank);
    updaters.push((dt, t) => { plank.rotation.z = Math.sin(t * 2.3) * 0.24; });
    block(bx, bz, 1.2, 0.9);
    // Chevaux à ressort.
    for (const [i, a] of [-2.0, -1.65, 1.75, 2.1].entries()) {
      const [x, z] = around(play, face, a, 7.8);
      put(still, cyl(0.45, 0.5, 0.12, 14), DARK(), [x, 0.06, z]);
      const toy = group(moving, x, 0, z, look(play, x, z) + 1);
      const body = group(toy);
      const tone = paint(PETALS[(i * 2) % PETALS.length]);
      put(body, cyl(0.1, 0.1, 0.5, 8), DARK(), [0, 0.35, 0]);
      put(body, box(0.4, 0.4, 0.95, 0.18), tone, [0, 0.75, 0]);
      put(body, box(0.3, 0.55, 0.3, 0.14), tone, [0, 1.1, 0.42], [0.35, 0, 0]);
      put(body, box(0.28, 0.26, 0.46, 0.12), tone, [0, 1.38, 0.6]);
      put(body, box(0.6, 0.07, 0.07), WOOD(), [0, 1.25, 0.45]);
      bake(body);
      updaters.push((dt, t) => { body.rotation.x = Math.sin(t * 3 + i * 1.7) * 0.16; });
      block(x, z, 0.55, 1.1);
    }
    for (const a of [2.55]) { const [x, z] = around(play, face, a, 8.4); bench(x, z, look(play, x, z)); }
    garland(play, face, -2.6, 2.6, 8);
  }

  // ---------- Fleurs et buissons, répétés d'un seul tenant ----------
  const petals = instanced(new THREE.IcosahedronGeometry(0.13, 0).scale(1, 0.7, 1), mat('#ffffff', { realColor: '#e8e2dc' }), flowers.length, { parent: root, cast: false });
  const tint = new THREE.Color();
  flowers.forEach(([x, y, z, s, tone], i) => {
    setInstance(petals, i, x, y, z, s, s, s, 0, i * 1.3, 0);
    petals.setColorAt(i, tint.set(PETALS[tone]));
  });
  // Les buissons : de vraies feuilles, et un sur trois en fleurs.
  const shrub = canopy([[0, 0.5, 0, 0.66], [0.55, 0.36, 0.2, 0.46], [-0.5, 0.34, -0.24, 0.43], [0.05, 0.32, 0.5, 0.38]], 77, { density: 44, card: 0.44 });
  const bloom = canopy([[0, 0.56, 0, 0.66], [0.55, 0.4, 0.2, 0.46], [-0.5, 0.38, -0.24, 0.43]], 78, { density: 9, card: 0.3 });
  const hearts = instanced(shrub.crown, bark(), bushes.length, { parent: root });
  const leaves = instanced(shrub.leaves, foliage(), bushes.length, { parent: root, cast: false });
  const blooms = instanced(bloom.leaves, foliage('fleur'), Math.ceil(bushes.length / 3), { parent: root, cast: false });
  bushes.forEach(([x, z, s], i) => {
    for (const m of [hearts, leaves]) {
      setInstance(m, i, x, 0, z, s, s, s, 0, i * 2.1, 0);
      m.setColorAt(i, tint.set(['#55a03c', '#6aad3e', '#3f8f48', '#7db53c'][i % 4]));
    }
    if (i % 3) return;
    setInstance(blooms, i / 3, x, s * 0.04, z, s * 1.04, s * 1.04, s * 1.04, 0, i * 0.9, 0);
    blooms.setColorAt(i / 3, tint.set(['#ffffff', '#ffb3d1', '#ffe27a', '#d9c2ff'][(i / 3) % 4]));
  });

  bakeByArea(still);
  lamps(root, bulbs);
  return {
    benches,
    snacks,
    update(dt, time, who, crowd) {
      for (const run of updaters) run(dt, time);
      for (const v of visitors) v.update(dt, time, who, crowd);
    },
  };
}
