// Les dix énigmes de l'évasion. Chacune reçoit sa salle « s » : son groupe « g » (origine au centre du
// sol, le nord vers -z), ses tirages au hasard, sa difficulté « n » (0 à 4), et rend ce que l'on peut
// toucher (« things »), son texte, ses indices et sa mise à jour. « s.win() » ouvre la porte,
// « s.oops(texte) » signale une erreur.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, ring } from '../park/kit.js';
import { pierre, fut } from './lieu.js';

const HUES = [['#e2475f', 'rouge'], ['#3f7fd8', 'bleu'], ['#ffc531', 'jaune'], ['#2fbf6a', 'vert'], ['#9a5be0', 'violet'], ['#ff8a2a', 'orange'], ['#ff7ab8', 'rose'], ['#35d0d8', 'turquoise']];
const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 }), dark = () => paint('#2b2440'), steel = () => paint('#b9c0cc', { rough: 0.28, metal: 0.8 }), wood = () => paint('#8a5a34', { rough: 0.9 });

// Un parchemin éclairé, accroché au mur du nord et penché vers nous.
export function parchemin(s, x, draw, w = 3.5, h = 2.3, [y, z, tilt] = [2.15, -5.35, -0.42]) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * 150); c.height = Math.round(h * 150);
  const g = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  m.position.set(x, y, z);
  m.rotation.x = tilt;
  s.g.add(m);
  const frame = group(s.g, x, y, z - 0.07);
  frame.rotation.x = tilt;
  for (const k of [-1, 1]) { put(frame, cyl(0.11, 0.11, w + 0.4, 10), gold(), [0, (k * h) / 2, 0], [0, 0, Math.PI / 2]); for (const e of [-1, 1]) put(frame, ball(0.16), gold(), [e * (w / 2 + 0.2), (k * h) / 2, 0]); }
  const redraw = (fn = draw) => {
    const grad = g.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, '#fff3d6'); grad.addColorStop(1, '#ecd3a0');
    g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#a5793f'; g.lineWidth = 8; g.strokeRect(10, 10, c.width - 20, c.height - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    fn(g, c.width, c.height);
    t.needsUpdate = true;
  };
  redraw();
  return { redraw, m };
}
const disc = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#2b2440'; g.lineWidth = 6; g.stroke(); };
const arrow = (g, x, y, r, up) => { g.fillStyle = '#2b2440'; g.beginPath(); const k = up ? -1 : 1; g.moveTo(x, y + k * r); g.lineTo(x - r * 0.85, y - k * r * 0.15); g.lineTo(x - r * 0.3, y - k * r * 0.15); g.lineTo(x - r * 0.3, y - k * r); g.lineTo(x + r * 0.3, y - k * r); g.lineTo(x + r * 0.3, y - k * r * 0.15); g.lineTo(x + r * 0.85, y - k * r * 0.15); g.fill(); };
const big = (g, text, x, y, size, color = '#2b2440') => { g.fillStyle = color; g.font = `800 ${size}px "Baloo 2", "Trebuchet MS", sans-serif`; g.fillText(text, x, y); };
const light = (m, on, color) => { if (on === m.userData.on) return; m.userData.on = on; m.userData.pair = on ? glow(color, 1.3, 2.8) : paint('#4a4560', { rough: 0.5 }); applyStyle(m); };
const row = (n, span) => Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i / (n - 1) - 0.5) * span));

// ---------- 1. Les leviers ----------
function leviers(s) {
  const n = 3 + Math.min(3, s.n), hues = s.shuffle(HUES).slice(0, n), goal = hues.map(() => s.random() < 0.5), xs = row(n, 8.4), order = s.shuffle(hues.map((_, i) => i));
  if (goal.every((v) => !v)) goal[0] = true;
  parchemin(s, -3.9, (g, w, h) => order.forEach((i, k) => { const x = (w * (k + 0.5)) / n; disc(g, x, h * 0.3, Math.min(46, (w / n) * 0.36), hues[i][0]); arrow(g, x, h * 0.68, Math.min(56, (w / n) * 0.42), goal[i]); }));
  const things = hues.map(([color], i) => {
    const g = group(s.g, xs[i], 0, -1.6), state = { on: false };
    put(g, box(1, 0.9, 0.9, 0.08), pierre('#b9ad9c', '#857a6c'), [0, 0.45, 0]); put(g, box(0.86, 0.1, 0.76, 0.03), paint(color), [0, 0.94, 0]);
    const pivot = group(g, 0, 0.95, 0);
    put(pivot, cyl(0.07, 0.09, 1.1, 8), steel(), [0, 0.5, 0]); put(pivot, ball(0.22), paint(color, { rough: 0.25 }), [0, 1.1, 0]);
    pivot.rotation.x = 0.75;
    s.solid(xs[i], -1.6, 0.75);
    return { x: xs[i], z: -1.6, pivot, state, label: 'Basculer le levier', use() { state.on = !state.on; sound.clack(); if (things.every((t, k) => t.state.on === goal[k])) s.win(); } };
  });
  return {
    name: 'Les leviers', text: 'Placez chaque levier comme sur le parchemin.', things,
    hint: () => { const i = things.findIndex((t, k) => t.state.on !== goal[k]); return i < 0 ? '' : `Le levier ${hues[i][1]} doit être vers le ${goal[i] ? 'haut' : 'bas'}.`; },
    update(dt) { for (const t of things) t.pivot.rotation.x += ((t.state.on ? -0.35 : 1.15) - t.pivot.rotation.x) * Math.min(1, dt * 12); },
    solve() { things.forEach((t, k) => { if (t.state.on !== goal[k] && !s.won) t.use(); }); },
  };
}

