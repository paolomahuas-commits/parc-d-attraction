// L'atelier des blasons (proposition 3) : on compose le sien, et toutes les bannières du château le portent.
import { THREE, mat, canvasTexture, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { t } from '../fete/langue.js';
import { paint, cyl, ball, put, group } from '../park/kit.js';
import { cue } from '../hiver/commun.js';
import { C, COULEURS, attraction, survol, repose, oeil, chrono } from './lieu.js';

const STAND = [20, 20.5, -0.5], AT = [STAND[0] - Math.sin(STAND[2]) * 3.5, STAND[1] - Math.cos(STAND[2]) * 3.5];
const FORMES = [['Écu', 'ecu'], ['Rond', 'rond'], ['Losange', 'losange'], ['Carré', 'carre'], ['Cœur', 'coeur'], ['Pointe', 'pointe']];
const PARTAGES = [['Uni', 'uni'], ['Moitié-moitié', 'parti'], ['Haut et bas', 'coupe'], ['Quatre quarts', 'quart'], ['En biais', 'biais'], ['Chevrons', 'chevron'], ['Rayures', 'raye'], ['Damier', 'damier'], ['Soleil', 'soleil']];
const DEVISES = ['Toujours plus haut', 'Qui s’y frotte rigole', 'Goûter d’abord, gloire ensuite', 'Jamais deux sans trois tours', 'Le courage a bon goût', 'Même pas peur', 'Un pour tous, tous au manège', 'Plus on est de fous', 'Vite, mais avec élégance', 'La nuit, je brille'].map((d) => [d, d]);
const face = (g, r) => { for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s * r * 0.34, -r * 0.1, r * 0.17, 0, 7); g.fill(); g.fillStyle = '#2b2440'; g.beginPath(); g.arc(s * r * 0.34, -r * 0.08, r * 0.09, 0, 7); g.fill(); } };
const rond = (g, x, y, r, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
const tri = (g, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
// Chaque animal : une tête dessinée en deux couleurs, dans un rayon « r ».
const ANIMAUX = [
  ['Dragon', 'dragon', (g, r, c) => { for (const s of [-1, 1]) { tri(g, s * r * 0.3, -r * 0.5, s * r * 0.85, -r * 1.15, s * r * 0.66, -r * 0.3); tri(g, s * r * 0.6, 0, s * r * 1.2, -r * 0.15, s * r * 0.66, r * 0.35); } rond(g, 0, -r * 0.1, r * 0.72, r * 0.66); rond(g, 0, r * 0.48, r * 0.5, r * 0.4); face(g, r); g.fillStyle = c; for (const s of [-1, 1]) rond(g, s * r * 0.18, r * 0.42, r * 0.07); tri(g, -r * 0.14, r * 0.66, r * 0.14, r * 0.66, 0, r * 0.95); }],
  ['Lion', 'lion', (g, r, c) => { for (let i = 0; i < 12; i++) rond(g, Math.cos(i * 0.524) * r * 0.78, Math.sin(i * 0.524) * r * 0.78, r * 0.3); g.fillStyle = c; rond(g, 0, 0, r * 0.68); face(g, r); g.fillStyle = '#2b2440'; tri(g, -r * 0.14, r * 0.16, r * 0.14, r * 0.16, 0, r * 0.34); g.lineWidth = r * 0.06; g.strokeStyle = '#2b2440'; g.beginPath(); g.arc(0, r * 0.3, r * 0.2, 0.2, 2.9); g.stroke(); }],
  ['Licorne', 'licorne', (g, r, c) => { tri(g, -r * 0.13, -r * 0.55, r * 0.13, -r * 0.55, 0, -r * 1.3); for (const s of [-1, 1]) tri(g, s * r * 0.25, -r * 0.55, s * r * 0.62, -r, s * r * 0.58, -r * 0.3); rond(g, 0, 0, r * 0.6, r * 0.72); rond(g, 0, r * 0.55, r * 0.42, r * 0.36); face(g, r); g.fillStyle = c; rond(g, -r * 0.14, r * 0.55, r * 0.06); rond(g, r * 0.14, r * 0.55, r * 0.06); rond(g, 0, -r * 0.5, r * 0.24, r * 0.16); }],
  ['Hibou', 'hibou', (g, r, c) => { for (const s of [-1, 1]) tri(g, s * r * 0.15, -r * 0.7, s * r * 0.8, -r * 1.1, s * r * 0.8, -r * 0.2); rond(g, 0, r * 0.05, r * 0.86, r * 0.92); for (const s of [-1, 1]) { g.fillStyle = '#fff'; rond(g, s * r * 0.36, -r * 0.15, r * 0.36); g.fillStyle = '#2b2440'; rond(g, s * r * 0.32, -r * 0.12, r * 0.17); } g.fillStyle = c; tri(g, -r * 0.13, r * 0.06, r * 0.13, r * 0.06, 0, r * 0.38); for (let i = 0; i < 3; i++) rond(g, (i - 1) * r * 0.3, r * 0.6, r * 0.09); }],
  ['Ours', 'ours', (g, r, c) => { for (const s of [-1, 1]) rond(g, s * r * 0.64, -r * 0.66, r * 0.3); rond(g, 0, 0, r * 0.88, r * 0.82); g.fillStyle = c; for (const s of [-1, 1]) rond(g, s * r * 0.64, -r * 0.66, r * 0.15); rond(g, 0, r * 0.34, r * 0.38, r * 0.3); face(g, r); g.fillStyle = '#2b2440'; rond(g, 0, r * 0.22, r * 0.12, r * 0.09); }],
  ['Chat', 'chat', (g, r, c) => { for (const s of [-1, 1]) tri(g, s * r * 0.15, -r * 0.6, s * r * 0.82, -r * 1.1, s * r * 0.82, -r * 0.1); rond(g, 0, 0, r * 0.84, r * 0.74); face(g, r); g.fillStyle = c; tri(g, -r * 0.1, r * 0.16, r * 0.1, r * 0.16, 0, r * 0.3); g.strokeStyle = c; g.lineWidth = r * 0.05; for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(s * r * 0.3, r * (0.3 + k * 0.05)); g.lineTo(s * r * 1.05, r * (0.3 + k * 0.17)); g.stroke(); } }],
  ['Poisson', 'poisson', (g, r, c) => { rond(g, -r * 0.1, 0, r * 0.8, r * 0.56); tri(g, r * 0.5, 0, r * 1.1, -r * 0.55, r * 1.1, r * 0.55); tri(g, -r * 0.3, -r * 0.45, r * 0.3, -r * 0.45, r * 0.05, -r * 0.95); g.fillStyle = '#fff'; rond(g, -r * 0.5, -r * 0.1, r * 0.17); g.fillStyle = '#2b2440'; rond(g, -r * 0.53, -r * 0.1, r * 0.09); g.fillStyle = c; for (const x of [-0.1, 0.2]) rond(g, x * r, 0, r * 0.05, r * 0.36); }],
  ['Escargot', 'escargot', (g, r, c) => { rond(g, r * 0.1, r * 0.72, r * 0.95, r * 0.2); rond(g, -r * 0.75, r * 0.3, r * 0.2, r * 0.5); for (const s of [-1, 1]) rond(g, -r * 0.75 + s * r * 0.14, -r * 0.3, r * 0.06, r * 0.2); rond(g, r * 0.2, 0, r * 0.68); g.strokeStyle = c; g.lineWidth = r * 0.13; g.beginPath(); for (let i = 0; i < 50; i++) { const a = i * 0.25, q = r * (0.05 + i * 0.0105); g.lineTo(r * 0.2 + Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); }],
];
const TRAITS = ['forme', 'partage', 'animal', 'un', 'deux'];
const LISTS = { forme: FORMES, partage: PARTAGES, animal: ANIMAUX, un: COULEURS, deux: COULEURS };
const TITRES = { forme: 'Forme', partage: 'Partage', animal: 'Animal', un: 'Première couleur', deux: 'Seconde couleur' };

// Le fond, partagé en deux couleurs, dans un rectangle.
function fond(g, w, h, kind, a, b) {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
  if (kind === 'parti') g.fillRect(w / 2, 0, w / 2, h);
  if (kind === 'coupe') g.fillRect(0, h / 2, w, h / 2);
  if (kind === 'quart') { g.fillRect(w / 2, 0, w / 2, h / 2); g.fillRect(0, h / 2, w / 2, h / 2); }
  if (kind === 'biais') tri(g, w, 0, w, h, 0, h);
  if (kind === 'chevron') for (let i = -1; i < 4; i++) { const y = (i * h) / 3; g.beginPath(); for (const [x, q] of [[0, y + h * 0.22], [w / 2, y], [w, y + h * 0.22], [w, y + h * 0.38], [w / 2, y + h * 0.16], [0, y + h * 0.38]]) g.lineTo(x, q); g.fill(); }
  if (kind === 'raye') for (let i = 0; i < 3; i++) g.fillRect(((i * 2 + 1) * w) / 6 - w / 12, 0, w / 6, h);
  if (kind === 'damier') { const s = w / 4; for (let y = 0; y * s < h; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * s, y * s, s + 1, s + 1); }
  if (kind === 'soleil') for (let i = 0; i < 8; i++) { const k = (i * Math.PI) / 4; tri(g, w / 2, h / 2, w / 2 + Math.cos(k) * h * 2, h / 2 + Math.sin(k) * h * 2, w / 2 + Math.cos(k + 0.39) * h * 2, h / 2 + Math.sin(k + 0.39) * h * 2); }
}
const contour = (g, w, h, kind) => {
  const x = (k) => w * k, y = (k) => h * k;
  g.beginPath();
  if (kind === 'rond') g.ellipse(x(0.5), y(0.5), w * 0.45, h * 0.45, 0, 0, 7);
  else if (kind === 'losange') for (const [a, b] of [[0.5, 0.03], [0.97, 0.5], [0.5, 0.97], [0.03, 0.5]]) g.lineTo(x(a), y(b));
  else if (kind === 'carre') g.roundRect(x(0.07), y(0.07), w * 0.86, h * 0.86, w * 0.1);
  else if (kind === 'coeur') { g.moveTo(x(0.5), y(0.95)); g.bezierCurveTo(x(-0.2), y(0.45), x(0.1), y(-0.1), x(0.5), y(0.2)); g.bezierCurveTo(x(0.9), y(-0.1), x(1.2), y(0.45), x(0.5), y(0.95)); }
  else if (kind === 'pointe') for (const [a, b] of [[0.06, 0.06], [0.94, 0.06], [0.94, 0.45], [0.5, 0.97], [0.06, 0.45]]) g.lineTo(x(a), y(b));
  else { g.moveTo(x(0.06), y(0.06)); g.lineTo(x(0.94), y(0.06)); g.lineTo(x(0.94), y(0.5)); g.quadraticCurveTo(x(0.9), y(0.82), x(0.5), y(0.97)); g.quadraticCurveTo(x(0.1), y(0.82), x(0.06), y(0.5)); }
  g.closePath();
};
const light = (hex) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1 > 0.35; };
// Un écu complet dans un carré.
function ecu(g, w, h, [f, p, a, u, d]) {
  const one = COULEURS[u][1], two = COULEURS[d][1];
  g.clearRect(0, 0, w, h);
  g.save(); contour(g, w, h, FORMES[f][1]); g.clip(); fond(g, w, h, PARTAGES[p][1], one, two); g.restore();
  contour(g, w, h, FORMES[f][1]); g.lineWidth = w * 0.05; g.strokeStyle = '#2b2440'; g.stroke(); g.lineWidth = w * 0.025; g.strokeStyle = '#ffd98a'; g.stroke();
  bete(g, w / 2, h * 0.48, w * 0.27, a, one, two);
}
function bete(g, x, y, r, a, one, two) { g.save(); g.translate(x, y); g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(0, 0, r * 1.28, 0, 7); g.fill(); g.lineWidth = r * 0.1; g.strokeStyle = '#2b2440'; g.stroke(); g.scale(0.84, 0.84); g.fillStyle = light(one) && !light(two) ? two : one; ANIMAUX[a][2](g, r, light(one) ? '#fff0c9' : '#ffd98a'); g.restore(); }

const KEY = 'parc.blason';
export function blason(ctx) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* stockage refusé */ }
  const B = Object.fromEntries(TRAITS.map((k, i) => [k, Math.min(LISTS[k].length - 1, Math.max(0, saved?.[k] ?? [0, 0, 0, 0, 2][i]))]));
  B.devise = Math.min(DEVISES.length - 1, saved?.devise ?? 0);
  let mine = Boolean(saved);
  const now = () => TRAITS.map((k) => B[k]), tex = canvasTexture(256, 256, (g, w, h) => ecu(g, w, h, now()));
  const pair = mat('#ffffff', { map: tex, realColor: '#ffffff', rough: 0.5, side: THREE.DoubleSide });
  for (const m of [pair.toon, pair.real]) m.alphaTest = 0.5;
  // Le grand écu de l'atelier, avec la devise sur son ruban.
  const show = group(ctx.live, AT[0] + 3.1, 0, AT[1] - 0.2, -0.75), wood = paint('#8a5a34', { rough: 0.9 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 });
  put(show, cyl(0.09, 0.12, 2, 8), wood, [0, 1, -0.14]); put(show, cyl(0.6, 0.7, 0.16, 20), wood, [0, 0.08, -0.1]);
  const big = put(show, new THREE.PlaneGeometry(2.1, 2.1), pair, [0, 2.5, 0]);
  put(show, ball(0.14), gold, [0, 3.66, -0.05]);
  const ribbon = canvasTexture(512, 96, () => {}), band = put(show, new THREE.PlaneGeometry(2.6, 0.49), mat('#ffffff', { map: ribbon, realColor: '#ffffff', rough: 0.8, side: THREE.DoubleSide }), [0, 1.28, 0.08]);
  band.userData.pair.real.alphaTest = band.userData.pair.toon.alphaTest = 0.5;
  ctx.solid(AT[0] + 3.1, AT[1] - 0.2, { r: 0.8 });
  const motto = () => {
    const g = ribbon.image.getContext('2d'), say = t(DEVISES[B.devise][0]);
    g.clearRect(0, 0, 512, 96); g.fillStyle = '#c9a45c'; tri(g, 0, 22, 70, 22, 70, 92, 0, 92, 30, 57); tri(g, 512, 22, 442, 22, 442, 92, 512, 92, 482, 57);
    g.fillStyle = '#fff3d6'; g.fillRect(36, 6, 440, 72); g.fillStyle = '#2b2440'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 42; do g.font = `800 ${size}px "Baloo 2", "Trebuchet MS", sans-serif`; while (g.measureText(say).width > 416 && (size -= 2) > 16);
    g.fillText(say, 256, 44); ribbon.needsUpdate = true;
  };
  const redraw = () => {
    const g = tex.image.getContext('2d'); ecu(g, 256, 256, now()); tex.needsUpdate = true; motto();
    if (!mine) return;
    // Les bannières : le même partage, l'animal au milieu ; la seconde série échange les couleurs.
    (ctx.blasonMaps ?? []).forEach((m, i) => {
      const c = m.image, q = c.getContext('2d'), one = COULEURS[i ? B.deux : B.un][1], two = COULEURS[i ? B.un : B.deux][1];
      fond(q, c.width, c.height, PARTAGES[B.partage][1], one, two);
      q.fillStyle = '#ffd98a'; q.fillRect(0, 0, 8, c.height); q.fillRect(c.width - 8, 0, 8, c.height);
      bete(q, c.width / 2, c.height * 0.42, c.width * 0.3, B.animal, one, two);
      m.needsUpdate = true;
    });
  };
  const keep = () => { mine = true; try { localStorage.setItem(KEY, JSON.stringify(B)); } catch { /* stockage refusé */ } redraw(); };
  const any = () => TRAITS.map((k) => Math.floor(Math.random() * LISTS[k].length));
  ctx.blason = { pair, now, redraw, ecu, any, get devise() { return DEVISES[B.devise][0]; }, couleurs: () => [COULEURS[B.un][1], COULEURS[B.deux][1]] };
  let lang = '';
  ctx.updaters.push((dt, time) => { big.rotation.z = Math.sin(time * 1.1) * 0.03; if (document.documentElement.lang !== lang) { lang = document.documentElement.lang; motto(); } });
  redraw();

  // ---------- Les jeux de l'atelier : refaire un blason, de mémoire ou au plus vite ----------
  const board = (run) => { const c = document.createElement('canvas'); c.width = c.height = 220; c.className = 'ecu'; run.stage.append(c); return c; };
  const defi = (mode) => ({
    id: `blason-${mode}`, name: mode === 'memoire' ? 'Le blason mystère' : 'Le peintre pressé', kind: 'monde', verb: 'Valider', freeze: true, low: mode === 'vite',
    rule: mode === 'memoire' ? 'Regardez bien le blason, puis refaites-le de mémoire.' : 'Copiez trois blasons le plus vite possible.',
    buttons: [{ key: 'a', label: 'Valider' }, { key: 'x', label: 'Revoir le modèle' }],
    arrows: { left: 'Choix précédent', right: 'Choix suivant', up: 'Ligne au-dessus', down: 'Ligne au-dessous' },
    result: (run) => (mode === 'vite' ? `Temps : ${chrono(run.score)}` : `Détails justes : ${run.score}`),
    start(run) {
      const s = (run.s = { mine: null, goal: null, line: 0, round: 0, t: 0, peek: 0, model: board(run), copy: board(run), list: document.createElement('ol'), eye: oeil(run.p, 42, 6) });
      s.model.classList.add('modele'); s.list.className = 'traits'; run.stage.append(s.list);
      s.eye.view.pos.set(C.x + AT[0] - 3, 2.9, C.z + AT[1] - 6.5); s.eye.view.target.set(C.x + AT[0] + 1.4, 2.3, C.z + AT[1] + 1);
      deal(run);
    },
    dir(run, way) {
      const s = run.s;
      if (s.look > 0 && mode === 'memoire') return;
      if (way === 'up' || way === 'down') s.line = (s.line + (way === 'up' ? 4 : 1)) % 5;
      else { const n = LISTS[TRAITS[s.line]].length; s.mine[s.line] = (s.mine[s.line] + (way === 'left' ? n - 1 : 1)) % n; }
      sound.click(1); paintAll(run);
    },
    action(run) {
      const s = run.s;
      if (s.look > 0 && mode === 'memoire') return void (s.look = 0);
      if (s.done > 0) return;
      const ok = s.mine.filter((v, i) => v === s.goal[i]).length;
      if (mode === 'vite') { if (ok < 5) { s.t += 3; run.flash(); sound.tone(150, 0.25, { type: 'triangle', gain: 0.14, to: 90 }); cue(run, `Il reste ${5 - ok} différence(s) : trois secondes de pénalité.`); s.say = 2; return; } } else run.score += ok;
      s.shown = true; s.done = mode === 'vite' ? 0.9 : 2.4; cue(run, ok === 5 ? 'Parfait, tout y est !' : `${ok} détails justes sur 5.`); (ok === 5 ? sound.star : sound.clack).call(sound);
      if (ok === 5) ctx.confetti.burst(new THREE.Vector3(C.x + AT[0], 3, C.z + AT[1]), 40, 5, 0.5, '#ffd23f');
      paintAll(run);
    },
    button(run, key) { const s = run.s; if (key !== 'x' || mode === 'vite' || s.look > 0 || s.done > 0) return; s.look = 1.2; run.score = Math.max(0, run.score - 1); paintAll(run); },
    update(run, dt) {
      const s = run.s;
      if (!(s.done > 0) && !(mode === 'memoire' && s.look > 0)) s.t += dt;
      if (s.look > 0 && (s.look -= dt) <= 0) paintAll(run);
      if (s.done > 0 && (s.done -= dt) <= 0) { s.done = 0; if (++s.round >= (mode === 'vite' ? 3 : 4)) { if (mode === 'vite') run.score = Math.round(s.t * 10) / 10; return void run.end(mode === 'vite' ? run.score < 75 : run.score >= 14, mode === 'vite' ? 'Les trois blasons sont secs !' : 'Le héraut est impressionné !'); } deal(run); }
      if (s.say > 0) s.say -= dt;
      else if (!s.done) cue(run, mode === 'memoire' && s.look > 0 ? 'Retenez-le bien…' : 'Haut et bas : la ligne. Gauche et droite : le choix. A : valider.');
      run.status(`Blason ${Math.min(4, s.round + 1)} sur ${mode === 'vite' ? 3 : 4}`, mode === 'vite' ? chrono(s.t) : `Détails justes : ${run.score}`);
    },
    stop(run) { run.s?.eye.rendre(); repose(run.p, AT[0], AT[1] - 0.6, 0); },
  });
  const deal = (run) => { const s = run.s, roll = () => TRAITS.map((k) => Math.floor(run.random() * LISTS[k].length)); s.goal = roll(); if (s.goal[3] === s.goal[4]) s.goal[4] = (s.goal[4] + 3) % COULEURS.length; s.mine = [0, 0, 0, 0, 2]; s.line = 0; s.shown = run.def.id.endsWith('vite'); s.look = 4.5 - s.round * 0.6; paintAll(run); };
  function paintAll(run) {
    const s = run.s, see = s.shown || s.look > 0;
    s.model.hidden = !see; s.copy.hidden = !s.shown && s.look > 0;
    ecu(s.model.getContext('2d'), 220, 220, s.goal); ecu(s.copy.getContext('2d'), 220, 220, s.mine);
    s.list.hidden = s.copy.hidden;
    s.list.replaceChildren(...TRAITS.map((k, i) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = TITRES[k]; b.textContent = LISTS[k][s.mine[i]][0]; li.append(a, b); li.className = (i === s.line ? 'on' : '') + (s.done > 0 || (s.shown && run.def.id.endsWith('memoire')) ? (s.mine[i] === s.goal[i] ? ' juste' : ' faux') : ''); return li; }));
  }

  const set = attraction(ctx, {
    id: 'blason', name: 'L’atelier des blasons', at: [AT[0], AT[1], 3], label: 'Composer votre blason', verb: 'Composer',
    settings: [...TRAITS.map((k) => [k, TITRES[k], LISTS[k], B[k]]), ['devise', 'Devise', DEVISES, B.devise]],
    defis: ['memoire', 'vite'].map(defi),
    onSet(key, value, chosen) { B[key] = chosen[key]; keep(); return 'Toutes les bannières du château portent votre blason.'; },
    gestes: () => ({ up: { label: 'Un blason au hasard', run: () => { any().forEach((v, i) => (B[TRAITS[i]] = set.chosen[TRAITS[i]] = v)); if (B.un === B.deux) B.deux = set.chosen.deux = (B.deux + 3) % COULEURS.length; B.devise = set.chosen.devise = Math.floor(Math.random() * DEVISES.length); keep(); applyStyle(show); sound.star(); ctx.sparks.emit(new THREE.Vector3(C.x + AT[0] + 3, 3, C.z + AT[1]), new THREE.Vector3(0, 2, 0), '#ffd98a', 1); } }, down: ctx.cour.down }),
    apercu: survol(ctx, { around: () => ({ x: C.x + AT[0] + 3.1, y: 2.1, z: C.z + AT[1] - 0.2, far: 4.6, high: 0.5, from: -0.75 + 0.35, span: 0.35 }) }),
  });
  return set;
}
