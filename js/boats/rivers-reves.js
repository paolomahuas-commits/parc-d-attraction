// Rivières de rêve : la grotte aux cristaux, la rivière de bonbons, le village des lanternes et le royaume des contes.
import { THREE, RoundedBoxGeometry, mat, mesh, noise3, canvasTexture } from '../core.js';
import { houseParts, mushroomParts, castle, balloon, leafy } from '../rides/props.js';
import { Horse } from '../horse.js';
import { loop, tint, merge, solid, forest, reeds, lilies, boulders, floating, birds, leapers, waterfall, bridge, garland, duplicate } from './decor.js';

const smooth = THREE.MathUtils.smoothstep;
const UP = new THREE.Vector3(0, 1, 0);

// ---------- La grotte aux cristaux ----------
// La voûte suit toute la rivière : des salles larges, puis des passages étroits.
function vault(w) {
  const segs = Math.ceil(w.length / 3.5), ribs = 22;
  const centre = new THREE.Vector3(), across = new THREE.Vector3();
  const radius = (i) => {
    const a = ((i % segs) / segs) * Math.PI * 2;
    return { w: 11.5 + Math.sin(a * 5) * 3 + Math.sin(a * 11 + 2) * 1.2, h: 9.5 + Math.sin(a * 4 + 1) * 3 };
  };
  const point = (i, j) => {
    const u = (i % segs) / segs;
    w.side(u, 0, 0, centre);
    w.side(u, 1, 0, across).sub(centre);
    const a = (Math.PI * j) / ribs;
    const n = noise3((i % segs) * 0.23, j * 0.41, 2) - 0.5;
    const r = radius(i);
    return centre.clone().addScaledVector(across, Math.cos(a) * (r.w + n * 3.2)).addScaledVector(UP, Math.sin(a) * (r.h + n * 2.8) - 0.6);
  };
  const pos = [], idx = [];
  for (let i = 0; i <= segs; i++) for (let j = 0; j <= ribs; j++) pos.push(...point(i, j).toArray());
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ribs; j++) {
      const a = i * (ribs + 1) + j, b = a + ribs + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  const count = geo.attributes.position.count;
  const col = new Float32Array(count * 3);
  const tones = ['#5a4aa0', '#4a3a8a', '#6a4a98', '#3a4a90', '#584890'].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  for (let v = 0; v < count; v += 3) {
    c.copy(tones[Math.floor(w.random() * tones.length)]).multiplyScalar(0.75 + w.random() * 0.5);
    for (let k = 0; k < 3; k++) c.toArray(col, (v + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  mesh(geo, mat('#ffffff', { vertexColors: true, realColor: '#c8c0d8', rough: 0.85, side: THREE.DoubleSide }), { parent: w.scene, cast: false });
  return { segs, ribs, point };
}

const cristaux = {
  id: 'cristaux', name: 'La grotte aux mille cristaux', seed: 19, boat: 'cristal', width: 10, tight: true, ceiling: 9,
  about: 'Géodes géantes, eau phosphorescente, champignons luisants et stalactites.',
  music: 'abysses', ambience: { water: 0.1, birds: false, bells: true },
  course: loop(70, [[3, 0.18, 1.1], [5, 0.08, 3]], 1.1, 0.95),
  look: { top: '#06041a', hor: '#171040', bot: '#0c0824', sun: '#8a7aff', dir: [0.2, 0.9, 0.2], sunI: 0.5, hs: '#a89aff', hg: '#40308a', hi: 2.1, fog: '#140c38', near: 30, far: 170, env: 0.45, exposure: 1.15, bloom: 0.75, glow: 1 },
  water: { deep: '#071844', shallow: '#1a86a8', sky: '#4a3a9a', foam: '#a8f8ff', waves: 0.45, sparkle: 0.7, glow: 0.22, glowColor: '#30f0ff' },
  zones: [{ from: 0, name: 'La galerie bleue' }, { from: 0.26, name: 'La salle des géodes' }, { from: 0.52, name: 'Le lac phosphorescent' }, { from: 0.76, name: 'La forêt de champignons' }],
  cell: 4, margin: 30,
  land: (d, x, z) => 0.3 + Math.min(d, 12) * 0.16 + noise3(x * 0.2, 0, z * 0.2) * 0.9 * smooth(d, 0.5, 4),
  color(c, x, h, z) {
    const n = noise3(x * 0.3, 9, z * 0.3);
    c.set(h < 0 ? '#1a1448' : '#3c2c78').multiplyScalar(0.7 + n * 0.7);
  },
  build(w) {
    const half = w.width / 2;
    const cave = vault(w);
    const colors = ['#2ff3ff', '#ff4fd8', '#9b7bff', '#4dffa6', '#ffd257'];
    const dummy = new THREE.Object3D(), c = new THREE.Color();
    // Cristaux en grappes sur les parois et sur les berges.
    const shard = new THREE.OctahedronGeometry(0.22, 0).scale(1, 3.4, 1).translate(0, 0.45, 0);
    const total = 1100;
    const gems = new THREE.InstancedMesh(shard, new THREE.MeshBasicMaterial(), total);
    gems.frustumCulled = false;
    w.add(gems);
    let cluster = null;
    for (let k = 0; k < total; k++) {
      if (k % 6 === 0) {
        const floor = w.random() < 0.34;
        const i = Math.floor(w.rand(0, cave.segs));
        cluster = { floor, i, j: 1 + Math.floor(w.rand(0, cave.ribs - 2)), u: i / cave.segs, off: (w.random() < 0.5 ? -1 : 1) * (half + w.rand(0.3, 4)), color: colors[Math.floor(w.random() * colors.length)], size: w.random() < 0.1 ? 2.6 : 1 };
      }
      if (cluster.floor) {
        w.side(cluster.u, cluster.off + w.rand(-0.5, 0.5), 0, dummy.position);
        dummy.position.y = w.ground(dummy.position.x, dummy.position.z);
        dummy.quaternion.setFromUnitVectors(UP, new THREE.Vector3(w.rand(-0.7, 0.7), 1, w.rand(-0.7, 0.7)).normalize());
      } else {
        const wall = cave.point(cluster.i, cluster.j);
        const inward = w.side(cluster.u, 0, 3).sub(wall).normalize();
        dummy.position.copy(wall).addScaledVector(inward, 0.15).add(new THREE.Vector3(w.rand(-0.6, 0.6), w.rand(-0.6, 0.6), w.rand(-0.6, 0.6)));
        dummy.quaternion.setFromUnitVectors(UP, inward.add(new THREE.Vector3(w.rand(-0.7, 0.7), w.rand(-0.7, 0.7), w.rand(-0.7, 0.7))).normalize());
      }
      dummy.scale.setScalar(w.rand(0.4, 1.2) * cluster.size);
      dummy.updateMatrix();
      gems.setMatrixAt(k, dummy.matrix);
      gems.setColorAt(k, c.set(cluster.color).multiplyScalar(w.rand(0.6, 1.35)));
    }
    // Stalactites.
    const drips = [];
    for (let k = 0; k < 420; k++) {
      const roof = cave.point(Math.floor(w.rand(0, cave.segs)), Math.floor(cave.ribs * w.rand(0.28, 0.72)));
      const s = 0.4 + w.random() * w.random() * 1.6;
      // Aucune ne descend jusqu'à la hauteur du regard.
      const long = Math.min(s * w.rand(0.8, 1.9), (roof.y - 6) / 1.9);
      if (long < 0.3) continue;
      drips.push({ x: roof.x, y: roof.y + 0.2, z: roof.z, sx: Math.min(s, long * 1.3), sy: long, sz: Math.min(s, long * 1.3), ry: w.rand(0, 6) });
    }
    w.scatter(new THREE.ConeGeometry(0.4, 2, 6).rotateX(Math.PI).translate(0, -0.9, 0), mat('#6a56b8', { rough: 0.8 }), drips, { cast: false });
    boulders(w, w.banks(150, { near: 0.3, far: 5, scale: [0.3, 1.2] }), '#4a3a88', '#3a3268');
    // Champignons luisants dans la dernière salle.
    const shroom = mushroomParts();
    const spots = w.banks(120, { from: 0.74, to: 0.99, near: 0.7, far: 6, scale: [0.25, 1.15] });
    w.scatter(shroom.stem, mat('#d8d0f4', { rough: 0.7 }), spots, { cast: false });
    ['#ff5da8', '#35e0ff', '#a47bff', '#5dff9e'].forEach((color, k) => {
      const some = spots.filter((_, i) => i % 4 === k);
      w.scatter(shroom.cap, mat(color, { glow: [0.55, 0.9], rough: 0.4 }), some, { cast: false });
      w.scatter(shroom.dots, mat('#fff8ff', { glow: [0.8, 1.4] }), some, { cast: false });
    });
    lilies(w, 60, { from: 0.5, to: 0.76, pad: '#2a6a7a', flower: '#8ff6ff' });
    waterfall(w, 0.38, -(half + 3), { height: 8, width: 3.5, rock: '#4a3a88' });
    // Poissons lumineux.
    const fishSkin = new THREE.MeshBasicMaterial({ color: '#7fffe8' });
    leapers(w, () => {
      const f = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.12, 0.2, 0.4), fishSkin);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 4).scale(0.2, 1, 1).rotateX(-Math.PI / 2), fishSkin);
      tail.position.z = -0.48;
      f.add(body, tail);
      return f;
    }, { spots: [0.53, 0.57, 0.62, 0.67, 0.72, 0.1, 0.3], off: 2.9, height: 1.5, period: 4, long: 1.1, travel: 3 });
    w.particles({ count: 420, box: 30, color: '#9ff6ff', size: 0.09, fall: -0.12, sway: 0.8, opacity: 0.9, additive: true });
    // Deux lampes accompagnent la barque et changent de couleur d'une salle à l'autre.
    const lights = [10, -12].map((ahead) => {
      const l = new THREE.PointLight('#38e8ff', 110, 36, 2);
      w.add(l);
      return { l, ahead };
    });
    const hues = [['#38e8ff', '#8c6cff'], ['#ff55d0', '#ffb04a'], ['#3affc0', '#38a8ff'], ['#c46cff', '#ff6aa8']].map((pair) => pair.map((h) => new THREE.Color(h)));
    w.animate(() => {
      const zone = hues[Math.min(3, Math.floor(((w.u + 0.98) % 1) * 4))];
      lights.forEach(({ l, ahead }, i) => {
        w.side(w.u + ahead / w.length, i ? -3 : 3, 4.5, l.position);
        l.color.lerp(zone[i], 0.03);
      });
    });
  },
};