// ---------- 2. Les dalles qui se souviennent ----------
function dalles(s) {
  const cols = 5, rows = 4 + (s.n > 2 ? 1 : 0), cell = 1.5, top = -4.1 + (rows === 4 ? 0.7 : 0), path = [];
  let c = Math.floor(s.random() * cols);
  for (let r = rows - 1; r >= 0; r--) { path.push([c, r]); const moves = s.n ? Math.floor(s.random() * (s.n > 2 ? 3 : 2)) : 0, way = c === 0 ? 1 : c === cols - 1 ? -1 : s.random() < 0.5 ? -1 : 1; for (let k = 0; k < moves && c + way >= 0 && c + way < cols; k++) path.push([(c += way), r]); }
  const tiles = Array.from({ length: cols * rows }, (_, i) => { const x = ((i % cols) - 2) * cell, z = top + Math.floor(i / cols) * cell, m = put(s.g, box(cell * 0.92, 0.16, cell * 0.92, 0.06), paint('#4a4560', { rough: 0.5 }), [x, 0.09, z]); return { m, x, z }; });
  const index = ([a, b]) => b * cols + a;
  let show = 0, next = 0, bad = 0, grace = 0;
  const flash = () => { show = 0.001; next = 0; };
  flash();
  return {
    name: 'Les dalles qui se souviennent', text: 'Retenez le chemin qui s’allume, puis marchez dessus dans l’ordre.', things: [{ x: 4.9, z: 4.6, r: 1.4, label: 'Revoir le chemin', use: flash }],
    hint: () => { flash(); return 'Regardez : le chemin s’allume de nouveau.'; },
    update(dt, time, walkers) {
      const speed = [1.9, 2.3, 2.8, 3.4, 4.2][s.n];
      bad = Math.max(0, bad - dt); grace = Math.max(0, grace - dt);
      if (show > 0) { show += dt * speed; if (show > path.length + 3) show = 0; }
      tiles.forEach((t, i) => { const k = path.findIndex((q) => index(q) === i), on = show > 0 ? k >= 0 && show > k : k >= 0 && k < next; light(t.m, on || (bad > 0 && t.bad), bad > 0 && t.bad ? '#ff3a4a' : show > 0 ? '#ffe08a' : '#5dff9a'); });
      if (show > 0 || grace > 0) return;
      for (const w of walkers) {
        const i = tiles.findIndex((t) => Math.abs(w.x - t.x) < cell * 0.44 && Math.abs(w.z - t.z) < cell * 0.44);
        if (i < 0) continue;
        const k = path.findIndex((q) => index(q) === i);
        if (k === next) { next++; sound.note(3 + next, 0.18); if (next >= path.length) s.win(); } else if (!(k >= 0 && k < next)) { tiles.forEach((t) => (t.bad = false)); tiles[i].bad = true; bad = 0.9; grace = 1.4; next = 0; s.oops('Mauvaise dalle : on recommence depuis le bas.'); show = 0.001; }
      }
    },
    solve() { s.win(); },
  };
}

