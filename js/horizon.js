// L'horizon du parc : des collines cultivées, un château, des villages, des moulins, un phare,
// une cascade, des montagnes russes au loin, des montgolfières, un dirigeable et un arc-en-ciel.
import { THREE, mat, mesh, instanced, setInstance, noise3, rng, canvasTexture } from './core.js';
import { paint, glow, box, cyl, ball, cone, put, group, beam, bake } from './park/kit.js';
import { buildPanorama, inSector, SEA, CITY } from './fx/panorama.js';

const CZ = -40; // centre de la couronne
const INNER = 232, OUTER = 640;
const smooth = THREE.MathUtils.smoothstep;
// À l'est, la côte reste plate : la mer s'étend au loin sans qu'une colline la coupe.
const coast = (x, z) => smooth(Math.hypot(Math.max(0, 150 - x), Math.max(0, -60 - z, z - 165)), 0, 45);
// La hauteur des collines : plates près du parc, douces au loin.
export const hill = (x, z) => {
  const d = Math.hypot(x, z - CZ);
  if (d <= INNER) return -1.5;
  const rise = smooth(d, INNER, INNER + 150);
  const roll = noise3(x * 0.0105, 2.3, z * 0.0105) * 0.75 + noise3(x * 0.031, 7.7, z * 0.031) * 0.25;
  // À l'est, la mer ; à l'ouest, un terrain bas pour laisser voir la ville.
  const a = Math.atan2(x, z - CZ);
  return -1.5 + rise * (4 + roll * roll * 62) * (1 - inSector(a, SEA)) * (1 - inSector(a, CITY, 0.2) * 0.82) * coast(x, z);
};
const at = (angle, d) => {
  const x = Math.sin(angle) * d, z = CZ + Math.cos(angle) * d;
  return { x, z, y: hill(x, z) };
};

function land() {
  const A = 300, R = 44;
  const geo = new THREE.PlaneGeometry(1, 1, A, R);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  // Un patchwork de prés, de blé, de colza et de lavande.
  const fields = ['#5f9a3c', '#6fae45', '#4f8a3a', '#8fb84a', '#d9bd55', '#e8d34a', '#9a7cc4', '#7aa63f', '#5b9440', '#c79a52'].map((h) => new THREE.Color(h));
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) + 0.5) * Math.PI * 2;
    const d = INNER - 6 + (0.5 - p.getY(i)) * (OUTER - INNER);
    const x = Math.sin(a) * d, z = CZ + Math.cos(a) * d;
    p.setXYZ(i, x, hill(x, z), z);
    const u = x + noise3(x * 0.02, 0, z * 0.02) * 40, v = z + noise3(z * 0.02, 4, x * 0.02) * 40;
    const cell = noise3(Math.floor(u / 38) * 3.7 + 0.5, 11, Math.floor(v / 38) * 5.3 + 0.5);
    c.copy(fields[Math.floor(cell * 37) % fields.length]).lerp(fields[1], 1 - smooth(d, INNER, INNER + 45));
    c.multiplyScalar(0.92 + noise3(x * 0.09, 3, z * 0.09) * 0.16).toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const stripes = (a, b, n = 16) => canvasTexture(256, 32, (g, w, h) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? a : b;
    g.fillRect((i * w) / n, 0, w / n + 1, h);
  }
});

