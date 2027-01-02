// Dix énigmes de plus pour l'évasion (proposition 4). Même contrat que dans « enigmes.js ».
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, ring } from '../park/kit.js';
import { t } from '../fete/langue.js';
import { pierre, fut } from './lieu.js';
import { parchemin } from './enigmes.js';

const HUES = [['#e2475f', 'rouge'], ['#3f7fd8', 'bleu'], ['#ffc531', 'jaune'], ['#2fbf6a', 'vert'], ['#9a5be0', 'violet'], ['#ff8a2a', 'orange'], ['#ff7ab8', 'rose'], ['#35d0d8', 'turquoise']];
const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 }), dark = () => paint('#2b2440'), wood = () => paint('#8a5a34', { rough: 0.9 }), pale = () => pierre('#b9ad9c', '#857a6c');
const INK = '#2b2440', DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const big = (g, text, x, y, size, color = INK) => { g.fillStyle = color; g.font = `800 ${size}px "Baloo 2", "Trebuchet MS", sans-serif`; g.fillText(text, x, y); };
const row = (n, span) => Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i / (n - 1) - 0.5) * span));
const tint = (m, pair) => { m.userData.pair = pair; applyStyle(m); };
const socle = (s, x, z, color, h = 0.9) => { const g = group(s.g, x, 0, z); put(g, fut(0.6, 0.75, h, 18), pale(), [0, h / 2, 0]); put(g, cyl(0.66, 0.66, 0.1, 20), color ? paint(color) : gold(), [0, h + 0.04, 0]); s.solid(x, z, 0.72); return g; };

// Six formes que l'on reconnaît aussi bien en relief que dessinées.
const FORMES = [
  ['étoile', (g, p) => { for (let i = 0; i < 5; i++) put(g, cone(0.2, 0.62, 4), p, [Math.sin(i * 1.257) * 0.3, 0.6 + Math.cos(i * 1.257) * 0.3, 0], [0, 0, -i * 1.257]); put(g, ball(0.26), p, [0, 0.6, 0], null, [1, 1, 0.7]); }, (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }],
  ['couronne', (g, p) => { put(g, cyl(0.46, 0.4, 0.34, 20), p, [0, 0.4, 0]); for (let i = 0; i < 7; i++) put(g, cone(0.12, 0.42, 6), p, [Math.sin(i * 0.9) * 0.42, 0.74, Math.cos(i * 0.9) * 0.42]); }, (g, x, y, r) => { g.beginPath(); for (const [a, b] of [[-1, 0.7], [-1, -0.5], [-0.5, 0.05], [0, -0.85], [0.5, 0.05], [1, -0.5], [1, 0.7]]) g.lineTo(x + a * r, y + b * r); g.closePath(); g.fill(); }],
  ['coupe', (g, p) => { put(g, cyl(0.3, 0.36, 0.08, 18), p, [0, 0.1, 0]); put(g, cyl(0.07, 0.07, 0.4, 10), p, [0, 0.3, 0]); put(g, cyl(0.42, 0.16, 0.5, 18), p, [0, 0.72, 0]); }, (g, x, y, r) => { g.beginPath(); for (const [a, b] of [[-0.8, -0.9], [0.8, -0.9], [0.35, 0.05], [0.12, 0.2], [0.12, 0.6], [0.55, 0.85], [-0.55, 0.85], [-0.12, 0.6], [-0.12, 0.2], [-0.35, 0.05]]) g.lineTo(x + a * r, y + b * r); g.closePath(); g.fill(); }],
  ['lune', (g, p) => put(g, new THREE.TorusGeometry(0.4, 0.15, 10, 24, Math.PI * 1.15), p, [0, 0.66, 0], [0, 0, 1.3]), (g, x, y, r) => { g.beginPath(); g.arc(x, y, r * 0.9, 0.6, 5.6); g.quadraticCurveTo(x - r * 0.3, y, x + r * 0.74, y + r * 0.5); g.fill(); }],
  ['épée', (g, p) => { put(g, box(0.16, 1, 0.07, 0.02), p, [0, 0.9, 0]); put(g, box(0.56, 0.12, 0.14, 0.03), p, [0, 0.38, 0]); put(g, cyl(0.06, 0.06, 0.3, 8), p, [0, 0.2, 0]); }, (g, x, y, r) => { g.fillRect(x - r * 0.13, y - r, r * 0.26, r * 1.45); g.fillRect(x - r * 0.55, y + r * 0.35, r * 1.1, r * 0.2); g.fillRect(x - r * 0.09, y + r * 0.5, r * 0.18, r * 0.5); }],
  ['clé', (g, p) => { put(g, new THREE.TorusGeometry(0.22, 0.08, 8, 20), p, [0, 1, 0]); put(g, cyl(0.07, 0.07, 0.75, 8), p, [0, 0.45, 0]); for (const y of [0.18, 0.36]) put(g, box(0.24, 0.1, 0.08, 0.02), p, [0.14, y, 0]); }, (g, x, y, r) => { g.lineWidth = r * 0.24; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(x, y - r * 0.55, r * 0.33, 0, 7); g.stroke(); g.fillRect(x - r * 0.12, y - r * 0.25, r * 0.24, r * 1.2); g.fillRect(x, y + r * 0.4, r * 0.45, r * 0.18); g.fillRect(x, y + r * 0.72, r * 0.45, r * 0.18); }],
];