// ---------- 3. Les chevaliers de pierre ----------
function chevaliers(s) {
  const n = 3 + Math.min(3, s.n), spots = s.shuffle([[-4, -2.6], [4, -2.6], [-4.2, 1.6], [4.2, 1.6], [-1.9, 3], [1.9, -3.4]]).slice(0, n), gem = [s.rand(-1.1, 1.1), s.rand(-1.2, 0.8)], tone = s.pick(HUES)[0];
  put(s.g, fut(0.6, 0.75, 0.9, 18), pierre('#b9ad9c', '#857a6c'), [gem[0], 0.45, gem[1]]);
  const jewel = put(s.g, new THREE.OctahedronGeometry(0.5), glow(tone, 1.1, 2.4), [gem[0], 1.75, gem[1]]);
  s.solid(gem[0], gem[1], 0.8);
  const STEP = Math.PI / 4, things = spots.map(([x, z]) => {
    const g = group(s.g, x, 0, z), m = steel(), goal = Math.round(Math.atan2(gem[0] - x, gem[1] - z) / STEP), t = { x, z, g, turn: goal + 1 + Math.floor(s.random() * 7), goal, label: 'Tourner le chevalier' };
    put(s.g, fut(0.75, 0.85, 0.35, 18), pierre('#b9ad9c', '#857a6c'), [x, 0.18, z]);
    for (const k of [-1, 1]) { put(g, cyl(0.13, 0.16, 0.8, 10), m, [k * 0.19, 0.75, 0]); put(g, ball(0.2, 12, 9), m, [k * 0.42, 1.72, 0]); put(g, cyl(0.1, 0.11, 0.65, 9), m, [k * 0.47, 1.4, 0.1], [-0.4, 0, 0]); }
    put(g, cyl(0.38, 0.28, 0.85, 14), m, [0, 1.5, 0]); put(g, ball(0.28, 16, 12), m, [0, 2.14, 0]); put(g, box(0.36, 0.07, 0.12, 0.02), dark(), [0, 2.16, 0.24]); put(g, cone(0.11, 0.55, 7), paint(tone), [0, 2.55, -0.05]);
    put(g, cyl(0.035, 0.035, 2.4, 7), wood(), [0.5, 1.5, 0.34]); put(g, cone(0.1, 0.4, 7), gold(), [0.5, 2.85, 0.34]);
    // Le regard : une flèche de lumière au sol.
    t.ray = put(g, new THREE.ConeGeometry(0.34, 1.5, 3).rotateX(Math.PI / 2), paint('#4a4560'), [0, 0.42, 1.25], null, [1, 0.12, 1]);
    g.rotation.y = t.turn * STEP;
    s.solid(x, z, 0.85);
    t.use = () => { t.turn++; sound.tone(120, 0.25, { type: 'triangle', gain: 0.12, to: 90 }); if (things.every(right)) s.win(); };
    return t;
  }), right = (t) => (t.turn - t.goal) % 8 === 0;
  return {
    name: 'Les chevaliers de pierre', text: 'Tournez les chevaliers : tous doivent regarder le joyau.', things,
    hint: () => `${things.filter(right).length} chevalier${things.filter(right).length > 1 ? 's regardent' : ' regarde'} déjà le joyau : la flèche au sol montre leur regard.`,
    update(dt, time) { jewel.rotation.y = time; jewel.position.y = 1.75 + Math.sin(time * 2) * 0.1; for (const t of things) { t.g.rotation.y += (t.turn * STEP - t.g.rotation.y) * Math.min(1, dt * 9); light(t.ray, s.n < 4 ? right(t) : s.won, s.n < 3 ? '#5dff9a' : '#ffe08a'); } },
    solve() { for (const t of things) { while (!right(t)) t.turn++; } s.win(); },
  };
}

// ---------- 4. Les torches liées ----------
function torches(s) {
  const n = 4 + s.n, lit = Array(n).fill(true), turns = [], things = Array.from({ length: n }, (_, i) => {
    const a = -1.25 + (i / (n - 1)) * 2.5, x = Math.sin(a) * 4.6, z = 1.4 - Math.cos(a) * 4.4, flame = new THREE.Group();
    put(s.g, fut(0.34, 0.5, 1, 12), pierre('#b9ad9c', '#857a6c'), [x, 0.5, z]); put(s.g, cyl(0.48, 0.26, 0.35, 14), steel(), [x, 1.15, z]);
    flame.position.set(x, 1.3, z); s.g.add(flame);
    put(flame, cone(0.34, 1.1, 10), glow('#ff8a1f', 1.5, 3), [0, 0.5, 0]); put(flame, cone(0.18, 0.65, 9), glow('#fff0a0', 1.8, 3.4), [0, 0.35, 0.14]);
    s.solid(x, z, 0.6);
    return { x, z, flame, label: 'Toucher la torche', use() { flip(i); sound.hiss(0.25, { freq: 900, gain: 0.14 }); if (lit.every(Boolean)) s.win(); } };
  });
  function flip(i) { for (const k of [i - 1, i, i + 1]) if (k >= 0 && k < n) lit[k] = !lit[k]; }
  const mix = () => { for (const i of s.shuffle(things.map((_, i) => i)).slice(0, 2 + Math.min(3, s.n))) { flip(i); turns.push(i); } };
  mix();
  while (lit.every(Boolean)) mix();
  // Une solution par élimination : la première torche décide de toutes les autres.
  const answer = () => { for (const first of [0, 1]) { const v = [...lit], out = []; const f = (i) => { for (const k of [i - 1, i, i + 1]) if (k >= 0 && k < n) v[k] = !v[k]; out.push(i); }; if (first) f(0); for (let i = 1; i < n; i++) if (!v[i - 1]) f(i); if (v.every(Boolean)) return out; } return []; };
  for (let i = 0; i < n - 1; i++) { const a = things[i], b = things[i + 1]; for (let k = 1; k < 6; k++) put(s.g, ball(0.07, 8, 6), gold(), [a.x + ((b.x - a.x) * k) / 6, 0.04, a.z + ((b.z - a.z) * k) / 6]); }
  return {
    name: 'Les torches liées', text: 'Chaque torche allume ou éteint aussi ses voisines. Allumez-les toutes.', things,
    hint: () => { const a = answer(); return a.length ? `Touchez la torche numéro ${a[0] + 1} en partant de la gauche.` : ''; },
    update(dt, time) { things.forEach((t, i) => { const k = lit[i] ? 1 + Math.sin(time * 12 + i) * 0.1 : 0.001; t.flame.scale.set(k, lit[i] ? k * (1 + Math.sin(time * 9 + i * 2) * 0.14) : 0.001, k); }); },
    solve() { for (const i of answer()) if (!s.won) things[i].use(); },
  };
}

