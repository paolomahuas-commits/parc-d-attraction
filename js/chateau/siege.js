// Le siège en mousse (proposition 6) : du haut des remparts, on repousse des assaillants pour rire.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { mount, cue } from '../hiver/commun.js';
import { C, WALL, COULEURS, attraction, survol, clamp, lerp, wipe, repose, oeil } from './lieu.js';

const AT = [30, 2.6], TOP = WALL.h + 0.36, POST = [WALL.x - 0.2, 7], EAST = Math.PI / 2, NEAR = 51, FAR = 122, WIDE = 24;
const TROUPES = [['Surprise à chaque vague', null], ['Chevaliers en mousse', 'chevalier'], ['Moutons déguisés', 'mouton'], ['Pirates perdus', 'pirate'], ['Robots rouillés', 'robot'], ['Fantômes timides', 'fantome'], ['Légumes en colère', 'legume']];
const MUNITIONS = [['Tartes à la crème', ['tarte', '#fff3e0']], ['Bombes à eau', ['eau', '#5fc8ff']], ['Boules de neige', ['neige', '#ffffff']], ['Citrouilles', ['citrouille', '#ff8a2a']], ['Coussins de plumes', ['coussin', '#ffd6ea']], ['Pots de peinture', ['peinture', '#8b4fc4']]];
const MACHINES = [['Baliste de bois', 'baliste'], ['Canon à confettis', 'canon'], ['Lance-pierre géant', 'fronde'], ['Cor magique', 'cor'], ['Gueule de dragon', 'dragon']];
const VAGUES = [['3 vagues', 3], ['5 vagues', 5], ['7 vagues', 7], ['10 vagues', 10], ['15 vagues', 15]];
const PORTES = [['En carton', 3], ['En bois', 5], ['En chêne', 8], ['En fer', 12], ['Enchantées', 20]];
const NIVEAU = [['Très facile', 0.6], ['Facile', 0.8], ['Moyenne', 1], ['Difficile', 1.3], ['Diabolique', 1.7]];
const GENRES = { pied: { hp: 1, speed: 4.2, points: 10, size: 1.7 }, vite: { hp: 1, speed: 8, points: 20, size: 1.5 }, tour: { hp: 4, speed: 2.5, points: 50, size: 1.35 }, geant: { hp: 9, speed: 2.1, points: 120, size: 4 } };