// ---------- La rivière de bonbons ----------
function swirl(a, b) {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = b;
    g.lineWidth = 22;
    g.lineCap = 'round';
    g.beginPath();
    for (let t = 0; t < 26; t += 0.2) {
      const r = 4 + t * 5.2;
      const x = 128 + Math.cos(t) * r, y = 128 + Math.sin(t) * r;
      if (t) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
  });
}

const bonbons = {
  id: 'bonbons', name: 'La rivière en chocolat', seed: 23, boat: 'gourmand', width: 11,
  about: 'Sucettes géantes, maisons en pain d’épices, donuts en arche et oursons qui sautent.',
  music: 'feerie', ambience: { water: 0.07, birds: true },
  course: loop(80, [[4, 0.13, 0.9], [2, 0.1, 2.6]], 1.05, 1),
  look: { top: '#7aa8ff', hor: '#ffd0e8', bot: '#ffb0d0', sun: '#fff0dc', dir: [0.45, 0.6, 0.35], sunI: 2.7, hs: '#fff0fa', hg: '#d890a8', hi: 1.3, fog: '#ffd4e8', near: 100, far: 480, env: 0.55, exposure: 0.95, bloom: 0.3, clouds: 0.5 },
  water: { deep: '#3f1c0e', shallow: '#8a4a24', sky: '#c88a78', foam: '#ffe0b8', waves: 0.6, sparkle: 0.35 },
  zones: [{ from: 0, name: 'La prairie à la menthe' }, { from: 0.25, name: 'La forêt de sucettes' }, { from: 0.5, name: 'Le village en pain d’épices' }, { from: 0.75, name: 'Les montagnes glacées' }],
  land: (d, x, z) => 0.3 + Math.min(d, 6) * 0.13 + smooth(d, 8, 36) * (noise3(x * 0.05, 0, z * 0.05) * 9),
  color(c, x, h, z) {
    const n = noise3(x * 0.1, 4, z * 0.1);
    if (h < 0) c.set('#5a2c18');
    else if (h < 0.7) c.set('#fff2e0');
    else c.set(n > 0.56 ? '#ffc0dc' : n > 0.43 ? '#a8ecc8' : '#c8f4a8').multiplyScalar(0.94 + noise3(x, 0, z) * 0.1);
  },
  build(w) {
    const half = w.width / 2;
    // Sucettes.
    const stick = tint(new THREE.CylinderGeometry(0.14, 0.14, 4, 8).translate(0, 2, 0), '#fff8f0');
    const disc = new THREE.CylinderGeometry(1.35, 1.35, 0.42, 28).rotateX(Math.PI / 2).translate(0, 5.2, 0);
    const sweets = [['#ff5a8a', '#fff0f4'], ['#2fc8d8', '#fff8e8'], ['#ffb03a', '#ff5a4a'], ['#9a6cff', '#ffd8f0']];
    const lollies = w.banks(150, { near: 1.4, far: 30, scale: [0.6, 1.5], face: true });
    w.scatter(stick, solid(), lollies, { cast: false });
    sweets.forEach(([a, b], k) => w.scatter(disc, mat('#ffffff', { map: swirl(a, b), realColor: '#e8e4e0', rough: 0.25 }), lollies.filter((_, i) => i % 4 === k)));
    // Barbes à papa et guimauves.
    const floss = merge([tint(new THREE.CylinderGeometry(0.13, 0.2, 3, 7).translate(0, 1.5, 0), '#e8c89a'), ...[[0, 4, 0, 1.6], [0.9, 3.6, 0.3, 1], [-0.9, 3.7, -0.2, 1.1], [0.1, 5.1, 0, 1.1]].map(([x, y, z, r]) => tint(new THREE.IcosahedronGeometry(r, 2).translate(x, y, z), '#ffffff'))]);
    const cotton = w.banks(110, { near: 8, far: 55, scale: [0.8, 1.6] }).map((p, i) => ({ ...p, c: ['#ffb8e0', '#b8e0ff', '#fff0b8', '#d8c0ff'][i % 4] }));
    w.scatter(floss, solid(), cotton);
    boulders(w, w.banks(70, { near: 0.2, far: 4, scale: [0.3, 0.8] }), '#fff6ea', '#f0e4d4', 6);
    // Sucres d'orge.
    const hook = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 2, 0], [0, 3.6, 0], [0.45, 4.3, 0], [1.15, 4.2, 0], [1.35, 3.5, 0]].map((p) => new THREE.Vector3(...p)));
    const cane = new THREE.TubeGeometry(hook, 60, 0.22, 10);
    const stripes = canvasTexture(256, 32, (g) => {
      g.fillStyle = '#fff8f4';
      g.fillRect(0, 0, 256, 32);
      g.fillStyle = '#e8243a';
      for (let i = -1; i < 9; i++) {
        g.beginPath();
        g.moveTo(i * 32, 0);
        g.lineTo(i * 32 + 15, 0);
        g.lineTo(i * 32 + 31, 32);
        g.lineTo(i * 32 + 16, 32);
        g.fill();
      }
    });
    w.scatter(cane, mat('#ffffff', { map: stripes, realColor: '#e8e4e0', rough: 0.25 }), w.banks(60, { near: 0.9, far: 5, face: true }));
    // Donuts géants au-dessus de la rivière.
    const icing = ['#ff8fc4', '#7be0d0', '#ffd257', '#a87cff'];
    [0.1, 0.36, 0.63, 0.88].forEach((u, k) => {
      const donut = new THREE.Group();
      mesh(new THREE.TorusGeometry(half + 2.1, 1.05, 16, 56), mat('#d89a52', { rough: 0.7 }), { parent: donut });
      mesh(new THREE.TorusGeometry(half + 2.1, 1.09, 16, 56), mat(icing[k], { rough: 0.3 }), { parent: donut, pos: [0, 0, 0.32], scale: [1, 1, 0.82] });
      for (let i = 0; i < 90; i++) {
        const a = w.rand(0, Math.PI), r = half + 2.1 + w.rand(-0.6, 0.6);
        mesh(new THREE.CapsuleGeometry(0.06, 0.22, 3, 6), mat(icing[(k + 1 + (i % 3)) % 4]), { parent: donut, pos: [Math.cos(a) * r, Math.sin(a) * r, 1.26], rot: [0, 0, w.rand(0, 3)], cast: false });
      }
      w.side(u, 0, 0.6, donut.position);
      donut.rotation.y = w.heading(u);
      w.add(donut);
    });
    // Maisons en pain d'épices.
    const house = houseParts(5, 3, 5);
    const dough = mat('#b8733a', { rough: 0.9 }), white = mat('#fff8f4', { rough: 0.5 }), pane = mat('#ffd86a', { glow: [0.5, 2] });
    for (let i = 0; i < 11; i++) {
      const u = 0.51 + i * 0.021, s = i % 2 ? 1 : -1;
      const hut = new THREE.Group();
      mesh(house.body.clone(), dough, { parent: hut });
      mesh(house.roof.clone(), white, { parent: hut });
      mesh(house.windows.clone(), pane, { parent: hut, cast: false });
      for (let k = 0; k < 7; k++) mesh(new THREE.SphereGeometry(0.19, 10, 8), mat(icing[(i + k) % 4], { rough: 0.2 }), { parent: hut, pos: [0, 5.15, -2.6 + k * 0.87], cast: false });
      mesh(new RoundedBoxGeometry(1, 1.6, 0.14, 3, 0.07), mat('#e2475f', { rough: 0.3 }), { parent: hut, pos: [0, 0.8, 2.56] });
      w.place(hut, u, s * (half + 4.6 + (i % 3)), null, 0);
    }
    // Montagnes de glace et leur cerise.
    for (const [x, z, s, color] of [[-160, -100, 1.3, '#ffb8d8'], [150, -140, 1, '#b8f0d8'], [120, 160, 1.5, '#fff0c8'], [-130, 150, 0.9, '#d8c4ff']]) {
      const peak = new THREE.Group();
      mesh(new THREE.ConeGeometry(22, 34, 20), mat('#d89a52', { rough: 0.9 }), { parent: peak, pos: [0, 6, 0], rot: [Math.PI, 0, 0], cast: false });
      for (const [y, r] of [[28, 21], [46, 16], [61, 11]]) mesh(new THREE.SphereGeometry(r, 26, 18).scale(1, 0.82, 1), mat(color, { rough: 0.6 }), { parent: peak, pos: [0, y, 0], cast: false });
      mesh(new THREE.SphereGeometry(5, 18, 14), mat('#d8143a', { rough: 0.2 }), { parent: peak, pos: [0, 72, 0], cast: false });
      peak.scale.setScalar(s);
      peak.position.set(x, -8, z);
      w.add(peak);
    }
    // Oursons gélifiés qui sautent.
    const jelly = ['#ff4f6a', '#ffb03a', '#5ad85a', '#ffe04d', '#b06cff'];
    leapers(w, (i) => {
      const skin = mat(jelly[i % jelly.length], { rough: 0.12, emissive: jelly[i % jelly.length], glow: [0.18, 0.4] });
      const bear = new THREE.Group();
      mesh(new THREE.SphereGeometry(0.34, 16, 12).scale(1, 1.2, 0.8), skin, { parent: bear });
      mesh(new THREE.SphereGeometry(0.27, 16, 12), skin, { parent: bear, pos: [0, 0.55, 0] });
      for (const s of [-1, 1]) {
        mesh(new THREE.SphereGeometry(0.1, 10, 8), skin, { parent: bear, pos: [s * 0.2, 0.78, 0] });
        mesh(new THREE.CapsuleGeometry(0.1, 0.22, 3, 8), skin, { parent: bear, pos: [s * 0.36, 0.14, 0], rot: [0, 0, s * 0.9] });
        mesh(new THREE.CapsuleGeometry(0.12, 0.18, 3, 8), skin, { parent: bear, pos: [s * 0.2, -0.45, 0] });
        mesh(new THREE.SphereGeometry(0.04, 8, 6), mat('#3a1a20'), { parent: bear, pos: [s * 0.1, 0.6, 0.25] });
      }
      return bear;
    }, { spots: [0.06, 0.22, 0.45, 0.72, 0.95], off: 3.5, height: 2, period: 5 });
    for (const [u, a, b] of [[0.3, '#ff8fc4', '#fff6ea'], [0.8, '#7be0d0', '#ffd257']]) {
      const ball = balloon(a, b);
      w.side(u, 16, 15, ball.position);
      w.add(ball);
      w.animate((dt, time) => { ball.position.y = 15 + Math.sin(time * 0.4 + u * 9) * 1.5; });
    }
    birds(w, { count: 8, color: '#ff8fc4', y: 15, u: 0.2, radius: 18, size: 0.7 });
  },
};

