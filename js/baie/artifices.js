// 29. Le feu d'artifice à composer : huit bouquets dont on choisit la forme, la couleur et l'ordre,
// tirés en musique depuis des barges, face à la plage.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Particles } from '../effects.js';
import { paint, glow, box, cyl, cone, ball, ring, put, group, board } from '../park/kit.js';
import { B, SEA, attraction, survol, partie, mount, cue, clamp, cran } from './lieu.js';
import { bande, orchestre, WAYS } from './rythme.js';
import { AIRS } from './barbecue.js';

const AT = [-21, 9], CLE = 'parc.artifices', SEA_Z = 74, TAU = Math.PI * 2;
export const FORMES = ['boule', 'anneau', 'coeur', 'etoile', 'saule', 'palmier', 'spirale', 'papillon', 'pivoine', 'cascade', 'crepite', 'sourire'];
const NOMS = { boule: 'Boule', anneau: 'Anneaux', coeur: 'Cœur', etoile: 'Étoile', saule: 'Saule d’or', palmier: 'Palmier', spirale: 'Spirale', papillon: 'Papillon', pivoine: 'Pivoine double', cascade: 'Cascade', crepite: 'Crépitant', sourire: 'Sourire' };
const SIGNES = { boule: '●', anneau: '◎', coeur: '♥', etoile: '★', saule: '⌒', palmier: '✳', spirale: '◉', papillon: '⋈', pivoine: '❁', cascade: '⇊', crepite: '✺', sourire: '☺' };
const TEINTES = [['Rose', '#ff4f9b'], ['Or', '#ffc531'], ['Turquoise', '#19e0c8'], ['Bleu', '#4a9bff'], ['Violet', '#a06bff'], ['Orange', '#ff7a35'], ['Vert', '#5fe05a'], ['Blanc', '#ffffff']];
const PALETTES = [['Mes couleurs', null], ['Or et argent', ['#ffc531', '#ffffff', '#ffe7a0']], ['Bonbons', ['#ff4f9b', '#ffb3dd', '#8fe8ff', '#fff08a']], ['Océan', ['#19e0c8', '#4a9bff', '#d8fbff']], ['Volcan', ['#ff3a2a', '#ff7a35', '#ffc531']], ['Aurore', ['#5fffb0', '#4ad0ff', '#a06bff']], ['Arc-en-ciel', ['#ff4f5b', '#ff9a35', '#ffe03a', '#4fe07a', '#4a9bff', '#b06bff']]];
const LIEUX = [['Une barge', [0]], ['Trois barges', [-34, 0, 34]], ['Cinq barges', [-60, -30, 0, 30, 60]], ['De gauche à droite', [-64, -44, -24, -4, 16, 36, 56]], ['Tout l’horizon', [-90, 70, -50, 50, -20, 20, 0, -70, 90]]];
const ORDRES = [['Mon ordre', (l) => l], ['À l’envers', (l) => [...l].reverse()], ['Du plus doux au plus fou', (l) => [...l].sort((a, b) => FORCE[a[0]] - FORCE[b[0]])], ['En miroir', (l) => [...l.slice(0, 4), ...l.slice(0, 4).reverse()]], ['Au hasard', (l) => [...l].sort(() => Math.random() - 0.5)]];
const FORCE = { saule: 0, cascade: 1, boule: 2, anneau: 3, coeur: 4, etoile: 5, papillon: 6, sourire: 7, spirale: 8, palmier: 9, pivoine: 10, crepite: 11 };
const AMPLEUR = [['Intime', 0.65], ['Belle', 0.85], ['Grande', 1], ['Géante', 1.3], ['Démesurée', 1.65]];
const PUISSANCE = [['Une fusée à la fois', 1], ['Par deux', 2], ['Par trois', 3], ['En rafale', 5], ['Le ciel entier', 8]];
const DEPART = [['coeur', 0], ['boule', 1], ['anneau', 2], ['papillon', 4], ['etoile', 1], ['saule', 1], ['palmier', 6], ['pivoine', 0]];
const lire = () => { try { const l = JSON.parse(localStorage.getItem(CLE)); if (Array.isArray(l) && l.length === 8 && l.every(([f, c]) => FORMES.includes(f) && TEINTES[c])) return l; } catch { /* rien d'enregistré */ } return DEPART.map((b) => [...b]); };
const garder = (l) => { try { localStorage.setItem(CLE, JSON.stringify(l)); } catch { /* stockage plein ou refusé */ } };

