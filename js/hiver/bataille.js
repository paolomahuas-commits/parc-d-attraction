// La bataille de boules de neige : on court entre les abris, A lance, X maintenu fait avancer baissé,
// Y prépare une grosse boule. Deux équipes du même niveau, et un terrain que l'on compose.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { EMOTES } from '../moves.js';
import { paint, box, ball, cyl, cone, put, group, board, bake } from '../park/kit.js';
import { O, clamp, NIVEAUX, activity, cue, stage } from './commun.js';
import { FIELDS, KINDS, PLANS, TOP, TOWER, KEEP, MOUND, plan } from './bataille-terrain.js';

const FX = 31, FZ = 26.75; // le milieu du terrain
let HALF = 12, DEEP = 12; // ses demi-côtés : ils se règlent, et grandissent s'il le faut
// Les équipes : combien êtes-vous dans la vôtre, joueurs compris, et combien en face.
const TEAMS = [
  ['1 contre 1', [1, 1]], ['2 contre 2', [2, 2]], ['3 contre 3', [3, 3]], ['4 contre 4', [4, 4]], ['6 contre 6', [6, 6]], ['8 contre 8', [8, 8]],
  ['Face à face, 2 contre 2', [2, 2, true]], ['Face à face, 4 contre 4', [4, 4, true]],
  ['Seul contre 2', [1, 2]], ['Seul contre 4', [1, 4]], ['3 contre 6', [3, 6]], ['Au hasard', null],
];
const BALLS = [['Classiques', { speed: 15, r: 0.17, color: '#ffffff' }], ['Rapides', { speed: 21, r: 0.15, color: '#dff4ff' }], ['Grosses', { speed: 13, r: 0.27, color: '#ffffff' }], ['Molles et lentes', { speed: 10, r: 0.22, color: '#eef3ff' }], ['Colorées', { speed: 15, r: 0.18, color: null }]];
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120], ['3 minutes', 180]];
// Le niveau, le même pour tous les personnages des deux équipes : l'écart de visée (en mètres), le
// repos entre deux lancers, l'allure, le goût de l'abri et l'œil (viser ceux qui sont à découvert).
const LEVELS = [
  { err: 2.6, wait: 3, pace: 1.7, cover: 0.3, eye: 0.1 }, { err: 1.8, wait: 2.4, pace: 2.1, cover: 0.5, eye: 0.3 }, { err: 1.15, wait: 1.9, pace: 2.6, cover: 0.65, eye: 0.55 },
  { err: 0.7, wait: 1.5, pace: 3, cover: 0.8, eye: 0.8 }, { err: 0.35, wait: 1.1, pace: 3.5, cover: 0.9, eye: 1 },
].map((v, i) => [NIVEAUX[i], v]);
const THEM = ['#e2475f', '#ff7a2e', '#c0405a'], US = ['#3f7fd8', '#12b5a5', '#7c5cd6'];
const SNOW = '#f6faff', ICE = '#a9cdf2';
const at = new THREE.Vector3(), aim = new THREE.Vector3();

