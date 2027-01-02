// 14. Le Grand Plongeon : un grand huit posé sur la mer, qui plonge dans un tunnel sous-marin.
import { THREE, mat, applyStyle, rng } from '../core.js';
import { sound } from '../audio.js';
import { Builder, FLAG } from '../track.js';
import { PLUS } from '../layout.js';
import { glow, cloth, ball, cone, ring, beam } from '../park/kit.js';
import { signpost } from '../park/attractions.js';
import { paint, box, cyl, put, group, bake, board, gold, white, dark, chrome, wood, stone, COLORS, neighbour } from './outils.js';
import { trackRide, buildTrack } from './rail.js';
import { boucle } from './atelier.js';

const O = { x: -3600, z: 2600 }, FOND = -19;
const TAU = Math.PI * 2, tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), turned = new THREE.Object3D();

// Une plongée : on tombe dans la mer, on serpente au fond, puis l'on ressort d'un bond.
function plongee(b, k, twist) {
  const way = k % 2 ? -1 : 1;
  b.straight(46, -(b.pos.y + 8), FLAG.FREE).glide(20, -2, 14);
  b.bend(way * 95, 20, -1, 13, 30).glide(18, 3, 12);
  if (twist) { b.v = 13; b.corkscrew(34, 2.4); }
  b.bend(-way * 80, 18, -2, 12, 30).glide(24, -1, 12).bend(way * 60, 20, 2, 13, 26);
  return b.glide(34, 4 - b.pos.y + 6, 15);
}
function tracer(dives, twist) {
  const b = new Builder(O.x, 4, O.z, 90);
  b.mark('quai').straight(16, 0, FLAG.STATION).straight(46, 21, FLAG.LIFT).straight(6, 0);
  for (let k = 0; k < dives; k++) {
    plongee(b, k, twist);
    if (k < dives - 1) b.bend(70, 18, 0, 10, 26).straight(34, 13, FLAG.LIFT).straight(5, 0);
  }
  b.bend(80, 20, 0, 12, 28);
  boucle(b);
  return b.open();
}

