// Le parc des pistes, un peu à l'écart de la fête : trois boucles de longueurs et de décors différents,
// avec leurs bosses, leurs collines, leurs tremplins, un pont et des arches. On y va par un portique.
import { THREE, mergeGeometries, mat, mesh, instanced, setInstance, rng, rocky, noise3, canvasTexture } from '../core.js';
import { COURSES, COURSES_GATE } from '../layout.js';
import { SolidGrid } from './physics.js';
import { paint, glow, box, cyl, ball, cone, put, group, beam, board, lamps, swag, bake, bakeByArea } from './kit.js';

const ORIGIN = COURSES;
const HALF = 3.5; // demi-largeur d'une piste
const SLOPE = 1.25; // largeur d'un talus par mètre de hauteur
const THICK = 0.5; // épaisseur du tablier d'un pont
const RADIUS = 205; // limite du parc
const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;

// Les points sont donnés autour du centre du parc. « u » : position le long de la boucle, de 0 à 1.
// Tremplins : [u, côté de la piste, élan] ; l'élan 1 fait un grand saut.
const DEFS = [
  {
    id: 'pres', name: 'Les Prés fleuris', music: 'comptine', ground: '#7cc85a', road: ['#e8c89a', '#fff8ea'], side: '#5aa844', banner: '#3f9e4d',
    points: [[-20, -6], [-24, -26], [-44, -36], [-66, -30], [-77, -8], [-72, 14], [-52, 25], [-30, 20]],
    bumps: [[0.56, 5, 4, 0.32]], hills: [[0.2, 34, 1.7]], kicks: [[0.705, 1.7, 0.55], [0.912, 1.7, 0.55]], arches: [0.14, 0.52, 0.76],
  },
  {
    id: 'canyon', name: 'Le Canyon rouge', music: 'western', ground: '#e2a064', road: ['#b9583a', '#ffd9a8'], side: '#a4492f', banner: '#b9432c',
    points: [[22, -10], [26, -46], [48, -67], [80, -65], [101, -40], [104, -6], [93, 25], [68, 36], [41, 29], [26, 13]],
    bumps: [[0.13, 6, 4, 0.38], [0.79, 4, 5, 0.45]], hills: [[0.33, 46, 3]], kicks: [[0.237, 1.7, 0.75], [0.51, -1.7, 0.9], [0.602, 1.7, 0.75]], arches: [0.08, 0.4, 0.7, 0.92],
  },
  {
    id: 'cimes', name: 'Les Cimes enneigées', music: 'flocons', ground: '#eef4fb', road: ['#7d93b4', '#ffffff'], side: '#dbe8f6', banner: '#2f6fb8',
    points: [[0, 40], [40, 56], [90, 62], [126, 34], [139, -14], [128, -60], [96, -90], [52, -92], [20, -90], [-8, -90], [-34, -91], [-50, -104], [-48, -124], [-30, -136],
      [-12, -130], [-8, -112], [-8, -90], [-8, -70], [-19, -55], [-45, -51], [-82, -56], [-112, -32], [-118, 12], [-96, 50], [-58, 63], [-22, 49]],
    bumps: [[0.04, 6, 5, 0.4], [0.93, 5, 4, 0.35]], hills: [[0.14, 80, 5], [0.27, 50, 3.4], [0.74, 56, 4], [0.83, 44, 3]], kicks: [[0.354, 1.7, 1], [0.698, -1.7, 1], [0.962, 1.7, 0.9]], arches: [0.1, 0.235, 0.33, 0.66, 0.9],
    // Le pont : la piste monte, tourne sur elle-même et repasse par-dessus son premier passage.
    bridge: { at: [-8, -90], after: 0.45, before: 0.7, height: 4.8, span: 26, rise: 80, fall: 44 },
  },
];

const cellKey = (i, j) => i * 100003 + j;
const CELL = 10;

// Une piste échantillonnée tous les mètres environ, avec son profil.
function layTrack(def, index, C = ORIGIN) {
  const curve = new THREE.CatmullRomCurve3(def.points.map(([x, z]) => new THREE.Vector3(C.x + x, 0, C.z + z)), true, 'centripetal');
  curve.arcLengthDivisions = 2000;
  const length = curve.getLength();
  const n = Math.ceil(length), step = length / n;
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  const samples = Array.from({ length: n }, (_, i) => {
    curve.getPointAt(i / n, p);
    curve.getTangentAt(i / n, t);
    const l = Math.hypot(t.x, t.z);
    return { x: p.x, z: p.z, tx: t.x / l, tz: t.z / l, s: i * step };
  });
  const track = { def, index, length, step, samples, bridge: null };
  if (def.bridge) {
    const b = def.bridge;
    const near = samples.filter((q) => q.s > b.after * length && q.s < b.before * length)
      .reduce((best, q) => (Math.hypot(q.x - C.x - b.at[0], q.z - C.z - b.at[1]) < Math.hypot(best.x - C.x - b.at[0], best.z - C.z - b.at[1]) ? q : best));
    const from = near.s - b.span / 2, to = near.s + b.span / 2;
    track.bridge = { from, to, start: from - b.rise, end: to + b.fall, height: b.height, cross: near.s };
  }
  // La hauteur de la piste à la distance « s » du départ.
  track.height = (s) => {
    s = ((s % length) + length) % length;
    let h = 0;
    for (const [u, count, len, amp] of def.bumps) {
      const d = s - u * length;
      if (d > 0 && d < count * len) h += amp * Math.sin((Math.PI * d) / len) ** 2;
    }
    for (const [u, len, top] of def.hills) {
      const d = s - u * length;
      if (d > 0 && d < len) h += top * Math.sin((Math.PI * d) / len) ** 2;
    }
    const b = track.bridge;
    if (b && s > b.start && s < b.end) h = Math.max(h, b.height * (s < b.from ? smooth(s, b.start, b.from) : s > b.to ? 1 - smooth(s, b.to, b.end) : 1));
    return h;
  };
  for (const q of samples) {
    const b = track.bridge;
    q.layer = b && q.s >= b.start && q.s <= b.end ? 1 : 0;
    q.h = track.height(q.s);
  }
  return track;
}

