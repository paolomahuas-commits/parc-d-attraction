// Les décors de l'arène : jardin japonais, plage, banquise, espace et chambre de géant.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, mesh, rng, noise3, rocky, canvasTexture, setInstance, glowMaterials } from './core.js';
import { makeSky, environmentOf } from './rides/sky.js';
import { leafy, leafPair, palm, pine, paint } from './rides/props.js';
import { water } from './world.js';

export const DECORS = [
  { id: 'salle', name: 'Salle de spectacle' },
  { id: 'jardin', name: 'Jardin japonais' },
  { id: 'plage', name: 'Plage au couchant' },
  { id: 'banquise', name: 'Banquise et aurores' },
  { id: 'espace', name: 'Dans l’espace' },
  { id: 'chambre', name: 'Chambre de géant' },
];

const TAU = Math.PI * 2;
const solid = () => mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.85 });
const paintPair = (color, rough = 0.6, metal = 0.1, extra = {}) => mat(color, { realColor: color, rough, metal, ...extra });

function speckled(base, tones, count, size, repeat, extra) {
  const r = rng(count);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < count; i++) {
      g.fillStyle = tones[Math.floor(r() * tones.length)];
      g.fillRect(r() * w, r() * h, size * (0.4 + r()), size * (0.4 + r()));
    }
    extra?.(g, w, h, r);
  }, repeat);
}

// Planches de bois : lames, veines et joints.
function planks(tones, joint, repeat) {
  const r = rng(12);
  return canvasTexture(512, 512, (g, w, h) => {
    const n = 8, t = h / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = tones[Math.floor(r() * tones.length)];
      g.fillRect(0, i * t, w, t);
      for (let k = 0; k < 26; k++) {
        g.strokeStyle = `rgba(${r() < 0.5 ? '255,235,200' : '60,30,10'},${0.06 + r() * 0.12})`;
        g.lineWidth = 0.6 + r() * 1.6;
        const y = i * t + r() * t;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 7, w * 0.7, y + (r() - 0.5) * 7, w, y);
        g.stroke();
      }
      g.fillStyle = joint;
      g.fillRect(0, i * t, w, 2.5);
      g.fillRect((i * 197) % w, i * t, 2.5, t);
    }
  }, repeat);
}

const floorMesh = (parent, map, extra = {}) => {
  const floor = new THREE.Mesh(new THREE.CircleGeometry(extra.radius ?? 520, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: extra.rough ?? 0.95, metalness: extra.metal ?? 0 }));
  floor.receiveShadow = true;
  floor.position.y = -0.07;
  parent.add(floor);
  return floor;
};

function instances(parent, geo, pair, items, { cast = true, receive = true } = {}) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(geo, pair.real, items.length);
  im.userData.pair = pair;
  const c = new THREE.Color();
  items.forEach((p, i) => {
    const s = p.s ?? 1;
    setInstance(im, i, p.x, p.y ?? 0, p.z, p.sx ?? s, p.sy ?? s, p.sz ?? s, p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
    if (p.color) im.setColorAt(i, c.set(p.color));
  });
  im.castShadow = cast;
  im.receiveShadow = receive;
  im.frustumCulled = false;
  parent.add(im);
  return im;
}

// Emplacements le long des côtés du plateau ; le côté du spectateur reste libre.
function around(box, open, gap, spacing, r, jitter = 0) {
  const x0 = box.x0 - gap, x1 = box.x1 + gap, z0 = box.z0 - gap, z1 = box.z1 + gap;
  const sides = [['fond', x0, z0, x1, z0, 0, -1], ['gauche', x0, z0, x0, z1, -1, 0], ['droite', x1, z0, x1, z1, 1, 0], ['avant', x0, z1, x1, z1, 0, 1]];
  const list = [];
  for (const [name, ax, az, bx, bz, ox, oz] of sides) {
    if (name === open) continue;
    const length = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(length / spacing));
    for (let i = 0; i <= n; i++) {
      const k = n ? i / n : 0.5, out = r() * jitter;
      list.push({ x: ax + (bx - ax) * k + ox * out + (r() - 0.5) * jitter * 0.4, z: az + (bz - az) * k + oz * out + (r() - 0.5) * jitter * 0.4, side: name, ox, oz });
    }
  }
  return list;
}

// Semis en couronne, loin du plateau.
const ring = (count, r0, r1, r, extra = () => ({})) => Array.from({ length: count }, () => {
  const a = r() * TAU, d = r0 + Math.sqrt(r()) * (r1 - r0);
  return { x: Math.cos(a) * d, z: Math.sin(a) * d, ry: r() * TAU, ...extra(r, a, d) };
});

// Particules qui tombent doucement : pétales, neige, poussières.
function falling(parent, count, color, size, { speed = 1, sway = 0.6, spin = 1.5, emissive = 0 } = {}) {
  const r = rng(count + 3);
  const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1 + emissive), side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(new THREE.CircleGeometry(size, 6).scale(1, 0.62, 1), material, count);
  im.frustumCulled = false;
  parent.add(im);
  const bits = Array.from({ length: count }, () => ({ x: (r() - 0.5) * 110, y: r() * 26, z: (r() - 0.5) * 110, p: r() * TAU, v: 0.6 + r() * 0.8 }));
  return (dt, time) => {
    bits.forEach((b, i) => {
      b.y -= b.v * speed * dt;
      if (b.y < 0.05) b.y += 26;
      setInstance(im, i, b.x + Math.sin(time * 0.7 + b.p) * sway * 2, b.y, b.z + Math.cos(time * 0.55 + b.p) * sway * 2, 1, 1, 1, time * spin * b.v + b.p, b.p, time * spin * 0.6);
    });
    im.instanceMatrix.needsUpdate = true;
  };
}

