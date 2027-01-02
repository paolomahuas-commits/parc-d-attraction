// 13. Dessiner son grand huit : on trace la voie vue d'en haut, au doigt, à la souris ou au stick droit.
// Le relief, les figures et le retour à la gare se calculent tout seuls.
import { THREE, rng } from '../core.js';
import { sound } from '../audio.js';
import { Builder, FLAG } from '../track.js';
import { boucle } from './atelier.js';

const LEAD = 62, VIEW = { x0: -78, x1: 202, z0: -105, z1: 105 }, MOST = 1100, GAP = 7;
const smooth = (t) => t * t * (3 - 2 * t);
export const RELIEFS = [
  ['montagnes russes', (u, r) => 15 - u * 8 + Math.sin(u * 21 + r) * 8],
  ['collines douces', (u, r) => 14 - u * 8 + Math.sin(u * 11 + r) * 3.5],
  ['plongeon géant', (u, r) => (u < 0.16 ? 24 + 20 * smooth(u / 0.16) : u < 0.3 ? 44 - 40 * smooth((u - 0.16) / 0.14) : 9 + Math.sin(u * 26 + r) * 6)],
  ['rase-mottes', (u, r) => 4.5 + Math.abs(Math.sin(u * 24 + r)) * 3],
  ['surprise', (u, r) => 13 + Math.sin(u * (9 + (r % 7)) + r) * 7 + Math.sin(u * (23 + (r % 11)) + r * 2) * 5],
];
export const FIGURES = [['aucune', 0], ['un looping', 1], ['deux loopings', 2], ['trois loopings', 3], ['quatre loopings', 4]];
export const empty = () => ({ pts: [], relief: 0, figures: 1, seed: 1 });

// Le trait, lissé et découpé en pas réguliers, dans le repère de la gare.
function resample(pts, gap) {
  const out = [pts[0]];
  let last = pts[0], left = gap;
  for (const p of pts.slice(1)) {
    let d = Math.hypot(p[0] - last[0], p[1] - last[1]);
    while (d >= left && d > 0) {
      last = [last[0] + ((p[0] - last[0]) * left) / d, last[1] + ((p[1] - last[1]) * left) / d];
      out.push(last);
      d = Math.hypot(p[0] - last[0], p[1] - last[1]);
      left = gap;
    }
    left -= d;
    last = p;
  }
  return out;
}
const cross = (a, b, c, d) => {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};

