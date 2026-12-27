// Le Colisée : arc de Constantin, tour de l'amphithéâtre, attique, arène et souterrains.
import { Builder, FLAG } from '../track.js';
import * as K from './m-commun.js';
import { dress } from './dress.js';

const { THREE, V } = K;

// Demi-axes : façade, anneau intérieur et arène.
const OUT = [86, 70], IN = [74, 58], PIT = [44, 28];
const oval = ([a, b], deg) => {
  const t = (deg * Math.PI) / 180;
  return [a * Math.sin(t), b * Math.cos(t)];
};

function track() {
  const b = new Builder(-118, 3.2, 134, 180).straight(18, 0, FLAG.STATION);
  b.spline([
    [-118, 3.4, 96], [-118, 3.8, 62, { m: 'arch', v: 7 }], [-118, 4, 44], [-118, 4.6, 26],
    // Le tour complet, à hauteur des arcades.
    [-116, 7, 2, { m: 'around', v: 13 }], [-108, 10, -26],
    ...K.ring(0, 0, 108, 92, 242, -80, 11, 29, 11),
    [-102, 36, 6, { m: 'climb', v: 11 }], [-97, 44, -20], [-84, 52, -36],
    // Sur l'attique, au-dessus de la façade intacte.
    [-66, 53, -46, { m: 'attic', v: 10 }],
    ...K.ring(0, 0, OUT[0], OUT[1], -125, -205, 53, 53, 5),
    // Le plongeon dans l'arène.
    [44, 49, -55, { m: 'dive', v: 0 }], [54, 38, -36], [48, 22, -24], [33, 11, -22], [14, 6.4, -23, { v: 10 }],
    [-10, 6.8, -23], [-27, 9.4, -13], [-31, 10, 3], [-25, 7.4, 11], [-18, 4.7, 12], [-10, 4.5, 12, { m: 'arena' }],
  ], { v: 9 });
  b.loop(8, 5);
  b.spline([
    [6, 4.5, 7, { v: 9 }], [20, 4.5, 8], [30, 4.5, 2], [31, 4.5, -7], [22, 4.5, -13], [6, 4.4, -15], [-10, 4, -16], [-25, 3.4, -16], [-34, 2.8, -13], [-35, 2.2, -10],
    // Sous l'arène.
    [-28, 1.6, -9, { m: 'below', v: 7 }], [-18, -1, -9], [-6, -3.8, -9], [8, -4, -9, { m: 'cells', v: 5.5 }], [19, -4, -9],
    [27, -4, -7], [30.5, -4, 0, { m: 'lions' }], [27, -4, 7], [19, -4, 9], [8, -4, 9], [-6, -3.8, 9], [-17, -1, 8.6, { v: 8 }], [-27, 2.6, 4],
    // La porte Triomphale.
    [-36, 3, 0.5, { m: 'porta' }], [-48, 3, 0], [-62, 3, 0], [-76, 3, 0], [-92, 3, 0],
    [-102, 3, 6, { m: 'return', v: 9 }], [-108.5, 3.2, 22], [-108.5, 3.4, 40], [-108.5, 3.4, 56], [-108.5, 3.2, 80],
  ], { v: 9 });
  return b.arrive();
}

