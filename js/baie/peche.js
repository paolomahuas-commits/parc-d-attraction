// 27. La pêche à pied : la mer se retire, les flaques se découvrent. Dix-huit espèces à collectionner.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { B, SEA, ESTRAN, attraction, survol, partie, cue, clamp, wipe, sol, repose } from './lieu.js';

const AT = [-48, 12.5], CLE = 'parc.coquillages';
// [nom, forme, couleur, couleur des dessins, rareté]
export const COQUILLAGES = [
  ['Coque', 'eventail', '#f2dcb8', '#d9a86a', 1], ['Saint-Jacques', 'eventail', '#ff9a7a', '#fff0e0', 2], ['Pétoncle violet', 'eventail', '#b98ad8', '#f4e6ff', 3], ['Moule', 'moule', '#2f3a6a', '#6a7fc0', 1], ['Couteau', 'couteau', '#c9a06a', '#8a6238', 2], ['Palourde', 'rond', '#e0cfae', '#a98a5a', 1],
  ['Huître', 'rond', '#9aa3ad', '#dfe6ee', 2], ['Bigorneau', 'spirale', '#4a4452', '#8a8296', 1], ['Bulot', 'spirale', '#e8d2a0', '#b98f4e', 1], ['Troque rayé', 'cone', '#ff8a9a', '#fff0f4', 2], ['Patelle', 'cone', '#a8b06a', '#5f6a34', 1], ['Conque rose', 'conque', '#ffb9a8', '#ff7a8a', 3],
  ['Nautile', 'nautile', '#fff0dc', '#c0502f', 4], ['Étoile de mer', 'etoile', '#ff7a3a', '#ffd0a0', 2], ['Étoile bleue', 'etoile', '#3f7fe8', '#b0d4ff', 4], ['Oursin', 'oursin', '#7a3f9a', '#c08ae0', 2], ['Dollar des sables', 'dollar', '#efe4d0', '#b9a888', 3], ['Perle noire', 'perle', '#3a3550', '#9a8ad0', 5],
];
const SEAUX = [['Seau rouge', '#e2475f'], ['Seau bleu', '#2f7fe0'], ['Seau jaune', '#ffc531'], ['Seau vert', '#2fbf6a'], ['Seau violet', '#8b4fc4'], ['Seau rose', '#ff7ab8']];
const MAREES = [['Très lente', 120], ['Lente', 90], ['Normale', 65], ['Rapide', 48], ['Éclair', 34]];
const ABONDANCE = [['Rare', 10], ['Modeste', 15], ['Bonne', 22], ['Abondante', 32], ['Miraculeuse', 46]];
const CRABES = [['Endormis', 1.3], ['Tranquilles', 2.1], ['Vifs', 3], ['Rapides', 4], ['Fous', 5.2]];
const MOMENTS = [['Plein jour', null], ['Fin d’après-midi', { dusk: 0.4, night: 0 }], ['Couchant', { dusk: 0.75, night: 0 }], ['Crépuscule', { dusk: 1, night: 0.3 }], ['Nuit à la lanterne', { dusk: 1, night: 1 }]];

