// Les sensations : tyrolienne (58), saut à l'élastique (59), catapulte (60), soufflerie (62),
// chenille (63), karts (67) et le manège rare des jours de fête (97).
import { THREE, mat, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { PLUS, TOWER } from '../layout.js';
import { glow, cloth, ball, cone, ring, beam, lamps, swag } from '../park/kit.js';
import { signpost, fence } from '../park/attractions.js';
import { paint, box, cyl, put, group, bake, board, gold, white, dark, chrome, wood, stone, COLORS, neighbour, seatAt, secondSeat, banner, ease, wrap, clamp, pick } from './outils.js';

const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

// Un câble qu'on peut tendre d'un point à un autre à chaque image.
function rope(parent, radius, color) {
  const m = put(parent, cyl(radius, radius, 1, 6).translate(0, 0.5, 0), paint(color, { rough: 0.6 }), [0, 0, 0]);
  return (a, b) => {
    tmp2.subVectors(b, a);
    const len = tmp2.length();
    m.position.copy(a);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(UP, tmp2.divideScalar(len || 1));
  };
}

// Ce qu'ont en commun les manèges à sensations : une place, un bouton, pas de réglage de vitesse.
const base = (id, name, spot, extra) => ({
  id, name, pose: 'sit', spot, places: 1, placeName: 'Place', distance: 9, eyeHeight: 1.45, eyeAhead: 0.3, roll: 0.3,
  noSpeed: true, board() { return 0; }, place() {}, leave() {}, ...extra,
});

// ---------- 58. La tyrolienne ----------
function tyrolienne(ctx) {
  const still = group(ctx.still);
  const { x: tx, z: tz } = TOWER;
  const top = new THREE.Vector3(tx - 2.6, 29.6, tz + 3.6);
  const end = new THREE.Vector3(24, 5.6, 150);
  const way = tmp.subVectors(end, top).setY(0).normalize().clone();
  const across = new THREE.Vector3(way.z, 0, -way.x);
  const SAG = 2.6;
  const along = (u, shift, out) => out.lerpVectors(top, end, u).addScaledVector(across, shift).setY(THREE.MathUtils.lerp(top.y, end.y, u) - SAG * 4 * u * (1 - u));
  for (const shift of [-1.1, 1.1]) {
    const pts = Array.from({ length: 40 }, (_, i) => along(i / 39, shift, new THREE.Vector3()));
    put(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.045, 5), dark(), [0, 0, 0]);
  }
  // Le balcon de départ, accroché à la tour, et le portique d'arrivée.
  // Assez bas pour que les pieds de celui qui part ne traînent pas dedans.
  put(still, box(4.6, 0.3, 3.4), paint('#e2475f', { rough: 0.4, metal: 0.4 }), [tx - 1.6, 26.1, tz + 2.8], [0, Math.atan2(way.x, way.z), 0]);
  for (const s of [-1.6, 1.6]) beam(still, [top.x + across.x * s, 26.1, top.z + across.z * s], [top.x + across.x * s, 29.8, top.z + across.z * s], 0.09, gold(), 8);
  beam(still, [top.x - across.x * 1.6, 29.8, top.z - across.z * 1.6], [top.x + across.x * 1.6, 29.8, top.z + across.z * 1.6], 0.1, gold(), 8);
  for (const s of [-2.4, 2.4]) {
    beam(still, [end.x + across.x * s, 0, end.z + across.z * s], [end.x + across.x * s, 6, end.z + across.z * s], 0.2, wood(), 8);
    ctx.solids.push({ x: end.x + across.x * s, z: end.z + across.z * s, r: 0.35, tall: 6 });
  }
  beam(still, [end.x - across.x * 2.6, 5.9, end.z - across.z * 2.6], [end.x + across.x * 2.6, 5.9, end.z + across.z * 2.6], 0.18, wood(), 8);
  const landing = { x: end.x - way.x * 5, z: end.z - way.z * 5 };
  put(still, cyl(3, 3.2, 0.24, 30), paint('#3f8a4f', { rough: 1 }), [landing.x, 0.12, landing.z]);
  const facing = Math.atan2(way.x, way.z);
  const spot = { x: tx - 6.6, z: tz + 6.2 };
  signpost(ctx.root, still, spot.x - 2.6, spot.z - 0.4, 'La Tyrolienne', '#4a8fe0', 0);
  const trolleys = [-1.1, 1.1].map((shift) => {
    const g = group(ctx.moving);
    put(g, box(0.34, 0.24, 0.7, 0.08), paint(shift < 0 ? '#ffb52e' : '#2fbf6a', { rough: 0.3, metal: 0.5 }), [0, 0, 0]);
    for (const z of [-0.22, 0.22]) put(g, cyl(0.12, 0.12, 0.1, 10).rotateZ(Math.PI / 2), chrome(), [0, 0.12, z]);
    for (const s of [-0.18, 0.18]) beam(g, [s, -0.05, 0], [s, -0.72, 0], 0.025, dark(), 5);
    put(g, box(0.56, 0.06, 0.12), chrome(), [0, -0.72, 0]);
    bake(g);
    return { g, shift, u: 0, v: 0, used: false };
  });
  const seats = trolleys.map((t) => seatAt(t.g, 0, -2.08, 0));
  let done = 0;
  const [a, b] = trolleys;
  const ride = base('tyrolienne', 'La Tyrolienne', spot, {
    seat: seats[0], pose: 'hang', starts: true, distance: 9, follow: true, yaw: facing, pitch0: 0.3, eyeHeight: 1.35, actName: 'Lâcher une main', speed: 0,
    exit: landing,
    board() { a.u = a.v = 0; b.u = b.v = 0; done = 0; this.done = false; b.used = false; return 0; },
    leave() { a.u = a.v = 0; this.done = false; },
    second() {
      const seat = seats[1];
      return { seat, board() { b.used = true; b.u = a.u; }, leave() { b.used = false; b.u = b.v = 0; seat.removeFromParent(); b.g.add(seat); }, rehide() {} };
    },
    act(rider) { rider.wave(); sound.tone(760, 0.7, { type: 'triangle', gain: 0.08, to: 1100 }); },
  });
  const place = (t) => {
    along(t.u, t.shift, t.g.position);
    t.g.rotation.y = facing;
  };
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    for (const t of trolleys) {
      const used = mine && (t === a || t.used);
      if (used && !ride.waiting) {
        done += dt / 2;
        if (done > 1.4 && t.u < 1) {
          // La pente donne la vitesse ; le frein d'arrivée la reprend.
          const slope = (top.y - end.y - SAG * 4 * (2 * t.u - 1) * -1) / 98;
          t.v = clamp(t.v + (slope * 30 - t.v * t.v * 0.006 + (on.get(ride).boost ? 2.5 : 0)) * dt, 3, 19);
          if (t.u > 0.86) t.v = Math.max(2.4, t.v - 14 * dt);
          t.u = Math.min(1, t.u + (t.v * dt) / 98);
          if (t === a && Math.random() < dt * 8) sound.hiss(0.14, { freq: 500 + t.v * 70, q: 1.2, gain: 0.07 });
        }
      } else if (!mine) t.u = ease(t.u, 0, dt, 0.6);
      place(t);
    }
    ride.speed = mine ? a.v : 0;
    if (mine && a.u >= 1 && !ride.done) (ride.done = true), sound.star();
  });
  place(a);
  place(b);
  ctx.rides.push(ride);
  ctx.solids.push({ x: tx - 4.2, z: tz + 4.4, r: 0.4, tall: 27 });
}

