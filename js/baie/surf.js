// 22. Le surf : une vraie lame qui déferle derrière vous, des figures, des bouées à frôler.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { B, SEA, attraction, survol, partie, mount, cue, clamp, lerp, wipe, cran } from './lieu.js';
import { lame, profil, TEINTES_MER } from './mer.js';

const AT = [13, 11], FAR = 190;
const HAUTEURS = [['Vaguelettes', 1.5], ['Belles vagues', 2.4], ['Grosses vagues', 3.5], ['Vagues géantes', 5], ['Vagues de légende', 7]];
const FORCES = [['Très douce', 0.7], ['Douce', 0.85], ['Normale', 1], ['Puissante', 1.25], ['Déchaînée', 1.5]];
const PLANCHES = [['Coucher de soleil', ['#ff7a45', '#ffd23f', '#fff7ef']], ['Requin', ['#6a7f95', '#ffffff', '#e2475f']], ['Pastèque', ['#3fae5a', '#ff5d6c', '#1f2a2a']], ['Zèbre', ['#ffffff', '#2b2440', '#ffc531']], ['Étoile de mer', ['#ff9ac0', '#ff5d97', '#ffe08a']], ['Éclair', ['#2f6fe8', '#ffe14a', '#ffffff']]];
const MERS = [['Lagon', 'lagon'], ['Océan', 'ocean'], ['Émeraude', 'emeraude'], ['Couchant', 'couchant'], ['Nuit', 'nuit']];
const TEMPS = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 minute 30', 90], ['2 minutes', 120]];
const NOTES = [['Débutant', 0.6], ['Amateur', 0.8], ['Confirmé', 1], ['Expert', 1.25], ['Champion', 1.5]];
const FIGURES = { left: ['Vrille à gauche', 150], right: ['Vrille à droite', 150], up: ['Salto', 260], down: ['Planche attrapée', 200] };

