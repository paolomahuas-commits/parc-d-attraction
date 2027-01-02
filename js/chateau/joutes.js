// Les joutes à cheval (proposition 1) : on éperonne, on vise avec la lance, et l'on fait voler l'adversaire.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, bake, board, cloth, sheet } from '../park/kit.js';
import { mount, cue } from '../hiver/commun.js';
import { C, COULEURS, attraction, survol, clamp, lerp, wipe, repose, oeil, pave, bloc, pierre } from './lieu.js';

export const LICE = [95, 60]; // la lice, dans le pré de l'est
const AT = [-9, 15.5], HALF = 40, LANE = 1.15, WEST = -Math.PI / 2;
const ROBES = [['Blanche', ['#f4efe6', '#d9d2c6']], ['Alezane', ['#a8582c', '#6b3216']], ['Noire', ['#38323f', '#17141c']], ['Dorée', ['#e3b04a', '#fff3d6']], ['Grise', ['#9aa0ac', '#5d6270']], ['Licorne rose', ['#ffc4de', '#8fd8ff']], ['Zèbre', ['#f6f3ec', '#2b2440']], ['Menthe', ['#a8e6cf', '#3f9a8a']]];
const LANCES = [['Lance de bois', 'bois'], ['Sucre d’orge', 'sucre'], ['Crayon géant', 'crayon'], ['Plumeau', 'plume'], ['Brochette de bonbons', 'bonbon'], ['Trompette', 'trompette']];
const MANCHES = [['3 passes', 3], ['5 passes', 5], ['7 passes', 7], ['9 passes', 9], ['12 passes', 12]];
const MAINS = [['Main très sûre', 0.35], ['Main sûre', 0.65], ['Normale', 1], ['Tremblante', 1.45], ['Comme un flan', 2]];
// Nom, couleur, adresse (0 à 1), particularité.
const RIVAUX = [['Surprise', null], ['Messire Bouboule', ['#ffb52e', 0.3, 'rond']], ['La dame au plumet', ['#ff6aa8', 0.5, 'plumet']], ['Le chevalier à l’envers', ['#2fa85f', 0.45, 'envers']], ['Le comte Moustache', ['#3f7fd8', 0.65, 'moustache']], ['Le champion du roi', ['#d8364a', 0.82, 'couronne']], ['Le chevalier noir', ['#3a3550', 0.94, 'cornes']]];
const ZONES = [[0, 0.68, 0.2, 5, 'En plein heaume !'], [0, 0, 0.13, 4, 'Au cœur du bouclier !'], [0, 0, 0.3, 3, 'Beau coup sur le bouclier !'], [0, 0, 0.5, 2, 'Sur le bord du bouclier !'], [0, 0.1, 0.85, 1, 'Un simple frôlement.']];