// Chaîne de montagnes tout autour : des crêtes découpées, plus claires au sommet.
function range(parent, { inner = 270, depth = 190, tall = 85, low, rock, snow, line = 0.5 }) {
  const A = 320, R = 34;
  const geo = new THREE.PlaneGeometry(1, 1, A, R);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const bottom = new THREE.Color(low), mid = new THREE.Color(rock), top = new THREE.Color(snow), c = new THREE.Color();
  const smooth = THREE.MathUtils.smoothstep;
  const ridge = (x, z) => {
    let sum = 0, amp = 0.55, f = 1;
    for (let i = 0; i < 5; i++) {
      const n = 1 - Math.abs(noise3(x * f, 5.3 + i, z * f) * 2 - 1);
      sum += n * n * amp;
      amp *= 0.5;
      f *= 2.1;
    }
    return sum;
  };
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, t = 0.5 - p.getY(i);
    const a = u * TAU, d = inner + t * depth;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const y = -1 + smooth(t, 0, 0.6) * (1 - smooth(t, 0.8, 1)) * tall * (0.12 + Math.pow(ridge(x * 0.011, z * 0.011), 2.2));
    p.setXYZ(i, x, y, z);
    const n = noise3(x * 0.07, y * 0.1, z * 0.07) - 0.5;
    c.copy(bottom).lerp(mid, smooth(y / tall + n * 0.4, 0.05, 0.35)).lerp(top, smooth(y / tall + n * 0.5, line - 0.06, line + 0.08));
    c.multiplyScalar(1 + n * 0.25).toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  parent.add(land);
}

// ---------- Jardin japonais ----------
function jardin() {
  const r = rng(501);
  const group = new THREE.Group();
  const gravel = speckled('#cfc4ad', ['#e2d9c6', '#b4a890', '#d8cdb8', '#c2b49a'], 9000, 3.2, [44, 44], (g, w, h) => {
    g.lineWidth = 5;
    for (let y = 8; y < h; y += 30) {
      g.strokeStyle = 'rgba(120,105,80,0.28)';
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin((x / w) * TAU * 2) * 9);
      g.stroke();
    }
  });
  floorMesh(group, gravel);

  const tree = leafy(2);
  const bark = solid(), blossom = solid();
  const pinks = ['#ffb7d2', '#ff9cc2', '#ffd0e2', '#f7a8d8', '#ffc4cc'];
  const plant = (parent, list) => {
    instances(parent, tree.trunk, bark, list);
    const tinted = list.map((p, i) => ({ ...p, color: pinks[i % pinks.length] }));
    instances(parent, tree.crown, blossom, tinted);
    instances(parent, tree.leaves, leafPair(), tinted, { cast: false });
  };
  plant(group, ring(260, 95, 230, r, () => ({ s: 1 + r() * 1.3 })));
  range(group, { low: '#5a7048', rock: '#76849c', snow: '#f6f8ff', tall: 90, line: 0.45 });

  // Pagode à cinq étages et grand portique.
  const red = paintPair('#c03a2a', 0.55), tile = paintPair('#3a4256', 0.6, 0.3), cream = paintPair('#f2e8d6', 0.8), gold = paintPair('#e8b83a', 0.3, 0.8);
  const pagoda = new THREE.Group();
  pagoda.position.set(-78, 0, -118);
  group.add(pagoda);
  for (let i = 0; i < 5; i++) {
    const w = 17 - i * 2.4, y = i * 7.2;
    mesh(new THREE.BoxGeometry(w * 0.72, 5.2, w * 0.72), cream, { parent: pagoda, pos: [0, y + 2.6, 0] });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.CylinderGeometry(0.4, 0.4, 5.2, 8), red, { parent: pagoda, pos: [x * w * 0.37, y + 2.6, z * w * 0.37] });
    mesh(new THREE.ConeGeometry(w * 0.92, 2.8, 4).rotateY(Math.PI / 4), tile, { parent: pagoda, pos: [0, y + 6.3, 0] });
  }
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 9, 8), gold, { parent: pagoda, pos: [0, 39, 0] });
  const torii = new THREE.Group();
  torii.position.set(52, 0, -108);
  group.add(torii);
  for (const x of [-9, 9]) mesh(new THREE.CylinderGeometry(1, 1.15, 18, 14), red, { parent: torii, pos: [x, 9, 0] });
  mesh(new THREE.BoxGeometry(27, 1.7, 2.4), tile, { parent: torii, pos: [0, 19, 0] });
  mesh(new THREE.BoxGeometry(24, 1.3, 1.6), red, { parent: torii, pos: [0, 15.2, 0] });

  const stone = paintPair('#a9a59c', 0.95, 0), glow = mat('#ffd98a', { glow: [1.1, 2] });
  const lantern = mergeGeometries([
    new THREE.CylinderGeometry(0.55, 0.65, 0.28, 8).translate(0, 0.14, 0),
    new THREE.CylinderGeometry(0.17, 0.22, 1.15, 8).translate(0, 0.85, 0),
    new THREE.CylinderGeometry(0.46, 0.34, 0.2, 8).translate(0, 1.52, 0),
    new THREE.ConeGeometry(0.78, 0.55, 8).translate(0, 2.55, 0),
    new THREE.SphereGeometry(0.13, 8, 6).translate(0, 2.9, 0),
  ]);
  const light = new THREE.BoxGeometry(0.5, 0.62, 0.5).translate(0, 1.95, 0);
  const moss = paintPair('#5f7f3a', 1, 0), boulder = rocky(new THREE.IcosahedronGeometry(1, 3), 0.5, 1.7, 9);
  const bamboo = paintPair('#7fa83a', 0.5);
  const lake = water();

  let drift = falling(group, 420, '#ffc0d6', 0.14, { speed: 0.9, sway: 0.9 });
  const koi = [];
  return {
    group,
    fog: ['#f2dfe2', 150, 520],
    look: { top: '#6fb0ee', hor: '#ffe2e8', bot: '#d8c8ac', sun: '#fff0d0', dir: [0.35, 0.4, 0.82], clouds: 0.55 },
    hemi: ['#dfeaff', '#8a7a5c', 0.9], sun: ['#fff0da', 2.1], env: 0.55,
    carpet: new THREE.MeshStandardMaterial({ map: planks(['#4a2e1c', '#53331f', '#442a19'], '#24150c', [6, 6]), roughness: 0.55 }),
    edges: [new THREE.MeshStandardMaterial({ color: '#a8402c', roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: '#8a5c34', roughness: 0.7 })],
    near(parent, box, open, size) {
      koi.length = 0;
      const gap = 2.6;
      instances(parent, lantern, stone, around(box, open, gap, 8, r).map((p) => ({ ...p, s: 1 })));
      instances(parent, light, glow, around(box, open, gap, 8, r).map((p) => ({ ...p, s: 1 })), { cast: false });
      // Le bassin, sur la gauche, garde sa place libre.
      const radius = Math.min(9, 3.5 + size * 0.14);
      const cx = box.x0 - gap - radius - 4.5, cz = (box.z0 + box.z1) / 2 + (box.z1 - box.z0) * 0.18;
      const dry = (p) => Math.hypot(p.x - cx, p.z - cz) > radius + 3.5;
      plant(parent, around(box, open, gap + 6, 9, r, 5).filter(dry).map((p) => ({ x: p.x, z: p.z, ry: r() * TAU, s: 0.85 + r() * 0.55 })));
      const rocks = around(box, open, gap + 2.4, 6.5, r, 2).filter(() => r() < 0.6);
      instances(parent, boulder, stone, rocks.map((p) => ({ x: p.x, y: 0.1, z: p.z, s: 0.4 + r() * 0.7, sy: 0.35 + r() * 0.3, ry: r() * TAU })));
      instances(parent, boulder, moss, rocks.map((p) => ({ x: p.x + 0.7, y: 0, z: p.z + 0.4, s: 0.25 + r() * 0.5, sy: 0.14, ry: r() * TAU })));
      // Bosquets de bambous aux coins du fond.
      const canes = [];
      for (const cx of [box.x0 - gap - 3, box.x1 + gap + 3]) for (let i = 0; i < 26; i++) {
        const h = 4 + r() * 4;
        canes.push({ x: cx + (r() - 0.5) * 4, y: h / 2, z: box.z0 - gap - 2 + (r() - 0.5) * 4, sx: 1, sy: h, sz: 1, rz: (r() - 0.5) * 0.12 });
      }
      instances(parent, new THREE.CylinderGeometry(0.11, 0.13, 1, 7), bamboo, canes);
      // Bassin aux carpes.
      const pond = new THREE.Mesh(new THREE.CircleGeometry(radius, 48).rotateX(-Math.PI / 2), lake.real);
      pond.userData.pair = lake;
      pond.position.set(cx, 0.05, cz);
      parent.add(pond);
      instances(parent, boulder, stone, Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * TAU;
        return { x: cx + Math.cos(a) * (radius + 0.25), y: 0.12, z: cz + Math.sin(a) * (radius + 0.25), s: 0.34 + r() * 0.4, sy: 0.28, ry: r() * TAU };
      }));
      instances(parent, new THREE.CircleGeometry(0.55, 14, 0.4, TAU - 0.4).rotateX(-Math.PI / 2), moss, Array.from({ length: 9 }, () => ({ x: cx + (r() - 0.5) * radius * 1.3, y: 0.09, z: cz + (r() - 0.5) * radius * 1.3, s: 0.5 + r() * 0.7, ry: r() * TAU })), { cast: false });
      for (let i = 0; i < 7; i++) {
        const fish = mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.16, 0.07, 0.48), mat(i % 3 ? '#ff7a2a' : '#fff4ea', { rough: 0.35 }), { parent, cast: false });
        koi.push({ fish, cx, cz, d: radius * (0.25 + r() * 0.55), a: r() * TAU, v: (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.35) });
      }
    },
    update(dt, time) {
      drift(dt, time);
      for (const k of koi) {
        k.a += k.v * dt;
        k.fish.position.set(k.cx + Math.cos(k.a) * k.d, 0.11, k.cz + Math.sin(k.a) * k.d);
        k.fish.rotation.y = -k.a + (k.v > 0 ? 0 : Math.PI) + Math.sin(time * 6 + k.d) * 0.16;
      }
    },
  };
}