// ---------- 11. Les tuyaux ----------
function tuyaux(s) {
  const cols = 4, rows = s.n > 2 ? 4 : 3, cell = 1.5, top = -3.2, cells = [];
  // Un chemin sûr, de la source (en haut à gauche) au bassin (en bas à droite).
  const path = [[0, 0]];
  while (path.at(-1)[0] < cols - 1 || path.at(-1)[1] < rows - 1) { const [x, y] = path.at(-1); path.push(x === cols - 1 || (y < rows - 1 && s.random() < 0.5) ? [x, y + 1] : [x + 1, y]); }
  const dirOf = (a, b) => DIR.findIndex(([x, y]) => x === b[0] - a[0] && y === b[1] - a[1]);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = path.findIndex((q) => q[0] === x && q[1] === y);
    let ends = k >= 0 ? [k ? dirOf(path[k], path[k - 1]) : 3, k < path.length - 1 ? dirOf(path[k], path[k + 1]) : 1] : s.random() < 0.5 ? [0, 2] : [0, 1];
    if (k >= 0) ends = ends.map((e) => e);
    const px = (x - (cols - 1) / 2) * cell, pz = top + y * cell, g = group(s.g, px, 0, pz), pipes = [];
    put(g, box(cell * 0.94, 0.14, cell * 0.94, 0.05), paint('#5a5470', { rough: 0.6 }), [0, 0.08, 0]);
    const turner = group(g);
    for (const e of ends) { const [dx, dy] = DIR[e]; pipes.push(put(turner, cyl(0.2, 0.2, cell / 2, 12), paint('#8f88a8'), [dx * cell * 0.25, 0.34, dy * cell * 0.25], [dy ? Math.PI / 2 : 0, 0, dx ? Math.PI / 2 : 0])); }
    pipes.push(put(turner, ball(0.25, 14, 10), paint('#8f88a8'), [0, 0.34, 0]));
    const turn = k >= 0 || s.random() < 0.8 ? Math.floor(s.random() * 4) : 0;
    cells.push({ x, y, px, pz, ends, pipes, turner, turn, wet: false });
  }
  const source = [-(cols / 2) * cell - 0.35, top], sink = [(cols / 2) * cell + 0.45, top + (rows - 1) * cell];
  const a = socle(s, source[0], source[1], '#35d0d8', 0.5); put(a, ball(0.42), glow('#5fe0ff', 1, 2.2), [0, 0.8, 0]);
  const b = socle(s, sink[0], sink[1], '#ffc531', 0.4), pool = put(b, cyl(0.56, 0.56, 0.12, 20), paint('#4a4560'), [0, 0.5, 0]);
  const open = (c, d) => c.ends.some((e) => (e + c.turn) % 4 === d), at = (x, y) => cells[y * cols + x];
  const flow = () => {
    for (const c of cells) c.next = false;
    let c = cells[0], from = 3, done = false;
    for (let i = 0; i < 40 && c && open(c, from) && !c.next; i++) {
      c.next = true;
      const out = (c.ends.map((e) => (e + c.turn) % 4).find((e) => e !== from)) ?? from, [dx, dy] = DIR[out], x = c.x + dx, y = c.y + dy;
      if (x === cols && y === rows - 1) { done = true; break; }
      c = x >= 0 && y >= 0 && x < cols && y < rows ? at(x, y) : null;
      from = (out + 2) % 4;
    }
    for (const q of cells) if (q.next !== q.wet) { q.wet = q.next; for (const m of q.pipes) tint(m, q.wet ? glow('#4fd0ff', 0.9, 2) : paint('#8f88a8')); }
    if (done && !s.won) { tint(pool, glow('#5fe0ff', 1, 2.2)); s.win(); }
  };
  if (path.every(([x, y], k) => { const c = at(x, y), want = [k ? dirOf(path[k], path[k - 1]) : 3, k < path.length - 1 ? dirOf(path[k], path[k + 1]) : 1]; return want.every((d) => open(c, d)); })) cells[0].turn = (cells[0].turn + 1) % 4;
  const wanted = (k) => { const c = at(...path[k]), want = [k ? dirOf(path[k], path[k - 1]) : 3, k < path.length - 1 ? dirOf(path[k], path[k + 1]) : 1]; return want.every((d) => open(c, d)); };
  const things = cells.map((c) => ({ x: c.px, z: c.pz, r: 1.1, label: 'Tourner le tuyau', use() { if (s.won) return; c.turn = (c.turn + 1) % 4; sound.clack(); flow(); } }));
  flow();
  return {
    name: 'Les tuyaux', text: 'Tournez les tuyaux pour mener l’eau de la source au bassin.', things,
    hint: () => { const k = path.findIndex((_, i) => !wanted(i)); if (k < 0) return ''; const c = at(...path[k]); for (let i = 0; i < 4 && !wanted(k); i++) c.turn = (c.turn + 1) % 4; flow(); return 'Un tuyau vient de se placer tout seul.'; },
    update(dt) { for (const c of cells) c.turner.rotation.y += Math.atan2(Math.sin(-c.turn * Math.PI / 2 - c.turner.rotation.y), Math.cos(-c.turn * Math.PI / 2 - c.turner.rotation.y)) * Math.min(1, dt * 12); },
    solve() { path.forEach((_, k) => { for (let i = 0; i < 4 && !wanted(k); i++) { const c = at(...path[k]); c.turn = (c.turn + 1) % 4; } }); flow(); },
  };
}