// Un assaillant : même charpente pour tous, habillée selon la troupe.
function soldat(troupe, kind, n) {
  const g = new THREE.Group(), tone = COULEURS[n % 8][1], c = paint(tone, { rough: 0.9 }), steel = paint('#c4cbd8', { rough: 0.3, metal: 0.7 }), dark = paint('#2b2440'), white = paint('#fff7ef', { rough: 1 }), wood = paint('#8a5a34', { rough: 0.9 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 });
  const b = group(g), eyes = (y, z, s = 1) => { for (const k of [-1, 1]) { put(b, ball(0.13 * s, 12, 9), white, [k * 0.19 * s, y, z]); put(b, ball(0.065 * s, 9, 7), dark, [k * 0.18 * s, y, z + 0.1 * s]); } };
  if (kind === 'tour') {
    put(b, box(2.6, 4.6, 2.6, 0.1), wood, [0, 2.9, 0]); for (const y of [1.4, 3, 4.6]) put(b, box(2.8, 0.18, 2.8, 0.04), paint('#6a4427'), [0, y, 0]); for (const x of [-1, 0, 1]) put(b, box(0.6, 0.7, 0.3, 0.05), wood, [x, 5.5, 1.2]);
    for (const x of [-1.4, 1.4]) for (const z of [-0.9, 0.9]) put(b, cyl(0.6, 0.6, 0.25, 16), dark, [x, 0.6, z], [0, 0, Math.PI / 2]);
    put(b, box(1.5, 1.5, 0.1, 0.1), c, [0, 3, 1.36]); eyes(3.2, 1.45, 2); return g;
  }
  if (troupe === 'mouton') { put(b, ball(0.62, 14, 10), white, [0, 0.85, 0], null, [1, 0.9, 1.2]); for (let i = 0; i < 9; i++) put(b, ball(0.26, 9, 7), white, [Math.cos(i * 0.7) * 0.5, 0.95 + Math.sin(i * 1.9) * 0.3, Math.sin(i * 0.7) * 0.6]); put(b, ball(0.34, 14, 10), dark, [0, 1.25, 0.72]); eyes(1.32, 0.98); for (const x of [-0.3, 0.3]) for (const z of [-0.35, 0.35]) put(b, cyl(0.07, 0.07, 0.5, 7), dark, [x, 0.25, z]); put(b, cyl(0.3, 0.33, 0.25, 14), steel, [0, 1.58, 0.68]); put(b, cone(0.1, 0.4, 7), c, [0, 1.85, 0.68]); } else if (troupe === 'robot') { put(b, box(0.95, 1, 0.75, 0.1), c, [0, 1, 0]); put(b, box(0.8, 0.62, 0.66, 0.1), steel, [0, 1.85, 0]); eyes(1.9, 0.34); for (const x of [-0.24, 0.24]) put(b, cyl(0.12, 0.16, 0.5, 9), steel, [x, 0.27, 0]); put(b, cyl(0.02, 0.02, 0.4, 5), dark, [0, 2.3, 0]); put(b, ball(0.09), glow('#ff5a5a', 1.2, 2.4), [0, 2.52, 0]); for (const k of [-1, 1]) put(b, cyl(0.09, 0.09, 0.8, 9), steel, [k * 0.62, 1.1, 0.15], [0.7, 0, 0]); } else if (troupe === 'fantome') { put(b, cone(0.62, 1.6, 18), white, [0, 0.95, 0]); put(b, ball(0.5, 16, 12), white, [0, 1.6, 0]); eyes(1.68, 0.42); put(b, ball(0.1), paint('#ff9ab8'), [0, 1.45, 0.48]); put(b, cone(0.3, 0.5, 12), c, [0, 2.25, 0], [0, 0, 0.2]); } else if (troupe === 'legume') {
    const k = n % 3; if (k === 0) { put(b, cone(0.5, 1.9, 16), paint('#ff8a2a'), [0, 1, 0], [Math.PI, 0, 0]); for (let i = 0; i < 5; i++) put(b, cone(0.1, 0.7, 6), paint('#2fa85f'), [Math.cos(i * 1.26) * 0.15, 2.2, Math.sin(i * 1.26) * 0.15], [Math.sin(i * 1.26) * 0.3, 0, -Math.cos(i * 1.26) * 0.3]); eyes(1.5, 0.38); } else if (k === 1) { put(b, ball(0.7, 18, 12), paint('#e2475f'), [0, 0.95, 0], null, [1, 0.9, 1]); put(b, cone(0.3, 0.3, 5), paint('#2fa85f'), [0, 1.65, 0]); eyes(1.1, 0.62); } else { put(b, ball(0.55, 16, 12), paint('#7c4fd0'), [0, 1.05, 0], null, [0.85, 1.6, 0.85]); put(b, cone(0.3, 0.35, 6), paint('#2fa85f'), [0, 2, 0]); eyes(1.4, 0.42); }
  } else {
    put(b, cyl(0.34, 0.46, 0.95, 16), c, [0, 0.95, 0]); for (const x of [-0.18, 0.18]) put(b, cyl(0.12, 0.13, 0.5, 9), dark, [x, 0.27, 0]); put(b, ball(0.38, 18, 12), paint('#f2c9a0'), [0, 1.72, 0]); eyes(1.76, 0.3); for (const k of [-1, 1]) put(b, cyl(0.1, 0.11, 0.7, 9), c, [k * 0.5, 1.15, 0.15], [0.8, 0, k * 0.2]);
    if (troupe === 'pirate') { put(b, cone(0.55, 0.35, 3), dark, [0, 2.12, 0], [0, 0.5, 0], [1, 1, 0.6]); put(b, ball(0.09), white, [0, 2.12, 0.27]); put(b, box(0.05, 0.9, 0.14, 0.02), steel, [0.62, 1.5, 0.45], [0.5, 0, 0]); } else { put(b, cyl(0.4, 0.42, 0.36, 18), steel, [0, 1.98, 0]); put(b, cone(0.38, 0.35, 18), steel, [0, 2.32, 0]); put(b, ball(0.12), c, [0, 2.55, 0]); put(b, cyl(0.42, 0.42, 0.1, 18), c, [-0.5, 1.1, 0.4], [Math.PI / 2, 0, 0]); put(b, ball(0.1), gold, [-0.5, 1.1, 0.47]); }
  }
  if (kind === 'vite') { put(b, cyl(0.07, 0.07, 1.9, 8), wood, [0, 0.72, 0.35], [Math.PI / 2 - 0.25, 0, 0]); put(b, box(0.3, 0.6, 0.5, 0.12), paint('#a8582c'), [0, 1.15, 1.3], [0.4, 0, 0]); for (const k of [-1, 1]) put(b, cone(0.06, 0.2, 6), paint('#a8582c'), [k * 0.1, 1.5, 1.2]); }
  if (kind === 'geant') { put(b, cyl(0.06, 0.1, 1.3, 9), wood, [0.75, 1.3, 0.5], [0.9, 0, 0]); put(b, ball(0.22), c, [0.75, 1.75, 1]); }
  return g;
}
function projectile(kind) {
  const g = new THREE.Group(), w = paint('#fff7ef');
  if (kind === 'tarte') { put(g, cyl(0.62, 0.45, 0.28, 18), paint('#e0a860'), [0, 0, 0]); put(g, ball(0.52, 14, 9), w, [0, 0.18, 0], null, [1, 0.6, 1]); put(g, ball(0.14), paint('#e2475f'), [0, 0.52, 0]); } else if (kind === 'citrouille') { for (let i = 0; i < 6; i++) put(g, ball(0.42, 12, 9), paint('#ff8a2a'), [Math.cos(i * 1.05) * 0.2, 0, Math.sin(i * 1.05) * 0.2], null, [0.8, 1, 0.8]); put(g, cyl(0.06, 0.09, 0.25, 7), paint('#2fa85f'), [0, 0.5, 0]); } else if (kind === 'coussin') put(g, box(1.1, 0.4, 1.1, 0.2), paint('#ff9ac8', { rough: 1 }), [0, 0, 0]); else if (kind === 'peinture') { put(g, cyl(0.42, 0.42, 0.7, 18), paint('#c4cbd8', { metal: 0.6, rough: 0.3 }), [0, 0, 0]); put(g, cyl(0.38, 0.38, 0.06, 18), paint('#8b4fc4'), [0, 0.36, 0]); } else put(g, ball(0.52, 16, 12), kind === 'eau' ? paint('#5fc8ff', { rough: 0.1 }) : w, [0, 0, 0]);
  return g;
}
// La machine du joueur, tournée vers +z ; « tube » s'oriente et recule au tir.
function machine(kind) {
  const g = new THREE.Group(), wood = paint('#8a5a34', { rough: 0.9 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), dark = paint('#2b2440'), tube = group(g, 0, 1, 0);
  put(g, cyl(0.16, 0.5, 1, 14), kind === 'dragon' ? paint('#2fa85f') : wood, [0, 0.5, 0]);
  if (kind === 'canon') { put(tube, cyl(0.34, 0.42, 1.7, 20).rotateX(Math.PI / 2), paint('#e2475f', { rough: 0.3 }), [0, 0, 0.45]); for (const z of [-0.3, 0.5, 1.25]) put(tube, ring(0.41, 0.06, 24).rotateX(Math.PI / 2), gold, [0, 0, z]); put(tube, ball(0.42, 16, 12), paint('#e2475f'), [0, 0, -0.4]); } else if (kind === 'fronde') { for (const s of [-1, 1]) { put(tube, cyl(0.09, 0.11, 1.1, 10), wood, [s * 0.5, 0.45, 0.6], [0, 0, -s * 0.25]); put(tube, cyl(0.04, 0.04, 1.3, 7).rotateX(Math.PI / 2), paint('#e2475f'), [s * 0.34, 0.85, 0.05], [0, -s * 0.42, 0]); } put(tube, box(1, 0.16, 0.16, 0.05), wood, [0, 0, 0.6]); put(tube, box(0.4, 0.3, 0.1, 0.05), dark, [0, 0.85, -0.55]); } else if (kind === 'cor') { put(tube, cyl(0.62, 0.12, 1.8, 24).rotateX(Math.PI / 2), gold, [0, 0.1, 0.6]); put(tube, ring(0.62, 0.07, 30).rotateX(Math.PI / 2), paint('#fff7ef'), [0, 0.1, 1.5]); put(tube, ring(0.34, 0.07, 24).rotateZ(Math.PI / 2), gold, [0, 0.1, -0.5]); } else if (kind === 'dragon') { const gr = paint('#2fa85f'), l = paint('#8fe0a0'); put(tube, ball(0.52, 18, 12), gr, [0, 0.15, 0]); put(tube, box(0.7, 0.3, 1, 0.14), gr, [0, 0.28, 0.75]); put(tube, box(0.62, 0.2, 0.9, 0.09), l, [0, -0.2, 0.7], [0.25, 0, 0]); for (const s of [-1, 1]) { put(tube, ball(0.15), paint('#ffffff'), [s * 0.25, 0.52, 0.32]); put(tube, ball(0.08), dark, [s * 0.25, 0.55, 0.43]); put(tube, cone(0.1, 0.5, 8), paint('#ffe0a0'), [s * 0.3, 0.72, -0.25], [-0.6, 0, 0]); put(tube, cone(0.05, 0.16, 6), paint('#ffffff'), [s * 0.24, 0.06, 1.15], [Math.PI, 0, 0]); } } else { put(tube, box(0.28, 0.24, 2, 0.05), wood, [0, 0, 0.3]); for (const s of [-1, 1]) { put(tube, box(1.1, 0.13, 0.15, 0.05), paint('#b07a48'), [s * 0.55, 0.06, 1], [0, s * 0.35, 0]); put(tube, cyl(0.025, 0.025, 1.45, 6).rotateX(Math.PI / 2), paint('#fff7ef'), [s * 0.5, 0.1, 0.18], [0, s * 0.75, 0]); } put(tube, ball(0.12), gold, [0, 0.1, 1.32]); }
  return { g, tube };
}

export function siege(ctx) {
  const set = {}, field = group(ctx.live);
  {
    const sign = board('La défense des remparts', '#2f4f9c', 5.2, 0.95); sign.position.set(WALL.x - 1.5, 5.6, AT[1]); sign.rotation.y = -EAST; ctx.live.add(sign);
    for (let i = 0; i < 9; i++) put(ctx.still, box(0.6, 0.18, 1.4, 0.03), paint('#8a5a34', { rough: 0.9 }), [WALL.x - 1.45, 0.4 + i * 0.85, AT[1] + 2.6 + i * 0.5]);
  }
  const DEFS = { vagues: ['Tenir les remparts', 'Repoussez toutes les vagues avant qu’elles n’atteignent les douves'], sansfin: ['Jusqu’au bout de la nuit', 'Les vagues ne s’arrêtent jamais : tenez le plus longtemps possible'], geants: ['Le bal des géants', 'Des géants et des tours : chaque coup compte'] };
  const defi = (mode) => ({
    id: `siege-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Lancer', freeze: true, team: true, rule: DEFS[mode][1],
    buttons: [{ key: 'a', label: 'Lancer' }, { key: 'x', label: 'Pluie de projectiles' }, { key: 'y', label: 'Coup de gong' }],
    arrows: { left: 'Viser à gauche', right: 'Viser à droite', up: 'Viser plus loin', down: 'Viser plus près' },
    result: (run) => `Points : ${run.score} · Vagues : ${run.s?.wave ?? 0}`,
    start(run) {
      run.p.guest.cut = true;
      ctx.rideau();
      const players = run.match?.players ?? [run.p], things = group(field);
      const s = (run.s = { things, wave: 0, rest: 2.2, queue: [], foes: [], shots: [], gates: set.opt('portes'), full: set.opt('portes'), slow: 0, n: 0, combo: 0, say: 0, troop: null, crews: [] });
      players.forEach((p, i) => {
        const z = POST[1] + (players.length > 1 ? (i ? 5 : -5) : 0), m = machine(set.opt('machine')), ride = mount(ctx, run, new THREE.Group(), { pose: 'stand', seat: [0, 0, 0], player: p });
        const gun = group(things, WALL.x + 0.2, TOP, z, EAST); gun.add(m.g);
        const mark = group(things); put(mark, new THREE.TorusGeometry(4.3, 0.16, 8, 44).rotateX(Math.PI / 2), glow(i ? '#16b3a6' : '#ffcf3a', 1, 2.2), [0, 0.35, 0]); put(mark, new THREE.TorusGeometry(1, 0.14, 8, 26).rotateX(Math.PI / 2), glow(i ? '#16b3a6' : '#ffcf3a', 1, 2.2), [0, 0.35, 0]); put(mark, cone(0.5, 1, 4), glow(i ? '#16b3a6' : '#ffcf3a', 1, 2.2), [0, 3, 0], [Math.PI, 0, 0]);
        s.crews.push({ p, ride, gun, m, mark, z, eye: oeil(p, 47, 7), x: 82, gz: z, cool: 0, rain: 0, gong: 0, kick: 0 });
      });
      applyStyle(things);
      cue(run, 'Ils arrivent ! Visez un peu devant eux.');
    },
    dir(run, way, p) { const c = crew(run, p); if (way === 'left') c.gz -= 2.5; if (way === 'right') c.gz += 2.5; if (way === 'up') c.x += 4; if (way === 'down') c.x -= 4; },
    action(run, cam, p) { const c = crew(run, p); if (c.cool > 0 || run.time < 0.5) return; c.cool = 0.42; c.kick = 1; fire(run, c, c.x, c.gz); sound.hiss(0.25, { freq: 420, to: 1700, gain: 0.25 }); },
    button(run, key, p) {
      const s = run.s, c = crew(run, p);
      if (key === 'x' && c.rain <= 0) { c.rain = 14; c.kick = 1; for (let i = 0; i < 9; i++) fire(run, c, c.x + (Math.random() - 0.5) * 22, c.gz + (Math.random() - 0.5) * 26, i * 0.09); sound.boom(); note(run, 'Il pleut des projectiles !'); }
      if (key === 'y' && c.gong <= 0) { c.gong = 18; s.slow = 5; sound.tone(110, 2.2, { type: 'sine', gain: 0.3, to: 100 }); sound.tone(277, 1.8, { type: 'sine', gain: 0.1 }); note(run, 'GONG ! Les assaillants marchent au ralenti.'); }
    },
    update(run, dt) { tick(run, dt, mode); },
    stop(run) { const s = run.s; if (!s) return; for (const c of s.crews) { c.ride.release(); c.eye.rendre(); repose(c.p, AT[0], AT[1], -EAST); } wipe(s.things); },
  });
  const crew = (run, p) => run.s.crews.find((c) => c.p === p) ?? run.s.crews[0];
  const note = (run, text, long = 2.4) => { run.s.say = long; cue(run, text); };
  const from = new THREE.Vector3(), v3 = new THREE.Vector3();
  function fire(run, c, x, z, wait = 0) { const [kind, tone] = set.opt('munition'), m = projectile(kind); applyStyle(m); m.visible = false; run.s.things.add(m); run.s.shots.push({ m, x, z, tone, t: -wait, T: 0.5 + (x - WALL.x) / 105, z0: c.z }); }
  function wave(run, mode) {
    const s = run.s, hard = set.opt('niveau'); s.wave++;
    const w = s.wave, n = Math.round((mode === 'geants' ? 2 + w * 0.7 : 5 + w * 2.1) * (0.7 + hard * 0.3) * (s.crews.length > 1 ? 1.5 : 1));
    s.troop = set.opt('troupe') ?? run.pick(TROUPES.slice(1))[1];
    s.queue = Array.from({ length: n }, (_, i) => ({ wait: (i * (mode === 'geants' ? 3.4 : 1.5)) / (0.8 + hard * 0.25), kind: mode === 'geants' ? run.pick(['geant', 'tour']) : run.random() < 0.06 + w * 0.02 ? 'tour' : run.random() < 0.12 + w * 0.035 ? 'vite' : 'pied' }));
    if (mode !== 'geants' && w % 3 === 0) s.queue.push({ wait: 4, kind: 'geant' });
    note(run, `Vague ${w} : ${TROUPES.find((t) => t[1] === s.troop)[0]} !`, 3);
    for (const [i, f] of [[0, 392], [1, 392], [2, 523]]) setTimeout(() => sound.tone(f, 0.28, { type: 'square', gain: 0.05 }), i * 180);
  }
  function tick(run, dt, mode) {
    const s = run.s, hard = set.opt('niveau');
    s.slow -= dt; s.say -= dt;
    if (!s.queue.length && !s.foes.length && (s.rest -= dt) <= 0) {
      if (mode !== 'sansfin' && s.wave >= (mode === 'geants' ? Math.max(3, Math.round(set.opt('vagues') * 0.6)) : set.opt('vagues'))) return void run.end(true, 'Le château est sauvé !');
      wave(run, mode); s.rest = 3;
    }
    for (const q of [...s.queue]) if ((q.wait -= dt) <= 0) {
      s.queue.splice(s.queue.indexOf(q), 1);
      const G = GENRES[q.kind], g = soldat(s.troop, q.kind, s.n++), z = POST[1] + run.rand(-WIDE, WIDE) * 0.85; g.scale.setScalar(G.size); g.position.set(FAR, 0, z); g.rotation.y = -EAST; applyStyle(g); s.things.add(g);
      s.foes.push({ g, G, kind: q.kind, hp: G.hp, x: FAR, z, p: run.rand(0, 6), sway: run.rand(-1, 1), speed: G.speed * (0.8 + hard * 0.25) * run.rand(0.85, 1.15), hurt: 0 });
    }
    for (const f of [...s.foes]) {
      if (f.out) { f.out.t += dt; f.g.position.addScaledVector(f.out.v, dt); f.out.v.y -= 14 * dt; f.g.rotation.x += dt * 9; f.g.scale.multiplyScalar(1 - dt * 0.7); if (f.out.t > 1.3) { wipe(f.g); s.foes.splice(s.foes.indexOf(f), 1); } continue; }
      f.p += dt * f.speed * 1.5; f.hurt -= dt;
      f.x -= f.speed * dt * (s.slow > 0 ? 0.35 : 1) * (f.hurt > 0 ? 0.2 : 1); f.z += Math.sin(f.p * 0.25) * f.sway * dt * 1.6;
      f.g.position.set(f.x, f.kind === 'tour' ? 0 : Math.abs(Math.sin(f.p)) * 0.35 * f.G.size, f.z); f.g.rotation.z = Math.sin(f.p) * (f.kind === 'tour' ? 0.03 : 0.12);
      if (f.x > NEAR) continue;
      s.gates -= f.kind === 'geant' ? 3 : f.kind === 'tour' ? 2 : 1; s.combo = 0; wipe(f.g); s.foes.splice(s.foes.indexOf(f), 1); run.flash(); sound.boom();
      for (let i = 0; i < 26; i++) ctx.spray.emit(from.set(C.x + WALL.x + 2, 3 + Math.random() * 2, C.z + f.z), v3.set(Math.random() * 7, Math.random() * 6, (Math.random() - 0.5) * 8), '#ffffff', 1);
      note(run, 'Ils ont barbouillé la porte !');
      if (s.gates <= 0) return void run.end(mode === 'sansfin' && s.wave >= 6, mode === 'sansfin' ? `Vous avez tenu ${s.wave} vagues !` : 'La porte a cédé… sous la mousse !');
    }
    for (const b of [...s.shots]) {
      if ((b.t += dt) < 0) continue;
      const k = b.t / b.T; b.m.visible = true; b.m.position.set(lerp(WALL.x + 1, b.x, k), lerp(TOP + 1.4, 0.4, k) + Math.sin(k * Math.PI) * (4 + (b.x - WALL.x) * 0.07), lerp(b.z0, b.z, k)); b.m.rotation.x += dt * 7; b.m.rotation.z += dt * 5;
      if (k < 1) continue;
      wipe(b.m); s.shots.splice(s.shots.indexOf(b), 1); splash(run, b);
    }
    for (const c of s.crews) {
      c.cool -= dt; c.rain -= dt; c.gong -= dt; c.kick = Math.max(0, c.kick - dt * 4);
      const st = c.ride.steer(); c.x = clamp(c.x - (st.y ?? 0) * 46 * dt, NEAR + 2, FAR - 4); c.gz = clamp(c.gz + (st.x ?? 0) * 34 * dt, POST[1] - WIDE, POST[1] + WIDE);
      const yaw = Math.atan2(c.gz - c.z, c.x - WALL.x);
      c.mark.position.set(c.x, 0, c.gz); c.mark.children[2].position.y = 3 + Math.sin(run.time * 5) * 0.3; c.mark.scale.setScalar(c.cool > 0 ? 0.9 : 1);
      c.gun.rotation.y = EAST - yaw; c.m.tube.rotation.x = -0.25 - c.x * 0.002; c.m.tube.position.z = -c.kick * 0.35;
      c.ride.place(C.x + WALL.x - 1.15 * Math.cos(yaw), TOP, C.z + c.z - 1.15 * Math.sin(yaw), EAST - yaw, run.time);
      const b = c.ride.rider.body; b.hold?.(0, -0.2, 1.05, 0.34); b.hold?.(1, 0.2, 1.05, 0.34);
      c.eye.view.pos.set(C.x + WALL.x - 7.6, 14.4, C.z + c.z * 0.75 + c.gz * 0.25); c.eye.view.target.set(C.x + 78, 0, C.z + lerp(c.z, c.gz, 0.45));
    }
    if (s.say <= 0) cue(run, s.crews[0].rain <= 0 && s.wave > 1 ? 'X : la pluie est prête. Y : le gong ralentit tout le monde.' : 'Visez un peu devant eux, puis A.');
    run.status(mode === 'sansfin' ? `Vague ${Math.max(1, s.wave)}` : `Vague ${Math.max(1, s.wave)} sur ${mode === 'geants' ? Math.max(3, Math.round(set.opt('vagues') * 0.6)) : set.opt('vagues')}`, `Points : ${run.score} · Porte : ${Math.max(0, s.gates)}/${s.full}`);
  }
  function splash(run, b) {
    const s = run.s; let hits = 0;
    sound.at(C.x + b.x, C.z + b.z, () => sound.splash());
    for (let i = 0; i < 22; i++) ctx.spray.emit(from.set(C.x + b.x, 0.6, C.z + b.z), v3.set((Math.random() - 0.5) * 9, 3 + Math.random() * 6, (Math.random() - 0.5) * 9), i % 3 ? b.tone : '#ffffff', 0.9);
    for (const f of s.foes) {
      if (f.out || Math.hypot(f.x - b.x, f.z - b.z) > 4.5 + (f.G.size > 2 || f.kind === 'tour' ? 1.2 : 0)) continue;
      hits++; f.hp--; f.hurt = 0.5; f.x += 1.2;
      if (f.hp > 0) { sound.boing(); continue; }
      f.out = { t: 0, v: new THREE.Vector3(6 + Math.random() * 8, 9 + Math.random() * 5, (Math.random() - 0.5) * 12) }; s.combo++; run.score += Math.round(f.G.points * Math.min(3, 1 + Math.floor(s.combo / 8) * 0.5)); sound.note(3 + (s.combo % 9), 0.13);
      if (f.kind === 'geant') { ctx.confetti.burst(from.set(C.x + f.x, 4, C.z + f.z), 80, 9, 0.6, '#ffd23f'); note(run, 'Le géant s’écroule de rire !'); }
    }
    if (!hits) s.combo = 0; else if (s.combo > 0 && s.combo % 8 === 0) note(run, `${s.combo} assaillants d’affilée !`);
  }

  Object.assign(set, attraction(ctx, {
    id: 'siege', name: 'La défense des remparts', at: [AT[0], AT[1], 2.8], label: 'Monter aux remparts', verb: 'Défendre',
    settings: [['troupe', 'Assaillants', TROUPES], ['munition', 'Munitions', MUNITIONS], ['machine', 'Machine', MACHINES], ['vagues', 'Nombre de vagues', VAGUES, 1], ['portes', 'Porte du château', PORTES, 1], ['niveau', 'Difficulté', NIVEAU, 1]],
    defis: ['vagues', 'sansfin', 'geants'].map(defi),
    gestes: () => ({ up: ctx.cour.up, down: ctx.cour.down }),
    apercu: survol(ctx, {
      refresh(key) {
        wipe(set.show); const g = (set.show = group(field)), troop = set.opt('troupe') ?? TROUPES[1 + Math.floor(Math.random() * 6)][1];
        ['pied', 'vite', 'pied', 'geant', 'tour', 'pied'].forEach((kind, i) => { const q = soldat(troop, kind, i); q.scale.setScalar(kind === 'geant' ? 3.1 : 1); q.position.set(64 + [0, 1, 0, 5, 6, 1][i], 0, 7 + [-4.5, -2, 1, 3.5, -4, 4][i]); q.rotation.y = -EAST; g.add(q); });
        const m = machine(set.opt('machine')); m.g.position.set(56, 0, 9.4); m.g.rotation.y = EAST; g.add(m.g); m.tube.rotation.x = -0.3;
        const b = projectile(set.opt('munition')[0]); b.position.set(56.2, 0.45, 7.4); g.add(b);
        applyStyle(g); set.key = key;
      },
      around: (key) => (['machine', 'munition'].includes(key) ? { x: C.x + 56.3, y: 1, z: C.z + 8.5, far: 4.6, high: 1.3, from: -0.9, span: 0.6 } : { x: C.x + 62, y: 1.9, z: C.z + 7.6, far: 11.5, high: 2.4, from: -EAST, span: 0.45 }),
      close() { wipe(set.show); set.show = null; },
    }),
  }));
  ctx.siege = { set };
  return set;
}
