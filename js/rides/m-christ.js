// Le Christ Rédempteur : la forêt, la statue dehors et dedans, puis Rio vu du ciel.
import { Builder, FLAG, sample, frame } from '../track.js';
import { leafy, plantTrees, palm, plantPalms, boulder } from './props.js';
import * as K from './m-commun.js';

const { THREE, V } = K;

const CITY = -150;
// La silhouette de la robe : hauteur, demi-largeur, demi-profondeur.
const BODY = [[24, 14.5, 11], [28, 14, 10.6], [46, 11.6, 9.4], [62, 11, 9], [76, 12.2, 9.4], [86, 13.4, 9], [95, 12.4, 8], [99, 7, 6], [102, 4.6, 4.8]];
// La manche : distance à l'axe, dessus, dessous, demi-profondeur.
const ARM = [[9, 97, 74, 7.6], [15, 96.6, 80, 6.2], [25, 96, 83, 5.2], [34, 95.6, 82.6, 4.8], [38, 95.2, 84, 4.4]];
const lerpRow = (table, x) => {
  if (x <= table[0][0]) return table[0];
  for (let i = 1; i < table.length; i++) {
    if (x <= table[i][0]) {
      const a = table[i - 1], b = table[i], k = (x - a[0]) / (b[0] - a[0]);
      return a.map((v, j) => v + (b[j] - v) * k);
    }
  }
  return table[table.length - 1];
};

// La montée en spirale, à l'intérieur de la statue.
function spiral() {
  const out = [];
  const turns = 5.75, n = Math.round(turns * 8);
  for (let i = 1; i <= n; i++) {
    const a = ((270 + (360 * turns * i) / n) * Math.PI) / 180;
    out.push([Math.sin(a) * 5.8, 4 + (83.5 * i) / n, Math.cos(a) * 5.8]);
  }
  return out;
}

function track() {
  const b = new Builder(-94, -38, 66, 90).straight(18, 0, FLAG.STATION);
  b.spline([
    [-50, -36, 74, { m: 'forest', v: 11 }], [-10, -31, 82], [34, -24, 70], [66, -17, 36, { v: -11 }], [72, -9, -10], [50, -2, -48],
    [12, 2, -62, { m: 'summit', v: 11 }], [-28, 6, -50], [-52, 10, -16], [-48, 12, 26],
    // Le tour de la statue, de plus en plus haut.
    [-20, 13, 52, { m: 'orbit', v: 13 }], [20, 16, 52], [48, 24, 24], [52, 36, -16], [24, 48, -46], [-16, 58, -50], [-46, 68, -28], [-54, 80, 8], [-36, 93, 36],
    [-10, 103, 27, { m: 'face', v: 4.5 }], [10, 105, 26], [30, 102, 17],
    // Le long des bras.
    [44, 100, 9], [46, 99.6, 2, { m: 'arms', v: 7 }], [38, 99.6, -1], [23, 100, -1], [14, 101.5, -9], [0, 103, -14], [-14, 101.5, -9], [-23, 100, -1], [-38, 99.6, 0], [-50, 98, -4],
    [-56, 90, -20], [-44, 68, -40, { v: 17 }], [-22, 36, -52], [-6, 12, -52],
    // La chapelle du piédestal, puis l'intérieur de la statue.
    [0, 4, -40, { m: 'chapel', v: 6 }], [0, 3, -24], [-1.6, 3, -15], [-5.4, 3.5, -8], [-5.8, 4, 0, { m: 'heart', v: -10 }],
    ...spiral(),
    // La sortie par le bras droit.
    [-8, 87.5, -4.4, { m: 'arm', v: 7 }], [-17, 87.5, -0.6], [-27, 87.5, 0], [-34, 87.3, 2], [-38, 86, 9],
    [-41, 76, 26, { m: 'rio', v: 26 }], [-46, 42, 54], [-58, -18, 94], [-76, -88, 138], [-92, -128, 184],
    [-76, -141, 238, { m: 'beach', v: 17 }], [-30, -142, 262], [30, -142, 268], [90, -140, 256], [130, -130, 230],
    // Autour du Pain de Sucre.
    [150, -114, 206, { m: 'sugar', v: 15 }], [190, -98, 204], [224, -86, 170], [225, -76, 128], [198, -68, 98], [154, -62, 94], [122, -60, 120],
    [88, -68, 146, { m: 'return', v: 19 }], [36, -74, 164], [-30, -70, 174], [-92, -62, 164], [-142, -52, 134], [-170, -44, 98], [-164, -38, 74, { v: 9 }], [-142, -38, 66], [-128, -38, 66],
  ], { v: 9 });
  return b.arrive();
}

