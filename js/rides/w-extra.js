// Trois voyages de plus : le volcan, le pays des bonbons et le corps humain (proposition 82).
import { THREE, mat, mesh, mergeGeometries, noise3, canvasTexture } from '../core.js';
import { Builder, FLAG } from '../track.js';
import { sound } from '../audio.js';
import { houseParts, boulder } from './props.js';
import { dress } from './dress.js';

const station = (y) => new Builder(0, y, 0, 0).straight(18, 0, FLAG.STATION);
const lift = (b, len, rise) => b.straight(len, rise, FLAG.LIFT);
const col = (c) => new THREE.Color(c);

// ---------- Le volcan ----------
function volcanTrack() {
  const b = lift(station(9).mark('camp').glide(40, 0, 8), 55, 24).mark('jungle')
    .glide(30, 0, 11).bend(70, 40, -4, 11).bend(-70, 40, -4, 11).glide(40, 0, 11)
    .mark('lava').straight(45, -12).glide(80, 0, 13).bend(-90, 55, 0, 13).glide(40, 0, 13).bend(90, 55, 0, 13)
    .mark('cave').glide(50, -2, 10).bend(55, 45, 0, 10).glide(40, 0, 10).bend(-55, 45, 0, 10).glide(40, 0, 10);
  lift(b, 110, 60).mark('crater')
    .glide(30, 0, 9).turn(360, 30, 6, 30).glide(20, 0, 8)
    .mark('erupt').straight(75, -56).loop(11, 5).hill(34, 11).corkscrew(38, 4).camel(80, 9, 3)
    .mark('return').bend(80, 45, 0, 12).bend(-80, 45, 0, 12).glide(60, -4, 10);
  return b.arrive();
}

