// 26. Le parc gonflable : un parcours de boudins tiré au hasard, posé sur la mer.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { B, SEA, attraction, survol, partie, mount, cue, clamp, lerp, wipe } from './lieu.js';

const AT = [-11, 13], R = { x: 30, z: 300 }; // le grand parcours flotte au large, face à la baie
const PALETTES = [['Bonbon', ['#ff5d97', '#ffd23f', '#3fd0c8', '#ffffff']], ['Océan', ['#2f7fe0', '#6fd0ff', '#ffffff', '#1fb5a8']], ['Agrumes', ['#ff8a2a', '#ffd23f', '#a8d84a', '#ffffff']], ['Fraise', ['#e2372f', '#ff9ab0', '#ffffff', '#7ac86a']], ['Néon', ['#a84fff', '#3fffd0', '#ff4fb8', '#fff23f']], ['Licorne', ['#ffc0e0', '#c0d8ff', '#e0c8ff', '#fff3c0']]];
const LONG = [['Court', 9], ['Moyen', 14], ['Long', 20], ['Très long', 28], ['Marathon', 40]];
const TAILLES = [['Géants', 1.35], ['Grands', 1.15], ['Normaux', 1], ['Petits', 0.84], ['Minuscules', 0.7]];
const GLISSE = [['Bien secs', 12], ['Humides', 7], ['Mouillés', 4.2], ['Savonneux', 2.4], ['Patinoire', 1.3]];
const SAUTS = [['Lourd', 0.85], ['Normal', 1], ['Bondissant', 1.2], ['Kangourou', 1.45], ['Sur la Lune', 1.9]];
const HOULES = [['Mer d’huile', 0], ['Petite houle', 0.12], ['Houle', 0.25], ['Grosse houle', 0.42], ['Tempête', 0.65]];
const G = 17;

