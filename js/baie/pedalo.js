// 23. Le pédalo et le canoë : on pagaie à deux, en même temps. Seul, un équipier rame avec vous.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { Passenger } from '../boats/passenger.js';
import { B, SEA, JETEE, attraction, survol, partie, mount, cue, clamp, lerp, wipe, sol } from './lieu.js';

const BATEAUX = [['Canoë', 'canoe'], ['Pédalo cygne', 'cygne'], ['Pédalo toboggan', 'toboggan'], ['Barque de pêche', 'barque'], ['Radeau de naufragé', 'radeau'], ['Canard géant', 'canard']];
const TONS = [['Rouge', '#e2475f'], ['Bleu', '#2f7fe0'], ['Jaune', '#ffc531'], ['Vert', '#2fbf6a'], ['Violet', '#8b4fc4'], ['Rose', '#ff7ab8']];
const MERS = [['Lac tranquille', 0], ['Petites vagues', 0.14], ['Houle', 0.3], ['Mer agitée', 0.5], ['Gros temps', 0.8]];
const EQUIPIERS = [['Métronome', { beat: 1, flou: 0 }], ['Flâneur', { beat: 1.3, flou: 0.05 }], ['Sportif', { beat: 0.78, flou: 0.03 }], ['Distrait', { beat: 1.05, flou: 0.16 }], ['Infatigable', { beat: 0.64, flou: 0.02 }]];
const LONG = [['Très court', 5], ['Court', 7], ['Normal', 10], ['Long', 14], ['Très long', 20]];
const TEMPS = [['Très large', 1.7], ['Large', 1.35], ['Normal', 1.1], ['Serré', 0.9], ['Très serré', 0.72]];
const BASE = [-4, 62]; // le départ des parcours, au milieu de la baie

