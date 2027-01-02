// 33. Le grand défilé de la plage : on choisit chaque char, leur ordre, les costumes et la musique.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, cone, ball, ring, put, group, board } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { buildFloat } from '../fete/defile.js';
import { B, attraction, survol, partie, mount, cue, clamp, wipe, cran } from './lieu.js';
import { AIRS } from './barbecue.js';
import { bande, orchestre } from './rythme.js';

const AT = [-44, -6], Z = -1.4, X0 = -52, X1 = 52, PAS = 10.6, VITE = 2.1, LONG = X1 - X0;
const CHARS = [
  ['Le gros gâteau', 'gateau'], ['Le dragon', 'dragon'], ['Le manège', 'manege'], ['Le bateau pirate', 'pirate'], ['La fusée', 'fusee'], ['L’éléphant', 'elephant'], ['La baleine', 'baleine'], ['L’orchestre', 'musique'], ['La licorne', 'licorne'], ['Le robot', 'robot'],
  ['Le cirque', 'cirque'], ['Le château', 'chateau'], ['La lune', 'lune'], ['Les lanternes', 'lanternes'], ['Le traîneau', 'traineau'], ['Le sapin', 'sapin'], ['Le bonhomme de neige', 'bonhomme'], ['Les pingouins', 'pingouins'], ['La citrouille', 'citrouille'], ['Le fantôme', 'fantome'],
  ['Le champignon', 'champignon'], ['Le grand masque', 'masque'], ['La plage', 'plage'], ['Les glaces', 'glace'], ['Les fleurs', 'fleurs'], ['Le papillon', 'papillon'], ['Les parapluies', 'parapluies'], ['Le canard', 'canard'], ['La grenouille', 'grenouille'],
], NOMS = Object.fromEntries(CHARS.map(([n, k]) => [k, n]));
const COSTUMES = [
  ['Fanfare rouge', { top: '#d8364a', pants: '#fff7ef', cap: '#ffc531', plus: 'plumet' }], ['Pirates', { top: '#33294a', pants: '#7a4a2a', cap: '#1b1838', plus: 'bandeau' }], ['Abeilles', { top: '#ffc531', pants: '#33294a', cap: '#ffc531', plus: 'ailes' }], ['Fées', { top: '#ffb3dd', pants: '#c9a0ff', cap: '#fff7ef', plus: 'ailes' }],
  ['Cosmonautes', { top: '#eef4ff', pants: '#dfe6f4', cap: '#4aa8ff', plus: 'bulle' }], ['Arlequins', { top: '#2fbf8a', pants: '#8b4fc4', cap: '#ff5d97', plus: 'collerette' }], ['Super-héros', { top: '#3f7fd8', pants: '#e2475f', cap: '#3f7fd8', plus: 'cape' }], ['Ananas', { top: '#ffb52e', pants: '#d88a2a', cap: '#2f9f4a', plus: 'feuilles' }],
];
const DANSEURS = [['Deux par char', 2], ['Quatre par char', 4], ['Six par char', 6], ['Huit par char', 8], ['Aucun danseur', 0]];
const PLUIES = [['Confettis', ['#ff5d97', '#ffc531', '#3fb8ff', '#2fbf8a']], ['Pétales de rose', ['#ff9ad0', '#ffd0e4', '#e2475f']], ['Étoiles d’or', ['#ffd23f', '#fff3b0']], ['Flocons', ['#ffffff', '#cfeaff']], ['Bulles', ['#bff0ff', '#e8d0ff']]];
const VIDE = ['Pas de char', null];

