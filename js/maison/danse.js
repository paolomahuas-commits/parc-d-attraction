// 39. Le studio de danse : huit mouvements à choisir parmi douze, une musique, une scène ; puis on la joue
// en public, on l'apprend à un ami, ou l'on se mesure à un danseur.
import { THREE, applyStyle, mat } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, cone, ball, ring, put, group, board } from '../park/kit.js';
import { Passenger } from '../boats/passenger.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { dressDouble, undressDouble } from '../hiver/tenue.js';
import { AIRS } from '../baie/barbecue.js';
import { bande, orchestre } from '../baie/rythme.js';
import { M, attraction, survol, partie, mount, cue, clamp, wipe, reprendre } from './lieu.js';

const AT = [20, 12.5], K = [20, 20], TAU = Math.PI * 2, F = { left: '←', up: '↑', right: '→', down: '↓' };
const both = (fn) => { fn(0, -1); fn(1, 1); };
// Douze mouvements : deux flèches chacun, et une pose qui va de 0 à 1 pendant le temps « u ».
export const PAS = [
  ['Le disco', { code: ['up', 'right'], pose(b, u) { const k = Math.sin(u * TAU); b.posture(0.88, 0, 0, k * 0.3, k * 0.12); b.hand(1, 0.25 + 0.3 * Math.max(0, k), 1.2 + 0.75 * Math.max(0, k), 0.15); b.hand(0, -0.25, 0.95, 0.12); } }],
  ['La vague', { code: ['left', 'right'], pose(b, u) { b.posture(0.9, 0, 0, 0, Math.sin(u * TAU) * 0.15); both((i, s) => b.hand(i, s * 0.66, 1.35 + Math.sin(u * TAU + s * 1.4) * 0.32, 0.08)); } }],
  ['Le robot', { code: ['up', 'down'], pose(b, u) { const k = u < 0.5 ? 1 : -1; b.posture(0.9, 0, 0, k * 0.35, 0); b.hand(0, -0.36, k > 0 ? 1.6 : 0.95, 0.3); b.hand(1, 0.36, k > 0 ? 0.95 : 1.6, 0.3); } }],
  ['Le saut étoile', { code: ['up', 'up'], lift: 0.6, pose(b, u) { const e = Math.sin(u * Math.PI); b.posture(0.92, 0, 0, 0, 0); both((i, s) => { b.hand(i, s * (0.3 + 0.42 * e), 1 + 0.85 * e, 0.05); b.foot(i, s * (0.08 + 0.42 * e), 0.05, 0); }); } }],
  ['La toupie', { code: ['right', 'right'], turn: 1, pose(b) { b.posture(0.92, 0, 0, 0, 0); both((i, s) => b.hand(i, s * 0.17, 1.22, 0.24)); b.foot(1, 0.08, 0.25, 0.02); } }],
  ['Le canard', { code: ['down', 'left'], pose(b, u) { const k = Math.abs(Math.sin(u * TAU)); b.posture(0.7, 0, 0.25, 0, Math.sin(u * TAU) * 0.18); both((i, s) => b.hand(i, s * (0.3 + 0.22 * k), 1.1 + 0.16 * k, 0.02)); } }],
  ['Le rock', { code: ['left', 'up'], pose(b, u) { const k = Math.sin(u * TAU); b.posture(0.84, 0, 0.1, -k * 0.35, 0); b.hand(0, -0.42, 1.35, 0.25); b.hand(1, 0.1 + k * 0.1, 0.9 + k * 0.14, 0.25); b.foot(1, 0.12, 0.05 + 0.3 * Math.max(0, k), 0.34 * Math.max(0, k)); } }],
  ['Le serpent', { code: ['down', 'down'], pose(b, u) { const e = Math.sin(u * Math.PI); b.posture(0.92 - 0.36 * e, 0, 0.1, Math.sin(u * TAU) * 0.5, 0); both((i) => b.hand(i, Math.sin(u * TAU) * 0.15 + (i - 0.5) * 0.06, 1.85 - 0.3 * e, 0.06)); } }],
  ['Le moulin', { code: ['right', 'down'], pose(b, u) { b.posture(0.9, 0, 0, 0, 0); both((i, s) => b.hand(i, s * 0.25 + Math.cos(u * TAU + i * Math.PI) * 0.42, 1.35 + Math.sin(u * TAU + i * Math.PI) * 0.45, 0.14)); } }],
  ['Le lancer de jambe', { code: ['left', 'left'], pose(b, u) { const k = Math.sin(u * TAU), d = k > 0 ? 1 : 0, e = Math.abs(k); b.posture(0.92, 0, -0.1 * e, 0, 0); b.foot(d, (d ? 1 : -1) * 0.1, 0.05 + 0.75 * e, 0.62 * e); both((i, s) => b.hand(i, s * 0.55, 1.15, 0.05)); } }],
  ['La révérence', { code: ['right', 'up'], pose(b, u) { const e = Math.sin(u * Math.PI); b.posture(0.9 - 0.14 * e, -0.08 * e, 0.75 * e, 0, 0); b.hand(0, -0.3 - 0.3 * e, 1, -0.1 * e); b.hand(1, 0.25 - 0.1 * e, 1 - 0.1 * e, 0.2); b.foot(1, 0.12, 0.05, 0.3 * e); } }],
  ['Le cœur', { code: ['down', 'up'], pose(b, u) { const e = Math.sin(u * Math.PI); b.posture(0.9 - 0.05 * Math.abs(Math.sin(u * TAU * 2)), 0, 0, 0, Math.sin(u * TAU) * 0.1); both((i, s) => b.hand(i, s * (0.3 - 0.25 * e), 1 + 0.85 * e, 0.12)); } }],
];
const SCENES = [['Studio aux miroirs', 'miroirs'], ['Boîte de nuit', 'disco'], ['Théâtre', 'theatre'], ['Sur la lune', 'lune'], ['Jardin japonais', 'japon'], ['Rue en fête', 'rue'], ['Scène de glace', 'glace']];
const TEMPOS = [['Tout doux', 0.7], ['Tranquille', 0.85], ['Normal', 1], ['Rapide', 1.2], ['Endiablé', 1.45]], LUMIERES = [['Arc-en-ciel', ['#ff5d97', '#ffc531', '#2fd0a0', '#4aa8ff']], ['Rose et or', ['#ff5d97', '#ffc531', '#ff9ad0', '#fff0c0']], ['Glacier', ['#8fe0ff', '#4aa8ff', '#ffffff', '#b0c8ff']], ['Forêt', ['#5fe08a', '#c8f060', '#2fbf8a', '#ffe98a']], ['Volcan', ['#ff5a2a', '#ffb13a', '#ff2a4a', '#ffd98a']], ['Mystère', ['#9a5fe0', '#ff5dd0', '#4a3fd0', '#5fe0ff']]];