function coque(kind, tone) {
  const g = new THREE.Group(), c = paint(tone, { rough: 0.35 }), w = paint('#fff7ef', { rough: 0.4 }), bois = paint('#9a6a3c', { rough: 0.9 }), noir = paint('#201830'), g2 = { g, seats: [[-0.42, 0.28, 0.35], [0.42, 0.28, 0.35]], paddle: false };
  if (kind === 'canoe') { put(g, new THREE.SphereGeometry(1, 30, 14, 0, 6.3, 1.57, 1.57), paint(tone, { rough: 0.35, side: THREE.DoubleSide }), [0, 0.42, 0], null, [0.62, 0.58, 2.9]); put(g, new THREE.TorusGeometry(1, 0.05, 8, 44).rotateX(1.57), bois, [0, 0.42, 0], null, [0.62, 1, 2.9]); put(g, cyl(1, 1, 0.03, 30), bois, [0, 0.13, 0], null, [0.53, 1, 2.48]); for (const z of [-0.95, 0.95]) put(g, box(1, 0.07, 0.34), bois, [0, 0.26, z]); for (const s of [-1, 1]) { put(g, cone(0.16, 0.5, 8), w, [0, 0.52, s * 2.85], [s * 0.5, 0, 0]); } g2.seats = [[0, 0.02, -0.95], [0, 0.02, 0.95]]; g2.paddle = true; }
  else if (kind === 'barque') { put(g, new THREE.SphereGeometry(1, 26, 12, 0, 6.3, 1.57, 1.57), paint(tone, { rough: 0.5, side: THREE.DoubleSide }), [0, 0.52, 0], null, [1.05, 0.74, 2.3]); put(g, new THREE.TorusGeometry(1, 0.07, 8, 40).rotateX(1.57), w, [0, 0.52, 0], null, [1.05, 1, 2.3]); put(g, cyl(1, 1, 0.03, 30), paint('#b98a55', { rough: 1 }), [0, 0.13, 0], null, [0.88, 1, 1.94]); for (const z of [-0.8, 0.8]) put(g, box(1.8, 0.09, 0.4), bois, [0, 0.36, z]); put(g, cyl(0.4, 0.4, 0.3, 14), bois, [0, 0.3, 1.75]); g2.seats = [[0, 0.1, -0.8], [0, 0.1, 0.8]]; g2.paddle = true; }
  else if (kind === 'radeau') { for (let i = -3; i <= 3; i++) put(g, cyl(0.2, 0.2, 3.4, 10), i % 2 ? bois : paint('#b98a55', { rough: 1 }), [i * 0.38, 0.08, 0], [Math.PI / 2, 0, 0]); for (const z of [-1.1, 1.1]) put(g, cyl(0.07, 0.07, 2.7, 8), paint('#e8cf94'), [0, 0.3, z], [0, 0, 1.57]); put(g, cyl(0.06, 0.07, 3, 8), bois, [0, 1.8, -1.3]); put(g, new THREE.PlaneGeometry(1.7, 1.5, 6, 6), paint(tone, { side: THREE.DoubleSide, rough: 1 }), [0, 2.3, -1.24]); g2.seats = [[-0.5, 0.28, 0.5], [0.5, 0.28, 0.5]]; g2.paddle = true; }
  else {
    for (const s of [-1, 1]) put(g, ball(1, 22, 12), kind === 'toboggan' ? c : w, [s * 0.78, 0.05, 0], null, [0.38, 0.34, 1.95]); put(g, box(1.7, 0.14, 2.5, 0.06), kind === 'toboggan' ? w : c, [0, 0.28, 0]); for (const s of [-1, 1]) { put(g, box(0.62, 0.1, 0.6, 0.05), c, [s * 0.42, 0.42, 0.3]); put(g, box(0.62, 0.66, 0.1, 0.05), c, [s * 0.42, 0.76, 0]); } for (const s of [-1, 1]) for (let k = 0; k < 6; k++) put(g, box(0.18, 0.5, 0.06), bois, [s * 1.12, 0.15, -1.1], [k * 1.047, 0, 0]);
    g2.seats = [[-0.42, 0.0, 0.3], [0.42, 0.0, 0.3]];
    if (kind === 'toboggan') { put(g, box(0.62, 0.08, 2.4, 0.03), paint('#ffd23f'), [0, 1.3, -1.25], [-0.55, 0, 0]); for (const s of [-1, 1]) { put(g, box(0.07, 0.22, 2.4, 0.02), w, [s * 0.34, 1.36, -1.25], [-0.55, 0, 0]); put(g, cyl(0.04, 0.04, 1.7, 7), w, [s * 0.3, 1.1, -0.3]); } }
    else { const duck = kind === 'canard', n = group(g, 0, 0.3, 1.5), body = duck ? paint('#ffd23f', { rough: 0.35 }) : w; for (let i = 0; i < 9; i++) { const t = i / 8; put(n, ball(0.24 - t * 0.05, 14, 10), body, [0, t * 1.9, Math.sin(t * 3.1) * 0.36 - 0.05]); } put(n, ball(duck ? 0.46 : 0.28, 18, 13), body, [0, 2.1, 0.1]); put(n, duck ? ball(0.25, 14, 8) : cone(0.12, 0.42, 9), paint('#ff8a2a'), [0, 2.05, duck ? 0.5 : 0.46], duck ? null : [1.57, 0, 0], duck ? [1, 0.35, 1] : null); for (const s of [-1, 1]) put(n, ball(0.055, 9, 7), noir, [s * (duck ? 0.3 : 0.18), 2.2, duck ? 0.42 : 0.28]); for (const s of [-1, 1]) put(g, ball(0.9, 18, 12), body, [s * 1.05, 0.6, -0.4], [0.2, 0, s * 0.2], [0.18, 0.6, 1.2]); put(g, cone(0.4, 0.8, 8), body, [0, 0.8, -1.9], [-0.9, 0, 0]); put(n, ring(0.3, 0.07, 20), c, [0, 0.95, 0.24]); }
  }
  return g2;
}
const pagaie = () => { const g = new THREE.Group(); put(g, cyl(0.025, 0.025, 1.5, 8), paint('#9a6a3c'), [0, 0, 0]); put(g, box(0.2, 0.44, 0.04, 0.02), paint('#ffd23f'), [0, -0.9, 0]); put(g, cyl(0.03, 0.03, 0.2, 8), paint('#2b2440'), [0, 0.76, 0], [0, 0, 1.57]); return g; };

