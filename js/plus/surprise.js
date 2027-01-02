// Deux manèges à secrets : le Manège Surprise (12), dont tout est tiré au hasard à chaque départ, et le
// Double Tourbillon (19), deux étages que chaque joueur règle à sa façon.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { PLUS } from '../layout.js';
import { glow, cloth, ball, cone, ring, beam } from '../park/kit.js';
import { signpost, fence } from '../park/attractions.js';
import { paint, box, cyl, put, group, bake, gold, white, dark, chrome, wood, COLORS, neighbour, seatAt, secondSeat, ease, pick, clamp } from './outils.js';

const tmp = new THREE.Vector3();
const TAU = Math.PI * 2;

// ---------- Les véhicules ----------
// Tous se regardent vers +z ; l'assise est à la même hauteur dans chacun.
export const ENGINS = [
  ['soucoupe', (g, c) => {
    put(g, ball(1.25, 24, 14), paint('#c9d2e4', { rough: 0.2, metal: 0.7 }), [0, 0.05, 0], null, [1, 0.3, 1]);
    put(g, ring(1.22, 0.1, 36), paint(c), [0, 0.1, 0]);
    for (let i = 0; i < 8; i++) put(g, ball(0.1, 8, 6), glow('#ffe27a', 1.1, 2.4), [Math.sin((i / 8) * TAU) * 1.2, 0.02, Math.cos((i / 8) * TAU) * 1.2]);
  }],
  ['petit gâteau', (g, c) => {
    put(g, cyl(1.02, 0.72, 0.8, 20), cloth('#c98a50', '#8a5a2c', 20), [0, -0.1, 0]);
    put(g, new THREE.TorusGeometry(0.98, 0.24, 12, 30).rotateX(Math.PI / 2), paint(c, { rough: 0.5 }), [0, 0.38, 0]);
    for (let i = 0; i < 14; i++) put(g, box(0.05, 0.05, 0.16), paint(COLORS[i % 6]), [Math.sin(i * 1.9) * 1.06, 0.58, Math.cos(i * 1.9) * 1.06], [0, i, 0]);
    put(g, ball(0.2, 12, 10), paint('#e2202f', { rough: 0.2 }), [0, 0.72, -1.02]);
  }],
  ['requin', (g, c) => {
    put(g, ball(1, 22, 14), paint(c === '#e2475f' ? '#5b7fa6' : c, { rough: 0.35 }), [0, 0, 0.1], null, [0.85, 0.55, 1.75]);
    put(g, ball(0.9, 18, 12), white(), [0, -0.16, 0.25], null, [0.78, 0.42, 1.6]);
    put(g, cone(0.34, 0.9, 4), paint('#48688c'), [0, 0.7, -0.9], [-0.35, 0.78, 0]);
    put(g, cone(0.4, 1, 4), paint('#48688c'), [0, 0.25, -1.8], [-0.9, 0.78, 0]);
    for (const s of [-1, 1]) put(g, ball(0.13, 10, 8), dark(), [s * 0.48, 0.24, 1.35]), put(g, cone(0.26, 0.9, 4), paint('#48688c'), [s * 0.95, -0.1, 0.1], [0, 0, s * -1.9]);
  }],
  ['citrouille', (g, c) => {
    for (let i = 0; i < 8; i++) put(g, ball(0.55, 14, 10), paint(i % 2 ? '#ff8a2a' : '#f2741a', { rough: 0.5 }), [Math.sin((i / 8) * TAU) * 0.62, 0, Math.cos((i / 8) * TAU) * 0.62], null, [1, 1.1, 1]);
    put(g, cyl(0.1, 0.16, 0.5, 8), paint('#3f8a3a'), [0, 0.62, -1.05], [-0.4, 0, 0]);
    for (const s of [-0.3, 0.3]) put(g, cone(0.14, 0.24, 3), glow('#ffe27a', 1, 2.6), [s, 0.12, 1.12]);
    put(g, box(0.6, 0.1, 0.1), glow('#ffe27a', 1, 2.6), [0, -0.16, 1.14]);
    void c;
  }],
  ['nuage', (g) => {
    for (const [x, y, z, r] of [[0, 0, 0, 0.85], [0.75, -0.05, 0.2, 0.6], [-0.75, -0.05, 0.1, 0.62], [0.2, 0, 0.8, 0.6], [-0.3, 0.05, -0.8, 0.62], [0.45, 0.02, -0.7, 0.52]]) put(g, ball(r, 16, 12), paint('#ffffff', { rough: 1 }), [x, y - 0.12, z], null, [1, 0.72, 1]);
    put(g, new THREE.TorusGeometry(1.1, 0.07, 8, 30, Math.PI), glow('#ff8ad0', 0.9, 2), [0, 0.1, -1.1]);
    put(g, new THREE.TorusGeometry(0.97, 0.07, 8, 30, Math.PI), glow('#ffe27a', 0.9, 2), [0, 0.1, -1.1]);
    put(g, new THREE.TorusGeometry(0.84, 0.07, 8, 30, Math.PI), glow('#8fe8ff', 0.9, 2), [0, 0.1, -1.1]);
  }],
  ['fusée', (g, c) => {
    put(g, cyl(0.78, 0.78, 2, 20).rotateX(Math.PI / 2), white(), [0, 0, 0]);
    put(g, cone(0.78, 1.1, 20).rotateX(Math.PI / 2), paint(c, { rough: 0.3 }), [0, 0, 1.52]);
    for (const a of [0, 2.1, 4.2]) put(g, box(0.1, 0.9, 0.8), paint(c), [Math.sin(a) * 0.95, Math.cos(a) * 0.95, -0.85], [0, 0, -a]);
    put(g, cone(0.5, 0.9, 14).rotateX(-Math.PI / 2), glow('#ff9a3c', 1.2, 2.6), [0, 0, -1.4]);
  }],
  ['tortue', (g, c) => {
    put(g, ball(1.1, 20, 14), paint('#3f8a4f', { rough: 0.6 }), [0, 0.02, 0], null, [1, 0.5, 1.15]);
    for (let i = 0; i < 7; i++) put(g, ball(0.26, 8, 6), paint('#67b46a'), [Math.sin(i * 0.9) * 0.9, 0.24, Math.cos(i * 0.9) * 1], null, [1, 0.4, 1]);
    put(g, ball(0.4, 14, 10), paint('#8fd07a'), [0, 0.18, 1.42]);
    for (const s of [-1, 1]) put(g, ball(0.09, 8, 6), dark(), [s * 0.2, 0.32, 1.74]), put(g, ball(0.36, 10, 8), paint('#8fd07a'), [s * 1, -0.2, 0.75], null, [1, 0.35, 1.3]), put(g, ball(0.3, 10, 8), paint('#8fd07a'), [s * 0.95, -0.2, -0.8], null, [1, 0.35, 1.3]);
    void c;
  }],
  ['tapis volant', (g, c) => {
    put(g, box(1.9, 0.1, 2.5, 0.04), paint(c, { rough: 0.95 }), [0, 0.05, 0]);
    put(g, box(1.6, 0.12, 2.2, 0.04), paint('#ffd23f', { rough: 0.95 }), [0, 0.05, 0]);
    put(g, box(1.3, 0.14, 1.9, 0.04), paint(c, { rough: 0.95 }), [0, 0.05, 0]);
    for (const s of [-1, 1]) for (const k of [-1, 1]) put(g, ball(0.13, 8, 6), gold(), [s * 0.95, 0.02, k * 1.25]);
  }],
];