// ---------- 12. Les ombres ----------
function ombres(s) {
  const rounds = 2 + Math.min(3, s.n), xs = row(5, 8.6), list = s.shuffle(FORMES).slice(0, 5);
  let k = 0, want = s.pick(list), slant = 0;
  const sheet = parchemin(s, -3.9, (g, w, h) => { g.save(); g.translate(w / 2, h / 2); g.rotate(slant); g.fillStyle = '#1a1430'; want[2](g, 0, 0, h * 0.34); g.restore(); big(g, `${k + 1} / ${rounds}`, w * 0.88, h * 0.86, 40); });
  const next = () => { const was = want; do want = s.pick(list); while (want === was); slant = s.n > 1 ? s.rand(-0.9, 0.9) * (s.n / 3) : 0; sheet.redraw(); };
  const things = list.map((f, i) => { const z = i % 2 ? 0.6 : -1.4, g = socle(s, xs[i], z, HUES[i][0]), shape = group(g, 0, 0.95, 0); f[1](shape, paint(HUES[i][0], { rough: 0.25, metal: 0.3 })); return { x: xs[i], z, r: 1.7, shape, f, label: 'Choisir cet objet', use() { if (s.won) return; if (f !== want) return s.oops('Cette ombre n’est pas la sienne.'); k++; sound.note(4 + k, 0.18); if (k >= rounds) return s.win(); next(); } }; });
  return {
    name: 'Les ombres', text: 'Quel objet projette cette ombre ? Touchez-le.', things,
    hint: () => `Regardez l’objet ${HUES[list.indexOf(want)][1]}.`,
    update(dt) { for (const t of things) t.shape.rotation.y += dt * 0.7; },
    solve() { while (!s.won) things.find((t) => t.f === want).use(); },
  };
}

// ---------- 13. Les paires ----------
function paires(s) {
  const n = 3 + Math.min(3, s.n), cards = s.shuffle(FORMES.slice(0, n).flatMap((f, i) => [[f, i], [f, i]])), per = Math.ceil(cards.length / 2), xs = row(per, Math.min(9, per * 1.9));
  let first = null, wait = 0, pair = null, found = 0;
  const things = cards.map(([f, hue], i) => {
    const x = xs[i % per], z = i < per ? -2 : 1, g = group(s.g, x, 0, z), shape = group(g, 0, 0.5, 0);
    put(g, box(1.15, 0.5, 1, 0.06), wood(), [0, 0.25, 0]); put(g, box(1.2, 0.08, 1.04, 0.03), gold(), [0, 0.46, 0]);
    const lid = group(g, 0, 0.5, -0.5); put(lid, box(1.15, 0.28, 1, 0.1), wood(), [0, 0.14, 0.5]); put(lid, ball(0.1), gold(), [0, 0.18, 1.02]);
    f[1](shape, glow(HUES[hue][0], 0.5, 1.2)); shape.scale.setScalar(0.85);
    s.solid(x, z, 0.62);
    const t = { x, z, r: 1.35, hue, lid, shape, open: false, done: false, label: 'Ouvrir le coffret' };
    t.use = () => {
      if (s.won || t.open || wait > 0) return;
      t.open = true; sound.click(1);
      if (!first) return void (first = t);
      if (first.hue === hue) { first.done = t.done = true; first = null; found++; sound.note(4 + found, 0.2); if (found === n) s.win(); } else { pair = [first, t]; first = null; wait = 1.1; }
    };
    return t;
  });
  return {
    name: 'Les paires', text: 'Ouvrez les coffrets deux par deux et retrouvez les paires.', things,
    hint: () => { const t = things.find((q) => !q.done && !q.open), u = things.find((q) => q !== t && q.hue === t?.hue); if (!t || wait > 0) return ''; t.peek = u.peek = 2.2; return 'Regardez vite : une paire se dévoile.'; },
    update(dt) { if (wait > 0 && (wait -= dt) <= 0) { for (const t of pair) t.open = false; pair = null; } for (const t of things) { t.peek = Math.max(0, (t.peek ?? 0) - dt); const up = t.open || t.peek > 0; t.lid.rotation.x += ((up ? -1.9 : 0) - t.lid.rotation.x) * Math.min(1, dt * 10); t.shape.visible = t.lid.rotation.x < -0.5; t.shape.position.y += ((up ? 0.75 : 0.1) - t.shape.position.y) * Math.min(1, dt * 7); } },
    solve() { for (let h = 0; h < n; h++) { const [a, b] = things.filter((t) => t.hue === h); if (a.done) continue; wait = 0; if (first && first !== a && first !== b) { first.open = false; first = null; } if (!a.open) a.use(); if (!b.open) b.use(); } },
  };
}

