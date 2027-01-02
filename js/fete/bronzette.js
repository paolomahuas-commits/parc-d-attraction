// La bronzette : six positions sur le transat ou la serviette, des lunettes, des chapeaux, des boissons,
// un bronzage qui monte pour de bon, une sieste, et trois défis.
import { THREE, applyStyle } from '../core.js';
import { HIP } from '../humanoid.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, COLORS } from './outils.js';
import { copy, bit } from './epreuves.js';
import { sound } from '../audio.js';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ---------- Les positions ----------
// Le corps est décrit debout ; « rx » le couche (−1 sur le dos, +1 sur le ventre), « ry » le roule de côté.
// Les mains sont données par rapport au buste, avant qu'il ne se penche de « lean ».
const DOS = 0.72;
const POSES = [
  { name: 'sur le dos', lean: [0, DOS], hands: [[-0.3, 0.9, 0.05], [0.3, 0.9, 0.05]], feet: [[-0.13, 0.02, 0.04], [0.13, 0.02, 0.04]], neck: [0.1, 0.12] },
  { name: 'mains derrière la tête', lean: [0.1, DOS], hands: [[-0.13, 1.53, -0.13], [0.13, 1.53, -0.13]], feet: [[-0.1, 0.02, 0.04], [0.06, 0.04, 0.09]], neck: [0.25, 0.1] },
  { name: 'jambes croisées', lean: [0.1, DOS], hands: [[-0.13, 1.53, -0.13], [0.06, 1.08, 0.18]], feet: [[-0.12, 0.38, 0.02], [-0.1, 0.56, 0.46]], neck: [0.2, 0.1], swing: 1 },
  { name: 'sur le ventre', over: 1, lean: [-0.4, -0.4], hands: [[-0.2, 1.42, 0.3], [0.2, 1.42, 0.3]], feet: [[-0.11, 0.42, -0.42], [0.11, 0.42, -0.42]], neck: [-0.45, -0.45], kick: 1 },
  { name: 'sur le côté', roll: 1, lean: [0, 0.1], tilt: [0.42, 0.62], hands: [[-0.16, 1.5, 0.06], [0.2, 0.96, 0.16]], feet: [[-0.1, 0.06, -0.05], [0.06, 0.1, 0.12]], neck: [0, 0] },
  { name: 'assis, genoux pliés', lean: [1.42, 1.42], hands: [[-0.15, 1.12, 0.36], [0.15, 1.12, 0.36]], feet: [[-0.13, 0.42, 0.03], [0.13, 0.42, 0.03]], neck: [-0.15, -0.15] },
];
const numbers = (i, chair) => {
  const o = POSES[i], k = chair ? 1 : 0;
  const feet = o.over && chair ? [[-0.11, 0.3, -0.62], [0.11, 0.3, -0.62]] : o.feet;
  return [o.over ? 1.52 : -1.52, o.roll ? Math.PI / 2 : 0, o.lean[k], o.tilt?.[k] ?? 0, o.neck[k], ...o.hands.flat(), ...feet.flat(), o.swing ?? 0, o.kick ?? 0];
};

// ---------- Ce que l'on porte ----------
const GLASSES = ['sans', 'rondes noires', 'aviateur', 'cœurs roses', 'étoiles', 'arc-en-ciel'];
const HATS = ['sans', 'chapeau de paille', 'bob à rayures', 'couronne de fleurs', 'sombrero', 'serviette sur les yeux'];
const DRINKS = ['sans', 'citronnade', 'noix de coco', 'glace à l’eau', 'lait fraise', 'pastèque'];
const CREAMS = ['sans crème', 'indice 15', 'indice 30', 'indice 50', 'huile de coco'];
const SUNS = [['voilé', 0.5], ['doux', 1], ['franc', 1.7], ['de plomb', 2.8], ['éclair', 7]];
const SHADE = [1, 0.6, 0.35, 0.15, 1.25]; // part du coup de soleil qui passe
const EX = 0.048, EY = 0.181, EZ = 0.131;

function heart(k) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9 * k);
  s.bezierCurveTo(-1.5 * k, 0.1 * k, -0.9 * k, 1.2 * k, 0, 0.45 * k);
  s.bezierCurveTo(0.9 * k, 1.2 * k, 1.5 * k, 0.1 * k, 0, -0.9 * k);
  return s;
}
function star(k) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? k * 0.48 : k; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}
const plate = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 14 });