// Le tireur commun à toute la baie : des fusées, puis des bouquets qui gardent leur dessin.
export function tireur(ctx) {
  if (ctx.feux) return ctx.feux;
  const sky = new Particles(ctx.root, { capacity: 6000, size: 1.5, additive: true, gravity: 2.1, drag: 0.85, floor: -3 }), fusees = [], retard = [], p = new THREE.Vector3(), v = new THREE.Vector3();
  let bruit = 0;
  const eclater = (o) => {
    const { forme, teintes, k } = o, n = forme === 'saule' || forme === 'cascade' ? 190 : 230, teinte = (i) => teintes[i % teintes.length];
    p.set(o.x, o.y, o.z);
    const put2 = (x, y, z, i, life = 2, boost = 1.5) => sky.emit(p, v.set(x, y, z).multiplyScalar(k), teinte(i), life + Math.random() * 0.5, boost);
    for (let i = 0; i < n; i++) {
      const u = i / n, a = u * TAU, r = Math.random;
      if (forme === 'boule' || forme === 'pivoine' || forme === 'crepite') { const t = Math.acos(1 - 2 * u), q = i * 2.39996, s = forme === 'pivoine' ? (i % 3 ? 17 : 9) : forme === 'crepite' ? 6 + r() * 12 : 15; put2(Math.sin(t) * Math.cos(q) * s, Math.cos(t) * s, Math.sin(t) * Math.sin(q) * s, forme === 'pivoine' ? (i % 3 ? 0 : 1) : i); }
      else if (forme === 'anneau') { const s = i % 2 ? 16 : 9, e = i % 2 ? 0.35 : -0.5; put2(Math.cos(a) * s, Math.sin(a) * s * Math.cos(e), Math.sin(a) * s * Math.sin(e), i % 2); }
      else if (forme === 'coeur') put2(Math.sin(a) ** 3 * 16, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2, 0, i % 7 ? 0 : 1, 2.3);
      else if (forme === 'etoile') { const s = ((u * 10) % 1), c = Math.floor(u * 10), A = (c * TAU) / 10, Z = ((c + 1) * TAU) / 10, R = c % 2 ? 7 : 17, Q = c % 2 ? 17 : 7; put2(Math.sin(A) * R * (1 - s) + Math.sin(Z) * Q * s, Math.cos(A) * R * (1 - s) + Math.cos(Z) * Q * s, 0, i % 9 ? 0 : 1, 2.2); }
      else if (forme === 'saule') put2(Math.cos(a * 7) * (2 + r() * 9), 5 + r() * 7, Math.sin(a * 7) * (2 + r() * 9), i % 5 ? 0 : 1, 3.4, 1.3);
      else if (forme === 'palmier') { const c = i % 9, s = 0.35 + 0.65 * ((i / 9) / (n / 9)), A = (c / 9) * TAU; put2(Math.cos(A) * 16 * s, 9 * s + 3, Math.sin(A) * 16 * s, c, 2.6); }
      else if (forme === 'spirale') { const s = 3 + 15 * u; put2(Math.cos(a * 3) * s, Math.sin(a * 3) * s, 0, Math.floor(u * 5), 2.3); }
      else if (forme === 'papillon') { const s = Math.exp(Math.cos(a)) - 2 * Math.cos(4 * a) + Math.sin(a / 12) ** 5; put2(Math.sin(a) * s * 6, Math.cos(a) * s * 6, 0, i % 3 ? 0 : 1, 2.4); }
      else if (forme === 'cascade') put2((u - 0.5) * 42, 2 + r() * 3, r() * 2 - 1, i % 4 ? 0 : 1, 3.2, 1.3);
      else if (i < n * 0.6) { const q = (i / (n * 0.6)) * TAU; put2(Math.cos(q) * 16, Math.sin(q) * 16, 0, 0, 2.3); } else if (i < n * 0.74) put2((i % 2 ? 6 : -6) + r() * 1.4, 6 + r() * 1.4, 0, 1, 2.3); else { const q = Math.PI * (1.15 + ((i - n * 0.74) / (n * 0.26)) * 0.7); put2(Math.cos(q) * 10, Math.sin(q) * 10, 0, 1, 2.3); }
    }
    if (forme === 'crepite') for (let i = 0; i < 7; i++) retard.push({ t: 0.55 + Math.random() * 0.7, x: o.x + (Math.random() - 0.5) * 22 * k, y: o.y + (Math.random() - 0.4) * 16 * k, z: o.z, c: teinte(i) });
    if (bruit <= 0) { bruit = 0.12; sound.boom(); }
  };
  ctx.updaters.push((dt) => {
    bruit -= dt;
    for (const o of [...fusees]) {
      o.y += o.v * dt; o.v = Math.max(16, o.v - 9 * dt); p.set(o.x + Math.sin(o.y * 0.7) * 0.2, o.y, o.z); sky.emit(p, v.set((Math.random() - 0.5) * 0.8, -2, (Math.random() - 0.5) * 0.8), '#ffdf9a', 0.55, 1.6);
      if (o.y >= o.haut) { fusees.splice(fusees.indexOf(o), 1); eclater(o); o.fin?.(); }
    }
    for (const o of [...retard]) { o.t -= dt; if (o.t > 0) continue; retard.splice(retard.indexOf(o), 1); p.set(o.x, o.y, o.z); for (let i = 0; i < 16; i++) sky.emit(p, v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(13), o.c, 0.7, 2); sound.hiss(0.05, { freq: 4200, gain: 0.08 }); }
    sky.update(dt);
  });
  // « x, z » : repère de la baie ; « haut » : la hauteur du bouquet.
  ctx.feux = (x, z, forme, teintes, { haut = 42, k = 1, fin } = {}) => { k *= 1.45; fusees.push({ x: B.x + AT[0] + x, y: SEA + 1, z: B.z + z, v: 46, haut, forme, teintes: [].concat(teintes), k, fin }); if (bruit <= 0) sound.rocket(); };
  return ctx.feux;
}
export function artifices(ctx) {
  const set = {}, tirer = tireur(ctx), live = group(ctx.live), wood = paint('#6a4a34', { rough: 1 }), dark = paint('#2b2440', { rough: 0.5, metal: 0.3 }), NUIT = { dusk: 1, night: 1 };
  let liste = lire(), rang = 0;
  // Le pupitre du maître artificier, avec ses huit boutons lumineux, et les barges au large.
  const pup = group(live, AT[0], 0, AT[1] + 1.7); put(pup, box(2.3, 1, 0.7, 0.1), dark, [0, 0.5, 0]); put(pup, box(2.5, 0.1, 0.95, 0.04), paint('#8b4fc4', { rough: 0.4 }), [0, 1.06, 0], [-0.25, 0, 0]);
  const touches = group(pup, 0, 1.13, 0), barges = group(live);
  for (const s of [-1, 1]) { put(ctx.still, cyl(0.06, 0.08, 3.1, 8), wood, [AT[0] - 5.2 + s * 1.9, 1.3, AT[1] + 1.4]); ctx.solid(AT[0] - 5.2 + s * 1.9, AT[1] + 1.4, { r: 0.2, tall: 3 }); }
  { const sign = board('Feux d’artifice', '#8b4fc4', 3.7, 0.72); sign.position.set(AT[0] - 5.2, 2.6, AT[1] + 1.4); sign.rotation.y = Math.PI; ctx.live.add(sign); }
  ctx.solid(AT[0], AT[1] + 1.7, { hw: 1.25, hd: 0.5, tall: 1.2 });
  const couleurs = (b, i) => { const q = set.opt('palette'); return q ? [q[i % q.length], q[(i + 1) % q.length]] : [TEINTES[b[1]][1], b[1] === 7 ? '#ffc531' : '#ffffff']; };
  const eclairer = () => { for (const o of [...touches.children]) o.removeFromParent(); liste.forEach((b, i) => put(touches, cyl(0.1, 0.1, 0.07, 16), glow(couleurs(b, i)[0], 0.9, 2.2), [-0.98 + i * 0.28, 0, 0], [-0.25, 0, 0])); applyStyle(touches); };
  const amarrer = () => { for (const o of [...barges.children]) o.removeFromParent(); for (const x of set.opt('lieu')) { const g = group(barges, AT[0] + x, SEA + 0.25, SEA_Z); put(g, box(6, 0.7, 3.4, 0.2), wood); for (let i = 0; i < 6; i++) put(g, cyl(0.16, 0.16, 1.2, 10), paint('#c9ced8', { metal: 0.7, rough: 0.3 }), [-2 + i * 0.8, 0.85, 0]); put(g, ball(0.2), glow('#ff5d6c', 1, 2.5), [2.7, 0.9, 1.3]); } applyStyle(barges); };
  const lancer = (b, i, { extra = 0, fin } = {}) => {
    const x = set.opt('lieu'), n = set.opt('puissance') + extra, k = set.opt('ampleur');
    for (let j = 0; j < n; j++) { const at = x[(i + j) % x.length] + (n > x.length ? (Math.random() - 0.5) * 30 : 0); setTimeoutJeu(j * 0.16, () => tirer(at, SEA_Z + (j % 3) * 6, b[0], couleurs(b, i + j), { haut: 32 + ((i * 7 + j * 11) % 17) + k * 6, k, fin: j ? undefined : fin })); }
  };
  // Les départs décalés suivent le temps du jeu, jamais l'horloge de l'appareil.
  const files = []; const setTimeoutJeu = (t, run) => (t <= 0 ? run() : files.push({ t, run }));
  let montre = 0, vitrine = false;
  ctx.updaters.push((dt, time) => {
    for (const f of [...files]) { f.t -= dt; if (f.t <= 0) { files.splice(files.indexOf(f), 1); f.run(); } }
    barges.children.forEach((g, i) => { g.position.y = SEA + 0.25 + Math.sin(time * 0.9 + i) * 0.1; g.rotation.z = Math.sin(time * 0.8 + i * 2) * 0.02; });
    touches.children.forEach((o, i) => o.scale.setScalar(1 + Math.max(0, Math.sin(time * 4 - i * 0.8)) * 0.25));
    if (vitrine && (montre -= dt) <= 0) { const l = set.opt('ordre')(liste); lancer(l[rang % 8], rang); rang++; montre = 1.25; }
  });

  const DEFS = { composer: ['Composer mon spectacle', 'Choisissez la forme et la couleur de chaque bouquet, puis lancez le spectacle'], rythme: ['Le grand final', 'Appuyez sur la flèche quand elle entre dans le cercle : chaque note tire un bouquet'], memoire: ['Le ciel se répète', 'Regardez les bouquets, puis tirez les mêmes dans le même ordre'] };
  const QUATRE = { left: ['coeur', 0], up: ['etoile', 1], right: ['anneau', 2], down: ['palmier', 6] };
  const defi = (mode) => ({
    id: `artifices-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: mode === 'composer' ? 'Changer la couleur' : 'Tirer', freeze: true, rule: DEFS[mode][1],
    buttons: mode === 'composer' ? [{ key: 'a', label: 'Changer la couleur' }, { key: 'x', label: 'Lancer le spectacle' }, { key: 'y', label: 'Tout au hasard' }] : [{ key: 'a', label: 'Fusée surprise' }],
    arrows: mode === 'composer' ? { left: 'Bouquet précédent', right: 'Bouquet suivant', up: 'Forme suivante', down: 'Forme précédente' } : Object.fromEntries(WAYS.map((w) => [w, NOMS[QUATRE[w][0]]])),
    result: (run) => (mode === 'composer' ? `Applaudissements : ${run.score}` : mode === 'rythme' ? `Bouquets justes : ${run.score} · Meilleure série : ${run.s?.b?.best ?? 0}` : `Suites réussies : ${run.score}`),
    start(run) {
      const s = partie(ctx, run, { fov: 62, stiff: 4, ciel: NUIT }); s.ride = mount(ctx, run, new THREE.Group(), { pose: 'idle' });
      if (mode === 'composer') { s.at = 0; s.phase = 'table'; s.table = document.createElement('div'); s.table.className = 'bouquets'; run.stage.append(s.table); tableau(s); }
      if (mode === 'rythme') s.b = bande(run, set.opt('musique'), { niveau: 1, duree: 44, hit: (w, off) => lancer(QUATRE[w], run.score, { extra: off < 0.08 ? 1 : 0 }) });
      if (mode === 'memoire') { run.lives = 3; s.seq = [run.pick(WAYS), run.pick(WAYS)]; s.phase = 'montre'; s.step = 0; s.wait = 1; }
      s.dress();
    },
    dir(run, way) { geste(run, mode, way); },
    action(run) { const s = run.s; if (mode === 'composer') { if (s.phase !== 'table') { s.extra = (s.extra ?? 0) + 1; if (s.extra <= 6) tirer(run.rand(-50, 50), SEA_Z, run.pick(FORMES), run.pick(TEINTES)[1], { k: 0.8 }); return; } liste[s.at][1] = (liste[s.at][1] + 1) % TEINTES.length; change(s); } else tirer(run.rand(-50, 50), SEA_Z + 10, run.pick(FORMES), run.pick(TEINTES)[1], { k: 0.6, haut: 30 }); },
    button(run, key) { const s = run.s; if (mode !== 'composer' || s.phase !== 'table') return; if (key === 'y') { liste = liste.map(() => [run.pick(FORMES), Math.floor(run.random() * TEINTES.length)]); change(s); } if (key === 'x') { s.phase = 'feu'; s.table.remove(); s.list = set.opt('ordre')(liste); s.o = orchestre(set.opt('musique')); s.k = 0; s.t2 = 0; s.vus = 0; sound.cheer?.(); cue(run, 'Que le spectacle commence !'); } },
    update(run, dt) { const s = run.s, st = s.ride.steer(), c = cran(s, st); s.t += dt; if (c) geste(run, mode, c); s.ride.place(B.x + AT[0], 0, B.z + AT[1] + 0.55, 0, run.time); const h = s.ride.rider.body; h.hold(0, -0.3, 1.15, 0.45); h.hold(1, 0.3, 1.15 + Math.sin(s.t * 8) * 0.02, 0.45); ({ composer: spectacle, rythme: final, memoire: repeter })[mode](run, dt); },
    stop(run) { if (!run.s) return; run.s.fin(...AT, 0); },
  });
  const tableau = (s) => { s.table.innerHTML = liste.map(([f, c], i) => `<b class="${i === s.at ? 'ici' : ''}" style="color:${TEINTES[c][1]}">${SIGNES[f]}<small>${i + 1}</small></b>`).join(''); };
  const change = (s) => { garder(liste); eclairer(); tableau(s); const b = liste[s.at]; lancer(b, s.at); cue2(s, b); };
  const cue2 = (s, b) => { s.dire = `${NOMS[b[0]]} · ${TEINTES[b[1]][0]}`; };
  function geste(run, mode, way) {
    const s = run.s;
    if (mode === 'composer') { if (s.phase !== 'table') return; if (way === 'left' || way === 'right') { s.at = (s.at + (way === 'left' ? 7 : 1)) % 8; tableau(s); cue2(s, liste[s.at]); sound.click(1); return; } const i = FORMES.indexOf(liste[s.at][0]); liste[s.at][0] = FORMES[(i + (way === 'up' ? 1 : FORMES.length - 1)) % FORMES.length]; change(s); return; }
    if (mode === 'rythme') { const word = s.b.hit(way); if (word) cue(run, word); return; }
    if (s.phase !== 'choix') return;
    tirer(run.rand(-20, 20), SEA_Z, QUATRE[way][0], TEINTES[QUATRE[way][1]][1], { k: 0.9 }); sound.note(3 + WAYS.indexOf(way) * 3, 0.2);
    if (way !== s.seq[s.step]) { run.lives--; run.flash(); sound.boing(); cue(run, 'Ce n’était pas ce bouquet.'); if (run.lives <= 0) return void run.end(run.score >= 5, run.score >= 5 ? 'Le ciel vous obéit !' : 'La fumée a brouillé la suite.'); s.phase = 'montre'; s.step = 0; s.wait = 1.6; return; }
    if (++s.step === s.seq.length) { run.score++; sound.star(); cue(run, 'Le ciel vous répond !'); if (run.score >= 8) return void run.end(true, 'Le ciel vous obéit !'); s.seq.push(run.pick(WAYS)); s.phase = 'montre'; s.step = 0; s.wait = 2; }
  }
  const regarder = (s, calme = 0) => s.look(AT[0] + Math.sin(s.t * 0.1) * calme, 2.5, AT[1] - 4.6, AT[0], 29, SEA_Z);
  function spectacle(run, dt) {
    const s = run.s;
    if (s.phase === 'table') { regarder(s); run.status(`Bouquet ${s.at + 1} sur 8`, s.dire ?? ''); if (s.t < 5) cue(run, 'Flèches : bouquet et forme. A : couleur. X : lancer.'); return; }
    s.o.update(dt); s.t2 += dt; const pas = s.o.beat * 4; regarder(s, 2);
    if (s.k < 16 && s.t2 > s.k * pas * 0.75) { const b = s.list[s.k % 8]; lancer(b, s.k, { extra: s.k >= 8 ? 1 : 0 }); s.k++; }
    if (s.k >= 16 && s.k < 30 && s.t2 > 12 * pas + (s.k - 16) * 0.22) { lancer(s.list[s.k % 8], s.k); s.k++; }
    // La plage applaudit la variété : des formes, des couleurs, et un final qui monte.
    const formes = new Set(liste.map((b) => b[0])).size, teintes = new Set(liste.map((b) => b[1])).size, goal = 300 + formes * 60 + teintes * 50 + Math.min(6, s.extra ?? 0) * 20;
    run.score = Math.round(goal * clamp(s.t2 / (12 * pas + 4), 0, 1)); run.status(`Applaudissements : ${run.score}`, s.k >= 16 ? 'Le bouquet final !' : `Bouquet ${Math.min(16, s.k)} sur 16`);
    if (Math.random() < dt * 0.5) ctx.ola?.(1.5);
    if (s.t2 > 12 * pas + 6) { sound.cheer?.(); run.end(run.score >= 600, run.score >= 600 ? 'La plage est éblouie !' : 'Joli ! Variez les formes et les couleurs pour éblouir la plage.'); }
  }
  function final(run, dt) { const s = run.s, b = s.b; b.update(dt); run.score = b.good; regarder(s, 1); run.status(`Bouquets : ${b.good} sur ${b.total}`, `Série : ${b.combo}`); if (b.done) run.end(b.good >= b.total * 0.55, b.good >= b.total * 0.55 ? 'La plage est éblouie !' : 'Quelques fusées sont restées au sol.'); }
  function repeter(run, dt) {
    const s = run.s; regarder(s); run.status(`Suites : ${run.score} sur 8`, s.phase === 'montre' ? 'Regardez…' : `Bouquet ${s.step + 1} sur ${s.seq.length}`);
    if (s.phase !== 'montre') { if (s.t < 20) cue(run, 'À vous ! Gauche cœur, haut étoile, droite anneaux, bas palmier.'); return; }
    s.wait -= dt; if (s.wait > 0) return; if (s.step >= s.seq.length) { s.phase = 'choix'; s.step = 0; return; }
    const [f, c] = QUATRE[s.seq[s.step]]; tirer((s.step % 3 - 1) * 24, SEA_Z, f, TEINTES[c][1], { haut: 36, k: 0.9 }); sound.note(3 + WAYS.indexOf(s.seq[s.step]) * 3, 0.2); s.step++; s.wait = s.step === s.seq.length ? 2 : 1.15;
  }
  const vue = survol(ctx, { around: () => ({ x: B.x + AT[0], y: 23, z: B.z + SEA_Z, far: 74, high: -19.5, from: Math.PI + 0.1, span: 0.04 }), close: () => { vitrine = false; ctx.ciels.delete('artifices'); } });
  Object.assign(set, attraction(ctx, {
    id: 'artifices', name: 'Le feu d’artifice à composer', at: [...AT, 2.2], label: 'Composer un feu d’artifice', verb: 'Tirer',
    settings: [['palette', 'Couleurs', PALETTES], ['ordre', 'Ordre', ORDRES], ['lieu', 'Lieu de tir', LIEUX, 1], ['ampleur', 'Taille des bouquets', AMPLEUR, 2], ['puissance', 'Puissance', PUISSANCE, 1], ['musique', 'Musique', AIRS]],
    defis: ['composer', 'rythme', 'memoire'].map(defi), onSet: (k) => { if (k === 'palette') eclairer(); if (k === 'lieu') amarrer(); montre = 0; rang = 0; if (k === 'musique') { const m = set.opt('musique'); m.notes.slice(0, 8).forEach((n, i) => sound.tone(m.base * 2 ** (n / 12), 0.3, { type: m.son, gain: 0.07, delay: (i * 60) / m.bpm })); } },
    gestes: () => ({ up: { label: 'Tirer une fusée', run: () => { lancer(liste[rang % 8], rang); rang++; } }, down: { label: 'Tirer le bouquet final', run: () => { for (let i = 0; i < 12; i++) setTimeoutJeu(i * 0.28, () => lancer(liste[i % 8], i)); ctx.ola?.(4); } } }),
    apercu: { ...vue, open(q) { ctx.ciels.set('artifices', NUIT); vitrine = true; montre = 0; rang = 0; vue.open(q); } },
  }));
  eclairer(); amarrer();
}