// ---------- 14. Les caisses ----------
function caisses(s) {
  const n = 1 + Math.min(2, Math.ceil(s.n / 2)), cell = 1.5, cols = 7, rows = 6, X = (x) => (x - 3) * cell, Z = (y) => -3.9 + y * cell, taken = new Set(), key = (x, y) => `${x},${y}`;
  const free = (x0, x1, y0, y1) => { for (;;) { const x = x0 + Math.floor(s.random() * (x1 - x0 + 1)), y = y0 + Math.floor(s.random() * (y1 - y0 + 1)); if (!taken.has(key(x, y))) { taken.add(key(x, y)); return [x, y]; } } };
  const marks = Array.from({ length: n }, () => { const [x, y] = free(0, 6, 0, 1), m = put(s.g, box(cell * 0.92, 0.1, cell * 0.92, 0.04), paint('#8a7a2a'), [X(x), 0.06, Z(y)]); return { x, y, m }; });
  const crates = marks.map(() => { const [x, y] = free(1, 5, 2, 3), g = group(s.g, X(x), 0, Z(y)); put(g, box(1.25, 1.2, 1.25, 0.06), wood(), [0, 0.66, 0]); for (const e of [-1, 1]) for (const f of [0, Math.PI / 2]) { const b = group(g, 0, 0.66, 0, f); put(b, box(1.3, 0.16, 0.1, 0.02), paint('#6a4427'), [0, e * 0.48, 0.62]); put(b, box(1.3, 0.16, 0.1, 0.02), paint('#6a4427'), [0, e * 0.48, -0.62]); } return { x, y, x0: x, y0: y, g }; });
  let me = { x: 0, z: 4 };
  const judge = () => { for (const q of marks) { const on = crates.some((c) => c.x === q.x && c.y === q.y); if (on !== q.on) { q.on = on; tint(q.m, on ? glow('#5dff9a', 1, 2.2) : paint('#c9a83a', { glow: [0.3, 0.8] })); if (on) sound.note(8, 0.18); } } if (marks.every((q) => q.on)) s.win(); };
  const push = (c) => {
    const dx = c.g.position.x - me.x, dz = c.g.position.z - me.z, [ax, ay] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)], x = c.x + ax, y = c.y + ay;
    if (x < 0 || y < 0 || x >= cols || y >= rows || crates.some((o) => o.x === x && o.y === y)) return sound.click(0), s.say('La caisse est bloquée de ce côté.');
    c.x = x; c.y = y; sound.hiss(0.25, { freq: 260, gain: 0.25 }); judge();
  };
  judge();
  const things = [...crates.map((c) => ({ get x() { return X(c.x); }, get z() { return Z(c.y); }, r: 1.7, label: 'Pousser la caisse', use: () => push(c) })), { x: 5, z: 5, r: 1.2, label: 'Tout remettre en place', use() { for (const c of crates) (c.x = c.x0), (c.y = c.y0); judge(); sound.clack(); } }];
  const reset = socle(s, 5.4, 5.2, '#e2475f', 0.4); put(reset, ball(0.3), glow('#ff5a6a', 1, 2), [0, 0.6, 0]);
  return {
    name: 'Les caisses', text: 'Placez-vous derrière une caisse et poussez-la sur une dalle jaune.', things,
    hint: () => { const c = crates.find((q) => !marks.some((m) => m.x === q.x && m.y === q.y)), m = marks.find((q) => !q.on); if (!c) return ''; c.x = m.x; c.y = Math.min(rows - 1, m.y + 1); if (crates.some((o) => o !== c && o.x === c.x && o.y === c.y)) c.y = m.y; judge(); return 'Une caisse s’est rapprochée toute seule.'; },
    update(dt, time, walkers) { if (walkers.length) me = walkers.length > 1 ? walkers.reduce((a, b) => { const d = (w) => Math.min(...crates.map((c) => Math.hypot(X(c.x) - w.x, Z(c.y) - w.z))); return d(a) < d(b) ? a : b; }) : walkers[0]; for (const c of crates) { c.g.position.x += (X(c.x) - c.g.position.x) * Math.min(1, dt * 9); c.g.position.z += (Z(c.y) - c.g.position.z) * Math.min(1, dt * 9); } },
    solve() { crates.forEach((c, i) => { c.x = marks[i].x; c.y = marks[i].y; }); judge(); },
  };
}