function glasses(neck, kind) {
  const g = group(neck), lens = (c) => paint(c, { rough: 0.05, metal: 0.5 }), frame = paint(['', '#1d1a2b', '#e0b23c', '#ff5d97', '#ffc531', '#fff7ef'][kind], { rough: 0.25, metal: kind === 2 ? 0.8 : 0 });
  for (const s of [-1, 1]) {
    const x = s * EX;
    if (kind === 1) (put(g, cyl(0.036, 0.036, 0.008, 22).rotateX(Math.PI / 2), lens('#15131f'), [x, EY, EZ]), put(g, new THREE.TorusGeometry(0.037, 0.006, 8, 26), frame, [x, EY, EZ]));
    if (kind === 2) (put(g, ball(0.04, 18, 12).scale(1, 0.9, 0.14), lens('#3f5a4c'), [x * 1.04, EY - 0.005, EZ]), put(g, new THREE.TorusGeometry(0.04, 0.0035, 8, 26).scale(1, 0.9, 1), frame, [x * 1.04, EY - 0.005, EZ]));
    if (kind === 3) (put(g, plate(heart(0.054), 0.008), frame, [x * 1.1, EY, EZ - 0.01]), put(g, plate(heart(0.043), 0.004), lens('#7a1f4b'), [x * 1.1, EY, EZ + 0.002]));
    if (kind === 4) (put(g, plate(star(0.058), 0.008), frame, [x * 1.15, EY, EZ - 0.01]), put(g, plate(star(0.042), 0.004), lens('#33294a'), [x * 1.15, EY, EZ + 0.002]));
    if (kind === 5) {
      put(g, box(0.084, 0.062, 0.012, 0.012), frame, [x * 1.02, EY, EZ - 0.004]);
      ['#e2475f', '#ff9a2e', '#ffe14a', '#2fbf6a', '#3f7fd8', '#8b4fc4'].forEach((c, i) => put(g, box(0.07, 0.0086, 0.008), lens(c), [x * 1.02, EY + 0.021 - i * 0.0084, EZ + 0.004]));
    }
    put(g, box(0.005, 0.007, 0.14), frame, [s * 0.108, EY + 0.008, EZ - 0.075], [0, s * 0.2, 0]);
  }
  put(g, box(0.03, 0.006, 0.006), frame, [0, EY + 0.012, EZ + 0.002]);
  return g;
}
function hat(neck, kind) {
  const g = group(neck, 0, 0.29, -0.015), straw = paint('#e9c983', { rough: 0.95 });
  if (kind === 1 || kind === 4) {
    const wide = kind === 4 ? 0.36 : 0.27;
    put(g, cyl(wide, wide, 0.016, 32), straw, [0, 0, 0]);
    put(g, new THREE.TorusGeometry(wide, 0.016, 8, 36).rotateX(Math.PI / 2), kind === 4 ? paint('#e2475f') : straw, [0, kind === 4 ? 0.02 : 0, 0]);
    put(g, kind === 4 ? cone(0.17, 0.26, 24) : cyl(0.13, 0.163, 0.13, 26), straw, [0, kind === 4 ? 0.13 : 0.07, 0]);
    put(g, cyl(0.161, 0.168, 0.035, 26), paint(kind === 4 ? '#2fbf6a' : '#e2475f'), [0, 0.022, 0]);
    if (kind === 4) for (let i = 0; i < 18; i++) put(g, ball(0.014, 8, 6), paint(COLORS[i % 6]), [Math.cos(i * 0.349) * wide, 0.04, Math.sin(i * 0.349) * wide]);
  }
  if (kind === 2) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, w = Math.PI / 5;
    put(g, new THREE.CylinderGeometry(0.12, 0.162, 0.13, 4, 1, false, a, w), paint(i % 2 ? '#fff7ef' : '#3f7fd8'), [0, 0.05, 0]);
    put(g, new THREE.CylinderGeometry(0.162, 0.215, 0.05, 4, 1, true, a, w), paint(i % 2 ? '#fff7ef' : '#3f7fd8', { side: THREE.DoubleSide }), [0, -0.035, 0]);
  }
  if (kind === 3) for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, q = group(g, Math.cos(a) * 0.155, -0.005, Math.sin(a) * 0.155, Math.PI / 2 - a);
    for (let k = 0; k < 6; k++) put(q, ball(0.022, 8, 6).scale(1, 1.25, 0.5), paint(['#ff7ab8', '#ffd23f', '#fff7ef'][i % 3]), [Math.cos(k * 1.047) * 0.026, Math.sin(k * 1.047) * 0.026, 0], [0, 0, k * 1.047 - Math.PI / 2]);
    put(q, ball(0.014, 8, 6), paint('#ff9a2e'), [0, 0, 0.012]);
    put(g, ball(0.03, 8, 6).scale(1, 0.4, 0.6), paint('#3f9a4a'), [Math.cos(a + 0.35) * 0.155, -0.012, Math.sin(a + 0.35) * 0.155], [0, -a, 0]);
  }
  if (kind === 5) (put(g, box(0.27, 0.11, 0.035, 0.015), paint('#8fd8ff', { rough: 1 }), [0, -0.095, 0.158]), put(g, box(0.27, 0.03, 0.037, 0.01), paint('#fff7ef', { rough: 1 }), [0, -0.1, 0.16]), put(g, box(0.25, 0.03, 0.2, 0.012), paint('#8fd8ff', { rough: 1 }), [0, -0.01, 0.07], [0.35, 0, 0]));
  return g;
}
// Le verre pend dans la main droite : son axe suit l'avant-bras, puis il se redresse tout seul.
function drink(hand, kind) {
  const holder = group(hand, 0, -0.35, 0.03), g = group(holder);
  const straw = (x, h) => put(g, cyl(0.007, 0.007, 0.16, 7), paint('#e2475f'), [x, h, 0], [0, 0, -0.25]);
  const umbrella = (x, h) => (put(g, cone(0.055, 0.035, 9), paint('#ff7ab8'), [x, h, 0.01], [0.2, 0, 0.3]), put(g, cyl(0.003, 0.003, 0.1, 5), paint('#fff7ef'), [x - 0.01, h - 0.05, 0.01], [0.2, 0, 0.3]));
  if (kind === 1) (put(g, cyl(0.042, 0.034, 0.13, 18), paint('#ffe066', { rough: 0.08 }), [0, 0.03, 0]), put(g, cyl(0.044, 0.042, 0.02, 18), paint('#eaf8ff', { rough: 0.05 }), [0, 0.1, 0]), put(g, cyl(0.034, 0.034, 0.008, 16).rotateX(Math.PI / 2), paint('#ffd23f'), [0.04, 0.11, 0]), straw(-0.01, 0.15));
  if (kind === 2) (put(g, ball(0.07, 16, 12), paint('#7a4a22', { rough: 1 }), [0, 0.04, 0]), put(g, cyl(0.05, 0.056, 0.012, 18), paint('#fff7ef'), [0, 0.094, 0]), straw(-0.01, 0.15), umbrella(0.04, 0.16));
  if (kind === 3) (put(g, cyl(0.008, 0.008, 0.09, 6), paint('#e9c983'), [0, 0, 0]), ['#e2475f', '#fff7ef', '#3f7fd8'].forEach((c, i) => put(g, box(0.062, 0.05, 0.034, 0.014), paint(c, { rough: 0.25 }), [0, 0.06 + i * 0.044, 0])));
  if (kind === 4) (put(g, cyl(0.045, 0.03, 0.14, 18), paint('#ffb0cf', { rough: 0.2 }), [0, 0.03, 0]), put(g, ball(0.045, 14, 10), paint('#fff7ef'), [0, 0.11, 0]), put(g, ball(0.016, 10, 8), paint('#e2102e'), [0, 0.16, 0]), straw(-0.02, 0.15));
  if (kind === 5) (put(g, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2), paint('#e2475f'), [0, 0.03, 0], [0, 0, Math.PI / 2]), put(g, new THREE.TorusGeometry(0.1, 0.012, 8, 20, Math.PI), paint('#2f9a4a'), [0, 0.03, 0], [0, 0, Math.PI]));
  return { holder, g };
}