// ---------- 5. Les cristaux chantants ----------
function cristaux(s) {
  const n = 4 + (s.n > 1 ? 1 : 0) + (s.n > 3 ? 1 : 0), hues = s.shuffle(HUES).slice(0, n), seq = Array.from({ length: 3 + s.n }, () => Math.floor(s.random() * n));
  let at = 0, play = 0.01, calm = 0, notes = -1;
  const things = hues.map(([color], i) => {
    const a = -1.15 + (i / (n - 1)) * 2.3, x = Math.sin(a) * 4.4, z = 1 - Math.cos(a) * 4, g = group(s.g, x, 0, z);
    put(g, fut(0.65, 0.8, 0.5, 14), pierre('#b9ad9c', '#857a6c'), [0, 0.25, 0]);
    const gems = [[0, 1.35, 0, 0.42, 1.7], [0.34, 0.95, 0.1, 0.24, 1], [-0.32, 0.9, 0.08, 0.22, 0.9]].map(([px, py, pz, r, h]) => put(g, new THREE.OctahedronGeometry(1), paint(color, { rough: 0.1 }), [px, py, pz], null, [r, h * 0.55, r]));
    s.solid(x, z, 0.85);
    const t = { x, z, gems, on: 0, color, label: 'Faire chanter le cristal', ring(long = 0.45) { t.on = long; sound.marimba?.(2 + i * 2, 0.3); } };
    t.use = () => { if (play > 0) return; calm = 0; t.ring(); if (seq[at] === i) { if (++at >= seq.length) s.win(); } else { at = 0; s.oops('Fausse note : écoutez encore.'); play = -1.1; } };
    return t;
  });
  return {
    name: 'Les cristaux chantants', text: 'Écoutez la mélodie, puis rejouez-la en touchant les cristaux.', things,
    hint: () => `Le prochain cristal est le ${hues[seq[at]][1]}.`,
    update(dt) {
      for (const t of things) { t.on = Math.max(0, t.on - dt); for (const m of t.gems) { const on = t.on > 0; if (m.userData.on !== on) { m.userData.on = on; m.userData.pair = on ? glow(t.color, 2.2, 4) : paint(t.color, { rough: 0.1 }); applyStyle(m); } } }
      if (s.won) return;
      if (play !== 0) { play += dt * (1.3 + s.n * 0.22); if (play > 0) { const k = Math.floor(play); if (k !== notes && k >= 1 && k <= seq.length) things[seq[k - 1]].ring(0.38); notes = k; if (k > seq.length) (play = 0, notes = -1, calm = 0); if (play === 0) play = 0; } } else if ((calm += dt) > 9 && !at) (play = 0.01);
    },
    solve() { s.win(); },
  };
}

