// Les bateaux de la balade : un modèle par rivière. Chacun rend { group, seat, eye, back, animate }.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, mesh, canvasTexture } from '../core.js';
import { Humanoid } from '../humanoid.js';
import { addHull, bench, tube } from './hull.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const gold = () => mat('#ffc531', { rough: 0.25, metal: 0.7 });

// Lanterne au bout d'un mât, avec sa lumière.
function lantern(group, pos, { color = '#ffc766', power = 8, pole = 0.85, light = true } = {}) {
  const [x, y, z] = pos;
  mesh(new THREE.CylinderGeometry(0.03, 0.04, pole, 8), mat('#5a3a22'), { parent: group, pos: [x, y - pole / 2 - 0.16, z] });
  mesh(new THREE.SphereGeometry(0.15, 16, 12).scale(1, 1.25, 1), mat(color, { glow: [0.5, 2.2] }), { parent: group, pos: [x, y, z], cast: false });
  for (const dy of [-0.2, 0.2]) mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), gold(), { parent: group, pos: [x, y + dy, z] });
  if (!light) return null;
  const l = new THREE.PointLight(color, power, 14, 2);
  l.position.set(x, y + 0.2, z);
  group.add(l);
  return l;
}

// Deux rames qui plongent et remontent.
function oars(group, { x = 0.95, y = 0.72, z = -0.1 } = {}) {
  const wood = mat('#c98a52', { rough: 0.6 });
  const blade = mat('#e2475f', { rough: 0.4 });
  const list = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * x, y, z);
    group.add(pivot);
    mesh(new THREE.CylinderGeometry(0.028, 0.035, 2.1, 8).rotateZ(Math.PI / 2), wood, { parent: pivot, pos: [s * 0.6, 0, 0] });
    mesh(new RoundedBoxGeometry(0.62, 0.05, 0.22, 2, 0.02), blade, { parent: pivot, pos: [s * 1.72, 0, 0] });
    mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 16).rotateY(Math.PI / 2), gold(), { parent: group, pos: [s * x, y, z] });
    return { pivot, s };
  });
  return (time) => list.forEach(({ pivot, s }) => {
    pivot.rotation.set(0, s * Math.sin(time * 1.9) * 0.42, s * (-0.3 + Math.cos(time * 1.9) * 0.16));
  });
}

// Toile de voile rayée.
function sailTexture(a, b, stripes = 7) {
  return canvasTexture(256, 256, (g, w, h) => {
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 ? b : a;
      g.fillRect((i / stripes) * w, 0, w / stripes + 1, h);
    }
    g.strokeStyle = 'rgba(80,50,30,0.25)';
    for (let y = 20; y < h; y += 36) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  });
}

// Voile gonflée par le vent, tendue entre quatre coins.
function sail(group, corners, a, b, belly = 0.45) {
  const n = 14, pos = [], uv = [], idx = [];
  const [tl, tr, bl, br] = corners.map((c) => V(...c));
  const up = new THREE.Vector3(), down = new THREE.Vector3(), p = new THREE.Vector3();
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      up.lerpVectors(tl, tr, i / n);
      down.lerpVectors(bl, br, i / n);
      p.lerpVectors(up, down, j / n);
      p.z += Math.sin((i / n) * Math.PI) * Math.sin((j / n) * Math.PI) * belly;
      pos.push(p.x, p.y, p.z);
      uv.push(i / n, 1 - j / n);
      if (i < n && j < n) {
        const k = j * (n + 1) + i;
        idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(g, mat('#ffffff', { map: sailTexture(a, b), realColor: '#e8e0d4', side: THREE.DoubleSide, rough: 0.9 }), { parent: group });
}

// Un batelier debout à la poupe, qui pousse sa longue perche ou sa rame.
function boatman(group, z, look, y = 0.3) {
  const h = new Humanoid({ outline: 0.009, scale: 0.92, ...look });
  h.group.position.set(-0.12, y, z);
  group.add(h.group);
  const pole = mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 8), mat('#8a5a34'), { parent: group });
  return (time) => {
    const s = Math.sin(time * 1.3);
    h.posture(0.89 - Math.abs(s) * 0.03, 0, 0.14 + s * 0.14, 0.25);
    h.foot(0, -0.16, 0, 0.12);
    h.foot(1, 0.16, 0, -0.18);
    h.hand(0, 0.24, 1.3 + s * 0.06, 0.26 + s * 0.16);
    h.hand(1, 0.34, 0.98 + s * 0.06, 0.16 + s * 0.16);
    h.blink(time);
    pole.position.set(0.42, y + 0.5, z + 0.15 + s * 0.14);
    pole.rotation.set(0.5 + s * 0.26, 0, -0.16);
  };
}