export default {
  id: 'christ',
  name: 'Le Christ Rédempteur',
  about: 'La forêt du Corcovado, la statue vue de près et de l’intérieur, puis Rio de Janeiro vu du ciel.',
  merveille: 'Brésil, Rio de Janeiro',
  track,
  theme: {
    seed: 239, rail: '#2ab8d0', spine: '#f4c830', realRail: '#1c8a9c', realSpine: '#a8861c', accent: '#2a9a50',
    train: 'oiseau', trail: 'etoiles', beads: ['#ffe27a', '#7ae8ff'],
    cars: ['#1c9a58', '#f4c830', '#2a7ad0', '#f4c830', '#1c9a58'], real: { paint: '#146a3c', accent: '#f4c830' },
  },
  look: {
    top: '#2c74c8', hor: '#ffe2c2', bot: '#8aa890', sun: '#ffd9a0', dir: [0.5, 0.5, 0.55], sunI: 3,
    hs: '#d8ecff', hg: '#5a7048', hi: 1.1, fog: '#d6d8dc', near: 320, far: 1300, env: 0.6, exposure: 0.95, bloom: 0.34, clouds: 0.5, glow: 0.2,
  },
  zones: [
    { mark: 'forest', name: 'La forêt de la Tijuca' }, { mark: 'summit', name: 'Le sommet du Corcovado' }, { mark: 'orbit', name: 'Autour du Christ' },
    { mark: 'face', name: 'Face à face' }, { mark: 'arms', name: 'Le long des bras' }, { mark: 'chapel', name: 'La chapelle' },
    { mark: 'heart', name: 'Au cœur de la statue' }, { mark: 'arm', name: 'Le bras droit' }, { mark: 'rio', name: 'La plongée sur Rio' },
    { mark: 'beach', name: 'La plage de Copacabana' }, { mark: 'sugar', name: 'Le Pain de Sucre' }, { mark: 'return', name: 'Le retour' },
  ],
  ambience: { wind: true, birds: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const marks = w.track.marks;
    const tmp = frame();
    const route = [];
    for (let s = 0; s < w.track.length; s += 1.2) route.push(sample(w.track, s, tmp).p.clone());
    const near = (x, y, z, r, list = route) => list.some((p) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && (p.x - x) ** 2 + (p.y + 1.2 - y) ** 2 + (p.z - z) ** 2 < r * r);
    // La statue n'est ouverte que là où la voie la traverse vraiment : la sortie par le bras.
    const between = (a, b) => route.slice(Math.max(0, Math.floor(a / 1.2)), Math.ceil(b / 1.2));
    const throughBody = between(marks.arm - 2, marks.arm + 26), throughArm = between(marks.arm + 22, marks.rio + 14);

    const skin = K.skin(K.veined('#eae6da', '#b4b0a2', 121, 90), { rough: 0.8, side: THREE.DoubleSide });
    const shade = K.plain('#cac6b8', { rough: 0.9 });
    const dark = K.plain('#57534a', { rough: 0.9 });
    const granite = K.skin(K.stone({ base: '#6a6660', joint: '#38342e', rows: 9, cols: 5, seed: 122, vary: 0.24 }), { side: THREE.DoubleSide });
    const terraceStone = K.skin(K.stone({ base: '#c8c0b0', joint: '#8a8272', rows: 8, cols: 8, seed: 123, vary: 0.14 }));

    // Une surface paramétrée, percée là où passe la voie. pos(u, v) avec u et v de 0 à 1.
    const sheet = (n, m, pos, { hole = 4.6, list = route, uvu = 1, uvv = 1 } = {}) => {
      const p = [], uv = [], idx = [];
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
        const q = pos(i / n, j / m);
        p.push(q.x, q.y, q.z);
        uv.push((i / n) * uvu, (j / m) * uvv);
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const q = j * (n + 1) + i, c = pos((i + 0.5) / n, (j + 0.5) / m);
        if (hole && near(c.x, c.y, c.z, hole, list)) continue;
        idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };

    // ---------- La montagne ----------
    const hill = (x, z) => {
      const r = Math.hypot(x, z);
      if (r < 34) return -1.6;
      if (r < 120) return -1.6 - (r - 34) * 0.72;
      return Math.max(CITY, -63.5 - (r - 120) * 1.1);
    };
    w.terrain({
      cell: 8, margin: 300, clearance: 3.6, flat: 9, slope: 1.5,
      height: (x, z) => {
        const r = Math.hypot(x, z);
        if (z > 292 || (x > 252 && z > -60)) return CITY - 8;
        let h = hill(x, z);
        // Les collines de la baie, au loin.
        if (r > 330 && z < 250) h = Math.max(h, CITY + Math.pow(K.noise3(x / 95, 6, z / 95), 2.4) * 300 * THREE.MathUtils.smoothstep(r, 330, 470));
        return h > CITY + 1 && r > 36 ? h + (K.noise3(x * 0.06, 3, z * 0.06) - 0.5) * 7 : h;
      },
      color: (c, x, y, z, up) => {
        const n = K.noise3(x * 0.03, 1, z * 0.03);
        if (y < CITY + 3) return c.set(z > 252 && x < 160 ? '#ecd8a4' : '#a8a69a').lerp(new THREE.Color('#8c9484'), z > 252 ? 0 : n);
        if (up < 0.45) return c.set('#7a766c').lerp(new THREE.Color('#5a6a48'), n);
        return c.set('#2f6c30').lerp(new THREE.Color('#5c9440'), n);
      },
    });

    // ---------- La terrasse du sommet ----------
    K.put(w, K.block(60, 3, 52, 6), terraceStone, { cast: false }).position.set(0, -1.5, 2);
    for (const [wd, dp, x, z] of [[60, 0.8, 0, 28], [0.8, 52, -30, 2], [0.8, 52, 30, 2], [60, 0.8, 0, -24]]) {
      const n = Math.round(Math.max(wd, dp) / 2.6);
      for (let i = 0; i <= n; i++) {
        const px = x + (wd > dp ? -wd / 2 + (wd * i) / n : 0), pz = z + (dp > wd ? -dp / 2 + (dp * i) / n : 0);
        if (near(px, 1, pz, 5)) continue;
        K.put(w, K.block(0.6, 1.5, 0.6, 2), terraceStone, { cast: false }).position.set(px, 0.75, pz);
        K.put(w, K.block(wd > dp ? wd / n : 0.7, 0.35, dp > wd ? dp / n : 0.7, 2), terraceStone, { cast: false }).position.set(px, 1.6, pz);
      }
    }

    // ---------- Le piédestal et la chapelle ----------
    for (const [half, y, h] of [[20, 0.5, 1], [18.4, 1.5, 1]]) {
      for (const [x, z, wd, dp] of [[0, half - 1.4, half * 2, 2.8], [-half + 1.4, 0, 2.8, half * 2 - 5.6], [half - 1.4, 0, 2.8, half * 2 - 5.6], [-half / 2 - 3, -half + 1.4, half - 6, 2.8], [half / 2 + 3, -half + 1.4, half - 6, 2.8]]) K.put(w, K.block(wd, h, dp, 4), granite, { cast: false }).position.set(x, y, z);
    }
    K.put(w, K.wall(32, 24, 1.4, [], 6), granite).position.set(0, 0, 16);
    K.put(w, K.wall(32, 24, 1.4, [{ x: 0, w: 8, h: 8.4, kind: 'round' }], 6), granite).position.set(0, 0, -16);
    for (const x of [-16, 16]) {
      const m = K.put(w, K.wall(32, 24, 1.4, [], 6), granite);
      m.position.set(x, 0, 0);
      m.rotation.y = Math.PI / 2;
    }
    K.put(w, K.archFrame(8, 8.4, 'round', 1, 0.8, 4), terraceStone).position.set(0, 0, -16.8);
    K.put(w, sheet(34, 34, (u, v) => V(-17 + u * 34, 24.2, -17 + v * 34), { uvu: 6, uvv: 6 }), granite);
    const inMarble = K.lit(K.veined('#e8ded0', '#a89a88', 124, 60));
    const inFloor = K.lit(K.stone({ base: '#b8a898', joint: '#5a4a3c', rows: 8, cols: 8, seed: 125, vary: 0.3 }));
    const chapelLights = [[-10, 9, -10], [10, 9, -10], [-10, 9, 10], [10, 9, 10], [0, 12, 12]].map((p) => ({ p, c: '#ffd0a0', k: 0.6, r: 6 }));
    for (const [x, z, ry] of [[0, 15.1, Math.PI], [-15.1, 0, Math.PI / 2], [15.1, 0, -Math.PI / 2]]) K.inner(w, new THREE.PlaneGeometry(30.4, 16).rotateY(ry).translate(x, 8, z), inMarble, chapelLights, '#6a5c50', 1.6);
    for (const x of [-9.7, 9.7]) K.inner(w, new THREE.PlaneGeometry(11, 16).translate(x, 8, -15.1), inMarble, chapelLights, '#6a5c50', 1.6);
    K.inner(w, new THREE.PlaneGeometry(8.4, 7).translate(0, 12.5, -15.1), inMarble, chapelLights, '#6a5c50', 1.6);
    K.inner(w, K.metric(sheet(20, 20, (u, v) => V(-15.2 + u * 30.4, 0.05, -15.2 + v * 30.4), { hole: 0 }), 5), inFloor, chapelLights, '#4a3c30', 1.6);
    K.inner(w, K.metric(sheet(30, 30, (u, v) => V(-15.2 + u * 30.4, 16, -15.2 + v * 30.4), { hole: 4.4 }), 6), inMarble, chapelLights, '#5a4c44', 1.6);
    // Les vitraux.
    const glass = (seed) => {
      const r = K.rng(seed);
      return K.canvasTexture(128, 256, (g, W, H) => {
        g.fillStyle = '#2a1c14';
        g.fillRect(0, 0, W, H);
        const inks = ['#2a68d8', '#38a0e0', '#e84848', '#f4c030', '#38b060', '#a050c0'];
        for (let y = 0; y < 12; y++) for (let x = 0; x < 6; x++) {
          g.fillStyle = inks[Math.floor(r() * inks.length)];
          g.fillRect(x * 21 + 4, y * 21 + 4, 17, 17);
        }
        g.strokeStyle = '#f4d878';
        g.lineWidth = 9;
        g.beginPath();
        g.moveTo(W / 2, 30);
        g.lineTo(W / 2, H - 30);
        g.moveTo(24, 96);
        g.lineTo(W - 24, 96);
        g.stroke();
      }, [1, 1]);
    };
    [[-14.9, -7, Math.PI / 2], [-14.9, 7, Math.PI / 2], [14.9, -7, -Math.PI / 2], [14.9, 7, -Math.PI / 2], [-9, 14.9, Math.PI], [9, 14.9, Math.PI]].forEach(([x, z, ry], i) => {
      const pane = new THREE.MeshBasicMaterial({ map: glass(130 + i), side: THREE.DoubleSide });
      K.mesh(new THREE.PlaneGeometry(3.6, 7.6), { toon: pane, real: pane }, { parent: w.scene, pos: [x, 8.4, z], rot: [0, ry, 0], cast: false });
    });
    // L'autel et Notre-Dame d'Aparecida : la petite statue sombre au manteau bleu.
    {
      const g = new THREE.Group();
      const white = K.plain('#f4ece0', { glow: [0.12, 0.12] }), gold = K.plain('#f4c848', { metal: 0.7, rough: 0.25, glow: [0.8, 1] });
      const p = (geo, pair, pos, rot) => K.mesh(geo, pair, { parent: g, pos, rot, cast: false });
      p(new THREE.BoxGeometry(7, 1.6, 2.4), white, [0, 0.8, 0]);
      p(new THREE.BoxGeometry(7.4, 0.25, 2.7), gold, [0, 1.7, 0]);
      p(new THREE.CylinderGeometry(0.7, 0.9, 0.6, 16), gold, [0, 2.1, 0]);
      p(new THREE.ConeGeometry(1.35, 3.2, 24), K.plain('#1c3ca8', { glow: [0.25, 0.25] }), [0, 4, 0]);
      p(new THREE.ConeGeometry(0.62, 2.4, 20), K.plain('#4a2c1c', { glow: [0.15, 0.15] }), [0, 3.7, -0.62]);
      p(new THREE.SphereGeometry(0.42, 16, 12), K.plain('#5a3422', { glow: [0.15, 0.15] }), [0, 5.55, -0.2]);
      p(new THREE.CylinderGeometry(0.42, 0.3, 0.4, 10, 1, true), gold, [0, 6.05, -0.2]);
      for (let i = 0; i < 7; i++) p(new THREE.SphereGeometry(0.1, 8, 6), gold, [Math.sin((i / 7) * 6.28) * 0.42, 6.3, -0.2 + Math.cos((i / 7) * 6.28) * 0.42]);
      for (const x of [-2.8, -1.9, 1.9, 2.8]) {
        p(new THREE.CylinderGeometry(0.11, 0.13, 1, 8), white, [x, 2.3, -0.4]);
        p(new THREE.OctahedronGeometry(0.16).scale(0.7, 1.6, 0.7), K.plain('#ffb040', { glow: [2.6, 3] }), [x, 3.05, -0.4]);
      }
      g.position.set(0, 0, 13.2);
      g.userData.sight = 'Notre-Dame d’Aparecida';
      w.add(g);
      w.billboards([-2.8, -1.9, 1.9, 2.8].map((x) => ({ x, y: 3.05, z: 12.8, w: 1.2, h: 1.6 })), { color: '#ffb040', shade: '#ff7a20', opacity: 0.5, additive: true, fog: false });
    }
    const pews = [];
    for (const x of [-11, 11]) for (let z = -10; z <= 6; z += 3.2) pews.push({ x, y: 0.6, z });
    w.scatter(new THREE.BoxGeometry(5, 1, 1), K.plain('#6a4222', { rough: 0.8 }), pews.filter((p) => w.clear(p.x, 2, p.z, 4.4)), { cast: false });

    // ---------- La statue ----------
    const around = (a) => V(Math.sin(a), 0, Math.cos(a));
    const body = (scale, folds) => (u, v) => {
      const y = 24 + v * 78;
      const [, rx, rz] = lerpRow(BODY, y);
      const a = u * Math.PI * 2;
      // Les plis de la robe.
      const f = 1 + folds * Math.sin(a * 16 + Math.sin(a * 3) * 2) * THREE.MathUtils.clamp((78 - y) / 30, 0.15, 1);
      const d = around(a);
      return V(d.x * rx * scale * f, y, d.z * rz * scale * f);
    };
    const armAt = (side, scale) => (u, v) => {
      const x = 9 + v * 29;
      const [, top, bot, rz] = lerpRow(ARM, x);
      const a = u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const boxy = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.72);
      return V(side * x, (top + bot) / 2 + boxy(s) * ((top - bot) / 2) * scale, boxy(c) * rz * scale);
    };
    K.put(w, sheet(128, 96, body(1, 0.05), { uvu: 8, uvv: 9, list: throughBody, hole: 3.6 }), skin);
    for (const side of [-1, 1]) {
      K.put(w, sheet(44, 52, armAt(side, 1), { uvu: 4, uvv: 4, hole: side < 0 ? 3.6 : 0, list: throughArm }), skin);
      // Le poignet, fermé, puis la main ouverte.
      const [, top, bot, rz] = ARM[ARM.length - 1];
      K.put(w, new THREE.CircleGeometry(1, 40).scale(rz, (top - bot) / 2, 1).rotateY((side * Math.PI) / 2).translate(side * 37.9, (top + bot) / 2, 0), shade);
      const hand = new THREE.Group();
      K.mesh(new THREE.BoxGeometry(5.4, 5.6, 1.5), skin, { parent: hand, pos: [side * 2.5, 0, 0] });
      for (let i = 0; i < 4; i++) K.mesh(new THREE.CylinderGeometry(0.55, 0.62, 3.8 - Math.abs(i - 1.5) * 0.5, 10), skin, { parent: hand, pos: [side * (6.9 - Math.abs(i - 1.5) * 0.25), 2 - i * 1.32, 0], rot: [0, 0, Math.PI / 2] });
      K.mesh(new THREE.CylinderGeometry(0.55, 0.75, 3, 10), skin, { parent: hand, pos: [side * 3.2, 3.6, 0.2], rot: [0, 0, side * -0.7] });
      hand.position.set(side * 38, 90.5, 0);
      w.add(hand);
      // Les bords des manches.
      const cuff = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => armAt(side, 1.04)(i / 12, 0.985)), true);
      K.mesh(new THREE.TubeGeometry(cuff, 48, 0.45, 8, true), shade, { parent: w.scene });
    }
    // Le col, la ceinture et le Sacré-Cœur sur la poitrine.
    for (const [y, t] of [[62, 0.5], [99, 0.55], [24.6, 0.7]]) {
      const ring = new THREE.CatmullRomCurve3(Array.from({ length: 32 }, (_, i) => body(1.035, 0)(i / 32, (y - 24) / 78)), true);
      K.mesh(new THREE.TubeGeometry(ring, 80, t, 8, true), shade, { parent: w.scene });
    }
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -1.6);
    heartShape.bezierCurveTo(-2.6, 0, -1.8, 2.2, 0, 0.8);
    heartShape.bezierCurveTo(1.8, 2.2, 2.6, 0, 0, -1.6);
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.7, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2 });
    K.put(w, heartGeo.clone(), shade).position.set(0, 80, 9.3);
    // La tête, les cheveux, la barbe et le visage.
    {
      const head = new THREE.Group();
      const p = (geo, pair, pos, rot) => K.mesh(geo, pair, { parent: head, pos, rot });
      p(new THREE.SphereGeometry(7, 48, 36).scale(0.9, 1.1, 0.95), skin, [0, 0, 0]);
      p(new THREE.SphereGeometry(7.6, 40, 28, Math.PI * 0.82, Math.PI * 1.36).scale(0.94, 1.1, 0.98), shade, [0, 0.25, -0.1]);
      p(new THREE.SphereGeometry(7.5, 40, 12, 0, Math.PI * 2, 0, Math.PI * 0.27).scale(0.92, 1.12, 0.97), shade, [0, 0.3, 0]);
      for (const s of [-1, 1]) {
        p(new THREE.CapsuleGeometry(1.7, 6.6, 6, 14).scale(0.6, 1, 1.35), shade, [s * 5.5, -5, -0.9], [0, 0, s * 0.14]);
        // Les paupières baissées et les sourcils.
        p(new THREE.SphereGeometry(1.05, 16, 10).scale(1.15, 0.55, 0.45), skin, [s * 2.3, 0.9, 6.3]);
        p(new THREE.TorusGeometry(1.05, 0.13, 6, 20, Math.PI), dark, [s * 2.3, 0.95, 6.78], [0, 0, Math.PI]);
        p(new THREE.TorusGeometry(1.7, 0.2, 6, 20, Math.PI * 0.62), shade, [s * 2.4, 1.05, 6.55], [0, 0, Math.PI * 0.19]);
        p(new THREE.CapsuleGeometry(0.22, 1.7, 4, 8), shade, [s * 1.05, -3.25, 6.25], [0, 0, s * 1.2]);
      }
      p(new THREE.CylinderGeometry(0.34, 0.8, 3.4, 12), skin, [0, -0.6, 6.75], [-0.16, 0, 0]);
      p(new THREE.SphereGeometry(0.82, 14, 10).scale(1.15, 0.8, 0.9), skin, [0, -2.2, 6.85]);
      p(new THREE.TorusGeometry(1.5, 0.11, 6, 16, Math.PI * 0.34), dark, [0, -2.75, 6.3], [0, 0, Math.PI * 1.33]);
      p(new THREE.SphereGeometry(3.4, 24, 18).scale(1, 0.95, 0.62), shade, [0, -5.6, 3.9]);
      head.position.set(0, 108.5, 0.4);
      head.scale.set(0.94, 1.04, 1);
      head.rotation.x = 0.1;
      w.add(head);
    }
    K.sight(w, 'Christ Rédempteur', 0, 92, 9);
    // Deux anneaux dorés encadrent le passage vers le bras et la sortie.
    const gilt = K.plain('#d8b458', { metal: 0.6, rough: 0.35, glow: [0.25, 0.5] });
    K.mesh(new THREE.TorusGeometry(3.6, 0.4, 10, 40), gilt, { parent: w.scene, pos: [-12.2, 88.8, -2.7], rot: [0, Math.PI / 2 - 0.4, 0], cast: false });
    K.mesh(new THREE.TorusGeometry(3.5, 0.45, 10, 40).scale(1.15, 1, 1), gilt, { parent: w.scene, pos: [-35.7, 88, 5], cast: false });

    // ---------- L'intérieur de la statue ----------
    const inConcrete = K.lit(K.stone({ base: '#c4c0b8', joint: '#8a867c', rows: 4, cols: 2, seed: 126, vary: 0.08 }));
    const coreLights = [28, 40, 52, 64, 76, 88, 98].map((y) => ({ p: [0, y, 0], c: '#ffe8cc', k: 0.55, r: 6.5 }));
    K.inner(w, sheet(72, 90, body(0.93, 0), { uvu: 14, uvv: 24, list: throughBody, hole: 3.6 }), inConcrete, coreLights, '#56544e', 1.4);
    for (const side of [-1, 1]) K.inner(w, sheet(40, 48, armAt(side, 0.9), { uvu: 7, uvv: 9, hole: side < 0 ? 3.4 : 0, list: throughArm }), inConcrete, [12, 22, 32].map((x) => ({ p: [side * x, 91.5, 0], c: '#ffe8cc', k: 0.6, r: 4 })), '#56544e', 1.3);
    // Les planchers de béton, traversés par la voie.
    for (const y of [36, 50, 64, 92]) {
      const [, rx, rz] = lerpRow(BODY, y);
      K.inner(w, K.metric(sheet(26, 26, (u, v) => {
        const x = (u * 2 - 1) * rx * 0.92, z = (v * 2 - 1) * rz * 0.92;
        const k = Math.min(1, 1 / Math.max(1e-3, Math.hypot(x / (rx * 0.92), z / (rz * 0.92))));
        return V(x * k, y, z * k);
      }, { hole: 4.2 }), 4), inConcrete, coreLights, '#3a322c', 1.4);
    }
    const lampGeo = new THREE.OctahedronGeometry(0.34).scale(0.7, 1.5, 0.7);
    for (const l of coreLights) {
      if (!w.clear(l.p[0], l.p[1], l.p[2], 3)) continue;
      K.mesh(lampGeo, K.plain('#ffd080', { glow: [2.6, 3] }), { parent: w.scene, pos: l.p, cast: false });
    }
    // Le cœur sculpté, à l'intérieur de la poitrine.
    const heart = K.mesh(heartGeo.clone().center().scale(1.15, 1.15, 1.15), K.plain('#e83048', { rough: 0.35, metal: 0.3, glow: [1.1, 1.3] }), { parent: w.scene, pos: [0, 82, 0], cast: false });
    heart.userData.sight = 'Cœur du Christ';
    w.animate((dt, time) => {
      heart.rotation.y = time * 0.7;
      heart.scale.setScalar(1 + Math.pow(Math.max(0, Math.sin(time * 4.2)), 6) * 0.09);
    });
    w.billboards([{ x: 0, y: 82, z: 0, w: 8, h: 8 }], { color: '#ff7a68', shade: '#ff5048', opacity: 0.28, additive: true, fog: false });

    // Les caméras ne traversent ni le piédestal, ni la robe, ni les bras.
    (w.masses ||= []).push({
      push(p) {
        const ax = Math.abs(p.x);
        if (p.y < 26 && ax < 19 && Math.abs(p.z) < 19) {
          if (ax > Math.abs(p.z)) p.x = Math.sign(p.x) * 19;
          else p.z = Math.sign(p.z || 1) * 19;
        }
        if (p.y >= 24 && p.y < 117) {
          const [, rx, rz] = p.y > 101 ? [0, 8, 8] : lerpRow(BODY, p.y);
          const k = Math.hypot(p.x / (rx + 2.5), p.z / (rz + 2.5));
          if (k < 1) (p.x /= Math.max(k, 0.05)), (p.z /= Math.max(k, 0.05));
        }
        if (p.y > 76 && p.y < 99 && ax > 8 && ax < 46 && Math.abs(p.z) < 9) p.y = 99;
      },
    });
    for (const [a, b] of K.ranges(w, (p) => {
      if (p.y < 25 && Math.abs(p.x) < 15 && Math.abs(p.z) < 15.5) return true;
      if (p.y >= 25 && p.y < 99) {
        const [, rx, rz] = lerpRow(BODY, p.y);
        if (Math.hypot(p.x / rx, p.z / rz) < 0.97) return true;
      }
      const ax = Math.abs(p.x);
      return ax > 9 && ax < 38 && p.y > 82 && p.y < 95 && Math.abs(p.z) < lerpRow(ARM, ax)[3];
    }, marks.chapel - 10, marks.rio + 20)) (w.galleries ||= []).push([a, b]);

    // ---------- La forêt de la Tijuca ----------
    const trees = [], palms = [];
    for (let i = 0; i < 6200; i++) {
      const a = rr(0, Math.PI * 2), r = 36 + Math.pow(w.random(), 1.4) * 230;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (z > 210 || (Math.hypot(x - 170, z - 150) < 54)) continue;
      const y = w.ground(x, z);
      if (y < CITY + 4 || !w.clear(x, y + 3, z, 6) || !w.clear(x, y + 7, z, 6)) continue;
      const spot = { x, y: y - 0.5, z, ry: rr(0, 6) };
      if (w.random() < 0.9) trees.push({ ...spot, s: rr(0.9, 1.9), c: w.pick(['#2f6c30', '#3f8436', '#235a2c', '#5a9a34']) });
      else palms.push({ ...spot, s: rr(0.8, 1.2) });
    }
    plantTrees(w, leafy(13), trees, { sector: 220 });
    plantPalms(w, palm(), palms);
    // Les toucans, perchés près de la voie.
    const toucan = (x, y, z, ry) => {
      const g = new THREE.Group();
      const black = K.plain('#15131a', { rough: 0.7 });
      const p = (geo, pair, pos, rot, parent = g) => K.mesh(geo, pair, { parent, pos, rot });
      p(new THREE.CylinderGeometry(0.14, 0.18, 3, 8), K.plain('#6a4a2a'), [0, -0.1, 0], [0, 0, Math.PI / 2]);
      p(new THREE.CylinderGeometry(0.25, 0.35, 9, 8), K.plain('#6a4a2a'), [-1.3, -4.5, 0]);
      p(new THREE.SphereGeometry(0.55, 14, 10).scale(0.85, 1.25, 0.9), black, [0, 0.8, 0]);
      p(new THREE.SphereGeometry(0.34, 12, 10).scale(0.8, 1.1, 0.5), K.plain('#f8f0d8'), [0, 0.95, 0.34]);
      p(new THREE.ConeGeometry(0.22, 1.2, 8), black, [0, 0.05, -0.55], [-2.5, 0, 0]);
      const head = new THREE.Group();
      head.position.set(0, 1.55, 0.1);
      g.add(head);
      p(new THREE.SphereGeometry(0.34, 12, 10), black, [0, 0, 0], null, head);
      p(new THREE.ConeGeometry(0.26, 1.25, 10).scale(0.8, 1, 1.2), K.plain('#f49a18', { glow: [0.2, 0.2] }), [0, -0.02, 0.85], [Math.PI / 2, 0, 0], head);
      p(new THREE.SphereGeometry(0.1, 8, 6), black, [0, -0.04, 1.42], null, head);
      for (const s of [-1, 1]) p(new THREE.SphereGeometry(0.09, 8, 6), K.plain('#38a8e8'), [s * 0.27, 0.08, 0.2], null, head);
      g.position.set(x, y, z);
      g.rotation.y = ry;
      g.scale.setScalar(1.15);
      g.userData.sight = 'Toucan';
      w.add(g);
      w.animate((dt, time) => (head.rotation.y = Math.sin(time * 1.3 + x) * 0.8));
    };
    for (const [s, x, y, ry] of [[marks.forest + 12, 7.6, 0.6, -1.2], [marks.forest + 52, -7.8, 1.4, 1.4], [marks.forest + 108, 8, 0.2, -1.6], [marks.summit - 90, -7.8, 0.8, 1.2]]) {
      const p = K.beside(w, s, x, y);
      if (w.clear(p.x, p.y, p.z, 4.2)) toucan(p.x, p.y, p.z, ry + Math.atan2(K.station(w, s).t.x, K.station(w, s).t.z) + Math.PI);
    }
    const mist = [];
    for (let i = 0; i < 90; i++) {
      const a = rr(0, Math.PI * 2), r = rr(110, 270);
      const x = Math.sin(a) * r, z = Math.cos(a) * r, y = rr(-62, -28);
      if (z < 190 && w.clear(x, y, z, 30)) mist.push({ x, y, z, w: rr(30, 70), h: rr(9, 18) });
    }
    w.billboards(mist, { color: '#ffffff', shade: '#d8dce8', opacity: 0.5 });

    // ---------- Rio : la mer, la plage, la ville ----------
    K.water(w, new THREE.PlaneGeometry(1800, 700).rotateX(-Math.PI / 2).translate(0, CITY - 1.6, 640), '#1c6a9a', 0.93);
    K.water(w, new THREE.PlaneGeometry(650, 360).rotateX(-Math.PI / 2).translate(575, CITY - 1.6, 110), '#1c6a9a', 0.93);
    // La promenade de Copacabana, aux vagues noires et blanches.
    const waves = K.canvasTexture(256, 256, (g, W, H) => {
      g.fillStyle = '#f0ece0';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#2a2826';
      g.lineWidth = 34;
      for (let y = 32; y < H + 40; y += 85) {
        g.beginPath();
        for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin((x / W) * Math.PI * 4) * 22);
        g.stroke();
      }
    }, [52, 1]);
    K.mesh(new THREE.PlaneGeometry(330, 9).rotateX(-Math.PI / 2), K.skin(waves), { parent: w.scene, pos: [10, CITY + 0.45, 250], cast: false });
    const foam = [];
    for (let x = -165; x < 180; x += 5) foam.push({ x, y: CITY - 0.6, z: 291 + Math.sin(x * 0.09) * 2, w: 9, h: 1.6 });
    w.billboards(foam, { color: '#ffffff', shade: '#d8f0f4', opacity: 0.8 });
    const parasols = [], poles = [], towels = [];
    for (let i = 0; i < 260; i++) {
      const x = rr(-150, 150), z = rr(257, 287);
      if (!w.clear(x, CITY + 2, z, 4)) continue;
      const c = w.pick(['#e8303c', '#ffd23f', '#2a8ad8', '#f4f0e8', '#3aa860', '#ff7ac0']);
      parasols.push({ x, y: CITY + 2.2, z, c });
      poles.push({ x, y: CITY + 0.1, z });
      towels.push({ x: x + 1.6, y: CITY + 0.15, z: z + 0.6, ry: rr(-0.4, 0.4), c: w.pick(['#2ac8c8', '#ff9a3a', '#a05ad0', '#f4f0e8']) });
    }
    w.scatter(new THREE.ConeGeometry(1.5, 0.6, 10), K.plain('#ffffff', { side: THREE.DoubleSide }), parasols, { cast: false });
    w.scatter(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5).translate(0, 1.1, 0), K.plain('#f4f0e8'), poles, { cast: false });
    w.scatter(new THREE.BoxGeometry(0.9, 0.08, 1.9), K.plain('#ffffff'), towels, { cast: false });
    const beachPalms = [];
    for (let x = -150; x <= 160; x += 11) if (w.clear(x, CITY + 4, 244, 6)) beachPalms.push({ x, y: CITY, z: 244, s: rr(0.9, 1.3), ry: rr(0, 6) });
    plantPalms(w, palm(), beachPalms);
    const windows = K.canvasTexture(128, 256, (g, W, H) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, W, H);
      for (let y = 8; y < H - 8; y += 20) for (let x = 8; x < W - 8; x += 20) {
        g.fillStyle = w.random() < 0.18 ? '#f4d890' : '#54687c';
        g.fillRect(x, y, 12, 11);
      }
    }, [1, 1]);
    const towers = [], homes = [];
    for (let i = 0; i < 2600; i++) {
      const x = rr(-420, 300), z = rr(-330, 236);
      const r = Math.hypot(x, z);
      if (r < 205 || Math.hypot(x - 170, z - 150) < 62 || (x > 236 && z > -70) || Math.hypot(x + 250, z - 130) < 52) continue;
      const y = w.ground(x, z);
      if (y > CITY + 24 || !w.clear(x, y + 8, z, 17) || !w.clear(x, y + 22, z, 17)) continue;
      if (w.random() < 0.55) towers.push({ x, y: y - 0.5, z, sx: rr(6, 12), sy: z > 205 ? rr(12, 26) : rr(6, 30), sz: rr(6, 12), c: w.pick(['#f4f0e8', '#e8d8c0', '#c8d8e0', '#e8c0a8', '#d8e0d0']) });
      else homes.push({ x, y, z });
    }
    w.scatter(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), K.skin(windows, { rough: 0.7 }), towers, { cast: false, sector: 300 });
    K.village(w, homes, ['#e8604c', '#f4b83a', '#4a9ad8', '#68b868', '#f4f0e8', '#d878a8'], '#a85a3c', true);
    // Le stade du Maracanã.
    {
      const x = -250, z = 130;
      K.put(w, new THREE.CylinderGeometry(42, 46, 14, 48, 1, true).scale(1, 1, 0.8), K.plain('#e8e4dc', { side: THREE.DoubleSide })).position.set(x, CITY + 7, z);
      K.put(w, new THREE.TorusGeometry(37, 6, 8, 48).rotateX(Math.PI / 2).scale(1, 0.4, 0.8), K.plain('#c8ccd4')).position.set(x, CITY + 13, z);
      K.put(w, new THREE.CylinderGeometry(30, 30, 1, 40).scale(1, 1, 0.75), K.plain('#3a9a3c', { rough: 1 })).position.set(x, CITY + 0.8, z);
      K.put(w, new THREE.BoxGeometry(0.6, 0.2, 40), K.plain('#f4f4f4')).position.set(x, CITY + 1.4, z);
      K.sight(w, 'Stade', x, CITY + 14, z);
    }
    // Les voiliers de la baie.
    const sails = [];
    for (let i = 0; i < 34; i++) {
      const bay = i % 2;
      sails.push({ x: bay ? rr(262, 460) : rr(-260, 280), y: CITY - 1, z: bay ? rr(-30, 280) : rr(310, 460), ry: rr(0, 6), c: w.pick(['#ffffff', '#ffd23f', '#e8505c', '#7ae8ff']) });
    }
    w.scatter(new THREE.BoxGeometry(2, 1.2, 7).translate(0, 0.3, 0), K.plain('#f4f0e8'), sails.map((s) => ({ ...s, c: null })), { cast: false });
    w.scatter(new THREE.ConeGeometry(2.4, 9, 3).scale(0.14, 1, 1).translate(0, 5.6, 0), K.plain('#ffffff', { side: THREE.DoubleSide }), sails, { cast: false });

    // ---------- Le Pain de Sucre et son téléphérique ----------
    // Le granite, rayé de coulées verticales.
    const streaked = K.canvasTexture(512, 512, (g, W, H) => {
      const r = K.rng(141);
      g.fillStyle = '#e8e2d8';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 420; i++) {
        g.fillStyle = r() < 0.7 ? '#4a423c' : '#fff4e4';
        g.globalAlpha = 0.05 + r() * 0.16;
        const x = r() * W, y = r() * H, wd = 2 + r() * r() * 22, len = 60 + r() * 260;
        g.beginPath();
        g.roundRect(x, y - H, wd, len, wd / 2);
        g.roundRect(x, y, wd, len, wd / 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }, [1, 1]);
    const dome = (cx, cz, radius, height, seed) => {
      const rock = K.plain('#ffffff', { vertexColors: true, rough: 1, side: THREE.DoubleSide, map: streaked });
      const g = sheet(72, 40, (u, v) => {
        const a = u * Math.PI * 2;
        const rough = 0.9 + K.noise3(Math.cos(a) * 3 + seed, v * 4, Math.sin(a) * 3 + seed) * 0.16 + K.noise3(Math.cos(a) * 11, v * 14 + seed, Math.sin(a) * 11) * 0.07;
        const r = radius * Math.sqrt(Math.max(0, 1 - Math.pow(v, 3))) * rough;
        return V(cx + Math.sin(a) * r, CITY - 2 + v * (height + 2), cz + Math.cos(a) * r);
      }, { hole: 4.8, uvu: 9, uvv: 5 });
      const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const k = K.noise3(p.getX(i) * 0.09, p.getY(i) * 0.05, p.getZ(i) * 0.09);
        // Des coulées sombres descendent le long du granite.
        const streak = K.noise3(Math.atan2(p.getX(i) - cx, p.getZ(i) - cz) * 11, p.getY(i) * 0.015, seed);
        const green = p.getY(i) - CITY < height * (0.18 + k * 0.2) || p.getY(i) - CITY > height * 0.93;
        c.set(green ? '#3a7430' : '#857a6e').multiplyScalar(green ? 0.8 + k * 0.4 : Math.max(0.35, 1 + (streak - 0.5) * 2.6));
        c.toArray(col, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      K.put(w, g, rock);
      const bushes = [];
      for (let i = 0; i < 260; i++) {
        const a = rr(0, Math.PI * 2), v = Math.pow(w.random(), 2.2) * 0.9, r = radius * Math.sqrt(1 - v ** 3);
        const x = cx + Math.sin(a) * r * 0.94, y = CITY - 2 + v * (height + 2), z = cz + Math.cos(a) * r * 0.94;
        if (w.clear(x, y, z, 6)) bushes.push({ x, y, z, s: rr(0.8, 2), ry: rr(0, 6), c: w.pick(['#2f6c30', '#3f8436', '#235a2c', '#5a9a34']) });
      }
      w.scatter(new THREE.IcosahedronGeometry(1, 1).scale(1, 0.8, 1), K.plain('#ffffff', { rough: 1 }), bushes, { cast: false });
      w.mass(cx, cz, radius * 0.8, CITY + height);
    };
    dome(170, 150, 44, 112, 3);
    dome(236, 232, 30, 52, 9);
    K.sight(w, 'Pain de Sucre', 170, CITY + 100, 150);
    {
      const low = V(234, CITY + 56, 228), high = V(172, CITY + 116, 154);
      for (const dy of [0, 2.6]) {
        const curve = new THREE.QuadraticBezierCurve3(low.clone().setY(low.y + dy), low.clone().lerp(high, 0.5).setY((low.y + high.y) / 2 - 7 + dy), high.clone().setY(high.y + dy));
        K.mesh(new THREE.TubeGeometry(curve, 40, 0.14, 5), K.plain('#2a2826'), { parent: w.scene, cast: false });
      }
      for (const at of [low, high]) K.put(w, K.block(7, 6, 7, 3), terraceStone).position.set(at.x, at.y - 2, at.z);
      const cabins = [0, 0.5].map((phase) => {
        const g = new THREE.Group();
        K.mesh(new THREE.CapsuleGeometry(2, 3, 6, 16), K.plain('#e83848', { rough: 0.4 }), { parent: g, pos: [0, -3.4, 0], rot: [0, 0, Math.PI / 2] });
        K.mesh(new THREE.CylinderGeometry(2.04, 2.04, 3.2, 20), K.plain('#bfe8ff', { rough: 0.1, glow: [0.3, 0.5] }), { parent: g, pos: [0, -3.1, 0], rot: [0, 0, Math.PI / 2] });
        K.mesh(new THREE.CylinderGeometry(0.16, 0.16, 2, 8), K.plain('#2a2826'), { parent: g, pos: [0, -0.9, 0] });
        g.userData.sight = 'Téléphérique';
        g.rotation.y = Math.atan2(high.x - low.x, high.z - low.z) + Math.PI / 2;
        w.add(g);
        return { g, phase };
      });
      w.animate((dt, time) => {
        for (const { g, phase } of cabins) {
          const t = (time * 0.028 + phase * 2) % 2, k = t < 1 ? t : 2 - t;
          g.position.lerpVectors(low, high, k);
          g.position.y += -7 * 2 * k * (1 - k);
        }
      });
    }

    // ---------- Les visiteurs du sommet ----------
    const crowd = [];
    for (let i = 0; i < 90; i++) {
      const x = rr(-27, 27), z = rr(-21, 26);
      if ((Math.abs(x) < 22 && Math.abs(z) < 22) || !w.clear(x, 1.5, z, 4)) continue;
      crowd.push({ x, y: 0.02, z });
    }
    K.people(w, crowd);
    w.particles({ count: 200, box: 60, color: '#fff4c8', size: 0.09, fall: 0.05, sway: 1.8, opacity: 0.7, additive: true });
    w.supports({ color: '#c8d0d8', real: '#6a7a82', from: 24, to: marks.summit, every: 12 });
    w.supports({ color: '#c8d0d8', real: '#6a7a82', from: marks.beach - 20, to: marks.sugar + 10, every: 11 });
    w.supports({ color: '#c8d0d8', real: '#6a7a82', from: marks.return + 40, to: w.track.length - 6, every: 12 });
    w.hoops([marks.rio + 60, marks.rio + 150], ['#ffd23f', '#2ac878'], { radius: 4.2 });
    w.hoops([marks.beach + 70], ['#7ae8ff'], { radius: 3.8 });
    w.blocked = (p, s) => (s > marks.summit - 70 && s < marks.rio + 40);

    w.admire(marks.forest + 90, marks.orbit - 10, [0, 66, 0], 0.55);
    w.admire(marks.orbit, marks.face - 26, [0, 72, 0], 0.75);
    w.admire(marks.face - 26, marks.arms - 10, [0, 106, 6], 0.85);
    w.admire(marks.arms - 10, marks.chapel - 60, [0, 101, 0], 0.4);
    w.admire(marks.heart + 40, marks.arm - 10, [0, 82, 0], 0.35);
    w.admire(marks.rio + 10, marks.beach - 20, [20, CITY, 250], 0.3);
    w.admire(marks.sugar - 40, marks.return, [180, CITY + 70, 165], 0.28);
    w.admire(marks.return + 40, marks.return + 240, [0, 70, 0], 0.6);
  },
};
