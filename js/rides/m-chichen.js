// Chichén Itzá : la pyramide de Kukulcán, le trône du jaguar en son cœur, le cénote et le jeu de balle.
import { Builder, FLAG, sample, frame } from '../track.js';
import { leafy, plantTrees, palm, plantPalms, fern, boulder } from './props.js';
import * as K from './m-commun.js';
import { dress } from './dress.js';

const { THREE, V } = K;

const BASE = 42, TOP = 14, HIGH = 36, STEP = 45;

function track() {
  const b = new Builder(-40, 3, 150, 90).straight(18, 0, FLAG.STATION);
  b.spline([
    [10, 3.5, 148, { m: 'jungle', v: 9 }], [40, 4, 130], [64, 4.5, 102],
    [82, 4, 66, { m: 'columns', v: 8 }], [94, 4, 42], [90, 5, 18], [76, 7, 6],
    // Le tour de la pyramide, en montant.
    [63, 9, -8, { m: 'orbit', v: 12 }],
    ...K.ring(0, 0, 64, 64, 97, 270, 10, 26, 6),
    [-59, 29, 30], [-43, 32, 50], [-20, 35, 59], [0, 36.5, 55], [8, 37.5, 43], [4, 38.5, 31, { m: 'summit', v: 7 }], [0, 38.5, 19], [0, 38.5, 4, { m: 'temple', v: 5.5 }], [0, 38.5, -12],
    // La grande descente de l'escalier nord.
    [0, 36, -19, { m: 'drop', v: 0 }], [0, 22, -31], [0, 9, -43], [0, 4.5, -55, { v: 10 }],
    [-7, 4, -71], [2, 4, -82], [15, 4, -74], [13, 4, -56, { v: 7 }],
    // Au cœur de la pyramide.
    [12, 4, -44, { m: 'passage', v: 6 }], [12, 5.2, -32], [10, 7.8, -22], [4, 10, -13], [-3, 11, -6, { m: 'throne', v: 4 }],
    [-8, 11, 0], [-4, 11, 5], [4, 11, 4.5], [9, 11, -1],
    [15, 10, -3, { m: 'descent', v: 8 }], [25, 5, -7], [34, -1, -13], [41, -7, -27], [45, -11, -46, { m: 'cave', v: 6.5 }], [46, -12, -66],
    // Le cénote sacré.
    [40, -12, -85], [31, -11, -100, { m: 'cenote', v: 8 }], [15, -10, -108], [8, -8, -125], [20, -5, -141], [42, -2, -139], [54, 1, -123],
    [54, 6, -103, { m: 'out', v: 11 }], [38, 9, -94], [14, 10, -98], [-22, 9, -106], [-60, 7, -110], [-88, 4.5, -108],
    // Le jeu de balle.
    [-95, 4, -90, { m: 'court', v: 9 }], [-95, 4, -62], [-95, 4, -30], [-95, 4, 4],
    [-98, 5, 34, { m: 'return', v: 10 }], [-100, 5, 74], [-88, 4, 118], [-68, 3, 148], [-44, 3, 164], [-12, 3, 166], [16, 3, 166],
  ], { v: 9 });
  return b.arrive();
}

// Frise maya : glyphes sculptés dans des cartouches.
function glyphs(base, ink, seed) {
  return K.canvasTexture(512, 512, (g, W, H) => {
    const r = K.rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = ink;
    g.lineWidth = 7;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const cx = x * 128 + 64, cy = y * 128 + 64;
        g.beginPath();
        g.roundRect(cx - 52, cy - 52, 104, 104, 26);
        g.stroke();
        g.beginPath();
        g.arc(cx - 16 + r() * 32, cy - 18, 10 + r() * 14, 0, Math.PI * 2);
        g.stroke();
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.moveTo(cx - 36 + r() * 20, cy + 4 + i * 14);
          g.lineTo(cx + 10 + r() * 28, cy + 4 + i * 14 + (r() - 0.5) * 14);
          g.stroke();
        }
      }
    }
  }, [1, 1]);
}

