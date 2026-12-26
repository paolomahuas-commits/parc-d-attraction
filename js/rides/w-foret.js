// Forêt enchantée : arches de racines, village dans les arbres, champignons lumineux, château et licornes.
import { THREE, mat, mesh, noise3, canvasTexture } from '../core.js';
import { Horse } from '../horse.js';
import { leafPair, leafy, plantTrees, fern, mushroomParts, castle, boulder, strata } from './props.js';
import { foret } from './tracks.js';

export default {
  id: 'foret',
  name: 'La Forêt enchantée',
  about: 'Village perché, champignons géants, lucioles, licornes et château aux lanternes volantes.',
  track: foret,
  theme: {
    seed: 83, rail: '#2fbf8a', spine: '#6a4a30', realRail: '#1f7a58', realSpine: '#4a3422', accent: '#3a8a5a',
    arch: 'fleurs', train: 'dragon', trail: 'lucioles', beads: ['#8aff6a', '#5affc8', '#c87aff'],
    cars: ['#2fbf8a', '#ffd27a', '#8b5fd0', '#ffd27a', '#2fbf8a'], real: { paint: '#1f6a4e', accent: '#ffd27a' },
  },
  look: {
    top: '#2a3a7a', hor: '#f0a878', bot: '#3a5a48', sun: '#ffc890', dir: [0.45, 0.3, 0.75], sunI: 2.6,
    hs: '#c8ecf8', hg: '#7a9a58', hi: 1.7, fog: '#8a9a8a', near: 40, far: 380, env: 0.6, exposure: 1.0, bloom: 0.75, clouds: 0.25, glow: 0.8,
  },
  zones: [
    { mark: 'roots', name: 'Les arches de racines' }, { mark: 'village', name: 'Le village dans les arbres' },
    { mark: 'mushrooms', name: 'La vallée des champignons' }, { mark: 'castle', name: 'Le château aux lanternes' },
  ],
  ambience: { wind: 0.02, birds: true, bells: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const end = w.track.length;
    const M = (n, plus = 0) => w.mark(n, plus);
    const tint = new THREE.Color();

    // Le château occupe le centre de la grande boucle finale.
    const heart = new THREE.Vector3();
    let n = 0;
    for (let s = M('castle', 200); s < M('castle', 350); s += 5, n++) heart.add(w.at(s).p);
    heart.divideScalar(n);
    let lowest = Infinity;
    for (let s = M('castle'); s < end; s += 5) lowest = Math.min(lowest, w.at(s).p.y);
    const level = lowest - 6;
    const POND = 27;

    const ground = w.terrain({
      cell: 5, margin: 130, clearance: 3.4, flat: 5, slope: 0.85,
      height: (x, z) => {
        const h = w.contour(x, z, 8.5, 0, 34) + (noise3(x * 0.025, 1, z * 0.025) - 0.4) * 9 + (noise3(x * 0.1, 4, z * 0.1) - 0.5) * 1.6;
        const d = Math.hypot(x - heart.x, z - heart.z);
        if (d > POND + 14) return h;
        const pond = d < 14 ? level + 2.2 : level - 2.4;
        return THREE.MathUtils.lerp(pond, h, THREE.MathUtils.smoothstep(d, POND - 3, POND + 14));
      },
      color: (c, x, y, z, ny) => {
        c.set('#3f6e34').lerp(tint.set('#2a5a48'), noise3(x * 0.05, 2, z * 0.05));
        c.lerp(tint.set('#7a9a3a'), THREE.MathUtils.smoothstep(noise3(x * 0.13, 7, z * 0.13), 0.55, 0.75));
        if (ny < 0.82) c.lerp(tint.set('#5a4a38'), Math.min(1, (0.82 - ny) * 4));
      },
    });
    const outside = (x, z, r = POND + 2) => Math.hypot(x - heart.x, z - heart.z) > r;
    const flatClear = (x, z, r) => w.nearestFlat(x, z, r) === null;
    const spotsNear = (count, options) => w.along(count, options).filter((p) => outside(p.x, p.z));

    const solid = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 });
    const wood = mat('#8a5c38', { realColor: '#6a462c', rough: 0.95 });
    const dark = mat('#3a2a1e', { rough: 0.95 });

    // ---------- Arbres géants ----------
    const trunkGeo = new THREE.CylinderGeometry(0.28, 1, 1, 18, 12, true).translate(0, 0.5, 0);
    {
      const p = trunkGeo.attributes.position;
      const colors = new Float32Array(p.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
        const flare = 1 + Math.pow(1 - y, 7) * (0.5 + Math.max(0, Math.sin(a * 5)) * 1.1) + (noise3(a * 3, y * 9, 1) - 0.5) * 0.16;
        p.setXYZ(i, x * flare, y, z * flare);
        c.set('#8a664a').multiplyScalar(0.75 + noise3(a * 9, y * 3, 2) * 0.6);
        c.lerp(tint.set('#6a9a4a'), THREE.MathUtils.smoothstep(noise3(a * 2.5, y * 7, 5) - y * 0.55, 0.25, 0.55));
        c.toArray(colors, i * 3);
      }
      trunkGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      trunkGeo.computeVertexNormals();
    }
    const bark = canvasTexture(256, 256, (g, W, H) => {
      g.fillStyle = '#d0c8c0';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 420; i++) {
        const x = w.random() * W, y = w.random() * H, l = 18 + w.random() * 70;
        const v = w.random() < 0.6 ? 70 + w.random() * 70 : 215 + w.random() * 40;
        g.fillStyle = `rgba(${v},${v - 8},${v - 16},0.75)`;
        for (const dy of [-H, 0, H]) g.fillRect(x, y + dy, 2 + w.random() * 5, l);
      }
    }, [5, 7]);
    const barkMat = mat('#ffffff', { vertexColors: true, map: bark, realColor: '#ffffff', rough: 1 });
    const trunks = [], crowns = [], boughs = [];
    const greens = ['#ffffff', '#c8ffe8', '#e8ffc0', '#a8e8ff'];
    const giant = (x, z, radius, height) => {
      const base = ground(x, z) - 0.8;
      trunks.push({ x, y: base, z, sx: radius, sy: height, sz: radius, ry: rr(0, 6) });
      for (let k = 0; k < 6; k++) {
        const a = k * 1.25 + rr(0, 0.6), d = k ? rr(2.5, radius + 5.5) : 0;
        const size = k ? rr(1.8, 2.5) : rr(2.4, 3);
        const mid = base + height - (k ? rr(2, 9) : 0.5);
        const item = { x: x + Math.cos(a) * d, y: mid - size * 3.7, z: z + Math.sin(a) * d, s: size, ry: rr(0, 6), c: w.pick(greens) };
        if (!w.clear(item.x, mid, item.z, size * 2.4 + 2)) continue;
        crowns.push(item);
        if (!k) continue;
        // Une branche relie chaque bouquet de feuilles au tronc.
        const from = new THREE.Vector3(x, mid - rr(4, 7), z);
        const to = new THREE.Vector3(item.x, mid - 0.5, item.z);
        const dir = to.clone().sub(from);
        const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
        boughs.push({ x: from.x, y: from.y, z: from.z, rx: turn.x, ry: turn.y, rz: turn.z, sx: radius * 0.3, sy: dir.length(), sz: radius * 0.3 });
      }
    };

    // ---------- Le village perché ----------
    const lamp = mat('#ffd27a', { glow: [1.7, 2.6] });
    const roofTones = ['#a8483a', '#3a6a8a', '#8a5a9a', '#c08a2a'];
    const platforms = { '-1': [], 1: [] };
    let house = 0;
    for (let s = M('village', 4); s < M('mushrooms', 2); s += 17) {
      for (const side of [-1, 1]) {
        const at = w.beside(s + (side > 0 ? 8 : 0), side * rr(11, 14), 0);
        if (!flatClear(at.x, at.z, 8)) continue;
        const y = w.at(s).p.y - rr(1.5, 4);
        if (y < ground(at.x, at.z) + 2.5) continue;
        giant(at.x, at.z, rr(1.5, 2), rr(30, 40));
        const g = new THREE.Group();
        g.position.set(at.x, y, at.z);
        const road = w.at(s).p;
        g.rotation.y = Math.atan2(road.x - at.x, road.z - at.z);
        mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.45, 24), wood, { parent: g });
        mesh(new THREE.ConeGeometry(3.2, 3.4, 16).rotateX(Math.PI), dark, { parent: g, pos: [0, -1.9, 0] });
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 6), wood, { parent: g, pos: [Math.sin(a) * 4.45, 0.75, Math.cos(a) * 4.45] });
        }
        mesh(new THREE.TorusGeometry(4.45, 0.08, 6, 48).rotateX(Math.PI / 2), wood, { parent: g, pos: [0, 1.3, 0] });
        const hut = new THREE.Group();
        hut.position.set(0, 0.2, 2.1);
        mesh(new THREE.CylinderGeometry(1.7, 1.85, 2.5, 18), mat('#e8d8b8', { realColor: '#c8b490', rough: 0.95 }), { parent: hut, pos: [0, 1.25, 0] });
        mesh(new THREE.ConeGeometry(2.4, 2.2, 18), mat(roofTones[house % 4], { rough: 0.8 }), { parent: hut, pos: [0, 3.55, 0] });
        mesh(new THREE.BoxGeometry(0.9, 1.6, 0.2), dark, { parent: hut, pos: [0, 0.8, 1.76] });
        for (const a of [-0.85, 0.85]) mesh(new THREE.CircleGeometry(0.42, 16), lamp, { parent: hut, pos: [Math.sin(a) * 1.83, 1.55, Math.cos(a) * 1.83], rot: [0, a, 0], cast: false });
        g.add(hut);
        for (const a of [-1.2, 1.2]) mesh(new THREE.SphereGeometry(0.3, 10, 8), lamp, { parent: g, pos: [Math.sin(a) * 4.5, 1.65, Math.cos(a) * 4.5], cast: false });
        w.add(g);
        platforms[side].push(g.position.clone());
        g.userData.sight = 'Cabane perchée';
        house++;
      }
    }
    // Ponts de singe entre les plateformes voisines.
    for (const side of [-1, 1]) {
      const list = platforms[side];
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1], b = list[i];
        const length = a.distanceTo(b);
        if (length > 30) continue;
        const dir = b.clone().sub(a).normalize();
        const from = a.clone().addScaledVector(dir, 4.4), to = b.clone().addScaledVector(dir, -4.4);
        const steps = Math.floor(from.distanceTo(to) / 0.6);
        for (let k = 0; k <= steps; k++) {
          const t = k / Math.max(1, steps);
          const p = from.clone().lerp(to, t);
          p.y -= Math.sin(Math.PI * t) * 1.2;
          if (!w.clear(p.x, p.y, p.z, 2.6)) continue;
          mesh(new THREE.BoxGeometry(1.5, 0.12, 0.45), wood, { parent: w.scene, pos: p.toArray(), rot: [0, Math.atan2(dir.x, dir.z), 0] });
          if (k % 3 === 0) for (const x of [-0.75, 0.75]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5), dark, { parent: w.scene, pos: [p.x + dir.z * x, p.y + 0.55, p.z - dir.x * x] });
        }
      }
    }
    // Les autres géants de la forêt.
    let planted = 0;
    for (let i = 0; i < 900 && planted < 78; i++) {
      const s = rr(0, end);
      const p = w.beside(s, (w.random() < 0.5 ? -1 : 1) * rr(10, 75), 0);
      const radius = rr(1, 2.6);
      if (!outside(p.x, p.z, POND + 22) || !flatClear(p.x, p.z, radius * 2.5 + 3)) continue;
      giant(p.x, p.z, radius, rr(28, 46));
      planted++;
    }
    w.scatter(trunkGeo, barkMat, trunks, { cast: false });
    w.scatter(new THREE.CylinderGeometry(0.35, 1, 1, 7, 1, true).translate(0, 0.5, 0), wood, boughs, { cast: false });
    const oak = leafy(3), young = leafy(5);
    w.scatter(oak.crown, solid, crowns, { cast: false, sector: 130 });
    w.scatter(oak.leaves, leafPair(), crowns, { cast: false, sector: 130 });
    plantTrees(w, young, spotsNear(300, { near: 10, far: 75, gap: 8 }).map((p) => ({ x: p.x, y: p.y - 0.3, z: p.z, s: rr(0.8, 1.9), ry: rr(0, 6), c: w.pick(greens) })), { sector: 120 });
    plantTrees(w, young, w.along(240, { near: 70, far: 190, gap: 60 }).filter((p) => outside(p.x, p.z, POND + 30)).map((p) => ({ x: p.x, y: p.y - 0.5, z: p.z, s: rr(2, 4.2), ry: rr(0, 6), c: w.pick(greens) })), { sector: 260 });

    // ---------- Les arches de racines ----------
    const arch = (s, lean) => {
      const a = w.beside(s, -rr(6.5, 8), 0), b = w.beside(s + lean, rr(6.5, 8), 0);
      a.y = ground(a.x, a.z) - 0.8;
      b.y = ground(b.x, b.z) - 0.8;
      const top = w.at(s + lean / 2).p.clone();
      top.y += rr(5.6, 7.5);
      const c1 = a.clone().lerp(top, 0.35), c2 = b.clone().lerp(top, 0.35);
      c1.y = c2.y = top.y - 0.8;
      const curve = new THREE.CatmullRomCurve3([a, c1, top, c2, b]);
      const thick = rr(0.4, 0.7);
      const geo = new THREE.TubeGeometry(curve, 48, thick, 10);
      const gp = geo.attributes.position, gn = geo.attributes.normal;
      for (let i = 0; i < gp.count; i++) {
        const x = gp.getX(i), y = gp.getY(i), z = gp.getZ(i);
        const k = (noise3(x * 0.9, y * 0.9, z * 0.9) - 0.45) * thick * 1.3;
        gp.setXYZ(i, x + gn.getX(i) * k, y + gn.getY(i) * k, z + gn.getZ(i) * k);
      }
      geo.computeVertexNormals();
      strata(geo, ['#6a4a34', '#7c5a40', '#5c4a32'], 0.7, s);
      w.mesh(geo, solid);
      // Petites fleurs lumineuses le long de la racine.
      const buds = [];
      for (let k = 1; k < 10; k++) {
        const p = curve.getPoint(k / 10);
        buds.push({ x: p.x, y: p.y - 0.7, z: p.z, s: rr(0.14, 0.3), c: w.pick(['#ff9ad8', '#8affd8', '#ffe27a']) });
      }
      w.billboards(buds.map((p) => ({ ...p, w: 1.4, h: 1.4 })), { color: '#ffe8c0', shade: '#ffb060', opacity: 0.55, additive: true });
    };
    for (let s = M('roots', 4); s < M('village', -8); s += 11) arch(s, rr(-5, 5));
    for (let s = M('mushrooms', 40); s < M('mushrooms', 110); s += 34) arch(s, rr(-4, 4));

    // ---------- Champignons lumineux ----------
    const shroom = mushroomParts();
    const stemMat = mat('#f0e4d0', { realColor: '#d8ccb4', rough: 0.7 });
    const capColors = ['#d0246e', '#14a898', '#6a38d8', '#e06a10'];
    const capMats = capColors.map((c) => mat(c, { glow: [0.12, 0.5], rough: 0.4 }));
    const dotMat = mat('#fff2c8', { glow: [0.5, 1.3] });
    const groups = capColors.map(() => []), halos = capColors.map(() => []);
    const mushroom = (p, s) => {
      const k = Math.floor(w.random() * 4);
      groups[k].push({ x: p.x, y: p.y - 0.15 * s, z: p.z, s, ry: rr(0, 6), rx: rr(-0.1, 0.1), rz: rr(-0.1, 0.1) });
      if (s > 1.6) halos[k].push({ x: p.x, y: p.y + 2 * s, z: p.z, w: s * 4.6, h: s * 3 });
    };
    for (const p of spotsNear(150, { from: M('mushrooms', -10), to: M('castle', 20), near: 5, far: 30, gap: 5 })) {
      const s = rr(0.9, 3.6);
      if (w.clear(p.x, p.y + 3 * s, p.z, 1.8 * s + 4.5)) mushroom(p, s);
    }
    for (const p of spotsNear(420, { near: 4.5, far: 45, gap: 3.5 })) mushroom(p, rr(0.2, 0.7));
    capColors.forEach((color, k) => {
      w.scatter(shroom.stem, stemMat, groups[k], { cast: false });
      w.scatter(shroom.cap, capMats[k], groups[k]);
      w.scatter(shroom.dots, dotMat, groups[k], { cast: false });
      w.billboards(halos[k], { color, shade: color, opacity: 0.22, additive: true });
    });

    // ---------- Fougères, fleurs et rochers ----------
    w.scatter(fern(), leafPair('frond'), spotsNear(1500, { near: 3.6, far: 46, gap: 3 }).map((p) => ({ x: p.x, y: p.y - 0.1, z: p.z, s: rr(0.6, 1.7), ry: rr(0, 6) })), { cast: false, sector: 110 });
    // Fleurs à cinq pétales, cœur légèrement creusé.
    const shape = new THREE.Shape();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2, r = 0.07 + Math.abs(Math.sin(a * 2.5)) * 0.15;
      if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.moveTo(r, 0);
    }
    const flower = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
    for (const color of ['#ff9ad8', '#8ad8ff', '#ffe27a', '#d8a8ff']) {
      w.scatter(flower, mat(color, { glow: [0.35, 0.9], side: THREE.DoubleSide }), spotsNear(420, { near: 3.4, far: 34, gap: 2.6, up: [0.15, 0.5] }).map((p) => ({ x: p.x, y: p.y, z: p.z, s: rr(0.5, 1.4), ry: rr(0, 6) })), { cast: false, receive: false, sector: 110 });
    }
    const stone = strata(boulder(83, 3).clone(), ['#5a6258', '#48604a', '#6a6a60'], 1.4);
    w.scatter(stone, solid, spotsNear(200, { near: 6, far: 60, gap: 6, up: [-0.4, 0.2] }).map((p) => ({ x: p.x, y: p.y, z: p.z, ry: rr(0, 6), s: 0.4 + Math.pow(w.random(), 3) * 3 })), { cast: false });

    // Rais de lumière et brume au ras du sol.
    const shafts = spotsNear(70, { near: 9, far: 45, gap: 8 }).map((p) => ({ x: p.x, y: p.y + 14, z: p.z, w: rr(2.5, 5), h: rr(24, 34) }));
    const rays = w.billboards(shafts, { color: '#fff0c8', shade: '#c8ffe0', opacity: 0.07, additive: true });
    const mist = w.billboards(spotsNear(130, { near: 6, far: 60, gap: 6 }).map((p) => ({ x: p.x, y: p.y + 1, z: p.z, w: rr(14, 30), h: rr(3, 6) })), { color: '#d8f0e8', shade: '#90b8b0', opacity: 0.2 });
    w.animate((dt, time) => (mist.position.x = Math.sin(time * 0.06) * 5));

    // ---------- L'étang, le château et les licornes ----------
    const water = new THREE.Mesh(new THREE.CircleGeometry(POND + 4, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a5a7a', roughness: 0.08, metalness: 0.75 }));
    water.position.set(heart.x, level, heart.z);
    water.receiveShadow = true;
    w.add(water);
    const palace = castle({ wall: '#b8accc', roof: '#7a48b8', window: '#ffd98a' });
    palace.scale.setScalar(1.25);
    palace.position.set(heart.x, level + 2, heart.z);
    const gate = w.at(M('castle', 40)).p;
    palace.rotation.y = Math.atan2(gate.x - heart.x, gate.z - heart.z);
    w.add(palace);
    palace.userData.sight = 'Château des fées';
    w.billboards([{ x: heart.x, y: level + 20, z: heart.z, w: 70, h: 52 }], { color: '#ffd8a8', shade: '#c890ff', opacity: 0.2, additive: true, fog: false });
    const lily = [];
    for (let i = 0; i < 90; i++) {
      const a = rr(0, 6.3), r = rr(15, POND - 1);
      lily.push({ x: heart.x + Math.cos(a) * r, y: level + 0.06, z: heart.z + Math.sin(a) * r, s: rr(0.5, 1.3), ry: rr(0, 6) });
    }
    w.scatter(new THREE.CircleGeometry(0.8, 14, 0.3, 5.7).rotateX(-Math.PI / 2), mat('#3f9a4a', { rough: 0.6 }), lily, { cast: false });
    w.scatter(new THREE.OctahedronGeometry(0.3, 0).scale(1, 0.7, 1), mat('#ffc0e0', { glow: [1.2, 2.2] }), lily.filter((_, i) => i % 3 === 0).map((l) => ({ ...l, y: level + 0.25 })), { cast: false });

    const unicorns = [];
    const manes = ['#ff9ad8', '#8ad8ff', '#c8a0ff', '#ffe27a', '#8affc8'];
    for (let i = 0; i < 5; i++) {
      const h = new Horse({ coat: '#f6f2ff', mane: manes[i], unicorn: true });
      h.group.scale.setScalar(1.35);
      w.add(h.group);
      unicorns.push({ h, a: (i / 5) * Math.PI * 2 + rr(-0.2, 0.2), r: POND + 3 + (i % 2) * 2.5 });
      h.group.userData.sight = 'Licorne';
    }
    w.animate((dt, time) => {
      for (const u of unicorns) {
        const a = u.a + time * 0.055;
        const x = heart.x + Math.cos(a) * u.r, z = heart.z + Math.sin(a) * u.r;
        u.h.group.position.set(x, Math.max(level, ground(x, z)) - 0.05, z);
        u.h.group.rotation.y = -a;
        u.h.gait(time * 1.9 + u.a * 3, 0.32, time + u.a);
      }
    });

    // Lanternes volantes qui montent autour du château.
    const flying = Array.from({ length: 170 }, () => ({ a: rr(0, 6.3), r: 9 + Math.pow(w.random(), 0.7) * 44, k: w.random(), v: rr(0.012, 0.028) }));
    const lanterns = w.billboards(flying.map(() => ({ x: heart.x, y: -40, z: heart.z, w: 1.1, h: 1.45 })), { color: '#ffe6a8', shade: '#ff8a2a', opacity: 0.95, additive: true, fog: false });
    w.animate((dt, time, world) => {
      const at = lanterns.geometry.attributes.offset;
      lanterns.visible = world.s > M('castle', -90);
      flying.forEach((f, i) => {
        const t = (f.k + time * f.v) % 1;
        const a = f.a + Math.sin(time * 0.2 + f.k * 9) * 0.12;
        at.setXYZ(i, heart.x + Math.cos(a) * f.r, level + 1 + t * 62, heart.z + Math.sin(a) * f.r);
      });
      at.needsUpdate = true;
    });

    // ---------- Lucioles et papillons ----------
    w.particles({ count: 650, box: 46, color: '#e8ff8a', size: 0.2, fall: -0.12, sway: 1.1, opacity: 0.95, additive: true });
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, 0.55, 0, 0.42, 0.34, 0, -0.04, 0, 0, 0.14, 0.34, 0, -0.04, 0, 0, -0.14, 0.34, 0, -0.04, 0.36, 0, -0.34, 0, 0, -0.14], 3));
    wing.computeVertexNormals();
    const swarm = spotsNear(90, { from: 20, to: end - 30, near: 3, far: 11, gap: 2.6, onGround: false, up: [-1, 3] }).map((p) => ({ p, ph: rr(0, 6.3), r: rr(0.6, 2.2) }));
    const wings = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, toneMapped: false }), swarm.length * 2);
    wings.frustumCulled = false;
    swarm.forEach((b, i) => {
      tint.set(w.pick(['#7affd8', '#ff9ad8', '#ffe27a', '#9ac8ff']));
      wings.setColorAt(i * 2, tint);
      wings.setColorAt(i * 2 + 1, tint);
    });
    w.add(wings);
    const body = new THREE.Object3D(), half = new THREE.Object3D();
    body.add(half);
    w.animate((dt, time) => {
      swarm.forEach((b, i) => {
        const t = time * 0.7 + b.ph;
        body.position.set(b.p.x + Math.cos(t) * b.r, b.p.y + Math.sin(t * 2.3) * 0.5, b.p.z + Math.sin(t * 1.4) * b.r);
        body.rotation.y = -t;
        const beat = Math.sin(time * 14 + b.ph) * 1.05;
        for (const side of [0, 1]) {
          half.rotation.z = side ? Math.PI - beat : beat;
          body.updateMatrixWorld(true);
          wings.setMatrixAt(i * 2 + side, half.matrixWorld);
        }
      });
      wings.instanceMatrix.needsUpdate = true;
    });

    w.hoops([120, 150, 180].map((o) => M('castle', o)), ['#ffd27a', '#ff9ad8', '#8affd8'], { radius: 3.7, glow: [1.6, 2.6] });

    // ---------- Du couchant à la nuit magique ----------
    const u = w.sky.uniforms;
    const c = (x) => new THREE.Color(x);
    const moods = {
      sunset: { top: c('#2a3a7a'), hor: c('#f0a878'), bot: c('#3a5a48'), fog: c('#8a9a8a'), sun: c('#ffc890'), sunI: 2.6, hemi: 1.7, stars: 0, clouds: 0.25, rays: 0.1 },
      twilight: { top: c('#161a52'), hor: c('#3a8a9a'), bot: c('#14302a'), fog: c('#2a5a62'), sun: c('#a8c8ff'), sunI: 1.9, hemi: 1.75, stars: 0.6, clouds: 0.2, rays: 0.06 },
      magic: { top: c('#10093a'), hor: c('#7a3a9a'), bot: c('#1a1440'), fog: c('#3a2a66'), sun: c('#d8c0ff'), sunI: 2.0, hemi: 1.9, stars: 1.1, clouds: 0.15, rays: 0.035 },
    };
    const plan = [[0, 'sunset'], [M('village', 90), 'sunset'], [M('mushrooms', 60), 'twilight'], [M('castle', -20), 'twilight'], [M('castle', 110), 'magic'], [end, 'magic']];
    const night = new THREE.Color();
    w.onCamera = () => {
      const s = w.s;
      let i = 0;
      while (i < plan.length - 2 && s > plan[i + 1][0]) i++;
      const a = moods[plan[i][1]], b = moods[plan[i + 1][1]];
      const t = THREE.MathUtils.smoothstep(s, plan[i][0], plan[i + 1][0]);
      const mix = (key) => THREE.MathUtils.lerp(a[key], b[key], t);
      const dusk = w.dusk;
      night.setRGB(1 - 0.55 * dusk, 1 - 0.5 * dusk, 1 - 0.3 * dusk);
      for (const key of ['top', 'hor', 'bot']) u[key].value.copy(a[key]).lerp(b[key], t);
      w.scene.fog.color.copy(a.fog).lerp(b.fog, t).multiply(night);
      w.sun.color.copy(a.sun).lerp(b.sun, t);
      w.sun.intensity = mix('sunI') * (1 - 0.55 * dusk);
      w.hemi.intensity = mix('hemi') * (1 - 0.3 * dusk);
      u.stars.value = Math.max(mix('stars'), dusk);
      u.clouds.value = mix('clouds') * (1 - dusk);
      u.night.value = dusk * 0.5;
      rays.material.uniforms.opacity.value = mix('rays') * (1 - dusk * 0.6);
    };
  },
};
