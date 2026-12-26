// Le Royaume des Nuages : mer de nuages, îles suspendues, montgolfières, château et arcs-en-ciel.
import { THREE, mat, mesh, rocky } from '../core.js';
import { moving } from '../creatures.js';
import { leafy, plantTrees, boulder, balloon, castle, fallTexture, puffTexture, strata } from './props.js';
import { nuages } from './tracks.js';

export default {
  id: 'nuages',
  name: 'Le Royaume des Nuages',
  about: 'Îles suspendues, montgolfières, château dans le ciel et arcs-en-ciel.',
  track: nuages,
  theme: {
    seed: 11, rail: '#ffffff', spine: '#ffc531', realRail: '#e9e6df', realSpine: '#c99a2e', accent: '#2f6fc0',
    arch: 'arcenciel', train: 'oiseau', trail: 'plumes', beads: ['#ffd84d', '#ffffff', '#ff9ac8'],
    cars: ['#4aa8ff', '#ffffff', '#ffc531', '#ff7aa8', '#4aa8ff'], real: { paint: '#e8e4da', accent: '#d4a017' },
  },
  look: {
    top: '#1f66c4', hor: '#bfe0fb', bot: '#dcecfb', sun: '#ffe9bd', dir: [0.5, 0.42, 0.66], sunI: 3.1,
    hs: '#cfe4ff', hg: '#a8a090', hi: 0.95, fog: '#c9e2fa', near: 160, far: 950, env: 0.7, exposure: 0.92, bloom: 0.22, clouds: 0.75,
  },
  zones: [
    { mark: 'lift', name: 'La montée dans les nuages' }, { mark: 'sea', name: 'Au-dessus de la mer de nuages' },
    { mark: 'isles', name: 'L’archipel suspendu' }, { mark: 'dive', name: 'Le grand plongeon' },
    { mark: 'balloons', name: 'La parade des montgolfières' }, { mark: 'castle', name: 'Le château des airs' },
    { mark: 'rainbow', name: 'Le palais des arcs-en-ciel' }, { mark: 'plunge', name: 'La descente vertigineuse' },
    { mark: 'home', name: 'Retour au port céleste' },
  ],
  ambience: { birds: true, crowd: 0.01 },

  build(w) {
    const xs = w.track.P.map((p) => p.x), zs = w.track.P.map((p) => p.z);
    const box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];

    // La mer de nuages, sous tout le voyage.
    const sea = [];
    for (let x = box[0] - 340; x < box[1] + 340; x += 44) {
      for (let z = box[2] - 340; z < box[3] + 340; z += 44) {
        sea.push({ x: x + w.rand(-18, 18), y: w.rand(-46, -30), z: z + w.rand(-18, 18), s: w.rand(62, 108) });
      }
    }
    w.billboards(sea, { texture: puffTexture(4, true), color: '#ffffff', shade: '#9dbbe0', opacity: 0.96 });
    // Grands cumulus au loin, et bouffées à traverser à la sortie de la montée.
    const towers = [];
    for (let i = 0; i < 34; i++) {
      const cx = w.rand(box[0] - 420, box[1] + 420), cz = w.rand(box[2] - 420, box[3] + 420);
      if (w.nearestFlat(cx, cz, 110) !== null) continue;
      for (let k = 0; k < 9; k++) towers.push({ x: cx + w.rand(-34, 34), y: 4 + k * 7 + w.rand(-4, 4), z: cz + w.rand(-34, 34), s: 78 - k * 6 + w.rand(-8, 8), h: 54 - k * 3 });
    }
    w.billboards(towers, { shade: '#a9c3e6', opacity: 0.93 });
    const wisps = [];
    for (let s = w.mark('lift', 45); s < w.mark('sea', 30); s += 7) {
      for (let k = 0; k < 3; k++) {
        const a = w.rand(0, Math.PI * 2);
        const p = w.beside(s, Math.cos(a) * w.rand(8, 13), Math.sin(a) * w.rand(5, 9));
        wisps.push({ x: p.x, y: p.y, z: p.z, s: w.rand(9, 17) });
      }
    }
    w.billboards(wisps, { shade: '#dbe9fa', opacity: 0.7 });

    // Îles suspendues : rocher pointu, pré, arbres et parfois une cascade.
    const rock = strata(rocky(new THREE.ConeGeometry(1, 1.5, 22, 12), 0.45, 2.4, 3).rotateX(Math.PI).translate(0, -0.78, 0), ['#8a6f58', '#a8896b', '#766253', '#b59a7c'], 4.5);
    const rockMat = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 });
    const turf = rocky(new THREE.CylinderGeometry(1.04, 0.94, 0.16, 26, 2), 0.14, 3, 5).translate(0, -0.05, 0);
    const trees = [leafy(2), leafy(5)];
    const rocks = [], turfs = [], stones = [], planted = [[], []], falls = [];
    const island = (x, y, z, r) => {
      const ry = w.rand(0, 6);
      rocks.push({ x, y, z, s: r, sy: r * w.rand(0.75, 1.25), ry });
      turfs.push({ x, y, z, s: r, sy: Math.min(r, 8), ry });
      for (let i = 0; i < r * 0.9; i++) {
        const a = w.rand(0, 6.3), d = Math.sqrt(w.random()) * r * 0.72;
        const tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d;
        if (w.clear(tx, y + 3, tz, 5)) planted[i % 2].push({ x: tx, y, z: tz, s: w.rand(0.5, 1.15), ry: w.rand(0, 6), c: w.pick(['#6c9c36', '#4f8a32', '#82ac40', '#e39ab8']) });
      }
      for (let i = 0; i < 4; i++) {
        const a = w.rand(0, 6.3), sz = w.rand(0.3, r * 0.11);
        stones.push({ x: x + Math.cos(a) * r * 0.86, y: y + 0.1, z: z + Math.sin(a) * r * 0.86, s: sz, ry: a });
      }
      if (r > 6 && w.random() < 0.55) falls.push({ x, y, z, r });
    };
    for (const s of [9, w.track.length - 9]) {
      const p = w.at(s).p;
      island(p.x, p.y - 3.1, p.z, 15);
    }
    const spot = (from, to, near, far, rmin, rmax, count, up) => {
      let made = 0;
      for (let i = 0; i < count * 4 && made < count; i++) {
        const r = w.rand(rmin, rmax);
        const s = w.rand(from, to);
        const p = w.beside(s, (w.random() < 0.5 ? -1 : 1) * (r + w.rand(near, far)), w.rand(...up));
        if (!w.clear(p.x, p.y, p.z, r + 4) || !w.clear(p.x, p.y - r * 0.7, p.z, r * 0.8 + 3)) continue;
        island(p.x, p.y, p.z, r);
        made++;
      }
    };
    spot(w.mark('isles', -40), w.mark('dive', 40), 4, 38, 4, 12, 30, [-13, 3]);
    spot(0, w.track.length, 30, 150, 6, 20, 46, [-30, 14]);
    w.scatter(rock, rockMat, rocks);
    w.scatter(turf, mat('#79c65a', { realColor: '#5f7f34', rough: 1 }), turfs);
    w.scatter(boulder(8), mat('#c9b8a4', { realColor: '#8a7d6e', rough: 1 }), stones);
    trees.forEach((t, i) => plantTrees(w, t, planted[i], { cast: true }));
    const water = fallTexture();
    water.wrapS = water.wrapT = THREE.RepeatWrapping;
    water.repeat.set(1, 2);
    const fallMat = new THREE.MeshBasicMaterial({ map: water, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
    const spray = [];
    for (const f of falls) {
      const len = f.y + 8;
      if (len < 6) continue;
      const a = w.rand(0, 6.3);
      const m = mesh(new THREE.PlaneGeometry(w.rand(1.6, 3.4), len, 1, 1).translate(0, -len / 2, 0), mat('#ffffff'), { parent: w.scene, pos: [f.x + Math.cos(a) * f.r * 0.93, f.y, f.z + Math.sin(a) * f.r * 0.93], rot: [0, Math.PI / 2 - a, 0], cast: false });
      delete m.userData.pair;
      m.material = fallMat;
      spray.push({ x: m.position.x, y: f.y - len, z: m.position.z, s: w.rand(7, 12) });
    }
    w.billboards(spray, { shade: '#dceeff', opacity: 0.7 });
    w.animate((dt, time) => (water.offset.y = time * 0.55));

    // Montgolfières.
    const pairs = [['#e8403c', '#ffd23f'], ['#2f7fd8', '#ffffff'], ['#8b4fc4', '#ffb347'], ['#1aa88a', '#fff3d6'], ['#e8559a', '#ffffff'], ['#ff7a2f', '#2f4a8a']];
    const fleet = [];
    const fly = (p, s, i) => {
      const b = balloon(...pairs[i % pairs.length]);
      b.position.copy(p);
      b.scale.setScalar(s);
      w.add(b);
      fleet.push({ b, y: p.y, ph: w.rand(0, 6) });
      b.userData.sight = 'Montgolfière';
    };
    w.along(26, { from: w.mark('balloons', -20), to: w.mark('castle', 20), near: 12, far: 62, gap: 11, onGround: false, up: [-12, 10] }).forEach((p, i) => fly(p, w.rand(0.9, 1.6), i));
    w.along(34, { near: 70, far: 260, gap: 40, onGround: false, up: [-10, 45] }).forEach((p, i) => fly(p, w.rand(1.2, 2.6), i + 3));
    w.animate((dt, time) => {
      for (const f of fleet) {
        f.b.position.y = f.y + Math.sin(time * 0.5 + f.ph) * 0.9;
        f.b.rotation.y = time * 0.06 + f.ph;
      }
    });

    // Le château, au centre de la grande boucle.
    const heart = w.beside(w.mark('castle', 47), -24);
    heart.y = w.at(w.mark('castle', 47)).p.y - 22;
    island(heart.x, heart.y, heart.z, 17);
    w.scatter(rock, rockMat, rocks.slice(-1));
    w.scatter(turf, mat('#79c65a', { realColor: '#5f7f34', rough: 1 }), turfs.slice(-1));
    const keep = castle({ wall: '#efe9f4', roof: '#3f6fb8' });
    keep.position.copy(heart);
    keep.scale.setScalar(0.95);
    w.add(keep);
    keep.userData.sight = 'Château des nuages';

    // Arcs-en-ciel à traverser.
    const hues = ['#ff3b3b', '#ff8c2e', '#ffd23f', '#5fd05a', '#35b8e8', '#4a6fe0', '#8a55c8'];
    for (const o of [12, 44, 76, 108]) {
      const s = w.mark('rainbow', o);
      const f = w.at(s);
      const g = new THREE.Group();
      g.position.copy(f.p).add(new THREE.Vector3(0, -3, 0));
      g.rotation.y = Math.atan2(f.t.x, f.t.z);
      w.add(g);
      hues.forEach((c, k) => mesh(new THREE.TorusGeometry(10.5 - k * 0.55, 0.28, 8, 72, Math.PI), mat(c, { glow: [0.55, 1], rough: 0.5 }), { parent: g, cast: false }));
      g.userData.sight = 'Arc-en-ciel';
      for (const side of [-1, 1]) w.billboards([0, 1, 2].map((k) => {
        const p = w.beside(s, side * (8.5 + k * 1.6), -3 + k * 0.4);
        return { x: p.x, y: p.y, z: p.z, s: 8 - k };
      }), { shade: '#dbe9fa', opacity: 0.9 });
      w.on(s, () => w.party(s, 5, 30, 5, 0.8));
    }
    w.hoops([18, 34, 50, 66].map((o) => w.mark('lift', o)), ['#ffc531', '#ff7aa8', '#4aa8ff', '#9b7bff']);
    w.hoops([10, 22, 34].map((o) => w.mark('plunge', o - 30)), ['#ffc531']);

    // Dirigeable.
    const ship = new THREE.Group();
    const skin = mat('#e9574a', { rough: 0.4, metal: 0.2 });
    mesh(new THREE.SphereGeometry(1, 40, 24), skin, { parent: ship, scale: [5, 5, 15] });
    for (const [rz, x, y] of [[0, 0, 5], [0, 0, -5], [Math.PI / 2, 5, 0], [Math.PI / 2, -5, 0]]) mesh(new THREE.BoxGeometry(0.3, 4.2, 4), mat('#ffd23f'), { parent: ship, pos: [x * 0.75, y * 0.75, -12], rot: [0, 0, rz] });
    mesh(new THREE.CapsuleGeometry(1.1, 4.4, 4, 10).rotateX(Math.PI / 2), mat('#fff3e0', { rough: 0.5 }), { parent: ship, pos: [0, -5.6, 1] });
    w.add(ship);
    ship.userData.sight = 'Dirigeable';
    const home = w.beside(w.mark('home', 80), 48, 14);
    w.animate((dt, time) => {
      ship.position.set(home.x + Math.sin(time * 0.05) * 30, home.y + Math.sin(time * 0.3) * 1.5, home.z + Math.cos(time * 0.05) * 30);
      ship.rotation.y = time * 0.05 + Math.PI / 2;
    });

    // Vols d'oiseaux.
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, -1.5, 0, -0.25, 0, 0, -0.2, 0, 0, 0.35, 0, 0, -0.2, 1.5, 0, -0.25], 3));
    wing.computeVertexNormals();
    const birdMat = moving(new THREE.MeshStandardMaterial({ color: '#fbfbff', side: THREE.DoubleSide, roughness: 0.8 }), 'flap', { amp: 0.55, speed: 8 });
    const flocks = w.along(6, { near: 18, far: 50, gap: 14, onGround: false, up: [3, 12] });
    const birds = new THREE.InstancedMesh(wing, birdMat, flocks.length * 9);
    birds.frustumCulled = false;
    w.add(birds);
    const dummy = new THREE.Object3D();
    w.animate((dt, time) => {
      flocks.forEach((c, f) => {
        for (let i = 0; i < 9; i++) {
          const a = time * 0.28 + f * 2 - Math.abs(i - 4) * 0.07;
          const r = 16 + (i - 4) * 1.6;
          dummy.position.set(c.x + Math.cos(a) * r, c.y + Math.sin(time * 0.6 + i) * 0.6, c.z + Math.sin(a) * r);
          dummy.rotation.set(0, -a, 0);
          dummy.updateMatrix();
          birds.setMatrixAt(f * 9 + i, dummy.matrix);
        }
      });
      birds.instanceMatrix.needsUpdate = true;
    });
    w.particles({ count: 260, box: 46, color: '#ffffff', size: 0.12, sway: 0.8, opacity: 0.7, drift: [1.2, 0] });
  },
};
