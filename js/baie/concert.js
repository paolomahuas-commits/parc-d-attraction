// 30. Le concert de la plage : une vraie scène, sept instruments, seul ou à deux.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board, lamps, swag } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { B, attraction, survol, partie, mount, cue, clamp, wipe, cran } from './lieu.js';
import { bande, WAYS, TONES } from './rythme.js';
import { AIRS } from './barbecue.js';

const S = [-36, -21], AT = [-36, -11.6], Y = 1.1;
const f = (air, k) => air * 2 ** (k / 12);
// Chaque instrument a sa voix : « k » la note, « base » la tonique du morceau.
const INSTRUMENTS = [
  ['Guitare électrique', { id: 'guitare', voix: (k, b) => { for (const [d, g] of [[0, 0.07], [7, 0.05], [12, 0.045]]) sound.tone(f(b, k + d), 0.5, { type: 'sawtooth', gain: g }); } }],
  ['Batterie', { id: 'batterie', voix: (k) => { const n = ((k % 4) + 4) % 4; if (n < 2) { sound.tone(150 - n * 30, 0.25, { to: 45, gain: 0.35 }); } else sound.hiss(0.16, { freq: n === 2 ? 1900 : 6500, gain: 0.35 }); sound.hiss(0.05, { freq: 7500, gain: 0.12 }); } }],
  ['Clavier', { id: 'clavier', voix: (k, b) => { for (const d of [0, 4, 7]) sound.tone(f(b, k + d), 0.6, { type: 'triangle', gain: 0.09 }); } }],
  ['Basse', { id: 'basse', voix: (k, b) => { sound.tone(f(b, k - 12), 0.55, { type: 'triangle', gain: 0.3 }); sound.tone(f(b, k - 12), 0.2, { type: 'square', gain: 0.04 }); } }],
  ['Saxophone', { id: 'saxo', voix: (k, b) => { sound.tone(f(b, k), 0.5, { type: 'sawtooth', gain: 0.07, to: f(b, k) * 1.01 }); sound.tone(f(b, k) * 2, 0.4, { type: 'square', gain: 0.02 }); } }],
  ['Violon', { id: 'violon', voix: (k, b) => { sound.tone(f(b, k + 12), 0.7, { type: 'sawtooth', gain: 0.05 }); sound.tone(f(b, k + 12) * 1.004, 0.7, { type: 'sawtooth', gain: 0.04 }); } }],
  ['Platines', { id: 'platines', voix: (k, b) => { sound.hiss(0.12, { freq: 900 + k * 140, to: 3200, gain: 0.3 }); sound.tone(f(b, k), 0.18, { type: 'square', gain: 0.06, to: f(b, k + 7) }); } }],
];
const LUMIERES = [['Arc-en-ciel', ['#ff4f9b', '#ffc531', '#19e0c8', '#4a9bff', '#a06bff']], ['Feu et braise', ['#ff3a2a', '#ff7a35', '#ffc531']], ['Lagon', ['#19e0c8', '#4a9bff', '#8fe8ff']], ['Néon rose', ['#ff4f9b', '#c04aff', '#ff9ad8']], ['Jungle', ['#5fe05a', '#c8ff5a', '#19b070']], ['Or et argent', ['#ffe08a', '#ffffff', '#ffc531']]];
const DECORS = [['Grande étoile', 'etoile'], ['Soleil couchant', 'soleil'], ['Planche géante', 'planche'], ['Cœur battant', 'coeur'], ['Palmiers de néon', 'palmier'], ['Haut-parleurs', 'mur']];
const PUBLIC = [['Dix amis', 10], ['Vingt', 20], ['Trente-cinq', 35], ['Cinquante', 50], ['Une marée humaine', 75]];
const NIVEAU = [['Première leçon', 0.55], ['Facile', 0.8], ['Normal', 1], ['Soliste', 1.3], ['Virtuose', 1.6]];
const NUIT = { dusk: 1, night: 0.85 };

