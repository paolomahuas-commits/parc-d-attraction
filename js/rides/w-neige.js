// Neige et Aurores : village illuminé, sapins, grotte de glace, lac gelé et aurores boréales.
import { THREE, mat, mesh, mergeGeometries, rocky, noise3, canvasTexture } from '../core.js';
import { Humanoid } from '../humanoid.js';
import { pine, houseParts, boulder, strata, paint } from './props.js';
import { neige } from './tracks.js';

export default {
  id: 'neige',
  name: 'Neige et Aurores',
  about: 'Village illuminé, grotte de glace, patineurs sur le lac et aurores boréales.',
  track: neige,
  theme: {
    seed: 53, rail: '#e8403c', spine: '#f4f7ff', realRail: '#a8262a', realSpine: '#c4ccd8', accent: '#b0303a',
    arch: 'sucre', train: 'traineau', trail: 'flocons', beads: ['#ff3a3a', '#3aff7a', '#ffd23a', '#ffffff'],
    cars: ['#e8403c', '#ffffff', '#2f9a5a', '#ffffff', '#e8403c'], real: { paint: '#9a1f28', accent: '#dfe6f2' },
  },
  look: {
    top: '#3a62a8', hor: '#e8c4cc', bot: '#b8c4e0', sun: '#ffd8b0', dir: [0.62, 0.24, 0.5], sunI: 2.5,
    hs: '#c4d4ff', hg: '#c8c0d0', hi: 0.95, fog: '#cdc6dc', near: 70, far: 520, env: 0.6, exposure: 0.98, bloom: 0.5, clouds: 0.45, glow: 0.7,
  },
  zones: [
    { mark: 'village', name: 'Le village illuminé' }, { mark: 'forest', name: 'La forêt enneigée' }, { mark: 'cave', name: 'La grotte de glace' },
    { mark: 'lake', name: 'Le lac gelé' }, { mark: 'aurora', name: 'Sous les aurores' }, { mark: 'drop', name: 'La grande glissade' },
  ],
  ambience: { wind: 0.05, birds: false, bells: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const end = w.track.length;
    const M = (n, plus = 0) => w.mark(n, plus);

    // Le lac gelé occupe une cuvette au niveau de la voie basse.
    const lakeS = M('lake', 150);
    const lakeAt = w.away(lakeS, 46, 0, 30);
    let level = Infinity;
    for (let s = M('lake', 20); s < M('aurora', -30); s += 4) level = Math.min(level, w.at(s).p.y);
    level -= 4.6;
    const lakeR = 62;
    const inLake = (x, z) => Math.hypot(x - lakeAt.x, (z - lakeAt.z) * 1.15) < lakeR;

    const ground = w.terrain({
      cell: 6, margin: 150, clearance: 3.4, flat: 6, slope: 0.8,
      height: (x, z) => {
        const h = w.contour(x, z, 6.5, 2, 36) + (noise3(x * 0.02, 0, z * 0.02) - 0.45) * 15 + (noise3(x * 0.08, 2, z * 0.08) - 0.5) * 2.4;
        const d = Math.hypot(x - lakeAt.x, (z - lakeAt.z) * 1.15);
        return d < lakeR + 25 ? THREE.MathUtils.lerp(level - 0.6, h, THREE.MathUtils.smoothstep(d, lakeR - 4, lakeR + 25)) : h;
      },
      color: (c, x, y, z, ny) => {
        c.set('#f4f7fc').lerp(new THREE.Color('#d4def2'), noise3(x * 0.05, 3, z * 0.05));
        if (ny < 0.8) c.lerp(new THREE.Color('#6c6a78'), Math.min(1, (0.8 - ny) * 3.4) * (0.6 + noise3(x * 0.2, y * 0.3, z * 0.2) * 0.6));
      },
    });

    // ---------- Neige posée ----------
    const white = mat('#ffffff', { realColor: '#f2f5fb', rough: 0.85 });
    const timber = mat('#8a5a38', { realColor: '#5e3f28', rough: 0.95 });
    const wood = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95 });

    // ---------- Le village ----------
    const house = houseParts(5, 3.2, 6);
    const lights = mat('#ffd27a', { glow: [1.4, 2.6] });
    const walls = [], roofs = [], panes = [], chimneys = [], smoke = [], snowcaps = [];
    const tints = ['#a8452f', '#7a5236', '#3f6a5a', '#8a3348', '#5a5f86', '#9a6a3c'];
    const home = (s, side, scale) => {
      const p = w.beside(s, side, 0);
      p.y = ground(p.x, p.z) - 0.2;
      if (!w.clear(p.x, p.y + 3, p.z, 5.5 * scale)) return;
      const near = w.at(s).p;
      const item = { x: p.x, y: p.y, z: p.z, ry: Math.atan2(near.x - p.x, near.z - p.z) + rr(-0.25, 0.25), s: scale };
      walls.push({ ...item, c: w.pick(tints) });
      roofs.push({ ...item });
      panes.push({ ...item });
      chimneys.push({ x: p.x + 1.2 * scale, y: p.y + 5.1 * scale, z: p.z, s: scale });
      if (w.random() < 0.6) for (let k = 0; k < 4; k++) smoke.push({ x: p.x + 1.2 * scale + k * 0.7, y: p.y + (6.4 + k * 1.3) * scale, z: p.z + k * 0.3, s: 1.6 + k * 1.1 });
    };
    for (let s = M('village', 6); s < M('forest', -14); s += 11) {
      home(s + rr(-3, 3), rr(9, 13), rr(0.85, 1.25));
      home(s + rr(-3, 3), -rr(9, 13), rr(0.85, 1.25));
      if (w.random() < 0.7) home(s, (w.random() < 0.5 ? -1 : 1) * rr(20, 34), rr(1, 1.5));
    }
    for (let s = M('aurora', 30); s < M('drop', -40); s += 62) home(s, rr(16, 24), rr(0.9, 1.2));
    w.scatter(house.body, mat('#ffffff', { realColor: '#ffffff', rough: 0.9 }), walls);
    w.scatter(house.roof, white, roofs);
    w.scatter(house.windows, lights, panes, { cast: false });
    w.scatter(new THREE.BoxGeometry(0.7, 1.6, 0.7), mat('#8d8694', { realColor: '#6a6470' }), chimneys);
    w.billboards(smoke, { color: '#e8e4f0', shade: '#a8a4c0', opacity: 0.6 });

    // Guirlandes d'ampoules au-dessus de la voie.
    const bulbs = [];
    const colors = ['#ff5a5a', '#ffd23f', '#5ad0ff', '#7dff8a', '#ff8ad8'];
    for (let s = M('village', 14); s < M('forest', -30); s += 13) {
      const a = w.beside(s, -7.5, 9.4), b = w.beside(s, 7.5, 9.4);
      for (const p of [a, b]) {
        const floor = ground(p.x, p.z);
        mesh(new THREE.CylinderGeometry(0.08, 0.11, p.y - floor, 6), timber, { parent: w.scene, pos: [p.x, (p.y + floor) / 2, p.z] });
      }
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const p = a.clone().lerp(b, t);
        p.y -= Math.sin(Math.PI * t) * 0.9;
        bulbs.push({ x: p.x, y: p.y, z: p.z, c: colors[i % colors.length] });
      }
    }
    colors.forEach((c) => w.scatter(new THREE.SphereGeometry(0.16, 8, 6), mat(c, { glow: [1.8, 2.8] }), bulbs.filter((b) => b.c === c).map((b) => ({ ...b, c: null })), { cast: false }));

    // Le grand sapin décoré, sur la place.
    const feast = w.away(M('village', 66), -22, 0, 11);
    feast.y = ground(feast.x, feast.z) - 0.3;
    const tree = mesh(pine(true), mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95, side: THREE.DoubleSide }), { parent: w.scene, pos: feast.toArray(), scale: [2.6, 2.6, 2.6] });
    tree.userData.sight = 'Grand sapin';
    const balls = [];
    for (let i = 0; i < 130; i++) {
      const t = i / 130, a = t * 40, r = (1 - t) * 5.8 + 0.5;
      balls.push({ x: feast.x + Math.cos(a) * r, y: feast.y + 4.4 + t * 16.5, z: feast.z + Math.sin(a) * r, c: colors[i % colors.length] });
    }
    colors.forEach((c) => w.scatter(new THREE.SphereGeometry(0.24, 8, 6), mat(c, { glow: [1.8, 2.8] }), balls.filter((b) => b.c === c).map((b) => ({ ...b, c: null })), { cast: false }));
    mesh(new THREE.OctahedronGeometry(1.1), mat('#ffe36a', { glow: [2.4, 3] }), { parent: w.scene, pos: [feast.x, feast.y + 22.2, feast.z], cast: false });
    w.billboards([{ x: feast.x, y: feast.y + 22.2, z: feast.z, w: 8, h: 8 }], { color: '#ffe36a', shade: '#ffb02a', opacity: 0.5, additive: true, fog: false });

    // Bonshommes de neige.
    const snowman = mergeGeometries([
      paint(new THREE.SphereGeometry(0.9, 16, 12).translate(0, 0.8, 0), '#f4f7ff'),
      paint(new THREE.SphereGeometry(0.62, 16, 12).translate(0, 2.05, 0), '#f4f7ff'),
      paint(new THREE.SphereGeometry(0.44, 16, 12).translate(0, 2.95, 0), '#f4f7ff'),
      paint(new THREE.ConeGeometry(0.1, 0.5, 8).rotateX(Math.PI / 2).translate(0, 2.95, 0.62), '#ff7a1a'),
      paint(new THREE.SphereGeometry(0.06, 8, 6).translate(-0.16, 3.08, 0.39), '#20181c'),
      paint(new THREE.SphereGeometry(0.06, 8, 6).translate(0.16, 3.08, 0.39), '#20181c'),
      paint(new THREE.CylinderGeometry(0.3, 0.3, 0.45, 12).translate(0, 3.55, 0), '#2a2430'),
      paint(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 14).translate(0, 3.34, 0), '#2a2430'),
      paint(new THREE.TorusGeometry(0.45, 0.11, 8, 20).rotateX(Math.PI / 2).translate(0, 2.56, 0), '#e8403c'),
      paint(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 5).rotateZ(1.1).translate(0.95, 2.3, 0), '#4a3424'),
      paint(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 5).rotateZ(-1.1).translate(-0.95, 2.3, 0), '#4a3424'),
    ].map((g) => (g.index ? g.toNonIndexed() : g)));
    const men = [];
    for (const [s, side] of [[M('village', 30), 7], [M('village', 110), -7.5], [M('village', 180), 7.5], [M('forest', 120), -8], [M('lake', 40), -9], [M('aurora', 60), 8], [M('aurora', 190), -9]]) {
      const p = w.away(s, side, 0, 5.5);
      const near = w.at(s - 10).p;
      men.push({ x: p.x, y: ground(p.x, p.z) - 0.1, z: p.z, ry: Math.atan2(near.x - p.x, near.z - p.z), s: rr(0.9, 1.3) });
    }
    w.scatter(snowman, wood, men);

    // ---------- Sapins et rochers ----------
    const trees = (count, options, scale) => w.along(count, options).filter((p) => !inLake(p.x, p.z) && Math.hypot(p.x - feast.x, p.z - feast.z) > 11)
      .map((p) => ({ x: p.x, y: p.y - 0.4, z: p.z, ry: rr(0, 6), s: rr(...scale) }));
    const firs = pine(true);
    const firMat = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95, side: THREE.DoubleSide });
    w.scatter(firs, firMat, trees(1100, { from: M('forest', -40), to: M('cave'), near: 5.5, far: 70, gap: 5.5 }, [0.6, 1.8]), { sector: 110 });
    w.scatter(firs, firMat, trees(700, { from: M('cave', -40), to: end, near: 9, far: 85, gap: 8 }, [0.7, 2]), { sector: 140 });
    w.scatter(firs, firMat, trees(130, { from: 0, to: M('forest'), near: 24, far: 80, gap: 9 }, [0.8, 1.8]));
    w.scatter(firs, firMat, trees(500, { near: 70, far: 200, gap: 60 }, [1.4, 3.2]), { cast: false, sector: 240 });
    const rock = strata(boulder(31, 3).clone(), ['#6d6b7a', '#7d7b8a', '#f0f4ff'], 1.6);
    w.scatter(rock, wood, w.along(220, { near: 8, far: 70, gap: 7, up: [-0.4, 0.2] }).filter((p) => !inLake(p.x, p.z)).map((p) => ({ x: p.x, y: p.y, z: p.z, ry: rr(0, 6), s: 0.6 + Math.pow(w.random(), 3) * 4.5 })), { cast: false });
    // Sommets enneigés à l'horizon.
    const peak = rocky(new THREE.ConeGeometry(1, 1.6, 16, 10).translate(0, 0.65, 0), 0.45, 2.4, 9);
    const pc = new Float32Array(peak.attributes.position.count * 3);
    const col = new THREE.Color();
    for (let i = 0; i < peak.attributes.position.count; i++) {
      const y = peak.attributes.position.getY(i), x = peak.attributes.position.getX(i), z = peak.attributes.position.getZ(i);
      col.set(y + noise3(x * 6, y * 6, z * 6) * 0.3 > 0.62 ? '#f4f7ff' : '#5c6088').toArray(pc, i * 3);
    }
    peak.setAttribute('color', new THREE.BufferAttribute(pc, 3));
    w.scatter(peak, wood, w.along(55, { near: 200, far: 360, gap: 190 }).map((p) => ({ x: p.x, y: p.y - 8, z: p.z, sx: rr(50, 100), sy: rr(40, 100), sz: rr(50, 100), ry: rr(0, 6) })), { cast: false, receive: false });

    // ---------- La grotte de glace ----------
    const c0 = M('cave', 12), c1 = M('lake', -14);
    const ice = mat('#a8dcff', { realColor: '#86c4ee', rough: 0.12, metal: 0.35, glow: [0.22, 0.34], emissive: '#1a5a9a', side: THREE.DoubleSide });
    w.tunnel(c0, c1, ice, { radius: 6, bumps: 0.42, sides: 22, step: 2, lift: 1.6, floor: -3 });
    // Portails rocheux aux deux entrées.
    for (const s of [c0, c1]) {
      const stones = [];
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * Math.PI;
        const p = w.beside(s, Math.cos(a) * 7.6, Math.sin(a) * 7.6 + 0.8);
        stones.push({ x: p.x, y: p.y, z: p.z, rx: rr(0, 6), ry: rr(0, 6), s: rr(2, 3.2) });
      }
      w.scatter(rock, wood, stones);
    }
    const icicle = new THREE.ConeGeometry(0.18, 1.6, 7).rotateX(Math.PI).translate(0, -0.8, 0);
    const spikes = [], crystals = [];
    for (let s = c0 + 2; s < c1 - 2; s += 1.6) {
      const side = rr(-3.8, 3.8);
      if (Math.abs(side) > 1.4) {
        const p = w.beside(s, side, 1.6 + Math.sqrt(Math.max(0, 25 - side * side)) * 0.92);
        spikes.push({ x: p.x, y: p.y, z: p.z, s: rr(0.4, 1.3) });
      }
      if (w.random() < 0.55) {
        const p = w.beside(s, (w.random() < 0.5 ? -1 : 1) * rr(3.6, 4.8), rr(-1.2, 1));
        crystals.push({ x: p.x, y: p.y, z: p.z, rx: rr(-0.7, 0.7), rz: rr(-0.7, 0.7), s: rr(0.4, 1.3), c: w.pick(['#6ff0ff', '#8aa8ff', '#c08bff', '#7dffd0']) });
      }
    }
    w.scatter(icicle, mat('#e4f6ff', { realColor: '#d4ecfa', rough: 0.08, metal: 0.4, glow: [0.25, 0.35], emissive: '#3a7ab0' }), spikes, { cast: false });
    const gem = new THREE.ConeGeometry(0.32, 1.7, 6).translate(0, 0.85, 0);
    w.scatter(mergeGeometries([gem, gem.clone().rotateZ(0.7).scale(0.65, 0.65, 0.65), gem.clone().rotateZ(-0.6).rotateY(2).scale(0.55, 0.55, 0.55)]), mat('#ffffff', { glow: [1.3, 1.7], emissive: '#3a70c0', realColor: '#cfeaff', rough: 0.15, metal: 0.3 }), crystals, { cast: false });
    const glows = [];
    for (let s = c0 + 10; s < c1; s += 24) {
      const p = w.beside(s, 0, 2.4);
      glows.push({ x: p.x, y: p.y, z: p.z, w: 10, h: 8 });
    }
    w.billboards(glows, { color: '#6ac8ff', shade: '#3a70ff', opacity: 0.16, additive: true, fog: false });

    // ---------- Le lac gelé et ses patineurs ----------
    const frozen = canvasTexture(512, 512, (g, W) => {
      g.fillStyle = '#b4d6ee';
      g.fillRect(0, 0, W, W);
      for (let i = 0; i < 260; i++) {
        g.strokeStyle = `rgba(255,255,255,${0.15 + w.random() * 0.45})`;
        g.lineWidth = 0.5 + w.random() * 1.4;
        g.beginPath();
        g.arc(rr(0, W), rr(0, W), rr(8, 80), rr(0, 6), rr(0, 6) + rr(0.4, 2.4));
        g.stroke();
      }
    });
    const lake = new THREE.Mesh(new THREE.CircleGeometry(lakeR + 6, 72).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: frozen, roughness: 0.06, metalness: 0.45, color: '#cfe6f8' }));
    lake.position.set(lakeAt.x, level, lakeAt.z);
    lake.scale.z = 1 / 1.15;
    lake.receiveShadow = true;
    w.add(lake);
    const skaters = [];
    const shirts = ['#e8485f', '#2f7fd8', '#ffb52e', '#2f9a5a', '#8b4fc4', '#ff7a45'];
    for (let i = 0; i < 11; i++) {
      const h = new Humanoid({ shirt: shirts[i % shirts.length], pants: '#2a3048', hair: w.pick(['#3a2416', '#c8a050', '#1a1210', '#8a3a1a']), hairStyle: w.pick(['rase', 'queue', 'long']), shoes: '#22262e', scale: i % 4 === 3 ? 0.72 : 1 });
      mesh(new THREE.SphereGeometry(0.142, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(shirts[(i + 2) % shirts.length]), { parent: h.neck, pos: [0, 0.256, -0.012] });
      w.add(h.group);
      skaters.push({ h, r: rr(7, lakeR - 26), speed: rr(2.6, 4.4) * (i % 3 ? 1 : -1), ph: rr(0, 6.3), cx: rr(-9, 9), cz: rr(-7, 7) });
      h.group.userData.sight = 'Patineur';
    }
    w.animate((dt, time, world) => {
      if (Math.hypot(world.at(world.s, world.tmp2).p.x - lakeAt.x, world.tmp2.p.z - lakeAt.z) > 260) return;
      for (const k of skaters) {
        const a = k.ph + (time * k.speed) / k.r;
        k.h.group.position.set(lakeAt.x + k.cx + Math.cos(a) * k.r, level + 0.02, lakeAt.z + k.cz + Math.sin(a) * k.r * 0.85);
        k.h.group.rotation.y = Math.atan2(-Math.sin(a) * k.speed, Math.cos(a) * 0.85 * k.speed);
        const p = time * 3 + k.ph;
        const push = Math.sin(p);
        k.h.posture(0.85, 0, 0.3, push * 0.14, push * 0.06);
        k.h.foot(0, -0.13 - Math.max(0, push) * 0.3, Math.max(0, push) * 0.06, -Math.max(0, push) * 0.36);
        k.h.foot(1, 0.13 + Math.max(0, -push) * 0.3, Math.max(0, -push) * 0.06, -Math.max(0, -push) * 0.36);
        k.h.hand(0, -0.42, 1.02, push * 0.3);
        k.h.hand(1, 0.42, 1.02, -push * 0.3);
      }
    });

    // Feux de camp.
    const fires = [];
    for (const [s, side] of [[M('lake', 90), -12], [M('aurora', 120), 11], [M('aurora', 240), -12]]) {
      const p = w.away(s, side, 0, 8);
      p.y = ground(p.x, p.z);
      for (let k = 0; k < 6; k++) mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.7, 7), timber, { parent: w.scene, pos: [p.x + Math.cos(k) * 0.35, p.y + 0.35, p.z + Math.sin(k) * 0.35], rot: [Math.sin(k) * 1.1, 0, -Math.cos(k) * 1.1] });
      for (let k = 0; k < 4; k++) fires.push({ x: p.x, y: p.y + 0.6 + k * 0.45, z: p.z, w: 1.9 - k * 0.38, h: 2.1 - k * 0.35, c: ['#fff1a0', '#ffb52e', '#ff7a1a', '#ff4a10'][k] });
      w.billboards([{ x: p.x, y: p.y + 1.2, z: p.z, w: 11, h: 7 }], { color: '#ff9a3a', shade: '#ff6a1a', opacity: 0.28, additive: true, fog: false });
    }
    const flames = w.billboards(fires, { shade: '#ff5a10', opacity: 0.85, additive: true, fog: false });
    w.animate((dt, time) => (flames.material.uniforms.opacity.value = 0.72 + Math.sin(time * 17) * 0.1 + Math.sin(time * 7.3) * 0.1));

    w.hoops([24, 44, 64, 84].map((o) => M('aurora', o)), ['#7dffb0', '#5ad8ff', '#b47cff'], { radius: 3.6, confetti: false, glow: [1.8, 2.6] });
    w.neon('#8ae4ff', { from: M('aurora', -40), to: M('drop', 60), offsets: [[-0.78, -0.1]] });
    w.neon('#8affc0', { from: M('aurora', -40), to: M('drop', 60), offsets: [[0.78, -0.1]] });
    w.particles({ count: 1500, box: 50, color: '#ffffff', size: 0.13, fall: 2.2, sway: 0.7, opacity: 0.9, drift: [0.6, 0.2] });

    // ---------- La lumière change au fil du voyage ----------
    const u = w.sky.uniforms;
    const c = (x) => new THREE.Color(x);
    const moods = {
      dusk: { top: c('#3a62a8'), hor: c('#e8c4cc'), bot: c('#b8c4e0'), fog: c('#cdc6dc'), sun: c('#ffd8b0'), sunI: 2.5, hemi: 0.95, aurora: 0, stars: 0, clouds: 0.45 },
      day: { top: c('#2f6ec4'), hor: c('#dcebfa'), bot: c('#c8d8f0'), fog: c('#d8e6f8'), sun: c('#fff2dc'), sunI: 2.9, hemi: 1.0, aurora: 0, stars: 0, clouds: 0.5 },
      night: { top: c('#030a24'), hor: c('#123058'), bot: c('#142848'), fog: c('#152c50'), sun: c('#a8c8ff'), sunI: 1.25, hemi: 0.8, aurora: 1.35, stars: 1.2, clouds: 0 },
    };
    const plan = [[0, 'dusk'], [M('forest'), 'day'], [M('lake', 120), 'day'], [M('aurora', 20), 'night'], [M('drop', 180), 'night'], [end, 'dusk']];
    const night = new THREE.Color();
    w.onCamera = () => {
      const s = w.s;
      let i = 0;
      while (i < plan.length - 2 && s > plan[i + 1][0]) i++;
      const a = moods[plan[i][1]], b = moods[plan[i + 1][1]];
      const t = THREE.MathUtils.smoothstep(s, plan[i + 1][0] - 160, plan[i + 1][0]);
      const mix = (key) => THREE.MathUtils.lerp(a[key], b[key], t);
      const dusk = w.dusk;
      night.setRGB(1 - 0.6 * dusk, 1 - 0.55 * dusk, 1 - 0.35 * dusk);
      for (const key of ['top', 'hor', 'bot']) u[key].value.copy(a[key]).lerp(b[key], t);
      w.scene.fog.color.copy(a.fog).lerp(b.fog, t).multiply(night);
      w.sun.color.copy(a.sun).lerp(b.sun, t);
      w.sun.intensity = mix('sunI') * (1 - 0.6 * dusk);
      w.hemi.intensity = mix('hemi') * (1 - 0.4 * dusk);
      u.aurora.value = Math.max(mix('aurora'), dusk * 0.7);
      u.stars.value = Math.max(mix('stars'), dusk);
      u.clouds.value = mix('clouds') * (1 - dusk);
      u.night.value = dusk * 0.55;
      w.scene.environmentIntensity = 0.6 * (mix('hemi') > 0.9 ? 1 : 0.55);
    };
  },
};