function habit(v, plus, c) {
  const g = group(v.body), p = paint(c.cap), or = paint('#ffc531', { rough: 0.3, metal: 0.5 });
  if (plus === 'plumet') { put(g, cyl(0.13, 0.13, 0.2, 14), paint(c.top), [0, 1.78, 0]); put(g, cone(0.06, 0.3, 8), paint('#ffffff'), [0, 2, 0.05]); for (const s of [-1, 1]) put(g, ball(0.09, 9, 7), or, [s * 0.22, 1.35, 0], null, [1.2, 0.5, 1]); }
  if (plus === 'bandeau') { put(g, box(0.5, 0.05, 0.05), paint('#1b1838'), [0, 1.74, 0.12]); put(g, cone(0.24, 0.2, 3), paint('#1b1838'), [0, 1.84, 0], [0, 0.5, 0], [1.3, 1, 0.5]); put(g, ball(0.045, 8, 6), paint('#ffffff'), [0, 1.84, 0.14]); }
  if (plus === 'ailes') for (const s of [-1, 1]) { put(g, ball(0.22, 12, 8), glow('#eaf8ff', 0.3, 0.9), [s * 0.26, 1.35, -0.2], [0, s * 0.5, s * -0.5], [1, 1.5, 0.12]); put(g, cyl(0.008, 0.008, 0.2, 5), p, [s * 0.06, 1.85, 0], [0, 0, s * -0.3]); put(g, ball(0.03, 7, 5), p, [s * 0.09, 1.95, 0]); }
  if (plus === 'bulle') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14), new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false })); b.position.y = 1.6; g.add(b); put(g, box(0.3, 0.4, 0.16, 0.05), paint('#c9ced8'), [0, 1.2, -0.2]); }
  if (plus === 'collerette') { for (let i = 0; i < 10; i++) put(g, ball(0.06, 8, 6), paint(i % 2 ? '#ffffff' : '#ffc531'), [Math.sin(i * 0.628) * 0.2, 1.36, Math.cos(i * 0.628) * 0.17]); for (const s of [-1, 1]) { put(g, cone(0.07, 0.3, 8), paint(s > 0 ? '#ff5d97' : '#3fb8ff'), [s * 0.14, 1.85, 0], [0, 0, s * -0.7]); put(g, ball(0.035, 7, 5), or, [s * 0.26, 1.95, 0]); } }
  if (plus === 'cape') { put(g, box(0.44, 0.75, 0.03, 0.01), paint('#e2475f'), [0, 1, -0.2], [0.16, 0, 0]); put(g, box(0.16, 0.16, 0.02), or, [0, 1.18, 0.15], [0, 0, 0.785]); }
  if (plus === 'feuilles') for (let i = 0; i < 7; i++) put(g, cone(0.05, 0.36, 5), paint(i % 2 ? '#2f9f4a' : '#5fc46a'), [Math.sin(i) * 0.06, 1.88, Math.cos(i) * 0.06], [Math.cos(i) * 0.5, 0, -Math.sin(i) * 0.5]);
  applyStyle(g);
}