// ---------- Matières ----------
const roadPair = ([base, line]) => mat('#ffffff', {
  realColor: '#d0d0d0', rough: 0.9,
  map: canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)';
      g.fillRect(r() * w, r() * h, 2 + r() * 2, 2 + r() * 2);
    }
    g.fillStyle = line;
    g.fillRect(6, 0, 7, h);
    g.fillRect(w - 13, 0, 7, h);
    g.fillRect(w / 2 - 3, 20, 6, h / 2 - 24);
  }, [1, 1]),
});

function shape(parent, pos, pair, uv = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv ?? new Array((pos.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  return mesh(g, pair, { parent, cast: false });
}
// Deux triangles a-b-c et a-c-d.
const quad = (out, a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
const side = (q, v, y) => [q.x - q.tz * v, y, q.z + q.tx * v];

export class Courses {
  // « defs » et « origin » : une autre collection de pistes, ailleurs (la piste dessinée par le joueur).
  constructor(scene, { defs = DEFS, origin = ORIGIN, gate = true } = {}) {
    this.C = origin;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.solids = [];
    this.tracks = defs.map((def, i) => layTrack(def, i, origin));
    this.cells = new Map();
    for (const track of this.tracks) {
      for (const q of track.samples) {
        const key = cellKey(Math.floor(q.x / CELL), Math.floor(q.z / CELL));
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key).push({ ...q, track });
      }
    }
    this.best = new Map();
    this.kicks = [];
    this.spinning = [];

    const still = group(this.group);
    this.buildGround();
    for (const track of this.tracks) this.buildTrack(track, still);
    this.buildHub(still);
    if (defs === DEFS) {
      this.buildPres(still);
      this.buildCanyon(still);
      this.buildCimes(still);
    }
    this.buildHorizon();
    bakeByArea(still, 80);
    this.grid = new SolidGrid(this.solids);

    // Le portique d'entrée, dans la fête foraine.
    if (gate) {
      this.entry = group(scene, COURSES_GATE.x, 0, COURSES_GATE.z, Math.atan2(-COURSES_GATE.x, -COURSES_GATE.z));
      this.entrySolids = this.gate(this.entry, COURSES_GATE, 'Parc des pistes', '#3f9e4d');
      bake(this.entry, { cast: true });
    }
    this.exitAt = { x: this.C.x - 13, z: this.C.z + 9 };
  }

  // ---------- Le sol ----------
  // Pour chaque piste proche, le point le plus proche (la montée du pont compte à part du passage dessous).
  around(x, z) {
    const best = this.best;
    best.clear();
    const i0 = Math.floor(x / CELL), j0 = Math.floor(z / CELL);
    for (let i = i0 - 1; i <= i0 + 1; i++) {
      for (let j = j0 - 1; j <= j0 + 1; j++) {
        for (const q of this.cells.get(cellKey(i, j)) ?? []) {
          const d = (q.x - x) ** 2 + (q.z - z) ** 2, key = q.track.index * 2 + q.layer;
          const old = best.get(key);
          if (!old || d < old.d) best.set(key, { q, d });
        }
      }
    }
    return best.values();
  }

  // Hauteur du sol sous (x, z). « y » : hauteur des pieds, pour passer sous le pont ou dessus.
  floor(x, z, y = 0) {
    let top = 0;
    for (const { q } of this.around(x, z)) {
      const along = clamp((x - q.x) * q.tx + (z - q.z) * q.tz, -1, 1);
      const across = Math.abs((x - q.x) * -q.tz + (z - q.z) * q.tx);
      if (across > HALF + 8) continue;
      const s = q.s + along, h = q.track.height(s);
      if (h <= 0.001) continue;
      const b = q.track.bridge;
      if (q.layer && s > b.from && s < b.to) {
        if (across <= HALF && h <= y + 0.5) top = Math.max(top, h);
      } else if (across <= HALF) top = Math.max(top, h);
      else if (across < HALF + h * SLOPE) top = Math.max(top, h * (1 - (across - HALF) / (h * SLOPE)));
    }
    for (const k of this.kicks) {
      const u = (x - k.x) * k.dx + (z - k.z) * k.dz, v = (x - k.x) * -k.dz + (z - k.z) * k.dx;
      if (u >= 0 && u <= k.len && Math.abs(v) <= k.w / 2) top = Math.max(top, k.base + k.h * (u / k.len) ** 1.5);
    }
    return top;
  }

  // Le dessous du pont quand il est au-dessus de la tête, sinon rien.
  ceiling(x, z, y = 0) {
    let roof = Infinity;
    for (const { q } of this.around(x, z)) {
      const b = q.track.bridge;
      if (!q.layer || q.s < b.from - 1 || q.s > b.to + 1) continue;
      const across = Math.abs((x - q.x) * -q.tz + (z - q.z) * q.tx);
      if (across < HALF + 0.6 && b.height - THICK > y + 1) roof = Math.min(roof, b.height - THICK);
    }
    return roof;
  }

  // Franchit-on le bout d'un tremplin en le montant ?
  lip(x0, z0, x1, z1) {
    for (const k of this.kicks) {
      const u0 = (x0 - k.x) * k.dx + (z0 - k.z) * k.dz, u1 = (x1 - k.x) * k.dx + (z1 - k.z) * k.dz;
      if (u0 < k.len && u1 >= k.len && Math.abs((x1 - k.x) * -k.dz + (z1 - k.z) * k.dx) <= k.w / 2) return { slope: k.slope, max: k.max, quarter: false };
    }
    return null;
  }

  keepInside(p) {
    const dx = p.x - this.C.x, dz = p.z - this.C.z, far = Math.hypot(dx, dz);
    if (far > RADIUS) {
      p.x = this.C.x + (dx * RADIUS) / far;
      p.z = this.C.z + (dz * RADIUS) / far;
    }
  }

  // Distance jusqu'au bord de la piste la plus proche, talus compris.
  clear(x, z) {
    let best = Infinity;
    for (const track of this.tracks) {
      for (let i = 0; i < track.samples.length; i += 2) {
        const q = track.samples[i];
        const d = Math.hypot(q.x - x, q.z - z) - HALF - q.h * SLOPE;
        if (d < best) best = d;
      }
    }
    return best;
  }

  // Le nom et la musique du lieu où l'on est.
  place(pos) {
    if (Math.hypot(pos.x - this.C.x, pos.z - this.C.z) < 19) return { name: 'La place des pistes', music: 'kermesse' };
    let near = null, best = Infinity;
    for (const track of this.tracks) {
      for (let i = 0; i < track.samples.length; i += 4) {
        const d = (track.samples[i].x - pos.x) ** 2 + (track.samples[i].z - pos.z) ** 2;
        if (d < best) (best = d), (near = track);
      }
    }
    return { name: `${near.def.name} · ${Math.round(near.length / 10) * 10} m`, music: near.def.music };
  }

  // Où l'on arrive, côte à côte quand on est deux.
  arrival(i, count) {
    return { x: this.C.x + (count > 1 ? (i ? 1.3 : -1.3) : 0), z: this.C.z + 4, facing: Math.PI };
  }
  // Et où l'on revient dans la fête, devant le portique, dos à lui.
  back(i, count) {
    const l = Math.hypot(COURSES_GATE.x, COURSES_GATE.z), fx = -COURSES_GATE.x / l, fz = -COURSES_GATE.z / l;
    const off = count > 1 ? (i ? 1.3 : -1.3) : 0;
    return { x: COURSES_GATE.x + fx * 4 - fz * off, z: COURSES_GATE.z + fz * 4 + fx * off, facing: Math.atan2(fx, fz) };
  }

  // Passe-t-on sous un portique ? Renvoie « in », « out » ou rien.
  update(time, walker, active) {
    if (walker.course) for (const s of this.spinning) s.rotation.z = time * 0.7;
    const at = walker.course ? this.exitAt : COURSES_GATE;
    const d = Math.hypot(walker.pos.x - at.x, walker.pos.z - at.z);
    if (d > 3.5) walker.gateReady = true;
    if (!active || walker.gateReady === false || d > 1.6 || walker.pos.y > 1.5) return null;
    walker.gateReady = false;
    return walker.course ? 'out' : 'in';
  }

  // Un portique : deux mâts, une arche, des fanions lumineux et le nom. Renvoie ses obstacles.
  gate(g, at, title, color) {
    const wood = paint('#fff3df'), trim = paint(color);
    const solids = [];
    const ry = g.rotation.y;
    for (const s of [-1, 1]) {
      put(g, cyl(0.28, 0.36, 4.4, 12), wood, [s * 2.7, 2.2, 0]);
      for (let k = 0; k < 4; k++) put(g, cyl(0.34, 0.34, 0.36, 12), trim, [s * 2.7, 0.6 + k * 1.05, 0]);
      put(g, ball(0.45), glow('#ffd23f', 0.5, 2), [s * 2.7, 4.75, 0]);
      solids.push({ x: at.x + Math.cos(ry) * s * 2.7, z: at.z - Math.sin(ry) * s * 2.7, r: 0.42 });
    }
    put(g, new THREE.TorusGeometry(2.7, 0.17, 8, 30, Math.PI).scale(1, 0.55, 1), trim, [0, 4.4, 0]);
    lamps(g, Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI;
      return [Math.cos(a) * 2.7, 4.4 + Math.sin(a) * 1.48 + 0.22, 0];
    }));
    for (const turn of [0, Math.PI]) {
      const sign = board(title, color, 4.4, 1);
      sign.position.set(0, 4.3, turn ? -0.14 : 0.14);
      sign.rotation.y = turn;
      g.add(sign);
    }
    return solids;
  }

  // ---------- Construction ----------
  buildGround() {
    const size = 460, parts = 150;
    const g = new THREE.PlaneGeometry(size, size, parts, parts).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const colors = new Float32Array(p.count * 3);
    const tones = this.tracks.map((t) => new THREE.Color(t.def.ground));
    const hub = new THREE.Color('#f3d7a6');
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + this.C.x, z = p.getZ(i) + this.C.z;
      const w = this.tracks.map((track) => {
        let best = Infinity;
        for (let k = 0; k < track.samples.length; k += 5) best = Math.min(best, (track.samples[k].x - x) ** 2 + (track.samples[k].z - z) ** 2);
        return 1 / (best + 40) ** 2;
      });
      const total = w.reduce((a, b) => a + b, 0);
      c.setRGB(0, 0, 0);
      w.forEach((k, n) => { c.r += (tones[n].r * k) / total; c.g += (tones[n].g * k) / total; c.b += (tones[n].b * k) / total; });
      c.lerp(hub, 1 - smooth(Math.hypot(x - this.C.x, z - this.C.z), 17, 21));
      c.multiplyScalar(0.93 + noise3(x * 0.11, 1, z * 0.11) * 0.14).toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    mesh(g, mat('#ffffff', { vertexColors: true, realColor: '#c6c6c6', rough: 1 }), { parent: this.group, pos: [this.C.x, -0.02, this.C.z], cast: false });
  }

  buildTrack(track, still) {
    const { def, samples } = track;
    const n = samples.length, b = track.bridge;
    const top = [], uv = [], sides = [], deck = [];
    const onDeck = (s) => b && s >= b.from && s <= b.to;
    for (let i = 0; i < n; i++) {
      const p = samples[i], q = samples[(i + 1) % n];
      const lift = 0.05 + track.index * 0.004 + p.layer * 0.012;
      const va = (i * track.step) / 9, vb = ((i + 1) * track.step) / 9;
      quad(top, side(p, -HALF, p.h + lift), side(p, HALF, p.h + lift), side(q, HALF, q.h + lift), side(q, -HALF, q.h + lift));
      uv.push(0, va, 1, va, 1, vb, 0, va, 1, vb, 0, vb);
      if (onDeck(p.s) && onDeck(q.s)) {
        const lo = b.height - THICK;
        quad(deck, side(p, -HALF, lo), side(q, -HALF, lo), side(q, HALF, lo), side(p, HALF, lo));
        for (const v of [-HALF, HALF]) quad(deck, side(p, v, lo), side(p, v, p.h + lift), side(q, v, q.h + lift), side(q, v, lo));
      } else if (p.h > 0.02 || q.h > 0.02) {
        for (const s of [-1, 1]) quad(sides, side(p, s * HALF, p.h + lift), side(q, s * HALF, q.h + lift), side(q, s * (HALF + q.h * SLOPE), 0), side(p, s * (HALF + p.h * SLOPE), 0));
      }
      // Les bouts de la levée de terre, de part et d'autre du passage sous le pont.
      if (b && p.layer && onDeck(p.s) !== onDeck(q.s)) {
        const e = onDeck(p.s) ? q : p;
        quad(sides, side(e, -HALF - e.h * SLOPE, 0), side(e, -HALF, e.h), side(e, HALF, e.h), side(e, HALF + e.h * SLOPE, 0));
      }
    }
    const road = shape(this.group, top, roadPair(def.road), uv);
    if (road.geometry.attributes.normal.getY(0) < 0) {
      for (const m of [road.userData.pair.toon, road.userData.pair.real]) m.side = THREE.DoubleSide;
    }
    if (sides.length) shape(this.group, sides, mat(def.side, { rough: 1, side: THREE.DoubleSide }));
    if (b) {
      shape(this.group, deck, mat('#8a5a3b', { rough: 0.9, side: THREE.DoubleSide }));
      this.buildRails(track, still);
    }
    for (const [u, lane, power] of def.kicks) this.buildKicker(track, u, lane, power, still);
    for (const u of def.arches) this.buildArch(track, u * track.length, still);
    this.buildArch(track, this.startOf(track), still, true);
  }

  // L'arche de départ est celle qui fait face à la place.
  startOf(track) {
    return track.samples.reduce((best, q) => (Math.hypot(q.x - this.C.x, q.z - this.C.z) < Math.hypot(best.x - this.C.x, best.z - this.C.z) ? q : best)).s;
  }
  at(track, s) {
    const n = track.samples.length;
    return track.samples[((Math.round(s / track.step) % n) + n) % n];
  }

  buildRails(track, still) {
    const b = track.bridge;
    const wood = paint('#f4e0c0'), red = paint('#c0453a'), stone = paint('#b7c2d4', { rough: 0.9 });
    const low = b.height * 0.55;
    for (const v of [-HALF + 0.12, HALF - 0.12]) {
      let last = null;
      for (let s = b.start; s <= b.end; s += 0.7) {
        const q = this.at(track, s);
        if (q.h < low) { last = null; continue; }
        const at = side(q, v, q.h);
        this.solids.push({ x: at[0], z: at[2], r: 0.22, from: q.h - 1.1, h: q.h + 1.3 });
        if (last && Math.hypot(at[0] - last[0], at[2] - last[2]) < 2.1) continue;
        put(still, box(0.18, 1.15, 0.18), wood, [at[0], at[1] + 0.58, at[2]]);
        if (last) beam(still, [last[0], last[1] + 1.12, last[2]], [at[0], at[1] + 1.12, at[2]], 0.09, red);
        last = at;
      }
    }
    // Les piles, au pied du pont, de chaque côté du passage.
    for (const s of [b.from + 1, b.from + 6, b.to - 6, b.to - 1]) {
      const q = this.at(track, s);
      for (const v of [-HALF + 0.4, HALF - 0.4]) {
        const at = side(q, v, 0);
        put(still, cyl(0.42, 0.55, b.height - THICK, 10), stone, [at[0], (b.height - THICK) / 2, at[2]]);
        this.solids.push({ x: at[0], z: at[2], r: 0.55, h: b.height - 1.6 });
      }
    }
  }

  buildKicker(track, u, lane, power, still) {
    const q = this.at(track, u * track.length);
    const [x, , z] = side(q, lane, 0);
    const k = { x, z, dx: q.tx, dz: q.tz, len: 4, w: 2.8, h: 0.45 + 0.7 * power, base: q.h, slope: 0.78 * power, max: 10.5 * power };
    this.kicks.push(k);
    const g = group(still, x, q.h + 0.07, z, Math.atan2(q.tx, q.tz));
    const red = paint('#ff5a4e'), light = paint('#fff3df'), dark = paint('#7a3b2e');
    const parts = 8;
    for (let i = 0; i < parts; i++) {
      const a = (i / parts) * k.len, b = ((i + 1) / parts) * k.len;
      const ha = k.h * (a / k.len) ** 1.5, hb = k.h * (b / k.len) ** 1.5;
      const slat = put(g, box(k.w, 0.12, Math.hypot(b - a, hb - ha) + 0.02, 0.02), i % 2 ? red : light, [0, (ha + hb) / 2 - 0.04, (a + b) / 2]);
      slat.rotation.x = -Math.atan2(hb - ha, b - a);
      for (const s of [-1, 1]) put(g, box(0.14, Math.max(0.1, ha), b - a), dark, [s * (k.w / 2 - 0.08), ha / 2 - 0.05, (a + b) / 2]);
    }
    put(g, box(k.w, k.h, 0.14), dark, [0, k.h / 2 - 0.06, k.len - 0.08]);
    for (const s of [-1, 1]) put(g, ball(0.16), glow('#ffd23f', 0.6, 2.2), [s * (k.w / 2), k.h + 0.12, k.len]);
  }

  buildArch(track, s, still, start = false) {
    const q = this.at(track, s);
    const { def } = track;
    const ry = Math.atan2(q.tx, q.tz), R = HALF + 0.9;
    const g = group(still, q.x, q.h, q.z, ry);
    const posts = { pres: paint('#fff8ee'), canyon: paint('#8a5a34', { rough: 0.95 }), cimes: paint('#bfe4ff', { rough: 0.2, metal: 0.2 }) }[def.id] ?? paint('#fff8ee');
    const trim = paint(def.banner);
    for (const k of [-1, 1]) {
      const [px, , pz] = side(q, k * R, 0);
      put(g, cyl(0.3, 0.4, q.h + 4.4, 10), posts, [-k * R, 4.4 - (q.h + 4.4) / 2, 0]);
      put(g, ball(0.44), trim, [-k * R, 4.55, 0]);
      this.solids.push({ x: px, z: pz, r: 0.46 });
    }
    put(g, new THREE.TorusGeometry(R, 0.22, 8, 40, Math.PI).scale(1, 0.55, 1), def.id === 'canyon' ? posts : trim, [0, 4.4, 0]);
    const arc = (i, count, out = 0.3) => {
      const a = (i / count) * Math.PI;
      return [Math.cos(a) * (R + out), 4.4 + Math.sin(a) * (R * 0.55 + out), 0];
    };
    if (def.id === 'pres') {
      const tones = ['#ff6fa5', '#ffd23f', '#ffffff', '#b99bff'];
      for (let i = 0; i <= 30; i++) put(g, ball(0.24 + (i % 3) * 0.05), paint(tones[i % 4]), arc(i, 30, 0.12));
    } else lamps(g, Array.from({ length: 21 }, (_, i) => arc(i, 20)), def.id === 'canyon' ? ['#ffd27a', '#ff9a4a'] : ['#dff6ff', '#8fd8ff', '#c7b8ff'], 0.13);
    const title = start ? `${def.name} · ${Math.round(track.length / 10) * 10} m` : def.name;
    for (const turn of [0, Math.PI]) {
      const sign = board(title, def.banner, start ? 6.6 : 4.4, start ? 1.3 : 0.9);
      sign.position.set(0, start ? 6 : 5.9, turn ? -0.26 : 0.26);
      sign.rotation.y = turn;
      g.add(sign);
    }
  }

  // La place d'arrivée : des chemins vers les trois départs, le portique du retour et des fanions.
  buildHub(still) {
    const paving = paint('#e7bd8c', { rough: 0.9 });
    put(still, cyl(16, 16, 0.08, 56), paving, [this.C.x, 0, this.C.z]);
    for (const track of this.tracks) {
      const q = this.at(track, this.startOf(track));
      const dx = q.x - this.C.x, dz = q.z - this.C.z, d = Math.hypot(dx, dz);
      const len = d - 14 - HALF;
      if (len > 0) put(still, box(4.4, 0.06, len, 0.02), paving, [this.C.x + (dx / d) * (14 + len / 2), 0.02, this.C.z + (dz / d) * (14 + len / 2)], [0, Math.atan2(dx, dz), 0]);
      // Des chevrons aux couleurs de la piste montrent le chemin de son départ.
      for (const r of [6.5, 8.6, 10.7]) {
        for (const k of [-1, 1]) {
          const chevron = group(still, this.C.x + (dx / d) * r, 0.07, this.C.z + (dz / d) * r, Math.atan2(dx, dz));
          put(chevron, box(1.7, 0.04, 0.45, 0.01), paint(track.def.banner), [k * 0.6, 0, 0], [0, k * 0.7, 0]);
        }
      }
    }
    const home = group(still, this.C.x - 13, 0, this.C.z + 9, Math.atan2(13, -9));
    this.solids.push(...this.gate(home, { x: this.C.x - 13, z: this.C.z + 9 }, 'Retour à la fête', '#e0486f'));
    const posts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.31;
      const x = this.C.x + Math.sin(a) * 16.6, z = this.C.z + Math.cos(a) * 16.6;
      posts.push([x, 3.8, z]);
      if (this.clear(x, z) < 0.6) continue;
      put(still, cyl(0.1, 0.14, 3.8, 8), paint('#4b3f7a'), [x, 1.9, z]);
      put(still, ball(0.28), glow('#ffe9a8', 0.3, 1.8), [x, 3.95, z]);
      this.solids.push({ x, z, r: 0.22 });
    }
    lamps(still, posts.flatMap((a, i) => swag(a, posts[(i + 1) % posts.length], 11, 0.7)));
  }

  // Des emplacements libres autour d'une piste, à distance des autres et de la place.
  scatter(track, count, seed, { near = 2, far = 22, room = 1 } = {}) {
    const r = rng(seed), out = [];
    for (let tries = 0; out.length < count && tries < count * 14; tries++) {
      const q = track.samples[Math.floor(r() * track.samples.length)];
      const v = (r() < 0.5 ? -1 : 1) * (HALF + q.h * SLOPE + near + r() * r() * far);
      const [x, , z] = side(q, v, 0);
      if (Math.hypot(x - this.C.x, z - this.C.z) < 20 + room || this.clear(x, z) < near * 0.8 + room) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < room * 1.6)) continue;
      out.push({ x, z, s: 0.75 + r() * 0.6, ry: r() * Math.PI * 2, c: r() });
    }
    return out;
  }
  plant(spots, geo, pair, { r = 0, y = 0, color = null, cast = true } = {}) {
    const m = instanced(geo, pair, spots.length, { parent: this.group, cast });
    const c = new THREE.Color();
    spots.forEach((p, i) => {
      setInstance(m, i, p.x, y * p.s, p.z, p.s, p.s, p.s, 0, p.ry, 0);
      if (color) m.setColorAt(i, c.set(color[Math.floor(p.c * color.length) % color.length]));
      if (r) this.solids.push({ x: p.x, z: p.z, r: r * p.s });
    });
    return m;
  }

  buildPres(still) {
    const track = this.tracks[0];
    const trees = this.scatter(track, 80, 11, { near: 2.4, far: 18, room: 1.6 });
    this.plant(trees, cyl(0.22, 0.34, 2.6, 7).translate(0, 1.3, 0), mat('#a8663f', { realColor: '#4a3526', rough: 1 }), { r: 0.45 });
    const blob = (x, y, z, s) => new THREE.SphereGeometry(s, 11, 8).translate(x, y, z);
    this.plant(trees, mergeGeometries([blob(0, 3.6, 0, 1.6), blob(1, 3, 0.3, 1), blob(-0.9, 3.1, -0.4, 1.05), blob(0.1, 4.7, -0.1, 0.95)]),
      mat('#ffffff', { rough: 0.95 }), { color: ['#3fbf63', '#56cc58', '#2fae72', '#79d24f', '#ff9ac4'] });
    this.plant(this.scatter(track, 420, 12, { near: 0.4, far: 9, room: 0.25 }), new THREE.IcosahedronGeometry(0.2, 1).scale(1, 0.7, 1), mat('#ffffff', { rough: 0.7 }),
      { y: 0.14, color: ['#ff6fa5', '#ffd23f', '#ffffff', '#b99bff', '#ff8a4c'], cast: false });
    const sheep = this.scatter(track, 14, 13, { near: 3, far: 10, room: 2 });
    const wool = mergeGeometries([blob(0, 0.75, 0, 0.55), blob(0, 0.8, 0.35, 0.42), blob(0, 0.8, -0.35, 0.42)]);
    this.plant(sheep, wool, mat('#fff8ee', { realColor: '#d9d2c5', rough: 1 }), { r: 0.75 });
    this.plant(sheep, mergeGeometries([blob(0, 0.95, 0.85, 0.24), ...[[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]].map(([x, z]) => cyl(0.08, 0.08, 0.4, 6).translate(x, 0.2, z))]),
      mat('#3d3350', { realColor: '#2b2622', rough: 0.9 }));
    this.plant(this.scatter(track, 12, 14, { near: 1.6, far: 6, room: 1.8 }), cyl(0.8, 0.8, 1.2, 18).rotateZ(Math.PI / 2), mat('#f2c84b', { realColor: '#a8893f', rough: 1 }), { r: 0.85, y: 0.8 });
    // Un moulin au milieu de la boucle.
    const x = this.C.x - 52, z = this.C.z - 8;
    put(still, cyl(1.9, 2.8, 8.5, 14), paint('#fff1de'), [x, 4.25, z]);
    put(still, cone(2.5, 2.6, 14), paint('#d8476a'), [x, 9.8, z]);
    put(still, box(1.1, 2, 0.2), paint('#6b4226'), [x + 2.66, 1, z], [0, Math.PI / 2, 0]);
    this.solids.push({ x, z, r: 2.9, tall: 11 });
    const hub = group(this.group, x + 2.4, 8, z, Math.PI / 2);
    const sails = group(hub);
    put(sails, cyl(0.35, 0.35, 0.7, 10).rotateX(Math.PI / 2), paint('#6b4226'), [0, 0, 0]);
    for (let k = 0; k < 4; k++) {
      const arm = group(sails);
      arm.rotation.z = (k * Math.PI) / 2;
      put(arm, box(0.18, 4.6, 0.12), paint('#8a5a34'), [0, 2.4, 0]);
      put(arm, box(1.1, 3.6, 0.08), paint('#fff8ee'), [0.6, 2.8, 0]);
    }
    this.spinning.push(sails);
  }

  buildCanyon(still) {
    const track = this.tracks[1];
    const trunk = (x, y, h, r = 0.34) => mergeGeometries([cyl(r, r, h, 9).translate(x, y + h / 2, 0), new THREE.SphereGeometry(r, 9, 6).translate(x, y + h, 0)]);
    const arm = (s, y) => [cyl(0.2, 0.2, 0.9, 8).rotateZ(Math.PI / 2).translate(s * 0.6, y, 0), trunk(s * 1.02, y - 0.1, 1.3, 0.22)];
    this.plant(this.scatter(track, 70, 21, { near: 1.8, far: 20, room: 1.4 }), mergeGeometries([trunk(0, 0, 3.4), ...arm(-1, 1.6), ...arm(1, 2.2)]),
      mat('#3f9e5a', { realColor: '#4c6b3c', rough: 0.95 }), { r: 0.6 });
    this.plant(this.scatter(track, 110, 22, { near: 1.4, far: 24, room: 1.3 }), rocky(new THREE.IcosahedronGeometry(1, 2), 0.6, 1.6, 3).scale(1, 0.7, 1),
      mat('#c9653f', { realColor: '#8a4a32', rough: 1 }), { r: 0.85, y: 0.35 });
    this.plant(this.scatter(track, 60, 23, { near: 0.6, far: 12, room: 0.5 }), rocky(new THREE.IcosahedronGeometry(0.4, 2), 0.9, 5, 9), mat('#d9b071', { realColor: '#8a7048', rough: 1 }), { y: 0.3, cast: false });
    // De grandes mesas de pierre rouge au cœur de la boucle et au-delà.
    const mesa = (x, z, r, h, seed) => {
      for (const [k, tall, color] of [[1, 0.55, '#b4502f'], [0.78, 0.3, '#cf6b3d'], [0.66, 0.15, '#e08a52']]) {
        const base = k === 1 ? 0 : k === 0.78 ? h * 0.55 : h * 0.85;
        put(still, rocky(new THREE.CylinderGeometry(r * k * 0.86, r * k, h * tall, 18, 4), 0.14, 0.45, seed), paint(color, { rough: 1 }), [x, base + (h * tall) / 2, z]);
      }
      this.solids.push({ x, z, r: r * 1.02, tall: h });
    };
    mesa(this.C.x + 62, this.C.z - 20, 9, 13, 4);
    mesa(this.C.x + 74, this.C.z + 2, 5.5, 8, 5);
    mesa(this.C.x + 50, this.C.z - 36, 4.2, 6, 6);
    // Un château d'eau de western.
    const x = this.C.x + 58, z = this.C.z + 14;
    for (const [a, b] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) beam(still, [x + a * 1.25, 0, z + b * 1.25], [x + a, 5.4, z + b], 0.18, paint('#6b4226'));
    put(still, cyl(2.5, 2.5, 3, 16), paint('#a8663f'), [x, 6.9, z]);
    for (const y of [5.9, 6.9, 7.9]) put(still, new THREE.TorusGeometry(2.52, 0.08, 6, 24).rotateX(Math.PI / 2), paint('#3d2c22'), [x, y, z]);
    put(still, cone(2.9, 1.5, 16), paint('#7a3b2e'), [x, 9.15, z]);
    this.solids.push({ x, z, r: 2.6, tall: 10 });
  }

  buildCimes() {
    const track = this.tracks[2];
    const pines = this.scatter(track, 300, 31, { near: 2.2, far: 30, room: 1.5 });
    this.plant(pines, cyl(0.2, 0.3, 1.2, 7).translate(0, 0.6, 0), mat('#7a4a33', { realColor: '#43301f', rough: 1 }), { r: 0.45 });
    const layer = (r, h, y) => cone(r, h, 10).translate(0, y, 0);
    this.plant(pines, mergeGeometries([layer(1.55, 2.2, 1.9), layer(1.2, 2, 3.1), layer(0.82, 1.8, 4.3)]), mat('#ffffff', { rough: 0.95 }),
      { color: ['#2f7d5f', '#3b8f6a', '#27694f', '#7fb6a4'] });
    this.plant(pines, mergeGeometries([layer(0.85, 0.7, 3), layer(0.66, 0.66, 4.05), layer(0.42, 0.8, 5)]), mat('#ffffff', { realColor: '#e8eef5', rough: 0.8 }), { cast: false });
    const men = this.scatter(track, 18, 32, { near: 1.4, far: 6, room: 1.2 });
    const b = (y, s) => new THREE.SphereGeometry(s, 12, 9).translate(0, y, 0);
    this.plant(men, mergeGeometries([b(0.55, 0.62), b(1.38, 0.44), b(2, 0.3)]), mat('#ffffff', { realColor: '#e4eaf0', rough: 0.85 }), { r: 0.65 });
    this.plant(men, mergeGeometries([cyl(0.34, 0.34, 0.05, 14).translate(0, 2.24, 0), cyl(0.2, 0.22, 0.36, 12).translate(0, 2.44, 0)]), mat('#3d3350', { realColor: '#23201f', rough: 0.8 }), { cast: false });
    this.plant(men, cone(0.07, 0.34, 8).rotateX(Math.PI / 2).translate(0, 2.02, 0.42), mat('#ff8a3c', { rough: 0.7 }), { cast: false });
    this.plant(this.scatter(track, 90, 33, { near: 0.8, far: 8, room: 0.6 }), new THREE.OctahedronGeometry(0.3, 0).scale(1, 2.4, 1), mat('#bfe9ff', { rough: 0.15, glow: [0.15, 0.9], emissive: '#4aa8ff' }),
      { y: 0.5, cast: false });
  }

  // Une couronne de montagnes ferme le paysage.
  buildHorizon() {
    const A = 180, R = 8, inner = 214, outer = 330;
    const pos = [], colors = [];
    const rock = new THREE.Color('#7f8fb8'), snow = new THREE.Color('#f4f8ff'), foot = new THREE.Color('#5f9a6a');
    const c = new THREE.Color();
    const point = (i, j) => {
      const a = ((i % A) / A) * Math.PI * 2, d = inner + (j / R) * (outer - inner);
      const x = this.C.x + Math.sin(a) * d, z = this.C.z + Math.cos(a) * d;
      const peak = noise3(x * 0.017, 3.1, z * 0.017) * 0.75 + noise3(x * 0.05, 8, z * 0.05) * 0.25;
      return [x, -1 + Math.sin((Math.PI * j) / R) * (8 + peak * peak * 90), z];
    };
    const tone = (p) => c.copy(foot).lerp(rock, smooth(p[1], 4, 22)).lerp(snow, smooth(p[1], 28, 42));
    for (let i = 0; i < A; i++) {
      for (let j = 0; j < R; j++) {
        const corners = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          pos.push(...corners[k]);
          tone(corners[k]);
          colors.push(c.r, c.g, c.b);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    mesh(g, mat('#ffffff', { vertexColors: true, realColor: '#c9ccd4', rough: 1, side: THREE.DoubleSide }), { parent: this.group, cast: false, receive: false });
    const cloud = mergeGeometries([[0, 0, 0, 7], [7, -1, 1, 5], [-7, -1.5, 0, 5.4], [2, 3, -1, 5]].map(([x, y, z, s]) => new THREE.SphereGeometry(s, 12, 9).translate(x, y, z)));
    const r = rng(44);
    const sky = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + r() * 0.3, d = 90 + r() * 170;
      return { x: this.C.x + Math.sin(a) * d, z: this.C.z + Math.cos(a) * d, s: 0.7 + r() * 0.8, ry: r() * 6, c: r(), y: 52 + r() * 40 };
    });
    const m = instanced(cloud, mat('#ffffff', { realColor: '#e8edf5', rough: 1, emissive: '#3a4260', glow: [0.15, 0.1] }), sky.length, { parent: this.group, cast: false });
    sky.forEach((p, i) => setInstance(m, i, p.x, p.y, p.z, p.s, p.s * 0.6, p.s, 0, p.ry, 0));
  }
}
