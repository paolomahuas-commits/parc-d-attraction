// Trois horizons différents (29) : la mer à l'est, les montagnes enneigées au nord, la ville à l'ouest.
// À part des collines, pour que chaque direction ait son paysage.
import { THREE, mat, mesh, instanced, setInstance, canvasTexture, noise3, rng, glowMaterials } from '../core.js';
import { paint, glow, box, cyl, cone, put, group, bake } from '../park/kit.js';

const CZ = -40;
// Angles comptés depuis la place : x = sin(a) × d, z = CZ + cos(a) × d.
export const SEA = [1.62, 2.22];
export const CITY = [-2.02, -1.4];
const at = (a, d, y = 0) => [Math.sin(a) * d, y, CZ + Math.cos(a) * d];
const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
// 1 au cœur du secteur, 0 au-dehors, avec un fondu sur les bords.
export const inSector = (a, [from, to], soft = 0.18) => {
  const k = (gap(a, (from + to) / 2) - (to - from) / 2) / soft;
  const t = Math.max(0, Math.min(1, k));
  return 1 - t * t * (3 - 2 * t);
};

function sea(root) {
  const [from, to] = SEA;
  const shore = (inner, outer, y, pair) => {
    const geo = new THREE.RingGeometry(inner, outer, 48, 4, from - Math.PI / 2 - 0.02, to - from + 0.04).rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 24, p.getZ(i) / 24);
    mesh(geo, pair, { parent: root, pos: [0, y, CZ], cast: false, receive: false });
  };
  shore(232, 252, 0.05, mat('#f4dfae', { realColor: '#bfa77c', rough: 1 }));
  const waves = canvasTexture(256, 256, (g, w, h) => {
    const r = rng(71);
    g.fillStyle = '#2f8fc4';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = `rgba(${r() < 0.7 ? '150,215,240' : '255,255,255'},${0.18 + r() * 0.35})`;
      g.lineWidth = 1 + r() * 2;
      const x = r() * w, y = r() * h, len = 8 + r() * 22;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + len / 2, y - 3 - r() * 3, x + len, y);
      g.stroke();
    }
  }, [1, 1]);
  shore(251, 640, 0.07, mat('#ffffff', { map: waves, realColor: '#8fa9b5', rough: 0.14, metal: 0.45 }));
  // La pleine mer, droit devant la plage : elle prolonge l'eau où l'on nage jusqu'à l'horizon.
  const open = (x0, x1, z0, z1, y, pair) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2 - CZ);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 24, p.getZ(i) / 24);
    mesh(geo, pair, { parent: root, pos: [0, y, CZ], cast: false, receive: false });
  };
  const deep = mat('#ffffff', { map: waves, realColor: '#8fa9b5', rough: 0.14, metal: 0.45 });
  open(284.5, 640, -60, 150, 0.07, deep);
  const strand = mat('#f4dfae', { realColor: '#bfa77c', rough: 1 });
  open(284.5, 640, 150, 162, 0.06, strand);
  open(246, 640, -72, -60, 0.06, strand);
  // L'écume du rivage.
  shore(249.4, 251.6, 0.09, mat('#ffffff', { realColor: '#dfe8ea', rough: 1 }));
  // Des voiliers au large.
  const boats = [];
  const sails = ['#fff7ef', '#e2475f', '#ffc531', '#4aa8ff', '#fff7ef', '#7c5cd6'];
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.8, 0, 0, 9, 0, 0, 0.8, -4.2, 0, 0.8, 0.4, 0, 7, 0.4, 0, 0.8, 3.6], 3));
  tri.computeVertexNormals();
  sails.forEach((color, i) => {
    const g = group(root);
    put(g, box(2.2, 1, 7), paint(i % 2 ? '#6b4226' : '#f4f1ea'), [0, 0.5, 0]);
    put(g, cyl(0.12, 0.12, 9, 5), paint('#8a6a44'), [0, 5, 0]);
    mesh(tri.clone(), mat(color, { side: THREE.DoubleSide, rough: 0.9 }), { parent: g, cast: false });
    bake(g, { cast: false });
    boats.push({ g, a: from + 0.08 + (i / sails.length) * (to - from - 0.16), d: 272 + ((i * 53) % 110), speed: (i % 2 ? 1 : -1) * (0.0016 + i * 0.0002), phase: i * 1.7 });
  });
  return (dt, time) => {
    waves.offset.set(time * 0.006, time * 0.011);
    for (const b of boats) {
      b.a += b.speed * dt;
      if (b.a > to - 0.04 || b.a < from + 0.04) b.speed = -b.speed;
      b.g.position.set(...at(b.a, b.d, Math.sin(time * 0.9 + b.phase) * 0.2));
      b.g.rotation.set(0, b.a + (b.speed > 0 ? Math.PI / 2 : -Math.PI / 2), Math.sin(time * 0.8 + b.phase) * 0.05);
    }
  };
}