// Une nacelle qui peut prendre la forme de n'importe quel véhicule, avec ses deux fauteuils.
function nacelle(parent, n, looks) {
  const g = group(parent), rise = group(g);
  const shapes = ENGINS.map(([, make]) => {
    const s = group(rise);
    make(s, COLORS[n % COLORS.length]);
    bake(s);
    s.visible = false;
    return s;
  });
  const bench = group(rise);
  put(bench, box(1.5, 0.14, 0.7, 0.06), dark(), [0, 0.42, -0.2]);
  for (const s of [-0.38, 0.38]) put(bench, box(0.64, 0.7, 0.14, 0.06), paint(COLORS[(n + 1) % 6], { rough: 0.3 }), [s, 0.8, -0.55]);
  bake(bench);
  const mates = [-0.38, 0.38].map((x) => { const m = group(rise); neighbour(m, x, 0.5, -0.16); return m; });
  const pod = { g, rise, mates, wear(i) { shapes.forEach((s, k) => (s.visible = k === i)); applyStyle(rise); } };
  pod.wear(looks);
  return pod;
}
const place = (pod, x) => seatAt(pod.rise, x, 0.02, -0.16);

const base = (id, name, spot, extra) => ({
  id, name, pose: 'sit', spot, places: 1, placeName: 'Place', distance: 11, eyeHeight: 1.45, eyeAhead: 0.3, roll: 0.5, boost: true, starts: true, climbs: true, speed: 0,
  board() { return 0; }, place() {}, leave() {}, ...extra,
});