// ---------- 15. L'horloge ----------
function horloge(s) {
  const step = [30, 15, 10, 5, 5][s.n], goal = [1 + Math.floor(s.random() * 12), Math.floor(s.random() * (60 / step)) * step];
  let hour = (goal[0] + 3 + Math.floor(s.random() * 6)) % 12, min = (goal[1] + step * (1 + Math.floor(s.random() * (60 / step - 1)))) % 60;
  parchemin(s, -3.9, (g, w, h) => { big(g, `${goal[0]} h ${String(goal[1]).padStart(2, '0')}`, w / 2, h / 2, 120); }, 3.3, 2.1);
  const face = group(s.g, 1.2, 0.2, -1.6); face.rotation.x = 0.12;
  put(face, cyl(2.5, 2.6, 0.3, 48), gold(), [0, 0.1, 0]); put(face, cyl(2.25, 2.25, 0.1, 48), paint('#fff6e0', { rough: 0.6 }), [0, 0.3, 0]);
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; put(face, box(i % 3 ? 0.1 : 0.2, 0.08, i % 3 ? 0.3 : 0.5, 0.02), dark(), [Math.sin(a) * 1.9, 0.38, -Math.cos(a) * 1.9], [0, -a, 0]); }
  const small = group(face, 0, 0.44, 0), long = group(face, 0, 0.54, 0);
  put(small, box(0.24, 0.1, 1.2, 0.04), paint('#e2475f'), [0, 0, -0.5]); put(long, box(0.14, 0.1, 1.9, 0.04), paint('#3f7fd8'), [0, 0, -0.85]); put(face, ball(0.2), gold(), [0, 0.6, 0]);
  const turn = (b, d, back) => { if (s.won) return; if (b) min = (min + d * step + 60) % 60; else hour = (hour + d + 12) % 12; sound.click(back ? 0 : 1); if (hour === goal[0] % 12 && min === goal[1]) s.win(); };
  const things = [[-4.2, 3, '#e2475f', 0, 'Avancer la petite aiguille'], [-1.4, 3, '#ff9aaa', 0, 'Reculer la petite aiguille'], [1.6, 3, '#3f7fd8', 1, 'Avancer la grande aiguille'], [4.4, 3, '#9ac0ff', 1, 'Reculer la grande aiguille']].map(([x, z, color, b, label], i) => { const g = socle(s, x, z, color, 0.6), wheel = group(g, 0, 0.9, 0); put(wheel, ring(0.42, 0.09, 20), paint(color), [0, 0, 0]); for (let k = 0; k < 4; k++) put(wheel, box(0.84, 0.06, 0.08), paint(color), [0, 0, 0], [0, (k * Math.PI) / 4, 0]); const t = { x, z, r: 1.45, label, wheel, spin: 0, use() { t.spin += i % 2 ? -0.8 : 0.8; turn(b, i % 2 ? -1 : 1, i % 2); } }; return t; });
  return {
    name: 'L’horloge du donjon', text: 'Mettez l’horloge à l’heure du parchemin : rouge pour les heures, bleu pour les minutes.', things,
    hint: () => (hour !== goal[0] % 12 ? `La petite aiguille rouge doit montrer le ${goal[0]}.` : `La grande aiguille bleue doit montrer le ${goal[1] / 5 || 12}.`),
    update(dt) { const go = (m, a) => (m.rotation.y += Math.atan2(Math.sin(a - m.rotation.y), Math.cos(a - m.rotation.y)) * Math.min(1, dt * 10)); go(small, -((hour + min / 60) * Math.PI) / 6); go(long, -(min * Math.PI) / 30); for (const t of things) t.wheel.rotation.y += (t.spin - t.wheel.rotation.y) * Math.min(1, dt * 10); },
    solve() { hour = goal[0] % 12; min = (goal[1] - step + 60) % 60; turn(1, 1); },
  };
}

// ---------- 16. La suite ----------
function suite(s) {
  const rounds = s.n > 2 ? 3 : 2, make = () => {
    const len = 2 + (s.n > 1 ? 1 : 0) + (s.n > 3 ? 1 : 0), shapes = s.shuffle([0, 1, 2, 3, 4, 5]).slice(0, len), hues = s.shuffle([0, 1, 2, 3, 4]).slice(0, s.n > 0 ? Math.max(2, len - 1) : 1), at = (i) => [shapes[i % shapes.length], hues[i % hues.length]], n = 6, good = at(n);
    const wrong = new Map(); wrong.set(good.join(), good);
    for (let i = 0; wrong.size < 4 && i < 90; i++) { const w = [s.pick(shapes), s.pick(s.n > 0 ? hues : [hues[0]])]; wrong.set(w.join(), w); if (i > 40) { const z = [Math.floor(s.random() * 6), s.pick(hues)]; wrong.set(z.join(), z); } }
    return { line: Array.from({ length: n }, (_, i) => at(i)), good, picks: s.shuffle([...wrong.values()].slice(0, 4)) };
  };
  let k = 0, q = make();
  const sheet = parchemin(s, 0, (g, w, h) => { q.line.forEach(([f, c], i) => { g.fillStyle = HUES[c][0]; FORMES[f][2](g, (w * (i + 0.6)) / 7.1, h / 2, h * 0.26); }); big(g, '?', w * 0.93, h / 2, 130); }, 7.4, 1.8, [1.1, -2.9, -0.9]);
  const xs = row(4, 7.6), bases = xs.map((x) => socle(s, x, 0.4, '#c9b6ff')), things = xs.map((x, i) => ({ x, z: 0.4, r: 1.7, label: 'Choisir la suite', use() { if (s.won) return; if (q.picks[i].join() !== q.good.join()) return s.oops('Ce n’est pas la suite.'); k++; sound.note(5 + k, 0.2); if (k >= rounds) return s.win(); q = make(); sheet.redraw(); dress(); } }));
  let shown = [];
  const dress = () => { for (const g of shown) { g.removeFromParent(); g.traverse((o) => o.geometry?.dispose()); } shown = bases.map((b, i) => { const g = group(b, 0, 0.95, 0); FORMES[q.picks[i][0]][1](g, paint(HUES[q.picks[i][1]][0], { rough: 0.25, metal: 0.3 })); applyStyle(g); return g; }); };
  dress();
  return {
    name: 'La suite', text: 'Quel objet vient après ? Observez l’ordre des formes et des couleurs.', things,
    hint: () => `C’est : ${FORMES[q.good[0]][0]}, ${HUES[q.good[1]][1]}.`,
    update(dt) { for (const g of shown) g.rotation.y += dt * 0.7; },
    solve() { while (!s.won) things[q.picks.findIndex((p) => p.join() === q.good.join())].use(); },
  };
}

