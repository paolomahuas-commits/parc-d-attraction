// Éléments de décor partagés par les voyages.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, mesh, rng, rocky, canvasTexture, noise3 } from '../core.js';

const UP = new THREE.Vector3(0, 1, 0);
export { puffTexture } from './kit.js';
import { broadleaf, conifer, foliage, forgetFoliage } from '../arbres.js';

export function stripes(a, b, n = 16) {
  return canvasTexture(512, 64, (g, w, h) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? a : b;
      g.fillRect((i * w) / n, 0, w / n + 1, h);
    }
  });
}

// Texture d'une palme : nervure centrale et folioles.
function frondTexture() {
  const r = rng(62);
  return canvasTexture(128, 512, (g) => {
    g.lineCap = 'round';
    for (let y = 500; y > 8; y -= 9) {
      for (const side of [-1, 1]) {
        const shade = 175 + r() * 80;
        g.strokeStyle = `rgb(${shade * 0.92},${shade},${shade * 0.8})`;
        g.lineWidth = 6 + r() * 2;
        g.beginPath();
        g.moveTo(64, y);
        g.quadraticCurveTo(64 + side * 30, y - 10, 64 + side * (52 + r() * 10), y - 30 - r() * 8);
        g.stroke();
      }
    }
    g.strokeStyle = '#d8d0a0';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(64, 512);
    g.lineTo(64, 4);
    g.stroke();
  });
}

let fronds = null;
// Matière des feuillages : couleurs par sommet, découpe par transparence.
export function leafPair(kind = 'cluster') {
  if (kind !== 'frond') return foliage();
  if (!fronds) {
    fronds = mat('#ffffff', { vertexColors: true, map: frondTexture(), realColor: '#ffffff', rough: 0.85, side: THREE.DoubleSide });
    for (const m of [fronds.toon, fronds.real]) {
      m.alphaTest = 0.42;
      m.alphaToCoverage = true;
    }
  }
  return fronds;
}
// Les mondes libèrent leurs matières en partant : on les recrée au besoin.
export function forgetLeaves() {
  fronds = null;
  forgetFoliage();
}

// Arbre feuillu : tronc ramifié, cœur dense et rameaux tout autour.
export function leafy(seed = 1) {
  return broadleaf(seed);
}

// Plante des arbres identiques aux emplacements donnés.
export function plantTrees(w, tree, spots, { cast = false, sector = 180 } = {}) {
  const solid = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 });
  w.scatter(tree.trunk, solid, spots.map((p) => ({ ...p, c: null })), { sector });
  w.scatter(tree.crown, solid, spots, { cast, sector });
  w.scatter(tree.leaves, leafPair(), spots, { cast: false, sector });
}

function paintFlat(g, hex) {
  const c = new THREE.Color(hex);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

function colored(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
export const paint = colored;

// Couleurs en strates : falaises, mesas, rochers suspendus.
export function strata(geo, colors, bands = 3, seed = 0) {
  const g = geo;
  const p = g.attributes.position;
  const list = colors.map((c) => new THREE.Color(c));
  const out = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const n = noise3(p.getX(i) * 3 + seed, p.getY(i) * 1.5, p.getZ(i) * 3);
    const k = Math.abs(p.getY(i) * bands + n * 1.4);
    c.copy(list[Math.floor(k) % list.length]).multiplyScalar(0.86 + n * 0.3);
    c.toArray(out, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

// Sapin à étages de branches, avec ou sans neige posée dessus.
export function pine(snow = false) {
  return conifer(snow);
}

function frond(width, length, lift, droop, color, up = UP) {
  const g = new THREE.PlaneGeometry(1, 1, 2, 8);
  const p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const t = p.getY(k) + 0.5, side = p.getX(k) * 2;
    p.setXYZ(k, side * width * (0.35 + Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)) * 0.65), Math.sin(t * 2.2) * lift - t * t * droop - Math.abs(side) * width * 0.35, t * length);
  }
  g.computeVertexNormals();
  paintFlat(g, color);
  return g;
}

// Palmier : tronc courbé et grandes palmes découpées.
export function palm() {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.2, 3.5, 0), new THREE.Vector3(1.4, 6.6, 0));
  const trunk = new THREE.TubeGeometry(curve, 14, 0.26, 8);
  const p = trunk.attributes.position;
  const shade = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) c.set('#7a5c3c').multiplyScalar(Math.abs((p.getY(i) * 2.6) % 1) < 0.28 ? 0.6 : 1).toArray(shade, i * 3);
  trunk.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const top = curve.getPoint(1);
  const list = [];
  for (let i = 0; i < 11; i++) list.push(frond(0.85, 3.9, 0.95 + (i % 3) * 0.25, 2.2 + (i % 2) * 0.5, i % 2 ? '#5e9c34' : '#468a2c').rotateY((i / 11) * Math.PI * 2 + 0.2).translate(top.x, top.y, top.z));
  return { trunk, fronds: mergeGeometries(list) };
}

