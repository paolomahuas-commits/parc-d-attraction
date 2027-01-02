// 38. Le dressing : des tenues à thème avec motif, couleurs, coiffe et accessoire, gardées sur soi partout.
import { THREE, applyStyle, mat } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, cone, ball, ring, put, group, board, lamps } from '../park/kit.js';
import { Passenger } from '../boats/passenger.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { outfit, wearAll, dress } from '../hiver/tenue.js';
import { THEMES, MOTIFS, TISSUS, TOQUES, ACCESSOIRES, etoffe } from '../garderobe.js';
import { miroir } from '../chateau/costumes.js';
import { bande } from '../baie/rythme.js';
import { AIRS } from '../baie/barbecue.js';
import { M, attraction, partie, mount, cue, clamp, lerp, question, ORDRE } from './lieu.js';

const AT = [18, -7], K = [18, -14], PIECES = [['theme', 'Tenue', THEMES], ['motif', 'Motif', MOTIFS], ['tissu', 'Couleurs', TISSUS], ['coiffe', 'Sur la tête', TOQUES], ['accessoire', 'Accessoire', ACCESSOIRES]];
const DOLL = { skin: '#f0dcc4', hair: '#f0dcc4', hairStyle: 'rase', shirt: '#f0dcc4', trim: '#f0dcc4', pants: '#e0cbb0', shoes: '#8a5a34', eyes: '#6a4427' };
export function dressing(ctx) {
  const set = {}, at = new THREE.Vector3(), any = (l, from = 0) => from + Math.floor(Math.random() * (l.length - from)), blanc = paint('#fff7ef', { rough: 0.6 }), or = paint('#ffc531', { rough: 0.3, metal: 0.6 }), rose = paint('#ff8ab8', { rough: 0.9 });
  const mannequin = (parent, x, z, ry, o, h = 0.2) => { const g = group(parent, x, 0, z, ry), m = new Passenger(); put(g, cyl(0.46, 0.54, h, 28), blanc, [0, h / 2, 0]); put(g, ring(0.5, 0.03, 30), or, [0, h, 0]); m.sitOn(g, DOLL, 'stand'); m.group.position.y = h; const habit = (q) => { dress(m.body, 0, { bonnet: 0, echarpe: 0, gants: 0, couleur: 0, couleur2: 0, couleur3: 0, costume: 0, ...q }); }; habit(o); applyStyle(g); return { g, m, habit }; };
  // Le kiosque : un sol en damier, une arche, des miroirs, des portants garnis et un podium qui s'avance.
  const g0 = group(ctx.still, K[0], 0, K[1]);
  put(g0, box(11, 0.16, 6, 0.05), etoffe('carreaux', ['#fff3f8', '#ffc4dc'], 5, 3), [0, 0.02, 0]); put(g0, box(11.2, 3.5, 0.22, 0.05), paint('#a98cf0', { rough: 0.9 }), [0, 1.75, -3]); for (let i = 0; i < 12; i++) put(g0, cyl(0.16, 0.16, 3.4, 10), i % 2 ? rose : paint('#ffb0d0', { rough: 0.9 }), [-5.2 + i * 0.945, 1.72, -2.84]);
  for (const s of [-1, 1]) { put(g0, cyl(0.13, 0.16, 3.7, 14), or, [s * 5.3, 1.85, 2.7]); put(g0, ball(0.24, 16, 12), or, [s * 5.3, 3.8, 2.7]); ctx.solid(K[0] + s * 5.3, K[1] + 2.7, { r: 0.3, tall: 4 }); } ctx.solid(K[0], K[1] - 3, { hw: 5.6, hd: 0.3, tall: 4 });
  for (let i = 0; i < 14; i++) for (const k of [0, 1]) put(g0, cone(0.42, 0.62, 3), i % 2 ? paint('#ff6fae') : blanc, [-5.45 + i * 0.84, 3.45, 2.7 - k * 5.6], [Math.PI, 0, 0], [1, 1, 0.25]); put(g0, box(11.4, 0.14, 6.2, 0.05), paint('#ff6fae', { rough: 0.9 }), [0, 3.86, -0.1]);
  for (const x of [-3.5, 0, 3.5]) { put(g0, new THREE.SphereGeometry(1, 30, 18), or, [x, 1.72, -2.62], null, [0.84, 1.3, 0.07]); put(g0, new THREE.SphereGeometry(1, 30, 18), mat('#dcecff', { rough: 0.05, metal: 0.85 }), [x, 1.72, -2.59], null, [0.74, 1.2, 0.07]); for (let i = 0; i < 9; i++) put(g0, ball(0.06), glow('#fff1b0', 1, 2.6), [x + Math.cos(i * 0.349 + 0.17) * 0.86, 1.9 + Math.sin(i * 0.349 + 0.17) * 1.2, -2.5]); }
  for (const s of [-1, 1]) { const r = group(g0, s * 4.3, 0, 0.3, Math.PI / 2); put(r, cyl(0.035, 0.035, 3.4, 8).rotateZ(Math.PI / 2), or, [0, 1.75, 0]); for (const k of [-1, 1]) put(r, cyl(0.04, 0.05, 1.8, 8), or, [k * 1.65, 0.9, 0]); for (let i = 0; i < 9; i++) { const e = etoffe(MOTIFS[(i * 3 + (s > 0 ? 1 : 0)) % 10][1], TISSUS[(i * 7 + (s > 0 ? 4 : 0)) % 10][1], 1, 1); put(r, cyl(0.1, 0.25, 0.85, 12), e, [-1.4 + i * 0.35, 1.18, 0], null, [0.55, 1, 1]); put(r, cyl(0.008, 0.008, 0.16, 5), paint('#8a8798'), [-1.4 + i * 0.35, 1.68, 0]); } ctx.solid(K[0] + s * 4.3, K[1] + 0.3, { hw: 0.4, hd: 1.8, tall: 2 }); }
  // Le podium du défilé, dans la prairie, vers l'est de l'allée.
  put(g0, box(2.6, 0.4, 9, 0.08), blanc, [0, 0.14, -8.4 + 0]); put(g0, box(2, 0.04, 9.05, 0.02), paint('#e2376a', { rough: 1 }), [0, 0.35, -8.4]); lamps(ctx.live, Array.from({ length: 20 }, (_, i) => [K[0] + (i % 2 ? 1.36 : -1.36), 0.36, K[1] - 12.6 + Math.floor(i / 2) * 0.93]), ['#fff1b0', '#ff9ac0'], 0.08); ctx.solid(K[0], K[1] - 8.4, { hw: 1.3, hd: 4.5, tall: 0.4 });
  { const s = board('Le dressing', '#ff5d97', 3.6, 0.78); s.position.set(K[0], 3.35, K[1] + 2.85); ctx.live.add(s); const t = board('Le dressing', '#ff5d97', 3.6, 0.78); t.position.set(K[0], 3.1, K[1] - 3.2); t.rotation.y = Math.PI; ctx.live.add(t); }
  const index = (list, v) => Math.max(0, list.findIndex((q) => q[1] === v)), modele = (theme, motif, tissu, coiffe, accessoire) => ({ theme: index(THEMES, theme), motif: index(MOTIFS, motif), tissu, coiffe: index(TOQUES, coiffe), accessoire: index(ACCESSOIRES, accessoire) });
  const dolls = [mannequin(ctx.live, K[0] - 2.1, K[1] + 1.6, 0.25, modele('disco', 'etoiles', 5, 'casque', 'etoile')), mannequin(ctx.live, K[0] + 2.1, K[1] + 1.6, -0.25, modele('gala', 'fleurs', 2, 'fleurs', 'papillon'))]; for (const s of [-1, 1]) ctx.solid(K[0] + s * 2.1, K[1] + 1.6, { r: 0.55, tall: 2 });
  const juges = Array.from({ length: 10 }, (_, i) => { const s = i % 2 ? 1 : -1, v = new Visitor(ctx.live, { scale: 1 + (i % 3) * 0.06 }); v.group.position.set(K[0] + s * 2.7, 0, K[1] - 5.6 - Math.floor(i / 2) * 1.5); v.group.rotation.y = -s * 1.57; return { v, p: i * 1.7 }; }), flashs = juges.map((q, i) => put(ctx.live, ball(0.16, 10, 8), glow('#ffffff', 2, 5), [K[0] + (i % 2 ? 1 : -1) * 2.35, 1.35, K[1] - 5.6 - Math.floor(i / 2) * 1.5]));
  let defile = 0, joie = 0;
  ctx.updaters.push((dt, time) => { dolls.forEach((d, i) => { d.g.rotation.y = (i ? -0.25 : 0.25) + Math.sin(time * 0.5 + i * 2) * 0.5; d.m.update(time); }); joie = Math.max(0, joie - dt); juges.forEach((q, i) => { q.v.group.visible = defile > 0; if (defile > 0) (joie > 0 ? poses.cheer : i % 3 ? poses.clap : poses.stand)(q.v, time + q.p); flashs[i].visible = defile > 0 && Math.sin(time * 9 + q.p * 5) > 0.93; }); });
  const enfile = (p, o) => { Object.assign(outfit(p.n), o); wearAll(ctx.park, p); }, hasard = () => ({ costume: 0, theme: any(THEMES, 1), motif: any(MOTIFS), tissu: any(TISSUS), coiffe: any(TOQUES), accessoire: any(ACCESSOIRES) });

  const DEFS = { defile: ['Le défilé de mode', 'Une pose par flèche, au moment où elle entre dans le cercle'], retenir: ['La tenue à retenir', 'Regardez le modèle, puis répondez : que portait-il ?'], minute: ['Change-minute', 'Trouvez dans le portant les trois pièces demandées. Haut et bas : la pièce. Gauche et droite : le choix'] };
  const POSES = { left: (b, e) => { b.posture(0.9, 0, 0, -0.5 * e, 0.12 * e); b.hand(0, -0.28, 1 - 0.1 * e, 0.12); b.hand(1, 0.4 + 0.2 * e, 1.1 + 0.55 * e, 0.1); }, right: (b, e) => { b.posture(0.9, 0, 0, 0.5 * e, -0.12 * e); b.hand(1, 0.28, 1 - 0.1 * e, 0.12); b.hand(0, -0.4 - 0.2 * e, 1.1 + 0.55 * e, 0.1); }, up: (b, e) => { b.posture(0.92, 0, -0.1 * e, 0, 0); b.hand(0, -0.25, 1 + 0.9 * e, 0.05); b.hand(1, 0.25, 1 + 0.9 * e, 0.05); }, down: (b, e) => { b.posture(0.9 - 0.25 * e, 0, 0.35 * e, 0, 0); b.hand(0, -0.35, 1.1 - 0.35 * e, 0.3 * e); b.hand(1, 0.2, 1.1 + 0.05 * e, 0.35); } };
  const defi = (mode) => ({
    id: `dressing-${mode}`, name: DEFS[mode][0], kind: 'monde', freeze: true, verb: 'Valider', rule: DEFS[mode][1], buttons: [{ key: 'a', label: mode === 'minute' ? 'Valider la tenue' : 'Saluer' }],
    arrows: { defile: { left: 'Pose à gauche', up: 'Bras levés', right: 'Pose à droite', down: 'Révérence' }, retenir: { left: 'Réponse de gauche', up: 'Réponse du haut', right: 'Réponse de droite', down: 'Réponse du bas' }, minute: { left: 'Choix précédent', right: 'Choix suivant', up: 'Pièce au-dessus', down: 'Pièce au-dessous' } }[mode],
    result: (run) => ({ defile: `Poses réussies : ${run.score}`, retenir: `Bonnes réponses : ${run.score} sur 9`, minute: `Clients habillés : ${run.score} sur 6` })[mode],
    start(run) {
      const s = partie(ctx, run, { fov: 48, stiff: 7, hide: mode !== 'defile' });
      if (mode === 'defile') { defile = 99; s.ride = mount(ctx, run, new THREE.Group(), { pose: 'course' }); s.u = 0; s.pose = null; s.air = run.pick(AIRS)[1]; s.bande = bande(run, s.air, { niveau: 0.9, duree: 42, hit: (way) => { run.score++; s.pose = { way, t: 0 }; joie = 0.8; sound.click(3); }, miss: () => { s.flou = 0.4; } }); }
      if (mode === 'retenir') { run.lives = 3; s.n = 0; s.doll = mannequin(s.g, K[0], K[1] + 1.2, 0, {}); s.phase = 'neuf'; s.pause = 0; }
      if (mode === 'minute') { s.left = 90; s.line = 0; s.doll = mannequin(s.g, K[0] - 0.95, K[1] + 1.2, 0.2, {}); s.mine3d = mannequin(s.g, K[0] + 0.95, K[1] + 1.2, -0.2, {}); s.box = document.createElement('ul'); s.box.className = 'traits'; run.stage.append(s.box); client(run); }
      s.dress();
    },
    action(run) { if (mode === 'minute') valider(run); else sound.pop?.(); },
    button() {},
    dir(run, way) { const s = run.s; if (mode === 'defile') { const mot = s.bande.hit(way); if (mot) cue(run, mot); } if (mode === 'retenir' && s.choix) repondre(run, way); if (mode === 'minute' && !(s.fini > 0)) { if (way === 'up' || way === 'down') s.line = (s.line + (way === 'up' ? 2 : 1)) % 3; else { const [k, , l] = s.demande[s.line]; s.mine[k] = (s.mine[k] + (way === 'left' ? l.length - 1 : 1)) % l.length; s.mine3d.habit(s.mine); } sound.click(1); tableau(run); } },
    update(run, dt) { const s = run.s; s.t += dt; ({ defile: marcher, retenir, minute })[mode](run, dt); },
    stop(run) { if (!run.s) return; if (mode === 'defile') { defile = 0; if (!run.over?.win) joie = 0; } question(run); run.s.fin(...AT, Math.PI); },
  });
  // ---------- Le défilé ----------
  function marcher(run, dt) {
    const s = run.s, b = s.bande; b.update(dt); s.u += dt; const tour = 8, k = (s.u % tour) / tour, aller = k < 0.5, z = aller ? lerp(-4.6, -12.2, k * 2) : lerp(-12.2, -4.6, k * 2 - 1); const body = s.ride.rider.body, pose = s.pose; s.ride.rider.speed = pose ? 0 : 2; const x = run.match && !run.match.solo ? (run.p.n > 1 ? 0.55 : -0.55) : 0;
    s.cap = s.cap === undefined ? Math.PI : s.cap + clamp((aller ? Math.PI : 0) - s.cap, -dt * 6, dt * 6); s.ride.place(M.x + K[0] + x, 0.37, M.z + K[1] + z, s.cap, run.time); if (pose) { pose.t += dt; const e = Math.sin(Math.min(1, pose.t / 0.55) * Math.PI) ** 0.6; POSES[pose.way](body, e); if (pose.t > 0.55) s.pose = null; }
    s.look(K[0] + 2.6, 2.1, K[1] + z + (aller ? -4.6 : 4.8), K[0] + x, 1.25, K[1] + z); run.status(`Poses : ${b.good} sur ${b.total}`, `Série : ${b.combo}`); if (b.done) run.end(b.good >= b.total * 0.55, b.good >= b.total * 0.55 ? 'La presse vous réclame !' : 'Le public attend la prochaine collection…');
  }
  // ---------- La tenue à retenir ----------
  function retenir(run, dt) {
    const s = run.s; s.pause -= dt; s.doll.m.update(run.time); s.doll.g.rotation.y = Math.sin(s.t * 1.1) * 0.8; s.look(K[0] + 0.55, 1.75, K[1] + 5.3, K[0], 1.12, K[1] + 1.2); run.status(`Bonnes réponses : ${run.score}`, `Modèle ${Math.min(3, Math.floor(s.n / 3) + 1)} sur 3`); if (s.pause > 0 || s.choix) return;
    if (s.n >= 9) return void run.end(run.score >= 6, run.score >= 6 ? 'Quel œil de styliste !' : 'Les détails vous ont échappé…');
    if (s.phase === 'neuf') { s.goal = Object.fromEntries(PIECES.map(([k, , l]) => [k, 1 + Math.floor(run.random() * (l.length - 1))])); s.doll.habit(s.goal); s.doll.g.visible = true; s.ordre = run.shuffle(PIECES).slice(0, 3); s.phase = 'cacher'; s.pause = 5.5 - Math.floor(s.n / 3) * 1.1; cue(run, 'Retenez tout : tenue, motif, couleurs, coiffe, accessoire…'); return; }
    if (s.phase === 'cacher') { s.doll.g.visible = false; ctx.rideau(); s.phase = 'dire'; cue(run, ''); }
    const [k, , l] = s.ordre[s.n % 3], bon = s.goal[k]; s.choix = run.shuffle([bon, ...run.shuffle(l.map((_, i) => i).filter((i) => i && i !== bon)).slice(0, 3)]); question(run, { theme: 'Quelle était sa tenue ?', motif: 'Quel motif portait-il ?', tissu: 'Quelles étaient ses couleurs ?', coiffe: 'Qu’avait-il sur la tête ?', accessoire: 'Quel était son accessoire ?' }[k], s.choix.map((i) => l[i][0]));
  }
  function repondre(run, way) { const s = run.s, [k, , l] = s.ordre[s.n % 3], i = s.choix[ORDRE.indexOf(way)]; s.choix = null; question(run); s.n++; if (i === s.goal[k]) { run.score++; sound.star(); cue(run, 'Exactement !'); } else { run.lives--; run.flash(); sound.boing(); cue(run, l[s.goal[k]][0]); } s.pause = 1.3; if (s.n % 3 === 0) { s.doll.g.visible = true; s.phase = 'neuf'; s.pause = 2; } if (run.lives <= 0) run.end(false, 'Les détails vous ont échappé…'); }
  // ---------- Change-minute ----------
  function client(run) { const s = run.s; s.demande = run.shuffle(PIECES).slice(0, 3).sort((a, b) => PIECES.indexOf(a) - PIECES.indexOf(b)); if (!s.demande.some(([k]) => k === 'theme') && s.demande.some(([k]) => k === 'motif')) s.demande[0] = PIECES[0]; const base = Object.fromEntries(PIECES.map(([k, , l]) => [k, 1 + Math.floor(run.random() * (l.length - 1))])); s.goal = { ...base }; s.mine = { ...base }; for (const [k, , l] of s.demande) s.mine[k] = (base[k] + 2 + Math.floor(run.random() * (l.length - 4))) % l.length; s.line = 0; s.doll.habit(s.goal); s.mine3d.habit(s.mine); tableau(run); cue(run, 'Le modèle est à gauche, votre client à droite.'); }
  function tableau(run) { const s = run.s; s.box.replaceChildren(...s.demande.map(([k, title, l], i) => { const row = document.createElement('li'); row.className = i === s.line ? 'on' : ''; const a = document.createElement('span'), b = document.createElement('b'); a.textContent = title; b.textContent = l[s.mine[k]][0]; row.append(a, b); return row; })); }
  function valider(run) { const s = run.s; if (s.fini > 0) return; const faux = s.demande.filter(([k]) => s.mine[k] !== s.goal[k]); if (faux.length) { s.left -= 3; run.flash(); sound.boing(); s.line = s.demande.indexOf(faux[0]); tableau(run); return void cue(run, 'Une pièce ne va pas : trois secondes de perdues.'); } run.score++; s.fini = 0.9; sound.star(); cue(run, 'Le client est ravi !'); ctx.confetti.burst(at.set(M.x + K[0] + 0.9, 1.9, M.z + K[1] + 1.4), 40, 3, 0.4, '#ff9ac0'); }
  function minute(run, dt) { const s = run.s; s.left -= dt; s.doll.m.update(run.time); s.mine3d.m.update(run.time); s.mine3d.g.rotation.y = -0.2 + Math.sin(s.t * 1.3) * 0.35; s.look(K[0], 1.7, K[1] + 5.7, K[0] + 0.25, 1.06, K[1] + 1.2); run.status(`Clients : ${run.score} sur 6`, `${Math.max(0, Math.ceil(s.left))} s`); if (s.fini > 0 && (s.fini -= dt) <= 0) { if (run.score >= 6) return void run.end(true, 'Une habilleuse de théâtre n’irait pas plus vite !'); client(run); } if (s.left <= 0) run.end(run.score >= 4, run.score >= 4 ? 'Presque tous les clients sont servis !' : 'Les clients s’impatientent…'); }

  Object.assign(set, attraction(ctx, {
    id: 'dressing', name: 'Le dressing', at: [...AT, 2.4], label: 'Ouvrir le dressing', verb: 'S’habiller', settings: PIECES, defis: ['defile', 'retenir', 'minute'].map(defi),
    lire: (k, p) => outfit(p.n)[k], onSet(k, v, chosen, p) { enfile(p, { [k]: chosen[k], ...(k === 'theme' || k === 'coiffe' ? { costume: 0 } : {}) }); sound.note(5 + (chosen[k] % 7), 0.12); if ((k === 'motif' || k === 'tissu') && !outfit(p.n).theme) return 'Choisissez d’abord une tenue : le motif et les couleurs s’y posent.'; },
    gestes: () => ({ up: { label: 'Une tenue au hasard', run: (p) => { const o = hasard(); enfile(p, o); sound.star(); ctx.confetti.burst(p.walk.pos.clone().setY(1.6), 40, 5, 0.5, '#ff7ab8'); ctx.say(THEMES[o.theme][0]); } }, down: { label: 'Reprendre vos vêtements', run: (p) => { enfile(p, { costume: 0, cape: 0, objet: 0, masque: 0, theme: 0, coiffe: 0, accessoire: 0 }); sound.pop(); ctx.say('Vous voilà de nouveau vous-même.'); } } }),
    apercu: miroir(ctx, (k) => (k === 'accessoire' ? { span: 3.1 } : k === 'coiffe' ? { y: 1.5, far: 2 } : {})),
  }));
}