// ---------- L'état d'un joueur : il garde ses lunettes et son bronzage en se relevant ----------
const suns = new WeakMap();
const sunOf = (walk) => suns.get(walk) ?? suns.set(walk, { pose: 0, glasses: 0, hat: 0, drink: 1, cream: 2, sun: 1, front: 0, back: 0, burn: 0, same: 0, sip: 0, left: 1, nap: 0, rub: 0, gear: {} }).get(walk);

function dressUp(walk, lying) {
  const s = sunOf(walk), rider = walk.hero.rider;
  const want = { glasses: s.glasses, hat: lying || s.hat !== 5 ? s.hat : 0, drink: lying ? s.drink : 0 };
  for (const [key, make, bone] of [['glasses', glasses, rider.neck], ['hat', hat, rider.neck], ['drink', drink, rider.arms[1].lower]]) {
    const old = s.gear[key];
    if (old && old.kind === want[key] && old.bone === bone) continue;
    (old?.made.holder ?? old?.made)?.removeFromParent?.();
    s.gear[key] = null;
    if (!want[key]) continue;
    const made = make(bone, want[key]);
    applyStyle(made.holder ?? made);
    s.gear[key] = { kind: want[key], made, bone };
  }
}
const tone = new THREE.Color(), deep = new THREE.Color('#7d4426'), red = new THREE.Color('#e4604a');
function tint(walk) {
  const s = sunOf(walk), body = walk.hero.rider, tan = (s.front + s.back) / 2, key = `${Math.round(tan * 8)}|${Math.round(s.burn * 4)}`;
  // Le personnage a changé de tête entre-temps : on repart de sa nouvelle peau.
  if (s.base === undefined || body.look.skin !== s.given) (s.base = body.look.skin), (s.given = s.base), (s.key = '0|0');
  if (key === s.key) return;
  s.key = key;
  const [a, b] = key.split('|').map(Number);
  s.given = `#${tone.set(s.base).lerp(deep, (a / 8) * 0.62).lerp(red, (b / 4) * 0.5).getHexString()}`;
  body.restyle({ skin: s.given });
  applyStyle(body.group ?? walk.hero.group);
}