const volcan = {
  id: 'volcan',
  name: 'Le Volcan en éruption',
  about: 'Jungle brûlante, rivière de lave, grotte de cristaux et plongée depuis le cratère.',
  track: volcanTrack,
  theme: {
    seed: 71, rail: '#ff7a2a', spine: '#2a1a1a', realRail: '#b0481a', realSpine: '#24181a', accent: '#c0361a',
    arch: 'os', train: 'dragon', trail: 'poussiere', beads: ['#ff5a2a', '#ffd23f'],
    cars: ['#c0361a', '#2a1a1a', '#ff7a2a', '#2a1a1a', '#c0361a'], real: { paint: '#7a1c10', accent: '#e8952a' },
  },
  look: {
    top: '#2a1a3a', hor: '#ff8a4a', bot: '#4a1a14', sun: '#ffb070', dir: [-0.5, 0.28, 0.6], sunI: 2.4,
    hs: '#ffb89a', hg: '#5a2018', hi: 0.85, fog: '#7a3a34', near: 90, far: 620, env: 0.55, exposure: 1, bloom: 0.6, clouds: 0.5, glow: 0.8,
  },
  zones: [
    { mark: 'camp', name: 'Le camp des explorateurs' }, { mark: 'jungle', name: 'La jungle fumante' }, { mark: 'lava', name: 'La rivière de lave' },
    { mark: 'cave', name: 'La grotte aux cristaux' }, { mark: 'crater', name: 'Le bord du cratère' }, { mark: 'erupt', name: 'L’éruption' }, { mark: 'return', name: 'La fuite' },
  ],
  ambience: { wind: 0.04, birds: false },
  build(w) {
    const M = (n, plus = 0) => w.mark(n, plus);
    const rr = (a, b) => w.rand(a, b);
    // Le cratère : au centre de la grande spirale.
    const crater = new THREE.Vector3();
    let n = 0, high = 0;
    for (let s = M('crater', 30); s < M('erupt', -20); s += 4, n++) {
      const p = w.at(s).p;
      crater.add(p);
      high += p.y;
    }
    crater.divideScalar(n);
    high /= n;
    const ground = w.terrain({
      cell: 7, margin: 160, clearance: 3.5, flat: 6, slope: 0.9,
      height: (x, z) => {
        let h = w.contour(x, z, 9, -4, 38) + (noise3(x * 0.022, 0, z * 0.022) - 0.45) * 16 + (noise3(x * 0.09, 3, z * 0.09) - 0.5) * 3;
        // Le volcan s'élève sous la spirale, avec sa bouche au milieu.
        const d = Math.hypot(x - crater.x, z - crater.z);
        const cone = Math.min(high - 6, (high + 14) * Math.max(0, 1 - d / 95));
        h = Math.max(h, d < 16 ? Math.min(cone, high - 22 + d * 0.9) : cone);
        return h;
      },
      color: (c, x, y, z, ny) => {
        const vein = Math.abs(noise3(x * 0.028, 7, z * 0.028) - 0.5);
        c.set('#2e2224').lerp(col('#4a3430'), noise3(x * 0.06, 1, z * 0.06));
        if (ny > 0.85 && noise3(x * 0.012, 4, z * 0.012) > 0.58) c.lerp(col('#3a5a2a'), 0.8);
        if (vein < 0.018) c.lerp(col('#ff6a1a'), 1 - vein / 0.018);
      },
    });
    // La rivière de lave coule sous la voie.
    const lava = [], glow = [];
    for (let s = M('lava', 20); s < M('cave', -10); s += 4) {
      for (let k = 0; k < 2; k++) {
        const p = w.beside(s, 7 + rr(-3, 3) + k * 4, 0);
        p.y = ground(p.x, p.z) + 0.4;
        lava.push({ x: p.x, y: p.y, z: p.z, s: rr(3, 5), sy: 0.18, ry: rr(0, 6) });
        if (s % 12 < 4) glow.push({ x: p.x, y: p.y + 1.2, z: p.z, s: rr(7, 11) });
      }
    }
    lava.push(...Array.from({ length: 14 }, () => ({ x: crater.x + rr(-8, 8), y: high - 20, z: crater.z + rr(-8, 8), s: rr(4, 9), sy: 0.15 })));
    w.scatter(new THREE.SphereGeometry(1, 12, 8), mat('#ff6a1a', { glow: [1.6, 2.6] }), lava, { cast: false });
    w.billboards(glow, { color: '#ff7a2a', shade: '#ff3a0a', opacity: 0.4, additive: true, fog: false });
    w.billboards([{ x: crater.x, y: high - 14, z: crater.z, w: 30, h: 26 }], { color: '#ffb040', shade: '#ff3a0a', opacity: 0.55, additive: true, fog: false });
    // Les pentes brûlées : arbres calcinés, blocs de basalte, herbes rousses et braises.
    dress(w, [
      ['snag', ['#241410', '#3a221a'], 300, { near: 5, far: 46, size: [0.8, 2.1] }],
      ['stone', ['#2a1a18', '#3a2420', '#54302a'], 700, { near: 4, far: 50, size: [0.5, 2.3] }],
      ['tuft', ['#8a5a24', '#6a4a20', '#a86a2a'], 450, { near: 4, far: 40, size: [0.6, 1.4] }],
      ['ember', ['#ff7a1a', '#ffb02e'], 220, { near: 4, far: 40, size: [0.6, 1.8], glow: 1.7, sink: 0 }],
    ], { seed: 67, avoid: (p) => lava.some((l) => (l.x - p.x) ** 2 + (l.z - p.z) ** 2 < (l.s + 0.6) ** 2) });
    const smoke = [];
    for (let k = 0; k < 40; k++) smoke.push({ x: crater.x + rr(-9, 9) + k * 1.1, y: high + 4 + k * 2.4, z: crater.z + rr(-9, 9), s: 12 + k * 0.9 });
    w.billboards(smoke, { color: '#5a4448', shade: '#2a1c24', opacity: 0.75 });
    // Rochers, fougères et troncs calcinés.
    const rock = boulder(3);
    w.scatter(rock, mat('#3a2a2a', { realColor: '#2a1e1e', rough: 1 }), w.along(420, { near: 7, far: 80 }).map((p) => ({ x: p.x, y: p.y, z: p.z, s: rr(0.8, 3.4), ry: rr(0, 6) })));
    const fern = mergeGeometries(Array.from({ length: 7 }, (_, i) => new THREE.ConeGeometry(0.28, 2.6, 4).translate(0, 1.3, 0).rotateZ(0.75).rotateY((i / 7) * Math.PI * 2)));
    w.scatter(fern, mat('#3f8a3a', { realColor: '#2f5a2a', rough: 0.9 }), w.along(260, { near: 8, far: 50, from: M('jungle'), to: M('lava', 60) }).map((p) => ({ x: p.x, y: p.y - 0.2, z: p.z, s: rr(1, 2.6), ry: rr(0, 6) })));
    w.scatter(new THREE.CylinderGeometry(0.18, 0.4, 7, 7).translate(0, 3.5, 0), mat('#241a1a', { rough: 1 }), w.along(120, { near: 9, far: 60 }).map((p) => ({ x: p.x, y: p.y - 0.4, z: p.z, s: rr(0.6, 1.8), rz: rr(-0.25, 0.25) })));
    // La grotte aux cristaux.
    w.tunnel(M('cave', 6), M('cave', 150), mat('#4a2a34', { rough: 1, side: THREE.BackSide }), { radius: 5.6, bumps: 0.35 });
    const crystals = [];
    for (let s = M('cave', 12); s < M('cave', 144); s += 3) {
      const a = rr(0, Math.PI * 2);
      const p = w.beside(s, Math.cos(a) * 4.3, Math.sin(a) * 3.4 + 1.3);
      crystals.push({ x: p.x, y: p.y, z: p.z, s: rr(0.4, 1), rx: rr(-1, 1), rz: a, c: w.pick(['#7ff0ff', '#ff8ae0', '#ffd23f']) });
    }
    for (const c of ['#7ff0ff', '#ff8ae0', '#ffd23f']) w.scatter(new THREE.OctahedronGeometry(0.6).scale(0.5, 1.6, 0.5), mat(c, { glow: [1.7, 2.8] }), crystals.filter((k) => k.c === c).map((k) => ({ ...k, c: null })), { cast: false });
    w.hoops([M('erupt', 40), M('erupt', 66)], ['#ff6a1a', '#ffd23f'], { radius: 4 });
    w.particles({ count: 700, box: 60, color: '#ff9a3a', size: 0.22, fall: -1.8, sway: 0.8, additive: true });
    // Un repère pour photographier le cratère.
    const mouth = new THREE.Object3D();
    mouth.position.set(crater.x, high - 8, crater.z);
    mouth.userData.sight = 'Cratère en éruption';
    w.add(mouth);
    // Des bombes de lave jaillissent du cratère.
    let clock = 2;
    w.updaters.push((dt) => {
      clock -= dt;
      if (clock > 0) return;
      clock = rr(0.6, 1.8);
      w.confetti.burst(new THREE.Vector3(crater.x + rr(-5, 5), high - 8, crater.z + rr(-5, 5)), 80, 22, 2.2, w.pick(['#ff6a1a', '#ffd23f', '#ff3a0a']), 16);
      if (w.audible && Math.random() < 0.4) sound.boom();
    });
  },
};

