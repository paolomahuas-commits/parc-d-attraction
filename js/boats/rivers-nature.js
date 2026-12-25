// Rivières sauvages : la jungle perdue, le bayou aux lucioles et le fjord aux aurores.
import { THREE, RoundedBoxGeometry, mat, mesh, noise3 } from '../core.js';
import { houseParts, pine, fern } from '../rides/props.js';
import { loop, tint, merge, solid, forest, palms, reeds, lilies, boulders, floating, birds, leapers, waterfall, bridge, leafPair, duplicate } from './decor.js';

const smooth = THREE.MathUtils.smoothstep;

// ---------- La jungle ----------
const jungle = {
  id: 'jungle', name: 'La jungle du temple perdu', seed: 11, boat: 'explorateur', width: 10, tight: true,
  about: 'Temple à degrés, têtes de pierre, cascades, lianes, perroquets et crocodiles.',
  music: 'jungle', ambience: { water: 0.14, birds: true },
  course: loop(76, [[3, 0.2, 2.4], [4, 0.09, 0.8]], 1, 1.05),
  look: { top: '#2f8ad0', hor: '#d8f4c8', bot: '#6a9a50', sun: '#fff0bc', dir: [0.3, 0.7, -0.4], sunI: 2.9, hs: '#d8f4e0', hg: '#4a7a2a', hi: 1.15, fog: '#a8d4a0', near: 45, far: 260, env: 0.5, exposure: 0.95, bloom: 0.35, clouds: 0.4 },
  water: { deep: '#1f4a34', shallow: '#4f9a62', foam: '#e0f8d8', sky: '#a8d8b0', waves: 0.7, sparkle: 0.4 },
  zones: [{ from: 0, name: 'La porte des lianes' }, { from: 0.22, name: 'Les grandes cascades' }, { from: 0.46, name: 'Le temple perdu' }, { from: 0.72, name: 'La rivière aux crocodiles' }],
  cell: 4.5, margin: 70,
  land: (d, x, z) => 0.35 + Math.min(d, 5) * 0.14 + smooth(d, 8, 34) * (noise3(x * 0.06, 0, z * 0.06) * 12 + 2),
  color(c, x, h, z, ny) {
    const n = noise3(x * 0.3, 5, z * 0.3);
    if (h < 0) c.set('#5a5030');
    else if (ny < 0.8) c.set('#7a6a48').multiplyScalar(0.8 + n * 0.3);
    else c.set(n > 0.52 ? '#4f9a30' : '#357a28').multiplyScalar(0.85 + n * 0.3);
  },
  build(w) {
    const half = w.width / 2;
    forest(w, w.banks(230, { near: 2.6, far: 18, scale: [0.8, 1.6] }), { tones: ['#3f9a34', '#55b03c', '#2a7a3a', '#6ab830'] });
    forest(w, w.banks(260, { near: 18, far: 55, scale: [1.2, 2.2] }), { seeds: [4, 5, 6], tones: ['#2f7a34', '#3f8a30', '#246a38'] });
    palms(w, w.banks(70, { near: 1.6, far: 9, scale: [0.6, 1.1] }));
    const ferns = fern();
    w.scatter(ferns, leafPair('frond'), w.banks(320, { near: 0.4, far: 9, scale: [0.7, 1.7] }), { cast: false });
    boulders(w, w.banks(60, { near: 0.3, far: 7, scale: [0.4, 1.3] }), '#8a9078', '#5a6050');
    reeds(w, 70, { from: 0.72, to: 1 });
    waterfall(w, 0.27, -(half + 7), { height: 14, width: 6, rock: '#6a7258' });
    waterfall(w, 0.38, half + 6.5, { height: 10, width: 4.5, rock: '#6a7258' });
    bridge(w, 0.12, { stone: '#8a8a6a', rail: '#6a7048', rise: 6.8, depth: 2.6 });

    // Lianes et arches de verdure.
    const vine = mat('#4a6a24', { rough: 1 }), leaf = mat('#5ab038', { rough: 0.8 });
    for (const u of [0.02, 0.06, 0.18, 0.62, 0.68, 0.9]) {
      const arch = new THREE.Group();
      const span = half + 2.6;
      const pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(Math.cos((i / 8) * Math.PI) * span, Math.sin((i / 8) * Math.PI) * 7.6 - 0.2, Math.sin(i * 2.1) * 0.7));
      const curve = new THREE.CatmullRomCurve3(pts);
      mesh(new THREE.TubeGeometry(curve, 48, 0.26, 8), vine, { parent: arch });
      for (let i = 0; i < 60; i++) {
        const p = curve.getPoint(w.rand(0.05, 0.95));
        mesh(new THREE.IcosahedronGeometry(w.rand(0.18, 0.46), 0).scale(1, 0.6, 1), leaf, { parent: arch, pos: [p.x + w.rand(-0.5, 0.5), p.y + w.rand(-0.3, 0.6), p.z + w.rand(-0.5, 0.5)], cast: false });
      }
      for (let i = 0; i < 9; i++) {
        const p = curve.getPoint(w.rand(0.2, 0.8)), len = w.rand(1, 2.4);
        mesh(new THREE.CylinderGeometry(0.035, 0.02, len, 5), vine, { parent: arch, pos: [p.x, p.y - len / 2, p.z], cast: false });
      }
      w.side(u, 0, 0, arch.position);
      arch.rotation.y = w.heading(u);
      w.add(arch);
    }

    // Le temple à degrés et son idole lumineuse.
    const temple = new THREE.Group();
    const stone = mat('#9a9a80', { rough: 1 }), moss = mat('#5f8a3a', { rough: 1 });
    for (let i = 0; i < 6; i++) {
      const s = 24 - i * 3.6;
      mesh(new RoundedBoxGeometry(s, 3, s, 2, 0.3), stone, { parent: temple, pos: [0, 1.5 + i * 3, 0] });
      mesh(new THREE.BoxGeometry(s + 0.2, 0.3, s + 0.2), moss, { parent: temple, pos: [0, 3.05 + i * 3, 0] });
    }
    for (let i = 0; i < 18; i++) mesh(new THREE.BoxGeometry(5.5, 1, 1), stone, { parent: temple, pos: [0, 0.5 + i, 14.6 - i * 0.72] });
    mesh(new THREE.BoxGeometry(6, 4.6, 5), stone, { parent: temple, pos: [0, 20.3, 0] });
    mesh(new THREE.BoxGeometry(2, 3, 0.3), mat('#1c2418'), { parent: temple, pos: [0, 19.6, 2.6] });
    mesh(new THREE.OctahedronGeometry(0.9, 0).scale(1, 1.5, 1), mat('#5dffb0', { glow: [1.3, 2.4], emissive: '#20c878' }), { parent: temple, pos: [0, 19.8, 3], cast: false });
    w.place(temple, 0.52, -(half + 17), 0.5);
    // Têtes de pierre qui regardent passer.
    const head = new THREE.Group();
    mesh(new RoundedBoxGeometry(3.2, 4.6, 2.8, 4, 1), stone, { parent: head, pos: [0, 2.2, 0] });
    mesh(new RoundedBoxGeometry(0.7, 1.6, 0.8, 3, 0.3), stone, { parent: head, pos: [0, 2.3, 1.55] });
    mesh(new RoundedBoxGeometry(2.9, 0.5, 0.7, 2, 0.2), stone, { parent: head, pos: [0, 3.4, 1.4] });
    mesh(new RoundedBoxGeometry(1.6, 0.35, 0.5, 2, 0.15), mat('#6a6a58', { rough: 1 }), { parent: head, pos: [0, 1.1, 1.4] });
    for (const x of [-0.8, 0.8]) mesh(new THREE.SphereGeometry(0.28, 14, 10).scale(1.2, 0.8, 0.5), mat('#9fffd0', { glow: [0.4, 2] }), { parent: head, pos: [x, 2.9, 1.4], cast: false });
    mesh(new THREE.IcosahedronGeometry(1.9, 1).scale(1.1, 0.4, 1), moss, { parent: head, pos: [0, 4.5, 0] });
    for (const [u, s] of [[0.44, 1], [0.6, -1], [0.66, 1], [0.93, -1]]) w.place(duplicate(head), u, s * (half + 2.6), null);

    // Crocodiles qui somnolent à fleur d'eau.
    const skin = '#4f7a34';
    const croc = merge([
      tint(new THREE.SphereGeometry(1, 14, 10).scale(0.36, 0.22, 1.25), skin),
      tint(new THREE.SphereGeometry(1, 12, 8).scale(0.22, 0.14, 0.7).translate(0, 0, 1.55), skin),
      tint(new THREE.ConeGeometry(0.2, 1.3, 7).rotateX(-Math.PI / 2).translate(0, 0, -1.8), skin),
      ...[-1, 1].flatMap((s) => [tint(new THREE.SphereGeometry(0.1, 8, 8).translate(s * 0.16, 0.2, 1.05), '#8ab04a'), tint(new THREE.SphereGeometry(0.045, 8, 6).translate(s * 0.17, 0.23, 1.13), '#ffd84d')]),
      ...Array.from({ length: 8 }, (_, i) => tint(new THREE.ConeGeometry(0.07, 0.16, 4).translate(0, 0.24, -1 + i * 0.26), '#3a5c28')),
    ]);
    floating(w, croc, solid(), 9, { from: 0.73, to: 0.98, off: [3, half - 0.6], y: 0.08, bob: 0.03, scale: [0.9, 1.3] });
    lilies(w, 90, { from: 0.7, to: 1 });
    const scales = mat('#ff9a2a', { rough: 0.3, metal: 0.3 });
    leapers(w, () => {
      const f = new THREE.Group();
      mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.14, 0.26, 0.45), scales, { parent: f });
      mesh(new THREE.ConeGeometry(0.2, 0.3, 4).scale(0.2, 1, 1).rotateX(-Math.PI / 2), mat('#e2475f'), { parent: f, pos: [0, 0, -0.55] });
      return f;
    }, { spots: [0.08, 0.3, 0.57, 0.8], off: 2.8, height: 1.7, period: 4, long: 1, travel: 3 });
    for (const [color, u] of [['#e2302f', 0.05], ['#1f8ae0', 0.34], ['#ffc531', 0.55], ['#2fbf5a', 0.82]]) birds(w, { count: 4, color, y: 9, u, radius: 9, size: 0.6 });
    w.particles({ count: 260, box: 34, color: '#f4ffb0', size: 0.11, drift: [0.2, 0.1], sway: 1, opacity: 0.8, additive: true });
  },
};