// ---------- 59. Le saut à l'élastique ----------
function elastique(ctx) {
  const still = group(ctx.still);
  const { x, z } = PLUS.elastique;
  const H = 36, L = 16, K = 2.45;
  const red = paint('#e2475f', { rough: 0.35, metal: 0.5 });
  put(still, cyl(3.4, 3.8, 0.4, 30), paint('#3b2a6e'), [x - 7, 0.2, z]);
  // Un mât de grue et son bras qui avance au-dessus du tapis.
  for (const sx of [-0.8, 0.8]) for (const sz of [-0.8, 0.8]) beam(still, [x - 7 + sx, 0, z + sz], [x - 7 + sx * 0.6, H + 3, z + sz * 0.6], 0.14, red, 7);
  for (let y = 1; y < H; y += 3) for (const s of [-0.7, 0.7]) {
    beam(still, [x - 7 - 0.72, y, z + s], [x - 7 + 0.72, y + 3, z + s], 0.045, white(), 5);
    beam(still, [x - 7 + s, y, z - 0.72], [x - 7 + s, y + 3, z + 0.72], 0.045, white(), 5);
  }
  beam(still, [x - 7, H + 3, z], [x + 1, H + 3, z], 0.22, red, 8);
  beam(still, [x - 7, H + 7, z], [x + 1, H + 3, z], 0.06, white(), 5);
  beam(still, [x - 7, H + 3, z], [x - 7, H + 7, z], 0.14, red, 6);
  put(still, box(6.4, 0.24, 2.4), wood(), [x - 3.4, H - 0.3, z]);
  for (const s of [-1.15, 1.15]) beam(still, [x - 6.4, H + 0.7, z + s], [x - 0.6, H + 0.7, z + s], 0.05, gold(), 6);
  put(still, ball(0.4), glow('#ff6a5a', 1.4, 2.8), [x - 7, H + 7.5, z]);
  // Le gros tapis de réception.
  put(still, box(8, 0.9, 8, 0.4), paint('#2f7fd8', { rough: 0.9 }), [x + 1, 0.45, z]);
  put(still, ring(2.4, 0.12, 32), white(), [x + 1, 0.92, z]);
  ctx.solids.push({ x: x + 1, z, hw: 4.2, hd: 4.2, tall: 1 }, { x: x - 7, z, r: 2, tall: H });
  const spot = { x: x - 7, z: z - 5.5 };
  signpost(ctx.root, still, spot.x - 3, spot.z, 'Saut à l’élastique', '#4a8fe0', Math.PI);
  const jumper = group(ctx.moving, x + 1, H, z);
  const tilt = group(jumper);
  const seat = seatAt(tilt, 0, -0.55, 0, Math.PI / 2);
  const mate = seatAt(tilt, 0, -0.55, 0.75, Math.PI / 2);
  const band = rope(ctx.moving, 0.055, '#ffb52e');
  const anchor = new THREE.Vector3(x + 1, H + 3, z);
  let y = H, v = 0, state = 'wait', t = 0, dive = 0;
  const down = new THREE.Vector3(), over = new THREE.Vector3(1, 0, 0);
  const ride = base('elastique', 'Le Saut à l’élastique', spot, {
    // La caméra suit le sauteur sans traîner, de côté, comme depuis un pont voisin.
    seat, pose: 'hang', distance: 11, roll: 0, starts: true, eyeHeight: 1.3, pitch0: 0.08, follow: true, yaw: 0, actName: 'Sauter !', speed: 0, exit: { x: x - 4, z: z - 5.5 },
    // À bord : on plonge du regard vers le tapis, sans que l'image se retourne à chaque rebond.
    gaze(ahead, up) {
      if (!dive) return;
      ahead.lerp(down.set(0.55, -1, 0).normalize(), dive).normalize();
      up.lerp(over.set(1, 0.55, 0).normalize(), dive).normalize();
    },
    board() { y = H; v = 0; state = 'wait'; t = 0; this.done = false; return 0; },
    leave() { y = H; v = 0; state = 'wait'; this.done = false; },
    second() { return { seat: mate, board() {}, leave() {}, rehide() {} }; },
    act() {
      const self = this.base ?? this;
      if (state === 'wait' && !self.waiting) (state = 'fall'), (t = 0), (v = 1.2), sound.hiss(1.6, { freq: 1800, to: 250, q: 0.8, gain: 0.3 }), sound.thrill(-1, 30, true);
    },
    // Le fil de l'histoire, pour le compteur et la photo.
    hud: () => (state === 'wait' ? 'Prêt ? Appuyez sur le bouton pour sauter.' : state === 'fall' ? 'Saut !' : ''),
  });
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    if (!mine) {
      y = ease(y, H, dt, 0.8);
      v = 0;
    } else if (state === 'wait') {
      t += ride.waiting ? 0 : dt;
      if (t > 9) ride.act();
      y = H;
    } else if (state === 'fall') {
      t += dt;
      const stretch = Math.max(0, H - y - L);
      for (let i = 0, h = dt / 4; i < 4; i++) {
        v += (9.8 - K * Math.max(0, H - y - L) - 0.012 * v * Math.abs(v) - (stretch ? 0.42 * v : 0.05 * v)) * h;
        y -= v * h;
      }
      if (t > 11) state = 'down';
    } else {
      y = Math.max(1.6, y - 4.5 * dt);
      v = 0;
      if (y <= 1.6 && !ride.done) (ride.done = true), sound.star();
    }
    ride.speed = Math.abs(v);
    jumper.position.y = y;
    jumper.position.x = x + 1 + Math.sin(time * 1.3) * (mine && state === 'fall' ? Math.min(0.5, t * 0.1) : 0.05);
    // On bascule tête en bas au départ et on y reste, jusqu'à ce qu'on vous repose sur le tapis.
    dive = ease(dive, mine && state !== 'wait' && y > 6 ? 1 : 0, dt, 3.5);
    if (dive < 0.002) dive = 0;
    tilt.rotation.z = dive * (2.75 + (state === 'fall' ? clamp(v / 60, -0.22, 0.22) : 0));
    jumper.visible = mine;
    band(anchor, tmp.copy(jumper.position).setY(y + 0.9));
  });
  ctx.rides.push(ride);
}

// ---------- 60. La catapulte ----------
function catapulte(ctx) {
  const still = group(ctx.still);
  const { x, z } = PLUS.catapulte;
  const H = 25, REST = 1.6;
  const steel = paint('#3f7fd8', { rough: 0.3, metal: 0.6 });
  put(still, cyl(4.6, 5, 0.4, 36), paint('#33294a'), [x, 0.2, z]);
  put(still, ring(4.6, 0.12, 48), gold(), [x, 0.42, z]);
  for (const s of [-1, 1]) {
    beam(still, [x + s * 7.5, 0, z - 1.6], [x + s * 6, H, z], 0.3, steel, 10);
    beam(still, [x + s * 7.5, 0, z + 1.6], [x + s * 6, H, z], 0.3, steel, 10);
    for (let k = 1; k < 7; k++) {
      const u = k / 7;
      beam(still, [x + s * (7.5 - 1.5 * u), H * u, z - 1.6 * (1 - u)], [x + s * (7.5 - 1.5 * u), H * u, z + 1.6 * (1 - u)], 0.07, white(), 5);
    }
    put(still, ball(0.45), glow('#ffd23f', 1.2, 2.6), [x + s * 6, H + 0.3, z]);
    ctx.solids.push({ x: x + s * 7.4, z, r: 1.9, tall: H });
  }
  const spot = { x, z: z - 7 };
  signpost(ctx.root, still, x - 3.4, z - 7, 'La Catapulte', '#4a8fe0', Math.PI);
  // La capsule ronde et ses deux fauteuils.
  const capsule = group(ctx.moving, x, REST, z);
  const spin = group(capsule);
  const cage = group(spin);
  for (const a of [0, Math.PI / 2]) put(cage, new THREE.TorusGeometry(1.35, 0.09, 8, 40), gold(), [0, 0.35, 0], [0, a, 0]);
  put(cage, ring(1.35, 0.09, 40), gold(), [0, 0.35, 0]);
  put(cage, box(1.6, 0.14, 0.8, 0.05), dark(), [0, -0.3, -0.05]);
  for (const s of [-0.42, 0.42]) put(cage, box(0.66, 1, 0.16, 0.07), paint('#e2475f', { rough: 0.3 }), [s, 0.35, -0.45]);
  bake(cage);
  const seats = [seatAt(spin, -0.42, -0.68, 0), seatAt(spin, 0.42, -0.68, 0)];
  const buddy = group(spin);
  neighbour(buddy, 0.42, -0.23, -0.05);
  const ropes = [-1, 1].map((s) => ({ set: rope(ctx.moving, 0.06, '#ff7ab8'), from: new THREE.Vector3(x + s * 6, H, z), s }));
  let y = REST, v = 0, state = 'wait', t = 0, turn = 0, rate = 0, power = 2;
  const POWERS = [{ pull: 1.6, top: H - 17 }, { pull: 2.1, top: H - 10 }, { pull: 2.9, top: H - 3.5 }, { pull: 4.2, top: H + 12 }, { pull: 5.6, top: H + 36 }];
  const ride = base('catapulte', 'La Catapulte', spot, {
    seat: seats[0], distance: 15, roll: 0.25, starts: true, actName: 'Lâchez tout !', speed: 0, eyeHeight: 1.35, pitch0: 0.05,
    board() { y = REST; v = 0; state = 'wait'; t = 0; turn = 0; this.done = false; return 0; },
    leave() { state = 'wait'; y = REST; v = 0; turn = 0; this.done = false; },
    second() {
      const seat = seats[1];
      return { seat, board() { buddy.visible = false; }, leave() { buddy.visible = true; }, rehide() { buddy.visible = false; } };
    },
    act() {
      const self = this.base ?? this;
      if (state !== 'wait' || self.waiting) return;
      state = 'fly';
      t = 0;
      rate = 7;
      sound.hiss(1.4, { freq: 400, q: 0.7, gain: 0.4, to: 2400 });
      sound.thrill(1, 30, true);
    },
    hud: () => (state === 'wait' ? 'Appuyez pour lâcher la catapulte.' : ''),
  });
  ride.options = [{ id: 'puissance', title: 'Puissance', names: ['très douce', 'douce', 'forte', 'vertigineuse', 'stratosphérique'], at: 2, usual: 2, set: (i) => { power = i; sound.note(6 + i * 4, 0.14); } }];
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    if (mine && state === 'wait') {
      t += ride.waiting ? 0 : dt;
      if (t > 7) ride.act();
    }
    if (mine && state === 'fly') {
      t += dt;
      for (let i = 0, h = dt / 4; i < 4; i++) {
        v += (POWERS[power].pull * Math.max(-3, POWERS[power].top - y) - 9.8 - 0.24 * v) * h;
        y += v * h;
        if (y < REST) (y = REST), (v = Math.abs(v) * 0.3);
      }
      rate *= Math.exp(-0.28 * dt);
      turn += rate * dt;
      if (t > 13) state = 'down';
    } else if (state === 'down' || !mine) {
      y = ease(y, REST, dt, 1.1);
      v = 0;
      turn = ease(turn, Math.round(turn / (Math.PI * 2)) * Math.PI * 2, dt, 2);
      if (mine && state === 'down' && y < REST + 0.15 && !ride.done) (ride.done = true), sound.star();
    }
    ride.speed = Math.abs(v);
    capsule.position.y = y;
    spin.rotation.x = turn;
    for (const r of ropes) r.set(r.from, tmp.set(x + r.s * 1.35, y + 0.35, z));
  });
  ctx.rides.push(ride);
}

