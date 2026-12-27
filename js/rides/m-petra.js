// Pétra : le Siq, le Trésor au-dehors et au-dedans, la salle des tombes, le théâtre et le Monastère.
import { Builder, FLAG, sample, frame } from '../track.js';
import { boulder } from './props.js';
import * as K from './m-commun.js';
import { dress } from './dress.js';

const { THREE, V, UP } = K;

function track() {
  const b = new Builder(96, 3.8, 236, 270).straight(18, 0, FLAG.STATION);
  b.spline([
    [56, 3.8, 234, { m: 'gate', v: 9 }], [30, 3.8, 224],
    [18, 3.8, 206, { m: 'siq', v: 10 }], [8, 3.8, 186], [-6, 3.8, 168], [-10, 3.8, 146], [-1, 3.8, 126], [11, 3.8, 108], [10, 3.8, 88], [-3, 3.8, 70],
    [-3, 3.8, 52, { m: 'reveal', v: 4.5 }], [0, 3.8, 38],
    // La spirale devant la façade du Trésor.
    [14, 5, 30, { m: 'plaza', v: 9 }], [22, 10, 40], [12, 15, 53], [-10, 18, 52], [-22, 22, 38], [-18, 26, 23], [-4, 29, 16, { m: 'urn', v: 6 }],
    [12, 30, 17], [22, 28, 29], [14, 22, 43], [-6, 15, 45], [-16, 8, 31], [-8, 4.5, 21],
    [0, 3.8, 12, { m: 'door', v: 6 }], [0.5, 3.8, -2],
    // Au cœur de la montagne.
    [3, 3.8, -12, { m: 'chamber', v: 4.5 }], [3, 3.8, -21], [-4, 3.8, -26], [-14, 3.8, -25], [-24, 3.8, -20.5, { m: 'passage' }], [-34, 3.8, -19.5],
    [-44, 3.8, -25, { m: 'hall', v: 4.5 }], [-55, 3.8, -25], [-58.5, 3.8, -17], [-54, 3.8, -9], [-52, 3.8, 0],
    [-52, 3.9, 14, { m: 'out', v: 9 }], [-62, 6, 32], [-80, 11, 45, { m: 'theatre' }], [-100, 15, 45], [-118, 20, 31],
    [-127, 27, 8, { m: 'climb', v: -1 }], [-125, 35, -20], [-117, 41, -42],
    // Le Monastère, sur son plateau.
    [-120, 44, -60, { m: 'monastery', v: 8 }], [-135, 47, -68], [-153, 51, -63], [-165, 52, -48], [-159, 46, -28],
    [-145, 36, -15, { m: 'descent', v: 0 }], [-130, 20, 20], [-112, 9, 70], [-88, 5, 120, { v: 11 }], [-60, 4, 170], [-36, 4, 214],
    [-12, 3.8, 239, { m: 'return', v: 9 }], [16, 3.8, 246], [46, 3.8, 246],
  ], { v: 9 });
  return b.arrive();
}

