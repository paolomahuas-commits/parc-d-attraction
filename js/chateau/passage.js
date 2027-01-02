// Le passage secret (proposition 10) : il change de cachette à chaque visite. Une énigme, des étincelles,
// puis une grotte où s'alignent les trésors déjà trouvés.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, board, bake } from '../park/kit.js';
import { cue } from '../hiver/commun.js';
import { C, addRooms, attraction, survol, clamp, wipe, repose, chrono } from './lieu.js';

const AT = [7.2, 20.4], ROOM = { x: 0, z: -860, r: 9 }, KEY = 'parc.tresors';
// Les cachettes : où l'on se tient, ce que l'on examine, et l'énigme qui y mène.
const LIEUX = [
  [-12.6, 24.9, 'Examiner les tonneaux', 'Là où dort le jus de pomme, le mur sonne creux.'], [-15.9, 10.1, 'Examiner le puits', 'Je suis rond et profond, et je vous rends votre voix.'],
  [27.2, 23, 'Fouiller le foin', 'Les chevaux me mangent, les aiguilles s’y perdent.'], [-9.4, -4.4, 'Examiner les roses', 'Nous piquons qui nous cueille, non loin du grand escalier.'],
  [4.8, 5.4, 'Toucher la fontaine', 'L’eau y danse toute la journée sans jamais se fatiguer.'], [28, -2.9, 'Examiner les barriques', 'Trois sœurs de bois gardent le mur de l’est.'],
  [-27.6, 15.8, 'Regarder derrière le trône', 'Le roi me tourne le dos sans le savoir.'], [9.7, 14.6, 'Examiner le massif', 'Parmi les fleurs, du côté où le bouffon jongle.'],
  [14.9, 24.9, 'Soulever le tonneau', 'Derrière les épices, on roule mais on ne parle pas.'], [-11.6, -12.6, 'Toucher la pierre usée', 'Au pied du donjon, une pierre a été trop caressée.'],
];
const BLAGUES = ['Rien ici, à part une araignée qui vous salue.', 'Vous trouvez une chaussette. Une seule.', 'Un courant d’air vous tire la langue.', 'Quelqu’un a gravé : « Presque ! »', 'Une souris referme sa porte, vexée.', 'Seulement de la poussière… et un vieux bonbon.'];
const TRESORS = ['La couronne de poche', 'Le dé toujours chanceux', 'La clé qui n’ouvre rien', 'Le canard en or', 'La plume du premier poème', 'Le rubis qui chatouille', 'La tasse du géant', 'Le sablier pressé', 'L’œuf de dragon fossile', 'La boussole étourdie', 'Le miroir poli', 'Le grelot du bouffon', 'L’étoile tombée', 'Le fromage éternel', 'Le petit château'];
const COMBIEN = [['3 trésors', 3], ['5 trésors', 5], ['7 trésors', 7], ['10 trésors', 10], ['15 trésors', 15]], TEMPS = [['1 minute', 60], ['1 minute 30', 90], ['2 minutes', 120], ['3 minutes', 180], ['5 minutes', 300]], FLAIR = [['Très fin', 1.7], ['Fin', 1.3], ['Normal', 1], ['Enrhumé', 0.75], ['Nez bouché', 0.5]];