// ---------- Le village des lanternes ----------
function paperWindow() {
  return canvasTexture(256, 192, (g, w, h) => {
    g.fillStyle = '#ffe0a0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4a2a1a';
    g.lineWidth = 7;
    for (let x = 0; x <= w; x += w / 6) g.strokeRect(x, 0, 0.1, h);
    for (let y = 0; y <= h; y += h / 4) g.strokeRect(0, y, w, 0.1);
    g.lineWidth = 16;
    g.strokeRect(0, 0, w, h);
  });
}

function torii(w, u) {
  const span = w.width / 2 + 2.2;
  const gate = new THREE.Group();
  const red = mat('#d8342a', { rough: 0.45 }), black = mat('#241a1c', { rough: 0.5 });
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.42, 0.5, 8.4, 16), red, { parent: gate, pos: [s * span, 4, 0] });
    mesh(new THREE.CylinderGeometry(0.6, 0.66, 0.7, 16), black, { parent: gate, pos: [s * span, 0.3, 0] });
  }
  mesh(new RoundedBoxGeometry(span * 2 + 2, 0.45, 0.55, 2, 0.1), red, { parent: gate, pos: [0, 6.8, 0] });
  const top = new THREE.BoxGeometry(span * 2 + 3.6, 0.55, 0.9, 20, 1, 1);
  const p = top.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.pow(Math.abs(p.getX(i)) / (span + 1.8), 3) * 0.75);
  top.computeVertexNormals();
  mesh(top, red, { parent: gate, pos: [0, 8.05, 0] });
  mesh(top.clone().scale(1.03, 0.45, 1.25), black, { parent: gate, pos: [0, 8.5, 0] });
  mesh(new THREE.BoxGeometry(1, 1.1, 0.25), black, { parent: gate, pos: [0, 7.45, 0] });
  w.side(u, 0, 0, gate.position);
  gate.rotation.y = w.heading(u);
  w.add(gate);
}