export default {
  id: 'petra',
  name: 'Pétra, la cité rose',
  about: 'Le défilé du Siq, le Trésor de près, ses salles taillées dans la roche, puis le théâtre et le Monastère.',
  merveille: 'Jordanie',
  track,
  theme: {
    seed: 163, rail: '#e8c878', spine: '#7a2a2a', realRail: '#c8a058', realSpine: '#4a1c1c', accent: '#a83c34',
    trail: 'poussiere', beads: ['#ffd890', '#ff8a6a'],
    cars: ['#1f6a8a', '#e8d0a0', '#1f6a8a', '#e8d0a0', '#1f6a8a'], real: { paint: '#144a64', accent: '#e8c878' },
  },
  look: {
    top: '#4f86cc', hor: '#ffd2a8', bot: '#d89878', sun: '#ffcb90', dir: [-0.35, 0.55, 0.62], sunI: 3.1,
    hs: '#e4dcff', hg: '#b86a4a', hi: 1.3, fog: '#eab89c', near: 220, far: 800, env: 0.65, exposure: 0.95, bloom: 0.3, clouds: 0.2, glow: 0.2,
  },
  zones: [
    { mark: 'gate', name: 'La porte de la cité' }, { mark: 'siq', name: 'Le défilé du Siq' }, { mark: 'reveal', name: 'Le Trésor apparaît' },
    { mark: 'plaza', name: 'Devant la façade' }, { mark: 'urn', name: 'Face à l’urne' }, { mark: 'chamber', name: 'La salle du Trésor' },
    { mark: 'hall', name: 'La grande salle des tombes' }, { mark: 'out', name: 'La rue des façades' }, { mark: 'theatre', name: 'Le théâtre' },
    { mark: 'monastery', name: 'Le Monastère' }, { mark: 'descent', name: 'La descente' }, { mark: 'return', name: 'Le retour' },
  ],
  ambience: { wind: 0.4, birds: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const marks = w.track.marks;
    const tmp = frame();

    // ---------- Les roches ----------
    const rock = K.skin(K.banded(['#c4745a', '#d68a68', '#b0604a', '#e6a880', '#a25646', '#cc7456', '#de9a74'], 71, 34), { side: THREE.DoubleSide, rough: 0.95 });
    const carved = K.skin(K.banded(['#e09c74', '#eeb08a', '#d68e66', '#f4be96', '#dc9870'], 72, 16), { rough: 0.8 });
    const shade = K.skin(K.banded(['#8a4434', '#9a5240', '#7a382c'], 74, 20), { rough: 1 });
    const hole = K.plain('#3a1a14', { rough: 1 });
    const gold = K.plain('#e8b868', { rough: 0.45, metal: 0.4 });

    // Une paroi entre deux points du plan, bosselée vers l'extérieur ; « open » réserve les portes.
    const cliff = (a, b, h, out, { open = null, amp = 1.8, step = 2.6, pair = rock, seed = 0 } = {}) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(len / step)), m = Math.max(1, Math.ceil(h / step));
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= m; j++) {
        for (let i = 0; i <= n; i++) {
          const k = i / n, y = (h * j) / m;
          const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k;
          let bump = (K.noise3((x + z) * 0.09 + seed, y * 0.13, x * 0.05) * 0.75 + K.noise3(x * 0.3, y * 0.4 + seed, z * 0.3) * 0.25 + 0.35) * amp;
          if (open) bump *= open.near(x, y, z);
          const edge = i === 0 || i === n ? 0.4 : 1;
          pos.push(x + out[0] * bump * edge, y, z + out[1] * bump * edge);
          uv.push((k * len + seed * 7) / 22, y / 17);
        }
      }
      for (let j = 0; j < m; j++) {
        for (let i = 0; i < n; i++) {
          const q = j * (n + 1) + i;
          if (open) {
            const k = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k;
            if (open.inside(x, (h * (j + 0.5)) / m, z)) continue;
          }
          idx.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return K.put(w, g, pair);
    };
    const cap = (poly, h) => {
      const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
      return K.put(w, K.metric(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, h, 0), 20), rock, { cast: false });
    };
    const crest = K.metric(boulder(9).clone(), 0.35);
    // Un massif : des parois tout autour d'un contour, et un sommet.
    const massif = (poly, h, opts = {}) => {
      let area = 0;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        area += a[0] * b[1] - b[0] * a[1];
      }
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
        const sign = area > 0 ? 1 : -1;
        cliff(a, b, h, [(dz / len) * sign, (-dx / len) * sign], { ...opts, open: opts.open?.[i] ?? null, seed: i + (opts.seed ?? 0) });
      });
      cap(poly, h);
      // Des rochers ronds adoucissent la crête.
      const lumps = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let d = 3; d < len; d += 6) lumps.push({ x: a[0] + ((b[0] - a[0]) * d) / len, y: h - 1.2, z: a[1] + ((b[1] - a[1]) * d) / len, sx: rr(3, 6.5), sy: rr(1.2, 3.6), sz: rr(3, 6.5), ry: rr(0, 6) });
      });
      w.scatter(crest, rock, lumps, { cast: false });
    };
    const opening = (tests) => ({
      inside: (x, y) => tests.some(([cx, half, top]) => Math.abs(x - cx) < half && y < top),
      near: (x, y) => Math.min(1, Math.max(0, Math.min(...tests.map(([cx, half, top]) => Math.max(Math.abs(x - cx) - half, y - top))) / 5)),
    });

    // ---------- La montagne du Trésor ----------
    const front = opening([[0, 16.5, 46], [-52, 5.4, 12.4]]);
    massif([[50, -54], [-74, -54], [-74, 3], [50, 3]], 56, { open: { 2: front }, amp: 2.6 });
    // Les flancs de la niche.
    for (const x of [-16.5, 16.5]) K.put(w, K.block(1.4, 46, 5.4, 9), shade).position.set(x, 23, 0.6);
    K.put(w, K.block(34, 2.4, 5.4, 9), rock).position.set(0, 46.6, 0.6);
    w.mass(0, -25, 26, 62);

    // ---------- Une façade taillée ----------
    const facade = (cx, base, cz, k, { door = true, columns = true } = {}) => {
      const add = (geo, pair, x, y, z) => {
        const m = K.put(w, geo, pair);
        m.position.set(cx + x * k, base + y * k, cz + z * k);
        m.scale.setScalar(k);
        return m;
      };
      // Le fond, percé de sa porte.
      add(K.wall(32, 44, 1, door ? [{ x: 0, w: 9, h: 13.2, kind: 'rect' }, { x: -11, w: 3.4, h: 6.5, kind: 'rect' }, { x: 11, w: 3.4, h: 6.5, kind: 'rect' }] : [{ x: 0, y: 0.4, w: 9, h: 12.8, kind: 'rect' }], 14), carved, 0, 0, -1.6);
      if (!door) add(K.block(9, 12.8, 0.3, 4), hole, 0, 6.8, -1.9);
      for (const x of [-11, 11]) add(K.block(3.4, 6.5, 0.3, 4), hole, x, 3.25, -2.2);
      add(K.archFrame(9, 13.2, 'rect', 0.8, 0.5, 4), carved, 0, 0, -0.9);
      add(new THREE.CylinderGeometry(0.01, 5.6, 2.2, 4).rotateY(Math.PI / 4).scale(1, 1, 0.22), carved, 0, 15.1, -0.7);
      // Six colonnes et leur entablement.
      for (const x of [-13.8, -9.8, -5.8, 5.8, 9.8, 13.8]) {
        if (!columns) add(K.block(1.5, 16, 0.8, 4), carved, x, 8, -0.7);
        else add(K.column(16, 0.82, 'corinth', 14), carved, x, 0, 0.3);
      }
      add(K.block(31, 1.2, 3, 5), carved, 0, 16.6, -0.3);
      add(K.block(31.6, 0.7, 3.4, 5), shade, 0, 17.5, -0.3);
      add(K.block(30.6, 1.2, 3, 5), carved, 0, 18.4, -0.3);
      // Le fronton, au milieu.
      const tri = new THREE.Shape([[-11, 0], [11, 0], [0, 4.4]].map(([x, y]) => new THREE.Vector2(x, y)));
      add(K.metric(new THREE.ExtrudeGeometry(tri, { depth: 2.4, bevelEnabled: false }).translate(0, 0, -1.2), 4), carved, 0, 19, -0.2);
      for (const s of [-1, 1]) add(K.block(12, 0.45, 2.8, 4), shade, s * 5.5, 21.6, -0.1).rotation.z = -s * 0.38;
      // La tholos : un petit temple rond coiffé de son urne.
      add(K.block(11, 1.4, 4, 5), carved, 0, 23.8, 0);
      add(new THREE.CylinderGeometry(2.9, 2.9, 8.6, 24), shade, 0, 28.8, -0.6);
      for (let i = 0; i < 6; i++) {
        const a = -1.45 + (i / 5) * 2.9;
        add(K.column(8.4, 0.42, 'corinth', 10), carved, Math.sin(a) * 3.7, 24.5, -0.6 + Math.cos(a) * 3.7);
      }
      add(new THREE.CylinderGeometry(4.4, 4.4, 1, 32), carved, 0, 33.4, -0.6);
      add(K.lathe([[4.3, 0], [2.4, 1.8], [1.1, 3], [0.8, 3.6]], 32), carved, 0, 33.9, -0.6);
      add(K.lathe([[0.7, 0], [1.3, 0.9], [1.45, 1.7], [0.9, 2.5], [0.5, 2.8], [0.7, 3.1], [0.1, 3.5]], 20), gold, 0, 37.4, -0.6);
      // Les deux ailes à demi-frontons.
      for (const s of [-1, 1]) {
        for (const x of [8.4, 13.8]) add(K.column(11, 0.62, 'corinth', 12), carved, s * x, 23, -0.2);
        add(K.block(8, 1.5, 3, 4), carved, s * 11.1, 34.7, -0.4);
        const half = new THREE.Shape([[0, 0], [7.6, 0], [s > 0 ? 7.6 : 0, 3.6]].map(([x, y]) => new THREE.Vector2(x, y)));
        add(K.metric(new THREE.ExtrudeGeometry(half, { depth: 2.2, bevelEnabled: false }).translate(-3.8, 0, -1.1), 4), carved, s * 11.1, 35.5, -0.4);
        add(K.block(7.4, 1, 2.6, 4), carved, s * 11.1, 22.6, -0.2);
        // Les statues, usées par le vent.
        for (const [x, y] of [[11.1, 24], [11.1, 3.6]]) {
          add(K.lathe([[0.9, 0], [0.6, 2.2], [0.85, 3.4], [0.4, 4.1], [0.55, 4.7], [0.35, 5.3], [0, 5.4]], 9), shade, s * x, y, -0.6);
        }
      }
      // Frise de rosettes sous la tholos.
      for (let x = -13.5; x <= 13.5; x += 3) add(new THREE.TorusGeometry(0.55, 0.2, 6, 12), shade, x, 20.4 + (Math.abs(x) < 11 ? 2 : 0), 1.1);
    };
    facade(0, 2.6, 0.4, 1, { columns: true });
    // Les marches devant la porte.
    for (let i = 0; i < 5; i++) K.put(w, K.block(32 - i * 0.6, 0.52, 1, 4), carved).position.set(0, 0.26 + i * 0.52, 7 - i);

    // La façade à l'urne, sortie de la salle des tombes.
    {
      const x = -52;
      for (const s of [-1, 1]) {
        K.put(w, K.column(14, 0.8, 'doric', 12), carved).position.set(x + s * 6.4, 2.6, 4.2);
        K.put(w, K.column(14, 0.6, 'doric', 10), carved).position.set(x + s * 9.6, 2.6, 4);
        K.put(w, K.block(1.6, 14, 1, 4), shade).position.set(x + s * 5.6, 9.6, 3.6);
      }
      K.put(w, K.block(22, 1.6, 2.6, 5), carved).position.set(x, 17.4, 4);
      const tri = new THREE.Shape([[-11, 0], [11, 0], [0, 5]].map(([px, py]) => new THREE.Vector2(px, py)));
      K.put(w, K.metric(new THREE.ExtrudeGeometry(tri, { depth: 2, bevelEnabled: false }), 4), carved).position.set(x, 18.2, 3);
      K.put(w, K.lathe([[0.6, 0], [1.2, 0.8], [1.2, 1.6], [0.4, 2.4], [0.6, 2.8], [0, 3]], 14), carved).position.set(x, 23, 4);
      K.put(w, K.block(12, 1.6, 1.8, 4), carved).position.set(x, 15.8, 3.4);
      K.put(w, K.block(22, 2.6, 5, 5), shade).position.set(x, 1.3, 6);
      K.put(w, K.block(8.4, 1.5, 5.2, 4), carved).position.set(x, 1.85, 6);
    }

    // ---------- La salle du Trésor, la galerie et la grande salle des tombes ----------
    const swirl = K.lit(K.banded(['#a8685a', '#cc907c', '#8a5450', '#dcb4a0', '#94788a', '#b87a62', '#e0c4b0', '#7a7480'], 73, 30));
    const slabs = K.lit(K.stone({ base: '#c89a80', joint: '#6a3a2c', rows: 6, cols: 6, seed: 75, gap: 6, vary: 0.3 }));
    const niche = K.lit(K.stone({ base: '#4a2018', joint: '#2a100c', rows: 3, cols: 3, seed: 76 }));
    const room = (x0, x1, z0, z1, top, doors, lights, ambient) => {
      const floor = 2.6, h = top - floor;
      const side = (len, holes, ry, x, z) => K.inner(w, K.wall(len, h, 0.5, holes, 16).rotateY(ry).translate(x, floor, z), swirl, lights, ambient, 1.6);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      side(x1 - x0, doors.north ?? [], 0, cx, z0);
      side(x1 - x0, doors.south ?? [], 0, cx, z1);
      side(z1 - z0, doors.west ?? [], Math.PI / 2, x0, cz);
      side(z1 - z0, doors.east ?? [], Math.PI / 2, x1, cz);
      K.inner(w, K.metric(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate(cx, floor, cz), 7), slabs, lights, ambient, 1.6);
      K.inner(w, K.metric(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2).translate(cx, top, cz), 18), swirl, lights, ambient, 1.8);
    };
    const flames = [];
    const torch = (list, x, y, z, k = 1.05, r = 4.5) => {
      list.push({ p: [x, y, z], c: '#ffb060', k, r });
      flames.push({ x, y, z });
    };
    const lit1 = [];
    for (const [x, z] of [[11.6, -9], [11.6, -23], [-11.6, -9], [-11.6, -17], [-6, -29.6], [6, -29.6], [6, -3.4], [-6, -3.4]]) torch(lit1, x, 6.4, z);
    lit1.push({ p: [0, 14, -16], c: '#ffd8b0', k: 0.8, r: 7 });
    // La porte vers la galerie est sur le mur ouest (z = -25), comptée depuis le milieu du mur.
    room(-13, 13, -31, -2.2, 17, { south: [{ x: 0, w: 9, h: 11.2, kind: 'rect' }], west: [{ x: 8.4, w: 8.6, h: 7.4, kind: 'round' }] }, lit1, '#4e3830');
    for (const x of [-7.5, 0, 7.5]) {
      K.inner(w, K.wall(4.6, 7, 0.2, [], 3).translate(x, 2.6, -30.6), niche, lit1, '#2a1410');
      K.inner(w, K.archFrame(4.6, 7, 'rect', 0.7, 0.5, 4).translate(x, 2.6, -30.4), slabs, lit1, '#6a4032', 1);
    }
    for (const x of [-12.2, 12.2]) for (const z of [-4, -14, -29.4]) K.inner(w, K.column(14.4, 0.6, 'corinth', 12).translate(x, 2.6, z), slabs, lit1, '#6a4032', 1);
    const lit2 = [];
    for (const [x, z] of [[-62.4, -26], [-62.4, -10], [-31.6, -28], [-31.6, -8], [-40, -31.4], [-55, -31.4], [-40, -4.6], [-62.4, -18]]) torch(lit2, x, 7, z, 1.1, 5);
    lit2.push({ p: [-47, 17, -18], c: '#ffd8b0', k: 0.9, r: 8 });
    // Portes : à l'est vers le Trésor (z = -19.6), au sud vers la sortie (x = -52).
    room(-64, -30, -33, -3, 20, { east: [{ x: 2, w: 8.8, h: 7.4, kind: 'round' }], south: [{ x: -5, w: 8.4, h: 9, kind: 'rect' }] }, lit2, '#4e3830');
    for (const x of [-57, -47, -37]) {
      K.inner(w, K.wall(5.4, 9, 0.2, [], 3).translate(x, 2.6, -32.6), niche, lit2, '#2a1410');
      K.inner(w, K.archFrame(5.4, 9, 'point', 0.8, 0.5, 4).translate(x, 2.6, -32.3), slabs, lit2, '#6a4032', 1);
      K.inner(w, new THREE.BoxGeometry(3.4, 1.8, 2).translate(x, 3.5, -31.2), slabs, lit2, '#6a4032', 0.8);
    }
    for (const [x, z] of [[-46, -14], [-46, -9], [-38, -14], [-38, -9]]) K.inner(w, K.column(17.4, 0.9, 'doric', 14).translate(x, 2.6, z), slabs, lit2, '#5a382c', 1.2);
    // Des urnes et des jarres.
    for (const [x, z, s] of [[-42, -6, 1.6], [-34, -30, 2], [-61, -30, 2.2], [-34, -5, 1.4], [-9, -7, 1.3], [9, -27, 1.5]]) {
      K.inner(w, K.lathe([[0.3, 0], [0.8, 0.6], [0.9, 1.2], [0.45, 1.8], [0.55, 2.05]], 16).scale(s, s, s).translate(x, 2.6, z), slabs, x < -28 ? lit2 : lit1, '#7a4a38', 0.8);
    }
    // Les passages voûtés.
    for (const [a, b] of K.ranges(w, (p) => p.x > -30.8 && p.x < -12.4 && p.z < -10 && p.y < 6, marks.chamber, marks.hall + 4)) {
      K.vault(w, a, b, { profile: 'rock', half: 4.3, high: 6.3, low: 1.2, pair: swirl, floor: slabs, rough: 0.5, lights: K.lamps(w, a, b, { every: 8, x: 3.7, y: 2.6 }), ambient: '#5a3028', enclosed: false });
    }
    for (const [a, b] of K.ranges(w, (p) => Math.abs(p.x + 52) < 4 && p.z > -3.6 && p.z < 4, marks.hall, marks.out + 6)) {
      K.vault(w, a, b + 1, { profile: 'flat', half: 4.3, high: 7.6, low: 1.2, pair: slabs, floor: slabs, lights: lit2, ambient: '#6a3c30', enclosed: false });
    }
    w.scatter(new THREE.OctahedronGeometry(0.22).scale(0.7, 1.4, 0.7), K.plain('#ffb45a', { glow: [2.6, 3] }), flames, { cast: false });
    w.billboards(flames.map((p) => ({ ...p, w: 2.2, h: 2.6 })), { color: '#ffa040', shade: '#ff6a20', opacity: 0.45, additive: true, fog: false });

    // ---------- Le Siq : deux hautes parois qui serpentent ----------
    const path = [];
    for (let s = marks.siq - 4; s < marks.reveal + 30; s += 3) {
      const p = sample(w.track, s, tmp).p;
      if (p.z < 70) break;
      path.push(p.clone());
    }
    for (const side of [-1, 1]) {
      const inner = [], outer = [], heights = [];
      path.forEach((p, i) => {
        const q = path[Math.min(path.length - 1, i + 1)], o = path[Math.max(0, i - 1)];
        const t = V(q.x - o.x, 0, q.z - o.z).normalize();
        const n = V(t.z, 0, -t.x).multiplyScalar(side);
        const wide = 6 + K.noise3(i * 0.21, side * 3, 1) * 1.4;
        inner.push(p.clone().addScaledVector(n, wide));
        outer.push(p.clone().addScaledVector(n, 20));
        heights.push(27 + K.noise3(i * 0.13, side * 5, 2) * 14);
      });
      const strip = (rows) => {
        const pos = [], uv = [], idx = [];
        const m = rows[0].length - 1;
        rows.forEach((row, i) => {
          row.forEach((v, j) => {
            pos.push(v.x, v.y, v.z);
            uv.push((i * 3) / 22, v.y / 17 + (j === m ? 0.3 : 0));
          });
          if (i < rows.length - 1) for (let j = 0; j < m; j++) {
            const a = i * (m + 1) + j;
            idx.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2);
          }
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        g.computeVertexNormals();
        K.put(w, g, rock);
      };
      // La paroi intérieure, polie par l'eau, avec son canal taillé.
      strip(inner.map((p, i) => {
        const h = heights[i];
        const out = outer[i].clone().sub(p).setY(0).normalize();
        return Array.from({ length: 13 }, (_, j) => {
          const y = (h * j) / 12;
          const bump = (K.noise3(i * 0.3 + side, y * 0.16, 4) + 0.2) * 1.7 + (j === 2 ? 0.5 : 0) + Math.max(0, j - 9) * 0.55;
          return p.clone().addScaledVector(out, Math.max(-0.5, bump)).setY(y);
        });
      }));
      // Le sommet et le revers.
      strip(inner.map((p, i) => {
        const h = heights[i];
        const out = outer[i].clone().sub(p).setY(0).normalize();
        return [p.clone().addScaledVector(out, 1.6).setY(h), p.clone().addScaledVector(out, 8).setY(h + 3 + K.noise3(i * 0.4, side, 8) * 4), outer[i].clone().setY(h - 2), outer[i].clone().addScaledVector(out, 4).setY(0)];
      }));
      // L'entrée de chaque paroi est bouchée d'un rocher.
      for (const i of [0, path.length - 1]) {
        const mid = inner[i].clone().lerp(outer[i], 0.78);
        const m = K.put(w, K.metric(boulder(21 + i).clone().scale(3.6, heights[i] * 0.5, 2.6), 16), rock);
        m.position.set(mid.x, heights[i] * 0.2, mid.z);
      }
    }
    (w.galleries ||= []).push([marks.siq + 4, marks.reveal - 6], [marks.door - 4, marks.out + 10]);
    // Sur la place, les caméras restent devant les falaises.
    (w.masses ||= []).push({
      push(pos) {
        if (pos.y > 50 || pos.z < -0.5 || pos.z > 76 || pos.x < -40 || pos.x > 40) return;
        pos.x = Math.max(-26, Math.min(27, pos.x));
        pos.z = Math.max(6, Math.min(62, pos.z));
      },
    });
    // Des bougies dans leurs sachets, au pied des parois.
    const bags = [], glows = [];
    for (let s = marks.siq; s < marks.reveal + 4; s += 5) {
      for (const x of [-4.4, 4.4]) {
        const p = K.beside(w, s, x + rr(-0.3, 0.3), 0);
        bags.push({ x: p.x, y: 0.02, z: p.z, ry: rr(0, 3) });
        glows.push({ x: p.x, y: 0.55, z: p.z, w: 1.2, h: 1.2 });
      }
    }
    w.scatter(new THREE.BoxGeometry(0.42, 0.55, 0.3).translate(0, 0.28, 0), K.plain('#ffd08a', { glow: [0.9, 1.4] }), bags, { cast: false });
    w.billboards(glows, { color: '#ffb860', shade: '#ff8030', opacity: 0.35, additive: true, fog: false });

    // Les autres massifs de la place et de la vallée.
    massif([[30, 3], [52, 3], [60, 66], [36, 60]], 34, { seed: 11 });
    massif([[-38, 8], [-29, 8], [-30, 56], [-42, 50]], 26, { seed: 17, amp: 1.2 });
    massif([[52, -54], [110, -30], [96, 120], [60, 66], [52, 3]], 42, { seed: 23, amp: 3 });
    massif([[-118, -8], [-74, -8], [-74, -54], [-118, -54]], 20, { seed: 29 });

    // ---------- La rue des façades et le théâtre ----------
    const tombs = (x, z, ry, k) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      g.scale.setScalar(k);
      w.scene.add(g);
      const part = (geo, pair, px, py, pz) => K.mesh(geo, pair, { parent: g, pos: [px, py, pz] });
      part(K.block(9, 11, 1.4, 6), carved, 0, 5.5, 0);
      part(K.block(2.2, 4, 0.2, 2), hole, 0, 2, 0.75);
      for (const px of [-3.8, -1.8, 1.8, 3.8]) part(K.block(0.7, 8, 0.5, 2), carved, px, 4, 0.9);
      part(K.block(10, 0.8, 2, 4), shade, 0, 8.6, 0.2);
      // Les créneaux en escalier, signature nabatéenne.
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) part(K.block(1.1, 0.8 * (4 - i), 1.6, 2), carved, s * (4.4 - i * 1.1), 11 + 0.4 * (4 - i), 0);
    };
    for (const [z, k] of [[14, 0.9], [27, 1.2], [42, 0.8], [52, 1]]) tombs(29.4, z, -Math.PI / 2, k);
    for (const [z, k] of [[20, 1], [34, 0.75], [46, 0.9]]) tombs(-42.5 + (z - 20) * -0.1, z, -Math.PI / 2 + 0.05, k);
    for (const [x, k] of [[-66, 0.9], [-36, 0.8]]) tombs(x, 4.6, 0, k);
    for (const [x, k] of [[-112, 1], [-88, 1.2], [-78, 0.8]]) tombs(x, -5.6, 0, k);
    // Le théâtre : des gradins en demi-cercle devant la paroi.
    const seats = K.skin(K.banded(['#d68a68', '#c4745a', '#e6a880'], 77, 10), { side: THREE.DoubleSide });
    const arc = (r, y0, y1, r1 = r) => {
      const g = new THREE.CylinderGeometry(r1, r, Math.max(0.01, y1 - y0), 48, 1, true, Math.PI * 0.5, Math.PI);
      return K.metric(g.translate(0, (y0 + y1) / 2, 0), 5);
    };
    const flatRing = (r0, r1, y) => K.metric(new THREE.RingGeometry(r0, r1, 48, 1, 0, Math.PI).rotateX(-Math.PI / 2).translate(0, y, 0), 5);
    const theatre = V(-94, 0, 22);
    for (let i = 0; i < 11; i++) {
      const r = 9 + i * 1.7;
      for (const geo of [arc(r, i * 0.75, (i + 1) * 0.75), flatRing(r, r + 1.7, (i + 1) * 0.75)]) K.put(w, geo, seats).position.copy(theatre);
    }
    K.put(w, K.block(20, 1.2, 5, 4), carved).position.set(theatre.x, 0.6, theatre.z + 1);
    for (let x = -8; x <= 8; x += 4) K.put(w, K.column(rr(2.4, 5), 0.45, 'doric', 10), carved).position.set(theatre.x + x, 0, theatre.z + 6);

    // ---------- Le Monastère sur son plateau ----------
    massif([[-102, -66], [-188, -66], [-188, -100], [-102, -100]], 33, { seed: 41, amp: 2.4 });
    const high = opening([[-142, 17.5 * 1.12, 33 + 45 * 1.12]]);
    massif([[-102, -100], [-188, -100], [-188, -140], [-102, -140]], 90, { seed: 47, amp: 3, open: { 0: high } });
    facade(-142, 33, -99, 1.12, { door: false, columns: false });
    K.put(w, K.block(40, 3, 6, 9), rock).position.set(-142, 33 + 45.4 * 1.12, -99);
    for (const x of [-20, 20]) K.put(w, K.block(1.6, 45 * 1.12, 5, 9), shade).position.set(-142 + x, 33 + 22.5 * 1.12, -100);
    w.mass(-145, -120, 34, 96);
    w.mass(-145, -83, 0.1, 34);

    // ---------- La porte de la cité : blocs des djinns et tombeau aux obélisques ----------
    for (const [x, z, s] of [[62, 214, 8], [76, 222, 6.5], [44, 206, 7]]) {
      K.put(w, K.block(s, s * 1.15, s, 9), rock).position.set(x, s * 0.57, z);
      K.put(w, K.block(s * 1.12, s * 0.12, s * 1.12, 4), shade).position.set(x, s * 1.18, z);
    }
    massif([[48, 172], [86, 178], [84, 200], [46, 196]], 19, { seed: 53 });
    for (let i = 0; i < 4; i++) K.put(w, new THREE.ConeGeometry(2.4, 10, 4).rotateY(Math.PI / 4), carved).position.set(54 + i * 8, 24, 190);
    tombs(62, 200.6, 0.15, 1.3);

    // ---------- Sable, montagnes au loin ----------
    const sand = new THREE.Color('#e0aa80'), dune = new THREE.Color('#d0906a'), red = new THREE.Color('#b8684e'), pale = new THREE.Color('#e8b898');
    w.terrain({
      height: (x, z) => {
        const out = Math.max(0, Math.hypot((x + 30) * 0.9, z - 60) - 235);
        return out === 0 ? 0 : Math.min(1, out / 60) * Math.max(0, K.noise3(x * 0.016, 2, z * 0.016) + 0.25) * 85;
      },
      carve: false,
      color: (c, x, y, z) => {
        c.copy(sand).lerp(dune, THREE.MathUtils.smoothstep(K.noise3(x * 0.04, 6, z * 0.04), -0.2, 0.4));
        if (y > 1) c.copy(red).lerp(pale, THREE.MathUtils.smoothstep(Math.sin(y * 0.32 + K.noise3(x * 0.02, 1, z * 0.02) * 4), -0.4, 0.8));
      },
    });
    const stones = [], bushes = [];
    for (let i = 0; i < 1500; i++) {
      const x = rr(-260, 200), z = rr(-40, 330);
      if (!w.clear(x, 1.5, z, 6) || (Math.abs(x) < 34 && z < 66)) continue;
      if (w.random() < 0.6) stones.push({ x, y: 0.1, z, s: rr(0.2, 1.3), ry: rr(0, 6), c: w.pick(['#c87c5c', '#b0684e', '#d8946c']) });
      else bushes.push({ x, y: 0.2, z, s: rr(0.5, 1.2), ry: rr(0, 6) });
    }
    w.scatter(boulder(31), K.plain('#ffffff', { rough: 1 }), stones, { cast: false });
    w.scatter(new THREE.IcosahedronGeometry(0.8, 1).scale(1, 0.7, 1), K.plain('#8a8a48', { rough: 1 }), bushes, { cast: false });

    // ---------- Chameaux, tentes et Bédouins ----------
    const fur = K.plain('#d8a868', { rough: 1 }), dark = K.plain('#8a6238', { rough: 1 });
    const camels = [];
    for (const [x, z, ry, cloth] of [[20, 16, -1.9, '#c8301c'], [23, 22, -1.6, '#2a6ab0'], [-21, 14, 1.2, '#d89a20'], [40, 222, 2.4, '#7a2a7a'], [34, 232, 2.9, '#c8301c'], [-70, 62, 0.6, '#2a8a5a']]) {
      const g = new THREE.Group();
      const part = (geo, pair, pos, rot, parent = g) => K.mesh(geo, pair, { parent, pos, rot });
      part(new THREE.SphereGeometry(1, 18, 14).scale(0.72, 0.78, 1.5), fur, [0, 2.3, 0]);
      part(new THREE.SphereGeometry(0.62, 14, 10).scale(0.9, 1.1, 1), fur, [0, 2.95, -0.1]);
      for (const [lx, lz] of [[-0.4, 0.9], [0.4, 0.9], [-0.42, -0.95], [0.42, -0.95]]) {
        part(new THREE.CylinderGeometry(0.16, 0.11, 2, 8), fur, [lx, 1.05, lz]);
        part(new THREE.SphereGeometry(0.18, 8, 6).scale(1, 0.55, 1.3), dark, [lx, 0.09, lz + 0.05]);
      }
      part(new THREE.BoxGeometry(1.56, 0.12, 1.3), K.plain(cloth, { rough: 0.9 }), [0, 3.0, -0.1]);
      part(new THREE.BoxGeometry(1.6, 0.7, 0.08), K.plain(cloth, { rough: 0.9 }), [0, 2.7, 0.55]);
      const neck = new THREE.Group();
      neck.position.set(0, 2.5, 1.2);
      g.add(neck);
      K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0.15, 0.75), V(0, 0.95, 1.05), V(0, 1.6, 1.15)]), 16, 0.25, 10), fur, { parent: neck });
      part(new THREE.SphereGeometry(0.34, 12, 10).scale(0.8, 0.8, 1.35), fur, [0, 1.72, 1.35], null, neck);
      for (const s of [-1, 1]) {
        part(new THREE.ConeGeometry(0.09, 0.26, 6), dark, [s * 0.18, 2.02, 1.1], null, neck);
        part(new THREE.SphereGeometry(0.055, 8, 6), K.plain('#1a100a'), [s * 0.22, 1.83, 1.55], null, neck);
      }
      part(new THREE.CylinderGeometry(0.05, 0.08, 1, 6), dark, [0, 2.1, -1.55], [0.5, 0, 0]);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      g.userData.sight = 'Chameau';
      w.add(g);
      camels.push({ neck, ph: rr(0, 6) });
    }
    w.animate((dt, time) => {
      for (const c of camels) c.neck.rotation.x = Math.max(0, Math.sin(time * 0.4 + c.ph)) * 0.45;
    });
    for (const [x, z, ry, c] of [[52, 244, 0.4, '#7a2a20'], [-74, 74, -0.5, '#3a2a5a'], [30, 60, 0.9, '#6a3a20']]) {
      if (!w.clear(x, 3, z, 6)) continue;
      const tent = K.put(w, new THREE.ConeGeometry(4.6, 3.6, 4, 1, true).rotateY(Math.PI / 4).scale(1.2, 1, 0.9), K.plain(c, { rough: 1, side: THREE.DoubleSide }));
      tent.position.set(x, 1.8, z);
      tent.rotation.y = ry;
    }
    const crowd = [];
    for (let i = 0; i < 70; i++) {
      const x = rr(-24, 24), z = rr(9, 60);
      if (w.clear(x, 1.5, z, 4)) crowd.push({ x, y: 0.02, z });
    }
    for (let i = 0; i < 40; i++) {
      const x = rr(-100, 70), z = rr(70, 250);
      if (w.clear(x, 1.5, z, 7) && (Math.abs(x) > 26 || z > 214)) crowd.push({ x, y: 0.02, z });
    }
    K.people(w, crowd, ['#f4ece0', '#1a1a22', '#c8301c', '#2a6ab0', '#e8b83a', '#7a4a2a']);
    w.particles({ count: 240, box: 50, color: '#ffd8b0', size: 0.07, fall: 0.08, drift: [1.2, 0.3], sway: 0.8, opacity: 0.65 });
    w.supports({ color: '#b8704e', real: '#8a5038', from: marks.plaza, to: marks.door - 14, every: 9 });
    w.supports({ color: '#b8704e', real: '#8a5038', from: marks.out + 14, to: marks.return + 10, every: 13 });
    w.hoops([marks.descent + 30, marks.descent + 52], ['#ffd23f', '#ff6a4a'], { radius: 3.8 });
    w.blocked = (p, s) => (s > marks.siq - 10 && s < marks.out + 14) || (s > marks.climb + 10 && s < marks.descent + 24);

    w.admire(marks.reveal - 30, marks.plaza, [0, 22, 0], 0.6);
    w.admire(marks.plaza, marks.door - 16, [0, 24, -1], 0.85);
    w.admire(marks.chamber - 4, marks.chamber + 24, [0, 7, -24], 0.25);
    w.admire(marks.hall - 8, marks.hall + 18, [-47, 9, -30], 0.3);
    w.admire(marks.theatre - 20, marks.climb, [-94, 6, 4], 0.55);
    w.admire(marks.climb + 20, marks.descent + 14, [-142, 56, -99], 0.7);
    // Le désert n’est pas nu : éboulis, touffes sèches, buissons, jarres et tentes de bédouins.
    dress(w, [
      ['stone', ['#c87c5c', '#b0684e', '#d8946c', '#e8b090'], 520, { near: 4, far: 50, size: [0.4, 1.7] }],
      ['tuft', ['#b8a050', '#8a8a3a', '#a8903c'], 700, { near: 4, far: 44, size: [0.7, 1.6] }],
      ['bush', ['#7a7a34', '#8a7a3a', '#5a6a2a'], 190, { near: 6, far: 48, size: [0.7, 1.5] }],
      ['drum', ['#b8683a', '#8a4a2a', '#d8946c'], 60, { near: 7, far: 36, size: [0.6, 1] }],
      [['door', 'tent'], ['#8a2a20', '#c8a060', '#3a3a48', '#a84a2a'], 36, { near: 11, far: 42, size: [0.9, 1.5], base: '#241610', gap: 6 }],
    ], { seed: 61 });
  },
};