// ---------- 6. La clé cachée ----------
function cle(s) {
  const n = 6 + s.n * 2, cells = s.shuffle(Array.from({ length: 15 }, (_, i) => [((i % 5) - 2) * 2.1, -3.4 + Math.floor(i / 5) * 2.5])).slice(0, n), lucky = Math.floor(s.random() * n), key = new THREE.Group();
  put(key, new THREE.TorusGeometry(0.28, 0.08, 8, 20), glow('#ffcf3a', 0.9, 2), [0, 0.5, 0]); put(key, cyl(0.07, 0.07, 0.8, 8), glow('#ffcf3a', 0.9, 2)); for (const y of [-0.34, -0.18]) put(key, box(0.26, 0.09, 0.09, 0.02), glow('#ffcf3a', 0.9, 2), [0.14, y, 0]);
  key.position.set(cells[lucky][0], 0.5, cells[lucky][1]); key.visible = false; s.g.add(key);
  const things = cells.map(([x, z], i) => {
    const g = group(s.g, x + s.rand(-0.2, 0.2), 0, z, s.rand(-0.3, 0.3)), c = paint(s.pick(['#8a5a34', '#a5643a', '#6f4a2c', '#7c4fd0', '#2f6f8f']), { rough: 0.7 });
    put(g, box(1.2, 0.62, 0.85, 0.05), c, [0, 0.31, 0]); for (const k of [-0.42, 0.42]) put(g, box(0.1, 0.66, 0.9, 0.02), gold(), [k, 0.33, 0]);
    const lid = group(g, 0, 0.62, -0.42);
    put(lid, new THREE.CylinderGeometry(0.43, 0.43, 1.2, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), c, [0, 0, 0.42], [0, 0, 0]); put(lid, box(0.2, 0.22, 0.1, 0.03), gold(), [0, 0.02, 0.86]);
    s.solid(x, z, 0.72);
    const t = { x, z, lid, open: false, label: 'Ouvrir le coffre' };
    t.use = () => {
      if (t.open) return;
      t.open = true; sound.clack();
      if (i === lucky) { key.visible = true; sound.star(); return s.win(); }
      const d = Math.hypot(x - cells[lucky][0], z - cells[lucky][1]);
      s.say(d < 2.7 ? 'Vide, mais c’est brûlant : la clé est juste à côté !' : d < 4.6 ? 'Vide. C’est tiède…' : 'Vide. C’est glacial !');
    };
    return t;
  });
  return {
    name: 'La clé cachée', text: 'Un seul coffre contient la clé. Brûlant : elle est tout près.', things,
    hint: () => `La clé est ${cells[lucky][0] < -0.5 ? 'à gauche' : cells[lucky][0] > 0.5 ? 'à droite' : 'au milieu'}, ${cells[lucky][1] < -2 ? 'au fond' : cells[lucky][1] > 0.5 ? 'devant' : 'à mi-chemin'}.`,
    update(dt, time) { for (const t of things) if (t.open) t.lid.rotation.x += (-1.9 - t.lid.rotation.x) * Math.min(1, dt * 7); if (key.visible) { key.position.y = Math.min(2, key.position.y + dt * 1.4); key.rotation.y = time * 3; } },
    solve() { things[lucky].use(); },
  };
}

// ---------- 7. Le code des joyaux ----------
function code(s) {
  const n = s.n < 1 ? 2 : s.n < 4 ? 3 : 4, hues = s.shuffle(HUES).slice(0, n), most = [4, 5, 6, 8, 9][s.n], goal = hues.map(() => 1 + Math.floor(s.random() * most)), gems = [], xs = row(n, (n - 1) * 2.5);
  goal.forEach((k, i) => { for (let j = 0; j < k; j++) { let x, z, tries = 0; do { x = s.rand(-4.7, 4.7); z = s.rand(-0.4, 4.6); } while (++tries < 60 && gems.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.95)); gems.push([x, z]); put(s.g, new THREE.OctahedronGeometry(0.3), glow(hues[i][0], 0.7, 1.7), [x, 0.34, z], [0, s.random() * 3, 0]); } });
  parchemin(s, -3.9, (g, w, h) => { hues.forEach(([c], i) => { const x = (w * (i + 0.5)) / n; g.save(); g.translate(x, h * 0.36); g.rotate(Math.PI / 4); g.fillStyle = c; g.fillRect(-36, -36, 72, 72); g.strokeStyle = '#2b2440'; g.lineWidth = 6; g.strokeRect(-36, -36, 72, 72); g.restore(); big(g, '= ?', x, h * 0.74, 64); }); });
  const things = hues.map(([color], i) => {
    const x = xs[i], z = -2.7, t = { x, z, value: 0, label: 'Changer le chiffre' }, c = document.createElement('canvas');
    c.width = c.height = 128;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    put(s.g, fut(0.7, 0.85, 0.9, 18), paint(color, { rough: 0.5 }), [x, 0.45, z]); put(s.g, ring(0.72, 0.09), gold(), [x, 0.92, z]);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: tex })); face.position.set(x, 1.3, z + 0.1); face.rotation.x = -0.8; s.g.add(face);
    t.draw = () => { const g = c.getContext('2d'); g.fillStyle = '#fff7e4'; g.fillRect(0, 0, 128, 128); g.strokeStyle = color; g.lineWidth = 12; g.strokeRect(6, 6, 116, 116); g.textAlign = 'center'; g.textBaseline = 'middle'; big(g, String(t.value), 64, 70, 92); tex.needsUpdate = true; };
    t.draw();
    s.solid(x, z, 0.9);
    t.use = () => { t.value = (t.value + 1) % 10; t.draw(); sound.click(1); if (things.every((o, k) => o.value === goal[k])) s.win(); };
    return t;
  });
  return {
    name: 'Le code des joyaux', text: 'Comptez les joyaux de chaque couleur et réglez les chiffres.', things,
    hint: () => { const i = things.findIndex((t, k) => t.value !== goal[k]); return i < 0 ? '' : `Il y a ${goal[i]} joyau${goal[i] > 1 ? 'x' : ''} de couleur ${hues[i][1]}.`; },
    update() {}, solve() { things.forEach((t, k) => { while (t.value !== goal[k] && !s.won) t.use(); }); },
  };
}