export const sunning = (walk) => walk.stance?.kind === 'transat';
const change = (walk, i) => {
  const s = sunOf(walk);
  if (i === s.pose) return;
  s.pose = i;
  s.nap = 0;
  s.same = 0;
  if (walk.stance) walk.stance.turn = 0;
  sound.hiss(0.25, { freq: 500, q: 0.8, gain: 0.16, type: 'lowpass' });
};

// ---------- S'allonger ----------
export function lie(ctx, guest, seat) {
  const walk = guest.walk, s = sunOf(walk), chair = !seat.flat;
  s.guest = guest;
  walk.wear?.('walk');
  dressUp(walk, true);
  const now = numbers(s.pose, chair), from = [...now];
  let last = s.pose;
  walk.camYaw = seat.ry + 0.75;
  walk.camPitch = 0.3;
  walk.stance = {
    kind: 'transat', lens: { dist: 3.7, high: 0.62 }, flat: seat.flat, seat, turn: 1, t: 0, zzz: 0,
    drive(dt, input, w) {
      this.t += dt;
      w.pos.set(seat.x - Math.sin(seat.ry) * 0.04, 0, seat.z - Math.cos(seat.ry) * 0.04);
      w.facing = seat.ry;
      if (last !== s.pose) (from.splice(0, from.length, ...now), (last = s.pose), (this.turn = 0));
      this.turn = Math.min(1, this.turn + dt / 0.7);
      const k = smoothstep(this.turn, 0, 1), to = numbers(s.pose, chair);
      for (let i = 0; i < now.length; i++) now[i] = lerp(from[i], to[i], k);
      tanning(ctx, dt, w, s, this);
      const busy = w.sunGame;
      if (this.t > 0.5 && (this.out || (!busy && (input.jump || Math.hypot(input.mx, input.my) > 0.6)))) {
        w.stance = null;
        w.sunGame = false;
        s.nap = s.rub = s.sip = 0;
        dressUp(w, false);
        w.camYaw = seat.ry + Math.PI;
        w.pos.set(seat.x + Math.cos(seat.ry) * 1.05, 0, seat.z - Math.sin(seat.ry) * 1.05);
      }
    },
    pose(h, state, t) {
      const [rx, ry, lean, tilt, neck] = now, breath = Math.sin(t * (s.nap ? 1.1 : 1.7)) * 0.018, mid = Math.sin(this.turn * Math.PI);
      h.posture(HIP, 0, lean + breath, 0, tilt);
      const cos = Math.cos(lean), sin = Math.sin(lean), ct = Math.cos(-tilt), st = Math.sin(-tilt);
      const hand = (i, x, y, z) => {
        const dy = y - HIP, v = cos * dy - sin * z, w = sin * dy + cos * z;
        h.hand(i, x * ct + v * st, HIP + v * ct - x * st, w);
      };
      const swing = now[17], kick = now[18];
      for (let i = 0; i < 2; i++) {
        const f = 11 + i * 3, p = 5 + i * 3, beat = Math.sin(t * 2.6 + i * Math.PI);
        h.foot(i, now[f], now[f + 1] + kick * beat * 0.16, now[f + 2] + (i ? swing * Math.sin(t * 2.2) * 0.04 : 0) - kick * beat * 0.05);
        let [x, y, z] = [now[p], now[p + 1], now[p + 2]];
        if (i && s.drink && !s.nap) {
          // Le verre à la main : posé sur le ventre, puis porté à la bouche.
          const up = smoothstep(Math.sin(Math.min(1, s.sip / 2.2) * Math.PI), 0, 0.5), flat = 1 - kick;
          [x, y, z] = [lerp(x, 0.2, flat * 0.9), lerp(y, 1.12, flat * 0.9), lerp(z, 0.24, flat * 0.9)];
          [x, y, z] = [lerp(x, 0.05, up), lerp(y, 1.43, up), lerp(z, 0.24, up)];
        }
        if (s.fit > 0) [x, y, z] = [(i ? 1 : -1) * 0.1, 1.53, 0.16]; // les deux mains ajustent les lunettes
        if (s.rub > 0) [x, y, z] = [(i ? 1 : -1) * 0.07 * Math.sin(t * 7), 1.05 + Math.sin(t * 5 + i * 2) * 0.16, 0.2];
        hand(i, x, y, z);
      }
      h.neck.rotation.x += neck - (s.sip > 0 ? 0.22 * Math.sin(Math.min(1, s.sip / 2.2) * Math.PI) : 0);
      if (s.nap) h.neck.rotation.z += 0.3;
      else h.neck.rotation.y += Math.sin(t * 0.4) * 0.25;
      const glass = s.gear.drink?.made;
      if (glass) {
        // Le verre reste droit, quelle que soit la position du bras.
        glass.holder.updateWorldMatrix(true, false);
        glass.g.quaternion.copy(glass.holder.getWorldQuaternion(spin)).invert();
      }
      const m = state.move;
      m.rx = rx;
      m.ry = ry;
      m.py = HIP;
      m.dy = (chair ? 0.49 : 0.18) + 0.03 * Math.abs(Math.sin(ry)) - HIP + mid * (Math.abs(rx) < 1.4 ? 0.42 : 0.12);
    },
  };
}
const spin = new THREE.Quaternion(), tmp = new THREE.Vector3(), up = new THREE.Vector3();

