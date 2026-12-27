// Le mini-golf de la plage : six trous à obstacles. Le manche oriente le coup, A lance la jauge de
// force, A de nouveau frappe. La balle roule, rebondit, passe sous le moulin ou dans le looping.
import { THREE, rng, applyStyle, settings as look } from '../core.js';
import { bake } from '../park/kit.js';
import { Particles } from '../effects.js';
import { onFoot, bit } from './epreuves.js';
import { FETE } from '../layout.js';
import { paint, box, cyl, ball, cone, ring, put, group, beam, spot, patch, disc, banner, board, gold, white, dark, wood, glow, COLORS } from './outils.js';
import { sound } from '../audio.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = THREE.MathUtils.clamp;
const R = 0.11, HALF_U = 5, HALF_V = 3.4, MOST = 8;
const UP = new THREE.Vector3(0, 1, 0), DIR = new THREE.Vector3();

// Les six trous, dans leur propre repère : « u » le long de la piste, « v » en travers.
const border = [[-HALF_U, -HALF_V, HALF_U, -HALF_V], [HALF_U, -HALF_V, HALF_U, HALF_V], [HALF_U, HALF_V, -HALF_U, HALF_V], [-HALF_U, HALF_V, -HALF_U, -HALF_V]];
export const HOLES = [
  { name: 'Les champignons', par: 2, tee: [-4.2, 0], cup: [3.8, 0], walls: [], bumps: [[-0.8, 0.55, 0.45], [1.2, -0.75, 0.45], [1.5, 1.7, 0.4]] },
  { name: 'Le demi-tour', par: 3, tee: [-4.2, -1.8], cup: [-3.6, 1.8], walls: [[-5, -0.14, 2.4, -0.14], [2.4, -0.14, 2.4, 0.14], [2.4, 0.14, -5, 0.14], [3.4, -3.4, 5, -1.8], [5, 1.8, 3.4, 3.4]], bumps: [] },
  { name: 'Le moulin', par: 3, tee: [-4.2, 0], cup: [3.8, 0.8], walls: [[-0.6, -3.4, -0.6, -0.42], [-0.6, -0.42, 0.6, -0.42], [0.6, -0.42, 0.6, -3.4], [-0.6, 3.4, -0.6, 0.42], [-0.6, 0.42, 0.6, 0.42], [0.6, 0.42, 0.6, 3.4]], bumps: [], mill: true },
  { name: 'Le volcan', par: 3, tee: [-4.2, 0], cup: [2.6, 0], walls: [], bumps: [[-0.6, -2, 0.35], [-0.6, 2, 0.35]], hill: { u: 2.6, v: 0, r: 2.3, h: 0.42, flat: 0.42 } },
  { name: 'Les tuyaux', par: 3, tee: [-4.2, 0], cup: [3.8, 0.5], walls: [[0, -3.4, 0, 3.4]], bumps: [], pipes: [
    { in: [-0.34, -1.7], out: [0.5, -1.7], to: [0.9, 0.42], color: '#3f7fd8' },
    { in: [-0.34, 1.7], out: [-4.4, 2.5], to: [0.8, -0.3], color: '#e2475f' },
  ] },
  { name: 'Le grand looping', par: 3, tee: [-4.2, 0], cup: [3.8, 0], walls: [[-1.6, -3.4, -0.7, -0.36], [-0.7, -0.36, 0.7, -0.36], [0.7, -0.36, 1.6, -3.4], [-1.6, 3.4, -0.7, 0.36], [-0.7, 0.36, 0.7, 0.36], [0.7, 0.36, 1.6, 3.4]], bumps: [], loop: true },
];