export function makePlanche([a, b, c], parent = new THREE.Group()) {
  const g = group(parent), M = (t) => paint(t, { rough: 0.2 });
  put(g, ball(1, 30, 14), M(a), [0, 0, 0], null, [0.3, 0.045, 1.15]); put(g, ball(1, 24, 12), M(b), [0, 0.012, 0], null, [0.1, 0.045, 1.1]); put(g, ball(1, 24, 12), M(c), [0, 0.014, 0.45], null, [0.25, 0.042, 0.14]); put(g, ball(1, 24, 12), M(b), [0, 0.013, -0.5], null, [0.27, 0.042, 0.1]);
  for (const s of [-1, 0, 1]) put(g, cone(0.07, 0.2, 4), M(c), [s * 0.14, -0.1, -0.85 + Math.abs(s) * 0.12], [Math.PI + 0.3, 0, 0], [0.25, 1, 1]);
  return g;
}
export function surf(ctx) {
  const set = {}, wood = paint('#9a6a3c', { rough: 0.95 });
  // Le râtelier de planches, sur le sable.
  const rack = group(ctx.live, AT[0] + 3.6, 0, AT[1] - 4.4, -0.35);
  for (const x of [-1.9, 1.9]) put(rack, cyl(0.07, 0.08, 1.9, 8), wood, [x, 0.95, 0]); put(rack, cyl(0.05, 0.05, 3.8, 8), wood, [0, 1.3, 0], [0, 0, 1.57]);
  const stand = group(rack); ctx.solid(AT[0] + 3.6, AT[1] - 4.4, { hw: 2.1, hd: 0.5, tall: 1.5 });
  const ranger = () => { for (const o of [...stand.children]) wipe(o); PLANCHES.forEach(([, c], i) => { const g = makePlanche(c, stand); g.position.set(-1.55 + i * 0.62, 1.05, 0.14); g.rotation.set(-Math.PI / 2 + 0.12, 0, 0); if (i === (set.chosen?.planche ?? 0)) { g.position.y = 1.32; g.scale.setScalar(1.12); } }); applyStyle(stand); };
  { const sign = board('Surf', '#ff7a45', 2, 0.6); sign.position.set(AT[0] + 3.6, 2.75, AT[1] - 4.4); sign.rotation.y = -0.35; ctx.live.add(sign); }

  const DEFS = { libre: ['Les figures', 'Montez en haut de la vague pour décoller, puis choisissez une figure en l’air'], ecume: ['Devant l’écume', 'Restez devant la vague qui se brise : montez et descendez pour prendre de la vitesse'], bouees: ['Le slalom', 'Passez entre les bouées, en haut ou en bas de la vague'] };
  const defi = (mode) => ({
    id: `surf-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Sauter', freeze: true, rule: DEFS[mode][1],
    buttons: [{ key: 'a', label: 'Sauter' }, { key: 'x', label: 'Virage serré' }], arrows: { left: 'Vrille à gauche', right: 'Vrille à droite', up: 'Salto', down: 'Planche attrapée' },
    result: (run) => (mode === 'ecume' ? `Distance : ${run.score} m` : mode === 'bouees' ? `Portes franchies : ${run.score}` : `Points : ${run.score}`),
    start(run) {
      ctx.rideau?.();
      const s = partie(ctx, run, { fov: 62, stiff: 6, ciel: { couchant: { dusk: 0.75, night: 0 }, nuit: { dusk: 1, night: 1 } }[set.opt('mer')] }), high = set.opt('hauteur'), thing = new THREE.Group();
      s.wave = lame(high, TEINTES_MER[set.opt('mer')]); s.g.add(s.wave.mesh); s.wave.mesh.position.set(0, SEA, FAR); s.plank = makePlanche(set.opt('planche'), thing); s.plank.scale.setScalar(1.1);
      s.ride = mount(ctx, run, thing, { pose: 'surf', seat: [0, 0.05, 0], turn: Math.PI / 2 });
      Object.assign(s, { high, x: 0, run0: 0, speed: 9, u: 0.42, vu: 0, foam: -26, air: 0, vy: 0, y: 0, spin: 0, flip: 0, done: [], gates: [], next: 26, combo: 1, left: set.opt('temps'), hurt: 0, dist: 0 }); run.lives = 3; s.dress();
    },
    dir(run, way) { const s = run.s; if (s.air > 0 && !s.trick) { const [name, pts] = FIGURES[way]; s.trick = { way, t: 0 }; s.gain = pts; cue(run, `${name} !`); sound.note(8, 0.15); } },
    action(run) { const s = run.s; if (s.air > 0 || s.hurt > 0) return; decoller(s, 0.75); },
    button(run, key) { const s = run.s; if (key !== 'x' || s.air > 0) return; s.vu = s.u > 0.4 ? -2.4 : 2.4; s.speed += 1.4; gerbe(s, 16); sound.hiss(0.25, { freq: 2200, gain: 0.16 }); if (mode === 'libre') run.score += 20; },
    update(run, dt) { glisser(run, dt, mode); },
    stop(run) { if (!run.s) return; ctx.rideau?.(); run.s.fin(AT[0], AT[1], Math.PI); },
  });
  const at = new THREE.Vector3(), v = new THREE.Vector3();
  const world = (s, x, u) => { const k = profil(u); return [x, SEA + s.high * k, FAR - u * s.high * 3.1 - k * k * s.high * 0.45]; };
  function gerbe(s, n, c = '#ffffff') { const [x, y, z] = world(s, s.sx ?? 0, s.u); for (let i = 0; i < n; i++) ctx.spray.emit(at.set(B.x + x - 0.4, y + 0.1, B.z + z), v.set(-3 - Math.random() * 4, 2 + Math.random() * 4, (Math.random() - 0.3) * 4), c, 0.8, 1); }
  function decoller(s, k) { s.air = 0.01; s.vy = (4.4 + s.high * 0.75 + s.speed * 0.16) * (0.55 + 0.6 * clamp(1 - s.u, 0, 1)) * k; s.y = 0; s.trick = null; s.spin = s.flip = 0; gerbe(s, 20); sound.splash?.(); }
  function glisser(run, dt, mode) {
    const s = run.s, st = s.ride.steer(), force = set.opt('force'), skill = set.opt('note'); s.t += dt; s.hurt = Math.max(0, s.hurt - dt);
    // « u » : 0 en haut de la lame, 1 au pied. Descendre donne de la vitesse, rester en haut en coûte.
    const calm = s.hurt > 0 ? 0.3 : 1;
    if (s.air <= 0) {
      s.vu += (-st.y * 3.4 * calm - s.vu * 2.6) * dt; s.u += s.vu * dt; s.speed += ((s.vu > 0 ? s.vu * 5.5 : s.vu * 1.6) - (s.speed - 9.5) * 0.38 + st.x * 1.6) * dt; s.speed = clamp(s.speed, 3.5, 19);
      if (s.u < 0.02) { if (s.vu < -0.55 && s.hurt <= 0) decoller(s, clamp(-s.vu * 0.75, 0.6, 1.25)); s.u = 0.02; s.vu = 0; } if (s.u > 0.98) { s.u = 0.98; s.vu = 0; }
    } else {
      s.air += dt; s.y += s.vy * dt; s.vy -= 11.5 * dt; const c = s.trick ? null : cran(s, st); if (c) run.def.dir(run, c);
      if (s.trick) { s.trick.t += dt; const k = Math.min(1, s.trick.t / 0.72), e = k * k * (3 - 2 * k); if (s.trick.way === 'left') s.spin = e * 6.283; if (s.trick.way === 'right') s.spin = -e * 6.283; if (s.trick.way === 'up') s.flip = -e * 6.283; if (s.trick.way === 'down') s.grab = Math.sin(k * Math.PI); }
      if (s.y <= 0 && s.vy < 0) { const clean = !s.trick || s.trick.t > 0.58; s.air = 0; s.y = 0; s.u = 0.12; s.vu = 1.2; gerbe(s, 26); if (s.trick && clean) { s.combo = s.last === s.trick.way ? 1 : Math.min(5, s.combo + 1); s.last = s.trick.way; const pts = Math.round(s.gain * s.combo * (0.8 + s.high * 0.08)); run.score += mode === 'libre' ? pts : 0; s.speed += 2; cue(run, `Réception parfaite ! + ${pts}`); sound.star(); ctx.confetti.burst(at.set(B.x + s.ride.thing.position.x - B.x, 3, s.ride.thing.position.z), 26, 5, 0.4, '#ffd23f'); } else if (s.trick) tomber(run, 'Réception ratée !'); s.trick = null; s.spin = s.flip = 0; s.grab = 0; }
    }
    // L'écume rattrape le surfeur ; sa vitesse suit la force choisie et le temps qui passe.
    const chase = (8.2 + Math.min(4, s.t * 0.055 * skill)) * (0.72 + force * 0.3), rel = s.speed - chase; s.foam = clamp(s.foam - rel * dt, -34, 6); s.dist += s.speed * dt; s.wave.uniforms.slide.value = s.dist; s.wave.uniforms.time.value = s.t; s.wave.uniforms.foam.value = s.foam - 2;
    if (s.foam > -1.2 && s.hurt <= 0) { tomber(run, 'L’écume vous rattrape !'); s.foam = -22; s.speed = 11; }
    const sx = (s.sx = lerp(s.sx ?? 0, clamp(rel * 0.5, -4, 4), dt * 2)), [x, y, z] = world(s, sx, s.u), lean = s.air > 0 ? 0 : clamp(s.vu * 0.5, -0.8, 0.8), steep = s.air > 0 ? 0 : (1 - Math.abs(s.u - 0.35)) * 0.55;
    s.ride.place(B.x + x, y + s.y + 0.06, B.z + z, Math.PI / 2, run.time); const th = s.ride.thing; th.rotation.set(0, Math.PI / 2 + lean * 0.9 + s.spin, 0, 'YXZ'); th.rotateX(s.flip + (s.air > 0 ? -0.2 : lean * 0.15)); th.rotateZ(-steep * 0.6 + (s.hurt > 0 ? Math.sin(s.t * 30) * 0.25 : 0));
    if (s.grab) s.ride.rider.body.hand?.(1, 0.2, 0.25, 0.3);
    if (s.air <= 0) { if (Math.random() < dt * 40) gerbe(s, 1 + Math.round(Math.abs(s.vu) * 2)); if (Math.random() < dt * 3) sound.hiss(0.3, { freq: 900 + s.speed * 60, gain: 0.05 }); }
    const k = s.high; s.look(x - 3.4 - k * 0.4, SEA + 1.9 + k * 0.95 + s.y * 0.45, z - 4.9 - k * 1.2, x + 2.6, SEA + 0.5 + k * 0.42 + s.y * 0.6, z + 0.6);
    if (mode === 'bouees') portes(run, dt);
    else s.left -= dt;
    if (mode === 'ecume') run.score = Math.round(s.dist);
    if (run.lives <= 0) return void run.end(false, 'La mer a gagné cette manche.');
    if (s.left <= 0) { const goal = mode === 'libre' ? 1400 * skill * (set.opt('temps') / 45) : 0; return void run.end(run.score >= goal, run.score >= goal ? 'La plage vous acclame !' : 'Encore quelques figures, et ce sera gagné.'); }
    if (s.air <= 0 && s.hurt <= 0 && s.t < 5) cue(run, 'Stick en bas pour accélérer, en haut pour décoller.'); else if (s.foam > -8) cue(run, 'L’écume arrive : descendez !');
    run.status(mode === 'libre' ? `Points : ${run.score} · Série : × ${s.combo}` : mode === 'ecume' ? `Distance : ${run.score} m` : `Portes : ${run.score} sur ${s.total}`, mode === 'bouees' ? `Écume à ${Math.max(0, Math.round(-s.foam))} m` : `${Math.ceil(s.left)} s · Écume à ${Math.max(0, Math.round(-s.foam))} m`);
  }
  function tomber(run, text) { const s = run.s; run.lives--; run.flash(); s.hurt = 1.4; s.combo = 1; s.speed = Math.max(7, s.speed - 4); sound.splash?.(); gerbe(s, 50); cue(run, text); }
  function portes(run, dt) {
    const s = run.s; s.total ??= Math.round(set.opt('temps') / 3); s.made ??= 0;
    while (s.gates.length < 4 && s.made < s.total) { s.made++; s.next += run.rand(17, 24) / set.opt('note') ** 0.4; const u = run.pick([0.16, 0.3, 0.5, 0.72]), g = group(s.g); for (const e of [-1, 1]) { put(g, ball(0.34, 14, 10), paint(e < 0 ? '#ff5d3a' : '#ffd23f', { rough: 0.3 }), [0, 0, e * 1.5]); put(g, cyl(0.03, 0.03, 1.3, 6), paint('#ffffff'), [0, 0.8, e * 1.5]); put(g, cone(0.2, 0.4, 3), paint(e < 0 ? '#ff5d3a' : '#ffd23f'), [0, 1.3, e * 1.5 + 0.15], [1.57, 0, 0], [0.2, 1, 1]); } applyStyle(g); s.gates.push({ g, d: s.next, u }); }
    for (const q of [...s.gates]) { const dx = q.d - s.dist, [x, y, z] = world(s, dx, q.u); q.g.position.set(x, y, z); q.g.visible = dx < 70; const slope = Math.atan2(world(s, 0, q.u - 0.05)[1] - world(s, 0, q.u + 0.05)[1], world(s, 0, q.u - 0.05)[2] - world(s, 0, q.u + 0.05)[2]); q.g.rotation.x = -slope; if (dx > s.sx) continue; const good = s.air <= 0 && Math.abs(q.u - s.u) * s.high * 3.3 < 1.75; if (good) { run.score++; s.speed += 1.2; sound.note(4 + (run.score % 10), 0.16); ctx.confetti.burst(at.set(B.x + x, y + 1, B.z + z), 18, 4, 0.35, '#ffd23f'); } else { sound.click(0.5); cue(run, 'Porte manquée.'); } wipe(q.g); s.gates.splice(s.gates.indexOf(q), 1); }
    if (s.made >= s.total && !s.gates.length) run.end(run.score >= s.total * 0.6, run.score >= s.total * 0.85 ? 'Un slalom magnifique !' : run.score >= s.total * 0.6 ? 'Joli parcours !' : 'Les bouées vous échappent encore.');
  }
  // L'aperçu : la vague choisie roule au large, la planche choisie en gros plan.
  let demo = null; const vue = survol(ctx, { around: (key) => (key === 'planche' ? { x: B.x + AT[0] + 3.6, y: 1.25, z: B.z + AT[1] - 4.4, far: 4.4, high: 0.7, from: -0.35, span: 0.35 } : { x: B.x + 6, y: 1.5, z: B.z + FAR - 2, far: 22, high: 5, from: Math.PI - 0.5, span: 0.35 }), close: () => { wipe(demo?.g); demo = null; ctx.ciels.delete('surf'); } });
  const montrer = () => { if (!demo) return; const g = demo.g; for (const o of [...g.children]) wipe(o); demo.high = set.opt('hauteur'); demo.wave = lame(demo.high, TEINTES_MER[set.opt('mer')]); g.add(demo.wave.mesh); demo.wave.mesh.position.set(0, SEA, FAR); demo.plank = makePlanche(set.opt('planche'), g); demo.plank.scale.setScalar(1.6); applyStyle(demo.plank); const c = { couchant: { dusk: 0.75, night: 0 }, nuit: { dusk: 1, night: 1 } }[set.opt('mer')]; if (c) ctx.ciels.set('surf', c); else ctx.ciels.delete('surf'); };
  ctx.updaters.push((dt, time) => { for (const w of [demo?.wave]) if (w) { demo.d = (demo.d ?? 0) + dt * 9 * set.opt('force'); w.uniforms.time.value = time; w.uniforms.slide.value = demo.d; w.uniforms.foam.value = -9 + Math.sin(time * 0.5) * 3; const u = 0.35 + Math.sin(time * 1.3 * set.opt('force')) * 0.25, [x, y, z] = world({ high: demo.high }, 6, u); demo.plank.position.set(x, y + 0.1, z); demo.plank.rotation.set(0, Math.PI / 2 + Math.cos(time * 1.3) * 0.4, -0.35); } });
  Object.assign(set, attraction(ctx, {
    id: 'surf', name: 'Le surf', at: [...AT, 2], label: 'Prendre une planche', verb: 'Surfer',
    settings: [['hauteur', 'Hauteur des vagues', HAUTEURS, 2], ['force', 'Force', FORCES, 2], ['planche', 'Planche', PLANCHES], ['mer', 'Mer et lumière', MERS], ['temps', 'Durée', TEMPS, 1], ['note', 'Niveau', NOTES, 1]],
    defis: ['libre', 'ecume', 'bouees'].map(defi), onSet: (k) => { if (k === 'planche') ranger(); montrer(); },
    gestes: () => ({ up: { label: 'Farter la planche', run: () => { sound.hiss(0.5, { freq: 1500, gain: 0.12 }); ctx.say('La planche est prête à glisser.'); } }, down: { label: 'Une vague au hasard', run: () => { const any = (k) => { set.chosen[k] = Math.floor(Math.random() * set.lists[k].length); return set.lists[k][set.chosen[k]][0]; }; const n = [any('hauteur'), any('mer'), any('planche')]; ranger(); montrer(); ctx.say(`${n.join(', ')}.`); } } }),
    apercu: { ...vue, open(q) { demo = { g: group(ctx.live) }; montrer(); vue.open(q); } },
  }));
  ranger(); void ring; void glow; void box;
}