const lanternes = {
  id: 'lanternes', name: 'Le village aux lanternes', seed: 29, boat: 'sampan', width: 11,
  about: 'Portiques rouges, pagodes, cerisiers, carpes qui sautent et lanternes qui s’envolent.',
  music: 'balade', ambience: { water: 0.07, birds: false, bells: true },
  course: loop(74, [[3, 0.12, 0.2], [4, 0.11, 2.2]], 1.15, 0.92),
  look: { top: '#141a52', hor: '#c8609a', bot: '#2a1c4a', sun: '#ffc0d0', dir: [0.6, 0.24, -0.45], sunI: 1.5, hs: '#a8a0ff', hg: '#6a3a5a', hi: 1.1, fog: '#4a2c64', near: 55, far: 300, env: 0.55, exposure: 1, bloom: 0.75, clouds: 0.2, stars: 0.8, glow: 1 },
  water: { deep: '#0a0e34', shallow: '#2c2e6a', sky: '#8a4a8a', foam: '#ffd8ec', waves: 0.5, sparkle: 0.7 },
  zones: [{ from: 0, name: 'La porte des mille portiques' }, { from: 0.24, name: 'Le quartier des pagodes' }, { from: 0.52, name: 'Le jardin des cerisiers' }, { from: 0.76, name: 'La fête des lanternes' }],
  land: (d, x, z) => 0.55 + smooth(d, 16, 55) * noise3(x * 0.04, 0, z * 0.04) * 14,
  color(c, x, h, z) {
    const n = noise3(x * 0.3, 8, z * 0.3);
    if (h < 0) c.set('#2a2c48');
    else c.set(n > 0.55 ? '#6a5a7a' : '#4a5a4a').multiplyScalar(0.85 + n * 0.3);
  },
  build(w) {
    const half = w.width / 2;
    for (let i = 0; i < 9; i++) torii(w, 0.03 + i * 0.021);
    torii(w, 0.75);
    bridge(w, 0.5, { stone: '#c8342a', rail: '#d8483a', rise: 7, depth: 2.4 });
    bridge(w, 0.88, { stone: '#c8342a', rail: '#d8483a', rise: 7, depth: 2.4 });
    // Pagodes.
    const wall = mat('#f4e4d0', { rough: 0.9 }), red = mat('#c8342a', { rough: 0.5 }), roof = mat('#2a3450', { rough: 0.6 }), pane = mat('#ffd890', { map: paperWindow(), glow: [0.7, 1.5] });
    const pagoda = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const s = 7 - i * 1.05, y = i * 3.7;
      mesh(new THREE.BoxGeometry(s, 2.7, s), wall, { parent: pagoda, pos: [0, y + 1.35, 0] });
      for (const a of [0, 1, 2, 3]) mesh(new THREE.PlaneGeometry(s * 0.66, 1.7), pane, { parent: pagoda, pos: [Math.sin((a * Math.PI) / 2) * (s / 2 + 0.02), y + 1.3, Math.cos((a * Math.PI) / 2) * (s / 2 + 0.02)], rot: [0, (a * Math.PI) / 2, 0], cast: false });
      mesh(new THREE.BoxGeometry(s + 0.5, 0.25, s + 0.5), red, { parent: pagoda, pos: [0, y + 2.8, 0] });
      mesh(new THREE.ConeGeometry(s * 1.08, 1.35, 4).rotateY(Math.PI / 4), roof, { parent: pagoda, pos: [0, y + 3.5, 0] });
    }
    mesh(new THREE.CylinderGeometry(0.12, 0.2, 3.4, 8), mat('#ffc531', { metal: 0.6, rough: 0.3 }), { parent: pagoda, pos: [0, 20, 0] });
    for (const [u, s, off] of [[0.29, -1, 10], [0.41, 1, 12], [0.62, -1, 22]]) w.place(duplicate(pagoda), u, s * (half + off), 0.4);
    // Maisons aux fenêtres de papier.
    const house = houseParts(5.5, 2.8, 4.5);
    for (let i = 0; i < 26; i++) {
      const u = 0.22 + i * 0.0115, s = i % 2 ? 1 : -1;
      const p = w.side(u, s * (half + 4.4));
      if (w.distance(p.x, p.z) < half + 3.6) continue;
      const hut = new THREE.Group();
      mesh(house.body.clone(), wall, { parent: hut });
      mesh(house.roof.clone().scale(1.18, 1, 1), roof, { parent: hut });
      mesh(house.windows.clone(), pane, { parent: hut, cast: false });
      for (const x of [-1.5, 1.5]) mesh(new THREE.SphereGeometry(0.24, 12, 10).scale(1, 1.3, 1), mat('#ff5a4a', { glow: [0.8, 1.8] }), { parent: hut, pos: [x, 2.4, 2.6], cast: false });
      w.place(hut, u, s * (half + 4.4), 0.45);
    }
    // Cerisiers et érables.
    forest(w, w.banks(120, { from: 0.5, to: 0.76, near: 1.4, far: 18, scale: [0.7, 1.3] }), { tones: ['#ffa8d0', '#ffc4de', '#ff90c2'] });
    forest(w, w.banks(150, { near: 9, far: 55, scale: [0.9, 1.7] }), { seeds: [4, 5, 6], tones: ['#d8485a', '#3a6a5a', '#e8805a', '#2f5a5a'] });
    // Bambous.
    const bamboo = merge(Array.from({ length: 9 }, (_, i) => {
      const x = Math.cos(i * 2.4) * (0.2 + i * 0.13), z = Math.sin(i * 2.4) * (0.2 + i * 0.13), h = 4.5 + (i % 4);
      return [tint(new THREE.CylinderGeometry(0.07, 0.09, h, 6).translate(x, h / 2, z), '#7aa84a'), tint(new THREE.ConeGeometry(0.5, 1.4, 5).translate(x, h + 0.3, z), '#5a9a3a')];
    }).flat());
    w.scatter(bamboo, solid(), w.banks(60, { from: 0.02, to: 0.24, near: 1.8, far: 14 }), { cast: false });
    lilies(w, 80, { from: 0.5, to: 0.76, flower: '#ffc4de' });
    for (const u of [0.26, 0.33, 0.4, 0.8, 0.84, 0.93]) garland(w, u, { count: 11 });
    // Lanternes posées sur l'eau, puis celles qui s'envolent.
    const lamp = new THREE.CylinderGeometry(0.28, 0.21, 0.44, 10);
    floating(w, lamp, mat('#ffb060', { glow: [1.2, 1.8] }), 110, { from: 0.55, to: 1, off: [2.4, half - 0.3], y: 0.3 });
    const sky = new THREE.InstancedMesh(lamp.clone(), new THREE.MeshBasicMaterial({ color: '#ffa04a' }), 140);
    sky.frustumCulled = false;
    w.add(sky);
    const rising = Array.from({ length: 140 }, () => {
      const p = w.side(w.rand(0.7, 1.05), w.rand(-30, 30));
      return { x: p.x, z: p.z, y: w.random(), ph: w.rand(0, 6), k: w.rand(0.7, 1.4) };
    });
    const dummy = new THREE.Object3D();
    w.animate((dt, time) => {
      rising.forEach((l, i) => {
        const y = 3 + ((l.y * 45 + time * (0.6 + l.k * 0.4)) % 45);
        dummy.position.set(l.x + Math.sin(time * 0.35 + l.ph) * 1.2, y, l.z + Math.cos(time * 0.3 + l.ph) * 1.2);
        dummy.scale.setScalar(l.k * Math.min(1, (y - 2) / 4) * Math.min(1, (48 - y) / 7));
        dummy.updateMatrix();
        sky.setMatrixAt(i, dummy.matrix);
      });
      sky.instanceMatrix.needsUpdate = true;
    });
    const gold = mat('#ff8a3a', { rough: 0.25, metal: 0.3 }), pale = mat('#fff4ea', { rough: 0.3 });
    leapers(w, (i) => {
      const koi = new THREE.Group();
      mesh(new THREE.SphereGeometry(1, 16, 12).scale(0.2, 0.27, 0.6), i % 2 ? gold : pale, { parent: koi });
      mesh(new THREE.SphereGeometry(1, 10, 8).scale(0.18, 0.1, 0.25), i % 2 ? pale : gold, { parent: koi, pos: [0, 0.2, 0.05] });
      mesh(new THREE.ConeGeometry(0.27, 0.45, 4).scale(0.15, 1, 1).rotateX(-Math.PI / 2), gold, { parent: koi, pos: [0, 0, -0.75] });
      return koi;
    }, { spots: [0.1, 0.33, 0.55, 0.6, 0.68, 0.9], off: 3.2, height: 1.6, period: 4.5, long: 1.1, travel: 3.5 });
    w.particles({ count: 420, box: 36, color: '#ffc4e0', size: 0.14, fall: 0.6, drift: [0.5, 0.2], sway: 0.9, opacity: 0.95 });
  },
};

