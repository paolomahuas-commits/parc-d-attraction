// Les spectacles de dominos : plans de pose et dessins cachés.
import { Layout } from './dominoes.js';
import { rainbow, PARTY, mandala, sunburst, galaxy, flower, tornado, ribbons, beads, maze, surprise } from './patterns.js';

// ---------- Dessins : peints sur une petite toile, puis lus case par case ----------
function picture(cols, rows, draw) {
  const k = 8;
  const canvas = document.createElement('canvas');
  canvas.width = cols * k;
  canvas.height = rows * k;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.scale(k, k);
  draw(g, cols, rows);
  const data = g.getImageData(0, 0, canvas.width, canvas.height).data;
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const i = ((r * k + k / 2) * canvas.width + c * k + k / 2) * 4;
    return `#${[data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }));
}

const fill = (g, color) => { g.fillStyle = color; };
function disc(g, x, y, rx, ry, color, a0 = 0, a1 = Math.PI * 2) {
  fill(g, color);
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, a0, a1);
  g.fill();
}
function poly(g, color, points) {
  fill(g, color);
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
}
function gradient(g, x0, y0, x1, y1, stops) {
  const grad = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
  return grad;
}
function star(g, x, y, r, color) {
  poly(g, color, Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
    return [x + Math.cos(a) * d, y + Math.sin(a) * d];
  }));
}

function whale(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  disc(g, 0, 2, 11, 7.5, '#2457c9');
  poly(g, '#2457c9', [[8, 2], [15, -5], [13.5, 2], [16, 6]]);
  disc(g, -1, 4.2, 9, 4.6, '#d9f1ff', 0, Math.PI);
  disc(g, -5.5, 0, 1.9, 1.9, '#ffffff');
  disc(g, -6, 0.2, 1.1, 1.1, '#101430');
  disc(g, -3.5, 3, 1.6, 0.9, '#ff7fa6');
  for (const [dx, dy] of [[-2.5, -10], [0, -11.5], [2.5, -10], [0, -8.5], [0, -7]]) disc(g, -2 + dx, dy + 2, 1.1, 1.1, '#8fe4ff');
  g.restore();
}
function donut(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  disc(g, 0, 0, 11, 11, '#d98b3f');
  disc(g, 0, -0.6, 9.6, 9.3, '#ff5fa0');
  disc(g, 0, 0, 3.6, 3.6, '#7fd3ff');
  const colors = ['#ffe14d', '#4ad2ff', '#ffffff', '#6fe063', '#a77bff'];
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4, d = 5 + ((i * 7) % 4);
    fill(g, colors[i % 5]);
    g.fillRect(Math.cos(a) * d - 0.8, Math.sin(a) * d - 0.5, 1.7, 1);
  }
  g.restore();
}
function iceCream(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  poly(g, '#e2a455', [[-6.5, 2], [6.5, 2], [0, 17]]);
  g.strokeStyle = '#a8682a';
  g.lineWidth = 0.9;
  for (let i = -5; i <= 5; i += 3.4) {
    g.beginPath(); g.moveTo(i, 2); g.lineTo(i * 0.2 + 2.5, 12); g.stroke();
    g.beginPath(); g.moveTo(i, 2); g.lineTo(i * 0.2 - 2.5, 12); g.stroke();
  }
  disc(g, 0, 0, 7.6, 5, '#ff7fb2');
  disc(g, 0, -6, 6.2, 4.6, '#6fe0b6');
  disc(g, 0, -11, 4.8, 4, '#ffe39a');
  disc(g, 0.6, -15.4, 2, 2, '#e8204f');
  g.restore();
}

const ART = {
  chat: () => picture(52, 46, (g, w, h) => {
    fill(g, gradient(g, 0, 0, 0, h, ['#ffb0c8', '#ffd9a0']));
    g.fillRect(0, 0, w, h);
    for (const s of [-1, 1]) {
      poly(g, '#e0782a', [[26 + s * 17, 3], [26 + s * 18, 20], [26 + s * 4, 12]]);
      poly(g, '#ff9fb4', [[26 + s * 15, 8], [26 + s * 15.5, 17], [26 + s * 8, 13]]);
    }
    disc(g, 26, 25, 19, 17, '#f08c34');
    for (const x of [20, 26, 32]) poly(g, '#c85f14', [[x - 2, 8.5], [x + 2, 8.5], [x, 15]]);
    disc(g, 26, 32, 11, 8, '#fff2e0');
    for (const s of [-1, 1]) {
      disc(g, 26 + s * 8, 22, 4.6, 5.2, '#ffffff');
      disc(g, 26 + s * 8, 22.5, 3.2, 4.2, '#2fb86a');
      disc(g, 26 + s * 8, 22.5, 1.2, 3.4, '#14102e');
      disc(g, 26 + s * 9, 20.6, 1, 1, '#ffffff');
      g.strokeStyle = '#3a2416';
      g.lineWidth = 0.9;
      for (const dy of [-3, 0, 3]) { g.beginPath(); g.moveTo(26 + s * 8, 31 + dy * 0.4); g.lineTo(26 + s * 24, 31 + dy * 1.4); g.stroke(); }
    }
    poly(g, '#ff5f8f', [[23.6, 27.6], [28.4, 27.6], [26, 30.6]]);
    g.strokeStyle = '#3a2416';
    g.lineWidth = 1.1;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(26 + s * 2.6, 32.4, 2.7, 0.15, Math.PI - 0.15); g.stroke(); }
  }),
  fusee: () => picture(48, 60, (g, w, h) => {
    fill(g, gradient(g, 0, 0, 0, h, ['#050a30', '#1c1660', '#4a2a86']));
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) disc(g, (i * 17.3) % w, (i * 29.7) % h, 0.7, 0.7, i % 4 ? '#ffffff' : '#ffd23f');
    disc(g, 38, 12, 6.5, 6.5, '#ffb03a');
    g.strokeStyle = '#ffe9b0';
    g.lineWidth = 1.4;
    g.beginPath(); g.ellipse(38, 12, 10.5, 2.6, -0.3, 0, Math.PI * 2); g.stroke();
    disc(g, 8, 50, 9, 9, '#2f8fe0');
    disc(g, 5, 47, 3.4, 2.6, '#3fc070');
    disc(g, 11, 53, 3, 2.2, '#3fc070');
    poly(g, '#e8243f', [[24, 6], [30, 18], [18, 18]]);
    g.fillStyle = '#f4f4fa';
    g.fillRect(18, 18, 12, 24);
    disc(g, 24, 26, 4.4, 4.4, '#e8243f');
    disc(g, 24, 26, 2.9, 2.9, '#58c8ff');
    poly(g, '#e8243f', [[18, 32], [11, 46], [18, 43]]);
    poly(g, '#e8243f', [[30, 32], [37, 46], [30, 43]]);
    poly(g, '#ff8a1f', [[19, 42], [29, 42], [24, 57]]);
    poly(g, '#ffe14d', [[21, 42], [27, 42], [24, 51]]);
  }),
  tournesol: () => picture(52, 52, (g, w, h) => {
    fill(g, gradient(g, 0, 0, 0, h, ['#2e8ff0', '#a8e4ff']));
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f8a3a';
    g.fillRect(24.5, 30, 3.5, 22);
    disc(g, 18, 43, 7, 3, '#3fae4a');
    disc(g, 34, 47, 7, 3, '#3fae4a');
    for (const [n, r, color, shift] of [[14, 14, '#ffb01f', 0.22], [14, 12, '#ffd93a', 0]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + shift;
        g.save();
        g.translate(26, 22);
        g.rotate(a);
        disc(g, r * 0.82, 0, r * 0.5, 3.1, color);
        g.restore();
      }
    }
    disc(g, 26, 22, 8.4, 8.4, '#6a3b14');
    for (let i = 0; i < 34; i++) disc(g, 26 + Math.cos(i * 2.4) * Math.sqrt(i) * 1.25, 22 + Math.sin(i * 2.4) * Math.sqrt(i) * 1.25, 0.75, 0.75, '#c98a34');
  }),
  aquarium: () => picture(72, 44, (g, w, h) => {
    fill(g, gradient(g, 0, 0, 0, h, ['#38c8e8', '#0a4a8a', '#062050']));
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8c880';
    g.fillRect(0, h - 5, w, 5);
    const fish = (x, y, s, body, band, dir) => {
      g.save();
      g.translate(x, y);
      g.scale(s * dir, s);
      poly(g, body, [[6, 0], [13, -6], [12, 0], [13, 6]]);
      disc(g, 0, 0, 9, 6, body);
      for (const dx of [-2.5, 2.5]) { g.fillStyle = band; g.fillRect(dx, -5.6, 2, 11.2); }
      disc(g, -5, -1.4, 2, 2, '#ffffff');
      disc(g, -5.4, -1.3, 1, 1, '#101430');
      g.restore();
    };
    fish(20, 15, 1.15, '#ff8a1f', '#ffffff', 1);
    fish(52, 24, 1.35, '#ffd93a', '#2457c9', -1);
    fish(30, 31, 0.75, '#ff4f8b', '#ffd0e0', 1);
    for (const [x, c] of [[6, '#3fd070'], [12, '#2fae60'], [63, '#3fd070'], [68, '#ff6a8a'], [44, '#9b6bff']]) {
      g.strokeStyle = c;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x, h - 4);
      g.bezierCurveTo(x - 4, h - 11, x + 4, h - 16, x, h - 23);
      g.stroke();
    }
    for (const [x, y, r] of [[37, 8, 1.6], [40, 13, 1], [39, 4, 1.1], [66, 10, 1.4]]) disc(g, x, y, r, r, '#d8fbff');
  }),
  vagues: () => picture(64, 40, (g, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = Math.hypot(x - w / 2, y - h / 2), a = Math.atan2(y - h / 2, x - w / 2);
        fill(g, rainbow(d / 17 + a / (Math.PI * 2)));
        g.fillRect(x, y, 1, 1);
      }
    }
  }),
  coeur: () => picture(56, 44, (g, w, h) => {
    fill(g, gradient(g, 0, 0, 0, h, ['#141a52', '#3b1d6e']));
    g.fillRect(0, 0, w, h);
    const heart = (s, color) => {
      fill(g, color);
      g.beginPath();
      for (let i = 0; i <= 80; i++) {
        const a = (i / 80) * Math.PI * 2;
        const x = w / 2 + 16 * Math.sin(a) ** 3 * s;
        const y = h / 2 - 1 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.fill();
    };
    [[1.22, '#ffffff'], [1.05, '#e3123f'], [0.8, '#ff3b6b'], [0.56, '#ff7a9c'], [0.32, '#ffc2d2']].forEach(([s, c]) => heart(s, c));
    for (const [x, y, r] of [[6, 7, 4.5], [49, 8, 5], [8, 36, 3.5], [48, 35, 4], [14, 22, 2], [43, 24, 2]]) star(g, x, y, r, '#ffd23f');
  }),
  parc: () => picture(84, 40, (g, w, h) => {
    fill(g, gradient(g, 0, 0, 0, h, ['#2e9cf0', '#b9ecff']));
    g.fillRect(0, 0, w, h);
    fill(g, '#4fbf55');
    g.fillRect(0, h - 6, w, 6);
    whale(g, 15, 24, 0.95);
    donut(g, 42, 19, 1.15);
    iceCream(g, 68, 21, 0.95);
    for (const x of [28, 56]) star(g, x, 6, 3.5, '#ffd23f');
  }),
  paysage: () => picture(80, 48, (g, w) => {
    fill(g, gradient(g, 0, 0, 0, 30, ['#2b1b6b', '#8b2f8f', '#ff5e62', '#ffb457']));
    g.fillRect(0, 0, w, 30);
    disc(g, 40, 28, 11, 11, '#ffe27a', Math.PI, Math.PI * 2);
    poly(g, '#4a2568', [[0, 30], [10, 17], [17, 24], [24, 14], [33, 30]]);
    poly(g, '#3a1c55', [[48, 30], [57, 19], [62, 24], [70, 12], [80, 26], [80, 30]]);
    poly(g, '#ffd9e0', [[21.6, 17.4], [24, 14], [26.6, 18.2]]);
    poly(g, '#ffd9e0', [[67.6, 15.4], [70, 12], [72.6, 15.6]]);
    fill(g, gradient(g, 0, 30, 0, 48, ['#d9597a', '#2b4fa8', '#10246b']));
    g.fillRect(0, 30, w, 18);
    for (let y = 31; y < 48; y += 2.6) {
      const half = 11 - (y - 30) * 0.45;
      fill(g, '#ffd36a');
      g.fillRect(40 - half + Math.sin(y * 3) * 2, y, half * 2, 1.1);
    }
    poly(g, '#14102e', [[8, 39], [21, 39], [18, 43], [11, 43]]);
    poly(g, '#fff4e0', [[14.5, 26], [14.5, 38], [22, 38]]);
    poly(g, '#ff8a4c', [[13.4, 29], [13.4, 38], [8, 38]]);
    poly(g, '#14102e', [[65, 48], [67.5, 30], [70, 30], [69, 48]]);
    for (const [dx, dy] of [[-9, 1], [-7, -5], [0, -7], [7, -5], [9, 1]]) poly(g, '#14102e', [[68, 30], [68 + dx * 0.6, 30 + dy - 1.5], [68 + dx, 30 + dy + 3], [68 + dx * 0.4, 30 + dy + 0.5]]);
    for (const [x, y] of [[14, 6], [30, 4], [52, 8], [70, 4], [61, 9]]) disc(g, x, y, 0.8, 0.8, '#ffffff');
  }),
  papillon: () => picture(60, 44, (g, w, h) => {
    fill(g, gradient(g, 0, 0, w, h, ['#1f7a4a', '#0e4a3c']));
    g.fillRect(0, 0, w, h);
    for (const s of [-1, 1]) {
      g.save();
      g.translate(w / 2, 0);
      g.scale(s, 1);
      disc(g, 12.5, 15, 13, 11.5, '#15102a');
      disc(g, 10, 30, 10, 10, '#15102a');
      disc(g, 12.5, 15, 11, 9.5, '#ff7b1c');
      disc(g, 10, 30, 8, 8, '#ffb11f');
      disc(g, 14, 13, 6, 5.5, '#ffd84d');
      disc(g, 11, 31, 3.6, 3.6, '#2fb8ff');
      disc(g, 17, 11, 2.2, 2.2, '#ffffff');
      for (const [x, y] of [[22, 19], [21, 8], [16, 33]]) disc(g, x, y, 1.1, 1.1, '#ffffff');
      g.strokeStyle = '#15102a';
      g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(1, 10); g.quadraticCurveTo(4, 4, 8, 2); g.stroke();
      g.restore();
    }
    disc(g, w / 2, 23, 2.4, 14, '#15102a');
    disc(g, w / 2, 9, 3, 3, '#15102a');
    for (const [x, y, c] of [[5, 40, '#ff5fa0'], [54, 40, '#ffffff'], [3, 4, '#a77bff'], [56, 5, '#ff5fa0']]) {
      for (let i = 0; i < 5; i++) disc(g, x + Math.cos(i * 1.256) * 2.4, y + Math.sin(i * 1.256) * 2.4, 1.7, 1.7, c);
      disc(g, x, y, 1.3, 1.3, '#ffd23f');
    }
  }),
};

export function wordArt(word) {
  const text = (word || 'PARC').toLocaleUpperCase('fr-FR').slice(0, 12);
  const probe = document.createElement('canvas').getContext('2d');
  const font = '800 17px Figtree, system-ui, sans-serif';
  probe.font = font;
  const cols = Math.min(150, Math.ceil(probe.measureText(text).width) + text.length + 6);
  return picture(cols, 22, (g, w, h) => {
    fill(g, '#141a52');
    g.fillRect(0, 0, w, h);
    g.font = font;
    g.textBaseline = 'middle';
    g.letterSpacing = '1px';
    let x = (w - probe.measureText(text).width - (text.length - 1)) / 2;
    [...text].forEach((letter, i) => {
      fill(g, PARTY[(i * 2) % PARTY.length]);
      g.fillText(letter, x, h / 2 + 1);
      x += probe.measureText(letter).width + 1;
    });
  });
}

// ---------- Courbes ----------
function spiral(cx, cz, r0, r1, a0, a1, points = 60) {
  return Array.from({ length: points + 1 }, (_, i) => {
    const k = i / points, a = a0 + (a1 - a0) * k, r = r0 + (r1 - r0) * k;
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  });
}
// Double spirale : on entre par la droite, on tourne jusqu'au centre, puis on ressort par la gauche entre les bras.
function doubleSpiral(cx, cz, R, turns = 2) {
  const inner = 1.7, a = turns * Math.PI * 2, r = inner / 2;
  return [
    ...spiral(cx, cz, R, inner, -a, 0, 90),
    ...spiral(cx + r, cz, r, r, 0, Math.PI, 8).slice(1),
    ...spiral(cx - r, cz, r, r, 0, -Math.PI, 8).slice(1),
    ...spiral(cx, cz, inner, R, Math.PI, Math.PI - a, 90).slice(1),
  ];
}

function arcs(L, cx, cz, from, radii, colors, h = 1) {
  // Une ligne de départ alimente chaque arc, du plus petit au plus grand.
  const z = cz - 0.62;
  let previous = from, last = null;
  radii.forEach((r, i) => {
    const feed = L.path([[cx + (i ? radii[i - 1] + 0.5 : r - 1.2), z], [cx + r, z]], { h, color: '#ffffff', from: previous });
    const arc = L.path(spiral(cx, cz, r, r, 0, Math.PI, 40), { h, color: colors[i % colors.length] });
    L.link(feed.last, arc.first);
    previous = feed.last;
    last = arc.last;
  });
  return { last };
}

const single = (build) => () => {
  const L = new Layout();
  const chain = build(L);
  if (chain) L.starts.push(chain.first);
  return L;
};
// Un dessin seul, centré sur la scène.
function centred(L, pixels, options = {}) {
  return L.field(pixels, { x0: -((pixels[0].length - 1) * 0.36) / 2, z0: -((pixels.length - 1) * 0.36) / 2, ...options });
}
const art = (name) => single((L) => centred(L, ART[name]()));

export const CATEGORIES = [
  { id: 'decouverte', name: 'Découverte' },
  { id: 'hypnose', name: 'Hypnotiques' },
  { id: 'tableaux', name: 'Tableaux' },
  { id: 'grands', name: 'Grands spectacles' },
];

// « wide » : figure à regarder en entier, que la caméra contourne lentement.
const figure = (build) => () => {
  const L = new Layout();
  L.starts.push(build(L).first);
  return L;
};

export const SHOWS = [
  { id: 'cinq', cat: 'decouverte', name: 'Les 5 premiers', info: 'Au ralenti, pour s’échauffer.', pace: 0.45,
    build: single((L) => L.path([[0, -1.3], [0, 1.3]], { count: 5, color: (u, i) => PARTY[i] })) },
  { id: 'vingt', cat: 'decouverte', name: 'La file de 20', info: 'Une file colorée qui serpente.', pace: 0.7,
    build: single((L) => L.path([[-2, -6], [1.6, -3], [-1.6, 0], [1.6, 3], [-1, 6]], { count: 20, h: 1, color: (u) => rainbow(u * 0.85) })) },
  { id: 'geants', cat: 'decouverte', name: 'Les géants', info: 'Des pièces deux fois plus grandes.', pace: 0.85,
    build: single((L) => L.path([[-3, -11], [2, -5.5], [-2, 0], [2, 5.5], [-1, 11]], { h: 2, count: 20, color: (u) => rainbow(0.55 + u * 0.6) })) },
  { id: 'crescendo', cat: 'decouverte', name: 'Toujours plus grand', info: 'De la taille d’un doigt à celle d’un immeuble.', pace: 0.9,
    build: single((L) => {
      let z = -16, previous = null, first = null;
      for (let i = 0; i < 17; i++) {
        const h = 0.2 * 1.29 ** i;
        const k = L.add(0, z, 0, h, PARTY[i % PARTY.length]);
        L.link(previous, k);
        first ??= k;
        previous = k;
        z += h * 0.68;
      }
      return { first };
    }) },
  { id: 'cent', cat: 'decouverte', name: 'La centaine', info: 'La file se sépare en deux, puis se rejoint.', pace: 1, wide: true,
    build: single((L) => {
      const head = L.path([[0, -13], [0, -9]], { color: '#ffc531' });
      const rejoin = L.path([[0, 9], [0, 14]], { color: '#ffc531' });
      for (const s of [-1, 1]) {
        const branch = L.path([[s * 0.5, -8.6], [s * 5.5, -5.5], [s * 2, -1], [s * 6.5, 3], [s * 3, 7], [s * 0.5, 8.6]], { color: (u) => rainbow(s > 0 ? u * 0.7 : 1 - u * 0.7) });
        L.link(head.last, branch.first);
        L.link(branch.last, rejoin.first);
      }
      return head;
    }) },

  { id: 'spirale', cat: 'hypnose', name: 'La double spirale', info: 'On entre, on tourne jusqu’au centre, on ressort.', pace: 1.15, wide: true,
    build: single((L) => L.path(doubleSpiral(0, 0, 11), { gap: 0.56, color: (u) => rainbow(u * 3) })) },
  { id: 'arcenciel', cat: 'hypnose', name: 'L’arc-en-ciel', info: 'Huit arcs tombent ensemble.', pace: 1, wide: true,
    build: single((L) => {
      const head = L.path([[-4, -13], [1.5, -10], [3.2, -6.4], [4.3, -5.62]], { color: '#ffffff' });
      arcs(L, 0, -5, head.last, [6, 7.1, 8.2, 9.3, 10.4, 11.5, 12.6, 13.7], PARTY);
      return head;
    }) },
  { id: 'mandala', cat: 'hypnose', name: 'Le mandala', info: 'Sept anneaux s’allument du centre vers l’extérieur.', pace: 1, wide: true,
    build: figure((L) => mandala(L, 0, 0, { rings: 7 })) },
  { id: 'rosace', cat: 'hypnose', name: 'La rosace', info: 'Des anneaux festonnés qui éclosent ensemble.', pace: 1, wide: true,
    build: figure((L) => mandala(L, 0, 0, { rings: 6, step: 2.2, wave: 0.2, petals: 8, hue: 0.55 })) },
  { id: 'galaxie', cat: 'hypnose', name: 'La galaxie', info: 'Six bras spiraux partent du noyau.', pace: 1.1, wide: true,
    build: figure((L) => galaxy(L, 0, 0, { arms: 6, radius: 18 })) },
  { id: 'soleil', cat: 'hypnose', name: 'Le bouquet', info: 'Des rayons qui se dédoublent comme un feu d’artifice.', pace: 0.8, wide: true,
    build: figure((L) => sunburst(L, 0, 0, { rays: 22, radius: 12 })) },
  { id: 'fleur', cat: 'hypnose', name: 'La grande fleur', info: 'Dix pétales s’ouvrent et reviennent au cœur.', pace: 0.9, wide: true,
    build: figure((L) => flower(L, 0, 0, { petals: 10, radius: 14 })) },
  { id: 'rubans', cat: 'hypnose', name: 'Les rubans', info: 'Onze rubans ondulent en une seule vague.', pace: 1.1, wide: true,
    build: figure((L) => ribbons(L, 0, 0, { count: 11, length: 34 })) },
  { id: 'chapelet', cat: 'hypnose', name: 'Le chapelet', info: 'Des cercles qui s’ouvrent et se referment l’un après l’autre.', pace: 1, wide: true,
    build: figure((L) => beads(L, [-25, 0], [1.8, 2.8, 3.8, 4.6, 3.8, 2.8, 1.8])) },
  { id: 'tornade', cat: 'hypnose', name: 'La tornade', info: 'La spirale grandit jusqu’à la tour finale.', pace: 1.25, wide: true,
    build: figure((L) => tornado(L, 0, 0)) },
  { id: 'labyrinthe', cat: 'hypnose', name: 'Le labyrinthe', info: 'Une seule file remplit tout le carré.', pace: 1.9, wide: true,
    build: figure((L) => maze(L, 0, 0)) },
  { id: 'surprise', cat: 'hypnose', name: 'Surprise', info: 'Une figure différente à chaque tirage.', pace: 1.05, wide: true, random: true,
    build: (word, seed) => surprise(seed) },

  { id: 'mot', cat: 'tableaux', name: 'Votre mot', info: 'Écrivez un prénom : les dominos le dessinent.', pace: 1.1, word: true,
    build: (word) => {
      const L = new Layout();
      L.starts.push(centred(L, wordArt(word)).first);
      return L;
    } },
  { id: 'coeur', cat: 'tableaux', name: 'Le grand cœur', info: 'Un cœur et des étoiles apparaissent.', pace: 1.2, build: art('coeur') },
  { id: 'vagues', cat: 'tableaux', name: 'La vague de couleurs', info: 'L’ivoire vire à l’arc-en-ciel.', pace: 1.2, build: art('vagues') },
  { id: 'papillon', cat: 'tableaux', name: 'Le papillon', info: 'Des ailes orange sur un jardin vert.', pace: 1.25, build: art('papillon') },
  { id: 'chat', cat: 'tableaux', name: 'Le chat', info: 'Deux grands yeux verts vous regardent.', pace: 1.25, build: art('chat') },
  { id: 'tournesol', cat: 'tableaux', name: 'Le tournesol', info: 'Une fleur géante sur fond de ciel.', pace: 1.25, build: art('tournesol') },
  { id: 'aquarium', cat: 'tableaux', name: 'L’aquarium', info: 'Poissons, algues et bulles.', pace: 1.3, build: art('aquarium') },
  { id: 'fusee', cat: 'tableaux', name: 'La fusée', info: 'Décollage entre les planètes.', pace: 1.3, build: art('fusee') },
  { id: 'parc', cat: 'tableaux', name: 'Le parc en dominos', info: 'La baleine, le donut et la glace géante.', pace: 1.3, build: art('parc') },
  { id: 'paysage', cat: 'tableaux', name: 'Coucher de soleil', info: 'Le soleil se couche sur la mer.', pace: 1.3, build: art('paysage') },

  { id: 'odyssee', cat: 'grands', name: 'Le grand voyage', info: 'Labyrinthe, spirale, chapelet, rubans, tableau et tornade d’une seule traite.', pace: 1.6, build: odyssey },
  { id: 'finale', cat: 'grands', name: 'La grande finale', info: 'Tous les numéros enchaînés, plusieurs minutes de spectacle.', pace: 1.45, word: true, build: finale },
];

// Le grand voyage : des figures hypnotiques reliées les unes aux autres.
function odyssey() {
  const L = new Layout();
  const lab = maze(L, -36, -30, { rows: 11, length: 22 });
  L.starts.push(lab.first);
  // La file sort à droite du labyrinthe et rejoint la spirale par sa droite.
  const toSpiral = L.path([[-24.4, -21.5], [-13, -23], [-7, -34], [0, -45], [13, -46], [18.6, -40], [19, -32.6]], { color: '#fff4e0', from: lab.last });
  const points = doubleSpiral(8, -32, 11);
  const snail = L.path(points, { gap: 0.56, color: (u) => rainbow(u * 3), from: toSpiral.last });
  const exit = points[points.length - 1];
  const toBeads = L.path([[exit[0], exit[1] + 0.6], [exit[0] - 1, -24], [-6, -18], [-20, -14], [-44, -10], [-48, -3], [-46, 2]], { color: '#ffc531', from: snail.last });
  const chain = beads(L, [-45.2, 2], [1.8, 2.8, 3.8, 4.6, 3.8, 2.8, 1.8], { from: toBeads.last });
  const toRibbons = L.path([[L.d[chain.last].x + 0.6, 2], [6, 0.6], [9, -2.8], [12.8, -3.4]], { color: '#fff4e0', from: chain.last });
  const waves = ribbons(L, 28.4, 2, { count: 7, length: 30, spacing: 1.8 });
  L.link(toRibbons.last, waves.first);
  const toArt = L.path([[44.4, 7.4], [47, 10], [46, 15], [30, 17], [-2, 16.5], [-30, 17], [-33, 18.8], [-31.8, 20.4], [-30.6, 20.65]], { color: (u) => rainbow(u), from: waves.last });
  const sun = L.field(ART.tournesol(), { x0: -30, z0: 21, from: toArt.last });
  const toTornado = L.path([[sun.x, sun.z + 0.6], [sun.x + 3, sun.z + 5], [4, 48], [19, 47], [28, 39], [28, 24], [24.5, 22.5], [23, 25.5], [23, 29.4]], { color: (u) => rainbow(0.5 + u), from: sun.last });
  tornado(L, 10, 30, { radius: 13, turns: 3, from: toTornado.last });
  return L;
}

// Tous les numéros enchaînés par une seule impulsion. Chaque tronçon part de la fin du précédent.
function finale(word) {
  const L = new Layout();
  const serpentine = L.path([[-52, -50], [-44, -55], [-35, -47], [-46, -41], [-42, -34], [-28, -35], [-22, -46], [-28, -54], [-16, -56], [-10, -52]], { color: (u) => rainbow(u * 2) });
  L.starts.push(serpentine.first);
  const grow = L.path([[-9.4, -52], [12, -52]], { gap: 0.66, h: (u) => 1 + 3 * Math.sin(Math.PI * u) ** 2, color: (u, i) => PARTY[i % PARTY.length], from: serpentine.last });
  const toSpiral = L.path([[12.6, -52], [22, -55], [38, -54], [47, -49], [49, -43], [49, -38.6]], { color: '#ffffff', from: grow.last });
  const snail = L.path(doubleSpiral(38, -38, 11), { gap: 0.56, color: (u) => rainbow(0.6 + u * 2) });
  L.link(toSpiral.last, snail.first);

  const toPark = L.path([[27, -37.4], [27, -30], [23, -25], [10, -27], [-4, -23], [-18, -27], [-32, -23], [-46, -26], [-51.5, -23.5], [-50.8, -20.6], [-48.6, -20.4]], { color: '#ffc531' });
  L.link(snail.last, toPark.first);
  const park = L.field(ART.parc(), { x0: -48, z0: -20, from: toPark.last });

  const toWord = L.path([[park.x, park.z + 0.6], [-17.2, -3.8], [-15, -5], [-14.6, -9], [-15.6, -14], [-15, -18], [-12.6, -18.4]], { color: (u) => rainbow(u) });
  L.link(park.last, toWord.first);
  const sign = L.field(wordArt(word), { x0: -12, z0: -18, from: toWord.last });

  const e = sign.x;
  const toArcs = L.path([[e, sign.z + 0.6], [e + 0.8, -7], [e * 0.6 + 3, -3], [2, 0.5], [2.6, 5.6], [6, 7.4], [10.25, 7.4]], { color: (u) => rainbow(0.3 + u) });
  L.link(sign.last, toArcs.first);
  const bows = arcs(L, 6, 8, toArcs.last, [6, 7.2, 8.4, 9.6, 10.8, 12, 13.2, 14.4], PARTY);

  const toView = L.path([[-8.4, 7.4], [-9, 4], [-14, 2.5], [-30, 6], [-44, 8], [-51.5, 11.5], [-51, 15], [-48.6, 15.6]], { color: (u) => rainbow(0.7 + u) });
  L.link(bows.last, toView.first);
  const sunset = L.field(ART.paysage(), { x0: -48, z0: 16, from: toView.last });

  const last = L.path([[sunset.x, sunset.z + 0.6], [-17, 37], [-12, 36], [0, 41], [14, 33], [28, 29], [38, 34], [36, 45], [24, 48], [10, 43], [-6, 47], [-22, 43], [-36, 48], [-46, 45], [-50, 54], [-42, 59], [-30, 58]], { color: (u) => rainbow(u * 3) });
  L.link(sunset.last, last.first);
  let x = -29.2, previous = last.last;
  for (let i = 0; i < 11; i++) {
    const h = 1.1 * 1.24 ** i;
    const k = L.add(x, 58, Math.PI / 2, h, PARTY[i % PARTY.length]);
    L.link(previous, k);
    previous = k;
    x += h * 0.68;
  }
  return L;
}

// Petits défis posés sur la place, à déclencher en marchant.
export const PLAZA_DOMINOES = [
  { label: '5 dominos', build: single((L) => L.path([[7.2, 4.6], [7.2, 7.2]], { count: 5, h: 1.05, color: (u, i) => PARTY[i] })) },
  { label: '20 dominos', build: single((L) => L.path([[11, 4], [12.8, 8], [10.6, 12], [12.4, 16]], { count: 20, h: 0.95, color: (u) => rainbow(u * 0.85) })) },
  { label: '20 géants', build: single((L) => L.path([[15.6, 3], [21, 3.4], [24.4, 8], [22.4, 13], [17.6, 14.4]], { count: 20, h: 2, color: (u) => rainbow(0.55 + u * 0.6) })) },
  { label: '100 dominos', build: single((L) => L.path(spiral(10.5, 21.5, 4.6, 1.1, -Math.PI / 2, Math.PI * 3.9, 90), { h: 0.75, count: 100, color: (u) => rainbow(u * 2) })) },
];