// ---------- 17. L'intrus ----------
function intrus(s) {
  const rounds = 3, n = 5 + Math.min(3, s.n), xs = row(4, 8.2), spots = Array.from({ length: n }, (_, i) => [n <= 4 || i < 4 ? xs[i % 4] : xs[i % 4] + 1.0 * (i % 2 ? -1 : 1) * 0.6, i < 4 ? -2.2 : 1.1]), pots = spots.map(([x, z]) => { s.solid(x, z, 0.55); return group(s.g, x, 0, z); });
  let k = 0, odd = 0, what = '';
  const build = (g, o) => { const c = paint(o.color, { rough: 0.35 }); put(g, new THREE.LatheGeometry([[0.01, 0], [0.34, 0], [0.56 * o.fat, 0.5], [0.42, 0.95], [0.2, 1.2], [0.3, 1.4]].map(([a, b]) => new THREE.Vector2(a, b * o.tall)), 24), paint(o.color, { rough: 0.35, side: THREE.DoubleSide }), [0, 0, 0]); for (let i = 0; i < o.bands; i++) put(g, ring(0.5 * o.fat - i * 0.02, 0.045, 24), gold(), [0, (0.42 + i * 0.18) * o.tall, 0]); if (o.arms) for (const e of [-1, 1]) put(g, new THREE.TorusGeometry(0.2, 0.05, 8, 16), c, [e * 0.48, 0.92 * o.tall, 0]); if (o.gem) put(g, ball(0.13), glow('#ff5a6a', 1, 2), [0, 0.55 * o.tall, 0.52 * o.fat]); };
  const deal = () => {
    const usual = { color: s.pick(HUES)[0], fat: 1, tall: 1, bands: 2, arms: s.random() < 0.5, gem: s.random() < 0.5 }, other = { ...usual };
    const kinds = [() => { other.bands = s.n > 2 ? 3 : 1; what = 'les anneaux dorés'; }, () => { other.arms = !usual.arms; what = 'les anses'; }, () => { other.gem = !usual.gem; what = 'le joyau'; }, () => { other.tall = s.n > 2 ? 1.14 : 1.3; what = 'la hauteur'; }, () => { other.fat = s.n > 2 ? 1.14 : 1.3; what = 'la largeur'; }];
    kinds[(k * 2 + Math.floor(s.random() * 5)) % 5]();
    odd = Math.floor(s.random() * n);
    pots.forEach((g, i) => { for (const o of [...g.children]) { o.geometry.dispose(); o.removeFromParent(); } build(g, i === odd ? other : usual); applyStyle(g); });
  };
  deal();
  const things = spots.map(([x, z], i) => ({ x, z, r: 1.4, label: 'C’est l’intrus', use() { if (s.won) return; if (i !== odd) return s.oops('Ce vase ressemble aux autres.'); k++; sound.note(4 + k, 0.2); if (k >= rounds) return s.win(); deal(); } }));
  return { name: 'L’intrus', text: 'Un seul vase est différent des autres. Trouvez-le, trois fois de suite.', things, hint: () => `Regardez ${what}.`, update() {}, solve() { while (!s.won) things[odd].use(); } };
}