// ---------- Le royaume des contes ----------
const contes = {
  id: 'contes', name: 'Le royaume enchanté', seed: 31, boat: 'cygne', width: 11,
  about: 'Château, arc-en-ciel, moulin, licornes, champignons géants et montgolfières.',
  music: 'feerie', ambience: { water: 0.08, birds: true, bells: true },
  course: loop(82, [[3, 0.14, 1.9], [5, 0.07, 0.3]], 1.1, 1),
  look: { top: '#3a8ae8', hor: '#e8f4ff', bot: '#a8d880', sun: '#fff2cc', dir: [-0.35, 0.6, 0.55], sunI: 3, hs: '#e4f4ff', hg: '#6a9a4a', hi: 1.15, fog: '#d8ecfa', near: 130, far: 600, env: 0.55, exposure: 0.95, bloom: 0.35, clouds: 0.5 },
  water: { deep: '#1a6ab8', shallow: '#5ac8e8', waves: 0.85, sparkle: 1 },
  zones: [{ from: 0, name: 'La prairie fleurie' }, { from: 0.22, name: 'Au pied du château' }, { from: 0.5, name: 'La clairière aux licornes' }, { from: 0.74, name: 'Le bois des champignons' }],
  land: (d, x, z) => 0.35 + Math.min(d, 7) * 0.09 + smooth(d, 10, 45) * noise3(x * 0.035, 0, z * 0.035) * 13,
  color(c, x, h, z) {
    const n = noise3(x * 0.12, 6, z * 0.12);
    if (h < 0) c.set('#9ab080');
    else c.set(n > 0.53 ? '#7ccc4a' : '#62b83e').multiplyScalar(0.9 + noise3(x * 0.6, 0, z * 0.6) * 0.2);
  },
  build(w) {
    const half = w.width / 2;
    // Fleurs par milliers.
    const bloom = merge([tint(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 4).translate(0, 0.18, 0), '#3f8a30'), ...Array.from({ length: 5 }, (_, i) => tint(new THREE.SphereGeometry(0.085, 6, 5).scale(1, 0.45, 1).translate(Math.cos(i * 1.26) * 0.09, 0.38, Math.sin(i * 1.26) * 0.09), '#ffffff')), tint(new THREE.SphereGeometry(0.06, 6, 5).translate(0, 0.4, 0), '#ffd23a')]);
    const flowers = w.banks(900, { near: 0.2, far: 13, scale: [0.8, 1.6] }).map((p, i) => ({ ...p, c: ['#ff6fa0', '#ffffff', '#ffd84d', '#a87cff', '#ff8a4a'][i % 5] }));
    w.scatter(bloom, solid(), flowers, { cast: false });
    forest(w, w.banks(150, { near: 6, far: 55, scale: [0.8, 1.7] }), { tones: ['#5cb03c', '#7cc848', '#3f9440', '#ffb0d0'] });
    boulders(w, w.banks(50, { near: 0.2, far: 5, scale: [0.3, 0.9] }), '#c8c4d4', '#8a8894');
    reeds(w, 80, { from: 0.5, to: 0.75 });
    lilies(w, 60, { from: 0.5, to: 0.75 });
    // Le château au milieu du royaume.
    const keep = castle();
    keep.scale.setScalar(1.45);
    w.side(0.33, 0, 0, keep.position);
    keep.position.set(keep.position.x * 0.3, 6, keep.position.z * 0.3);
    w.add(keep);
    mesh(new THREE.CylinderGeometry(17, 24, 8, 30), mat('#8aa870', { rough: 1 }), { parent: w.scene, pos: [keep.position.x, 2, keep.position.z] });
    for (const u of [0.24, 0.44]) bridge(w, u, { stone: '#e8e2f0', rail: '#c0457a', rise: 7 });
    // L'arc-en-ciel enjambe la rivière.
    const rainbow = new THREE.Group();
    ['#ff4f5a', '#ff9a3a', '#ffe04d', '#5ad85a', '#3ab8ff', '#6a6cff', '#b06cff'].forEach((color, i) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(26 - i * 0.85, 0.44, 6, 90, Math.PI), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
      rainbow.add(band);
    });
    w.side(0.66, 0, -2, rainbow.position);
    rainbow.rotation.y = w.heading(0.66);
    w.add(rainbow);
    // Le moulin.
    const mill = new THREE.Group();
    mesh(new THREE.CylinderGeometry(2.1, 3, 9, 10), mat('#f4e8d8', { rough: 0.9 }), { parent: mill, pos: [0, 4.5, 0] });
    mesh(new THREE.ConeGeometry(2.7, 3, 10), mat('#c8504a', { rough: 0.6 }), { parent: mill, pos: [0, 10.5, 0] });
    mesh(new RoundedBoxGeometry(1.2, 2, 0.2, 2, 0.08), mat('#7a4a2a'), { parent: mill, pos: [0, 1, 2.9] });
    const sails = new THREE.Group();
    sails.position.set(0, 8, 2.8);
    mill.add(sails);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      mesh(new THREE.BoxGeometry(0.18, 6.2, 0.14), mat('#7a4a2a'), { parent: arm, pos: [0, 3.1, 0] });
      mesh(new THREE.BoxGeometry(1.3, 4.6, 0.07), mat('#fff6e4', { rough: 0.9 }), { parent: arm, pos: [0.72, 3.7, 0] });
      sails.add(arm);
    }
    w.place(mill, 0.1, -(half + 8.5));
    w.animate((dt, time) => { sails.rotation.z = time * 0.7; });
    // Les licornes.
    const herd = [['#fbfcff', '#ff9ad0'], ['#f4e8ff', '#8ad8ff'], ['#fff4f8', '#c89aff'], ['#eaf8ff', '#ffd257']].map(([coat, mane], i) => {
      const horse = new Horse({ coat, mane, unicorn: true });
      horse.group.scale.setScalar(1.15);
      w.place(horse.group, 0.53 + i * 0.045, (i % 2 ? 1 : -1) * (half + 3.6), null, 0.9);
      return horse;
    });
    w.animate((dt, time) => herd.forEach((h, i) => h.gait(0, 0, time + i * 2, { neigh: Math.max(0, Math.sin(time * 0.5 + i * 1.7) - 0.75) * 4, angle: 0 })));
    // Champignons géants.
    const shroom = mushroomParts();
    const spots = w.banks(70, { from: 0.74, to: 0.99, near: 1.4, far: 18, scale: [0.6, 2.4] });
    w.scatter(shroom.stem, mat('#fff4e8', { rough: 0.8 }), spots);
    ['#e8302f', '#ff8a3a', '#d0489a'].forEach((color, k) => {
      const some = spots.filter((_, i) => i % 3 === k);
      w.scatter(shroom.cap, mat(color, { rough: 0.35 }), some);
      w.scatter(shroom.dots, mat('#fff8f0'), some, { cast: false });
    });
    for (const [u, off, y, a, b] of [[0.15, 20, 17, '#d8394f', '#ffd257'], [0.46, -24, 24, '#3a6ae8', '#fff0f6'], [0.82, 18, 20, '#8b5cff', '#7be0d0']]) {
      const ball = balloon(a, b);
      w.side(u, off, y, ball.position);
      w.add(ball);
      w.animate((dt, time) => { ball.position.y = y + Math.sin(time * 0.4 + u * 11) * 1.8; });
    }
    birds(w, { count: 10, y: 24, u: 0.33, radius: 26, size: 0.8 });
    w.particles({ count: 220, box: 36, color: '#fff6c8', size: 0.1, fall: -0.1, sway: 1.2, opacity: 0.85, additive: true });
  },
};

export default [cristaux, bonbons, lanternes, contes];
