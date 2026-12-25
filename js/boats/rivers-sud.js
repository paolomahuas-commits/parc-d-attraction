// Rivières ensoleillées : Venise, le lagon tropical et le Nil des pharaons.
import { THREE, RoundedBoxGeometry, mat, mesh, noise3 } from '../core.js';
import { balloon } from '../rides/props.js';
import { loop, tint, merge, solid, forest, palms, reeds, lilies, boulders, floating, birds, leapers, bridge, facade, garland } from './decor.js';

const smooth = THREE.MathUtils.smoothstep;

// ---------- Venise ----------
const venise = {
  id: 'venise', name: 'Venise, les canaux dorés', seed: 3, boat: 'gondole', width: 10, tight: true,
  about: 'Palais colorés, ponts en arche, gondoles amarrées et campanile au soleil couchant.',
  music: 'balade', ambience: { water: 0.08, birds: true, bells: true },
  course: loop(78, [[3, 0.17, 0.6], [5, 0.07, 2.1]], 1.15, 0.9),
  look: { top: '#3f78c8', hor: '#ffd2a0', bot: '#d8a070', sun: '#ffcf96', dir: [-0.5, 0.36, 0.62], sunI: 3, hs: '#dbe8ff', hg: '#b07a58', hi: 1.15, fog: '#f4cda8', near: 90, far: 520, env: 0.55, exposure: 0.95, bloom: 0.35, clouds: 0.35 },
  water: { deep: '#14605e', shallow: '#3fa596', waves: 0.8, sparkle: 0.6 },
  zones: [{ from: 0, name: 'Le Grand Canal' }, { from: 0.2, name: 'Le pont des Soupirs' }, { from: 0.42, name: 'La place au campanile' }, { from: 0.68, name: 'Le quartier des masques' }],
  cell: 5, margin: 70,
  land: (d) => 0.62 + Math.min(1, Math.max(0, d - 30) / 40) * 1.5,
  color(c, x, h, z) {
    const tile = (Math.floor(x / 2.4) + Math.floor(z / 2.4)) % 2 ? 0.93 : 1;
    c.set(h < 0 ? '#6a7a70' : '#d9bfa0').multiplyScalar(tile * (0.9 + noise3(x * 0.4, 0, z * 0.4) * 0.2));
  },
  build(w) {
    const half = w.width / 2;
    // Les palais serrés de part et d'autre du canal.
    const tones = ['#e8875a', '#f2c063', '#d9606a', '#f4dcb8', '#9fc4b8', '#e8a0a8', '#c9855c'];
    const fronts = tones.map((base, i) => facade(base, { floors: 3 + (i % 2), cols: 3, shutter: ['#2f7f6a', '#7a3a2a', '#31557a'][i % 3], seed: i + 1 }));
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const roofGeo = new THREE.ConeGeometry(0.74, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
    const walls = tones.map(() => []), roofs = [], sills = [];
    const bridges = [0.2, 0.55, 0.82];
    const near = (u) => [...bridges, 0.44].some((b) => Math.abs(u - b) < 0.016);
    for (const s of [-1, 1]) {
      let u = s > 0 ? 0 : 0.004;
      while (u < 0.995) {
        const wide = w.rand(5.5, 8.5), deep = w.rand(5, 7), tall = w.rand(6.5, 11.5);
        const off = s * (half + 2.3 + deep / 2);
        const p = w.side(u + wide / 2 / w.length, off);
        const yaw = w.heading(u + wide / 2 / w.length) + (s > 0 ? -Math.PI / 2 : Math.PI / 2);
        if (!near(u + wide / 2 / w.length) && w.distance(p.x, p.z) - half > deep / 2 + 1.6) {
          const k = Math.floor(w.random() * tones.length);
          walls[k].push({ x: p.x, y: 0.55, z: p.z, ry: yaw, sx: wide, sy: tall, sz: deep });
          roofs.push({ x: p.x, y: 0.55 + tall, z: p.z, ry: yaw, sx: wide * 1.06, sy: w.rand(1.2, 2.2), sz: deep * 1.06, c: w.pick(['#b4522f', '#9a4a34', '#c8643a']) });
          sills.push({ x: p.x, y: 0.55 + tall - 0.3, z: p.z, ry: yaw, sx: wide + 0.35, sy: 0.3, sz: deep + 0.35 });
          // Une seconde rangée, plus haute, derrière la première.
          const back = w.side(u + wide / 2 / w.length, s * (half + 12 + deep));
          if (w.random() < 0.6 && w.distance(back.x, back.z) - half > 9) {
            walls[(k + 3) % tones.length].push({ x: back.x, y: 0.55, z: back.z, ry: yaw, sx: wide * 1.2, sy: tall * w.rand(1.05, 1.5), sz: deep });
          }
        }
        u += (wide + w.rand(0.15, 0.9)) / w.length;
      }
    }
    walls.forEach((list, k) => list.length && w.scatter(box, mat('#ffffff', { map: fronts[k], realColor: '#d8d2ca', rough: 0.9 }), list));
    w.scatter(roofGeo, mat('#ffffff', { rough: 0.8 }), roofs);
    w.scatter(box, mat('#fff0dc', { rough: 0.85 }), sills, { cast: false });
    for (const u of bridges) bridge(w, u, { stone: '#e8d8c0', rail: '#fff8ec', rise: 6.6 });

    // Les pieux rayés où l'on amarre les gondoles.
    const pole = (colors) => merge(Array.from({ length: 10 }, (_, i) => tint(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10).translate(0, i * 0.34 - 0.4, 0), colors[i % 2])));
    const knob = tint(new THREE.SphereGeometry(0.2, 12, 8).translate(0, 2.85, 0), '#ffc531');
    const styles = [merge([pole(['#c8102e', '#fff4e4']), knob.clone()]), merge([pole(['#1f5fa8', '#fff4e4']), knob])];
    styles.forEach((geo, k) => {
      const spots = [];
      for (let i = 0; i < 46; i++) {
        const u = (i + k * 0.5) / 46;
        const p = w.side(u, (i % 2 ? 1 : -1) * (half - 0.15), 0);
        spots.push({ x: p.x, y: 0, z: p.z, s: w.rand(0.8, 1.1), rz: w.rand(-0.07, 0.07) });
      }
      w.scatter(geo, solid(), spots, { cast: false });
    });
    // Gondoles amarrées, vides.
    const shell = merge([
      tint(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5).scale(0.6, 0.5, 2.8).translate(0, 0.42, 0), '#1b1a24'),
      tint(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(0.52, 1, 2.5).translate(0, 0.36, 0), '#7a2430'),
      tint(new THREE.ConeGeometry(0.09, 0.9, 6).rotateX(0.5).translate(0, 0.75, 2.75), '#d8dce8'),
    ]);
    const moored = [];
    for (let i = 0; i < 12; i++) {
      const u = 0.04 + i / 12.6, s = i % 2 ? 1 : -1;
      if (near(u)) continue;
      const p = w.side(u, s * (half - 1.15), 0);
      moored.push({ x: p.x, y: 0, z: p.z, ry: w.heading(u) });
    }
    w.scatter(shell, solid(), moored, { cast: false });
    for (const u of [0.1, 0.33, 0.63, 0.93]) garland(w, u, { colors: ['#ff5a4a', '#ffd257', '#7be0d0'], height: 6.6 });

    // Le campanile et la coupole, repères de la ville.
    const tower = new THREE.Group();
    const brick = mat('#c96a4a', { rough: 0.9 }), white = mat('#f4ead8', { rough: 0.8 });
    mesh(new THREE.BoxGeometry(5.5, 27, 5.5), brick, { parent: tower, pos: [0, 13.5, 0] });
    mesh(new THREE.BoxGeometry(6.4, 1, 6.4), white, { parent: tower, pos: [0, 27.4, 0] });
    for (const x of [-2.3, 0, 2.3]) for (const z of [-2.3, 2.3]) mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.4, 10), white, { parent: tower, pos: [x, 30, z] });
    mesh(new THREE.BoxGeometry(6.4, 1.2, 6.4), white, { parent: tower, pos: [0, 32.6, 0] });
    mesh(new THREE.ConeGeometry(4.2, 9, 4).rotateY(Math.PI / 4), mat('#3f9a86', { rough: 0.5 }), { parent: tower, pos: [0, 37.6, 0] });
    mesh(new THREE.SphereGeometry(0.6, 14, 10), mat('#ffc531', { metal: 0.8, rough: 0.25 }), { parent: tower, pos: [0, 42.6, 0] });
    w.place(tower, 0.44, -(half + 8), 0.5);
    const church = new THREE.Group();
    mesh(new THREE.CylinderGeometry(7, 7.4, 9, 8), white, { parent: church, pos: [0, 4.5, 0] });
    mesh(new THREE.SphereGeometry(6.6, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), mat('#7ab8ac', { rough: 0.45, metal: 0.2 }), { parent: church, pos: [0, 9, 0] });
    mesh(new THREE.CylinderGeometry(1, 1.2, 2.4, 10), white, { parent: church, pos: [0, 16.4, 0] });
    mesh(new THREE.ConeGeometry(1.3, 2.4, 10), mat('#7ab8ac'), { parent: church, pos: [0, 18.6, 0] });
    w.side(0.3, 0, 0, church.position);
    church.position.set(church.position.x * 0.45, 0.5, church.position.z * 0.45);
    w.add(church);
    birds(w, { count: 12, color: '#f4f4f8', y: 17, u: 0.44, radius: 14, size: 0.55 });
    birds(w, { count: 8, color: '#c8c8d8', y: 20, u: 0.75, radius: 20, size: 0.55 });
  },
};