// Un château de conte : donjon, remparts, tours coiffées de toits colorés.
function castle(parent) {
  const g = new THREE.Group();
  const wall = paint('#f1e3d3'), shade = paint('#dcc6b4'), door = paint('#6b4226'), lit = glow('#ffd98a', 0.25, 2.2);
  const roofs = [paint('#d8476a'), paint('#3f6fc4'), paint('#7c5cd6'), paint('#12a89a')];
  const tower = (x, z, r, h, k) => {
    put(g, cyl(r * 0.92, r, h, 14), wall, [x, h / 2, z]);
    put(g, cyl(r * 1.14, r * 0.95, 2.2, 14), shade, [x, h + 0.6, z]);
    put(g, cone(r * 1.32, r * 3, 14), roofs[k % 4], [x, h + 1.7 + r * 1.5, z]);
    beam(g, [x, h + 1.7 + r * 3, z], [x, h + 6 + r * 3, z], 0.18, door);
    put(g, box(3.2, 1.5, 0.2), roofs[(k + 1) % 4], [x + 1.7, h + 5 + r * 3, z]);
    for (const y of [0.34, 0.55, 0.76]) {
      for (const a of [-0.6, 0, 0.6]) put(g, box(1.4, 2.5, 0.4), lit, [x + Math.sin(a) * r, h * y, z + Math.cos(a) * r], [0, a, 0]);
    }
  };
  const rampart = (x, z, w, d, h) => {
    put(g, box(w, h, d), wall, [x, h / 2, z]);
    const along = Math.max(w, d);
    for (let o = -along / 2 + 1; o < along / 2; o += 3) put(g, box(w > d ? 1.6 : d > 3 ? w + 0.3 : 1.6, 1.5, w > d ? d + 0.3 : 1.6), shade, [x + (w > d ? o : 0), h + 0.7, z + (w > d ? 0 : o)]);
  };
  rampart(0, 24, 68, 3, 14);
  rampart(-34, 0, 3, 48, 14);
  rampart(34, 0, 3, 48, 14);
  put(g, box(9, 11, 1), door, [0, 5.5, 25.4]);
  put(g, new THREE.CircleGeometry(4.5, 20, 0, Math.PI), door, [0, 11, 25.95]);
  for (const [x, z, r, h, k] of [[-34, 24, 6, 26, 0], [34, 24, 6, 26, 1], [-34, -24, 6, 30, 2], [34, -24, 6, 30, 3], [-9, 24, 3.6, 22, 3], [9, 24, 3.6, 22, 2]]) tower(x, z, r, h, k);
  put(g, box(30, 34, 22), wall, [0, 17, -8]);
  put(g, cone(23, 15, 4), roofs[0], [0, 41.5, -8], [0, Math.PI / 4, 0], [1, 1, 0.75]);
  for (let x = -10; x <= 10; x += 5) for (const y of [18, 24, 30]) put(g, box(2.2, 3.6, 0.4), lit, [x, y, 3.2]);
  for (let x = -27; x <= 27; x += 6) put(g, box(1.8, 3, 0.4), lit, [x, 7.5, 25.6]);
  tower(-15, -18, 4.5, 46, 1);
  tower(15, -18, 4.5, 46, 0);
  tower(0, -14, 5.5, 58, 2);
  bake(g, { cast: false });
  return g;
}

