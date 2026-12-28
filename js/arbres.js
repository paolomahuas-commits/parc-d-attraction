// Tous les arbres du jeu : troncs galbés avec leurs racines, houppiers fournis et feuilles
// découpées, sapins à étages, buissons. Les couleurs par sommet portent l'ombre et la
// lumière ; la teinte vient de l'arbre (couleur d'instance ou teinte soudée).
import { THREE, mergeGeometries, mat, rng, noise3, canvasTexture, isTouch } from './core.js';

const UP = new THREE.Vector3(0, 1, 0);

// ---------- Les textures : un rameau de feuilles, ou de fleurs ----------
function leafShape(g, len, wide) {
  g.beginPath();
  g.moveTo(-len / 2, 0);
  g.quadraticCurveTo(-len * 0.1, -wide, len / 2, 0);
  g.quadraticCurveTo(-len * 0.1, wide, -len / 2, 0);
  g.fill();
}

function sprigTexture(blossom) {
  const r = rng(blossom ? 93 : 91);
  return canvasTexture(256, 256, (g) => {
    const count = blossom ? 34 : 78;
    for (let i = 0; i < count; i++) {
      // Les feuilles du fond d'abord, plus sombres ; celles du dessus prennent la lumière.
      const t = i / count, a = r() * Math.PI * 2, d = Math.sqrt(r()) * (100 - t * 22);
      const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
      const shade = Math.round(150 + t * 80 + r() * 25);
      g.save();
      g.translate(x, y);
      g.rotate(a + (r() - 0.5) * 1.6);
      const len = 34 + r() * 16, wide = 14 + r() * 6;
      g.fillStyle = `rgb(${shade - 8},${shade},${Math.round(shade * 0.82)})`;
      leafShape(g, len, wide);
      g.fillStyle = 'rgba(0,0,0,0.13)';
      g.beginPath();
      g.moveTo(-len / 2, 0);
      g.quadraticCurveTo(-len * 0.1, wide, len / 2, 0);
      g.fill();
      g.strokeStyle = 'rgba(255,255,235,0.55)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-len / 2, 0);
      g.lineTo(len * 0.38, 0);
      g.stroke();
      g.restore();
    }
    if (!blossom) return;
    for (let i = 0; i < 62; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 104, size = 9 + r() * 6;
      g.save();
      g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
      g.rotate(r() * 6.3);
      g.fillStyle = `rgb(255,${225 + Math.round(r() * 30)},${235 + Math.round(r() * 20)})`;
      for (let k = 0; k < 5; k++) {
        g.rotate((Math.PI * 2) / 5);
        g.beginPath();
        g.ellipse(size * 0.6, 0, size * 0.62, size * 0.44, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#e8b84a';
      g.beginPath();
      g.arc(0, 0, size * 0.28, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  });
}

const cache = {};
// La matière des feuillages. Les cartes ont leurs deux faces dans la géométrie : un seul côté suffit.
export function foliage(kind = 'feuille') {
  if (!cache[kind]) {
    const pair = mat('#ffffff', { vertexColors: true, map: sprigTexture(kind === 'fleur'), realColor: '#ffffff', rough: 0.82 });
    for (const m of [pair.toon, pair.real]) {
      m.alphaTest = 0.45;
      m.alphaToCoverage = true;
    }
    cache[kind] = pair;
  }
  return cache[kind];
}
export const bark = () => (cache.bois ??= mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95 }));
// Les mondes libèrent leurs matières en partant : on les recrée au besoin.
export function forgetFoliage() {
  for (const key of Object.keys(cache)) delete cache[key];
}

// ---------- Les pièces ----------
function build(position, normal, color, uv, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

// Une branche : un tube courbe qui s'affine, avec des racines au pied et une écorce veinée.
function limb(points, from, to, { sides = 8, steps = 6, flare = 0, color = '#76513a', birch = false, seed = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const position = [], normal = [], tints = [], uv = [], index = [];
  const q = new THREE.Quaternion(), n = new THREE.Vector3(), tone = new THREE.Color(color), c = new THREE.Color();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = curve.getPoint(t);
    q.setFromUnitVectors(UP, curve.getTangent(t).normalize());
    const radius = THREE.MathUtils.lerp(from, to, Math.pow(t, 0.8));
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const foot = flare * Math.max(0, 1 - t * 4) ** 2 * (0.6 + 0.55 * Math.max(0, Math.cos(a * 4 + seed)));
      n.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q);
      position.push(p.x + n.x * radius * (1 + foot), p.y + n.y * radius * (1 + foot), p.z + n.z * radius * (1 + foot));
      normal.push(n.x, n.y, n.z);
      const grain = noise3(Math.cos(a) * 4 + seed, p.y * 1.3, Math.sin(a) * 4);
      if (birch) {
        const mark = noise3(Math.cos(a) * 1.7 + seed, p.y * 5.5, Math.sin(a) * 1.7) > 0.68;
        c.set(mark ? '#38322c' : '#e9e4d8').multiplyScalar(0.88 + grain * 0.2);
      } else c.copy(tone).multiplyScalar(0.62 + grain * 0.6 + t * 0.14);
      tints.push(c.r, c.g, c.b);
      uv.push(j / sides, t);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j, b = a + sides + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return build(position, normal, tints, uv, index);
}

// Le cœur d'un houppier : des boules bosselées, plus sombres en dessous, qui bouchent les trous.
function heart(lobes, low, high, seed, grow = 0.6) {
  const parts = lobes.map(([x, y, z, size], i) => {
    const g = new THREE.IcosahedronGeometry(size * grow, 1);
    const p = g.attributes.position, tints = new Float32Array(p.count * 3), nor = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      const px = p.getX(k), py = p.getY(k), pz = p.getZ(k), d = Math.hypot(px, py, pz);
      const bump = 1 + (noise3(px * 2.4 + i * 5 + seed, py * 2.4, pz * 2.4) - 0.5) * 0.3;
      p.setXYZ(k, x + px * bump, y + py * bump, z + pz * bump);
      nor.set([px / d, py / d, pz / d], k * 3);
      const up = THREE.MathUtils.clamp((y + py - low) / (high - low), 0, 1);
      tints.fill(0.36 + up * 0.46, k * 3, k * 3 + 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(tints, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex([...Array(p.count).keys()]);
    return g;
  });
  return mergeGeometries(parts);
}

// Les rameaux : de petites cartes réparties régulièrement tout autour de chaque boule.
function sprigs(lobes, low, high, r, { density = 24, card = 0.98, droop = 0 } = {}) {
  const position = [], normal = [], tints = [], uv = [], index = [];
  const dir = new THREE.Vector3(), face = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), lit = new THREE.Vector3(), p = new THREE.Vector3();
  const middle = lobes.reduce((s, [x, y, z]) => s + y, 0) / lobes.length;
  let n = 0;
  for (const [x, y, z, size] of lobes) {
    const count = Math.round(size * size * density * (isTouch ? 0.68 : 1)) + 6;
    const turn = r() * 6.3;
    for (let k = 0; k < count; k++) {
      // Spirale de Fibonacci : aucune zone nue, aucun paquet.
      const h = 1 - (2 * (k + 0.5)) / count, ring = Math.sqrt(1 - h * h), a = turn + k * 2.39996;
      dir.set(Math.cos(a) * ring, h, Math.sin(a) * ring);
      if (dir.y < -0.7 && r() < 0.5) continue;
      // Deux rameaux sur trois en surface, un sur trois plus profond : on ne voit plus le cœur.
      p.set(x, y, z).addScaledVector(dir, size * (k % 3 ? 0.9 + r() * 0.3 : 0.62 + r() * 0.22));
      p.y -= droop * Math.max(0, ring - 0.4) * r();
      face.copy(dir).add(u.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9)).normalize();
      u.crossVectors(face, Math.abs(face.y) > 0.9 ? v.set(1, 0, 0) : UP).normalize().applyAxisAngle(face, (r() - 0.5) * 2.2);
      v.crossVectors(face, u);
      const half = (card * (0.82 + r() * 0.36)) / 2;
      lit.copy(dir).multiplyScalar(0.75);
      lit.x += x * 0.18;
      lit.z += z * 0.18;
      lit.y += (y - middle) * 0.2 + 0.55;
      lit.normalize();
      const up = THREE.MathUtils.clamp((p.y - low) / (high - low), 0, 1);
      const bright = 0.56 + up * 0.55 + Math.max(0, dir.y) * 0.14 + (r() - 0.5) * 0.2;
      const warm = (r() - 0.5) * 0.3 + up * 0.08;
      [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(([a0, b0, s, t]) => {
        position.push(p.x + u.x * a0 * half + v.x * b0 * half, p.y + u.y * a0 * half + v.y * b0 * half, p.z + u.z * a0 * half + v.z * b0 * half);
        normal.push(lit.x, lit.y, lit.z);
        const k0 = bright * (b0 > 0 ? 1.06 : 0.92);
        tints.push(k0 * (1 + warm * 0.7), k0, k0 * (1 - warm));
        uv.push(s, t);
      });
      const i = n * 4;
      index.push(i, i + 1, i + 2, i, i + 2, i + 3, i, i + 2, i + 1, i, i + 3, i + 2);
      n++;
    }
  }
  return build(position, normal, tints, uv, index);
}

// ---------- Les essences ----------
// lobes : [x, y, z, rayon] ; trunk : le fût jusqu'à la fourche.
export const SPECIES = {
  chene: { lobes: [[0, 4.2, 0, 1.55], [1.45, 3.55, 0.4, 1.15], [-1.4, 3.7, -0.45, 1.2], [0.15, 5.35, -0.15, 1.1], [0.35, 3.65, -1.4, 1.0], [-0.4, 3.55, 1.35, 1.05]], fork: 2.3, girth: 0.34 },
  tilleul: { lobes: [[0, 3.6, 0, 1.4], [0.1, 4.95, 0.05, 1.35], [-0.05, 6.1, 0, 0.95], [0.85, 3.9, 0.5, 0.85], [-0.85, 4.25, -0.5, 0.9]], fork: 2.2, girth: 0.3 },
  pommier: { lobes: [[0, 3.75, 0, 1.6], [1.25, 3.35, -0.5, 1.05], [-1.2, 3.4, 0.6, 1.1], [0.1, 4.85, 0.1, 1.0], [0.2, 3.3, 1.2, 0.9]], fork: 2.0, girth: 0.32 },
  bouleau: { lobes: [[0.15, 4.3, 0, 0.95], [-0.6, 5.0, 0.3, 0.82], [0.55, 5.5, -0.35, 0.85], [0, 6.4, 0, 0.75], [-0.45, 3.7, -0.5, 0.72], [0.5, 3.8, 0.55, 0.68]], fork: 3.0, girth: 0.21, birch: true, droop: 0.55 },
};

const trees = new Map();
// Un arbre feuillu complet, posé à l'origine : { trunk, crown, leaves }.
export function broadleaf(seed = 1, kind = null) {
  const name = kind ?? ['chene', 'tilleul', 'pommier'][seed % 3];
  const key = `${name}:${seed}`;
  if (!trees.has(key)) {
    const sp = SPECIES[name], r = rng(700 + seed);
    const jitter = () => (r() - 0.5) * 0.28;
    const lobes = sp.lobes.map(([x, y, z, s]) => [x + jitter(), y + jitter(), z + jitter(), s * (0.94 + r() * 0.12)]);
    const low = Math.min(...lobes.map(([, y, , s]) => y - s)), high = Math.max(...lobes.map(([, y, , s]) => y + s));
    const lean = (r() - 0.5) * 0.3, fork = [lean * 0.6, sp.fork, -lean * 0.4];
    const wood = [limb([[0, -0.15, 0], [lean, sp.fork * 0.5, lean * 0.5], fork], sp.girth, sp.girth * 0.62, { sides: 9, steps: 7, flare: 0.75, birch: sp.birch, seed })];
    lobes.forEach(([x, y, z, s], i) => {
      const mid = [fork[0] + (x - fork[0]) * 0.45, fork[1] + (y - fork[1]) * 0.62, fork[2] + (z - fork[2]) * 0.45];
      wood.push(limb([[fork[0], fork[1] - 0.25, fork[2]], mid, [x, y - s * 0.2, z]], sp.girth * (i ? 0.42 : 0.56), 0.04, { sides: 6, steps: 4, birch: sp.birch, seed: seed + i }));
    });
    trees.set(key, {
      trunk: mergeGeometries(wood),
      crown: heart(lobes, low, high, seed),
      leaves: sprigs(lobes, low, high, r, { droop: sp.droop ?? 0, density: sp.birch ? 30 : 24, card: sp.birch ? 0.76 : 0.98 }),
    });
  }
  const tree = trees.get(key);
  // Des copies : les mondes libèrent leurs géométries en partant.
  return { trunk: tree.trunk.clone(), crown: tree.crown.clone(), leaves: tree.leaves.clone() };
}

// Un houppier seul, autour des boules données : pour la cabane dans les arbres et les buissons.
export function canopy(lobes, seed = 1, { density = 24, card = 0.98 } = {}) {
  const low = Math.min(...lobes.map(([, y, , s]) => y - s)), high = Math.max(...lobes.map(([, y, , s]) => y + s));
  return { crown: heart(lobes, low, high, seed), leaves: sprigs(lobes, low, high, rng(900 + seed), { density, card }) };
}

// Multiplie les couleurs par sommet par une teinte, pour les décors soudés.
export function tinted(geo, hex) {
  const c = new THREE.Color(hex), a = geo.attributes.color;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b);
  return geo;
}

// ---------- Le sapin ----------
// Des étages de branches en étoile, pointes relevées, avec ou sans neige posée dessus.
export function conifer(snow = false, seed = 1) {
  const r = rng(300 + seed);
  const position = [], normal = [], tints = [], uv = [], index = [];
  const green = new THREE.Color(snow ? '#2f5a48' : '#2f6b34'), white = new THREE.Color('#f1f6ff'), c = new THREE.Color();
  const point = (x, y, z, up, tone, frost) => {
    const d = Math.hypot(x, z) || 1;
    position.push(x, y, z);
    normal.push((x / d) * 0.72, up, (z / d) * 0.72);
    c.copy(green).multiplyScalar(tone);
    if (snow) c.lerp(white, frost);
    tints.push(c.r, c.g, c.b);
    uv.push(x, y);
    return position.length / 3 - 1;
  };
  const tiers = 7, branches = 9;
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1), radius = THREE.MathUtils.lerp(2.45, 0.62, Math.pow(k, 0.9)), base = 1.15 + t * 0.98, tall = THREE.MathUtils.lerp(1.75, 1.35, k);
    const turn = t * 0.77 + r(), apex = point(0, base + tall, 0, 0.9, 0.62 + k * 0.2, 0.75);
    const mid = [], tip = [];
    for (let j = 0; j < branches * 2; j++) {
      const a = turn + (j / (branches * 2)) * Math.PI * 2, ridge = j % 2 === 0;
      const reach = radius * (ridge ? 1 + (r() - 0.5) * 0.24 : 0.66 + (r() - 0.5) * 0.1);
      const droop = ridge ? -0.16 - r() * 0.14 : 0.1;
      mid.push(point(Math.cos(a) * reach * 0.56, base + tall * 0.32 + (ridge ? 0.1 : -0.06), Math.sin(a) * reach * 0.56, 0.75, ridge ? 1.02 + k * 0.3 : 0.55, ridge ? 0.96 : 0.45));
      tip.push(point(Math.cos(a) * reach, base + droop + (ridge ? 0.08 : 0), Math.sin(a) * reach, 0.45, ridge ? 1.3 + k * 0.3 + (r() - 0.5) * 0.25 : 0.7, ridge ? 0.3 : 0.06));
    }
    const under = point(0, base + tall * 0.36, 0, -0.8, 0.34, 0);
    for (let j = 0; j < branches * 2; j++) {
      const n = (j + 1) % (branches * 2);
      index.push(apex, mid[n], mid[j]);
      index.push(mid[j], mid[n], tip[n], mid[j], tip[n], tip[j]);
      index.push(under, tip[j], tip[n]);
    }
  }
  const top = 1.15 + (tiers - 1) * 0.98 + 1.35;
  const needles = build(position, normal, tints, uv, index);
  const foot = limb([[0, -0.15, 0], [0, 2.2, 0], [0, top - 1.4, 0]], 0.33, 0.07, { sides: 8, steps: 5, flare: 0.7, color: '#5e3f2c', seed });
  return mergeGeometries([foot, needles]);
}