// ---------- 12. Le Manège Surprise ----------
// Chaque mouvement donne, pour une nacelle à l'angle « a » : hauteur, rayon, roulis, tangage, vrille.
const MOUVEMENTS = [
  ['ronde tranquille', () => ({ y: 0.5 })],
  ['grandes vagues', (t, a) => ({ y: 0.5 + Math.sin(a * 2 + t * 1.5) * 0.45, pitch: -Math.cos(a * 2 + t * 1.5) * 0.35 })],
  ['toupie folle', (t) => ({ y: 0.45, yaw: t * 3.4 })],
  ['montagnes russes', (t, a) => ({ y: 0.5 + Math.sin(t * 0.9) * 0.3 + Math.sin(a * 3 + t * 2.2) * 0.2, pitch: -Math.cos(a * 3 + t * 2.2) * 0.4 })],
  ['grande roue penchée', (t, a) => ({ y: 0.5 + Math.sin(a) * 0.5, roll: Math.cos(a) * 0.5 })],
  ['marche arrière', (t, a) => ({ y: 0.45 + Math.sin(t * 0.8 + a) * 0.25, way: -1.15 })],
  ['ressort géant', (t) => ({ y: 0.1 + Math.abs(Math.sin(t * 1.25)) * 0.9 })],
  ['fleur qui s’ouvre', (t) => ({ y: 0.25 + 0.55 * (0.5 - 0.5 * Math.cos(t * 0.7)), far: 1 + 0.55 * (0.5 - 0.5 * Math.cos(t * 0.7)), roll: -0.5 * (0.5 - 0.5 * Math.cos(t * 0.7)) })],
  ['zigzag', (t, a) => ({ y: 0.5 + Math.sin(a * 5 + t * 3) * 0.18, roll: Math.sin(t * 2.6) * 0.55, yaw: Math.sin(t * 2.6) * 0.7 })],
];
const HAUTEURS = [['tout près du sol', 2.5], ['un étage', 6], ['un arbre', 11], ['un immeuble', 19], ['un gratte-ciel', 34]];
const MUSIQUES = ['carrousel', 'musette', 'turbo', 'comptine', 'envol', 'marins', 'feerie', 'jungle'];