// ---------- Plage au soleil couchant ----------
function plage() {
  const r = rng(502);
  const group = new THREE.Group();
  floorMesh(group, speckled('#dfb883', ['#edcc9a', '#c99f6c', '#d8ae78', '#f2d6a8'], 12000, 2.6, [60, 60]));
  const sea = water();
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(1800, 700).rotateX(-Math.PI / 2), sea.real);
  ocean.userData.pair = sea;
  ocean.position.set(0, 0.06, -430);
  group.add(ocean);
  const foam = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 0.8 + i * 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6ea', transparent: true, opacity: 0.5 - i * 0.12, depthWrite: false }));
    m.position.set(0, 0.09 + i * 0.005, -80);
    group.add(m);
    return m;
  });
  const tree = palm();
  const bark = solid();
  const palms = (parent, list) => {
    instances(parent, tree.trunk, bark, list);
    instances(parent, tree.fronds, leafPair('frond'), list, { cast: false });
  };
  palms(group, ring(120, 90, 240, r, () => ({ s: 1 + r() * 0.9 })).filter((p) => p.z > -70));
  const rocks = rocky(new THREE.IcosahedronGeometry(1, 3), 0.55, 1.5, 3);
  instances(group, rocks, paintPair('#5a4048', 1, 0), Array.from({ length: 16 }, (_, i) => ({ x: (i - 8) * 46 + r() * 20, y: 0, z: -150 - r() * 260, sx: 6 + r() * 18, sy: 3 + r() * 9, sz: 6 + r() * 12, ry: r() * TAU })), { cast: false });

  const boats = [];
  for (let i = 0; i < 7; i++) {
    const boat = new THREE.Group();
    mesh(new THREE.BoxGeometry(5, 1.1, 1.8), paintPair(['#d8404f', '#2f6ad8', '#f4f0e8'][i % 3], 0.5), { parent: boat, pos: [0, 0.6, 0] });
    mesh(new THREE.CylinderGeometry(0.12, 0.12, 7, 6), paintPair('#6a4a30'), { parent: boat, pos: [0, 4.4, 0] });
    mesh(new THREE.ConeGeometry(2.4, 5.4, 3).scale(1, 1, 0.08), paintPair('#fff4e2', 0.8), { parent: boat, pos: [0.3, 4.8, 0] });
    boat.position.set(-190 + i * 62 + r() * 30, 0, -130 - r() * 230);
    group.add(boat);
    boats.push({ boat, ph: r() * 6 });
  }
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, 1.5, 0.35, 0], 3));
  wing.computeVertexNormals();
  const gullMat = paintPair('#f6f0ee', 0.7, 0, { side: THREE.DoubleSide });
  const gulls = Array.from({ length: 9 }, () => {
    const bird = new THREE.Group();
    const wings = [1, -1].map((s) => {
      const w = mesh(wing, gullMat, { parent: bird, cast: false });
      w.scale.x = s;
      return w;
    });
    group.add(bird);
    return { bird, wings, a: r() * TAU, d: 45 + r() * 70, y: 16 + r() * 18, v: 0.07 + r() * 0.09 };
  });

  const umbrella = (parent, x, z, color) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.z = (r() - 0.5) * 0.3;
    parent.add(g);
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), paintPair('#e8e0d0'), { parent: g, pos: [0, 1.7, 0] });
    mesh(new THREE.ConeGeometry(2, 0.8, 16, 1, true), paintPair(color, 0.7, 0, { side: THREE.DoubleSide }), { parent: g, pos: [0, 3.4, 0] });
    mesh(new THREE.BoxGeometry(1.3, 0.06, 2.4), paintPair(color, 0.9), { parent, pos: [x + 1.6, 0.04, z + 0.4], rot: [0, r() * 3, 0] });
  };
  const flame = mat('#ffb02a', { glow: [2, 2.6] });
  const torch = mergeGeometries([new THREE.CylinderGeometry(0.09, 0.13, 2.1, 8).translate(0, 1.05, 0), new THREE.CylinderGeometry(0.24, 0.14, 0.32, 10).translate(0, 2.22, 0)]);
  const flames = [];
  return {
    group,
    fog: ['#f0a07a', 190, 700],
    look: { top: '#37438c', hor: '#ff9a58', bot: '#c98a68', sun: '#ffc46a', dir: [-0.3, 0.09, -0.95], sunSize: 0.0034, clouds: 0.55, cloudColor: '#ffd2c0' },
    hemi: ['#ffd2b0', '#6a4a60', 1], sun: ['#ffd0a0', 2], env: 0.6,
    carpet: new THREE.MeshStandardMaterial({ map: planks(['#b98a58', '#a87a4a', '#c49664'], '#6a4a2a', [7, 7]), roughness: 0.75 }),
    edges: [new THREE.MeshStandardMaterial({ color: '#f4ead8', roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: '#2a8aa8', roughness: 0.6 })],
    near(parent, box, open, size) {
      const gap = 2.4;
      flames.length = 0;
      const posts = around(box, open, gap, 9, r);
      instances(parent, torch, paintPair('#8a5c34', 0.8), posts.map((p) => ({ x: p.x, z: p.z })));
      for (const p of posts) flames.push(mesh(new THREE.SphereGeometry(0.2, 10, 8).scale(1, 1.6, 1), flame, { parent, pos: [p.x, 2.55, p.z], cast: false }));
      palms(parent, around(box, open, gap + 7, 11, r, 6).filter((p) => p.side !== 'fond' || r() < 0.4).map((p) => ({ x: p.x, z: p.z, ry: r() * TAU, s: 0.8 + r() * 0.5 })));
      const colors = ['#e8404f', '#ffc531', '#18b6c9', '#8d5bff'];
      around(box, open, gap + 3.6, 12, r, 2).filter((p) => p.side !== 'fond').forEach((p, i) => umbrella(parent, p.x, p.z, colors[i % 4]));
      // Ballons et planches de surf.
      around(box, open, gap + 1.6, 13, r, 1.5).forEach((p, i) => {
        if (i % 2) mesh(new THREE.SphereGeometry(0.55, 20, 14), paintPair(colors[i % 4], 0.3), { parent, pos: [p.x, 0.55, p.z] });
        else mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.55, 1.9, 0.09), paintPair(colors[(i + 1) % 4], 0.25), { parent, pos: [p.x, 1.6, p.z], rot: [(r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3] });
      });
    },
    update(dt, time) {
      foam.forEach((f, i) => { f.position.z = -80 + Math.sin(time * 0.6 + i * 2.1) * 2.2 - i * 2.6; });
      for (const b of boats) {
        b.boat.position.y = Math.sin(time * 0.8 + b.ph) * 0.4;
        b.boat.rotation.z = Math.sin(time * 0.6 + b.ph) * 0.05;
      }
      for (const g of gulls) {
        g.a += g.v * dt;
        g.bird.position.set(Math.cos(g.a) * g.d, g.y + Math.sin(time + g.d) * 1.5, Math.sin(g.a) * g.d - 30);
        g.bird.rotation.y = -g.a;
        const flap = Math.sin(time * 5 + g.d) * 0.45;
        g.wings[0].rotation.z = flap;
        g.wings[1].rotation.z = -flap;
      }
      flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(time * 11 + i * 2) * 0.16, 1));
    },
  };
}