// Les pièces : « hx, hz » la demi-taille où l'on tient debout, « top » la hauteur du dessus.
function piece(parent, kind, k, pal, i) {
  const g = group(parent), c = (n) => paint(pal[(n + i) % 4], { rough: 0.25 }), o = { g, kind, hx: 1.7 * k, hz: 1.7 * k, top: 0.75 };
  if (kind === 'bloc') { put(g, box(3.4 * k, 1.3, 3.4 * k, 0.4), c(0), [0, 0.1, 0]); for (const s of [-1, 1]) put(g, cyl(0.18, 0.18, 3 * k, 12), c(1), [s * 1.45 * k, 0.68, 0], [1.57, 0, 0]); put(g, cyl(0.7 * k, 0.7 * k, 0.04, 24), c(2), [0, 0.76, 0]); }
  if (kind === 'rouleau') { o.hx = 2.3 * k; o.hz = 1.15 * k; o.top = 1; o.roll = group(g, 0, 0.1, 0); put(o.roll, cyl(0.95 * k, 0.95 * k, 4.6 * k, 26), c(0), [0, 0, 0], [0, 0, 1.57]); for (let n = 0; n < 6; n++) put(o.roll, box(4.62 * k, 0.1, 0.3, 0.04), c(n % 2 ? 1 : 2), [0, Math.cos(n * 1.047) * 0.93 * k, Math.sin(n * 1.047) * 0.93 * k], [n * 1.047, 0, 0]); o.top = 0.1 + 0.95 * k; }
  if (kind === 'trampo') { o.hx = o.hz = 1.5 * k; put(g, new THREE.TorusGeometry(1.5 * k, 0.45, 14, 34).rotateX(1.57), c(0), [0, 0.3, 0]); o.toile = put(g, cyl(1.45 * k, 1.45 * k, 0.06, 30), c(1), [0, 0.6, 0]); put(g, cyl(0.6 * k, 0.6 * k, 0.08, 24), c(2), [0, 0.61, 0]); o.top = 0.66; }
  if (kind === 'mobile') { o.hx = o.hz = 1.45 * k; put(g, cyl(1.5 * k, 1.35 * k, 0.9, 28), c(0), [0, 0.2, 0]); put(g, new THREE.TorusGeometry(1.4 * k, 0.16, 9, 30).rotateX(1.57), c(1), [0, 0.64, 0]); for (let n = 0; n < 3; n++) put(g, cone(0.22, 0.05, 3), c(2), [-0.6 + n * 0.6, 0.67, 0], [0, 1.57, 0]); o.top = 0.66; }
  if (kind === 'mou') { o.hx = o.hz = 1.35 * k; put(g, ball(1.45 * k, 26, 14), c(3), [0, 0.1, 0], null, [1, 0.42, 1]); for (let n = 0; n < 7; n++) put(g, ball(0.2, 9, 7), c(0), [Math.sin(n * 0.9) * 0.9 * k, 0.62 - 0.12, Math.cos(n * 0.9) * 0.9 * k], null, [1, 0.35, 1]); o.top = 0.66; }
  if (kind === 'fin') { o.hx = o.hz = 2.6; put(g, cyl(2.8, 2.8, 1, 34), c(1), [0, 0.15, 0]); put(g, new THREE.TorusGeometry(2.7, 0.25, 10, 40).rotateX(1.57), c(0), [0, 0.65, 0]); for (const s of [-1, 1]) put(g, cyl(0.32, 0.36, 4.4, 16), c(0), [s * 2.3, 2.8, 0]); put(g, new THREE.TorusGeometry(2.3, 0.33, 12, 26, Math.PI), c(2), [0, 4.9, 0]); for (let n = 0; n < 8; n++) put(g, box(0.5, 0.05, 0.5, 0.01), paint(n % 2 ? '#ffffff' : '#2b2440'), [-1.75 + n * 0.5, 0.67, 0]); o.top = 0.66; }
  if (kind === 'dalle') { o.hx = o.hz = 1.2 * k; put(g, box(2.4 * k, 0.9, 2.4 * k, 0.28), c(0), [0, 0.2, 0]); o.top = 0.65; }
  return o;
}
export function gonflable(ctx) {
  const set = {}, at = new THREE.Vector3(), v = new THREE.Vector3(), expo = group(ctx.live, -11, SEA, 31), vitrine = [];
  const monter = () => { for (const o of [...expo.children]) wipe(o); vitrine.length = 0; const pal = set.opt('palette'), k = set.opt('taille'); [['bloc', -4, -6], ['rouleau', 0.5, -2.5], ['trampo', -3.4, 1.5], ['mobile', 2, 4.5], ['mou', -2.5, 7.5], ['fin', 1, 12]].forEach(([kind, x, z], i) => { const o = piece(expo, kind, k, pal, i); o.g.position.set(x, 0, z); vitrine.push({ o, x, z, i }); }); applyStyle(expo); };
  { const sign = board('Parc gonflable', '#ff5d97', 3.6, 0.7); sign.position.set(AT[0] + 3, 2.3, AT[1] - 1); sign.rotation.y = Math.PI; ctx.live.add(sign); for (const s of [-1, 1]) put(ctx.still, cyl(0.06, 0.07, 2.2, 8), paint('#fff7ef'), [AT[0] + 3 + s * 1.5, 1.05, AT[1] - 1]); }
  const houle = (x, z, t) => set.opt('houle') * (Math.sin(x * 0.28 + t * 1.5) + Math.sin(z * 0.24 - t * 1.2)) * 0.7;
  ctx.updaters.push((dt, time) => { for (const { o, x, z, i } of vitrine) { o.g.position.set(x + (o.kind === 'mobile' ? Math.sin(time) * 1.2 : 0), houle(x, z, time) * 0.7 + Math.sin(time * 1.4 + i) * 0.04, z); if (o.roll) o.roll.rotation.x = time * 1.2; } });

  const DEFS = { parcours: ['Le grand parcours', 'Sautez de boudin en boudin jusqu’à l’arche : il change à chaque partie'], etoiles: ['Les étoiles sautées', 'Attrapez les étoiles au-dessus des boudins avant la fin du temps'], dalles: ['Le sol qui coule', 'Chaque dalle touchée s’enfonce : ne restez jamais en place'] };
  const defi = (mode) => ({
    id: `gonflable-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Sauter', freeze: true, rule: DEFS[mode][1], buttons: [{ key: 'a', label: 'Sauter' }, { key: 'x', label: 'Plonger en avant' }], arrows: { left: 'Élan à gauche', right: 'Élan à droite', up: 'Élan en avant', down: 'Freiner' },
    result: (run) => (mode === 'parcours' ? `Boudins passés : ${run.score}` : mode === 'etoiles' ? `Étoiles : ${run.score}` : `Tenue : ${run.score} s`),
    start(run) {
      ctx.rideau?.(); const s = partie(ctx, run, { fov: 58, stiff: 6 }), pal = set.opt('palette'), k = set.opt('taille'); s.ride = mount(ctx, run, new THREE.Group(), { pose: 'course' }); Object.assign(s, { list: [], v: new THREE.Vector3(), best: 0, hold: 0, yaw: Math.PI, sq: 0 });
      const add = (kind, x, z, o = {}) => { const q = piece(s.g, kind, k, pal, s.list.length); Object.assign(q, { x, z, x0: x, y: 0, dip: 0, n: s.list.length, ph: run.rand(0, 6.3) }, o); s.list.push(q); return q; };
      if (mode === 'parcours') { let x = 0, z = 0; add('bloc', 0, 0); const n = set.opt('long'); let last = ''; for (let i = 0; i < n; i++) { let kind; do kind = run.pick(['bloc', 'rouleau', 'trampo', 'mobile', 'mou']); while (kind === last && kind !== 'bloc'); const gap = (last === 'trampo' ? 6.8 : 4.6) + run.rand(0, 0.9); last = kind; x = clamp(x + run.rand(-2.6, 2.6), -9, 9); z -= gap * (0.86 + k * 0.14); add(kind, x, z); } add('fin', x, z - (last === 'trampo' ? 7.4 : 6)); run.lives = 5; }
      if (mode === 'etoiles') { for (let i = 0; i < 16; i++) add(run.pick(['bloc', 'trampo', 'mou', 'bloc', 'mobile']), (i % 4) * 4.9 - 7.3 + run.rand(-0.5, 0.5), -Math.floor(i / 4) * 4.9 + run.rand(-0.5, 0.5)); s.left = 60; s.stars = []; for (let i = 0; i < 4; i++) etoile(run); }
      if (mode === 'dalles') { const n = 6; for (let i = 0; i < n * n; i++) add('dalle', (i % n) * 2.65 * k - 6.6 * k, -Math.floor(i / n) * 2.65 * k); s.goal = 14 + set.opt('long'); }
      const f = s.list[mode === 'parcours' ? 0 : mode === 'dalles' ? 14 : 5]; s.p = new THREE.Vector3(f.x, f.top + 1, f.z); s.safe = f; s.dress();
    },
    dir(run, way) { const s = run.s, d = 2.6; if (way === 'left') s.v.x -= d; if (way === 'right') s.v.x += d; if (way === 'up') s.v.z -= d; if (way === 'down') s.v.multiplyScalar(0.3); },
    action(run) { run.s.want = 0.16; }, button(run, key) { const s = run.s; if (key !== 'x' || s.dived) return; s.dived = true; s.v.x += Math.sin(s.yaw) * 4; s.v.z += Math.cos(s.yaw) * 4; s.v.y = Math.max(s.v.y, 3.4); sound.hiss(0.2, { freq: 1200, gain: 0.15 }); },
    update(run, dt) { for (let n = Math.ceil(dt / 0.02), i = 0; i < n && !run.over && run.s; i++) bondir(run, dt / n, mode); if (!run.over) suivre(run, dt, mode); },
    stop(run) { if (!run.s) return; ctx.rideau?.(); run.s.fin(...AT, Math.PI); },
  });
  function etoile(run) { const s = run.s, free = s.list.filter((q) => !s.stars.some((t) => t.q === q) && Math.hypot(q.x - (s.p?.x ?? 99), q.z - (s.p?.z ?? 99)) > 3.5), q = run.pick(free.length ? free : s.list), g = group(s.g), sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 0.628, r = i % 2 ? 0.24 : 0.55; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } put(g, new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelSize: 0.05, bevelThickness: 0.05 }).translate(0, 0, -0.07), glow('#ffd23f', 0.8, 2)); applyStyle(g); s.stars.push({ g, q }); }
  function bondir(run, dt, mode) {
    const s = run.s, st = s.ride.steer(), p = s.p, v0 = s.v; s.t += dt; s.want = (s.want ?? 0) - dt; s.coyote = (s.coyote ?? 0) - dt;
    for (const q of s.list) { if (q.kind === 'mobile') { const nx = q.x0 + Math.sin(s.t * 1.1 + q.ph) * 2.1; q.dx = (nx - q.x) / dt; q.x = nx; } if (q.kind === 'rouleau') q.roll.rotation.x += dt * (1.3 + Math.sin(s.t * 0.5 + q.ph)); const on = s.on === q; q.dip = q.kind === 'mou' ? clamp(q.dip + (on ? dt * 0.62 : -dt * 0.5), 0, 2) : q.kind === 'dalle' ? (q.hit ? q.dip + dt * (0.75 + Math.min(1.1, s.t * 0.02)) : 0) : lerp(q.dip, on ? 0.12 : 0, Math.min(1, dt * 6)); if (q.kind === 'dalle' && q.dip > 1.9) { q.hit += dt; if (q.hit > 5) { q.hit = 0; q.dip = 0; } } q.y = houle(q.x + R.x, q.z + R.z, s.t) * 0.8 - q.dip; }
    const grip = s.on ? set.opt('glisse') : 1.7, top = 5.6, wx = st.x * top, wz = -st.y * top; v0.x += (wx - v0.x) * Math.min(1, dt * grip); v0.z += (wz - v0.z) * Math.min(1, dt * grip); if (s.on?.kind === 'rouleau') v0.z += Math.cos(s.t * 0.5 + s.on.ph) * 3 * dt + 1.6 * dt; if (Math.hypot(st.x, st.y) > 0.2) s.yaw = Math.atan2(wx, wz);
    const jump = 7.5 * Math.sqrt(set.opt('saut')); if (s.want > 0 && (s.on || s.coyote > 0)) { v0.y = jump; s.on = null; s.want = s.coyote = 0; s.sq = -0.25; sound.boing(); }
    if (s.on) { p.y = s.on.y + s.on.top; if (s.on.dx && s.on.kind === 'mobile') p.x += s.on.dx * dt; } else { v0.y -= (G / set.opt('saut') ** 0.5) * dt; p.y += v0.y * dt; } p.x += v0.x * dt; p.z += v0.z * dt;
    const under = s.list.find((q) => Math.abs(q.x - p.x) < q.hx + 0.2 && Math.abs(q.z - p.z) < q.hz + 0.2 && q.y + q.top > -0.35), h = under ? under.y + under.top : -99;
    if (s.on && under !== s.on) { if (under && Math.abs(h - p.y) < 0.5) s.on = under; else { s.on = null; s.coyote = 0.12; v0.y = 0; } }
    else if (!s.on && under && v0.y <= 0 && p.y <= h && p.y > h - 0.9) { s.dived = false; s.sq = 0.3; if (under.kind === 'trampo') { v0.y = jump * 1.42; p.y = h; sound.boing(); under.squash = 1; } else { s.on = under; v0.y = 0; sound.pop(); } s.safe = under.kind === 'dalle' ? s.safe : under; if (mode === 'parcours') { run.score = Math.max(run.score, under.n); if (under.kind === 'fin') { ctx.confetti.burst(at.set(B.x + R.x + p.x, 4, B.z + R.z + p.z), 120, 9, 0.7, '#ff5d97'); return void run.end(true, `Arrivée en ${Math.round(run.time)} s, et ${run.lives} vies en poche !`); } } if (under.kind === 'dalle' && !under.hit) under.hit = 0.01; }
    if (s.on?.kind === 'dalle' && !s.on.hit) s.on.hit = 0.01;
    if (p.y < SEA * 0 - 0.75) { sound.splash?.(); for (let i = 0; i < 50; i++) ctx.spray.emit(at.set(B.x + R.x + p.x, SEA + 0.2, B.z + R.z + p.z), v.set((Math.random() - 0.5) * 6, 4 + Math.random() * 4, (Math.random() - 0.5) * 6), '#eafaff', 1, 1); if (mode === 'dalles') return void run.end(run.score >= s.goal, run.score >= s.goal ? 'Un équilibriste !' : 'À l’eau !'); if (mode === 'parcours') { run.lives--; run.flash(); if (run.lives <= 0) return void run.end(false, 'Trempé jusqu’aux os !'); } else s.left -= 4; const q = s.safe; p.set(q.x, q.y + q.top + 1.6, q.z); v0.set(0, 0, 0); s.on = null; q.dip = 0; cue(run, mode === 'parcours' ? 'Plouf ! On repart du dernier boudin.' : 'Plouf ! Quatre secondes perdues.'); }
    if (mode === 'etoiles') for (const t of [...s.stars]) { t.g.position.set(t.q.x, t.q.y + t.q.top + 1.9, t.q.z); t.g.rotation.y = s.t * 2.4; if (Math.hypot(t.q.x - p.x, t.q.y + t.q.top + 1.9 - (p.y + 1), t.q.z - p.z) < 1.25) { run.score++; sound.star(); ctx.confetti.burst(at.set(B.x + R.x + p.x, p.y + 2, B.z + R.z + p.z), 20, 4, 0.35, '#ffd23f'); wipe(t.g); s.stars.splice(s.stars.indexOf(t), 1); etoile(run); } }
  }
  function suivre(run, dt, mode) {
    const s = run.s, p = s.p; if (!s) return; s.g.position.set(0, 0, 0);
    for (const q of s.list) { q.g.position.set(R.x + q.x, SEA + 0.5 + q.y, R.z + q.z); q.g.visible = q.dip < 1.6; q.squash = Math.max(0, (q.squash ?? 0) - dt * 3); if (q.toile) q.toile.position.y = 0.6 - Math.sin(q.squash * 9) * q.squash * 0.35; q.g.rotation.set(houle(q.z, q.x, s.t) * 0.06, 0, houle(q.x, q.z + 9, s.t) * 0.06); if (q.hit && q.kind === 'dalle') q.g.rotation.z += Math.sin(s.t * 40) * 0.03; }
    for (const t of s.stars ?? []) t.g.position.set(R.x + t.q.x, SEA + 0.5 + t.q.y + t.q.top + 1.9, R.z + t.q.z);
    s.sq = lerp(s.sq, 0, Math.min(1, dt * 7)); const r = s.ride.rider; r.speed = s.on ? Math.hypot(s.v.x, s.v.z) : 0; s.ride.place(B.x + R.x + p.x, SEA + 0.5 + p.y, B.z + R.z + p.z, s.yaw, run.time); s.ride.thing.scale.set(1 + s.sq * 0.5, 1 - s.sq, 1 + s.sq * 0.5); s.ride.thing.rotation.x = s.dived ? 0.9 : 0; if (!s.on) for (const i of [0, 1]) r.body.hand(i, (i ? 1 : -1) * 0.62, 1.4 + Math.sin(s.t * 14 + i) * 0.1, 0.1);
    if (mode === 'dalles') { s.look(R.x, 13, R.z + 7.5, R.x, -1, R.z - 6.2 * set.opt('taille')); } else { s.cx = lerp(s.cx ?? p.x, p.x, Math.min(1, dt * 4)); s.look(R.x + s.cx * 0.9, 5.9 + Math.max(0, p.y) * 0.35, R.z + p.z + 8.6, R.x + s.cx, 0.4 + Math.max(0, p.y) * 0.35, R.z + p.z - 4.2); }
    if (mode === 'etoiles') { s.left -= dt; if (s.left <= 0) return void run.end(run.score >= 14, run.score >= 14 ? 'Un ciel entier dans les poches !' : 'Les étoiles brillent encore là-haut.'); } if (mode === 'dalles') { run.score = Math.floor(s.t); if (run.score >= 90) return void run.end(true, 'La mer renonce : vous êtes insubmersible !'); }
    if (s.t < 3) cue(run, mode === 'parcours' ? 'Le stick pour courir, A pour sauter, X pour plonger plus loin.' : mode === 'etoiles' ? 'Sautez dans les étoiles !' : 'Bougez sans arrêt !'); run.status(mode === 'parcours' ? `Boudins : ${run.score} sur ${s.list.length - 1}` : mode === 'etoiles' ? `Étoiles : ${run.score}` : `Tenue : ${run.score} s`, mode === 'etoiles' ? `${Math.ceil(s.left)} s` : mode === 'dalles' ? `But : ${s.goal} s` : `${Math.round(run.time)} s`);
  }
  Object.assign(set, attraction(ctx, {
    id: 'gonflable', name: 'Le parc gonflable', at: [...AT, 2.2], label: 'Sauter sur les boudins', verb: 'S’élancer',
    settings: [['palette', 'Couleurs', PALETTES], ['long', 'Longueur', LONG, 1], ['taille', 'Taille des boudins', TAILLES, 1], ['glisse', 'Glisse', GLISSE, 1], ['saut', 'Sauts', SAUTS, 1], ['houle', 'Mer', HOULES, 1]],
    defis: ['parcours', 'etoiles', 'dalles'].map(defi), onSet: (k) => { if (k === 'palette' || k === 'taille') monter(); },
    gestes: () => ({ up: { label: 'Gonfler à la pompe', run: () => { for (let i = 0; i < 3; i++) sound.hiss(0.25, { freq: 900, gain: 0.2, delay: i * 0.4 }); ctx.say('Bien gonflé, prêt à rebondir !'); } }, down: { label: 'Un parc au hasard', run: () => { const any = (k) => { set.chosen[k] = Math.floor(Math.random() * set.lists[k].length); return set.lists[k][set.chosen[k]][0]; }, n = [any('palette'), any('taille'), any('glisse'), any('saut')]; monter(); ctx.say(`${n.join(', ')}.`); } } }),
    apercu: survol(ctx, { around: () => ({ x: B.x - 11, y: 0.6, z: B.z + 32, far: 16, high: 6.5, from: Math.PI, span: 0.9 }) }),
  }));
  monter(); void ring;
}