// Les lieux lointains que l'on peut aller visiter (132) : château, phare et premier village.
export const FAR = {};
// Des villages aux façades colorées, avec leur clocher.
function villages(parent) {
  const r = rng(515);
  const spots = [[0.55, 315], [-1.3, 278], [2.35, 300], [-2.45, 292], [3.05, 330], [0.22, 325], [-0.66, 325]];
  const per = 24, n = spots.length * per;
  const walls = instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat('#ffffff', { realColor: '#e8e2da' }), n, { parent, cast: false });
  const roofs = instanced(new THREE.ConeGeometry(0.78, 0.62, 4).rotateY(Math.PI / 4).translate(0, 0.31, 0), mat('#ffffff', { realColor: '#e2dcd4' }), n, { parent, cast: false });
  const windows = instanced(new THREE.BoxGeometry(1, 1, 1), mat('#ffd98a', { glow: [0.2, 2.2] }), n, { parent, cast: false });
  const face = ['#ffe0b8', '#ffc9d8', '#cfe8ff', '#fff4c2', '#d8f0d0', '#e8d8ff', '#ffffff'], top = ['#c0453a', '#8a3b3b', '#b8602e', '#4f5d7a', '#a83f55'];
  const c = new THREE.Color();
  const church = new THREE.Group();
  let i = 0;
  for (const [angle, d] of spots) {
    const home = at(angle, d);
    if (angle === spots[0][0]) FAR.village = { x: home.x, z: home.z, y: home.y, houses: [] };
    for (let k = 0; k < per; k++, i++) {
      const x = home.x + (r() - 0.5) * 66, z = home.z + (r() - 0.5) * 50, y = hill(x, z) - 0.4;
      const w = 4.5 + r() * 3, h = 4 + r() * 3.5, depth = 4.5 + r() * 2.5, turn = r() * 0.7 - 0.35;
      const facing = Math.atan2(-x, CZ - z) + turn;
      // Dans le village visité, une rue reste dégagée entre l'arrivée du petit train et l'église.
      const street = angle === spots[0][0] && Math.hypot(x - Math.min(home.x - 4, Math.max(home.x - 26, x)), z - home.z - 1) < Math.max(w, depth) * 0.62 + 1.2;
      const k1 = street ? 0 : 1;
      setInstance(walls, i, x, y, z, w * k1, h * k1, depth * k1, 0, facing, 0);
      setInstance(roofs, i, x, y + h, z, w * 1.08 * k1, 4.4 * k1, depth * 1.08 * k1, 0, facing, 0);
      setInstance(windows, i, x + Math.sin(facing) * (depth / 2 + 0.05), y + h * 0.55, z + Math.cos(facing) * (depth / 2 + 0.05), w * 0.55 * k1, 1.1 * k1, 0.2 * k1, 0, facing, 0);
      if (angle === spots[0][0] && !street) FAR.village.houses.push({ x, z, r: Math.max(w, depth) * 0.62 });
      walls.setColorAt(i, c.set(face[Math.floor(r() * face.length)]));
      roofs.setColorAt(i, c.set(top[Math.floor(r() * top.length)]));
    }
    const s = group(church, home.x, home.y - 0.5, home.z);
    put(s, box(6, 18, 6), paint('#efe6da'), [0, 9, 0]);
    put(s, cone(4.8, 13, 4), paint('#4f5d7a'), [0, 24.5, 0], [0, Math.PI / 4, 0]);
    put(s, ball(0.7), paint('#ffc531', { metal: 0.6, rough: 0.3 }), [0, 31.5, 0]);
    put(s, new THREE.CircleGeometry(1.5, 16), glow('#fff4c2', 0.3, 1.8), [0, 14.5, 3.1]);
    // La façade tournée vers la gare : une porte, son fronton et une rosace.
    put(s, box(0.2, 3.6, 2.2), paint('#8a5a30'), [-3.05, 2.3, 0]);
    put(s, cyl(1.1, 1.1, 0.2, 18), paint('#8a5a30'), [-3.05, 4.1, 0], [0, 0, Math.PI / 2]);
    put(s, new THREE.CircleGeometry(1.3, 16), glow('#ffd98a', 0.3, 1.8), [-3.1, 9.5, 0], [0, -Math.PI / 2, 0]);
  }
  bake(church, { cast: false });
  parent.add(church);
}

// Des rangées d'arbres en boule sur les collines.
function woods(parent) {
  const r = rng(303);
  const n = 2600;
  const geo = new THREE.IcosahedronGeometry(1, 1).scale(1, 1.25, 1).translate(0, 1, 0);
  const trees = instanced(geo, mat('#ffffff', { realColor: '#ffffff', rough: 1 }), n, { parent, cast: false });
  const tones = ['#2f6b35', '#3f7f3a', '#2a5a38', '#5a8f3c', '#c9772e', '#d96f8f'];
  const c = new THREE.Color();
  let i = 0;
  while (i < n) {
    const a = r() * Math.PI * 2, d = INNER + 8 + r() * 250;
    const lean = r() * Math.PI, many = 6 + Math.floor(r() * 16);
    const tone = tones[r() < 0.9 ? Math.floor(r() * 4) : 4 + Math.floor(r() * 2)];
    const start = at(a, d);
    for (let k = 0; k < many && i < n; k++, i++) {
      const x = start.x + Math.cos(lean) * k * 4.2 + (r() - 0.5) * 2, z = start.z + Math.sin(lean) * k * 4.2 + (r() - 0.5) * 2;
      // Pas d'arbres en pleine mer.
      const s = inSector(Math.atan2(x, z - CZ), SEA) > 0.05 || coast(x, z) < 0.6 ? 0 : 1.5 + r() * 1.5;
      setInstance(trees, i, x, hill(x, z) - 0.5, z, s);
      trees.setColorAt(i, c.set(tone).multiplyScalar(0.85 + r() * 0.3));
    }
  }
}

