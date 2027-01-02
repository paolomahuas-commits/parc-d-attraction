// 37. Mon animal : le choisir, l'habiller, l'emmener partout, et jouer avec lui.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, cone, ball, ring, put, group, board } from '../park/kit.js';
import { M, attraction, survol, partie, mount, cue, clamp, lerp, wipe, jauge } from './lieu.js';
import { animer, faire, crier, ESPECES, PELAGES, COIFFES, HABITS, TAILLES } from './bete.js';
import { OU, fiche, garderFiche, dessine } from './suivre.js';

const C = [-20, -12], AT = [-17, -5.4], R = 7.5, TAU = Math.PI * 2;
export function animal(ctx) {
  const set = {}, nid = group(ctx.live, C[0], 0, C[1] + 1.6), at = new THREE.Vector3(), bois = paint('#9a6a3c', { rough: 0.95 }), rouge = paint('#e2475f'), blanc = paint('#fff7ef', { rough: 0.6 }), or = paint('#ffc531', { rough: 0.35, metal: 0.4 });
  let hote = null, qui = 1, pris = false;
  // La niche, le coussin, la gamelle et les jouets.
  { const g = group(ctx.still, C[0] - 4.2, 0, C[1] + 5.6, 2.5); put(g, box(1.9, 1.4, 1.8, 0.05), paint('#7fb8e0'), [0, 0.75, 0]); for (const s of [-1, 1]) put(g, box(1.45, 0.12, 2.3, 0.03), rouge, [s * 0.55, 1.78, 0], [0, 0, -s * 0.72]); put(g, cyl(0.45, 0.45, 0.1, 26), paint('#33294a'), [0, 0.72, 0.9], [1.57, 0, 0], [1, 1, 1.25]); put(g, box(1, 0.28, 0.06, 0.03), blanc, [0, 1.52, 0.98]); for (let i = 0; i < 3; i++) put(g, ball(0.06), rouge, [-0.2 + i * 0.2, 1.52, 1.02]); ctx.solid(C[0] - 4.2, C[1] + 5.6, { r: 1.3, tall: 1.8 }); }
  put(nid, cyl(1.15, 1.25, 0.26, 36), paint('#8b6fe0', { rough: 1 }), [0, 0.13, 0]); put(nid, ring(1.1, 0.15, 36), paint('#a98cf0', { rough: 1 }), [0, 0.26, 0]); const place = group(nid, 0, 0.24, 0, 0);
  put(nid, cyl(0.28, 0.34, 0.18, 22), rouge, [1.9, 0.09, 0.5]); for (let i = 0; i < 9; i++) put(nid, ball(0.07, 7, 5), paint('#a8683a'), [1.9 + Math.sin(i * 2.4) * 0.15, 0.2, 0.5 + Math.cos(i * 2.4) * 0.15]); put(nid, ball(0.26, 18, 13), paint('#ffd23f', { rough: 0.4 }), [-1.7, 0.26, -1.5]); put(nid, ring(0.27, 0.02, 24), rouge, [-1.7, 0.26, -1.5]); put(nid, new THREE.CapsuleGeometry(0.06, 0.36, 5, 10), blanc, [1.4, 0.08, 1.7], [1.57, 0, 0.8]); for (const s of [-1, 1]) for (const k of [-1, 1]) put(nid, ball(0.08), blanc, [1.4 + s * 0.15 + k * 0.05, 0.08, 1.7 + s * 0.15 - k * 0.05]);
  // Un enclos bas tout autour, ouvert du côté de l'allée.
  for (let i = 0; i < 34; i++) { const a = i * (TAU / 34) + 0.5; if (Math.cos(a) > 0.55 && Math.sin(a) > -0.2) continue; const x = C[0] + Math.sin(a) * (R + 2.6), z = C[1] + Math.cos(a) * (R + 2.6); put(ctx.still, box(1.7, 0.1, 0.07, 0.02), blanc, [x, 0.62, z], [0, a, 0]); put(ctx.still, cyl(0.06, 0.07, 0.8, 7), blanc, [x - Math.cos(a) * 0.85, 0.4, z + Math.sin(a) * 0.85]); put(ctx.still, ball(0.09), or, [x - Math.cos(a) * 0.85, 0.84, z + Math.sin(a) * 0.85]); ctx.solid(x, z, { r: 0.7, tall: 0.8 }); }
  { const s = board('Mon animal', '#2fbf8a', 2.9, 0.65); s.position.set(AT[0] + 4.6, 2.9, AT[1] + 0.6); s.rotation.y = Math.PI; ctx.live.add(s); for (const k of [-1, 1]) { put(ctx.still, cyl(0.05, 0.06, 2.9, 7), bois, [AT[0] + 4.6 + k * 1.3, 1.45, AT[1] + 0.68]); ctx.solid(AT[0] + 4.6 + k * 1.3, AT[1] + 0.68, { r: 0.2, tall: 3 }); } }
  const dessiner = (n = qui) => { qui = n; if (hote) wipe(hote.g); hote = dessine(n); place.add(hote.g); ctx.suiveurs?.()?.refaire(n); };
  ctx.updaters.push((dt, time) => { if (!hote) return; hote.g.visible = !pris && (Boolean(apercu) || OU[fiche(qui).ou][1] === 'maison'); hote.g.rotation.y = Math.PI * (apercu ? 0 : 0.9) + Math.sin(time * 0.35) * 0.35; animer(hote, dt, time, 0); });

  const DEFS = { agilite: ['Le parcours d’agilité', 'Haut : sauter la haie. Bas : ramper sous l’arche. Gauche et droite : contourner du bon côté'], disque: ['Va chercher !', 'Visez, maintenez A pour la force, puis appuyez encore quand l’animal peut sauter'], dressage: ['L’école des tours', 'Votre animal enchaîne des tours : redemandez-les dans le même ordre'] };
  const GESTES = { left: 'roulade', up: 'saut', right: 'tour', down: 'assis' }, WAYS = Object.keys(GESTES);
  const defi = (mode) => ({
    id: `animal-${mode}`, name: DEFS[mode][0], kind: 'monde', freeze: true, rule: DEFS[mode][1], verb: mode === 'disque' ? 'Lancer' : 'Encourager', buttons: [{ key: 'a', label: mode === 'disque' ? 'Force, puis saut' : 'Encourager' }],
    arrows: mode === 'agilite' ? { left: 'Par l’intérieur', up: 'Sauter', right: 'Par l’extérieur', down: 'Ramper' } : mode === 'dressage' ? { left: 'Roulade', up: 'Saut', right: 'Tour', down: 'Assis' } : { left: '—', up: '—', right: '—', down: '—' },
    result: (run) => ({ agilite: `Obstacles franchis : ${run.score}`, disque: `Points : ${run.score} sur 16`, dressage: `Suites réussies : ${run.score}` })[mode],
    start(run) {
      const s = partie(ctx, run, { fov: 56, stiff: 6 }); pris = true; s.bete = dessine(run.p.n, mode === 'dressage' ? 1.5 : 1.25); s.g.add(s.bete.g); s.ride = mount(ctx, run, new THREE.Group(), { pose: 'idle' }); run.lives = mode === 'disque' ? null : 3;
      if (mode === 'agilite') { s.a = 0; s.liste = []; s.suite = 0.9; s.n = 0; for (let i = 0; i < 5; i++) poser(run); }
      if (mode === 'disque') { s.n = 0; s.vise = 0; s.phase = 'viser'; s.force = 0; s.disque = put(s.g, cyl(0.28, 0.24, 0.07, 26), paint('#ff8a2a', { rough: 0.3 })); s.fleche = group(s.g); put(s.fleche, box(0.16, 0.03, 2.4, 0.01), glow('#ffd23f', 1, 2), [0, 0.08, 1.7]); put(s.fleche, cone(0.3, 0.6, 4), glow('#ffd23f', 1, 2), [0, 0.08, 3.1], [1.57, 0, 0], [1, 1, 0.1]); s.cible = group(s.g); put(s.cible, ring(1.6, 0.1, 40), glow('#ff5d97', 1, 2), [0, 0.1, 0]); put(s.cible, ring(0.8, 0.07, 30), blanc, [0, 0.1, 0]); s.bx = -18.8; s.bz = -3.4; viser(run); }
      if (mode === 'dressage') { s.seq = []; s.pause = 1.5; s.phase = 'montre'; s.k = 0; }
      s.dress();
    },
    action(run) { const s = run.s; if (mode === 'disque') return; s.bravo = 0.8; sound.pop?.(); cue(run, 'Bravo, bravo !'); },
    button() {}, dir(run, way) { if (mode === 'agilite') agir(run, way); if (mode === 'dressage') demander(run, way); },
    update(run, dt) { const s = run.s; s.t += dt; s.bravo = Math.max(0, (s.bravo ?? 0) - dt); ({ agilite, disque, dressage })[mode](run, dt); const h = s.ride.rider.body; if (s.bravo > 0) { const q = Math.abs(Math.sin(s.t * 15)) * 0.14; h.hand(0, -q - 0.02, 1.25, 0.34); h.hand(1, q + 0.02, 1.25, 0.34); } },
    stop(run) { if (!run.s) return; pris = false; jauge(run, null); run.s.fin(...AT, Math.PI); },
  });
  // ---------- L'agilité : en rond autour du maître ----------
  const TYPES = { up: 'haie', down: 'arche', left: 'dedans', right: 'dehors' };
  function poser(run) {
    const s = run.s, way = run.pick(WAYS), a = s.suite, g = group(s.g, C[0] + Math.sin(a) * R, 0, C[1] + Math.cos(a) * R, a); s.suite += Math.max(0.62, 1.05 - s.n * 0.012) + run.rand(0, 0.22); s.n++;
    if (way === 'up') { for (const k of [-1, 1]) { put(g, cyl(0.07, 0.07, 1, 9), blanc, [0, 0.5, k * 1]); put(g, ball(0.11), rouge, [0, 1.04, k * 1]); } for (let i = 0; i < 6; i++) put(g, box(0.1, 0.11, 0.34, 0.03), i % 2 ? blanc : rouge, [0, 0.55, -0.85 + i * 0.34]); }
    else if (way === 'down') { put(g, new THREE.TorusGeometry(0.95, 0.17, 10, 26, Math.PI), paint('#3f7fd8'), [0, 0, 0], [0, 1.57, 0], [1, 0.72, 1]); for (let i = 0; i < 5; i++) put(g, box(0.05, 0.34, 0.26, 0.01), i % 2 ? paint('#ffd23f') : paint('#3f7fd8'), [0, 0.64 + (2 - Math.abs(i - 2)) * 0.03, -0.66 + i * 0.33]); }
    else { const s1 = way === 'left' ? 1 : -1, t = group(g, 0, 0, s1 * 0.55); put(t, box(0.3, 1.05, 1.5, 0.08), paint(way === 'left' ? '#2fbf8a' : '#ff8a2a'), [0, 0.55, 0]); for (let i = 0; i < 2; i++) put(t, box(0.36, 0.16, 0.5, 0.03), blanc, [0, 0.55, (i ? 1 : -1) * 0.12 - s1 * 0.05], [(i ? 1 : -1) * 0.7, 0, 0]); }
    applyStyle(g); s.liste.push({ a, way, g, fait: false });
  }
  function agir(run, way) {
    const s = run.s, o = s.liste.find((q) => !q.fait && q.a > s.a - 0.06); if (!o) return; if (o.a - s.a > 0.5) return void cue(run, 'Trop tôt !');
    o.fait = true; if (way === o.way) { o.ok = true; run.score++; faire(s.bete, { up: 'saut', down: 'rampe' }[way] ?? 'tour'); if (way === 'left' || way === 'right') { s.bete.tour = null; s.ecart = way === 'left' ? -1.15 : 1.15; s.ecartT = 0.75; } sound.note(6 + (run.score % 10), 0.14); cue(run, run.pick(['Parfait !', 'Quelle agilité !', 'Hop !'])); } else rate(run);
  }
  function rate(run) { const s = run.s; run.lives--; run.flash(); sound.boing(); faire(s.bete, 'roulade'); cue(run, 'Patatras !'); if (run.lives <= 0) run.end(false, 'Votre animal réclame une sieste.'); }
  function agilite(run, dt) {
    const s = run.s, v = (0.62 + run.score * 0.014) * run.tempo; s.a += v * dt; s.ecartT = Math.max(0, (s.ecartT ?? 0) - dt); const e = s.ecartT > 0 ? Math.sin((1 - s.ecartT / 0.75) * Math.PI) * s.ecart : 0, r = R + e;
    s.bete.g.position.set(C[0] + Math.sin(s.a) * r, 0, C[1] + Math.cos(s.a) * r); s.bete.g.rotation.y = s.a + Math.PI / 2; animer(s.bete, dt, run.time, v * R); s.ride.place(M.x + C[0], 0, M.z + C[1], s.a, run.time);
    for (const o of [...s.liste]) { if (!o.fait && s.a > o.a + 0.02) { o.fait = true; rate(run); if (run.over) return; } if (s.a > o.a + 1.1) { wipe(o.g); s.liste.splice(s.liste.indexOf(o), 1); poser(run); } }
    const b = s.a + 0.42, d = s.a - 0.62; s.look(C[0] + Math.sin(d) * 10.8, 4.3, C[1] + Math.cos(d) * 10.8, C[0] + Math.sin(b) * R * 0.95, 0.5, C[1] + Math.cos(b) * R * 0.95); run.status(`Obstacles : ${run.score} sur 30`); if (s.t < 4) cue(run, 'Rouge : haut. Bleu : bas. Vert : gauche. Orange : droite.'); if (run.score >= 30) run.end(true, 'Champion d’agilité !');
  }
  // ---------- Le disque ----------
  function viser(run) { const s = run.s, d = run.rand(8, 20), a = run.rand(-0.6, 0.6); s.cx = -18 + Math.sin(a) * d * 0.9; s.cz = -4 - Math.cos(a) * d; s.cible.position.set(s.cx, 0, s.cz); s.phase = 'viser'; s.force = 0; s.tenu = false; s.pret = false; }
  function disque(run, dt) {
    const s = run.s, st = s.ride.steer(), tient = run.p.holds('a'), X = -18, Z = -4; s.ride.place(M.x + X, 0, M.z + Z, Math.PI - s.vise, run.time); const b = s.bete.g.position;
    if (!tient) s.pret = true;
    if (s.phase === 'viser') {
      s.vise = clamp(s.vise + st.x * dt * 0.9, -0.85, 0.85); s.disque.position.set(X + 0.4, 1.1, Z - 0.4); s.fleche.visible = true; s.fleche.position.set(X, 0, Z); s.fleche.rotation.y = Math.PI - s.vise; s.bx = lerp(s.bx, X - 1.5, Math.min(1, dt * 4)); s.bz = lerp(s.bz, Z - 0.5, Math.min(1, dt * 4)); s.v = Math.hypot(s.bx - b.x, s.bz - b.z) / Math.max(0.001, dt);
      if (tient && s.pret) { s.tenu = true; s.force = 0.5 - 0.5 * Math.cos((s.charge = (s.charge ?? 0) + dt * 1.7)); } else if (s.tenu) { s.phase = 'vol'; s.u = 0; s.charge = 0; s.pret = false; s.d = 5 + s.force * 18; s.tx = X + Math.sin(s.vise) * s.d; s.tz = Z - Math.cos(s.vise) * s.d; s.T = 1.5 + s.d * 0.045; s.saute = false; s.fleche.visible = false; sound.hiss(0.3, { freq: 900, gain: 0.12 }); s.ride.rider.move('lance'); }
      jauge(run, s.force, [(Math.hypot(s.cx - X, s.cz - Z) - 6.2) / 18, (Math.hypot(s.cx - X, s.cz - Z) - 3.8) / 18]);
    } else if (s.phase === 'vol') {
      s.u += dt / s.T; const u = Math.min(1, s.u); s.disque.position.set(lerp(X, s.tx, u), 1.2 + Math.sin(u * Math.PI) * 3.4 - u * 0.1, lerp(Z, s.tz, u)); s.disque.rotation.y += dt * 20; const px = s.bx, pz = s.bz; s.bx = lerp(X - 1.5, s.tx, Math.min(1, u * 1.08)); s.bz = lerp(Z, s.tz, Math.min(1, u * 1.08)); s.v = Math.hypot(s.bx - px, s.bz - pz) / Math.max(dt, 0.001);
      const mur = u > 0.74 && u < 0.95; if (mur && !s.saute) cue(run, 'Maintenant !'); if (tient && s.pret && !s.saute) { s.saute = true; s.pret = false; faire(s.bete, 'saut'); s.attrape = mur; if (!mur) cue(run, u < 0.74 ? 'Trop tôt !' : 'Trop tard !'); }
      if (u >= 1) { const ecart = Math.hypot(s.tx - s.cx, s.tz - s.cz), pts = (s.attrape ? 1 : 0) + (ecart < 1.9 ? 1 : 0); run.score += pts; s.n++; s.phase = 'retour'; s.u = 0; s.pts = pts; if (pts) { sound.star(); ctx.confetti.burst(at.set(M.x + s.tx, 1.6, M.z + s.tz), 30, 3, 0.4, '#ffd23f'); } else sound.boing(); cue(run, pts === 2 ? 'Attrapé en plein dans la cible !' : s.attrape ? 'Attrapé au vol !' : pts ? 'Dans la cible !' : 'Il le ramasse par terre.'); crier(sound, s.bete.espece, 0.8); s.attrape = false; }
      jauge(run, u, [0.74, 0.95]);
    } else { jauge(run, null); s.u += dt / 1.5; const u = Math.min(1, s.u), px = s.bx, pz = s.bz; s.bx = lerp(s.tx, X - 1.5, u); s.bz = lerp(s.tz, Z - 0.5, u); s.v = Math.hypot(s.bx - px, s.bz - pz) / Math.max(dt, 0.001); s.disque.position.set(s.bx, 0.75, s.bz); if (u >= 1) { if (s.n >= 8) return void run.end(run.score >= 9, run.score >= 9 ? 'Le meilleur rapporteur du vallon !' : 'Encore une partie, réclame-t-il !'); viser(run); } }
    const dx = s.bx - b.x, dz = s.bz - b.z; if (Math.hypot(dx, dz) > 0.02) s.bete.g.rotation.y = Math.atan2(dx, dz); else s.bete.g.rotation.y = Math.PI; b.set(s.bx, 0, s.bz); animer(s.bete, dt, run.time, Math.min(12, s.v ?? 0)); s.cible.scale.setScalar(1 + Math.sin(s.t * 4) * 0.05); s.look(X + 0.6, 4.2, Z + 6.2, X + Math.sin(s.vise) * 3, 0.9, Z - 7); run.status(`Points : ${run.score} sur 16`, `Lancer ${Math.min(8, s.n + 1)} sur 8`);
  }
  // ---------- L'école des tours ----------
  function dressage(run, dt) {
    const s = run.s, b = s.bete; b.g.position.set(C[0], 0, C[1] + 1); b.g.rotation.y = 0; s.ride.place(M.x + C[0] - 1.9, 0, M.z + C[1] + 2.6, 2.4, run.time); animer(b, dt, run.time, 0); s.pause -= dt; s.look(C[0] + 0.5 + Math.sin(s.t * 0.3) * 0.4, 1.9, C[1] + 6.6, C[0] - 0.4, 0.75, C[1] + 1);
    run.status(`Suites : ${run.score} sur 7`, s.phase === 'montre' ? 'Regardez…' : `Tour ${Math.min(s.seq.length, s.k + 1)} sur ${s.seq.length}`);
    if (s.phase !== 'montre' || s.pause > 0) return; if (s.k === 0 && s.neuf !== false) { s.seq.push(run.pick(WAYS)); if (!run.score && s.seq.length === 1) s.seq.push(run.pick(WAYS)); s.neuf = false; }
    if (s.k < s.seq.length) { const id = GESTES[s.seq[s.k++]]; faire(b, id); crier(sound, b.espece, 0.5); cue(run, { roulade: 'Roulade !', saut: 'Saut !', tour: 'Tour !', assis: 'Assis !' }[id]); s.pause = Math.max(0.95, 1.55 - run.score * 0.08); } else { s.phase = 'redire'; s.k = 0; cue(run, 'À vous de demander !'); }
  }
  function demander(run, way) {
    const s = run.s; if (s.phase !== 'redire') return; faire(s.bete, GESTES[way]); if (way !== s.seq[s.k]) { run.lives--; run.flash(); sound.boing(); cue(run, 'Il vous regarde, étonné. On recommence.'); s.phase = 'montre'; s.k = 0; s.pause = 1.6; if (run.lives <= 0) run.end(false, 'Il préfère inventer ses propres tours.'); return; }
    s.k++; sound.note(5 + s.k * 2, 0.16); if (s.k < s.seq.length) return; run.score++; s.bravo = 1; sound.star(); cue(run, 'Bravo, une friandise !'); s.phase = 'montre'; s.k = 0; s.neuf = true; s.pause = 1.7; if (run.score >= 7) run.end(true, 'Un vrai numéro de cirque !');
  }

  let apercu = null; const P = (n) => fiche(n), vue = survol(ctx, { around: (key) => { const t = TAILLES[fiche(qui).taille][1]; return { x: M.x + C[0], y: 0.3 + t * (key === 'coiffe' ? 0.66 : 0.42), z: M.z + C[1] + 1.6, far: key === 'taille' ? 5 : 1.5 + t * 1.25, high: 0.5 + t * 0.25, from: 0, span: 0.7 }; }, close: () => { apercu = null; } });
  Object.assign(set, attraction(ctx, {
    id: 'animal', name: 'Mon animal', at: [...AT, 2.4], label: 'Retrouver mon animal', verb: 'Retrouver',
    settings: [['espece', 'Animal', ESPECES], ['pelage', 'Pelage', PELAGES], ['coiffe', 'Sur la tête', COIFFES], ['habit', 'Habit', HABITS], ['taille', 'Taille', TAILLES, 2], ['ou', 'Où est-il ?', OU]],
    lire: (k, p) => P(p.n)[k], defis: ['agilite', 'disque', 'dressage'].map(defi),
    onSet: (k, v, chosen, p) => { P(p.n)[k] = chosen[k]; garderFiche(p.n); dessiner(p.n); faire(hote, k === 'espece' ? 'saut' : 'tour'); if (k === 'espece') crier(sound, v); if (k === 'ou') return v === 'maison' ? 'Il vous attend sur son coussin.' : 'Il vous accompagne désormais partout !'; },
    gestes: (p) => ({ up: { label: 'Demander un tour', run: () => { if (hote.g.visible) { faire(hote, ['saut', 'tour', 'roulade', 'assis'][Math.floor(Math.random() * 4)]); crier(sound, hote.espece); } else ctx.suiveurs?.()?.appeler(p.n); } }, down: { label: 'Le surprendre', run: () => { const f = P(p.n), any = (l) => Math.floor(Math.random() * l.length); Object.assign(f, { espece: any(ESPECES), pelage: any(PELAGES), coiffe: any(COIFFES), habit: any(HABITS), taille: any(TAILLES) }); garderFiche(p.n); dessiner(p.n); crier(sound, hote.espece); ctx.confetti.burst(at.set(M.x + C[0], 1.6, M.z + C[1] + 1.6), 40, 3, 0.4, '#ff9ac0'); ctx.say('Quel drôle de compagnon !'); } } }),
    apercu: { ...vue, open(p) { apercu = p; dessiner(p.n); vue.open(p); } },
  }));
  dessiner(1);
}