// ---------- 18. Les trois jarres ----------
function jarres(s) {
  const sets = [[[5, 3], 4], [[5, 3], 4], [[7, 3], 5], [[7, 4], 6], [[9, 4], 6]][s.n], size = [...sets[0]], goal = sets[1], level = [0, 0];
  parchemin(s, -3.9, (g, w, h) => { big(g, t(`${goal} litres`), w / 2, h * 0.42, 92); big(g, t('dans la grande jarre'), w / 2, h * 0.76, 40); });
  const jars = [-1.7, 1.9].map((x, i) => {
    const g = group(s.g, x, 0, -1.3), H = 0.5 + size[i] * 0.27, glass = paint('#cfe9ff', { rough: 0.05, metal: 0.1 });
    put(g, cyl(0.95, 0.95, 0.16, 26), gold(), [0, 0.08, 0]);
    for (let k = 0; k < 8; k++) put(g, cyl(0.045, 0.045, H, 6), glass, [Math.sin(k * 0.785) * 0.84, H / 2 + 0.1, Math.cos(k * 0.785) * 0.84]);
    put(g, ring(0.86, 0.06, 26), gold(), [0, H + 0.1, 0]);
    for (let k = 1; k < size[i]; k++) put(g, box(0.34, 0.035, 0.05), dark(), [0, 0.16 + k * 0.27, 0.86]);
    const water = put(g, cyl(0.78, 0.78, 1, 26).translate(0, 0.5, 0), glow('#4fc0ff', 0.6, 1.5), [0, 0.16, 0]);
    s.solid(x, -1.3, 1);
    return { water, now: 0 };
  });
  const moved = () => { sound.splash(); if (level[0] === goal) s.win(); };
  const ops = [[-4.3, -2.4, '#35d0d8', 'Remplir la grande', () => (level[0] = size[0])], [-4.3, 1.2, '#8a7a90', 'Vider la grande', () => (level[0] = 0)], [-1.3, 3, '#ffc531', 'Verser la grande dans la petite', () => { const q = Math.min(level[0], size[1] - level[1]); level[0] -= q; level[1] += q; }], [1.5, 3, '#ff8a2a', 'Verser la petite dans la grande', () => { const q = Math.min(level[1], size[0] - level[0]); level[1] -= q; level[0] += q; }], [4.4, -2.4, '#35d0d8', 'Remplir la petite', () => (level[1] = size[1])], [4.4, 1.2, '#8a7a90', 'Vider la petite', () => (level[1] = 0)]];
  const things = ops.map(([x, z, color, label, run]) => { const g = socle(s, x, z, color, 0.55); put(g, ball(0.28), glow(color, 0.8, 1.8), [0, 0.85, 0]); return { x, z, r: 1.5, label, use() { if (s.won) return; run(); s.say(`${label}. Grande : ${level[0]} sur ${size[0]} · Petite : ${level[1]} sur ${size[1]}`); moved(); } }; });
  // Le plus court chemin, pour l'indice comme pour la solution.
  const solve = () => { const from = level.slice(), seen = new Map([[from.join(), []]]), queue = [from]; while (queue.length) { const a = queue.shift(), way = seen.get(a.join()); if (a[0] === goal) return way; ops.forEach((o, i) => { level.splice(0, 2, ...a); o[4](); const b = level.slice(); if (!seen.has(b.join())) { seen.set(b.join(), [...way, i]); queue.push(b); } }); level.splice(0, 2, ...from); } return []; };
  const best = () => { const keep = level.slice(), way = solve(); level.splice(0, 2, ...keep); return way; };
  return {
    name: 'Les deux jarres', text: `Obtenez exactement ${goal} litres dans la grande jarre (${size[0]} litres). La petite en contient ${size[1]}.`, things,
    hint: () => { const i = best()[0]; return i === undefined ? '' : `Essayez : ${ops[i][3].toLowerCase()}.`; },
    update(dt) { jars.forEach((j, i) => { j.now += (level[i] - j.now) * Math.min(1, dt * 6); j.water.scale.y = Math.max(0.02, j.now * 0.27); }); },
    solve() { for (const i of best()) things[i].use(); },
  };
}

