// La Grande Muraille : le col, le chemin de ronde sur les crêtes, les tours de guet, la forteresse et la mer.
import { Builder, FLAG, sample, frame } from '../track.js';
import { leafy, plantTrees, pine, boulder } from './props.js';
import * as K from './m-commun.js';

const { THREE, V, UP } = K;

function track() {
  const b = new Builder(-44, 6, 118, 90).straight(18, 0, FLAG.STATION);
  b.spline([
    [-2, 6, 118, { m: 'pass', v: 8 }], [28, 7, 117],
    // La chaîne qui hisse le train sur la crête.
    [56, 12, 108, { m: 'climb', v: -1 }], [84, 24, 90], [101, 36, 66], [108, 42, 40],
    // Le chemin de ronde.
    [108, 43, 12, { m: 'wall', v: 12 }], [96, 49, -22],
    [80.3, 57, -40.7, { v: 9 }], [73, 57, -46, { m: 'tower1' }], [65.7, 57, -51.3], [44, 53, -60, { v: 12.5 }],
    [18.3, 61, -76.5, { v: 9 }], [10, 61, -80, { m: 'tower2' }], [1.7, 61, -83.5], [-28, 71, -90, { v: 12 }], [-60, 66, -80],
    [-84.4, 73, -63, { v: 8 }], [-90, 73, -56, { m: 'tower3' }], [-95.6, 73, -49], [-106, 66, -22, { v: 11 }],
    // Le plongeon dans la vallée d'automne.
    [-110, 56, 8, { m: 'leave', v: 0 }], [-103, 34, 33], [-88, 18, 49, { m: 'valley', v: 12 }], [-66, 12, 60], [-42, 13, 61], [-20, 17, 52],
    // La forteresse du col.
    [-12, 21, 36, { m: 'climb2', v: 9 }], [-11, 22, 22], [-7.5, 22, 11.5, { m: 'gate', v: 8 }], [-1, 22, 5, { m: 'hall', v: 5.5 }], [8, 22, -4], [17, 22, -13], [27, 22, -20.5], [40, 22, -22], [54, 21, -18],
    // La descente jusqu'à la mer, sur la muraille.
    [68, 20, -12, { m: 'seawall', v: 11 }], [96, 17, -2], [132, 14, 0], [166, 11, -4], [194, 9, 4], [214, 8, 20, { m: 'dragon', v: 7 }],
    [224, 8, 40], [214, 8, 58], [196, 8, 62],
    [172, 8, 70, { m: 'return', v: 11 }], [140, 8, 96], [110, 7, 126], [70, 6, 146], [30, 6, 148], [-10, 6, 148],
  ], { v: 9 });
  return b.arrive();
}