function mountains(root) {
  const r = rng(909);
  const rock = mat('#ffffff', { vertexColors: true, realColor: '#c9ccd4', rough: 1 });
  const g = new THREE.Group();
  const c = new THREE.Color();
  const peaks = [[Math.PI - 0.62, 590, 128], [Math.PI - 0.36, 548, 176], [Math.PI - 0.12, 602, 214], [Math.PI + 0.1, 566, 164], [Math.PI + 0.33, 610, 232], [Math.PI + 0.58, 556, 140], [Math.PI - 0.5, 512, 96], [Math.PI + 0.46, 505, 108]];
  peaks.forEach(([a, d, h], i) => {
    const geo = new THREE.ConeGeometry(h * 0.92, h, 22, 14, true);
    const p = geo.attributes.position;
    const colors = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      const rise = (y + h / 2) / h; // 0 au pied, 1 au sommet
      const bump = 1 + (noise3(x * 0.045 + i * 9, y * 0.05, z * 0.045) - 0.5) * 0.55 * (1 - rise * 0.6);
      p.setXYZ(k, x * bump, y + (noise3(x * 0.08, y * 0.02, z * 0.08 + i) - 0.5) * h * 0.09, z * bump);
      const line = 0.56 + (noise3(x * 0.06, 3 + i, z * 0.06) - 0.5) * 0.3;
      if (rise > line) c.set('#f6f8ff');
      else c.set(rise < 0.2 ? '#56765a' : '#77809a');
      c.multiplyScalar(0.9 + noise3(x * 0.12, y * 0.12, z * 0.12) * 0.2).toArray(colors, k * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    mesh(geo, rock, { parent: g, pos: at(a + (r() - 0.5) * 0.04, d, h / 2 - 6), cast: false, receive: false });
  });
  root.add(g);
}

function city(root) {
  const r = rng(1212);
  // Une façade : des rangées de fenêtres, certaines allumées. La même image sert de lueur le soir.
  const facade = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 8; y += 12) for (let x = 8; x < w - 8; x += 14) {
      g.fillStyle = r() < 0.46 ? ['#ffd98a', '#ffe9b8', '#bfe3ff', '#ffb46a'][Math.floor(r() * 4)] : '#161a24';
      g.fillRect(x, y, 8, 7);
    }
  });
  const wall = new THREE.MeshStandardMaterial({ color: '#8d99b0', roughness: 0.55, metalness: 0.35, emissive: '#ffffff', emissiveMap: facade, emissiveIntensity: 0.03 });
  wall.userData.glow = [0.03, 1.25];
  const toon = new THREE.MeshToonMaterial({ color: '#8fa8d8', emissive: '#ffffff', emissiveMap: facade, emissiveIntensity: 0.05 });
  toon.userData.glow = [0.05, 1.3];
  glowMaterials.push(wall, toon);
  const pair = { toon, real: wall };
  const n = 190;
  const towers = instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), pair, n, { parent: root, cast: false });
  const caps = instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat('#5a6480', { realColor: '#4a5266' }), n, { parent: root, cast: false });
  const beacons = instanced(new THREE.SphereGeometry(1, 8, 6), mat('#ff5555', { glow: [0.5, 2.6] }), 24, { parent: root, cast: false });
  const tones = ['#c9d2e4', '#e4d8cc', '#b9c6d8', '#d8c8e0', '#c2dcd8'];
  const c = new THREE.Color();
  let lit = 0;
  for (let i = 0; i < n; i++) {
    const a = CITY[0] + 0.02 + r() * (CITY[1] - CITY[0] - 0.04), d = 408 + r() * 170;
    const middle = 1 - Math.min(1, gap(a, (CITY[0] + CITY[1]) / 2) / 0.34);
    const h = 14 + r() * 30 + middle * middle * r() * 72, w = 9 + r() * 9, depth = 9 + r() * 9;
    const [x, , z] = at(a, d);
    setInstance(towers, i, x, -1, z, w, h, depth, 0, a, 0);
    setInstance(caps, i, x, h - 1, z, w * 0.55, 3 + r() * 4, depth * 0.55, 0, a, 0);
    towers.setColorAt(i, c.set(tones[i % tones.length]));
    if (h > 55 && lit < 24) setInstance(beacons, lit++, x, h + 7, z, 1.1);
  }
  beacons.count = lit;
}

export function buildPanorama(parent) {
  const root = group(parent);
  const run = sea(root);
  mountains(root);
  city(root);
  return { update: run };
}