// ---------- 8. La balance du roi ----------
function balance(s) {
  const n = 4 + Math.min(3, s.n), weights = s.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n), pickN = 2 + (s.n > 1 ? 1 : 0), chosen = s.shuffle(weights.map((_, i) => i)).slice(0, pickN), goal = chosen.reduce((t, i) => t + weights[i], 0), xs = row(n, 9), taken = Array(n).fill(false);
  const sum = () => weights.reduce((t, w, i) => t + (taken[i] ? w : 0), 0);
  const panel = parchemin(s, -3.9, draw);
  function draw(g, w, h) { const t = sum(); big(g, `${t}`, w * 0.27, h * 0.5, 150, t === goal ? '#1f8a4a' : t > goal ? '#c2334d' : '#2b2440'); big(g, t === goal ? '=' : t > goal ? '>' : '<', w * 0.5, h * 0.5, 100, '#8a6a3a'); big(g, `${goal}`, w * 0.74, h * 0.5, 150, '#8a5a14'); }
  // La balance : un fléau qui penche.
  const stand = group(s.g, 0, 0, -3.6), beam = group(stand, 0, 2.3, 0);
  put(stand, fut(0.55, 0.8, 0.4, 16), gold(), [0, 0.2, 0]); put(stand, cyl(0.1, 0.14, 2.2, 10), gold(), [0, 1.3, 0]); put(beam, box(3.2, 0.13, 0.16, 0.04), gold()); put(beam, ball(0.2), paint('#e2475f'));
  const pans = [-1, 1].map((k) => { const g = group(beam, k * 1.5, 0, 0); for (const a of [0, 2.1, 4.2]) { const m = put(g, cyl(0.015, 0.015, 1.1, 5), dark(), [Math.cos(a) * 0.28, -0.5, Math.sin(a) * 0.28]); m.rotation.z = Math.cos(a) * 0.5; m.rotation.x = -Math.sin(a) * 0.5; } put(g, cyl(0.62, 0.4, 0.14, 20), gold(), [0, -1.06, 0]); return g; });
  put(pans[1], box(0.6, 0.6, 0.6, 0.1), paint('#8a5a14', { rough: 0.3, metal: 0.5 }), [0, -0.7, 0]);
  s.solid(0, -3.6, 1);
  const things = weights.map((w, i) => {
    const x = xs[i], z = 0.6, [color] = HUES[i % HUES.length], c = document.createElement('canvas'); c.width = c.height = 128;
    const g2 = c.getContext('2d'); g2.fillStyle = color; g2.fillRect(0, 0, 128, 128); g2.textAlign = 'center'; g2.textBaseline = 'middle'; disc(g2, 64, 64, 46, '#fff7e4'); big(g2, String(w), 64, 69, 74);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    put(s.g, fut(0.5, 0.62, 0.55, 14), pierre('#b9ad9c', '#857a6c'), [x, 0.28, z]);
    const size = 0.55 + w * 0.045, stone = group(s.g, x, 0.56 + size / 2, z), top = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.92, size * 0.92), new THREE.MeshBasicMaterial({ map: tex }));
    put(stone, box(size, size, size, 0.08), paint(color)); top.position.y = size / 2 + 0.01; top.rotation.x = -Math.PI / 2; stone.add(top); const face = top.clone(); face.position.set(0, 0, size / 2 + 0.01); face.rotation.x = 0; stone.add(face);
    s.solid(x, z, 0.65);
    return { x, z, stone, size, label: 'Poser ou reprendre la pierre', use() { taken[i] = !taken[i]; sound.tone(taken[i] ? 260 : 180, 0.2, { type: 'triangle', gain: 0.14 }); panel.redraw(draw); if (sum() === goal) s.win(); } };
  });
  return {
    name: 'La balance du roi', text: 'Choisissez les pierres qui font exactement le poids demandé.', things,
    hint: () => `La pierre ${weights[chosen[0]]} en fait partie${s.n > 1 ? `, la ${weights[chosen[1]]} aussi` : ''}.`,
    update(dt) {
      const tilt = THREE.MathUtils.clamp((sum() - goal) * 0.05, -0.32, 0.32);
      beam.rotation.z += (tilt - beam.rotation.z) * Math.min(1, dt * 5);
      for (const p of pans) p.rotation.z = -beam.rotation.z;
      let k = 0;
      things.forEach((t, i) => { const to = taken[i] ? [-1.5 + (k % 2 ? 0.22 : -0.22), 1.35 + Math.floor(k++ / 2) * 0.6 + beam.rotation.z * -1.5, -3.6, 0.62] : [t.x, 0.56 + t.size / 2, t.z, 1]; t.stone.position.x += (to[0] - t.stone.position.x) * Math.min(1, dt * 7); t.stone.position.y += (to[1] - t.stone.position.y) * Math.min(1, dt * 7); t.stone.position.z += (to[2] - t.stone.position.z) * Math.min(1, dt * 7); t.stone.scale.setScalar(t.stone.scale.x + (to[3] - t.stone.scale.x) * Math.min(1, dt * 7)); });
    },
    solve() { taken.fill(false); for (const i of chosen) if (!s.won) things[i].use(); },
  };
}

