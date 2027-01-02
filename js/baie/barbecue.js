// 25. Le barbecue du soir : le soleil se couche, le gril fume, et toute la plage danse autour du feu.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board, lamps, swag } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { B, attraction, survol, partie, mount, cue, clamp, wipe, cran } from './lieu.js';
import { bande, TONES, WAYS } from './rythme.js';

const AT = [20, -4.4], GRIL = [20, -6.6], FEU = [20, -14];
const METS = [['Saucisses', 'saucisse'], ['Maïs grillés', 'mais'], ['Poissons', 'poisson'], ['Burgers', 'burger'], ['Guimauves', 'guimauve'], ['Ananas', 'ananas']];
export const AIRS = [
  ['Guitare de plage', { bpm: 104, base: 220, mesure: 4, son: 'triangle', notes: [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, 2] }], ['Ukulélé', { bpm: 116, base: 294, mesure: 4, son: 'sine', notes: [7, 9, 12, 9, 7, 4, 0, 4, 5, 9, 12, 9, 7, 4, 2, 0] }],
  ['Percussions', { bpm: 124, base: 147, mesure: 4, son: 'triangle', notes: [0, 0, 7, 0, 5, 7, 0, 10, 0, 0, 7, 12, 10, 7, 5, 0] }], ['Disco', { bpm: 120, base: 196, mesure: 4, son: 'sawtooth', notes: [0, 12, 0, 12, 3, 15, 3, 15, 5, 17, 5, 17, 7, 19, 10, 7] }],
  ['Salsa', { bpm: 112, base: 233, mesure: 4, son: 'square', notes: [0, 7, 3, 7, 10, 7, 8, 7, 0, 5, 3, 2, 3, 7, 5, 2] }], ['Slow', { bpm: 78, base: 196, mesure: 4, son: 'sine', notes: [0, 7, 12, 16, 14, 12, 7, 4, 5, 9, 12, 17, 16, 14, 11, 7] }],
];
const FLAMMES = [['Feu doré', ['#ffb13a', '#ff6a2a']], ['Feu bleu', ['#6fd0ff', '#2f6fe8']], ['Feu vert', ['#a8ff8a', '#2fbf6a']], ['Feu rose', ['#ff9ad8', '#e2479a']], ['Feu violet', ['#c9a0ff', '#7a3fe0']]];
const GUIRLANDES = [['Lampions dorés', ['#ffe08a', '#ffb13a']], ['Arc-en-ciel', ['#ff5d97', '#ffc531', '#2fd0a0', '#4aa8ff', '#b07aff']], ['Océan', ['#8fe0ff', '#4aa8ff', '#d8fff8']], ['Tropiques', ['#ff7a45', '#ff5d97', '#a8e05a']], ['Étoiles blanches', ['#ffffff', '#fff1c8']]];
const INVITES = [['Quatre amis', 4], ['Six amis', 6], ['Neuf amis', 9], ['Douze amis', 12], ['Toute la plage', 16]];
const NIVEAU = [['Tranquille', 0.6], ['Facile', 0.8], ['Normal', 1], ['Vif', 1.25], ['Endiablé', 1.55]];
const PIQUES = { left: ['Poivron', '#3fae4a'], up: ['Ananas', '#ffd23f'], right: ['Tomate', '#e2372f'], down: ['Crevette', '#ff9a7a'] };