// Le soleil fait son travail : devant, derrière, et gare au coup de soleil si l'on ne bouge plus.
function tanning(ctx, dt, walk, s, stance) {
  const pose = POSES[s.pose], power = (SUNS[s.sun][1] * dt) / 90, was = (s.front + s.back) / 2;
  const night = ctx.game?.show?.weather?.dusk > 0.6;
  for (const key of ['sip', 'rub', 'fit']) s[key] = Math.max(0, (s[key] ?? 0) - dt);
  if (!night) {
    const front = pose.over ? 0 : pose.roll ? 0.5 : 1;
    s.front = clamp(s.front + power * front, 0, 1);
    s.back = clamp(s.back + power * (1 - front), 0, 1);
    s.same += dt * SUNS[s.sun][1];
    const risk = s.same > 45 ? SHADE[s.cream] : 0;
    s.burn = clamp(s.burn + (risk ? (risk * dt) / 40 : -dt / 60), 0, 1);
    if (risk && !s.told) (s.told = true), ctx.open('toast', s.guest, 'Le soleil tape : tournez-vous, ou remettez de la crème.');
    if (!risk) s.told = false;
  }
  const tan = (s.front + s.back) / 2, step = Math.floor(tan * 4);
  if (step > Math.floor(was * 4)) {
    sound.star();
    ctx.open('toast', s.guest, `Bronzage : ${step * 25} % (devant ${Math.round(s.front * 100)} %, derrière ${Math.round(s.back * 100)} %).`);
  }
  if (Math.random() < dt * 4) tint(walk);
  if (s.nap) {
    s.nap += dt;
    walk.hero.rider.express('dodo', 0.6);
    if ((stance.zzz -= dt) <= 0) {
      stance.zzz = 1.3;
      tmp.set(walk.pos.x, 1.15, walk.pos.z);
      ctx.dreams?.(tmp);
      sound.hiss(0.9, { freq: 220, to: 420, q: 1.2, gain: 0.07, type: 'bandpass' });
    }
  }
}

