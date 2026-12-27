// Le Machu Picchu : la porte du Soleil, les terrasses, la cité, le Huayna Picchu et la vallée.
import { Builder, FLAG, sample, frame } from '../track.js';
import { leafy, plantTrees, boulder } from './props.js';
import * as K from './m-commun.js';
import { dress } from './dress.js';

const { THREE, V } = K;

const HX = 0, HZ = -170;
// Le profil du Huayna Picchu : son rayon à chaque hauteur.
const profile = (y) => (y < 0 ? 60 - y * 0.8 : 8 + 52 * Math.pow(Math.max(0, 1 - y / 105), 1.3));

function spiral() {
  const out = [];
  const n = 24;
  for (let i = 1; i <= n; i++) {
    const a = ((14 + (450 * i) / n) * Math.PI) / 180;
    const y = 18 + (78 * i) / n;
    const r = profile(y) + 10;
    out.push([HX + Math.sin(a) * r, y, HZ + Math.cos(a) * r]);
  }
  return out;
}

function track() {
  const b = new Builder(104, 40, 214, 180).straight(18, 0, FLAG.STATION);
  b.spline([
    [104, 40, 176, { m: 'gate', v: 8 }], [102, 37, 158], [98, 27, 132], [87, 17, 112],
    [64, 11, 102, { m: 'terraces', v: 11 }], [30, 9, 104], [-6, 8, 101], [-40, 7, 91], [-62, 6, 70], [-67, 5, 42], [-62, 3.5, 22],
    // La tombe royale, sous le temple du Soleil.
    [-50, 3, 14, { m: 'tomb', v: 5.5 }], [-38, 3, 12], [-27, 3, 16], [-16, 3.5, 18],
    [-3, 4, 12, { m: 'plaza', v: 8 }], [1, 4, -6], [-7, 4.5, -23], [-23, 5, -31, { m: 'windows', v: 6.5 }], [-27, 6.5, -44],
    // L'Intihuatana.
    [-34, 8.5, -50, { m: 'stone', v: 8 }], [-50, 10.5, -55], [-57, 11.5, -67], [-49, 12, -80], [-32, 12, -82], [-12, 11, -79], [10, 8, -75], [28, 5, -67],
    // La grande salle au toit de chaume.
    [36, 3.5, -54, { m: 'hall', v: 6 }], [36, 3, -40], [36, 3, -24], [36, 3, -8], [37, 3.5, 5],
    [46, 5, 16], [57, 7, 6], [59, 9, -20], [55, 11, -50, { m: 'rock', v: 8 }], [40, 12.5, -78], [19, 14, -96],
    // La montée du Huayna Picchu.
    [14, 18, -112, { m: 'climb', v: -10 }],
    ...spiral(),
    [13, 103, -186, { m: 'summit', v: 5 }], [-2, 104.5, -184], [-10, 104.5, -170], [-9, 103, -155, { m: 'dive', v: 0 }],
    [-20, 90, -138], [-44, 54, -130], [-70, 22, -152], [-62, 14, -184],
    // Le temple de la Lune.
    [-44, 11, -198, { m: 'moon', v: 6 }], [-24, 10, -202], [0, 10, -198], [24, 10, -202], [44, 10, -198],
    [62, 8, -189, { m: 'plunge', v: 0 }], [92, -24, -176], [122, -70, -146],
    [138, -96, -104, { m: 'river', v: 15 }], [146, -98, -52], [150, -98, 0], [148, -96, 56],
    // La remontée vers la porte du Soleil.
    [148, -90, 92, { m: 'back', v: -15 }], [144, -64, 140], [138, -38, 182], [134, -12, 222], [122, 11, 248], [102, 26, 258], [85, 36, 249, { v: 8 }], [82, 40, 228], [82, 40, 214],
  ], { v: 9 });
  return b.arrive();
}

// Les appareils incas : de grands blocs ajustés.
const incaStone = (seed, base = '#b4ac9c') => K.stone({ base, joint: '#5c5648', rows: 7, cols: 5, seed, vary: 0.3, gap: 3, round: 12, moss: '#4a6a30' });

