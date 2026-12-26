// La Terre des Dinosaures : porte monumentale, jungle, troupeaux, rivière, tyrannosaure et volcan.
import { THREE, mat, mesh, mergeGeometries, rocky, noise3, rng, canvasTexture } from '../core.js';
import { geometry, painted, moving } from '../creatures.js';
import { Particles } from '../effects.js';
import { leafy, plantTrees, palm, plantPalms, leafPair, fern, boulder, strata, fallTexture, puffTexture } from './props.js';
import { grassTexture } from '../nature.js';
import { dinos } from './tracks.js';

const UP = new THREE.Vector3(0, 1, 0);

// ---------- Les dinosaures ----------
const skin = (model, part, look) => painted(geometry(model, part), look);
const flesh = (extra = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide, ...extra });
const plain = (color, rough = 0.6) => new THREE.MeshStandardMaterial({ color, roughness: rough });

function assemble(parts) {
  const g = new THREE.Group();
  for (const [geo, material] of parts) {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

function species() {
  const eye = plain('#1a1206', 0.2), ivory = plain('#e9dfc0', 0.45);
  const hide = flesh();
  const neck = moving(hide, 'neck', { amp: 0.11, speed: 0.55, from: 0.75 });
  const neckEye = moving(eye, 'neck', { amp: 0.11, speed: 0.55, from: 0.75 });
  const parts = {
    brachio: [[skin('brachio', 'skin', { back: '#5f6a58', belly: '#b7ab88', spots: '#474f41', level: 1.35, soft: 0.45, freq: 2.2 }), neck], [geometry('brachio', 'dark'), neckEye]],
    trike: [
      [skin('trike', 'skin', { back: '#6e6046', belly: '#b9a47c', spots: '#4f4330', level: 0.9, freq: 3.5 }), hide],
      [skin('trike', 'accent', { back: '#9a4a28', belly: '#c48a50', spots: '#5e2a18', level: 1.3, freq: 4 }), hide],
      [geometry('trike', 'white'), ivory], [geometry('trike', 'dark'), eye],
    ],
    stego: [
      [skin('stego', 'skin', { back: '#52662f', belly: '#b6a86c', spots: '#37471f', level: 0.95, freq: 3 }), hide],
      [skin('stego', 'accent', { back: '#c9702c', belly: '#8c3a20', level: 1.5, soft: 0.5 }), hide],
      [geometry('stego', 'white'), ivory], [geometry('stego', 'dark'), eye],
    ],
    ptero: [
      [skin('ptero', 'skin', { back: '#6d4a3a', belly: '#c4a888', level: 0 }), flesh()],
      [skin('ptero', 'wing', { back: '#8c5238', belly: '#b57a54', spots: '#5c3324', level: -0.05, freq: 3 }), moving(flesh(), 'flap', { amp: 0.3, speed: 3.2, from: 0.15 })],
      [geometry('ptero', 'dark'), eye],
    ],
  };
  return (name, size) => {
    const g = assemble(parts[name]);
    g.scale.setScalar(size);
    return g;
  };
}

// Tyrannosaure : la mâchoire s'ouvre quand il rugit.
function tyrannosaur(size) {
  const look = { back: '#4f4028', belly: '#b39a6c', spots: '#2f2416', level: 1.6, soft: 0.5, freq: 3.2 };
  const hide = flesh();
  const g = assemble([
    [skin('trex', 'skin', look), hide],
    [geometry('trex', 'white'), plain('#f1e8cc', 0.35)],
    [geometry('trex', 'mouth'), plain('#7a2620', 0.5)],
    [geometry('trex', 'dark'), new THREE.MeshStandardMaterial({ color: '#ffb31a', emissive: '#7a4a00', roughness: 0.2 })],
  ]);
  const pivot = new THREE.Vector3(0, 2.14, 1.0);
  const jaw = new THREE.Group();
  jaw.position.copy(pivot);
  const lower = assemble([[skin('trex', 'jaw', { ...look, level: 2.15 }), hide], [geometry('trex', 'jawteeth'), plain('#f1e8cc', 0.35)]]);
  lower.position.copy(pivot).negate();
  jaw.add(lower);
  g.add(jaw);
  g.scale.setScalar(size);
  return { g, jaw };
}

export default {
  id: 'dinos',
  name: 'La Terre des Dinosaures',
  about: 'Brachiosaures, tyrannosaure, ptérodactyles, jungle et volcan en éruption.',
  track: dinos,
  theme: {
    seed: 41, rail: '#ffb13d', spine: '#2f7d4a', realRail: '#b9762a', realSpine: '#2c4a2a', accent: '#8a5a22',
    arch: 'os', train: 'triceratops', trail: 'poussiere', beads: ['#ffb03a', '#ffd84d', '#ff7a2a'],
    cars: ['#ffb13d', '#2f7d4a', '#d8542f', '#ffb13d', '#2f7d4a'], real: { paint: '#8a6a22', accent: '#2c4a2a' },
  },
  look: {
    top: '#3a7fc4', hor: '#d8e2c8', bot: '#8a9a70', sun: '#ffe2a8', dir: [0.5, 0.55, -0.35], sunI: 3.2,
    hs: '#d4e4ff', hg: '#6a6a38', hi: 1.05, fog: '#c4d4b8', near: 90, far: 520, env: 0.55, exposure: 0.98, bloom: 0.4, clouds: 0.7,
  },
  zones: [
    { mark: 'gate', name: 'La grande porte' }, { mark: 'jungle', name: 'La jungle' }, { mark: 'brachio', name: 'La vallée des géants' },
    { mark: 'river', name: 'La rivière aux cascades' }, { mark: 'trex', name: 'Le territoire du tyrannosaure' },
    { mark: 'ptero', name: 'Le vol des ptérodactyles' }, { mark: 'drop', name: 'Le plongeon' }, { mark: 'volcano', name: 'La colère du volcan' },
  ],
  ambience: { birds: true, jungle: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const end = w.track.length;
    const M = (n, plus = 0) => w.mark(n, plus);
    const make = species();

    // ---------- Rivière : elle serpente sous la voie ----------
    const riverFrom = M('river', -70), riverTo = M('trex', -10);
    let level = Infinity;
    for (let s = riverFrom; s < riverTo; s += 4) level = Math.min(level, w.at(s).p.y);
    level -= 7;
    const course = [];
    for (let s = riverFrom; s <= riverTo; s += 9) course.push(w.beside(s, Math.sin((s - riverFrom) / 34) * 17 - 4, 0).setY(level));
    const riverDistance = (x, z) => {
      let best = 1e9;
      for (let i = 0; i < course.length - 1; i++) {
        const a = course[i], b = course[i + 1];
        const dx = b.x - a.x, dz = b.z - a.z;
        const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
      }
      return best;
    };

    // ---------- Volcan ----------
    const volcanoAt = w.away(M('volcano', 170), -170, 0, 190);

    const ground = w.terrain({
      cell: 6.5, margin: 150, clearance: 4, flat: 6, slope: 0.7,
      height: (x, z) => {
        let h = w.contour(x, z, 8, 0, 40) + (noise3(x * 0.018, 0, z * 0.018) - 0.45) * 17 + (noise3(x * 0.07, 2, z * 0.07) - 0.5) * 4;
        const d = riverDistance(x, z);
        if (d < 30) h = THREE.MathUtils.lerp(level - 2.4, h, THREE.MathUtils.smoothstep(d, 8, 30));
        return h;
      },
      color: (c, x, y, z, ny) => {
        const n = noise3(x * 0.05, 4, z * 0.05), m = noise3(x * 0.012, 8, z * 0.012);
        c.set('#4d6e22').lerp(new THREE.Color('#93a03c'), THREE.MathUtils.smoothstep(n, 0.4, 0.75));
        c.lerp(new THREE.Color('#8a6a40'), THREE.MathUtils.smoothstep(m, 0.58, 0.72));
        if (ny < 0.82) c.lerp(new THREE.Color('#77685a'), Math.min(1, (0.82 - ny) * 4));
        const d = riverDistance(x, z);
        if (d < 15) c.lerp(new THREE.Color('#a8906a'), THREE.MathUtils.smoothstep(15 - d, 0, 6));
        const ash = Math.hypot(x - volcanoAt.x, z - volcanoAt.z);
        c.lerp(new THREE.Color('#2e2824'), THREE.MathUtils.smoothstep(340 - ash, 0, 150));
      },
    });

    // Eau de la rivière : un ruban qui suit son lit.
    const water = fallTexture();
    water.wrapS = water.wrapT = THREE.RepeatWrapping;
    const flow = new THREE.MeshStandardMaterial({ color: '#2f8a8a', roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.86, emissive: '#bfe8e0', emissiveMap: water, emissiveIntensity: 0.35 });
    {
      const pos = [], uv = [], idx = [];
      course.forEach((p, i) => {
        const a = course[Math.max(0, i - 1)], b = course[Math.min(course.length - 1, i + 1)];
        const side = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(11.5);
        pos.push(p.x - side.x, level - 0.5, p.z - side.z, p.x + side.x, level - 0.5, p.z + side.z);
        uv.push(0, i * 0.5, 1, i * 0.5);
        if (i < course.length - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      w.add(new THREE.Mesh(g, flow)).material.side = THREE.DoubleSide;
    }
    w.animate((dt, time) => (water.offset.y = -time * 0.35));

    // Falaise et cascade à la source de la rivière.
    const cliffMat = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 });
    const cliffGeo = strata(boulder(17, 4).clone(), ['#7a6a58', '#938069', '#655749'], 3.5);
    const fallMat = new THREE.MeshBasicMaterial({ map: water, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, color: '#e8fbff' });
    const spray = [];
    for (const [s, side] of [[M('river', 20), 30], [M('river', 120), -34], [riverTo - 10, 28]]) {
      const p = w.away(s, side, 0, 24);
      p.y = ground(p.x, p.z);
      w.scatter(cliffGeo, cliffMat, [{ x: p.x, y: p.y + 4, z: p.z, sx: 13, sy: 19, sz: 11, ry: rr(0, 6) }, { x: p.x + 9, y: p.y, z: p.z - 7, sx: 8, sy: 12, sz: 8, ry: rr(0, 6) }], { cast: false });
      const near = w.at(s).p;
      const face = Math.atan2(near.x - p.x, near.z - p.z);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 22, 1, 6), fallMat);
      sheet.position.set(p.x + Math.sin(face) * 11.2, p.y + 9, p.z + Math.cos(face) * 11.2);
      sheet.rotation.y = face;
      w.add(sheet);
      spray.push({ x: sheet.position.x, y: p.y - 1, z: sheet.position.z, s: 15 }, { x: sheet.position.x + 2, y: p.y, z: sheet.position.z + 2, s: 10 });
    }
    w.billboards(spray, { shade: '#cfe8e8', opacity: 0.7 });

    // ---------- La grande porte ----------
    const timber = mat('#7a5030', { realColor: '#5c3c24', rough: 0.95 });
    const stone = mat('#8d8478', { realColor: '#736b60', rough: 1 });
    const gateS = M('gate', 30);
    const gate = new THREE.Group();
    const gp = w.at(gateS).p;
    gate.position.set(gp.x, ground(gp.x, gp.z), gp.z);
    gate.rotation.y = w.heading(gateS);
    const hy = gp.y - gate.position.y;
    for (const side of [-1, 1]) {
      mesh(new THREE.BoxGeometry(5.5, hy + 13, 5.5), stone, { parent: gate, pos: [side * 8, (hy + 13) / 2, 0] });
      for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.75, 0.95, hy + 17, 9), timber, { parent: gate, pos: [side * (6 + k * 1.9), (hy + 17) / 2, 2.9] });
      mesh(new THREE.ConeGeometry(1.2, 1.4, 10), mat('#4a3a2c'), { parent: gate, pos: [side * 8, hy + 13.7, 0] });
    }
    for (const y of [9.6, 12.4]) mesh(new THREE.CylinderGeometry(0.85, 0.85, 23, 10), timber, { parent: gate, pos: [0, hy + y, 1.8], rot: [0, 0, Math.PI / 2] });
    const banner = canvasTexture(1024, 192, (g, W, H) => {
      g.fillStyle = '#3a2413';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#e0a84a';
      g.lineWidth = 10;
      g.strokeRect(12, 12, W - 24, H - 24);
      g.fillStyle = '#ffd98a';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 82px "Figtree", system-ui';
      g.fillText('TERRE DES DINOSAURES', W / 2, H / 2 + 5, W - 70);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.8), new THREE.MeshStandardMaterial({ map: banner, emissive: '#ffffff', emissiveMap: banner, emissiveIntensity: 0.25 }));
    sign.position.set(0, hy + 11, -1.2);
    sign.rotation.y = Math.PI;
    gate.add(sign);
    w.add(gate);
    w.scene.updateMatrixWorld(true);
    const fire = [];
    for (const side of [-1, 1]) {
      const p = new THREE.Vector3(side * 8, hy + 15, 0).applyMatrix4(gate.matrixWorld);
      for (let k = 0; k < 4; k++) fire.push({ x: p.x, y: p.y + k * 0.55, z: p.z, w: 2.6 - k * 0.5, h: 3 - k * 0.45, c: ['#fff1a0', '#ffb52e', '#ff7a1a', '#ff4a10'][k] });
    }
    const flames = w.billboards(fire, { shade: '#ff5a10', opacity: 0.85, additive: true, fog: false });
    w.animate((dt, time) => (flames.material.uniforms.opacity.value = 0.72 + Math.sin(time * 17) * 0.1 + Math.sin(time * 7.3) * 0.1));
    // Palissade de part et d'autre.
    const posts = [];
    for (let i = 1; i <= 26; i++) {
      for (const side of [-1, 1]) {
        const p = new THREE.Vector3(side * (10 + i * 1.7), 0, 0).applyMatrix4(gate.matrixWorld);
        if (w.clear(p.x, ground(p.x, p.z) + 4, p.z, 6)) posts.push({ x: p.x, y: ground(p.x, p.z) - 0.5, z: p.z, s: rr(0.85, 1.15) });
      }
    }
    w.scatter(mergeGeometries([new THREE.CylinderGeometry(0.62, 0.75, 9, 8).translate(0, 4.5, 0), new THREE.ConeGeometry(0.62, 1.4, 8).translate(0, 9.7, 0)]), timber, posts);

    // ---------- Emplacements des animaux ----------
    // Chaque animal garde une clairière et une percée vers la voie.
    const clearings = [];
    const spotFor = (s, side, gap, wide) => {
      const p = w.away(s, side, 0, gap);
      const near = w.at(s).p;
      clearings.push({ a: p, b: w.at(Math.max(0, s - 22)).p.clone(), r: wide }, { a: p, b: near.clone(), r: wide });
      return { p, yaw: Math.atan2(near.x - p.x, near.z - p.z), s };
    };
    const inClearing = (x, z) => clearings.some(({ a, b, r }) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < r;
    });
    const herds = [];
    const herd = (name, size, s, side, turn = 0, gap = 12, drift = 0.05, range = 4) => herds.push({ name, size, turn, drift, range, ...spotFor(s, side, gap, name === 'brachio' ? 12 : 6.5) });
    herd('brachio', 5.2, M('brachio', 60), 21, -0.55, 18);
    herd('brachio', 4.4, M('brachio', 130), -19, 0.7, 16);
    herd('brachio', 5.6, M('brachio', 220), 24, 0.4, 19);
    herd('brachio', 3.2, M('brachio', 245), 33, -0.8, 15);
    herd('brachio', 4.8, M('brachio', 330), -26, -0.3, 18);
    herd('brachio', 5, M('brachio', 390), 34, 1.2, 19);
    herd('brachio', 4.2, M('jungle', 90), -28, 0.6, 17);
    for (const [s, side] of [[20, -13], [34, -21], [52, -15], [180, 15], [196, 25], [280, 13], [296, 21]]) herd('trike', rr(2, 2.8), M('brachio', s), side, rr(-1.6, 1.6), 9, rr(0.1, 0.2), 3);
    for (const [s, side] of [[20, 11], [70, -13], [110, 15], [130, -10]]) herd('stego', rr(2.1, 2.7), M('jungle', s), side, rr(-1.8, 1.8), 8, rr(0.08, 0.15), 3);
    for (const [s, side] of [[60, 14], [120, -15], [150, 13]]) herd('trike', rr(1.9, 2.5), M('river', s), side, rr(-1, 1), 9);
    for (const [s, side] of [[30, -14], [90, 16], [260, -12]]) herd('stego', rr(2.3, 2.9), M('volcano', s), side, rr(-2, 2), 9);
    const lairs = [[M('trex', 55), 10, 3.4, 8.5], [M('trex', 150), -11, 2.8, 9], [M('volcano', 190), 12, 2.6, 9]].map(([s, side, size, gap]) => ({ size, ...spotFor(s, side, gap, 10) }));
    const nestAt = spotFor(M('brachio', 30), -9, 7, 4).p;

    // ---------- Végétation ----------
    const cliffGreens = ['#3f7a2e', '#57923a', '#6fa340', '#498628', '#82aa3c'];
    const place = (count, options, scale, colors = null, open = true) => w.along(count, options)
      .filter((p) => riverDistance(p.x, p.z) > 13 && Math.hypot(p.x - volcanoAt.x, p.z - volcanoAt.z) > 175 && (!open || !inClearing(p.x, p.z)))
      .map((p) => ({ x: p.x, y: p.y - 0.2, z: p.z, ry: rr(0, 6.3), s: rr(...scale), c: colors ? w.pick(colors) : null }));
    const palmTree = palm();
    plantPalms(w, palmTree, [...place(520, { near: 9, far: 75, gap: 9 }, [0.8, 1.8]), ...place(300, { from: M('jungle', -30), to: M('brachio'), near: 6.5, far: 26, gap: 7 }, [0.9, 1.5])]);
    for (const tree of [leafy(3), leafy(9)]) {
      plantTrees(w, tree, [...place(270, { near: 14, far: 110, gap: 13 }, [1.1, 2.6], cliffGreens), ...place(110, { from: M('jungle', -20), to: M('brachio'), near: 8, far: 34, gap: 9 }, [1, 2], cliffGreens)]);
    }
    const fronds = leafPair('frond');
    w.scatter(fern(), fronds, place(1500, { near: 3.6, far: 34, gap: 3 }, [0.6, 1.7], null, false), { cast: false, sector: 120 });
    const blade = new THREE.PlaneGeometry(1.5, 1.1).translate(0, 0.5, 0);
    const paintWhite = (g) => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    const tuft = mergeGeometries([blade, blade.clone().rotateY(Math.PI / 3), blade.clone().rotateY(-Math.PI / 3)]);
    paintWhite(tuft);
    const grass = mat('#ffffff', { vertexColors: true, map: grassTexture(), realColor: '#ffffff', side: THREE.DoubleSide, rough: 0.95 });
    for (const p of [grass.toon, grass.real]) p.alphaTest = 0.4;
    w.scatter(tuft, grass, place(4200, { near: 3.2, far: 32, gap: 2.6 }, [0.6, 1.7], ['#7fa83a', '#9aba44', '#5f9432', '#b0ae52'], false), { cast: false, sector: 110 });
    const rockGeo = strata(boulder(4, 2).clone(), ['#776a5c', '#857766'], 2);
    w.scatter(rockGeo, cliffMat, w.along(300, { near: 8, far: 80, gap: 7, up: [-0.3, 0.2] }).map((p) => ({ x: p.x, y: p.y, z: p.z, ry: rr(0, 6), s: 0.6 + Math.pow(w.random(), 3) * 5 })), { cast: false });
    // Montagnes à l'horizon.
    const peaks = w.along(46, { near: 190, far: 330, gap: 180 }).map((p) => ({ x: p.x, y: p.y - 6, z: p.z, sx: rr(35, 70), sy: rr(30, 75), sz: rr(35, 70), ry: rr(0, 6) }));
    w.scatter(strata(rocky(new THREE.ConeGeometry(1, 1.5, 14, 6).translate(0, 0.6, 0), 0.5, 2.6, 4), ['#5b6a48', '#6d7758', '#7d7566'], 2.6), cliffMat, peaks, { cast: false, receive: false });

    // ---------- Les troupeaux ----------
    const walkers = [];
    const settle = (g, x, z, yaw, drift = 0, range = 0, sink = 0) => {
      g.position.set(x, ground(x, z) - sink, z);
      g.rotation.y = yaw;
      w.add(g);
      walkers.push({ g, x, z, yaw, drift, range, sink, ph: rr(0, 6) });
    };
    const KINDS = { brachio: 'Brachiosaure', trike: 'Tricératops', stego: 'Stégosaure' };
    for (const h of herds) {
      const g = make(h.name, h.size);
      g.userData.sight = KINDS[h.name];
      settle(g, h.p.x, h.p.z, h.yaw + h.turn, h.drift, h.range, 0.15);
    }
    w.animate((dt, time) => {
      for (const c of walkers) {
        if (!c.range) continue;
        const k = Math.sin(time * c.drift + c.ph) * c.range;
        const x = c.x + Math.sin(c.yaw) * k, z = c.z + Math.cos(c.yaw) * k;
        c.g.position.set(x, ground(x, z) - c.sink + Math.abs(Math.sin(time * 1.6 + c.ph)) * 0.06, z);
      }
    });

    // Nid et œufs, au bord de la voie.
    const nest = nestAt.clone();
    nest.y = ground(nest.x, nest.z);
    mesh(new THREE.TorusGeometry(1.9, 0.55, 8, 24).rotateX(Math.PI / 2), timber, { parent: w.scene, pos: [nest.x, nest.y + 0.3, nest.z] });
    for (const [dx, dz] of [[0, 0], [0.8, 0.5], [-0.7, 0.6], [0.3, -0.8], [-0.6, -0.5]]) mesh(new THREE.SphereGeometry(0.5, 16, 12).scale(0.85, 1.2, 0.85), mat('#efe3c4', { rough: 0.5 }), { parent: w.scene, pos: [nest.x + dx, nest.y + 0.75, nest.z + dz], rot: [dz * 0.3, 0, dx * 0.3] });

    // ---------- Les tyrannosaures ----------
    const rexes = [];
    for (const { p, size, s, yaw } of lairs) {
      const r = tyrannosaur(size);
      r.g.position.set(p.x, ground(p.x, p.z) - 0.25, p.z);
      r.g.rotation.y = yaw;
      w.add(r.g);
      r.g.userData.sight = 'Tyrannosaure';
      rexes.push({ ...r, size, roar: 0, done: false, s });
    }
    w.animate((dt, time, world) => {
      const train = world.at(world.s - 4, world.tmp2).p;
      for (const r of rexes) {
        const p = r.g.position;
        const d = Math.hypot(train.x - p.x, train.z - p.z);
        const want = Math.atan2(train.x - p.x, train.z - p.z);
        if (d < 70) {
          const diff = ((want - r.g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          r.g.rotation.y += diff * Math.min(1, dt * 2.6);
        }
        if (d < 30 && !r.done) {
          r.done = true;
          r.roar = 2.4;
          if (world.audible) world.onRoar?.();
        }
        if (d > 90) r.done = false;
        r.roar = Math.max(0, r.roar - dt);
        const open = r.roar > 0 ? Math.min(1, r.roar * 2, (2.4 - r.roar) * 3) * 0.62 : 0.05 + Math.sin(time * 1.3 + r.s) * 0.04;
        r.jaw.rotation.x = open;
        r.g.rotation.x = -open * 0.12;
        p.y = ground(p.x, p.z) - 0.25 + Math.sin(time * 1.9 + r.s) * 0.05 + (r.roar > 0 ? Math.sin(time * 40) * 0.035 : 0);
      }
    });

    // ---------- Les ptérodactyles ----------
    const fliers = [];
    const flier = (center, radius, height, size, speed) => {
      const g = make('ptero', size);
      g.userData.sight = 'Ptérodactyle';
      w.add(g);
      fliers.push({ g, center, radius, height, speed, ph: rr(0, 6.3) });
    };
    for (let i = 0; i < 16; i++) {
      const s = M('ptero', -30) + i * 20 + rr(-8, 8);
      const c = w.at(s).p.clone();
      flier(c, rr(11, 24), rr(3, 11), rr(1.1, 2.1), rr(0.25, 0.55) * (i % 2 ? 1 : -1));
    }
    for (let i = 0; i < 9; i++) flier(volcanoAt.clone().setY(70), rr(50, 120), rr(10, 45), rr(2, 3.2), rr(0.08, 0.16));
    for (let i = 0; i < 6; i++) flier(w.at(M('brachio', i * 70)).p.clone(), rr(30, 50), rr(18, 30), rr(1.4, 2), rr(0.1, 0.2));
    w.animate((dt, time) => {
      for (const f of fliers) {
        const a = time * f.speed + f.ph;
        f.g.position.set(f.center.x + Math.cos(a) * f.radius, f.center.y + f.height + Math.sin(time * 0.9 + f.ph) * 1.8, f.center.z + Math.sin(a) * f.radius);
        f.g.rotation.set(Math.sin(time * 0.9 + f.ph) * 0.12, Math.atan2(-Math.sin(a) * f.speed, Math.cos(a) * f.speed), -Math.sign(f.speed) * 0.28);
      }
    });

    // ---------- Le volcan ----------
    const base = ground(volcanoAt.x, volcanoAt.z) - 8;
    const H = 118;
    const profile = [[150, 0], [122, 14], [92, 38], [66, 64], [45, 90], [30, 110], [24, H], [18, H - 6], [6, H - 14], [0, H - 15]].map(([x, y]) => new THREE.Vector2(x, y));
    const cone = new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(60), 96);
    const cp = cone.attributes.position;
    const colors = new Float32Array(cp.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < cp.count; i++) {
      let x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
      const a = Math.atan2(z, x);
      const gully = noise3(Math.cos(a) * 9, y * 0.035, Math.sin(a) * 9);
      const bump = 1 + (noise3(x * 0.07, y * 0.07, z * 0.07) - 0.5) * 0.22 + (gully - 0.5) * 0.2 * Math.min(1, (H - y) / 30);
      cp.setXYZ(i, x * bump, y + (noise3(x * 0.05, 1, z * 0.05) - 0.5) * 7 * (y > 20 ? 1 : 0), z * bump);
      c.set('#3b322c').lerp(new THREE.Color('#54453a'), noise3(x * 0.04, y * 0.09, z * 0.04));
      c.lerp(new THREE.Color('#3f5a28'), THREE.MathUtils.smoothstep(42 - y, 0, 30) * noise3(x * 0.05, 7, z * 0.05) * 1.4);
      c.lerp(new THREE.Color('#1c1512'), THREE.MathUtils.smoothstep(y, H - 35, H));
      c.toArray(colors, i * 3);
    }
    cone.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    cone.deleteAttribute('uv');
    cone.computeVertexNormals();
    const volcano = mesh(cone, mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1, side: THREE.DoubleSide }), { parent: w.scene, pos: [volcanoAt.x, base, volcanoAt.z], cast: false });

    const lava = canvasTexture(128, 512, (g, W, Hh) => {
      g.fillStyle = '#c22a00';
      g.fillRect(0, 0, W, Hh);
      const r = rng(5);
      for (let i = 0; i < 380; i++) {
        const x = r() * W, y = r() * Hh, rad = 3 + r() * r() * 20, hot = r();
        g.fillStyle = hot < 0.5 ? '#ff6a00' : hot < 0.82 ? '#ffb000' : hot < 0.9 ? '#ffe86a' : '#4a0e00';
        for (const dy of [-Hh, 0, Hh]) {
          g.beginPath();
          g.ellipse(x, y + dy, rad * 0.7, rad * 1.7, 0, 0, 7);
          g.fill();
        }
      }
    });
    lava.wrapS = lava.wrapT = THREE.RepeatWrapping;
    const lavaMat = new THREE.MeshBasicMaterial({ map: lava, side: THREE.DoubleSide, color: '#ffffff' });
    const ray = new THREE.Raycaster();
    w.scene.updateMatrixWorld(true);
    const facing = Math.atan2(w.at(M('volcano', 80)).p.z - volcanoAt.z, w.at(M('volcano', 80)).p.x - volcanoAt.x);
    for (const [offset, width, reachDown] of [[0, 7, 0.95], [0.75, 4, 0.7], [-0.9, 5, 0.8], [2.4, 4, 0.6], [-2.5, 3.5, 0.55]]) {
      const pos = [], uv = [], idx = [];
      const N = 46;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const radius = 22 + t * reachDown * 120;
        const a = facing + offset + Math.sin(t * 7 + offset * 3) * 0.11 * t;
        for (const k of [-1, 1]) {
          const aa = a + (k * width * (0.5 + t * 0.9)) / 2 / radius;
          const x = volcanoAt.x + Math.cos(aa) * radius, z = volcanoAt.z + Math.sin(aa) * radius;
          ray.set(new THREE.Vector3(x, base + H + 60, z), new THREE.Vector3(0, -1, 0));
          const hit = ray.intersectObject(volcano)[0];
          pos.push(x, (hit ? hit.point.y : base) + 0.7, z);
          uv.push(k > 0 ? 1 : 0, t * 7);
        }
        if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      w.add(new THREE.Mesh(g, lavaMat));
    }
    const pool = new THREE.Mesh(new THREE.CircleGeometry(21, 40).rotateX(-Math.PI / 2), lavaMat);
    pool.position.set(volcanoAt.x, base + H - 7, volcanoAt.z);
    w.add(pool);
    w.animate((dt, time) => (lava.offset.y = -time * 0.09));
    w.billboards([{ x: volcanoAt.x, y: base + H + 8, z: volcanoAt.z, w: 95, h: 60 }], { color: '#ff8a2a', shade: '#ff4a00', opacity: 0.55, additive: true, fog: false });

    const smokeItems = Array.from({ length: 46 }, (_, i) => ({ x: 0, y: 0, z: 0, s: 30, k: i / 46, ox: rr(-9, 9), oz: rr(-9, 9) }));
    const smoke = w.billboards(smokeItems, { texture: puffTexture(21), color: '#8d8078', shade: '#3a302c', opacity: 0.75, fog: false });
    const offsets = smoke.geometry.attributes.offset, sizes = smoke.geometry.attributes.size;
    const sparks = new Particles(w.scene, { capacity: 2600, size: 2.6, additive: true, gravity: 16, drag: 0.15, floor: base });
    const v = new THREE.Vector3(), mouth = new THREE.Vector3(volcanoAt.x, base + H, volcanoAt.z);
    let burst = 0, next = 2;
    w.animate((dt, time, world) => {
      smokeItems.forEach((it, i) => {
        const t = (it.k + time * 0.022) % 1;
        offsets.setXYZ(i, mouth.x + it.ox * (1 + t * 3) + t * t * 85, mouth.y + 6 + t * 120, mouth.z + it.oz * (1 + t * 3) + t * t * 28);
        const s = (14 + t * 76) * Math.min(1, (1 - t) * 3);
        sizes.setXY(i, s, s * 0.8);
      });
      offsets.needsUpdate = sizes.needsUpdate = true;
      next -= dt;
      const near = world.s > M('volcano', -130);
      if (next <= 0) {
        next = near ? rr(2.2, 3.6) : rr(5, 9);
        burst = 0.9;
        if (near && world.audible) world.onEruption?.();
      }
      if (burst > 0) {
        burst -= dt;
        for (let i = 0; i < 9; i++) {
          v.set(Math.random() * 2 - 1, 0, Math.random() * 2 - 1).multiplyScalar(17);
          v.y = 22 + Math.random() * 30;
          sparks.emit(mouth, v, Math.random() < 0.35 ? '#ffe080' : Math.random() < 0.6 ? '#ff8a1a' : '#ff3a00', 2.4 + Math.random() * 2.4, 1.4);
        }
      }
      sparks.update(dt);
    });

    // Rochers en fusion et geysers de vapeur près de la voie.
    const embers = [];
    for (const p of w.along(70, { from: M('volcano'), to: end - 40, near: 7, far: 34, gap: 6 })) embers.push({ x: p.x, y: p.y, z: p.z, ry: rr(0, 6), s: rr(0.6, 2.4) });
    w.scatter(rocky(new THREE.IcosahedronGeometry(1, 2), 0.7, 2.2, 8), mat('#2a1a14', { glow: [0.55, 0.8], emissive: '#b83400', realColor: '#2a1a14', rough: 0.9 }), embers.filter((_, i) => i % 5 === 0).map((p) => ({ ...p, s: p.s * 0.6 })), { cast: false });
    w.scatter(rockGeo, mat('#2a2220', { realColor: '#241d1b', rough: 1 }), embers.filter((_, i) => i % 5 !== 0).map((p) => ({ ...p, s: p.s * 1.7 })), { cast: false });
    const ash = w.particles({ count: 500, box: 46, color: '#ffa04a', size: 0.14, fall: -0.7, sway: 0.9, opacity: 0.9, additive: true });
    const pollen = w.particles({ count: 260, box: 40, color: '#fff6c0', size: 0.09, fall: 0.08, sway: 1.1, opacity: 0.8 });

    // ---------- Le ciel s'embrase près du volcan ----------
    const u = w.sky.uniforms;
    const day = { top: new THREE.Color('#3a7fc4'), hor: new THREE.Color('#d8e2c8'), bot: new THREE.Color('#8a9a70'), fog: new THREE.Color('#c4d4b8') };
    const burn = { top: new THREE.Color('#2a1c2a'), hor: new THREE.Color('#d8602a'), bot: new THREE.Color('#3a1c14'), fog: new THREE.Color('#8a4830') };
    const night = new THREE.Color();
    let heat = 0;
    w.onCamera = (cam, dt) => {
      const d = Math.hypot(cam.x - volcanoAt.x, cam.z - volcanoAt.z);
      const target = THREE.MathUtils.smoothstep(430 - d, 0, 190);
      heat += (target - heat) * Math.min(1, dt * 1.2 || 1);
      const dusk = w.dusk;
      night.setRGB(1 - 0.75 * dusk, 1 - 0.72 * dusk, 1 - 0.5 * dusk);
      for (const key of ['top', 'hor', 'bot']) u[key].value.copy(day[key]).lerp(burn[key], heat);
      w.scene.fog.color.copy(day.fog).lerp(burn.fog, heat).multiply(night);
      w.sun.color.set('#ffe2a8').lerp(new THREE.Color('#ff8a4a'), heat);
      w.hemi.color.set('#d4e4ff').lerp(new THREE.Color('#ffb080'), heat);
      ash.visible = heat > 0.25;
      pollen.visible = heat < 0.5;
    };
  },
};