// ---------- Ce qui vit au fond ----------
const DECORS = [
  ['récif de corail', (g, at, r) => {
    for (let i = 0; i < 150; i++) {
      const [x, z] = at(3.5), c = ['#ff6a8a', '#ff9a3c', '#b07cff', '#ffd23f', '#3ee8c8'][i % 5], h = 1 + r() * 2.6;
      if (i % 3 === 0) for (let k = 0; k < 5; k++) put(g, cyl(0.1, 0.24, h * (0.6 + k * 0.1), 6), paint(c), [x + Math.cos(k * 1.3) * 0.5, FOND + h * 0.4, z + Math.sin(k * 1.3) * 0.5], [Math.cos(k) * 0.4, 0, Math.sin(k) * 0.4]);
      else if (i % 3 === 1) put(g, ball(h * 0.6, 12, 8), paint(c, { rough: 1 }), [x, FOND + 0.2, z], null, [1, 0.7, 1]);
      else put(g, new THREE.TorusKnotGeometry(h * 0.3, 0.14, 34, 6, 2, 3), paint(c), [x, FOND + h * 0.4, z]);
    }
  }],
  ['épaves de pirates', (g, at, r) => {
    for (let i = 0; i < 6; i++) {
      const [x, z] = at(9), a = r() * TAU, s = group(g, x, FOND + 1.6, z, a);
      s.rotation.z = 0.3 + r() * 0.3;
      put(s, ball(3.4, 16, 10), wood(), [0, 0, 0], null, [0.8, 0.6, 2.1]);
      put(s, box(4.6, 0.3, 11, 0.1), paint('#6b4626'), [0, 1.5, 0]);
      for (const k of [-2.6, 2.4]) put(s, cyl(0.18, 0.26, 9, 8), paint('#6b4626'), [0, 5.6, k], [0.12 * k, 0, 0]), put(s, box(4.6, 2.6, 0.08), cloth('#e8dcc0', '#b9a888', 6), [0.6, 6, k], [0, 0.3, 0.1]);
      const c = group(g, x + 5, FOND + 0.5, z + 3, a);
      put(c, box(1.6, 0.9, 1, 0.1), paint('#8a5a2c'), [0, 0, 0]);
      for (let k = 0; k < 9; k++) put(c, ball(0.24, 8, 6), glow('#ffd23f', 0.7, 1.6), [(r() - 0.5) * 1.4, 0.55 + r() * 0.2, (r() - 0.5) * 0.8]);
    }
  }],
  ['abysses lumineux', (g, at, r) => {
    for (let i = 0; i < 110; i++) {
      const [x, z] = at(3.5), c = ['#3ee8ff', '#8a5aff', '#5aff9a', '#ff5ad0'][i % 4], h = 1 + r() * 4;
      put(g, cyl(0.07, 0.16, h, 6), paint('#26406a'), [x, FOND + h / 2, z]);
      put(g, ball(0.3 + r() * 0.35, 12, 8), glow(c, 1.3, 2.8), [x, FOND + h, z]);
    }
  }],
  ['cité engloutie', (g, at, r) => {
    for (let i = 0; i < 46; i++) {
      const [x, z] = at(5), h = 4 + r() * 6;
      if (i % 4 === 0) {
        put(g, box(7, 1, 5, 0.1), stone(), [x, FOND + 0.5, z]);
        for (const sx of [-2.8, 2.8]) for (const sz of [-1.8, 1.8]) put(g, cyl(0.4, 0.5, 5, 12), stone(), [x + sx, FOND + 3.5, z + sz]);
        put(g, cone(4.6, 2, 4).rotateY(Math.PI / 4), stone(), [x, FOND + 7, z], null, [1, 1, 0.7]);
      } else put(g, cyl(0.5, 0.65, h, 12), paint('#b8c6bd', { rough: 1 }), [x, FOND + h / 2, z], i % 3 ? null : [0.2, 0, 0.35]);
    }
  }],
  ['grottes de cristal', (g, at, r) => {
    for (let i = 0; i < 120; i++) {
      const [x, z] = at(4), h = 2 + r() * 6;
      put(g, cone(0.4 + r() * 0.7, h, 6), i % 3 ? paint(['#8fe8ff', '#c9a6ff', '#ffb7e0'][i % 3], { rough: 0.1, metal: 0.3 }) : glow('#9ff0ff', 0.9, 2.2), [x, FOND + h / 2 - 0.4, z], [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7]);
    }
  }],
];
const TUNNELS = [['verre', '#bfefff', 0.16], ['aucun', null, 0], ['arc-en-ciel', '#ffffff', 0.08], ['or et bleu', '#ffe9a8', 0.14], ['bulle rose', '#ffb7e6', 0.24]];