// ---------- 19. Le sphinx ----------
const DEVINETTES = [
  ['Plus on en enlève, plus il grandit. Qui suis-je ?', ['Un trou', 'Un nuage', 'Un arbre']], ['J’ai des dents mais je ne mords pas.', ['Un peigne', 'Un loup', 'Une fourchette à fromage']], ['Je monte et je descends sans jamais bouger.', ['Un escalier', 'Un oiseau', 'Un ascenseur']],
  ['On me casse avant de se servir de moi.', ['Un œuf', 'Une clé', 'Un marteau']], ['Je suis toujours devant vous, mais vous ne me voyez jamais.', ['L’avenir', 'Le mur', 'Le vent']], ['Plus je sèche, plus je suis mouillée.', ['Une serviette', 'Une éponge de mer', 'Une flaque']],
  ['Je parle toutes les langues sans en apprendre aucune.', ['L’écho', 'Le perroquet', 'Le livre']], ['J’ai des villes, mais pas de maisons ; des mers, mais pas d’eau.', ['Une carte', 'Un rêve', 'Une île']], ['Je me lève sans jambes et je me couche sans lit.', ['Le soleil', 'Le chat', 'Le feu']],
  ['Je suis plein de trous et pourtant je garde l’eau.', ['Une éponge', 'Un filet', 'Un fromage']], ['Quand on me partage, je disparais.', ['Un secret', 'Un gâteau', 'Un trésor']], ['J’ai un chapeau mais pas de tête, un pied mais pas de chaussure.', ['Un champignon', 'Un roi', 'Un parapluie']],
  ['Je cours toute la journée sans quitter mon lit.', ['Une rivière', 'Un cheval', 'Un dormeur']], ['Je suis léger comme une plume, mais personne ne me retient longtemps.', ['Le souffle', 'Le sable', 'La neige']],
];
function sphinx(s) {
  const rounds = 2 + (s.n > 1 ? 1 : 0) + (s.n > 3 ? 1 : 0), list = s.shuffle(DEVINETTES).slice(0, rounds);
  let k = 0, answers = s.shuffle(list[0][1]);
  const beast = group(s.g, 0, 0, -3.3), c = paint('#d8b468', { rough: 0.9 }), b = paint('#3f6fd8');
  put(beast, box(2, 1, 1.6, 0.3), c, [0, 0.5, -0.4]); for (const e of [-1, 1]) { put(beast, box(0.5, 0.45, 1.7, 0.15), c, [e * 0.75, 0.24, 1]); put(beast, box(0.3, 1.1, 0.5, 0.1), b, [e * 0.62, 1.6, 0.05], [0, 0, e * 0.16]); put(beast, ball(0.1), glow('#8fe8ff', 1.3, 2.6), [e * 0.2, 1.95, 0.62]); }
  put(beast, ball(0.6, 20, 14), c, [0, 1.85, 0.1]); put(beast, box(1.15, 0.36, 0.9, 0.12), b, [0, 2.35, 0]); put(beast, cone(0.1, 0.45, 6), gold(), [0, 2.6, 0.45]);
  s.solid(0, -3.3, 1.5);
  const xs = row(3, 7.8), plates = xs.map((x, i) => {
    const g = socle(s, x, 0.4, HUES[i][0], 0.5), canvas = document.createElement('canvas'); canvas.width = 420; canvas.height = 150;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(0, 1.35, 0); m.rotation.x = -0.75; g.add(m);
    return { canvas, tex };
  });
  const write = () => plates.forEach(({ canvas, tex }, i) => { const g = canvas.getContext('2d'); g.fillStyle = '#fff3d6'; g.fillRect(0, 0, 420, 150); g.strokeStyle = HUES[i][0]; g.lineWidth = 12; g.strokeRect(6, 6, 408, 138); g.textAlign = 'center'; g.textBaseline = 'middle'; const say = t(answers[i]); let size = 54; do g.font = `800 ${size}px "Baloo 2", "Trebuchet MS", sans-serif`; while (g.measureText(say).width > 380 && (size -= 3) > 20); g.fillStyle = INK; g.fillText(say, 210, 78); tex.needsUpdate = true; });
  write();
  const me = {
    name: 'Le sphinx', text: list[0][0],
    things: xs.map((x, i) => ({ x, z: 0.4, r: 1.9, label: 'Donner cette réponse', use() { if (s.won) return; if (answers[i] !== list[k][1][0]) return s.oops('Le sphinx secoue la tête.'); k++; sound.note(4 + k, 0.2); if (k >= rounds) return s.win(); answers = s.shuffle(list[k][1]); me.text = list[k][0]; write(); } })),
    hint: () => { const i = answers.findIndex((a) => a !== list[k][1][0]); return `Ce n’est pas : ${answers[i]}.`; },
    update(dt, time) { beast.position.y = Math.sin(time * 1.5) * 0.04; },
    solve() { while (!s.won) me.things[answers.indexOf(list[k][1][0])].use(); },
  };
  return me;
}

// ---------- 20. Du plus petit au plus grand ----------
function tailles(s) {
  const n = 4 + Math.min(3, s.n), gap = [0.26, 0.2, 0.15, 0.11, 0.08][s.n], order = s.shuffle(Array.from({ length: n }, (_, i) => i)), xs = row(n, 9), up = s.random() < 0.5;
  let next = 0;
  const things = order.map((rank, i) => {
    const x = xs[i], z = i % 2 ? 0.7 : -1.7, g = group(s.g, x, 0, z), k = 0.85 + rank * gap, c = paint(HUES[i % 8][0], { rough: 0.4 }), body = group(g); body.scale.set(1, k, 1);
    put(g, fut(0.62, 0.7, 0.2, 18), pale(), [0, 0.1, 0]); put(body, cyl(0.24, 0.46, 1.5, 18), c, [0, 0.9, 0]); put(body, ball(0.32, 16, 12), paint('#f2c9a0'), [0, 1.85, 0]); put(body, cone(0.34, 0.7, 14), c, [0, 2.3, 0]);
    const eye = put(g, ring(0.68, 0.06, 24), paint('#4a4560'), [0, 0.22, 0]);
    s.solid(x, z, 0.6);
    const t = { x, z, r: 1.3, rank, eye, label: 'Désigner ce mage', use() { if (s.won || t.done) return; if ((up ? rank : n - 1 - rank) !== next) { next = 0; for (const q of things) (q.done = false), tint(q.eye, paint('#4a4560')); return s.oops('Ce n’est pas son tour. On recommence.'); } t.done = true; next++; tint(eye, glow('#5dff9a', 1, 2.2)); sound.note(3 + next, 0.18); if (next === n) s.win(); } };
    return t;
  });
  return {
    name: 'Les mages en ordre', text: up ? 'Désignez les mages du plus petit au plus grand.' : 'Désignez les mages du plus grand au plus petit.', things,
    hint: () => { const i = things.findIndex((t) => (up ? t.rank : n - 1 - t.rank) === next); return i < 0 ? '' : `Le suivant est le mage ${HUES[i % 8][1]}.`; },
    update() {}, solve() { while (!s.won) things.find((t) => (up ? t.rank : n - 1 - t.rank) === next).use(); },
  };
}
export const ENIGMES2 = { tuyaux, ombres, paires, caisses, horloge, suite, intrus, jarres, sphinx, tailles };