// ---------- Banquise sous les aurores ----------
function banquise() {
  const r = rng(503);
  const group = new THREE.Group();
  floorMesh(group, speckled('#dbe8fb', ['#eef5ff', '#c6d8f2', '#e2eefc', '#ffffff'], 7000, 4, [40, 40]), { rough: 0.8 });
  const fir = pine(true), firPair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95, side: THREE.DoubleSide });
  instances(group, fir, firPair, ring(520, 88, 250, r, () => ({ s: 0.8 + r() * 1.3 })));
  range(group, { low: '#c4d6f2', rock: '#5f749e', snow: '#f4f8ff', tall: 100, line: 0.36 });

  const snow = paintPair('#f2f7ff', 0.85, 0), ice = mat('#8fd8ff', { realColor: '#8fd8ff', rough: 0.08, metal: 0.35, glow: [0.55, 0.9] });
  const dome = new THREE.SphereGeometry(2.6, 22, 12, 0, TAU, 0, Math.PI / 2);
  const door = new THREE.CylinderGeometry(1.1, 1.1, 1.8, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
  const warm = mat('#ffc870', { glow: [1.6, 2.2] });
  // Manchots : le public de la banquise.
  const penguin = mergeGeometries([
    paint(new THREE.SphereGeometry(0.42, 14, 12).scale(1, 1.45, 0.95).translate(0, 0.62, 0), '#1c2333'),
    paint(new THREE.SphereGeometry(0.34, 14, 12).scale(1, 1.4, 0.7).translate(0, 0.55, 0.19), '#f6f8ff'),
    paint(new THREE.SphereGeometry(0.27, 14, 10).translate(0, 1.34, 0), '#1c2333'),
    paint(new THREE.ConeGeometry(0.09, 0.26, 8).rotateX(Math.PI / 2).translate(0, 1.3, 0.34), '#ff9a2a'),
    paint(new THREE.SphereGeometry(0.055, 8, 6).translate(-0.11, 1.4, 0.23), '#ffffff'),
    paint(new THREE.SphereGeometry(0.055, 8, 6).translate(0.11, 1.4, 0.23), '#ffffff'),
    paint(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 0.4, 1.5).translate(-0.17, 0.05, 0.15), '#ff9a2a'),
    paint(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 0.4, 1.5).translate(0.17, 0.05, 0.15), '#ff9a2a'),
    paint(new THREE.SphereGeometry(0.3, 8, 6).scale(0.28, 1.25, 0.5).rotateZ(-0.35).translate(-0.47, 0.7, 0), '#1c2333'),
    paint(new THREE.SphereGeometry(0.3, 8, 6).scale(0.28, 1.25, 0.5).rotateZ(0.35).translate(0.47, 0.7, 0), '#1c2333'),
  ]);
  const feathers = solid();
  const flakes = falling(group, 900, '#ffffff', 0.07, { speed: 1.3, sway: 0.5 });
  let flock = null, birds = [];
  return {
    group,
    fog: ['#13274a', 130, 520],
    look: { top: '#04081f', hor: '#153f64', bot: '#22365a', sun: '#e4ecff', dir: [0.28, 0.42, -0.86], sunSize: 0.0006, stars: 1, aurora: 1.15, auroraColor: '#3dffb4' },
    hemi: ['#8fb0ff', '#3a4a74', 1.25], sun: ['#c8d8ff', 1.9], env: 0.7,
    carpet: new THREE.MeshStandardMaterial({ color: '#4f8fc4', roughness: 0.06, metalness: 0.5 }),
    edges: [new THREE.MeshBasicMaterial({ color: new THREE.Color('#6af0ff').multiplyScalar(1.4) }), new THREE.MeshBasicMaterial({ color: new THREE.Color('#b48aff').multiplyScalar(1.4) })],
    near(parent, box, open, size) {
      const gap = 2.4;
      birds = around(box, open, gap, 1.9, r, 0.9).map((p) => ({ x: p.x, z: p.z, s: 0.8 + r() * 0.35, ry: Math.atan2(-p.ox, -p.oz) + (r() - 0.5) * 0.6, ph: r() * 6 }));
      flock = instances(parent, penguin, feathers, birds);
      flock.userData.audience = true;
      instances(parent, fir, firPair, around(box, open, gap + 9, 7, r, 7).map((p) => ({ x: p.x, z: p.z, ry: r() * TAU, s: 0.6 + r() * 0.7 })));
      const homes = around(box, open, gap + 5, 16, r, 2).filter((p) => p.side !== 'avant');
      instances(parent, dome, snow, homes.map((p) => ({ x: p.x, z: p.z, ry: Math.atan2(-p.ox, -p.oz) })));
      for (const p of homes) {
        const a = Math.atan2(-p.ox, -p.oz);
        mesh(door, snow, { parent, pos: [p.x + Math.sin(a) * 2.6, 0, p.z + Math.cos(a) * 2.6], rot: [0, a, 0] });
        mesh(new THREE.CircleGeometry(0.75, 16, 0, Math.PI), warm, { parent, pos: [p.x + Math.sin(a) * 3.52, 0.02, p.z + Math.cos(a) * 3.52], rot: [0, a, 0], cast: false });
      }
      const spikes = around(box, open, gap + 2.2, 7, r, 2);
      instances(parent, new THREE.OctahedronGeometry(1, 0), ice, spikes.flatMap((p) => Array.from({ length: 3 }, (_, i) => ({ x: p.x + (r() - 0.5) * 1.6, y: 0.5 + r() * 0.5, z: p.z + (r() - 0.5) * 1.6, sx: 0.18 + r() * 0.2, sy: 0.7 + r() * (i ? 0.6 : 1.6), sz: 0.18 + r() * 0.2, rz: (r() - 0.5) * 0.5, ry: r() * TAU }))), { cast: false });
    },
    update(dt, time, joy = 0) {
      flakes(dt, time);
      if (!flock) return;
      birds.forEach((b, i) => setInstance(flock, i, b.x, joy * Math.abs(Math.sin(time * 7 + b.ph)) * 0.7, b.z, b.s, b.s, b.s, 0, b.ry, Math.sin(time * 2.2 + b.ph) * 0.07));
      flock.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------- Dans l'espace ----------
function planetTexture(colors, seed) {
  const r = rng(seed);
  return canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = colors[0];
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = colors[Math.floor((Math.sin(y * 0.07 + seed) * 0.5 + 0.5 + r() * 0.3) * (colors.length - 1))];
      g.globalAlpha = 0.55 + r() * 0.45;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin((x / w) * TAU * (2 + (y % 3)) + y) * 4);
      g.lineTo(w, y + 7);
      g.lineTo(0, y + 7);
      g.fill();
    }
    g.globalAlpha = 1;
  });
}

