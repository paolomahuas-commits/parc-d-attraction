// La catapulte : on s'installe dans la cuillère, on vise, on dose, et l'on s'envole par-dessus les remparts.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, board, ring } from '../park/kit.js';
import { mount, cue } from '../hiver/commun.js';
import { C, WALL, attraction, survol, clamp, lerp, wipe, repose, oeil, pierre, bloc } from './lieu.js';

const AT = [21, 7], EAST = Math.PI / 2, G = 13; // on tire vers l'est
const PUISSANCES = [['Doux', 0.86], ['Normal', 1], ['Tendu', 1.12], ['Très tendu', 1.25], ['Démesuré', 1.42]];
const VENTS = [['Aucun vent', 0], ['Brise', 1.2], ['Vent', 2.4], ['Bourrasques', 4], ['Tempête', 6]];
const TIRS = [['3 tirs', 3], ['4 tirs', 4], ['5 tirs', 5], ['7 tirs', 7], ['10 tirs', 10]];
const MATELAS = [['Coussins géants', 'coussin'], ['Bottes de foin', 'foin'], ['Gâteau à la crème', 'gateau'], ['Mare de boue', 'boue'], ['Trampoline', 'trampo'], ['Piscine de bulles', 'bulles']];
const TAILLES = [['Minuscules', 0.6], ['Petites', 0.8], ['Normales', 1], ['Grandes', 1.3], ['Immenses', 1.7]];
const TRAINEES = [['Étoiles', ['#ffe08a', '#ffffff']], ['Arc-en-ciel', ['#ff5d8f', '#ffc531', '#2fbf6a', '#3f9bf8', '#9a6bff']], ['Fumée blanche', ['#ffffff', '#dfe6f2']], ['Flammes', ['#ff7a1f', '#ffc531']], ['Bulles', ['#a9e8ff', '#e6faff']]];