function windmills(parent) {
  const sails = [];
  for (const [angle, d, speed] of [[0.42, 262, 0.5], [0.66, 345, 0.36], [-0.95, 268, 0.44], [-2.1, 272, 0.56], [2.75, 265, 0.4]]) {
    const p = at(angle, d);
    const g = group(parent, p.x, p.y - 0.5, p.z, Math.atan2(-p.x, CZ - p.z));
    const body = group(g);
    put(body, cyl(3.2, 5.2, 22, 14), paint('#f6efe4'), [0, 11, 0]);
    put(body, cone(4.4, 5, 14), paint('#c0453a'), [0, 24.5, 0]);
    put(body, box(2.2, 4, 0.5), paint('#6b4226'), [0, 2, 5]);
    for (const y of [9, 15]) put(body, box(1.4, 1.8, 0.4), glow('#ffd98a', 0.2, 2), [0, y, y > 12 ? 4 : 4.5]);
    bake(body, { cast: false });
    const wheel = group(g, 0, 21, 4.6);
    for (let i = 0; i < 4; i++) {
      const arm = group(wheel);
      arm.rotation.z = (i / 4) * Math.PI * 2;
      put(arm, box(0.45, 14, 0.3), paint('#6b4226'), [0, 7, 0]);
      put(arm, box(2.8, 10.5, 0.15), paint('#fbf6ee'), [1.55, 8, 0]);
    }
    bake(wheel, { cast: false });
    sails.push({ wheel, speed });
  }
  return sails;
}

function lighthouse(parent) {
  const p = at(1.75, 250);
  const g = group(parent, p.x, p.y - 1, p.z);
  const body = group(g);
  FAR.phare = { x: p.x, z: p.z, y: p.y - 1 + 5 };
  put(body, cyl(9, 12, 5, 14), paint('#8d8478'), [0, 2.5, 0]);
  for (let i = 0; i < 6; i++) put(body, cyl(4.4 - i * 0.35, 4.75 - i * 0.35, 6, 18), paint(i % 2 ? '#f6efe4' : '#e2475f'), [0, 8 + i * 6, 0]);
  put(body, cyl(3.6, 3.6, 0.8, 18), paint('#2e2a45'), [0, 41.5, 0]);
  put(body, cyl(2, 2, 3.4, 14), glow('#fff2b0', 0.7, 3), [0, 43.6, 0]);
  put(body, cone(2.8, 3, 14), paint('#e2475f'), [0, 46.8, 0]);
  bake(body, { cast: false });
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff2b0', vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  // Le faisceau s'éteint avant d'arriver au bout : pas de bord net dans la nuit.
  const beamGeo = new THREE.ConeGeometry(9, 110, 20, 8, true).translate(0, -55, 0);
  const at2 = beamGeo.attributes.position;
  beamGeo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: at2.count }, (_, i) => Array(3).fill((1 + at2.getY(i) / 110) ** 1.6)).flat(), 3));
  const light = new THREE.Mesh(beamGeo.rotateZ(Math.PI / 2), beamMat);
  light.position.set(0, 43.6, 0);
  g.add(light);
  return light;
}