// ---------- Le cheval et son chevalier ----------
function cheval([coat, mane], drap, ecu) {
  const g = new THREE.Group(), c = paint(coat, { rough: 0.7 }), m = paint(mane, { rough: 0.9 }), d = paint(drap, { rough: 0.9, side: THREE.DoubleSide }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), dark = paint('#2b2440'), body = group(g, 0, 1.15, 0);
  put(body, ball(0.52, 22, 16), c, [0, 0, 0], null, [0.78, 0.82, 1.55]);
  // Le caparaçon : deux pans qui flottent, ourlés d'or.
  for (const s of [-1, 1]) { put(body, box(0.05, 0.85, 1.5, 0.02), d, [s * 0.44, -0.12, -0.02], [0, 0, s * 0.1]); put(body, box(0.06, 0.07, 1.52, 0.02), gold, [s * 0.485, -0.53, -0.02], [0, 0, s * 0.1]); const q = put(body, new THREE.PlaneGeometry(0.62, 0.62), ecu, [s * 0.49, -0.1, -0.35], [0, s * Math.PI / 2, 0]); q.rotation.order = 'YXZ'; }
  put(body, box(0.84, 0.06, 1.3, 0.03), d, [0, 0.4, 0]); put(body, box(0.5, 0.16, 0.6, 0.07), paint('#7a4a2a'), [0, 0.47, 0]); put(body, box(0.5, 0.3, 0.1, 0.05), paint('#7a4a2a'), [0, 0.6, -0.3]);
  const neck = group(body, 0, 0.2, 0.62); neck.rotation.x = 0.62;
  put(neck, cyl(0.19, 0.32, 0.95, 16), c, [0, 0.42, 0]); put(neck, cyl(0.25, 0.37, 0.5, 16), d, [0, 0.24, 0]);
  const head = group(neck, 0, 0.9, 0.02); head.rotation.x = 0.55;
  put(head, ball(0.22, 16, 12), c, [0, 0.02, 0.04], null, [0.85, 0.95, 1.1]); put(head, box(0.24, 0.26, 0.5, 0.1), c, [0, -0.05, 0.32]); put(head, box(0.26, 0.2, 0.14, 0.06), paint('#5a4a52'), [0, -0.08, 0.56]);
  for (const s of [-1, 1]) { put(head, cone(0.07, 0.22, 8), c, [s * 0.11, 0.25, -0.04]); put(head, ball(0.045), dark, [s * 0.175, 0.07, 0.2]); put(head, ball(0.02), dark, [s * 0.07, -0.04, 0.635]); }
  put(head, box(0.28, 0.05, 0.05, 0.02), gold, [0, 0.03, 0.4]); put(head, cone(0.05, 0.35, 8), gold, [0, 0.32, 0.12], [0.5, 0, 0]);
  for (let i = 0; i < 7; i++) put(neck, ball(0.13, 9, 7), m, [0, 0.12 + i * 0.13, -0.24 + i * 0.012], null, [0.5, 1, 0.9]);
  const tail = group(body, 0, 0.15, -0.76); for (let i = 0; i < 5; i++) put(tail, ball(0.14 - i * 0.012, 9, 7), m, [0, -i * 0.17, -0.06 - i * 0.05], null, [0.8, 1.2, 0.8]);
  const legs = [[-0.24, 0.55], [0.24, 0.55], [-0.24, -0.55], [0.24, -0.55]].map(([x, z]) => { const l = group(body, x, -0.25, z); put(l, cyl(0.13, 0.1, 0.5, 12), c, [0, -0.2, 0]); const k = group(l, 0, -0.44, 0); put(k, cyl(0.085, 0.075, 0.42, 10), c, [0, -0.18, 0]); put(k, cyl(0.1, 0.12, 0.13, 12), dark, [0, -0.42, 0]); return { l, k }; });
  // « v » de 0 à 1 : du pas au grand galop.
  const run = (phase, v) => { legs.forEach(({ l, k }, i) => { const a = phase + (i < 2 ? 0 : 2.4) + (i % 2) * 0.5; l.rotation.x = Math.sin(a) * (0.25 + 0.65 * v) * Math.min(1, v * 6); k.rotation.x = Math.max(0, Math.cos(a)) * 1.3 * Math.min(1, v * 6); }); body.position.y = 1.15 + Math.abs(Math.sin(phase)) * 0.14 * v; body.rotation.x = Math.sin(phase + 0.6) * 0.07 * v; neck.rotation.x = 0.62 + Math.sin(phase) * 0.1 * v; tail.rotation.x = 0.3 + v * 0.9 + Math.sin(phase * 0.7) * 0.15; };
  return { g, body, run };
}
function lance(kind, color) {
  const g = new THREE.Group(), L = 4, p = paint(color, { rough: 0.5 }), w = paint('#fff7ef', { rough: 0.5 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), bits = [];
  const part = (geo, mt, z, sc) => { const q = put(g, geo.rotateX(Math.PI / 2), mt, [0, 0, z], null, sc); if (z > L * 0.55) bits.push(q); return q; };
  if (kind === 'bonbon') { part(cyl(0.03, 0.03, L, 8), paint('#c99a5a'), L / 2); for (let i = 0; i < 9; i++) part(ball(0.13, 12, 9), paint(['#ff5d8f', '#ffc531', '#2fbf6a', '#3f9bf8', '#9a6bff'][i % 5], { rough: 0.25 }), 0.9 + i * 0.36); } else if (kind === 'trompette') { part(cyl(0.05, 0.05, L - 0.6, 12), gold, L / 2 - 0.2); part(cyl(0.34, 0.06, 0.7, 20), paint('#ffc531', { rough: 0.3, metal: 0.6, side: THREE.DoubleSide }), L - 0.35); } else {
    for (let i = 0; i < 12; i++) part(cyl(0.05 + (11 - i) * 0.004, 0.055 + (11 - i) * 0.004, L / 12 + 0.005, 12), kind === 'crayon' ? paint('#ffc531') : i % 2 ? w : kind === 'sucre' ? paint('#ff4d6d', { rough: 0.3 }) : p, (i + 0.5) * (L / 12));
    if (kind === 'crayon') { part(cone(0.06, 0.26, 12), paint('#f2c9a0'), L + 0.1); part(cone(0.025, 0.1, 8), paint(color), L + 0.2); part(cyl(0.11, 0.11, 0.2, 12), paint('#ff8fb0'), 0); } else if (kind === 'plume') for (let i = 0; i < 14; i++) { const q = part(ball(0.15, 8, 6), i % 2 ? p : w, L - 0.1 + (i % 3) * 0.13); q.position.x = Math.cos(i) * 0.13; q.position.y = Math.sin(i) * 0.13; } else part(ball(0.11, 14, 10), gold, L + 0.05);
  }
  part(cone(0.24, 0.3, 18), gold, 0.62).rotation.x = Math.PI;
  g.userData = { bits, L };
  return g;
}
// Le heaume, sur la tête : fente sombre, cimier de la couleur du cavalier, et un détail propre à chacun.
function heaume(neck, color, extra) {
  const g = group(neck, 0, 0.21, 0), steel = paint('#c4cbd8', { rough: 0.25, metal: 0.8 }), p = paint(color, { rough: 0.8 }), dark = paint('#1d1830');
  put(g, cyl(0.19, 0.2, 0.3, 22), steel, [0, 0, 0]); put(g, new THREE.SphereGeometry(0.19, 20, 10, 0, 6.29, 0, 1.57), steel, [0, 0.15, 0], null, [1, 0.6, 1]); put(g, box(0.26, 0.035, 0.05), dark, [0, 0.04, 0.185]); for (const s of [-1, 0, 1]) put(g, ball(0.014), dark, [s * 0.05, -0.06, 0.196]);
  if (extra === 'couronne') for (let i = 0; i < 7; i++) put(g, cone(0.035, 0.16, 5), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [Math.sin(i * 0.9) * 0.17, 0.24, Math.cos(i * 0.9) * 0.17]);
  else if (extra === 'cornes') for (const s of [-1, 1]) put(g, cone(0.05, 0.36, 9), paint('#f2e6cf'), [s * 0.22, 0.24, 0], [0, 0, -s * 0.5]);
  else if (extra === 'moustache') for (const s of [-1, 1]) put(g, cone(0.05, 0.32, 9), paint('#6a3d22'), [s * 0.15, -0.04, 0.2], [0, 0, -s * 1.9]);
  if (extra !== 'couronne' && extra !== 'cornes') for (let i = 0; i < (extra === 'plumet' ? 9 : 5); i++) put(g, ball(0.075, 9, 7), p, [0, 0.3 + Math.sin(i * 0.45) * 0.13, 0.05 - i * 0.07], null, [0.55, 1.2, 1]);
  for (const o of g.children) o.castShadow = false;
  return g;
}

export function joutes(ctx) {
  const [lx, lz] = LICE, set = {}, here = group(ctx.live, lx, 0, lz), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), wood = paint('#8a5a34', { rough: 0.9 }), crowd = [];
  // ---------- La lice : sable, barrière, tribunes, tentes ----------
  {
    const s = group(here), sand = paint('#e3c68a', { rough: 1 });
    put(s, box(HALF * 2 + 22, 1, 15, 0.1), sand, [0, -0.44, 0]);
    for (const k of [-1, 1]) { for (let i = 0; i <= 22; i++) { put(s, cyl(0.08, 0.1, 1.1, 8), paint(i % 2 ? '#e2475f' : '#fff7ef'), [-44 + i * 4, 0.55, k * 7]); } put(s, box(90, 0.1, 0.1, 0.02), gold, [0, 1, k * 7]); }
    for (let i = -18; i <= 18; i++) { put(s, box(2, 0.95, 0.12, 0.03), paint(i % 2 ? '#3f7fd8' : '#ffffff'), [i * 2, 0.55, 0]); } put(s, box(74, 0.1, 0.2, 0.03), gold, [0, 1.06, 0]);
    // Les tribunes au nord, sous une toile rayée ; les spectateurs y sautillent.
    put(s, box(44, 1, 2, 0.05), wood, [0, 0.5, -9.5]); put(s, box(44, 1.9, 2, 0.05), wood, [0, 0.95, -11.5]); put(s, box(44, 2.8, 2, 0.05), wood, [0, 1.4, -13.5]);
    for (let i = 0; i <= 8; i++) { put(s, cyl(0.1, 0.12, 7, 8), paint('#a8354a'), [-22 + i * 5.5, 3.5, -14.6]); put(s, cyl(0.08, 0.1, 5.4, 8), paint('#a8354a'), [-22 + i * 5.5, 2.7, -8.3]); }
    put(s, sheet(45, 7.4), cloth('#a8354a', '#fff3d6', 24), [0, 6.2, -11.5], [-Math.PI / 2 + 0.22, 0, 0]);
    for (const [x, c] of [[-36, '#3f7fd8'], [36, '#2fa85f']]) { put(s, cyl(3, 3.2, 2.6, 22), cloth(c, '#fff3d6', 16), [x, 1.3, -12]); put(s, cone(3.8, 2.8, 22), paint(c), [x, 4, -12]); put(s, ball(0.24), gold, [x, 5.5, -12]); }
    for (let n = 0; n < 3; n++) { const g = group(here); crowd.push(g); for (let i = 0; i < 42; i++) { if (i % 3 !== n) continue; const row = i % 3, q = (i * 7) % 42, x = -20 + Math.floor(q / 3) * 2.9 + (i % 2) * 0.8, y = [1, 1.9, 2.8][(row + Math.floor(i / 3)) % 3], z = [-9.5, -11.5, -13.5][(row + Math.floor(i / 3)) % 3], tone = COULEURS[i % 8][1]; put(g, cyl(0.2, 0.34, 0.9, 12), paint(tone), [x, y + 0.45, z]); put(g, ball(0.25, 14, 10), paint(['#f2c9a0', '#c98d5e', '#8a5a3c', '#ffdfc4'][i % 4]), [x, y + 1.12, z]); put(g, ball(0.26, 12, 8), paint(['#4a2e1e', '#e3b04a', '#a8582c', '#2b2440'][(i * 3) % 4]), [x, y + 1.19, z - 0.05]); for (const k of [-1, 1]) put(g, cyl(0.06, 0.07, 0.55, 7), paint(tone), [x + k * 0.33, y + 0.95, z], [0, 0, -k * 2.6]); } bake(g, { cast: false }); }
    bake(s);
    const sign = board('La lice royale', '#a8354a', 7, 1.2); sign.position.set(0, 6.9, -8); here.add(sign);
  }
  // Un petit décor près du rond doré : deux chevaux de bois et un râtelier de lances.
  {
    const g = group(ctx.still, AT[0] - 2.6, 0, AT[1] + 0.4, 0.9);
    put(g, box(1.8, 0.12, 0.5, 0.04), wood, [0, 1.3, 0]); for (const k of [-0.8, 0.8]) put(g, box(0.1, 1.3, 0.4, 0.03), wood, [k, 0.65, 0]);
    for (let i = 0; i < 4; i++) { put(g, cyl(0.04, 0.05, 3.2, 8), paint(['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a'][i]), [-0.6 + i * 0.4, 1.6, 0.06], [-0.06, 0, 0]); put(g, ball(0.08), gold, [-0.6 + i * 0.4, 3.2, -0.04]); }
    ctx.solid(AT[0] - 2.6, AT[1] + 0.4, { r: 0.95 });
  }

  const robeOf = (n = 0) => ROBES[(set.chosen.robe + n) % ROBES.length][1];
  // Une monture prête : « place(d) » l'avance de d mètres dans son couloir.
  function monture(parent, { robe, drap, kind, dir }) {
    const h = cheval(robe, drap, ctx.blason.pair), seat = group(h.body, 0, 0.3, -0.04), arm = group(h.body, -0.36, 0.98, 0.25), l = lance(kind, drap);
    arm.add(l); l.position.z = -0.7;
    const shield = put(group(h.body, 0.34, 0.86, 0.34, 0.35), new THREE.PlaneGeometry(0.62, 0.72), ctx.blason.pair, [0, 0, 0]);
    parent?.add(h.g);
    return { ...h, seat, arm, l, shield, dir, x: 0, phase: Math.random() * 6, fall: 0, hit: 0, heading: dir > 0 ? Math.PI / 2 : WEST };
  }
  // La lance se baisse : « low » de 0 (droite vers le ciel) à 1 (pointée vers l'adversaire).
  const point = (m, low, ax, ay) => { m.arm.rotation.set(lerp(-1.25, 0.05 - ay * 0.16, low), lerp(0, -0.42 + ax * 0.16, low), 0); m.shield.parent.position.y = 0.86 + (m.guard ?? 0) * 0.26; m.shield.parent.position.z = 0.34 + (m.guard ?? 0) * 0.12; };

  const J = { tournoi: ['Le tournoi du roi', 'Éperonnez, visez l’adversaire et touchez plus fort que lui'], anneaux: ['La course aux bagues', 'Enfilez les bagues suspendues au bout de votre lance'], champion: ['Le défi des six chevaliers', 'Battez les chevaliers un par un : une défaite et c’est fini'] };
  const defi = (mode) => ({
    id: `joute-${mode}`, name: J[mode][0], kind: 'monde', verb: 'Éperonner', freeze: true, rule: J[mode][1],
    buttons: [{ key: 'a', label: 'Éperonner' }, { key: 'x', label: mode === 'anneaux' ? 'Ralentir (maintenir)' : 'Lever le bouclier (maintenir)' }],
    arrows: { left: 'Viser à gauche', right: 'Viser à droite', up: 'Viser plus haut', down: 'Viser plus bas' },
    result: (run) => (mode === 'anneaux' ? `Bagues : ${run.score}` : mode === 'champion' ? `Chevaliers battus : ${run.score}` : `Points : ${run.score}${run.s ? ` contre ${run.s.theirs}` : ''}`),
    start(run) {
      run.p.guest.cut = true;
      ctx.rideau();
      const seat = run.match ? run.p.n - 1 : 0, dir = seat ? 1 : -1, things = group(here), drap = COULEURS[(set.chosen.drap + seat * 3) % 8][1];
      const me = monture(null, { robe: robeOf(seat * 2), drap, kind: set.opt('lance'), dir });
      const ride = mount(ctx, run, me.g, { pose: 'straddle', seat: [0, 0, 0] });
      me.seat.add(ride.rider.group); ride.rider.group.position.set(0, 0, 0);
      heaume(ride.rider.body.neck, drap, null);
      const sight = document.createElement('canvas'); sight.width = 200; sight.height = 240; sight.className = 'visee'; run.stage.append(sight);
      run.s = { me, ride, things, eye: oeil(run.p, 58, 9), sight, foe: null, phase: 'pret', t: 0, pass: 0, theirs: 0, ax: 0, ay: 0, v: 0, seed: run.rand(0, 9), passes: mode === 'anneaux' ? 2 : mode === 'champion' ? 3 : set.opt('manches'), bits: [], rings: [], round: 0, duel: Boolean(run.match) && mode === 'tournoi', say: 0 };
      if (run.match && mode === 'tournoi') (run.shared.riders ??= []).push(run);
      if (!run.s.duel && mode !== 'anneaux') adversaire(run, mode);
      if (mode === 'anneaux') bagues(run);
      applyStyle(things); applyStyle(me.g);
      ready(run);
    },
    dir(run, way) { const s = run.s; if (way === 'left') s.ax -= 0.12; if (way === 'right') s.ax += 0.12; if (way === 'up') s.ay += 0.12; if (way === 'down') s.ay -= 0.12; },
    action(run) { const s = run.s; if (s.phase === 'galop') { if (s.cool > 0) return; s.cool = 0.32; s.v = Math.min(1, s.v + 0.17); s.kick = 1; sound.clack(); } else if (s.phase === 'pret' && s.t > 0.5) s.go = true; },
    button(run, key) { if (key === 'x') run.s.tap = 0.45; },
    update(run, dt) { tick(run, dt, mode); },
    stop(run) { const s = run.s; if (!s) return; s.ride.release(); s.eye.rendre(); wipe(s.things); wipe(s.me.g); repose(run.p, AT[0], AT[1] + 0.4, 0); },
  });
  function adversaire(run, mode) {
    const s = run.s, pick = mode === 'champion' ? s.round + 1 : set.chosen.rival || 1 + Math.floor(run.random() * 6), [name, [color, skill, extra]] = RIVAUX[pick];
    if (s.foe) wipe(s.foe.m.g);
    const m = monture(s.things, { robe: ROBES[(pick * 3 + set.chosen.robe) % 8][1], drap: color, kind: LANCES[pick % 6][1], dir: -s.me.dir }), rider = new Passenger();
    rider.sitOn(m.seat, { shirt: color, pants: '#5d6270', trim: '#fff0cf', build: extra === 'rond' ? 'ronde' : 'normale' }, 'straddle');
    heaume(rider.body.neck, color, extra);
    if (extra === 'envers') rider.group.rotation.y = Math.PI;
    if (extra === 'rond') put(rider.body.spine ?? rider.group, ball(0.3, 16, 12), paint(color), [0, 0.18, 0.06], null, [1.05, 0.95, 0.95]);
    s.foe = { m, rider, name, skill };
    applyStyle(m.g);
  }
  function bagues(run) {
    const s = run.s; for (const r of s.rings) wipe(r.g); s.rings = [];
    for (let i = 0; i < 8; i++) {
      const x = s.me.dir * (-26 + i * 7.4), ax = run.rand(-0.8, 0.8), ay = run.rand(-0.75, 0.8), g = group(s.things, x, 2.18 + ay * 0.62, s.me.dir * -LANE * 0.05 + lateral(s.me, ax)), tone = COULEURS[i % 8][1], r = ring(0.27, 0.05, 26); r.rotateZ(Math.PI / 2);
      const o = put(g, r, glow(tone, 0.8, 2)); put(g, cyl(0.015, 0.015, 3 - ay * 0.62, 5), paint('#fff7ef'), [0, 1.75 - ay * 0.31, 0]); put(g, box(0.1, 0.1, 9, 0.03), paint(i % 2 ? '#e2475f' : '#ffffff'), [0, 3.3 - ay * 0.62, -g.position.z]); for (const k of [-1, 1]) put(g, cyl(0.08, 0.1, 5.5, 8), paint(i % 2 ? '#e2475f' : '#ffffff'), [0, 0.55 - ay * 0.62, k * 4.4 - g.position.z]);
      s.rings.push({ g, o, x, ax, ay });
    }
    applyStyle(s.things);
  }
  // Décalage latéral visé, vers l'autre couloir (à droite du cavalier).
  const lateral = (m, ax) => (m.dir < 0 ? 1 : -1) * (LANE - 1.35 - ax * 0.55);
  function ready(run) {
    const s = run.s, mode = run.def.id.slice(6);
    s.phase = 'pret'; s.t = 0; s.v = 0; s.go = false; s.ax = run.rand(-0.5, 0.5); s.ay = run.rand(-0.4, 0.6); s.result = null; s.cool = 0; s.low = 0;
    s.me.x = -HALF; s.me.fall = 0; s.me.hit = 0; s.ride.rider.group.visible = true; s.me.l.visible = true; for (const b of s.me.l.userData.bits) b.visible = true;
    if (s.foe) { const f = s.foe; f.m.x = -HALF; f.m.fall = 0; f.m.hit = 0; f.v = 0; f.ax = run.rand(-1, 1); f.ay = run.rand(-0.6, 0.9); for (const b of f.m.l.userData.bits) b.visible = true; f.m.guard = 0; f.brave = run.random(); }
    s.eye.view.cut = true;
    cue(run, mode === 'anneaux' ? 'Visez avec le stick, puis A pour partir.' : s.duel ? 'Visez l’autre joueur. A pour éperonner !' : `${s.foe.name} vous attend. A pour partir !`);
  }
  const at = new THREE.Vector3(), v3 = new THREE.Vector3();
  function tick(run, dt, mode) {
    const s = run.s, me = s.me, st = s.ride.steer(), slow = s.phase === 'choc' && s.t < 0.5 ? 0.25 : 1, d = dt * slow, { view } = s.eye;
    s.t += d; s.cool -= dt; s.tap = (s.tap ?? 0) - dt; s.kick = Math.max(0, (s.kick ?? 0) - dt * 3);
    const guard = s.tap > 0 || run.p.holds?.('x'), other = s.duel ? run.shared.riders.find((r) => r !== run && !r.over)?.s : null, foe = s.foe;
    // La lance tremble avec la vitesse ; on corrige au stick.
    const wild = set.opt('main') * (0.25 + 0.75 * s.v), T = run.time + s.seed;
    s.ax = clamp(s.ax + ((st.x ?? 0) * 1.7 + Math.sin(T * 1.9) * 0.55 * wild) * dt, -1.2, 1.2);
    s.ay = clamp(s.ay + (-(st.y ?? 0) * 1.7 + Math.sin(T * 2.6 + 1) * 0.5 * wild) * dt, -1.1, 1.3);
    const jx = s.ax + Math.sin(T * 7.3) * 0.05 * wild, jy = s.ay + Math.cos(T * 8.1) * 0.06 * wild;
    me.guard = (me.guard ?? 0) + ((guard && mode !== 'anneaux' ? 1 : 0) - (me.guard ?? 0)) * Math.min(1, dt * 9);
    if (s.phase === 'pret') {
      // À deux, on part ensemble ; seul, quand on est prêt.
      if (s.duel) { run.shared.ready ??= new Set(); if (s.go || s.t > 6) run.shared.ready.add(run); if (!other || (run.shared.ready.has(run) && run.shared.riders.every((r) => r.over || r.s.phase === 'galop' || run.shared.ready.has(r)))) start(run); } else if (s.go || s.t > 9) start(run);
    } else if (s.phase === 'galop') {
      const top = mode === 'anneaux' ? 11 : 15;
      s.v = clamp(s.v + dt * 0.11 - (guard ? dt * (mode === 'anneaux' ? 0.5 : 0.28) : 0), 0.2, 1);
      me.x += s.v * top * d; s.low = clamp(s.low + d * 0.9, 0, 1);
      me.phase += d * (6 + s.v * 9);
      if (me.phase % Math.PI < d * (6 + s.v * 9)) { sound.at(C.x + lx + me.dir * me.x, C.z + lz, () => sound.tone(95, 0.06, { type: 'triangle', gain: 0.13, to: 60 })); for (let i = 0; i < 2; i++) ctx.spray.emit(at.set(C.x + lx + me.dir * me.x, 0.2, C.z + lz - me.dir * LANE), v3.set(-me.dir * 2 * Math.random(), 1.4, Math.random() - 0.5), '#e3c68a', 0.6); }
      if (foe) { foe.v = clamp(foe.v + dt * 0.2, 0.2, 0.55 + foe.skill * 0.4); foe.m.x += foe.v * 15 * d; foe.m.phase += d * (6 + foe.v * 9); foe.m.guard += ((foe.brave < foe.skill * 0.5 ? 1 : 0) - foe.m.guard) * dt * 2; }
      if (mode === 'anneaux') {
        for (const r of s.rings) if (!r.done && me.x + 2.6 > r.x * me.dir) { r.done = true; const q = Math.hypot(jx - r.ax, jy - r.ay); if (q < 0.34) { run.score++; r.won = 1; sound.note(4 + (run.score % 9), 0.2); cue(run, 'Bague enfilée !'); ctx.confetti.burst(at.set(C.x + lx + r.x, 2.4, C.z + lz), 16, 4, 0.4, '#ffd23f'); } else { sound.clack(); cue(run, 'Manquée…'); } }
        if (me.x > HALF - 4) { s.pass++; if (s.pass >= s.passes) return void run.end(run.score >= 9, run.score >= 9 ? 'Quelle adresse !' : 'Au repos, chevalier !'); me.dir *= 1; bagues(run); ready(run); }
      } else {
        const gap = -(me.x + (foe ? foe.m.x : other ? other.me.x : me.x)) ;
        if (gap < 3.4) choc(run, jx, jy, guard, foe, other, mode);
      }
    } else if (s.phase === 'choc') {
      const k = s.t; me.x += s.v * 15 * d * Math.max(0, 1 - Math.max(0, k - 0.9)); me.phase += d * 9;
      if (foe) { foe.m.x += foe.v * 15 * d * Math.max(0, 1 - Math.max(0, k - 0.9)); foe.m.phase += d * 9; }
      if (k > 3.1) after(run, mode);
    }
    if (s.duel && !other && s.phase !== 'pret') return void run.end(true, 'L’autre chevalier a quitté la lice !');
    // À deux : chacun lit chez l'autre ce qu'il vient de recevoir.
    if (s.late) { const o = run.shared.riders.find((r) => r !== run)?.s; if (o?.phase === 'choc') { s.late = false; s.theirs += o.out.won; me.hit = o.out.won ? 1 : 0; me.fall = o.out.down ? 0.01 : 0; } }
    // ---------- Les montures, les débris, la foule ----------
    pose(me, s.ride.rider, s.low, jx, jy, run.time, d, s.v * (s.phase === 'pret' ? 0 : 1));
    s.ride.place(C.x + lx + me.dir * me.x, 0.06, C.z + lz - me.dir * LANE, me.heading, run.time);
    if (foe) { const f = foe.m; pose(f, foe.rider, clamp((f.x + 34) / 22, 0, 1) * (s.phase === 'pret' ? 0 : 1), f.hitx ?? 0, f.hity ?? 0, run.time, d, s.phase === 'pret' ? 0 : foe.v); f.g.position.set(f.dir * f.x, 0.06, -f.dir * LANE); f.g.rotation.y = f.heading; foe.rider.update(run.time); }
    for (const b of [...s.bits]) { b.v.y -= 9 * d; b.m.position.addScaledVector(b.v, d); b.m.rotation.x += d * 7; b.m.rotation.z += d * 5; if (b.m.position.y < 0.1) { b.m.position.y = 0.1; b.v.set(0, 0, 0); } if ((b.t -= d) < 0) { b.m.removeFromParent(); s.bits.splice(s.bits.indexOf(b), 1); } }
    for (const r of s.rings) if (r.won > 0) { r.won -= d * 0.8; r.o.position.y += d * 3; r.o.rotation.y += d * 14; r.o.scale.setScalar(Math.max(0.01, r.won)); }
    crowd.forEach((g, i) => (g.position.y = Math.abs(Math.sin(run.time * (s.phase === 'choc' ? 9 : 3) + i * 2)) * (s.phase === 'choc' ? 0.35 : 0.06)));
    // ---------- La vue ----------
    const X = C.x + lx + me.dir * me.x, Z = C.z + lz - me.dir * LANE;
    if (s.phase === 'choc' && mode !== 'anneaux') { view.pos.set(X + me.dir * 1.5, 2.7, C.z + lz + (run.match && run.p.n > 1 ? -7.5 : 7.5)); view.target.set(X + me.dir * 1, 1.8, C.z + lz); view.stiff = 5; if (!s.side) (s.side = true, view.cut = true); } else {
      if (s.side) (s.side = false, view.cut = true);
      view.pos.set(X - me.dir * (s.phase === 'pret' ? 5.2 : 4.6), 3.55 + s.kick * 0.1, Z - me.dir * 0.95); view.target.set(X + me.dir * 9, 1.95, Z + me.dir * 1.1); view.stiff = 14; view.fov = 56 + s.v * 12;
    }
    visee(run, jx, jy, mode, me.x + 2.6);
    if (s.say > 0) s.say -= d;
    run.status(mode === 'anneaux' ? `Bagues : ${run.score}` : mode === 'champion' ? `Chevalier ${s.round + 1} sur 6` : `Passe ${Math.min(s.passes, s.pass + 1)} sur ${s.passes}`, mode === 'anneaux' ? `Passage ${Math.min(2, s.pass + 1)} sur 2` : `Vous ${mode === 'champion' ? s.mine ?? 0 : run.score} · ${s.duel ? 'L’autre joueur' : s.foe.name} ${s.theirs}`);
  }
  function start(run) { const s = run.s; s.phase = 'galop'; s.t = 0; s.v = 0.25; if (s.duel && run.shared.riders.every((r) => r.over || r.s.phase === 'galop')) run.shared.ready.clear(); sound.tone(523, 0.18, { type: 'square', gain: 0.05 }); setTimeout(() => sound.tone(784, 0.35, { type: 'square', gain: 0.05 }), 160); cue(run, run.def.id.endsWith('anneaux') ? 'Alignez la croix sur chaque bague.' : 'Gardez la croix sur le bouclier… ou osez le heaume !'); }
  const judge = (x, y) => ZONES.find(([a, b, r]) => Math.hypot(x - a, (y - b) * 0.9) < r);
  function choc(run, jx, jy, guard, foe, other, mode) {
    const s = run.s, me = s.me, z = judge(jx, jy);
    s.phase = 'choc'; s.t = 0;
    let won = z ? z[3] : 0;
    // Un bouclier levé, chez l'adversaire, ne laisse passer que la moitié des points.
    const block = foe ? foe.m.guard > 0.5 : (other?.me.guard ?? 0) > 0.5;
    if (won && block && won < 5) won = Math.ceil(won / 2);
    const down = won >= 4 && s.v > 0.72;
    if (down) won += 2;
    s.out = { won, down };
    run.score += mode === 'champion' ? 0 : won; s.mine = (s.mine ?? 0) + won;
    let hurt = null;
    if (foe) {
      const e = 1.05 - foe.skill * 0.85, q = judge((run.random() + run.random() - 1) * e * 1.5, (run.random() < foe.skill * 0.3 ? 0.68 : 0) + (run.random() + run.random() - 1) * e * 1.2);
      let pts = q ? q[3] : 0; if (pts && guard && pts < 5) pts = Math.ceil(pts / 2); const fall = pts >= 4 && foe.v > 0.72 && !guard; if (fall) pts += 2;
      hurt = { won: pts, down: fall }; s.theirs += pts;
      foe.m.hit = won ? 1 : 0; foe.m.fall = down ? 0.01 : 0; me.hit = hurt.won ? 1 : 0; me.fall = hurt.down ? 0.01 : 0;
      if (hurt.won) briser(run, foe.m);
    }
    s.late = Boolean(other);
    cue(run, down ? 'Désarçonné ! Il s’envole dans la mousse !' : z ? (block && z[3] < 5 ? 'Son bouclier a amorti le coup.' : z[4]) : 'Dans le vide…');
    if (won) { briser(run, me); (down ? sound.boom : sound.clack).call(sound); sound.cheer?.(); ctx.confetti.burst(at.set(C.x + lx + me.dir * (me.x + 2), 2.4, C.z + lz), down ? 90 : 30, down ? 9 : 5, 0.5, '#ffd23f'); } else sound.hiss(0.4, { freq: 700, gain: 0.2 });
  }
  function briser(run, m) { for (const b of m.l.userData.bits) { b.visible = false; } for (let i = 0; i < 9; i++) { const q = put(run.s.things, box(0.08, 0.08, 0.3 + Math.random() * 0.3, 0.02), paint(i % 2 ? '#fff7ef' : ['#e2475f', '#3f7fd8', '#ffc531'][i % 3]), [m.dir * (m.x + 2.6), 2.2, 0]); applyStyle(q); run.s.bits.push({ m: q, t: 2.4, v: new THREE.Vector3((Math.random() - 0.3) * 6 * m.dir, 2 + Math.random() * 4, (Math.random() - 0.5) * 5) }); } }
  function after(run, mode) {
    const s = run.s; s.pass++;
    const me = mode === 'champion' ? s.mine : run.score;
    if (s.pass >= s.passes) {
      if (me === s.theirs && s.passes < 15 && !s.duel) { s.passes++; cue(run, 'Égalité : une passe de plus !'); return ready(run); }
      if (mode !== 'champion') return void run.end(me > s.theirs || (me === s.theirs && s.duel), me > s.theirs ? 'Victoire ! La foule est debout !' : me === s.theirs ? 'Égalité parfaite !' : 'L’honneur est sauf, chevalier.');
      if (me < s.theirs) return void run.end(run.score >= 3, `${s.foe.name} vous arrête ici.`);
      run.score++; s.round++; s.pass = 0; s.mine = s.theirs = 0; s.passes = 3;
      if (s.round >= 6) return void run.end(true, 'Les six chevaliers s’inclinent !');
      sound.star(); adversaire(run, mode);
    }
    ready(run);
  }
  function pose(m, rider, low, ax, ay, time, dt, v) {
    m.run(m.phase, v); point(m, low, ax, ay);
    const h = m.seat;
    if (m.fall > 0) { m.fall += dt; const k = Math.min(1, m.fall / 1.1); h.position.set(0, 0.3 + Math.sin(k * Math.PI) * 1.9 - k * 1.1, -0.04 - k * 3.2); h.rotation.x = -k * 5.1; m.l.visible = k < 0.2; } else { m.hit = Math.max(0, m.hit - dt * 0.8); h.position.set(0, 0.3, -0.04); h.rotation.x = -Math.sin(m.hit * Math.PI) * 0.75 + v * 0.1; m.l.visible = true; }
    const b = rider.body; rider.update(time);
    // Les mains : la lance à droite, le bouclier à gauche.
    b.hold?.(0, -0.3, 0.98, 0.3); b.hold?.(1, 0.3, 0.9 + (m.guard ?? 0) * 0.24, 0.3);
  }
  // Le carton de visée : le bouclier et le heaume d'en face, avec la pointe de la lance.
  function visee(run, jx, jy, mode, x) {
    const s = run.s, c = s.sight, g = c.getContext('2d'), u = 78, X = (v) => 100 + v * u, Y = (v) => 142 - v * u;
    c.hidden = s.phase === 'choc' || Boolean(run.over);
    if (c.hidden) return;
    g.clearRect(0, 0, 200, 240); g.fillStyle = 'rgba(20,16,40,.72)'; g.beginPath(); g.roundRect(0, 0, 200, 240, 22); g.fill();
    if (mode === 'anneaux') { s.rings.filter((r) => !r.done).slice(0, 3).reverse().forEach((r, i, l) => { const near = i === l.length - 1, far = clamp((r.x * s.me.dir - x) / 22, 0, 1); g.globalAlpha = near ? 1 : 0.3; g.lineWidth = near ? 9 : 5; g.strokeStyle = near ? '#ffd23f' : '#ffffff'; g.beginPath(); g.arc(X(r.ax), Y(r.ay), u * 0.34 * (near ? 1 + far * 0.5 : 0.7), 0, 7); g.stroke(); }); g.globalAlpha = 1; } else {
      g.drawImage(ctx.blason.pair.real.map.image, X(-0.52), Y(0.52), u * 1.04, u * 1.04);
      g.fillStyle = '#c4cbd8'; g.beginPath(); g.roundRect(X(-0.19), Y(0.9), u * 0.38, u * 0.42, 9); g.fill(); g.fillStyle = '#1d1830'; g.fillRect(X(-0.14), Y(0.72), u * 0.28, 5);
      for (const [a, b, r, , ] of ZONES.slice(0, 4)) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(X(a), Y(b), r * u, 0, 7); g.stroke(); }
    }
    const z = mode === 'anneaux' ? null : judge(jx, jy); g.strokeStyle = z && z[3] > 3 ? '#5dff9a' : '#ff4d6d'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(jx) - 14, Y(jy)); g.lineTo(X(jx) + 14, Y(jy)); g.moveTo(X(jx), Y(jy) - 14); g.lineTo(X(jx), Y(jy) + 14); g.stroke(); g.beginPath(); g.arc(X(jx), Y(jy), 8, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(14, 222, 172, 8); g.fillStyle = s.v > 0.72 ? '#5dff9a' : '#ffd23f'; g.fillRect(14, 222, 172 * s.v, 8);
  }

  Object.assign(set, attraction(ctx, {
    id: 'joutes', name: 'Les joutes à cheval', at: [AT[0], AT[1], 2.6], label: 'Entrer en lice', verb: 'En selle',
    settings: [['robe', 'Cheval', ROBES], ['drap', 'Caparaçon', COULEURS], ['lance', 'Lance', LANCES], ['rival', 'Adversaire', RIVAUX], ['manches', 'Passes', MANCHES], ['main', 'Adresse de votre main', MAINS, 2]],
    defis: ['tournoi', 'anneaux', 'champion'].map(defi),
    gestes: () => ({ up: ctx.cour.up, down: ctx.cour.down }),
    apercu: survol(ctx, {
      refresh() {
        wipe(set.show); set.show = group(here);
        const m = monture(set.show, { robe: robeOf(), drap: set.opt('drap'), kind: set.opt('lance'), dir: 1 }); m.g.position.set(-2, 0.06, 3.6); m.g.rotation.y = Math.PI / 2; m.arm.rotation.x = -0.25; m.arm.rotation.y = 0.1; const look = ctx.visiteur?.walk.hero.rider.look; if (look) { const q = new Passenger(); q.sitOn(m.seat, look, 'straddle'); heaume(q.body.neck, set.opt('drap'), null); q.update(0); }
        const [, r] = RIVAUX[set.chosen.rival || 5], f = monture(set.show, { robe: robeOf(3), drap: r[0], kind: LANCES[(set.chosen.rival || 5) % 6][1], dir: -1 }), rider = new Passenger(); f.g.position.set(6, 0.06, 1.6); f.g.rotation.y = WEST; f.arm.rotation.x = -0.9; rider.sitOn(f.seat, { shirt: r[0], pants: '#5d6270', build: r[2] === 'rond' ? 'ronde' : 'normale' }, 'straddle'); heaume(rider.body.neck, r[0], r[2]); rider.update(0); if (r[2] === 'envers') rider.group.rotation.y = Math.PI;
        applyStyle(set.show);
      },
      around: (key) => (key === 'rival' ? { x: C.x + lx + 6, y: 1.7, z: C.z + lz + 1.6, far: 4.8, high: 0.9, from: -0.6, span: 0.5 } : { x: C.x + lx - 1, y: 1.5, z: C.z + lz + 3, far: 6.2, high: 1.5, from: 0.2, span: 0.6 }),
      close() { wipe(set.show); set.show = null; },
    }),
  }));
  ctx.joutes = { set };
  return set;
}