export function manegeSurprise(ctx) {
  const still = group(ctx.still), { x, z } = PLUS.surprise;
  put(still, cyl(3.1, 3.5, 0.5, 36), paint('#5b2f9e'), [x, 0.25, z]);
  put(still, ring(3.1, 0.12, 44), gold(), [x, 0.52, z]);
  // Le mât monte avec les nacelles ; un point d'interrogation tourne au sommet.
  const wheel = group(ctx.moving, x, 0, z), mast = group(wheel), crown = group(wheel), arms = [];
  put(mast, cyl(0.5, 0.75, 1, 20).translate(0, 0.5, 0), cloth('#ffb52e', '#e2475f', 10), [0, 0, 0]);
  put(crown, cone(2.1, 1.5, 24), cloth('#8b4fc4', '#ffd23f', 16), [0, 1.5, 0]);
  put(crown, cyl(1.1, 1.1, 0.5, 24), gold(), [0, 0.5, 0]);
  put(crown, new THREE.TorusGeometry(0.5, 0.16, 10, 26, Math.PI * 1.45), glow('#ffe27a', 1.2, 2.6), [0, 3.4, 0], [0, 0, -0.75]);
  put(crown, cyl(0.16, 0.16, 0.5, 10), glow('#ffe27a', 1.2, 2.6), [0, 2.72, 0]);
  put(crown, ball(0.2, 12, 10), glow('#ffe27a', 1.2, 2.6), [0, 2.3, 0]);
  const draw = { engin: 0, geste: 1, haut: 2, music: 0, sens: 1 };
  const pods = Array.from({ length: 6 }, (_, n) => {
    const arm = put(wheel, cyl(0.13, 0.2, 1, 10).rotateX(Math.PI / 2).translate(0, 0, 0.5), chrome(), [0, 0, 0]);
    arms.push(arm);
    return nacelle(wheel, n, 0);
  });
  const spot = { x: x + PLUS.surprise.sx, z: z + PLUS.surprise.sz };
  signpost(ctx.root, still, spot.x - 2.4, spot.z + 0.6, 'Le Manège Surprise', '#8b4fc4', Math.atan2(spot.x - x, spot.z - z));
  ctx.solids.push({ x, z, r: 3.6, tall: 6 });
  const seats = [place(pods[0], -0.38), place(pods[0], 0.38)];
  const opt = (id) => ride.options.find((o) => o.id === id).at;
  const roll = (say = true) => {
    const free = (id, n, was) => { if (opt(id)) return opt(id) - 1; let v; do v = Math.floor(Math.random() * n); while (v === was && n > 1); return v; };
    draw.engin = free('engin', ENGINS.length, draw.engin);
    draw.geste = free('geste', MOUVEMENTS.length, draw.geste);
    draw.haut = free('haut', HAUTEURS.length, draw.haut);
    draw.music = Math.floor(Math.random() * MUSIQUES.length);
    draw.sens = Math.random() < 0.5 ? -1 : 1;
    ride.music = MUSIQUES[draw.music];
    for (const p of pods) p.wear(draw.engin);
    [0, 4, 7, 11, 16].forEach((n, i) => sound.note(n + draw.geste, 0.12, i * 0.07));
    const at = pods[0].rise.getWorldPosition(tmp);
    ctx.effects.confetti.burst(at, 50, 4, 0.5);
    if (say) ctx.events.say(ride, `Tirage : ${ENGINS[draw.engin][0]}, ${MOUVEMENTS[draw.geste][0]}, ${HAUTEURS[draw.haut][0]} !`);
  };
  let turn = 0, speed = 0.3, high = 2, age = 0, next = 0;
  const now = pods.map(() => ({ y: 0.5, far: 1, roll: 0, pitch: 0, yaw: 0 }));
  const ride = base('surprise', 'Le Manège Surprise', spot, {
    seat: seats[0], centre: new THREE.Vector3(x, 0, z), actName: 'Nouveau tirage', tip: 'Le bouton d’action change tout en plein vol.',
    board() { age = 0; roll(); next = [1e9, 25, 12, 6, 1e9][opt('tirage')]; return 0; },
    leave() { this.music = undefined; },
    second() { return secondSeat(pods[0].rise, 0.38, 0.02, -0.16, pods[0].mates[1]); },
    act() { roll(); },
  });
  ride.options = [
    { id: 'tirage', title: 'Nouveau tirage', names: ['à chaque départ', 'toutes les 25 secondes', 'toutes les 12 secondes', 'toutes les 6 secondes', 'seulement au bouton'], at: 1, usual: 1, set: (i) => (next = age + [1e9, 25, 12, 6, 1e9][i]) },
    { id: 'engin', title: 'Véhicule', names: ['surprise', ...ENGINS.map((e) => e[0])], at: 0, usual: 0, set: (i) => { if (i) (draw.engin = i - 1), pods.forEach((p) => p.wear(i - 1)); } },
    { id: 'geste', title: 'Mouvement', names: ['surprise', ...MOUVEMENTS.map((e) => e[0])], at: 0, usual: 0, set: (i) => { if (i) draw.geste = i - 1; } },
    { id: 'haut', title: 'Hauteur', names: ['surprise', ...HAUTEURS.map((e) => `${e[0]}, ${e[1]} m`.replace('.', ','))], at: 0, usual: 0, set: (i) => { if (i) draw.haut = i - 1; } },
  ];
  pods[0].mates[0].visible = false;
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), entry = on.get(ride), go = mine && !ride.waiting;
    if (go) {
      age += dt;
      if (age > next) (next = age + [1e9, 25, 12, 6, 1e9][opt('tirage')]), roll();
    }
    const move = MOUVEMENTS[mine ? draw.geste : 1][1];
    const top = mine ? HAUTEURS[draw.haut][1] : 3.2;
    high = ease(high, go ? top : mine ? 1.2 : 3.2, dt, 0.7);
    speed = ease(speed, mine ? (go ? (entry.boost ? 1.9 : 0.95) * Math.min(2.4, ride.rate) * draw.sens : 0) : 0.28, dt, 0.8);
    turn += speed * dt * (move(time, 0).way ?? 1);
    wheel.rotation.y = turn;
    const R = 5.2 + Math.min(2.4, high * 0.07);
    mast.scale.y = Math.max(2.4, high * 0.5 + 1.6);
    crown.position.y = mast.scale.y - 0.4;
    crown.children[0].rotation.y = -turn * 2;
    pods.forEach((p, n) => {
      const a = (n / 6) * TAU, want = move(time, a), c = now[n], k = go || !mine ? 1 : 0;
      c.y = ease(c.y, want.y ?? 0.5, dt, 4);
      c.far = ease(c.far, want.far ?? 1, dt, 2);
      c.roll = ease(c.roll, (want.roll ?? 0) * k, dt, 4);
      c.pitch = ease(c.pitch, (want.pitch ?? 0) * k, dt, 4);
      c.yaw = want.yaw === undefined ? ease(Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)), 0, dt, 2) : want.yaw * k;
      const r = R * Math.min(c.far, 1.35), y = 0.9 + high * c.y;
      p.g.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      p.g.rotation.y = a + (Math.sign(speed || 1) * Math.PI) / 2;
      p.rise.rotation.set(c.pitch, c.yaw, c.roll);
      // Le bras relie le mât à la nacelle, quelle que soit sa hauteur.
      const arm = arms[n], from = crown.position.y + 0.5;
      arm.position.set(0, from, 0);
      arm.lookAt(p.g.getWorldPosition(tmp));
      arm.scale.z = Math.hypot(r, y - from);
    });
    pods[0].mates[0].visible = !mine;
    ride.speed = Math.abs(speed) * R;
  });
  ctx.rides.push(ride);
}