export function composeDrawing(ground, draw) {
  const b = new Builder(ground.x, 2, ground.z, 90);
  b.mark('quai').straight(16, 0, FLAG.STATION).straight(40, 22, FLAG.LIFT).straight(6, 0);
  let line = resample([[LEAD, 0], [LEAD + 16, 0], ...draw.pts], GAP);
  for (let k = 0; k < 9; k++) line = line.map((p, i) => (i < 2 || i === line.length - 1 ? p : [(line[i - 1][0] + p[0] * 2 + line[i + 1][0]) / 4, (line[i - 1][1] + p[1] * 2 + line[i + 1][1]) / 4]));
  line = resample(line, GAP);
  const n = line.length, start = b.pts.length - 1;
  if (n > 4) {
    const seed = rng(draw.seed * 97 + 5)() * 40, high = line.map((_, i) => {
      const u = i / (n - 1), want = Math.max(3, RELIEFS[draw.relief][1](u, seed));
      return THREE.MathUtils.lerp(24, want, smooth(Math.min(1, i / 7)));
    });
    // Les loopings vont là où la voie est la plus droite, assez loin les uns des autres.
    const bend = line.map((_, i) => {
      if (i < 9 || i > n - 7) return 99;
      let s = 0;
      for (let k = i - 3; k <= i + 3; k++) { const a = line[k - 1], m = line[k], c = line[k + 1]; s += Math.abs(Math.atan2((m[0] - a[0]) * (c[1] - m[1]) - (m[1] - a[1]) * (c[0] - m[0]), (m[0] - a[0]) * (c[0] - m[0]) + (m[1] - a[1]) * (c[1] - m[1]))); }
      return s;
    });
    const loops = [];
    const order = bend.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
    for (const [v, i] of order) if (v < 1.4 && loops.length < FIGURES[draw.figures][1] && loops.every((k) => Math.abs(k - i) > 9)) loops.push(i);
    for (const k of loops) for (let i = 0; i < n; i++) { const w = Math.max(0, 1 - Math.max(0, Math.abs(i - k) - 1) / 5); high[i] = THREE.MathUtils.lerp(high[i], 4, smooth(w)); }
    // Là où le trait se recoupe, la voie passe par-dessus.
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 3; j < n - 1; j++) if (cross(line[i], line[i + 1], line[j], line[j + 1]) && Math.abs(high[i] - high[j]) < 6.5) lift(j, high[i] + 7.5 - high[j]);
      const over = [[-6, 0], [LEAD, 0]];
      if (i > 2 && cross(line[i], line[i + 1], ...over)) { const x = line[i][0], y = 2 + 22 * smooth(Math.min(1, Math.max(0, (x - 16) / 40))); if (Math.abs(high[i] - y) < 7) lift(i, y > 9 ? 3 - high[i] : y + 8 - high[i]); }
    }
    function lift(at, by) { for (let k = Math.max(0, at - 6); k <= Math.min(n - 1, at + 7); k++) high[k] = Math.max(2.6, high[k] + by * smooth(Math.max(0, 1 - Math.abs(k - at - 0.5) / 6.5))); }
    const speed = (y) => Math.min(25, Math.max(8, 9 + (27 - y) * 0.68));
    let chunk = [];
    const flush = () => { if (chunk.length > 1) b.spline(chunk, { v: speed(b.pos.y) }); chunk = []; };
    for (let i = 1; i < n; i++) {
      chunk.push([ground.x + line[i][0], high[i], ground.z + line[i][1], { v: speed(high[i]) }]);
      if (loops.includes(i)) { flush(); b.v = 20; b.loop(6.4, line[i][1] > 0 ? 4 : -4); i += 1; }
    }
    flush();
  }
  const end = b.pts.length - 1;
  boucle(b);
  const track = b.open();
  track.raw = b.pts.map((o) => o.p);
  track.parts = n > 4 ? [[start, end]] : [];
  return track;
}