// Toit chinois : quatre pans creusés, coins relevés et arête dorée.
function roof(w, x, y, z, ry, width, depth, rise, tiles, gold) {
  const N = 24, pos = [], uv = [], idx = [];
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1;
      // La pente suit le bord le plus proche ; les quatre coins se retroussent.
      const a = Math.abs(u), b = Math.abs(v);
      const ridge = Math.max(0, (a * width - (width - depth)) / depth);
      const k = Math.min(1, Math.max(b, ridge));
      const h = rise * (1 - k) ** 1.6 + Math.pow(a * b, 5) * rise * 0.42 + k ** 6 * rise * 0.1;
      pos.push((u * width) / 2, h, (v * depth) / 2);
      uv.push((u * width) / 3, (v * depth) / 3);
      if (i < N && j < N) {
        const p = j * (N + 1) + i;
        idx.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = ry;
  w.scene.add(group);
  K.mesh(g, tiles, { parent: group });
  const span = Math.max(1, width - depth);
  K.mesh(new THREE.BoxGeometry(span, 0.5, 0.6), gold, { parent: group, pos: [0, rise + 0.15, 0] });
  for (const s of [-1, 1]) K.mesh(new THREE.ConeGeometry(0.34, 1.3, 6), gold, { parent: group, pos: [(s * span) / 2, rise + 0.65, 0], rot: [0, 0, -s * 0.5] });
  return group;
}

export default {
  id: 'muraille',
  name: 'La Grande Muraille de Chine',
  about: 'Le chemin de ronde de crête en crête, les salles des tours de guet, la forteresse du col et la muraille dans la mer.',
  merveille: 'Chine',
  track,
  theme: {
    seed: 151, rail: '#e8b838', spine: '#8a1c1c', realRail: '#c89828', realSpine: '#5a1410', accent: '#c81e1e',
    train: 'dragon', costume: { skin: '#c8201c', belly: '#ffd24a', membrane: '#f4b020', bone: '#7a1008' },
    trail: 'lucioles', beads: ['#ff5a3a', '#ffd24a'],
    cars: ['#c8201c', '#e8a820', '#c8201c', '#e8a820', '#c8201c'], real: { paint: '#8a0c08', accent: '#e8b838' },
  },
  look: {
    top: '#5a8fd0', hor: '#ffd9b4', bot: '#c8a890', sun: '#ffcf96', dir: [-0.6, 0.34, 0.5], sunI: 2.9,
    hs: '#d8e4ff', hg: '#8a6a48', hi: 1.05, fog: '#e6cdbc', near: 200, far: 850, env: 0.6, exposure: 0.95, bloom: 0.34, clouds: 0.55, glow: 0.2,
  },
  zones: [
    { mark: 'pass', name: 'Le col et son village' }, { mark: 'climb', name: 'La montée vers la crête' }, { mark: 'wall', name: 'Sur la Grande Muraille' },
    { mark: 'tower1', name: 'La première tour de guet' }, { mark: 'tower2', name: 'La salle des gardes' }, { mark: 'tower3', name: 'La tour du feu d’alarme' },
    { mark: 'valley', name: 'La vallée d’automne' }, { mark: 'gate', name: 'La forteresse du col' }, { mark: 'hall', name: 'La salle du général' },
    { mark: 'seawall', name: 'La descente vers la mer' }, { mark: 'dragon', name: 'La tête du Vieux Dragon' }, { mark: 'return', name: 'Le retour' },
  ],
  ambience: { birds: true, wind: 0.35 },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const marks = w.track.marks;
    const tmp = frame();
    const along = (from, to, step) => {
      const list = [];
      for (let s = from; s <= to; s += step) list.push({ s, p: sample(w.track, s, tmp).p.clone() });
      return list;
    };
    // Les crêtes : sous le chemin de ronde et sous la descente vers la mer.
    const main = along(marks.wall - 40, marks.leave + 8, 4).map((q) => q.p);
    const east = along(marks.seawall - 12, marks.seawall + 150, 4).map((q) => q.p);
    const far = [
      [[-108, 66, -22], [-150, 74, -70], [-140, 92, -150], [-190, 100, -210], [-280, 84, -230], [-330, 96, -310]],
      [[10, 54, -80], [40, 62, -140], [10, 82, -200], [80, 92, -250], [170, 78, -290], [250, 92, -360]],
      [[-108, 54, 8], [-180, 50, 40], [-230, 66, 120], [-300, 60, 170]],
    ].map((list) => new THREE.CatmullRomCurve3(list.map((p) => V(...p))).getSpacedPoints(60));
    const coast = (z) => 196 + Math.sin(z * 0.02) * 16 - Math.max(0, z - 90) * 0.55;
    const ridge = (x, z) => {
      let h = 0;
      const climb = (list, under, slope) => {
        for (const p of list) {
          const d = Math.hypot(p.x - x, p.z - z);
          const k = p.y - under - Math.max(0, d - 7) * slope;
          if (k > h) h = k;
        }
      };
      climb(main, 7.5, 0.72);
      climb(east, 7.5, 0.6);
      for (const list of far) climb(list, 6, 0.62);
      return h;
    };
    const height = (x, z) => {
      const roll = K.noise3(x * 0.02, 1.3, z * 0.02) * 8 + K.noise3(x * 0.07, 4, z * 0.07) * 2.5 - 4;
      let h = Math.max(1.5 + Math.max(0, roll) * 0.4, ridge(x, z) + roll);
      // Des montagnes bleutées à l'horizon, à l'ouest et au nord.
      const out = Math.max(0, Math.hypot(x - 20, z - 20) - 270);
      if (x < 120) h += Math.min(1, out / 160) * Math.max(0, K.noise3(x * 0.008, 7, z * 0.008)) * 120;
      // Le village reste à plat.
      const flat = Math.max(0, 1 - Math.max(0, Math.hypot((x + 10) / 2.4, z - 134) - 24) / 26);
      h = h * (1 - flat) + 2 * flat;
      const sea = x - coast(z);
      if (sea > 0) h = Math.max(-7, h * Math.max(0, 1 - sea / 12) - Math.min(7, sea * 0.5));
      return h;
    };
    const green = new THREE.Color('#5a7a38'), ochre = new THREE.Color('#a8783a'), rust = new THREE.Color('#9a4a26'), rock = new THREE.Color('#8a807a'), sand = new THREE.Color('#d8c49a'), blue = new THREE.Color('#7a8aa8');
    const surface = w.terrain({
      height,
      clearance: 3.4,
      flat: 5,
      color: (c, x, y, z, up) => {
        const n = K.noise3(x * 0.035, 9, z * 0.035);
        c.copy(green).lerp(ochre, THREE.MathUtils.smoothstep(n, -0.1, 0.35)).lerp(rust, THREE.MathUtils.smoothstep(n, 0.3, 0.62));
        c.lerp(rock, THREE.MathUtils.smoothstep(1 - up, 0.3, 0.55));
        c.lerp(blue, THREE.MathUtils.smoothstep(y, 70, 130));
        if (x > coast(z) - 9 && y < 3) c.copy(sand);
      },
    });

    // ---------- Les matières ----------
    const bricks = K.skin(K.stone({ base: '#b4a48c', joint: '#76685a', rows: 14, cols: 5, seed: 61, vary: 0.26, moss: '#5a6a34' }));
    const paving = K.skin(K.stone({ base: '#a89a86', joint: '#645a50', rows: 8, cols: 6, seed: 62, gap: 5, vary: 0.25 }));
    const redWood = K.plain('#a8201c', { rough: 0.6 });
    const gold = K.plain('#f0bc3a', { rough: 0.3, metal: 0.8, glow: [0.15, 0.5] });
    const tiles = K.skin(K.stone({ base: '#3f6a58', joint: '#1c3428', rows: 3, cols: 12, seed: 63, gap: 8, round: 14 }), { side: THREE.DoubleSide, rough: 0.45 });
    const stoneDark = K.skin(K.stone({ base: '#8a7e6e', joint: '#4a4238', rows: 8, cols: 4, seed: 64 }));

    // ---------- La muraille : un rempart qui suit une courbe ----------
    const merlons = [];
    const DROP = 6;
    const rampart = (points, { half = 4.2, cut = () => false, caps = false } = {}) => {
      let run = 0;
      const ring = [];
      const flush = () => {
        if (ring.length > 1) {
          const pos = [], uv = [], idx = [];
          // Coupe : parement, parapet, chemin, parapet, parement.
          const faces = [];
          ring.forEach((r, i) => {
            const at = (x, y) => r.p.clone().addScaledVector(r.side, x).setY(y);
            const top = r.p.y, base = Math.max(top - DROP, Math.min(top - 2, surface(r.p.x, r.p.z) - 3));
            const shape = [at(-half - 0.9, base), at(-half, top + 1.1), at(-half + 0.55, top + 1.1), at(-half + 0.55, top), at(half - 0.55, top), at(half - 0.55, top + 1.1), at(half, top + 1.1), at(half + 0.9, base)];
            faces[i] = shape;
          });
          for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]]) {
            const start = pos.length / 3;
            ring.forEach((r, i) => {
              for (const k of [a, b]) {
                const q = faces[i][k];
                pos.push(q.x, q.y, q.z);
                uv.push(r.run / 5, a === 3 ? (k === 3 ? -half : half) / 5 : q.y / 5);
              }
              if (i < ring.length - 1) {
                const n = start + i * 2;
                idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
              }
            });
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          g.setIndex(idx);
          g.computeVertexNormals();
          for (const m of [bricks.toon, bricks.real]) m.side = THREE.DoubleSide;
          K.put(w, g, bricks);
        }
        ring.length = 0;
      };
      points.forEach((p, i) => {
        const q = points[Math.min(points.length - 1, i + 1)], o = points[Math.max(0, i - 1)];
        const t = V(q.x - o.x, 0, q.z - o.z).normalize();
        const side = V(t.z, 0, -t.x);
        if (i) run += p.distanceTo(points[i - 1]);
        if (cut(p, i)) return flush();
        ring.push({ p, side, run });
        const ry = Math.atan2(t.x, t.z);
        for (const s of [-1, 1]) {
          const at = p.clone().addScaledVector(side, s * (half - 0.28));
          merlons.push({ x: at.x, y: p.y + 1.1, z: at.z, ry });
        }
      });
      flush();
      arches(points, half, cut);
      // Aux deux bouts, des bornes coiffées de tuiles : le mur finit, il n'est pas tranché.
      if (!caps) return;
      for (const [a, b] of [[points[0], points[1]], [points[points.length - 1], points[points.length - 2]]]) {
        const side = V(b.z - a.z, 0, a.x - b.x).normalize();
        for (const k of [-1, 1]) {
          const q = a.clone().addScaledVector(side, k * (half - 0.1));
          if (!w.clear(q.x, q.y + 1.5, q.z, 1.8)) continue;
          K.put(w, K.block(1.6, 3.6, 1.6, 3), bricks).position.set(q.x, q.y + 1.2, q.z);
          K.put(w, new THREE.ConeGeometry(1.5, 1.1, 4).rotateY(Math.PI / 4), tiles).position.set(q.x, q.y + 3.55, q.z);
        }
      }
    };
    // Là où le relief se dérobe, le rempart passe sur un viaduc dont les piles évitent l'autre voie.
    const arches = (points, half, cut) => {
      let from = 0, length = 0;
      for (let i = 1; i < points.length; i++) {
        length += points[i].distanceTo(points[i - 1]);
        if (length < 11 && i < points.length - 1) continue;
        const a = points[from], b = points[i];
        from = i;
        length = 0;
        if (cut(a) || cut(b)) continue;
        const span = Math.hypot(b.x - a.x, b.z - a.z), top = Math.min(a.y, b.y) - DROP + 0.4;
        const ground = Math.min(...[0, 0.5, 1].map((k) => surface(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)));
        const tall = top - ground + 2;
        if (span < 4 || tall < 5) continue;
        const free = [0.06, 0.94].every((k) => {
          for (let y = ground + 1; y < top; y += 2.5) if (!w.clear(a.x + (b.x - a.x) * k, y, a.z + (b.z - a.z) * k, half + 0.6)) return false;
          return true;
        });
        if (!free) continue;
        const open = Math.max(2, span - 3);
        const bay = K.put(w, K.wall(span + 0.4, tall, half * 2 + 0.6, [{ x: 0, w: open, h: Math.max(open / 2 + 0.5, tall - 1.6), kind: 'round' }]), bricks);
        bay.position.set((a.x + b.x) / 2, ground - 2, (a.z + b.z) / 2);
        bay.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
      }
    };
    // Le chemin de ronde passe sous les rails.
    const deck = (p) => p.clone().addScaledVector(UP, -0.95);
    const walk = along(marks.wall - 46, marks.leave + 6, 1.7).map((q) => deck(q.p));
    const keeps = ['tower1', 'tower2', 'tower3'].map((name) => K.station(w, marks[name] + 2).p);
    rampart(walk, { cut: (p) => keeps.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 6.8) });
    const down = along(marks.seawall - 8, marks.return - 12, 1.7).map((q) => deck(q.p));
    rampart(down, { caps: true });
    for (const list of far) rampart(new THREE.CatmullRomCurve3(list).getSpacedPoints(Math.round(new THREE.CatmullRomCurve3(list).getLength() / 4)).map((p) => V(p.x, p.y - 5.5, p.z)), { half: 3, caps: true });
    w.scatter(K.block(0.56, 0.85, 1, 2).translate(0, 0.42, 0), bricks, merlons, { sector: 260, cast: false });

    // ---------- Les tours de guet ----------
    const inBrick = K.lit(K.stone({ base: '#b09478', joint: '#6a5444', rows: 12, cols: 4, seed: 65, vary: 0.3 }));
    const inFloor = K.lit(K.stone({ base: '#8a7a68', joint: '#4a3c30', rows: 7, cols: 7, seed: 66, gap: 6 }));
    const towerAt = (s, k) => {
      const head = K.station(w, s - 7.5), tail = K.station(w, s + 7.5);
      const t = tail.p.clone().sub(head.p).setY(0).normalize();
      const f = { p: head.p.clone().add(tail.p).multiplyScalar(0.5), t, side: V(t.z, 0, -t.x) }, ry = Math.atan2(t.x, t.z);
      let low = f.p.y;
      for (let d = -9; d <= 9; d++) low = Math.min(low, K.station(w, s + d).p.y);
      const floor = low - 0.98, W = 13.6, L = 15;
      const place = (geo, pair, x, y, z, turn = 0) => {
        const m = K.put(w, geo, pair);
        m.position.copy(f.p).addScaledVector(f.side, x).addScaledVector(f.t, z).setY(y);
        m.rotation.y = ry + turn;
        return m;
      };
      // Le socle descend jusqu'au rocher.
      const depth = Math.max(6, floor - surface(f.p.x, f.p.z) + 5);
      place(K.block(W + 1.6, depth, L + 1.2, 5), bricks, 0, floor - depth / 2 - 0.02, 0);
      for (const z of [-L / 2, L / 2]) {
        place(K.wall(W, 9, 1.2, [{ x: 0, w: 6.6, h: 6.8, kind: 'round' }, { x: -4.9, y: 3.4, w: 1.3, h: 2.2, kind: 'round' }, { x: 4.9, y: 3.4, w: 1.3, h: 2.2, kind: 'round' }]), bricks, 0, floor, z);
        place(K.archFrame(6.6, 6.8, 'round', 0.6, 0.4), stoneDark, 0, floor, z + Math.sign(z) * 0.65);
      }
      for (const x of [-W / 2, W / 2]) place(K.wall(L - 1.2, 9, 1.2, [-4.4, 0, 4.4].map((o) => ({ x: o, y: 2.4, w: 1.9, h: 3, kind: 'round' }))), bricks, x, floor, 0, Math.PI / 2);
      // La terrasse et ses créneaux.
      place(K.block(W + 1.2, 0.8, L + 1.2, 4), paving, 0, floor + 9.4, 0).userData.solid = true;
      for (const z of [-L / 2, L / 2]) for (let x = -W / 2; x <= W / 2; x += 2.6) place(K.block(1.4, 1.3, 0.7, 2), bricks, x, floor + 10.4, z);
      for (const x of [-W / 2, W / 2]) for (let z = -L / 2 + 2.6; z < L / 2; z += 2.6) place(K.block(0.7, 1.3, 1.4, 2), bricks, x, floor + 10.4, z);
      // À l'intérieur : voûte de brique, lampes et la vie des gardes.
      const lights = K.lamps(w, s - 9, s + 9, { every: 4.5, x: 4.6, y: 3, k: 1.3, r: 4 });
      K.vault(w, s - L / 2 - 0.2, s + L / 2 + 0.2, { profile: 'round', half: 5.7, high: 7.6, low: 0.95, pair: inBrick, floor: inFloor, lights, ambient: '#4a382c' });
      const spot = (x, y, z) => f.p.clone().addScaledVector(f.side, x).addScaledVector(f.t, z).setY(floor + y);
      const wood = K.plain('#7a4a26', { rough: 0.9 });
      const prop = (geo, pair, x, y, z, turn = 0) => {
        const m = K.mesh(geo, pair, { parent: w.scene, cast: false });
        m.position.copy(spot(x, y, z));
        m.rotation.y = ry + turn;
        return m;
      };
      // Râtelier de lances, tonneaux, couchettes et bannières.
      for (let i = 0; i < 6; i++) {
        prop(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), wood, -5.2, 1.7, -4 + i * 0.5);
        prop(new THREE.ConeGeometry(0.14, 0.55, 6), K.plain('#d8dce4', { rough: 0.2, metal: 0.9 }), -5.2, 3.65, -4 + i * 0.5);
      }
      prop(new THREE.BoxGeometry(0.2, 0.2, 3.4), wood, -5.2, 2.2, -2.75);
      for (const [x, z] of [[5, -4.6], [5, -3], [4.9, 4.8]]) prop(new THREE.CylinderGeometry(0.7, 0.6, 1.5, 12), wood, x, 0.75, z);
      for (const z of [1.5, 3.8]) {
        prop(new THREE.BoxGeometry(1.3, 0.5, 2), wood, -4.9, 0.25, z);
        prop(new THREE.BoxGeometry(1.15, 0.2, 1.85), K.plain(z > 2 ? '#2a5a8a' : '#a83a2a', { rough: 1 }), -4.9, 0.6, z);
      }
      for (const x of [-5.45, 5.45]) prop(new THREE.BoxGeometry(0.08, 3, 1.4), K.plain('#b81818', { rough: 0.8, glow: [0.1, 0.25] }), x, 4.2, 0);
      // Un garde en armure près de la porte.
      const guard = new THREE.Group();
      K.mesh(new THREE.CylinderGeometry(0.34, 0.46, 1.3, 10), K.plain('#7a1c18'), { parent: guard, pos: [0, 0.85, 0] });
      K.mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.7, 10), K.plain('#8a8a94', { rough: 0.35, metal: 0.8 }), { parent: guard, pos: [0, 1.6, 0] });
      K.mesh(new THREE.SphereGeometry(0.25, 12, 10), K.plain('#e0a878'), { parent: guard, pos: [0, 2.18, 0] });
      K.mesh(new THREE.ConeGeometry(0.34, 0.45, 12), K.plain('#8a8a94', { rough: 0.3, metal: 0.85 }), { parent: guard, pos: [0, 2.55, 0] });
      K.mesh(new THREE.ConeGeometry(0.08, 0.4, 6), redWood, { parent: guard, pos: [0, 2.95, 0] });
      K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), wood, { parent: guard, pos: [0.55, 1.6, 0] });
      guard.position.copy(spot(4.6, 0, 1));
      guard.rotation.y = ry - Math.PI / 2;
      guard.userData.sight = 'Garde de la Muraille';
      w.scene.add(guard);
      w.mass(f.p.x, f.p.z, 10, floor + 14);
      if (k === 2) {
        // Sur la troisième : un pavillon et le feu d'alarme.
        for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) place(new THREE.CylinderGeometry(0.35, 0.4, 3.6, 10), redWood, x, floor + 11.6, z);
        roof(w, f.p.x, floor + 13.4, f.p.z, ry, 13, 11, 3.4, tiles, gold);
      }
      const fire = spot(0, k === 2 ? 17.6 : 11.4, k === 2 ? 0 : 3);
      K.mesh(new THREE.CylinderGeometry(1.3, 0.9, 1, 12), stoneDark, { parent: w.scene, pos: [fire.x, fire.y - 0.5, fire.z] });
      const flames = [0, 1, 2].map((i) => K.mesh(new THREE.ConeGeometry(0.6 - i * 0.12, 2 - i * 0.3, 8), K.plain(['#ff5a1a', '#ff9a20', '#ffd040'][i], { glow: [2.4, 2.8] }), { parent: w.scene, cast: false, pos: [fire.x + (i - 1) * 0.3, fire.y + 0.8, fire.z] }));
      w.animate((dt, time) => flames.forEach((m, i) => m.scale.set(1, 0.75 + Math.sin(time * 9 + i * 2 + k) * 0.25, 1)));
      const smoke = Array.from({ length: 7 }, (_, i) => ({ x: fire.x + i * 0.9, y: fire.y + 3 + i * 2.6, z: fire.z + i * 0.4, w: 3 + i * 1.3, h: 2.6 + i }));
      w.billboards(smoke, { color: '#c8c2bc', shade: '#8a827c', opacity: 0.35 });
    };
    ['tower1', 'tower2', 'tower3'].forEach((name, k) => towerAt(marks[name] + 2, k));
    // D'autres tours, au loin sur les remparts.
    const towers = [];
    for (const list of far) for (let i = 8; i < list.length; i += 13) towers.push({ x: list[i].x, y: list[i].y - 9, z: list[i].z, ry: Math.atan2(list[i].x - list[i - 1].x, list[i].z - list[i - 1].z) });
    const keep = K.weld([K.block(9, 9, 9, 4).translate(0, 4.5, 0), K.block(10, 0.8, 10, 4).translate(0, 9.2, 0), ...[-4.3, 0, 4.3].flatMap((x) => [-4.6, 4.6].map((z) => K.block(1.4, 1.2, 0.8, 2).translate(x, 10.1, z)))]);
    w.scatter(keep, bricks, towers, { sector: 500 });
    w.scatter(new THREE.BoxGeometry(9.1, 2, 1.4).translate(0, 6, 0), K.plain('#2a201a'), towers.map((p) => ({ ...p, ry: p.ry + Math.PI / 2, sz: 0.5 })), { sector: 500, cast: false });

    // ---------- La forteresse du col et la salle du général ----------
    const hallFrom = marks.hall - 5, hallTo = marks.hall + 25;
    const inRed = K.lit(K.stone({ base: '#8a4a3e', joint: '#5a2a22', rows: 6, cols: 3, seed: 67, vary: 0.14, gap: 2 }));
    const scroll = K.lit(K.canvasTexture(256, 512, (g, W, H) => {
      g.fillStyle = '#7a1c14';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#efe4c8';
      g.fillRect(18, 26, W - 36, H - 52);
      // Des montagnes à l'encre, dans la brume.
      for (let k = 0; k < 4; k++) {
        g.fillStyle = `rgba(40, 52, 60, ${0.18 + k * 0.17})`;
        g.beginPath();
        g.moveTo(18, H - 26);
        const top = 130 + k * 80;
        for (let x = 18; x <= W - 18; x += 14) g.lineTo(x, top + Math.sin(x * 0.043 + k * 2.1) * 46 + Math.sin(x * 0.11 + k) * 18);
        g.lineTo(W - 18, H - 26);
        g.fill();
      }
      g.fillStyle = '#c8301c';
      g.beginPath();
      g.arc(176, 92, 26, 0, Math.PI * 2);
      g.fill();
      g.fillRect(40, H - 74, 26, 26);
    }, [1, 1]));
    const inWood = K.lit(K.stone({ base: '#8a5230', joint: '#4a2a16', rows: 16, cols: 2, seed: 68, round: 1, gap: 3 }));
    const inSlab = K.lit(K.stone({ base: '#a89478', joint: '#5a4a38', rows: 6, cols: 6, seed: 69, gap: 6 }));
    const lantern = [];
    {
      const a = hallFrom, b = hallTo;
      const lights = K.lamps(w, a, b, { every: 6, x: 6.4, y: 3.6, color: '#ffa860', k: 1.15, r: 5, flame: 0 });
      for (let i = 0; i < lights.length; i++) lantern.push({ x: lights[i].p[0], y: lights[i].p[1], z: lights[i].p[2] });
      K.vault(w, a, b, { profile: 'flat', half: 7.6, high: 7.4, low: 0.95, pair: inRed, floor: inSlab, lights, ambient: '#4e403a' });
      const unit = new THREE.PlaneGeometry(2.6, 4.8);
      for (let s = a + 6.2, n = 0; s < b - 4; s += 6.5, n++) {
        const f = K.station(w, s), ry = Math.atan2(f.t.x, f.t.z);
        for (const x of [-7.45, 7.45]) {
          const p = K.beside(w, s, x, 2.7);
          K.inner(w, unit.clone().rotateY(ry + (x > 0 ? Math.PI / 2 : -Math.PI / 2)).translate(p.x, p.y, p.z), scroll, lights, '#8a7a6a', 1);
        }
      }
      // Poutres, piliers laqués, tambours et bannières.
      for (let s = a + 3; s < b - 1; s += 6.5) {
        const f = K.station(w, s), ry = Math.atan2(f.t.x, f.t.z);
        const set = (geo, pair, x, y) => {
          const m = K.mesh(geo, pair, { parent: w.scene, cast: false });
          m.position.copy(K.beside(w, s, x, y));
          m.rotation.y = ry;
          return m;
        };
        for (const x of [-5.6, 5.6]) {
          set(new THREE.CylinderGeometry(0.38, 0.45, 8.2, 14), K.plain('#b82018', { rough: 0.35, glow: [0.14, 0.14] }), x, 3.1);
          set(new THREE.CylinderGeometry(0.62, 0.7, 0.4, 14), K.plain('#8a7a64', { glow: [0.1, 0.1] }), x, -0.75);
          set(new THREE.BoxGeometry(1.2, 0.35, 1.2), K.plain('#2a8a6a', { glow: [0.2, 0.2] }), x, 6.9);
        }
        K.inner(w, K.block(15, 0.5, 0.6, 2).rotateY(ry).translate(f.p.x, f.p.y + 7.05, f.p.z), inWood, lights, '#5a3626', 1.6);
      }
      for (const [s, x] of [[a + 7, 6.6], [b - 7, -6.6]]) {
        const drum = new THREE.Group();
        K.mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.3, 18).rotateZ(Math.PI / 2), K.plain('#b81c18', { glow: [0.12, 0.12] }), { parent: drum, pos: [0, 1.3, 0] });
        for (const e of [-0.68, 0.68]) K.mesh(new THREE.CylinderGeometry(1, 1, 0.05, 18).rotateZ(Math.PI / 2), K.plain('#f0e0b8', { glow: [0.15, 0.15] }), { parent: drum, pos: [e, 1.3, 0] });
        drum.position.copy(K.beside(w, s, x, -0.9));
        drum.rotation.y = Math.atan2(K.station(w, s).t.x, K.station(w, s).t.z);
        w.scene.add(drum);
      }
    }
    // Les lanternes rouges, qui se balancent.
    const lamps = lantern.map((p) => {
      const g = new THREE.Group();
      g.position.set(p.x, p.y + 2.4, p.z);
      K.mesh(new THREE.CylinderGeometry(0.02, 0.02, 2, 4), K.plain('#4a3020'), { parent: g, pos: [0, -1, 0] });
      K.mesh(new THREE.SphereGeometry(0.55, 14, 10).scale(1, 0.85, 1), K.plain('#ff3a20', { glow: [1.1, 1.6] }), { parent: g, pos: [0, -2.4, 0], cast: false });
      for (const y of [-1.92, -2.88]) K.mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), K.plain('#f0bc3a', { glow: [0.3, 0.6] }), { parent: g, pos: [0, y, 0], cast: false });
      w.scene.add(g);
      return g;
    });
    w.animate((dt, time) => lamps.forEach((g, i) => (g.rotation.z = Math.sin(time * 1.3 + i) * 0.07)));
    // La forteresse vue du dehors : bastion, portes et deux toits superposés.
    {
      const a = hallFrom, b = hallTo;
      const s0 = K.station(w, a), s1 = K.station(w, b), mid = K.station(w, (a + b) / 2);
      const len = Math.hypot(s1.p.x - s0.p.x, s1.p.z - s0.p.z);
      const ry = Math.atan2(s1.p.x - s0.p.x, s1.p.z - s0.p.z);
      const width = 18.6, y = mid.p.y - 0.97;
      const cx = (s0.p.x + s1.p.x) / 2, cz = (s0.p.z + s1.p.z) / 2;
      const ground = surface(cx, cz);
      const body = K.put(w, K.block(width + 2, Math.max(4, y - ground + 4), len - 1.5, 5), bricks);
      body.position.set(cx, y - Math.max(4, y - ground + 4) / 2 - 0.02, cz);
      body.rotation.y = ry;
      for (const [f, sign] of [[s0, -1], [s1, 1]]) {
        const m = K.put(w, K.wall(width + 1, 9.4, 1.4, [{ x: 0, w: 7.4, h: 7.4, kind: 'round' }, { x: -6.4, y: 3.4, w: 1.4, h: 2.6, kind: 'round' }, { x: 6.4, y: 3.4, w: 1.4, h: 2.6, kind: 'round' }]), bricks);
        m.position.copy(f.p).addScaledVector(f.t, sign * 0.3).setY(y);
        m.rotation.y = ry;
        const frameArch = K.put(w, K.archFrame(7.4, 7.4, 'round', 0.7, 0.4), stoneDark);
        frameArch.position.copy(f.p).addScaledVector(f.t, sign * 1.1).setY(y);
        frameArch.rotation.y = ry;
      }
      for (const side of [-1, 1]) {
        const m = K.put(w, K.wall(len - 1.4, 9.4, 1, [-0.3, 0, 0.3].map((o) => ({ x: o * len, y: 2.6, w: 2, h: 3.4, kind: 'round' }))), bricks);
        m.position.set(cx + Math.cos(ry) * side * (width / 2), y, cz - Math.sin(ry) * side * (width / 2));
        m.rotation.y = ry + Math.PI / 2;
      }
      const top = K.put(w, K.block(width + 2, 0.8, len + 2, 4), paving);
      top.position.set(cx, y + 9.8, cz);
      top.rotation.y = ry;
      roof(w, cx, y + 13.6, cz, ry + Math.PI / 2, len + 8, width + 7, 3.2, tiles, gold);
      for (const u of [-1, -0.33, 0.33, 1]) for (const side of [-1, 1]) {
        const x = (side * width) / 2.4, z = (u * len) / 2.3;
        K.put(w, new THREE.CylinderGeometry(0.4, 0.45, 3.6, 10), redWood).position.set(cx + x * Math.cos(ry) + z * Math.sin(ry), y + 11.9, cz - x * Math.sin(ry) + z * Math.cos(ry));
      }
      const upper = K.put(w, K.block(width * 0.5, 4.4, len * 0.55, 4), redWood);
      upper.position.set(cx, y + 18, cz);
      upper.rotation.y = ry;
      roof(w, cx, y + 20.2, cz, ry + Math.PI / 2, len * 0.55 + 7, width * 0.5 + 6, 4, tiles, gold);
      w.mass(cx, cz, Math.hypot(width, len) / 2 + 2, y + 25);
    }

    // ---------- La tête du Vieux Dragon : la muraille entre dans la mer ----------
    K.water(w, new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2).translate(900, 0, 100), '#2a6a8a', 0.86);
    const head = V(222, 7, 40);
    K.put(w, K.block(22, 16, 22, 5), bricks).position.set(206, -1.5, 39);
    for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7], [0, -7], [0, 7], [-7, 0], [7, 0]]) K.put(w, new THREE.CylinderGeometry(0.45, 0.5, 6, 10), redWood).position.set(206 + x * 0.62, 9.5, 39 + z * 0.62);
    roof(w, 206, 12.4, 39, 0, 17, 15, 3, tiles, gold);
    K.put(w, K.block(6, 3, 6, 2), redWood).position.set(206, 15.6, 39);
    roof(w, 206, 17, 39, 0, 11, 10, 3.2, tiles, gold);
    const spray = [];
    for (let i = 0; i < 90; i++) {
      const z = rr(-160, 240);
      spray.push({ x: coast(z) + rr(2, 10), y: 0.3, z, w: rr(2, 5), h: rr(0.5, 1.3) });
    }
    w.billboards(spray, { color: '#ffffff', shade: '#cfe4ee', opacity: 0.6 });
    const boats = [];
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group();
      K.mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(2, 1.4, 5), K.plain('#7a3a22'), { parent: g, pos: [0, 0.6, 0] });
      for (const [z, h] of [[-1.6, 5.4], [1.8, 4]]) {
        K.mesh(new THREE.CylinderGeometry(0.1, 0.12, h + 1.4, 6), K.plain('#4a2a16'), { parent: g, pos: [0, (h + 1.4) / 2, z] });
        K.mesh(new THREE.BoxGeometry(0.1, h * 0.7, 3), K.plain('#c84a2a', { rough: 0.9 }), { parent: g, pos: [0, h * 0.68, z], rot: [0, 0.35, 0] });
      }
      g.userData.sight = 'Jonque';
      w.add(g);
      boats.push({ g, x: rr(250, 390), z: -120 + i * 48, v: rr(0.6, 1.6) * (i % 2 ? 1 : -1) });
    }
    w.animate((dt, time) => {
      for (const b of boats) {
        b.z += b.v * dt;
        if (b.z > 270 || b.z < -200) b.v = -b.v;
        b.g.position.set(b.x, -0.2 + Math.sin(time + b.x) * 0.15, b.z);
        b.g.rotation.set(Math.sin(time * 0.9 + b.z) * 0.03, b.v > 0 ? 0 : Math.PI, 0);
      }
    });

    // ---------- Le village du col, la porte et les rizières ----------
    const homes = [];
    for (let i = 0; i < 130; i++) {
      const x = rr(-95, 60), z = rr(112, 190);
      if (!w.clear(x, 4, z, 9) || (z > 100 && z < 130 && x > -55 && x < 10)) continue;
      homes.push({ x, y: surface(x, z) - 0.1, z });
    }
    K.village(w, homes, ['#e8dcc8', '#d8c0a0', '#c89878', '#f0e8dc'], '#3a5a4a', true);
    // Un portique rouge à toit, à la sortie du village.
    for (const z of [112, 124]) K.put(w, new THREE.CylinderGeometry(0.6, 0.7, 11, 12), redWood).position.set(14, 6.5, z);
    K.put(w, K.block(1.2, 1.2, 15, 3), redWood).position.set(14, 12.2, 118);
    roof(w, 14, 12.8, 118, Math.PI / 2, 17, 5, 2.4, tiles, gold);
    // Les rizières en eau : leurs diguettes de terre et les rangs de jeunes pousses.
    const paddy = [], sprouts = [];
    for (let i = 0; i < 700 && paddy.length < 30; i++) {
      const x = rr(-190, 90), z = rr(160, 320), sx = rr(9, 18), sz = rr(9, 18);
      const level = surface(x, z);
      if (Math.abs(level - 2) > 1.5 || homes.some((h) => Math.abs(h.x - x) < sx / 2 + 4 && Math.abs(h.z - z) < sz / 2 + 4)) continue;
      // Une rizière est un plan d’eau : seulement là où le sol est vraiment plat, et sans en chevaucher une autre.
      if ([-0.5, 0, 0.5].some((a) => [-0.5, 0, 0.5].some((b) => Math.abs(surface(x + a * sx, z + b * sz) - level) > 0.35))) continue;
      if (paddy.some((q) => Math.abs(q.x - x) < (q.sx + sx) / 2 + 1 && Math.abs(q.z - z) < (q.sz + sz) / 2 + 1)) continue;
      const y = level + 0.34;
      paddy.push({ x, y, z, sx, sz, c: w.pick(['#5a8a78', '#6a9a80', '#4a7a70']) });
      const green = w.pick(['#9ac83a', '#b8d050', '#d0b848']);
      for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) sprouts.push({ x: x + (a * sx) / 10 + rr(-0.2, 0.2), y, z: z + (b * sz) / 10 + rr(-0.2, 0.2), s: rr(0.7, 1.3), ry: rr(0, 6), c: green });
    }
    w.scatter(new THREE.BoxGeometry(1, 0.08, 1), K.plain('#ffffff', { rough: 0.15, metal: 0.25 }), paddy, { cast: false });
    const dyke = K.weld([-0.5, 0.5].flatMap((k) => [new THREE.BoxGeometry(1.06, 0.9, 0.06).translate(0, -0.18, k), new THREE.BoxGeometry(0.06, 0.9, 1.06).translate(k, -0.18, 0)]));
    w.scatter(dyke, K.plain('#8a6a44', { rough: 1 }), paddy.map(({ c, ...p }) => p), { cast: false });
    w.scatter(K.weld([-1, 0, 1].map((k) => new THREE.ConeGeometry(0.07, 0.6, 4).translate(0, 0.3, 0).rotateZ(k * 0.4))), K.plain('#ffffff', { rough: 0.8 }), sprouts, { cast: false });

    // ---------- La vallée d'automne : érables, pins, rochers, pandas ----------
    const maples = [], pines = [], rocks = [];
    for (let i = 0; i < 6200; i++) {
      const x = rr(-330, 190), z = rr(-330, 330);
      const y = surface(x, z);
      if (y < 1.8 || y > 82 || !w.clear(x, y + 3, z, 7.5) || (x > -100 && x < 70 && z > 108 && z < 195)) continue;
      if (paddy.some((q) => Math.abs(q.x - x) < q.sx / 2 + 2 && Math.abs(q.z - z) < q.sz / 2 + 2)) continue; // ni dans les rizières
      if ([walk, down].some((list) => list.some((p, k) => !(k % 3) && Math.hypot(p.x - x, p.z - z) < 8))) continue;
      const spot = { x, y: y - 0.4, z, s: rr(0.7, 1.5), ry: rr(0, 6) };
      if (K.noise3(x * 0.03, 2, z * 0.03) > 0.12) maples.push({ ...spot, c: w.pick(['#e8502a', '#f08a20', '#f4b830', '#c83018', '#d8a020']) });
      else if (w.random() < 0.5) pines.push(spot);
      else if (w.random() < 0.4) rocks.push({ ...spot, c: w.pick(['#8a8078', '#9a9088']) });
    }
    const mat3 = K.mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95, side: THREE.DoubleSide });
    plantTrees(w, leafy(5), maples, { sector: 220 });
    w.scatter(pine(false), mat3, pines, { sector: 220, cast: false });
    w.scatter(boulder(3), K.plain('#ffffff', { rough: 1 }), rocks, { cast: false });
    // La bambouseraie et ses pandas, au creux de la vallée.
    const bamboo = [], leaves = [];
    for (let i = 0; i < 420; i++) {
      const x = rr(-92, -26), z = rr(30, 92);
      const h = rr(5, 10), y = surface(x, z) - 0.3;
      if (Math.hypot(x + 62, z - 68) < 12 || [0, 0.35, 0.7, 1].some((k) => !w.clear(x, y + h * k, z, 4))) continue;
      bamboo.push({ x, y, z, sy: h, rz: rr(-0.06, 0.06), c: w.pick(['#7aa838', '#96bc48', '#648a2c']) });
      for (let k = 0; k < 3; k++) leaves.push({ x: x + rr(-0.7, 0.7), y: y + h * rr(0.7, 1.02), z: z + rr(-0.7, 0.7), ry: rr(0, 6), rz: rr(-0.6, 0.6), c: w.pick(['#8ac040', '#a8d050']) });
    }
    w.scatter(new THREE.CylinderGeometry(0.11, 0.13, 1, 7).translate(0, 0.5, 0), K.plain('#ffffff', { rough: 0.6 }), bamboo);
    w.scatter(new THREE.SphereGeometry(0.7, 8, 5).scale(1, 0.12, 0.28), K.plain('#ffffff', { rough: 0.8 }), leaves, { cast: false });
    const white = K.plain('#f6f2ea', { rough: 0.95 }), black = K.plain('#1c1a1e', { rough: 0.95 });
    const pandas = [];
    for (const [x, z, turn] of [[-62, 71, 2.9], [-56, 73, -2.6], [-68, 72, 2.2]]) {
      const g = new THREE.Group();
      const part = (geo, pair, pos, parent = g, rot) => K.mesh(geo, pair, { parent, pos, rot });
      part(new THREE.SphereGeometry(0.8, 18, 14).scale(1, 1.05, 0.92), white, [0, 0.95, 0]);
      part(new THREE.SphereGeometry(0.82, 18, 8, 0, Math.PI * 2, 1.05, 0.5).scale(1.02, 1.05, 0.95), black, [0, 0.98, 0]);
      for (const s of [-1, 1]) {
        part(new THREE.SphereGeometry(0.34, 12, 10).scale(1, 0.85, 1.35), black, [s * 0.6, 0.3, 0.5]);
        part(new THREE.CylinderGeometry(0.2, 0.17, 0.9, 10), black, [s * 0.55, 1.15, 0.45], g, [1.1, 0, s * 0.4]);
      }
      const head = new THREE.Group();
      head.position.set(0, 2, 0.15);
      g.add(head);
      part(new THREE.SphereGeometry(0.55, 18, 14), white, [0, 0, 0], head);
      for (const s of [-1, 1]) {
        part(new THREE.SphereGeometry(0.19, 10, 8), black, [s * 0.4, 0.45, 0], head);
        part(new THREE.SphereGeometry(0.15, 10, 8).scale(0.9, 1.25, 0.5), black, [s * 0.2, 0.05, 0.48], head, [0, 0, s * 0.45]);
        part(new THREE.SphereGeometry(0.045, 8, 6), white, [s * 0.19, 0.08, 0.57], head);
      }
      part(new THREE.SphereGeometry(0.2, 10, 8).scale(1.1, 0.75, 0.9), white, [0, -0.17, 0.45], head);
      part(new THREE.SphereGeometry(0.07, 8, 6), black, [0, -0.11, 0.64], head);
      part(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), K.plain('#7aa838'), [0.15, 1.45, 0.85], g, [0.3, 0, 0.9]);
      // Une dalle claire leur sert de salon.
      const rest = surface(x, z) + 0.6;
      K.put(w, new THREE.CylinderGeometry(2.6, 3.4, 4, 9), K.plain('#a89c88', { rough: 1 })).position.set(x, rest - 2, z);
      g.position.set(x, rest, z);
      g.rotation.y = turn;
      g.scale.setScalar(2);
      g.userData.sight = 'Panda';
      w.add(g);
      pandas.push({ head, ph: rr(0, 6) });
    }
    w.animate((dt, time) => {
      for (const p of pandas) p.head.rotation.x = Math.max(0, Math.sin(time * 2.4 + p.ph)) * 0.22;
    });
    // La cascade qui tombe des crêtes dans la vallée.
    const fall = K.canvasTexture(128, 256, (g, W, H) => {
      g.fillStyle = '#bfe4f4';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 150; i++) {
        g.fillStyle = `rgba(255,255,255,${0.2 + w.random() * 0.6})`;
        g.fillRect(w.random() * W, w.random() * H, 1 + w.random() * 4, 14 + w.random() * 40);
      }
    }, [1, 2]);
    {
      // Au pied du rempart ouest, face à la vallée.
      const top = V(-118, 0, 30), foot = V(-104, 0, 44);
      top.y = surface(top.x, top.z) + 1;
      foot.y = surface(foot.x, foot.z) + 0.3;
      const path = new THREE.CatmullRomCurve3([top, V(-112, Math.max(top.y - 7, surface(-112, 36) + 1), 36), foot]);
      const pos = [], uv = [], idx = [];
      for (let i = 0; i <= 24; i++) {
        const p = path.getPoint(i / 24), side = V(0.7, 0, -0.7).multiplyScalar(2 + i * 0.06);
        pos.push(p.x - side.x, p.y, p.z - side.z, p.x + side.x, p.y, p.z + side.z);
        uv.push(0, 1 - i / 24, 1, 1 - i / 24);
        if (i < 24) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      K.mesh(g, K.skin(fall, { side: THREE.DoubleSide, glow: [0.25, 0.25] }), { parent: w.scene, cast: false });
      w.animate((dt) => (fall.offset.y -= dt * 0.9));
      w.billboards([{ x: foot.x, y: foot.y + 1, z: foot.z, w: 9, h: 4 }], { color: '#ffffff', shade: '#dff0f8', opacity: 0.55 });
      K.water(w, new THREE.CircleGeometry(9, 28).rotateX(-Math.PI / 2).translate(foot.x + 2, foot.y + 0.2, foot.z + 3), '#3a8aa0', 0.8);
      // Une margelle de rochers et des nénuphars : le bassin de la cascade, et non un disque bleu.
      const on = (r, a, more) => ({ x: foot.x + 2 + Math.cos(a) * r, y: foot.y + 0.24, z: foot.z + 3 + Math.sin(a) * r, ry: rr(0, 6), ...more });
      w.scatter(boulder(7), K.plain('#ffffff', { rough: 1 }), Array.from({ length: 30 }, (_, i) => on(rr(8.6, 9.6), (i / 30) * Math.PI * 2, { s: rr(0.5, 1.2), c: w.pick(['#8a8478', '#a09888', '#6a665c']) })).filter((p) => w.clear(p.x, p.y, p.z, 2.5)), { cast: false });
      w.scatter(new THREE.CircleGeometry(0.7, 10, 0.35, Math.PI * 2 - 0.7).rotateX(-Math.PI / 2), K.plain('#ffffff', { rough: 0.8 }), Array.from({ length: 40 }, () => on(rr(1, 7.5), rr(0, 6.3), { s: rr(0.5, 1.2), c: w.pick(['#3f7a34', '#5a9a3c', '#2f6a30']) })), { cast: false });
      w.scatter(new THREE.IcosahedronGeometry(0.28, 0), K.plain('#ffffff', { rough: 0.7 }), Array.from({ length: 12 }, () => on(rr(1, 7), rr(0, 6.3), { c: w.pick(['#ff8ac0', '#fff4f8']) })), { cast: false });
    }

    // ---------- Visiteurs, grues et feuilles ----------
    const crowd = [];
    for (let i = 4; i < walk.length - 4; i += 3) {
      const p = walk[i], q = walk[i + 1];
      const side = V(q.z - p.z, 0, p.x - q.x).normalize().multiplyScalar((i % 2 ? 1 : -1) * rr(2.4, 3.2));
      crowd.push({ x: p.x + side.x, y: p.y, z: p.z + side.z });
    }
    K.people(w, crowd, ['#c8201c', '#2a6ab0', '#e8a820', '#3a7a4a', '#f4f0e8', '#8a3a7a']);
    const cranes = [];
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      K.mesh(new THREE.SphereGeometry(0.4, 10, 8).scale(0.7, 0.6, 1.8), white, { parent: g });
      K.mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.2, 6), black, { parent: g, pos: [0, 0.2, 1], rot: [1.3, 0, 0] });
      const wings = [-1, 1].map((s) => {
        const pivot = new THREE.Group();
        K.mesh(new THREE.BoxGeometry(1.8, 0.06, 0.6), white, { parent: pivot, pos: [s * 1, 0, 0] });
        K.mesh(new THREE.BoxGeometry(0.6, 0.07, 0.55), black, { parent: pivot, pos: [s * 2.1, 0, 0] });
        g.add(pivot);
        return pivot;
      });
      g.userData.sight = 'Grue blanche';
      w.add(g);
      cranes.push({ g, wings, r: rr(30, 90), h: rr(70, 108), a: rr(0, 6.3), v: rr(0.06, 0.12), cx: rr(-60, 60), cz: rr(-60, 30) });
    }
    w.animate((dt, time) => {
      for (const c of cranes) {
        c.a += c.v * dt;
        c.g.position.set(c.cx + Math.sin(c.a) * c.r, c.h + Math.sin(time * 0.6 + c.r) * 2, c.cz + Math.cos(c.a) * c.r);
        c.g.rotation.y = c.a + Math.PI / 2;
        c.wings.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * Math.sin(time * 3 + c.r) * 0.45));
      }
    });
    w.particles({ count: 260, box: 60, color: '#f08a28', size: 0.2, fall: 1.1, sway: 2.2, opacity: 0.95 });
    w.supports({ color: '#8a3a2a', real: '#6a2c20', from: marks.climb, to: marks.wall - 46, every: 9 });
    w.supports({ color: '#8a3a2a', real: '#6a2c20', from: marks.leave + 10, to: marks.gate - 4, every: 10 });
    w.supports({ color: '#8a3a2a', real: '#6a2c20', from: marks.return - 10, to: w.track.length - 24, every: 10 });
    w.hoops([marks.leave + 22, marks.leave + 42], ['#ffd24a', '#ff4a2a'], { radius: 3.8 });
    w.blocked = (p, s) => (s > marks.wall - 46 && s < marks.leave + 6) || (s > marks.gate - 12 && s < marks.return);

    w.admire(marks.climb, marks.wall, [20, 60, -80], 0.25);
    w.admire(marks.valley - 6, marks.valley + 56, [-62, surface(-62, 71) + 4, 71], 0.65);
    w.admire(marks.climb2 - 10, marks.gate - 2, [0, 32, -10], 0.4);
    w.admire(marks.return, marks.return + 90, [210, 14, 36], 0.4);
  },
};