function met(kind, parent, k = 0) { // « k » : 0 cru, 1 doré, 2 brûlé
  const g = group(parent), mix = (a, b, c) => { const q = new THREE.Color(a); if (k <= 1) q.lerp(new THREE.Color(b), k); else q.set(b).lerp(new THREE.Color(c), Math.min(1, k - 1)); return paint(`#${q.getHexString()}`, { rough: 0.5 }); };
  if (kind === 'saucisse') { const c = mix('#ff9a9a', '#a8482a', '#2b1a14'); put(g, cyl(0.09, 0.09, 0.5, 12), c, [0, 0.09, 0], [0, 0, 1.57]); for (const s of [-1, 1]) put(g, ball(0.09, 12, 8), c, [s * 0.25, 0.09, 0]); for (const x of [-0.14, 0, 0.14]) put(g, box(0.03, 0.02, 0.13, 0.005), mix('#ff8a8a', '#5a2416', '#140c08'), [x, 0.175, 0], [0, 0.5, 0]); }
  else if (kind === 'mais') { const c = mix('#ffe98a', '#ffb52e', '#3a2412'); put(g, ball(0.12, 16, 10), c, [0, 0.12, 0], null, [2.4, 1, 1]); for (let i = 0; i < 28; i++) put(g, ball(0.03, 6, 5), c, [-0.2 + (i % 7) * 0.066, 0.12 + Math.cos(Math.floor(i / 7) * 0.7 - 1) * 0.115, Math.sin(Math.floor(i / 7) * 0.7 - 1) * 0.115]); for (const s of [-1, 1]) put(g, cone(0.07, 0.26, 6), paint('#7ab84a'), [0.34, 0.1, s * 0.06], [0, s * 0.5, -1.57]); }
  else if (kind === 'poisson') { const c = mix('#9fc4d8', '#c98a4a', '#2b1f1a'); put(g, ball(0.16, 16, 10), c, [0, 0.1, 0], null, [1.6, 0.55, 0.8]); put(g, cone(0.13, 0.2, 4), c, [0.31, 0.1, 0], [0, 0, 1.57], [1, 1, 0.35]); put(g, ball(0.025, 7, 5), paint('#201830'), [-0.18, 0.15, 0.06]); }
  else if (kind === 'burger') { const c = mix('#e07a7a', '#6f3a20', '#1c120e'); put(g, cyl(0.21, 0.21, 0.1, 20), c, [0, 0.07, 0]); if (k > 0.85 && k < 1.5) put(g, box(0.34, 0.025, 0.34, 0.01), paint('#ffc531'), [0, 0.13, 0], [0, 0.6, 0]); }
  else if (kind === 'ananas') { put(g, cyl(0.2, 0.2, 0.08, 22), mix('#ffe98a', '#f0a82a', '#33200f'), [0, 0.06, 0]); put(g, cyl(0.06, 0.06, 0.09, 12), paint('#b9853a'), [0, 0.062, 0]); for (let i = 0; i < 4; i++) put(g, box(0.36, 0.01, 0.025, 0.003), mix('#ffdf6a', '#8a4a1a', '#120b06'), [0, 0.105, -0.11 + i * 0.07]); }
  else for (const x of [-0.13, 0.13]) put(g, cyl(0.11, 0.11, 0.17, 16), mix('#fff7f4', '#e8b06a', '#2b1f1a'), [x, 0.1, 0]);
  return g;
}
export function barbecue(ctx) {
  const set = {}, at = new THREE.Vector3(), v = new THREE.Vector3(), wood = paint('#8a5a30', { rough: 1 }), dark = paint('#33294a', { rough: 0.5, metal: 0.3 }), live = group(ctx.live);
  // Le gril, la table, le feu de camp et ses rondins.
  const gril = group(ctx.still, GRIL[0], 0, GRIL[1]); put(gril, box(2.9, 0.5, 1.15, 0.12), dark, [0, 0.72, 0]); put(gril, box(2.6, 0.06, 0.95, 0.02), glow('#ff5a1f', 0.9, 2.4), [0, 0.95, 0]); for (let i = 0; i < 15; i++) put(gril, cyl(0.016, 0.016, 0.98, 6), paint('#c9ced8', { rough: 0.3, metal: 0.8 }), [-1.26 + i * 0.18, 1.02, 0], [1.57, 0, 0]); for (const x of [-1.2, 1.2]) for (const z of [-0.4, 0.4]) put(gril, cyl(0.05, 0.05, 0.6, 8), dark, [x, 0.28, z]);
  const tableau = group(ctx.still, GRIL[0] + 3, 0, GRIL[1] + 0.2, -0.2); put(tableau, box(1.9, 0.08, 1.1, 0.03), wood, [0, 0.9, 0]); for (const x of [-0.8, 0.8]) put(tableau, box(0.1, 0.9, 0.9, 0.02), wood, [x, 0.44, 0]); for (let i = 0; i < 4; i++) put(tableau, cyl(0.17, 0.15, 0.03, 18), paint('#fff7ef'), [-0.6 + i * 0.4, 0.96, 0.15]); for (const [x, c] of [[-0.5, '#e2372f'], [-0.3, '#ffc531'], [0.4, '#3fae4a']]) { put(tableau, cyl(0.07, 0.08, 0.26, 10), paint(c), [x, 1.07, -0.3]); put(tableau, cone(0.05, 0.12, 8), paint('#fff7ef'), [x, 1.25, -0.3]); }
  ctx.solid(GRIL[0], GRIL[1], { hw: 1.5, hd: 0.7, tall: 1.2 }); ctx.solid(GRIL[0] + 3, GRIL[1] + 0.2, { hw: 1, hd: 0.7, tall: 1.2 }); ctx.solid(...FEU, { r: 1.5, tall: 1.5 });
  for (let i = 0; i < 12; i++) put(ctx.still, ball(0.28, 9, 7), ctx.rock[i % 3], [FEU[0] + Math.sin(i * 0.5236) * 1.3, 0.1, FEU[1] + Math.cos(i * 0.5236) * 1.3], [0, i, 0], [1, 0.8, 0.9]);
  for (let i = 0; i < 6; i++) put(ctx.still, cyl(0.1, 0.12, 1.7, 9), wood, [FEU[0] + Math.sin(i * 1.047) * 0.42, 0.6, FEU[1] + Math.cos(i * 1.047) * 0.42], [-Math.cos(i * 1.047) * 0.6, 0, Math.sin(i * 1.047) * 0.6]);
  for (const a of [0.9, 2.2, 4.1, 5.4]) { const x = FEU[0] + Math.sin(a) * 4.6, z = FEU[1] + Math.cos(a) * 4.6; put(ctx.still, cyl(0.28, 0.28, 2.3, 14), wood, [x, 0.25, z], [0, a + 1.57, 0]).rotation.set(1.57, 0, -a - 1.57, 'XYZ'); ctx.solid(x, z, { r: 0.8, tall: 0.7 }); }
  const MATS = [[13.5, -8], [26.5, -8], [13.5, -20], [26.5, -20]]; for (const [x, z] of MATS) { put(ctx.still, cyl(0.07, 0.1, 4.4, 8), wood, [x, 2.2, z]); ctx.solid(x, z, { r: 0.25, tall: 4 }); }
  { const sign = board('Barbecue', '#e2475f', 2.8, 0.65); sign.position.set(GRIL[0] - 3.9, 2.5, GRIL[1] + 0.3); sign.rotation.y = 0.35; ctx.live.add(sign); for (const s of [-1, 1]) put(ctx.still, cyl(0.05, 0.06, 2.6, 8), wood, [GRIL[0] - 3.9 + s * 1.1, 1.2, GRIL[1] + 0.28 - s * 0.4]); }
  const feu = group(live, FEU[0], 0.2, FEU[1]), fil = group(live), flammes = [], amis = [], cuisine = group(live, GRIL[0], 1.03, GRIL[1]);
  const allumer = () => { for (const o of [...feu.children]) wipe(o); flammes.length = 0; const [a, b] = set.opt('feu'); for (let i = 0; i < 9; i++) { const q = group(feu, Math.sin(i * 2.4) * 0.34, 0, Math.cos(i * 2.4) * 0.34); put(q, cone(0.34, 1.7, 9), glow(i % 2 ? a : b, 1.4, 3), [0, 0.85, 0]); flammes.push({ q, p: i * 1.7 }); } put(feu, cone(0.28, 1.3, 9), glow('#fff3c8', 1.6, 3.2), [0, 0.7, 0]); applyStyle(feu); };
  const pendre = () => { for (const o of [...fil.children]) wipe(o); const c = set.opt('guirlande'); for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3], [1, 2]]) lamps(fil, swag([MATS[i][0], 4.3, MATS[i][1]], [MATS[j][0], 4.3, MATS[j][1]], 13, 0.9), c, 0.13); applyStyle(fil); };
  const inviter = () => { const n = set.opt('invites'); while (amis.length > n) wipe(amis.pop().v.group); while (amis.length < n) { const i = amis.length, v2 = new Visitor(live, { scale: i % 4 === 3 ? 0.8 : 1.06 }); amis.push({ v: v2, i }); } amis.forEach((q, i) => { const a = (i / n) * 6.283 + 0.4, d = 3.1 + (i % 2) * 0.5; q.x = FEU[0] + Math.sin(a) * d; q.z = FEU[1] + Math.cos(a) * d; q.a = a; }); };
  const servir = () => { for (const o of [...cuisine.children]) wipe(o); for (let i = 0; i < 6; i++) { const g = met(set.opt('mets'), cuisine, 0.5 + (i % 3) * 0.25); g.position.set(-1.05 + (i % 6) * 0.42, 0, (i % 2 ? 0.2 : -0.2)); } applyStyle(cuisine); };
  let ronde = 0, hype = 0, soir = false, actif = 0;
  ctx.updaters.push((dt, time) => {
    hype = Math.max(0, hype - dt); ronde += dt * (actif ? 0.35 : 0.08); cuisine.visible = !actif;
    for (const f of flammes) { f.q.scale.set(1, 0.75 + Math.sin(time * 9 + f.p) * 0.22 + Math.sin(time * 15 + f.p * 2) * 0.14, 1); f.q.rotation.set(Math.sin(time * 5 + f.p) * 0.12, 0, Math.cos(time * 4 + f.p) * 0.12); }
    if (Math.random() < dt * 9) ctx.sparks.emit(at.set(B.x + FEU[0] + (Math.random() - 0.5) * 0.8, 1.5, B.z + FEU[1] + (Math.random() - 0.5) * 0.8), v.set((Math.random() - 0.5) * 0.8, 2.4, (Math.random() - 0.5) * 0.8), set.opt('feu')[0], 2, 0.9);
    if (Math.random() < dt * 5) ctx.spray.emit(at.set(B.x + GRIL[0] + (Math.random() - 0.5) * 2, 1.3, B.z + GRIL[1]), v.set(0.2, 5.5, -0.3), '#c9c4cc', 1, 0.8);
    for (const q of amis) { const a = q.a + ronde, d = 3.1 + (q.i % 2) * 0.5; q.v.group.position.set(FEU[0] + Math.sin(a) * d, 0, FEU[1] + Math.cos(a) * d); q.v.group.rotation.y = a + Math.PI; (hype > 0 ? poses.cheer : q.i % 3 === 2 ? poses.clap : poses.dance)(q.v, time); }
  });

  const DEFS = { gril: ['Le maître du gril', 'Retournez et servez chaque grillade quand elle est dorée, avant qu’elle ne brûle'], danse: ['La danse du feu', 'Appuyez sur la flèche quand elle entre dans le cercle'], piques: ['Les brochettes', 'Recomposez la brochette commandée, dans le bon ordre'] };
  const SOIR = { dusk: 0.72, night: 0 };
  const defi = (mode) => ({
    id: `barbecue-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: mode === 'gril' ? 'Retourner' : mode === 'danse' ? 'Sauter' : 'Servir', freeze: true, rule: DEFS[mode][1], buttons: [{ key: 'a', label: mode === 'gril' ? 'Retourner, servir' : mode === 'danse' ? 'Sauter' : 'Recommencer la brochette' }],
    arrows: mode === 'danse' ? { left: 'Pas à gauche', right: 'Pas à droite', up: 'Pas en avant', down: 'Pas en arrière' } : mode === 'piques' ? Object.fromEntries(WAYS.map((w) => [w, PIQUES[w][0]])) : { left: 'Grillade précédente', right: 'Grillade suivante', up: 'Rangée du fond', down: 'Rangée de devant' },
    result: (run) => (mode === 'gril' ? `Grillades réussies : ${run.score}` : mode === 'danse' ? `Pas justes : ${run.score} · Meilleure série : ${run.s?.b?.best ?? 0}` : `Brochettes : ${run.score}`),
    start(run) {
      const s = partie(ctx, run, { fov: 50, stiff: 6, ciel: SOIR }); actif++; s.ride = mount(ctx, run, new THREE.Group(), { pose: 'idle' });
      if (mode === 'danse') { s.b = bande(run, set.opt('musique'), { niveau: set.opt('niveau'), duree: 48, hit: (w) => { s.step = { w, k: 1 }; if (s.b.combo % 10 === 0) { hype = 2; ctx.confetti.burst(at.set(B.x + FEU[0], 3, B.z + FEU[1]), 60, 7, 0.5, '#ffd23f'); } }, beat: () => (s.bounce = 1) }); s.a = 0; }
      if (mode === 'gril') { run.lives = 3; s.slots = Array.from({ length: 8 }, () => null); s.at = 0; s.next = 0.4; s.left = 70; s.hand = group(s.g); put(s.hand, cone(0.13, 0.32, 4), glow('#ffcf3a', 1.1, 2.4), [0, 0.75, 0], [Math.PI, 0, 0]); put(s.hand, ring(0.3, 0.03, 26), glow('#ffcf3a', 1.1, 2.4), [0, 0.04, 0]); }
      if (mode === 'piques') { s.left = 65; s.bulle = group(s.g, GRIL[0], 2.55, GRIL[1] - 0.9); s.mine = group(s.g, GRIL[0], 1.3, GRIL[1] + 0.25); s.client = new Visitor(s.g, { scale: 1.1 }); s.client.group.position.set(GRIL[0], 0, GRIL[1] - 1.9); commande(run); }
      s.dress();
    },
    dir(run, way) { geste(run, mode, way); },
    action(run) { const s = run.s; if (mode === 'danse') { s.jump = 1; sound.pop(); return; } if (mode === 'piques') { s.pic = []; piquer(s); sound.click(0.7); return; } retourner(run); },
    button() {}, update(run, dt) { const s = run.s, c = cran(s, s.ride.steer()); s.t += dt; if (c) geste(run, mode, c); ({ gril: griller, danse: danser, piques: embrocher })[mode](run, dt); },
    stop(run) { if (!run.s) return; actif--; run.s.fin(...AT, Math.PI); },
  });
  function geste(run, mode, way) {
    const s = run.s;
    if (mode === 'danse') { const word = s.b.hit(way); s.step = { w: way, k: 1 }; if (word) cue(run, word); return; }
    if (mode === 'gril') { if (way === 'left') s.at = (s.at & 4) | (((s.at & 3) + 3) & 3); if (way === 'right') s.at = (s.at & 4) | (((s.at & 3) + 1) & 3); if (way === 'up') s.at &= 3; if (way === 'down') s.at |= 4; sound.click(1); return; }
    if (s.wait > 0) return; s.pic.push(way); sound.note(3 + WAYS.indexOf(way) * 2, 0.16); piquer(s); const i = s.pic.length - 1;
    if (s.pic[i] !== s.order[i]) { s.pic = []; s.left -= 3; run.flash(); sound.boing(); cue(run, 'Pas dans le bon ordre : trois secondes perdues.'); s.wait = 0.5; return; }
    if (s.pic.length === s.order.length) { run.score++; sound.star(); hype = 1.5; ctx.confetti.burst(at.set(B.x + GRIL[0], 2, B.z + GRIL[1]), 40, 5, 0.4, '#ffd23f'); cue(run, 'Servie ! Au suivant.'); s.wait = 0.7; s.fresh = true; }
  }
  // --- Le gril : huit places, chaque grillade cuit d'un côté puis de l'autre ---
  const place = (i) => [GRIL[0] - 0.96 + (i & 3) * 0.64, 1.04, GRIL[1] + (i & 4 ? 0.24 : -0.24)];
  function dessiner(s, o) { wipe(o.g); o.g = met(set.opt('mets'), s.g, o.k); o.g.position.set(...place(o.i)); o.g.scale.setScalar(1.15); if (o.side) o.g.rotation.y = Math.PI; applyStyle(o.g); o.seen = Math.round(o.k * 6); }
  function retourner(run) {
    const s = run.s, o = s.slots[s.at]; if (!o) return void sound.click(0.5); s.swing = 1;
    if (o.k < 0.72) { sound.click(0.6); cue(run, 'Pas encore dorée.'); return; }
    if (o.k > 1.4) { jeter(run, o, 'Trop cuite…'); return; }
    if (!o.side) { o.side = 1; o.k = 0.1; o.flip = 1; dessiner(s, o); sound.hiss(0.5, { freq: 3200, gain: 0.22 }); cue(run, 'Retournée ! L’autre face maintenant.'); return; }
    run.score++; s.slots[o.i] = null; wipe(o.bar); wipe(o.g); sound.star(); hype = 1; ctx.sparks.emit(at.set(B.x + place(o.i)[0], 1.4, B.z + place(o.i)[2]), v.set(0, 1, 0), '#ffe08a', 0.8, 3); cue(run, 'Servie à point !');
  }
  function jeter(run, o, text) { const s = run.s; s.slots[o.i] = null; wipe(o.bar); wipe(o.g); run.lives--; run.flash(); sound.boing(); cue(run, text); }
  function griller(run, dt) {
    const s = run.s, n = set.opt('niveau'); s.left -= dt; s.next -= dt; s.swing = Math.max(0, (s.swing ?? 0) - dt * 3);
    if (s.next <= 0) { const free = s.slots.map((o, i) => (o ? -1 : i)).filter((i) => i >= 0); if (free.length) { const i = run.pick(free), o = (s.slots[i] = { i, k: 0, side: 0, v: run.rand(0.15, 0.24) * n ** 0.7 }); o.bar = group(s.g); dessiner(s, o); put(o.bar, box(0.46, 0.07, 0.03, 0.01), paint('#33294a'), [0, 0, 0]); o.fill = put(o.bar, box(1, 0.05, 0.035, 0.005), glow('#ffffff', 0.6, 1), [0, 0, 0.01]); applyStyle(o.bar); sound.hiss(0.3, { freq: 4200, gain: 0.1 }); } s.next = run.rand(1.3, 2.3) / n; }
    for (const o of s.slots) { if (!o) continue; o.k += o.v * dt; o.flip = Math.max(0, (o.flip ?? 0) - dt * 2.6); if (Math.round(o.k * 6) !== o.seen) dessiner(s, o); const [x, y, z] = place(o.i); o.g.position.y = y + Math.sin(o.flip * Math.PI) * 0.7; o.g.rotation.x = o.flip * 6.283; o.bar.position.set(x, y + 0.42, z); const k = clamp(o.k / 1.5, 0.02, 1); o.fill.scale.x = 0.44 * k; o.fill.position.x = -0.22 + 0.22 * k; const tone = o.k < 0.72 ? '#8fd0ff' : o.k < 1.15 ? '#3fe06a' : '#ff4a2a'; if (o.tone !== tone) { o.tone = tone; o.fill.userData.pair = glow(tone, 1, 2); applyStyle(o.fill); } if (o.k > 1.55) jeter(run, o, 'Elle a brûlé !'); }
    const [x, y, z] = place(s.at); s.hand.position.set(x, y, z); s.hand.children[0].position.y = 0.85 + Math.sin(s.t * 6) * 0.05;
    s.ride.place(B.x + GRIL[0], 0, B.z + GRIL[1] + 1.25, Math.PI, run.time); const h = s.ride.rider.body; h.hold(1, 0.28 - (s.at & 3) * 0.14, 1.12 + s.swing * 0.35, 0.5); s.look(GRIL[0] + 1.3, 3.3, GRIL[1] + 3.1, GRIL[0], 0.95, GRIL[1] - 0.35);
    run.status(`Servies : ${run.score}`, `${Math.ceil(s.left)} s`); if (s.t < 3) cue(run, 'Vert : c’est doré. Retournez, puis servez.');
    if (run.lives <= 0) return void run.end(run.score >= 12, run.score >= 12 ? 'Un chef, un vrai !' : 'Le gril fume un peu trop…'); if (s.left <= 0) run.end(run.score >= 10, run.score >= 10 ? 'Tout le monde s’est régalé !' : 'Il reste des affamés.');
  }
  // --- La danse autour du feu ---
  function danser(run, dt) {
    const s = run.s, b = s.b; b.update(dt); s.step && (s.step.k = Math.max(0, s.step.k - dt * 3)); s.bounce = Math.max(0, (s.bounce ?? 0) - dt * 4); s.jump = Math.max(0, (s.jump ?? 0) - dt * 2.4); const k = s.step?.k ?? 0, w = s.step?.w, dx = (w === 'left' ? -1 : w === 'right' ? 1 : 0) * k * 0.7, dz = (w === 'up' ? -1 : w === 'down' ? 1 : 0) * k * 0.5;
    s.ride.place(B.x + FEU[0] + dx, Math.sin(s.jump * Math.PI) * 0.9 + s.bounce * 0.06, B.z + FEU[1] + 4.6 + dz, (w === 'left' ? -1 : w === 'right' ? 1 : 0) * k * 1.2, run.time); const h = s.ride.rider.body, beat = Math.sin((b.t / b.beat) * Math.PI);
    h.posture(0.86 - s.bounce * 0.07, 0, 0, beat * 0.25, beat * 0.12); for (const i of [0, 1]) { const e = i ? 1 : -1; h.hand(i, e * (0.4 + k * 0.2), w === 'up' ? 1.0 + k * 0.75 : 1.05 + e * beat * 0.3, 0.22); h.foot(i, e * 0.16, 0.05 + Math.max(0, e * beat) * 0.16, 0.03, 0.15); }
    run.score = b.good; if (b.combo > 5) hype = Math.max(hype, 0.3); s.look(FEU[0] - 2.2, 2.5, FEU[1] + 9.2, FEU[0], 1.2, FEU[1] + 2); run.status(`Pas justes : ${b.good} sur ${b.total}`, `Série : ${b.combo}`);
    if (b.done) run.end(b.good >= b.total * 0.55, b.good >= b.total * 0.85 ? 'Le feu danse avec vous !' : b.good >= b.total * 0.55 ? 'Quelle ambiance !' : 'Le sable est mou, sans doute.');
  }
  // --- Les brochettes ---
  function morceau(parent, w, x) { const c = paint(PIQUES[w][1], { rough: 0.4 }); if (w === 'left') put(parent, box(0.2, 0.3, 0.26, 0.05), c, [x, 0, 0]); if (w === 'up') put(parent, cone(0.2, 0.3, 3), c, [x, 0, 0], [0, 0, 1.57]); if (w === 'right') put(parent, ball(0.16, 16, 12), c, [x, 0, 0]); if (w === 'down') { put(parent, new THREE.TorusGeometry(0.12, 0.06, 9, 18, 4.4), c, [x, 0, 0]); } }
  function piquer(s) { for (const o of [...s.mine.children]) wipe(o); put(s.mine, cyl(0.02, 0.02, 2.5, 6), paint('#e8d2a0'), [0, 0, 0], [0, 0, 1.57]); s.pic.forEach((w, i) => morceau(s.mine, w, -0.9 + i * 0.34)); applyStyle(s.mine); }
  function commande(run) { const s = run.s; s.pic = []; s.order = Array.from({ length: Math.min(6, 3 + Math.floor(run.score / 2)) }, () => run.pick(WAYS)); for (const o of [...s.bulle.children]) wipe(o); put(s.bulle, box(2.7, 0.75, 0.08, 0.15), paint('#fff7ef'), [0, 0, 0]); put(s.bulle, cyl(0.02, 0.02, 2.4, 6), paint('#c9a86a'), [0, 0, 0.16], [0, 0, 1.57]); s.order.forEach((w, i) => morceau(s.bulle, w, -0.9 + i * 0.36)); for (const o of s.bulle.children.slice(2)) o.position.z = 0.2; applyStyle(s.bulle); piquer(s); s.client.colors && (s.client.group.rotation.y = 0); }
  function embrocher(run, dt) {
    const s = run.s; s.left -= dt * (0.7 + set.opt('niveau') * 0.3); s.wait = (s.wait ?? 0) - dt; if (s.fresh && s.wait <= 0) { s.fresh = false; commande(run); } poses[s.fresh ? 'cheer' : 'wave'](s.client, s.t);
    if (!s.keys) { s.keys = WAYS.map((w, i) => { const q = group(s.g, GRIL[0] + [-1.15, -0.4, 0.4, 1.15][i], 1.1, GRIL[1] + 0.55); put(q, cyl(0.26, 0.2, 0.14, 20), paint(TONES[w], { rough: 0.4 })); const m = group(q, 0, 0.17, 0); morceau(m, w, 0); applyStyle(q); return { q, w }; }); }
    for (const k of s.keys) k.q.scale.setScalar(s.pic.length < s.order.length && s.order[s.pic.length] === k.w && set.opt('niveau') < 0.7 ? 1.15 + Math.sin(s.t * 7) * 0.1 : 1);
    s.ride.place(B.x + GRIL[0], 0, B.z + GRIL[1] + 1.5, Math.PI, run.time); s.ride.rider.body.hold(0, -0.3, 1.1, 0.4); s.ride.rider.body.hold(1, 0.3, 1.1, 0.4); s.look(GRIL[0], 2.9, GRIL[1] + 4.3, GRIL[0], 1.65, GRIL[1] - 0.6); run.status(`Brochettes : ${run.score} sur 10`, `${Math.max(0, Math.ceil(s.left))} s`);
    if (s.t < 3) cue(run, 'Recopiez la brochette, morceau par morceau, avec les flèches.'); if (run.score >= 10) return void run.end(true, 'Dix brochettes, un festin !'); if (s.left <= 0) run.end(run.score >= 7, run.score >= 7 ? 'Une belle tablée !' : 'Les braises se sont éteintes.');
  }
  const vue = survol(ctx, { around: (key) => (key === 'mets' ? { x: B.x + GRIL[0], y: 1, z: B.z + GRIL[1], far: 2.7, high: 1.7, from: 0, span: 0.5 } : key === 'feu' ? { x: B.x + FEU[0], y: 1, z: B.z + FEU[1], far: 5, high: 1.5 } : { x: B.x + FEU[0], y: 1.6, z: B.z + FEU[1], far: 10.5, high: 3.2, from: 0, span: 0.6 }), close: () => { if (!soir) ctx.ciels.delete('feu'); } });
  Object.assign(set, attraction(ctx, {
    id: 'barbecue', name: 'Le barbecue du soir', at: [...AT, 2.2], label: 'Allumer le barbecue', verb: 'Griller',
    settings: [['mets', 'Au menu', METS], ['musique', 'Musique', AIRS], ['feu', 'Couleur du feu', FLAMMES], ['guirlande', 'Lumières', GUIRLANDES], ['invites', 'Invités', INVITES, 2], ['niveau', 'Niveau', NIVEAU, 1]],
    defis: ['gril', 'danse', 'piques'].map(defi), onSet: (k) => { ({ mets: servir, feu: allumer, guirlande: pendre, invites: inviter })[k]?.(); if (k === 'musique') { const m = set.opt('musique'); m.notes.slice(0, 8).forEach((n, i) => sound.tone(m.base * 2 ** (n / 12), 0.3, { type: m.son, gain: m.son === 'sawtooth' || m.son === 'square' ? 0.04 : 0.12, delay: (i * 60) / m.bpm })); } },
    gestes: () => ({ up: { label: soir ? 'Revenir au jour' : 'Faire coucher le soleil', run: () => { soir = !soir; if (soir) ctx.ciels.set('feu', SOIR); else ctx.ciels.delete('feu'); ctx.say(soir ? 'Le soleil se couche sur la baie.' : 'Le jour revient.'); } }, down: { label: 'Goûter une grillade', run: () => { sound.nibble?.(); hype = 2; ctx.say('Croustillant et fondant !'); } } }),
    apercu: { ...vue, open(q) { ctx.ciels.set('feu', SOIR); vue.open(q); } },
  }));
  allumer(); pendre(); inviter(); servir();
}