// Une falaise et sa chute d'eau, qui coule pour de bon.
function waterfall(parent) {
  const p = at(2.62, 252);
  const g = group(parent, p.x, p.y - 1, p.z, Math.atan2(-p.x, CZ - p.z));
  const rocks = group(g);
  const r = rng(12);
  const rock = paint('#8b8076', { rough: 1 }), moss = paint('#5f8a3f', { rough: 1 });
  for (let i = 0; i < 26; i++) {
    const x = (r() - 0.5) * 58, y = r() * 30;
    const s = 6 + r() * 7;
    put(rocks, new THREE.IcosahedronGeometry(s, 0), rock, [x, y * (1 - Math.abs(x) / 62), -r() * 9 - (Math.abs(x) < 9 ? 5 : 0)], [r() * 3, r() * 3, r() * 3]);
    if (i % 2) put(rocks, ball(s * 0.55, 8, 6), moss, [x, y * (1 - Math.abs(x) / 62) + s * 0.8, -r() * 8 - 4], null, [1.3, 0.5, 1]);
  }
  bake(rocks, { cast: false });
  const foam = canvasTexture(64, 256, (c, w, h) => {
    c.fillStyle = '#7fd4f0';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      c.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`;
      c.fillRect(r() * w, r() * h, 1 + r() * 3, 8 + r() * 30);
    }
  });
  foam.wrapS = foam.wrapT = THREE.RepeatWrapping;
  const water = new THREE.MeshBasicMaterial({ map: foam, transparent: true, opacity: 0.92, toneMapped: false });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(11, 31), water);
  sheet.position.set(0, 14.5, 3.5);
  sheet.rotation.x = -0.08;
  g.add(sheet);
  const pool = group(g);
  put(pool, cyl(15, 15, 0.8, 24), paint('#8fdcf2', { rough: 0.1, metal: 0.3 }), [0, 0.6, 9]);
  for (let i = 0; i < 14; i++) put(pool, ball(1 + r() * 1.6, 8, 6), paint('#f4fdff', { rough: 1 }), [(r() - 0.5) * 12, 0.9, 4 + r() * 3]);
  bake(pool, { cast: false });
  return foam;
}

// Des montagnes russes et des chapiteaux au loin : la fête continue.
function farFair(parent) {
  const g = new THREE.Group();
  for (const [angle, d, color] of [[-1.72, 250, '#ff5d97'], [0.3, 372, '#12b5a5']]) {
    const home = at(angle, d);
    const side = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));
    const points = [[-52, 6], [-40, 34], [-28, 12], [-16, 26], [-6, 8], [2, 22], [-3, 36], [-10, 24], [0, 9], [14, 10], [26, 40], [36, 18], [46, 28], [54, 6], [20, 4], [-20, 4]]
      .map(([u, v], i) => new THREE.Vector3(home.x + side.x * u, home.y + v, home.z + side.z * u).addScaledVector(new THREE.Vector3(-side.z, 0, side.x), i > 13 ? -14 : i % 3));
    const curve = new THREE.CatmullRomCurve3(points, true);
    mesh(new THREE.TubeGeometry(curve, 260, 0.75, 6, true), paint(color), { parent: g, cast: false });
    for (const p of curve.getSpacedPoints(70)) if (p.y - home.y > 7) beam(g, [p.x, home.y - 2, p.z], [p.x, p.y, p.z], 0.28, paint('#f4f1ea'), 5);
  }
  const tents = [[-0.28, 262], [0.05, 268], [-0.08, 290], [0.34, 258], [-2.8, 255]];
  tents.forEach(([angle, d], i) => {
    const p = at(angle, d);
    const cloth = mat('#ffffff', { map: stripes(['#e2475f', '#3f7fd8', '#7c5cd6', '#12b5a5', '#ffa62b'][i], '#fff7ef'), rough: 0.9 });
    mesh(new THREE.CylinderGeometry(10, 10, 8, 24, 1, true), cloth, { parent: g, pos: [p.x, p.y + 3.5, p.z], cast: false });
    mesh(new THREE.ConeGeometry(12, 9, 24), cloth, { parent: g, pos: [p.x, p.y + 12, p.z], cast: false });
    put(g, box(3.6, 2, 0.2), paint('#ffc531'), [p.x + 1.8, p.y + 18.5, p.z]);
    beam(g, [p.x, p.y + 16, p.z], [p.x, p.y + 19.5, p.z], 0.2, paint('#6b4226'));
  });
  bake(g, { cast: false });
  parent.add(g);
}

// Les montgolfières, rayées de deux couleurs.
function balloons(parent) {
  const profile = [[0.01, -1.25], [0.34, -1.05], [0.72, -0.6], [0.98, -0.05], [1, 0.38], [0.84, 0.76], [0.5, 1.02], [0.01, 1.12]].map(([x, y]) => new THREE.Vector2(x, y));
  const colors = [['#e2475f', '#ffd23f'], ['#3f7fd8', '#fff7ef'], ['#7c5cd6', '#ff9ac4'], ['#12b5a5', '#ffc531'], ['#ff7a45', '#fff7ef'], ['#ff4f8b', '#4aa8ff']];
  const list = [];
  const r = rng(88);
  for (let i = 0; i < 11; i++) {
    const [a, b] = colors[i % colors.length];
    const g = new THREE.Group();
    const size = 6 + r() * 4;
    const envelope = mat('#ffffff', { map: stripes(a, b, 12), realColor: '#e9e4de', rough: 0.7 });
    mesh(new THREE.LatheGeometry(profile, 24), envelope, { parent: g, scale: [size, size, size], cast: false });
    const gear = group(g);
    put(gear, box(size * 0.34, size * 0.26, size * 0.34), paint('#8a5a2e'), [0, -size * 1.72, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) beam(gear, [x * size * 0.15, -size * 1.6, z * size * 0.15], [x * size * 0.24, -size * 1.12, z * size * 0.24], size * 0.012, paint('#5a3a1e'), 4);
    put(gear, ball(size * 0.08), glow('#ffb347', 1, 3), [0, -size * 1.3, 0]);
    bake(gear, { cast: false });
    parent.add(g);
    list.push({ g, angle: (i / 11) * Math.PI * 2 + r() * 0.3, d: 130 + r() * 170, y: 48 + r() * 62, speed: (0.004 + r() * 0.008) * (i % 2 ? 1 : -1), phase: r() * 6 });
  }
  return list;
}

function airship(parent) {
  const g = new THREE.Group();
  const hull = group(g);
  put(hull, ball(1, 28, 18), paint('#ff5d97', { rough: 0.35, metal: 0.2 }), [0, 0, 0], null, [7, 7, 20]);
  for (const z of [-7, 0, 7]) put(hull, new THREE.TorusGeometry(7 * Math.sqrt(1 - (z / 20) ** 2), 0.25, 6, 32), paint('#ffc531'), [0, 0, z]);
  for (const [x, y, rz] of [[0, 6, 0], [0, -6, 0], [6, 0, Math.PI / 2], [-6, 0, Math.PI / 2]]) put(hull, box(0.4, 6, 6), paint('#7c5cd6'), [x, y, -17], [0, 0, rz]);
  put(hull, box(3, 2.4, 7), paint('#f4f1ea'), [0, -8, 1]);
  for (let z = -1.5; z <= 3.5; z += 1.6) put(hull, box(3.2, 0.9, 0.9), glow('#ffd98a', 0.3, 2), [0, -7.8, z]);
  bake(hull, { cast: false });
  parent.add(g);
  return g;
}

function rainbow(parent) {
  const bands = ['#ff5d6c', '#ffa62b', '#ffe14a', '#6fd86a', '#4ac8ff', '#6f7bff', '#b06cff'];
  const g = new THREE.Group();
  bands.forEach((color, i) => {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false, fog: false });
    g.add(new THREE.Mesh(new THREE.TorusGeometry(230 - i * 4, 2, 4, 90, Math.PI), m));
  });
  g.position.set(-190, -20, -440);
  g.rotation.y = 0.42;
  parent.add(g);
  return g;
}

export function buildHorizon(parent) {
  const root = group(parent);
  const ground = mat('#ffffff', { vertexColors: true, realColor: '#b9c2b0', rough: 1, side: THREE.DoubleSide });
  mesh(land(), ground, { parent: root, cast: false, receive: false });
  const fort = castle(root);
  const home = at(Math.PI + 0.02, 292); // droit devant, au bout de la fête
  const mound = group(root, home.x, 0, home.z);
  put(mound, cyl(50, 84, home.y + 14, 28), paint('#5f9a3c', { rough: 1 }), [0, (home.y + 14) / 2 - 2, 0]);
  bake(mound, { cast: false });
  fort.position.set(home.x, home.y + 11, home.z);
  FAR.chateau = { x: home.x, z: home.z, y: home.y + 12 };
  root.add(fort);
  villages(root);
  woods(root);
  const sails = windmills(root);
  const lamp = lighthouse(root);
  const foam = waterfall(root);
  farFair(root);
  const floating = balloons(root);
  const ship = airship(root);
  const arc = rainbow(root);
  const wide = buildPanorama(root);
  return {
    rainbow: arc,
    update(dt, time, dusk = 0) {
      wide.update(dt, time);
      for (const s of sails) s.wheel.rotation.z -= s.speed * dt;
      lamp.rotation.y += dt * 0.55;
      lamp.visible = dusk > 0.05;
      lamp.material.opacity = dusk * 0.22;
      foam.offset.y = (time * 0.55) % 1;
      for (const b of floating) {
        b.angle += b.speed * dt;
        b.g.position.set(Math.sin(b.angle) * b.d, b.y + Math.sin(time * 0.3 + b.phase) * 3, CZ + Math.cos(b.angle) * b.d);
      }
      const a = time * 0.022 + 2.4;
      ship.position.set(Math.sin(a) * 190, 92 + Math.sin(time * 0.2) * 4, CZ + Math.cos(a) * 190);
      ship.rotation.y = a + Math.PI / 2;
      for (const band of arc.children) band.material.opacity = 0.2 * (1 - dusk);
    },
  };
}