// ---------- Le bayou ----------
const bayou = {
  id: 'bayou', name: 'Le bayou aux lucioles', seed: 13, boat: 'aubes', width: 12,
  about: 'Cyprès moussus, cabanes sur l’eau, grenouilles et milliers de lucioles sous la lune.',
  music: 'balade', ambience: { water: 0.06, birds: false },
  course: loop(72, [[2, 0.1, 2], [3, 0.18, 1.4], [6, 0.05, 0.4]], 1.1, 0.95),
  look: { top: '#1a1c4a', hor: '#d8707a', bot: '#3a2c48', sun: '#ffb08a', dir: [-0.7, 0.2, 0.4], sunI: 2.1, hs: '#a8a8f0', hg: '#5a6a3a', hi: 1.5, fog: '#6a4a68', near: 35, far: 230, env: 0.5, exposure: 1, bloom: 0.7, clouds: 0.35, stars: 0.6, glow: 0.8 },
  water: { deep: '#14201c', shallow: '#34503a', sky: '#b0607a', foam: '#b8e0b0', waves: 0.5, sparkle: 0.35 },
  zones: [{ from: 0, name: 'Le ponton des pêcheurs' }, { from: 0.25, name: 'La forêt de cyprès' }, { from: 0.52, name: 'La mare aux grenouilles' }, { from: 0.76, name: 'Le ballet des lucioles' }],
  cell: 4.5, margin: 80,
  land: (d, x, z) => 0.18 + noise3(x * 0.09, 0, z * 0.09) * 0.75 * smooth(d, 1, 9),
  color(c, x, h, z) {
    const n = noise3(x * 0.35, 7, z * 0.35);
    if (h < 0) c.set('#2a3020');
    else if (n > 0.58) c.set('#2c4234');
    else c.set('#48683a').multiplyScalar(0.75 + n * 0.5);
  },
  build(w) {
    const half = w.width / 2;
    // Cyprès : pied évasé, ramure plate et mousse qui pend.
    const bark = '#5a4a44';
    const moss = Array.from({ length: 22 }, (_, i) => {
      const a = i * 2.4, r = 0.8 + (i % 5) * 0.5, len = 0.7 + (i % 4) * 0.45;
      return tint(new THREE.ConeGeometry(0.11, len, 5).rotateX(Math.PI).translate(Math.cos(a) * r, 6.9 - len / 2 + (i % 3) * 0.3, Math.sin(a) * r), i % 2 ? '#8aa878' : '#6a8a68');
    });
    const cypress = merge([
      tint(new THREE.CylinderGeometry(0.34, 1.05, 2, 9).translate(0, 0.9, 0), bark),
      tint(new THREE.CylinderGeometry(0.2, 0.36, 5.6, 8).translate(0, 4.6, 0), bark),
      ...[[0, 7.6, 0, 2.5], [1.5, 6.9, 0.4, 1.5], [-1.4, 7, -0.5, 1.7], [0.2, 8.6, -0.2, 1.6]].map(([x, y, z, r], i) => tint(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.36, 1).translate(x, y, z), i % 2 ? '#3f5c3a' : '#4a6a42')),
      ...moss,
    ]);
    w.scatter(cypress, solid(), w.banks(170, { near: 0.8, far: 34, scale: [0.75, 1.45] }));
    w.scatter(cypress, solid(), w.banks(120, { near: 30, far: 70, scale: [1.1, 1.8] }), { cast: false });
    reeds(w, 300, { color: '#5a7a3a' });
    lilies(w, 190, { pad: '#2f6a3a', flower: '#f4d8ff' });
    bridge(w, 0.45, { stone: '#6a4a34', rail: '#a87c54', rise: 6.8, depth: 2 });
    // Cabanes éclairées.
    const wood = mat('#7a5236', { rough: 1 }), roof = mat('#4a5a62', { rough: 0.9 });
    const house = houseParts(4.4, 2.6, 3.6);
    for (const [u, s] of [[0.04, 1], [0.11, -1], [0.19, 1], [0.66, -1], [0.71, 1]]) {
      const hut = new THREE.Group();
      mesh(house.body.clone(), wood, { parent: hut, pos: [0, 1.4, 0] });
      mesh(house.roof.clone(), roof, { parent: hut, pos: [0, 1.4, 0] });
      mesh(house.windows.clone(), mat('#ffcf6a', { glow: [0.9, 2.2] }), { parent: hut, pos: [0, 1.4, 0], cast: false });
      mesh(new THREE.BoxGeometry(5.2, 0.2, 5.6), wood, { parent: hut, pos: [0, 1.35, 0.8] });
      for (const x of [-2.2, 2.2]) for (const z of [-1.6, 3.2]) mesh(new THREE.CylinderGeometry(0.15, 0.17, 2.2, 7), wood, { parent: hut, pos: [x, 0.4, z] });
      mesh(new THREE.SphereGeometry(0.2, 10, 8), mat('#ffb03a', { glow: [1, 2.6] }), { parent: hut, pos: [2, 2.2, 3.1], cast: false });
      w.place(hut, u, s * (half + 3.8), 0);
    }
    // La lune.
    const moon = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 18), new THREE.MeshBasicMaterial({ color: '#fff4d0', fog: false }));
    w.add(moon);
    w.animate((dt, time) => moon.position.copy(w.boat.group.position).add(new THREE.Vector3(180, 120, -240)));
    // Grenouilles qui plongent d'un nénuphar à l'autre.
    const green = mat('#7ac83a', { rough: 0.4 });
    leapers(w, () => {
      const f = new THREE.Group();
      mesh(new THREE.SphereGeometry(0.26, 14, 10).scale(1, 0.75, 1.2), green, { parent: f });
      for (const s of [-1, 1]) {
        mesh(new THREE.SphereGeometry(0.1, 10, 8), mat('#fff8c8'), { parent: f, pos: [s * 0.13, 0.18, 0.18] });
        mesh(new THREE.SphereGeometry(0.05, 8, 6), mat('#14200c'), { parent: f, pos: [s * 0.13, 0.19, 0.27] });
        mesh(new THREE.CapsuleGeometry(0.05, 0.3, 3, 6).rotateX(1.2), green, { parent: f, pos: [s * 0.22, -0.08, -0.28] });
      }
      return f;
    }, { spots: [0.54, 0.58, 0.62, 0.69, 0.74, 0.3], off: 3.6, height: 1.3, period: 4.5, long: 0.9, travel: 3 });
    // Brume basse et lucioles.
    w.billboards(w.banks(70, { near: 1, far: 20, ground: false }).map((p) => ({ x: p.x, y: 1, z: p.z, w: w.rand(9, 18), h: w.rand(1.8, 3) })), { color: '#c8a8c8', opacity: 0.22 });
    w.particles({ count: 700, box: 46, color: '#e8ff70', size: 0.17, sway: 1.6, opacity: 1, additive: true });
    birds(w, { count: 6, color: '#e8e0f4', y: 16, u: 0.4, radius: 24, size: 0.8 });
  },
};