// ---------- Le pays des bonbons ----------
function bonbonsTrack() {
  const b = lift(station(8).mark('shop').glide(30, 0, 8), 40, 16).mark('lollipops')
    .glide(30, 0, 10).bend(60, 40, -2, 10).bend(-60, 40, -2, 10).slalom(60, 26, 3, 11)
    .mark('choco').straight(30, -9).glide(70, 0, 12).bend(100, 45, 0, 11).glide(30, 0, 11).bend(-100, 45, 0, 11)
    .mark('donuts').glide(50, 0, 14).camel(66, 6, 3).glide(30, 0, 12);
  lift(b, 80, 44).mark('cotton')
    .glide(50, 0, 10).bend(-70, 50, 0, 10).glide(40, -3, 10).bend(70, 50, 0, 10).glide(30, 0, 9)
    .mark('drop').straight(62, -48).loop(9.5, 5).corkscrew(36, 4).hill(30, 8)
    .mark('return').turn(360, 22, 4, 40).bend(70, 45, 0, 11).bend(-70, 45, 0, 11).glide(40, -2, 9);
  return b.arrive();
}

// Une spirale de sucre, peinte une fois pour toutes les sucettes.
function swirl(a, b) {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = b;
    g.lineWidth = 20;
    g.beginPath();
    for (let i = 0; i < 220; i++) {
      const t = i * 0.12, r = i * 0.6;
      const x = 128 + Math.cos(t) * r, y = 128 + Math.sin(t) * r;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  });
}