export function pedalo(ctx) {
  const set = {}, dock = group(ctx.live, JETEE.x + 4, SEA + 0.1, 43, 0.3), at = new THREE.Vector3(), v = new THREE.Vector3();
  const amarrer = () => { wipe(dock.children[0]); const c = coque(set.opt('bateau'), set.opt('ton')); dock.add(c.g); applyStyle(c.g); };
  const houle = (x, z, t) => set.opt('mer') * (Math.sin(x * 0.22 + t * 1.3) + Math.sin(z * 0.19 - t * 1.05) * 0.8);
  ctx.updaters.push((dt, time) => { dock.position.y = SEA + 0.1 + houle(JETEE.x + 4, 43, time) * 0.25 + Math.sin(time * 1.4) * 0.03; dock.rotation.z = Math.sin(time * 1.1) * 0.04 + set.opt('mer') * Math.sin(time * 1.3) * 0.1; });
  { const sign = board('Pédalos et canoës', '#2f7fe0', 3.4, 0.6); sign.position.set(JETEE.x, 2.6, JETEE.z1 + 0.1); sign.rotation.y = Math.PI; ctx.live.add(sign); for (const s of [-1, 1]) put(ctx.still, cyl(0.05, 0.06, 2.6, 8), paint('#9a6a3c'), [JETEE.x + s * 1.5, 1.3, JETEE.z1 + 0.1]); }
  const DEFS = { course: ['La course des bouées', 'Pagayez ensemble avec A : en même temps, le bateau file deux fois plus vite'], canards: ['La pêche aux canards', 'Ramassez les canards qui dérivent avant la fin du temps'], rythme: ['L’équipage parfait', 'Enchaînez vingt coups de pagaie parfaitement ensemble'] };
  const defi = (mode) => ({
    id: `pedalo-${mode}`, name: DEFS[mode][0], kind: 'monde', team: true, shared: true, verb: 'Pagayer', freeze: true, rule: DEFS[mode][1],
    buttons: [{ key: 'a', label: 'Pagayer' }], arrows: { left: 'Tourner à gauche', right: 'Tourner à droite', up: 'Encourager', down: 'Freiner' },
    result: (run) => (mode === 'course' ? `Bouées franchies : ${run.score}` : mode === 'canards' ? `Canards : ${run.score}` : `Coups ensemble : ${run.score}`),
    start(run) {
      ctx.rideau?.(); const s = partie(ctx, run, { fov: 60, stiff: 5 }), c = coque(set.opt('bateau'), set.opt('ton')), g = (s.boat = c.g), two = run.match?.players?.[1];
      s.ride = mount(ctx, run, g, { pose: c.paddle ? 'sit' : 'car', seat: c.seats[0] });
      if (two) { s.ride2 = mount(ctx, run, g, { pose: c.paddle ? 'sit' : 'car', seat: c.seats[1], player: two }); two.walk.vitrine = s.view; s.two = two; }
      else { s.mate = new Passenger(); s.mate.sitOn(g, { hairStyle: 'long', hair: '#3a2410', skin: '#b97a50', eyes: '#3a2410', shirt: '#2fbf8a', trim: '#fff7ef', pants: '#33294a', shoes: '#ffc531', belt: '#5a3520', cap: true, capColor: '#ff5d97', face: 'rond', build: 'normale', age: 'adulte', glasses: 'sans', beard: 'sans', voice: 'moyenne' }, c.paddle ? 'sit' : 'car'); s.mate.group.position.set(...c.seats[1]); applyStyle(s.mate.group); }
      s.riders = [s.ride.rider, s.ride2?.rider ?? s.mate]; if (c.paddle) s.paddles = [0, 1].map((i) => { const q = pagaie(); g.add(q); q.position.set(c.seats[i][0] + (i ? 0.62 : -0.62), 0.75, c.seats[i][2] + 0.35); return q; }); applyStyle(g);
      Object.assign(s, { c, x: BASE[0], z: BASE[1], yaw: 0, v: 0, turn: 0, strokes: [-9, -9], anim: [0, 0], beat: 1.15, clock: 1.6, combo: 0, gates: [], ducks: [] }); if (!two) run.lives = null;
      if (mode === 'course') { let a = 0, x = s.x, z = s.z; const n = set.opt('long'); for (let i = 0; i < n; i++) { a += run.rand(-0.75, 0.75) * (i ? 1 : 0.35); if (Math.hypot(x, z - 92) > 42) a = Math.atan2(-x, 92 - z) + run.rand(-0.4, 0.4); x += Math.sin(a) * 15; z = Math.max(44, z + Math.cos(a) * 15); const q = group(s.g, x, SEA, z, a); for (const e of [-1, 1]) { put(q, ball(0.55, 16, 11), paint(e < 0 ? '#e2475f' : '#2fbf6a', { rough: 0.3 }), [e * 3.4, 0.15, 0]); put(q, cone(0.3, 1.5, 10), paint('#fff7ef'), [e * 3.4, 1, 0]); put(q, ball(0.14, 9, 7), glow('#ffd23f', 1, 2.5), [e * 3.4, 1.85, 0]); } s.gates.push({ q, x, z, a }); } s.left = n * 9.5 * set.opt('temps'); }
      if (mode === 'canards') { for (let i = 0; i < set.opt('long') + 4; i++) { const q = group(s.g), y = paint(i % 5 ? '#ffd23f' : '#ff9ac8', { rough: 0.35 }); put(q, ball(0.42, 16, 12), y, [0, 0.15, 0], null, [1, 0.8, 1.25]); put(q, ball(0.27, 14, 10), y, [0, 0.62, 0.3]); put(q, cone(0.1, 0.22, 8), paint('#ff8a2a'), [0, 0.6, 0.62], [1.57, 0, 0]); for (const e of [-1, 1]) put(q, ball(0.045, 8, 6), paint('#201830'), [e * 0.14, 0.7, 0.5]); s.ducks.push({ q, x: run.rand(-38, 34), z: run.rand(52, 118), a: run.rand(0, 6.3) }); } s.left = (set.opt('long') + 4) * 8 * set.opt('temps'); }
      if (mode === 'rythme') s.left = 75 * set.opt('temps'); s.dress();
    },
    dir(run, way) { const s = run.s; if (way === 'left') s.push = 0.5; if (way === 'right') s.push = -0.5; if (way === 'down') s.v *= 0.5; if (way === 'up') { s.riders.forEach((r) => r.cheer()); sound.cheer?.(); } },
    action(run, cam, p) { coup(run, p === run.s.two ? 1 : 0); },
    button(run, key, p) { if (key === 'a') coup(run, p === run.s.two ? 1 : 0); },
    update(run, dt) { naviguer(run, dt, mode); },
    stop(run) { const s = run.s; if (!s || s.ended) return; s.ended = true; if (s.two) s.two.walk.vitrine = null; ctx.rideau?.(); s.fin(JETEE.x, 42, Math.PI); },
  });
  function coup(run, i) {
    const s = run.s, now = s.t, other = s.strokes[1 - i]; if (now - s.strokes[i] < 0.3) return; s.strokes[i] = now; s.anim[i] = 1;
    const off = Math.abs(now - other), near = s.two ? off < 0.24 : Math.min(Math.abs(s.clock), Math.abs(now - s.mateAt)) < 0.24;
    gicler(s, i); sound.hiss(0.22, { freq: 700, gain: 0.12 });
    if (near && !(s.paired > now - 0.35)) { s.paired = now; s.combo++; s.v += 1.9; sound.note(4 + (s.combo % 10), 0.14); cue(run, s.combo > 4 ? `Ensemble ! Série de ${s.combo}` : 'Ensemble !'); if (run.def.id === 'pedalo-rythme') run.score = Math.max(run.score, s.combo); if (s.combo % 10 === 0) ctx.confetti.burst(at.set(B.x + s.x, 2, B.z + s.z), 40, 6, 0.5, '#ffd23f'); }
    else s.v += 0.7;
    if (!s.two && !near) { s.combo = 0; cue(run, 'Attendez votre équipier : suivez l’anneau.'); }
  }
  function gicler(s, i) { const e = i ? 1 : -1, c = Math.cos(s.yaw), n = Math.sin(s.yaw); for (let k = 0; k < 9; k++) ctx.spray.emit(at.set(B.x + s.x + e * c * 1.1, SEA + 0.2, B.z + s.z - e * n * 1.1), v.set((Math.random() - 0.5) * 2 - n * 2, 1.6 + Math.random() * 1.6, (Math.random() - 0.5) * 2 - c * 2), '#eafaff', 0.7, 0.8); }
  function naviguer(run, dt, mode) {
    const s = run.s, e = set.opt('equipier'); s.t += dt; s.left -= dt;
    if (!s.two) { s.clock -= dt; if (s.clock <= 0) { s.mateAt = s.t; s.strokes[1] = s.t; s.anim[1] = 1; gicler(s, 1); s.v += 0.35; s.clock = s.beat * e.beat * (1 + (run.random() - 0.5) * e.flou * 2); if (s.t - s.strokes[0] > s.beat * 1.7) s.combo = 0; } }
    const a = s.ride.steer().x, b = s.ride2?.steer().x; s.push = (s.push ?? 0) * Math.exp(-dt * 2.5); const st = -(b === undefined ? a : (a + b) / 2) + s.push; s.turn = lerp(s.turn, st, Math.min(1, dt * 3)); s.yaw += s.turn * dt * (0.55 + Math.min(1, s.v / 4) * 0.75);
    s.v = clamp(s.v * Math.exp(-dt * 0.42), 0, 8.5); s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt; s.x = clamp(s.x, -56, 44); s.z = clamp(s.z, 42, 138);
    const y = SEA + 0.02 + houle(s.x, s.z, s.t) * 0.3, h = set.opt('mer'); s.ride.place(B.x + s.x, y, B.z + s.z, s.yaw, run.time); s.boat.rotation.set(Math.sin(s.t * 1.2) * 0.03 + h * 0.14 * Math.sin(s.t * 1.3) - s.v * 0.008, s.yaw, -s.turn * 0.1 + h * 0.16 * Math.sin(s.t + 1), 'YXZ'); s.ride2?.place(B.x + s.x, y, B.z + s.z, s.yaw, run.time); s.boat.rotation.set(Math.sin(s.t * 1.2) * 0.03 + h * 0.14 * Math.sin(s.t * 1.3), s.yaw, -s.turn * 0.1 + h * 0.16 * Math.sin(s.t + 1), 'YXZ'); s.mate?.update(run.time);
    s.riders.forEach((r, i) => { s.anim[i] = Math.max(0, s.anim[i] - dt * 2.2); const k = Math.sin(s.anim[i] * Math.PI); if (s.paddles) { const e2 = i ? 1 : -1; s.paddles[i].rotation.set(k * 1.1 - 0.35, 0, e2 * 0.35); s.paddles[i].position.z = s.c.seats[i][2] + 0.5 - k * 0.55; r.body.posture?.(0.5, 0, 0.1 + k * 0.28, 0, 0); r.body.hold?.(i ? 1 : 0, e2 * 0.5, 0.75, 0.42 - k * 0.3); r.body.hold?.(i ? 0 : 1, e2 * 0.3, 1.12, 0.38 - k * 0.15); } else for (let f = 0; f < 2; f++) r.body.foot?.(f, (f ? 1 : -1) * 0.13, 0.24 + Math.sin(s.t * (3 + s.v * 1.5) + f * Math.PI) * 0.1, 0.56 + Math.cos(s.t * (3 + s.v * 1.5) + f * Math.PI) * 0.1, 0.1); });
    if (s.v > 2 && Math.random() < dt * 18) ctx.spray.emit(at.set(B.x + s.x + Math.sin(s.yaw) * 2.2, SEA + 0.15, B.z + s.z + Math.cos(s.yaw) * 2.2), v.set((Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2), '#ffffff', 0.5, 0.8);
    const hx = Math.sin(s.yaw), hz = Math.cos(s.yaw); s.look(s.x - hx * 8.2, 4.4, s.z - hz * 8.2, s.x + hx * 5, 0.5, s.z + hz * 5);
    anneau(run, s);
    if (mode === 'course') { const q = s.gates[0]; if (q) { s.gates.forEach((o, i) => { o.q.scale.setScalar(i ? 0.8 : 1 + Math.sin(s.t * 4) * 0.06); o.q.position.y = SEA + houle(o.x, o.z, s.t) * 0.3; }); const dx = s.x - q.x, dz = s.z - q.z, deep = dx * Math.sin(q.a) + dz * Math.cos(q.a), side = dx * Math.cos(q.a) - dz * Math.sin(q.a); if (Math.abs(side) < 3.9 && Math.abs(deep) < 1.6) { run.score++; sound.star(); wipe(q.q); s.gates.shift(); s.v += 1; } } guide(run, s, s.gates[0]); if (!s.gates.length) return void run.end(true, `Parcours bouclé, ${Math.round(s.left)} s d’avance !`); }
    if (mode === 'canards') { for (const q of [...s.ducks]) { q.a += dt * 0.3; q.x += Math.sin(q.a) * dt * 0.5; q.z += Math.cos(q.a) * dt * 0.5; q.q.position.set(q.x, SEA + houle(q.x, q.z, s.t) * 0.3 + Math.sin(s.t * 2 + q.a) * 0.05, q.z); q.q.rotation.y = q.a; if (Math.hypot(q.x - s.x, q.z - s.z) < 2.3) { run.score++; sound.pop(); sound.note(6 + (run.score % 8), 0.12); wipe(q.q); s.ducks.splice(s.ducks.indexOf(q), 1); } } guide(run, s, [...s.ducks].sort((m, n) => Math.hypot(m.x - s.x, m.z - s.z) - Math.hypot(n.x - s.x, n.z - s.z))[0]); if (!s.ducks.length) return void run.end(true, 'Toute la famille est à bord !'); }
    if (mode === 'rythme' && run.score >= 20) return void run.end(true, 'Vous ramez comme une seule personne !');
    if (s.left <= 0) return void run.end(false, 'Le temps est écoulé.');
    run.status(mode === 'course' ? `Bouées : ${run.score} sur ${set.opt('long')}` : mode === 'canards' ? `Canards : ${run.score} sur ${set.opt('long') + 4}` : `Série : ${s.combo} sur 20`, `${Math.ceil(s.left)} s`);
    if (s.t < 2) cue(run, s.two ? 'Appuyez tous les deux sur A en même temps.' : 'Appuyez sur A quand l’anneau se referme.');
  }
  // L'anneau : il se referme au moment exact où l'équipier pagaie.
  function anneau(run, s) { if (!s.hoop) { s.hoop = group(s.g); put(s.hoop, ring(1, 0.05, 44), glow('#ffe14a', 1.2, 2.5)); s.core = group(s.g); put(s.core, ring(1, 0.09, 44), glow('#ffffff', 0.9, 2)); applyStyle(s.hoop); applyStyle(s.core); } s.hoop.visible = !s.two; s.core.visible = true; s.core.position.set(s.x, SEA + 0.12, s.z); s.core.scale.setScalar(2.5); const k = s.two ? 1 : 2.5 + clamp(s.clock / (s.beat * set.opt('equipier').beat), 0, 1) * 2.8; s.hoop.position.set(s.x, SEA + 0.14, s.z); s.hoop.scale.setScalar(k); }
  function guide(run, s, q) { if (!q) { if (s.arrow) s.arrow.visible = false; return; } if (!s.arrow) { s.arrow = group(s.g); put(s.arrow, cone(0.32, 0.9, 4), glow('#ffcf3a', 1.1, 2.4), [0, 0, 0], [1.57, 0, 0], [1, 1, 0.5]); applyStyle(s.arrow); } const a = Math.atan2(q.x - s.x, q.z - s.z); s.arrow.visible = true; s.arrow.position.set(s.x + Math.sin(a) * 3.3, 1.1, s.z + Math.cos(a) * 3.3); s.arrow.rotation.y = a; }
  Object.assign(set, attraction(ctx, {
    id: 'pedalo', name: 'Le pédalo et le canoë', at: [JETEE.x, 42, 2.2], label: 'Monter à bord', verb: 'Embarquer',
    settings: [['bateau', 'Bateau', BATEAUX], ['ton', 'Couleur', TONS], ['mer', 'Mer', MERS, 1], ['equipier', 'Équipier', EQUIPIERS], ['long', 'Parcours', LONG, 1], ['temps', 'Temps', TEMPS, 1]],
    defis: ['course', 'canards', 'rythme'].map(defi), onSet: (k) => { if (k === 'bateau' || k === 'ton') amarrer(); },
    gestes: () => ({ up: { label: 'Faire tanguer', run: () => { sound.splash?.(); dock.userData.rock = 2; ctx.say('Le bateau danse sur l’eau.'); } }, down: { label: 'Un bateau au hasard', run: () => { set.chosen.bateau = Math.floor(Math.random() * BATEAUX.length); set.chosen.ton = Math.floor(Math.random() * TONS.length); amarrer(); ctx.say(`${BATEAUX[set.chosen.bateau][0]}.`); } } }),
    apercu: survol(ctx, { around: () => ({ x: B.x + JETEE.x + 4, y: 0.7, z: B.z + 43, far: 6.6, high: 2.2, from: 1.2, span: 1.1 }) }),
  }));
  amarrer(); void sol;
}