// ---------- Lagon tropical ----------
const lagon = {
  id: 'lagon', name: 'Le lagon turquoise', seed: 5, boat: 'pirogue', width: 12,
  about: 'Plages de sable blanc, cabanes sur pilotis, dauphins qui sautent et volcan au loin.',
  music: 'jungle', ambience: { water: 0.14, birds: true },
  course: loop(86, [[2, 0.12, 1.2], [3, 0.14, 0.2], [5, 0.06, 4]], 1.05, 1),
  look: { top: '#1c7fe0', hor: '#c8f0ff', bot: '#7fd8d0', sun: '#fff2cc', dir: [0.4, 0.62, 0.5], sunI: 3.2, hs: '#dff6ff', hg: '#d8c890', hi: 1.1, fog: '#cdeefa', near: 140, far: 640, env: 0.6, exposure: 0.95, bloom: 0.3, clouds: 0.55 },
  water: { deep: '#0b86b8', shallow: '#5ef0d0', waves: 1, sparkle: 1.1 },
  zones: [{ from: 0, name: 'La plage aux palmiers' }, { from: 0.24, name: 'Le village sur pilotis' }, { from: 0.5, name: 'La passe aux dauphins' }, { from: 0.76, name: 'Au pied du volcan' }],
  land: (d, x, z) => 0.22 + Math.min(d, 9) * 0.085 + smooth(d, 14, 50) * noise3(x * 0.045, 3, z * 0.045) * 9,
  color(c, x, h, z) {
    const n = noise3(x * 0.25, 1, z * 0.25);
    if (h < 0) c.set('#d8d0a0');
    else if (h < 0.8) c.set('#f7e5b4').multiplyScalar(0.93 + n * 0.14);
    else c.set(n > 0.5 ? '#5cb04c' : '#46983c').multiplyScalar(0.9 + n * 0.25);
  },
  build(w) {
    const half = w.width / 2;
    palms(w, w.banks(110, { near: 2.5, far: 16, scale: [0.7, 1.25] }));
    palms(w, w.banks(130, { near: 16, far: 60, scale: [0.8, 1.4] }));
    forest(w, w.banks(160, { near: 22, far: 75, scale: [0.8, 1.5] }), { tones: ['#46a63c', '#62bc46', '#2f8a46'] });
    boulders(w, w.banks(46, { near: 0.3, far: 5, scale: [0.3, 0.9] }), '#b8a894', '#8a7c6c');
    // Cabanes sur pilotis, au toit de palme.
    const thatch = mat('#c89a4a', { rough: 1 }), wood = mat('#8a5a34', { rough: 0.9 });
    for (let i = 0; i < 8; i++) {
      const u = 0.26 + i * 0.027, s = i % 2 ? 1 : -1;
      const hut = new THREE.Group();
      for (const x of [-1.8, 1.8]) for (const z of [-1.5, 1.5]) mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.6, 8), wood, { parent: hut, pos: [x, 0.7, z] });
      mesh(new RoundedBoxGeometry(4.6, 0.25, 4, 2, 0.08), wood, { parent: hut, pos: [0, 2, 0] });
      mesh(new THREE.BoxGeometry(3.4, 1.9, 2.8), mat(['#f2d8a0', '#e8a860', '#f4e0c0'][i % 3], { rough: 0.95 }), { parent: hut, pos: [0, 3, -0.2] });
      mesh(new THREE.ConeGeometry(3.4, 2.1, 9), thatch, { parent: hut, pos: [0, 5, -0.2] });
      mesh(new THREE.BoxGeometry(0.9, 1.3, 0.08), mat('#7a4526'), { parent: hut, pos: [0, 2.75, 1.23] });
      for (const x of [-1.1, 1.1]) mesh(new THREE.BoxGeometry(0.55, 0.55, 0.08), mat('#ffd98a', { glow: [0.35, 2] }), { parent: hut, pos: [x, 3.2, 1.23], cast: false });
      w.place(hut, u, s * (half + 3.4), 0);
    }
    // Flambeaux le long de la rive.
    const stick = tint(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 7).translate(0, 0.85, 0), '#6a4426');
    const flames = [];
    for (let i = 0; i < 30; i++) {
      const p = w.side(i / 30, (i % 2 ? 1 : -1) * (half + 1), 0);
      flames.push({ x: p.x, y: w.ground(p.x, p.z), z: p.z });
    }
    w.scatter(stick, solid(), flames, { cast: false });
    w.scatter(new THREE.SphereGeometry(0.16, 8, 8).scale(1, 1.7, 1).translate(0, 1.95, 0), mat('#ffa23a', { glow: [0.9, 2.6] }), flames, { cast: false });

    // Le volcan qui fume.
    const volcano = new THREE.Group();
    mesh(new THREE.CylinderGeometry(9, 62, 58, 28, 4, true), mat('#6a5a4c', { rough: 1, side: THREE.DoubleSide }), { parent: volcano, pos: [0, 29, 0], cast: false });
    mesh(new THREE.CylinderGeometry(9.2, 19, 12, 28, 1, true), mat('#4a3a34', { rough: 1, side: THREE.DoubleSide }), { parent: volcano, pos: [0, 52, 0], cast: false });
    mesh(new THREE.CircleGeometry(8.6, 28).rotateX(-Math.PI / 2), mat('#ff6a2a', { glow: [1.6, 2.6] }), { parent: volcano, pos: [0, 57, 0], cast: false });
    volcano.position.set(-150, -1, -120);
    w.add(volcano);
    w.billboards(Array.from({ length: 16 }, (_, i) => ({ x: -150 + i * 2.4 + w.rand(-3, 3), y: 62 + i * 2.6, z: -120 + w.rand(-4, 4), w: 12 + i * 2.4 })), { color: '#d8d0d0', opacity: 0.55 });

    // Les dauphins.
    const skin = mat('#7a9ac8', { rough: 0.25 }), belly = mat('#e4eefc', { rough: 0.3 });
    leapers(w, () => {
      const d = new THREE.Group();
      mesh(new THREE.SphereGeometry(1, 22, 14).scale(0.34, 0.4, 1.15), skin, { parent: d });
      mesh(new THREE.SphereGeometry(1, 18, 10).scale(0.3, 0.3, 0.95), belly, { parent: d, pos: [0, -0.13, 0.08] });
      mesh(new THREE.ConeGeometry(0.11, 0.55, 8).rotateX(Math.PI / 2), skin, { parent: d, pos: [0, -0.03, 1.3] });
      mesh(new THREE.ConeGeometry(0.16, 0.5, 4).scale(0.3, 1, 1), skin, { parent: d, pos: [0, 0.48, -0.1], rot: [-0.6, 0, 0] });
      mesh(new THREE.ConeGeometry(0.4, 0.42, 4).scale(1, 1, 0.2).rotateX(-Math.PI / 2), skin, { parent: d, pos: [0, 0, -1.3] });
      for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.035, 8, 8), mat('#141a2c'), { parent: d, pos: [s * 0.26, 0.07, 0.75] });
      return d;
    }, { spots: [0.52, 0.56, 0.61, 0.66, 0.71, 0.02, 0.4, 0.86], off: 4.3, height: 2.6, period: 5 });
    floating(w, merge([tint(new THREE.SphereGeometry(0.3, 12, 8), '#8a5a2a'), tint(new THREE.SphereGeometry(0.1, 8, 6).translate(0.18, 0.22, 0), '#6a4420')]), solid(), 22, { off: [2.6, half - 0.5], y: 0.1 });
    lilies(w, 40, { from: 0.26, to: 0.48, pad: '#48a858', flower: '#ff6f9a' });
    birds(w, { count: 10, y: 15, u: 0.12, radius: 20 });
    birds(w, { count: 7, y: 22, u: 0.62, radius: 26 });
  },
};