// ---------- 62. La soufflerie ----------
function soufflerie(ctx) {
  const still = group(ctx.still);
  const { x, z } = PLUS.soufflerie;
  const R = 3.2, H = 11;
  const glass = mat('#cfefff', { rough: 0.05, metal: 0.1 });
  for (const m of [glass.toon, glass.real]) Object.assign(m, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  put(still, cyl(R + 1.1, R + 1.5, 1.2, 40), paint('#4a8fe0', { rough: 0.35, metal: 0.4 }), [x, 0.6, z]);
  put(still, ring(R + 1.1, 0.14, 48), gold(), [x, 1.22, z]);
  put(still, cyl(R, R, 0.1, 40), dark(), [x, 1.24, z]);
  for (const r of [0.8, 1.6, 2.4, R - 0.2]) put(still, ring(r, 0.04, 36), chrome(), [x, 1.32, z]);
  const tube = put(group(ctx.root), new THREE.CylinderGeometry(R, R, H, 40, 1, true), glass, [x, 1.2 + H / 2, z]);
  tube.castShadow = false;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    beam(still, [x + Math.cos(a) * R, 1.2, z + Math.sin(a) * R], [x + Math.cos(a) * R, 1.2 + H, z + Math.sin(a) * R], 0.09, chrome(), 6);
  }
  put(still, ring(R, 0.2, 48), gold(), [x, 1.2 + H, z]);
  put(still, cone(R + 0.7, 2, 24), cloth('#4a8fe0', '#fff4e4', 20), [x, 2.4 + H, z]);
  ctx.solids.push({ x, z, r: R + 1.5, tall: H + 2 });
  const spot = { x, z: z - R - 3 };
  signpost(ctx.root, still, x - 3, z - R - 3, 'La Soufflerie', '#4a8fe0', Math.PI);
  // Les filets d'air qui montent.
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.5, 0.02), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }), 90);
  streaks.frustumCulled = false;
  ctx.moving.add(streaks);
  const bits = Array.from({ length: 90 }, () => ({ a: Math.random() * 6.3, r: Math.sqrt(Math.random()) * (R - 0.2), y: Math.random() * H }));
  const hoops = [3.4, 6.2, 8.6].map((h, i) => {
    const m = put(ctx.moving, new THREE.TorusGeometry(0.85, 0.07, 8, 32).rotateX(Math.PI / 2), glow(['#ffd23f', '#7dff9a', '#ff7ab8'][i], 1, 2.4), [x + Math.sin(i * 2.4) * 1.5, 1.2 + h, z + Math.cos(i * 2.4) * 1.5]);
    return { m, taken: 0 };
  });
  const float = group(ctx.moving, x, 2.4, z);
  const prone = group(float);
  const seat = seatAt(prone, 0, -0.6, 0);
  const second = group(ctx.moving, x, 2.4, z);
  const prone2 = group(second);
  const seat2 = seatAt(prone2, 0, -0.6, 0);
  const flyer = () => ({ px: 0, pz: 0, h: 2.6, vx: 0, vz: 0, vh: 0, turn: Math.PI, flip: 0 });
  const one = flyer(), two = flyer();
  let score = 0;
  const ride = base('soufflerie', 'La Soufflerie', spot, {
    seat, pose: 'fly', distance: 9.5, boost: true, roll: 0.15, yaw: 0, actName: 'Pirouette', eyeHeight: 0.9, eyeAhead: 0.2, speed: 0, pitch0: 0.2, climbs: true,
    tip: 'Stick : vous diriger. Croix haut et bas : monter et descendre.',
    board() { Object.assign(one, flyer()); score = 0; for (const o of hoops) o.taken = 0; return 0; },
    second() {
      return { seat: seat2, board() { Object.assign(two, flyer(), { px: 1.4 }); }, leave() {}, rehide() {} };
    },
    act(rider, guest) {
      const who = guest.riding === this && this.base ? two : one;
      if (who.flip <= 0) (who.flip = 1), sound.tone(300, 0.7, { type: 'triangle', gain: 0.1, to: 900 });
    },
    hud: () => `Cerceaux traversés : ${score}`,
  });
  const fly = (dt, time, p, ctl, node, lie, phase, yaw) => {
    const sx = ctl?.x ?? 0, sy = ctl?.y ?? 0;
    // Le stick pousse comme on le voit à l'écran, d'où que l'on regarde ; on s'arrête dès qu'on le lâche.
    const tx = (Math.cos(yaw) * sx - Math.sin(yaw) * sy) * 6, tz = (-Math.sin(yaw) * sx - Math.cos(yaw) * sy) * 6;
    p.vx += (tx - p.vx) * Math.min(1, dt * 5) + Math.sin(time * 2.3 + phase) * 0.15 * dt;
    p.vz += (tz - p.vz) * Math.min(1, dt * 5) + Math.cos(time * 1.7 + phase) * 0.15 * dt;
    // La croix choisit l'altitude ; le bouton d'allure propulse tout en haut.
    p.level = clamp((p.level ?? 4.4) + (ctl?.v ?? 0) * 6 * dt, 1.4, H - 2);
    p.vh += (((ctl?.boost ? H - 3 : p.level) - p.h) * 5 - p.vh * 3.4) * dt;
    p.px += p.vx * dt;
    p.pz += p.vz * dt;
    p.h = clamp(p.h + p.vh * dt, 1.2, H - 0.8);
    const d = Math.hypot(p.px, p.pz), max = R - 0.9;
    if (d > max) {
      p.px *= max / d;
      p.pz *= max / d;
      p.vx *= -0.4;
      p.vz *= -0.4;
    }
    p.flip = Math.max(0, p.flip - dt * 1.1);
    node.position.set(x + p.px, 1.2 + p.h, z + p.pz);
    // Le flâneur se tourne là où il va.
    const pace = Math.hypot(p.vx, p.vz);
    if (pace > 0.6) p.turn += wrap(Math.atan2(p.vx, p.vz) - p.turn) * Math.min(1, dt * 4);
    node.rotation.y = p.turn;
    lie.rotation.x = 1.4 - Math.min(0.25, pace * 0.04) + p.flip * Math.PI * 2;
    lie.rotation.z = Math.sin(time * 2 + phase) * 0.05;
  };
  const m4 = new THREE.Matrix4();
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), entry = on.get(ride);
    bits.forEach((b, i) => {
      b.y = (b.y + dt * (mine ? 9 : 3)) % H;
      streaks.setMatrixAt(i, m4.makeTranslation(x + Math.cos(b.a) * b.r, 1.3 + b.y, z + Math.sin(b.a) * b.r));
    });
    streaks.instanceMatrix.needsUpdate = true;
    const aboard = mine ? ctx.guests().filter((g) => g.base === ride) : [];
    const yawOf = (duo) => aboard.find((g) => (g.riding !== g.base) === duo)?.walk.camYaw ?? 0;
    fly(dt, time, one, mine ? entry.main : null, float, prone, 0, yawOf(false));
    fly(dt, time, two, entry?.duo, second, prone2, 2, yawOf(true));
    second.visible = Boolean(entry?.duo);
    ride.speed = mine ? 14 + Math.abs(one.vh) : 0;
    ride.yaw = float.rotation.y;
    if (mine && Math.random() < dt * 9) sound.hiss(0.25, { freq: 380 + Math.random() * 200, q: 0.5, gain: 0.09 });
    for (const hoop of hoops) {
      hoop.taken = Math.max(0, hoop.taken - dt);
      hoop.m.visible = hoop.taken < 0.01 || Math.sin(time * 20) > 0;
      hoop.m.rotation.y = time;
      for (const p of [one, two]) {
        if (!mine || hoop.taken > 0) continue;
        if (Math.hypot(x + p.px - hoop.m.position.x, z + p.pz - hoop.m.position.z) < 0.9 && Math.abs(1.2 + p.h - hoop.m.position.y) < 0.7) {
          hoop.taken = 4;
          score++;
          sound.note(10 + (score % 8), 0.18);
          ctx.effects.confetti.burst(hoop.m.position, 40, 4, 0.3);
        }
      }
    }
  });
  ctx.rides.push(ride);
}