const bonbons = {
  id: 'bonbons',
  name: 'Le Pays des Bonbons',
  about: 'Sucettes géantes, rivière de chocolat, anneaux de beignets et nuages de barbe à papa.',
  track: bonbonsTrack,
  theme: {
    seed: 83, rail: '#ff4f8b', spine: '#fff4e4', realRail: '#c83a6a', realSpine: '#e8dcc8', accent: '#ff4f8b',
    arch: 'sucre', train: 'bolide', trail: 'etoiles', beads: ['#ff4f8b', '#8ae8ff', '#ffd23f', '#8fe07a'],
    cars: ['#ff4f8b', '#8ae8ff', '#ffd23f', '#8fe07a', '#c89aff'], real: { paint: '#c83a6a', accent: '#f4e4c0' },
  },
  look: {
    top: '#5fb4ff', hor: '#ffd6ea', bot: '#ffe8f4', sun: '#fff0d8', dir: [0.45, 0.55, 0.55], sunI: 2.8,
    hs: '#e8f0ff', hg: '#ffc8dc', hi: 1, fog: '#ffdcec', near: 130, far: 760, env: 0.7, exposure: 0.95, bloom: 0.3, clouds: 0.7,
  },
  zones: [
    { mark: 'shop', name: 'La confiserie' }, { mark: 'lollipops', name: 'La forêt de sucettes' }, { mark: 'choco', name: 'La rivière de chocolat' },
    { mark: 'donuts', name: 'Les anneaux de beignets' }, { mark: 'cotton', name: 'Les nuages de barbe à papa' }, { mark: 'drop', name: 'Le toboggan de sirop' },
    { mark: 'return', name: 'Le retour des gourmands' },
  ],
  ambience: { birds: true },
  build(w) {
    const M = (n, plus = 0) => w.mark(n, plus);
    const rr = (a, b) => w.rand(a, b);
    const ground = w.terrain({
      cell: 7, margin: 140, clearance: 3.6, flat: 7, slope: 0.75,
      height: (x, z) => w.contour(x, z, 9, -3, 38) + (noise3(x * 0.018, 0, z * 0.018) - 0.45) * 14,
      color: (c, x, y, z) => {
        const k = noise3(x * 0.016, 2, z * 0.016);
        c.set(k > 0.56 ? '#b8ecc8' : k > 0.44 ? '#ffc4dc' : '#fff0d0').lerp(col('#ffffff'), noise3(x * 0.2, 5, z * 0.2) * 0.3);
      },
    });
    const PASTEL = ['#ff4f8b', '#8ae8ff', '#ffd23f', '#8fe07a', '#c89aff', '#ff9a4a'];
    const items = (count, o, size) => w.along(count, o).map((p) => ({ x: p.x, y: p.y - 0.3, z: p.z, s: rr(...size), ry: rr(0, 6), c: w.pick(PASTEL) }));
    // Vermicelles de sucre partout au sol.
    w.scatter(new THREE.CapsuleGeometry(0.16, 0.7, 3, 6).rotateZ(Math.PI / 2), mat('#ffffff', { rough: 0.4 }), items(900, { near: 5, far: 55 }, [0.7, 1.5]).map((i) => ({ ...i, y: i.y + 0.4 })), { cast: false });
    // Sucettes géantes.
    const sticks = w.along(150, { near: 9, far: 60, from: M('shop'), to: M('donuts') });
    w.scatter(new THREE.CylinderGeometry(0.2, 0.2, 7, 8).translate(0, 3.5, 0), mat('#ffffff', { rough: 0.4 }), sticks.map((p) => ({ x: p.x, y: p.y - 0.3, z: p.z })));
    PASTEL.slice(0, 4).forEach((c, k) => {
      const pair = mat('#ffffff', { map: swirl(c, '#ffffff'), rough: 0.25 });
      w.scatter(new THREE.CylinderGeometry(2.1, 2.1, 0.5, 28).rotateX(Math.PI / 2), pair, sticks.filter((_, i) => i % 4 === k).map((p) => ({ x: p.x, y: p.y + 8.4, z: p.z, ry: rr(0, 3.1) })));
    });
    // Gommes, sucres d'orge et maisons en pain d'épices.
    w.scatter(new THREE.SphereGeometry(1.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffffff', { rough: 0.2 }), items(240, { near: 7, far: 70 }, [0.8, 2.4]));
    const cane = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, 4, 0], [0.3, 5.2, 0], [1.3, 5.4, 0], [1.9, 4.5, 0]].map((p) => new THREE.Vector3(...p))), 30, 0.32, 9);
    w.scatter(cane, mat('#ffffff', { map: swirl('#e8303c', '#ffffff'), rough: 0.25 }), w.along(110, { near: 8, far: 45 }).map((p) => ({ x: p.x, y: p.y - 0.4, z: p.z, s: rr(0.8, 1.7), ry: rr(0, 6) })));
    const house = houseParts(5, 3.2, 5.4);
    const homes = w.along(34, { near: 14, far: 55, gap: 12, tries: 6 }).map((p) => ({ x: p.x, y: p.y - 0.3, z: p.z, ry: rr(0, 6), s: rr(0.9, 1.5) }));
    w.scatter(house.body, mat('#b8763a', { rough: 0.8 }), homes);
    w.scatter(house.roof, mat('#fff4e4', { rough: 0.6 }), homes);
    w.scatter(house.windows, mat('#ff8ac0', { glow: [0.8, 2] }), homes, { cast: false });
    // La rivière de chocolat.
    const choco = [], foam = [];
    for (let s = M('choco', 30); s < M('donuts', -20); s += 3.5) {
      const p = w.beside(s, -9, 0);
      p.y = ground(p.x, p.z) + 0.35;
      choco.push({ x: p.x, y: p.y, z: p.z, s: rr(4, 5.4), sy: 0.16, ry: rr(0, 6) });
      if (w.random() < 0.3) foam.push({ x: p.x + rr(-3, 3), y: p.y + 0.6, z: p.z + rr(-3, 3), s: rr(0.4, 0.9) });
    }
    w.scatter(new THREE.SphereGeometry(1, 14, 8), mat('#6a3a1c', { rough: 0.12, metal: 0.2 }), choco, { cast: false });
    w.scatter(new THREE.SphereGeometry(1, 10, 8), mat('#fff4e4', { rough: 0.9 }), foam, { cast: false });
    // On traverse des beignets géants.
    for (let k = 0; k < 9; k++) {
      const s = M('donuts', 8 + k * 17);
      const f = w.at(s);
      const g = new THREE.Group();
      mesh(new THREE.TorusGeometry(4.4, 1.15, 14, 44), mat('#d8964a', { rough: 0.7 }), { parent: g });
      mesh(new THREE.TorusGeometry(4.4, 1.2, 14, 44), mat(PASTEL[k % PASTEL.length], { rough: 0.25 }), { parent: g, pos: [0, 0, 0.32], scale: [1, 1, 0.75] });
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        mesh(new THREE.CapsuleGeometry(0.09, 0.36, 3, 6), mat(PASTEL[(i + k) % PASTEL.length], { rough: 0.4 }), { parent: g, pos: [Math.cos(a) * (4.4 + Math.sin(i * 7) * 0.5), Math.sin(a) * (4.4 + Math.sin(i * 7) * 0.5), 1.3], rot: [0, 0, i * 2], cast: false });
      }
      g.position.copy(f.p).addScaledVector(f.u, 0.9);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.t);
      g.userData.sight = 'Beignet géant';
      w.scene.add(g);
      w.on(s, () => w.audible && sound.marimba(8 + k, 0.14));
    }
    // Barbe à papa.
    const floss = [];
    for (let s = M('cotton', 10); s < M('drop', -10); s += 8) {
      for (const side of [-1, 1]) {
        const p = w.beside(s, side * rr(9, 26), rr(-7, 6));
        for (let k = 0; k < 4; k++) floss.push({ x: p.x + rr(-3, 3), y: p.y + rr(-1.5, 2.5), z: p.z + rr(-3, 3), s: rr(5, 9) });
      }
    }
    w.billboards(floss, { color: '#ffc0e4', shade: '#ff8ac8', opacity: 0.92 });
    // Le sol sucré : boules de gomme, petites sucettes et petits gâteaux.
    dress(w, [
      ['gumdrop', PASTEL, 380, { near: 4, far: 46, size: [0.4, 1.3] }],
      [['stick', 'lolly', ['swirl', '#ffffff']], PASTEL, 150, { near: 5, far: 40, size: [0.6, 1.3], base: '#ffffff' }],
      [['cake', 'cream', ['cherry', '#d81e3c']], ['#ffffff', '#ff9ac4', '#c8f0d8', '#ffe29a'], 130, { near: 6, far: 44, size: [0.8, 2], base: '#c8864a' }],
    ], { seed: 68, avoid: (p) => choco.some((c) => (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < (c.s + 0.6) ** 2) });
    w.hoops([M('drop', 40), M('return', 40), M('return', 90)], PASTEL);
    w.particles({ count: 320, box: 46, color: '#ffffff', size: 0.2, fall: 0.8, sway: 1 });
  },
};