export function bataille(ctx) {
  const snow = paint(SNOW, { rough: 0.95 }), cap = paint('#ffffff', { rough: 0.95 }), ice = paint(ICE), brick = paint('#d3e6fa', { rough: 0.95 }), wood = paint('#8a5a3b');
  const walls = group(ctx.moving), front = group(ctx.moving);
  const want = { size: 1, ...Object.fromEntries(KINDS.map(([key, , list, start]) => [key, list[start][1]])) };
  let layout = [], decks = [], seats = [], posts = [], played = false;

  // ---------- Le terrain ----------
  // La hauteur d'un étage ou d'une rampe en (x, z).
  const deckAt = (x, z) => {
    let h = 0;
    for (const d of decks) {
      const dx = x - d.x, dz = z - d.z;
      if (Math.abs(dx) >= d.hw || Math.abs(dz) >= d.hd) continue;
      const t = d.axis === 'x' ? (dx / d.hw + 1) / 2 : d.axis === 'z' ? (dz / d.hd + 1) / 2 : 1;
      h = Math.max(h, d.axis ? d.from + (d.to - d.from) * t : d.to);
    }
    return h;
  };
  ctx.deck(deckAt);
  // Un bloc de neige tassée, en rangs de briques ; ou une rampe de glace, avec ses marches.
  const slab = (d) => {
    decks.push(d);
    if (!d.axis) {
      const rows = Math.max(1, Math.round((d.to - d.from) / 0.5)), h = (d.to - d.from) / rows;
      for (let i = 0; i < rows; i++) {
        const y = d.from + h * (i + 0.5), n = Math.max(2, Math.round(d.hw / 0.45));
        put(walls, box(d.hw * 2 - 0.06, h, d.hd * 2 - 0.06, 0.05), i % 2 ? snow : brick, [d.x, y, d.z]);
        // Les joints, en quinconce d'un rang à l'autre.
        for (let k = i % 2 ? 0.5 : 0; k <= n; k++) for (const s of [-1, 1]) put(walls, box(0.05, h * 0.8, 0.05, 0.01), ice, [d.x - d.hw + 0.12 + (k * (d.hw * 2 - 0.24)) / n, y, d.z + s * (d.hd - 0.025)]);
      }
      put(walls, box(d.hw * 2 + 0.1, 0.12, d.hd * 2 + 0.1, 0.05), ice, [d.x, d.to - 0.05, d.z]);
      return;
    }
    const along = d.axis === 'z' ? d.hd * 2 : d.hw * 2, rise = d.to - d.from, length = Math.hypot(along, rise), tilt = Math.atan2(rise, along);
    const ramp = d.axis === 'z' ? box(d.hw * 2, 0.18, length, 0.05) : box(length, 0.18, d.hd * 2, 0.05);
    put(walls, ramp, ice, [d.x, d.from + rise / 2 - 0.08, d.z], d.axis === 'z' ? [-tilt, 0, 0] : [0, 0, tilt]);
    const steps = Math.round(along / 0.5);
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps, y = d.from + rise * t, o = (t - 0.5) * along;
      put(walls, d.axis === 'z' ? box(d.hw * 1.8, 0.05, 0.16, 0.02) : box(0.16, 0.05, d.hd * 1.8, 0.02), cap, d.axis === 'z' ? [d.x, y + 0.02, d.z + o] : [d.x + o, y + 0.02, d.z]);
      // Le flanc de neige sous la rampe.
      const low = Math.min(d.from, d.to), h = y - low - 0.1;
      if (h > 0.08) put(walls, d.axis === 'z' ? box(d.hw * 2 - 0.1, h, along / steps + 0.02, 0.02) : box(along / steps + 0.02, h, d.hd * 2 - 0.1, 0.02), snow, d.axis === 'z' ? [d.x, low + h / 2, d.z + o] : [d.x + o, low + h / 2, d.z]);
    }
  };
  const flag = (x, y, z, side) => {
    put(walls, cyl(0.05, 0.05, 1.7, 8), wood, [x, y + 0.85, z]);
    put(walls, box(0.85, 0.5, 0.05), paint(side > 0 ? US[0] : THEM[0]), [x + 0.43, y + 1.4, z]);
  };
  // Les six ouvrages. « X » et « Z » : le point du terrain, à « d » mètres de la ligne du milieu.
  const RAISE = {
    murets(e, c) {
      if (e.v === 'travers') c.wall(0, 0, 0.35, 1.3);
      else c.wall(0, 0, 1.5, 0.35);
      if (e.v === 'angle') c.wall(e.seed < 0.5 ? -1.15 : 1.15, 1, 0.35, 0.65);
    },
    buttes(e, c) {
      c.block(0, 0, 1.8, 1.3, MOUND);
      c.ramp(0, 1.3, 1.2, 1.9, MOUND);
      c.pile(e.seed < 0.5 ? -1.1 : 1.1, -0.6, MOUND);
    },
    tours(e, c) {
      c.block(0, 0, 1.6, 1.5, TOWER);
      c.ramp(0, 1.5, 1, 3.4, TOWER);
      c.wall(0, -1.3, 1.5, 0.2, TOWER, 0.75);
      for (const s of [-1, 1]) c.wall(s * 1.42, -0.2, 0.16, 0.85, TOWER, 0.75);
      c.flag(e.seed < 0.5 ? -1.3 : 1.3, 1.2, TOWER);
    },
    forts(e, c) {
      c.wall(0, 0, 2.3, 0.35);
      for (const s of [-1, 1]) {
        c.wall(s * 1.95, 1.4, 0.35, 1);
        put(walls, cyl(0.42, 0.5, TOP + 0.35, 12), brick, [c.X(s * 1.95), (TOP + 0.35) / 2, c.Z(0)]);
        put(walls, cone(0.55, 0.6, 12), paint(c.side > 0 ? US[0] : THEM[0]), [c.X(s * 1.95), TOP + 0.62, c.Z(0)]);
        c.round(s * 1.95, 0, 0.5, TOP + 0.35);
      }
      c.pile(e.seed < 0.5 ? -1.2 : 1.2, 1.1, 0);
    },
    murailles(e, c) {
      // Des créneaux : on s'abrite derrière les hauts, on lance par les creux.
      for (let i = -3; i <= 3; i++) c.wall(i * 1.17, 0, 0.6, 0.35, 0, i % 2 ? 0.8 : 1.6);
      for (const s of [-1, 1]) c.flag(s * 3.9, 0.35, 0);
    },
    chateaux(e, c) {
      const m = e.seed < 0.5 ? -1 : 1; // le donjon d'un côté ou de l'autre
      c.block(0, 0, 3.3, 1.8, KEEP);
      c.ramp(m * 2.2, 1.8, 1, 3, KEEP);
      c.wall(0, -1.6, 3.2, 0.2, KEEP, 0.75);
      // Le donjon, sa rampe et ses tourelles.
      const top = KEEP + 1.5;
      c.slab({ x: c.X(-m * 2.1), z: c.Z(0.05), hw: 1.15, hd: 1.45, from: KEEP, to: top });
      c.slab({ x: c.X(m * 0.45), z: c.Z(0.75), hw: 1.4, hd: 0.8, from: c.X(m) > c.X(0) ? top : KEEP, to: c.X(m) > c.X(0) ? KEEP : top, axis: 'x' });
      c.wall(-m * 2.1, -1.25, 1.1, 0.18, top, 0.7);
      c.flag(-m * 2.1, 1.1, top);
      for (const s of [-1, 1]) {
        put(walls, cyl(0.45, 0.52, KEEP + 1.1, 14), brick, [c.X(s * 3.25), (KEEP + 1.1) / 2, c.Z(-1.6)]);
        put(walls, cone(0.62, 0.9, 14), paint(c.side > 0 ? US[0] : THEM[0]), [c.X(s * 3.25), KEEP + 1.55, c.Z(-1.6)]);
        c.round(s * 3.25, -1.6, 0.52, KEEP + 1.1);
      }
      // La grande porte peinte sur la façade.
      put(walls, box(1.1, 1.1, 0.08, 0.04), wood, [c.X(0), 0.55, c.Z(-1.82)]);
      put(walls, cyl(0.55, 0.55, 0.08, 18).rotateX(Math.PI / 2), wood, [c.X(0), 1.08, c.Z(-1.82)]);
    },
  };
  const kitOf = (e, side) => {
    const X = (x) => O.x + FX + e.x + x, Z = (d) => O.z + FZ - side * (e.d + d);
    const c = {
      side, X, Z, slab,
      wall: (x, d, hw, hd, base = 0, high = TOP) => layout.push({ x: X(x), z: Z(d), hw, hd, base, high, side }),
      block(x, d, hw, hd, to) {
        slab({ x: X(x), z: Z(d), hw, hd, from: 0, to });
        seats.push({ x: X(x), z: Z(d), hw, hd, to, side });
      },
      // Une rampe vers le fond de son camp, depuis le bord « d ».
      ramp: (x, d, hw, run, h) => slab({ x: X(x), z: Z(d + run / 2), hw, hd: run / 2, from: side > 0 ? 0 : h, to: side > 0 ? h : 0, axis: 'z' }),
      // Une tourelle ronde : pleine, comme les murs.
      round: (x, d, radius, top) => posts.push({ x: X(x), z: Z(d), r: radius, low: 0, top }),
      flag: (x, d, y) => flag(X(x), y, Z(d), side),
      pile(x, d, y) {
        posts.push({ x: X(x), z: Z(d), r: 0.3, low: y, top: y + 0.45 });
        for (const [a, b, k] of [[-0.17, -0.1, 0], [0.17, -0.1, 0], [0, 0.18, 0], [0, 0, 1]]) put(walls, ball(0.17, 9, 7), cap, [X(x) + a, y + 0.15 + k * 0.26, Z(d) + b]);
      },
    };
    return c;
  };
  const build = () => {
    walls.traverse((m) => m.isMesh && m.geometry.dispose());
    walls.clear();
    front.clear();
    layout = [];
    decks = [];
    seats = [];
    posts = [];
    const sketch = plan(want, want.size);
    [HALF, DEEP] = FIELDS[sketch.size][1];
    for (const e of sketch.placed) for (const side of [1, -1]) RAISE[e.kind](e, kitOf(e, side));
    for (const w of layout) {
      const high = w.high - 0.15, long = w.hw >= w.hd, half = long ? w.hw : w.hd;
      put(walls, box(w.hw * 2, high, w.hd * 2, 0.14), snow, [w.x, w.base + high / 2, w.z]);
      if (w.base === 0 && half > 0.5) put(walls, box(w.hw * 2 + 0.04, 0.05, w.hd * 2 + 0.04, 0.02), ice, [w.x, high * 0.48, w.z]);
      for (let i = -half + 0.3; i <= half - 0.2; i += 0.55) put(walls, ball(0.24, 10, 8), cap, [w.x + (long ? i : 0), w.base + high - 0.05, w.z + (long ? 0 : i)]);
    }
    // La ligne du milieu, le tour du terrain, les quatre coins et l'enseigne.
    const line = (x, z, w, d, color) => put(walls, box(w, 0.03, d, 0.01), paint(color), [O.x + FX + x, 0.02, O.z + FZ + z]);
    line(0, 0, HALF * 2, 0.16, '#ffc531');
    for (const s of [-1, 1]) {
      line(0, s * DEEP, HALF * 2, 0.12, s < 0 ? US[0] : THEM[0]);
      for (const e of [-1, 1]) line(s * HALF, (e * DEEP) / 2, 0.12, DEEP, e < 0 ? US[0] : THEM[0]);
    }
    for (const [x, z, c] of [[-HALF, -DEEP, US[0]], [HALF, -DEEP, US[0]], [-HALF, DEEP, THEM[0]], [HALF, DEEP, THEM[0]]]) {
      put(walls, cyl(0.09, 0.09, 2.6, 8), wood, [O.x + FX + x, 1.3, O.z + FZ + z]);
      posts.push({ x: O.x + FX + x, z: O.z + FZ + z, r: 0.12, low: 0, top: 2.6 });
      put(walls, box(1, 0.6, 0.05), paint(c), [O.x + FX + x + (x < 0 ? 0.5 : -0.5), 2.3, O.z + FZ + z]);
    }
    for (const s of [-2.4, 2.4]) {
      const x = O.x + FX - HALF + 3.4 + s, z = O.z + FZ - DEEP - 0.75;
      put(walls, cyl(0.1, 0.1, 3.4, 8), wood, [x, 1.7, z]);
      posts.push({ x, z, r: 0.12, low: 0, top: 3.4 });
    }
    const sign = board('Boules de neige', '#2f6fb8', 4.6, 0.8);
    sign.position.set(O.x + FX - HALF + 3.4, 3.2, O.z + FZ - DEEP - 0.7);
    front.add(sign);
    // Des centaines de blocs, soudés en quelques pièces.
    bake(walls);
    applyStyle(walls);
    applyStyle(front);
    played = false;
    const grown = sketch.size > want.size;
    return sketch.left ? `Terrain plein : ${sketch.placed.length} éléments par équipe ont trouvé leur place.` : grown ? `Terrain agrandi pour tout faire tenir : ${FIELDS[sketch.size][0].toLowerCase()}.` : null;
  };
  build();

  const blocked = (p, r) => layout.some((w) => p.y > w.base && p.y < w.base + w.high && Math.abs(p.x - w.x) < w.hw + r && Math.abs(p.z - w.z) < w.hd + r) || posts.some((w) => p.y > w.low && p.y < w.top && Math.hypot(p.x - w.x, p.z - w.z) < w.r + r) || p.y < deckAt(p.x, p.z) - 0.05;
  const shove = (pos, w, r) => {
    const dx = pos.x - w.x, dz = pos.z - w.z, ox = w.hw + r - Math.abs(dx), oz = w.hd + r - Math.abs(dz);
    if (ox <= 0 || oz <= 0) return;
    if (ox < oz) pos.x += Math.sign(dx || 1) * ox;
    else pos.z += Math.sign(dz || 1) * oz;
  };
  const pushOut = (pos, r = 0.4) => {
    for (const w of layout) if (pos.y > w.base - 0.5 && pos.y < w.base + w.high) shove(pos, w, r);
    for (const w of posts) {
      if (pos.y < w.low - 0.5 || pos.y > w.top - 0.1) continue;
      const dx = pos.x - w.x, dz = pos.z - w.z, d = Math.hypot(dx, dz), reach = w.r + r;
      if (d < reach) (pos.x = w.x + (d ? dx / d : 1) * reach), (pos.z = w.z + (d ? dz / d : 0) * reach);
    }
    // Un ouvrage plein : on n'y entre pas par le côté ; on y monte par sa rampe.
    for (const d of decks) if (!d.axis && pos.y < d.to - 0.55) shove(pos, d, r);
  };
  ctx.updaters.push((dt, time, walkers) => { for (const w of walkers) pushOut(w.pos); });

  // ---------- La partie ----------
  const set = {};
  // Chacun change ses propres boules en cours de partie, avec LB et RB.
  const own = new Map();
  const ballsOf = (p) => BALLS[own.get(p.n)]?.[1] ?? set.opt('boules');
  // Une boule, lancée en cloche d'un point vers un autre.
  const toss = (s, from, to, side, { speed, r, color, big = false }) => {
    // Un reflet bleuté, pour que la boule se détache sur la neige.
    const tint = color === '#ffffff' ? '#d8eeff' : color;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshLambertMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.45 }));
    mesh.position.copy(from);
    const span = Math.max(0.25, from.distanceTo(to) / speed), v = to.clone().sub(from).divideScalar(span);
    v.y += 3.5 * span;
    s.balls.push({ mesh, side, r, big, v });
    s.root.add(mesh);
    sound.tone(side > 0 ? 520 : 380, 0.08, { type: 'triangle', gain: 0.05, to: side > 0 ? 800 : 260 });
  };
  const splat = (s, p, color = '#ffffff') => {
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color }));
      m.position.copy(p);
      s.root.add(m);
      s.bits.push({ mesh: m, v: new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4), t: 0.5 });
    }
  };

  // Une équipe : au plus la moitié monte sur les ouvrages, les autres courent d'abri en abri.
  const team = (run, root, n, side) => {
    const posts = run.shuffle(seats.filter((d) => d.side === side)).slice(0, Math.floor(n / 2));
    return Array.from({ length: n }, (_, i) => {
      const post = posts[i] ?? null;
      const x = post ? post.x : O.x + FX + clamp((i - (n - 1) / 2) * ((2 * HALF - 4) / Math.max(1, n)), -HALF + 1, HALF - 1);
      const z = post ? post.z : O.z + FZ - side * (DEEP * 0.4 + (i % 3));
      const g = group(root, x, post ? post.to : 0, z);
      const rider = new Passenger(), colors = side > 0 ? US : THEM;
      rider.sitOn(g, { age: 'enfant', shirt: colors[i % 3], cap: true, capColor: colors[(i + 1) % 3], pants: '#31456b', hairStyle: i % 2 ? 'long' : 'court' }, 'tuck');
      g.rotation.y = side > 0 ? 0 : Math.PI;
      return { g, pos: g.position, rider, side, post, state: 'bas', t: 0.8 + run.random() * 1.6, goal: g.position.clone(), phase: run.random() * 6, low: 1 };
    });
  };
  // Où aller : derrière un abri de son camp, ou ailleurs au hasard.
  const wander = (run, kid) => {
    const d = kid.post, s = run.s;
    if (d) return void kid.goal.set(d.x + (run.random() - 0.5) * (d.hw * 2 - 1.2), 0, d.z + (run.random() - 0.5) * (d.hd * 2 - 1.2));
    const near = layout.filter((w) => w.side === kid.side && w.base === 0 && w.high <= TOP && Math.hypot(w.x - kid.pos.x, w.z - kid.pos.z) < 11);
    if (near.length && run.random() < s.level.cover) {
      const w = run.pick(near);
      return void kid.goal.set(w.x + (run.random() - 0.5) * Math.max(0, w.hw * 2 - 0.5), 0, w.z - kid.side * (w.hd + 0.55));
    }
    kid.goal.set(clamp(kid.pos.x + (run.random() - 0.5) * 8, O.x + FX - HALF + 1, O.x + FX + HALF - 1), 0, O.z + FZ - kid.side * (2 + run.random() * (DEEP - 4)));
  };
  const live = (run, kid, dt) => {
    const s = run.s, p = kid.pos, body = kid.rider.body;
    kid.t -= dt;
    at.copy(kid.goal).sub(p).setY(0);
    const far = at.length(), standing = kid.state === 'debout' || kid.state === 'repli';
    const go = far > 0.15 && kid.state === 'bas' ? Math.min(s.level.pace * dt, far) : 0;
    if (go) p.addScaledVector(at.normalize(), go);
    const wx = at.x, wz = at.z;
    if (!kid.post) for (const d of decks) shove(p, d, 0.35);
    p.y = kid.post ? deckAt(p.x, p.z) : 0;
    pushOut(p);
    p.x = clamp(p.x, O.x + FX - HALF + 0.4, O.x + FX + HALF - 0.4);
    if (kid.state === 'bas' && kid.t <= 0) {
      kid.state = 'debout';
      kid.t = 0.55 + run.random() * 0.4;
    } else if (kid.state === 'debout' && kid.t <= 0) {
      // Qui viser : un joueur ou un personnage de l'autre camp, à découvert si l'on a l'œil.
      const all = s.all.filter((o) => o.side !== kid.side && !o.out()), open = all.filter((o) => !o.low());
      const goal = all.length ? run.pick(open.length && run.random() < s.level.eye ? open : all) : null;
      if (goal) {
        kid.throwing = 0.45;
        at.set(p.x, p.y + 1.35, p.z + kid.side * 0.4);
        aim.copy(goal.pos()).setY(goal.pos().y + (goal.low() ? 0.6 : 1.05));
        aim.x += (run.random() - 0.5) * 2 * s.level.err;
        aim.z += (run.random() - 0.5) * s.level.err;
        toss(s, at, aim, kid.side, { speed: s.type.speed * 0.85, r: s.type.r, color: s.type.color ?? (kid.side < 0 ? THEM[0] : US[0]) });
      }
      kid.state = 'repli';
      kid.t = 0.5;
    } else if (kid.state === 'repli' && kid.t <= 0) {
      kid.state = 'bas';
      kid.t = s.level.wait * (0.6 + run.random() * 0.8);
      wander(run, kid);
    } else if (kid.state === 'touche' && kid.t <= 0) {
      kid.state = 'bas';
      kid.t = 0.8;
    }
    // Il marche baissé, se relève, lance, et bascule en arrière quand il est touché.
    kid.low += ((standing || kid.state === 'touche' ? 0 : 1) - kid.low) * Math.min(1, dt * 12);
    kid.phase += go * 6.5;
    const turn = go ? Math.atan2(wx, wz) : kid.side > 0 ? 0 : Math.PI;
    kid.g.rotation.y += Math.atan2(Math.sin(turn - kid.g.rotation.y), Math.cos(turn - kid.g.rotation.y)) * Math.min(1, dt * 9);
    kid.g.rotation.x = kid.state === 'touche' ? -0.5 * Math.min(1, kid.t * 2) : 0;
    body.walk(kid.phase, go ? 0.45 : 0, run.time + kid.phase, 0, { crouch: kid.low });
    if (kid.throwing > 0) {
      const k = 1 - (kid.throwing -= dt) / 0.45;
      body.hand(1, 0.3, 1.6 - k * 0.6, -0.15 + k * 0.8);
    } else if (kid.state === 'debout') body.hand(1, 0.34, 1.55, -0.1);
    if (kid.state === 'touche') for (const i of [0, 1]) body.hand(i, (i ? 1 : -1) * 0.6, 1.4, 0.1);
    body.blink(run.time + kid.phase, 0);
  };

  const flash = (run, i) => {
    if (!i) return run.flash();
    const root = run.match?.runs[i]?.root;
    root?.classList.remove('touche');
    void root?.offsetWidth;
    root?.classList.add('touche');
  };
  const fight = {
    id: 'bataille', name: 'La bataille de boules', kind: 'monde', verb: 'Lancer', team: true,
    buttons: [{ key: 'a', label: 'Lancer' }, { key: 'x', label: 'Se baisser (maintenir)' }, { key: 'y', label: 'Grosse boule' }],
    rule: 'Touchez l’autre équipe, et avancez baissé derrière les abris !',
    result: (run) => (run.s?.duel ? `Joueur 1 : ${run.s.points[0]} · Joueur 2 : ${run.s.points[1]}` : `Touches : ${run.score} · Reçues : ${run.s?.points[1] ?? 0}`),
    start(run) {
      // Un nouveau terrain à chaque partie, avec les mêmes éléments.
      if (played) build();
      played = true;
      const root = new THREE.Group();
      ctx.moving.add(root);
      const players = run.match?.players ?? [run.p];
      const [ours, theirs, face] = set.opt('equipes') ?? run.pick([[1, 1], [2, 2], [3, 3], [4, 4], [6, 6], [1, 2], [2, 3], [3, 5]]);
      // Un contre un ou face à face, à deux : les joueurs mènent chacun leur camp, chacun sur sa moitié d'écran.
      const duel = players.length > 1 && (Boolean(face) || (ours === 1 && theirs === 1));
      const view = { dist: 9.5 + (HALF - 12) * 0.3, pitch: 0.66 };
      const restore = stage(ctx, run, { x: FX, z: FZ - 8.5, facing: 0, ...view });
      if (duel) {
        run.apart = true;
        run.walkers[0].pos.x = run.walkers[1].pos.x = O.x + FX;
        run.walkers[1].pos.z = O.z + FZ + 8.5;
        run.walkers[1].facing = Math.PI;
      }
      const s = run.s = { root, restore, duel, balls: [], bits: [], points: [0, 0], left: set.opt('duree'), type: set.opt('boules'), level: set.opt('niveau') };
      s.me = players.map((player, i) => ({ player, walker: player.walk, side: duel && i ? -1 : 1, cool: 0, heavy: 0, hit: 0, tap: 0, rise: 0 }));
      s.foes = team(run, root, theirs - (duel ? 1 : 0), -1);
      s.mates = team(run, root, Math.max(0, ours - (duel ? 1 : players.length)), 1);
      // Tout le monde, joueurs et personnages, vu de la même façon par les boules.
      s.all = [
        ...s.me.map((me, i) => ({
          side: me.side, pos: () => me.walker.pos, low: () => me.walker.crouch, out: () => me.hit > 0, tall: () => (me.walker.crouch ? 0.95 : 1.75), wide: 0.45,
          struck: () => ((me.hit = 0.8), flash(run, i), sound.boing()),
        })),
        ...[...s.foes, ...s.mates].map((k) => ({
          side: k.side, pos: () => k.pos, low: () => k.low > 0.5, out: () => k.state === 'touche', tall: () => 1.5 - 0.6 * k.low, wide: 0.55,
          struck: () => ((k.state = 'touche'), (k.t = 1), k.rider.body.express?.('surprise', 1), sound.pop()),
        })),
      ];
      applyStyle(root);
    },
    action: (run, cam, p) => throwBall(run, p, false),
    button(run, key, p) {
      const me = run.s.me.find((m) => m.player === p) ?? run.s.me[0];
      if (key === 'x') me.tap = 0.5; // un simple appui baisse un instant
      if (key === 'y') throwBall(run, p, true);
    },
    update(run, dt) {
      const s = run.s;
      s.left -= dt;
      // La vue du second joueur se retourne quand l'écran s'est partagé.
      if (s.duel && !s.turned && (s.turned = run.time > 0.15)) s.me[1].walker.camYaw = 0;
      for (const me of s.me) {
        for (const key of ['cool', 'heavy', 'hit', 'tap', 'rise']) me[key] -= dt;
        const w = me.walker;
        // X tenu : on reste baissé et l'on avance ainsi. Pour lancer, on se relève un instant.
        w.crouch = me.rise <= 0 && (me.tap > 0 || me.player.holds('x'));
        // On reste dans son camp.
        w.pos.x = clamp(w.pos.x, O.x + FX - HALF, O.x + FX + HALF);
        w.pos.z = me.side > 0 ? clamp(w.pos.z, O.z + FZ - DEEP, O.z + FZ - 1) : clamp(w.pos.z, O.z + FZ + 1, O.z + FZ + DEEP);
      }
      for (const kid of [...s.foes, ...s.mates]) live(run, kid, dt);
      for (const b of [...s.balls]) {
        const m = b.mesh.position;
        b.v.y -= 7 * dt;
        m.addScaledVector(b.v, dt);
        let gone = m.y < 0.05 || blocked(m, b.r * 0.6);
        const hit = gone ? null : s.all.find((o) => {
          const p = o.pos();
          return o.side !== b.side && !o.out() && Math.hypot(m.x - p.x, m.z - p.z) < o.wide + b.r && m.y > p.y && m.y - p.y < o.tall();
        });
        if (hit) {
          gone = true;
          hit.struck();
          s.points[b.side > 0 ? 0 : 1] += b.big ? 2 : 1;
          run.score = s.points[0];
          if (b.side > 0) sound.note(9 + (run.score % 7), 0.1);
        }
        if (!gone) continue;
        splat(s, m, b.mesh.material.color);
        b.mesh.removeFromParent();
        s.balls.splice(s.balls.indexOf(b), 1);
      }
      for (const bit of [...s.bits]) {
        bit.v.y -= 10 * dt;
        bit.mesh.position.addScaledVector(bit.v, dt);
        if ((bit.t -= dt) > 0) continue;
        bit.mesh.removeFromParent();
        s.bits.splice(s.bits.indexOf(bit), 1);
      }
      run.status(s.duel ? `Joueur 1 : ${s.points[0]} · Joueur 2 : ${s.points[1]}` : `Touches : ${s.points[0]} · Reçues : ${s.points[1]}`, `${Math.max(0, Math.ceil(s.left))} s`);
      const early = s.left > set.opt('duree') - 5;
      cue(run, early ? 'Gardez « Se baisser » enfoncé : vous avancez à l’abri' : '');
      run.stage.querySelector('.consigne').hidden = !early;
      if (s.left <= 0) {
        const [a, b] = s.points;
        if (s.duel) run.end(true, a === b ? 'Égalité !' : `Le joueur ${a > b ? 1 : 2} gagne !`);
        else run.end(a > b, a > b ? 'Bataille gagnée !' : a === b ? 'Match nul' : 'L’autre équipe l’emporte');
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      for (const me of s.me) me.walker.crouch = false;
      s.root.removeFromParent();
      s.restore();
    },
  };
  // On vise tout seul l'adversaire le plus proche devant soi.
  function throwBall(run, p, big) {
    const s = run.s, me = s.me.find((m) => m.player === p) ?? s.me[0], w = me.walker;
    if (me.cool > 0 || (big && me.heavy > 0)) return;
    me.cool = 0.45;
    me.rise = 0.45;
    if (big) me.heavy = 3;
    const from = new THREE.Vector3(w.pos.x, w.pos.y + 1.45, w.pos.z + me.side * 0.5);
    let best = null, score = Infinity;
    for (const o of s.all) {
      if (o.side === me.side || o.out()) continue;
      const dx = o.pos().x - w.pos.x, dz = (o.pos().z - w.pos.z) * me.side;
      // Ceux qui sont debout passent avant ceux qui sont accroupis.
      const value = Math.hypot(dx, dz) + Math.abs(Math.atan2(dx, dz)) * 6 + (o.low() ? 8 : 0);
      if (dz > 0 && value < score) (best = o), (score = value);
    }
    const to = best ? best.pos().clone().setY(best.pos().y + (best.low() ? 0.6 : 1.05)) : new THREE.Vector3(w.pos.x + Math.sin(w.facing) * 10, 1, w.pos.z + me.side * Math.abs(Math.cos(w.facing)) * 10);
    w.facing = Math.atan2(to.x - w.pos.x, to.z - w.pos.z);
    if (!w.hero.act && !w.hero.fall) w.hero.act = { ...EMOTES.lancer, t: 0 };
    const ammo = ballsOf(me.player);
    toss(s, from, to, me.side, { speed: ammo.speed * (big ? 0.72 : 1), r: ammo.r * (big ? 2 : 1), color: ammo.color ?? (me.side > 0 ? US[0] : THEM[0]), big });
  }
  const kinds = KINDS.map(([key]) => key);
  Object.assign(set, activity(ctx, {
    id: 'bataille', name: 'La bataille de boules de neige',
    inside: (x, z) => Math.abs(x - FX) < HALF + 2 && Math.abs(z - FZ) < DEEP + 2,
    spot: [FX, FZ - 8.5, 'Lancer une bataille de boules de neige', 'Jouer'],
    settings: [
      ['equipes', 'Équipes', TEAMS, 2], ['niveau', 'Niveau des deux équipes', LEVELS, 1], ['plan', 'Terrain tout fait', PLANS],
      ...KINDS, ['terrain', 'Taille du terrain', FIELDS, 1], ['boules', 'Boules', BALLS], ['duree', 'Durée', TIMES, 2],
    ],
    onSet: (key, value, chosen) => {
      if (key === 'plan') {
        if (!value) return null;
        // Un ensemble tout fait remplit les six lignes suivantes, que l'on peut encore retoucher.
        kinds.forEach((kind, i) => {
          chosen[kind] = value[i];
          want[kind] = KINDS[i][2][value[i]][1];
        });
      } else if (key === 'terrain') want.size = chosen.terrain;
      else if (kinds.includes(key)) (want[key] = value), (chosen.plan = 0);
      else return null;
      return build();
    },
    defis: [fight],
    swap: { title: 'Boules', names: BALLS.map((b) => b[0]), at: (p) => own.get(p.n) ?? set.chosen.boules, set: (p, i) => own.set(p.n, i) },
  }));
}