export function catapulte(ctx) {
  const wood = paint('#8a5a34', { rough: 0.9 }), pale = paint('#b07a48', { rough: 0.9 }), iron = paint('#3a3550', { rough: 0.4, metal: 0.5 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), set = {};
  const field = group(ctx.live), base = group(ctx.live, AT[0], 0, AT[1], EAST);
  // La machine : un châssis sur roues, et le grand bras à cuillère.
  put(ctx.still, bloc(7.5, 0.3, 7), pierre('#b7a98f'), [AT[0], 0.1, AT[1]]);
  const turret = group(base);
  for (const s of [-1, 1]) {
    put(turret, box(0.4, 0.5, 5), wood, [s * 1.3, 1, 0]);
    put(turret, box(0.34, 3, 0.4), wood, [s * 1.3, 2.3, 0.3], [0.25, 0, 0]);
    put(turret, box(0.34, 3, 0.4), wood, [s * 1.3, 2.3, 1.1], [-0.25, 0, 0]);
    for (const z of [-1.9, 1.9]) { put(turret, cyl(0.8, 0.8, 0.26, 20), pale, [s * 1.7, 0.95, z], [0, 0, Math.PI / 2]); put(turret, new THREE.TorusGeometry(0.8, 0.09, 8, 24), iron, [s * 1.7, 0.95, z], [0, Math.PI / 2, 0]); put(turret, cyl(0.2, 0.2, 0.36, 10), gold, [s * 1.7, 0.95, z], [0, 0, Math.PI / 2]); }
  }
  for (const z of [-2.1, 0.7, 2.2]) put(turret, box(2.9, 0.36, 0.36), wood, [0, 1.05, z]);
  put(turret, cyl(0.2, 0.2, 3.1, 12), iron, [0, 3.5, 0.7], [0, 0, Math.PI / 2]);
  put(turret, box(2.6, 0.5, 0.4), paint('#a8354a'), [0, 3.9, 0.95]);
  const arm = group(turret, 0, 1.35, 0.4);
  put(arm, box(0.4, 0.34, 4.6), pale, [0, 0, -2.2]);
  put(arm, new THREE.SphereGeometry(0.95, 20, 10, 0, 6.3, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 1), paint('#8a5a34', { side: THREE.DoubleSide }), [0, 0.5, -4.5]);
  for (let i = 0; i < 4; i++) put(arm, cyl(0.27, 0.27, 0.16, 12), iron, [0, 0, -0.8 - i * 0.9], [Math.PI / 2, 0, 0]);
  ctx.solid(AT[0], AT[1], { r: 2.6 });
  const sign = board('La catapulte', '#8a5a34', 3.6, 0.85);
  sign.position.set(AT[0] - 2.6, 3.3, AT[1] + 3.6);
  ctx.live.add(sign);
  put(ctx.still, cyl(0.07, 0.09, 3, 8), wood, [AT[0] - 2.6, 1.5, AT[1] + 3.5]);
  ctx.solid(AT[0] - 2.6, AT[1] + 3.5, { r: 0.25 });
  // Des bornes de distance dans le pré.
  for (let d = 40; d <= 200; d += 20) for (const s of [-1, 1]) {
    const post = board(`${d} m`, d % 40 ? '#3f7fd8' : '#c0405a', 3, 1.1);
    post.position.set(AT[0] + d, 2.1, AT[1] + s * (20 + d * 0.13));
    post.rotation.y = -EAST;
    field.add(post);
    put(ctx.still, cyl(0.08, 0.1, 1.8, 7), wood, [AT[0] + d, 0.9, AT[1] + s * (20 + d * 0.13)]);
  }
  const COLORS = ['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a', '#8b4fc4', '#ff7ab8'];
  // Une aire d'arrivée, selon le choix.
  const pad = (parent, kind, x, z, r, i = 0) => {
    const g = group(parent, x, 0, z), c = COLORS[i % 6];
    if (kind === 'coussin') { put(g, box(r * 1.7, 1.1, r * 1.7, 0.5), paint(c, { rough: 0.95 }), [0, 0.55, 0], [0, 0.3, 0]); put(g, ball(0.35), gold, [0, 1.15, 0]); for (let k = 0; k < 4; k++) put(g, ball(0.34), gold, [Math.cos(0.3 + k * 1.571 + 0.785) * r * 1.18, 0.55, Math.sin(-0.3 + k * 1.571 + 0.785) * r * 1.18]); } else if (kind === 'foin') {
      for (let k = 0; k < 9; k++) { const a = k * 0.7, d = k ? r * 0.62 : 0; put(g, cyl(r * 0.36, r * 0.36, 1.2, 14), paint(k % 2 ? '#e3c264' : '#d6b04e', { rough: 1 }), [Math.cos(a) * d, 0.6, Math.sin(a) * d], [Math.PI / 2, 0, a]); }
      put(g, cyl(0.07, 0.07, 3.4, 7), wood, [r * 0.9, 1.7, 0]); put(g, cone(0.6, 1.2, 3), paint(c), [r * 0.9 + 0.5, 3, 0], [0, 0, -Math.PI / 2], [1, 1, 0.1]);
    } else if (kind === 'gateau') { put(g, cyl(r, r * 1.03, 1, 30), paint('#f6d6a8'), [0, 0.5, 0]); put(g, cyl(r * 1.02, r * 1.02, 0.3, 30), paint('#ffffff'), [0, 1.05, 0]); put(g, cyl(r * 0.6, r * 0.6, 0.6, 26), paint('#ffb6d4'), [0, 1.4, 0]); for (let k = 0; k < 10; k++) put(g, ball(0.3), paint('#e2475f', { rough: 0.3 }), [Math.cos(k * 0.628) * r * 0.82, 1.35, Math.sin(k * 0.628) * r * 0.82]); } else if (kind === 'boue') { put(g, cyl(r * 1.1, r * 1.2, 0.14, 28), paint('#6b4a2e', { rough: 0.25 }), [0, 0.08, 0]); for (let k = 0; k < 9; k++) put(g, ball(0.3 + (k % 3) * 0.14), paint('#7d5838', { rough: 0.25 }), [Math.cos(k * 2.4) * r * 0.16 * k * 0.7, 0.16, Math.sin(k * 2.4) * r * 0.16 * k * 0.7], null, [1, 0.5, 1]); } else if (kind === 'trampo') { put(g, cyl(r, r, 0.1, 30), paint('#23304e'), [0, 1, 0]); put(g, ring(r, 0.24, 30), paint(c), [0, 1, 0]); for (let k = 0; k < 8; k++) put(g, cyl(0.1, 0.1, 1, 7), iron, [Math.cos(k * 0.785) * r, 0.5, Math.sin(k * 0.785) * r]); } else { put(g, cyl(r, r, 0.7, 28, 1, true), paint(c, { side: THREE.DoubleSide }), [0, 0.35, 0]); for (let k = 0; k < 26; k++) put(g, ball(0.45 + (k % 3) * 0.2, 14, 10), paint(k % 2 ? '#e9fbff' : '#bfefff', { rough: 0.05 }), [Math.cos(k * 2.4) * r * 0.18 * Math.sqrt(k), 0.5 + (k % 4) * 0.2, Math.sin(k * 2.4) * r * 0.18 * Math.sqrt(k)]); }
    // La cible peinte autour : trois cercles de points.
    for (const [k, tone] of [[2.9, '#3f7fd8'], [2.2, '#ffffff'], [1.5, '#e2475f']]) put(g, cyl(r * k, r * k, 0.03, 40), paint(tone, { rough: 1 }), [0, 0.03 + (3 - k) * 0.012, 0]);
    return g;
  };
  // La trajectoire : même calcul pour l'aperçu et pour le vol.
  const launch = (aim, power) => { const v = (15 + 21 * power) * Math.sqrt(set.opt('puissance')), lift = 0.86; return new THREE.Vector3(Math.cos(aim) * v * Math.cos(lift), v * Math.sin(lift), Math.sin(aim) * v * Math.cos(lift)); };
  const reach = (power) => { const v = launch(0, power); return 2 * v.y * v.x / G; };
  const powerFor = (d) => { let a = 0, b = 1; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (reach(m) < d) a = m; else b = m; } return a; };
  ctx.catapulte = { powerFor, AT };

  const DEFS = { cibles: ['Les coussins du roi', 'Visez le centre des cibles : stick pour viser, A pour tirer'], loin: ['Le plus loin possible', 'Arrêtez la jauge tout en haut, puis planez'], anneaux: ['Les anneaux du ciel', 'Traversez les anneaux en vous guidant avec le stick'], cubes: ['La forteresse de cubes', 'Renversez le plus de cubes possible'], tonneau: ['La cible mouvante', 'La cible se promène : tirez au bon moment'] };
  const defi = (mode) => ({
    id: `cata-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Tirer', freeze: true, rule: DEFS[mode][1],
    buttons: [{ key: 'a', label: 'Tirer' }, { key: 'x', label: 'Plonger' }, { key: 'y', label: 'Ouvrir les bras' }],
    arrows: { left: 'Viser à gauche', right: 'Viser à droite', up: 'Viser plus loin', down: 'Viser plus près' },
    result: (run) => (mode === 'loin' ? `Meilleur vol : ${run.score} m` : mode === 'anneaux' ? `Anneaux : ${run.score}` : mode === 'cubes' ? `Cubes renversés : ${run.score}` : `Points : ${run.score}`),
    start(run) {
      run.p.guest.cut = true;
      ctx.rideau();
      const thing = new THREE.Group(), ride = mount(ctx, run, thing, { pose: 'car', seat: [0, 0, 0] }), eye = oeil(run.p, 62, 7), things = group(ctx.live);
      run.s = { ride, eye, things, shots: set.opt('tirs'), phase: 'vise', aim: 0, t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), pads: [], rings: [], cubes: [], arms: 0, dive: 0, trail: 0, wind: 0, hold: 0, spin: 0 };
      const s = run.s, kind = set.opt('matelas'), size = set.opt('taille');
      s.ground = (n = 3) => {
        for (const o of s.pads) wipe(o.g);
        s.pads = [];
        for (let i = 0; i < n; i++) { const d = run.rand(58, clamp(reach(0.95), 90, 175)), a = run.rand(-0.24, 0.24), x = AT[0] + Math.cos(a) * d, z = AT[1] + Math.sin(a) * d; if (s.pads.some((o) => Math.hypot(o.x - x, o.z - z) < 20 * size)) continue; s.pads.push({ x, z, r: 3.1 * size, g: pad(things, kind, x, z, 3.1 * size, i + run.shared.tint), dx: 0, p: run.rand(0, 6) }); }
        applyStyle(things);
      };
      run.shared.tint ??= Math.floor(run.random() * 6);
      if (mode === 'cubes') s.fort = () => {
        for (const c of s.cubes) wipe(c.m);
        s.cubes = [];
        const d = run.rand(76, 112), a = run.rand(-0.16, 0.16), fx = AT[0] + Math.cos(a) * d, fz = AT[1] + Math.sin(a) * d, u = 1.7 * size ** 0.5, layout = run.pick([(x, y, z) => y < 4 - Math.abs(x), (x, y, z) => Math.abs(x) === 2 || y < 2 || (y === 2 && z === 0), (x, y, z) => y < 3 - Math.abs(x) + (z ? 0 : 2), (x, y, z) => y < 5 && (x + z + 6) % 2 === 0]);
        for (let y = 0; y < 5; y++) for (let x = -2; x <= 2; x++) for (let z = -1; z <= 1; z++) if (layout(x, y, z)) { const m = put(things, box(u * 0.97, u * 0.97, u * 0.97, 0.08), paint(COLORS[(y + Math.abs(x) + z + 6) % 6]), [fx + z * u, u * (y + 0.5), fz + x * u]); s.cubes.push({ m, v: null, r: u / 2 }); }
        applyStyle(things);
      };
      if (mode === 'anneaux') s.hoops = () => {
        for (const r of s.rings) wipe(r.g);
        s.rings = [];
        const aim = run.rand(-0.16, 0.16), v = launch(aim, run.rand(0.5, 0.9)), T = (2 * v.y) / G;
        for (let i = 0; i < 6; i++) { const t = T * (0.2 + i * 0.13), bend = Math.sin(i * 1.3) * 2.4, x = AT[0] + v.x * t, y = 3 + v.y * t - (G * t * t) / 2, z = AT[1] + v.z * t + bend, g = group(things, x, y, z); put(g, new THREE.TorusGeometry(3.1 * size, 0.28, 10, 36), glow(COLORS[i % 6], 0.7, 2), [0, 0, 0], [0, EAST, 0]); s.rings.push({ g, x, y, z, r: 3.1 * size }); }
        s.tip = { aim, far: Math.hypot(v.x, v.z) * T };
        applyStyle(things);
      };
      if (mode === 'cibles') s.ground(4);
      if (mode === 'tonneau') s.ground(1);
      next(run);
    },
    dir(run, way) { const s = run.s; if (s.phase !== 'vise') return; if (way === 'left') s.aim -= 0.03; if (way === 'right') s.aim += 0.03; if (way === 'up') s.bias = clamp((s.bias ?? 0) + 0.05, -0.4, 0.4); if (way === 'down') s.bias = clamp((s.bias ?? 0) - 0.05, -0.4, 0.4); s.aim = clamp(s.aim, -0.5, 0.5); sound.click(1); },
    action(run) {
      const s = run.s;
      if (s.phase === 'vol') return void (s.arms = 0.6);
      if (s.phase !== 'vise' || s.t < 0.5) return;
      s.power = s.gauge; s.phase = 'tir'; s.t = 0;
      sound.clack(); sound.hiss(0.5, { freq: 500, to: 2400, gain: 0.3 });
    },
    button(run, key) { const s = run.s; if (key === 'x') s.dive = 0.5; if (key === 'y') s.arms = 1.1; },
    update(run, dt) { tick(run, dt, mode); },
    stop(run) { if (!run.s) return; run.s.ride.release(); run.s.eye.rendre(); wipe(run.s.things); arm.rotation.x = 0; turret.rotation.y = 0; repose(run.p, AT[0] - 4.4, AT[1], EAST); },
  });
  function next(run) {
    const s = run.s, mode = run.def.id.slice(5);
    if (s.shots <= 0) { const win = { cibles: 120, loin: 110, anneaux: 6, cubes: 18, tonneau: 100 }[mode] * (mode === 'loin' ? set.opt('puissance') : set.opt('tirs') / 5); return void run.end(run.score >= win, run.score >= win ? 'Quel envol !' : 'Bien volé !'); }
    s.shots--;
    s.phase = 'vise'; s.t = 0;
    s.wind = run.rand(-1, 1) * set.opt('vent');
    s.ride.rider.group.rotation.set(0, 0, 0);
    s.fort?.(); s.hoops?.();
    s.eye.view.cut = true;
    cue(run, '');
  }
  const at = new THREE.Vector3(), zero = new THREE.Vector3();
  function tick(run, dt, mode) {
    const s = run.s, view = s.eye.view, steer = s.ride.steer();
    s.t += dt;
    s.arms = Math.max(0, s.arms - dt); s.dive = Math.max(0, s.dive - dt);
    if (mode === 'tonneau') for (const o of s.pads) { o.dx = Math.sin(run.time * 0.55 + o.p) * 15; o.g.position.z = o.z + o.dx; }
    if (s.phase === 'vise' || s.phase === 'tir') {
      if (s.phase === 'vise') {
        s.aim = clamp(s.aim + steer.x * dt * 0.34, -0.5, 0.5);
        // La jauge monte et descend ; « plus loin » et « plus près » la décalent.
        s.gauge = clamp(0.5 - Math.cos(s.t * 1.9) * 0.5 + (s.bias ?? 0), 0, 1);
        arm.rotation.x = -0.05 - s.gauge * 0.14;
      } else { arm.rotation.x = lerp(-0.15, 1.9, Math.min(1, (s.t / 0.22) ** 2)); if (s.t >= 0.22) { s.phase = 'vol'; s.t = 0; s.p.set(AT[0], 5.4, AT[1]); s.v.copy(launch(s.aim, s.power)); sound.boing(); ctx.confetti.burst(at.set(C.x + s.p.x, s.p.y, C.z + s.p.z), 30, 5, 0.5, '#ffd23f'); } }
      turret.rotation.y = -s.aim;
      const back = EAST - s.aim, hx = Math.sin(back), hz = Math.cos(back), a = -arm.rotation.x, len = 4.5;
      s.ride.place(C.x + AT[0] + hx * (0.4 - Math.cos(a) * len), 1.75 + Math.sin(arm.rotation.x) * len, C.z + AT[1] + hz * (0.4 - Math.cos(a) * len), back, run.time);
      // On vise d'assez haut pour voir le pré par-dessus les remparts ; un rond y suit la jauge.
      view.pos.set(C.x + AT[0] - hx * 21, 25, C.z + AT[1] - hz * 21);
      view.target.set(C.x + AT[0] + hx * 62, 0, C.z + AT[1] + hz * 62);
      if (!s.mark) { s.mark = group(s.things); put(s.mark, new THREE.TorusGeometry(3.4, 0.35, 8, 40).rotateX(Math.PI / 2), glow('#ffe14a', 1.2, 2.4), [0, 0.5, 0]); put(s.mark, cone(1.1, 2.6, 4), glow('#ffe14a', 1.2, 2.4), [0, 4.4, 0], [Math.PI, 0, 0]); applyStyle(s.mark); }
      const far = reach(s.phase === 'tir' ? s.power : s.gauge) + 3;
      s.mark.visible = true;
      s.mark.position.set(AT[0] + Math.cos(s.aim) * far, 0, AT[1] + Math.sin(s.aim) * far);
      jauge(run, s.gauge, mode, s);
      run.status(score(run, mode), `${s.shots} tir${s.shots > 1 ? 's' : ''} ensuite${set.opt('vent') ? (Math.abs(s.wind) > 0.3 ? ` · Vent ${s.wind > 0 ? '→' : '←'} ${Math.abs(s.wind * 8).toFixed(0)} km/h` : ' · Vent nul') : ''}`);
      return;
    }
    if (s.mark) s.mark.visible = false;
    if (s.phase === 'vol') {
      run.stage.querySelector('.jauge')?.remove();
      cue(run, '');
      const glide = s.arms > 0 ? 0.55 : 1;
      s.v.y -= G * dt * (s.dive > 0 ? 2.1 : glide);
      s.v.x += steer.y * -5 * dt; s.v.z += (steer.x * 9 + s.wind) * dt;
      s.p.addScaledVector(s.v, dt);
      s.spin += dt * (s.arms > 0 ? 0 : 4);
      const heading = Math.atan2(s.v.x, s.v.z);
      s.ride.place(C.x + s.p.x, Math.max(0.1, s.p.y), C.z + s.p.z, heading, run.time);
      s.ride.thing.rotation.set(s.arms > 0 ? 1.1 : -s.spin, heading, 0, 'YXZ');
      if ((s.trail -= dt) <= 0) { s.trail = 0.025; const tones = set.opt('trainee'); ctx.sparks.emit(at.set(C.x + s.p.x, s.p.y + 0.5, C.z + s.p.z), zero, tones[Math.floor(run.time * 30) % tones.length], 1.3, 1.1); }
      const hx = Math.sin(heading), hz = Math.cos(heading);
      view.pos.set(C.x + s.p.x - hx * 10, s.p.y + 5.5, C.z + s.p.z - hz * 10);
      view.target.set(C.x + s.p.x + hx * 12, Math.max(1, s.p.y - 2), C.z + s.p.z + hz * 12);
      for (const r of s.rings) if (!r.hit && Math.abs(s.p.x - r.x) < 1.4 && Math.hypot(s.p.y - r.y, s.p.z - r.z) < r.r) { r.hit = true; r.g.visible = false; run.score++; sound.note(7 + run.score % 6, 0.2); ctx.confetti.burst(at.set(C.x + r.x, r.y, C.z + r.z), 20, 4, 0.4, '#ffe08a'); }
      for (const c of s.cubes) if (!c.v && c.m.position.distanceTo(s.p) < c.r + 1.5) blast(run, s.p, s.v);
      cubes(run, dt);
      run.status(score(run, mode), `${Math.round(Math.hypot(s.p.x - AT[0], s.p.z - AT[1]))} m`);
      // On rebondit sur les remparts plutôt que de les traverser.
      if (s.p.x < WALL.x + 1.4 && s.p.x > WALL.x - 2 && s.p.y < WALL.h + 1) { s.v.set(4, 9, s.v.z * 0.4); s.p.y = WALL.h + 1.1; sound.boing(); }
      if (s.p.y <= 0.5) land(run, mode);
      return;
    }
    // Posé : on savoure, puis tir suivant.
    cubes(run, dt);
    s.ride.place(C.x + s.p.x, s.soft ? 1.1 + Math.abs(Math.sin(s.t * 6)) * Math.max(0, 1.3 - s.t) : 0.05, C.z + s.p.z, EAST + Math.PI, run.time);
    s.ride.thing.rotation.x = 0;
    view.pos.set(C.x + s.p.x + 8, 4.5, C.z + s.p.z + 5); view.target.set(C.x + s.p.x, 1.2, C.z + s.p.z);
    if (s.t > (mode === 'cubes' ? 3 : 2.1)) next(run);
  }
  const score = (run, mode) => (mode === 'loin' ? `Meilleur vol : ${run.score} m` : mode === 'anneaux' ? `Anneaux : ${run.score}` : mode === 'cubes' ? `Cubes : ${run.score}` : `Points : ${run.score}`);
  function jauge(run, value, mode, s) {
    let j = run.stage.querySelector('.jauge');
    if (!j) { j = document.createElement('div'); j.className = 'jauge'; j.innerHTML = '<i></i><u></u>'; run.stage.append(j); }
    // La zone verte : la force juste pour la cible la plus proche de l'axe visé.
    const goal = mode === 'loin' ? [0.9, 1] : (() => { const all = mode === 'anneaux' ? [{ d: s.tip.far }] : mode === 'cubes' ? [{ d: Math.hypot(...s.cubes.slice(0, 1).flatMap((c) => [c.m.position.x - AT[0], c.m.position.z - AT[1]])) }] : s.pads.map((o) => ({ d: Math.hypot(o.x - AT[0], o.z + o.dx - AT[1]), off: Math.abs(Math.atan2(o.z + o.dx - AT[1], o.x - AT[0]) - s.aim) })).sort((a, b) => a.off - b.off); const k = powerFor((all[0]?.d ?? 90) - 3); return [k - 0.05, k + 0.05]; })();
    j.querySelector('i').style.cssText = `left:${clamp(goal[0], 0, 1) * 100}%;width:${(clamp(goal[1], 0, 1) - clamp(goal[0], 0, 1)) * 100}%`;
    j.querySelector('u').style.left = `${value * 100}%`;
  }
  function blast(run, p, v) {
    for (const c of run.s.cubes) { const d = c.m.position.distanceTo(p); if (d > 5.5 || c.v) continue; const k = (6.5 - d) * 2; c.v = new THREE.Vector3(v.x * 0.35, 2 + Math.random() * 4, v.z * 0.35).add(c.m.position.clone().sub(p).normalize().multiplyScalar(k)); c.w = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6); run.score++; }
    sound.boom(); v.multiplyScalar(0.45);
  }
  function cubes(run, dt) {
    const s = run.s;
    for (const c of s.cubes) {
      if (!c.v) { // ce qui n'est plus porté tombe
        if (c.m.position.y > c.r + 0.1 && !s.cubes.some((o) => o !== c && Math.abs(o.m.position.x - c.m.position.x) < c.r && Math.abs(o.m.position.z - c.m.position.z) < c.r && Math.abs(c.m.position.y - o.m.position.y - c.r * 2) < c.r)) { c.v = new THREE.Vector3((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2); c.w = new THREE.Vector3(1, 0, 1); run.score++; }
        continue;
      }
      c.v.y -= G * dt;
      c.m.position.addScaledVector(c.v, dt);
      c.m.rotation.x += c.w.x * dt; c.m.rotation.z += c.w.z * dt;
      if (c.m.position.y < c.r) { c.m.position.y = c.r; c.v.y = Math.abs(c.v.y) * 0.35; c.v.x *= 0.7; c.v.z *= 0.7; c.w.multiplyScalar(0.6); }
    }
  }
  function land(run, mode) {
    const s = run.s, d = Math.round(Math.hypot(s.p.x - AT[0], s.p.z - AT[1]));
    s.phase = 'pose'; s.t = 0; s.p.y = 0;
    let best = null;
    for (const o of s.pads) { const q = Math.hypot(s.p.x - o.x, s.p.z - o.z - o.dx) / o.r; if (!best || q < best.q) best = { q, o }; }
    s.soft = best?.q < 1;
    if (mode === 'loin') { if (d > run.score) run.score = d; cue(run, `${d} mètres !`); } else if (best) { const won = best.q < 1 ? 50 : best.q < 1.5 ? 30 : best.q < 2.2 ? 20 : best.q < 2.9 ? 10 : 0; run.score += won; cue(run, won === 50 ? 'En plein dans le mille !' : won ? `${won} points !` : 'À côté… La prochaine sera la bonne.'); if (won === 50) { sound.star(); ctx.confetti.burst(at.set(C.x + s.p.x, 2, C.z + s.p.z), 70, 6, 0.6, '#ffd23f'); } } else cue(run, mode === 'anneaux' ? `${s.rings.filter((r) => r.hit).length} anneaux` : `${s.cubes.filter((c) => c.v).length} cubes renversés`);
    sound.at(C.x + s.p.x, C.z + s.p.z, () => sound.tone(120, 0.25, { type: 'triangle', gain: 0.25, to: 60 }));
    for (let i = 0; i < 24; i++) ctx.spray.emit(at.set(C.x + s.p.x, 0.5, C.z + s.p.z), new THREE.Vector3((Math.random() - 0.5) * 7, 2 + Math.random() * 4, (Math.random() - 0.5) * 7), s.soft ? { coussin: '#ffffff', foin: '#e3c264', gateau: '#ffb6d4', boue: '#6b4a2e', trampo: '#9fb4d8', bulles: '#d8f6ff' }[set.opt('matelas')] : '#8fbf5a', 0.9);
  }
  Object.assign(set, attraction(ctx, {
    id: 'catapulte', name: 'La catapulte', at: [AT[0] - 4.4, AT[1], 4], label: 'S’installer dans la catapulte', verb: 'S’envoler',
    settings: [['puissance', 'Ressort', PUISSANCES, 1], ['vent', 'Vent', VENTS, 1], ['tirs', 'Nombre de tirs', TIRS, 2], ['matelas', 'Atterrissage', MATELAS], ['taille', 'Taille des cibles', TAILLES, 2], ['trainee', 'Traînée', TRAINEES]],
    defis: ['cibles', 'loin', 'anneaux', 'cubes', 'tonneau'].map(defi),
    gestes: () => ({ up: ctx.cour.up, down: ctx.cour.down }),
    apercu: survol(ctx, {
      refresh() { wipe(set.show); set.show = group(field); for (let i = 0; i < 3; i++) pad(set.show, set.opt('matelas'), 82 + i * 22, AT[1] + [-9, 8, -3][i], 3.1 * set.opt('taille'), i); applyStyle(set.show); },
      around: (key) => (['matelas', 'taille'].includes(key) ? { x: C.x + 90, y: 1, z: C.z + AT[1], far: 34, high: 14, from: -1.6, span: 0.5 } : { x: C.x + AT[0], y: 2.4, z: C.z + AT[1], far: 11, high: 4.5, from: 3.6, span: 0.9 }),
      close() { wipe(set.show); set.show = null; },
    }),
  }));
}