export function passage(ctx) {
  const set = {}, gold = paint('#ffc531', { rough: 0.25, metal: 0.7 }), rock = ['#8a7cb8', '#9d8fce', '#776aa6'].map((c) => paint(c, { rough: 0.95 })), dark = paint('#2b2440');
  let found = [], here = -1, entry = null, visits = 0, hinted = 0, wait = 0, opened = false;
  try { found = JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { /* stockage refusé */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(found)); } catch { /* stockage refusé */ } };
  // Le pupitre et son parchemin, près de l'entrée.
  { const g = group(ctx.still, AT[0] + 1.2, 0, AT[1] + 0.9, 2.4 + Math.PI); put(g, cyl(0.13, 0.3, 1.1, 10), paint('#8a5a34'), [0, 0.55, 0]); put(g, box(1.1, 0.08, 0.8, 0.03), paint('#8a5a34'), [0, 1.16, 0], [0.5, 0, 0]); put(g, box(0.9, 0.03, 0.62, 0.01), paint('#fff0c8', { rough: 1 }), [0, 1.22, 0.01], [0.5, 0, 0]); for (const x of [-0.45, 0.45]) put(g, cyl(0.045, 0.045, 0.66, 9).rotateX(Math.PI / 2), paint('#e8cf98'), [x, 1.22, 0], [0.5, 0, 0]); put(g, cone(0.03, 0.34, 6), paint('#ffffff'), [0.5, 1.4, -0.2], [0, 0, -0.4]); ctx.solid(AT[0] + 1.2, AT[1] + 0.9, { r: 0.5 }); const sign = board('Passage secret ?', '#5a4f7a', 3, 0.66); sign.position.set(AT[0] + 1.8, 2.7, AT[1] + 1.5); sign.rotation.y = 2.4 + Math.PI; ctx.live.add(sign); put(ctx.still, cyl(0.05, 0.07, 2.4, 8), dark, [AT[0] + 1.85, 1.2, AT[1] + 1.55]); }

  // ---------- La grotte ----------
  const cave = group(ctx.root, C.x + ROOM.x, 0, C.z + ROOM.z), fixed = group(cave), shelf = group(cave);
  cave.visible = false;
  {
    put(fixed, cyl(17, 17, 0.3, 40), rock[2], [0, -0.16, 0]);
    for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 26 - ring * 3; i++) { const a = (i / (26 - ring * 3)) * 6.283 + ring * 0.13, r = 15.5 - ring * ring * 0.55, s = 2.5 + ctx.rand() * 0.9; put(fixed, new THREE.IcosahedronGeometry(s, 0), rock[i % 3], [Math.sin(a) * r, 0.5 + ring * 2.5, Math.cos(a) * r], [ctx.rand() * 3, ctx.rand() * 3, 0]); }
    for (let i = 0; i < 46; i++) put(fixed, new THREE.IcosahedronGeometry(2.6 + ctx.rand(), 0), rock[i % 3], [(ctx.rand() - 0.5) * 17, 13 + ctx.rand(), (ctx.rand() - 0.5) * 17], [ctx.rand() * 3, 0, ctx.rand() * 3]);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = ROOM.r - 0.3 + ctx.rand() * 4, c = ['#7fe8ff', '#ff9ae8', '#b8a0ff', '#9affc8'][i % 4]; for (let k = 0; k < 3; k++) put(fixed, new THREE.ConeGeometry(0.16 + ctx.rand() * 0.18, 0.8 + ctx.rand() * 1.7, 5), glow(c, 0.9, 1.9), [Math.sin(a + k * 0.05) * r, 0.35, Math.cos(a + k * 0.05) * r], [(ctx.rand() - 0.5) * 0.7, 0, (ctx.rand() - 0.5) * 0.7]); }
    for (let i = 0; i < 70; i++) { const a = ctx.rand() * 6.28, r = ctx.rand() * 1.9; put(fixed, cyl(0.13, 0.13, 0.035, 12), gold, [Math.sin(a) * r, 0.04 + (1.9 - r) * 0.3 * ctx.rand(), Math.cos(a) * r - 0.2], [(ctx.rand() - 0.5), 0, (ctx.rand() - 0.5)]); }
    put(fixed, box(1.7, 0.8, 1, 0.1), paint('#8a5a34'), [0, 0.75, -0.3]); put(fixed, cyl(0.5, 0.5, 1.7, 20, 1).rotateZ(Math.PI / 2), paint('#8a5a34'), [0, 1.55, -0.95], [-0.9, 0, 0]); for (const x of [-0.6, 0, 0.6]) put(fixed, box(0.14, 0.84, 1.05, 0.03), gold, [x, 0.75, -0.3]); for (let i = 0; i < 18; i++) put(fixed, ball(0.13, 9, 7), i % 3 ? gold : paint(['#e2475f', '#3f9bf8', '#2fbf6a'][i % 3], { rough: 0.1 }), [-0.65 + (i % 6) * 0.26, 1.18, -0.6 + Math.floor(i / 6) * 0.28]);
    for (let i = 0; i < TRESORS.length; i++) { const [x, z] = socle(i); put(fixed, cyl(0.42, 0.55, 1, 12), rock[1], [x, 0.5, z]); put(fixed, cyl(0.5, 0.5, 0.09, 16), gold, [x, 1.03, z]); }
    bake(fixed, { cast: false });
    const back = board('La cour', '#2fbf6a', 2.2, 0.6); back.position.set(0, 2.9, ROOM.r - 1.1); back.rotation.y = Math.PI; cave.add(back);
  }
  function socle(i) { const a = 0.5 + (i / (TRESORS.length - 1)) * (Math.PI * 2 - 1); return [Math.sin(a) * (ROOM.r - 2), Math.cos(a) * (ROOM.r - 2)]; }
  function tresor(i) {
    const g = new THREE.Group(), red = paint('#e2475f', { rough: 0.12 }), blue = paint('#3f9bf8', { rough: 0.15 }), white = paint('#fff7ef'), wood = paint('#8a5a34');
    [() => { put(g, cyl(0.2, 0.17, 0.12, 20), gold, [0, 0.1, 0]); for (let k = 0; k < 6; k++) put(g, cone(0.05, 0.18, 5), gold, [Math.sin(k * 1.047) * 0.18, 0.24, Math.cos(k * 1.047) * 0.18]); put(g, ball(0.05), red, [0, 0.12, 0.19]); },
      () => { put(g, box(0.34, 0.34, 0.34, 0.06), red, [0, 0.27, 0], [0.5, 0.6, 0.3]); for (const [x, y] of [[-0.07, 0.07], [0.07, -0.07], [0, 0]]) put(g, ball(0.035), white, [x + 0.07, 0.27 + y, 0.2]); },
      () => { put(g, new THREE.TorusGeometry(0.11, 0.035, 9, 24), gold, [0, 0.46, 0]); put(g, cyl(0.03, 0.03, 0.36, 9), gold, [0, 0.2, 0]); for (const y of [0.05, 0.13]) put(g, box(0.13, 0.045, 0.04, 0.01), gold, [0.07, y, 0]); },
      () => { put(g, ball(0.2, 18, 12), gold, [0, 0.17, 0], null, [0.85, 0.75, 1.15]); put(g, ball(0.13, 16, 11), gold, [0, 0.38, 0.13]); put(g, cone(0.055, 0.13, 8), paint('#ff8a2a'), [0, 0.37, 0.28], [Math.PI / 2, 0, 0], [1.3, 1, 0.6]); for (const s of [-1, 1]) put(g, ball(0.02), dark, [s * 0.065, 0.42, 0.235]); },
      () => { put(g, cyl(0.12, 0.15, 0.16, 14), dark, [0, 0.08, 0]); put(g, cone(0.07, 0.5, 8), white, [0.07, 0.38, 0], [0, 0, -0.25], [1, 1, 0.3]); },
      () => put(g, new THREE.OctahedronGeometry(0.25, 0), glow('#ff4a6a', 0.35, 0.8), [0, 0.3, 0], null, [0.85, 1.15, 0.85]),
      () => { put(g, cyl(0.24, 0.18, 0.36, 22), blue, [0, 0.19, 0]); put(g, new THREE.TorusGeometry(0.11, 0.03, 9, 22), blue, [0.27, 0.2, 0]); put(g, cyl(0.21, 0.21, 0.02, 20), paint('#6a3a1a'), [0, 0.37, 0]); },
      () => { for (const s of [-1, 1]) { put(g, cone(0.15, 0.24, 16), paint('#bfefff', { rough: 0.05 }), [0, 0.28 + s * 0.12, 0], [s > 0 ? Math.PI : 0, 0, 0]); put(g, cyl(0.19, 0.19, 0.045, 18), gold, [0, 0.28 + s * 0.26, 0]); } put(g, cone(0.1, 0.11, 12), paint('#ffd98a'), [0, 0.09, 0]); },
      () => { put(g, ball(0.2, 18, 14), paint('#8a8078', { rough: 0.9 }), [0, 0.27, 0], null, [1, 1.3, 1]); for (let k = 0; k < 6; k++) put(g, ball(0.045), paint('#5a524a'), [Math.sin(k * 2.4) * 0.17, 0.12 + k * 0.06, Math.cos(k * 2.4) * 0.17]); },
      () => { put(g, cyl(0.22, 0.22, 0.07, 26).rotateX(Math.PI / 2), gold, [0, 0.27, 0]); put(g, cyl(0.18, 0.18, 0.02, 24).rotateX(Math.PI / 2), white, [0, 0.27, 0.04]); put(g, cone(0.03, 0.15, 4), red, [0.04, 0.33, 0.06], [0, 0, -0.6]); put(g, cone(0.03, 0.15, 4), dark, [-0.04, 0.21, 0.06], [0, 0, 2.54]); },
      () => { put(g, new THREE.TorusGeometry(0.18, 0.035, 10, 28), gold, [0, 0.38, 0], null, [0.85, 1.1, 1]); put(g, cyl(0.17, 0.17, 0.02, 24).rotateX(Math.PI / 2), paint('#dff6ff', { rough: 0.04, metal: 0.6 }), [0, 0.38, 0], null, [0.85, 1.1, 1]); put(g, cyl(0.03, 0.04, 0.2, 8), gold, [0, 0.1, 0]); },
      () => { put(g, ball(0.18, 18, 12), gold, [0, 0.22, 0]); put(g, box(0.38, 0.03, 0.05, 0.01), dark, [0, 0.16, 0], null, [0.9, 1, 7]); put(g, new THREE.TorusGeometry(0.05, 0.02, 7, 16), gold, [0, 0.43, 0]); },
      () => { for (let k = 0; k < 5; k++) put(g, cone(0.09, 0.26, 4), glow('#ffe45e', 0.9, 1.9), [Math.sin(k * 1.257) * 0.13, 0.3 + Math.cos(k * 1.257) * 0.13, 0], [0, 0, -k * 1.257], [1, 1, 0.5]); },
      () => { put(g, cyl(0.25, 0.25, 0.2, 24, 1, false, 0.5, 5.2), paint('#ffd24a'), [0, 0.13, 0]); for (const [x, z] of [[0.1, 0.05], [-0.1, 0.08], [0.02, -0.12]]) put(g, ball(0.04), paint('#e8a92a'), [x, 0.225, z]); },
      () => { for (const x of [-0.15, 0.15]) { put(g, cyl(0.07, 0.08, 0.34, 12), white, [x, 0.17, 0]); put(g, cone(0.1, 0.17, 12), red, [x, 0.42, 0]); } put(g, box(0.24, 0.24, 0.13, 0.02), white, [0, 0.12, 0]); put(g, box(0.09, 0.14, 0.15, 0.02), wood, [0, 0.07, 0]); }][i]();
    g.scale.setScalar(1.25); return g;
  }
  const show = () => { wipe(shelf.children[0]); const g = group(shelf); for (let i = 0; i < TRESORS.length; i++) { const [x, z] = socle(i), has = found.includes(i), t = has ? tresor(i) : new THREE.Group(); if (!has) put(t, ball(0.16, 12, 9), paint('#3a3258', { rough: 1 }), [0, 0.2, 0]); t.position.set(x, 1.08, z); t.userData.spin = has; g.add(t); } applyStyle(g); };
  show();
  // ---------- Chercher et entrer ----------
  const at = new THREE.Vector3(), v = new THREE.Vector3(), gone = (w) => w.pos.z < C.z + ROOM.z + 40;
  const move = (guest, x, z, f) => { ctx.rideau(); const w = guest.walk; w.pos.set(C.x + x, 0, C.z + z); w.vel.set(0, 0, 0); w.facing = f; w.camYaw = f + Math.PI; guest.cut = true; };
  const spots = LIEUX.map(([x, z, label], i) => { const s = ctx.spot(x, z, label, 'Examiner', (guest) => fouille(guest, i), 1.05); s.mark.visible = false; return s; });
  function fouille(guest, i) {
    if (i !== here) { sound.pop(); ctx.toast(guest, BLAGUES[Math.floor(Math.random() * BLAGUES.length)]); return; }
    const s = spots[i]; sound.boom(); sound.tone(70, 1.4, { type: 'sine', gain: 0.25, to: 50 }); ctx.confetti.burst(at.set(s.x, 1.4, s.z), 70, 7, 0.6, '#b8a0ff');
    entry = [LIEUX[i][0], LIEUX[i][1]]; move(guest, ROOM.x, ROOM.z + 5.4, Math.PI);
    if (opened) { ctx.say('Revoilà votre cachette. Un nouveau trésor viendra à la prochaine visite.'); return; }
    opened = true;
    const left = TRESORS.map((_, k) => k).filter((k) => !found.includes(k)), k = left.length ? left[Math.floor(Math.random() * left.length)] : Math.floor(Math.random() * TRESORS.length);
    if (left.length) { found.push(k); keep(); show(); }
    const [x, z] = socle(k); setTimeout(() => { sound.star(); ctx.confetti.burst(at.set(C.x + ROOM.x + x, 1.8, C.z + ROOM.z + z), 90, 6, 0.6, '#ffd23f'); }, 700);
    if (ctx.park.fete?.jetons !== undefined) ctx.park.fete.jetons += 25;
    ctx.say(left.length ? `Trésor trouvé : ${TRESORS[k]} ! Votre collection : ${found.length} sur ${TRESORS.length}. Et 25 jetons.` : 'Votre collection est complète ! Voici 25 jetons.');
  }
  ctx.spot(ROOM.x, ROOM.z + ROOM.r - 2.2, 'Remonter dans la cour', 'Remonter', (guest) => { const [x, z] = entry ?? AT; move(guest, x, z, 0); }, 1.3);
  { const m = ctx.spots.at(-1).mark; cave.add(m); m.position.set(0, 0.16, ROOM.r - 2.2); }
  ctx.names.push([ROOM.x, ROOM.z, 14, 'La grotte aux trésors']);
  addRooms([[C.x + ROOM.x - 6.1, C.z + ROOM.z - 6.1, C.x + ROOM.x + 6.1, C.z + ROOM.z + ROOM.r - 1.6]], 'grotte');
  ctx.solid(ROOM.x, ROOM.z - 0.4, { r: 1.5 });
  const nouveau = () => { let n; do n = Math.floor(Math.random() * LIEUX.length); while (n === here); here = n; opened = false; hinted = 0; visits++; };
  nouveau();
  let empty = true;
  ctx.updaters.push((dt, time, guests) => {
    const inside = guests.some(gone); cave.visible = inside;
    for (const w of guests) { if (gone(w)) w.indoor ??= { dist: 4.6, pitch: 0.3, by: 'grotte' }; else if (w.indoor?.by === 'grotte') w.indoor = null; }
    if (inside) { for (const t of shelf.children[0].children) if (t.userData.spin) t.rotation.y = time * 0.8 + t.position.x; if (Math.random() < dt * 12) ctx.sparks.emit(at.set(C.x + ROOM.x + (Math.random() - 0.5) * 11, 0.3, C.z + ROOM.z + (Math.random() - 0.5) * 11), v.set(0, 1, 0), ['#7fe8ff', '#ff9ae8', '#fff2a8'][Math.floor(Math.random() * 3)], 1.6, 0.8); }
    if (empty && guests.length) { empty = false; nouveau(); }
    // Près de la bonne cachette, des étincelles trahissent le mécanisme ; l'énigme lue, elles portent plus loin.
    if ((wait -= dt) > 0) return; wait = 0.16;
    const s = spots[here]; if (guests.some((w) => Math.hypot(w.pos.x - s.x, w.pos.z - s.z) < (hinted ? 13 : 6))) ctx.sparks.emit(at.set(s.x + (Math.random() - 0.5) * 1.8, 0.3 + Math.random() * 1.6, s.z + (Math.random() - 0.5) * 1.8), v.set(0, 0.7, 0), Math.random() < 0.5 ? '#b8a0ff' : '#fff2a8', 0.9, 1);
  });
  // À chaque retour au château, la cachette change.
  ctx.passageNeuf = () => { empty = true; };

  // ---------- Le jeu : chaud ou froid ----------
  const libre = (x, z) => Math.abs(x) < 29 && z > -7 && z < 26 && !ctx.solids.some((o) => { const dx = Math.abs(C.x + x - o.x), dz = Math.abs(C.z + z - o.z); return o.hw ? dx < o.hw + 1 && dz < o.hd + 1 : Math.hypot(dx, dz) < o.r + 1; });
  const chaud = { id: 'passage-chaud', name: 'Chaud ou froid', kind: 'monde', verb: 'Creuser', free: true, rule: 'Un trésor invisible se cache dans la cour : suivez la chaleur, puis creusez dessus', buttons: [{ key: 'a', label: 'Creuser' }], result: (run) => `Trésors : ${run.score}`,
    start(run) { run.s = { g: group(ctx.live), t: 0, out: [], dig: 0 }; cache(run); },
    action(run) { const s = run.s; if (s.dig > 0) return; s.dig = 0.5; const d = Math.hypot(run.p.walk.pos.x - C.x - s.x, run.p.walk.pos.z - C.z - s.z); for (let i = 0; i < 12; i++) ctx.spray.emit(at.copy(run.p.walk.pos).setY(0.2), v.set((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4), '#c9b48a', 0.7); if (d > 1.9) { sound.pop(); cue(run, d < 5 ? 'Vous brûlez ! Encore un peu…' : 'Rien ici. Suivez la chaleur.'); return; }
      const t = tresor(Math.floor(run.random() * TRESORS.length)); applyStyle(t); t.position.set(s.x, 0.2, s.z); s.g.add(t); s.out.push({ t, k: 0 }); run.score++; sound.star(); ctx.confetti.burst(at.set(C.x + s.x, 1, C.z + s.z), 50, 6, 0.5, '#ffd23f'); if (run.score >= set.opt('combien')) return void run.end(true, 'Quel flair !'); cache(run); cue(run, 'Trouvé ! Au suivant.'); },
    update(run, dt) { const s = run.s; s.t += dt; s.dig -= dt; for (const o of s.out) { o.k += dt; o.t.position.y = 0.2 + Math.min(1.6, o.k * 2.4); o.t.rotation.y += dt * 4; o.t.visible = o.k < 2.2; }
      const d = Math.hypot(run.p.walk.pos.x - C.x - s.x, run.p.walk.pos.z - C.z - s.z), h = clamp(1 - d / (26 * set.opt('flair')), 0, 1); s.beep = (s.beep ?? 0) - dt; if (s.beep <= 0) { s.beep = 1.15 - h; sound.tone(300 + h * 700, 0.07, { type: 'sine', gain: 0.06 + h * 0.07 }); }
      if (h > 0.55 && Math.random() < dt * 30 * h) ctx.sparks.emit(at.copy(run.p.walk.pos).setY(1.9), v.set((Math.random() - 0.5) * 2, 1.5, (Math.random() - 0.5) * 2), h > 0.85 ? '#ff4a2a' : '#ffb52e', 0.5, 1);
      run.status(`Trésors : ${run.score} sur ${set.opt('combien')}`, `${d < 2 ? 'Brûlant !' : h > 0.78 ? 'Très chaud' : h > 0.55 ? 'Chaud' : h > 0.3 ? 'Tiède' : h > 0.1 ? 'Froid' : 'Glacial'} · ${chrono(Math.max(0, set.opt('temps') - s.t))}`); if (s.t >= set.opt('temps')) run.end(run.score >= set.opt('combien') / 2, 'Le temps est écoulé.'); },
    stop(run) { wipe(run.s?.g); if (run.s) repose(run.p, AT[0], AT[1], 0.9); } };
  function cache(run) { const s = run.s; let x, z, n = 0; do { x = run.rand(-28, 28); z = run.rand(-6, 25); } while (n++ < 300 && (!libre(x, z) || Math.hypot(x - (run.p.walk.pos.x - C.x), z - (run.p.walk.pos.z - C.z)) < 10)); [s.x, s.z] = [x, z]; }
  Object.assign(set, attraction(ctx, {
    id: 'passage', name: 'Le passage secret', at: [AT[0], AT[1], 1.8], label: 'Lire le parchemin', verb: 'Chercher',
    settings: [['combien', 'Trésors cachés', COMBIEN], ['temps', 'Temps', TEMPS, 2], ['flair', 'Votre flair', FLAIR, 2]], defis: [chaud],
    gestes: () => ({ up: { label: 'Lire l’énigme', run: () => { hinted = 1; sound.note(7, 0.14); ctx.say(LIEUX[here][3]); } }, down: { label: 'Votre collection', run: () => ctx.say(found.length ? `Trésors trouvés : ${found.length} sur ${TRESORS.length}. Le dernier : ${TRESORS[found.at(-1)]}.` : 'Aucun trésor pour l’instant. Lisez l’énigme et cherchez !') } }),
    apercu: survol(ctx, { around: () => ({ x: C.x + AT[0] + 1.2, y: 1.3, z: C.z + AT[1] + 0.9, far: 4.4, high: 1.9, from: 2.4 + Math.PI, span: 0.5 }) }),
  }));
  ctx.passage = { set, spots, get here() { return here; }, get found() { return found; }, get visits() { return visits; }, LIEUX };
  return set;
}