export default {
  id: 'chichen',
  name: 'Chichén Itzá',
  about: 'La pyramide de Kukulcán et le serpent de lumière, le trône du jaguar, le cénote et le jeu de balle.',
  merveille: 'Mexique, Yucatán',
  track,
  theme: {
    seed: 173, rail: '#e8c040', spine: '#14704a', realRail: '#b89428', realSpine: '#0a3a28', accent: '#b83c20',
    train: 'dragon', costume: { skin: '#178a5c', belly: '#f4c840', membrane: '#20b0a0', bone: '#0a4a34' },
    trail: 'lucioles', beads: ['#8aff9a', '#ffd24a'],
    cars: ['#178a5c', '#d8a828', '#178a5c', '#d8a828', '#178a5c'], real: { paint: '#0c5438', accent: '#e8c040' },
  },
  look: {
    top: '#3f8ad0', hor: '#ffe2b8', bot: '#a8b888', sun: '#ffdca0', dir: [0.5, 0.5, -0.55], sunI: 3,
    hs: '#d8ecff', hg: '#6a7a3a', hi: 1.1, fog: '#cfdcc0', near: 200, far: 720, env: 0.6, exposure: 0.95, bloom: 0.32, clouds: 0.5, glow: 0.2,
  },
  zones: [
    { mark: 'jungle', name: 'La jungle du Yucatán' }, { mark: 'columns', name: 'Les mille colonnes' }, { mark: 'orbit', name: 'La pyramide de Kukulcán' },
    { mark: 'summit', name: 'Le temple du sommet' }, { mark: 'drop', name: 'L’escalier du serpent' }, { mark: 'passage', name: 'La galerie secrète' },
    { mark: 'throne', name: 'Le trône du jaguar' }, { mark: 'cave', name: 'La grotte du cénote' }, { mark: 'cenote', name: 'Le cénote sacré' },
    { mark: 'court', name: 'Le grand jeu de balle' }, { mark: 'return', name: 'Le retour' },
  ],
  ambience: { birds: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const marks = w.track.marks;
    w.ground = () => 0;
    const tmp = frame();
    const route = [];
    for (let s = 0; s < w.track.length; s += 1.5) route.push(sample(w.track, s, tmp).p.clone());
    // Vrai si un point est trop près de la voie : on n'y pose pas de pierre.
    const near = (x, y, z, r) => route.some((p) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.abs(p.y + 1.2 - y) < r && (p.x - x) ** 2 + (p.y + 1.2 - y) ** 2 + (p.z - z) ** 2 < r * r);

    const stone = K.skin(K.stone({ base: '#d4c8a8', joint: '#8a7e62', rows: 8, cols: 6, seed: 81, vary: 0.26, moss: '#4a6a2a' }), { side: THREE.DoubleSide });
    const smooth = K.skin(K.stone({ base: '#e0d4b4', joint: '#a0947a', rows: 10, cols: 5, seed: 82, vary: 0.18 }), { side: THREE.DoubleSide });
    const carvedOut = K.skin(glyphs('#cbbd9a', '#8a7a58', 83), { side: THREE.DoubleSide });
    const dark = K.plain('#2a2418', { rough: 1 });
    const green = K.plain('#2a9a6a', { rough: 0.5 });
    const red = K.plain('#a83820', { rough: 0.8 });

    // Une face en damier de petits carreaux, percée là où passe la voie.
    const face = (a, b, c, d, pair, unit = 6, step = 1.6, hole = 4.6) => {
      // a-b : le bas ; d-c : le haut.
      const n = Math.max(1, Math.ceil(a.distanceTo(b) / step)), m = Math.max(1, Math.ceil(a.distanceTo(d) / step));
      const pos = [], uv = [], idx = [];
      const low = V(0, 0, 0), up = V(0, 0, 0), p = V(0, 0, 0);
      for (let j = 0; j <= m; j++) {
        for (let i = 0; i <= n; i++) {
          low.lerpVectors(a, b, i / n);
          up.lerpVectors(d, c, i / n);
          p.lerpVectors(low, up, j / m);
          pos.push(p.x, p.y, p.z);
          uv.push((a.distanceTo(b) * i) / n / unit, (a.distanceTo(d) * j) / m / unit);
        }
      }
      for (let j = 0; j < m; j++) {
        for (let i = 0; i < n; i++) {
          const q = j * (n + 1) + i;
          low.lerpVectors(a, b, (i + 0.5) / n);
          up.lerpVectors(d, c, (i + 0.5) / n);
          p.lerpVectors(low, up, (j + 0.5) / m);
          if (hole && near(p.x, p.y, p.z, hole)) continue;
          idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return K.put(w, g, pair);
    };
    // Les quatre flancs d'une terrasse et son dessus en couronne.
    const terrace = (cx, cz, half, half2, y0, y1, pair, hole) => {
      const corner = (h, y) => [V(cx - h, y, cz + h), V(cx + h, y, cz + h), V(cx + h, y, cz - h), V(cx - h, y, cz - h)];
      const low = corner(half, y0), up = corner(half - 0.5, y1), inner = corner(half2, y1);
      for (let i = 0; i < 4; i++) {
        face(low[i], low[(i + 1) % 4], up[(i + 1) % 4], up[i], pair, 6, 1.8, hole);
        if (half2 < half - 0.5) face(up[i], up[(i + 1) % 4], inner[(i + 1) % 4], inner[i], smooth, 6, 1.8, hole);
      }
    };

    // ---------- Le sol, ouvert sous la pyramide et sur le cénote ----------
    const CEN = V(30, 0, -120), R = 32;
    const ground = new THREE.Shape([[-700, -700], [700, -700], [700, 700], [-700, 700]].map(([x, y]) => new THREE.Vector2(x, y)));
    ground.holes.push(new THREE.Path([[-BASE, -BASE], [BASE, -BASE], [BASE, BASE], [-BASE, BASE]].map(([x, z]) => new THREE.Vector2(x, -z))));
    ground.holes.push(new THREE.Path(Array.from({ length: 56 }, (_, i) => new THREE.Vector2(CEN.x + Math.cos((i / 56) * Math.PI * 2) * R, -CEN.z + Math.sin((i / 56) * Math.PI * 2) * R))));
    K.put(w, K.metric(new THREE.ShapeGeometry(ground).rotateX(-Math.PI / 2), 18), K.skin(K.veined('#8a9a52', '#5c7434', 84, 120), { rough: 1 }), { cast: false });
    // L'esplanade de calcaire et le chemin blanc vers le cénote.
    const plaza = new THREE.Shape([[-72, -66], [76, -66], [76, 74], [-72, 74]].map(([x, z]) => new THREE.Vector2(x, -z)));
    plaza.holes.push(ground.holes[0]);
    const lime = K.skin(K.veined('#d8cba8', '#a89a78', 85, 90), { rough: 1 });
    K.put(w, K.metric(new THREE.ShapeGeometry(plaza).rotateX(-Math.PI / 2).translate(0, 0.05, 0), 14), lime, { cast: false });
    K.put(w, K.metric(new THREE.PlaneGeometry(12, 24).rotateX(-Math.PI / 2).translate(30, 0.08, -78), 8), lime, { cast: false });

    // ---------- La pyramide : neuf terrasses, quatre escaliers ----------
    const level = (i) => BASE - (i * (BASE - TOP)) / 9;
    for (let i = 0; i < 9; i++) terrace(0, 0, level(i), level(i + 1), i * 4, (i + 1) * 4, stone, 4.6);
    const RISE = HIGH / 36, RUN = (STEP - TOP) / 36;
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2;
      const out = V(Math.sin(a), 0, Math.cos(a)), across = V(out.z, 0, -out.x);
      const at = (x, y, r) => out.clone().multiplyScalar(r).addScaledVector(across, x).setY(y);
      for (let k = 0; k < 36; k++) {
        const r = STEP - k * RUN, y = k * RISE;
        face(at(-8, y, r), at(8, y, r), at(8, y + RISE, r), at(-8, y + RISE, r), smooth, 5, 1.6, 4.6);
        face(at(-8, y + RISE, r), at(8, y + RISE, r), at(8, y + RISE, r - RUN), at(-8, y + RISE, r - RUN), smooth, 5, 1.6, 4.6);
      }
      for (const x of [-8, 8]) {
        const s = Math.sign(x);
        face(at(x, 0.9, STEP + 0.6), at(x + s * 1.6, 0.9, STEP + 0.6), at(x + s * 1.6, HIGH + 0.9, TOP), at(x, HIGH + 0.9, TOP), smooth, 4, 1.6, 3.4);
        face(at(x + s * 1.6, 0, STEP + 0.6), at(x + s * 1.6, 0.9, STEP + 0.6), at(x + s * 1.6, HIGH + 0.9, TOP), at(x + s * 1.6, HIGH - 2.6, TOP), stone, 4, 1.6, 3.4);
      }
    }
    // Les têtes de serpent, au pied de l'escalier nord.
    for (const s of [-1, 1]) {
      const head = new THREE.Group();
      K.mesh(K.block(2.6, 1.6, 3.4, 2), smooth, { parent: head, pos: [0, 1.5, 0] });
      K.mesh(K.block(2.4, 0.7, 3, 2), smooth, { parent: head, pos: [0, 0.35, 0.3] });
      K.mesh(new THREE.BoxGeometry(1.6, 0.14, 2), red, { parent: head, pos: [0, 0.76, 0.7] });
      for (const e of [-0.9, 0.9]) {
        K.mesh(new THREE.SphereGeometry(0.34, 10, 8), K.plain('#f4ecd8'), { parent: head, pos: [e, 2.2, 1.2] });
        K.mesh(new THREE.SphereGeometry(0.16, 8, 6), dark, { parent: head, pos: [e * 1.1, 2.2, 1.48] });
        K.mesh(new THREE.ConeGeometry(0.18, 0.7, 6), K.plain('#f4ecd8'), { parent: head, pos: [e * 0.7, 0.95, 1.7], rot: [Math.PI, 0, 0] });
      }
      head.position.set(s * 8.8, 0, -47.6);
      head.rotation.y = Math.PI;
      head.userData.sight = 'Serpent à plumes';
      w.add(head);
    }
    // Le serpent de lumière : sept triangles qui descendent la rampe à l'équinoxe.
    const light = K.plain('#ffe27a', { glow: [1.1, 1.8], side: THREE.DoubleSide });
    const spots = [];
    for (let i = 0; i < 7; i++) {
      const k = (i + 0.5) / 7.4;
      const y = HIGH * (1 - k) + 1.05, r = TOP + (STEP - TOP) * k;
      const tri = new THREE.BufferGeometry();
      tri.setAttribute('position', new THREE.Float32BufferAttribute([-9.7, y + 1.7, -(r - 1.45), -9.7, y - 1.7, -(r + 1.45), -11.6, y - 0.9, -(r + 0.3)], 3));
      tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
      tri.computeVertexNormals();
      spots.push(K.mesh(tri, light, { parent: w.scene, cast: false, receive: false }));
    }
    w.animate((dt, time) => spots.forEach((m, i) => (m.visible = Math.sin(time * 1.6 - i * 0.55) > -0.7)));

    // ---------- Le temple du sommet ----------
    const y0 = HIGH;
    const temple = (geo, pair, x, y, z, ry = 0) => {
      const m = K.put(w, geo, pair);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      return m;
    };
    // Le dallage du sommet.
    temple(K.metric(new THREE.PlaneGeometry(TOP * 2 + 0.4, TOP * 2 + 0.4).rotateX(-Math.PI / 2), 5), lime, 0, y0 - 0.02, 0).userData.solid = false;
    temple(K.wall(22, 9, 1.2, [{ x: 0, w: 7.6, h: 7.2, kind: 'rect' }], 6), smooth, 0, y0, 10);
    temple(K.wall(22, 9, 1.2, [{ x: 0, w: 6.8, h: 7.2, kind: 'rect' }, { x: -6.8, w: 4, h: 6.4, kind: 'rect' }, { x: 6.8, w: 4, h: 6.4, kind: 'rect' }], 6), smooth, 0, y0, -10);
    for (const x of [-11, 11]) temple(K.wall(19, 9, 1.2, [{ x: 0, w: 4, h: 6, kind: 'rect' }], 6), smooth, x, y0, 0, Math.PI / 2);
    // Les deux colonnes serpents de l'entrée nord.
    for (const x of [-4.1, 4.1]) {
      temple(new THREE.CylinderGeometry(0.6, 0.6, 7.2, 14), carvedOut, x, y0 + 3.6, -10.8);
      temple(K.block(1.5, 1, 2, 2), green, x, y0 + 0.5, -11.6);
      temple(K.block(1.6, 0.8, 1.6, 2), green, x, y0 + 7.5, -10.8);
    }
    temple(K.block(24, 2.6, 22, 5), carvedOut, 0, y0 + 10.3, 0).userData.solid = true;
    temple(K.block(20, 0.8, 18, 5), smooth, 0, y0 + 12, 0);
    for (let x = -9; x <= 9; x += 3) for (const z of [-9, 9]) temple(K.block(1.6, 1.8, 1, 2), smooth, x, y0 + 13.2, z);
    const summitLights = [{ p: [0, y0 + 7, 0], c: '#ffc880', k: 0.9, r: 7 }];
    const inMural = K.lit(glyphs('#c87850', '#5a2a1a', 86));
    for (const x of [-10.3, 10.3]) for (const z of [-6, 6]) K.inner(w, new THREE.PlaneGeometry(6, 8.4).rotateY(x < 0 ? Math.PI / 2 : -Math.PI / 2).translate(x, y0 + 4.4, z), inMural, summitLights, '#8a7a6a', 1.4);
    K.inner(w, new THREE.PlaneGeometry(21, 19, 1, 1).rotateX(Math.PI / 2).translate(0, y0 + 8.95, 0), inMural, summitLights, '#5a4a40', 1.6);
    w.mass(0, 0, 20, 52);
    // Les caméras restent au-dessus des gradins.
    (w.masses ||= []).push({
      push(pos) {
        const r = Math.max(Math.abs(pos.x), Math.abs(pos.z));
        if (r > STEP + 2) return;
        const floor = HIGH * Math.min(1, (STEP - r) / (STEP - TOP)) + 4;
        if (pos.y < floor && r > 12) pos.y = floor;
      },
    });

    // ---------- La galerie secrète et la salle du trône ----------
    const inStone = K.lit(K.stone({ base: '#b8a888', joint: '#6a5a40', rows: 9, cols: 4, seed: 87, vary: 0.34 }));
    const inGlyph = K.lit(glyphs('#a8543a', '#3a1a10', 88));
    const inJade = K.lit(glyphs('#3a8a70', '#0f3a2c', 89));
    const inFloor = K.lit(K.stone({ base: '#a0907a', joint: '#4a3c2c', rows: 6, cols: 6, seed: 90, gap: 6 }));
    const corbelled = (a, b, o = {}) => K.vault(w, a, b, { profile: 'corbel', half: 4.2, high: 7, low: 1.1, pair: inStone, floor: inFloor, lights: K.lamps(w, a, b, { every: 7, x: 3.5, y: 2.4, color: '#ffb050' }), ambient: '#4a3a2a', ...o });
    for (const [a, b] of K.ranges(w, (p) => p.z < -8 && p.z > -42.5 && p.x > -6 && p.x < 16 && p.y < 11.3, marks.passage - 6, marks.throne + 6)) corbelled(a - 1, b + 1, { high: 5.8, enclosed: false });
    // Le porche de la porte secrète, au pied de l'escalier nord.
    {
      const door = K.station(w, marks.passage - 1).p, cx = door.x;
      K.put(w, K.wall(11.6, 11, 1, [{ x: 0, w: 8, h: 8, kind: 'corbel' }], 6), stone).position.set(cx, 0, -43.4);
      K.put(w, K.archFrame(8, 8, 'corbel', 0.7, 0.4, 4), carvedOut).position.set(cx, 0, -44);
      for (const x of [-5.4, 5.4]) K.put(w, K.block(0.8, 11, 9, 6), stone).position.set(cx + x, 5.5, -39);
      K.put(w, K.block(11.8, 0.8, 10.4, 5), smooth).position.set(cx, 11.4, -38.8);
      for (let x = -4.5; x <= 4.5; x += 3) K.put(w, K.block(1.4, 1.5, 0.8, 2), carvedOut).position.set(cx + x, 12.5, -43.6);
    }
    const throneLights = [{ p: [0, 16, 0], c: '#ffd090', k: 0.9, r: 6 }, { p: [-10, 13.4, -6], c: '#ff9a40', k: 0.9, r: 3.5 }, { p: [10, 13.4, 6], c: '#ff9a40', k: 0.9, r: 3.5 }, { p: [-10, 13.4, 6], c: '#ff9a40', k: 0.9, r: 3.5 }, { p: [10, 13.4, -7], c: '#ff9a40', k: 0.9, r: 3.5 }];
    const H = 7.6, FL = 9.9;
    const pane = (len, holes, ry, x, z, pair) => K.inner(w, K.wall(len, H - 2.6, 0.4, holes, 7).rotateY(ry).translate(x, FL, z), pair, throneLights, '#4a3426', 1.2);
    pane(24, [{ x: -2.4, w: 9.6, h: 5, kind: 'rect' }], 0, 0, -8, inGlyph);
    pane(24, [], 0, 0, 8, inGlyph);
    pane(16, [], Math.PI / 2, -12, 0, inGlyph);
    pane(16, [{ x: 2, w: 8, h: 4.8, kind: 'rect' }], Math.PI / 2, 12, 0, inGlyph);
    // Le plafond en fausse voûte : deux pans qui se rejoignent presque.
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(24, 6.6).rotateX(Math.PI / 2).rotateX(s * 0.58).translate(0, FL + 6.7, s * 5.3);
      K.inner(w, K.metric(g, 5), inStone, throneLights, '#4a3426', 1.3);
      const end = new THREE.Shape([[-8, 0], [8, 0], [2.6, 3.6], [-2.6, 3.6]].map(([x, y]) => new THREE.Vector2(x, y)));
      K.inner(w, K.metric(new THREE.ShapeGeometry(end), 5).rotateY(Math.PI / 2).translate(s * 12, FL + 5, 0), inStone, throneLights, '#4a3426', 1.3);
    }
    K.inner(w, new THREE.PlaneGeometry(24, 5.4).rotateX(Math.PI / 2).translate(0, FL + 8.55, 0), inJade, throneLights, '#4a3426', 1.3);
    K.inner(w, K.metric(new THREE.PlaneGeometry(24, 16).rotateX(-Math.PI / 2).translate(0, FL, 0), 6), inFloor, throneLights, '#3a2c20', 1.4);
    // Le trône du jaguar rouge, aux taches de jade.
    const jag = new THREE.Group();
    const coat = K.plain('#c8281c', { rough: 0.45, glow: [0.35, 0.35] }), jade = K.plain('#3ad0a0', { rough: 0.25, metal: 0.3, glow: [0.7, 1] }), bone = K.plain('#f4ecd8', { glow: [0.2, 0.2] });
    const part = (geo, pair, pos, rot, parent = jag) => K.mesh(geo, pair, { parent, pos, rot, cast: false });
    part(new THREE.BoxGeometry(2.6, 0.5, 4.4), K.plain('#8a7a60', { glow: [0.1, 0.1] }), [0, 0.25, 0]);
    part(new THREE.BoxGeometry(1.5, 0.95, 2.6), coat, [0, 1.6, -0.1]);
    for (const [x, z] of [[-0.55, 0.9], [0.55, 0.9], [-0.55, -1.1], [0.55, -1.1]]) part(new THREE.CylinderGeometry(0.26, 0.3, 1, 10), coat, [x, 0.95, z]);
    part(new THREE.BoxGeometry(1.35, 1.15, 1.05), coat, [0, 2.3, 1.5]);
    part(new THREE.BoxGeometry(0.95, 0.5, 0.5), coat, [0, 2, 2.2]);
    for (const s of [-1, 1]) {
      part(new THREE.SphereGeometry(0.17, 10, 8), jade, [s * 0.34, 2.55, 2.06]);
      part(new THREE.ConeGeometry(0.2, 0.45, 6), coat, [s * 0.5, 3.05, 1.4]);
      part(new THREE.ConeGeometry(0.08, 0.3, 5), bone, [s * 0.25, 1.68, 2.42], [Math.PI, 0, 0]);
    }
    part(new THREE.BoxGeometry(0.7, 0.14, 0.14), bone, [0, 1.82, 2.45]);
    for (let i = 0; i < 26; i++) part(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10), jade, [(i % 2 ? 1 : -1) * 0.77, 1.35 + (i % 3) * 0.3, -1.2 + (i % 13) * 0.2], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 8; i++) part(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10), jade, [(i % 2 ? 0.35 : -0.35), 2.1, -1.1 + i * 0.28]);
    part(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 24), K.plain('#20b8c8', { glow: [0.5, 0.7], metal: 0.5 }), [0, 2.16, -0.1]);
    jag.position.set(0.6, FL, 0.5);
    jag.rotation.y = -2.2;
    jag.userData.sight = 'Trône du jaguar';
    w.add(jag);
    // Le Chac Mool, à demi couché, tient son plateau d'offrandes.
    const chac = new THREE.Group();
    const chalk = K.plain('#d8ccac', { rough: 0.9, glow: [0.1, 0.1] });
    const lay = (geo, pos, rot) => K.mesh(geo, chalk, { parent: chac, pos, rot, cast: false });
    lay(new THREE.BoxGeometry(3.4, 0.5, 1.6), [0, 0.25, 0]);
    lay(new THREE.CylinderGeometry(0.45, 0.5, 1.6, 12), [-0.3, 0.95, 0], [0, 0, 1.25]);
    lay(new THREE.CylinderGeometry(0.22, 0.26, 1.3, 10), [0.8, 1.15, -0.25], [0, 0, -0.7]);
    lay(new THREE.CylinderGeometry(0.22, 0.26, 1.3, 10), [0.8, 1.15, 0.25], [0, 0, -0.7]);
    lay(new THREE.SphereGeometry(0.42, 14, 10), [-1.35, 1.75, 0]);
    lay(new THREE.BoxGeometry(0.5, 0.3, 1.1), [-1.35, 2.15, 0]);
    lay(new THREE.CylinderGeometry(0.5, 0.4, 0.16, 16), [-0.15, 1.55, 0]);
    chac.position.set(-10, FL, 0.5);
    chac.rotation.y = Math.PI / 2;
    chac.userData.sight = 'Chac Mool';
    w.add(chac);
    for (const l of throneLights.slice(1)) {
      K.mesh(new THREE.OctahedronGeometry(0.24).scale(0.7, 1.4, 0.7), K.plain('#ffa040', { glow: [2.6, 3] }), { parent: w.scene, pos: l.p, cast: false });
      w.billboards([{ x: l.p[0], y: l.p[1], z: l.p[2], w: 2.2, h: 2.6 }], { color: '#ffa040', shade: '#ff6a20', opacity: 0.45, additive: true, fog: false });
    }

    // ---------- La descente vers l'eau et la grotte ----------
    for (const [a, b] of K.ranges(w, (p) => p.x > 11.6 && p.y > -7 && p.y < 11.4 && p.z < 3 && p.z > -30, marks.descent - 8, marks.cave + 4)) corbelled(a, b + 1, { enclosed: false });
    const cave = K.lit(K.banded(['#8a8a72', '#a89c7c', '#6a7262', '#c0b490', '#5a6a58'], 91, 46));
    const caveEnd = marks.cenote - 6;
    const caveStart = marks.cave - 14;
    const caveLights = K.lamps(w, caveStart, caveEnd, { every: 9, x: 8, y: 2, color: '#40e8d0', k: 1.5, r: 6, flame: 0 });
    caveLights.push({ p: [45, -2, -60], c: '#d8fff0', k: 1.6, r: 7 });
    K.vault(w, caveStart, caveEnd, { profile: 'rock', half: (s) => 4.4 + 5 * THREE.MathUtils.smoothstep(s, caveStart, caveStart + 16), high: (s) => 6.5 + 5 * THREE.MathUtils.smoothstep(s, caveStart, caveStart + 16), low: 2.8, pair: cave, rough: 1.3, lights: caveLights, ambient: '#2c4a48', enclosed: false });
    const drips = [];
    for (let s = caveStart + 10; s < caveEnd - 4; s += 1.4) {
      const x = (w.random() < 0.5 ? -1 : 1) * rr(3.6, 8);
      const p = K.beside(w, s, x, 10.4 - Math.abs(x) * 0.55);
      drips.push({ x: p.x, y: p.y, z: p.z, s: rr(0.6, 1.5), c: w.pick(['#c0b490', '#8a8a72', '#d8ccac']) });
    }
    w.scatter(new THREE.ConeGeometry(0.4, 2.8, 7).rotateX(Math.PI).translate(0, -1.2, 0), K.plain('#ffffff', { rough: 0.8, glow: [0.12, 0.12] }), drips, { cast: false });
    w.billboards([{ x: 45, y: -6, z: -60, w: 7, h: 12 }, { x: 45, y: -9, z: -60, w: 10, h: 6 }], { color: '#c8fff0', shade: '#80e0d0', opacity: 0.28, additive: true, fog: false });
    (w.galleries ||= []).push([marks.passage - 4, caveEnd]);

    // ---------- Le cénote : un puits d'eau turquoise ----------
    const chalky = K.skin(K.banded(['#c8bc98', '#a89c7a', '#d8ceac', '#8a8a68', '#b8ac8a'], 92, 22), { side: THREE.DoubleSide, rough: 1 });
    {
      const n = 72, m = 10;
      const pos = [], uv = [], idx = [];
      const point = (i, j) => {
        const a = (i / n) * Math.PI * 2, y = -16 + (16.1 * j) / m;
        const r = R + (j < m ? (K.noise3(i * 0.35, j * 0.6, 7) - 0.45) * 3.4 : 0);
        return V(CEN.x + Math.cos(a) * r, y, CEN.z + Math.sin(a) * r);
      };
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
        const p = point(i % n, j);
        pos.push(p.x, p.y, p.z);
        uv.push((i / n) * 9, p.y / 14);
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const q = j * (n + 1) + i;
        const c = point(i + 0.5, j + 0.5);
        if (near(c.x, c.y, c.z, 6.2)) continue;
        idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      K.put(w, g, chalky);
    }
    K.water(w, new THREE.CircleGeometry(R + 1, 56).rotateX(-Math.PI / 2).translate(CEN.x, -14.6, CEN.z), '#14a0a0', 0.82);
    K.water(w, new THREE.PlaneGeometry(22, 34).rotateX(-Math.PI / 2).translate(44, -14.7, -68), '#14a0a0', 0.82);
    K.put(w, new THREE.CircleGeometry(R + 2, 40).rotateX(-Math.PI / 2).translate(CEN.x, -16.5, CEN.z), K.plain('#0a5a62', { rough: 1 }), { cast: false });
    const vines = [], tufts = [];
    for (let i = 0; i < 260; i++) {
      const a = rr(0, Math.PI * 2), r = R - rr(0.4, 1.6), len = rr(2, 9);
      const x = CEN.x + Math.cos(a) * r, z = CEN.z + Math.sin(a) * r;
      if (!w.clear(x, -len / 2, z, 4 + len / 2)) continue;
      vines.push({ x, y: 0.2, z, sy: len, c: w.pick(['#4a7a2a', '#6a9a3a', '#3a6a28']) });
      tufts.push({ x, y: 0.3, z, s: rr(0.6, 1.6), ry: rr(0, 6), c: w.pick(['#4a8a30', '#6aa840']) });
    }
    w.scatter(new THREE.CylinderGeometry(0.06, 0.03, 1, 5).translate(0, -0.5, 0), K.plain('#ffffff', { rough: 1 }), vines, { cast: false });
    w.scatter(new THREE.IcosahedronGeometry(1, 1).scale(1.2, 0.5, 1.2), K.plain('#ffffff', { rough: 1 }), tufts, { cast: false });
    // Une cascade fine tombe dans le puits.
    const fall = K.canvasTexture(128, 256, (g, W, H) => {
      g.fillStyle = '#bfeeea';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 130; i++) {
        g.fillStyle = `rgba(255,255,255,${0.2 + w.random() * 0.6})`;
        g.fillRect(w.random() * W, w.random() * H, 1 + w.random() * 4, 14 + w.random() * 40);
      }
    }, [1, 2]);
    const sheet = new THREE.PlaneGeometry(5, 15, 1, 1);
    K.mesh(sheet, K.skin(fall, { side: THREE.DoubleSide, glow: [0.25, 0.25] }), { parent: w.scene, cast: false, pos: [CEN.x - R + 2.4, -7.2, CEN.z + 6], rot: [0, Math.PI / 2 + 0.18, 0] });
    w.animate((dt) => (fall.offset.y -= dt * 0.9));
    w.billboards([{ x: CEN.x - R + 3, y: -13.4, z: CEN.z + 6, w: 7, h: 3 }], { color: '#ffffff', shade: '#d8f4f0', opacity: 0.55 });

    // ---------- Le temple des Guerriers et ses colonnes ----------
    const WX = 98, WZ = -30;
    for (let i = 0; i < 3; i++) terrace(WX, WZ, 22 - i * 3, i < 2 ? 19 - i * 3 : 0, i * 3.6, (i + 1) * 3.6, stone, 0);
    for (let k = 0; k < 14; k++) K.put(w, K.block(10, 0.78, 0.9, 3), smooth).position.set(WX, 0.39 + k * 0.78, WZ + 25 - k * 0.66);
    K.put(w, K.wall(18, 7, 1.2, [-5, 0, 5].map((x) => ({ x, w: 3.4, h: 5, kind: 'rect' })), 5), carvedOut).position.set(WX, 10.8, WZ + 8);
    K.put(w, K.block(20, 1.4, 14, 4), smooth).position.set(WX, 18.6, WZ + 2);
    for (const x of [-9, 9]) K.put(w, K.block(1.4, 7.4, 12, 4), carvedOut).position.set(WX + x, 14.4, WZ + 2);
    const columns = [], caps = [];
    for (let x = 66; x <= 128; x += 5.4) {
      for (let z = -2; z <= 72; z += 5.4) {
        if (!w.clear(x, 3, z, 3.6) || Math.hypot(x - WX, z - WZ) < 30) continue;
        const short = w.random() < 0.2;
        columns.push({ x, y: 0, z, sy: short ? rr(0.3, 0.7) : 1 });
        if (!short) caps.push({ x, y: 5.4, z });
      }
    }
    w.scatter(K.metric(new THREE.CylinderGeometry(0.55, 0.62, 5.4, 12).translate(0, 2.7, 0), 3), carvedOut, columns, { sector: 200 });
    w.scatter(K.block(1.5, 0.5, 1.5, 2), smooth, caps, { sector: 200 });

    // ---------- Le grand jeu de balle ----------
    for (const s of [-1, 1]) {
      const x = -95 + s * 13;
      K.put(w, K.block(6, 9, 92, 6), stone).position.set(x, 4.5, -44);
      K.put(w, K.block(1.6, 1.4, 92, 3), carvedOut).position.set(x - s * 3.7, 0.7, -44);
      K.put(w, K.block(6.8, 0.7, 93, 4), smooth).position.set(x, 9.3, -44);
      // L'anneau de pierre, scellé à mi-longueur.
      const ring = K.put(w, new THREE.TorusGeometry(1.5, 0.45, 10, 28), carvedOut);
      ring.position.set(x - s * 4.6, 6.4, -44);
      K.put(w, K.block(1.4, 0.7, 0.9, 2), stone).position.set(x - s * 3.4, 8.2, -44);
      w.mass(x, -44, 4, 11);
    }
    for (const z of [-100, 12]) {
      for (const x of [-116, -74]) K.put(w, K.block(9, 5, 7, 5), stone).position.set(x, 2.5, z);
      for (const x of [-116, -74]) K.put(w, K.wall(8, 6, 1, [{ x: 0, w: 3, h: 4.2, kind: 'rect' }], 4), carvedOut).position.set(x, 5, z);
    }
    const players = [[-102, -50, '#c8301c'], [-102, -34, '#20a890'], [-88, -54, '#e8b83a'], [-88, -38, '#c8301c']].map(([x, z, c]) => {
      const g = new THREE.Group();
      const skin = K.plain('#a86840');
      for (const s of [-0.2, 0.2]) K.mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.9, 8), skin, { parent: g, pos: [s, 0.45, 0] });
      K.mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.4, 10), K.plain(c), { parent: g, pos: [0, 1, 0] });
      K.mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.8, 10), skin, { parent: g, pos: [0, 1.6, 0] });
      K.mesh(new THREE.SphereGeometry(0.24, 12, 10), skin, { parent: g, pos: [0, 2.26, 0] });
      for (let i = 0; i < 5; i++) K.mesh(new THREE.ConeGeometry(0.1, 0.8, 5), K.plain(i % 2 ? '#20b890' : c), { parent: g, pos: [(i - 2) * 0.14, 2.75, -0.05], rot: [-0.3, 0, -(i - 2) * 0.25] });
      g.position.set(x, 0.05, z);
      g.rotation.y = x < -95 ? Math.PI / 2 : -Math.PI / 2;
      g.scale.setScalar(1.3);
      g.userData.sight = 'Joueur de balle';
      w.add(g);
      return { g, x, z };
    });
    const ball = K.mesh(new THREE.SphereGeometry(0.45, 14, 10), K.plain('#2a1c10', { rough: 0.6 }), { parent: w.scene });
    w.animate((dt, time) => {
      // La balle passe de la hanche d'un joueur à l'autre, sur le côté ouest.
      const t = (time * 0.6) % 2, k = t < 1 ? t : 2 - t;
      ball.position.set(-102 + Math.sin(k * Math.PI) * 1.6, 1.7 + Math.sin(k * Math.PI) * 3.4, -50 + k * 16);
      players.forEach((p, i) => (p.g.position.y = 0.05 + Math.max(0, Math.sin(time * 3 + i * 1.7)) * 0.25));
    });

    // ---------- Le Caracol, l'observatoire ----------
    for (const [r, y] of [[16, 1.4], [12, 4.2]]) K.put(w, new THREE.CylinderGeometry(r, r + 0.6, 2.8, 8), stone).position.set(-60, y, 108);
    K.put(w, new THREE.CylinderGeometry(6, 6.4, 9, 20), smooth).position.set(-60, 10, 108);
    K.put(w, new THREE.CylinderGeometry(7, 7, 1.2, 20), carvedOut).position.set(-60, 15, 108);
    K.put(w, new THREE.SphereGeometry(5.6, 20, 10, 0, Math.PI * 1.45, 0, Math.PI / 2), stone).position.set(-60, 15.6, 108);

    // ---------- La jungle, le jaguar, les visiteurs ----------
    const trees = [], palms = [], ferns = [];
    for (let i = 0; i < 5200; i++) {
      const x = rr(-330, 330), z = rr(-330, 330);
      const clearZone = (Math.abs(x) < 80 && Math.abs(z - 4) < 82) || (x > 56 && x < 134 && z > -60 && z < 78) || (x > -122 && x < -68 && z > -108 && z < 20) || Math.hypot(x - CEN.x, z - CEN.z) < R + 3 || Math.hypot(x + 60, z - 108) < 20;
      if (clearZone || !w.clear(x, 4, z, 6.5) || !w.clear(x, 9, z, 6.5)) continue;
      const spot = { x, y: 0, z, ry: rr(0, 6) };
      const k = w.random();
      if (k < 0.72) trees.push({ ...spot, s: rr(1, 2.1), c: w.pick(['#4a8a30', '#3a7428', '#68a038', '#2f6a30']) });
      else if (k < 0.84) palms.push({ ...spot, s: rr(0.8, 1.3) });
      else ferns.push({ ...spot, s: rr(1, 2.4) });
    }
    plantTrees(w, leafy(7), trees, { sector: 220 });
    plantPalms(w, palm(), palms);
    w.scatter(fern(), K.plain('#5a9a38', { rough: 1, side: THREE.DoubleSide }), ferns, { cast: false });
    // Le jaguar, couché sur son rocher près de la gare.
    {
      const g = new THREE.Group();
      const fur = K.plain('#e0a438', { rough: 0.95 }), spot = K.plain('#3a2410'), white = K.plain('#f4ecd8');
      const p = (geo, pair, pos, rot, parent = g) => K.mesh(geo, pair, { parent, pos, rot });
      p(boulder(5).clone().scale(2.4, 1.3, 2), K.plain('#8a8a72', { rough: 1 }), [0, 0.7, 0]);
      p(new THREE.SphereGeometry(0.55, 16, 12).scale(0.85, 0.75, 1.9), fur, [0, 2.3, -0.1]);
      for (const s of [-1, 1]) p(new THREE.CylinderGeometry(0.17, 0.19, 1.1, 10), fur, [s * 0.34, 1.98, 1.1], [1.45, 0, 0]);
      const head = new THREE.Group();
      head.position.set(0, 2.85, 1.05);
      g.add(head);
      p(new THREE.SphereGeometry(0.42, 16, 12), fur, [0, 0, 0], null, head);
      p(new THREE.SphereGeometry(0.22, 12, 10).scale(1.1, 0.8, 1), white, [0, -0.12, 0.34], null, head);
      p(new THREE.SphereGeometry(0.07, 8, 6), spot, [0, -0.05, 0.56], null, head);
      for (const s of [-1, 1]) {
        p(new THREE.SphereGeometry(0.13, 10, 8), fur, [s * 0.3, 0.34, -0.05], null, head);
        p(new THREE.SphereGeometry(0.06, 8, 6), spot, [s * 0.17, 0.1, 0.38], null, head);
      }
      for (let i = 0; i < 60; i++) {
        const a = rr(-1.5, 1.5), z = rr(-1.05, 0.85);
        const rad = 0.47 * Math.sqrt(Math.max(0.1, 1 - (z / 1.05) ** 2));
        p(new THREE.SphereGeometry(0.065, 6, 5).scale(1, 0.5, 1), spot, [Math.sin(a) * rad, 2.3 + Math.cos(a) * rad * 0.9, z - 0.1], [0, 0, -a]);
      }
      p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 2.2, -1.1), V(0.7, 1.9, -1.7), V(1.3, 1.5, -1.3), V(1.4, 1.5, -0.6)]), 20, 0.11, 8), fur, [0, 0, 0]);
      g.position.set(21, 0, 131);
      g.rotation.y = -0.25;
      g.scale.setScalar(1.6);
      g.userData.sight = 'Jaguar';
      w.add(g);
      w.animate((dt, time) => {
        head.rotation.y = Math.sin(time * 0.6) * 0.6;
      });
    }
    const crowd = [];
    for (let i = 0; i < 130; i++) {
      const x = rr(-68, 72), z = rr(-62, 70);
      if (Math.max(Math.abs(x), Math.abs(z)) < STEP + 4 || !w.clear(x, 1.5, z, 4)) continue;
      crowd.push({ x, y: 0.08, z });
    }
    K.people(w, crowd);
    w.particles({ count: 260, box: 54, color: '#e8ff90', size: 0.09, fall: 0.05, sway: 1.6, opacity: 0.8, additive: true });
    w.supports({ color: '#c8b890', real: '#8a7a5c', from: marks.orbit, to: marks.summit - 6, every: 13 });
    w.supports({ color: '#c8b890', real: '#8a7a5c', from: marks.out + 6, to: marks.court - 4, every: 10 });
    w.hoops([marks.court + 46], ['#ffd23f'], { radius: 3.6 });
    w.hoops([marks.drop + 26], ['#3ad0a0'], { radius: 3.8 });
    w.blocked = (p, s) => (s > marks.summit - 110 && s < marks.out + 8) || (s > marks.court - 6 && s < marks.return);

    w.admire(marks.columns, marks.orbit, [0, 26, 0], 0.4);
    w.admire(marks.orbit, marks.summit - 30, [0, 24, 0], 0.55);
    w.admire(marks.throne - 6, marks.descent, [0.6, FL + 2.6, 0.5], 0.7);
    w.admire(marks.cenote, marks.out, [CEN.x, -9, CEN.z], 0.35);
    w.admire(marks.out + 4, marks.court - 20, [0, 26, 0], 0.5);
    w.admire(marks.court + 8, marks.court + 42, [-104, 6.4, -44], 0.3);
    // La forêt du Yucatán : herbes hautes, fleurs et buissons, hors de l’esplanade et du cénote.
    dress(w, [
      ['tuft', ['#7a9a44', '#8aa850', '#a8a860'], 1100, { near: 4, far: 50, size: [0.7, 1.7] }],
      [['stems', 'petals'], ['#ff5a3a', '#ffd23f', '#ff7ab8', '#f4f0ff'], 420, { near: 4, far: 36, base: '#4a7a2a', size: [0.8, 1.6] }],
      ['bush', ['#3f6a2a', '#5a8a34', '#2f5a2a'], 420, { near: 6, far: 52, size: [0.8, 2] }],
      ['stone', ['#d8cba8', '#a89a78', '#8a9a70'], 160, { near: 4, far: 40, size: [0.4, 1.3] }],
    ], {
      seed: 63,
      avoid: (p) => (p.x > -74 && p.x < 78 && p.z > -68 && p.z < 76) || Math.hypot(p.x - CEN.x, p.z - CEN.z) < R + 3
        || (p.x > 22 && p.x < 38 && p.z > -92 && p.z < -64),
    });
  },
};
