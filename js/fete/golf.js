// Le mini-golf de la plage : quatre parcours de six trous, trois difficultés. Le manche oriente le
// coup, A lance la jauge de force, A de nouveau frappe. La balle roule, rebondit, évite les pièges.
import { THREE, rng, applyStyle, settings as look } from '../core.js';
import { bake } from '../park/kit.js';
import { Particles } from '../effects.js';
import { onFoot, bit } from './epreuves.js';
import { FETE } from '../layout.js';
import { paint, box, cyl, ball, cone, ring, put, group, spot, patch, banner, gold, white, dark, wood, glow, COLORS } from './outils.js';
import { swapSolids } from './dedales.js';
import { sound } from '../audio.js';
import { R, MOST, LEVELS, EASIEST, KINDS, CLUBS, COURSES, holesFor, hillAt, moverAt, millTurn, roll, resting, inSand, aimAt } from './golf-parcours.js';
import { buildCourse, lampsFor } from './golf-decor.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const UP = new THREE.Vector3(0, 1, 0), DIR = new THREE.Vector3();

export function miniGolf(ctx) {
  const c = FETE.golf;
  const r = rng(1290);
  patch(ctx, c.x, c.z, c.w, c.d, paint('#c9b58c', { rough: 1 }), 0.02);
  // Deux colonnes de trois trous, en serpentin : le départ du suivant est tout près du trou précédent.
  const places = [[-5.8, 9, 1], [5.8, 9, 1], [5.8, 0, -1], [-5.8, 0, -1], [-5.8, -9, 1], [5.8, -9, 1]];
  let course = 0, level = 1, night = 0, holes = null, shown = null, solids = [];
  const made = new Map();
  const world = (h, u, v) => [h.x + u * h.turn, h.z + v * h.turn];
  // Montre le parcours et la difficulté choisis ; on le construit la première fois.
  const show = (walk) => {
    const key = `${course}-${level}`;
    let built = made.get(key);
    if (!built) {
      const list = holesFor(course, level).map((h, i) => {
        const [dx, dz, turn] = places[i];
        return { ...h, x: c.x + dx, z: c.z + dz, turn, hole: LEVELS[level].cup };
      });
      built = { ...buildCourse(ctx, list, course), list };
      made.set(key, built);
    }
    if (shown && shown !== built) {
      shown.still.visible = shown.live.visible = false;
      if (shown.lamps) shown.lamps.visible = false;
    }
    shown = built;
    holes = built.list;
    built.still.visible = built.live.visible = true;
    if (night > 1 && !built.lamps) built.lamps = lampsFor(ctx, holes);
    if (built.lamps) built.lamps.visible = night > 1;
    if (walk) swapSolids(walk, solids, built.solids);
    else ctx.solids.push(...built.solids);
    solids = built.solids;
  };
  show(null);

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
  let length = 0, departure = 0, kind = 0, club = 1;
  const COUNTS = [6, 3, 1, 9, 12];
  const orderFrom = (first, count) => Array.from({ length: count }, (_, k) => (first + k) % 6);
  const makeKit = (color) => {
    const root = group(ctx.moving);
    const b = put(root, ball(R, 12, 10), paint(color, { rough: 0.3 }), [0, 0, 0]);
    // La balle rebondissante porte une bande blanche.
    const band = group(b);
    put(band, ring(R * 1.01, R * 0.2, 16), white(), [0, 0, 0]);
    band.visible = false;
    const shaft = group(root);
    put(shaft, cyl(0.018, 0.018, 1, 6), paint('#d5dae4', { rough: 0.2, metal: 0.85 }), [0, 0, 0]);
    const head = put(root, box(0.14, 0.09, 0.2, 0.02), paint(color), [0, 0, 0]);
    const dots = Array.from({ length: 12 }, (_, i) => put(root, ball(0.05, 8, 6), glow(i < 5 ? '#7dffb0' : i < 9 ? '#ffd23f' : '#ff5c5c', 1, 2), [0, 0, 0]));
    root.visible = false;
    return { root, ball: b, band, club: shaft, head, dots, free: true };
  };
  const kits = [makeKit('#ffffff'), makeKit('#ffd23f')];
  // Un record par parcours et par difficulté.
  const recordKey = () => (course === 0 && level === 1 ? 'parc.golf' : `parc.golf.${course}.${level}`);
  const record = () => {
    try { return Number(localStorage.getItem(recordKey())) || 0; } catch { return 0; }
  };
  const say = (guest, text) => ctx.open('toast', guest, text);

  const setTee = (game, index) => {
    const h = holes[index];
    Object.assign(game, { index, u: h.tee[0], v: h.tee[1], y: 0, du: 0, dv: 0, strokes: 0, phase: 'aim', power: 0, swing: 0, timer: 0, safe: [...h.tee] });
    autoAim(game);
    face(game, true);
  };
  const autoAim = (game) => {
    const h = holes[game.index], [tu, tv] = aimAt(h, game);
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
    const total = game.card.reduce((a, b) => a + b, 0), par = game.pars.reduce((a, b) => a + b, 0);
    const full = game.card.length === 6 && !game.mixed, best = record();
    let text = `Parcours terminé : ${total} coups pour un par de ${par}.`;
    if (full && (!best || total < best)) {
      try { localStorage.setItem(recordKey(), String(total)); } catch { /* sans mémoire, tant pis */ }
      text += ' C’est votre record.';
    } else if (full) text += ` Votre record est de ${best} coups.`;
    const { guest, walk } = game;
    quit(walk);
    const prize = full ? (total <= par ? 35 : 20) + (level === 4 ? 15 : level === 2 ? 10 : 0) : total <= par ? 10 : 5;
    ctx.open('reward', guest, { n: prize, text });
  };
  const done = (game, strokes) => {
    game.card.push(strokes);
    game.pars.push(holes[game.index].par);
    game.phase = 'done';
  };
  const sink = (game) => {
    const h = holes[game.index];
    done(game, game.strokes);
    game.timer = 2.2;
    sound.click(0.5);
    sound.note(12, 0.2);
    const total = game.card.reduce((a, b) => a + b, 0);
    if (game.strokes === 1) {
      ctx.open('reward', game.guest, { n: 15, text: `Trou en un ! Trou ${game.index + 1} réussi d’un seul coup.` });
      sound.cheer();
    } else say(game.guest, `Trou ${game.index + 1} : ${game.strokes} coups, par ${h.par}. Total : ${total}.`);
  };
  const strike = (game) => {
    const h = holes[game.index], C = CLUBS[club];
    // Du sable, la balle part moins vite.
    const speed = (C.base + game.power * C.reach) * (inSand(h, game) ? 0.75 : 1);
    // La direction du monde ramenée dans le repère du trou.
    game.du = Math.sin(game.aim) * speed * h.turn;
    game.dv = Math.cos(game.aim) * speed * h.turn;
    game.safe = [game.u, game.v];
    game.strokes++;
    game.phase = 'roll';
    game.timer = 0;
    sound.click(1.3);
  };
  const full8 = (game) => {
    done(game, MOST);
    game.timer = 1.6;
    say(game.guest, `Huit coups : on ramasse la balle et l’on passe à la suite.`);
  };
  // La balle est à l'eau, ou dans un trou noir : elle revient d'où elle est partie.
  const splash = new THREE.Vector3(), fly = new THREE.Vector3();
  const lost = (game, how) => {
    const h = holes[game.index], [x, z] = world(h, game.u, game.v), penalty = LEVELS[level].penalty;
    const color = how === 'noir' ? '#b06aff' : course === 3 ? '#8a5a3a' : '#bfe9ff';
    for (let i = 0; i < 22; i++) ctx.effects?.spray.emit(splash.set(x, 0.2, z), fly.set((Math.random() - 0.5) * 2, 0.8 + Math.random() * 2, (Math.random() - 0.5) * 2), color, 0.16);
    sound.hiss(0.35, { freq: how === 'noir' ? 400 : 1400, gain: 0.22 });
    game.strokes += penalty;
    [game.u, game.v] = game.safe;
    game.du = game.dv = 0;
    game.y = hillAt(h, game.u, game.v);
    if (game.strokes >= MOST) return full8(game);
    const what = how === 'noir' ? 'Avalée par le trou noir !' : course === 3 ? 'Plouf, dans le chocolat !' : 'Plouf, à l’eau !';
    say(game.guest, `${what} ${penalty ? 'Un coup de pénalité.' : 'La balle revient.'}`);
    game.phase = 'aim';
    autoAim(game);
    face(game, true);
  };

  const start = (walk, guest, first, count = COUNTS[length]) => {
    if (games.has(walk)) return;
    const kit = kits.find((k) => k.free);
    if (!kit) return say(guest, 'Deux parties sont déjà en cours.');
    kit.free = false;
    kit.root.visible = true;
    const game = { walk, guest, kit, card: [], pars: [], order: orderFrom(first, count), mixed: false, was: true };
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
            const turn = -input.mx * Math.abs(input.mx) * CLUBS[club].turn * dt;
            game.aim = wrap(game.aim + turn);
            w.camYaw = wrap(w.camYaw + turn);
          }
          if (game.phase === 'aim' && press) {
            game.phase = 'power';
            game.timer = 0;
          } else if (game.phase === 'power') {
            game.timer += dt;
            game.power = 0.5 - 0.5 * Math.cos(game.timer * CLUBS[club].beat);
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
    setTee(game, first);
    say(guest, 'Manche : viser. A : lancer la jauge, puis A de nouveau pour frapper.');
  };
  spot(ctx, desk.x - 1.3, desk.z, 'Jouer au mini-golf', 'Jouer', (guest) => start(guest.walk, guest, departure), 1.6);
  holes.forEach((h, i) => {
    const [x, z] = world(h, h.tee[0], h.tee[1]);
    if (i) spot(ctx, x, z, `Jouer à partir du trou ${i + 1}`, 'Jouer', (guest) => start(guest.walk, guest, i), 0.7);
  });
  // ---------- La balle, sa traînée, le décor et la nuit ----------
  const BALLS = [
    { name: 'blanche', color: '#ffffff' }, { name: 'rouge', color: '#ff4a5a' }, { name: 'bleue', color: '#3f9fff' }, { name: 'verte', color: '#4ae07a' },
    { name: 'jaune', color: '#ffe04a' }, { name: 'rose', color: '#ff8fd0' }, { name: 'violette', color: '#a66cff' }, { name: 'orange', color: '#ff9a3a' },
    { name: 'dorée', color: '#d9a81e' }, { name: 'multicolore', color: null },
  ];
  let tint = 0, trail = 0, theme = 0;
  const sparks = new Particles(ctx.moving, { capacity: 160, size: 0.14, additive: true, gravity: 0, drag: 2 });
  const tintNow = (k, time = 0) => BALLS[tint].color ?? COLORS[Math.floor(time * 4 + k) % 6];
  // La couleur de la balle et du club ; la balle lourde brille comme du métal.
  const dress = (time) => kits.forEach((kit, k) => {
    const color = tint ? tintNow(k, time) : k ? '#ffd23f' : '#ffffff';
    const finish = kind === 1 || BALLS[tint].name === 'dorée' ? { rough: 0.18, metal: 0.85 } : { rough: 0.3 };
    for (const mesh of [kit.ball, kit.head]) {
      mesh.userData.pair = paint(color, finish);
      mesh.material = mesh.userData.pair[look.style];
    }
    kit.band.visible = kind === 2;
    kit.head.scale.setScalar([0.75, 1, 1.4, 0.55, 1.9][club]);
  });
  // Entre les pistes : un couloir au milieu et deux allées, où loger le décor.
  const GAPS = [[0, -9], [0, 0], [0, 9], [-9, 4.5], [-3, 4.5], [3, -4.5], [9, -4.5], [-9, -4.5], [9, 4.5], [0, 4.5], [0, -4.5]];
  const sceneries = [null, null, null, null, null];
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
      } else if (i === 4) {
        // La jungle : des palmiers, des totems et des fougères.
        if (k % 3 === 0) {
          for (let n = 0; n < 7; n++) put(at, cyl(0.13 - n * 0.01, 0.15 - n * 0.01, 0.4, 8), paint(n % 2 ? '#7a5230' : '#8a6238', { rough: 1 }), [n * 0.05, 0.2 + n * 0.38, 0]);
          for (let n = 0; n < 7; n++) {
            const a = (n / 7) * Math.PI * 2;
            put(at, box(1.5, 0.05, 0.4, 0.02), paint(n % 2 ? '#2f8a45' : '#4aa84e', { rough: 1 }), [0.32 + Math.cos(a) * 0.65, 2.75, Math.sin(a) * 0.65], [0, -a, -0.32]);
          }
        } else if (k % 3 === 1) {
          for (let n = 0; n < 3; n++) {
            put(at, box(0.56 - n * 0.06, 0.5, 0.46, 0.07), paint(['#8a8f6a', '#9aa07a', '#7a7f5c'][n], { rough: 1 }), [0, 0.26 + n * 0.5, 0]);
            for (const e of [-0.12, 0.12]) put(at, ball(0.055, 8, 6), glow('#ffd23a', 0.8, 1.8), [e, 0.34 + n * 0.5, 0.24]);
            put(at, box(0.24, 0.05, 0.04, 0.012), dark(), [0, 0.15 + n * 0.5, 0.24]);
          }
        } else {
          for (let n = 0; n < 12; n++) {
            const a = n * 2.4;
            put(at, cone(0.12, 0.9, 5), paint(n % 2 ? '#3f9a45' : '#57b450', { rough: 1 }), [Math.cos(a) * 0.3, 0.34, Math.sin(a) * 0.3], [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7], [1, 1, 0.3]);
          }
          put(at, ball(0.16, 10, 8), paint('#e2475f'), [0, 0.6, 0]);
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
  const setNight = (i) => {
    night = i;
    if (i > 1 && !shown.lamps) shown.lamps = lampsFor(ctx, holes);
    if (shown.lamps) shown.lamps.visible = i > 1;
  };
  const near = (at) => Math.abs(at.x - c.x) < c.w / 2 + 3.5 && Math.abs(at.z - c.z) < c.d / 2 + 1.5;
  ctx.dark.push((guest) => (night && guest && !guest.riding && near(guest.walk.pos) ? [0, 0.4, 0.7, 0.88, 0.7][night] : 0));
  let rocket = 0;

  // ---------- Lire la piste ----------
  const overview = (walk) => {
    const high = walk.indoor?.dist > 6;
    walk.indoor = high ? { dist: 4.8, pitch: 0.92, by: 'golf' } : { dist: 11.5, pitch: 1.28, by: 'golf' };
    sound.click(1);
  };
  const advice = (h) => {
    if (h.hill) return 'Le godet est en haut : frappez fort.';
    if (h.mill) return 'Frappez quand les ailes libèrent le tunnel.';
    if (h.loop) return 'Il faut de l’élan pour le looping.';
    if (h.swirl.length) return 'Le tourbillon emporte la balle : dosez.';
    if (h.noir.length) return 'Contournez le trou noir.';
    if (h.pipes.length) return h.pipes[0].portal ? 'Prenez le bon portail.' : h.pipes[0].cannon ? 'Visez le canon.' : 'Visez un tuyau.';
    if (h.water.length) return course === 3 ? 'Gare au chocolat.' : 'Gare à l’eau.';
    if (h.sand.length) return 'Le sable freine la balle.';
    if (h.boost.length) return 'Les flèches au sol accélèrent la balle.';
    if (h.movers.length) return 'Attendez que la voie soit libre.';
    return 'Piste plate : dosez la force.';
  };
  const read = (game) => {
    if (game.phase !== 'aim') return;
    autoAim(game);
    face(game, true);
    const h = holes[game.index], far = Math.hypot(h.cup[0] - game.u, h.cup[1] - game.v);
    say(game.guest, `Godet à ${far.toFixed(1).replace('.', ',')} m. ${advice(h)}`);
  };

  // ---------- Les défis du club ----------
  const tee = (run, index) => {
    const walk = run.p.walk;
    quit(walk);
    walk.stance = null;
    start(walk, run.p.guest, index, 6);
    run.game = games.get(walk);
    if (!run.game) run.end(false, 'Les deux parties sont prises');
    return run.game;
  };
  const tap = (run) => { if (run.game) run.game.tap = true; };
  const leave = (run) => quit(run.p.walk);
  const COINS = [[[-1.8, 0], [0.4, 0.15], [2.5, -0.15]], [[-0.6, -1.8], [3.9, -0.6], [0, 1.8]], [[-2.2, 0], [0, 0], [2.3, 0.4]]];
  // Sur les autres parcours, les pièces suivent le chemin du trou.
  const coinsFor = (i) => {
    if (course === 0) return COINS[i];
    const h = holes[i], line = [h.tee, ...h.path, h.cup];
    const parts = line.slice(1).map((p, k) => Math.hypot(p[0] - line[k][0], p[1] - line[k][1]));
    const total = parts.reduce((a, b) => a + b, 0);
    return [0.3, 0.55, 0.8].map((share) => {
      let d = share * total, k = 0;
      while (d > parts[k] && k < parts.length - 1) d -= parts[k++];
      const t = d / parts[k];
      return [line[k][0] + (line[k + 1][0] - line[k][0]) * t, line[k][1] + (line[k + 1][1] - line[k][1]) * t];
    });
  };
  const defis = [
    {
      id: 'duel', name: 'Le duel des trois trous', kind: 'monde', verb: 'Frapper', low: true,
      rule: 'Trois trous contre Sacha. Faites au plus autant de coups que Sacha pour gagner.',
      result: (run) => `Vous ${run.score} coups, Sacha ${run.rival}`,
      start(run) {
        run.scores = holes.slice(0, 3).map((h) => h.par + Math.floor(run.random() * 2));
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
        for (let i = 0; i < 3; i++) {
          for (const [u, v] of coinsFor(i)) {
            const [x, z] = world(holes[i], u, v);
            const coin = new THREE.Group();
            bit(coin, new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18).rotateX(Math.PI / 2), '#ffd23f', 0, 0, 0, 0.9);
            coin.position.set(x, 0.33 + hillAt(holes[i], u, v), z);
            run.add(coin, { coin: true });
          }
        }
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
      rule: 'Cinq balles, un seul coup chacune, sur le premier trou du parcours. Une seule doit tomber.',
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
          game.card.length = game.pars.length = 0;
          setTee(game, 0);
        }
      },
      stop: leave,
    },
  ];

  // ---------- Les choix ----------
  // Le parcours ou la difficulté changent : chaque partie en cours reprend son trou au départ.
  const change = (walk) => {
    show(walk);
    for (const game of games.values()) {
      game.mixed ||= game.card.length > 0;
      setTee(game, game.index);
    }
  };
  const settings = () => [
    { id: 'parcours', title: 'Parcours', names: COURSES.map((x) => x.name), at: course, set: (i, p) => { course = i; setTheme(i); change(p?.walk); } },
    { id: 'niveau', title: 'Difficulté', names: EASIEST.map((k) => LEVELS[k].name), at: EASIEST.indexOf(level), set: (i, p) => { level = EASIEST[i]; change(p?.walk); } },
    {
      id: 'longueur', title: 'Longueur', names: ['six trous', 'trois trous', 'un seul trou', 'neuf trous', 'douze trous'], at: length,
      set: (i, p) => {
        length = i;
        const game = games.get(p?.walk);
        if (!game) return;
        game.order = orderFrom(game.order[0], COUNTS[i]);
        if (game.card.length >= game.order.length) finish(game);
      },
    },
    {
      id: 'depart', title: 'Départ', names: ['trou 1', 'trou 2', 'trou 3', 'trou 4', 'trou 5', 'trou 6'], at: departure,
      set: (i, p) => {
        departure = i;
        const game = games.get(p?.walk);
        if (!game) return;
        Object.assign(game, { order: orderFrom(i, COUNTS[length]), mixed: false });
        game.card.length = game.pars.length = 0;
        setTee(game, i);
      },
    },
    { id: 'type', title: 'Balle', names: KINDS.map((x) => x.name), at: kind, set: (i) => { kind = i; dress(0); } },
    { id: 'club', title: 'Club', names: CLUBS.map((x) => x.name), at: club, set: (i) => { club = i; dress(0); } },
    { id: 'balle', title: 'Couleur', names: BALLS.map((b) => b.name), at: tint, set: (i) => { tint = i; dress(0); } },
    { id: 'trainee', title: 'Traînée', names: ['sans', 'étincelles', 'arc-en-ciel', 'fumée', 'bulles'], at: trail, set: (i) => { trail = i; } },
    { id: 'decor', title: 'Décor', names: ['aucun', 'pirates', 'espace', 'bonbons', 'jungle'], at: theme, set: (i) => setTheme(i) },
    { id: 'nuit', title: 'Heure', names: ['jour', 'crépuscule', 'nuit', 'nuit noire', 'nuit de fête'], at: night, set: (i) => setNight(i) },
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

  const grip = new THREE.Vector3(), tip = new THREE.Vector3(), puff = new THREE.Vector3();
  ctx.updaters.push((dt, time) => {
    // Les ailes, les obstacles mobiles et les tourbillons du parcours affiché.
    for (const blade of shown.blades) blade.mesh.rotation.x = millTurn(blade.hole, time);
    for (const m of shown.movers) {
      const at = moverAt(m.data, time);
      m.mesh.position.set(at.u, 0.07 + m.data.r + hillAt(m.hole, at.u, at.v), at.v);
    }
    for (const eddy of shown.eddies) eddy.rotation.y = -time * 1.2;
    sparks.update(dt);
    if (night === 4 && (rocket -= dt) <= 0 && ctx.walkers().some(({ walk }) => near(walk.pos))) {
      rocket = 0.9 + Math.random();
      ctx.effects?.confetti.burst(puff.set(c.x - 12 + Math.random() * 24, 7 + Math.random() * 6, c.z - 9 + Math.random() * 18), 90, 7, 0.8, COLORS[Math.floor(Math.random() * 6)], 0);
    }
    if (games.size && !BALLS[tint].color) dress(time);
    if (trail) {
      for (const game of games.values()) {
        if (game.phase !== 'roll' && game.phase !== 'loop') continue;
        const color = trail === 2 ? COLORS[Math.floor(time * 12) % 6] : trail === 3 ? '#8a8a96' : trail === 4 ? '#bfe8ff' : tintNow(0, time);
        sparks.emit(game.kit.ball.position, puff.set((Math.random() - 0.5) * (trail === 3 ? 0.8 : 0.3), trail === 4 ? 0.9 : 0.2, (Math.random() - 0.5) * (trail === 3 ? 0.8 : 0.3)), color, trail > 2 ? 1.1 : 0.6);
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
        for (let i = 0; i < n && game.phase === 'roll'; i++) {
          const event = roll(h, game, dt / n, time - dt + ((i + 1) * dt) / n, level, kind);
          if (game.knock) {
            game.knock = false;
            sound.click(0.7);
          }
          if (event === 'sunk') sink(game);
          else if (event === 'eau' || event === 'noir') lost(game, event);
          else if (event === 'pipe') sound.note(6, 0.12);
          else if (event === 'elan') say(game.guest, 'Pas assez d’élan pour le looping.');
          else if (event === 'loop') {
            game.phase = 'loop';
            game.timer = 0;
            game.entry = game.du;
            sound.note(10, 0.2);
          }
        }
        if (game.phase === 'roll' || game.phase === 'done') y = game.y = hillAt(h, game.u, game.v);
        if (game.phase === 'roll') {
          game.timer += dt;
          if (resting(h, game) || game.timer > 12) {
            if (game.strokes >= MOST) full8(game);
            else {
              game.phase = 'aim';
              autoAim(game);
              face(game, true);
            }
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
          if (game.card.length >= game.order.length) {
            finish(game);
            continue;
          }
          setTee(game, game.order[game.card.length]);
          say(game.guest, `Trou ${game.index + 1} : ${holes[game.index].name}. Par ${holes[game.index].par}.`);
        }
      }
      // Le club, la jauge et la balle.
      const [x, z] = world(holes[game.index], game.u, game.v);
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
      const lit = game.phase === 'power' ? Math.ceil(game.power * 12) : club === 0 ? 9 : 6;
      kit.dots.forEach((dot, i) => {
        dot.visible = showAim && i < lit;
        const d = 0.3 + i * 0.22;
        dot.position.set(x + Math.sin(game.aim) * d, 0.14 + y, z + Math.cos(game.aim) * d);
      });
    }
  });
}