// ---------- Le Nil ----------
const nil = {
  id: 'nil', name: 'Le Nil des pharaons', seed: 7, boat: 'felouque', width: 13,
  about: 'Pyramides, sphinx, temple à colonnes, chameaux et hippopotames.',
  music: 'western', ambience: { water: 0.09, birds: true },
  course: loop(92, [[2, 0.16, 0.3], [4, 0.07, 1.5]], 1.2, 0.85),
  look: { top: '#2f7ad0', hor: '#ffdca0', bot: '#d8a860', sun: '#ffd890', dir: [0.55, 0.44, -0.55], sunI: 3.4, hs: '#dce8ff', hg: '#c89a5a', hi: 1.05, fog: '#f6d8a4', near: 140, far: 660, env: 0.55, exposure: 0.93, bloom: 0.4, clouds: 0.18 },
  water: { deep: '#165a68', shallow: '#4aa890', waves: 0.9, sparkle: 0.9 },
  zones: [{ from: 0, name: 'Les rives verdoyantes' }, { from: 0.22, name: 'Le temple aux colonnes' }, { from: 0.48, name: 'Les pyramides' }, { from: 0.74, name: 'La caravane du désert' }],
  cell: 5.5, margin: 140,
  land: (d, x, z) => 0.3 + Math.min(d, 6) * 0.07 + smooth(d, 12, 45) * (Math.sin(x * 0.055 + noise3(x * 0.02, 0, z * 0.02) * 5) * 2.2 + 2.4),
  color(c, x, h, z) {
    const n = noise3(x * 0.22, 2, z * 0.22);
    if (h < 0) c.set('#8a7a50');
    else if (h < 0.75) c.set(n > 0.45 ? '#6aa03c' : '#528a34').multiplyScalar(0.9 + n * 0.2);
    else c.set('#ecc47a').multiplyScalar(0.9 + n * 0.2);
  },
  build(w) {
    const half = w.width / 2;
    reeds(w, 260, { color: '#7aa83c', tip: '#c8b45a' });
    palms(w, w.banks(120, { near: 1.2, far: 9, scale: [0.7, 1.2] }));
    boulders(w, w.banks(30, { near: 14, far: 60, scale: [0.6, 2.4] }), '#d8a868', '#b88a50');
    // Les pyramides.
    const stone = mat('#e8c078', { rough: 1 }), cap = mat('#ffd257', { metal: 0.6, rough: 0.35 });
    for (const [u, off, size] of [[0.52, -78, 46], [0.6, -105, 58], [0.68, -66, 32], [0.57, 80, 40], [0.02, -100, 36]]) {
      const { x, z } = w.side(u, off);
      if (w.distance(x, z) < size + 6) continue;
      mesh(new THREE.ConeGeometry(size * 0.95, size * 0.82, 4), stone, { parent: w.scene, pos: [x, size * 0.41, z], cast: false });
      mesh(new THREE.ConeGeometry(size * 0.95 * 0.1, size * 0.082, 4), cap, { parent: w.scene, pos: [x, size * 0.83 - size * 0.04, z], cast: false });
    }
    // Le sphinx.
    const sphinx = new THREE.Group();
    const sand = mat('#d9a860', { rough: 1 });
    mesh(new RoundedBoxGeometry(4.6, 3, 10, 3, 1), sand, { parent: sphinx, pos: [0, 2.2, -1.5] });
    for (const x of [-1.6, 1.6]) mesh(new RoundedBoxGeometry(1.3, 1.1, 5, 3, 0.5), sand, { parent: sphinx, pos: [x, 1.2, 5] });
    mesh(new RoundedBoxGeometry(2.8, 3.6, 2.6, 3, 1), sand, { parent: sphinx, pos: [0, 5, 2.6] });
    mesh(new RoundedBoxGeometry(2.5, 2.7, 2.4, 3, 0.9), sand, { parent: sphinx, pos: [0, 7.4, 3.2] });
    mesh(new THREE.CylinderGeometry(1.3, 2.9, 3.1, 4).rotateY(Math.PI / 4).scale(1, 1, 0.55), mat('#3a6ab0', { rough: 0.6 }), { parent: sphinx, pos: [0, 7.5, 2.6] });
    for (const x of [-0.55, 0.55]) mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(1.4, 0.8, 0.6), mat('#3a2a1c'), { parent: sphinx, pos: [x, 7.8, 4.4] });
    w.place(sphinx, 0.55, -(half + 9));
    // Le temple : deux rangées de colonnes peintes.
    const column = merge([
      tint(new THREE.CylinderGeometry(0.95, 1.15, 0.7, 14).translate(0, 0.35, 0), '#e8c890'),
      tint(new THREE.CylinderGeometry(0.68, 0.82, 7.2, 14).translate(0, 4.3, 0), '#f0d49a'),
      tint(new THREE.CylinderGeometry(0.72, 0.72, 0.45, 14).translate(0, 6.6, 0), '#2f7fa8'),
      tint(new THREE.CylinderGeometry(0.72, 0.72, 0.3, 14).translate(0, 6.0, 0), '#c8502f'),
      tint(new THREE.CylinderGeometry(1.3, 0.68, 1.2, 14).translate(0, 8.4, 0), '#3f9a72'),
      tint(new THREE.BoxGeometry(2.4, 0.55, 2.4).translate(0, 9.3, 0), '#e8c890'),
    ]);
    const columns = [];
    for (let i = 0; i < 9; i++) {
      for (const s of [-1, 1]) {
        const u = 0.24 + i * 0.022;
        for (const off of [half + 3.4, half + 8.6]) {
          const p = w.side(u, s * off, 0);
          if (w.distance(p.x, p.z) > half + 2) columns.push({ x: p.x, y: w.ground(p.x, p.z) - 0.1, z: p.z });
        }
      }
    }
    w.scatter(column, solid(), columns);
    // Deux obélisques à l'entrée.
    const obelisk = merge([tint(new THREE.CylinderGeometry(0.55, 0.9, 11, 4).rotateY(Math.PI / 4).translate(0, 5.5, 0), '#e0b070'), tint(new THREE.ConeGeometry(0.78, 1.3, 4).rotateY(Math.PI / 4).translate(0, 11.6, 0), '#ffd257')]);
    w.scatter(obelisk, solid(), [-1, 1].map((s) => { const p = w.side(0.215, s * (half + 2.6), 0); return { x: p.x, y: w.ground(p.x, p.z), z: p.z, ry: w.heading(0.215) }; }));
    // Chameaux.
    const hair = '#c89a60';
    const camel = merge([
      tint(new THREE.SphereGeometry(1, 16, 12).scale(0.6, 0.62, 1.15).translate(0, 2.1, 0), hair),
      tint(new THREE.SphereGeometry(0.46, 12, 10).translate(0, 2.65, -0.1), hair),
      tint(new THREE.CylinderGeometry(0.17, 0.27, 1.5, 9).rotateX(0.7).translate(0, 2.7, 1.3), hair),
      tint(new THREE.SphereGeometry(0.3, 12, 8).scale(0.8, 0.8, 1.4).translate(0, 3.3, 1.95), hair),
      ...[[-0.32, 0.7], [0.32, 0.7], [-0.32, -0.7], [0.32, -0.7]].map(([x, z]) => tint(new THREE.CylinderGeometry(0.13, 0.09, 1.9, 7).translate(x, 0.95, z), '#a87c4a')),
      tint(new THREE.BoxGeometry(1.25, 0.1, 0.8).translate(0, 2.68, 0.35), '#c8302f'),
    ]);
    const caravan = [];
    for (let i = 0; i < 14; i++) {
      const u = 0.75 + i * 0.015, s = i < 9 ? -1 : 1;
      const p = w.side(u, s * (half + 7 + (i % 3)), 0);
      caravan.push({ x: p.x, y: w.ground(p.x, p.z) - 0.05, z: p.z, ry: w.heading(u), s: w.rand(0.9, 1.15) });
    }
    w.scatter(camel, solid(), caravan);
    // Les hippopotames pointent le museau.
    const hide = mat('#8a6a86', { rough: 0.5 });
    leapers(w, () => {
      const h = new THREE.Group();
      mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.85, 0.7, 1.1), hide, { parent: h, pos: [0, -0.35, 0] });
      mesh(new THREE.SphereGeometry(0.55, 16, 12).scale(1.05, 0.72, 1.15), hide, { parent: h, pos: [0, 0, 1] });
      for (const s of [-1, 1]) {
        mesh(new THREE.SphereGeometry(0.13, 10, 8), hide, { parent: h, pos: [s * 0.36, 0.46, 0.45] });
        mesh(new THREE.SphereGeometry(0.11, 10, 8), mat('#fff8f0'), { parent: h, pos: [s * 0.27, 0.34, 0.95] });
        mesh(new THREE.SphereGeometry(0.055, 8, 6), mat('#1a1220'), { parent: h, pos: [s * 0.28, 0.36, 1.05] });
        mesh(new THREE.SphereGeometry(0.075, 8, 6), mat('#e89ab0'), { parent: h, pos: [s * 0.2, 0.2, 1.55] });
      }
      return h;
    }, { spots: [0.05, 0.14, 0.64, 0.72, 0.94], off: 4.8, height: 0.95, period: 8, long: 3.6, travel: 1 });
    // Une montgolfière au loin.
    const b = balloon('#d8394f', '#ffd257');
    b.scale.setScalar(2.2);
    b.position.set(60, 34, -40);
    w.add(b);
    w.animate((dt, time) => { b.position.y = 34 + Math.sin(time * 0.35) * 2; });
    birds(w, { count: 8, color: '#fff4e4', y: 14, u: 0.1, radius: 16 });
    birds(w, { count: 7, color: '#3a2a1c', y: 30, u: 0.5, radius: 36 });
  },
};

export default [venise, lagon, nil];