export function grandPlongeon(ctx) {
  // ---------- Dans le parc : l'embarcadère et sa maquette ----------
  const still = group(ctx.still), { x, z } = PLUS.plongeon;
  put(still, cyl(3.4, 3.6, 0.3, 36), paint('#1f8fd0', { rough: 0.2 }), [x, 0.15, z]);
  put(still, ring(3.4, 0.2, 40), stone(), [x, 0.3, z]);
  put(still, new THREE.TorusGeometry(2, 0.14, 8, 40, Math.PI), paint('#ff7a45', { metal: 0.5, rough: 0.3 }), [x, 0.3, z], [0, 0.4, 0]);
  put(still, ball(0.9, 20, 14), paint('#2f6f9e', { rough: 0.35 }), [x - 0.4, 0.45, z + 1.2], [0, 0.5, 0], [0.9, 0.6, 1.5]);
  for (let i = 0; i < 5; i++) put(still, ball(0.16, 8, 6), white(), [x - 0.4 + Math.cos(i * 1.26) * 0.3, 1.25 + i * 0.1, z + 1 + Math.sin(i * 1.26) * 0.3]);
  for (const s of [-1, 1]) put(still, cyl(0.13, 0.16, 4, 10), wood(), [x + s * 3.3, 2, z + 3.4]);
  put(still, box(7.4, 0.18, 2.6), cloth('#17a8d8', '#fff4e4', 16), [x, 4.05, z + 3.6], [0.12, 0, 0]);
  ctx.solids.push({ x, z, r: 3.7, tall: 2.4 });
  const spot = { x, z: z + 5.4 };
  signpost(ctx.root, still, x - 3.6, z + 5, 'Le Grand Plongeon', '#1c9fc4', 0);

  // ---------- Au large : la mer, le fond, la voie ----------
  const field = group(ctx.root);
  const sea = new THREE.PlaneGeometry(1060, 1060, 74, 74).rotateX(-Math.PI / 2);
  const sheet = mat('#2aa3dc', { rough: 0.12, metal: 0.25 });
  for (const m of [sheet.toon, sheet.real]) Object.assign(m, { transparent: true, opacity: 0.74, side: THREE.DoubleSide, depthWrite: false });
  let built = null, deco = null, life = null, theme = 0, tube = 0, dives = 1, twist = false, mid = new THREE.Vector3(), radius = 120, track = tracer(1, false);
  const water = put(field, sea, sheet, [O.x, 0, O.z]);
  water.castShadow = false;
  const rest = sea.attributes.position.array.slice();

  const scenery = () => {
    deco?.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    deco?.removeFromParent();
    deco = group(field);
    const r = rng(140 + theme), low = track.P.filter((p) => p.y < 3);
    // Un emplacement au fond, à l'écart de la voie.
    const at = (gap) => {
      for (let k = 0; k < 30; k++) {
        const p = low[Math.floor(r() * low.length)], a = r() * TAU, d = gap + 2 + r() * 16, px = p.x + Math.cos(a) * d, pz = p.z + Math.sin(a) * d;
        if (!low.some((q) => q.y < FOND + 12 && Math.hypot(q.x - px, q.z - pz) < gap)) return [px, pz];
      }
      return [mid.x + radius * 0.7, mid.z];
    };
    DECORS[theme][1](deco, at, r);
    for (let i = 0; i < 60; i++) { const [px, pz] = at(3); put(deco, new THREE.PlaneGeometry(0.5, 4 + r() * 4, 1, 3), paint('#2f9e6a', { side: THREE.DoubleSide, rough: 1 }), [px, FOND + 2.4, pz], [0, r() * 6, 0]); }
    bake(deco, { cast: false });
    applyStyle(deco);
  };
  const build = () => {
    built?.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    built?.removeFromParent();
    built = group(field);
    const size = new THREE.Box3().setFromPoints(track.P), span = size.getSize(new THREE.Vector3());
    size.getCenter(mid);
    radius = Math.max(span.x, span.z) / 2 + 60;
    water.position.set(mid.x, 0, mid.z);
    put(built, new THREE.CircleGeometry(560, 60).rotateX(-Math.PI / 2), paint('#d8c48a', { rough: 1 }), [mid.x, FOND, mid.z]);
    put(built, new THREE.CylinderGeometry(500, 500, -FOND + 0.4, 60, 1, true), paint('#1578b4', { rough: 1, side: THREE.BackSide }), [mid.x, FOND / 2 - 0.2, mid.z]);
    buildTrack({ free: () => true, solids: [] }, built, track, { rail: '#ff7a45', spine: '#0f5f8f', tie: '#fff7ef', every: 9, supports: 'none' });
    // Des pieux dans la mer, là où la voie est à l'air libre.
    for (let i = 0; i < track.P.length; i += 20) {
      const p = track.P[i];
      if (p.y > 1.6 && !track.P.some((q, k) => Math.abs(k - i) > 16 && Math.hypot(q.x - p.x, q.z - p.z) < 1.8 && q.y < p.y - 1)) beam(built, [p.x, FOND, p.z], [p.x, p.y - 0.4, p.z], 0.2, white(), 8);
    }
    const start = track.P[0];
    put(built, box(20, 0.5, 4), wood(), [start.x + 8, 3.3, start.z - 2.9]);
    for (let i = 0; i < 5; i++) for (const s of [-1, -4.6]) put(built, cyl(0.16, 0.2, 23, 8), wood(), [start.x - 1 + i * 4.5, -8, start.z + s]);
    put(built, box(20, 0.16, 3.6), cloth('#17a8d8', '#fff4e4', 22), [start.x + 8, 7.4, start.z - 3]);
    for (let i = 0; i < 4; i++) put(built, cyl(0.1, 0.1, 4, 8), gold(), [start.x + i * 5.4, 5.4, start.z - 4.4]);
    // Le tunnel : un tube transparent et ses anneaux, tant que l'on est sous la mer.
    const spans = [];
    let from = -1;
    track.P.forEach((p, i) => {
      if (p.y < -0.6 && from < 0) from = i;
      if ((p.y >= -0.6 || i === track.P.length - 1) && from >= 0) { if (i - from > 10) spans.push([from, i]); from = -1; }
    });
    track.spans = spans;
    const [, tint, opacity] = TUNNELS[tube];
    if (tint) for (const [a, b] of spans) {
      const pts = [];
      for (let i = a; i <= b; i += 4) pts.push(track.P[i].clone().addScaledVector(track.U[i], 1.1));
      if (pts.length < 3) continue;
      const glass = mat(tint, { rough: 0.05, metal: 0.1 });
      for (const m of [glass.toon, glass.real]) Object.assign(m, { transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
      const pipe = put(field, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 2.5, 18, false), glass, [0, 0, 0]);
      pipe.castShadow = false;
      built.attach(pipe);
      for (let i = a; i < b; i += 14) {
        const color = tube === 2 ? ['#ff4f6a', '#ffb02a', '#fff06a', '#5aff9a', '#3ee8ff', '#b07cff'][(i / 14 | 0) % 6] : tube === 3 ? '#ffd23f' : tube === 4 ? '#ff8ad0' : '#8fe8ff';
        const hoop = put(built, new THREE.TorusGeometry(2.5, 0.12, 6, 26), tube === 0 ? chrome() : glow(color, 1, 2.2), track.P[i].clone().addScaledVector(track.U[i], 1.1).toArray());
        hoop.lookAt(tmp.copy(track.P[Math.min(track.P.length - 1, i + 2)]).addScaledVector(track.U[i], 1.1));
      }
    }
    // Un grand cercle d'écume marque chaque entrée et chaque sortie.
    for (const [a, b] of spans) for (const i of [a, b]) {
      put(built, ring(3.6, 0.3, 30), glow('#ffffff', 0.5, 1), [track.P[i].x, 0.1, track.P[i].z]);
      put(built, ring(4.6, 0.16, 30), white(), [track.P[i].x, 0.08, track.P[i].z]);
    }
    const name = board('Le Grand Plongeon', '#1c9fc4', 9, 1.8);
    name.position.set(start.x + 8, 9, start.z - 3);
    built.add(name);
    bake(built, { cast: false });
    applyStyle(built);
    scenery();
  };

  // ---------- Les poissons ----------
  const fish = new THREE.InstancedMesh(new THREE.ConeGeometry(0.26, 1.1, 5).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 260);
  fish.frustumCulled = false;
  fish.castShadow = false;
  field.add(fish);
  for (let i = 0; i < 260; i++) fish.setColorAt(i, new THREE.Color(['#ff8a3c', '#ffd23f', '#3ee8ff', '#ff6ad5', '#8fff9a'][Math.floor(i / 26) % 5]));
  const big = [0, 1, 2].map((k) => {
    const g = group(field);
    if (k === 0) {
      put(g, ball(3, 24, 16), paint('#3f77a8', { rough: 0.5 }), [0, 0, 0], null, [1, 0.8, 2.4]);
      put(g, ball(2.8, 20, 14), white(), [0, -0.5, 0.3], null, [0.95, 0.7, 2.25]);
      for (const s of [-1, 1]) put(g, ball(1.5, 12, 8), paint('#356791'), [s * 1.6, -0.1, -8], null, [1.1, 0.16, 0.7]), put(g, ball(1.6, 12, 8), paint('#356791'), [s * 3.4, -1, 1.6], [0, 0, s * 0.5], [1, 0.16, 0.5]), put(g, ball(0.24, 10, 8), dark(), [s * 2.35, 0.1, 4.6]);
    } else if (k === 1) {
      put(g, ball(1.5, 18, 12), paint('#3f8a4f', { rough: 0.6 }), [0, 0, 0], null, [1, 0.45, 1.2]);
      put(g, ball(0.5, 12, 8), paint('#8fd07a'), [0, 0.1, 2.1]);
      for (const s of [-1, 1]) put(g, ball(0.8, 10, 8), paint('#8fd07a'), [s * 1.8, -0.1, 0.9], [0, s * 0.5, 0], [1.1, 0.14, 0.5]);
    } else {
      put(g, ball(1.1, 18, 12), paint('#5b7fa6', { rough: 0.4 }), [0, 0, 0], null, [0.9, 0.85, 2.8]);
      put(g, cone(0.5, 1.5, 4), paint('#48688c'), [0, 1.2, -0.3], [-0.3, 0.78, 0]);
      put(g, cone(0.6, 1.8, 4), paint('#48688c'), [0, 0.3, -3.4], [-0.9, 0.78, 0]);
      for (const s of [-1, 1]) put(g, cone(0.4, 1.6, 4), paint('#48688c'), [s * 1.3, -0.3, 0.4], [0, 0, s * -1.9]), put(g, ball(0.12, 8, 6), dark(), [s * 0.66, 0.25, 2.1]);
    }
    bake(g, { cast: false });
    return g;
  });
  life = { amount: 2 };

  const car = (g, n) => {
    const shape = group(g), body = paint(COLORS[(n + 1) % 6], { rough: 0.25, metal: 0.3 });
    put(shape, box(1.6, 0.5, 2, 0.2), body, [0, 0.3, 0]);
    put(shape, ring(0.95, 0.16, 26), white(), [0, 0.5, 0], null, [0.95, 1, 1.15]);
    for (const s of [-0.38, 0.38]) put(shape, box(0.62, 0.8, 0.16, 0.07), white(), [s, 0.95, -0.66]);
    if (!n) {
      put(shape, ball(0.72, 18, 12), body, [0, 0.42, 1.05], null, [1, 0.8, 1]);
      for (const s of [-0.34, 0.34]) put(shape, ball(0.16, 10, 8), white(), [s, 0.8, 1.5]), put(shape, ball(0.09, 8, 6), dark(), [s, 0.82, 1.63]);
    }
    const mate = group(g);
    for (const s of n ? [-0.36, 0.36] : [0.36]) neighbour(mate, s, 0.64, -0.34);
    return { shape, mate, seat: [-0.36, 0.17, -0.34], seat2: [0.36, 0.17, -0.34] };
  };
  build();
  const tracks = [track];
  const { ride } = trackRide(ctx, {
    id: 'plongeon', name: 'Le Grand Plongeon', track, tracks, stop: 7, spot, cars: 4, gap: 2.3, distance: 9, car, wait: 5, pitch0: 0.18,
  });
  ride.spot = spot;
  const retrace = () => {
    track = tracer(dives, twist);
    tracks[0] = track;
    ride.length = track.length;
    build();
    ride.board();
  };
  ride.options = [
    { id: 'plongees', title: 'Plongées', names: ['une', 'deux', 'trois', 'quatre', 'cinq'], at: 0, usual: 0, set: (i) => { dives = i + 1; retrace(); } },
    { id: 'fond', title: 'Le fond de la mer', names: DECORS.map((d) => d[0]), at: 0, usual: 0, set: (i) => { theme = i; scenery(); } },
    { id: 'tunnel', title: 'Tunnel', names: TUNNELS.map((d) => d[0]), at: 0, usual: 0, set: (i) => { tube = i; build(); } },
    { id: 'poissons', title: 'Animaux marins', names: ['quelques-uns', 'nombreux', 'en bancs', 'partout', 'aucun'], at: 2, usual: 2, set: (i) => (life.amount = i) },
    { id: 'vrille', title: 'Vrille sous l’eau', names: ['sans', 'avec'], at: 0, usual: 0, set: (i) => { twist = Boolean(i); retrace(); } },
  ];

  // ---------- Chaque image ----------
  let wet = null, deep = false, bubbles = 0;
  const veil = document.createElement('div');
  veil.className = 'sous-mer';
  veil.hidden = true;
  document.body.append(veil);
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    field.visible = mine;
    if (!mine) { veil.hidden = true; wet = null; return; }
    const p = sea.attributes.position, a = p.array;
    for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.sin(rest[i] * 0.06 + time * 1.3) * 0.32 + Math.cos(rest[i + 2] * 0.075 + time) * 0.28;
    p.needsUpdate = true;
    const seat = ride.seat.getWorldPosition(tmp);
    const under = seat.y + 1 < 0;
    if (wet !== null && under !== wet) {
      // La gerbe d'eau, à l'entrée comme à la sortie.
      sound.splash();
      sound.voice('youhou');
      for (let i = 0; i < 90; i++) ctx.effects.spray.emit(tmp2.set(seat.x + (Math.random() - 0.5) * 4, 0.3, seat.z + (Math.random() - 0.5) * 4), turned.position.set((Math.random() - 0.5) * 9, 5 + Math.random() * 8, (Math.random() - 0.5) * 9), i % 3 ? '#dff6ff' : '#8fd8f6', 0.8 + Math.random() * 0.6, 1.1);
      ctx.events.say(ride, under ? 'Plouf ! Bienvenue sous la mer.' : 'À l’air libre !');
    }
    wet = under;
    if (under !== deep) (deep = under), ctx.mood(under ? { music: 'feerie' } : null);
    // Le voile bleu ne couvre que la moitié du joueur quand l'écran est partagé et que lui seul est à bord.
    veil.hidden = !under;
    if (under) {
      const guests = ctx.guests().filter((g) => g.base === ride), r = guests.length === 1 ? ctx.events.rect?.(guests[0]) : null;
      veil.style.cssText = r ? `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px` : '';
      if ((bubbles -= dt) < 0) {
        bubbles = 0.06;
        ctx.effects.spray.emit(tmp2.set(seat.x + (Math.random() - 0.5) * 7, seat.y - 1, seat.z + (Math.random() - 0.5) * 7), turned.position.set(0, 2.4, 0), '#dffaff', 1.4, 0.8);
        if (Math.random() < 0.12) sound.tone(300 + Math.random() * 300, 0.12, { type: 'sine', gain: 0.05, to: 700 });
      }
    }
    // Les bancs tournent autour des passages sous-marins, et se rapprochent du train.
    const spans = track.spans ?? [], count = [70, 130, 190, 260, 0][life.amount];
    for (let i = 0; i < 260; i++) {
      const school = Math.floor(i / 26), span = spans[school % Math.max(1, spans.length)];
      if (i >= count || !span) { turned.scale.setScalar(0); turned.updateMatrix(); fish.setMatrixAt(i, turned.matrix); continue; }
      const home = track.P[Math.floor(span[0] + (span[1] - span[0]) * (0.12 + ((school * 0.37) % 0.76)))], w = time * (0.5 + school * 0.03) + school + (i % 26) * 0.07, R = 6 + (school % 3) * 2.5;
      turned.position.set(home.x + Math.cos(w) * R + Math.sin(i * 3.7) * 1.4, Math.min(-1.4, home.y + Math.sin(i * 2.3) * 2.2 + Math.sin(w * 2)), home.z + Math.sin(w) * R + Math.cos(i * 5.1) * 1.4);
      turned.rotation.set(0, -w, Math.sin(time * 8 + i) * 0.2);
      turned.scale.setScalar(0.8 + (i % 5) * 0.16);
      turned.updateMatrix();
      fish.setMatrixAt(i, turned.matrix);
    }
    fish.instanceMatrix.needsUpdate = true;
    big.forEach((g, k) => {
      const span = spans[k % Math.max(1, spans.length)];
      g.visible = Boolean(span) && life.amount !== 4 && (k < 2 || life.amount > 0);
      if (!g.visible) return;
      const home = track.P[Math.floor((span[0] + span[1]) / 2 + (k - 1) * (span[1] - span[0]) * 0.28)], w = time * (k ? 0.35 : 0.16) + k * 2, R = [17, 7, 10][k];
      g.position.set(home.x + Math.cos(w) * R, Math.min(-4, home.y + 2 + Math.sin(time * 0.6 + k) * 1.5), home.z + Math.sin(w) * R);
      g.rotation.set(Math.sin(time + k) * 0.08, -w, 0);
    });
  });
  field.visible = false;
}