// ---------- Le corps humain ----------
function corpsTrack() {
  const b = lift(station(20).mark('mouth').glide(30, 0, 8), 24, 8).mark('throat')
    .straight(48, -24).glide(40, 0, 13).slalom(50, 30, 2, 13)
    .mark('lungs').glide(40, 0, 9).bend(110, 40, 0, 9).glide(30, 3, 9).bend(-110, 40, 0, 9).glide(40, 0, 9)
    .mark('heart').glide(30, 0, 9).turn(360, 26, 5, 30).glide(30, 0, 12)
    .mark('blood').straight(30, -12).glide(50, 0, 17).corkscrew(60, 5, 2).slalom(70, 30, 4, 17).camel(60, 6, 3).loop(9, 5);
  lift(b, 90, 48).mark('brain')
    .glide(50, 0, 10).bend(-80, 46, 0, 10).glide(40, 0, 10).bend(80, 46, 0, 10).glide(40, 0, 10)
    .mark('exit').straight(64, -50).hill(32, 9).corkscrew(36, 4).bend(60, 50, 0, 11).bend(-60, 50, 0, 11).glide(50, -3, 10);
  return b.arrive();
}

const corps = {
  id: 'corps',
  name: 'Voyage dans le Corps humain',
  about: 'Gorge, poumons, cœur qui bat, globules rouges et étincelles du cerveau.',
  track: corpsTrack,
  theme: {
    seed: 97, rail: '#ffd8e0', spine: '#8a1a3a', realRail: '#d8b0b8', realSpine: '#6a142c', accent: '#c0204a',
    arch: 'anneaux', train: 'sousmarin', trail: 'bulles', beads: ['#ff8ab0', '#8ae8ff'],
    cars: ['#8ae8ff', '#ffffff', '#ffd23f', '#ffffff', '#8ae8ff'], real: { paint: '#c8ccd4', accent: '#3a8ab0' },
  },
  look: {
    top: '#2a0a20', hor: '#8a2444', bot: '#3a0a1c', sun: '#ffc0c8', dir: [0.3, 0.7, 0.4], sunI: 1.9,
    hs: '#ffc8d8', hg: '#6a1430', hi: 1.15, fog: '#5a1430', near: 60, far: 420, env: 0.6, exposure: 1, bloom: 0.55, clouds: 0, glow: 0.8,
  },
  zones: [
    { mark: 'mouth', name: 'La bouche' }, { mark: 'throat', name: 'La grande descente de la gorge' }, { mark: 'lungs', name: 'Les poumons' },
    { mark: 'heart', name: 'Le cœur' }, { mark: 'blood', name: 'Dans le sang' }, { mark: 'brain', name: 'Le cerveau' }, { mark: 'exit', name: 'La sortie' },
  ],
  ambience: { wind: 0.02, birds: false },
  build(w) {
    const M = (n, plus = 0) => w.mark(n, plus);
    const rr = (a, b) => w.rand(a, b);
    const flesh = (color) => mat(color, { rough: 0.55, side: THREE.DoubleSide, glow: [0.16, 0.45] });
    // Les dents à l'entrée.
    for (let k = 0; k < 2; k++) {
      const s = M('mouth', 30 + k * 6);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const p = w.beside(s, Math.cos(a) * 5, Math.sin(a) * 4.4 + 1.2);
        mesh(new THREE.ConeGeometry(0.55, 1.5, 8), mat('#fff8ec', { rough: 0.2, glow: [0.2, 0.5] }), { parent: w.scene, pos: p.toArray(), rot: [0, w.heading(s), a + Math.PI / 2] });
      }
    }
    w.tunnel(M('throat', 0), M('lungs', 10), flesh('#c8506a'), { radius: 5.4, bumps: 0.16 });
    // Les anneaux de la gorge.
    for (let s = M('throat', 6); s < M('lungs'); s += 9) {
      const f = w.at(s);
      const ring = w.mesh(new THREE.TorusGeometry(5, 0.3, 8, 40), flesh('#ff9aae'), { cast: false });
      ring.position.copy(f.p).addScaledVector(f.u, 1.2);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.t);
    }
    // Les poumons : des grappes d'alvéoles de part et d'autre.
    const sacs = [], stems = [];
    for (let s = M('lungs', 16); s < M('heart', -10); s += 9) {
      for (const side of [-1, 1]) {
        const p = w.beside(s, side * rr(9, 24), rr(-6, 8));
        if (!w.clear(p.x, p.y, p.z, 6)) continue;
        for (let k = 0; k < 6; k++) sacs.push({ x: p.x + rr(-2, 2), y: p.y + rr(-2, 2), z: p.z + rr(-2, 2), s: rr(0.9, 1.8) });
        stems.push({ x: p.x, y: p.y - 4, z: p.z, s: rr(0.8, 1.3), rz: rr(-0.4, 0.4) });
      }
    }
    w.scatter(new THREE.SphereGeometry(1, 14, 10), flesh('#ff9ab4'), sacs);
    w.scatter(new THREE.CylinderGeometry(0.35, 0.6, 7, 8), flesh('#d86a86'), stems);
    // Le cœur bat au milieu de la grande spirale.
    const centre = new THREE.Vector3();
    let n = 0;
    for (let s = M('heart', 34); s < M('blood', -34); s += 4, n++) centre.add(w.at(s).p);
    centre.divideScalar(n);
    const shape = new THREE.Shape();
    shape.moveTo(0, -5);
    shape.bezierCurveTo(-9, 1, -6.5, 8, 0, 3.6);
    shape.bezierCurveTo(6.5, 8, 9, 1, 0, -5);
    const heartGeo = new THREE.ExtrudeGeometry(shape, { depth: 3.4, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.8, bevelSegments: 6, curveSegments: 20 }).translate(0, -1, -1.7);
    const heart = w.mesh(heartGeo, mat('#d81e3c', { rough: 0.3, glow: [0.35, 0.9] }));
    heart.position.copy(centre);
    heart.userData.sight = 'Cœur';
    let beat = 0, last = 0;
    w.updaters.push((dt, time) => {
      beat = (time * 1.25) % 1;
      const k = beat < 0.12 ? Math.sin((beat / 0.12) * Math.PI) : beat > 0.2 && beat < 0.32 ? 0.6 * Math.sin(((beat - 0.2) / 0.12) * Math.PI) : 0;
      heart.scale.setScalar(1.15 + k * 0.16);
      heart.rotation.y = time * 0.2;
      if (w.audible && beat < last && heart.position.distanceTo(w.at(w.s).p) < 60) sound.tone(58, 0.22, { type: 'sine', gain: 0.22, to: 40 });
      last = beat;
    });
    // Les vaisseaux et leurs globules rouges.
    w.tunnel(M('blood', 4), M('blood', 190), flesh('#7a1028'), { radius: 6, bumps: 0.12 });
    const cell = new THREE.TorusGeometry(0.62, 0.4, 10, 20).scale(1, 1, 0.55);
    const cells = [];
    for (let s = M('heart'); s < M('brain'); s += 1.6) {
      const a = rr(0, Math.PI * 2), r = rr(2.8, 4.8);
      const p = w.beside(s, Math.cos(a) * r, Math.sin(a) * r + 1.2);
      cells.push({ x: p.x, y: p.y, z: p.z, s: rr(0.6, 1.1), rx: rr(0, 3), ry: rr(0, 3) });
    }
    w.scatter(cell, mat('#e8263c', { rough: 0.35, glow: [0.25, 0.7] }), cells, { cast: false });
    w.scatter(new THREE.IcosahedronGeometry(0.8, 1), mat('#f4f0ff', { rough: 0.4, glow: [0.3, 0.8] }), cells.filter((_, i) => i % 11 === 0).map((c) => ({ ...c, y: c.y + 0.6 })), { cast: false });
    // Le cerveau : des neurones reliés, parcourus d'étincelles.
    const nodes = [];
    for (let s = M('brain', 10); s < M('exit', -6); s += 7) {
      const p = w.beside(s, (w.random() < 0.5 ? -1 : 1) * rr(7, 26), rr(-8, 11));
      if (w.clear(p.x, p.y, p.z, 5)) nodes.push(p);
    }
    w.scatter(new THREE.IcosahedronGeometry(1, 1), mat('#c89aff', { rough: 0.3, glow: [0.7, 1.8] }), nodes.map((p) => ({ x: p.x, y: p.y, z: p.z, s: rr(0.9, 1.8) })), { cast: false });
    const links = [];
    nodes.forEach((p, i) => {
      const near = nodes.map((q, j) => [q.distanceTo(p), j]).filter(([d, j]) => j > i && d < 34).sort((a, b) => a[0] - b[0]).slice(0, 2);
      for (const [, j] of near) links.push([p, nodes[j]]);
    });
    const axons = mergeGeometries(links.map(([a, b]) => {
      const mid = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(rr(-3, 3), rr(-3, 3), rr(-3, 3)));
      return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 14, 0.13, 6);
    }));
    w.mesh(axons, mat('#8a6ad8', { rough: 0.5, glow: [0.3, 0.9] }), { cast: false });
    let clock = 1;
    w.updaters.push((dt) => {
      clock -= dt;
      if (clock > 0 || !nodes.length) return;
      clock = 0.18;
      w.confetti.burst(nodes[Math.floor(Math.random() * nodes.length)], 26, 6, 0.8, w.pick(['#8ae8ff', '#fff6a8', '#ff8ae0']), 0);
    });
    w.hoops([M('exit', 40), M('exit', 80)], ['#8ae8ff', '#ffffff']);
    w.particles({ count: 500, box: 40, color: '#ff9ab8', size: 0.2, fall: 0.2, sway: 1.2, additive: true });
  },
};

export default [volcan, bonbons, corps];