export function parade(ctx) {
  const set = {}, scene = group(ctx.live), at = new THREE.Vector3(), bois = paint('#7a5030', { rough: 1 });
  const chars = new Map(); let troupe = [], tete = 0, joue = 0, voir = 0, libre = 0, air = null, sale = true, pose = 1;
  // Les deux arches de ballons, l'atelier du défilé et son panneau.
  for (const [x, k] of [[X0 + 2, 0], [X1 - 8, 3]]) { const g = group(ctx.still, x, 0, Z); for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI; put(g, ball(0.48, 12, 9), paint(['#e2475f', '#ffb52e', '#2fbf8a', '#3f7fd8', '#8b4fc4', '#ff6fae'][(i + k) % 6], { rough: 0.25 }), [0, 1 + Math.sin(a) * 5.2, Math.cos(a) * 2.7]); } for (const s of [-1, 1]) ctx.solid(x, Z + s * 2.7, { r: 0.55, tall: 3 }); }
  { const sign = board('Grand défilé', '#8b4fc4', 3.6, 0.72); sign.position.set(AT[0] - 3, 2.4, AT[1] - 1); ctx.live.add(sign); for (const s of [-1, 1]) put(ctx.still, cyl(0.05, 0.07, 2.5, 8), bois, [AT[0] - 3 + s * 1.8, 1.2, AT[1] - 1.05]); }
  const rangs = () => ['char1', 'char2', 'char3', 'char4', 'char5'].map((k) => set.opt(k)).filter(Boolean);
  const TEINTES = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf8a', '#8b4fc4'];
  const habiller = () => { for (const o of troupe) wipe(o.v.group); troupe = []; const c = set.opt('costume'), n = set.opt('danseurs'); for (let i = 0; i < 5; i++) for (let k = 0; k < n; k++) { const v = new Visitor(scene, { scale: 1, wear: c }); habit(v, c.plus, c); v.group.visible = false; troupe.push({ v, i, side: k % 2 ? 1 : -1, back: (k >> 1) * 1.5 }); } };
  // Un char n'est construit que lorsqu'on le demande, puis il sert à tous les défilés.
  const ranger = () => { const liste = rangs(), libres = new Map(); for (const c of chars.values()) { c.g.visible = false; } const ligne = []; liste.forEach((kind, i) => { const n = libres.get(kind) ?? 0, cle = `${kind}${n}`; libres.set(kind, n + 1); if (!chars.has(cle)) chars.set(cle, buildFloat(scene, kind, TEINTES[i], TEINTES[(i + 2) % 5])); ligne.push(chars.get(cle)); }); ranger.ligne = ligne; sale = false; return ligne; };
  const xDe = (i) => tete - 4 - i * PAS;
  const placer = (dt, time) => {
    const ligne = ranger.ligne ?? [];
    ligne.forEach((c, i) => { const x = xDe(i), on = x > X0 - 1 && x < X1; c.g.visible = on && (joue > 0 || voir > 0 || libre > 0); if (!c.g.visible) return; c.g.position.set(x, 0, Z); c.g.rotation.y = Math.PI / 2; c.g.scale.setScalar(clamp(Math.min(x - X0 + 1, X1 - x) / 4, 0.01, 1)); for (const w of c.wheels) w.rotation.x += (pose * VITE * dt) / 0.42; if (c.motion === 'tour') c.moving.rotation.y = time * 0.5; else if (c.motion === 'balance') c.moving.rotation.set(0, Math.sin(time * 0.9 + i) * 0.16, Math.sin(time * 1.8 + i) * 0.045); else c.moving.position.y = c.base + Math.abs(Math.sin(time * 2.2 + i)) * 0.16; });
    for (const o of troupe) { const x = xDe(o.i) - 4.4 - o.back * 0.5, on = o.i < ligne.length && ligne[o.i].g.visible && x > X0 + 2 && x < X1 - 3; o.v.group.visible = on; if (!on) continue; poses[(Math.floor(time / 4) + o.i) % 3 ? 'dance' : 'cheer'](o.v, time); o.v.group.position.x = x + (o.back % 3) * 0.5; o.v.group.position.z = Z + o.side * (0.7 + o.back * 0.42); o.v.group.rotation.y = Math.PI / 2 + Math.sin(time * 2 + o.i) * 0.5; }
  };
  // Le public du bord de l'allée.
  const public_ = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, v = new Visitor(scene, {}); const q = { v, x: -44 + i * 3.5 + Math.sin(i * 4) * 0.8, z: Z + s * (3 + (i % 3) * 0.35), s, i, bras: 0 }; if (Math.abs(q.x) < 3 && s < 0) q.z -= 0.5; v.group.position.set(q.x, 0, q.z); v.group.rotation.y = s > 0 ? Math.PI : 0; public_.push(q); }
  const lancerConfettis = (x, n = 16) => { const c = set.opt('pluie'); ctx.confetti.burst(at.set(B.x + x, 4.6, B.z + Z), n, 4, 0.5, c[Math.floor(Math.random() * c.length)]); };
  ctx.updaters.push((dt, time) => {
    if (sale && (joue || voir || libre)) ranger();
    const actif = joue > 0 || voir > 0 || libre > 0, n = (ranger.ligne ?? []).length;
    if (libre > 0 && !joue) { tete += VITE * dt; air?.update(dt); if (tete - n * PAS > LONG + X0 + 6) libre = 0; if (Math.random() < dt * 2) lancerConfettis(xDe(Math.floor(Math.random() * n))); }
    if (voir > 0 && !joue && !libre) { pose = 0.15; tete = X0 + 14 + n * PAS; } else pose = 1;
    placer(dt, time);
    for (const q of public_) { q.v.group.visible = actif; if (!actif) continue; const pres = (ranger.ligne ?? []).some((c, i) => Math.abs(xDe(i) - q.x) < 9); (q.bras > 0 || (pres && !joue) ? poses.cheer : pres ? poses.clap : poses.stand)(q.v, time + q.i); }
  });

  const DEFS = { tete: ['En tête du défilé', 'Menez la parade : la bonne flèche dans le cercle fait tourner votre bâton'], bonbons: ['Pluie de bonbons', 'Visez les enfants qui lèvent les bras, et lancez-leur des bonbons'], ordre: ['Le bon ordre', 'Regardez passer le défilé, puis retrouvez l’ordre des chars'] };
  const FLECHES = { left: '←', up: '↑', right: '→', down: '↓' }, ORDRE = Object.keys(FLECHES);
  const defi = (mode) => ({
    id: `parade-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: mode === 'bonbons' ? 'Lancer' : 'Saluer', freeze: true, shared: true, rule: DEFS[mode][1], buttons: [{ key: 'a', label: mode === 'bonbons' ? 'Lancer des bonbons' : 'Saluer la foule' }],
    arrows: mode === 'tete' ? { left: 'Tourner', down: 'Baisser', up: 'Lancer en l’air', right: 'Pointer' } : mode === 'ordre' ? { left: 'Char de gauche', up: 'Char du haut', right: 'Char de droite', down: 'Char du bas' } : { left: 'Viser à gauche', right: 'Viser à droite', up: '—', down: '—' },
    result: (run) => (mode === 'tete' ? `Figures réussies : ${run.score} · Meilleure série : ${run.s?.b?.best ?? 0}` : mode === 'bonbons' ? `Enfants régalés : ${run.score}` : `Chars retrouvés : ${run.score}`),
    start(run) {
      const s = partie(ctx, run, { fov: 56, stiff: 5 }); if (!joue) tete = X0 + 6; joue++; libre = 0; if (sale) ranger(); const second = run.match && run.p.n === 2; s.d = second ? 1 : run.match ? -1 : 0;
      s.ride = mount(ctx, run, new THREE.Group(), { pose: mode === 'tete' ? 'course' : 'idle' }); s.k = 0; s.way = 'left'; const c = set.opt('musique');
      if (mode === 'tete') { s.baton = group(s.g); put(s.baton, cyl(0.022, 0.022, 1, 9), paint('#e8edf5', { metal: 0.8, rough: 0.2 }), [0, 0, 0]); put(s.baton, ball(0.1, 14, 10), paint('#ffc531', { metal: 0.6, rough: 0.25 }), [0, 0.52, 0]); put(s.baton, ball(0.05), paint('#e2475f'), [0, -0.52, 0]); s.b = bande(run, c, { niveau: 0.95, duree: 46, hit: () => { s.k = 1; if (s.b.combo % 8 === 0) lancerConfettis(tete, 40); } }); } else s.air = orchestre(c, { fort: 0.8 });
      if (mode === 'bonbons') { s.cote = s.d || 1; s.aim = 4; s.left = 60; s.vols = []; s.next = 1; s.proche = () => public_.filter((o) => o.s === s.cote && o.bras > 0.7).sort((a, b) => Math.abs(a.x - s.vise) - Math.abs(b.x - s.vise))[0]; s.viseur = put(s.g, ring(0.6, 0.06, 28), glow('#ffd23f', 1, 2.4), [0, 0.1, 0]); }
      if (mode === 'ordre') { run.lives = 3; s.phase = 'passe'; s.manche = 0; preparer(run); }
      s.dress();
    },
    dir(run, way) { jouer(run, mode, way); },
    action(run) { if (mode === 'bonbons') return lancer(run); run.s.salut = 1; sound.pop(); },
    button() {}, update(run, dt) {
      const s = run.s, st = s.ride.steer(), c = cran(s, st); s.t += dt; if (c) jouer(run, mode, c); s.k = Math.max(0, s.k - dt * 2.6); s.salut = Math.max(0, (s.salut ?? 0) - dt); if (run.drives && mode !== 'ordre') { tete += VITE * dt; if (mode === 'bonbons' && tete > X1 - 2) tete = X0 + 24; if (Math.random() < dt) lancerConfettis(xDe(0), 10); } if (run.drives) s.air?.update(dt);
      ({ tete: mener, bonbons: regaler, ordre: retrouver })[mode](run, dt, st);
    },
    stop(run) { if (!run.s) return; joue--; if (!joue) for (const q of public_) q.bras = 0; if (mode === 'ordre') sale = true; run.s.fin(AT[0] + (run.match && run.p.n === 2 ? 0.8 : 0), AT[1], 0); },
  });
  function jouer(run, mode, way) { const s = run.s; if (mode === 'tete') { s.way = way; const w = s.b.hit(way); if (w) cue(run, w); } if (mode === 'ordre' && s.choix) repondre(run, way); }
  function mener(run, dt) {
    const s = run.s, b = s.b, h = s.ride.rider, x = tete + 1.4, z = Z + s.d * 1.1; b.update(dt); run.score = b.good; h.speed = VITE; s.ride.place(B.x + x, 0, B.z + z, Math.PI / 2, run.time);
    const haut = s.way === 'up' ? Math.sin(s.k * Math.PI) * 1.6 : 0, hy = s.way === 'down' ? 1 : 1.75; h.body.hold(1, 0.34, s.k > 0 ? hy : 1.45, 0.3); if (s.salut > 0) h.body.hand(0, -0.35 + Math.sin(s.t * 12) * 0.12, 2, 0.1); s.baton.position.set(x + 0.3, (s.k > 0 ? hy : 1.45) + haut, z + 0.34); s.baton.rotation.set(s.way === 'right' ? 1.2 * s.k : Math.sin(s.t * 6) * 0.25, 0, s.k * (s.way === 'left' ? 12 : s.way === 'up' ? 18 : 3));
    s.look(x + 5.2 + Math.sin(s.t * 0.3) * 1.2, 2.5, z + 2.4 + Math.sin(s.t * 0.23), x - 2.5, 1.5, Z); run.status(`Figures : ${b.good} sur ${b.total}`, `Série : ${b.combo}`); if (b.done) { const q = b.good / b.total; if (q > 0.5) lancerConfettis(tete, 90); run.end(q >= 0.5, q >= 0.85 ? 'La plus belle parade de l’été !' : q >= 0.5 ? 'Toute la plage vous suit !' : 'Le bâton est tombé bien souvent…'); }
  }
  // ---------- Les bonbons : on voyage debout sur le premier char ----------
  function lancer(run) { const s = run.s; if ((s.attente ?? 0) > 0) return; s.attente = 0.55; s.salut = 0.5; sound.whoosh?.(); for (let i = 0; i < 5; i++) { const m = put(s.g, ball(0.07, 8, 6), glow(['#ff5d97', '#ffc531', '#3fb8ff', '#2fbf8a', '#b06bff'][i], 0.5, 1.6), [0, 0, 0]); applyStyle(m); s.vols.push({ m, t: 0, x0: xDe(0) + 2.7, tx: s.vise + (Math.random() - 0.5) * 0.7, tz: Z + s.cote * 3.2 + (Math.random() - 0.5) * 0.5, chef: i === 0 }); } }
  function regaler(run, dt, st) {
    const s = run.s, x = xDe(0), vif = s.t / 60; s.left -= dt; s.attente = (s.attente ?? 0) - dt; s.aim = clamp(s.aim + st.x * s.cote * -1 * dt * 9, -1, 10); s.vise = x + s.aim; s.viseur.position.set(s.vise, 0.12, Z + s.cote * 3.2); s.ride.place(B.x + x + 2.7, 1.16, B.z + Z + s.cote * 0.35, s.cote > 0 ? 0 : Math.PI, run.time); const h = s.ride.rider.body; h.hold(0, -0.26, 1.05, 0.28); h.hand(1, 0.3, 1.1 + s.salut * 1.6, 0.4);
    if (run.drives) { s.next -= dt; if (s.next <= 0) { for (const cote of s.d ? [-1, 1] : [s.cote]) { const q = run.pick(public_.filter((o) => o.s === cote && o.bras <= 0 && o.x > tete - 2 && o.x < tete + 6.5)); if (q) q.bras = 4 - vif * 1.4; } s.next = 1.4 - vif * 0.5; } for (const q of public_) q.bras = Math.max(0, q.bras - dt); }
    for (const v of s.vols) { v.t += dt * 1.9; const k = Math.min(1, v.t); v.m.position.set(v.x0 + (v.tx - v.x0) * k, 2.4 * (1 - k) + Math.sin(k * Math.PI) * 1.5 + 0.1, Z + s.cote * 0.5 + (v.tz - Z - s.cote * 0.5) * k); if (v.t >= 1 && v.chef && !v.vu) { v.vu = true; const q = public_.filter((o) => o.s === s.cote && Math.abs(o.x - v.tx) < 1.5).sort((a, b) => b.bras - a.bras)[0]; if (q?.bras > 0) { q.bras = 0; run.score++; sound.star(); cue(run, 'Miam ! Merci !'); lancerConfettis(q.x, 8); } else { sound.click(0.6); cue(run, q ? 'Cet enfant n’en voulait pas.' : 'Les mouettes se régalent…'); } } }
    s.vols = s.vols.filter((v) => { if (v.t > 1.5) { v.m.removeFromParent(); v.m.geometry.dispose(); return false; } return true; });
    s.look(x + 3.6, 4, Z - s.cote * 3.7, x + 4.2 + (s.aim - 4) * 0.35, 0.9, Z + s.cote * 3.2); run.status(`Enfants régalés : ${run.score} sur 14`, `${Math.max(0, Math.ceil(s.left))} s`); if (s.t < 4) cue(run, 'Stick : viser. A : lancer vers les bras levés.'); if (run.score >= 14 || s.left <= 0) run.end(run.score >= 14, run.score >= 14 ? 'Plus un seul bonbon dans le sac !' : 'Le sac est encore à moitié plein.');
  }
  // ---------- L'ordre : un défilé tiré au hasard passe, puis on le reconstitue ----------
  function preparer(run) { const s = run.s; s.manche++; s.liste = run.shuffle(CHARS.map((c) => c[1])).slice(0, 2 + s.manche); s.i = 0; s.phase = 'passe'; if (run.drives) { for (const c of chars.values()) c.g.visible = false; ranger.ligne = s.liste.map((kind, i) => { if (!chars.has(`${kind}0`)) chars.set(`${kind}0`, buildFloat(scene, kind, TEINTES[i % 5], TEINTES[(i + 2) % 5])); return chars.get(`${kind}0`); }); tete = -14; } s.debut = -14; }
  function retrouver(run, dt) {
    const s = run.s, n = s.liste.length; s.ride.place(B.x + 2.6 + s.d, 0, B.z + Z - 5.2, 0, run.time); s.look(2.2, 2.7, Z - 9, 0.6, 1.9, Z); if (s.salut > 0) s.ride.rider.body.hand(1, 0.35 + Math.sin(s.t * 12) * 0.12, 2, 0.1);
    if (s.phase === 'passe') { run.status(`Chars retrouvés : ${run.score}`, `Défilé ${s.manche} sur 3`); if (run.drives) tete += dt * 5.6; s.debut += dt * 5.6; if (s.t < 3 || s.manche > 1) cue(run, 'Retenez bien l’ordre des chars…'); if (s.debut - n * PAS > 10) { s.phase = 'choix'; cue(run, 'À vous de remettre le défilé en ordre !'); } return; }
    run.status(`Chars retrouvés : ${run.score}`, `Char ${Math.min(n, s.i + 1)} sur ${n}`); if (s.choix || run.over) return; s.pause = (s.pause ?? 0) - dt; if (s.pause > 0) return;
    if (s.i >= n) { if (s.manche >= 3) return void run.end(true, 'Vous pourriez diriger la parade !'); preparer(run); return; }
    const bon = s.liste[s.i], autres = run.shuffle([...s.liste.filter((k) => k !== bon), ...run.shuffle(CHARS.map((c) => c[1]).filter((k) => !s.liste.includes(k))).slice(0, 2)]).slice(0, 3); s.choix = run.shuffle([bon, ...autres]); s.panneau = document.createElement('div'); s.panneau.className = 'reponses'; s.panneau.innerHTML = s.choix.map((c, i) => `<b class="${ORDRE[i]}">${FLECHES[ORDRE[i]]} <span></span></b>`).join(''); [...s.panneau.querySelectorAll('span')].forEach((o, i) => (o.textContent = NOMS[s.choix[i]])); const t = document.createElement('p'); t.textContent = s.i ? 'Quel char venait ensuite ?' : 'Quel char passait en premier ?'; s.panneau.prepend(t); run.stage.append(s.panneau);
  }
  function repondre(run, way) { const s = run.s, r = s.choix[ORDRE.indexOf(way)], ok = r === s.liste[s.i]; s.panneau.remove(); s.choix = null; if (ok) { run.score++; sound.star(); cue(run, 'Exact !'); s.i++; } else { run.lives--; run.flash(); sound.boing(); cue(run, 'Non, pas celui-ci.'); if (run.lives <= 0) return void run.end(run.score >= 7, run.score >= 7 ? 'Presque un défilé parfait !' : 'Les chars se sont tout mélangés.'); } s.pause = 0.6; }

  const rang = { char1: 0, char2: 1, char3: 2, char4: 3, char5: 4 };
  const vue = survol(ctx, { around: (key) => { const n = (ranger.ligne ?? []).length, i = Math.min(rang[key] ?? Math.floor(n / 2), n - 1); return key === 'costume' || key === 'danseurs' ? { x: B.x + xDe(0) - 4.6, y: 1.2, z: B.z + Z, far: 5.5, high: 1.4, from: 0.5, span: 0.4 } : key in rang ? { x: B.x + xDe(i), y: 1.9, z: B.z + Z, far: 9, high: 1.8, from: 0.7, span: 0.3 } : { x: B.x + xDe(1), y: 1.5, z: B.z + Z, far: 25, high: 6, from: 0.9, span: 0.25 }; }, close: () => { voir = 0; } });
  const melanger = () => { for (const k of Object.keys(rang)) set.chosen[k] = Math.floor(Math.random() * CHARS.length); set.chosen.costume = Math.floor(Math.random() * COSTUMES.length); set.chosen.musique = Math.floor(Math.random() * AIRS.length); set.chosen.pluie = Math.floor(Math.random() * PLUIES.length); sale = true; habiller(); };
  const partir = () => { if (sale) ranger(); tete = X0 + 4; libre = 1; air = orchestre(set.opt('musique')); ctx.ola?.(4); };
  Object.assign(set, attraction(ctx, {
    id: 'parade', name: 'Le grand défilé', at: [...AT, 2.2], label: 'Composer un défilé', verb: 'Composer',
    settings: [['char1', 'Premier char', CHARS, 7], ['char2', 'Deuxième char', CHARS, 1], ['char3', 'Troisième char', [...CHARS, VIDE], 22], ['char4', 'Quatrième char', [...CHARS, VIDE], 9], ['char5', 'Cinquième char', [...CHARS, VIDE], 11], ['costume', 'Costumes', COSTUMES], ['danseurs', 'Danseurs', DANSEURS, 1], ['musique', 'Musique', AIRS, 2], ['pluie', 'Pluie de fête', PLUIES]],
    defis: ['tete', 'bonbons', 'ordre'].map(defi),
    onSet: (k, v) => { if (k in rang) sale = true; if (k === 'costume' || k === 'danseurs') habiller(); if (k === 'pluie') for (let i = 0; i < 4; i++) lancerConfettis(xDe(i), 30); if (k === 'musique') v.notes.slice(0, 8).forEach((n, i) => sound.tone(v.base * 2 ** (n / 12), 0.3, { type: v.son, gain: 0.07, delay: (i * 60) / v.bpm })); },
    gestes: () => ({ up: { label: 'Faire partir le défilé', run: () => { partir(); ctx.say('Votre défilé traverse la plage !'); } }, down: { label: 'Un défilé au hasard', run: () => { melanger(); partir(); ctx.say('Personne ne sait ce qui va sortir de l’arche…'); } } }),
    apercu: { ...vue, open(q) { if (sale) ranger(); voir = 1; libre = 0; vue.open(q); } },
  }));
  habiller();
}