// ---------- 63. La chenille ----------
function chenille(ctx) {
  const still = group(ctx.still);
  const { x, z } = PLUS.chenille;
  const PAD = 10.2, MOST = 17;
  const SIZES = [['mini', 4.4], ['petite', 5.5], ['normale', 7], ['grande', 8.6], ['immense', 10]];
  const BUMPS = [['aucune', 0.04], ['douces', 0.35], ['normales', 0.75], ['fortes', 1.1], ['géantes', 1.45]];
  let R = 7, amp = 0.75, count = 8;
  const height = (a) => 0.45 + amp + Math.sin(a * 3) * amp;
  put(still, cyl(PAD, PAD + 0.3, 0.4, 56), paint('#2fae5f', { rough: 0.6 }), [x, 0.2, z]);
  put(still, ring(PAD, 0.15, 72), gold(), [x, 0.45, z]);
  put(still, cyl(0.6, 0.8, 6.6, 16), paint('#ff7ab8'), [x, 3.7, z]);
  put(still, cone(2.4, 1.4, 20), cloth('#2fae5f', '#fff4e4', 18), [x, 7.6, z]);
  const points = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    points.push(...swag([x, 8, z], [x + Math.sin(a) * PAD, 4.8, z + Math.cos(a) * PAD], 10, 0.3));
    if (i % 2 === 0) beam(still, [x + Math.sin(a) * PAD, 0, z + Math.cos(a) * PAD], [x + Math.sin(a) * PAD, 4.8, z + Math.cos(a) * PAD], 0.08, white(), 6);
  }
  ctx.bulbs.push(...points);
  fence(still, x, z, PAD + 1, -Math.PI / 2, '#2fae5f');
  ctx.solids.push({ x, z, r: PAD, tall: 6 });
  // Les rails et leurs piliers, redessinés quand on change la piste.
  let track = null;
  const rails = () => {
    const first = !track;
    track?.traverse((m) => m.isMesh && m.geometry.dispose());
    track?.removeFromParent();
    track = group(ctx.root);
    for (const r of [R - 0.6, R + 0.6]) {
      const pts = Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * Math.PI * 2;
        return new THREE.Vector3(x + Math.sin(a) * r, height(a) - 0.25, z + Math.cos(a) * r);
      });
      put(track, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.09, 6, true), chrome(), [0, 0, 0]);
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const top = height(a) - 0.3;
      if (top > 0.45) beam(track, [x + Math.sin(a) * R, 0.4, z + Math.cos(a) * R], [x + Math.sin(a) * R, top, z + Math.cos(a) * R], 0.1, dark(), 6);
    }
    bake(track);
    if (!first) applyStyle(track);
  };
  rails();
  const spot = { x, z: z - PAD - 2.3 };
  banner(ctx.root, still, x, z - PAD - 3.8, 'La Chenille', '#2fae5f', Math.PI, 5);
  const shellMat = cloth('#3f9f4a', '#ffd23f', 10);
  const cars = Array.from({ length: MOST }, (_, n) => {
    const g = group(ctx.moving);
    const shape = group(g);
    const body = paint(n % 2 ? '#3fbf5a' : '#2fae5f', { rough: 0.3 });
    put(shape, box(1.7, 0.7, 2.2, 0.3), body, [0, 0.3, 0]);
    put(shape, box(1.5, 0.7, 0.2, 0.08), body, [0, 0.9, -0.85]);
    put(shape, box(1.4, 0.12, 0.6), dark(), [0, 0.68, -0.4]);
    if (!n) {
      put(shape, ball(0.75, 20, 14), body, [0, 0.55, 1.4]);
      for (const s of [-0.3, 0.3]) {
        put(shape, ball(0.2), white(), [s, 0.85, 1.98]);
        put(shape, ball(0.09), dark(), [s, 0.85, 2.16]);
        beam(shape, [s, 1.15, 1.5], [s * 2, 1.95, 1.7], 0.035, dark(), 5);
        put(shape, ball(0.13), glow('#ffd23f', 1.2, 2.6), [s * 2, 2, 1.72]);
      }
    }
    bake(shape);
    const mate = group(g);
    if (n) for (const s of [-0.36, 0.36]) neighbour(mate, s, 0.74, -0.38);
    else neighbour(mate, 0.36, 0.74, -0.38);
    // La bâche : une demi-voûte qui pivote depuis l'arrière.
    const hinge = group(g, 0, 0.55, 0);
    const shell = put(hinge, new THREE.CylinderGeometry(1.28, 1.28, 2.25, 18, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), shellMat, [0, 0, 0]);
    shell.castShadow = false;
    return { g, hinge, mate };
  });
  const seat = seatAt(cars[0].g, -0.36, 0.27, -0.38);
  let a = 0, speed = 0.4, cover = 0, t = 0;
  const reshape = (change) => { change(); rails(); };
  const ride = base('chenille', 'La Chenille', spot, {
    seat, distance: 9, noSpeed: false, roll: 0.6, centre: { x, z }, swing: 0.3, starts: true, actName: 'Crier', speed: 0,
    board() { t = 0; speed = 0.2; return 0; },
    second() { return secondSeat(cars[0].g, 0.36, 0.27, -0.38, cars[0].mate); },
    act(rider) { rider.cheer(); sound.voice('cri'); },
    options: [
      { id: 'piste', title: 'Taille de la piste', names: SIZES.map((v) => v[0]), at: 2, usual: 2, set: (i) => reshape(() => (R = SIZES[i][1])) },
      { id: 'bosses', title: 'Bosses', names: BUMPS.map((v) => v[0]), at: 2, usual: 2, set: (i) => reshape(() => (amp = BUMPS[i][1])) },
      { id: 'train', title: 'Longueur de la chenille', names: ['8 wagons', '11 wagons', '14 wagons', '5 wagons', '17 wagons'], at: 0, usual: 0, set: (i) => (count = [8, 11, 14, 5, 17][i]) },
      { id: 'bache', title: 'Bâche', names: ['de temps en temps', 'jamais', 'toujours', 'longuement', 'en clignotant'], at: 0, set() {} },
    ],
  });
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    speed = ease(speed, mine ? (ride.waiting ? 0 : (on.get(ride).boost ? 1.9 : 1.35) * Math.min(2, ride.rate)) : 0.35, dt, 0.45);
    a = (a + speed * dt) % (Math.PI * 2);
    t += mine && !ride.waiting ? dt : 0;
    // La bâche se referme toutes les dix-huit secondes, pendant sept secondes.
    const mode = ride.options[3].at;
    const shut = [t % 18 > 9 && t % 18 < 16, false, !ride.waiting, t % 30 > 6 && t % 30 < 26, t % 4 > 2][mode];
    const closing = mine && shut ? 1 : 0;
    const before = cover;
    cover = ease(cover, closing, dt, 2.2);
    if (mine && before < 0.1 && cover >= 0.1) sound.tone(260, 1, { type: 'sine', gain: 0.08, to: 130 });
    // Les wagons se suivent à la même distance quelle que soit la piste.
    const gap = 2.31 / R;
    cars.forEach((car, n) => {
      car.g.visible = n < count && n * gap < Math.PI * 2 - gap;
      const c = a - n * gap;
      car.g.position.set(x + Math.sin(c) * R, height(c), z + Math.cos(c) * R);
      car.g.rotation.order = 'YXZ';
      car.g.rotation.y = c + Math.PI / 2;
      car.g.rotation.x = -Math.atan((Math.cos(c * 3) * 3 * amp) / R);
      car.hinge.rotation.x = -(1 - cover) * 2.55;
    });
    ride.speed = speed * R;
  });
  ctx.rides.push(ride);
}