export function plantPalms(w, tree, spots, { sector = 180, cast = true } = {}) {
  const solid = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 });
  w.scatter(tree.trunk, solid, spots.map((p) => ({ ...p, c: null })), { sector, cast });
  w.scatter(tree.fronds, leafPair('frond'), spots, { sector, cast: false });
}

export function fern() {
  const parts = [];
  for (let i = 0; i < 9; i++) parts.push(frond(0.36, 1.6, 0.9, 0.45, i % 2 ? '#6aa63a' : '#4f8c30').rotateY((i / 9) * Math.PI * 2 + (i % 2) * 0.2));
  return mergeGeometries(parts);
}

export const boulder = (seed = 0, detail = 2) => rocky(new THREE.IcosahedronGeometry(1, detail), 0.55, 1.6, seed);

// Montgolfière : enveloppe rayée, cordages et nacelle.
export function balloon(colorA, colorB) {
  const g = new THREE.Group();
  const profile = [[0, 0], [0.8, 0.15], [1.7, 1.0], [2.75, 2.4], [3.2, 3.9], [2.95, 5.2], [2.1, 6.3], [1.0, 6.95], [0, 7.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const tex = stripes(colorA, colorB, 14);
  mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(26), 32), mat('#ffffff', { map: tex, realColor: '#d8d2cc', rough: 0.6 }), { parent: g, pos: [0, 2.6, 0], cast: false });
  mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.8, 12), mat('#8a5a34', { rough: 0.95 }), { parent: g, pos: [0, 0.4, 0] });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const rope = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 4), mat('#3a2c20'), { parent: g, pos: [x * 0.48, 1.8, z * 0.48], cast: false });
    rope.rotation.set(-z * 0.14, 0, x * 0.14);
  }
  return g;
}

// Château de conte : donjon, tours rondes à toits pointus et fenêtres allumées.
export function castle({ wall = '#e8e2f0', roof = '#c0457a', window = '#ffd98a' } = {}) {
  const g = new THREE.Group();
  const stone = mat(wall, { rough: 0.85, realColor: wall });
  const tiles = mat(roof, { rough: 0.6 });
  const light = mat(window, { glow: [0.5, 2.2] });
  const tower = (x, z, r, h) => {
    mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 18), stone, { parent: g, pos: [x, h / 2, z] });
    mesh(new THREE.CylinderGeometry(r * 1.18, r * 1.18, 0.6, 18), stone, { parent: g, pos: [x, h, z] });
    mesh(new THREE.ConeGeometry(r * 1.3, r * 3.1, 18), tiles, { parent: g, pos: [x, h + 0.3 + r * 1.55, z] });
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), mat('#ffc531'), { parent: g, pos: [x, h + r * 3.1 + 1, z] });
    mesh(new THREE.ConeGeometry(0.4, 1.3, 3).rotateZ(-Math.PI / 2), tiles, { parent: g, pos: [x + 0.65, h + r * 3.1 + 1.5, z] });
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + x;
      mesh(new THREE.BoxGeometry(0.34, 0.8, 0.1), light, { parent: g, pos: [x + Math.sin(a) * r * 1.01, h * (0.35 + (k % 3) * 0.2), z + Math.cos(a) * r * 1.01], rot: [0, a, 0], cast: false });
    }
  };
  mesh(new THREE.BoxGeometry(9, 9, 9), stone, { parent: g, pos: [0, 4.5, 0] });
  mesh(new THREE.ConeGeometry(6.6, 5, 4).rotateY(Math.PI / 4), tiles, { parent: g, pos: [0, 11.5, 0] });
  tower(0, 0, 2.2, 17);
  for (const x of [-7, 7]) for (const z of [-7, 7]) tower(x, z, 1.7, 10 + (x > 0 ? 2 : 0));
  for (const [x, z, w, d] of [[0, -7, 14, 1], [0, 7, 14, 1], [-7, 0, 1, 14], [7, 0, 1, 14]]) {
    mesh(new THREE.BoxGeometry(w, 4.5, d), stone, { parent: g, pos: [x, 2.25, z] });
    const n = 8;
    for (let i = 0; i < n; i++) mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), stone, { parent: g, pos: [x + (w > d ? (i - (n - 1) / 2) * 1.6 : 0), 4.9, z + (d > w ? (i - (n - 1) / 2) * 1.6 : 0)] });
  }
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.7, 1.4, 0.12), light, { parent: g, pos: [s * 2.2, 5.5, 4.56], cast: false });
  return g;
}