function espace() {
  const r = rng(504);
  const group = new THREE.Group();
  const grid = canvasTexture(256, 256, (g, w, h) => {
    g.strokeStyle = 'rgba(90,190,255,0.85)';
    g.lineWidth = 3;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 + Math.cos(a) * 128, h / 2 + Math.sin(a) * 128);
    }
    for (const s of [126, 62]) {
      g.moveTo(w / 2 + s, h / 2);
      for (let k = 1; k <= 6; k++) g.lineTo(w / 2 + Math.cos((k / 6) * TAU) * s, h / 2 + Math.sin((k / 6) * TAU) * s);
    }
    g.stroke();
  }, [34, 34]);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(150, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: grid, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }));
  floor.position.y = -0.09;
  group.add(floor);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(150, 0.5, 8, 160).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#4ad8ff').multiplyScalar(1.6) }));
  group.add(rim);

  const planets = [
    { colors: ['#c87f4a', '#f2c890', '#a85a34', '#ffdfae'], radius: 46, at: [-190, 46, -330], rings: true },
    { colors: ['#1f5fc0', '#3fa0e0', '#2a8a5a', '#e8f4ff'], radius: 26, at: [230, 66, -270] },
    { colors: ['#8a2f26', '#c85a34', '#6a2420', '#e08a5a'], radius: 14, at: [110, 20, -250] },
    { colors: ['#6a4ac0', '#a87ae8', '#3a2a80', '#d8c0ff'], radius: 19, at: [-300, 110, 90] },
  ].map((p, i) => {
    const body = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 48, 32), new THREE.MeshStandardMaterial({ map: planetTexture(p.colors, i + 2), roughness: 0.9 }));
    body.position.set(...p.at);
    body.rotation.z = 0.25;
    group.add(body);
    if (p.rings) [['#e8d0a0', 1.45, 1.75], ['#c8a878', 1.82, 2.2]].forEach(([color, a, b]) => {
      const band = new THREE.Mesh(new THREE.RingGeometry(p.radius * a, p.radius * b, 96), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
      band.rotation.x = -1.25;
      body.add(band);
    });
    return body;
  });

  const belt = new THREE.Group();
  group.add(belt);
  instances(belt, rocky(new THREE.IcosahedronGeometry(1, 2), 0.7, 1.9, 5), paintPair('#6a6478', 1, 0), ring(420, 165, 215, r, () => ({ y: -16 + r() * 28, s: 0.6 + r() * r() * 5, rx: r() * 6, rz: r() * 6 })), { cast: false });

  const ships = Array.from({ length: 4 }, (_, i) => {
    const ship = new THREE.Group();
    mesh(new THREE.ConeGeometry(1.1, 5.4, 12).rotateX(Math.PI / 2), paintPair('#e8ecf8', 0.25, 0.8), { parent: ship, cast: false });
    mesh(new THREE.BoxGeometry(5.4, 0.18, 1.6), paintPair(['#ff4f8b', '#18b6c9', '#ffc531', '#8d5bff'][i], 0.35, 0.5), { parent: ship, pos: [0, 0, -1.5], cast: false });
    mesh(new THREE.SphereGeometry(0.55, 10, 8), mat('#6af0ff', { glow: [2.5, 2.5] }), { parent: ship, pos: [0, 0, -2.8], cast: false });
    group.add(ship);
    return { ship, a: r() * TAU, d: 90 + r() * 60, y: 18 + i * 9, v: (i % 2 ? -1 : 1) * (0.08 + r() * 0.08) };
  });

  const pylon = mergeGeometries([new THREE.CylinderGeometry(0.16, 0.34, 2.4, 6), new THREE.CylinderGeometry(0.5, 0.5, 0.12, 6).translate(0, -1.2, 0)]);
  const cyan = mat('#6af0ff', { glow: [2, 2.4] }), pink = mat('#ff6ad8', { glow: [2, 2.4] });
  const floats = [];
  return {
    group,
    fog: ['#070622', 300, 900],
    look: { top: '#02020a', hor: '#0b0a34', bot: '#04030f', sun: '#ffffff', dir: [0.55, 0.28, -0.78], sunSize: 0.0006, stars: 1, nebula: 1, nebulaA: '#3a1a8a', nebulaB: '#0a5a8a' },
    hemi: ['#9ab4ff', '#2a1a4a', 0.95], sun: ['#fff4e8', 2.2], env: 0.9,
    carpet: new THREE.MeshStandardMaterial({ color: '#0a1030', roughness: 0.08, metalness: 0.75 }),
    edges: [new THREE.MeshBasicMaterial({ color: new THREE.Color('#38e8ff').multiplyScalar(1.7) }), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4fd8').multiplyScalar(1.7) })],
    near(parent, box, open, size) {
      floats.length = 0;
      around(box, open, 3, 8, r).forEach((p, i) => {
        const g = new THREE.Group();
        parent.add(g);
        mesh(pylon, paintPair('#c8cce0', 0.3, 0.8), { parent: g, cast: false });
        mesh(new THREE.OctahedronGeometry(0.42), i % 2 ? pink : cyan, { parent: g, pos: [0, 1.75, 0], cast: false });
        g.position.set(p.x, 1.6, p.z);
        floats.push({ g, y: 1.6, ph: i });
      });
      const cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2;
      const radius = Math.hypot(box.x1 - box.x0, box.z1 - box.z0) / 2 + 9;
      [cyan, pink].forEach((pair, i) => {
        const hoop = mesh(new THREE.TorusGeometry(radius + i * 1.6, 0.09, 6, 160), pair, { parent, pos: [cx, 7 + i * 3, cz], cast: false });
        floats.push({ hoop, ph: i * 2 });
      });
    },
    update(dt, time) {
      planets.forEach((p, i) => { p.rotation.y += dt * 0.03 * (i % 2 ? -1 : 1); });
      belt.rotation.y += dt * 0.012;
      for (const s of ships) {
        s.a += s.v * dt;
        s.ship.position.set(Math.cos(s.a) * s.d, s.y + Math.sin(time * 0.5 + s.d) * 3, Math.sin(s.a) * s.d);
        s.ship.rotation.y = -s.a + (s.v > 0 ? 0 : Math.PI);
      }
      for (const f of floats) {
        if (f.hoop) f.hoop.rotation.set(Math.PI / 2 + Math.sin(time * 0.3 + f.ph) * 0.12, Math.cos(time * 0.23 + f.ph) * 0.12, 0);
        else {
          f.g.position.y = f.y + Math.sin(time * 1.4 + f.ph) * 0.3;
          f.g.rotation.y = time * 0.7 + f.ph;
        }
      }
    },
  };
}