// ---------- 67. Les karts ----------
function karts(ctx) {
  const still = group(ctx.still);
  const c = PLUS.karts;
  const WIDTH = 7.4, LAPS = 3;
  const pts = [[-22, -12], [-6, -14], [12, -13], [21, -8], [20, 1], [11, 3], [6, 9], [14, 13], [6, 15], [-8, 13], [-12, 4], [-21, 8], [-23, -1]]
    .map(([px, pz]) => new THREE.Vector3(c.x + px, 0, c.z + pz));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  curve.arcLengthDivisions = 600;
  const length = curve.getLength(), N = 240;
  const line = Array.from({ length: N }, (_, i) => {
    const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N);
    return { p, t, side: new THREE.Vector3(t.z, 0, -t.x) };
  });
  // Le sol et la piste restent à part : le circuit choisi les repeint.
  const ground = group(ctx.moving);
  const field4 = put(ground, box(c.w + 2, 0.08, c.d + 2), paint('#4f9a4a', { rough: 1 }), [c.x, 0.03, c.z]);
  const ribbon = [], index = [];
  line.forEach(({ p, side }, i) => {
    for (const s of [-1, 1]) ribbon.push(p.x + side.x * s * (WIDTH / 2), 0.09, p.z + side.z * s * (WIDTH / 2));
    const a = i * 2, b = ((i + 1) % N) * 2;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  });
  const road = new THREE.BufferGeometry();
  road.setAttribute('position', new THREE.Float32BufferAttribute(ribbon, 3));
  road.setIndex(index);
  road.computeVertexNormals();
  if (road.attributes.normal.getY(0) < 0) (road.index.array.reverse(), road.computeVertexNormals());
  const tar = put(ground, road, paint('#4a4658', { rough: 0.95, side: THREE.DoubleSide }), [0, 0, 0]);
  const tyres = [paint('#e2475f', { rough: 0.6 }), paint('#fff7ef', { rough: 0.6 }), paint('#26222e', { rough: 0.9 })];
  for (let i = 0; i < N; i += 3) {
    const { p, side } = line[i];
    for (const s of [-1, 1]) {
      const qx = p.x + side.x * s * (WIDTH / 2 + 0.45), qz = p.z + side.z * s * (WIDTH / 2 + 0.45);
      if (line.some((o) => Math.hypot(o.p.x - qx, o.p.z - qz) < WIDTH / 2)) continue;
      put(still, ring(0.34, 0.18, 12), tyres[(i / 3) % 3 === 0 ? 0 : (i / 3) % 3 === 1 ? 1 : 2], [qx, 0.26, qz]);
    }
    if (i % 12 === 0) put(still, box(0.18, 0.02, 1.4), paint('#ffd23f'), [p.x, 0.11, p.z], [0, Math.atan2(line[i].t.x, line[i].t.z), 0]);
  }
  // La ligne de départ, son portique et le podium.
  const start = line[6], across = start.side;
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) put(still, box(1.02, 0.02, 0.5), (i + j) % 2 ? tyres[1] : tyres[2], [start.p.x + across.x * i * 1.02 + start.t.x * j * 0.5, 0.11, start.p.z + across.z * i * 1.02 + start.t.z * j * 0.5], [0, Math.atan2(start.t.x, start.t.z), 0]);
  for (const s of [-1, 1]) beam(still, [start.p.x + across.x * s * 4.4, 0, start.p.z + across.z * s * 4.4], [start.p.x + across.x * s * 4.4, 4.2, start.p.z + across.z * s * 4.4], 0.16, dark(), 8);
  const gantry = board('Grand Prix', '#d99a06', 8, 1.5);
  gantry.position.set(start.p.x, 4.6, start.p.z);
  gantry.rotation.y = Math.atan2(start.t.x, start.t.z) + Math.PI;
  ctx.root.add(gantry);
  const podiumAt = { x: c.x - 1, z: c.z - 1 };
  const steps = [[0, 1.4, '#ffd23f'], [-1.9, 1, '#d8dce8'], [1.9, 0.7, '#c98a50']].map(([dx, h, color]) => {
    put(still, box(1.8, h, 1.6, 0.08), paint(color, { rough: 0.35, metal: 0.4 }), [podiumAt.x + dx, h / 2, podiumAt.z]);
    return { x: podiumAt.x + dx, h };
  });
  ctx.solids.push({ x: podiumAt.x, z: podiumAt.z, hw: 3, hd: 1, tall: 1.4 });
  const COL = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#8b4fc4'];
  const NAMES = ['Vous', 'Joueur 2', 'Zoé', 'Malik', 'Lina'];
  const makeKart = (color, driver) => {
    const g = group(ctx.moving);
    const shape = group(g);
    const body = paint(color, { rough: 0.25, metal: 0.3 });
    put(shape, box(1.25, 0.24, 1.9, 0.1), body, [0, 0.34, 0]);
    put(shape, box(0.85, 0.26, 0.6, 0.12), body, [0, 0.52, 0.72]);
    put(shape, box(0.8, 0.6, 0.16, 0.07), dark(), [0, 0.75, -0.62]);
    put(shape, box(1.5, 0.12, 0.3, 0.05), dark(), [0, 0.34, 1.02]);
    put(shape, box(1.4, 0.08, 0.34), body, [0, 0.98, -0.86]);
    put(shape, ring(0.22, 0.04, 16).rotateX(-0.9), chrome(), [0, 0.78, 0.36]);
    for (const [wx, wz, r] of [[-0.72, 0.62, 0.24], [0.72, 0.62, 0.24], [-0.76, -0.6, 0.3], [0.76, -0.6, 0.3]]) put(shape, cyl(r, r, 0.3, 16).rotateZ(Math.PI / 2), tyres[2], [wx, r + 0.04, wz]);
    bake(shape);
    const pilot = group(g);
    if (driver) neighbour(pilot, 0, 0.55, -0.34);
    return { g, shape, pilot, color, x: 0, z: 0, yaw: 0, v: 0, at: 0, lap: 0, done: 0, skill: 0, lane: 0, turbo: 0, drift: 0 };
  };
  const field = COL.map((color, i) => makeKart(color, true));
  const [me, pal] = field;
  const seats = [seatAt(me.g, 0, 0.02, -0.34), seatAt(pal.g, 0, 0.02, -0.34)];
  const winners = group(ctx.moving);
  const nearest = (k) => {
    let best = k.at, d = Infinity;
    for (let j = -8; j <= 14; j++) {
      const i = (k.at + j + N) % N, p = line[i].p, dist = (p.x - k.x) ** 2 + (p.z - k.z) ** 2;
      if (dist < d) (d = dist), (best = i);
    }
    return best;
  };
  const grid = () => {
    field.forEach((k, i) => {
      const at = (6 - 2 - Math.floor(i / 2) * 3 + N) % N, q = line[at];
      const s = i % 2 ? 1.5 : -1.5;
      Object.assign(k, { x: q.p.x + q.side.x * s, z: q.p.z + q.side.z * s, yaw: Math.atan2(q.t.x, q.t.z), v: 0, at, lap: at > 6 ? -1 : 0, done: 0, lane: s, skill: 9 + Math.random() * 3 });
      k.g.position.set(k.x, 0, k.z);
      k.g.rotation.y = k.yaw;
    });
  };
  let clock = 0, phase = 'idle', finished = 0, board3 = '';
  const progress = (k) => (k.done ? 1e6 - k.done : k.lap * N + ((k.at - 6 + N) % N));
  const rank = (k) => 1 + field.filter((o) => o.g.visible && o !== k && progress(o) > progress(k)).length;
  const spot = { x: start.p.x + 9, z: c.z - c.d / 2 - 3 };
  signpost(ctx.root, still, spot.x + 3, spot.z, 'Le Grand Prix', '#d99a06', Math.PI);
  put(still, box(5, 0.3, 2.4), paint('#c98a50'), [spot.x, 0.15, spot.z + 1.6]);
  const ride = base('karts', 'Le Grand Prix des karts', spot, {
    seat: seats[0], pose: 'car', distance: 8, drives: true, boost: true, roll: 0.5, yaw: 0, starts: true, actName: 'Klaxonner', speed: 0, eyeHeight: 1.35, pitch0: 0.32,
    board() {
      grid();
      clock = 3.99;
      phase = 'count';
      finished = 0;
      board3 = '';
      pal.used = false;
      winners.clear();
      return 0;
    },
    leave() { phase = 'idle'; winners.clear(); },
    second() {
      const seat = seats[1];
      return {
        seat,
        board() { pal.used = true; pal.pilot.visible = false; grid(); clock = 3.99; phase = 'count'; },
        leave() { pal.used = false; pal.pilot.visible = true; },
        rehide() { pal.pilot.visible = false; },
      };
    },
    act() { sound.horn('auto'); },
    gestes: {
      up: {
        label: 'Turbo',
        run: (g) => {
          const k = g.riding === ride ? me : pal;
          if (k.turbo > -2.5) return; // le turbo se recharge
          k.turbo = 1.6;
          sound.hiss(1.2, { freq: 500, q: 0.8, gain: 0.3, to: 3000 });
        },
      },
      down: {
        label: 'Dérapage',
        run: (g) => {
          const k = g.riding === ride ? me : pal;
          k.drift = 0.9;
          g.rider.move('derape');
          sound.hiss(0.8, { freq: 1800, q: 2, gain: 0.25, to: 900 });
        },
      },
    },
    hud() {
      if (phase === 'count') return `Départ dans ${Math.ceil(clock)}. Manche vers l’avant pour accélérer.`;
      if (phase === 'finished') return board3;
      return `Tour ${clamp(me.lap + 1, 1, LAPS)}/${LAPS}  ·  ${rank(me)}${rank(me) === 1 ? 'er' : 'e'}`;
    },
  });
  grid();
  // Quatre modèles : on ajoute des pièces à la coque de son propre kart.
  const extras = [null, 'bolide', 'buggy', 'fusee', 'formule'].map((kind) => {
    const g = group(me.g);
    if (kind === 'bolide') {
      put(g, box(0.5, 0.12, 1, 0.05), paint('#ffd23f', { rough: 0.3 }), [0, 0.6, 0.9]);
      put(g, box(1.8, 0.07, 0.4), paint('#26222e', { rough: 0.7 }), [0, 1.3, -0.95]);
      for (const s of [-0.6, 0.6]) put(g, box(0.08, 0.5, 0.2), paint('#26222e', { rough: 0.7 }), [s, 1.05, -0.95]);
      for (const s of [-0.8, 0.8]) put(g, box(0.2, 0.14, 1.2, 0.05), paint('#ffd23f', { rough: 0.3 }), [s, 0.42, 0]);
    } else if (kind === 'buggy') {
      const bar = paint('#d5dae4', { rough: 0.2, metal: 0.85 });
      for (const s of [-0.58, 0.58]) {
        beam(g, [s, 0.45, -0.7], [s, 1.85, -0.6], 0.05, bar);
        beam(g, [s, 1.85, -0.6], [s, 1.85, 0.15], 0.05, bar);
        beam(g, [s, 1.85, 0.15], [s, 0.55, 0.75], 0.05, bar);
      }
      for (const z of [-0.6, 0.15]) beam(g, [-0.58, 1.85, z], [0.58, 1.85, z], 0.05, bar);
      for (const [wx, wz] of [[-0.9, 0.62], [0.9, 0.62], [-0.94, -0.6], [0.94, -0.6]]) put(g, new THREE.TorusGeometry(0.28, 0.12, 8, 18), paint('#26222e', { rough: 1 }), [wx, 0.36, wz], [0, Math.PI / 2, 0]);
      for (const s of [-0.3, 0.3]) put(g, ball(0.11), glow('#fff6c8', 1.2, 2.6), [s, 1.95, 0.15]);
    } else if (kind === 'formule') {
      // Une monoplace : nez effilé, grands ailerons et pneus larges.
      const body = paint('#ffffff', { rough: 0.2, metal: 0.3 }), trim = paint('#3f7fd8', { rough: 0.3 });
      put(g, cone(0.3, 1.3, 14), body, [0, 0.55, 1.5], [Math.PI / 2, 0, 0]);
      put(g, box(2, 0.07, 0.42), trim, [0, 0.4, 1.95]);
      put(g, box(1.7, 0.09, 0.55), trim, [0, 1.45, -1.05]);
      for (const s of [-0.8, 0.8]) put(g, box(0.09, 0.95, 0.5), body, [s, 1.05, -1.05]);
      for (const [wx, wz] of [[-1.05, 0.85], [1.05, 0.85], [-1.1, -0.75], [1.1, -0.75]]) put(g, cyl(0.36, 0.36, 0.42, 18).rotateZ(Math.PI / 2), paint('#26222e', { rough: 1 }), [wx, 0.38, wz]);
      put(g, ball(0.2, 12, 10), trim, [0, 1.05, -0.62], null, [1, 1.2, 1]);
    } else if (kind === 'fusee') {
      put(g, cone(0.42, 1, 20), paint('#e2475f', { rough: 0.25, metal: 0.4 }), [0, 0.52, 1.45], [Math.PI / 2, 0, 0]);
      for (const s of [-0.62, 0.62]) {
        put(g, cyl(0.2, 0.26, 0.9, 14).rotateX(Math.PI / 2), paint('#d5dae4', { rough: 0.2, metal: 0.85 }), [s, 0.66, -0.9]);
        put(g, cone(0.17, 0.55, 12), glow('#ff9a3c', 1.6, 3), [s, 0.66, -1.6], [-Math.PI / 2, 0, 0]);
        put(g, box(0.08, 0.6, 0.6), paint('#e2475f', { rough: 0.3 }), [s, 1.05, -0.75]);
      }
    }
    g.visible = !kind;
    return g;
  });
  const CIRCUITS = [
    { grass: '#4f9a4a', road: '#4a4658', deco: null },
    { grass: '#d9b26a', road: '#8a6a50', deco: 'cactus' },
    { grass: '#eef4ff', road: '#9fb8d8', deco: 'sapin' },
    { grass: '#1a1440', road: '#2c2552', deco: 'neon' },
    { grass: '#b06a2c', road: '#5a4a44', deco: 'automne' },
  ];
  const decos = CIRCUITS.map(({ deco }) => {
    const g = group(ctx.moving);
    g.visible = false;
    if (!deco) return g;
    // Posés au bord de la piste, à l'extérieur : jamais sur le passage.
    line.forEach(({ p, side }, i) => {
      if (i % (deco === 'neon' ? 6 : 11)) return;
      const out = (p.x - c.x) * side.x + (p.z - c.z) * side.z > 0 ? 1 : -1;
      const q = [p.x + side.x * out * (WIDTH / 2 + 1.2), 0, p.z + side.z * out * (WIDTH / 2 + 1.2)];
      if (line.some((o) => (o.p.x - q[0]) ** 2 + (o.p.z - q[2]) ** 2 < (WIDTH / 2 + 0.6) ** 2)) return;
      if (deco === 'cactus') {
        const green = paint('#3f8a4a', { rough: 0.9 });
        put(g, cyl(0.2, 0.24, 1.7, 10), green, [q[0], 0.85, q[2]]);
        put(g, ball(0.2, 10, 8), green, [q[0], 1.7, q[2]]);
        beam(g, [q[0], 0.8, q[2]], [q[0] + 0.5, 1.05, q[2]], 0.11, green);
        beam(g, [q[0] + 0.5, 1.05, q[2]], [q[0] + 0.5, 1.5, q[2]], 0.11, green);
      } else if (deco === 'sapin') {
        for (let k = 0; k < 3; k++) put(g, cone(0.75 - k * 0.18, 0.8, 12), paint(k % 2 ? '#1f7a4a' : '#26925a', { rough: 0.9 }), [q[0], 0.55 + k * 0.45, q[2]]);
        put(g, ball(0.16), paint('#ffffff', { rough: 1 }), [q[0], 1.9, q[2]]);
      } else if (deco === 'automne') {
        const leaf = paint(['#e2642f', '#ffb52e', '#c8382f'][(i / 11) % 3 | 0], { rough: 0.9 });
        put(g, cyl(0.12, 0.18, 1.1, 8), paint('#6a4a30', { rough: 1 }), [q[0], 0.55, q[2]]);
        put(g, ball(0.7, 12, 10), leaf, [q[0], 1.55, q[2]]);
        put(g, ball(0.42, 10, 8), leaf, [q[0] + 0.4, 1.25, q[2] + 0.2]);
      } else {
        put(g, cyl(0.09, 0.09, 1.3, 8), glow(['#3ee8ff', '#ff4fd8', '#5aff9a'][(i / 6) % 3 | 0], 1.4, 3), [q[0], 0.65, q[2]]);
      }
    });
    return g;
  });
  ride.options = [
    {
      id: 'kart', title: 'Mon kart', names: ['classique', 'bolide', 'buggy', 'fusée', 'monoplace'], at: 0, usual: 0,
      set: (i) => { extras.forEach((g, k) => (g.visible = k === i)); applyStyle(extras[i]); },
    },
    {
      id: 'circuit', title: 'Circuit', names: ['campagne', 'désert', 'neige', 'nuit néon', 'automne'], at: 0, usual: 0,
      set: (i) => {
        field4.userData.pair = paint(CIRCUITS[i].grass, { rough: 1 });
        tar.userData.pair = paint(CIRCUITS[i].road, { rough: 0.95, side: THREE.DoubleSide });
        decos.forEach((g, k) => (g.visible = k === i));
        for (const part of [field4, tar, decos[i]]) applyStyle(part);
      },
    },
  ];
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), entry = on.get(ride);
    if (!mine) phase = 'idle';
    if (phase === 'count' && !ride.waiting) {
      const before = Math.ceil(clock);
      clock -= dt;
      if (Math.ceil(clock) < before) sound.tone(clock > 0 ? 440 : 880, 0.3, { type: 'square', gain: 0.1 });
      if (clock <= 0) phase = 'race';
    }
    const moving = phase === 'race' || phase === 'finished' || phase === 'idle';
    for (let i = 0; i < field.length; i++) {
      const k = field[i];
      const human = mine && (i === 0 || (i === 1 && k.used));
      if (i === 1) k.g.visible = true;
      const q = line[k.at];
      if (human) {
        const ctl = i === 0 ? entry.main : entry.duo;
        const gas = moving && !k.done ? (k.turbo > 0 || ctl?.boost || (ctl?.y ?? 0) > 0.15 ? 1 : (ctl?.y ?? 0) < -0.15 ? -1 : 0) : 0;
        const top = k.turbo > 0 ? 20 : ctl?.boost ? 15 : 12;
        k.v += (gas > 0 ? (top - k.v) * (k.turbo > 0 ? 3 : 1.3) : gas < 0 ? -12 : -k.v * 1.4) * dt;
        k.v = clamp(k.v, -4, k.turbo > 0 ? 20 : Math.max(15, k.v - 6 * dt));
        k.yaw -= (ctl?.x ?? 0) * dt * 2.5 * clamp(Math.abs(k.v) / 5, 0, 1) * Math.sign(k.v || 1);
        // Une petite aide garde le volant dans l'axe quand on ne le touche pas.
        if (Math.abs(ctl?.x ?? 0) < 0.1 && k.v > 2) k.yaw += wrap(Math.atan2(line[(k.at + 9) % N].p.x - k.x, line[(k.at + 9) % N].p.z - k.z) - k.yaw) * dt * 0.7;
      } else if (moving) {
        const ahead = line[(k.at + 7) % N];
        const gx = ahead.p.x + ahead.side.x * k.lane * 0.8, gz = ahead.p.z + ahead.side.z * k.lane * 0.8;
        k.yaw += clamp(wrap(Math.atan2(gx - k.x, gz - k.z) - k.yaw), -2.8 * dt, 2.8 * dt);
        const pace = k.done ? 3 : phase === 'idle' ? 6 : k.skill + Math.sin(time * 0.7 + i * 2) * 1.2;
        k.v += (pace - k.v) * dt * 1.2;
      } else k.v = 0;
      k.x += Math.sin(k.yaw) * k.v * dt;
      k.z += Math.cos(k.yaw) * k.v * dt;
      // Les pneus renvoient sur la piste.
      const off = (k.x - q.p.x) * q.side.x + (k.z - q.p.z) * q.side.z, max = WIDTH / 2 - 0.7;
      if (Math.abs(off) > max) {
        k.x -= q.side.x * (off - Math.sign(off) * max);
        k.z -= q.side.z * (off - Math.sign(off) * max);
        if (human && Math.abs(k.v) > 6) sound.boing();
        k.v *= human ? 0.7 : 0.95;
        k.yaw += wrap(Math.atan2(q.t.x, q.t.z) - k.yaw) * 0.25;
      }
      for (let j = 0; j < i; j++) {
        const o = field[j], dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 1.6) {
          const push = (1.6 - d) / d / 2;
          k.x += dx * push;
          k.z += dz * push;
          o.x -= dx * push;
          o.z -= dz * push;
        }
      }
      const was = k.at;
      k.at = nearest(k);
      const crossed = (was - 6 + N) % N > N * 0.8 && (k.at - 6 + N) % N < N * 0.2;
      const back = (was - 6 + N) % N < N * 0.2 && (k.at - 6 + N) % N > N * 0.8;
      if (crossed && phase !== 'idle') {
        k.lap++;
        if (k.lap >= LAPS && !k.done) {
          k.done = ++finished;
          if (human) {
            const place = k.done;
            board3 = `Arrivée : ${place}${place === 1 ? 'er' : 'e'} sur ${field.length} ! ${place <= 3 ? 'Vous montez sur le podium.' : 'La prochaine sera la bonne.'}`;
            if (i === 0) phase = 'finished';
            sound.star();
            if (place <= 3) ctx.effects.confetti.burst(tmp.set(k.x, 2, k.z), 160, 8, 1);
            // Le podium accueille les trois premiers.
            winners.clear();
            const order = [...field].sort((p, o) => progress(o) - progress(p)).slice(0, 3);
            order.forEach((o, n) => {
              const v = neighbour(winners, steps[n].x, steps[n].h + 0.76, podiumAt.z);
              v.legs.forEach((leg) => (leg.rotation.x = 0));
              v.arms.forEach((arm, s) => arm.rotation.set(0, 0, (s ? 1 : -1) * 2.6));
            });
            ctx.events.say(ride, `${board3} Vainqueur : ${NAMES[field.indexOf(order[0])]}.`);
          }
        }
      } else if (back && phase !== 'idle') k.lap--;
      k.turbo -= dt;
      k.drift = Math.max(0, k.drift - dt);
      k.g.position.set(k.x, 0, k.z);
      // En dérapage, l'arrière chasse et la gomme fume.
      k.g.rotation.y = k.yaw + Math.sin(Math.min(1, k.drift / 0.9) * Math.PI) * 0.75;
      if (human && (k.drift > 0 || k.turbo > 0) && Math.random() < 0.7) {
        tmp.set(k.x - Math.sin(k.yaw) * 1.2, 0.3, k.z - Math.cos(k.yaw) * 1.2);
        ctx.effects.spray.emit(tmp, tmp2.set((Math.random() - 0.5) * 2, 0.6 + Math.random(), (Math.random() - 0.5) * 2), k.turbo > 0 ? '#ffb52e' : '#e9e6f0', 0.4, 0.8);
      }
    }
    ride.yaw = me.yaw;
    ride.speed = Math.abs(me.v);
    me.pilot.visible = !mine;
  });
  ctx.rides.push(ride);
  ctx.solids.push({ x: c.x, z: c.z, hw: c.w / 2, hd: c.d / 2, ghost: false, tall: 2 });
}

