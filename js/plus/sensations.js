// Les sensations : tyrolienne (58), saut à l'élastique (59), catapulte (60), soufflerie (62),
// chenille (63), karts (67) et le manège rare des jours de fête (97).
import { THREE, mat } from '../core.js';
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
  let y = H, v = 0, state = 'wait', t = 0;
  const ride = base('elastique', 'Le Saut à l’élastique', spot, {
    seat, pose: 'hang', distance: 13, roll: 0, starts: true, eyeHeight: 1.3, pitch0: 0.1, actName: 'Sauter !', speed: 0, exit: { x: x - 4, z: z - 5.5 },
    board() { y = H; v = 0; state = 'wait'; t = 0; this.done = false; return 0; },
    leave() { y = H; v = 0; state = 'wait'; this.done = false; },
    second() { return { seat: mate, board() {}, leave() {}, rehide() {} }; },
    act() {
      const self = this.base ?? this;
      if (state === 'wait' && !self.waiting) (state = 'fall'), (t = 0), (v = 1.2), sound.tone(900, 1.6, { type: 'sawtooth', gain: 0.05, to: 180 });
    },
    // Le fil de l'histoire, pour le compteur et la photo.
    hud: () => (state === 'wait' ? 'Prêt ? Appuyez sur le bouton pour sauter.' : state === 'fall' ? 'Saut !' : ''),
  });
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    let lean = 0;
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
        v += (9.8 - K * Math.max(0, H - y - L) - 0.012 * v * Math.abs(v) - (stretch ? 0.22 * v : 0)) * h;
        y -= v * h;
      }
      // Tête en bas pendant la chute, puis on se balance.
      lean = clamp(v / 7 + 0.5, 0, 1) * 2.7;
      if (t > 13) state = 'down';
    } else {
      y = Math.max(1.6, y - 4.5 * dt);
      v = 0;
      if (y <= 1.6 && !ride.done) (ride.done = true), sound.star();
    }
    ride.speed = Math.abs(v);
    jumper.position.y = y;
    jumper.position.x = x + 1 + Math.sin(time * 1.3) * (mine && state === 'fall' ? Math.min(1.2, t * 0.25) : 0.05);
    tilt.rotation.z = ease(tilt.rotation.z, lean, dt, 4);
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
  let y = REST, v = 0, state = 'wait', t = 0, turn = 0, rate = 0;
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
      sound.tone(120, 1.4, { type: 'sawtooth', gain: 0.1, to: 900 });
      sound.hiss(1.4, { freq: 400, q: 0.7, gain: 0.4, to: 2400 });
    },
    hud: () => (state === 'wait' ? 'Appuyez pour lâcher la catapulte.' : ''),
  });
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    if (mine && state === 'wait') {
      t += ride.waiting ? 0 : dt;
      if (t > 7) ride.act();
    }
    if (mine && state === 'fly') {
      t += dt;
      for (let i = 0, h = dt / 4; i < 4; i++) {
        v += (2.9 * Math.max(-3, H - 3.5 - y) - 9.8 - 0.24 * v) * h;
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
  const flyer = () => ({ px: 0, pz: 0, h: 2.6, vx: 0, vz: 0, vh: 0, turn: 0, flip: 0 });
  const one = flyer(), two = flyer();
  let score = 0;
  const ride = base('soufflerie', 'La Soufflerie', spot, {
    seat, pose: 'fly', distance: 9.5, drives: true, boost: true, roll: 0.15, yaw: 0, actName: 'Pirouette', eyeHeight: 0.9, eyeAhead: 0.2, speed: 0, pitch0: 0.2,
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
  const fly = (dt, time, p, ctl, node, lie, phase) => {
    const sx = ctl?.x ?? 0, sy = ctl?.y ?? 0;
    p.vx += (sx * 5 - p.vx * 2.2 + Math.sin(time * 2.3 + phase) * 0.8) * dt;
    p.vz += (sy * 5 - p.vz * 2.2 + Math.cos(time * 1.7 + phase) * 0.8) * dt;
    // Bras écartés, on monte ; le bouton d'allure fait grimper tout en haut.
    p.vh += (((ctl?.boost ? 9 : 4.4) - p.h) * 3 - p.vh * 1.8) * dt;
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
    node.rotation.y = Math.PI + Math.sin(time * 0.5 + phase) * 0.4;
    lie.rotation.x = 1.4 - p.vz * 0.06 + p.flip * Math.PI * 2;
    lie.rotation.z = p.vx * 0.08;
  };
  const m4 = new THREE.Matrix4();
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), entry = on.get(ride);
    bits.forEach((b, i) => {
      b.y = (b.y + dt * (mine ? 9 : 3)) % H;
      streaks.setMatrixAt(i, m4.makeTranslation(x + Math.cos(b.a) * b.r, 1.3 + b.y, z + Math.sin(b.a) * b.r));
    });
    streaks.instanceMatrix.needsUpdate = true;
    fly(dt, time, one, mine ? entry.main : null, float, prone, 0);
    fly(dt, time, two, entry?.duo, second, prone2, 2);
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
  const R = 7, CARS = 8;
  const height = (a) => 1.1 + Math.sin(a * 3) * 0.75;
  put(still, cyl(R + 2.2, R + 2.5, 0.4, 48), paint('#2fae5f', { rough: 0.6 }), [x, 0.2, z]);
  put(still, ring(R + 2.2, 0.15, 64), gold(), [x, 0.45, z]);
  for (const r of [R - 0.6, R + 0.6]) {
    const pts = Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return new THREE.Vector3(x + Math.sin(a) * r, height(a) - 0.25, z + Math.cos(a) * r);
    });
    put(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 140, 0.09, 6, true), chrome(), [0, 0, 0]);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    beam(still, [x + Math.sin(a) * R, 0.4, z + Math.cos(a) * R], [x + Math.sin(a) * R, height(a) - 0.3, z + Math.cos(a) * R], 0.1, dark(), 6);
  }
  put(still, cyl(0.6, 0.8, 4, 16), paint('#ff7ab8'), [x, 2.4, z]);
  put(still, cone(2.4, 1.4, 20), cloth('#2fae5f', '#fff4e4', 18), [x, 5, z]);
  const points = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    points.push(...swag([x, 5.4, z], [x + Math.sin(a) * (R + 2.2), 3.4, z + Math.cos(a) * (R + 2.2)], 9, 0.5));
    if (i % 2 === 0) beam(still, [x + Math.sin(a) * (R + 2.2), 0, z + Math.cos(a) * (R + 2.2)], [x + Math.sin(a) * (R + 2.2), 3.4, z + Math.cos(a) * (R + 2.2)], 0.08, white(), 6);
  }
  ctx.bulbs.push(...points);
  fence(still, x, z, R + 3.6, -Math.PI / 2, '#2fae5f');
  ctx.solids.push({ x, z, r: R + 2.6, tall: 6 });
  const spot = { x, z: z - R - 3.9 };
  banner(ctx.root, still, x, z - R - 5.6, 'La Chenille', '#2fae5f', Math.PI, 5);
  const shellMat = cloth('#3f9f4a', '#ffd23f', 10);
  const cars = Array.from({ length: CARS }, (_, n) => {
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
  const ride = base('chenille', 'La Chenille', spot, {
    seat, distance: 9, noSpeed: false, roll: 0.6, centre: { x, z }, swing: 0.3, starts: true, actName: 'Crier', speed: 0,
    board() { t = 0; speed = 0.2; return 0; },
    second() { return secondSeat(cars[0].g, 0.36, 0.27, -0.38, cars[0].mate); },
    act(rider) { rider.cheer(); sound.tone(440, 0.9, { type: 'triangle', gain: 0.09, to: 880 }); },
  });
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    speed = ease(speed, mine ? (ride.waiting ? 0 : (on.get(ride).boost ? 1.9 : 1.35) * Math.min(2, ride.rate)) : 0.35, dt, 0.45);
    a = (a + speed * dt) % (Math.PI * 2);
    t += mine && !ride.waiting ? dt : 0;
    // La bâche se referme toutes les dix-huit secondes, pendant sept secondes.
    const closing = mine && t % 18 > 9 && t % 18 < 16 ? 1 : 0;
    const before = cover;
    cover = ease(cover, closing, dt, 2.2);
    if (mine && before < 0.1 && cover >= 0.1) sound.tone(260, 1, { type: 'sine', gain: 0.08, to: 130 });
    cars.forEach((car, n) => {
      const c = a - n * 0.33;
      car.g.position.set(x + Math.sin(c) * R, height(c), z + Math.cos(c) * R);
      car.g.rotation.order = 'YXZ';
      car.g.rotation.y = c + Math.PI / 2;
      car.g.rotation.x = -Math.atan((Math.cos(c * 3) * 3 * 0.75) / R);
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
  put(still, box(c.w + 2, 0.08, c.d + 2), paint('#4f9a4a', { rough: 1 }), [c.x, 0.03, c.z]);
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
  put(still, road, paint('#4a4658', { rough: 0.95, side: THREE.DoubleSide }), [0, 0, 0]);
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
    return { g, pilot, color, x: 0, z: 0, yaw: 0, v: 0, at: 0, lap: 0, done: 0, skill: 0, lane: 0 };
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
    act() { sound.tone(392, 0.35, { type: 'square', gain: 0.1 }); sound.tone(494, 0.35, { type: 'square', gain: 0.08 }); },
    hud() {
      if (phase === 'count') return `Départ dans ${Math.ceil(clock)}. Manche vers l’avant pour accélérer.`;
      if (phase === 'finished') return board3;
      return `Tour ${clamp(me.lap + 1, 1, LAPS)}/${LAPS}  ·  ${rank(me)}${rank(me) === 1 ? 'er' : 'e'}`;
    },
  });
  grid();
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
        const gas = moving && !k.done ? (ctl?.boost || (ctl?.y ?? 0) > 0.15 ? 1 : (ctl?.y ?? 0) < -0.15 ? -1 : 0) : 0;
        const top = ctl?.boost ? 15 : 12;
        k.v += (gas > 0 ? (top - k.v) * 1.3 : gas < 0 ? -12 : -k.v * 1.4) * dt;
        k.v = clamp(k.v, -4, 15);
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
      k.g.position.set(k.x, 0, k.z);
      k.g.rotation.y = k.yaw;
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
function etoiles(ctx) {
  const still = group(ctx.still);
  const { x, z } = PLUS.rare;
  const R = 5;
  put(still, cyl(R + 1.4, R + 1.7, 0.4, 40), paint('#24366e', { rough: 0.5 }), [x, 0.2, z]);
  put(still, ring(R + 1.4, 0.12, 48), gold(), [x, 0.44, z]);
  ctx.solids.push({ x, z, r: R + 1.8, tall: 5 });
  const spot = { x: x + R + 3, z };
  if (!festive()) {
    // Les autres jours, seule une pancarte annonce son retour.
    put(still, cyl(1.6, 1.8, 1.4, 16), paint('#7c5cd6', { rough: 0.9 }), [x, 1.1, z]);
    put(still, cone(1.9, 1.6, 16), cloth('#24366e', '#fff4e4', 14), [x, 2.6, z]);
    signpost(ctx.root, still, x + R + 1.4, z - 2, 'Retour samedi', '#24366e', Math.PI / 2);
    return;
  }
  put(still, cyl(0.35, 0.5, 6.4, 12), wood(), [x, 3.4, z]);
  for (let i = 0; i < 4; i++) put(still, cone(2.6 - i * 0.55, 1.8, 16), paint('#1f7a4a', { rough: 0.9 }), [x, 3.4 + i * 1.1, z]);
  put(still, ball(0.5), glow('#fff1a8', 1.6, 3), [x, 8.6, z]);
  const points = [];
  for (let i = 0; i < 90; i++) {
    const h = i / 90, a = i * 0.9, r = 2.5 * (1 - h) + 0.35;
    points.push([x + Math.cos(a) * r, 2.7 + h * 5, z + Math.sin(a) * r]);
  }
  ctx.bulbs.push(...points);
  signpost(ctx.root, still, x + R + 1.4, z - 3.4, 'Le Manège des Étoiles', '#24366e', Math.PI / 2);
  const wheel = group(ctx.moving, x, 0, z);
  const sleighs = Array.from({ length: 6 }, (_, n) => {
    const arm = group(wheel, 0, 0, 0, (n / 6) * Math.PI * 2);
    const rise = group(arm, R, 1.2, 0);
    const shape = group(rise);
    const red = paint(n % 2 ? '#e2475f' : '#3f7fd8', { rough: 0.25, metal: 0.3 });
    put(shape, box(1.3, 0.5, 1.7, 0.22), red, [0, 0.25, 0]);
    put(shape, box(1.3, 0.8, 0.2, 0.09), red, [0, 0.8, -0.72]);
    for (const s of [-0.62, 0.62]) {
      put(shape, new THREE.TorusGeometry(0.9, 0.06, 8, 24, Math.PI * 0.9), gold(), [s, 0.55, 0.1], [0, Math.PI / 2, Math.PI * 1.05]);
    }
    // Un renne doré devant chaque traîneau.
    const deer = paint('#e8b64a', { rough: 0.3, metal: 0.7 });
    put(shape, box(0.34, 0.34, 0.8, 0.15), deer, [0, 0.5, 1.45]);
    put(shape, box(0.22, 0.42, 0.22, 0.1), deer, [0, 0.82, 1.82]);
    put(shape, ball(0.1), glow('#ff5a4a', 1.4, 2.8), [0, 0.98, 1.99]);
    for (const s of [-0.12, 0.12]) {
      beam(shape, [s, 1.0, 1.82], [s * 3, 1.45, 1.66], 0.03, deer, 5);
      for (const lz of [1.18, 1.68]) beam(shape, [s, 0.36, lz], [s, -0.06, lz + 0.12], 0.04, deer, 5);
    }
    bake(shape);
    const mate = group(rise);
    neighbour(mate, n ? -0.3 : 0.3, 0.55, -0.3);
    if (n) neighbour(mate, 0.3, 0.55, -0.3);
    return { arm, rise, mate };
  });
  const seat = seatAt(sleighs[0].rise, -0.3, 0.08, -0.3);
  let turn = 0, speed = 0.3, t = 0;
  const ride = base('etoiles', 'Le Manège des Étoiles', spot, {
    seat, noSpeed: false, distance: 8, centre: { x, z }, swing: 0.4, starts: true, actName: 'Faire un vœu', speed: 0,
    board() { t = 0; return 0; },
    second() { return secondSeat(sleighs[0].rise, 0.3, 0.08, -0.3, sleighs[0].mate); },
    act(rider) {
      rider.wave();
      for (let i = 0; i < 4; i++) ctx.effects.confetti.burst(tmp.set(x + (Math.random() - 0.5) * 8, 9 + Math.random() * 3, z + (Math.random() - 0.5) * 8), 30, 3, 0.4, '#fff1a8');
      [12, 16, 19, 24].forEach((n, i) => sound.note(n, 0.12, i * 0.1));
    },
  });
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    speed = ease(speed, mine ? (ride.waiting ? 0 : (on.get(ride).boost ? 1.5 : 0.8) * Math.min(2.4, ride.rate)) : 0.25, dt, 0.6);
    turn += speed * dt;
    t += mine && !ride.waiting ? dt : 0;
    wheel.rotation.y = turn;
    sleighs.forEach((s, n) => (s.rise.position.y = 1.2 + (Math.sin(time * 1.4 + n * 1.05) * 0.5 + (mine ? Math.min(4, t * 0.4) : 0))));
    ride.speed = speed * R;
  });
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
