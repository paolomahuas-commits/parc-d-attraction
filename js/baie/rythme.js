// La bande de flèches qui défilent vers le cercle : la danse du feu, le concert et la soirée mousse.
import { sound } from '../audio.js';
export const WAYS = ['left', 'down', 'up', 'right'];
export const TONES = { left: '#ff5d97', down: '#2fbf8a', up: '#3f8fe8', right: '#ffb52e' };
const FLECHES = { left: '←', down: '↓', up: '↑', right: '→' }, WINDOW = 0.24;

// « air » : { bpm, base (Hz), notes (demi-tons), son, mesure }. « niveau » : de 0,5 à 1,6.
export function bande(run, air, { niveau = 1, duree = 45, voix = null, suite = null, hit, miss, beat } = {}) {
  const canvas = document.createElement('canvas'), b = { t: -0.6, notes: [], good: 0, combo: 0, best: 0, miss: 0, beat: 60 / air.bpm, n: -1, done: false };
  canvas.width = 760; canvas.height = 130; canvas.className = 'danse';
  run.stage.append(canvas);
  let last = '';
  for (let n = 4, t = 0; t < duree - 2; n++) {
    t = n * b.beat;
    // « suite » : les flèches d'une danse écrite d'avance, une par temps, reprise en boucle.
    if (suite) { const w = suite[(n - 4) % suite.length]; if (w) b.notes.push({ t, w, k: (n - 4) % suite.length }); continue; }
    if (run.random() > 0.45 + niveau * 0.3) continue;
    let w = run.pick(WAYS);
    if (w === last && run.random() < 0.6) w = run.pick(WAYS);
    last = w;
    b.notes.push({ t, w });
    if (niveau > 0.9 && run.random() < (niveau - 0.7) * 0.4) b.notes.push({ t: t + b.beat / 2, w: run.pick(WAYS) });
  }
  b.total = b.notes.length;
  const f = (k) => air.base * 2 ** (k / 12);
  b.hit = (way) => {
    const o = b.notes.filter((q) => !q.done && q.w === way && Math.abs(q.t - b.t) < WINDOW).sort((p, q) => Math.abs(p.t - b.t) - Math.abs(q.t - b.t))[0];
    if (!o) { b.combo = 0; b.miss++; sound.click(0.6); miss?.(way); return null; }
    o.done = 'ok'; b.good++; b.combo++; b.best = Math.max(b.best, b.combo);
    const off = Math.abs(o.t - b.t), step = air.notes[Math.round(o.t / b.beat) % air.notes.length];
    (voix ?? ((k) => sound.tone(f(k + 12), 0.3, { type: 'triangle', gain: 0.14 })))(step, air.base);
    hit?.(way, off, b, o);
    return off < 0.08 ? 'Parfait !' : off < 0.15 ? 'Très bien !' : 'Bien !';
  };
  b.update = (dt) => {
    b.t += dt;
    const n = Math.floor(b.t / b.beat);
    if (n !== b.n && n >= 0) {
      b.n = n;
      beat?.(n);
    }
    // À deux, un seul accompagnement : celui du premier joueur.
    if (n !== b.m && n >= 0) {
      b.m = n;
      if (run.drives) {
        if (n % air.mesure === 0) { sound.tone(f(0) / 2, b.beat * 0.9, { type: 'triangle', gain: 0.15 }); sound.hiss(0.06, { freq: 180, gain: 0.2, type: 'lowpass' }); } else sound.hiss(0.04, { freq: 5200, gain: 0.05 });
        sound.tone(f(air.notes[n % air.notes.length] + (Math.floor(n / 16) % 2 ? 5 : 0)), b.beat * 0.7, { type: air.son, gain: air.son === 'sine' || air.son === 'triangle' ? 0.08 : 0.03 });
      }
    }
    for (const o of b.notes) if (!o.done && b.t - o.t > WINDOW) { o.done = 'raté'; b.combo = 0; miss?.(null); }
    const g = canvas.getContext('2d'), L = 130;
    g.clearRect(0, 0, 760, 130);
    g.fillStyle = 'rgba(25,22,60,.72)'; g.beginPath(); g.roundRect(0, 10, 760, 110, 55); g.fill();
    g.lineWidth = 7; g.strokeStyle = b.combo > 4 ? '#ffd23f' : '#ffffff'; g.beginPath(); g.arc(L, 65, 42 + Math.max(0, 1 - (((b.t / b.beat) % 1 + 1) % 1) * 4) * 5, 0, 7); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 52px system-ui, sans-serif';
    for (const o of b.notes) { const x = L + (o.t - b.t) * 260; if (x < -40 || x > 740 || o.done === 'ok') continue; g.globalAlpha = o.done ? 0.25 : 1; g.fillStyle = TONES[o.w]; g.beginPath(); g.arc(x, 65, 34, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillText(FLECHES[o.w], x, 64); }
    g.globalAlpha = 1;
    b.done = b.t >= duree;
  };
  return b;
}

// La même musique, sans les flèches : un spectacle, un film ou une soirée. « son(n) » à chaque temps.
export function orchestre(air, { fort = 1, beat } = {}) {
  const o = { t: 0, n: -1, beat: 60 / air.bpm }, f = (k) => air.base * 2 ** (k / 12), doux = air.son === 'sine' || air.son === 'triangle';
  o.update = (dt) => {
    o.t += dt;
    const n = Math.floor(o.t / o.beat);
    if (n === o.n) return;
    o.n = n;
    const k = air.notes[n % air.notes.length] + (Math.floor(n / 16) % 2 ? 5 : 0);
    sound.tone(f(k), o.beat * 0.8, { type: air.son, gain: (doux ? 0.1 : 0.035) * fort });
    if (n % air.mesure === 0) { sound.tone(f(0) / 2, o.beat * 1.6, { type: 'triangle', gain: 0.14 * fort }); sound.hiss(0.06, { freq: 180, gain: 0.18 * fort, type: 'lowpass' }); }
    else if (n % 2) sound.hiss(0.04, { freq: 5200, gain: 0.04 * fort });
    beat?.(n);
  };
  return o;
}
