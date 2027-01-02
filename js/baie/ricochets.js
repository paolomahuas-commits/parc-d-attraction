// 24. Les ricochets : on vise, on lance, puis l'on relance le galet à chaque rebond.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { B, SEA, attraction, survol, partie, mount, cue, jauge, clamp, lerp, wipe, sol } from './lieu.js';

const AT = [30, 15.5];
const GALETS = [['Galet plat', 'plat'], ['Galet doré', 'or'], ['Cœur', 'coeur'], ['Étoile', 'etoile'], ['Biscuit', 'biscuit'], ['Galet arc-en-ciel', 'arc']];
const MERS = [['Miroir', 0], ['Petites rides', 0.25], ['Clapot', 0.5], ['Vagues', 0.8], ['Forte houle', 1.15]];
const VENTS = [['Aucun', 0], ['Brise de gauche', -1.2], ['Brise de droite', 1.2], ['Grand vent de gauche', -2.8], ['Grand vent de droite', 2.8]];
const RIVAUX = [['Un enfant', 4], ['Une promeneuse', 6], ['Un pêcheur', 9], ['Le gardien du phare', 13], ['La légende de la baie', 18]];
const LANCERS = [['Trois', 3], ['Cinq', 5], ['Sept', 7], ['Dix', 10], ['Quinze', 15]];