// ---------- 19. Le Double Tourbillon ----------
const DANSES = [
  ['ronde', () => ({})],
  ['vagues', (t, a) => ({ y: Math.sin(a * 2 + t * 2) * 0.8, pitch: -Math.cos(a * 2 + t * 2) * 0.3 })],
  ['toupie', (t) => ({ yaw: t * 3 })],
  ['ressort', (t, a) => ({ y: Math.abs(Math.sin(t * 2.2 + (a > 3 ? 1.5 : 0))) * 1.3 })],
  ['serpent', (t, a) => ({ y: Math.sin(a + t * 1.4) * 0.9, roll: Math.sin(a * 2 + t * 2) * 0.35, yaw: Math.sin(t * 2 + a) * 0.5 })],
  ['soleil penché', (t, a, tilt) => ({ y: Math.sin(a) * 1.5 * tilt, roll: Math.cos(a) * 0.35 })],
];
const ALLURES = [['très lente', 0.35], ['lente', 0.65], ['normale', 1], ['rapide', 1.6], ['folle', 2.4]];

export function doubleTourbillon(ctx) {
  const still = group(ctx.still), { x, z } = PLUS.double;
  put(still, cyl(6.9, 7.2, 0.4, 44), paint('#12586b'), [x, 0.2, z]);
  put(still, ring(6.9, 0.12, 60), gold(), [x, 0.42, z]);
  put(still, cyl(0.9, 1.3, 12.5, 24), cloth('#17a8d8', '#fff4e4', 12), [x, 6.2, z]);
  const top = group(ctx.moving, x, 12.6, z);
  put(top, cone(6.6, 2.6, 32), cloth('#17a8d8', '#ffd23f', 24), [0, 1.3, 0]);
  put(top, ring(6.5, 0.16, 48), gold(), [0, 0, 0]);
  put(top, ball(0.5), glow('#ffd23f', 1.2, 2.6), [0, 3, 0]);
  for (let i = 0; i < 20; i++) put(top, ball(0.14, 8, 6), glow(COLORS[i % 6], 1, 2.6), [Math.sin((i / 20) * TAU) * 6.5, -0.2, Math.cos((i / 20) * TAU) * 6.5]);
  bake(top);
  const spot = { x: x + PLUS.double.sx, z: z + PLUS.double.sz };
  signpost(ctx.root, still, spot.x - 2.4, spot.z + 0.6, 'Le Double Tourbillon', '#17a8d8', Math.atan2(spot.x - x, spot.z - z));
  ctx.solids.push({ x, z, r: 7.1, tall: 12 });
  const floors = [0, 1].map((k) => {
    const g = group(ctx.moving, x, 0, z), plate = group(g);
    put(plate, cyl(5.9, 5.9, 0.22, 40), paint(k ? '#ffb52e' : '#e2475f'), [0, -0.5, 0]);
    put(plate, ring(5.9, 0.14, 50), white(), [0, -0.38, 0]);
    for (let i = 0; i < 12; i++) put(plate, ball(0.13, 8, 6), glow(k ? '#ff8ad0' : '#ffe27a', 1, 2.4), [Math.sin((i / 12) * TAU) * 5.9, -0.5, Math.cos((i / 12) * TAU) * 5.9]);
    bake(plate);
    const pods = Array.from({ length: 5 }, (_, n) => nacelle(g, n + k * 2, k ? 3 : 0));
    return { g, pods, turn: k, speed: 0, dance: k ? 2 : 1, pace: 2, engine: k ? 3 : 0, lift: 0, tilt: 0, home: k ? 7.4 : 1.6, rank: k };
  });
  const seat = place(floors[0].pods[0], -0.38), mate = place(floors[1].pods[0], -0.38);
  const names = (k) => (k ? 'l’étage du haut' : 'l’étage du bas');
  const dance = (k) => {
    const f = floors[k];
    f.dance = (f.dance + 1) % DANSES.length;
    const o = ride.options.find((v) => v.id === `danse${k}`);
    o.at = f.dance;
    sound.marimba(8 + f.dance * 2, 0.16);
    ctx.events.say(ride, `Pour ${names(k)} : ${DANSES[f.dance][0]} !`);
  };
  const hud = (k) => `${k ? 'Étage du haut' : 'Étage du bas'} : ${DANSES[floors[k].dance][0]}`;
  const ride = base('double', 'Le Double Tourbillon', spot, {
    seat, centre: new THREE.Vector3(x, 0, z), distance: 10, actName: 'Changer de danse',
    tip: 'Stick à gauche ou à droite : votre étage accélère ou repart dans l’autre sens. En haut, en bas : il monte ou s’incline.',
    hud: () => hud(0),
    board() { floors[0].lift = 0; return 0; },
    second() {
      const p = floors[1].pods[0];
      return {
        seat: mate, hud: () => hud(1),
        board() { p.mates[0].visible = false; }, leave() { p.mates[0].visible = true; }, rehide() { p.mates[0].visible = false; },
        act() { dance(1); },
      };
    },
    act() { dance(0); },
  });
  ride.options = floors.flatMap((f, k) => [
    { id: `danse${k}`, title: k ? 'Danse du haut' : 'Danse du bas', names: DANSES.map((d) => d[0]), at: f.dance, usual: f.dance, set: (i) => (f.dance = i) },
    { id: `allure${k}`, title: k ? 'Allure du haut' : 'Allure du bas', names: ALLURES.map((d) => d[0]), at: 2, usual: 2, set: (i) => (f.pace = i) },
    { id: `engin${k}`, title: k ? 'Véhicules du haut' : 'Véhicules du bas', names: ENGINS.map((d) => d[0]), at: f.engine, usual: f.engine, set: (i) => f.pods.forEach((p) => p.wear(i)) },
  ]);
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), entry = on.get(ride), go = mine && !ride.waiting;
    top.rotation.y = time * 0.2;
    floors.forEach((f, k) => {
      const ctl = entry?.[k ? 'duo' : 'main'];
      f.way = ctl && Math.abs(ctl.x) > 0.3 ? Math.sign(-ctl.x) : f.way ?? (k ? -1 : 1);
      const push = ctl ? Math.abs(ctl.x) : 0;
      const want = mine ? (go ? f.way * ALLURES[f.pace][1] * (0.7 + push * 0.9) * (ctl?.boost ? 2 : 1) * Math.min(2, ride.rate) : 0) : k ? -0.3 : 0.3;
      f.speed = ease(f.speed, want, dt, 0.9);
      f.turn += f.speed * dt;
      // En haut, en bas : l'étage monte un peu, sans jamais toucher l'autre.
      f.lift = ease(f.lift, go && ctl ? clamp(ctl.y, -0.4, 1) * 2 : 0, dt, 1.2);
      f.tilt = ease(f.tilt, go && f.dance === 5 ? 1 : 0, dt, 1);
      f.g.position.y = f.home + Math.max(-0.5, f.lift);
      f.g.rotation.y = f.turn;
      f.pods.forEach((p, n) => {
        const a = (n / 5) * TAU, v = DANSES[f.dance][1](time, a, 1), c = (p.now ??= { y: 0, pitch: 0, roll: 0, yaw: 0 }), q = go ? 1 : 0;
        c.y = ease(c.y, Math.max(-0.1, (v.y ?? 0) + (f.dance === 1 || f.dance === 4 ? 0.9 : f.dance === 5 ? 1.5 : 0)) * q, dt, 5);
        c.pitch = ease(c.pitch, (v.pitch ?? 0) * q, dt, 5);
        c.roll = ease(c.roll, (v.roll ?? 0) * q, dt, 5);
        c.yaw = v.yaw === undefined || !q ? ease(Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)), 0, dt, 2) : v.yaw;
        p.g.position.set(Math.sin(a) * 4.5, c.y, Math.cos(a) * 4.5);
        p.g.rotation.y = a + Math.PI / 2 + (f.speed < -0.05 ? Math.PI : 0);
        p.rise.rotation.set(c.pitch, c.yaw, c.roll);
      });
    });
    floors[0].pods[0].mates[0].visible = !(entry?.main);
    ride.speed = Math.abs(floors[0].speed) * 4.5;
  });
  ctx.rides.push(ride);
  void fence; void beam; void wood; void pick;
}