export function coquillage(i, parent = new THREE.Group()) {
  const [, kind, a, b] = COQUILLAGES[i], g = group(parent), A = paint(a, { rough: 0.35 }), Z = paint(b, { rough: 0.4 });
  if (kind === 'eventail') { for (let k = 0; k < 9; k++) { const t = -1.1 + k * 0.275; put(g, ball(0.13, 9, 7), k % 2 ? Z : A, [Math.sin(t) * 0.19, 0.06, Math.cos(t) * 0.19], [0, t, 0], [0.42, 0.55, 1.65]); } put(g, box(0.24, 0.07, 0.08, 0.03), A, [0, 0.04, -0.07]); }
  else if (kind === 'moule') { put(g, ball(0.2, 14, 9), A, [0, 0.07, 0], null, [0.55, 0.4, 1.25]); put(g, ball(0.19, 14, 9), Z, [0, 0.085, 0.03], null, [0.4, 0.4, 0.9]); }
  else if (kind === 'couteau') { put(g, cyl(0.07, 0.07, 0.72, 12), A, [0, 0.07, 0], [1.57, 0, 0], [1, 1, 0.6]); for (const z of [-0.2, 0, 0.2]) put(g, cyl(0.072, 0.072, 0.04, 12), Z, [0, 0.07, z], [1.57, 0, 0], [1, 1, 0.62]); }
  else if (kind === 'rond') { put(g, ball(0.2, 16, 10), A, [0, 0.07, 0], null, [1.1, 0.5, 0.95]); for (let k = 0; k < 3; k++) put(g, new THREE.TorusGeometry(0.16 - k * 0.045, 0.012, 5, 24).rotateX(1.57), Z, [0, 0.13 + k * 0.016, 0]); }
  else if (kind === 'spirale' || kind === 'conque') { const big = kind === 'conque'; for (let k = 0; k < 7; k++) put(g, ball(0.17 - k * 0.021, 12, 9), k % 2 ? Z : A, [Math.sin(k * 1.1) * 0.03, 0.14, 0.12 - k * 0.075], null, [1, 1, 0.75]); put(g, ball(big ? 0.17 : 0.1, 12, 8), Z, [0.13, 0.1, 0.12], [0, 0.4, 0.4], [0.5, big ? 1.1 : 0.8, 1.4]); if (big) for (let k = 0; k < 5; k++) put(g, cone(0.035, 0.12, 6), A, [0, 0.3 - k * 0.02, 0.1 - k * 0.07]); }
  else if (kind === 'cone') { put(g, cone(0.22, 0.26, 20), A, [0, 0.13, 0]); for (let k = 0; k < 4; k++) put(g, new THREE.TorusGeometry(0.2 - k * 0.05, 0.014, 5, 24).rotateX(1.57), Z, [0, 0.03 + k * 0.06, 0]); }
  else if (kind === 'nautile') { for (let k = 0; k < 15; k++) { const t = k * 0.42, r = 0.05 + k * 0.0125; put(g, ball(0.05 + k * 0.0085, 10, 8), k % 3 === 0 ? Z : A, [0, 0.22 + Math.cos(t) * r, Math.sin(t) * r], null, [0.75, 1, 1]); } }
  else if (kind === 'etoile') { for (let k = 0; k < 5; k++) for (let m = 0; m < 4; m++) put(g, ball(0.085 - m * 0.015, 9, 7), m === 1 ? Z : A, [Math.sin(k * 1.257) * m * 0.085, 0.05, Math.cos(k * 1.257) * m * 0.085], null, [1, 0.6, 1]); }
  else if (kind === 'oursin') { put(g, ball(0.15, 14, 10), A, [0, 0.13, 0]); for (let k = 0; k < 40; k++) { const y = 1 - (k / 39) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), t = k * 2.4; put(g, cone(0.013, 0.2, 4), k % 3 ? A : Z, [Math.cos(t) * r * 0.2, 0.13 + y * 0.2, Math.sin(t) * r * 0.2], [Math.sin(t) * r * 1.57, 0, -Math.cos(t) * r * 1.57]); } }
  else if (kind === 'dollar') { put(g, cyl(0.22, 0.23, 0.05, 26), A, [0, 0.04, 0]); for (let k = 0; k < 5; k++) put(g, ball(0.06, 9, 6), Z, [Math.sin(k * 1.257) * 0.1, 0.065, Math.cos(k * 1.257) * 0.1], [0, k * 1.257, 0], [0.45, 0.2, 1.2]); }
  else { put(g, ball(0.2, 14, 9), paint('#b9c0ca', { rough: 0.5 }), [0, 0.04, 0], null, [1.2, 0.3, 1]); put(g, ball(0.11, 18, 14), paint(a, { rough: 0.05, metal: 0.5 }), [0, 0.17, 0]); }
  return g;
}
const crabe = (parent, tone = '#ff5a3a') => { const g = group(parent), c = paint(tone, { rough: 0.4 }), legs = []; put(g, ball(0.24, 16, 10), c, [0, 0.2, 0], null, [1.25, 0.6, 0.95]); for (const s of [-1, 1]) { put(g, cyl(0.02, 0.02, 0.14, 6), c, [s * 0.09, 0.36, 0.14]); put(g, ball(0.045, 9, 7), paint('#fff'), [s * 0.09, 0.44, 0.15]); put(g, ball(0.024, 7, 5), paint('#201830'), [s * 0.09, 0.45, 0.19]); put(g, ball(0.12, 12, 8), c, [s * 0.34, 0.24, 0.24], null, [0.9, 0.7, 1.2]); put(g, cone(0.06, 0.16, 6), c, [s * 0.3, 0.27, 0.4], [1.3, 0, s * 0.3]); for (let k = 0; k < 3; k++) { const l = group(g, s * 0.24, 0.17, 0.04 - k * 0.12); put(l, cyl(0.025, 0.015, 0.34, 6), c, [s * 0.14, -0.07, 0], [0, 0, s * 1.1]); legs.push(l); } } g.userData.legs = legs; return g; };