// ---------- 97. Le manège rare des jours de fête ----------
export function festive(date = new Date()) {
  const day = date.getDay(), md = `${date.getMonth() + 1}-${date.getDate()}`;
  return day === 0 || day === 6 || ['1-1', '7-14', '12-24', '12-25', '12-31'].includes(md);
}
// Un renne : le corps, le cou, les bois, quatre pattes qui galopent.
function reindeer(parent, x, z, nose) {
  const g = group(parent, x, 0, z);
  const hide = paint('#9a6438', { rough: 0.7 }), cream = paint('#f4e3c8', { rough: 0.8 }), horn = paint('#d9b36a', { rough: 0.4, metal: 0.4 });
  const body = group(g);
  put(body, ball(0.3, 18, 14), hide, [0, 0.62, 0], null, [0.85, 0.85, 1.45]);
  put(body, ball(0.2, 14, 10), cream, [0, 0.56, 0.24], null, [0.8, 0.75, 0.9]);
  beam(body, [0, 0.72, 0.28], [0, 1.08, 0.5], 0.11, hide, 10);
  put(body, ball(0.17, 16, 12), hide, [0, 1.14, 0.55], null, [0.9, 0.95, 1.1]);
  put(body, ball(0.1, 12, 10), cream, [0, 1.09, 0.7], null, [0.9, 0.8, 1.2]);
  put(body, ball(0.055, 10, 8), nose ? glow('#ff3a3a', 1.6, 3) : dark(), [0, 1.11, 0.83]);
  for (const s of [-1, 1]) {
    put(body, ball(0.03, 8, 6), dark(), [s * 0.09, 1.2, 0.68]);
    put(body, cone(0.05, 0.16, 8), hide, [s * 0.15, 1.28, 0.5], [0, 0, -s * 0.8]);
    beam(body, [s * 0.07, 1.27, 0.52], [s * 0.24, 1.62, 0.44], 0.022, horn, 6);
    beam(body, [s * 0.17, 1.47, 0.47], [s * 0.36, 1.55, 0.56], 0.018, horn, 5);
    beam(body, [s * 0.22, 1.57, 0.45], [s * 0.18, 1.76, 0.36], 0.016, horn, 5);
  }
  put(body, ball(0.08, 10, 8), cream, [0, 0.72, -0.43]);
  // Le collier rouge et son grelot doré.
  put(body, ring(0.14, 0.025, 20), paint('#e2475f', { rough: 0.4 }), [0, 0.88, 0.38], [-0.6, 0, 0]);
  put(body, ball(0.05, 10, 8), gold(), [0, 0.78, 0.47]);
  bake(body);
  const legs = [[-0.15, 0.25], [0.15, 0.25], [-0.15, -0.25], [0.15, -0.25]].map(([lx, lz]) => {
    const leg = group(g, lx, 0.52, lz);
    beam(leg, [0, 0, 0], [0, -0.44, 0.02], 0.05, hide, 8);
    put(leg, box(0.1, 0.08, 0.13, 0.03), dark(), [0, -0.47, 0.04]);
    bake(leg);
    return leg;
  });
  return { g, legs };
}