const sip = (ctx, p) => {
  const s = sunOf(p.walk);
  if (!s.drink) (s.drink = 1 + Math.floor(Math.random() * 5)), (s.left = 1), dressUp(p.walk, true);
  s.nap = 0;
  s.sip = 2.2;
  p.walk.hero.rider.express('plaisir', 2.2);
  sound.hiss(0.8, { freq: 1300, to: 700, q: 3, gain: 0.12 });
  s.left -= 0.25;
  if (s.left <= 0) {
    s.left = 1;
    ctx.open('toast', p.guest, `Terminé ! On vous en rapporte aussitôt : ${DRINKS[s.drink]}.`);
  }
};
const wearGlasses = (ctx, p, i) => {
  const s = sunOf(p.walk);
  s.glasses = i;
  s.fit = 0.8;
  dressUp(p.walk, true);
  sound.click(1.2);
};

// ---------- Les mouettes ----------
function gull() {
  const g = new THREE.Group(), w = '#fffaf2';
  bit(g, new THREE.SphereGeometry(0.16, 16, 12).scale(0.8, 0.75, 1.5), w);
  bit(g, new THREE.SphereGeometry(0.1, 14, 10), w, 0, 0.1, 0.24);
  bit(g, new THREE.ConeGeometry(0.035, 0.13, 8).rotateX(Math.PI / 2), '#ff9a2e', 0, 0.08, 0.37);
  for (const s of [-1, 1]) bit(g, new THREE.SphereGeometry(0.018, 8, 6), '#1d1a2b', s * 0.07, 0.13, 0.29);
  g.wings = [-1, 1].map((s) => {
    const q = new THREE.Group();
    bit(q, new THREE.SphereGeometry(0.3, 12, 8).scale(1, 0.08, 0.42), '#e4e8f0', s * 0.28, 0, 0);
    bit(q, new THREE.SphereGeometry(0.1, 8, 6).scale(1.2, 0.1, 0.7), '#33294a', s * 0.54, 0, -0.02);
    q.position.set(s * 0.08, 0.05, 0);
    g.add(q);
    return q;
  });
  return g;
}