export function danse(ctx) {
  const set = {}, at = new THREE.Vector3(), decor = group(ctx.live, K[0], 0, K[1]), blanc = paint('#fff7ef', { rough: 0.6 }), or = paint('#ffc531', { rough: 0.3, metal: 0.6 });
  let garder = () => {}, joie = 0, battement = 0, pris = 0; const dalles = [];
  // La piste ronde : des dalles qui s'allument au rythme ; derrière, le décor choisi.
  put(ctx.still, cyl(5.6, 5.9, 0.34, 56), paint('#33294a', { rough: 0.5 }), [K[0], 0.1, K[1]]); put(ctx.still, ring(5.6, 0.1, 64), or, [K[0], 0.28, K[1]]); ctx.solid(K[0], K[1] + 2, { r: 5.4, tall: 0.5 });
  { const s = board('Studio de danse', '#8b4fc4', 3.4, 0.76); s.position.set(AT[0] - 4.6, 2.8, AT[1] + 0.4); s.rotation.y = Math.PI - 0.3; ctx.live.add(s); for (const k of [-1, 1]) put(ctx.still, cyl(0.05, 0.06, 2.7, 7), blanc, [AT[0] - 4.6 + k * 1.3, 1.35, AT[1] + 0.5 + k * 0.4]); }
  const monter = () => {
    for (const o of [...decor.children]) wipe(o); dalles.length = 0; const kind = set.opt('scene'), c = set.opt('lumiere');
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { if (Math.hypot(x, z) > 3.7) continue; const d = put(decor, box(1.36, 0.08, 1.36, 0.03), glow(c[(x + z * 2 + 20) % 4], 0.45, 1.3), [x * 1.42, 0.3, z * 1.42]); dalles.push({ d, k: (x + z + 12) % 4 }); }
    const fond = group(decor, 0, 0, 5.4), B = (w, h, d, ton, pos, rot) => put(fond, box(w, h, d, 0.05), typeof ton === 'string' ? paint(ton, { rough: 0.8 }) : ton, pos, rot);
    if (kind === 'miroirs') { for (let i = -2; i <= 2; i++) { B(2.3, 3.6, 0.1, mat('#dcecff', { rough: 0.05, metal: 0.85 }), [i * 2.35, 1.9, 0.5 - Math.abs(i) * 0.55], [0, -i * 0.24, 0]); } put(fond, cyl(0.045, 0.045, 11, 10).rotateZ(Math.PI / 2), or, [0, 1.1, -0.6]); }
    if (kind === 'disco') { B(11, 4.2, 0.2, '#1e1740', [0, 2.1, 0.8]); for (let i = 0; i < 40; i++) put(fond, ball(0.09), glow(c[i % 4], 1, 2.8), [-5 + (i % 10) * 1.1, 0.7 + Math.floor(i / 10) * 1.05, 0.66]); const b = group(decor, 0, 4.6, 0); b.userData.tourne = 0.8; put(b, new THREE.IcosahedronGeometry(0.62, 3), paint('#e8ecf8', { rough: 0.1, metal: 0.9 })); for (let i = 0; i < 24; i++) put(b, box(0.1, 0.1, 0.03, 0.01), glow(c[i % 4], 1, 2.4), [Math.sin(i * 2.4) * 0.6 * Math.cos(i - 12), Math.sin((i - 12) * 0.12) * 0.6, Math.cos(i * 2.4) * 0.6]); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { B(1.3, 1.5, 1, '#241f38', [s * 5, 0.95 + k * 1.52, 0.1]); put(fond, cyl(0.42, 0.42, 0.06, 22).rotateX(Math.PI / 2), paint('#55506e'), [s * 5, 0.95 + k * 1.52, -0.43]); } }
    if (kind === 'theatre') { B(12, 0.9, 0.5, '#a8223a', [0, 4.5, 0.2]); for (let i = 0; i < 26; i++) { const x = -5.8 + i * 0.465, pli = Math.abs(x) > 3.4; put(fond, cyl(pli ? 0.3 : 0.22, pli ? 0.34 : 0.24, 4.4, 10), paint(pli ? '#c8283f' : '#7c1a2e', { rough: 0.95 }), [x, 2.2, pli ? 0.1 : 0.8]); } for (let i = 0; i < 13; i++) put(fond, cone(0.3, 0.4, 3), or, [-5.6 + i * 0.93, 4, -0.1], [Math.PI, 0, 0], [1, 1, 0.3]); }
    if (kind === 'lune') { B(13, 5.4, 0.2, '#0f1030', [0, 2.7, 1.6]); for (let i = 0; i < 60; i++) put(fond, ball(0.04, 6, 5), glow('#ffffff', 1, 2.6), [-6 + ((i * 0.618) % 1) * 12, 0.9 + ((i * 0.37) % 1) * 4.2, 1.46]); put(fond, ball(0.95, 28, 20), paint('#4a9fe0', { rough: 0.5 }), [3, 3.7, 1.2]); for (const [x, y, r] of [[2.7, 4, 0.5], [3.4, 3.4, 0.4], [2.9, 3.2, 0.25]]) put(fond, ball(r, 12, 9), paint('#5fb35a', { rough: 1 }), [x, y, 0.72], null, [1, 0.7, 0.6]); for (let i = 0; i < 9; i++) put(fond, ball(0.4 + (i % 3) * 0.22, 9, 6), paint('#b9b4c0', { rough: 1 }), [-5.4 + i * 1.35, 0.2, 0.5 + (i % 2) * 0.4]); put(fond, cyl(0.03, 0.03, 2.2, 7), blanc, [-3.6, 1.2, 0]); B(1.1, 0.7, 0.03, c[0], [-3, 2, 0]); }
    if (kind === 'japon') { for (const s of [-1, 1]) put(fond, cyl(0.2, 0.25, 4, 16), paint('#d8392f', { rough: 0.5 }), [s * 2.5, 2, 0.4]); B(7, 0.34, 0.5, '#d8392f', [0, 4.1, 0.4]); B(5.8, 0.24, 0.3, '#d8392f', [0, 3.4, 0.4]); B(7.3, 0.14, 0.6, '#2b2440', [0, 4.34, 0.4]); for (const s of [-1, 1]) { put(fond, cyl(0.1, 0.18, 2.4, 8), paint('#5a3a2e'), [s * 4.6, 1.2, 0.5], [0, 0, s * 0.15]); for (let i = 0; i < 11; i++) put(fond, ball(0.55, 11, 8), paint(i % 3 ? '#ffb8d4' : '#ff94bd', { rough: 1 }), [s * 4.6 + Math.sin(i * 2.4) * 1, 2.7 + (i % 4) * 0.34, 0.5 + Math.cos(i * 2.4) * 0.6]); for (let i = 0; i < 3; i++) put(fond, ball(0.26, 14, 10), glow('#ff6a4a', 0.8, 2.2), [s * (1 + i * 0.45), 2.9 - i * 0.12, 0.2], null, [1, 1.2, 1]); } }
    if (kind === 'rue') for (let i = -2; i <= 2; i++) { const h = 3 + ((i + 5) % 3) * 0.7; B(2.3, h, 0.9, ['#ff9a6a', '#8fd0c0', '#ffd98a', '#b9a0e8', '#ff9ab8'][i + 2], [i * 2.35, h / 2, 0.8]); put(fond, cone(1.7, 1, 4), paint('#a8483a', { rough: 0.9 }), [i * 2.35, h + 0.5, 0.8], [0, 0.785, 0], [1, 1, 0.5]); for (let k = 0; k < 4; k++) B(0.5, 0.66, 0.05, glow('#fff0b0', 0.5, 2.2), [i * 2.35 + (k % 2 ? 0.5 : -0.5), 1.2 + Math.floor(k / 2) * 1.15, 0.33]); for (let k = 0; k < 6; k++) put(fond, cone(0.17, 0.3, 3), paint(c[k % 4]), [i * 2.35 - 1 + k * 0.4, 3.7 - Math.sin((k / 5) * Math.PI) * 0.25, -0.2], [Math.PI, 0, 0], [1, 1, 0.2]); }
    if (kind === 'glace') for (let i = 0; i < 19; i++) put(fond, cone(0.45 + (i % 3) * 0.16, 2 + ((i * 7) % 5) * 0.62, 6), glow(i % 2 ? '#bfeaff' : '#8fd0f8', 0.22, 0.9), [-5.6 + i * 0.62, 1 + ((i * 7) % 5) * 0.3, 0.8 + (i % 2) * 0.5], [0, i, (i % 3 - 1) * 0.08]);
    applyStyle(decor);
  };
  const public_ = Array.from({ length: 12 }, (_, i) => { const a = -1.15 + (i % 6) * 0.46, r = i < 6 ? 8.2 : 9.3, v = new Visitor(ctx.live, { scale: 1 + (i % 4) * 0.05 }); v.group.position.set(K[0] + Math.sin(a) * r, 0, K[1] - Math.cos(a) * r); v.group.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); v.group.visible = false; return { v, p: i * 1.3 }; });
  const danseur = (parent, look) => { const g = group(parent), m = new Passenger(); m.sitOn(g, look, 'idle'); applyStyle(g); return { g, m }; };
  // Joue le mouvement « id » à l'instant « u » (0 à 1) ; rend la rotation et la hauteur.
  const jouer = (body, id, u) => { const f = PAS[id][1]; f.pose(body, u); return { turn: (f.turn ?? 0) * TAU * u, lift: (f.lift ?? 0) * Math.sin(u * Math.PI) }; };
  const maDanse = () => Array.from({ length: 8 }, (_, i) => set.chosen[`t${i + 1}`]), air = () => { const a = set.opt('musique'); return { ...a, bpm: a.bpm * set.opt('tempo') }; };

  // L'aperçu : votre double danse la suite en boucle ; en réglant un temps, on ne voit que celui-là.
  let montre = null;
  const ouvrir = (p) => { fermer(); montre = danseur(ctx.live, p.walk.hero.rider.look); montre.p = p; dressDouble(montre.m.body, p.n); montre.o = orchestre(air(), { fort: 0.6, beat: () => (battement = 1) }); }, fermer = () => { if (!montre) return; undressDouble(montre.m.body); wipe(montre.g); montre = null; };
  let cle = null;
  const vue = survol(ctx, { around: (key) => { cle = key; return { x: M.x + K[0], y: 1.35, z: M.z + K[1], far: key?.startsWith('t') && key.length === 2 ? 4.4 : 9.5, high: key?.startsWith('t') && key.length === 2 ? 0.7 : 2.3, from: Math.PI, span: 0.45 }; }, close: fermer });
  ctx.updaters.push((dt, time) => {
    joie = Math.max(0, joie - dt); battement = Math.max(0, battement - dt * 3); for (const o of decor.children) if (o.userData.tourne) o.rotation.y += dt * o.userData.tourne;
    const n = montre?.o.n ?? Math.floor(time * 1.4); dalles.forEach((q) => { q.d.position.y = 0.3 + (q.k === ((n % 4) + 4) % 4 ? 0.05 : 0); q.d.scale.y = q.k === ((n % 4) + 4) % 4 ? 2 : 0.6; });
    for (const q of public_) { q.v.group.visible = pris > 0; if (pris > 0) (joie > 0 ? poses.cheer : poses.clap)(q.v, time + q.p); }
    if (!montre) return; montre.o.update(dt); const u = (montre.o.t / montre.o.beat) % 2 / 2, i = cle && /^t\d$/.test(cle) ? Number(cle[1]) - 1 : Math.floor(montre.o.t / montre.o.beat / 2) % 8; montre.m.update(time); const q = jouer(montre.m.body, maDanse()[i], u); montre.g.position.set(K[0], 0.36 + q.lift, K[1]); montre.g.rotation.y = Math.PI + q.turn;
  });

  const DEFS = { public: ['Votre danse en public', 'Dansez la chorégraphie que vous avez écrite : chaque mouvement commence par sa première flèche'], apprendre: ['Apprendre la danse', 'Le professeur danse, vous refaites : deux flèches par mouvement. La suite s’allonge'], duel: ['Le duel de danse', 'Le public réclame un mouvement : faites ses deux flèches avant la fin de la mesure'] };
  const defi = (mode) => ({
    id: `danse-${mode}`, name: DEFS[mode][0], kind: 'monde', freeze: true, verb: 'Saluer', rule: DEFS[mode][1], buttons: [{ key: 'a', label: 'Saluer le public' }], arrows: { left: 'Gauche', up: 'Haut', right: 'Droite', down: 'Bas' },
    result: (run) => ({ public: `Mouvements réussis : ${run.score}`, apprendre: `Mouvements appris : ${run.score} sur 8`, duel: `Points de danse : ${run.score}` })[mode],
    start(run) {
      const s = partie(ctx, run, { fov: 50, stiff: 7 }), deux = Boolean(run.match && !run.match.solo); pris++; s.x = mode === 'public' ? (deux ? (run.p.n > 1 ? 1.1 : -1.1) : 0) : -1.25; s.ride = mount(ctx, run, new THREE.Group(), { pose: 'idle' }); s.pas = null; s.air = air();
      if (mode === 'public') { const d = maDanse(); s.bande = bande(run, s.air, { niveau: 1, duree: 44, suite: d.flatMap((id) => [PAS[id][1].code[0], PAS[id][1].code[1]]), hit: (way, off, b, o) => { run.score = b.good; if (o.k % 2 === 0 || !s.pas) s.pas = { id: d[Math.floor(o.k / 2)], t: 0, d: b.beat * 2 }; joie = 0.5; }, miss: () => { s.trebuche = 0.35; } }); }
      if (mode === 'apprendre') { run.lives = 4; const mine = maDanse(), autre = deux || run.random() < 0.6; s.danse = autre ? mine : Array.from({ length: 8 }, () => Math.floor(run.random() * PAS.length)); s.prof = danseur(s.g, { ...run.p.walk.hero.rider.look, hair: '#e8702a', shirt: '#8b4fc4', trim: '#ffd23f', hairStyle: 'queue' }); s.o = orchestre(s.air, { fort: 0.5, beat: () => (battement = 1) }); s.long = 2; s.k = 0; s.phase = 'montre'; s.pause = 1.2; s.codes = codes(run); }
      if (mode === 'duel') { run.lives = 3; s.rival = danseur(s.g, { skin: '#9a623f', hair: '#2b2440', hairStyle: 'rase', shirt: '#ffc531', trim: '#e2475f', pants: '#3a3550', shoes: '#ffffff', eyes: '#3a2a1a' }); s.o = orchestre(s.air, { fort: 0.5, beat: () => (battement = 1) }); s.adverse = 0; s.n = 0; s.phase = 'attente'; s.pause = 1.5; s.codes = codes(run); }
      s.dress();
    },
    action(run) { run.s.pas = { id: 10, t: 0, d: 0.9 }; joie = 1; sound.pop?.(); },
    button() {},
    dir(run, way) { const s = run.s; if (mode === 'public') { const mot = s.bande.hit(way); if (mot) cue(run, mot); return; } if (!s.attend) return; s.saisie.push(way); sound.note(6 + { left: 0, down: 2, up: 4, right: 7 }[way], 0.1); if (s.saisie.length < 2) return; const [a, b] = s.saisie, [c, d] = PAS[s.attend.id][1].code, juste = a === c && b === d, fait = PAS.findIndex(([, f]) => f.code[0] === a && f.code[1] === b); s.saisie = []; if (fait >= 0) s.pas = { id: fait, t: 0, d: 0.95 }; (mode === 'duel' ? noter : reprendrePas)(run, juste); },
    update(run, dt) {
      const s = run.s; s.t += dt; s.trebuche = Math.max(0, (s.trebuche ?? 0) - dt); let q = { turn: 0, lift: 0 }; if (s.pas) { s.pas.t += dt; } s.ride.place(M.x + K[0] + s.x, 0.36, M.z + K[1], Math.PI, run.time);
      if (s.pas) { q = jouer(s.ride.rider.body, s.pas.id, Math.min(1, s.pas.t / s.pas.d)); if (s.pas.t > s.pas.d) s.pas = null; } s.ride.thing.position.y = 0.36 + q.lift; s.ride.thing.rotation.y = Math.PI + q.turn; s.ride.thing.rotation.z = s.trebuche > 0 ? Math.sin(s.trebuche * 30) * 0.12 : 0;
      if (mode === 'public') { s.bande.update(dt); const b = s.bande; s.look(K[0] + Math.sin(s.t * 0.3) * 2.4, 2.2, K[1] - 5.6, K[0], 0.95, K[1]); const k = Math.max(0, Math.floor((b.t / b.beat - 3.4) / 2)) % 8; run.status(PAS[maDanse()[k]][0], `Série : ${b.combo}`); if (b.done) run.end(b.good >= b.total * 0.55, b.good >= b.total * 0.55 ? 'Le public connaît déjà votre danse !' : 'Il faut encore répéter…'); return; }
      s.o.update(dt); s.look(K[0] + Math.sin(s.t * 0.25) * 1, 1.95, K[1] - 5.3, K[0], 1.05, K[1]); (mode === 'duel' ? duel : apprendre)(run, dt);
    },
    stop(run) { if (!run.s) return; pris--; run.s.codes?.remove(); run.s.fin(...AT, 0); },
  });
  // Le rappel des douze mouvements et de leurs flèches, au bord de l'écran.
  function codes(run) { const ul = document.createElement('ul'); ul.className = 'pas'; for (const [name, f] of PAS) { const li = document.createElement('li'), b = document.createElement('b'), t = document.createElement('span'); b.textContent = f.code.map((w) => F[w]).join(' '); t.textContent = name; li.append(b, t); ul.append(li); } run.stage.append(ul); return ul; }
  const bouge = (d, id, x, u, time) => { d.m.update(time); const q = id === null ? { turn: 0, lift: 0 } : jouer(d.m.body, id, u); d.g.position.set(K[0] + x, 0.36 + q.lift, K[1]); d.g.rotation.y = Math.PI + q.turn; };
  // ---------- Apprendre ----------
  function apprendre(run, dt) {
    const s = run.s; s.pause -= dt; s.codes.hidden = false; run.status(`Appris : ${run.score} sur 8`, s.phase === 'montre' ? 'Regardez le professeur' : `Mouvement ${s.k + 1} sur ${s.long}`);
    if (s.phase === 'montre') { const id = s.demo ?? null; s.u = (s.u ?? 0) + dt / 1.15; bouge(s.prof, id, 1.25, Math.min(1, s.u), run.time); if (s.pause > 0) return; if (s.k < s.long) { s.demo = s.danse[s.k++]; s.u = 0; s.pause = 1.25; cue(run, `${PAS[s.demo][0]}`); } else { s.phase = 'refaire'; s.demo = null; s.k = 0; s.saisie = []; s.attend = { id: s.danse[0] }; cue(run, 'À vous, depuis le début !'); } return; }
    bouge(s.prof, null, 1.25, 0, run.time);
    if (s.phase === 'suite' && s.pause <= 0) { s.phase = 'montre'; s.k = 0; s.pause = 0.3; }
  }
  function reprendrePas(run, juste) {
    const s = run.s; if (!juste) { run.lives--; run.flash(); sound.boing(); cue(run, `C’était : ${PAS[s.attend.id][0]}`); s.attend = null; s.phase = 'suite'; s.pause = 1.6; if (run.lives <= 0) run.end(false, 'On reprendra la leçon demain.'); return; }
    s.k++; joie = 0.6; if (s.k < s.long) { s.attend = { id: s.danse[s.k] }; return; } run.score = s.long; s.attend = null; sound.star(); ctx.confetti.burst(at.set(M.x + K[0] - 1.2, 2.4, M.z + K[1]), 34, 3, 0.4, '#ffd23f'); if (s.long >= 8) return void run.end(true, 'Vous connaissez toute la danse !'); s.long += s.long < 4 ? 2 : 1; s.phase = 'suite'; s.pause = 1.5; cue(run, 'Parfait ! On allonge la suite.');
  }
  // ---------- Le duel ----------
  function duel(run, dt) {
    const s = run.s; s.pause -= dt; s.u = (s.u ?? 0) + dt / 1; bouge(s.rival, s.sien ?? null, 1.25, Math.min(1, s.u), run.time); if (s.u >= 1) s.sien = null; run.status(`Vous : ${run.score}`, `Rival : ${s.adverse}`);
    if (s.attend) { s.reste -= dt; if (s.reste <= 0) noter(run, false); return; } if (s.pause > 0) return; if (s.n >= 16) return void run.end(run.score > s.adverse, run.score > s.adverse ? 'Le public vous acclame !' : 'Le rival salue, mais il vous craint.');
    s.n++; let id = Math.floor(run.random() * PAS.length); if (id === s.avant) id = (id + 5) % PAS.length; s.avant = id; s.attend = { id }; s.saisie = []; s.reste = Math.max(1.9, 4.2 - s.n * 0.14); s.total = s.reste; cue(run, `${PAS[id][0]} !`); s.codes.hidden = s.n > 10;
  }
  function noter(run, juste) { const s = run.s, vite = clamp(s.reste / s.total, 0, 1), id = s.attend.id; s.attend = null; s.pause = 1.15; if (juste) { const pts = vite > 0.55 ? 3 : vite > 0.25 ? 2 : 1; run.score += pts; joie = 1; sound.star(); cue(run, ['', 'Juste à temps !', 'Bien dansé !', 'Éblouissant !'][pts]); } else { run.flash(); sound.boing(); cue(run, 'Raté !'); } s.sien = id; s.u = 0; if (run.random() < 0.72) s.adverse += run.random() < 0.5 ? 2 : 1; }

  const pas = PAS.map(([name], i) => [name, i]);
  Object.assign(set, attraction(ctx, {
    id: 'danse', name: 'Le studio de danse', at: [...AT, 2.4], label: 'Inventer une danse', verb: 'Danser',
    settings: [['musique', 'Musique', AIRS, 3], ['tempo', 'Tempo', TEMPOS, 2], ['scene', 'Décor', SCENES, 1], ['lumiere', 'Lumières', LUMIERES], ...Array.from({ length: 8 }, (_, i) => [`t${i + 1}`, `Mouvement ${i + 1}`, pas, [0, 1, 4, 5, 2, 8, 3, 11][i]])],
    defis: ['public', 'apprendre', 'duel'].map(defi),
    onSet: (k) => { if (k === 'scene' || k === 'lumiere') monter(); if ((k === 'musique' || k === 'tempo') && montre) montre.o = orchestre(air(), { fort: 0.6, beat: () => (battement = 1) }); garder(); },
    gestes: () => ({ up: { label: 'Danser votre danse', run: (p) => solo(p) }, down: { label: 'Une danse au hasard', run: (p) => { for (let i = 1; i <= 8; i++) set.chosen[`t${i}`] = Math.floor(Math.random() * PAS.length); for (const k of ['musique', 'scene', 'lumiere']) set.chosen[k] = Math.floor(Math.random() * set.lists[k].length); monter(); garder(); sound.star(); solo(p); } } }),
    apercu: { ...vue, open(p) { ouvrir(p); vue.open(p); } },
  }));
  // Huit mouvements sur la piste, pour le plaisir.
  let spectacle = null;
  const solo = (p) => { if (spectacle || p.guest.riding) return; spectacle = { p, t: 0, o: orchestre(air(), { beat: () => (battement = 1) }), d: danseur(ctx.live, p.walk.hero.rider.look) }; dressDouble(spectacle.d.m.body, p.n); pris++; joie = 3; p.walk.away = true; p.walk.hero.group.visible = false; spectacle.view = { own: true, pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 52, stiff: 6, cut: true }; p.walk.vitrine = spectacle.view; };
  ctx.updaters.push((dt, time) => {
    const q = spectacle; if (!q) return; q.t += dt; q.o.update(dt); const n = q.o.t / q.o.beat / 2, i = Math.floor(n); q.view.pos.set(M.x + K[0] + Math.sin(q.t * 0.4) * 4, 2.6, M.z + K[1] - 7); q.view.target.set(M.x + K[0], 1.2, M.z + K[1]);
    if (i >= 8 || q.p.walk.course !== ctx.area) { undressDouble(q.d.m.body); wipe(q.d.g); pris--; if (q.p.walk.vitrine === q.view) q.p.walk.vitrine = null; q.p.walk.away = false; q.p.walk.hero.group.visible = true; q.p.guest.cut = true; spectacle = null; ctx.confetti.burst(at.set(M.x + K[0], 2.6, M.z + K[1]), 60, 4, 0.5, '#ff9ac0'); return; }
    q.d.m.update(time); const r = jouer(q.d.m.body, maDanse()[i], n % 1); q.d.g.position.set(K[0], 0.36 + r.lift, K[1]); q.d.g.rotation.y = Math.PI + r.turn;
  });
  garder = reprendre('danse', set); monter();
}