export function miniGolf(ctx) {
  const c = FETE.golf;
  const r = rng(1290);
  patch(ctx, c.x, c.z, c.w, c.d, paint('#c9b58c', { rough: 1 }), 0.02);
  // Deux colonnes de trois trous, en serpentin : le départ du suivant est tout près du trou précédent.
  const places = [[-5.8, 9, 1], [5.8, 9, 1], [5.8, 0, -1], [-5.8, 0, -1], [-5.8, -9, 1], [5.8, -9, 1]];
  const holes = HOLES.map((h, i) => {
    const [dx, dz, turn] = places[i];
    return { ...h, x: c.x + dx, z: c.z + dz, turn, blade: null };
  });
  const world = (h, u, v) => [h.x + u * h.turn, h.z + v * h.turn];
  const hillAt = (h, u, v) => {
    const k = h.hill;
    if (!k) return 0;
    const d = Math.hypot(u - k.u, v - k.v);
    return d >= k.r ? 0 : k.h * Math.min(1, (k.r - d) / (k.r - k.flat));
  };

  // ---------- Le décor ----------
  holes.forEach((h, i) => {
    const g = group(ctx.still, h.x, 0, h.z, h.turn > 0 ? 0 : Math.PI);
    const felt = paint('#3f9d52', { rough: 1 }), curb = paint('#a0673a', { rough: 0.8 });
    put(g, box(HALF_U * 2, 0.06, HALF_V * 2, 0.01), felt, [0, 0.04, 0]);
    for (const [u1, v1, u2, v2] of [...border, ...h.walls]) {
      const len = Math.hypot(u2 - u1, v2 - v1);
      put(g, box(len + 0.16, 0.24, 0.16, 0.04), curb, [(u1 + u2) / 2, 0.14, (v1 + v2) / 2], [0, -Math.atan2(v2 - v1, u2 - u1), 0]);
    }
    // Le tapis de départ, le godet et son fanion numéroté.
    put(g, box(0.7, 0.02, 1, 0.01), dark(), [h.tee[0], 0.08, h.tee[1]]);
    const top = hillAt(h, h.cup[0], h.cup[1]);
    put(g, cyl(0.19, 0.19, 0.02, 20), paint('#0d1a12', { rough: 1 }), [h.cup[0], top + 0.082, h.cup[1]]);
    put(g, ring(0.2, 0.022, 24), white(), [h.cup[0], top + 0.095, h.cup[1]]);
    put(g, cyl(0.022, 0.022, 1.3, 6), white(), [h.cup[0] + 0.2, top + 0.7, h.cup[1]]);
    put(g, box(0.5, 0.3, 0.02, 0.005), paint(COLORS[i % 6]), [h.cup[0] + 0.47, top + 1.2, h.cup[1]]);
    for (let k = 0; k <= i; k++) put(g, ball(0.028, 6, 5), white(), [h.cup[0] + 0.3 + (k % 3) * 0.14, top + 1.26 - Math.floor(k / 3) * 0.13, h.cup[1] + 0.022]);
    for (const [u, v, rad] of h.bumps) {
      put(g, cyl(rad * 0.45, rad * 0.6, 0.5, 12), paint('#f2ead8'), [u, 0.3, v]);
      put(g, ball(rad, 16, 10), paint('#d8453f', { rough: 0.6 }), [u, 0.55, v], null, [1, 0.55, 1]);
      for (let k = 0; k < 6; k++) put(g, ball(rad * 0.13, 6, 5), white(), [u + Math.cos(k * 1.047) * rad * 0.62, 0.72, v + Math.sin(k * 1.047) * rad * 0.62], null, [1, 0.4, 1]);
    }
    if (h.hill) {
      const k = h.hill;
      put(g, cyl(k.flat, k.r, k.h, 36, 1), paint('#8a5a3a', { rough: 1 }), [k.u, k.h / 2 + 0.06, k.v]);
      put(g, ring(k.flat + 0.06, 0.06, 28), paint('#ff7a2e', { glow: [0.5, 1.6] }), [k.u, k.h + 0.06, k.v]);
      for (let n = 0; n < 7; n++) put(g, box(0.09, 0.03, k.r - k.flat, 0.012), paint('#ff7a2e', { glow: [0.4, 1.2] }), [k.u + Math.sin(n * 0.9) * (k.r + k.flat) / 2, k.h / 2 + 0.08, k.v + Math.cos(n * 0.9) * (k.r + k.flat) / 2], [Math.atan2(k.h, k.r - k.flat), n * 0.9, 0, 'YXZ']);
    }
    if (h.mill) {
      for (const side of [-1, 1]) put(g, box(1.3, 1.5, 0.75, 0.05), paint('#f2ead8'), [0, 0.75, side * 0.85]);
      put(g, box(1.3, 1.1, 2.5, 0.05), paint('#f2ead8'), [0, 1.7, 0]);
      put(g, cone(1.5, 1, 4), paint('#c0453a'), [0, 2.75, 0], [0, Math.PI / 4, 0]);
      for (const z of [-0.85, 0.85]) put(g, box(0.05, 0.4, 0.3, 0.01), dark(), [-0.68, 1.75, z]);
      // Les ailes, du côté du départ : une pale passe devant le tunnel à chaque quart de tour.
      const [x, z] = world(h, -0.78, 0);
      const wheel = group(ctx.moving, x, 1.72, z);
      for (let n = 0; n < 4; n++) {
        const arm = group(wheel);
        arm.rotation.x = (n * Math.PI) / 2;
        put(arm, box(0.06, 1.55, 0.09, 0.02), wood(), [0, -0.78, 0]);
        put(arm, box(0.03, 0.95, 0.34, 0.01), white(), [0, -1.05, 0.16]);
      }
      put(wheel, ball(0.16, 10, 8), gold(), [-0.04 * h.turn, 0, 0]);
      h.blade = wheel;
      for (const side of [-1, 1]) {
        const [sx, sz] = world(h, 0, side * 1.1);
        ctx.solids.push({ x: sx, z: sz, hw: 0.7, hd: 0.65, tall: 2.8 });
      }
    }
    for (const p of h.pipes ?? []) {
      const tint = paint(p.color, { rough: 0.4, metal: 0.3 });
      for (const [u, v] of [p.in, p.out]) {
        put(g, ring(0.3, 0.09, 20), tint, [u, 0.36, v], [0, 0, Math.PI / 2]);
        put(g, new THREE.CircleGeometry(0.28, 20), paint('#111111', { side: THREE.DoubleSide }), [u, 0.36, v], [0, Math.PI / 2, 0]);
      }
      // Le tuyau passe par-dessus la piste.
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(p.in[0] + 0.05, 0.36, p.in[1]), new THREE.Vector3((p.in[0] + p.out[0]) / 2, 1.5, (p.in[1] + p.out[1]) / 2), new THREE.Vector3(p.out[0] - 0.05, 0.36, p.out[1])]);
      put(g, new THREE.TubeGeometry(path, 24, 0.16, 10), tint, [0, 0, 0]);
    }
    if (h.loop) {
      const red = paint('#e2475f', { rough: 0.4 });
      for (const v of [-0.3, 0.3]) put(g, ring(0.95, 0.07, 40), red, [0, 1.02, v], [Math.PI / 2, 0, 0]);
      for (let n = 0; n < 16; n++) {
        const a = (n / 16) * Math.PI * 2;
        put(g, box(0.22, 0.04, 0.62, 0.01), paint('#ffc531', { rough: 0.5 }), [Math.sin(a) * 0.95, 1.02 - Math.cos(a) * 0.95, 0], [0, 0, a]);
      }
      for (const u of [-1.05, 1.05]) for (const v of [-0.36, 0.36]) put(g, cyl(0.05, 0.05, 1.1, 8), white(), [u, 0.55, v]);
    }
    // Le panneau du trou.
    const plate = board(`${i + 1}. ${h.name}`, '#2f6b45', 2.6, 0.55);
    const [px, pz] = world(h, -3.2, -HALF_V - 0.45);
    plate.position.set(px, 0.75, pz);
    plate.rotation.y = h.turn > 0 ? Math.PI : 0;
    ctx.root.add(plate);
    const back = plate.clone();
    back.rotation.y += Math.PI;
    ctx.root.add(back);
    for (const side of [-1, 1]) put(ctx.still, cyl(0.04, 0.04, 0.6, 6), wood(), [px + side, 0.3, pz]);
  });
  // Autour : des palmiers, des rochers et le comptoir des clubs.
  for (let i = 0; i < 22; i++) {
    const x = c.x + (i % 2 ? 1 : -1) * (c.w / 2 - 0.4 - r() * 0.3), z = c.z - c.d / 2 + 1 + (i >> 1) * (c.d - 2) / 10;
    if (!(i % 2) && Math.abs(z - c.z - 4.5) < 3) continue;
    put(ctx.still, ball(0.25 + r() * 0.3, 7, 5), paint('#9c94ae', { rough: 1 }), [x, 0.15, z], [r(), r(), r()], [1, 0.7, 1]);
    put(ctx.still, ball(0.35, 8, 6), paint('#4f9a45', { rough: 1 }), [x, 0.3, z + 0.7], null, [1, 0.8, 1]);
  }
  const desk = { x: c.x - c.w / 2 + 0.55, z: c.z + 6.4 };
  put(ctx.still, box(0.6, 0.95, 2.2, 0.06), paint('#3f7fd8'), [desk.x, 0.48, desk.z]);
  put(ctx.still, box(0.8, 0.08, 2.4, 0.03), wood(), [desk.x, 1, desk.z]);
  for (let i = 0; i < 5; i++) {
    put(ctx.still, cyl(0.018, 0.018, 1, 5), paint('#d5dae4', { rough: 0.2, metal: 0.85 }), [desk.x, 1.5, desk.z - 0.8 + i * 0.4]);
    put(ctx.still, box(0.18, 0.07, 0.08, 0.02), paint(COLORS[i]), [desk.x, 2, desk.z - 0.8 + i * 0.4]);
  }
  ctx.solids.push({ x: desk.x, z: desk.z, hw: 0.42, hd: 1.25 });
  banner(ctx, c.x - c.w / 2 - 0.2, c.z + 3, 'Mini-Golf', '#2f6b45', Math.PI / 2, 5.6);
  ctx.points.golf = { x: c.x - c.w / 2 - 2.4, z: c.z + 3 };

  // ---------- La partie ----------
  const games = new Map();
  const makeKit = (color) => {
    const root = group(ctx.moving);
    const b = put(root, ball(R, 12, 10), paint(color, { rough: 0.3 }), [0, 0, 0]);
    const club = group(root);
    put(club, cyl(0.018, 0.018, 1, 6), paint('#d5dae4', { rough: 0.2, metal: 0.85 }), [0, 0, 0]);
    const head = put(root, box(0.14, 0.09, 0.2, 0.02), paint(color), [0, 0, 0]);
    const dots = Array.from({ length: 12 }, (_, i) => put(root, ball(0.05, 8, 6), glow(i < 5 ? '#7dffb0' : i < 9 ? '#ffd23f' : '#ff5c5c', 1, 2), [0, 0, 0]));
    root.visible = false;
    return { root, ball: b, club, head, dots, free: true };
  };
  const kits = [makeKit('#ffffff'), makeKit('#ffd23f')];
  const record = () => {
    try { return Number(localStorage.getItem('parc.golf')) || 0; } catch { return 0; }
  };
  const say = (guest, text) => ctx.open('toast', guest, text);

  const setTee = (game, index) => {
    const h = holes[index];
    Object.assign(game, { index, u: h.tee[0], v: h.tee[1], y: 0, du: 0, dv: 0, strokes: 0, phase: 'aim', power: 0, swing: 0, timer: 0, safe: [...h.tee] });
    autoAim(game);
    face(game, true);
  };
  // Vers où viser : le godet, ou le passage qui y mène.
  const target = (game) => {
    const h = holes[game.index];
    if (game.index === 1 && game.v < 0) return game.u < 2.6 ? [3.9, -1.9] : [3.9, 1.9];
    if (game.index === 1 && game.u > 2.4) return [1.5, 1.8];
    if (h.pipes && game.u < 0) return h.pipes[0].in;
    if ((h.mill || h.loop) && game.u < -0.7) return [-0.6, 0];
    return h.cup;
  };
  const autoAim = (game) => {
    const h = holes[game.index], [tu, tv] = target(game);
    const [x, z] = world(h, game.u, game.v), [tx, tz] = world(h, tu, tv);
    game.aim = Math.atan2(tx - x, tz - z);
  };
  const face = (game, turnCamera) => {
    const walk = game.walk, h = holes[game.index], [x, z] = world(h, game.u, game.v), side = game.aim - Math.PI / 2;
    walk.pos.set(x - Math.sin(side) * 0.55, 0, z - Math.cos(side) * 0.55);
    walk.facing = side;
    if (turnCamera) {
      walk.camYaw = game.aim + Math.PI;
      walk.camPitch = 0.36;
    }
  };
  const quit = (walk, message) => {
    const game = games.get(walk);
    if (!game) return;
    games.delete(walk);
    game.kit.free = true;
    game.kit.root.visible = false;
    if (walk.stance === game.stance) walk.stance = null;
    if (walk.indoor?.by === 'golf') walk.indoor = null;
    if (message) say(game.guest, message);
  };
  const finish = (game) => {
    const total = game.card.reduce((a, b) => a + b, 0), par = HOLES.slice(game.first).reduce((a, h) => a + h.par, 0);
    const full = game.first === 0, best = record();
    let text = `Parcours terminé : ${total} coups pour un par de ${par}.`;
    if (full && (!best || total < best)) {
      try { localStorage.setItem('parc.golf', String(total)); } catch { /* sans mémoire, tant pis */ }
      text += ' C’est votre record.';
    } else if (full) text += ` Votre record est de ${best} coups.`;
    const { guest, walk } = game;
    quit(walk);
    ctx.open('reward', guest, { n: full ? (total <= par ? 35 : 20) : 5, text });
  };
  const sink = (game) => {
    const h = holes[game.index];
    game.phase = 'done';
    game.timer = 2.2;
    game.card.push(game.strokes);
    sound.click(0.5);
    sound.note(12, 0.2);
    const total = game.card.reduce((a, b) => a + b, 0);
    if (game.strokes === 1) {
      ctx.open('reward', game.guest, { n: 15, text: `Trou en un ! Trou ${game.index + 1} réussi d’un seul coup.` });
      sound.cheer();
    } else say(game.guest, `Trou ${game.index + 1} : ${game.strokes} coups, par ${h.par}. Total : ${total}.`);
  };
  const strike = (game) => {
    const h = holes[game.index], speed = 1.4 + game.power * 7.8;
    // La direction du monde ramenée dans le repère du trou.
    game.du = Math.sin(game.aim) * speed * h.turn;
    game.dv = Math.cos(game.aim) * speed * h.turn;
    game.safe = [game.u, game.v];
    game.strokes++;
    game.phase = 'roll';
    game.timer = 0;
    sound.click(1.3);
  };

  // Un pas de roulement : la pente, le frottement, puis les rebords, les champignons et le godet.
  const hit = (game, nx, nz, depth, bounce) => {
    game.u += nx * depth;
    game.v += nz * depth;
    const into = game.du * nx + game.dv * nz;
    if (into >= 0) return;
    game.du -= (1 + bounce) * into * nx;
    game.dv -= (1 + bounce) * into * nz;
    if (-into > 0.8) sound.click(0.7);
  };
  const millShut = (h) => {
    const a = ((h.blade.rotation.x % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
    return a < 0.3 || a > Math.PI / 2 - 0.3;
  };
  const step = (game, dt) => {
    const h = holes[game.index];
    if (h.hill) {
      const k = h.hill, du = game.u - k.u, dv = game.v - k.v, d = Math.hypot(du, dv);
      if (d > k.flat && d < k.r) {
        game.du += (du / d) * 2.1 * dt;
        game.dv += (dv / d) * 2.1 * dt;
      }
    }
    const speed = Math.hypot(game.du, game.dv);
    if (speed > 0) {
      const next = Math.max(0, speed - (0.75 * speed + 0.4) * dt);
      game.du *= next / speed;
      game.dv *= next / speed;
    }
    const before = game.u;
    game.u += game.du * dt;
    game.v += game.dv * dt;
    const walls = h.mill && millShut(h) ? [...border, ...h.walls, [-0.6, -0.42, -0.6, 0.42]] : [...border, ...h.walls];
    for (const [u1, v1, u2, v2] of walls) {
      const eu = u2 - u1, ev = v2 - v1, k = clamp(((game.u - u1) * eu + (game.v - v1) * ev) / (eu * eu + ev * ev), 0, 1);
      const du = game.u - u1 - eu * k, dv = game.v - v1 - ev * k, d = Math.hypot(du, dv), min = R + 0.08;
      if (d < min && d > 1e-5) hit(game, du / d, dv / d, min - d, 0.72);
    }
    for (const [bu, bv, rad] of h.bumps) {
      const du = game.u - bu, dv = game.v - bv, d = Math.hypot(du, dv), min = R + rad * 0.62;
      if (d < min && d > 1e-5) hit(game, du / d, dv / d, min - d, 1.05);
    }
    for (const p of h.pipes ?? []) {
      if (Math.hypot(game.u - p.in[0], game.v - p.in[1]) > 0.34) continue;
      const s = Math.max(1.6, Math.hypot(game.du, game.dv) * 0.7), n = Math.hypot(...p.to);
      [game.u, game.v] = p.out;
      game.du = (p.to[0] / n) * s;
      game.dv = (p.to[1] / n) * s;
      sound.note(6, 0.12);
    }
    if (h.loop && before < -0.7 && game.u >= -0.7 && Math.abs(game.v) < 0.36) {
      if (game.du >= 3.4) {
        game.phase = 'loop';
        game.timer = 0;
        game.entry = game.du;
        sound.note(10, 0.2);
      } else {
        game.du = -Math.max(0.8, game.du * 0.6);
        say(game.guest, 'Pas assez d’élan pour le looping.');
      }
    }
    const [cu, cv] = h.cup, d = Math.hypot(game.u - cu, game.v - cv), now = Math.hypot(game.du, game.dv);
    if (d < 0.2) {
      if (now < 3.6) return sink(game);
      // Trop vite : la balle saute le godet en déviant.
      game.du += (game.v - cv) * 1.5;
      game.dv -= (game.u - cu) * 1.5;
    } else if (d < 0.45 && now < 1.6) {
      // Le bord du godet l'aspire un peu.
      game.du += ((cu - game.u) / d) * 2.6 * dt;
      game.dv += ((cv - game.v) / d) * 2.6 * dt;
    }
    game.y = hillAt(h, game.u, game.v);
  };

  const start = (walk, guest, index) => {
    if (games.has(walk)) return;
    const kit = kits.find((k) => k.free);
    if (!kit) return say(guest, 'Deux parties sont déjà en cours.');
    kit.free = false;
    kit.root.visible = true;
    const game = { walk, guest, kit, card: [], first: index, was: true };
    const stance = {
      kind: 'golf',
      swing: 0,
      ready: false,
      drive: (dt, input, w) => {
        const press = (input.jump && !game.was) || game.tap;
        game.was = input.jump;
        game.tap = false;
        if (game.phase === 'aim' || game.phase === 'power') {
          if (game.phase === 'aim' && Math.abs(input.mx) > 0.15) {
            const turn = -input.mx * Math.abs(input.mx) * 1.5 * dt;
            game.aim = wrap(game.aim + turn);
            w.camYaw = wrap(w.camYaw + turn);
          }
          if (game.phase === 'aim' && press) {
            game.phase = 'power';
            game.timer = 0;
          } else if (game.phase === 'power') {
            game.timer += dt;
            game.power = 0.5 - 0.5 * Math.cos(game.timer * 3.4);
            if (press) strike(game);
          }
          face(game, false);
        }
        stance.ready = game.phase === 'power';
      },
    };
    game.stance = stance;
    games.set(walk, game);
    walk.stance = stance;
    // La caméra regarde d'en haut : ni arbre ni panneau entre elle et la balle.
    walk.indoor = { dist: 4.8, pitch: 0.92, by: 'golf' };
    setTee(game, index);
    say(guest, 'Manche : viser. A : lancer la jauge, puis A de nouveau pour frapper.');
  };
  spot(ctx, desk.x - 1.3, desk.z, 'Jouer au mini-golf', 'Jouer', (guest) => start(guest.walk, guest, 0), 1.6);
  holes.forEach((h, i) => {
    const [x, z] = world(h, h.tee[0], h.tee[1]);
    if (i) spot(ctx, x, z, `Jouer à partir du trou ${i + 1}`, 'Jouer', (guest) => start(guest.walk, guest, i), 0.7);
  });
  // ---------- La balle, sa traînée, le décor et la nuit ----------
  const BALLS = [{ name: 'blanche', color: '#ffffff' }, { name: 'rouge', color: '#ff4a5a' }, { name: 'bleue', color: '#3f9fff' }, { name: 'verte', color: '#4ae07a' }];
  let tint = 0, trail = 0, theme = 0, night = 0;
  const sparks = new Particles(ctx.moving, { capacity: 160, size: 0.14, additive: true, gravity: 0, drag: 2 });
  const paintBall = (i) => {
    tint = i;
    kits.forEach((kit, k) => {
      for (const mesh of [kit.ball, kit.head]) {
        mesh.userData.pair = paint(i ? BALLS[i].color : k ? '#ffd23f' : '#ffffff', { rough: 0.3 });
        mesh.material = mesh.userData.pair[look.style];
      }
    });
  };
  // Entre les pistes : un couloir au milieu et deux allées, où loger le décor.
  const GAPS = [[0, -9], [0, 0], [0, 9], [-9, 4.5], [-3, 4.5], [3, -4.5], [9, -4.5], [-9, -4.5], [9, 4.5], [0, 4.5], [0, -4.5]];
  const sceneries = [null, null, null, null];
  const scenery = (i) => {
    const g = group(ctx.root);
    GAPS.forEach(([dx, dz], k) => {
      const at = group(g, c.x + dx, 0, c.z + dz);
      if (i === 1) {
        if (k % 3 === 0) {
          put(at, cyl(0.07, 0.09, 3.2, 8), wood(), [0, 1.6, 0]);
          put(at, box(0.05, 0.75, 1.1, 0.01), dark(), [0, 2.75, 0.55]);
          put(at, ball(0.14, 8, 6), white(), [0.05, 2.8, 0.55]);
        } else if (k % 3 === 1) {
          for (const [ox, oz] of [[-0.2, 0.1], [0.28, -0.15]]) {
            put(at, cyl(0.3, 0.27, 0.7, 12), wood(), [ox, 0.36, oz]);
            put(at, ring(0.3, 0.03, 16), dark(), [ox, 0.55, oz]);
          }
        } else {
          put(at, box(0.8, 0.45, 0.5, 0.06), wood(), [0, 0.23, 0]);
          put(at, box(0.82, 0.16, 0.52, 0.07), gold(), [0, 0.52, 0]);
          for (let n = 0; n < 8; n++) put(at, cyl(0.09, 0.09, 0.03, 10), gold(), [Math.cos(n) * 0.5, 0.04, Math.sin(n * 2) * 0.45]);
        }
      } else if (i === 2) {
        if (k % 2) {
          put(at, ball(0.42 + (k % 3) * 0.12, 16, 12), glow(['#e8a23a', '#6fc7ff', '#e2475f', '#b28bff'][k % 4], 0.5, 1.2), [0, 1.9 + (k % 3) * 0.4, 0]);
          put(at, ring(0.8 + (k % 3) * 0.15, 0.04, 30), glow('#ffe9b0', 0.6, 1.4), [0, 1.9 + (k % 3) * 0.4, 0], [0.4, 0.3, 0]);
          put(at, cyl(0.02, 0.02, 1.8, 6), dark(), [0, 0.9, 0]);
        } else {
          put(at, cyl(0.3, 0.3, 1.1, 14), white(), [0, 0.95, 0]);
          put(at, cone(0.3, 0.55, 14), paint('#e2475f'), [0, 1.77, 0]);
          put(at, ball(0.13, 10, 8), glow('#8fe0ff', 1, 2), [0, 1.15, 0.29]);
          for (let n = 0; n < 3; n++) put(at, box(0.07, 0.55, 0.34, 0.02), paint('#e2475f'), [Math.cos(n * 2.09) * 0.34, 0.35, Math.sin(n * 2.09) * 0.34], [0, -n * 2.09, 0]);
        }
      } else {
        if (k % 2) {
          put(at, cyl(0.06, 0.06, 1.9, 8), white(), [0, 0.95, 0]);
          for (let n = 0; n < 4; n++) put(at, ring(0.52 - n * 0.14, 0.07, 28).rotateX(Math.PI / 2), paint(n % 2 ? '#ffffff' : ['#e2475f', '#ff8fd0', '#8b4fc4'][k % 3]), [0, 2.1, 0]);
        } else {
          for (let n = 0; n < 9; n++) put(at, cyl(0.11, 0.11, 0.2, 10), paint(n % 2 ? '#ffffff' : '#e2475f'), [0, 0.1 + n * 0.19, 0]);
          for (let n = 1; n < 6; n++) put(at, ball(0.11, 8, 6), paint(n % 2 ? '#ffffff' : '#e2475f'), [0, 1.75 + Math.sin(n * 0.52) * 0.36, (1 - Math.cos(n * 0.52)) * 0.36]);
          for (let n = 0; n < 5; n++) put(at, ball(0.16, 8, 6), paint(['#ffd23a', '#2fbf6a', '#3f7fd8'][n % 3]), [Math.cos(n * 1.3) * 0.42, 0.13, Math.sin(n * 1.3) * 0.42], null, [1, 0.8, 1]);
        }
      }
    });
    bake(g);
    applyStyle(g);
    return g;
  };
  const setTheme = (i) => {
    theme = i;
    if (i && !sceneries[i]) sceneries[i] = scenery(i);
    sceneries.forEach((g, k) => g && (g.visible = k === i));
  };
  // La nuit, les bordures et les godets s'allument.
  let lamps = null;
  const setNight = (i) => {
    night = i;
    if (i && !lamps) {
      lamps = group(ctx.root);
      holes.forEach((h, n) => {
        const g = group(lamps, h.x, 0, h.z, h.turn > 0 ? 0 : Math.PI);
        const line = glow(['#4affd2', '#ff6ad5', '#ffd23a', '#6fb4ff', '#8dff6a', '#ff9a3a'][n], 1.4, 2.6);
        for (const [u1, v1, u2, v2] of border) put(g, box(Math.hypot(u2 - u1, v2 - v1), 0.04, 0.06, 0.01), line, [(u1 + u2) / 2, 0.28, (v1 + v2) / 2], [0, -Math.atan2(v2 - v1, u2 - u1), 0]);
        const top = hillAt(h, h.cup[0], h.cup[1]);
        put(g, ring(0.26, 0.035, 24), line, [h.cup[0], top + 0.1, h.cup[1]]);
        put(g, ball(0.09, 8, 6), line, [h.cup[0] + 0.2, top + 1.42, h.cup[1]]);
      });
      bake(lamps);
      applyStyle(lamps);
    }
    if (lamps) lamps.visible = Boolean(i);
  };
  const near = (at) => Math.abs(at.x - c.x) < c.w / 2 + 3.5 && Math.abs(at.z - c.z) < c.d / 2 + 1.5;
  ctx.dark.push((guest) => (night && guest && !guest.riding && near(guest.walk.pos) ? 0.7 : 0));

  // ---------- Lire la piste ----------
  const overview = (walk) => {
    const high = walk.indoor?.dist > 6;
    walk.indoor = high ? { dist: 4.8, pitch: 0.92, by: 'golf' } : { dist: 11.5, pitch: 1.28, by: 'golf' };
    sound.click(1);
  };
  const read = (game) => {
    if (game.phase !== 'aim') return;
    autoAim(game);
    face(game, true);
    const h = holes[game.index], far = Math.hypot(h.cup[0] - game.u, h.cup[1] - game.v);
    const advice = h.hill ? 'Le godet est en haut : frappez fort.' : h.mill ? 'Frappez quand les ailes libèrent le tunnel.' : h.loop ? 'Il faut de l’élan pour le looping.' : h.pipes ? 'Visez un tuyau.' : 'Piste plate : dosez la force.';
    say(game.guest, `Godet à ${far.toFixed(1).replace('.', ',')} m. ${advice}`);
  };

  // ---------- Les défis du club ----------
  const tee = (run, index) => {
    const walk = run.p.walk;
    quit(walk);
    walk.stance = null;
    start(walk, run.p.guest, index);
    run.game = games.get(walk);
    if (!run.game) run.end(false, 'Les deux parties sont prises');
    return run.game;
  };
  const tap = (run) => { if (run.game) run.game.tap = true; };
  const leave = (run) => quit(run.p.walk);
  const COINS = [[[-1.8, 0], [0.4, 0.15], [2.5, -0.15]], [[-0.6, -1.8], [3.9, -0.6], [0, 1.8]], [[-2.2, 0], [0, 0], [2.3, 0.4]]];
  const defis = [
    {
      id: 'duel', name: 'Le duel des trois trous', kind: 'monde', verb: 'Frapper', low: true,
      rule: 'Trois trous contre Sacha. Faites au plus autant de coups que Sacha pour gagner.',
      result: (run) => `Vous ${run.score} coups, Sacha ${run.rival}`,
      start(run) {
        run.scores = HOLES.slice(0, 3).map((h) => h.par + Math.floor(Math.random() * 2));
        run.rival = run.scores.reduce((a, b) => a + b, 0);
        tee(run, 0);
      },
      action: tap,
      update(run) {
        const game = run.game;
        if (!game || games.get(run.p.walk) !== game) return run.end(false, 'Partie abandonnée');
        const mine = game.card.reduce((a, b) => a + b, 0) + (game.phase === 'done' ? 0 : game.strokes);
        run.status(`Trou ${Math.min(3, game.card.length + (game.phase === 'done' ? 0 : 1))} / 3`, `Vous ${mine} · Sacha ${run.scores.slice(0, game.card.length).reduce((a, b) => a + b, 0)}`);
        if (game.card.length >= 3) {
          run.score = game.card.reduce((a, b) => a + b, 0);
          run.end(run.score <= run.rival, run.score <= run.rival ? 'Vous battez Sacha !' : 'Sacha l’emporte');
        }
      },
      stop: leave,
    },
    {
      id: 'pieces', name: 'La chasse aux pièces', kind: 'monde', verb: 'Frapper',
      rule: 'Faites rouler la balle sur les pièces d’or, pendant trois trous. Cinq pièces au moins pour gagner.',
      result: (run) => `Pièces : ${run.score} / 9`,
      start(run) {
        COINS.forEach((list, i) => {
          for (const [u, v] of list) {
            const [x, z] = world(holes[i], u, v);
            const coin = new THREE.Group();
            bit(coin, new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18).rotateX(Math.PI / 2), '#ffd23f', 0, 0, 0, 0.9);
            coin.position.set(x, 0.33 + hillAt(holes[i], u, v), z);
            run.add(coin, { coin: true });
          }
        });
        tee(run, 0);
      },
      action: tap,
      update(run, dt) {
        const game = run.game;
        if (!game || games.get(run.p.walk) !== game) return run.end(false, 'Partie abandonnée');
        const at = game.kit.ball.position;
        for (const t of [...run.things]) {
          if (!t.coin) continue;
          t.mesh.rotation.y += dt * 3;
          if (game.phase === 'roll' && Math.hypot(t.mesh.position.x - at.x, t.mesh.position.z - at.z) < 0.42) {
            run.drop(t);
            run.score++;
            sound.note(8 + run.score, 0.14);
          }
        }
        run.status(`${run.score} / 9 pièces`, `Trou ${Math.min(3, game.card.length + (game.phase === 'done' ? 0 : 1))} / 3`);
        if (game.card.length >= 3 || run.score >= 9) run.end(run.score >= 5, run.score >= 5 ? 'Belle récolte !' : 'Peu de pièces cette fois');
      },
      stop: leave,
    },
    {
      id: 'un', name: 'Le trou en un coup', kind: 'monde', verb: 'Frapper', low: true,
      rule: 'Cinq balles, un seul coup chacune, sur la piste des champignons. Une seule doit tomber.',
      result: (run) => `Réussi à la balle ${run.score}`,
      start(run) {
        run.tries = 1;
        tee(run, 0);
      },
      action: tap,
      update(run) {
        const game = run.game;
        if (!game || games.get(run.p.walk) !== game) return run.end(false, 'Partie abandonnée');
        run.status(`Balle ${run.tries} / 5`, 'Un seul coup');
        if (game.phase === 'done' && game.card[game.card.length - 1] === 1) {
          run.score = run.tries;
          return run.end(true, 'Trou en un !');
        }
        // La balle s'est arrêtée à côté : on en pose une autre au départ.
        if (game.strokes >= 1 && (game.phase === 'aim' || game.phase === 'done')) {
          if (run.tries >= 5) return run.end(false, 'Cinq balles, pas de trou en un');
          run.tries++;
          game.card.length = 0;
          setTee(game, 0);
          face(game, true);
        }
      },
      stop: leave,
    },
  ];
  const settings = () => [
    { id: 'balle', title: 'Balle', names: BALLS.map((b) => b.name), at: tint, set: (i) => paintBall(i) },
    { id: 'trainee', title: 'Traînée', names: ['sans', 'étincelles'], at: trail, set: (i) => { trail = i; } },
    { id: 'decor', title: 'Obstacles', names: ['aucun', 'pirates', 'espace', 'bonbons'], at: theme, set: (i) => setTheme(i) },
    { id: 'nuit', title: 'Heure', names: ['jour', 'nuit'], at: night, set: (i) => setNight(i) },
  ];
  ctx.zones.push((p) => {
    const game = games.get(p.walk);
    if (!game && (!onFoot(p) || p.walk.stance || !near(p.walk.pos))) return null;
    const place = { id: 'golf', name: 'Le mini-golf', settings: settings(), defis };
    if (!game) return { place };
    return {
      place,
      up: { label: 'Vue d’ensemble', run: () => overview(p.walk) },
      down: { label: 'Lire la pente', run: () => read(game) },
      y: { label: 'Quitter', run: () => quit(p.walk, 'Vous posez le club.') },
    };
  });

  const grip = new THREE.Vector3(), tip = new THREE.Vector3();
  ctx.updaters.push((dt, time) => {
    for (const h of holes) if (h.blade) h.blade.rotation.x = time * 1.05;
    sparks.update(dt);
    if (trail) {
      for (const game of games.values()) {
        if (game.phase === 'roll' || game.phase === 'loop') sparks.emit(game.kit.ball.position, new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.2, (Math.random() - 0.5) * 0.3), BALLS[tint || 0].color, 0.6);
      }
    }
    for (const [walk, game] of games) {
      if (walk.stance !== game.stance) {
        quit(walk);
        continue;
      }
      const h = holes[game.index], kit = game.kit;
      let { y } = game;
      if (game.phase === 'roll') {
        const n = Math.ceil(dt / (1 / 240));
        for (let i = 0; i < n && game.phase === 'roll'; i++) step(game, dt / n);
        y = game.y;
        game.timer += dt;
        const slow = Math.hypot(game.du, game.dv) < 0.07;
        // Sur les flancs du volcan, la balle ne s'arrête pas : elle redescend.
        const slope = h.hill && (() => { const d = Math.hypot(game.u - h.hill.u, game.v - h.hill.v); return d > h.hill.flat && d < h.hill.r; })();
        if (game.phase === 'roll' && ((slow && !slope) || game.timer > 12)) {
          if (game.strokes >= MOST) {
            game.card.push(MOST);
            game.phase = 'done';
            game.timer = 1.6;
            say(game.guest, `Huit coups : on ramasse la balle et l’on passe à la suite.`);
          } else {
            game.phase = 'aim';
            autoAim(game);
            face(game, true);
          }
        }
      } else if (game.phase === 'loop') {
        game.timer += dt;
        const k = Math.min(1, game.timer / 0.85), a = k * Math.PI * 2;
        game.u = -0.7 + k * 1.4 + Math.sin(a) * 0.75;
        game.v = 0;
        y = (1 - Math.cos(a)) * 0.88;
        if (k === 1) {
          game.u = 0.75;
          game.du = game.entry * 0.68;
          game.dv = 0;
          game.y = 0;
          game.phase = 'roll';
          game.timer = 0;
        }
      } else if (game.phase === 'done') {
        game.timer -= dt;
        if (game.timer <= 0) {
          if (game.index + 1 >= holes.length) {
            finish(game);
            continue;
          }
          setTee(game, game.index + 1);
          say(game.guest, `Trou ${game.index + 1} : ${holes[game.index].name}. Par ${holes[game.index].par}.`);
        }
      }
      // Le club, la jauge et la balle.
      const [x, z] = world(h, game.u, game.v);
      kit.ball.visible = game.phase !== 'done';
      kit.ball.position.set(x, 0.07 + R + y, z);
      const want = game.phase === 'power' ? -game.power : game.phase === 'aim' ? 0 : game.phase === 'roll' && game.timer < 0.5 ? game.power : 0;
      game.swing += (want - game.swing) * Math.min(1, dt * (game.phase === 'roll' ? 22 : 9));
      game.stance.swing = game.swing;
      const addressing = game.phase === 'aim' || game.phase === 'power' || (game.phase === 'roll' && game.timer < 0.6);
      kit.club.visible = kit.head.visible = addressing;
      if (addressing) {
        const s = game.swing, side = walk.facing, fx = Math.sin(side), fz = Math.cos(side), ax = Math.cos(side), az = -Math.sin(side);
        grip.set(walk.pos.x + ax * s * 0.4 + fx * 0.3, 0.86 + Math.abs(s) * 0.42, walk.pos.z + az * s * 0.4 + fz * 0.3);
        const a = s * 2.1;
        tip.set(grip.x + ax * Math.sin(a) * 0.82 + fx * 0.22 * Math.cos(a), grip.y - Math.cos(a) * 0.78, grip.z + az * Math.sin(a) * 0.82 + fz * 0.22 * Math.cos(a));
        kit.club.position.copy(grip).add(tip).multiplyScalar(0.5);
        kit.club.scale.y = grip.distanceTo(tip);
        kit.club.quaternion.setFromUnitVectors(UP, DIR.copy(tip).sub(grip).normalize());
        kit.head.position.copy(tip);
        kit.head.rotation.y = side;
      }
      const showAim = game.phase === 'aim' || game.phase === 'power';
      const lit = game.phase === 'power' ? Math.ceil(game.power * 12) : 6;
      kit.dots.forEach((dot, i) => {
        dot.visible = showAim && i < lit;
        const d = 0.3 + i * 0.22;
        dot.position.set(x + Math.sin(game.aim) * d, 0.14 + y, z + Math.cos(game.aim) * d);
      });
    }
  });
}