export function sunLounge(ctx) {
  const puffs = [];
  // Les petits ronds de sommeil qui montent au-dessus du dormeur.
  ctx.dreams = (at) => {
    const g = puffs.find((q) => q.t > 2.4) ?? (puffs.length < 8 ? puffs[puffs.push({ m: put(ctx.moving, letterZ(), glow('#ffffff', 0.6, 1.6), [0, -9, 0]), t: 9 }) - 1] : null);
    if (!g) return;
    Object.assign(g, { t: 0, x: at.x, y: at.y, z: at.z, s: Math.random() * 6 });
    applyStyle(g.m);
  };
  ctx.updaters.push((dt) => {
    for (const q of puffs) {
      q.t += dt;
      q.m.visible = q.t < 2.4;
      if (!q.m.visible) continue;
      q.m.position.set(q.x + Math.sin(q.t * 2 + q.s) * 0.16 + q.t * 0.12, q.y + q.t * 0.5, q.z);
      q.m.scale.setScalar(0.5 + q.t * 0.4);
      q.m.rotation.y = Math.sin(q.t + q.s) * 0.5;
    }
  });
  const begin = (run) => { run.p.walk.sunGame = true; sunOf(run.p.walk).nap = 0; };
  const end = (run) => { run.p.walk.sunGame = false; };

  const defis = [
    {
      id: 'dore', name: 'Doré à point', kind: 'monde', verb: 'Se retourner',
      rule: 'La jauge monte : retournez-vous avec A quand elle est dans le doré. Trop tôt ou trop tard, c’est raté. Trois erreurs au plus.',
      result: (run) => `Retournements réussis : ${run.score} / 10`,
      start(run) {
        begin(run);
        run.lives = 3;
        run.heat = 0;
        run.at = 0.66;
        const bar = (run.bar = document.createElement('div'));
        bar.className = 'cuisson';
        bar.innerHTML = '<i></i><b></b>';
        run.stage.append(bar);
        change(run.p.walk, 0);
      },
      action(run) {
        if (run.over || run.pause > 0) return;
        const good = run.heat >= run.at && run.heat <= run.at + 0.17;
        change(run.p.walk, sunOf(run.p.walk).pose === 3 ? Math.floor(Math.random() * 3) : 3);
        if (good) {
          run.score++;
          sound.note(6 + run.score, 0.16);
          run.p.walk.hero.rider.express('joie', 1);
        } else this.miss(run);
        this.next(run);
        if (run.score >= 10) run.end(true, 'Doré comme un croissant !');
      },
      miss(run) {
        run.lives--;
        run.flash();
        sound.boing();
        run.p.walk.hero.rider.express('peur', 1);
        if (run.lives <= 0) run.end(false, run.heat > run.at ? 'Trop cuit !' : 'Pas assez doré');
      },
      next(run) {
        run.heat = 0;
        run.pause = 0.7;
        run.at = 0.45 + Math.random() * 0.36;
      },
      update(run, dt) {
        run.pause = Math.max(0, (run.pause ?? 0) - dt);
        if (!run.pause) run.heat += dt * (0.34 + run.score * 0.045) * (0.75 + 0.5 * Math.abs(Math.sin(run.time * 1.7)));
        run.bar.style.setProperty('--a', `${run.at * 100}%`);
        run.bar.style.setProperty('--k', `${Math.min(100, run.heat * 100)}%`);
        run.status(`${run.score} / 10`, 'A : se retourner');
        if (run.heat > 1 && !run.over) (this.miss(run), this.next(run));
      },
      stop: end,
    },
    copy({
      id: 'mouettes', name: 'Gare aux mouettes', rounds: 12, window: 2.2,
      rule: 'Une mouette fond sur votre goûter : chassez-la avec la flèche du côté d’où elle arrive. Trois vols au plus.',
      moves: [{ way: 'left', label: '◀ À gauche !', x: -1, y: 0.9 }, { way: 'right', label: '▶ À droite !', x: 1, y: 0.9 }, { way: 'up', label: '▲ Au-dessus !', x: 0, y: 3 }, { way: 'down', label: '▼ À vos pieds !', x: 0, y: 0.5, z: 1 }],
      start(run) {
        begin(run);
        const s = sunOf(run.p.walk);
        if (!s.drink) (s.drink = 3), dressUp(run.p.walk, true);
        run.bird = gull();
        run.add(run.bird);
        run.bird.visible = false;
      },
      hit(run, move) {
        run.gone = { move, t: 0 };
        sunOf(run.p.walk).fit = 0.35;
        sound.tone(1500, 0.22, { type: 'sawtooth', to: 900, gain: 0.05 });
      },
      update(run, dt) {
        const w = run.p.walk, bird = run.bird, cos = Math.cos(w.camYaw), sin = Math.sin(w.camYaw); // vu de l'écran
        const place = (move, d) => {
          const side = move.x * d * 3.1, ahead = (move.z ?? 0.05) * d * 2, x = side * cos + ahead * sin, z = -side * sin + ahead * cos;
          bird.position.set(w.pos.x + x, 1 + move.y * d * 0.9, w.pos.z + z);
        };
        if (run.want) {
          bird.visible = true;
          run.full = Math.max(run.full ?? 0, run.left);
          place(run.want, clamp(run.left / run.full, 0.08, 1));
          bird.lookAt(w.pos.x, 1, w.pos.z);
        } else {
          run.full = 0;
          if (run.gone && (run.gone.t += dt * 2.2) < 1.6) {
            place(run.gone.move, 0.3 + run.gone.t);
            bird.rotation.y += dt * 9;
          } else bird.visible = false;
        }
        bird.wings.forEach((q, i) => (q.rotation.z = (i ? 1 : -1) * Math.sin(run.time * 15) * 0.7));
      },
      stop: end,
    }),
    copy({
      id: 'ballet', name: 'Le ballet du transat', rounds: 12, window: 2.6,
      rule: 'Prenez la position demandée avec la bonne flèche, de plus en plus vite. Trois erreurs au plus.',
      moves: [{ way: 'left', label: '◀ Sur le ventre', pose: 3 }, { way: 'up', label: '▲ Mains derrière la tête', pose: 1 }, { way: 'right', label: '▶ Jambes croisées', pose: 2 }, { way: 'down', label: '▼ Assis', pose: 5 }],
      start: begin,
      hit: (run, move) => change(run.p.walk, move.pose),
      stop: end,
    }),
  ];

  const settings = (p) => {
    const s = sunOf(p.walk), redo = (key) => (i) => { s[key] = i; dressUp(p.walk, true); };
    return [
      { id: 'position', title: 'Position', names: POSES.map((o) => o.name), at: s.pose, set: (i) => change(p.walk, i) },
      { id: 'lunettes', title: 'Lunettes de soleil', names: GLASSES, at: s.glasses, set: (i) => wearGlasses(ctx, p, i) },
      { id: 'chapeau', title: 'Sur la tête', names: HATS, at: s.hat, set: redo('hat') },
      { id: 'boisson', title: 'À la main', names: DRINKS, at: s.drink, set: redo('drink') },
      { id: 'creme', title: 'Crème solaire', names: CREAMS, at: s.cream, set: (i) => { s.cream = i; s.same = 0; s.rub = 2; sound.hiss(1.4, { freq: 900, q: 0.7, gain: 0.1, type: 'lowpass' }); } },
      { id: 'soleil', title: 'Soleil', names: SUNS.map((o) => o[0]), at: s.sun, set: (i) => { s.sun = i; } },
    ];
  };
  ctx.zones.unshift((p) => {
    if (p.guest.riding || !sunning(p.walk)) return null;
    const s = sunOf(p.walk);
    return {
      y: { label: `Lunettes : ${GLASSES[s.glasses]}`, run: () => wearGlasses(ctx, p, (s.glasses + 1) % GLASSES.length) },
      x: { label: 'Changer de position', run: () => { change(p.walk, (s.pose + 1) % POSES.length); ctx.open('toast', p.guest, `Position : ${POSES[s.pose].name}.`); } },
      b: { label: 'Mettre de la crème', run: () => { s.rub = 2; s.same = 0; s.nap = 0; s.burn = Math.max(0, s.burn - 0.35); if (!s.cream) s.cream = 2; sound.hiss(1.4, { freq: 900, q: 0.7, gain: 0.1, type: 'lowpass' }); ctx.open('toast', p.guest, `Crème solaire : ${CREAMS[s.cream]}.`); } },
      place: {
        id: 'bronzette', name: p.walk.stance.flat ? 'La serviette' : 'Le transat', settings: settings(p), defis,
        gestes: {
          up: { label: s.drink ? 'Boire une gorgée' : 'Commander à boire', run: () => sip(ctx, p) },
          down: { label: s.nap ? 'Se réveiller' : 'Faire la sieste', run: () => { s.nap = s.nap ? 0 : 0.01; if (!s.nap) p.walk.hero.rider.express('surprise', 1.2); } },
        },
        extras: [{ label: 'Retrouver ma peau d’avant', run: () => { Object.assign(s, { front: 0, back: 0, burn: 0, same: 0 }); tint(p.walk); } }],
      },
    };
  });
}
function letterZ() {
  const s = new THREE.Shape([[-0.1, 0.12], [0.1, 0.12], [0.1, 0.075], [-0.03, -0.075], [0.1, -0.075], [0.1, -0.12], [-0.1, -0.12], [-0.1, -0.075], [0.03, 0.075], [-0.1, 0.075]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
}
