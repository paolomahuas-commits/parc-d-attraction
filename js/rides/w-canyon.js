// Canyon du Far West : ville fantôme, mesas, train à vapeur, chevaux au galop, mine et arches.
import { THREE, mat, mesh, mergeGeometries, rocky, noise3, canvasTexture, RoundedBoxGeometry } from '../core.js';
import { Horse } from '../horse.js';
import { boulder, cactus, strata, paint } from './props.js';
import { canyon } from './tracks.js';
import { dress } from './dress.js';

const UP = new THREE.Vector3(0, 1, 0);

export default {
  id: 'canyon',
  name: 'Le Canyon du Far West',
  about: 'Ville fantôme, train à vapeur, chevaux au galop, mine d’or et arches de pierre.',
  track: canyon,
  theme: {
    seed: 61, rail: '#c2562a', spine: '#5a3a26', realRail: '#8a3a1c', realSpine: '#3f2a1c', accent: '#7a3a1c',
    arch: 'mine', train: 'locomotive', trail: 'vapeur', beads: ['#ffb040', '#ffd890'],
    cars: ['#c2562a', '#e8b25a', '#7a4a2a', '#e8b25a', '#c2562a'], real: { paint: '#7a3018', accent: '#c99a4a' },
  },
  look: {
    top: '#3a6cb4', hor: '#f4c08a', bot: '#c88a5a', sun: '#ffd09a', dir: [-0.6, 0.3, 0.55], sunI: 3.3,
    hs: '#cfe0ff', hg: '#a8633a', hi: 0.9, fog: '#e8b890', near: 130, far: 700, env: 0.55, exposure: 0.95, bloom: 0.35, clouds: 0.45, glow: 0.3,
  },
  zones: [
    { mark: 'town', name: 'La ville fantôme' }, { mark: 'mesas', name: 'Les grandes mesas' }, { mark: 'train', name: 'La course contre le train' },
    { mark: 'mine', name: 'La mine d’or' }, { mark: 'arches', name: 'Les arches de pierre' }, { mark: 'drop', name: 'La chute du canyon' },
  ],
  ambience: { wind: 0.03, birds: false },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const end = w.track.length;
    const M = (n, plus = 0) => w.mark(n, plus);

    // ---------- Le chemin de fer longe la voie dans la course ----------
    const t0 = M('train', 35), t1 = M('mine', -8);
    const railway = [];
    for (let s = t0 - 90; s <= t1 + 60; s += 6) {
      const c = w.beside(Math.min(Math.max(s, t0), t1), 17, 0);
      if (s < t0 || s > t1) {
        const edge = s < t0 ? t0 : t1;
        const yaw = w.heading(edge);
        c.x += Math.sin(yaw) * (s - edge);
        c.z += Math.cos(yaw) * (s - edge);
      }
      railway.push(c);
    }
    let level = Infinity;
    for (let s = t0; s <= t1; s += 4) level = Math.min(level, w.at(s).p.y);
    level -= 2.2;
    for (const p of railway) p.y = level;
    const curve = new THREE.CatmullRomCurve3(railway, false, 'catmullrom', 0.2);
    const railLength = curve.getLength();
    const samples = curve.getSpacedPoints(Math.ceil(railLength / 4));
    const nearRailway = (x, z) => {
      let best = 1e9;
      for (const p of samples) best = Math.min(best, Math.hypot(p.x - x, p.z - z));
      return best;
    };

    const bed = (x, z) => w.contour(x, z, 9, -6, 40) + (noise3(x * 0.02, 0, z * 0.02) - 0.5) * 6 + (noise3(x * 0.09, 2, z * 0.09) - 0.5) * 1.6;
    const ground = w.terrain({
      cell: 6, margin: 160, clearance: 3.5, flat: 6, slope: 0.85,
      height: (x, z) => {
        let h = bed(x, z);
        // Plateaux en gradins au loin : les parois du canyon.
        const flat = w.nearestFlat(x, z, 46);
        if (flat === null) {
          const m = noise3(x * 0.011 + 3, 5, z * 0.011);
          h += THREE.MathUtils.smoothstep(m, 0.52, 0.56) * 17 + THREE.MathUtils.smoothstep(m, 0.62, 0.66) * 15;
        }
        const d = nearRailway(x, z);
        if (d < 18) h = THREE.MathUtils.lerp(level - 0.55, h, THREE.MathUtils.smoothstep(d, 5, 18));
        return h;
      },
      color: (c, x, y, z, ny) => {
        c.set('#d8954e').lerp(new THREE.Color('#e8b878'), noise3(x * 0.04, 1, z * 0.04));
        c.lerp(new THREE.Color('#b86a34'), THREE.MathUtils.smoothstep(noise3(x * 0.012, 9, z * 0.012), 0.5, 0.7));
        if (ny < 0.86) {
          const band = Math.abs(y * 0.23 + noise3(x * 0.03, y * 0.05, z * 0.03) * 2);
          const strip = new THREE.Color(['#a8452a', '#c86a36', '#8a3a26', '#d88a4a', '#b0582e'][Math.floor(band) % 5]);
          c.lerp(strip, Math.min(1, (0.86 - ny) * 6));
        }
      },
    });

    // ---------- Matières ----------
    const rockMat = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 });
    const timber = mat('#8a5c38', { realColor: '#6a462c', rough: 0.95 });
    const dark = mat('#3a2a20', { rough: 0.9 });
    const iron = mat('#4a4a52', { realColor: '#34343a', rough: 0.45, metal: 0.8 });
    const lamp = mat('#ffd27a', { glow: [1.6, 2.6] });

    // ---------- La ville fantôme ----------
    const signs = ['SALOON', 'BANQUE', 'HÔTEL', 'SHÉRIF', 'ÉPICERIE', 'FORGE', 'POSTE', 'BARBIER'];
    const paints = ['#b8704a', '#8a9a7a', '#c8a06a', '#7a8aa8', '#a85a4a', '#d0b890'];
    const panel = (text) => canvasTexture(512, 128, (g, W, H) => {
      g.fillStyle = '#f0e0bc';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#5a3420';
      g.lineWidth = 10;
      g.strokeRect(8, 8, W - 16, H - 16);
      g.fillStyle = '#5a3420';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 74px Georgia, serif';
      g.fillText(text, W / 2, H / 2 + 4, W - 60);
    });
    let n = 0;
    for (let s = M('town', 12); s < M('town', 66) + 60; s += 11) {
      for (const side of [-1, 1]) {
        const p = w.beside(s, side * rr(10, 12.5), 0);
        p.y = ground(p.x, p.z) - 0.15;
        if (!w.clear(p.x, p.y + 4, p.z, 7)) continue;
        const g = new THREE.Group();
        g.position.copy(p);
        const near = w.at(s).p;
        g.rotation.y = Math.atan2(near.x - p.x, near.z - p.z);
        const h = rr(3.6, 5.4), W = rr(6, 8);
        const wall = mat(paints[n % paints.length], { realColor: paints[n % paints.length], rough: 0.95 });
        mesh(new THREE.BoxGeometry(W, h, 5.5), wall, { parent: g, pos: [0, h / 2, -2.8] });
        mesh(new THREE.BoxGeometry(W, h + 1.9, 0.25), wall, { parent: g, pos: [0, (h + 1.9) / 2, 0] });
        mesh(new THREE.BoxGeometry(W + 0.4, 0.3, 0.6), dark, { parent: g, pos: [0, h + 2, 0] });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.78, W * 0.19), new THREE.MeshStandardMaterial({ map: panel(signs[n % signs.length]), roughness: 0.8 }));
        sign.position.set(0, h + 0.9, 0.14);
        g.add(sign);
        mesh(new THREE.BoxGeometry(W + 0.6, 0.25, 2.2), timber, { parent: g, pos: [0, 0.14, 1.1] });
        mesh(new THREE.BoxGeometry(W + 0.6, 0.18, 2.3), timber, { parent: g, pos: [0, 2.9, 1.15], rot: [0.14, 0, 0] });
        for (const x of [-W / 2 + 0.2, 0, W / 2 - 0.2]) mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 8), timber, { parent: g, pos: [x, 1.5, 2.1] });
        mesh(new THREE.BoxGeometry(1.2, 2.1, 0.12), dark, { parent: g, pos: [0, 1.3, 0.18] });
        for (const x of [-W * 0.3, W * 0.3]) {
          mesh(new THREE.BoxGeometry(1.3, 1.2, 0.1), lamp, { parent: g, pos: [x, 1.8, 0.16], cast: false });
          mesh(new THREE.BoxGeometry(0.1, 1.3, 0.14), dark, { parent: g, pos: [x, 1.8, 0.18] });
          mesh(new THREE.BoxGeometry(1.4, 0.1, 0.14), dark, { parent: g, pos: [x, 1.8, 0.18] });
        }
        w.add(g);
        n++;
      }
    }
    // Château d'eau et éoliennes de puisage.
    const tower = w.away(M('town', 90), -21, 0, 12);
    tower.y = ground(tower.x, tower.z);
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) mesh(new THREE.CylinderGeometry(0.22, 0.26, 10, 8), timber, { parent: w.scene, pos: [tower.x + x, tower.y + 4.5, tower.z + z], rot: [z * 0.05, 0, -x * 0.05] });
    mesh(new THREE.CylinderGeometry(3.2, 3.2, 5, 18), timber, { parent: w.scene, pos: [tower.x, tower.y + 12, tower.z] });
    mesh(new THREE.ConeGeometry(3.7, 2, 18), dark, { parent: w.scene, pos: [tower.x, tower.y + 15.5, tower.z] });
    for (const y of [10, 12, 14]) mesh(new THREE.TorusGeometry(3.22, 0.09, 6, 32).rotateX(Math.PI / 2), iron, { parent: w.scene, pos: [tower.x, tower.y + y, tower.z] });
    const wheels = [];
    for (const [s, side] of [[M('town', 30), -26], [M('mesas', 100), 28], [M('arches', 60), -30]]) {
      const p = w.away(s, side, 0, 14);
      p.y = ground(p.x, p.z);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.CylinderGeometry(0.1, 0.14, 11.4, 6), timber, { parent: w.scene, pos: [p.x + x * 0.8, p.y + 5.5, p.z + z * 0.8], rot: [z * 0.07, 0, -x * 0.07] });
      const wheel = new THREE.Group();
      for (let i = 0; i < 12; i++) mesh(new THREE.BoxGeometry(0.55, 2.3, 0.05).translate(0, 1.7, 0), iron, { parent: wheel, rot: [0, 0.3, (i * Math.PI) / 6] });
      mesh(new THREE.TorusGeometry(2.5, 0.07, 6, 40), iron, { parent: wheel });
      wheel.position.set(p.x, p.y + 11.4, p.z);
      w.add(wheel);
      wheels.push(wheel);
    }
    w.animate((dt) => {
      for (const wheel of wheels) wheel.rotation.z += dt * 1.6;
    });

    // ---------- Cactus, rochers, buissons ----------
    const green = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.85 });
    const saguaro = paint(cactus(), '#4f7a34');
    const spots = (count, options, scale) => w.along(count, options).filter((p) => nearRailway(p.x, p.z) > 6).map((p) => ({ x: p.x, y: p.y - 0.2, z: p.z, ry: rr(0, 6), s: rr(...scale) }));
    w.scatter(saguaro, green, spots(520, { from: M('mesas', -40), near: 6, far: 90, gap: 6 }, [0.6, 1.5]));
    const bush = paint(rocky(new THREE.IcosahedronGeometry(0.7, 1), 0.9, 3, 5).scale(1, 0.7, 1), '#8a8a3e');
    w.scatter(bush, green, spots(1400, { near: 4, far: 70, gap: 3.5 }, [0.4, 1.4]), { cast: false, sector: 140 });
    const stone = strata(boulder(41, 3).clone(), ['#b0603a', '#c87a44', '#9a4a2e'], 2.6);
    w.scatter(stone, rockMat, spots(360, { near: 7, far: 90, gap: 7 }, [0.5, 4]).map((p) => ({ ...p, rx: rr(-0.3, 0.3) })), { cast: false });

    // ---------- Les mesas ----------
    const mesa = strata(rocky(new THREE.CylinderGeometry(0.72, 1.05, 1, 22, 14), 0.22, 3.4, 12).translate(0, 0.5, 0), ['#b0522e', '#cc7438', '#93412a', '#d8925a', '#a85030'], 9);
    const tops = strata(rocky(new THREE.CylinderGeometry(0.5, 0.95, 1, 14, 10), 0.5, 2.8, 30).translate(0, 0.5, 0), ['#b85a30', '#d07c40', '#9a462a'], 8);
    const giants = w.along(70, { from: M('town', 100), near: 48, far: 190, gap: 48 }).filter((p) => nearRailway(p.x, p.z) > 40).map((p) => ({ x: p.x, y: p.y - 4, z: p.z, sx: rr(16, 34), sy: rr(24, 70), sz: rr(16, 34), ry: rr(0, 6) }));
    w.scatter(mesa, rockMat, giants, { cast: false, sector: 240 });
    const needles = w.along(130, { from: M('mesas', -20), to: M('mine'), near: 17, far: 80, gap: 14 }).filter((p) => nearRailway(p.x, p.z) > 14).map((p) => ({ x: p.x, y: p.y - 2, z: p.z, sx: rr(3, 8), sy: rr(10, 34), sz: rr(3, 8), ry: rr(0, 6) }));
    w.scatter(tops, rockMat, needles, { cast: false });
    w.scatter(tops, rockMat, w.along(70, { from: M('arches', -40), near: 20, far: 90, gap: 15 }).map((p) => ({ x: p.x, y: p.y - 2, z: p.z, sx: rr(4, 10), sy: rr(14, 46), sz: rr(4, 10), ry: rr(0, 6) })), { cast: false });
    w.scatter(mesa, rockMat, w.along(90, { near: 200, far: 380, gap: 190 }).map((p) => ({ x: p.x, y: p.y - 8, z: p.z, sx: rr(35, 90), sy: rr(30, 90), sz: rr(35, 90), ry: rr(0, 6) })), { cast: false, receive: false, sector: 400 });

    // ---------- Le train à vapeur ----------
    const ties = [];
    for (let d = 0; d < railLength; d += 1.4) {
      const u = d / railLength;
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      ties.push({ x: p.x, y: level - 0.42, z: p.z, ry: Math.atan2(t.x, t.z) });
    }
    w.scatter(new THREE.BoxGeometry(3, 0.18, 0.5), dark, ties, { cast: false });
    for (const side of [-0.9, 0.9]) {
      const points = [];
      for (let d = 0; d <= railLength; d += 3) {
        const u = Math.min(1, d / railLength);
        const p = curve.getPointAt(u), t = curve.getTangentAt(u);
        points.push(new THREE.Vector3(p.x + t.z * side, level - 0.24, p.z - t.x * side));
      }
      w.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 2, 0.09, 6), iron, { cast: false });
    }
    const red = mat('#b0303a', { rough: 0.45, metal: 0.4 });
    const black = mat('#24262e', { realColor: '#1c1d22', rough: 0.35, metal: 0.7 });
    const brass = mat('#e8b84a', { realColor: '#c99a3a', rough: 0.25, metal: 0.95 });
    const spinning = [];
    const addWheels = (g, list, r) => {
      for (const z of list) for (const x of [-1, 1]) {
        const wheel = new THREE.Group();
        wheel.position.set(x * 1.05, r, z);
        mesh(new THREE.TorusGeometry(r - 0.1, 0.11, 8, 24).rotateY(Math.PI / 2), black, { parent: wheel });
        for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.08, r * 1.8, 0.1), red, { parent: wheel, rot: [(i * Math.PI) / 4, 0, 0] });
        mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 10).rotateZ(Math.PI / 2), brass, { parent: wheel });
        g.add(wheel);
        spinning.push({ wheel, r });
      }
    };
    const loco = new THREE.Group();
    mesh(new THREE.CylinderGeometry(1.05, 1.05, 4.6, 24).rotateX(Math.PI / 2), black, { parent: loco, pos: [0, 2.3, 1.2] });
    for (const z of [-0.4, 1.2, 2.8]) mesh(new THREE.TorusGeometry(1.07, 0.07, 6, 32), brass, { parent: loco, pos: [0, 2.3, z] });
    mesh(new THREE.CylinderGeometry(0.34, 0.25, 1.3, 16), black, { parent: loco, pos: [0, 3.9, 2.9] });
    mesh(new THREE.CylinderGeometry(0.62, 0.36, 0.55, 16), black, { parent: loco, pos: [0, 4.8, 2.9] });
    mesh(new THREE.SphereGeometry(0.42, 14, 10), brass, { parent: loco, pos: [0, 3.4, 1.2] });
    mesh(new THREE.BoxGeometry(2.4, 2.6, 2.4), red, { parent: loco, pos: [0, 2.9, -2.2] });
    mesh(new RoundedBoxGeometry(2.8, 0.3, 3, 2, 0.12), black, { parent: loco, pos: [0, 4.35, -2.2] });
    for (const x of [-1.22, 1.22]) mesh(new THREE.BoxGeometry(0.06, 0.95, 1.3), lamp, { parent: loco, pos: [x, 3.3, -2.2], cast: false });
    mesh(new THREE.BoxGeometry(2.2, 0.4, 7.4), black, { parent: loco, pos: [0, 1.15, 0] });
    mesh(new THREE.ConeGeometry(1.3, 1.6, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).scale(1, 0.55, 1), red, { parent: loco, pos: [0, 0.75, 4.3] });
    mesh(new THREE.SphereGeometry(0.34, 12, 10), mat('#fff2c0', { glow: [2.4, 3] }), { parent: loco, pos: [0, 2.5, 3.6], cast: false });
    addWheels(loco, [-2.4, -0.7], 0.85);
    addWheels(loco, [1.5, 2.9], 0.55);
    const wagon = (color, load) => {
      const g = new THREE.Group();
      mesh(new THREE.BoxGeometry(2.3, 0.35, 5.4), black, { parent: g, pos: [0, 1.1, 0] });
      const body = mat(color, { realColor: color, rough: 0.85 });
      if (load) {
        mesh(new THREE.BoxGeometry(2.4, 1, 5), body, { parent: g, pos: [0, 1.8, 0] });
        mesh(rocky(new THREE.SphereGeometry(1.25, 14, 10), 0.5, 3, load), load === 1 ? black : brass, { parent: g, pos: [0, 2.3, 0], scale: [0.9, 0.6, 1.8] });
      } else {
        mesh(new THREE.BoxGeometry(2.4, 2.2, 5), body, { parent: g, pos: [0, 2.4, 0] });
        mesh(new THREE.CylinderGeometry(1.35, 1.35, 5.2, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.4, 1), dark, { parent: g, pos: [0, 3.5, 0] });
        for (const x of [-1.22, 1.22]) for (const z of [-1.5, 0, 1.5]) mesh(new THREE.BoxGeometry(0.05, 0.8, 0.9), lamp, { parent: g, pos: [x, 2.7, z], cast: false });
      }
      addWheels(g, [-1.8, 1.8], 0.55);
      return g;
    };
    const cars = [loco, wagon('#7a4a2a', 1), wagon('#2f6a5a', 0), wagon('#a8582e', 0), wagon('#7a4a2a', 2)];
    const gaps = [0, 6.6, 12.6, 18.6, 24.6];
    for (const car of cars) w.add(car);
    cars[0].userData.sight = 'Train à vapeur';
    const puffs = Array.from({ length: 22 }, (_, i) => ({ x: 0, y: -50, z: 0, s: 1, k: i / 22 }));
    const steam = w.billboards(puffs, { color: '#f4ece4', shade: '#b8aca4', opacity: 0.85 });
    const offsets = steam.geometry.attributes.offset, sizes = steam.geometry.attributes.size;
    const startD = railway[0].distanceTo(curve.getPointAt(0)) + 30;
    let trainD = startD, honked = false;
    const stack = new THREE.Vector3();
    const release = [];
    w.animate((dt, time, world) => {
      // Le train part quand le manège arrive et reste à sa hauteur.
      let speed = 3;
      if (world.s > t0 - 130 && world.s < t1 + 40) {
        const u = THREE.MathUtils.clamp((world.s - (t0 - 90)) / (t1 + 60 - (t0 - 90)), 0, 1);
        const wanted = u * railLength + 6;
        speed = THREE.MathUtils.clamp((wanted - trainD) * 0.9 + 9, 0, 24);
        if (!honked && world.s > t0) {
          honked = true;
          if (world.audible) world.onWhistle?.();
        }
      } else {
        honked = false;
        if (world.s < t0 - 130) trainD = startD;
      }
      trainD = Math.min(railLength - 2, trainD + speed * dt * world.speedFactor);
      cars.forEach((car, i) => {
        const u = THREE.MathUtils.clamp((trainD - gaps[i]) / railLength, 0, 1);
        const p = curve.getPointAt(u), t = curve.getTangentAt(u);
        car.position.set(p.x, level - 0.15, p.z);
        car.rotation.y = Math.atan2(t.x, t.z);
      });
      for (const s of spinning) s.wheel.rotation.x += (speed * dt) / s.r;
      stack.set(0, 5.2, 2.9).applyEuler(loco.rotation).add(loco.position);
      puffs.forEach((q, i) => {
        const t = (q.k + time * 0.55) % 1;
        if (release[i] === undefined || t < release[i].t) release[i] = { p: stack.clone(), t };
        release[i].t = t;
        const p = release[i].p;
        offsets.setXYZ(i, p.x + t * 2.4, p.y + t * 9, p.z + t * 1.2);
        const size = (1 + t * 6.5) * Math.min(1, (1 - t) * 2.5);
        sizes.setXY(i, size, size * 0.8);
      });
      offsets.needsUpdate = sizes.needsUpdate = true;
    });

    // ---------- Les chevaux au galop ----------
    const horses = [];
    const herd = (s, side, count, coats) => {
      for (let i = 0; i < count; i++) {
        const h = new Horse({ coat: coats[i % coats.length], mane: i % 3 === 2 ? '#e8dcc0' : '#1f140c', sock: i % 2 ? '#efe6d8' : null });
        h.group.scale.setScalar(rr(1.1, 1.3));
        w.add(h.group);
        horses.push({ h, s: s + rr(-13, 13), side: side + rr(-4, 4), ph: rr(0, 6), dist: 0, speed: rr(7.5, 10) });
        h.group.userData.sight = 'Cheval sauvage';
      }
    };
    const coats = ['#8a5230', '#4a2c1a', '#c89a66', '#e8e0d0', '#2a1c14', '#a86a3a'];
    herd(M('mesas', 70), -15, 7, coats);
    herd(M('mesas', 150), 17, 5, coats.slice(2));
    herd(M('drop', 190), -16, 7, coats);
    w.animate((dt, time, world) => {
      for (const k of horses) {
        // La harde s'élance quand le manège approche, et se replace ensuite.
        const gap = k.s - world.s;
        const running = gap < 90 && gap > -130;
        if (running) k.dist += k.speed * dt * world.speedFactor;
        else if (gap > 200 || world.wait > 0) k.dist = 0;
        k.dist = Math.min(k.dist, 120);
        const moving = running && k.dist < 120;
        const at = k.s + k.dist;
        const p = w.beside(Math.min(at, end - 1), k.side, 0);
        k.h.group.position.set(p.x, ground(p.x, p.z) - 0.05, p.z);
        k.h.group.rotation.y = w.heading(Math.min(at, end - 1));
        k.h.gait(moving ? k.dist * 1.25 + k.ph : k.ph, moving ? 1 : 0, time + k.ph);
      }
    });

    // Virevoltants qui roulent au vent.
    const tumbleGeo = paint(new THREE.IcosahedronGeometry(0.6, 1), '#a8844a');
    const wire = new THREE.MeshStandardMaterial({ vertexColors: true, wireframe: true, roughness: 1 });
    const weeds = w.along(34, { near: 5, far: 30, gap: 4 }).map((p) => ({ p, ph: rr(0, 6), v: rr(2, 5), s: rr(0.6, 1.3) }));
    const tumble = new THREE.InstancedMesh(tumbleGeo, wire, weeds.length);
    tumble.frustumCulled = false;
    w.add(tumble);
    const dummy = new THREE.Object3D();
    w.animate((dt, time) => {
      weeds.forEach((k, i) => {
        const d = ((time * k.v + k.ph * 9) % 26) - 13;
        const x = k.p.x + d, z = k.p.z + Math.sin(k.ph + d * 0.2) * 2;
        dummy.position.set(x, ground(x, z) + 0.55 * k.s + Math.abs(Math.sin(time * 4 + k.ph)) * 0.4, z);
        dummy.rotation.set(0, k.ph, -time * k.v * 1.6);
        dummy.scale.setScalar(k.s);
        dummy.updateMatrix();
        tumble.setMatrixAt(i, dummy.matrix);
      });
      tumble.instanceMatrix.needsUpdate = true;
    });

    // Vautours.
    const vulture = new THREE.BufferGeometry();
    vulture.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.6, -2.4, 0.15, 0, 0, 0, -0.3, 0, 0, 0.6, 0, 0, -0.3, 2.4, 0.15, 0, 0, 0, -0.3, -0.45, 0, -1.1, 0.45, 0, -1.1], 3));
    vulture.computeVertexNormals();
    const birds = new THREE.InstancedMesh(vulture, new THREE.MeshStandardMaterial({ color: '#2a2018', side: THREE.DoubleSide, roughness: 0.9 }), 15);
    birds.frustumCulled = false;
    w.add(birds);
    const perches = [M('mesas', 120), M('arches', 60), M('drop', -30)].map((s) => w.at(s).p.clone());
    w.animate((dt, time) => {
      for (let i = 0; i < 15; i++) {
        const c = perches[i % 3], a = time * 0.16 + i * 1.3, r = 18 + (i % 5) * 7;
        dummy.position.set(c.x + Math.cos(a) * r, c.y + 17 + (i % 4) * 4 + Math.sin(time + i), c.z + Math.sin(a) * r);
        dummy.rotation.set(0, -a, -0.25 + Math.sin(time * 2 + i) * 0.1);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        birds.setMatrixAt(i, dummy.matrix);
      }
      birds.instanceMatrix.needsUpdate = true;
    });

    // ---------- La mine ----------
    const m0 = M('mine', 34), m1 = M('mine', 196);
    const rockWall = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1, side: THREE.DoubleSide, emissive: '#3a1c0e', glow: [0.35, 0.4] });
    const gallery = w.tunnel(m0, m1, rockWall, { radius: 5.4, bumps: 0.45, sides: 24, step: 1.2, lift: 1.3, floor: -3 });
    // Veines et éclats dans la roche.
    const points = gallery.geometry.attributes.position;
    const tones = new Float32Array(points.count * 3);
    const tone = new THREE.Color();
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
      tone.set('#7a4630').lerp(new THREE.Color('#b87a4a'), THREE.MathUtils.smoothstep(noise3(x * 0.2, y * 0.9, z * 0.2), 0.45, 0.7));
      tone.multiplyScalar(0.55 + noise3(x * 0.8, y * 0.8, z * 0.8) * 0.85);
      if (noise3(x * 1.7, y * 1.7, z * 1.7) > 0.74) tone.set('#e8b840');
      tone.toArray(tones, i * 3);
    }
    gallery.geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
    for (const s of [m0, m1]) {
      const stones = [];
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * Math.PI;
        const p = w.beside(s, Math.cos(a) * 6.8, Math.sin(a) * 6.6 + 0.6);
        stones.push({ x: p.x, y: p.y, z: p.z, rx: rr(0, 6), ry: rr(0, 6), s: rr(1.8, 3) });
      }
      w.scatter(stone, rockMat, stones);
    }
    const nuggets = [], halos = [];
    for (let s = m0 + 3; s < m1 - 2; s += 7) {
      const f = w.at(s);
      const g = new THREE.Group();
      g.position.copy(f.p).addScaledVector(f.u, 1.2);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(f.u, f.t).normalize(), f.u.clone(), f.t.clone()));
      for (const x of [-3.5, 3.5]) mesh(new THREE.BoxGeometry(0.4, 6.4, 0.4), timber, { parent: g, pos: [x, -0.3, 0], rot: [0, 0, x * 0.015] });
      mesh(new THREE.BoxGeometry(7.8, 0.45, 0.45), timber, { parent: g, pos: [0, 2.9, 0] });
      const side = (Math.floor(s / 7) % 2 ? 1 : -1) * 2.9;
      mesh(new THREE.SphereGeometry(0.22, 10, 8), lamp, { parent: g, pos: [side, 2.4, 0.1], cast: false });
      w.add(g);
      const light = new THREE.Vector3(side, 2.4, 0.1).applyQuaternion(g.quaternion).add(g.position);
      halos.push({ x: light.x, y: light.y, z: light.z, w: 5.5, h: 5 });
    }
    w.billboards(halos, { color: '#ffc060', shade: '#ff7a20', opacity: 0.45, additive: true, fog: false });
    for (let s = m0 + 4; s < m1 - 4; s += 2.3) {
      const p = w.beside(s, (w.random() < 0.5 ? -1 : 1) * rr(3.4, 4.7), rr(-1.4, 2.4));
      nuggets.push({ x: p.x, y: p.y, z: p.z, rx: rr(0, 6), ry: rr(0, 6), s: rr(0.14, 0.55) });
    }
    const gold = mat('#ffcf3a', { glow: [0.9, 1.3], emissive: '#c89000', realColor: '#f0c040', rough: 0.2, metal: 0.9 });
    w.scatter(new THREE.OctahedronGeometry(1, 0), gold, nuggets, { cast: false });
    for (const [s, side] of [[m0 + 30, 3.6], [m0 + 80, -3.6], [m0 + 130, 3.6]]) {
      const p = w.beside(s, side, -0.6);
      const g = new THREE.Group();
      g.position.copy(p);
      g.rotation.y = w.heading(s);
      mesh(new THREE.BoxGeometry(1.3, 0.9, 1.9), iron, { parent: g, pos: [0, 0.5, 0] });
      mesh(rocky(new THREE.SphereGeometry(0.8, 10, 8), 0.45, 4, 3), gold, { parent: g, pos: [0, 1.05, 0], scale: [0.8, 0.55, 1.1] });
      g.userData.sight = 'Chariot d’or';
      w.add(g);
    }

    // ---------- Les arches ----------
    for (const [o, k] of [[30, 1], [80, 1.25], [140, 0.9], [195, 1.15], [250, 1]]) {
      const s = M('arches', o);
      const f = w.at(s);
      const geo = strata(rocky(new THREE.TorusGeometry(9 * k, 2.1 * k, 12, 40, Math.PI), 0.22, 0.55, o), ['#b0522e', '#cc7438', '#93412a', '#d8925a'], 0.5);
      const arch = w.mesh(geo, rockMat);
      arch.position.copy(f.p).add(new THREE.Vector3(0, -2.2, 0));
      arch.rotation.y = w.heading(s);
      for (const side of [-1, 1]) {
        const p = w.beside(s, side * 9 * k, -2.2);
        const floor = ground(p.x, p.z);
        if (p.y > floor + 1) w.scatter(tops, rockMat, [{ x: p.x, y: floor - 1, z: p.z, sx: 3 * k, sy: p.y - floor + 2.5, sz: 3 * k, ry: rr(0, 6) }]);
      }
    }

    // Au sol : pierraille, herbes sèches, buissons et bois mort.
    dress(w, [
      ['stone', ['#b0603a', '#c87a48', '#8a4a2e'], 600, { near: 4, far: 46, size: [0.4, 1.8] }],
      ['tuft', ['#c8a84a', '#a8843a', '#8a7a34'], 800, { near: 4, far: 42, size: [0.7, 1.6] }],
      ['bush', ['#8a7a34', '#6a6a2a', '#9a6a34'], 220, { near: 6, far: 46, size: [0.7, 1.4] }],
      ['snag', ['#6a4a30', '#8a6440'], 80, { near: 7, far: 40, size: [0.7, 1.4] }],
    ], { seed: 66 });
    w.hoops([M('drop', 190), M('drop', 215)], ['#ffc531'], { radius: 3.6 });
    w.particles({ count: 280, box: 44, color: '#f0c090', size: 0.09, fall: 0.1, sway: 0.6, opacity: 0.6, drift: [2.4, 0.6] });
  },
};