// Un traîneau rouge ou bleu, aux patins recourbés.
function sleigh(parent, color) {
  const g = group(parent);
  const lacquer = paint(color, { rough: 0.18, metal: 0.4 });
  put(g, box(1.45, 0.14, 1.7, 0.06), lacquer, [0, 0.2, 0]);
  for (const x of [-0.72, 0.72]) {
    put(g, box(0.12, 0.5, 1.5, 0.05), lacquer, [x, 0.48, -0.05]);
    put(g, box(0.16, 0.07, 1.54, 0.03), gold(), [x, 0.75, -0.05]);
    // Le patin et sa volute.
    beam(g, [x, -0.04, -0.95], [x, -0.04, 0.85], 0.045, gold(), 8);
    put(g, new THREE.TorusGeometry(0.24, 0.045, 8, 24, Math.PI * 1.25), gold(), [x, 0.2, 0.85], [0, -Math.PI / 2, 0]);
    for (const z of [-0.55, 0.45]) beam(g, [x, -0.02, z], [x * 0.92, 0.2, z], 0.03, gold(), 6);
  }
  put(g, box(1.5, 0.92, 0.16, 0.08), lacquer, [0, 0.72, -0.82]);
  put(g, new THREE.TorusGeometry(0.75, 0.05, 8, 24, Math.PI), gold(), [0, 1.14, -0.82], null, [1, 0.45, 1]);
  put(g, box(1.25, 0.14, 0.55, 0.06), paint('#fff4e4', { rough: 0.9 }), [0, 0.48, -0.42]);
  put(g, box(1.45, 0.34, 0.12, 0.05), lacquer, [0, 0.44, 0.82]);
  put(g, new THREE.TorusGeometry(0.16, 0.022, 8, 24), gold(), [0, 0.46, 0.9]);
  put(g, ball(0.12, 12, 10), glow('#ffd23f', 1.4, 2.8), [-0.78, 1.0, 0.7]);
  put(g, ball(0.12, 12, 10), glow('#ffd23f', 1.4, 2.8), [0.78, 1.0, 0.7]);
  bake(g);
  return g;
}