// Maison à toit pentu (chalet, cabane, boutique) : corps, toit et fenêtres à répéter.
export function houseParts(w = 5, h = 3.4, d = 6) {
  const body = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const roof = [];
  for (const s of [-1, 1]) roof.push(new THREE.BoxGeometry(w * 0.66, 0.28, d + 0.9).rotateZ(-s * 0.68).translate(s * w * 0.255, h + w * 0.2, 0));
  const gable = new THREE.BufferGeometry();
  const t = h + w * 0.4;
  gable.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, h, d / 2, w / 2, h, d / 2, 0, t, d / 2, w / 2, h, -d / 2, -w / 2, h, -d / 2, 0, t, -d / 2], 3));
  gable.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1, 0, 0, 1, 0, 0.5, 1], 2));
  gable.computeVertexNormals();
  const windows = [];
  for (const z of [-d / 2 - 0.04, d / 2 + 0.04]) for (const x of [-w * 0.24, w * 0.24]) windows.push(new THREE.BoxGeometry(0.85, 1, 0.08).translate(x, h * 0.55, z));
  for (const x of [-w / 2 - 0.04, w / 2 + 0.04]) for (const z of [-d * 0.22, d * 0.22]) windows.push(new THREE.BoxGeometry(0.08, 1, 0.85).translate(x, h * 0.55, z));
  return { body: mergeGeometries([body.toNonIndexed(), gable]), roof: mergeGeometries(roof), windows: mergeGeometries(windows) };
}

export function cactus() {
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 4, 10);
  const parts = [cap(0.45, 4.2).translate(0, 2.5, 0)];
  for (const [s, y, up] of [[-1, 2.2, 1.6], [1, 3.0, 1.2]]) {
    parts.push(cap(0.27, 0.8).rotateZ(Math.PI / 2).translate(s * 0.75, y, 0));
    parts.push(cap(0.27, up).translate(s * 1.2, y + up / 2 + 0.15, 0));
  }
  return mergeGeometries(parts);
}

// Champignon géant : pied évasé et chapeau tacheté.
export function mushroomParts() {
  const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  const stem = lathe([[0.55, 0], [0.36, 0.5], [0.28, 1.6], [0.33, 2.4], [0, 2.5]], 14);
  const cap = lathe([[0.3, 2.3], [1.3, 2.22], [1.72, 2.42], [1.6, 2.72], [1.15, 3.12], [0.6, 3.36], [0, 3.44]], 28);
  const dots = [];
  const r = rng(12);
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, t = 0.15 + r() * 0.75;
    const y = 3.42 - t * t * 0.95, rad = t * 1.62;
    dots.push(new THREE.SphereGeometry(0.06 + r() * 0.06, 8, 6).scale(1, 0.45, 1).translate(Math.cos(a) * rad, y, Math.sin(a) * rad));
  }
  return { stem, cap, dots: mergeGeometries(dots) };
}

export function animated(texture, fn) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return (dt, time) => fn(texture, time);
}

export function fallTexture() {
  const r = rng(77);
  return canvasTexture(128, 512, (g, w, h) => {
    for (let i = 0; i < 520; i++) {
      const x = r() * w, y = r() * h, l = 20 + r() * 90, a = 0.15 + r() * 0.5;
      g.fillStyle = `rgba(235,250,255,${a})`;
      for (const dy of [-h, 0, h]) g.fillRect(x, y + dy, 1 + r() * 4, l);
    }
  });
}