export function pecheAPied(ctx) {
  const set = {}, at = new THREE.Vector3(), owned = new Set();
  try { for (const i of JSON.parse(localStorage.getItem(CLE)) ?? []) owned.add(i); } catch { /* stockage refusé */ }
  const garde = (i) => { if (owned.has(i)) return false; owned.add(i); try { localStorage.setItem(CLE, JSON.stringify([...owned])); } catch { /* idem */ } ranger(); return true; };
  // Les flaques de l'estran, et l'étal de la collection.
  const flaques = [];
  for (let i = 0; i < 9; i++) { const x = ESTRAN.x0 + 4 + ((i * 7) % 16), z = ESTRAN.z0 + 4 + ((i * 11) % 24), r = 0.9 + (i % 3) * 0.45, y = sol(x, z); flaques.push([x, z, r]); put(ctx.still, new THREE.CircleGeometry(r, 30).rotateX(-1.57), paint('#6fd0dd', { rough: 0.05, metal: 0.2 }), [x, y + 0.03, z], null, [1.25, 1, 1]); for (let k = 0; k < 9; k++) put(ctx.still, ball(0.16 + (k % 3) * 0.08, 8, 6), ctx.rock[k % 3], [x + Math.sin(k * 0.7) * r * 1.27, y + 0.03, z + Math.cos(k * 0.7) * r * 1.02], [0, k, 0], [1, 0.6, 1]); }
  for (let i = 0; i < 26; i++) { const x = ESTRAN.x0 + 2 + ctx.rand() * 19, z = ESTRAN.z0 + 2 + ctx.rand() * 26, y = sol(x, z); for (let k = 0; k < 4; k++) put(ctx.still, ball(0.14, 7, 5), paint(k % 2 ? '#4a7a3a' : '#6f5a2c', { rough: 0.7 }), [x + Math.sin(k * 2) * 0.16, y + 0.02, z + Math.cos(k * 2) * 0.2], [0, k, 0], [0.5, 0.2, 1.8]); }
  const etal = group(ctx.live, AT[0] + 4.6, 0, AT[1] - 5.4, 0.1), places = group(etal), wood = paint('#9a6a3c', { rough: 0.95 });
  put(etal, box(4.6, 0.1, 1.9, 0.03), wood, [0, 0.95, 0], [0.16, 0, 0]); for (const x of [-2, 2]) for (const z of [-0.7, 0.7]) put(etal, cyl(0.06, 0.07, 0.95, 8), wood, [x, 0.46, z]); put(etal, box(4.3, 0.03, 1.6, 0.01), paint('#2f5f8a', { rough: 1 }), [0, 1.01, 0], [0.16, 0, 0]); ctx.solid(AT[0] + 4.6, AT[1] - 5.4, { hw: 2.4, hd: 1.1, tall: 1.4 });
  { const sign = board('Ma collection', '#2f7fe0', 3.2, 0.6); sign.position.set(0, 2.35, -0.7); etal.add(sign); for (const s of [-1, 1]) put(etal, cyl(0.05, 0.05, 2.3, 8), wood, [s * 1.7, 1.15, -0.72]); }
  const ombre = paint('#1f4468', { rough: 1 });
  function ranger() { for (const o of [...places.children]) wipe(o); COQUILLAGES.forEach((c, i) => { const x = -1.9 + (i % 9) * 0.475, z = -0.35 + Math.floor(i / 9) * 0.75, y = 1.03 - z * 0.16; if (owned.has(i)) { const g = coquillage(i, places); g.position.set(x, y, z); g.rotation.set(0.16, 0.3, 0); g.scale.setScalar(0.95); } else put(places, cyl(0.15, 0.15, 0.015, 20), ombre, [x, y, z], [0.16, 0, 0]); }); applyStyle(places); }
  const seau = group(ctx.live, AT[0] - 1.9, 0.02, AT[1] - 1.5);
  const peindre = () => { for (const o of [...seau.children]) wipe(o); seauNeuf(seau); applyStyle(seau); };
  const seauNeuf = (parent) => { const c = paint(set.opt('seau'), { rough: 0.35, side: THREE.DoubleSide }); put(parent, new THREE.CylinderGeometry(0.3, 0.22, 0.44, 22, 1, true), c, [0, 0.24, 0]); put(parent, cyl(0.22, 0.22, 0.03, 20), c, [0, 0.03, 0]); put(parent, new THREE.TorusGeometry(0.3, 0.02, 7, 26).rotateX(1.57), paint('#fff7ef'), [0, 0.46, 0]); put(parent, new THREE.TorusGeometry(0.29, 0.015, 6, 20, Math.PI), paint('#fff7ef'), [0, 0.46, 0]); put(parent, cyl(0.02, 0.02, 0.6, 6), paint('#ffd23f'), [0.4, 0.28, 0.1], [0.2, 0, -0.3]); put(parent, box(0.16, 0.22, 0.04, 0.02), paint('#ffd23f'), [0.49, 0.02, 0.14], [0.2, 0, -0.3]); };

  const DEFS = { panier: ['Le panier de la marée', 'Ramassez douze trésors et revenez au seau avant que la mer ne remonte'], crabes: ['La course aux crabes', 'Attrapez les crabes qui filent de côté : approchez par derrière'], commande: ['La commande du cuisinier', 'Rapportez exactement les coquillages demandés'] };
  const defi = (mode) => ({
    id: `peche-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: mode === 'crabes' ? 'Attraper' : 'Ramasser', rule: DEFS[mode][1], buttons: [{ key: 'a', label: mode === 'crabes' ? 'Attraper' : 'Ramasser' }], arrows: { left: '—', right: '—', up: '—', down: '—' },
    result: (run) => (mode === 'panier' ? `Trésors rapportés : ${run.score}` : mode === 'crabes' ? `Crabes : ${run.score}` : `Commandes : ${run.score}`),
    start(run) {
      const s = partie(ctx, run, { ciel: set.opt('moment') }); s.eye.rendre(); ctx.sortis = (ctx.sortis ?? 0) + 1;
      Object.assign(s, { left: set.opt('maree'), full: set.opt('maree'), things: [], bag: [], news: 0 }); const w = run.p.walk; w.stance = null; w.pos.set(B.x + AT[0], sol(...AT), B.z + AT[1] + 3); w.facing = 0; w.camYaw = Math.PI; s.keep = w.indoor; w.indoor = { dist: 7.4, pitch: 0.5, by: 'baie' };
      s.halo = group(s.g); put(s.halo, ring(0.5, 0.045, 30), glow('#ffcf3a', 1.1, 2.6)); s.halo.visible = false;
      if (set.opt('moment')?.night) { s.lamp = new THREE.PointLight('#ffcf8a', 26, 15, 1.6); s.g.add(s.lamp); }
      if (mode === 'crabes') for (let i = 0; i < 9; i++) { const g = crabe(s.g, run.pick(['#ff5a3a', '#e2475f', '#ff8a3a', '#3f7fd8'])); g.scale.setScalar(1.15); s.things.push({ g, x: run.rand(ESTRAN.x0 + 3, ESTRAN.x1 - 2), z: run.rand(ESTRAN.z0 + 5, ESTRAN.z1 - 5), a: run.rand(0, 6.3), crab: true }); }
      else for (let i = 0; i < set.opt('abondance') + (mode === 'commande' ? 8 : 0); i++) semer(run);
      if (mode === 'commande') { run.lives = 3; s.chef = new Visitor(s.g, { scale: 1.1 }); s.chef.group.position.set(AT[0] - 3.4, 0, AT[1] - 1.5); s.chef.group.rotation.y = 0.6; s.tray = group(s.g, AT[0] - 1.9, 2.1, AT[1] - 1.5); demander(run); }
      s.dress();
    },
    dir() {}, button() {}, action(run) { prendre(run, mode); }, update(run, dt) { pecher(run, dt, mode); },
    stop(run) { const s = run.s; if (!s) return; ctx.sortis--; ctx.ciels.delete(run); ctx.mer.sea.position.y = SEA; const w = run.p.walk; w.indoor = s.keep ?? null; wipe(s.g); repose(run.p, AT[0], AT[1], 0); },
  });
  function semer(run, want = null) { const s = run.s, r = run.random(), rare = r < 0.5 ? 1 : r < 0.78 ? 2 : r < 0.91 ? 3 : r < 0.975 ? 4 : 5, k = want ?? run.pick(COQUILLAGES.map((c, i) => i).filter((i) => COQUILLAGES[i][4] === rare)), x = run.rand(ESTRAN.x0 + 2.5, ESTRAN.x1 - 2.5), z = run.rand(ESTRAN.z0 + 3, ESTRAN.z1 - 4), g = coquillage(k, s.g); g.scale.setScalar(1.45); g.rotation.y = run.rand(0, 6.3); applyStyle(g); s.things.push({ g, x, z, k }); g.position.set(x, sol(x, z) + 0.03, z); }
  function demander(run) { const s = run.s, near = [...new Set(s.things.map((t) => t.k))]; while (near.length < 3) { const k = run.pick(COQUILLAGES.map((_, i) => i).filter((i) => !near.includes(i))); near.push(k); semer(run, k); } s.order = run.shuffle(near).slice(0, 3); montrer(s); }
  function montrer(s) { for (const o of [...s.tray.children]) wipe(o); put(s.tray, box(2.3, 0.95, 0.08, 0.1), paint('#fff7ef'), [0, 0, 0]); s.order.forEach((k, i) => { const g = coquillage(k, s.tray); g.position.set(-0.7 + i * 0.7, -0.2, 0.12); g.rotation.x = 0.9; g.scale.setScalar(1.15); }); applyStyle(s.tray); }
  const pos = (run) => [run.p.walk.pos.x - B.x, run.p.walk.pos.z - B.z];
  const proche = (run) => { const [x, z] = pos(run), s = run.s; return s.things.map((t) => ({ t, d: Math.hypot(t.x - x, t.z - z) })).filter((o) => o.d < (o.t.crab ? 1.55 : 1.7)).sort((a, b) => a.d - b.d)[0]?.t; };
  function prendre(run, mode) {
    const s = run.s, t = proche(run), [px, pz] = pos(run);
    if (mode === 'panier' && !t && s.bag.length && Math.hypot(px - AT[0] + 1.9, pz - AT[1] + 1.5) < 2.4) return deposer(run);
    if (!t) { sound.click(0.5); return; }
    if (mode === 'panier' && s.bag.length >= 4) { cue(run, 'Les mains sont pleines : videz-les dans le seau.'); sound.boing(); return; }
    s.things.splice(s.things.indexOf(t), 1); wipe(t.g); sound.pop(); ctx.confetti.burst(at.set(B.x + t.x, 0.4, B.z + t.z), 12, 3, 0.3, '#ffe08a');
    if (t.crab) { run.score++; sound.note(4 + run.score, 0.16); cue(run, 'Attrapé !'); return; }
    const c = COQUILLAGES[t.k], neuf = garde(t.k); if (neuf) { s.news++; sound.star(); ctx.say(`Nouveau dans votre collection : ${c[0].toLowerCase()} (${owned.size} sur 18).`); }
    if (mode === 'panier') { s.bag.push(t.k); cue(run, s.bag.length >= 4 ? 'Mains pleines : retournez au seau !' : `${c[0]}.`); semer(run); }
    else if (s.order.includes(t.k)) { s.order.splice(s.order.indexOf(t.k), 1); sound.note(8, 0.18); cue(run, 'C’est bien celui-là !'); if (!s.order.length) { run.score++; sound.star(); cue(run, 'Le cuisinier est ravi !'); if (run.score >= 4) return void run.end(true, 'Le plateau de la mer est complet !'); semer(run); semer(run); demander(run); } else montrer(s); }
    else { run.lives--; run.flash(); sound.boing(); cue(run, `Le cuisinier n’a pas demandé : ${c[0].toLowerCase()}.`); semer(run); if (run.lives <= 0) run.end(false, 'Le cuisinier s’arrache la toque.'); }
  }
  function deposer(run) { const s = run.s; run.score += s.bag.length; s.bag = []; sound.star(); cue(run, 'Dans le seau !'); if (run.score >= 12) run.end(true, `Panier rempli, et ${s.news} découvertes !`); }
  function pecher(run, dt, mode) {
    const s = run.s, [px, pz] = pos(run); s.t += dt; s.left -= dt; const k = 1 - clamp(s.left / s.full, 0, 1); ctx.mer.sea.position.y = SEA + 0.3 * k * k; if (s.lamp) s.lamp.position.set(px, 2.3, pz + 0.4);
    const t = proche(run); s.halo.visible = Boolean(t); if (t) s.halo.position.set(t.x, sol(t.x, t.z) + 0.07, t.z);
    for (const c of s.things) if (c.crab) { const dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz), v = set.opt('crabes'), scared = d < 4; if (scared) { const away = Math.atan2(dx, dz); c.a += Math.atan2(Math.sin(away - c.a), Math.cos(away - c.a)) * dt * 2.2; } else c.a += Math.sin(s.t * 0.8 + c.x) * dt; const go = (scared ? v * (Math.sin(s.t * 1.7 + c.z) > 0.72 ? 0.15 : 1) : 0.4) * dt; c.x += Math.sin(c.a) * go; c.z += Math.cos(c.a) * go; if (c.x < ESTRAN.x0 + 1.5 || c.x > ESTRAN.x1 - 1.5 || c.z < ESTRAN.z0 + 1 || c.z > ESTRAN.z1 - 2) { c.a += Math.PI * 0.7; c.x = clamp(c.x, ESTRAN.x0 + 1.6, ESTRAN.x1 - 1.6); c.z = clamp(c.z, ESTRAN.z0 + 1.1, ESTRAN.z1 - 2.1); } c.g.position.set(c.x, sol(c.x, c.z) + 0.02, c.z); c.g.rotation.y = c.a + Math.PI / 2; c.g.userData.legs.forEach((l, i) => (l.rotation.z = Math.sin(s.t * (scared ? 24 : 7) + i * 1.9) * 0.3)); }
    if (mode === 'crabes' && run.score >= 9) return void run.end(true, 'Les neuf crabes sont au seau… et repartiront ce soir !');
    if (s.chef) poses.wave(s.chef, s.t);
    if (s.left <= 0) { if (s.bag?.length && mode === 'panier' && Math.hypot(px - AT[0], pz - AT[1]) < 4) run.score += s.bag.length; return void run.end(false, 'La mer est remontée.'); }
    if (s.t < 4) cue(run, mode === 'crabes' ? 'Coupez la route aux crabes, puis appuyez sur A.' : mode === 'panier' ? 'Quatre trésors à la fois, puis retour au seau.' : 'Le plateau du cuisinier montre ce qu’il attend.');
    run.status(mode === 'panier' ? `Seau : ${run.score} sur 12 · Mains : ${s.bag.length} sur 4` : mode === 'crabes' ? `Crabes : ${run.score} sur 9` : `Commandes : ${run.score} sur 4`, `Marée : ${Math.ceil(s.left)} s`);
  }
  const vue = survol(ctx, { around: (key) => (key === 'seau' ? { x: B.x + AT[0] - 1.9, y: 0.35, z: B.z + AT[1] - 1.5, far: 1.9, high: 0.8 } : key === 'moment' || key === 'maree' ? { x: B.x - 48, y: 0, z: B.z + 26, far: 17, high: 7, from: Math.PI, span: 0.5 } : { x: B.x + AT[0] + 4.6, y: 0.95, z: B.z + AT[1] - 5.4, far: 3.6, high: 1.5, from: 0.1, span: 0.45 }), close: () => ctx.ciels.delete('peche') });
  Object.assign(set, attraction(ctx, {
    id: 'peche', name: 'La pêche à pied', at: [...AT, 2.2], label: 'Prendre un seau', verb: 'Pêcher',
    settings: [['seau', 'Seau', SEAUX], ['moment', 'Moment', MOMENTS], ['maree', 'Marée montante', MAREES, 1], ['abondance', 'Coquillages', ABONDANCE, 2], ['crabes', 'Crabes', CRABES, 1]],
    defis: ['panier', 'crabes', 'commande'].map(defi), onSet: (k) => { if (k === 'seau') peindre(); if (k === 'moment' && ctx.visiteur?.walk.vitrine) ciel(); },
    gestes: () => ({ up: { label: 'Voir ma collection', run: () => ctx.say(owned.size ? `Votre collection : ${owned.size} espèces sur 18. ${18 - owned.size ? 'Les ronds vides attendent les autres.' : 'Elle est complète !'}` : 'Votre collection est vide : la marée est basse, allez-y !') }, down: { label: 'Écouter un coquillage', run: () => { sound.hiss(2.4, { freq: 700, gain: 0.12, to: 300 }); ctx.say('On y entend la mer.'); } } }),
    apercu: { ...vue, open(q) { ciel(); vue.open(q); } },
  }));
  function ciel() { const c = set.opt('moment'); if (c) ctx.ciels.set('peche', c); else ctx.ciels.delete('peche'); }
  ctx.coquillages = owned; peindre(); ranger(); void flaques;
}