function etoiles(ctx) {
  const still = group(ctx.still);
  const { x, z } = PLUS.rare;
  const R = 8.5;
  const spot = { x: x + R + 3, z };
  if (!festive()) {
    // Les autres jours, seule une pancarte annonce son retour.
    put(still, cyl(2.4, 2.7, 0.4, 40), paint('#24366e', { rough: 0.5 }), [x, 0.2, z]);
    put(still, cyl(1.6, 1.8, 1.4, 16), paint('#7c5cd6', { rough: 0.9 }), [x, 1.1, z]);
    put(still, cone(1.9, 1.6, 16), cloth('#24366e', '#fff4e4', 14), [x, 2.6, z]);
    signpost(ctx.root, still, x + 3.6, z - 2, 'Retour samedi', '#24366e', Math.PI / 2);
    ctx.solids.push({ x, z, r: 3, tall: 5 });
    return;
  }
  // La piste de neige, basse, et rien au-dessus des têtes : tout le ciel est à vous.
  put(still, cyl(R + 1.8, R + 2.1, 0.3, 56), paint('#eef4ff', { rough: 0.9 }), [x, 0.15, z]);
  put(still, ring(R + 1.8, 0.14, 72), gold(), [x, 0.32, z]);
  put(still, ring(R, 0.06, 72), paint('#9fc0ff', { rough: 0.6 }), [x, 0.31, z]);
  ctx.solids.push({ x, z, r: R + 2.2, tall: 5 });
  // Au centre, un sapin et ses cadeaux, assez bas pour voir par-dessus une fois envolé.
  put(still, cyl(2.3, 2.6, 0.45, 32), paint('#24366e', { rough: 0.5 }), [x, 0.5, z]);
  put(still, cyl(0.22, 0.32, 1.4, 10), wood(), [x, 1.3, z]);
  for (let i = 0; i < 4; i++) {
    put(still, cone(1.75 - i * 0.36, 1.25, 18), paint(i % 2 ? '#1f7a4a' : '#26925a', { rough: 0.9 }), [x, 2.1 + i * 0.72, z]);
    put(still, ring(1.55 - i * 0.34, 0.06, 32), paint('#f4f8ff', { rough: 1 }), [x, 1.58 + i * 0.72, z]);
  }
  put(still, ball(0.32), glow('#fff1a8', 1.8, 3.2), [x, 5.25, z]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, size = 0.4 + (i % 3) * 0.14, color = ['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a', '#8b4fc4'][i % 5];
    put(still, box(size, size, size, 0.05), paint(color, { rough: 0.3 }), [x + Math.cos(a) * 1.85, 0.72 + size / 2, z + Math.sin(a) * 1.85], [0, i, 0]);
    put(still, box(size * 1.04, size * 1.04, size * 0.16), gold(), [x + Math.cos(a) * 1.85, 0.72 + size / 2, z + Math.sin(a) * 1.85], [0, i, 0]);
  }
  const points = [];
  for (let i = 0; i < 70; i++) {
    const h = i / 70, a = i * 0.9, r = 1.65 * (1 - h) + 0.2;
    points.push([x + Math.cos(a) * r, 1.6 + h * 3.4, z + Math.sin(a) * r]);
  }
  ctx.bulbs.push(...points);
  signpost(ctx.root, still, x + R + 1.4, z - 3.4, 'Le Manège des Étoiles', '#24366e', Math.PI / 2);
  const wheel = group(ctx.moving, x, 0, z);
  const sleighs = Array.from({ length: 6 }, (_, n) => {
    const arm = group(wheel, 0, 0, 0, (n / 6) * Math.PI * 2);
    const rise = group(arm, R, 1, 0);
    const body = group(rise);
    sleigh(body, n % 2 ? '#d8304c' : '#2f66c8');
    // Deux rennes attelés devant, et leurs rênes.
    const deer = [-0.45, 0.45].map((dx) => reindeer(rise, dx, 2.15, n === 0 && dx < 0));
    const reins = group(rise);
    for (const dx of [-0.45, 0.45]) beam(reins, [dx * 0.6, 0.62, 0.85], [dx, 0.82, 2.3], 0.015, paint('#e2475f'), 4);
    beam(reins, [0, 0.3, 0.85], [0, 0.55, 2], 0.03, gold(), 6);
    const mate = group(rise);
    neighbour(mate, n ? -0.32 : 0.32, 0.72, -0.4);
    if (n) neighbour(mate, 0.32, 0.72, -0.4);
    return { arm, rise, mate, deer, body, reins, puff: 0 };
  });
  // Les autres montures, à la place du traîneau et des rennes du promeneur.
  const shapes = [null, 'fusee', 'soucoupe', 'comete', 'tapis'].map((kind) => {
    const g = group(sleighs[0].rise);
    g.visible = false;
    if (kind === 'fusee') {
      const hull = paint('#e2e6f0', { rough: 0.2, metal: 0.6 }), red = paint('#e2475f', { rough: 0.25, metal: 0.3 });
      put(g, box(1.45, 0.5, 2.1, 0.22), hull, [0, 0.2, -0.1]);
      put(g, cone(0.72, 1.5, 24), red, [0, 0.3, 1.65], [Math.PI / 2, 0, 0]);
      put(g, box(1.45, 0.9, 0.2, 0.09), red, [0, 0.75, -0.9]);
      for (const s of [-0.95, 0.95]) put(g, box(0.5, 0.1, 0.9, 0.04), red, [s, 0.2, -0.7], [0, 0, s > 0 ? -0.35 : 0.35]);
      put(g, box(0.1, 0.8, 0.7, 0.04), red, [0, 1.35, -1]);
      for (const s of [-0.35, 0.35]) put(g, cone(0.2, 0.7, 12), glow('#ff9a3c', 1.8, 3.2), [s, 0.2, -1.5], [-Math.PI / 2, 0, 0]);
    } else if (kind === 'soucoupe') {
      put(g, ball(1.6, 36, 18), paint('#9aa6c8', { rough: 0.15, metal: 0.8 }), [0, 0.05, 0], null, [1, 0.24, 1]);
      put(g, ring(1.45, 0.11, 48), paint('#7c5cd6', { rough: 0.3 }), [0, 0.12, 0]);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; put(g, ball(0.11), glow(i % 2 ? '#5aff9a' : '#3ee8ff', 1.6, 3), [Math.cos(a) * 1.55, 0.08, Math.sin(a) * 1.55]); }
    } else if (kind === 'tapis') {
      // Un tapis volant : trois bandes, des franges et une lampe dorée à l'avant.
      put(g, box(1.9, 0.09, 2.6, 0.04), paint('#a8243c', { rough: 0.9 }), [0, -0.05, 0]);
      put(g, box(1.5, 0.11, 2.2, 0.04), paint('#ffc531', { rough: 0.7 }), [0, -0.045, 0]);
      put(g, box(1.1, 0.13, 1.8, 0.04), paint('#3f2a8e', { rough: 0.9 }), [0, -0.04, 0]);
      for (let i = 0; i < 11; i++) for (const s of [-1, 1]) put(g, cyl(0.025, 0.045, 0.28, 6).rotateX(Math.PI / 2), paint('#ffe27a', { rough: 0.8 }), [-0.85 + i * 0.17, -0.06, s * 1.43]);
      put(g, ball(0.24, 14, 10), paint('#ffc531', { rough: 0.2, metal: 0.8 }), [0, 0.18, 1.0], null, [1, 0.7, 1.4]);
      put(g, cone(0.07, 0.3, 8), glow('#ffd27a', 1.4, 2.8), [0, 0.46, 1.0]);
    } else if (kind === 'comete') {
      put(g, ball(0.85, 24, 18), glow('#fff1a8', 1.1, 2.4), [0, -0.35, 0.3], null, [1, 0.75, 1.3]);
      for (let i = 1; i <= 9; i++) put(g, ball(0.62 - i * 0.055, 14, 10), glow(i % 2 ? '#8fe8ff' : '#ff9ad8', 1.3 - i * 0.08, 2.6), [Math.sin(i * 1.7) * 0.2, -0.3 + Math.sin(i) * 0.12, -0.35 - i * 0.42]);
    }
    return g;
  });
  const wear = (i) => {
    const s = sleighs[0];
    s.body.visible = s.reins.visible = i === 0;
    s.deer.forEach((d) => (d.g.visible = i === 0));
    shapes.forEach((g, k) => (g.visible = k === i && i > 0));
    applyStyle(shapes[i]);
  };
  const seat = seatAt(sleighs[0].rise, -0.32, 0.25, -0.4);
  let turn = 0, speed = 0.3, height = 0;
  const ride = base('etoiles', 'Le Manège des Étoiles', spot, {
    seat, noSpeed: false, distance: 9, centre: { x, z }, swing: 0.4, starts: true, actName: 'Faire un vœu', speed: 0, climbs: true,
    tip: 'Croix haut et bas, maintenue : faites monter ou descendre votre traîneau.',
    board() { height = 1.5; return 0; },
    second() { return secondSeat(sleighs[0].rise, 0.32, 0.25, -0.4, sleighs[0].mate); },
    hud: () => `Altitude : ${Math.round(1 + height)} m`,
    act(rider) {
      rider.wave();
      const p = sleighs[0].rise.getWorldPosition(tmp2);
      for (let i = 0; i < 4; i++) ctx.effects.confetti.burst(tmp.set(p.x + (Math.random() - 0.5) * 6, p.y + 2 + Math.random() * 3, p.z + (Math.random() - 0.5) * 6), 34, 3, 0.4, i % 2 ? '#fff1a8' : '#bfe0ff');
      [12, 16, 19, 24].forEach((n, i) => sound.note(n, 0.12, i * 0.1));
    },
  });
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), entry = on.get(ride);
    speed = ease(speed, mine ? (ride.waiting ? 0 : (entry.boost ? 0.95 : 0.55) * Math.min(2.4, ride.rate)) : 0.14, dt, 0.6);
    // Les traîneaux avancent vers l'avant : les rennes tirent.
    turn -= speed * dt;
    height = clamp(mine ? height + (ride.waiting ? 0 : (entry.climb ?? 0) * 5 * dt) : height - dt * 3, 0, 24);
    wheel.rotation.y = turn;
    sleighs.forEach((s, n) => {
      const flying = Math.min(1, height / 2);
      s.rise.position.y = 1 + (n ? height * (0.75 + 0.25 * Math.sin(n * 2.1)) : height) + Math.sin(time * 1.6 + n * 1.05) * 0.45 * flying;
      s.rise.rotation.x = -Math.sin(time * 1.6 + n * 1.05 + 1.2) * 0.07 * flying - (n ? 0 : (entry?.climb ?? 0) * 0.14);
      s.deer.forEach((d, k) => {
        d.g.position.y = Math.abs(Math.sin(time * 5 + k * 1.3 + n)) * 0.12 * Math.min(1, speed * 3);
        d.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(time * 10 + (i > 1 ? Math.PI : 0) + k + i * 0.3) * 0.75 * Math.min(1, speed * 3)));
      });
      // Une traînée de poudre d'étoiles derrière le traîneau du promeneur.
      if (mine && !n && speed > 0.2 && (s.puff -= dt) < 0) {
        s.puff = 0.07;
        s.rise.localToWorld(tmp.set((Math.random() - 0.5) * 0.8, 0.1, -1.1));
        ctx.effects.spray.emit(tmp, tmp2.set((Math.random() - 0.5) * 0.6, -0.2, (Math.random() - 0.5) * 0.6), Math.random() < 0.5 ? '#fff1a8' : '#bfe0ff', 0.22, 1.2);
      }
    });
    ride.speed = speed * R;
  });
  ride.options = [{ id: 'traineau', title: 'Ma monture', names: ['traîneau', 'fusée', 'soucoupe', 'comète', 'tapis volant'], at: 0, usual: 0, set: wear }];
  ctx.rides.push(ride);
  ctx.rare = ride;
}

export function buildSensations(ctx) {
  tyrolienne(ctx);
  elastique(ctx);
  catapulte(ctx);
  soufflerie(ctx);
  chenille(ctx);
  karts(ctx);
  etoiles(ctx);
}