// ---------- Le fjord ----------
const fjord = {
  id: 'fjord', name: 'Le fjord aux aurores', seed: 17, boat: 'drakkar', width: 14,
  about: 'Falaises enneigées, village viking, baleines qui surgissent et aurores boréales.',
  music: 'flocons', ambience: { water: 0.1, birds: false },
  course: loop(90, [[3, 0.15, 3.1], [2, 0.08, 0.7]], 1.15, 0.9),
  look: { top: '#050c28', hor: '#1f4a74', bot: '#16283e', sun: '#b8d4ff', dir: [-0.4, 0.55, 0.45], sunI: 1.9, hs: '#8ab8ff', hg: '#3a5a7a', hi: 1.25, fog: '#1c3a5e', near: 90, far: 480, env: 0.6, exposure: 1.05, bloom: 0.65, stars: 1, aurora: 1, glow: 0.9 },
  water: { deep: '#061a34', shallow: '#1c5a78', sky: '#2a7a82', foam: '#d8f4ff', waves: 0.9, sparkle: 0.45, glow: 0.05, glowColor: '#40ffc0' },
  zones: [{ from: 0, name: 'Les falaises blanches' }, { from: 0.24, name: 'Le village viking' }, { from: 0.5, name: 'La baie des baleines' }, { from: 0.76, name: 'Sous les aurores' }],
  cell: 5, margin: 120,
  land(d, x, z) {
    const n = noise3(x * 0.045, 0, z * 0.045), rough = noise3(x * 0.16, 3, z * 0.16);
    return 0.25 + Math.min(d, 3) * 0.22 + smooth(d, 5, 30) * (8 + n * 30 + rough * 5);
  },
  color(c, x, h, z, ny) {
    const n = noise3(x * 0.2, h * 0.3, z * 0.2);
    if (h < 0) c.set('#1c2c40');
    else if (ny > 0.68 || n > 0.64) c.set('#e8f2ff').multiplyScalar(0.9 + n * 0.14);
    else c.set('#4a5870').multiplyScalar(0.7 + n * 0.5);
  },
  build(w) {
    const half = w.width / 2;
    const trees = pine(true);
    w.scatter(trees, solid(), w.banks(330, { near: 2, far: 45, scale: [0.6, 1.3] }));
    boulders(w, w.banks(60, { near: 0.2, far: 4, scale: [0.4, 1.4] }), '#7a8aa4', '#5a667c');
    // Le village : maisons enneigées, fenêtres chaudes et torches.
    const house = houseParts(5, 3, 6.5);
    const wood = mat('#8a4a30', { rough: 0.95 }), snow = mat('#eef5ff', { rough: 0.9 }), light = mat('#ffc86a', { glow: [1, 2.4] });
    for (let i = 0; i < 12; i++) {
      const u = 0.25 + i * 0.019, s = i % 2 ? 1 : -1;
      const hut = new THREE.Group();
      mesh(house.body.clone(), wood, { parent: hut });
      mesh(house.roof.clone(), snow, { parent: hut });
      mesh(house.windows.clone(), light, { parent: hut, cast: false });
      w.place(hut, u, s * (half + 4.2 + (i % 3)), null, Math.PI / 2);
    }
    const hall = new THREE.Group();
    const long = houseParts(9, 4.5, 16);
    mesh(long.body, wood, { parent: hall });
    mesh(long.roof, snow, { parent: hall });
    mesh(long.windows, light, { parent: hall, cast: false });
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(1.2, 0.18, 8, 16, Math.PI), mat('#b4472f'), { parent: hall, pos: [0, 8.6, s * 8.3], rot: [0, Math.PI / 2, 0] });
    w.place(hall, 0.36, -(half + 11), null, Math.PI / 2);
    const stick = tint(new THREE.CylinderGeometry(0.07, 0.09, 1.8, 7).translate(0, 0.9, 0), '#3a2418');
    const torches = [];
    for (let i = 0; i < 34; i++) {
      const p = w.side(0.23 + i * 0.0075, (i % 2 ? 1 : -1) * (half + 0.9), 0);
      torches.push({ x: p.x, y: w.ground(p.x, p.z), z: p.z });
    }
    w.scatter(stick, solid(), torches, { cast: false });
    w.scatter(new THREE.SphereGeometry(0.17, 8, 8).scale(1, 1.7, 1).translate(0, 2.05, 0), mat('#ff9a3a', { glow: [1.6, 2.8] }), torches, { cast: false });
    // Glaçons à la dérive et icebergs.
    floating(w, tint(new THREE.DodecahedronGeometry(0.8, 0).scale(1.2, 0.4, 1), '#d8ecff'), solid(), 50, { off: [3, half - 0.6], y: 0.08, scale: [0.5, 1.4] });
    boulders(w, [0.57, 0.64, 0.83].map((u, i) => { const p = w.side(u, (i % 2 ? 1 : -1) * (half + 1.2), 0.4); p.s = 2.6; p.ry = i; return p; }), '#cfe8ff', '#b8dcf4', 9);
    // Les baleines.
    const skin = mat('#2f4a6c', { rough: 0.3 }), belly = mat('#d8e4f4', { rough: 0.4 });
    leapers(w, () => {
      const whale = new THREE.Group();
      mesh(new THREE.SphereGeometry(1, 26, 18).scale(1.05, 1.1, 3), skin, { parent: whale });
      mesh(new THREE.SphereGeometry(1, 22, 14).scale(0.92, 0.85, 2.6), belly, { parent: whale, pos: [0, -0.4, 0.3] });
      mesh(new THREE.ConeGeometry(0.6, 1.8, 10).rotateX(-Math.PI / 2), skin, { parent: whale, pos: [0, 0, -3.4] });
      for (const s of [-1, 1]) {
        mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.85, 0.1, 0.45), skin, { parent: whale, pos: [s * 0.65, 0, -4.2], rot: [0, s * 0.5, 0] });
        mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.9, 0.12, 0.4), skin, { parent: whale, pos: [s * 1.3, -0.5, 0.6], rot: [0, -s * 0.4, -s * 0.5] });
        mesh(new THREE.SphereGeometry(0.11, 10, 8), mat('#0a1020'), { parent: whale, pos: [s * 0.93, 0.15, 1.9] });
      }
      return whale;
    }, { spots: [0.53, 0.6, 0.68, 0.12], off: 3.9, height: 3.4, period: 9, long: 2.8, travel: 9 });
    w.particles({ count: 800, box: 44, color: '#ffffff', size: 0.13, fall: 1.1, sway: 0.7, opacity: 0.9 });
    birds(w, { count: 8, color: '#e8f0ff', y: 17, u: 0.08, radius: 18 });
  },
};

export default [jungle, bayou, fjord];