export function galet(kind, parent = new THREE.Group()) {
  const g = group(parent), gris = paint('#8f9aac', { rough: 0.5 });
  const plat = (shape, pair) => put(g, new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.025), pair, [0, 0, 0], [Math.PI / 2, 0, 0]);
  if (kind === 'coeur') { const s = new THREE.Shape(); s.moveTo(0, -0.17); s.bezierCurveTo(-0.3, 0.02, -0.17, 0.24, 0, 0.1); s.bezierCurveTo(0.17, 0.24, 0.3, 0.02, 0, -0.17); plat(s, paint('#ff5d97', { rough: 0.3 })); }
  else if (kind === 'etoile') { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, r = i % 2 ? 0.1 : 0.22; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } plat(s, paint('#ff9a4a', { rough: 0.6 })); }
  else if (kind === 'biscuit') { put(g, cyl(0.19, 0.2, 0.07, 22), paint('#d99a52', { rough: 1 })); for (let i = 0; i < 9; i++) put(g, ball(0.028), paint('#4a2a18'), [Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.035, Math.cos(i * 2.4) * 0.05 * Math.sqrt(i)]); }
  else { put(g, ball(0.2, 20, 12), kind === 'or' ? paint('#ffc531', { rough: 0.15, metal: 0.8 }) : gris, [0, 0, 0], null, [1, 0.28, 0.85]); if (kind === 'arc') ['#ff5d6c', '#ffc531', '#2fbf6a', '#3f8fe8', '#8b4fe0'].forEach((c, i) => put(g, new THREE.TorusGeometry(0.17 - i * 0.032, 0.016, 6, 26).rotateX(1.57), paint(c, { rough: 0.3 }), [0, 0.035 + i * 0.005, 0], null, [1, 1, 0.85])); else put(g, ball(0.201, 20, 12), paint('#dfe6f0', { rough: 0.5 }), [0, 0.003, 0], null, [0.24, 0.285, 0.86]); }
  return g;
}
export function ricochets(ctx) {
  const set = {}, at = new THREE.Vector3(), v = new THREE.Vector3(), tas = group(ctx.live, AT[0] - 2.3, sol(AT[0] - 2.3, AT[1] - 1), AT[1] - 1);
  for (let i = 0; i < 26; i++) put(ctx.still, ball(0.2, 9, 6), ctx.rock[i % 3], [AT[0] - 2.3 + Math.sin(i * 2.4) * 0.13 * Math.sqrt(i), sol(AT[0], AT[1]) + 0.08 + Math.max(0, 0.3 - i * 0.02), AT[1] - 1 + Math.cos(i * 2.4) * 0.13 * Math.sqrt(i)], [0, i, 0], [1, 0.45, 0.8]);
  { const sign = board('Ricochets', '#8b4fc4', 2.6, 0.6); sign.position.set(AT[0] + 2.8, 2.1, AT[1] - 2); sign.rotation.y = Math.PI; ctx.live.add(sign); for (const s of [-1, 1]) put(ctx.still, cyl(0.05, 0.06, 2, 8), paint('#9a6a3c'), [AT[0] + 2.8 + s, 1, AT[1] - 2]); }
  const montre = () => { wipe(tas.children[0]); const g = galet(set.opt('galet'), tas); g.position.y = 0.55; g.scale.setScalar(1.7); applyStyle(g); };
  ctx.updaters.push((dt, time) => { tas.rotation.y = time * 0.8; });
  const DEFS = { record: ['Le plus de rebonds', 'Visez, lancez, puis appuyez sur A à chaque rebond pour relancer le galet'], cibles: ['Les bouées-cibles', 'Faites rebondir le galet dans les anneaux flottants'], concours: ['Le concours', 'Chacun son tour contre votre rival : le plus de rebonds l’emporte'] };
  const defi = (mode) => ({
    id: `ricochets-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Lancer', freeze: true, rule: DEFS[mode][1], buttons: [{ key: 'a', label: 'Lancer, relancer' }], arrows: { left: 'Viser à gauche', right: 'Viser à droite', up: 'Plus tendu', down: 'Plus haut' },
    result: (run) => (mode === 'cibles' ? `Cibles : ${run.score}` : mode === 'record' ? `Meilleur lancer : ${run.score} rebonds` : `Vous : ${run.score} · Rival : ${run.s?.rival ?? 0}`),
    start(run) {
      const s = partie(ctx, run, { fov: 54, stiff: 5 }); Object.assign(s, { phase: 'vise', yaw: 0, slope: 0.11, n: 0, hops: 0, rival: 0, rings: [], targets: [], total: set.opt('lancers'), turn: 0 });
      s.ride = mount(ctx, run, new THREE.Group(), { pose: 'idle' });
      s.fleche = group(s.g); for (let i = 0; i < 9; i++) put(s.fleche, ball(0.1 - i * 0.005, 9, 7), glow('#ffcf3a', 1, 2.2), [0, 0, 1.4 + i * 0.9]); put(s.fleche, cone(0.28, 0.6, 4), glow('#ffcf3a', 1, 2.2), [0, 0, 10], [1.57, 0, 0]);
      if (mode === 'concours') { s.foe = new Visitor(s.g, { scale: 1.08 }); s.foe.group.position.set(AT[0] + 2.4, sol(AT[0] + 2.4, AT[1]), AT[1] - 0.2); }
      if (mode === 'cibles') for (let i = 0; i < 6; i++) { const q = group(s.g, AT[0] + run.rand(-14, 8) * (0.5 + i * 0.14), SEA + 0.08, 30 + i * 8.5), r = 2.9 - i * 0.08; put(q, ring(r, 0.26, 40), paint(i % 2 ? '#ff5d6c' : '#ffc531', { rough: 0.35 })); for (let k = 0; k < 8; k++) put(q, box(0.3, 0.55, 0.62, 0.05), paint('#ffffff'), [Math.sin(k * 0.785) * r, 0, Math.cos(k * 0.785) * r], [0, k * 0.785, 0]); s.targets.push({ q, r, x: q.position.x, z: q.position.z }); }
      s.dress(); pret(run);
    },
    dir(run, way) { const s = run.s; if (s.phase !== 'vise') return; if (way === 'left') s.yaw += 0.07; if (way === 'right') s.yaw -= 0.07; if (way === 'up') s.slope = Math.max(0.05, s.slope - 0.025); if (way === 'down') s.slope = Math.min(0.26, s.slope + 0.025); },
    action(run) { appui(run); }, button() {}, update(run, dt) { jouer(run, dt, mode); },
    stop(run) { if (!run.s) return; jauge(run, null); run.s.fin(AT[0], AT[1] - 0.5, 0); },
  });
  function pret(run) { const s = run.s; s.phase = 'vise'; s.force = 0; s.clock = 0; s.stone && wipe(s.stone); s.stone = null; s.hops = 0; }
  function lancer(run, yaw, power, slope, x = AT[0], auto = null) {
    const s = run.s; s.stone = galet(set.opt('galet'), s.g); s.stone.scale.setScalar(1.9); applyStyle(s.stone); const k = 15 + power * 13; s.p = new THREE.Vector3(x + 0.4, 0.75, AT[1] + 0.5); s.v = new THREE.Vector3(Math.sin(yaw) * k, -k * slope * 0.5 + 0.6, Math.cos(yaw) * k); s.phase = 'vol'; s.hops = 0; s.press = -9; s.auto = auto; s.clock = 0; sound.hiss(0.35, { freq: 1600, gain: 0.18 });
  }
  function appui(run) {
    const s = run.s;
    if (s.phase === 'vise') { s.phase = 'force'; s.clock = 0; sound.click(1); return; }
    if (s.phase === 'force') { const good = 1 - Math.min(1, Math.abs(s.force - 0.78) / 0.78); s.swing = 1; jauge(run, null); lancer(run, s.yaw, 0.25 + good * 0.75, s.slope); return; }
    if (s.phase === 'vol' && !s.auto) { if (s.t - s.press > 0.22) s.press = s.t; }
  }
  // Le galet compte s'il rebondit dans l'anneau ou s'il le traverse au ras de l'eau.
  function dansAnneau(run, mode) {
    const s = run.s;
    if (mode === 'cibles') for (const q of [...s.targets]) if (Math.hypot(q.x - s.p.x, q.z - s.p.z) < q.r) { run.score++; sound.star(); ctx.confetti.burst(at.set(B.x + q.x, 1, B.z + q.z), 46, 6, 0.5, '#ffd23f'); wipe(q.q); s.targets.splice(s.targets.indexOf(q), 1); cue(run, 'Dans l’anneau !'); }
  }
  function rebond(run, mode) {
    const s = run.s, off = s.t - s.press, close = s.auto ? run.random() < s.auto : off < 0.2, calm = 1 - set.opt('mer') * 0.07 * (0.6 + run.random() * 0.8), keep = (close ? 0.93 : 0.77) * calm;
    s.hops++; s.v.x *= keep; s.v.z *= keep; s.v.y = Math.min(5.2, Math.abs(s.v.y) * (close ? 0.8 : 0.58) + (close ? 0.75 : 0.1)); s.p.y = SEA + 0.07; s.press = -9; sound.hiss(0.12, { freq: 1900, gain: 0.25 }); sound.note(Math.min(20, 3 + s.hops), close ? 0.2 : 0.1);
    const r = group(s.g, s.p.x, SEA + 0.06, s.p.z); r.add(new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 40).rotateX(-1.57), new THREE.MeshBasicMaterial({ color: close ? '#ffe98a' : '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }))); s.rings.push({ r, t: 0 });
    for (let i = 0; i < 12; i++) ctx.spray.emit(at.set(B.x + s.p.x, SEA + 0.1, B.z + s.p.z), v.set((Math.random() - 0.5) * 2.5, 1.5 + Math.random() * 2, (Math.random() - 0.3) * 3), close ? '#fff3b0' : '#eafaff', 0.7, 0.8);
    if (!s.auto) cue(run, close ? 'Parfaitement relancé !' : s.hops < 3 ? 'Appuyez sur A quand le galet touche l’eau.' : 'Encore !');
    dansAnneau(run, mode);
    if (Math.hypot(s.v.x, s.v.z) < 4.6) couler(run, mode);
  }
  function couler(run, mode) {
    const s = run.s; s.phase = 'fin'; s.clock = 1.5; sound.splash?.(); wipe(s.stone); s.stone = null;
    for (let i = 0; i < 24; i++) ctx.spray.emit(at.set(B.x + s.p.x, SEA + 0.1, B.z + s.p.z), v.set((Math.random() - 0.5) * 2, 2.5 + Math.random() * 3, (Math.random() - 0.5) * 2), '#ffffff', 0.9, 0.9);
    if (s.auto) { s.rival += s.hops; cue(run, `Rival : ${s.hops} rebonds.`); } else { if (mode === 'record') run.score = Math.max(run.score, s.hops); if (mode === 'concours') run.score += s.hops; cue(run, s.hops > 11 ? `${s.hops} rebonds, magnifique !` : `${s.hops} rebonds.`); if (s.hops > 9) ctx.ola?.(2); }
  }
  function jouer(run, dt, mode) {
    const s = run.s, st = s.ride.steer(), x = AT[0], z = AT[1], y = sol(x, z); s.t += dt; s.clock += s.phase === 'fin' ? -dt : dt; s.swing = Math.max(0, (s.swing ?? 0) - dt * 2.2);
    s.ride.place(B.x + x, y, B.z + z, s.yaw, run.time); const h = s.ride.rider.body, sw = s.swing; h.hand(1, 0.45 - sw * 0.1, 0.8 + sw * 0.25, s.phase === 'force' ? -0.45 : sw > 0 ? 0.6 * Math.cos(sw * 2) + 0.1 : 0.1); if (s.phase === 'force') h.posture(0.82, 0, 0.18, 0.5, 0.1);
    for (const o of [...s.rings]) { o.t += dt; o.r.scale.setScalar(0.3 + o.t * 2.6); o.r.children[0].material.opacity = Math.max(0, 0.9 - o.t * 0.7); if (o.t > 1.3) { wipe(o.r); s.rings.splice(s.rings.indexOf(o), 1); } }
    for (const q of s.targets) q.q.position.y = SEA + 0.08 + Math.sin(s.t * 1.5 + q.x) * 0.06 * (1 + set.opt('mer') * 2);
    s.fleche.visible = s.phase === 'vise' || s.phase === 'force'; s.fleche.position.set(x, 0.5, z); s.fleche.rotation.y = s.yaw; s.fleche.children.forEach((o, i) => (o.position.y = Math.max(-0.75, 0.3 - (1.4 + i * 0.9) * s.slope)));
    if (s.phase === 'vise') { s.yaw = clamp(s.yaw - st.x * dt * 0.9, -0.95, 0.7); s.slope = clamp(s.slope - st.y * dt * 0.12, 0.05, 0.26); cue(run, 'Visez avec le stick, puis appuyez sur A.'); }
    if (s.phase === 'force') { s.force = 0.5 - Math.cos(s.clock * 3.4) * 0.5; jauge(run, s.force, [0.68, 0.88]); cue(run, 'Lancez dans la zone verte !'); }
    if (s.phase === 'vol') {
      s.v.y -= 9 * dt; s.v.x -= 0; s.v.x += -set.opt('vent') * dt; s.p.addScaledVector(s.v, dt); s.stone.position.copy(s.p); s.stone.rotation.y += dt * 26; if (s.hops && s.p.y < 0.85) dansAnneau(run, mode); const wave = SEA + Math.sin(s.p.z * 0.5 + s.t * 2) * 0.13 * set.opt('mer');
      if (s.p.y <= wave + 0.06 && s.v.y < 0) { if (s.p.z < 19 && s.hops === 0 && s.v.y < -4.5) couler(run, mode); else rebond(run, mode); }
    }
    if (s.phase === 'fin' && s.clock <= 0) {
      if (mode === 'concours' && !s.auto) { lancer(run, run.rand(-0.35, 0.3), 0.8, 0.1, x + 2.4, clamp(0.35 + set.opt('rival') * 0.033, 0, 0.96)); }
      else { s.auto = null; s.n++; if (s.n >= s.total || (mode === 'cibles' && !s.targets.length)) { const win = mode === 'cibles' ? run.score >= Math.min(5, Math.ceil(s.total * 0.6)) : mode === 'record' ? run.score >= 10 : run.score > s.rival; return void run.end(win, mode === 'concours' ? (win ? 'Votre rival s’incline !' : run.score === s.rival ? 'Égalité parfaite !' : 'Le rival a le bras plus sûr.') : win ? 'Le roi du ricochet !' : 'Le galet a coulé trop tôt.'); } pret(run); }
    }
    if (s.phase === 'vol' && s.hops > 0) { const dz = s.p.z; s.look(s.p.x + 2.6, 1.35, dz - 4.8, s.p.x - 0.6, SEA + 0.35, dz + 3.5); } else if (s.phase !== 'fin') s.look(x - Math.sin(s.yaw) * 4.6 - 1.5, 2.7, z - Math.cos(s.yaw) * 4.6, x + Math.sin(s.yaw) * 10, 0.2, z + Math.cos(s.yaw) * 10);
    run.status(mode === 'cibles' ? `Cibles : ${run.score} sur 6` : mode === 'record' ? `Record : ${run.score}` : `Vous : ${run.score} · Rival : ${s.rival}`, s.phase === 'vol' ? `Rebonds : ${s.hops}` : `Lancer ${Math.min(s.total, s.n + 1)} sur ${s.total}`);
  }
  Object.assign(set, attraction(ctx, {
    id: 'ricochets', name: 'Les ricochets', at: [...AT, 2.2], label: 'Ramasser un galet', verb: 'Lancer',
    settings: [['galet', 'Galet', GALETS], ['mer', 'Mer', MERS, 1], ['vent', 'Vent', VENTS], ['rival', 'Rival', RIVAUX, 2], ['lancers', 'Lancers', LANCERS, 1]],
    defis: ['record', 'cibles', 'concours'].map(defi), onSet: (k) => { if (k === 'galet') montre(); },
    gestes: () => ({ up: { label: 'Siffler les mouettes', run: () => { sound.whistle?.('bouche'); ctx.say('Les mouettes répondent.'); } }, down: { label: 'Un galet au hasard', run: () => { set.chosen.galet = Math.floor(Math.random() * GALETS.length); montre(); ctx.say(`${GALETS[set.chosen.galet][0]}.`); } } }),
    apercu: survol(ctx, { around: () => ({ x: B.x + AT[0] - 2.3, y: 0.05, z: B.z + AT[1] - 1, far: 2.1, high: 1.1, from: Math.PI, span: 0.8 }) }),
  }));
  montre(); void lerp;
}