const boat = () => new THREE.Group();

export const BOATS = {
  // La barque fleurie du jardin, à rames.
  barque() {
    const group = boat();
    addHull(group, { length: 5.2, width: 2.5, depth: 0.72, bow: 0.5, stern: 0.26 }, { paint: '#ff5d97', trim: '#fff4f8', trimMetal: 0.1 });
    bench(group, -1.25, 1.9);
    bench(group, 0.35, 2.1, { cushion: '#fff0cf' });
    const animate = oars(group, { x: 1.2, z: 0.1 });
    const light = lantern(group, [0, 1.62, 2.35]);
    // Guirlande de fleurs à la proue.
    const petal = [mat('#ff8ac4'), mat('#fff0f6'), mat('#ffd257')];
    for (let i = 0; i < 26; i++) {
      const t = i / 25, x = (t - 0.5) * 1.5, z = 2.2 - Math.abs(x) * 1.15;
      mesh(new THREE.IcosahedronGeometry(0.085, 1), petal[i % 3], { parent: group, pos: [x, 0.93 + Math.sin(t * 22) * 0.04, z], cast: false });
    }
    return { group, animate: (dt, time) => animate(time), seat: [0, 0.54, -1.25], lantern: light };
  },

  // La gondole : noire, ferro doré, coussins rouges et gondolier à marinière.
  gondole() {
    const group = boat();
    addHull(group, { length: 7.4, width: 1.9, depth: 0.55, bow: 0.95, stern: 0.85, pointBow: 1.7, pointStern: 1.8, sternWidth: 0.08 }, { paint: '#17161f', inside: '#7a3f2a', trim: '#ffc531', trimMetal: 0.8 });
    bench(group, -0.7, 1.35, { cushion: '#b8132f' });
    mesh(new RoundedBoxGeometry(1.2, 0.55, 0.14, 3, 0.06), mat('#b8132f', { rough: 0.8 }), { parent: group, pos: [0, 0.85, -0.98], rot: [-0.18, 0, 0] });
    bench(group, 1.0, 1.25, { cushion: '#b8132f' });
    // Le « ferro » : la proue d'argent en peigne.
    tube(group, [[0, 1.2, 3.5], [0, 1.75, 3.72], [0, 2.15, 3.5], [0, 2.1, 3.18]], 0.06, mat('#dfe3ee', { rough: 0.2, metal: 0.9 }));
    for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.04, 0.055, 0.3), mat('#dfe3ee', { rough: 0.2, metal: 0.9 }), { parent: group, pos: [0, 1.38 + i * 0.13, 3.78] });
    tube(group, [[0, 1.1, -3.5], [0, 1.65, -3.72], [0, 1.85, -3.55]], 0.05, gold());
    const row = boatman(group, -2.55, { hairStyle: 'court', hair: '#2a1a12', shirt: '#f4f4f4', trim: '#c8102e', pants: '#17161f', shoes: '#17161f', cap: true, capColor: '#e8c36a' }, 0.4);
    const light = lantern(group, [0.0, 1.65, 2.6], { power: 6 });
    return { group, animate: (dt, time) => row(time), seat: [0, 0.54, -0.7], lantern: light, back: 0.9 };
  },

  // La pirogue à balancier des lagons, avec sa voile colorée.
  pirogue() {
    const group = boat();
    addHull(group, { length: 6, width: 1.7, depth: 0.66, bow: 0.55, stern: 0.45, pointBow: 1.8, pointStern: 2, sternWidth: 0.15 }, { paint: '#b96f36', inside: '#d79a5c', trim: '#2fd0c8', trimMetal: 0.2 });
    bench(group, -1.0, 1.3, { cushion: '#ffb03a' });
    bench(group, 0.45, 1.35, { cushion: '#ffb03a' });
    const wood = mat('#8a5a34', { rough: 0.8 });
    const float = addHull(new THREE.Group(), { length: 3.6, width: 0.5, depth: 0.34, bow: 0.2, stern: 0.2 }, { paint: '#b96f36' });
    mesh(float.outside, mat('#b96f36', { side: THREE.DoubleSide }), { parent: group, pos: [2.15, 0, 0] });
    mesh(new THREE.SphereGeometry(1, 16, 10).scale(0.24, 0.1, 1.55), wood, { parent: group, pos: [2.15, 0.3, 0] });
    for (const z of [-0.6, 1.0]) tube(group, [[0.7, 0.72, z], [1.45, 0.9, z], [2.15, 0.38, z]], 0.045, wood);
    mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.2, 10), wood, { parent: group, pos: [0, 2.3, 1.65] });
    sail(group, [[-0.06, 4.4, 1.7], [0.02, 4.4, 1.7], [-1.1, 2.9, 1.7], [1.1, 2.9, 1.7]], '#ff6a3d', '#fff0cf', 0.55);
    const light = lantern(group, [0, 1.35, 2.75], { power: 5, pole: 0.5 });
    return { group, seat: [0, 0.54, -1.0], lantern: light, back: 1.2 };
  },

  // Le canot d'explorateur, sous sa toile.
  explorateur() {
    const group = boat();
    addHull(group, { length: 5.6, width: 2.2, depth: 0.66, bow: 0.45, stern: 0.25, sternWidth: 0.5 }, { paint: '#6a7a3a', inside: '#b98a5c', trim: '#e8c36a', trimMetal: 0.3 });
    bench(group, -1.05, 1.7, { cushion: '#c8702f' });
    bench(group, 0.35, 1.8, { cushion: '#c8702f' });
    const wood = mat('#6a4426', { rough: 0.8 }), canvas = mat('#e8d8ae', { rough: 0.95, side: THREE.DoubleSide });
    for (const x of [-0.92, 0.92]) for (const z of [-1.6, -0.1]) mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.75, 8), wood, { parent: group, pos: [x, 1.45, z] });
    mesh(new THREE.CylinderGeometry(1.15, 1.15, 2, 18, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.36, 1), canvas, { parent: group, pos: [0, 2.3, -0.85] });
    mesh(new RoundedBoxGeometry(0.75, 0.45, 0.55, 2, 0.05), mat('#8a5a30', { rough: 0.8 }), { parent: group, pos: [-0.45, 0.5, -2.05] });
    mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.6, 14).rotateZ(Math.PI / 2), mat('#a85a3a', { rough: 0.8 }), { parent: group, pos: [0.45, 0.45, -2.0] });
    const animate = oars(group, { x: 1.05, z: 0.55, y: 0.68 });
    const light = lantern(group, [0, 1.45, 2.45], { power: 7, pole: 0.55 });
    return { group, animate: (dt, time) => animate(time), seat: [0, 0.54, -1.05], lantern: light, eye: 2.0, back: 0.6 };
  },

  // La barque à lanternes des grottes, ornée de cristaux.
  cristal() {
    const group = boat();
    addHull(group, { length: 5.2, width: 2.2, depth: 0.7, bow: 0.62, stern: 0.4 }, { paint: '#2e3a78', inside: '#8a6a9c', trim: '#9ff6ff', trimMetal: 0.4 });
    bench(group, -1.15, 1.7, { cushion: '#7b5cff' });
    bench(group, 0.35, 1.85, { cushion: '#7b5cff' });
    const gem = mat('#6ff0ff', { glow: [0.9, 1.6], rough: 0.2, emissive: '#35c8ff' });
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.42;
      mesh(new THREE.OctahedronGeometry(0.13, 0).scale(1, 2.6 - Math.abs(i - 2) * 0.5, 1), gem, { parent: group, pos: [Math.sin(a) * 0.3, 1.45 - Math.abs(i - 2) * 0.08, 2.5], rot: [0.5, 0, -a] });
    }
    const light = lantern(group, [0.82, 1.3, 2.0], { color: '#8fe8ff', power: 14, pole: 0.55 });
    lantern(group, [-0.82, 1.3, 2.0], { color: '#d59bff', light: false, pole: 0.55 });
    const animate = oars(group, { x: 1.05, z: 0.1 });
    return { group, animate: (dt, time) => animate(time), seat: [0, 0.54, -1.15], lantern: light };
  },

  // Le drakkar : tête de dragon, voile rayée et boucliers.
  drakkar() {
    const group = boat();
    addHull(group, { length: 7, width: 2.6, depth: 0.78, bow: 1.0, stern: 0.95, pointBow: 1.9, pointStern: 1.9, sternWidth: 0.1 }, { paint: '#7a4526', inside: '#b98a5c', trim: '#d9a441', trimMetal: 0.5 });
    bench(group, -1.3, 2.1, { cushion: '#2f5fa8' });
    bench(group, 0.2, 2.25, { cushion: '#2f5fa8' });
    const scale = mat('#b4472f', { rough: 0.55 });
    tube(group, [[0, 1.45, 3.35], [0, 2.1, 3.75], [0, 2.7, 3.65], [0, 2.95, 3.95]], 0.16, scale, { sides: 10 });
    mesh(new RoundedBoxGeometry(0.34, 0.32, 0.62, 3, 0.11), scale, { parent: group, pos: [0, 3.02, 4.15], outline: 0.02 });
    for (const s of [-1, 1]) {
      mesh(new THREE.SphereGeometry(0.055, 10, 8), mat('#ffe14d', { glow: [0.8, 2] }), { parent: group, pos: [s * 0.18, 3.1, 4.25] });
      mesh(new THREE.ConeGeometry(0.06, 0.32, 8), mat('#f0e4c8'), { parent: group, pos: [s * 0.11, 3.3, 3.95], rot: [-0.7, 0, -s * 0.3] });
    }
    for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(0.07, 0.22, 6), mat('#d9a441'), { parent: group, pos: [0, 1.85 + i * 0.22, 3.42 + Math.sin(i * 0.7) * 0.22], rot: [-1.2, 0, 0] });
    tube(group, [[0, 1.45, -3.35], [0, 2.3, -3.7], [0, 2.75, -3.35], [0, 2.5, -3.05]], 0.12, scale, { sides: 9 });
    const colors = ['#c8102e', '#f2c14e', '#2f5fa8', '#f4f4f4'];
    for (let i = 0; i < 6; i++) {
      for (const s of [-1, 1]) {
        const z = -2.1 + i * 0.82;
        const x = s * (1.3 - Math.abs(z) * 0.07);
        mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.07, 22).rotateZ(Math.PI / 2), mat(colors[(i + (s > 0 ? 0 : 2)) % 4], { rough: 0.5 }), { parent: group, pos: [x, 0.72 + Math.abs(z) * 0.03, z] });
        mesh(new THREE.SphereGeometry(0.09, 12, 8), gold(), { parent: group, pos: [x + s * 0.05, 0.72 + Math.abs(z) * 0.03, z] });
      }
    }
    mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.2, 10), mat('#5a3a22'), { parent: group, pos: [0, 2.8, 1.45] });
    mesh(new THREE.CylinderGeometry(0.045, 0.045, 3, 8).rotateZ(Math.PI / 2), mat('#5a3a22'), { parent: group, pos: [0, 5.3, 1.5] });
    sail(group, [[-1.45, 5.27, 1.55], [1.45, 5.27, 1.55], [-1.35, 3.5, 1.55], [1.35, 3.5, 1.55]], '#c8102e', '#f4ead8', 0.6);
    const light = lantern(group, [0, 1.55, -2.7], { power: 7, pole: 0.5 });
    return { group, seat: [0, 0.54, -1.3], lantern: light, back: 1.6, eye: 2.5 };
  },

  // La felouque du Nil, à grande voile latine.
  felouque() {
    const group = boat();
    addHull(group, { length: 6.2, width: 2.4, depth: 0.7, bow: 0.6, stern: 0.25, sternWidth: 0.5 }, { paint: '#f2e6c8', inside: '#c28a52', trim: '#1f7fa8', trimMetal: 0.2 });
    bench(group, -1.3, 1.9, { cushion: '#1f9aa8' });
    bench(group, 0.15, 2.0, { cushion: '#d9752f' });
    const wood = mat('#8a5a34', { rough: 0.8 });
    mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 10), wood, { parent: group, pos: [0, 2.0, 1.7] });
    tube(group, [[0, 1.3, 2.9], [0.02, 3.6, 1.5], [0, 5.2, -0.2]], 0.04, wood);
    sail(group, [[0.02, 5.15, -0.15], [0.03, 5.0, 0.05], [0.0, 1.55, -0.3], [0.02, 1.5, 2.6]], '#fdf6e4', '#f1e2c0', 0.4);
    mesh(new THREE.BoxGeometry(0.05, 0.55, 0.5), mat('#c8102e'), { parent: group, pos: [0, 0.62, -3.15] });
    // L'œil protecteur à la proue.
    for (const s of [-1, 1]) {
      mesh(new THREE.TorusGeometry(0.15, 0.028, 8, 20).rotateY(Math.PI / 2).scale(1, 0.6, 1.4), mat('#163a5c'), { parent: group, pos: [s * 0.74, 0.7, 2.1], rot: [0, s * 0.42, 0] });
      mesh(new THREE.SphereGeometry(0.06, 10, 8), mat('#163a5c'), { parent: group, pos: [s * 0.74, 0.7, 2.1] });
    }
    const light = lantern(group, [0.55, 1.45, -2.4], { power: 6, pole: 0.6 });
    return { group, seat: [0, 0.54, -1.3], lantern: light };
  },

  // Le bateau à aubes du bayou, avec sa cheminée qui fume.
  aubes() {
    const group = boat();
    addHull(group, { length: 6.2, width: 2.7, depth: 0.62, bow: 0.3, stern: 0.05, pointBow: 2, pointStern: 5, sternWidth: 0.85 }, { paint: '#f4ead8', inside: '#a9744a', trim: '#c8102e', trimMetal: 0.2 });
    bench(group, -0.55, 2.0);
    bench(group, 0.85, 2.0);
    const red = mat('#c8102e', { rough: 0.5 }), white = mat('#fff8ee', { rough: 0.6 });
    for (const x of [-1.1, 1.1]) for (const z of [-1.5, 0.9]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 8), white, { parent: group, pos: [x, 1.55, z] });
    mesh(new RoundedBoxGeometry(2.6, 0.1, 2.9, 2, 0.04), red, { parent: group, pos: [0, 2.52, -0.3] });
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.12, 0.22, 4).rotateX(Math.PI), i % 2 ? red : white, { parent: group, pos: [s * 1.3, 2.38, -1.62 + i * 0.24], cast: false });
    mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.25, 14), mat('#24222c', { metal: 0.4, rough: 0.5 }), { parent: group, pos: [0.55, 3.15, -1.2] });
    mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 20).rotateX(Math.PI / 2), gold(), { parent: group, pos: [0.55, 3.75, -1.2] });
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.62, -3.45);
    group.add(wheel);
    const wood = mat('#8a5a34', { rough: 0.8 });
    for (const x of [-0.85, 0.85]) mesh(new THREE.TorusGeometry(0.72, 0.05, 8, 26).rotateY(Math.PI / 2), red, { parent: wheel, pos: [x, 0, 0] });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      mesh(new THREE.BoxGeometry(1.8, 0.05, 0.32), wood, { parent: wheel, pos: [0, Math.sin(a) * 0.62, Math.cos(a) * 0.62], rot: [-a, 0, 0] });
    }
    const puffMat = new THREE.MeshBasicMaterial({ color: '#dfe6ee', transparent: true, opacity: 0.35, depthWrite: false });
    const puffs = Array.from({ length: 9 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), puffMat);
      group.add(m);
      return { m, k: i / 9 };
    });
    const light = lantern(group, [0, 1.55, 2.6], { power: 8, pole: 0.55 });
    lantern(group, [-1.2, 2.2, 1.0], { light: false, pole: 0.2 });
    lantern(group, [1.2, 2.2, 1.0], { light: false, pole: 0.2 });
    return {
      group, seat: [0, 0.54, -0.55], lantern: light, eye: 2.1, back: 0.4,
      animate(dt, time) {
        wheel.rotation.x = time * 1.8;
        puffs.forEach(({ m, k }) => {
          const t = (time * 0.35 + k) % 1;
          m.position.set(0.55 + Math.sin(t * 5 + k * 9) * 0.18, 3.8 + t * 2.2, -1.2 - t * 2.4);
          m.scale.setScalar(0.5 + t * 2.1);
          m.visible = t < 0.92;
        });
      },
    };
  },

  // Le bateau gourmand : un moule à gâteau, sa crème et sa cerise.
  gourmand() {
    const group = boat();
    addHull(group, { length: 5, width: 2.8, depth: 0.8, bow: 0.25, stern: 0.2, pointBow: 2.4, pointStern: 2.4, sternWidth: 0.55 }, { paint: '#ff8fc4', inside: '#ffd9a8', trim: '#fff6ea', trimMetal: 0.05 });
    bench(group, -0.95, 2.0, { cushion: '#7be0d0', wood: '#c4793e' });
    bench(group, 0.45, 2.1, { cushion: '#ffd257', wood: '#c4793e' });
    const cream = mat('#fff6ea', { rough: 0.5 }), cherry = mat('#d8143a', { rough: 0.2 });
    for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.46 - i * 0.11, 0.14 - i * 0.02, 10, 20).rotateX(Math.PI / 2), cream, { parent: group, pos: [0, 1.0 + i * 0.19, 2.15] });
    mesh(new THREE.SphereGeometry(0.17, 18, 14), cherry, { parent: group, pos: [0, 1.82, 2.15], outline: 0.02 });
    const sprinkle = ['#ff4f8b', '#2fd0c8', '#ffd257', '#8b5cff'].map((c) => mat(c));
    for (let i = 0; i < 46; i++) {
      const s = i % 2 ? 1 : -1, z = -2 + (i / 46) * 4;
      mesh(new THREE.CapsuleGeometry(0.028, 0.09, 3, 6), sprinkle[i % 4], { parent: group, pos: [s * (1.38 - Math.pow(Math.abs(z) / 2.6, 3) * 0.55), 0.55 + Math.sin(i * 7) * 0.12, z], rot: [i, i * 2, i * 3], cast: false });
    }
    for (const x of [-0.95, 0.95]) {
      mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), cream, { parent: group, pos: [x, 1.45, -1.75] });
      mesh(new THREE.SphereGeometry(0.34, 20, 14).scale(1, 1, 0.3), mat(x > 0 ? '#ff4f8b' : '#2fd0c8', { rough: 0.2 }), { parent: group, pos: [x, 2.45, -1.75] });
      mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 22), cream, { parent: group, pos: [x, 2.45, -1.64] });
    }
    const light = lantern(group, [0, 1.35, -2.2], { color: '#ffb0d8', power: 6, pole: 0.5 });
    return { group, seat: [0, 0.54, -0.95], lantern: light };
  },

  // Le sampan : toit courbe et lanternes de papier.
  sampan() {
    const group = boat();
    addHull(group, { length: 6, width: 2.3, depth: 0.62, bow: 0.75, stern: 0.5, sternWidth: 0.4 }, { paint: '#7a2a22', inside: '#b98552', trim: '#d9a441', trimMetal: 0.5 });
    bench(group, -0.55, 1.8, { cushion: '#3a4a8c' });
    bench(group, 0.75, 1.75, { cushion: '#3a4a8c' });
    const wood = mat('#4a2a1c', { rough: 0.7 });
    for (const x of [-0.95, 0.95]) for (const z of [-1.55, 0.25]) mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.75, 8), wood, { parent: group, pos: [x, 1.45, z] });
    const roof = new THREE.BoxGeometry(2.5, 0.09, 2.3, 16, 1, 1);
    const p = roof.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.cos((p.getX(i) / 1.25) * 1.35) * 0.42);
    roof.computeVertexNormals();
    mesh(roof, mat('#2f6a5a', { rough: 0.55 }), { parent: group, pos: [0, 2.1, -0.65] });
    for (const z of [-1.78, 0.48]) tube(group, [[-1.35, 2.3, z], [-0.6, 2.46, z], [0, 2.56, z], [0.6, 2.46, z], [1.35, 2.3, z]], 0.05, gold());
    const paper = ['#ff5a4a', '#ffb03a', '#ff5a4a', '#ffd257'];
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 1.1 : -1.1, z = i < 2 ? 0.5 : -1.8;
      mesh(new THREE.SphereGeometry(0.17, 16, 12).scale(1, 1.2, 1), mat(paper[i], { glow: [0.6, 2] }), { parent: group, pos: [x, 1.92, z], cast: false });
      mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 4), wood, { parent: group, pos: [x, 2.18, z] });
    }
    const row = boatman(group, -2.3, { hairStyle: 'rase', shirt: '#2a3a6c', trim: '#e8dcc0', pants: '#1c2440', shoes: '#4a2a1c', cap: true, capColor: '#c9a45a' }, 0.34);
    const light = lantern(group, [0, 1.45, 2.45], { color: '#ffb868', power: 9, pole: 0.55 });
    return { group, animate: (dt, time) => row(time), seat: [0, 0.54, -0.55], lantern: light, back: 0.3, eye: 1.75 };
  },

  // Le cygne des contes.
  cygne() {
    const group = boat();
    addHull(group, { length: 4.6, width: 2.5, depth: 0.72, bow: 0.3, stern: 0.45, pointBow: 2.4, pointStern: 2.2, sternWidth: 0.3 }, { paint: '#fbfcff', inside: '#f1d6e4', trim: '#ffc531', trimMetal: 0.7 });
    bench(group, -0.8, 1.9, { cushion: '#8b5cff', wood: '#e8d6c0' });
    bench(group, 0.5, 1.9, { cushion: '#ff8fc4', wood: '#e8d6c0' });
    const white = mat('#fbfcff', { rough: 0.45 });
    tube(group, [[0, 0.7, 2.15], [0, 1.35, 2.75], [0, 2.1, 2.7], [0, 2.55, 2.3], [0, 2.85, 2.42]], 0.17, white, { sides: 12, outline: 0.02 });
    mesh(new THREE.SphereGeometry(0.26, 20, 14).scale(0.85, 0.9, 1.15), white, { parent: group, pos: [0, 2.92, 2.55], outline: 0.02 });
    mesh(new THREE.ConeGeometry(0.12, 0.46, 10).rotateX(Math.PI / 2 + 0.45), mat('#ff8a1e', { rough: 0.4 }), { parent: group, pos: [0, 2.8, 2.92] });
    for (const s of [-1, 1]) {
      mesh(new THREE.SphereGeometry(0.035, 8, 8), mat('#17141f'), { parent: group, pos: [s * 0.19, 2.98, 2.66] });
      for (let i = 0; i < 6; i++) {
        mesh(new THREE.SphereGeometry(1, 16, 10).scale(0.09, 0.2 - i * 0.012, 0.85 - i * 0.07), white, { parent: group, pos: [s * (1.22 - i * 0.015), 0.86 + i * 0.15, -0.55 - i * 0.2], rot: [0.28 + i * 0.05, s * 0.06, s * 0.14] });
      }
    }
    for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.14, 0.09, 0.55), white, { parent: group, pos: [(i - 2) * 0.17, 1.15 - Math.abs(i - 2) * 0.09, -2.35], rot: [0.55, (i - 2) * 0.22, 0] });
    mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.16, 5, 1, true), mat('#ffc531', { metal: 0.7, rough: 0.25, side: THREE.DoubleSide }), { parent: group, pos: [0, 3.19, 2.52] });
    const light = lantern(group, [0, 1.3, -1.85], { color: '#ffd0f0', power: 6, pole: 0.5 });
    return { group, seat: [0, 0.54, -0.8], lantern: light };
  },
};