// ---------- Chambre de géant ----------
function chambre() {
  const r = rng(505);
  const group = new THREE.Group();
  floorMesh(group, planks(['#c8925a', '#b8834e', '#d4a068', '#c08a54'], '#7a5230', [34, 34]), { rough: 0.55, radius: 236 });
  const paper = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#bfe0ee';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = '#d2ecf6'; g.fillRect(x, 0, 30, h); }
    g.fillStyle = '#fff6d8';
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * 128 + (Math.floor(i / 4) % 2) * 64 + 20, y = Math.floor(i / 4) * 128 + 40;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU - Math.PI / 2, d = k % 2 ? 9 : 21;
        g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      g.fill();
    }
  }, [16, 3]);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(236, 236, 150, 96, 1, true), new THREE.MeshBasicMaterial({ map: paper, color: '#d8d0cc', side: THREE.BackSide }));
  wall.position.y = 75;
  group.add(wall);
  const skirting = new THREE.Mesh(new THREE.CylinderGeometry(235, 235, 7, 96, 1, true), new THREE.MeshBasicMaterial({ color: '#f4ece0', side: THREE.BackSide }));
  skirting.position.y = 3.5;
  group.add(skirting);

  // Fenêtre sur le ciel, meubles et lampe démesurés.
  const view = canvasTexture(256, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#58aef0');
    grad.addColorStop(1, '#d8f2ff');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    for (const [x, y] of [[60, 70], [180, 110]]) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + i * 14 - 28, y - (i % 2) * 8, 17, 0, TAU); g.fill(); }
    g.fillStyle = '#5ac860';
    g.beginPath(); g.ellipse(60, 270, 140, 62, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(230, 280, 130, 70, 0, 0, TAU); g.fill();
  });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(92, 66), new THREE.MeshBasicMaterial({ map: view }));
  pane.position.set(-46, 62, -228);
  group.add(pane);
  const white = paintPair('#fff8ee', 0.6), wood = paintPair('#a8703e', 0.6);
  for (const [x, y, w, h] of [[-46, 96, 100, 5], [-46, 28, 106, 6], [-95, 62, 5, 72], [3, 62, 5, 72], [-46, 62, 3, 66], [-46, 62, 92, 3]]) mesh(new THREE.BoxGeometry(w, h, 3), white, { parent: group, pos: [x, y, -226], cast: false });
  const chest = new THREE.Group();
  chest.position.set(128, 0, -168);
  chest.rotation.y = -0.6;
  group.add(chest);
  mesh(new RoundedBoxGeometry(70, 62, 30, 3, 2), wood, { parent: chest, pos: [0, 33, 0], cast: false });
  for (let i = 0; i < 3; i++) {
    mesh(new RoundedBoxGeometry(62, 16, 3, 2, 1), paintPair('#b8804c', 0.55), { parent: chest, pos: [0, 14 + i * 19, 15.5], cast: false });
    mesh(new THREE.SphereGeometry(2.2, 14, 10), paintPair('#ffc531', 0.25, 0.8), { parent: chest, pos: [0, 14 + i * 19, 18], cast: false });
  }
  const lamp = new THREE.Group();
  lamp.position.set(62, 64, 0);
  chest.add(lamp);
  mesh(new THREE.CylinderGeometry(1.4, 1.4, 26, 12), white, { parent: chest, pos: [20, 75, 0], cast: false });
  mesh(new THREE.CylinderGeometry(9, 16, 18, 24, 1, true), mat('#ffb45a', { glow: [0.8, 1], side: THREE.DoubleSide }), { parent: chest, pos: [20, 92, 0], cast: false });

  const toys = ['#e8404f', '#2f7ae0', '#ffc531', '#3fbf63', '#8d5bff', '#ff8a2a'];
  const letter = (ch, color) => new THREE.MeshStandardMaterial({
    roughness: 0.55,
    map: canvasTexture(256, 256, (g) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#fff6e4';
      g.fillRect(22, 22, 212, 212);
      g.fillStyle = color;
      g.font = '800 160px Figtree, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(ch, 128, 140);
    }),
  });
  const cubes = [...'DOMINOPARC'].map((ch, i) => letter(ch, toys[i % toys.length]));
  const cube = new RoundedBoxGeometry(1, 1, 1, 3, 0.08);
  const block = (parent, i, x, y, z, s, ry) => {
    const m = new THREE.Mesh(cube, cubes[i % cubes.length]);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    m.rotation.y = ry;
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
  };
  for (const p of ring(46, 92, 200, r)) block(group, Math.floor(r() * 10), p.x, 4, p.z, 8, p.ry);

  const crayon = (parent, x, z, ry, color, s) => {
    const g = new THREE.Group();
    g.position.set(x, 0.36 * s, z);
    g.rotation.set(0, ry, 0);
    g.scale.setScalar(s);
    parent.add(g);
    mesh(new THREE.CylinderGeometry(0.34, 0.34, 4.2, 16).rotateZ(Math.PI / 2), paintPair(color, 0.45), { parent: g });
    mesh(new THREE.CylinderGeometry(0.355, 0.355, 2.3, 16).rotateZ(Math.PI / 2), paintPair('#f2e9d8', 0.8), { parent: g });
    mesh(new THREE.ConeGeometry(0.34, 0.9, 16).rotateZ(-Math.PI / 2), paintPair(color, 0.45), { parent: g, pos: [2.55, 0, 0] });
  };
  const fur = paintPair('#a8703c', 1, 0), muzzle = paintPair('#e8c498', 1, 0), black = paintPair('#201410', 0.35);
  const bear = (parent, x, z, ry, s) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    g.scale.setScalar(s);
    parent.add(g);
    const ball = (radius, pair, pos, scale = [1, 1, 1]) => mesh(new THREE.SphereGeometry(radius, 20, 14), pair, { parent: g, pos, scale });
    ball(1.3, fur, [0, 1.4, 0], [1, 1.12, 0.9]);
    ball(0.8, muzzle, [0, 1.3, 0.72], [1, 1.1, 0.6]);
    ball(0.95, fur, [0, 3.35, 0.1]);
    ball(0.45, muzzle, [0, 3.1, 0.9], [1, 0.8, 0.8]);
    ball(0.15, black, [0, 3.25, 1.3]);
    for (const side of [-1, 1]) {
      ball(0.38, fur, [side * 0.7, 4.15, 0]);
      ball(0.2, muzzle, [side * 0.7, 4.15, 0.27], [1, 1, 0.4]);
      ball(0.11, black, [side * 0.35, 3.55, 0.92]);
      ball(0.5, fur, [side * 1.3, 2.05, 0.35], [0.8, 1.35, 0.8]);
      ball(0.62, fur, [side * 0.85, 0.5, 0.85], [0.85, 0.75, 1.45]);
      ball(0.36, muzzle, [side * 0.85, 0.52, 1.72], [1, 1, 0.3]);
    }
  };
  const books = (parent, x, z, ry) => {
    let y = 0;
    for (let i = 0; i < 4; i++) {
      const h = 0.45 + r() * 0.3, w = 3.4 - i * 0.3;
      mesh(new THREE.BoxGeometry(w, h, 2.4), paintPair(toys[(i * 2 + Math.floor(r() * 6)) % 6], 0.6), { parent, pos: [x, y + h / 2, z], rot: [0, ry + (r() - 0.5) * 0.5, 0] });
      mesh(new THREE.BoxGeometry(w - 0.12, h - 0.16, 2.42), paintPair('#fbf3e2', 0.9), { parent, pos: [x, y + h / 2, z], rot: [0, ry, 0] });
      y += h;
    }
  };

  // Petit train de bois qui tourne autour du plateau.
  const train = new THREE.Group();
  const wagons = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    const color = paintPair(toys[i], 0.45);
    if (i === 0) {
      mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 18).rotateX(Math.PI / 2), color, { parent: g, pos: [0, 1.05, 0.3] });
      mesh(new THREE.BoxGeometry(1.2, 1.3, 0.8), color, { parent: g, pos: [0, 1.25, -0.8] });
      mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.7, 12), paintPair('#2a2a34', 0.4, 0.5), { parent: g, pos: [0, 1.85, 0.75] });
    } else {
      mesh(new RoundedBoxGeometry(1.2, 0.8, 1.9, 2, 0.15), color, { parent: g, pos: [0, 0.95, 0] });
      block(g, i * 3, 0, 1.75, 0, 0.8, 0.3);
    }
    mesh(new THREE.BoxGeometry(1.1, 0.25, 2), paintPair('#c89860', 0.7), { parent: g, pos: [0, 0.45, 0] });
    for (const x of [-0.62, 0.62]) for (const z of [-0.65, 0.65]) mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 16).rotateZ(Math.PI / 2), paintPair('#3a2a20', 0.6), { parent: g, pos: [x, 0.36, z] });
    train.add(g);
    return g;
  });
  let loop = { cx: 0, cz: 0, rx: 14, rz: 14 }, along = 0;
  const railPair = paintPair('#8a5c34', 0.7);

  return {
    group,
    background: '#d8d0cc',
    fog: ['#e8d8c8', 300, 800],
    look: null,
    hemi: ['#fff2e0', '#8a6a50', 1.05], sun: ['#ffe6c0', 1.8], env: 0.45,
    carpet: new THREE.MeshStandardMaterial({ map: speckled('#2f7a52', ['#3a8a60', '#286a46', '#44946a'], 16000, 2, [8, 8]), roughness: 1 }),
    edges: [new THREE.MeshStandardMaterial({ color: '#e8404f', roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: '#ffc531', roughness: 0.5 })],
    near(parent, box, open, size) {
      const gap = 2.2;
      around(box, open, gap + 0.4, 6, r, 1.2).forEach((p, i) => {
        const kind = (i + Math.floor(r() * 2)) % 4;
        if (kind === 0) crayon(parent, p.x, p.z, r() * TAU, toys[i % 6], 1 + r() * 0.4);
        else if (kind === 1) {
          block(parent, i, p.x, 0.8, p.z, 1.6, r() * 3);
          block(parent, i + 4, p.x + 0.2, 2.3, p.z, 1.4, r() * 3);
        } else if (kind === 2) books(parent, p.x, p.z, r() * 3);
        else {
          const balloon = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), ball);
          balloon.position.set(p.x, 1, p.z);
          balloon.rotation.set(r(), r() * 6, r());
          balloon.castShadow = true;
          parent.add(balloon);
        }
      });
      for (const [x, a] of [[box.x0 - gap - 6, 0.6], [box.x1 + gap + 6, -0.6]]) bear(parent, x, box.z0 - gap - 3, a, 1.3);
      loop = { cx: (box.x0 + box.x1) / 2, cz: (box.z0 + box.z1) / 2, rx: (box.x1 - box.x0) / 2 * 1.42 + 9, rz: (box.z1 - box.z0) / 2 * 1.42 + 9 };
      for (const d of [-0.55, 0.55]) {
        const path = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => new THREE.Vector3(Math.cos((i / 48) * TAU) * (loop.rx + d), 0, Math.sin((i / 48) * TAU) * (loop.rz + d))), true);
        mesh(new THREE.TubeGeometry(path, 160, 0.08, 5, true), railPair, { parent, pos: [loop.cx, 0.08, loop.cz], cast: false });
      }
      parent.add(train);
    },
    update(dt) {
      along += (dt * 4) / Math.max(8, (loop.rx + loop.rz) / 2);
      wagons.forEach((w, i) => {
        const a = along - (i * 2.5) / Math.max(8, (loop.rx + loop.rz) / 2);
        w.position.set(loop.cx + Math.cos(a) * loop.rx, 0, loop.cz + Math.sin(a) * loop.rz);
        w.rotation.y = Math.atan2(-Math.sin(a) * loop.rx, Math.cos(a) * loop.rz);
      });
    },
  };
}
// Matière des gros ballons rayés, créée à la première construction.
let ball = null;
const stripesBall = () => canvasTexture(256, 128, (g, w, h) => {
  ['#e8404f', '#fff6e4', '#2f7ae0', '#fff6e4', '#ffc531', '#fff6e4'].forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect((i * w) / 6, 0, w / 6 + 1, h);
  });
});

const BUILD = { jardin, plage, banquise, espace, chambre };

// Construit un décor avec son ciel et son image d'ambiance.
export function buildDecor(id, renderer) {
  if (!ball) ball = new THREE.MeshStandardMaterial({ map: stripesBall(), roughness: 0.3 });
  const first = glowMaterials.length;
  const decor = BUILD[id]();
  if (decor.look) {
    const sky = makeSky(decor.look);
    decor.group.add(sky.mesh);
    decor.skyTime = sky.uniforms.time;
    decor.environment = environmentOf(renderer, decor.look);
  }
  const near = decor.near;
  // Les lumières de l'arène ne suivent pas l'heure du parc.
  decor.glows = glowMaterials.splice(first);
  decor.near = (...args) => {
    const from = glowMaterials.length;
    near(...args);
    decor.glows.push(...glowMaterials.splice(from));
    for (const m of decor.glows) m.emissiveIntensity = m.userData.glow[1] * 0.75;
  };
  return decor;
}