// ---------- 9. Les miroirs et le rayon ----------
function miroirs(s) {
  const COLS = 5, ROWS = 4, cell = 1.75, X = (c) => (c - 2) * cell, Z = (r) => -3.6 + r * cell, want = 2 + Math.min(3, s.n);
  let plan = null;
  for (let tries = 0; !plan && tries < 400; tries++) {
    let c = -1, r = Math.floor(s.random() * ROWS), dx = 1, dz = 0, ok = true;
    const used = new Set(), mirrors = [], start = r;
    for (let k = 0; k <= want && ok; k++) {
      const steps = 1 + Math.floor(s.random() * 3);
      for (let i = 0; i < steps && ok; i++) { c += dx; r += dz; if (c < 0 || c >= COLS || r < 0 || r >= ROWS || used.has(`${c},${r}`)) ok = false; else used.add(`${c},${r}`); }
      if (!ok) break;
      if (k === want) plan = { start, mirrors, gem: [c, r] };
      else { const sign = s.random() < 0.5 ? 1 : -1, [nx, nz] = dx ? [0, sign] : [sign, 0]; mirrors.push({ c, r, goal: dx * nz + dz * nx > 0 ? 1 : 0 }); dx = nx; dz = nz; }
    }
  }
  plan ??= { start: 1, mirrors: [{ c: 2, r: 1, goal: 1 }], gem: [2, 3] };
  // « 1 » : le miroir « \ » (vers l'est on repart au sud) ; « 0 » : le miroir « / ».
  const things = plan.mirrors.map(({ c, r, goal }) => {
    const x = X(c), z = Z(r), g = group(s.g, x, 0, z), t = { x, z, c, r, g, goal, at: s.random() < 0.5 ? 0 : 1, label: 'Tourner le miroir' };
    put(s.g, fut(0.55, 0.65, 0.3, 16), pierre('#b9ad9c', '#857a6c'), [x, 0.15, z]);
    put(g, box(1.45, 1.3, 0.1, 0.04), gold(), [0, 1, 0]); put(g, box(1.25, 1.1, 0.14, 0.02), paint('#dff4ff', { rough: 0.05, metal: 0.5 }), [0, 1, 0]);
    s.solid(x, z, 0.6);
    t.use = () => { t.at = 1 - t.at; sound.clack(); trace(); };
    return t;
  });
  if (things.every((t) => t.at === t.goal)) things[0].at = 1 - things[0].at;
  const sz = Z(plan.start), gemX = X(plan.gem[0]), gemZ = Z(plan.gem[1]);
  put(s.g, fut(0.5, 0.6, 1.3, 14), steel(), [-5.3, 0.65, sz]); put(s.g, ball(0.36), glow('#fff0a0', 1.6, 3), [-5.3, 1.05, sz]);
  put(s.g, fut(0.5, 0.6, 0.5, 14), pierre('#b9ad9c', '#857a6c'), [gemX, 0.25, gemZ]);
  const gem = put(s.g, new THREE.OctahedronGeometry(0.45), paint('#7a4fe0', { rough: 0.1 }), [gemX, 1.05, gemZ]);
  s.solid(gemX, gemZ, 0.7);
  const rays = group(s.g), beamMat = new THREE.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: 0.92 });
  let dirty = true;
  function trace() {
    while (rays.children.length) { const m = rays.children[0]; m.geometry.dispose(); m.removeFromParent(); }
    let c = -1, r = plan.start, dx = 1, dz = 0, x0 = -5.1, z0 = sz, hit = false;
    const draw = (x, z) => { const d = Math.hypot(x - x0, z - z0); if (d < 0.05) return; const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x - x0) + 0.1, 0.1, Math.abs(z - z0) + 0.1), beamMat); m.position.set((x + x0) / 2, 1.05, (z + z0) / 2); rays.add(m); x0 = x; z0 = z; };
    for (let i = 0; i < 40; i++) {
      c += dx; r += dz;
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) { draw(X(c) - dx * 0.4, Z(r) - dz * 0.4); break; }
      if (c === plan.gem[0] && r === plan.gem[1]) { draw(gemX, gemZ); hit = true; break; }
      const m = things.find((t) => t.c === c && t.r === r);
      if (m) { draw(X(c), Z(r)); [dx, dz] = m.at ? [dz, dx] : [-dz, -dx]; }
    }
    dirty = false;
    if (hit) { light(gem, true, '#c9a0ff'); s.win(); }
  }
  return {
    name: 'Les miroirs et le rayon', text: 'Tournez les miroirs pour mener la lumière jusqu’au joyau.', things,
    hint: () => { const t = things.find((m) => m.at !== m.goal); return t ? `Tournez le miroir ${t.x < -1 ? 'de gauche' : t.x > 1 ? 'de droite' : 'du milieu'}, ${t.z < -1.5 ? 'au fond' : t.z > 0.3 ? 'devant' : 'au centre'}.` : ''; },
    update(dt, time) { if (dirty) trace(); gem.rotation.y = time; for (const t of things) t.g.rotation.y += ((t.at ? -Math.PI / 4 : Math.PI / 4) - t.g.rotation.y) * Math.min(1, dt * 12); },
    solve() { for (const t of things) t.at = t.goal; trace(); },
  };
}