export default {
  id: 'colisee',
  name: 'Le Colisée',
  about: 'L’arc de Constantin, le tour des arcades, l’arène vue d’en haut, puis les couloirs cachés sous le sable.',
  merveille: 'Italie, Rome',
  track,
  theme: {
    seed: 137, rail: '#c8342c', spine: '#6a4a2a', realRail: '#8a2a20', realSpine: '#4a3420', accent: '#8a2a20',
    trail: 'poussiere', beads: ['#ffd890', '#ff9a5a'],
    cars: ['#a8201c', '#e8b83a', '#a8201c', '#e8b83a', '#a8201c'], real: { paint: '#7a1410', accent: '#d8a840' },
  },
  look: {
    top: '#3f78c8', hor: '#ffdcae', bot: '#d8b48a', sun: '#ffd9a0', dir: [0.55, 0.42, 0.6], sunI: 3,
    hs: '#dce8ff', hg: '#a87a50', hi: 1, fog: '#eccfae', near: 240, far: 900, env: 0.6, exposure: 0.95, bloom: 0.3, clouds: 0.45, glow: 0.2,
  },
  zones: [
    { mark: 'arch', name: 'L’arc de Constantin' }, { mark: 'around', name: 'Le tour de l’amphithéâtre' }, { mark: 'attic', name: 'Sur l’attique' },
    { mark: 'dive', name: 'Le plongeon' }, { mark: 'arena', name: 'L’arène' }, { mark: 'below', name: 'Les souterrains' }, { mark: 'lions', name: 'La salle des fauves' },
    { mark: 'porta', name: 'La porte Triomphale' }, { mark: 'return', name: 'Le retour par le forum' },
  ],
  ambience: { birds: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    w.ground = () => 0;
    const travertine = K.skin(K.stone({ base: '#dcc49a', joint: '#9a805c', rows: 9, cols: 4, seed: 41, vary: 0.24, moss: '#6a5a3a' }));
    const brick = K.skin(K.stone({ base: '#b9764c', joint: '#8a6a50', rows: 18, cols: 7, seed: 42, vary: 0.3, gap: 2 }));
    const tuff = K.skin(K.stone({ base: '#bfa075', joint: '#80684a', rows: 8, cols: 3, seed: 43, vary: 0.3, gap: 5, round: 10 }));
    const marble = K.skin(K.stone({ base: '#eadfca', joint: '#b8a88c', rows: 10, cols: 5, seed: 44, vary: 0.14 }), { rough: 0.6 });
    const sand = K.skin(K.veined('#d8bc88', '#b8945c', 45, 120), { rough: 1 });
    const wood = K.skin(K.stone({ base: '#8a5c38', joint: '#4a301c', rows: 16, cols: 2, seed: 46, gap: 3, round: 1 }));
    const dark = K.plain('#2a1c14', { rough: 1 });

    // ---------- Le sol, ouvert sur les souterrains ----------
    const ellipse = (r, n = 96) => Array.from({ length: n }, (_, i) => {
      const [x, z] = oval(r, (i / n) * 360);
      return new THREE.Vector2(x, -z);
    });
    const sheet = (points, holes, y, pair, unit) => {
      const shape = new THREE.Shape(points);
      for (const h of holes) shape.holes.push(new THREE.Path(h));
      return K.put(w, K.metric(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0), unit), pair, { cast: false });
    };
    const square = (s) => [[-s, -s], [s, -s], [s, s], [-s, s]].map(([x, y]) => new THREE.Vector2(x, y));
    sheet(square(700), [ellipse(PIT)], 0, K.skin(K.veined('#b9a684', '#8a7656', 47, 130), { rough: 1 }), 16);
    sheet(ellipse([104, 88]), [ellipse(PIT)], 0.05, K.skin(K.stone({ base: '#a89c88', joint: '#6a604e', rows: 7, cols: 7, seed: 48, gap: 6, round: 18 })), 9);
    sheet(ellipse(PIT), [], -7, K.skin(K.veined('#8a7050', '#5a4630', 49, 100), { rough: 1 }), 8);
    // Le mur du podium et le mur de la fosse.
    const band = (r, y0, y1, pair, from = 0, to = 360, seg = 120, unit = 5) => {
      const pos = [], uv = [], idx = [];
      let run = 0, last = oval(r, from);
      const n = Math.max(2, Math.ceil((seg * (to - from)) / 360));
      for (let i = 0; i <= n; i++) {
        const [x, z] = oval(r, from + ((to - from) * i) / n);
        run += Math.hypot(x - last[0], z - last[1]);
        last = [x, z];
        pos.push(x, y0, z, x, y1, z);
        uv.push(run / unit, y0 / unit, run / unit, y1 / unit);
        if (i < n) {
          const a = i * 2;
          idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      for (const m of [pair.toon, pair.real]) m.side = THREE.DoubleSide;
      return K.put(w, g, pair);
    };
    // Aux deux bouts du grand axe, le passage reste ouvert.
    const arcs = [[96, 264], [276, 444]];
    for (const [a, b] of arcs) band(PIT, 0, 4.2, marble, a, b);
    band([PIT[0] - 0.05, PIT[1] - 0.05], -7, 0.05, K.skin(K.stone({ base: '#a07a52', joint: '#604830', rows: 10, cols: 5, seed: 50 })));

    // ---------- Les gradins ----------
    const STEPS = 13;
    const tier = K.skin(K.stone({ base: '#c6ad84', joint: '#8a7454', rows: 10, cols: 4, seed: 51, vary: 0.3 }), { side: THREE.DoubleSide });
    const radius = (k) => [PIT[0] + (IN[0] - PIT[0]) * k, PIT[1] + (IN[1] - PIT[1]) * k];
    const height = (k) => 4.2 + 25 * Math.min(1, Math.max(0, k));
    for (const [from, to] of arcs) {
      for (let i = 0; i < STEPS; i++) {
        const k0 = i / STEPS, k1 = (i + 1) / STEPS, y = height(k1);
        // Les gradins sont plus ruinés vers le sud.
        const pieces = i > 8 ? [[from, from + 62], [from + 80, to - 40], [to - 24, to]] : [[from, to]];
        for (const [a, b] of pieces) {
          band(radius(k0), height(k0), y, tier, a, b, 110);
          const pos = [], uv = [], idx = [];
          const n = Math.max(2, Math.ceil((110 * (b - a)) / 360));
          for (let j = 0; j <= n; j++) {
            const deg = a + ((b - a) * j) / n;
            for (const r of [radius(k0), radius(k1)]) {
              const [x, z] = oval(r, deg);
              pos.push(x, y, z);
              uv.push(x / 5, z / 5);
            }
            if (j < n) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 2, j * 2 + 1, j * 2 + 3);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          g.setIndex(idx);
          g.computeVertexNormals();
          K.put(w, g, tier);
        }
      }
    }
    // Les murs des passages du grand axe.
    for (const s of [-1, 1]) {
      for (const z of [-7.2, 7.2]) {
        const g = K.wall(31, 14, 1.4, [{ x: 0, y: 0, w: 3.4, h: 6, kind: 'round' }]);
        K.put(w, g, brick).position.set(s * 59, 0, z);
      }
      K.put(w, K.block(30, 1, 15.6, 4), brick).position.set(s * 59.5, 14.4, 0);
    }

    // ---------- La façade : des travées d'arcades répétées autour de l'ovale ----------
    const around = (r, spacing) => {
      // Des travées régulières, l'une d'elles juste dans l'axe de la porte.
      const pts = [], n = 720;
      let run = 0, last = oval(r, 270);
      const list = [];
      for (let i = 0; i <= n; i++) {
        const deg = 270 + (i / n) * 360;
        const p = oval(r, deg);
        run += Math.hypot(p[0] - last[0], p[1] - last[1]);
        last = p;
        list.push({ deg: deg % 360, run });
      }
      const count = Math.round(run / spacing), step = run / count;
      for (let k = 0, i = 0; k < count; k++) {
        while (list[i].run < k * step) i++;
        const deg = list[i].deg;
        const [x, z] = oval(r, deg), [x1, z1] = oval(r, deg + 0.5), [x0, z0] = oval(r, deg - 0.5);
        pts.push({ x, z, deg, ry: Math.atan2(-(z1 - z0), x1 - x0), width: step });
      }
      return pts;
    };
    const bayParts = (width, h, open, kind) => {
      const parts = [K.wall(width + 0.15, h, 2.6, [{ x: 0, y: kind ? 1.2 : 0, w: open, h: h - 3.4 - (kind ? 0.6 : 0), kind: 'round' }])];
      for (const s of [-1, 1]) parts.push(K.at(K.column(h - 1.6, 0.42, kind ?? 'doric', 8), (s * width) / 2, 0, 1.45));
      parts.push(K.block(width + 0.4, 0.9, 3.4, 4).translate(0, h - 0.45, 0), K.block(width + 0.2, 0.4, 3, 4).translate(0, h - 1.2, 0));
      return K.weld(parts);
    };
    const outer = around(OUT, 6.4), inner = around(IN, 6.2);
    const bw = outer[0].width;
    const levels = [bayParts(bw, 11, 4.2, null), bayParts(bw, 11, 4, 'corinth'), bayParts(bw, 11, 4, 'corinth')];
    const attic = K.weld([K.block(bw + 0.15, 15, 2.2, 4).translate(0, 7.5, 0), K.block(0.9, 13.4, 0.5, 4).translate(bw / 2, 6.9, 1.2), K.block(bw + 0.5, 1.1, 3.3, 4).translate(0, 14.6, 0), K.block(1.5, 2, 0.15, 2).translate(0, 8.4, 1.15)]);
    const niche = K.block(1.2, 1.6, 0.2, 2).translate(0, 8.4, 1.18);
    const whole = outer.filter((p) => p.deg >= 108 && p.deg <= 252);
    levels.forEach((g, i) => w.scatter(g, travertine, whole.map((p) => ({ x: p.x, y: i * 11, z: p.z, ry: p.ry })), { sector: 400 }));
    w.scatter(attic, travertine, whole.map((p) => ({ x: p.x, y: 33, z: p.z, ry: p.ry })), { sector: 400 });
    w.scatter(niche, dark, whole.filter((_, i) => i % 2).map((p) => ({ x: p.x, y: 33, z: p.z, ry: p.ry })), { sector: 400, cast: false });
    // L'anneau intérieur, resté nu après la chute de la façade au sud.
    const bw2 = inner[0].width;
    const low = bayParts(bw2, 10, 3.9, null);
    const ruin = inner.filter((p) => !(p.deg >= 110 && p.deg <= 250));
    for (let i = 0; i < 3; i++) w.scatter(low, brick, ruin.filter((p, k) => i < 2 || (k * 7) % 11 > 2).map((p) => ({ x: p.x, y: i * 10, z: p.z, ry: p.ry })), { sector: 400 });
    for (let i = 0; i < 2; i++) w.scatter(low, brick, inner.filter((p) => p.deg >= 110 && p.deg <= 250).map((p) => ({ x: p.x, y: i * 10, z: p.z, ry: p.ry })), { sector: 400 });
    // Les éperons de brique qui soutiennent la façade cassée.
    for (const deg of [106.5, 253.5]) {
      const [x, z] = oval(OUT, deg);
      const profile = new THREE.Shape([[0, 0], [20, 0], [12, 14], [5, 30], [1.5, 45], [0, 45]].map(([px, py]) => new THREE.Vector2(px, py)));
      const g = K.metric(new THREE.ExtrudeGeometry(profile, { depth: 3, bevelEnabled: false }).translate(0, 0, -1.5), 4);
      const m = K.put(w, g, brick);
      const [x1, z1] = oval(OUT, deg + (deg > 180 ? 1 : -1));
      m.position.set(x, 0, z);
      m.rotation.y = Math.atan2(-(z1 - z), x1 - x);
    }
    // La corniche à corbeaux et les mâts du velum.
    w.scatter(new THREE.BoxGeometry(0.5, 0.7, 1.2), travertine, whole.flatMap((p) => [-1.6, 1.6].map((d) => ({ x: p.x + Math.cos(p.ry) * d + Math.sin(p.ry) * 1.7, y: 45.3, z: p.z - Math.sin(p.ry) * d + Math.cos(p.ry) * 1.7, ry: p.ry }))), { sector: 400, cast: false });

    // Les caméras extérieures passent par-dessus la pierre.
    (w.masses ||= []).push({
      push(pos) {
        const k = Math.hypot(pos.x / OUT[0], pos.z / OUT[1]);
        if (k > 1.06 || k < 0.6 || (Math.abs(pos.z) < 6 && pos.y < 9)) return;
        const top = k > 0.94 ? 50 : height((Math.hypot(pos.x / IN[0], pos.z / IN[1]) - PIT[0] / IN[0]) / (1 - PIT[0] / IN[0])) + 3;
        if (pos.y < top) pos.y = top;
      },
    });
    w.blocked = (p) => Math.hypot(p.x / OUT[0], p.z / OUT[1]) < 1.12 && p.y < 60;

    // ---------- L'arène : plancher, souterrains à ciel ouvert, gladiateurs ----------
    const half = Array.from({ length: 49 }, (_, i) => {
      const [x, z] = oval(PIT, 8 + (i / 48) * 164);
      return new THREE.Vector2(x, -z);
    });
    sheet(half, [], 0.02, wood, 6);
    sheet(half.map((p) => p.clone().multiplyScalar(0.94)), [], 0.08, sand, 8);
    const walls = [];
    for (const z of [-22, -13.8, -4.5, 4.5, 13.8, 22]) {
      const reach = PIT[0] * Math.sqrt(Math.max(0, 1 - (z / PIT[1]) ** 2)) - 1;
      for (let x = -reach; x < Math.min(reach, 9); x += 2.2) {
        if (!w.clear(x, -1, z, 2.3) || !w.clear(x, -3.5, z, 2.3) || !w.clear(x, 1.5, z, 2)) continue;
        // Une porte basse de loin en loin.
        if (Math.floor((x + 60) / 2.2) % 5 === 2) continue;
        walls.push({ x, y: -3.7, z, s: 1 });
      }
    }
    w.scatter(K.block(2.3, 6.6, 1, 3), brick, walls);
    // Cabestans de bois qui montaient les fauves.
    const capstans = [];
    for (const [x, z] of [[-30, 18], [-14, 18], [-30, -18], [-4, 0], [-18, 0]]) {
      if (!w.clear(x, -4, z, 4)) continue;
      const g = new THREE.Group();
      g.position.set(x, -7, z);
      K.mesh(new THREE.CylinderGeometry(0.35, 0.45, 4.4, 10), K.plain('#7a4a28'), { parent: g, pos: [0, 2.2, 0] });
      for (let i = 0; i < 4; i++) K.mesh(new THREE.BoxGeometry(3.6, 0.18, 0.18), K.plain('#7a4a28'), { parent: g, pos: [0, 1.6, 0], rot: [0, (i * Math.PI) / 4, 0] });
      w.add(g);
      capstans.push(g);
    }
    const fighter = (color, x, z, face) => {
      const g = new THREE.Group();
      const skin = K.plain('#c48a60'), metal = K.plain('#c8a85a', { rough: 0.3, metal: 0.85 }), cloth = K.plain(color);
      for (const s of [-0.22, 0.22]) K.mesh(new THREE.CylinderGeometry(0.14, 0.12, 1, 8), skin, { parent: g, pos: [s, 0.5, s * 0.9] });
      K.mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.5, 10), cloth, { parent: g, pos: [0, 1.12, 0] });
      K.mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.8, 10), skin, { parent: g, pos: [0, 1.76, 0] });
      K.mesh(new THREE.SphereGeometry(0.24, 12, 10), skin, { parent: g, pos: [0, 2.42, 0] });
      K.mesh(new THREE.SphereGeometry(0.29, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), metal, { parent: g, pos: [0, 2.46, 0] });
      K.mesh(new THREE.BoxGeometry(0.06, 0.22, 0.6), cloth, { parent: g, pos: [0, 2.82, 0] });
      K.mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 16, 1).rotateX(Math.PI / 2), metal, { parent: g, pos: [-0.5, 1.7, 0.45] });
      const arm = new THREE.Group();
      arm.position.set(0.45, 2, 0);
      K.mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.8, 8), skin, { parent: arm, pos: [0, -0.1, 0.35], rot: [1.2, 0, 0] });
      K.mesh(new THREE.BoxGeometry(0.08, 0.14, 1.2), K.plain('#d8dce8', { rough: 0.2, metal: 0.9 }), { parent: arm, pos: [0, 0.1, 1.2] });
      g.add(arm);
      g.position.set(x, 0.1, z);
      g.rotation.y = face;
      g.scale.setScalar(1.35);
      g.userData.sight = 'Gladiateur';
      w.add(g);
      return { g, arm, x, z, face };
    };
    const duel = [fighter('#a8201c', 17, -1, Math.PI / 2), fighter('#1f5a8a', 20.4, -1, -Math.PI / 2), fighter('#3a7a3a', 14, 15, 0.6), fighter('#e8b83a', 16.4, 18, -2.5)];
    w.animate((dt, time) => {
      duel.forEach((d, i) => {
        const step = Math.sin(time * 2.2 + Math.floor(i / 2) * 2) * 0.7 * (i % 2 ? -1 : 1);
        d.g.position.x = d.x + Math.sin(d.face) * step * 0.6;
        d.g.position.z = d.z + Math.cos(d.face) * step * 0.6;
        d.arm.rotation.x = -0.7 + Math.max(0, Math.sin(time * 4.4 + i * 2.4)) * 1.2;
      });
      for (const c of capstans) c.rotation.y = time * 0.3;
    });

    // ---------- La salle des fauves ----------
    const inStone = K.lit(K.stone({ base: '#b08a60', joint: '#6a5038', rows: 10, cols: 5, seed: 52, vary: 0.3 }));
    const fire = [{ p: [30, -2, 0], c: '#ff9a40', k: 1.2, r: 5 }, { p: [16, -2, -13], c: '#ffb060', k: 1.3, r: 4.5 }, { p: [16, -2, 13], c: '#ffb060', k: 1.3, r: 4.5 }, { p: [36, -2, -11], c: '#ffa850', k: 1.1, r: 4.5 }, { p: [36, -2, 11], c: '#ffa850', k: 1.1, r: 4.5 }, { p: [21, -1.4, 0], c: '#ffd9a0', k: 1.2, r: 3.5 }];
    const doors = [{ x: -9, w: 7.8, h: 6.2, kind: 'round' }, { x: 9, w: 7.8, h: 6.2, kind: 'round' }];
    K.inner(w, K.wall(29, 6.7, 0.5, doors, 3).rotateY(Math.PI / 2).translate(13.6, -7, 0), inStone, fire, '#3a2618');
    K.inner(w, K.wall(29, 6.7, 0.5, [], 3).rotateY(Math.PI / 2).translate(37.5, -7, 0), inStone, fire, '#3a2618');
    for (const z of [-14.4, 14.4]) K.inner(w, K.wall(24, 6.7, 0.5, [], 3).translate(25.5, -7, z), inStone, fire, '#3a2618');
    K.inner(w, K.metric(new THREE.PlaneGeometry(24, 29).rotateX(Math.PI / 2).translate(25.5, -0.35, 0), 4), K.lit(K.stone({ base: '#8a5c38', joint: '#3a2414', rows: 14, cols: 2, seed: 53, round: 1 })), fire, '#2a1a10', 2);
    for (let x = 16; x <= 36; x += 5) K.inner(w, K.block(0.5, 0.45, 28, 2).translate(x, -0.6, 0), K.lit(K.stone({ base: '#6a4426', joint: '#3a2414', rows: 4, cols: 1, seed: 54 })), fire, '#2a1a10', 2);
    // La cage et son lion.
    const bars = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      bars.push({ x: 21.5 + Math.cos(a) * 3.6, y: -5.3, z: Math.sin(a) * 4.2 });
    }
    // La cage est dressée sur un socle de pierre, à hauteur des yeux.
    K.put(w, new THREE.CylinderGeometry(1, 1.06, 1.7, 40).scale(3.9, 1, 4.5), tuff).position.set(21.5, -6.15, 0);
    w.scatter(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 6).translate(0, 1.8, 0), K.plain('#4a4038', { rough: 0.5, metal: 0.8 }), bars, { cast: false });
    K.put(w, new THREE.TorusGeometry(1, 0.1, 6, 40).rotateX(Math.PI / 2).scale(3.6, 1, 4.2), K.plain('#4a4038', { rough: 0.5, metal: 0.8 }), { cast: false }).position.set(21.5, -1.7, 0);
    const lion = new THREE.Group();
    const fur = K.plain('#d8a24a', { rough: 0.95, glow: [0.12, 0.12] }), mane = K.plain('#8a4a1c', { rough: 1, glow: [0.12, 0.12] }), black = K.plain('#1a120c');
    K.mesh(new THREE.SphereGeometry(0.75, 18, 14).scale(0.85, 0.9, 1.55), fur, { parent: lion, pos: [0, 1.25, -0.2] });
    for (const [x, z] of [[-0.42, 0.55], [0.42, 0.55], [-0.45, -0.95], [0.45, -0.95]]) {
      K.mesh(new THREE.CylinderGeometry(0.2, 0.16, 1, 10), fur, { parent: lion, pos: [x, 0.55, z] });
      K.mesh(new THREE.SphereGeometry(0.22, 10, 8).scale(1, 0.6, 1.3), fur, { parent: lion, pos: [x, 0.12, z + 0.08] });
    }
    const head = new THREE.Group();
    head.position.set(0, 1.85, 0.95);
    K.mesh(new THREE.IcosahedronGeometry(0.78, 2), mane, { parent: head, pos: [0, 0, -0.14], scale: [1, 1.05, 0.75] });
    K.mesh(new THREE.SphereGeometry(0.45, 18, 14), fur, { parent: head, pos: [0, 0.02, 0.28] });
    K.mesh(new THREE.BoxGeometry(0.4, 0.26, 0.3), fur, { parent: head, pos: [0, -0.14, 0.66] });
    K.mesh(new THREE.SphereGeometry(0.09, 8, 6), black, { parent: head, pos: [0, -0.02, 0.82] });
    for (const s of [-1, 1]) {
      K.mesh(new THREE.SphereGeometry(0.065, 8, 6), black, { parent: head, pos: [s * 0.17, 0.14, 0.68] });
      K.mesh(new THREE.SphereGeometry(0.15, 10, 8), fur, { parent: head, pos: [s * 0.36, 0.45, 0.18] });
    }
    lion.add(head);
    K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 1.4, -1.3), V(0.4, 1, -2), V(0.9, 0.5, -2.1)]), 16, 0.09, 6), fur, { parent: lion });
    K.mesh(new THREE.SphereGeometry(0.2, 8, 6), mane, { parent: lion, pos: [0.95, 0.48, -2.1] });
    lion.position.set(21.5, -5.25, 0);
    lion.rotation.y = Math.PI / 2;
    lion.scale.setScalar(1.45);
    lion.userData.sight = 'Lion du Colisée';
    w.add(lion);
    w.animate((dt, time) => {
      head.rotation.y = Math.sin(time * 0.7) * 0.45;
      head.rotation.x = Math.max(0, Math.sin(time * 0.33)) * -0.18;
    });
    for (const [x, z] of [[14.4, -3], [14.4, 3], [36.8, -9], [36.8, 9], [28, -13.6], [28, 13.6]]) {
      K.mesh(new THREE.OctahedronGeometry(0.3).scale(0.7, 1.4, 0.7), K.plain('#ff9a30', { glow: [2.6, 3] }), { parent: w.scene, pos: [x, -2.6, z] });
      w.billboards([{ x, y: -2.5, z, w: 2.4, h: 2.8 }], { color: '#ff9a30', shade: '#ff5a10', opacity: 0.5, additive: true, fog: false });
    }
    // Les couloirs voûtés qui mènent à la salle.
    for (const [a, b] of K.ranges(w, (p) => p.y < -2.6 && p.x > 1 && p.x < 13.6, w.mark('cells', -30), w.mark('porta'))) {
      K.vault(w, a - 1, b + 2, { profile: 'round', half: 3.8, high: 3.7, low: 3, pair: inStone, lights: K.lamps(w, a, b, { every: 6, x: 3.4, y: 1.2 }), ambient: '#3a2618' });
    }
    (w.galleries ||= []).push(...K.ranges(w, (p) => p.y < -1.5 && p.x > 1 && p.x < 40, w.mark('cells', -30), w.mark('porta')));
    w.galleries = mergeRanges(w.galleries);
    // La voûte de la porte Triomphale.
    const [porta] = K.ranges(w, (p) => p.x < -46 && p.x > -71 && Math.abs(p.z) < 5 && p.y < 8, w.mark('porta'));
    if (porta) K.vault(w, porta[0], porta[1], { profile: 'round', half: 4.4, high: 6.4, low: 3, pair: inStone, lights: K.lamps(w, porta[0], porta[1], { every: 9, x: 3.9, y: 3 }), ambient: '#5a4028' });

    // ---------- L'arc de Constantin ----------
    const bays = [{ x: 0, w: 9, h: 16, kind: 'round' }, { x: -9.5, w: 5.2, h: 9.5, kind: 'round' }, { x: 9.5, w: 5.2, h: 9.5, kind: 'round' }];
    K.put(w, K.wall(31, 21, 7, bays), marble).position.set(-118, 0, 46);
    K.put(w, K.block(31.6, 1.2, 8, 4), marble).position.set(-118, 21.4, 46);
    K.put(w, K.block(29, 7, 6.4, 4), marble).position.set(-118, 25.4, 46);
    K.put(w, K.block(30.4, 0.8, 7.4, 4), marble).position.set(-118, 29.2, 46);
    for (const face of [-1, 1]) {
      for (const x of [-14.2, -5.7, 5.7, 14.2]) {
        K.put(w, K.column(16, 0.55, 'corinth', 10), marble).position.set(-118 + x, 3, 46 + face * 4.3);
        K.put(w, K.block(1.6, 3, 1.6, 2), marble).position.set(-118 + x, 1.5, 46 + face * 4.3);
        // Les prisonniers daces dressés devant l'attique.
        K.put(w, K.lathe([[0.7, 0], [0.62, 2.4], [0.8, 3.4], [0.3, 3.9], [0.45, 4.3], [0.4, 4.9], [0, 5.1]], 10), marble).position.set(-118 + x, 22, 46 + face * 3.9);
      }
      for (const x of [-9.5, 9.5]) for (const dx of [-1.9, 1.9]) K.put(w, new THREE.TorusGeometry(1.5, 0.3, 8, 24), marble).position.set(-118 + x + dx, 14.5, 46 + face * 3.6);
      K.put(w, K.block(11, 4, 0.4, 3), tuff).position.set(-118, 25.4, 46 + face * 3.3);
    }
    w.mass(-118, 46, 18, 32);

    // La voie Sacrée pavée et les pelouses du parc alentour.
    const road = K.skin(K.stone({ base: '#6f6a64', joint: '#3c3834', rows: 9, cols: 7, seed: 56, gap: 7, round: 20 }));
    for (const [x, z, sx, sz] of [[-118, 110, 16, 200], [-156, 10, 60, 12], [-210, -40, 12, 180], [40, 150, 220, 11]]) K.put(w, K.metric(new THREE.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2), 6), road, { cast: false }).position.set(x, 0.1, z);
    const grass = [];
    for (let i = 0; i < 130; i++) {
      const a = rr(0, Math.PI * 2), r = rr(125, 300);
      grass.push({ x: Math.cos(a) * r, y: 0.04, z: Math.sin(a) * r, sx: rr(10, 26), sz: rr(10, 26), ry: rr(0, 6), c: w.pick(['#6f9440', '#88a84e', '#a8a860', '#5c8438']) });
    }
    w.scatter(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 11), K.plain('#ffffff', { rough: 1 }), grass, { cast: false });

    // ---------- Rome tout autour ----------
    const white = K.skin(K.veined('#e8e0d0', '#a89c88', 55));
    for (let i = 0; i < 16; i++) {
      const x = -178 - (i % 4) * 14, z = -110 + Math.floor(i / 4) * 30;
      const tall = (i * 7) % 5 > 1;
      K.put(w, K.column(tall ? 15 : 6, 0.9, 'corinth', 10), white).position.set(x, 0, z);
      if (tall && i % 4 < 3) K.put(w, K.block(15, 1.6, 2.4, 3), white).position.set(x - 7, 15.8, z);
    }
    for (let i = 0; i < 24; i++) K.put(w, K.block(rr(3, 12), rr(1, 6), rr(2, 4), 3), i % 2 ? brick : tuff).position.set(rr(-260, -150), 1, rr(-160, 120));
    const houses = [];
    for (let i = 0; i < 520; i++) {
      const a = rr(0, Math.PI * 2), r = rr(170, 420);
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9;
      if (x < -130 && x > -270 && z > -170 && z < 140) continue;
      if (Math.abs(x + 114) < 30 && z > 30 && z < 200) continue;
      houses.push({ x, y: 0, z });
    }
    K.village(w, houses, ['#e8b880', '#d89860', '#f0d8a8', '#c87850', '#e8ceb0'], '#a84e30', true);
    for (const [x, z, r] of [[190, -200, 16], [-240, -230, 22], [260, 120, 13]]) {
      K.put(w, new THREE.CylinderGeometry(r, r, r * 1.6, 24), white).position.set(x, r * 0.8, z);
      K.put(w, new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), K.plain('#7a9a9a', { rough: 0.5, metal: 0.3 })).position.set(x, r * 1.6, z);
      K.put(w, new THREE.CylinderGeometry(r * 0.1, r * 0.18, r * 0.5, 10), white).position.set(x, r * 2.8, z);
    }
    // Les pins parasols.
    const pines = [];
    for (let i = 0; i < 260; i++) {
      const a = rr(0, Math.PI * 2), r = rr(115, 320);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!w.clear(x, 6, z, 9) || (Math.abs(x + 114) < 24 && z > 20 && z < 180)) continue;
      pines.push({ x, y: 0, z, s: rr(0.8, 1.5), ry: rr(0, 6) });
    }
    w.scatter(new THREE.CylinderGeometry(0.3, 0.6, 9, 7).translate(0, 4.5, 0), K.plain('#7a5238', { rough: 1 }), pines);
    w.scatter(new THREE.IcosahedronGeometry(4.4, 2).scale(1, 0.34, 1).translate(0, 10, 0), K.plain('#3f6a34', { rough: 1 }), pines);
    // Les visiteurs, sur le parvis et dans les gradins.
    const crowd = [];
    for (let i = 0; i < 190; i++) {
      const [x, z] = oval([rr(92, 102), rr(76, 86)], rr(0, 360));
      if (w.clear(x, 1.5, z, 3.5)) crowd.push({ x, y: 0.1, z });
    }
    for (let i = 0; i < 160; i++) {
      const k = (Math.floor(rr(1, 8)) + 0.5) / STEPS;
      const [x, z] = oval(radius(k), rr(0, 360));
      if (Math.abs(z) > 10 && w.clear(x, height(k + 0.04) + 1.5, z, 3.5)) crowd.push({ x, y: height(Math.floor(k * STEPS + 1) / STEPS), z });
    }
    K.people(w, crowd);
    w.particles({ count: 200, box: 60, color: '#f4d8a8', size: 0.08, fall: 0.1, sway: 0.8, opacity: 0.6 });
    w.supports({ color: '#c8a880', real: '#9a7c58', from: w.mark('around'), to: w.mark('climb', -10), every: 16 });
    w.hoops([w.mark('dive', 14), w.mark('dive', 34)], ['#ffc531', '#e8303c'], { radius: 3.8 });

    w.admire(w.mark('around'), w.mark('climb', 40), [0, 22, 0], 0.5);
    w.admire(w.mark('attic'), w.mark('dive'), [0, 0, 0], 0.45);
    w.admire(w.mark('lions', -30), w.mark('lions', 24), [21.5, -3.2, 0], 0.75);
    w.admire(w.mark('arena', -60), w.mark('below', -10), [18, 2, 0], 0.3);
    // La campagne romaine au pied de l’amphithéâtre : herbes, coquelicots, lauriers et colonnes brisées.
    const roads = [[-126, -110, 10, 210], [-186, -126, 4, 16], [-216, -204, -130, 50], [-70, 150, 144, 156]];
    dress(w, [
      ['tuft', ['#7a9a44', '#a8a860', '#6f9440'], 1100, { near: 4, far: 50, size: [0.7, 1.6] }],
      [['stems', 'petals'], ['#e8303c', '#e8303c', '#ffd23f', '#f4f0ff'], 460, { near: 4, far: 38, base: '#5a7a2a', size: [0.8, 1.5] }],
      ['bush', ['#4a6a2a', '#6a7a34', '#3f5a2a'], 340, { near: 6, far: 50, size: [0.8, 1.8] }],
      ['stone', ['#d8cbb0', '#b8a88c', '#c8b898'], 260, { near: 4, far: 40, size: [0.4, 1.4] }],
      ['drum', ['#e8e0d0', '#d8cbb0'], 90, { near: 7, far: 45, size: [1, 2] }],
    ], {
      seed: 64,
      avoid: (p) => (p.x / 108) ** 2 + (p.z / 92) ** 2 < 1 || roads.some(([x0, x1, z0, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1),
    });
  },
};

// Les galeries qui se touchent n'en font qu'une : la caméra ne change qu'en entrant et en sortant.
function mergeRanges(list) {
  const out = [];
  for (const [a, b] of [...list].sort((x, y) => x[0] - y[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 8) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}