// L'instrument tenu ou posé ; « g » est le repère du musicien.
function instrument(id, parent) {
  const g = group(parent), noir = paint('#221c36', { rough: 0.35 }), or = paint('#ffc531', { rough: 0.25, metal: 0.8 }), bois = paint('#a8562a', { rough: 0.4 });
  if (id === 'guitare' || id === 'basse') { const c = paint(id === 'guitare' ? '#e2375a' : '#2f7fe0', { rough: 0.25 }), q = group(g, 0.02, 1.02, 0.27); q.rotation.z = 0.42; put(q, ball(0.2, 18, 10), c, [0.12, 0, 0], null, [1, 1, 0.3]); put(q, ball(0.16, 18, 10), c, [-0.1, 0.02, 0], null, [1, 1, 0.32]); put(q, box(id === 'basse' ? 1 : 0.78, 0.06, 0.04, 0.01), bois, [-0.55, 0.02, 0.03]); put(q, box(0.2, 0.11, 0.04, 0.02), noir, [id === 'basse' ? -1.1 : -0.98, 0.02, 0.03]); for (let i = 0; i < 4; i++) put(q, box(1, 0.004, 0.004, 0.001), or, [-0.38, -0.01 + i * 0.016, 0.07]); }
  if (id === 'violon') { const q = group(g, -0.2, 1.42, 0.25); q.rotation.set(0.2, 0.6, 0.15); put(q, ball(0.11, 16, 10), bois, [0.06, 0, 0], null, [1, 0.35, 0.8]); put(q, ball(0.09, 16, 10), bois, [-0.1, 0, 0], null, [1, 0.35, 0.8]); put(q, box(0.34, 0.03, 0.04, 0.01), noir, [-0.3, 0.02, 0]); g.archet = group(g, 0, 1.5, 0.35); put(g.archet, cyl(0.008, 0.008, 0.75, 5), bois, [0, 0, 0], [0, 0, 1.57]); }
  if (id === 'saxo') { const q = group(g, 0.06, 1.05, 0.3); q.rotation.z = -0.25; put(q, cone(0.06, 0.66, 14), or, [0, 0.1, 0], [Math.PI, 0, 0]); put(q, new THREE.TorusGeometry(0.1, 0.045, 10, 16, Math.PI), or, [0.1, -0.2, 0], [0, 0, Math.PI]); put(q, cone(0.13, 0.3, 18), or, [0.2, -0.08, 0], [Math.PI, 0, 0]); put(q, cyl(0.02, 0.02, 0.16, 8), noir, [-0.06, 0.45, -0.05], [0.9, 0, 0.5]); for (let i = 0; i < 5; i++) put(q, ball(0.022, 8, 6), paint('#ffffff'), [0.02, 0.28 - i * 0.1, 0.07]); }
  if (id === 'clavier' || id === 'platines') {
    put(g, box(1.5, 0.12, 0.5, 0.04), noir, [0, 0.98, 0.62]); for (const s of [-1, 1]) put(g, cyl(0.03, 0.03, 1, 8), noir, [s * 0.5, 0.48, 0.62], [0, 0, s * 0.25]);
    if (id === 'clavier') { for (let i = 0; i < 18; i++) put(g, box(0.07, 0.03, 0.26, 0.005), paint('#ffffff', { rough: 0.3 }), [-0.66 + i * 0.078, 1.05, 0.55]); for (let i = 0; i < 17; i++) if (![2, 6, 9, 13].includes(i)) put(g, box(0.04, 0.03, 0.15, 0.005), paint('#15121f'), [-0.62 + i * 0.078, 1.075, 0.61]); }
    else { g.disques = [-0.42, 0.42].map((x) => { const d = group(g, x, 1.06, 0.62); put(d, cyl(0.21, 0.21, 0.025, 28), paint('#15121f', { rough: 0.2 })); put(d, cyl(0.07, 0.07, 0.03, 18), paint('#ff4f9b'), [0, 0.003, 0]); put(d, box(0.02, 0.034, 0.16, 0.002), paint('#ffffff'), [0, 0, 0.12]); return d; }); for (let i = 0; i < 4; i++) put(g, box(0.03, 0.05, 0.05, 0.01), glow('#19e0c8', 1, 2), [-0.09 + i * 0.06, 1.06, 0.62]); }
  }
  if (id === 'batterie') { const c = paint('#e2375a', { rough: 0.25 }), peau = paint('#fff7ef'); const fut = (x, y, z, r, h, rx = 0) => { const q = group(g, x, y, z); q.rotation.x = rx; put(q, cyl(r, r, h, 24), c); put(q, cyl(r * 0.97, r * 0.97, h + 0.02, 24), peau); put(q, ring(r, 0.015, 26), or, [0, h / 2, 0]); }; fut(0, 0.42, 0.95, 0.36, 0.42, 1.57); fut(-0.42, 0.78, 0.5, 0.2, 0.18, 0.15); fut(0.5, 0.6, 0.45, 0.25, 0.34, 0.1); fut(-0.18, 1, 0.82, 0.17, 0.2, 0.4); fut(0.22, 1, 0.82, 0.18, 0.22, 0.4); g.cymbales = [[-0.72, 1.3, 0.8], [0.74, 1.38, 0.78]].map(([x, y, z]) => { put(g, cyl(0.014, 0.018, y, 6), noir, [x, y / 2, z]); return put(g, cyl(0.27, 0.27, 0.012, 26), or, [x, y, z], [0.2, 0, 0]); }); }
  applyStyle(g);
  return g;
}
// Le geste du musicien : « k » le coup en cours, « way » la flèche jouée.
function jouerGeste(id, h, inst, t, k, way) {
  const w = Math.max(0, WAYS.indexOf(way));
  if (id === 'guitare' || id === 'basse') { h.hand(0, -0.62 + w * 0.06, 1.3, 0.3); h.hand(1, 0.12, 1.04 - k * 0.16, 0.36); }
  else if (id === 'violon') { h.hand(0, -0.5, 1.4, 0.34); const x = Math.sin(t * 5) * 0.16 + k * 0.12; h.hand(1, 0.2 + x, 1.42, 0.4); if (inst.archet) inst.archet.position.set(-0.05 + x, 1.5, 0.32); }
  else if (id === 'saxo') { h.hand(0, -0.02, 1.25, 0.38); h.hand(1, 0.1, 1.0 + k * 0.05, 0.4); }
  else if (id === 'batterie') { h.hand(0, [-0.42, -0.18, -0.72, -0.3][w], 1.12 + (1 - k) * 0.28, 0.6); h.hand(1, [0.3, 0.22, 0.5, 0.74][w], 1.12 + (1 - k) * 0.28 + (w === 3 ? 0.25 : 0), 0.58); inst.cymbales?.forEach((c, i) => (c.rotation.z = Math.sin(t * 22) * k * 0.25 * (i ? 1 : -1))); }
  else { h.hand(0, -0.42 + w * 0.08, 1.14 + (w % 2 ? 1 - k : 0) * 0.1, 0.56); h.hand(1, 0.12 + w * 0.12, 1.14 + (w % 2 ? 0 : 1 - k) * 0.1, 0.56); inst.disques?.forEach((d, i) => (d.rotation.y = t * 3 + (i ? k * 2 : 0))); }
}
// Un rayon de projecteur, vif en haut, éteint au sol.
function rayon(color) {
  const g = new THREE.ConeGeometry(0.75, 6.2, 22, 6, true).translate(0, -3.1, 0), n = g.attributes.position.count, c = new THREE.Color(color), out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = (1 + g.attributes.position.getY(i) / 6.2) ** 1.6; out.set([c.r * k, c.g * k, c.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}
export function concert(ctx) {
  const set = {}, at = new THREE.Vector3(), live = group(ctx.live), noir = paint('#231d3a', { rough: 0.6 }), bois = paint('#8a5a30', { rough: 1 }), alu = paint('#c9ced8', { rough: 0.3, metal: 0.8 });
  // La scène, son toit, ses tours et ses haut-parleurs.
  put(ctx.still, box(13, Y, 7, 0.1), noir, [S[0], Y / 2, S[1]]); for (let i = 0; i < 26; i++) put(ctx.still, box(0.47, 0.05, 6.9, 0.01), bois, [S[0] - 6.25 + i * 0.5, Y + 0.02, S[1]]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { for (const d of [-0.16, 0.16]) put(ctx.still, cyl(0.05, 0.05, 6.6, 8), alu, [S[0] + sx * 6.2 + d, 3.3, S[1] + sz * 3.1]); for (let i = 0; i < 10; i++) put(ctx.still, box(0.34, 0.03, 0.03, 0.005), alu, [S[0] + sx * 6.2, 0.6 + i * 0.62, S[1] + sz * 3.1], [0, 0, i % 2 ? 0.7 : -0.7]); }
  put(ctx.still, box(13.4, 0.24, 7.4, 0.08), noir, [S[0], 6.7, S[1]]); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { put(ctx.still, box(1.5, 1.3, 1.2, 0.08), noir, [S[0] + s * 7.6, 0.7 + i * 1.35, S[1] + 2.6]); put(ctx.still, cyl(0.45, 0.45, 0.06, 24), paint('#4a4468', { rough: 0.5 }), [S[0] + s * 7.6, 0.7 + i * 1.35, S[1] + 3.21], [1.57, 0, 0]); put(ctx.still, ball(0.16, 12, 8), noir, [S[0] + s * 7.6, 0.7 + i * 1.35, S[1] + 3.25]); } ctx.solid(S[0] + s * 7.6, S[1] + 2.6, { hw: 0.8, hd: 0.7, tall: 4 }); }
  ctx.solid(S[0], S[1], { hw: 6.6, hd: 3.6, tall: 1.2 });
  { const sign = board('La scène de la plage', '#e2479a', 6.6, 0.95); sign.position.set(S[0], 7.35, S[1] + 3.7); ctx.live.add(sign); }
  const fond = group(live, S[0], Y + 2.9, S[1] - 3.1), rampes = group(live), faisceaux = [], foule = [], pose = group(live, S[0], Y + 0.05, S[1] + 0.9), musiciens = [];
  let jeu = 0, hype = 0, temps = 0, coup = 0, apercu = false;
  const decorer = () => {
    for (const o of [...fond.children]) wipe(o);
    const [a, b = a, c = a] = set.opt('lumiere'), d = set.opt('decor'), g1 = glow(a, 1, 2.4), g2 = glow(b, 0.9, 2.2), g3 = glow(c, 0.9, 2.2);
    put(fond, box(12, 5.4, 0.1, 0.05), paint('#171231', { rough: 0.9 }), [0, 0, -0.2]);
    if (d === 'etoile') for (const [r, m] of [[2.3, g1], [1.5, g2], [0.8, g3]]) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i * 0.628, R = i % 2 ? r * 0.45 : r; sh[i ? 'lineTo' : 'moveTo'](Math.sin(q) * R, Math.cos(q) * R); } put(fond, new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), m, [0, 0, (2.4 - r) * 0.06]); }
    if (d === 'soleil') { put(fond, cyl(1.5, 1.5, 0.1, 40), g1, [0, -0.3, 0], [1.57, 0, 0]); for (let i = 0; i < 14; i++) put(fond, box(0.2, i % 2 ? 1.1 : 0.7, 0.08, 0.05), i % 2 ? g2 : g3, [Math.sin(i * 0.449) * 2.35, Math.cos(i * 0.449) * 2.35 - 0.3, 0], [0, 0, -i * 0.449]); }
    if (d === 'planche') { put(fond, ball(1, 30, 14), g1, [0, 0, 0], [0, 0, 1.1], [1, 3.4, 0.1]); put(fond, ball(1, 30, 14), g2, [0, 0, 0.06], [0, 0, 1.1], [0.55, 3, 0.1]); put(fond, box(0.1, 6.2, 0.1, 0.02), g3, [0, 0, 0.14], [0, 0, 1.1]); }
    if (d === 'coeur') for (const [r, m] of [[0.15, g1], [0.1, g2], [0.055, g3]]) { const sh = new THREE.Shape(); for (let i = 0; i <= 44; i++) { const q = (i / 44) * 6.283; sh[i ? 'lineTo' : 'moveTo'](16 * Math.sin(q) ** 3 * r, (13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)) * r); } put(fond, new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), m, [0, 0.1, (0.16 - r) * 1.5]); }
    if (d === 'palmier') for (const x of [-3.4, 0, 3.4]) { put(fond, cyl(0.1, 0.16, 3, 10), g3, [x, -0.9, 0], [0, 0, x * 0.03]); for (let i = 0; i < 7; i++) put(fond, ball(0.2, 12, 8), i % 2 ? g1 : g2, [x + Math.cos(i * 0.52) * 0.95, 0.75 + Math.sin(i * 0.52) * 0.65, 0], [0, 0, i * 0.52], [4.6, 0.7, 0.4]); }
    if (d === 'mur') for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { put(fond, box(2, 2.2, 0.3, 0.1), noir, [-4.6 + i * 2.3, -1.2 + j * 2.4, 0]); put(fond, ring(0.72, 0.09, 30), [g1, g2, g3][(i + j) % 3], [-4.6 + i * 2.3, -1.2 + j * 2.4, 0.2], [1.57, 0, 0]); put(fond, ball(0.34, 16, 10), alu, [-4.6 + i * 2.3, -1.2 + j * 2.4, 0.16]); }
    applyStyle(fond);
    for (const o of [...rampes.children]) wipe(o); faisceaux.length = 0;
    const tons = set.opt('lumiere');
    for (let i = 0; i < 9; i++) { const c2 = tons[i % tons.length], q = group(rampes, S[0] - 5.6 + i * 1.4, 6.45, S[1] - 1.9); put(q, cyl(0.15, 0.2, 0.32, 14), noir); put(q, ball(0.15, 12, 8), glow(c2, 1.4, 3), [0, -0.16, 0]); const ray = new THREE.Mesh(rayon(c2), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); q.add(ray); faisceaux.push({ q, ray, p: i * 0.7 }); }
    lamps(rampes, [-1, 1].flatMap((s) => swag([S[0] + s * 6.4, 6.4, S[1] + 3.5], [S[0] + s * 9.6, 2.9, S[1] + 11], 12, 0.9)), tons, 0.13); applyStyle(rampes);
  };
  for (const s of [-1, 1]) { put(ctx.still, cyl(0.06, 0.09, 3, 8), bois, [S[0] + s * 9.6, 1.5, S[1] + 11]); ctx.solid(S[0] + s * 9.6, S[1] + 11, { r: 0.2, tall: 3 }); }
  const remplir = () => { const n = set.opt('public'); while (foule.length > n) wipe(foule.pop().v.group); while (foule.length < n) { const i = foule.length, row = Math.floor(i / 12), v = new Visitor(live, { scale: 0.9 + ((i * 7) % 5) * 0.05 }); const x = S[0] - 7 + (i % 12) * 1.27 + (row % 2) * 0.5, z = S[1] + 5.2 + row * 1.15; v.group.position.set(x, 0, z); v.group.rotation.y = Math.PI; foule.push({ v, x, z, i }); } };
  const installer = () => { for (const o of [...pose.children]) wipe(o); instrument(set.opt('instrument').id, pose); applyStyle(pose); };
  // Le reste du groupe joue derrière.
  for (const [x, z, id, look] of [[-3.6, -1.6, 'basse', 0.3], [3.6, -1.5, 'clavier', -0.3], [0, -2.3, 'batterie', 0]]) { const g = group(live, S[0] + x, Y + 0.05, S[1] + z, look), v = new Visitor(g, { scale: 1.05 }); instrument(id, g); musiciens.push({ v, id }); }
  ctx.updaters.push((dt, time) => {
    temps = time; hype = Math.max(0, hype - dt); coup = Math.max(0, coup - dt * 3); pose.visible = !jeu;
    const vif = jeu || apercu ? 1 : 0.35;
    faisceaux.forEach((o) => { o.q.rotation.set(-0.12 + Math.sin(time * 1.3 * vif + o.p) * 0.16, 0, Math.sin(time * 0.9 * vif + o.p * 1.7) * 0.6); o.ray.material.opacity = (ctx.park.ciel?.night ? (jeu ? 0.2 : 0.28) : 0.05) * (1 + coup); });
    fond.children.forEach((o, i) => i && o.scale.setScalar?.(1 + coup * 0.06));
    for (const q of foule) { const fort = hype > 0; (fort ? poses.cheer : q.i % 4 === 0 ? poses.clap : poses.dance)(q.v, time + q.i * 0.3); q.v.group.position.y = (jeu || apercu) ? Math.abs(Math.sin(time * 5 + q.i * 0.9)) * (fort ? 0.3 : 0.08) : 0; }
    for (const m of musiciens) (m.id === 'basse' ? poses.hold : poses.drum)(m.v, time * (jeu || apercu ? 1 : 0.5));
  });

  const DEFS = { concert: ['Le grand concert', 'Appuyez sur la flèche quand elle entre dans le cercle : votre instrument joue'], impro: ['Improvisation', 'Jouez les notes que vous voulez, en rythme et sans toujours répéter la même'], echo: ['Répétez après le chanteur', 'Écoutez la phrase, puis rejouez-la avec les flèches'] };
  const defi = (mode) => ({
    id: `concert-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Saluer', freeze: true, shared: true, rule: DEFS[mode][1], buttons: [{ key: 'a', label: mode === 'impro' ? 'Solo !' : 'Saluer le public' }, { key: 'x', label: 'Sauter' }],
    arrows: { left: 'Note grave', down: 'Note douce', up: 'Note haute', right: 'Note aiguë' },
    result: (run) => (mode === 'concert' ? `Notes justes : ${run.score} · Meilleure série : ${run.s?.b?.best ?? 0}` : mode === 'impro' ? `Ambiance : ${run.score}` : `Phrases rejouées : ${run.score}`),
    start(run) {
      const s = partie(ctx, run, { fov: 52, stiff: 5, ciel: NUIT }); jeu++;
      const second = run.match && run.p.n === 2; s.x = run.match ? (second ? 2 : -2) : 0; s.ins = second ? set.opt('duo') : set.opt('instrument'); s.ride = mount(ctx, run, new THREE.Group(), { pose: 'idle' }); s.inst = instrument(s.ins.id, s.g); s.inst.position.set(S[0] + s.x, Y + 0.05, S[1] + 1.2); s.k = 0; s.way = 'left';
      const air = set.opt('musique');
      if (mode === 'concert') s.b = bande(run, air, { niveau: set.opt('niveau'), duree: 52, voix: s.ins.voix, hit: (w) => { frapper(s, w); if (s.b.combo % 10 === 0) { hype = 2.5; feu(s); } }, miss: (w) => w && sound.boing() });
      if (mode === 'impro') Object.assign(s, { ambiance: 20, hist: [], beat: 60 / air.bpm, n: -1, left: 50, peak: 0 });
      if (mode === 'echo') { run.lives = 3; Object.assign(s, { seq: [run.pick(WAYS), run.pick(WAYS), run.pick(WAYS)], phase: 'montre', step: 0, wait: 1 }); }
      s.dress();
    },
    dir(run, way) { note(run, mode, way); },
    action(run) { const s = run.s; s.bow = 1; hype = Math.max(hype, 1); if (mode === 'impro' && (s.solo ?? 0) <= 0) { s.solo = 8; if (s.ambiance > 55) { s.ambiance = Math.min(100, s.ambiance + 12); feu(s); cue(run, 'Quel solo !'); } else { s.ambiance -= 6; cue(run, 'Trop tôt pour un solo : chauffez d’abord la plage.'); } } },
    button(run, key) { if (key === 'x') { run.s.jump = 1; sound.pop(); } },
    update(run, dt) {
      const s = run.s, c = cran(s, s.ride.steer()); s.t += dt; if (c) note(run, mode, c); s.k = Math.max(0, s.k - dt * 4); s.bow = Math.max(0, (s.bow ?? 0) - dt * 1.4); s.jump = Math.max(0, (s.jump ?? 0) - dt * 2); s.solo = Math.max(0, (s.solo ?? 0) - dt);
      const saut = Math.sin(s.jump * Math.PI) * 0.8; s.ride.place(B.x + S[0] + s.x, Y + 0.05 + saut, B.z + S[1] + 1.2, 0, run.time); if (!['batterie', 'clavier', 'platines'].includes(s.ins.id)) s.inst.position.y = Y + 0.05 + saut;
      const h = s.ride.rider.body; h.posture(0.87, 0, Math.sin(s.bow * Math.PI) * 0.6, Math.sin(s.t * 4) * 0.08, Math.sin(s.t * 4) * 0.06); jouerGeste(s.ins.id, h, s.inst, s.t, s.k, s.way);
      const a = Math.sin(s.t * 0.28) * 0.5; s.look(S[0] + s.x + Math.sin(a) * 4.5, Y + 1.5 + Math.sin(s.t * 0.2) * 0.3, S[1] + 1.2 + Math.cos(a) * 4.5, S[0] + s.x * 0.8, Y + 1.25, S[1] + 0.6);
      ({ concert: suivre, impro: improviser, echo: repeter })[mode](run, dt);
    },
    stop(run) { if (!run.s) return; jeu--; run.s.fin(AT[0] + (run.match && run.p.n === 2 ? 0.8 : 0), AT[1], Math.PI); },
  });
  const frapper = (s, w) => { s.k = 1; s.way = w; coup = 1; };
  const feu = (s) => { for (const x of [-5, 5]) ctx.confetti.burst(at.set(B.x + S[0] + x, Y + 1, B.z + S[1] + 3), 50, 8, 0.5, set.opt('lumiere')[0]); for (const x of [-5.5, -2.5, 2.5, 5.5]) for (let i = 0; i < 14; i++) ctx.sparks.emit(at.set(B.x + S[0] + x, Y, B.z + S[1] + 3.2), new THREE.Vector3((Math.random() - 0.5) * 1.4, 5 + Math.random() * 4, (Math.random() - 0.5) * 1.4), set.opt('lumiere')[i % 3] ?? '#ffc531', 1.2, 1.8); sound.cheer?.(); void s; };
  const GAMME = { left: 0, down: 4, up: 7, right: 12 };
  function note(run, mode, way) {
    const s = run.s, air = set.opt('musique');
    if (mode === 'concert') { const word = s.b.hit(way); if (word) cue(run, word); return; }
    if (mode === 'echo' && s.phase !== 'choix') return;
    frapper(s, way); s.ins.voix(GAMME[way], air.base);
    if (mode === 'impro') {
      const u = s.t / s.beat * 2, off = Math.abs(u - Math.round(u)), juste = off < 0.24; s.hist.unshift(way); s.hist.length = Math.min(8, s.hist.length); const varie = new Set(s.hist.slice(0, 5)).size;
      s.ambiance = clamp(s.ambiance + (juste ? varie * 1.5 - 0.6 : -2.5), 0, 100); cue(run, juste ? (varie >= 3 ? 'La plage danse !' : 'En rythme ! Variez les notes.') : 'Un peu à côté du rythme.'); return;
    }
    if (way !== s.seq[s.step]) { run.lives--; run.flash(); sound.boing(); if (run.lives <= 0) return void run.end(run.score >= 5, run.score >= 5 ? 'Le chanteur vous engage !' : 'La phrase vous a échappé.'); cue(run, 'Presque ! Réécoutez.'); s.phase = 'montre'; s.step = 0; s.wait = 1; return; }
    if (++s.step === s.seq.length) { run.score++; hype = 2; sound.star(); cue(run, 'Le public chante avec vous !'); if (run.score >= 8) return void run.end(true, 'Le chanteur vous engage !'); s.seq.push(run.pick(WAYS)); s.phase = 'montre'; s.step = 0; s.wait = 1.3; }
  }
  function suivre(run, dt) { const s = run.s, b = s.b; b.update(dt); run.score = b.good; if (b.combo > 7) hype = Math.max(hype, 0.3); run.status(`Notes justes : ${b.good} sur ${b.total}`, `Série : ${b.combo}`); if (b.done) { const q = b.good / b.total; if (q >= 0.55) feu(s); run.end(q >= 0.55, q >= 0.85 ? 'Le public réclame une autre chanson !' : q >= 0.55 ? 'Quel concert !' : 'Le public attend la prochaine répétition.'); } }
  function improviser(run, dt) {
    const s = run.s, air = set.opt('musique'), n = Math.floor(s.t / s.beat); s.left -= dt; s.ambiance = Math.max(0, s.ambiance - dt * 2.2); s.peak = Math.max(s.peak, s.ambiance); run.score = Math.round(s.ambiance);
    if (n !== s.n) { s.n = n; if (run.drives) { sound.hiss(0.05, { freq: n % 2 ? 5200 : 180, gain: n % 2 ? 0.07 : 0.3, type: n % 2 ? 'bandpass' : 'lowpass' }); if (n % 4 === 0) sound.tone(air.base / 2, s.beat * 1.5, { type: 'triangle', gain: 0.16 }); } coup = Math.max(coup, 0.5); }
    if (s.ambiance > 70) hype = Math.max(hype, 0.3); run.status(`Ambiance : ${Math.round(s.ambiance)} sur 100`, `${Math.max(0, Math.ceil(s.left))} s`); if (s.t < 4) cue(run, 'Jouez sur chaque battement, en variant les flèches.');
    if (s.left <= 0) { const win = s.ambiance >= 60; if (win) feu(s); run.end(win, win ? 'La plage entière saute !' : 'Encore un peu de rythme, et la plage dansera.'); }
  }
  function repeter(run, dt) {
    const s = run.s; run.status(`Phrases : ${run.score} sur 8`, s.phase === 'montre' ? 'Écoutez…' : `Note ${s.step + 1} sur ${s.seq.length}`);
    if (!s.cases) { s.cases = document.createElement('div'); s.cases.className = 'bouquets'; run.stage.append(s.cases); } const show = s.phase === 'montre' && s.lit > 0 ? s.seq[s.step - 1] : s.k > 0.4 && s.phase === 'choix' ? s.way : null; const key = `${show}`; if (key !== s.key) { s.key = key; s.cases.innerHTML = WAYS.map((w) => `<b class="${w === show ? 'ici' : ''}" style="color:${TONES[w]}">${{ left: '←', down: '↓', up: '↑', right: '→' }[w]}</b>`).join(''); }
    s.lit = (s.lit ?? 0) - dt; if (s.phase !== 'montre') return; s.wait -= dt; if (s.wait > 0) return;
    if (s.step >= s.seq.length) { s.phase = 'choix'; s.step = 0; cue(run, 'À vous !'); return; } const w = s.seq[s.step++]; sound.tone(f(set.opt('musique').base, GAMME[w] + 12), 0.4, { type: 'triangle', gain: 0.2 }); s.lit = 0.38; s.wait = 0.55; if (s.step === s.seq.length) s.wait = 0.75;
  }
  const vue = survol(ctx, { around: (key) => (key === 'instrument' || key === 'duo' ? { x: B.x + S[0], y: Y + 0.85, z: B.z + S[1] + 1, far: 3.1, high: 0.9, from: 0, span: 0.6 } : key === 'public' ? { x: B.x + S[0], y: 1.5, z: B.z + S[1] + 7, far: 12, high: 7, from: 0, span: 0.5 } : { x: B.x + S[0], y: 3.2, z: B.z + S[1], far: 15, high: 1.2, from: 0, span: 0.45 }), close: () => { apercu = false; ctx.ciels.delete('concert'); } });
  Object.assign(set, attraction(ctx, {
    id: 'concert', name: 'Le concert de la plage', at: [...AT, 2.2], label: 'Monter sur scène', verb: 'Jouer',
    settings: [['instrument', 'Mon instrument', INSTRUMENTS], ['duo', 'Instrument du second', INSTRUMENTS, 1], ['musique', 'Morceau', AIRS], ['decor', 'Décor', DECORS], ['lumiere', 'Lumières', LUMIERES], ['public', 'Public', PUBLIC, 1], ['niveau', 'Niveau', NIVEAU, 1]],
    defis: ['concert', 'impro', 'echo'].map(defi),
    onSet: (k, v) => { if (k === 'instrument') installer(); if (k === 'decor' || k === 'lumiere') decorer(); if (k === 'public') remplir(); if (k === 'instrument' || k === 'duo') [0, 4, 7, 12].forEach((n, i) => setTimeout(() => v.voix(n, 220), i * 190)); if (k === 'musique') v.notes.slice(0, 8).forEach((n, i) => sound.tone(v.base * 2 ** (n / 12), 0.3, { type: v.son, gain: 0.07, delay: (i * 60) / v.bpm })); },
    gestes: () => ({ up: { label: 'Chauffer le public', run: () => { hype = 4; sound.cheer?.(); coup = 1; } }, down: { label: 'Jouer quelques notes', run: () => { const i = set.opt('instrument'); [0, 7, 4, 12].forEach((n, k) => setTimeout(() => i.voix(n, set.opt('musique').base), k * 170)); hype = 1.5; coup = 1; } } }),
    apercu: { ...vue, open(q) { ctx.ciels.set('concert', NUIT); apercu = true; vue.open(q); } },
  }));
  decorer(); remplir(); installer(); void temps; void cyl; void cone;
}