export default {
  id: 'machu',
  name: 'Le Machu Picchu',
  about: 'La porte du Soleil, les terrasses, la cité des Incas, le sommet du Huayna Picchu et la vallée.',
  merveille: 'Pérou, cordillère des Andes',
  track,
  theme: {
    seed: 211, rail: '#d86040', spine: '#4a3020', realRail: '#a8452c', realSpine: '#2c1c12', accent: '#e8a83a',
    train: 'locomotive', trail: 'etoiles', beads: ['#ffd24a', '#ff8a5a'],
    cars: ['#b8402c', '#e8a83a', '#2a7a6a', '#b8402c', '#e8a83a'], real: { paint: '#6a2418', accent: '#d8a84a' },
  },
  look: {
    top: '#4a86c4', hor: '#e8eef0', bot: '#90a890', sun: '#fff0cc', dir: [-0.45, 0.55, 0.5], sunI: 2.9,
    hs: '#dcefff', hg: '#5a7048', hi: 1.15, fog: '#cbdada', near: 220, far: 900, env: 0.6, exposure: 0.96, bloom: 0.3, clouds: 0.7, glow: 0.2,
  },
  zones: [
    { mark: 'gate', name: 'La porte du Soleil' }, { mark: 'terraces', name: 'Les terrasses' }, { mark: 'tomb', name: 'La tombe royale' },
    { mark: 'plaza', name: 'La place centrale' }, { mark: 'windows', name: 'Le temple aux trois fenêtres' }, { mark: 'stone', name: 'L’Intihuatana' },
    { mark: 'hall', name: 'La grande salle' }, { mark: 'rock', name: 'La roche sacrée' }, { mark: 'climb', name: 'La montée du Huayna Picchu' },
    { mark: 'summit', name: 'Le sommet' }, { mark: 'moon', name: 'Le temple de la Lune' }, { mark: 'plunge', name: 'La plongée dans la vallée' },
    { mark: 'river', name: 'Le rio Urubamba' }, { mark: 'back', name: 'La remontée par les nuages' },
  ],
  ambience: { wind: true, birds: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const marks = w.track.marks;
    const tmp = frame();
    const route = [];
    for (let s = 0; s < w.track.length; s += 1.5) route.push(sample(w.track, s, tmp).p.clone());
    const near = (x, y, z, r) => route.some((p) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && (p.x - x) ** 2 + (p.y + 1.2 - y) ** 2 + (p.z - z) ** 2 < r * r);

    const stone = K.skin(incaStone(101), { side: THREE.DoubleSide });
    const pale = K.skin(incaStone(102, '#c8c0ac'), { side: THREE.DoubleSide });
    const grass = K.skin(K.veined('#6c9c40', '#44702a', 103, 140), { rough: 1 });
    const thatch = K.skin(K.veined('#c49a4c', '#7a5a24', 104, 320), { rough: 1, side: THREE.DoubleSide });
    const dark = K.plain('#241c14', { rough: 1 });

    // ---------- La montagne ----------
    const table = (t, z) => {
      if (z <= t[0][0]) return t[0][1];
      for (let i = 1; i < t.length; i++) if (z <= t[i][0]) return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (z - t[i - 1][0])) / (t[i][0] - t[i - 1][0]);
      return t[t.length - 1][1];
    };
    const TRAIL = [[80, -2], [100, 7], [112, 14], [132, 24], [158, 34], [178, 38], [225, 38]];
    const TRAILX = [[80, 50], [100, 70], [112, 87], [132, 98], [158, 102], [168, 93], [225, 93]];
    w.terrain({
      cell: 7, margin: 260, clearance: 3.6, flat: 8, slope: 1.3,
      height: (x, z) => {
        const d = Math.hypot(Math.max(0, Math.abs(x) - 62), Math.max(0, z - 80, -104 - z));
        let h = d <= 42 ? -37 : Math.max(-105, -37 - (d - 42) * 2.2);
        if (z > 80 && z < 252) {
          const top = z > 225 ? 38 - (z - 225) * 6 : table(TRAIL, z);
          h = Math.max(h, top - Math.max(0, Math.abs(x - table(TRAILX, z)) - (z >= 165 ? 17 : 8)) * 3.6);
        }
        if (x > 122 && x < 176 && h < -88) return -110;
        const r = Math.hypot(x, z + 40);
        if (r > 255) h = Math.max(h, -105 + Math.pow(K.noise3(x / 80, 2, z / 80), 2) * 300 * THREE.MathUtils.smoothstep(r, 255, 420));
        return h + (K.noise3(x * 0.08, 3, z * 0.08) - 0.5) * 2.4;
      },
      color: (c, x, y, z, up) => {
        const n = K.noise3(x * 0.035, 1, z * 0.035);
        if (y < -102) return c.set('#8a8a6c');
        if (up < 0.5) return c.set('#6f7462').lerp(new THREE.Color('#4a6a3a'), n);
        if (y > 120) return c.set('#e8eef2');
        return c.set('#3f7a34').lerp(new THREE.Color('#74a046'), n);
      },
    });

    // ---------- Le plateau et ses terrasses ----------
    const floor = K.put(w, K.metric(new THREE.PlaneGeometry(124, 184).rotateX(-Math.PI / 2).translate(0, 0, -12), 18), grass, { cast: false });
    floor.userData.solid = false;
    for (let k = 1; k <= 11; k++) {
      const out = (k - 1) * 3.6, x = 62 + out, z0 = -104 - out, z1 = 80 + out, y = -(k - 1) * 3.2;
      const wallPiece = (wd, dp, px, pz) => K.put(w, K.block(wd, 3.4, dp, 5), stone, { cast: false }).position.set(px, y - 1.7, pz);
      const top = (wd, dp, px, pz) => K.put(w, K.metric(new THREE.PlaneGeometry(wd, dp).rotateX(-Math.PI / 2), 12), grass, { cast: false }).position.set(px, y - 3.2, pz);
      // Le côté du sentier reste ouvert.
      for (const s of [-1, 1]) {
        wallPiece(1.2, z1 - z0, s * x, (z0 + z1) / 2);
        top(3.6, z1 - z0 + 7.2, s * (x + 1.8), (z0 + z1) / 2);
      }
      wallPiece(x * 2, 1.2, 0, z1);
      wallPiece(x * 2, 1.2, 0, z0);
      top(x * 2, 3.6, 0, z1 + 1.8);
      top(x * 2, 3.6, 0, z0 - 1.8);
    }

    // ---------- La porte du Soleil ----------
    K.put(w, K.wall(16, 10, 1.6, [{ x: 0, w: 8, h: 8.4, kind: 'trap' }], 5), pale).position.set(104, 37.5, 184);
    for (const s of [-1, 1]) {
      K.put(w, K.block(5, 7, 4, 4), stone).position.set(104 + s * 10.4, 41, 184);
      w.mass(104 + s * 9, 184, 4.6, 48);
    }
    K.put(w, K.block(34, 1, 46, 6), stone, { cast: false }).position.set(93, 37.3, 194);
    K.sight(w, 'Porte du Soleil', 104, 45, 184);
    // Les marches du sentier inca.
    const steps = [];
    for (let z = 104; z < 168; z += 1.7) {
      const x = table(TRAILX, z), y = table(TRAIL, z);
      for (const s of [-5.4, 5.4]) if (w.clear(x + s, y, z, 3.4)) steps.push({ x: x + s, y: y - 0.3, z, ry: rr(-0.1, 0.1), c: w.pick(['#b4ac9c', '#9a9484', '#c4bcaa']) });
    }
    w.scatter(new THREE.BoxGeometry(2.6, 0.7, 1.6), K.plain('#ffffff', { rough: 1 }), steps, { cast: false });

    // ---------- La tombe royale et le temple du Soleil ----------
    const TX = -33, TZ = 14;
    {
      const n = 64, m = 14, pos = [], uv = [], idx = [];
      const point = (i, j) => {
        const a = (i / n) * Math.PI * 2, t = j / m;
        const r = (15.5 - 4.5 * t * t) * (0.9 + K.noise3(Math.cos(a) * 3 + 4, t * 4, Math.sin(a) * 3 + 4) * 0.22);
        return V(TX + Math.cos(a) * r, t * 10.4, TZ + Math.sin(a) * r);
      };
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
        const p = point(i % n, j);
        pos.push(p.x, p.y, p.z);
        uv.push((i / n) * 12, p.y / 8);
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const q = j * (n + 1) + i, c = point(i + 0.5, j + 0.5);
        if (near(c.x, c.y, c.z, 5)) continue;
        idx.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const rock = K.skin(K.banded(['#8a8272', '#9c9484', '#70695c', '#aaa290'], 105, 18), { side: THREE.DoubleSide });
      K.put(w, g, rock);
      K.put(w, new THREE.CircleGeometry(11.4, 32).rotateX(-Math.PI / 2), pale).position.set(TX, 10.3, TZ);
    }
    // La tour arrondie, percée de ses deux fenêtres.
    for (let i = 0; i < 9; i++) {
      const a = (-110 + i * 27.5) * (Math.PI / 180);
      const holes = i === 2 || i === 6 ? [{ x: 0, y: 2.4, w: 1.6, h: 2, kind: 'trap' }] : [];
      const m = K.put(w, K.wall(4.6, i === 0 || i === 8 ? 4.5 : 7, 1, holes, 4), pale);
      m.position.set(TX + Math.sin(a) * 9, 10.3, TZ + Math.cos(a) * 9);
      m.rotation.y = a;
    }
    w.mass(TX, TZ, 17, 19);
    K.sight(w, 'Temple du Soleil', TX, 16, TZ);
    const inRock = K.lit(K.veined('#a89274', '#72604a', 106, 90));
    const inCarve = K.lit(incaStone(107, '#d0b894'));
    const [tombFrom, tombTo] = K.ranges(w, (p) => Math.hypot(p.x - TX, p.z - TZ) < 12.6 && p.y < 8, marks.tomb - 20, marks.plaza + 20)[0];
    for (const s of [tombFrom, tombTo]) K.mouth(w, s, { w: 9, h: 6.2, kind: 'trap', band: 1.1, pair: stone, low: 1.4 });
    const tombLights = K.lamps(w, tombFrom, tombTo, { every: 6, x: 3.6, y: 2.2, color: '#ffc488', k: 1.1, r: 3.4 });
    K.vault(w, tombFrom, tombTo, { profile: 'rock', half: 4.6, high: 6.4, low: 1.4, pair: inRock, rough: 0.9, lights: tombLights, ambient: '#3a2a1c' });
    // L'autel à degrés et les niches.
    {
      const s = (marks.tomb + marks.plaza) / 2 - 3;
      const f = K.station(w, s);
      const ry = Math.atan2(f.side.x, f.side.z);
      for (let i = 0; i < 4; i++) {
        const p = K.beside(w, s, 3.7, -0.9 + i * 0.55);
        K.inner(w, K.at(K.metric(new THREE.BoxGeometry(5 - i * 1.2, 0.55, 1.2), 3), p.x, p.y, p.z, ry), inCarve, tombLights, '#4a3824', 0.8);
      }
      for (const d of [-9, -5, 5, 9]) {
        const p = K.beside(w, s + d, -3.9, 2);
        K.inner(w, K.at(K.wall(2.2, 2.8, 0.2, [{ x: 0, y: 0.5, w: 1.3, h: 1.8, kind: 'trap' }], 2), p.x, p.y - 1.4, p.z, ry), inCarve, tombLights, '#5a442c', 0.8);
        K.mesh(new THREE.SphereGeometry(0.3, 10, 8).scale(1, 1.3, 1), K.plain('#d8a838', { metal: 0.6, rough: 0.3, glow: [0.5, 0.7] }), { parent: w.scene, pos: [p.x, p.y - 0.5, p.z], cast: false });
      }
    }

    // ---------- Le temple aux trois fenêtres ----------
    const three = [-4.8, 0, 4.8].map((x) => ({ x, y: 2.4, w: 3, h: 3.6, kind: 'trap' }));
    const tw = K.put(w, K.wall(17, 8, 1.8, three, 5), pale);
    tw.position.set(-42, 0, -33);
    tw.rotation.y = Math.PI / 2;
    for (const z of [-42.4, -23.6]) K.put(w, K.block(12, 6, 1.6, 4), stone).position.set(-47, 3, z);
    w.mass(-45, -33, 8, 9);
    K.sight(w, 'Trois Fenêtres', -42, 5, -33);

    // ---------- L'Intihuatana ----------
    const IX = -40, IZ = -67;
    for (let i = 0; i < 3; i++) K.put(w, K.block(17 - i * 4.4, 3, 17 - i * 4.4, 5), i === 2 ? pale : stone).position.set(IX, 1.5 + i * 3, IZ);
    const gnomon = K.put(w, new THREE.CylinderGeometry(1.5, 2, 1.2, 4), pale);
    gnomon.position.set(IX, 9.6, IZ);
    const pin = K.put(w, new THREE.CylinderGeometry(0.5, 0.75, 2.2, 4), pale);
    pin.position.set(IX + 0.2, 11.2, IZ);
    pin.rotation.y = 0.6;
    w.mass(IX, IZ, 10, 13);
    K.sight(w, 'Intihuatana', IX, 11, IZ);

    // ---------- La roche sacrée ----------
    K.put(w, K.block(15, 1, 4, 4), stone).position.set(24, 0.5, -96);
    const sacred = K.put(w, boulder(12).clone().scale(8, 4.6, 1.5), K.plain('#8c8a7c', { rough: 1 }));
    sacred.position.set(24, 4.2, -96);
    K.sight(w, 'Roche sacrée', 24, 5, -96);

    // ---------- La grande salle ----------
    const HW = 9.2, H0 = -48, H1 = -2, HH = 8.4, mid = (H0 + H1) / 2, len = H1 - H0;
    for (const s of [-1, 1]) {
      K.put(w, K.wall(len, HH, 1.2, [-14, 0, 14].map((x) => ({ x, y: 3.2, w: 2.2, h: 2.8, kind: 'trap' })), 5), stone).position.set(36 + s * HW, 0, mid);
      w.scene.children[w.scene.children.length - 1].rotation.y = Math.PI / 2;
      // Les deux pans du toit de chaume.
      const slope = K.put(w, K.metric(new THREE.BoxGeometry(12, 0.8, len + 2.4), 6), thatch);
      slope.position.set(36 + s * 5.1, HH + 3.1, mid);
      slope.rotation.z = -s * 0.6;
    }
    const gable = new THREE.Shape([[-HW, 0], [HW, 0], [0, 6.3]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const z of [H0, H1]) {
      K.put(w, K.wall(HW * 2, HH, 1.2, [{ x: 0, w: 7.6, h: 7.4, kind: 'trap' }], 5), pale).position.set(36, 0, z);
      K.put(w, K.metric(new THREE.ExtrudeGeometry(gable, { depth: 1.2, bevelEnabled: false }).translate(0, HH, -0.6), 5), pale).position.set(36, 0, z);
      for (const s of [-1, 1]) w.mass(36 + s * 7, z, 4.4, 13);
    }
    const inHall = K.lit(incaStone(108, '#d8c4a0'));
    const inThatch = K.lit(K.veined('#c49a4c', '#5a3c14', 109, 320));
    const hallLights = [-40, -30, -20, -10].flatMap((z, i) => [-1, 1].map((s) => ({ p: [36 + s * 7, 4.6, z + (i % 2) * 2], c: '#ffa848', k: 0.75, r: 4.6 })));
    for (const s of [-1, 1]) {
      K.inner(w, new THREE.PlaneGeometry(len - 1.4, HH, 1, 1).rotateY(-s * Math.PI / 2).translate(36 + s * (HW - 0.66), HH / 2, mid), inHall, hallLights, '#4a3420', 1.3);
      const under = new THREE.PlaneGeometry(11.2, len - 1.2).rotateX(Math.PI / 2).rotateZ(-s * 0.6).translate(36 + s * 4.6, HH + 2.8, mid);
      K.inner(w, under, inThatch, hallLights, '#4a3420', 1.6);
    }
    K.inner(w, K.metric(new THREE.PlaneGeometry(HW * 2 - 1.2, len - 1).rotateX(-Math.PI / 2).translate(36, 0.06, mid), 5), inHall, hallLights, '#3a281a', 1.6);
    for (const z of [-32, -16]) K.put(w, K.block(HW * 2, 0.5, 0.5, 3), K.plain('#5a3a1e')).position.set(36, HH + 0.2, z);
    // Tissages colorés, niches trapézoïdales et grandes jarres.
    const weave = (seed, base) => {
      const r = K.rng(seed);
      return K.canvasTexture(128, 256, (g, W, H) => {
        g.fillStyle = base;
        g.fillRect(0, 0, W, H);
        const inks = ['#f4c430', '#1a6a5a', '#f4ead8', '#2a2a6a', '#e86030'];
        for (let y = 14; y < H - 14; y += 26) {
          g.fillStyle = inks[Math.floor(r() * inks.length)];
          g.fillRect(0, y, W, 8);
          g.fillStyle = inks[Math.floor(r() * inks.length)];
          for (let x = 4; x < W; x += 24) {
            g.beginPath();
            g.moveTo(x + 8, y + 9);
            g.lineTo(x + 18, y + 16);
            g.lineTo(x + 8, y + 23);
            g.lineTo(x - 2, y + 16);
            g.fill();
          }
        }
      }, [1, 1]);
    };
    const inNiche = K.lit(incaStone(110, '#6a5440'));
    [-41, -34, -27, -20, -13, -7].forEach((z, i) => {
      for (const s of [-1, 1]) {
        const x = 36 + s * (HW - 0.74);
        const face = -s * Math.PI / 2;
        if ((i + (s > 0 ? 1 : 0)) % 2) K.inner(w, new THREE.PlaneGeometry(2.6, 5).rotateY(face).translate(x, 4.4, z), K.lit(weave(i * 3 + s + 5, i % 2 ? '#a82838' : '#b85020')), hallLights, '#8a6a50', 1);
        else {
          const shape = new THREE.Shape([[-1.1, 0], [1.1, 0], [0.8, 2.4], [-0.8, 2.4]].map(([a, b]) => new THREE.Vector2(a, b)));
          K.inner(w, new THREE.ShapeGeometry(shape).rotateY(face).translate(x, 2.4, z), inNiche, hallLights, '#4a3424', 0.8);
          K.mesh(new THREE.SphereGeometry(0.34, 10, 8).scale(1, 1.3, 1), K.plain('#c8642c', { rough: 0.6, glow: [0.18, 0.18] }), { parent: w.scene, pos: [x - s * 0.35, 2.9, z], cast: false });
        }
        const jar = K.mesh(K.lathe([[0.1, 0], [0.55, 0.25], [0.75, 0.9], [0.5, 1.45], [0.22, 1.7], [0.22, 2], [0.36, 2.1]], 16), K.plain(i % 2 ? '#b85c2c' : '#d88a3c', { rough: 0.6, glow: [0.15, 0.15] }), { parent: w.scene, pos: [36 + s * (HW - 2), 0.1, z + 3], cast: false });
        jar.userData.solid = true;
      }
    });
    for (const l of hallLights) {
      K.mesh(new THREE.OctahedronGeometry(0.22).scale(0.7, 1.5, 0.7), K.plain('#ffa040', { glow: [2.6, 3] }), { parent: w.scene, pos: l.p, cast: false });
      w.billboards([{ x: l.p[0], y: l.p[1], z: l.p[2], w: 1.7, h: 2.1 }], { color: '#ffa040', shade: '#ff6a20', opacity: 0.45, additive: true, fog: false });
    }
    for (const [a, b] of K.ranges(w, (p) => Math.abs(p.x - 36) < HW && p.z > H0 && p.z < H1 && p.y < 9, marks.hall - 8, marks.rock)) (w.galleries ||= []).push([a, b]);

    // ---------- Les maisons à pignons ----------
    {
      const gableShape = new THREE.Shape([[-2.8, 0], [2.8, 0], [2.8, 2.6], [0, 4.9], [-2.8, 2.6]].map(([x, y]) => new THREE.Vector2(x, y)));
      const door = new THREE.Path([[-0.7, 0.05], [0.7, 0.05], [0.5, 2.1], [-0.5, 2.1]].map(([x, y]) => new THREE.Vector2(x, y)));
      const front = gableShape.clone();
      front.holes.push(door);
      const end = (shape, x) => K.metric(new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x, 0, 0), 4);
      const house = K.weld([end(front, 3.8), end(gableShape, -4.4), K.at(K.block(8, 2.6, 0.6, 4), 0, 1.3, -2.5), K.at(K.block(8, 2.6, 0.6, 4), 0, 1.3, 2.5)]);
      const spots = [], roofs = [];
      const taken = (x, z) => Math.hypot(x - TX, z - TZ) < 22 || (x > -52 && x < -30 && z > -46 && z < -20) || Math.hypot(x - IX, z - IZ) < 17 || (x > 22 && x < 52 && z > -56 && z < 8) || Math.hypot(x - 24, z + 96) < 14 || (Math.abs(x) < 17 && z > -76 && z < 34);
      for (let x = -55; x <= 55; x += 11) {
        for (let z = -94; z <= 72; z += 9.5) {
          if (taken(x, z) || !w.clear(x, 3, z, 8) || w.random() < 0.15) continue;
          const spot = { x, y: 0, z, ry: (w.random() < 0.5 ? 0 : Math.PI) + rr(-0.05, 0.05), s: rr(0.82, 1) };
          spots.push(spot);
          if (w.random() < 0.18) roofs.push(spot);
        }
      }
      w.scatter(house, stone, spots);
      const roof = K.weld([-1, 1].map((s) => new THREE.BoxGeometry(9, 0.4, 4).rotateX(s * 0.66).translate(-0.3, 4.1, s * 1.55)));
      w.scatter(K.metric(roof, 4), thatch, roofs);
    }

    // ---------- Le Huayna Picchu ----------
    {
      const n = 96, m = 56, pos = [], col = [], idx = [];
      const point = (i, j) => {
        const a = (i / n) * Math.PI * 2, y = -36 + (136 * j) / m;
        const r = profile(y) * (0.93 + K.noise3(Math.cos(a) * 4 + 7, y * 0.08, Math.sin(a) * 4 + 7) * 0.14);
        return V(HX + Math.sin(a) * r, y, HZ + Math.cos(a) * r);
      };
      const c = new THREE.Color(), green = new THREE.Color('#356a2c'), light = new THREE.Color('#6a9a40'), grey = new THREE.Color('#8a8a78');
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
        const p = point(i % n, j);
        pos.push(p.x, p.y, p.z);
        const k = K.noise3(p.x * 0.07, p.y * 0.11, p.z * 0.07);
        c.copy(green).lerp(light, K.noise3(p.x * 0.15, 4, p.z * 0.15));
        if (k > 0.56) c.lerp(grey, Math.min(1, (k - 0.56) * 7));
        col.push(c.r, c.g, c.b);
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const q = j * (n + 1) + i, mid = point(i + 0.5, j + 0.5);
        if (near(mid.x, mid.y, mid.z, 5)) continue;
        idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      K.put(w, g, K.plain('#ffffff', { vertexColors: true, rough: 1, side: THREE.DoubleSide }));
      // Le sommet : un dallage, quelques terrasses et une hutte.
      K.put(w, new THREE.CircleGeometry(9, 32).rotateX(-Math.PI / 2), pale).position.set(HX, 100, HZ);
      K.put(w, K.block(5, 0.9, 4, 3), stone).position.set(HX + 1, 100.4, HZ + 2);
      for (const [y, r] of [[94, 11], [88, 13.5]]) {
        for (let i = 0; i < 12; i++) {
          const a = -0.9 + i * 0.16;
          const p = V(HX + Math.sin(a) * r, y, HZ + Math.cos(a) * r);
          if (!w.clear(p.x, p.y, p.z, 4.6)) continue;
          const m = K.put(w, K.block(2.6, 2.2, 0.8, 3), stone, { cast: false });
          m.position.copy(p);
          m.rotation.y = a;
        }
      }
      // La végétation accrochée aux flancs.
      const bushes = [], stones = [];
      for (let i = 0; i < 2400; i++) {
        const a = rr(0, Math.PI * 2), y = rr(2, 92), r = profile(y) * 1.01;
        const x = HX + Math.sin(a) * r, z = HZ + Math.cos(a) * r;
        if (!w.clear(x, y, z, 6.5)) continue;
        if (w.random() < 0.82) bushes.push({ x, y, z, s: rr(0.6, 2.1), ry: rr(0, 6), c: w.pick(['#356a2c', '#4a8438', '#2c5a30', '#6a9a3a', '#80a840']) });
        else stones.push({ x, y, z, s: rr(0.8, 2.4), ry: rr(0, 6), c: w.pick(['#8a8a78', '#a09e8c', '#747262']) });
      }
      w.scatter(new THREE.IcosahedronGeometry(1, 1).scale(1, 0.75, 1), K.plain('#ffffff', { rough: 1 }), bushes, { cast: false });
      w.scatter(boulder(6), K.plain('#ffffff', { rough: 1 }), stones, { cast: false });
      (w.masses ||= []).push({
        push(p) {
          if (p.y > 103 || p.y < -36) return;
          const dx = p.x - HX, dz = p.z - HZ, d = Math.hypot(dx, dz), r = profile(p.y) * 1.07 + 2;
          if (d >= r) return;
          p.x = HX + (dx / Math.max(d, 0.01)) * r;
          p.z = HZ + (dz / Math.max(d, 0.01)) * r;
        },
      });
    }

    // ---------- Le temple de la Lune ----------
    const moonRange = K.ranges(w, (p) => p.z < -186 && p.y < 18 && Math.hypot(p.x - HX, p.z - HZ) < profile(p.y) * 0.9, marks.moon - 10, marks.plunge)[0];
    if (moonRange) {
      const [a, b] = moonRange;
      const inCave = K.lit(K.veined('#989aa4', '#666877', 111, 90));
      const lights = K.lamps(w, a, b, { every: 7, x: 4.6, y: 2.6, color: '#8ab8ff', k: 1.4, r: 4.5 });
      const sm = (a + b) / 2;
      const moonPos = K.beside(w, sm, -5.2, 6);
      lights.push({ p: [moonPos.x, moonPos.y, moonPos.z], c: '#d8e8ff', k: 1.8, r: 7 });
      K.vault(w, a, b, { profile: 'rock', half: 6.4, high: 8.2, low: 1.6, pair: inCave, rough: 0.9, lights, ambient: '#2a3048', enclosed: false });
      (w.galleries ||= []).push([a, b]);
      const f = K.station(w, sm);
      const ry = Math.atan2(f.side.x, f.side.z);
      const carved = K.lit(incaStone(112, '#c8ccd8'));
      // Le trône taillé et les niches, sous le disque de la lune.
      for (const [d, h, y, out] of [[5.2, 0.7, -1.2, 4.9], [3.6, 0.7, -0.5, 5.2], [2, 1.6, 0.65, 5.5]]) {
        const p = K.beside(w, sm, -out, y);
        K.inner(w, K.at(K.metric(new THREE.BoxGeometry(d, h, 1.2), 3), p.x, p.y, p.z, ry), carved, lights, '#3a4260', 0.8);
      }
      for (const d of [-13, -8, 8, 13]) {
        const p = K.beside(w, sm + d, -5.6, 0);
        K.inner(w, K.at(K.wall(3, 4, 0.3, [{ x: 0, y: 0.6, w: 1.8, h: 2.8, kind: 'trap' }], 2), p.x, p.y - 0.4, p.z, ry), carved, lights, '#4a5474', 0.8);
      }
      K.mesh(new THREE.CircleGeometry(1.5, 36), K.plain('#eef6ff', { glow: [1.4, 1.8], side: THREE.DoubleSide }), { parent: w.scene, pos: [moonPos.x, moonPos.y - 1.4, moonPos.z], rot: [0, ry, 0], cast: false }).userData.sight = 'Disque de lune';
      w.billboards([{ x: moonPos.x, y: moonPos.y - 1.4, z: moonPos.z, w: 6, h: 6 }], { color: '#b8d0ff', shade: '#8aa8ff', opacity: 0.4, additive: true, fog: false });
    }

    // ---------- La vallée : la rivière, le pont de corde, les nuages ----------
    K.water(w, new THREE.PlaneGeometry(46, 1100).rotateX(-Math.PI / 2).translate(149, -106, 0), '#3a8a7a', 0.9);
    const rocks = [];
    for (let i = 0; i < 260; i++) {
      const z = rr(-360, 360), x = 149 + (w.random() < 0.5 ? -1 : 1) * rr(13, 25);
      if (w.clear(x, -105, z, 7)) rocks.push({ x, y: -106.4, z, s: rr(0.8, 3.4), ry: rr(0, 6), c: w.pick(['#8a8a7c', '#a4a290', '#6e6c60']) });
    }
    w.scatter(boulder(3), K.plain('#ffffff', { rough: 1 }), rocks);
    const foam = [];
    for (let i = 0; i < 80; i++) foam.push({ x: 149 + rr(-13, 13), y: -105.6, z: rr(-260, 260), w: rr(3, 7), h: rr(0.8, 1.6) });
    w.billboards(foam, { color: '#ffffff', shade: '#d8ece8', opacity: 0.5 });
    {
      const planks = [], posts = [];
      for (let i = 0; i <= 40; i++) {
        const k = i / 40, x = 122 + k * 56, y = -82 - Math.sin(k * Math.PI) * 5;
        planks.push({ x, y, z: 0, rz: Math.cos(k * Math.PI) * -0.27 });
        for (const z of [-1.8, 1.8]) posts.push({ x, y: y + 0.9, z });
      }
      w.scatter(new THREE.BoxGeometry(1.1, 0.25, 3.6), K.plain('#a07a40', { rough: 1 }), planks);
      w.scatter(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 5), K.plain('#c8a860', { rough: 1 }), posts, { cast: false });
      for (const z of [-1.8, 1.8]) {
        const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => V(122 + i * 7, -80.2 - Math.sin((i / 8) * Math.PI) * 5, z)));
        K.mesh(new THREE.TubeGeometry(curve, 40, 0.14, 6), K.plain('#c8a860', { rough: 1 }), { parent: w.scene, cast: false });
      }
      for (const x of [121, 179]) for (const z of [-2.4, 2.4]) K.put(w, K.block(1.6, 30, 1.6, 3), stone).position.set(x, -95, z);
      K.sight(w, 'Pont de corde', 150, -86, 0);
    }
    const clouds = [];
    for (let i = 0; i < 190; i++) {
      const a = rr(0, Math.PI * 2), r = rr(130, 420);
      const x = Math.sin(a) * r, z = -30 + Math.cos(a) * r, y = rr(-58, -24);
      if (w.clear(x, y, z, 30)) clouds.push({ x, y, z, w: rr(30, 76), h: rr(10, 22) });
    }
    w.billboards(clouds, { color: '#ffffff', shade: '#c8d8e0', opacity: 0.55 });

    // ---------- La forêt de nuages ----------
    const trees = [];
    for (let i = 0; i < 4200; i++) {
      const x = rr(-330, 330), z = rr(-380, 330);
      if (Math.abs(x) < 106 && z > -150 && z < 122) continue;
      if (Math.hypot(x - HX, z - HZ) < 90 || (x > 118 && x < 180)) continue;
      const y = w.ground(x, z);
      if (y > 70 || !w.clear(x, y + 3, z, 6) || !w.clear(x, y + 7, z, 6)) continue;
      trees.push({ x, y: y - 0.4, z, s: rr(1, 2), ry: rr(0, 6), c: w.pick(['#356a2c', '#4a8438', '#2c5a30', '#5a8a30']) });
    }
    plantTrees(w, leafy(11), trees, { sector: 240 });

    // ---------- Les lamas et le condor ----------
    const llama = (x, z, ry, coat) => {
      const g = new THREE.Group();
      const fur = K.plain(coat, { rough: 1 }), black = K.plain('#2a2018');
      const p = (geo, pair, pos, rot, parent = g) => K.mesh(geo, pair, { parent, pos, rot });
      p(new THREE.SphereGeometry(0.7, 14, 10).scale(0.85, 0.85, 1.45), fur, [0, 1.5, 0]);
      for (const [a, b] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]]) p(new THREE.CylinderGeometry(0.11, 0.09, 1.2, 8), fur, [a, 0.6, b]);
      const neck = new THREE.Group();
      neck.position.set(0, 1.7, 0.8);
      g.add(neck);
      p(new THREE.CylinderGeometry(0.2, 0.3, 1.3, 10), fur, [0, 0.55, 0.15], [0.25, 0, 0], neck);
      p(new THREE.BoxGeometry(0.42, 0.4, 0.75), fur, [0, 1.3, 0.45], null, neck);
      for (const s of [-1, 1]) {
        p(new THREE.ConeGeometry(0.09, 0.42, 6), fur, [s * 0.15, 1.7, 0.25], null, neck);
        p(new THREE.SphereGeometry(0.06, 8, 6), black, [s * 0.22, 1.36, 0.62], null, neck);
        p(new THREE.ConeGeometry(0.06, 0.2, 5), K.plain('#d8283c'), [s * 0.24, 1.6, 0.25], [0, 0, s * 2.4], neck);
      }
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      g.userData.sight = 'Lama';
      w.add(g);
      w.animate((dt, time) => (neck.rotation.x = Math.max(0, Math.sin(time * 0.6 + x)) * 1.3));
    };
    for (const [x, z, c] of [[10, -15, '#f4ecd8'], [12, -40, '#b88458'], [8, 20, '#e8d4b0'], [-13, -58, '#8a6040'], [13, -62, '#f4ecd8'], [-12, 30, '#c8a070']]) {
      if (w.clear(x, 2, z, 4.5)) llama(x, z, rr(0, 6), c);
    }
    {
      const bird = new THREE.Group();
      const black = K.plain('#1c1a22', { rough: 0.8, side: THREE.DoubleSide }), white = K.plain('#f4f0e8', { side: THREE.DoubleSide });
      K.mesh(new THREE.SphereGeometry(0.8, 12, 8).scale(0.8, 0.7, 2.1), black, { parent: bird });
      K.mesh(new THREE.TorusGeometry(0.42, 0.18, 8, 16), white, { parent: bird, pos: [0, 0.05, 1.25] });
      K.mesh(new THREE.SphereGeometry(0.34, 10, 8), K.plain('#b86858'), { parent: bird, pos: [0, 0.2, 1.75] });
      const wings = [-1, 1].map((s) => {
        const pivot = new THREE.Group();
        K.mesh(new THREE.BoxGeometry(5.6, 0.14, 1.6), black, { parent: pivot, pos: [s * 3, 0, 0] });
        K.mesh(new THREE.BoxGeometry(3.2, 0.16, 0.6), white, { parent: pivot, pos: [s * 2.4, 0.02, 0.1] });
        for (let i = 0; i < 5; i++) K.mesh(new THREE.BoxGeometry(1.5, 0.06, 0.22), black, { parent: pivot, pos: [s * 6.3, 0, -0.65 + i * 0.33], rot: [0, s * (i - 2) * 0.16, 0] });
        bird.add(pivot);
        return { pivot, s };
      });
      bird.userData.sight = 'Condor';
      w.add(bird);
      w.animate((dt, time) => {
        const a = time * 0.16;
        bird.position.set(58 + Math.sin(a) * 34, 58 + Math.sin(a * 2.3) * 5, -52 + Math.cos(a) * 46);
        bird.rotation.set(0, a + Math.PI / 2, 0.22);
        for (const { pivot, s } of wings) pivot.rotation.z = s * (0.14 + Math.sin(time * 1.1) * 0.12);
      });
    }
    const crowd = [];
    for (let i = 0; i < 90; i++) {
      const x = rr(-15, 15), z = rr(-72, 40);
      if (w.clear(x, 1.5, z, 4)) crowd.push({ x, y: 0.02, z });
    }
    K.people(w, crowd);

    w.particles({ count: 220, box: 60, color: '#ffffff', size: 0.07, fall: 0.1, sway: 1.8, opacity: 0.5 });
    w.supports({ color: '#c8a888', real: '#6a5240', from: marks.gate + 20, to: marks.tomb - 8, every: 11 });
    w.supports({ color: '#c8a888', real: '#6a5240', from: marks.windows - 20, to: marks.hall - 6, every: 11 });
    w.supports({ color: '#c8a888', real: '#6a5240', from: marks.back + 40, to: w.track.length - 6, every: 12 });
    w.hoops([marks.terraces + 40], ['#ffd23f'], { radius: 3.8 });
    w.hoops([marks.dive + 34, marks.river + 40], ['#ff8a5a'], { radius: 4 });
    w.blocked = (p, s) => (s > marks.tomb - 30 && s < marks.rock) || (s > marks.climb - 20 && s < marks.plunge + 20);

    w.admire(marks.gate + 40, marks.tomb - 20, [-8, 6, -20], 0.45);
    w.admire(marks.windows - 16, marks.stone - 6, [-42, 4, -33], 0.6);
    w.admire(marks.stone, marks.hall - 30, [-40, 10, -67], 0.5);
    w.admire(marks.rock, marks.climb + 30, [0, 55, -170], 0.45);
    w.admire(marks.summit, marks.dive + 12, [-6, 0, -20], 0.8);
    w.admire(marks.river + 16, marks.back - 30, [150, -86, 0], 0.35);
    w.admire(marks.back + 70, w.track.length - 60, [0, 20, -100], 0.45);
    // Le plateau et les pentes : herbes, fleurs des Andes, pierres tombées et arbustes.
    dress(w, [
      ['tuft', ['#5a8a34', '#6a9a3a', '#7aa848'], 1000, { near: 4, far: 42 }],
      [['stems', 'petals'], ['#ffd23f', '#ff7a8a', '#f4f0ff', '#c87aff'], 460, { near: 4, far: 34, base: '#4a7a2a', size: [0.8, 1.5] }],
      ['stone', ['#c8c4b8', '#a8a498', '#8a8a7c'], 260, { near: 4, far: 40, size: [0.4, 1.2] }],
      ['bush', ['#3f6a2a', '#5a8a34'], 200, { near: 7, far: 45 }],
    ], { seed: 62, height: (x, z) => (Math.abs(x) < 62 && z > -104 && z < 80 ? 0 : w.ground(x, z)) });
  },
};