// La feuille quadrillée où l'on trace.
export function makeSheet(draw, changed) {
  const canvas = document.createElement('canvas');
  canvas.className = 'feuille-dessin';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'La feuille où tracer la voie, vue d’en haut');
  let down = false, strokes = [], used = 0, push = 0;
  const scale = () => Math.min(canvas.clientWidth / (VIEW.x1 - VIEW.x0), canvas.clientHeight / (VIEW.z1 - VIEW.z0));
  const origin = () => { const k = scale(); return [(canvas.clientWidth - (VIEW.x1 - VIEW.x0) * k) / 2 - VIEW.x0 * k, (canvas.clientHeight - (VIEW.z1 - VIEW.z0) * k) / 2 - VIEW.z0 * k]; };
  const length = () => draw.pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - draw.pts[i - 1][0], p[1] - draw.pts[i - 1][1]) : 0), 0);
  const add = (x, z) => {
    x = Math.min(VIEW.x1 - 4, Math.max(VIEW.x0 + 4, x));
    z = Math.min(VIEW.z1 - 4, Math.max(VIEW.z0 + 4, z));
    const last = draw.pts.at(-1) ?? [LEAD + 16, 0], d = Math.hypot(x - last[0], z - last[1]);
    if (d < 3 || used + d > MOST) return used + d > MOST;
    draw.pts.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
    used += d;
    if (draw.pts.length % 6 === 0) sound.note((draw.pts.length / 6) % 12, 0.03);
    sheet.paint();
    return false;
  };
  const where = (e) => { const r = canvas.getBoundingClientRect(), k = scale() * (r.width / canvas.clientWidth), [ox, oy] = origin(), f = r.width / canvas.clientWidth; return [(e.clientX - r.left - ox * f) / k, (e.clientY - r.top - oy * f) / k]; };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    down = true;
    canvas.setPointerCapture?.(e.pointerId);
    strokes.push(draw.pts.length);
    add(...where(e));
  });
  canvas.addEventListener('pointermove', (e) => { if (down) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) add(...where(q)); });
  const stop = () => { if (down) (down = false), changed(length() >= MOST - 6); };
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, stop);

  const sheet = {
    canvas,
    clear() { draw.pts.length = 0; strokes = []; used = 0; sheet.paint(); changed(); },
    undo() { draw.pts.length = strokes.pop() ?? 0; used = length(); sheet.paint(); changed(); },
    // Un tracé au hasard : une promenade qui reste dans la feuille.
    random() {
      draw.pts.length = 0;
      used = 0;
      let x = LEAD + 16, z = 0, a = 0, turn = 0;
      for (let i = 0; i < 90; i++) {
        turn = Math.max(-0.34, Math.min(0.34, turn + (Math.random() - 0.5) * 0.24));
        const out = x > 165 || x < -40 || Math.abs(z) > 72;
        if (out) { const home = Math.atan2(-z, 60 - x); a += Math.atan2(Math.sin(home - a), Math.cos(home - a)) * 0.3; } else a += turn;
        x += Math.cos(a) * 7;
        z += Math.sin(a) * 7;
        add(x, z);
      }
      strokes = [0];
      draw.seed = 1 + Math.floor(Math.random() * 900);
      sheet.paint();
      changed();
    },
    // Le stick droit fait avancer le trait, comme un serpent.
    steer(x, y, dt) {
      const force = Math.hypot(x, y);
      if (force < 0.3) { if (push) (push = 0), changed(); return; }
      if (!push) strokes.push(draw.pts.length);
      const last = draw.pts.at(-1) ?? [LEAD + 16, 0];
      push += dt * 62 * force;
      if (push < 4) return;
      add(last[0] + (x / force) * push, last[1] + (y / force) * push);
      push = 0.001;
    },
    paint() {
      const W = canvas.clientWidth, H = canvas.clientHeight, fine = Math.min(2, devicePixelRatio || 1);
      if (!W || !H) return;
      if (canvas.width !== Math.round(W * fine) || canvas.height !== Math.round(H * fine)) (canvas.width = Math.round(W * fine)), (canvas.height = Math.round(H * fine));
      const g = canvas.getContext('2d'), k = scale(), [ox, oy] = origin();
      g.setTransform(fine, 0, 0, fine, 0, 0);
      g.fillStyle = '#2f6fbf';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      g.lineWidth = 1;
      g.beginPath();
      for (let x = ox % (10 * k); x < W; x += 10 * k) g.moveTo(x, 0), g.lineTo(x, H);
      for (let y = oy % (10 * k); y < H; y += 10 * k) g.moveTo(0, y), g.lineTo(W, y);
      g.stroke();
      g.lineCap = g.lineJoin = 'round';
      const path = (pts, color, width, dash = []) => {
        g.setLineDash(dash);
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        pts.forEach(([x, z], i) => (i ? g.lineTo(ox + x * k, oy + z * k) : g.moveTo(ox + x * k, oy + z * k)));
        g.stroke();
        g.setLineDash([]);
      };
      path([[0, 0], [LEAD + 16, 0]], '#ffd23f', 7);
      path([[LEAD + 8, -7], [LEAD + 17, 0], [LEAD + 8, 7]], '#ffd23f', 5);
      const line = [[LEAD + 16, 0], ...draw.pts], end = line.at(-1);
      if (line.length > 1) {
        path(line, '#1d2150', 10);
        path(line, '#fff7ef', 5);
        path([end, [-40, end[1] * 0.4], [0, 0]], 'rgba(255, 255, 255, 0.55)', 3, [7, 8]);
      }
      g.fillStyle = '#e2475f';
      g.beginPath();
      g.arc(ox + end[0] * k, oy + end[1] * k, 8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = '800 14px Figtree, system-ui, sans-serif';
      g.fillText('Gare', ox - 4, oy - 10);
      if (!draw.pts.length) { g.textAlign = 'center'; g.fillText('Tracez la voie à partir de la flèche', W / 2, 24); g.textAlign = 'left'; }
      else g.fillText(`${Math.round(used)} m sur ${MOST}`, 12, 22);
    },
  };
  used = length();
  return sheet;
}