// ---------- 10. Le chaudron des couleurs ----------
function potions(s) {
  const BASE = [['#e2475f', 'rouge'], ['#ffd23f', 'jaune'], ['#3f7fd8', 'bleu']], MIX = { 'rouge+jaune': ['#ff8a2a', 'orange'], 'jaune+bleu': ['#2fbf6a', 'vert'], 'rouge+bleu': ['#9a5be0', 'violet'] };
  const names = Object.keys(MIX), need = [2, 2, 3, 4, 5][s.n], list = [];
  while (list.length < need) { const k = s.pick(names); if (k !== list.at(-1)) list.push(k); }
  let at = 0, pour = [], bubbling = 0;
  const panel = parchemin(s, -3.9, draw);
  function draw(g, w, h) { list.forEach((k, i) => { const x = (w * (i + 0.5)) / need, r = Math.min(58, (w / need) * 0.38); disc(g, x, h * 0.45, r, MIX[k][0]); if (i < at) big(g, '✓', x, h * 0.47, r * 1.5, '#ffffff'); if (i === at) arrow(g, x, h * 0.84, 22, true); }); }
  put(s.g, new THREE.SphereGeometry(1.25, 28, 18, 0, 6.3, 1.05, 2.1), paint('#2b2733', { rough: 0.35, metal: 0.4, side: THREE.DoubleSide }), [0, 1.1, -1.4]); put(s.g, ring(1.1, 0.13), steel(), [0, 1.72, -1.4]);
  const soup = put(s.g, cyl(1.06, 1.06, 0.06, 28), glow('#b9f5d0', 0.8, 1.8), [0, 1.6, -1.4]);
  const tint = (color) => { soup.userData.pair = glow(color, 0.9, 2); applyStyle(soup); };
  s.solid(0, -1.4, 1.5);
  const things = BASE.map(([color, name], i) => {
    const x = (i - 1) * 3.2, z = 2.4, g = group(s.g, x, 0, z);
    put(g, box(1.1, 0.7, 0.9, 0.06), wood(), [0, 0.35, 0]); const flask = group(g, 0, 0.7, 0);
    put(flask, ball(0.36, 18, 14), glow(color, 0.5, 1.4), [0, 0.34, 0]); put(flask, cyl(0.12, 0.15, 0.45, 12), paint('#dff4ff', { rough: 0.05 }), [0, 0.8, 0]); put(flask, cyl(0.14, 0.12, 0.14, 10), wood(), [0, 1.08, 0]);
    s.solid(x, z, 0.8);
    return { x, z, flask, tip: 0, label: 'Verser le flacon', use() {
      if (bubbling > 0 || pour.includes(name)) return;
      this.tip = 0.7; pour.push(name); tint(color); sound.hiss(0.3, { freq: 1400, gain: 0.12 });
      if (pour.length < 2) return;
      const made = names.find((k) => k.split('+').every((v) => pour.includes(v)));
      tint(MIX[made][0]); bubbling = 0.8; pour = [];
      if (made === list[at]) { at++; sound.note(5 + at * 2, 0.2); panel.redraw(draw); if (at >= list.length) s.win(); } else s.oops(`Raté : cela donne du ${MIX[made][1]}.`);
    } };
  });
  return {
    name: 'Le chaudron des couleurs', text: 'Mélangez deux flacons pour obtenir chaque couleur du parchemin, dans l’ordre.', things,
    hint: () => `Pour le ${MIX[list[at]][1]}, versez le ${list[at].replace('+', ' puis le ')}.`,
    update(dt, time) { bubbling = Math.max(0, bubbling - dt); soup.position.y = 1.6 + Math.sin(time * 5) * 0.02 + (bubbling > 0 ? 0.08 : 0); for (const t of things) { t.tip = Math.max(0, t.tip - dt); t.flask.rotation.x = -Math.sin((t.tip / 0.7) * Math.PI) * 1.3; } },
    solve() { s.win(); },
  };
}

export const ENIGMES = { leviers, dalles, chevaliers, torches, cristaux, cle, code, balance, miroirs, potions };
