// La colline aux constellations : on lève les yeux, on cherche une figure dans la nuit, puis l'on monte
// s'y promener. Ses étoiles deviennent des îles, ses traits des passerelles de lumière.
import { THREE, applyStyle, canvasTexture, rng } from '../core.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group } from '../park/kit.js';
import { apercu } from '../hiver/piste.js';
import { mount, cue, chrono, clamp, lerp, COLOURS } from '../hiver/commun.js';
import { sound } from '../audio.js';

const BX = 3600, BZ = 2600, DOME = 620, FAR = 540, BASE = 34, RUN = 6.4;
const later = (ms, fn) => setTimeout(fn, ms);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Les figures ----------
// Coordonnées : x vers la droite, y vers le haut, de -1 à 1. « art » : les formes du dessin.
// Une forme : ['f', points] contour lisse rempli, ['e', x, y, rx, ry] ellipse, ['l', points, épaisseur] trait.
const FIGURES = [
  { name: 'La Grande Ourse', mot: 'Sept de ses étoiles forment la Grande Casserole.', stars: [[-0.95, 0.24], [-0.6, 0.42], [-0.28, 0.36], [0.05, 0.24], [0.12, -0.16], [0.62, -0.18], [0.68, 0.3], [1, 0.14], [0.18, -0.66], [0.76, -0.66]], edges: '01 12 23 34 45 56 63 67 48 59', eye: [0.94, 0.24], art: [['f', [[-1, 0.2], [-0.6, 0.5], [-0.25, 0.48], [0.1, 0.42], [0.45, 0.45], [0.72, 0.43], [0.84, 0.52], [0.93, 0.42], [1.1, 0.12], [0.95, -0.02], [0.84, -0.14], [0.87, -0.72], [0.68, -0.74], [0.6, -0.32], [0.32, -0.3], [0.29, -0.74], [0.08, -0.74], [0.02, -0.15], [-0.08, 0.14], [-0.3, 0.26], [-0.6, 0.31]]]] },
  { name: 'La Petite Ourse', mot: 'Au bout de sa queue brille l’étoile Polaire, qui montre le nord.', stars: [[-0.8, 0.7], [-0.5, 0.5], [-0.2, 0.36], [0.1, 0.16], [0.36, 0.32], [0.62, -0.06], [0.3, -0.25], [0.9, 0.16]], edges: '01 12 23 34 45 56 63 47', eye: [0.78, 0.26], art: [['f', [[-0.86, 0.76], [-0.5, 0.6], [-0.1, 0.5], [0.3, 0.45], [0.55, 0.43], [0.63, 0.55], [0.74, 0.43], [0.86, 0.32], [1, 0.12], [0.84, 0.01], [0.74, -0.1], [0.72, -0.52], [0.5, -0.54], [0.42, -0.32], [0.24, -0.36], [0.2, -0.62], [0, -0.62], [-0.02, -0.1], [-0.25, 0.22], [-0.55, 0.4]]]] },
  { name: 'Orion le chasseur', mot: 'Trois étoiles bien alignées dessinent sa ceinture.', stars: [[-0.42, 0.55], [0.36, 0.5], [-0.15, 0.02], [0, 0.06], [0.15, 0.1], [-0.35, -0.6], [0.4, -0.62], [0, 0.86], [-0.72, 0.9], [0.82, 0.36]], edges: '01 02 23 34 41 25 46 07 71 08 19', eye: [0.05, 0.9], art: [['f', [[-0.18, 0.7], [0.18, 0.7], [0.45, 0.58], [0.88, 0.44], [0.9, 0.3], [0.45, 0.36], [0.26, 0.1], [0.3, -0.1], [0.52, -0.7], [0.26, -0.74], [0, -0.24], [-0.24, -0.74], [-0.48, -0.7], [-0.28, -0.1], [-0.24, 0.1], [-0.4, 0.36], [-0.62, 0.74], [-0.8, 0.95], [-0.66, 1], [-0.42, 0.68]]], ['e', 0, 0.87, 0.14, 0.17], ['l', [[0.66, 0.95], [0.95, 0.72], [1.02, 0.38], [0.94, 0.02], [0.66, -0.2]], 0.05]] },
  { name: 'Cassiopée', mot: 'La reine du ciel : un grand W, sa couronne.', stars: [[-0.85, 0.34], [-0.42, -0.25], [0.02, 0.24], [0.45, -0.32], [0.85, 0.32]], edges: '01 12 23 34', art: [['p', [[-0.9, -0.62], [0.9, -0.62], [1.05, 0.48], [0.5, -0.1], [0.02, 0.66], [-0.48, -0.06], [-1.05, 0.5]]], ['e', -1.05, 0.56, 0.08, 0.08], ['e', 0.02, 0.73, 0.09, 0.09], ['e', 1.05, 0.54, 0.08, 0.08]] },
  { name: 'Le Lion', mot: 'Sa crinière ressemble à un point d’interrogation retourné.', stars: [[0.55, -0.25], [0.6, 0.03], [0.44, 0.22], [0.52, 0.5], [0.74, 0.62], [0.92, 0.46], [-0.35, 0.24], [-0.88, 0.3], [-0.42, -0.12]], edges: '01 12 23 34 45 26 67 68 80', eye: [0.86, 0.4], art: [['f', [[-0.55, 0.3], [0, 0.32], [0.4, 0.35], [0.8, -0.05], [0.82, -0.68], [0.62, -0.7], [0.52, -0.32], [0, -0.26], [-0.3, -0.3], [-0.34, -0.7], [-0.55, -0.7], [-0.56, -0.2], [-0.68, 0.06]]], ['e', 0.7, 0.34, 0.36, 0.38], ['e', 0.8, 0.33, 0.22, 0.24], ['l', [[-0.6, 0.15], [-0.84, 0.2], [-0.96, 0.44], [-0.88, 0.7]], 0.06], ['e', -0.87, 0.74, 0.09, 0.12]] },
  { name: 'Le Scorpion', mot: 'Antarès, son cœur, est une étoile rouge géante.', stars: [[0.72, 0.88], [0.92, 0.52], [0.86, 0.14], [0.42, 0.34], [0.26, 0.05], [0.16, -0.26], [0.04, -0.6], [-0.26, -0.8], [-0.6, -0.72], [-0.76, -0.4], [-0.56, -0.16]], edges: '03 13 23 34 45 56 67 78 89 9a', red: 3, art: [['e', 0.42, 0.34, 0.26, 0.2], ['e', 0.27, 0.04, 0.18, 0.16], ['e', 0.16, -0.28, 0.15, 0.15], ['e', 0.03, -0.58, 0.13, 0.13], ['e', -0.26, -0.78, 0.14, 0.11], ['e', -0.6, -0.72, 0.11, 0.11], ['e', -0.76, -0.42, 0.09, 0.11], ['f', [[-0.8, -0.3], [-0.7, -0.14], [-0.42, -0.08], [-0.56, -0.26], [-0.66, -0.34]]], ['l', [[0.5, 0.5], [0.52, 0.74], [0.72, 0.88]], 0.07], ['l', [[0.62, 0.3], [0.86, 0.28], [0.98, 0.5]], 0.07], ['e', 0.78, 0.96, 0.13, 0.08], ['e', 1, 0.6, 0.08, 0.13], ['l', [[0.3, 0.18], [0, 0.28], [-0.14, 0.14]], 0.035], ['l', [[0.22, -0.05], [-0.06, 0.02], [-0.2, -0.12]], 0.035], ['l', [[0.4, 0], [0.66, -0.12], [0.72, -0.32]], 0.035], ['l', [[0.3, -0.24], [0.52, -0.38], [0.54, -0.58]], 0.035]] },
  { name: 'Le Cygne', mot: 'Il vole le long de la Voie lactée, les ailes grandes ouvertes.', stars: [[0, 0.85], [0, 0.35], [0.05, -0.2], [0.12, -0.8], [-0.5, 0.2], [-0.95, -0.1], [0.5, 0.3], [0.95, 0.14]], edges: '01 12 23 14 45 16 67', eye: [0.14, -0.78], art: [['f', [[0, 0.98], [0.2, 0.78], [0.2, 0.52], [0.55, 0.5], [1.06, 0.22], [0.9, 0.05], [0.5, 0.08], [0.18, 0.1], [0.12, -0.2], [0.2, -0.7], [0.16, -0.94], [0.05, -0.92], [0.02, -0.6], [-0.08, -0.06], [-0.5, -0.02], [-1, -0.28], [-1.06, -0.05], [-0.55, 0.42], [-0.2, 0.52], [-0.2, 0.78]]]] },
  { name: 'La Lyre', mot: 'Véga, l’une des étoiles les plus brillantes de l’été.', stars: [[0, 0.85], [-0.26, 0.5], [0.26, 0.5], [-0.3, -0.45], [0.26, -0.5], [0, -0.82]], edges: '01 02 12 13 24 34 35 45', art: [['l', [[-0.34, 0.92], [-0.6, 0.6], [-0.5, 0], [-0.4, -0.5], [0, -0.8], [0.4, -0.5], [0.5, 0], [0.6, 0.6], [0.34, 0.92]], 0.13], ['l', [[-0.6, 0.56], [0, 0.62], [0.6, 0.56]], 0.07], ['e', 0, -0.68, 0.34, 0.22], ['l', [[-0.2, 0.58], [-0.14, -0.56]], 0.02], ['l', [[-0.07, 0.6], [-0.05, -0.56]], 0.02], ['l', [[0.07, 0.6], [0.05, -0.56]], 0.02], ['l', [[0.2, 0.58], [0.14, -0.56]], 0.02]] },
  { name: 'Pégase', mot: 'Le cheval ailé : un grand carré d’étoiles pour son corps.', stars: [[-0.5, 0.22], [0.15, 0.28], [0.22, -0.24], [-0.45, -0.24], [0.5, 0.56], [0.88, 0.42], [0.52, -0.64], [-0.58, -0.68], [-0.4, 0.92]], edges: '01 12 23 30 14 45 26 37 18', eye: [0.68, 0.58], art: [['f', [[-0.5, 0.35], [0.1, 0.32], [0.35, 0.6], [0.48, 0.84], [0.62, 0.72], [1, 0.45], [0.94, 0.32], [0.68, 0.4], [0.5, 0.15], [0.42, -0.1], [0.62, -0.72], [0.46, -0.74], [0.25, -0.3], [-0.3, -0.3], [-0.5, -0.77], [-0.67, -0.76], [-0.55, -0.2], [-0.62, 0.1]]], ['f', [[0.12, 0.2], [0.05, 0.72], [-0.4, 1.06], [-0.78, 0.98], [-0.6, 0.72], [-0.72, 0.6], [-0.48, 0.46], [-0.42, 0.28], [-0.12, 0.1]]], ['l', [[-0.56, 0.24], [-0.84, 0.12], [-0.95, -0.3]], 0.1]] },
  { name: 'Le Dragon', mot: 'Il s’enroule entre les deux Ourses depuis la nuit des temps.', stars: [[0.78, 0.78], [0.98, 0.54], [0.74, 0.4], [0.56, 0.62], [0.34, 0.3], [0.32, -0.02], [0.6, -0.3], [0.36, -0.66], [-0.1, -0.62], [-0.3, -0.2], [-0.56, 0.16], [-0.94, 0.28]], edges: '01 12 23 30 24 45 56 67 78 89 9a ab', eye: [0.82, 0.64], art: [['l', [[0.7, 0.5], [0.34, 0.3], [0.32, -0.02], [0.6, -0.3], [0.36, -0.66], [-0.1, -0.62], [-0.3, -0.2]], 0.24], ['l', [[-0.1, -0.62], [-0.3, -0.2], [-0.56, 0.16]], 0.16], ['l', [[-0.3, -0.2], [-0.56, 0.16], [-0.94, 0.28]], 0.08], ['f', [[0.56, 0.68], [0.62, 0.92], [0.78, 0.84], [1.1, 0.56], [1, 0.44], [0.74, 0.38], [0.58, 0.48]]], ['f', [[0.3, 0.1], [-0.02, 0.62], [-0.4, 0.86], [-0.3, 0.56], [-0.5, 0.5], [-0.16, 0.3], [0.1, 0]]]] },
  { name: 'Le Dauphin', mot: 'Petite et vive, elle bondit dans le ciel d’été.', stars: [[0.78, 0.14], [0.38, 0.42], [0.02, 0.28], [0.24, -0.06], [-0.36, 0.02], [-0.84, -0.42], [0.18, 0.72]], edges: '01 12 23 30 24 45 16', eye: [0.68, 0.2], art: [['f', [[1.04, 0.08], [0.76, 0.32], [0.36, 0.5], [0.18, 0.84], [0.02, 0.5], [-0.35, 0.26], [-0.7, -0.15], [-1.04, -0.2], [-0.86, -0.42], [-0.82, -0.82], [-0.6, -0.45], [-0.3, -0.2], [0.05, -0.12], [0.14, -0.42], [0.36, -0.15], [0.72, 0]]]] },
  { name: 'Le Taureau', mot: 'Aldébaran, son œil orange, suit les sept sœurs, les Pléiades.', stars: [[-0.26, 0.1], [0.26, 0.1], [0, -0.62], [-0.72, 0.88], [0.74, 0.86], [0, 0.3]], edges: '30 05 51 14 02 12', red: 0, eye: [0.24, 0.12], art: [['f', [[-0.35, 0.36], [0, 0.44], [0.35, 0.36], [0.46, 0.1], [0.27, -0.35], [0.24, -0.74], [0, -0.84], [-0.24, -0.74], [-0.27, -0.35], [-0.46, 0.1]]], ['f', [[-0.3, 0.34], [-0.72, 0.4], [-0.88, 0.9], [-0.7, 0.98], [-0.6, 0.62], [-0.24, 0.52]]], ['f', [[0.3, 0.34], [0.72, 0.4], [0.88, 0.9], [0.7, 0.98], [0.6, 0.62], [0.24, 0.52]]], ['e', -0.56, 0.2, 0.16, 0.08], ['e', 0.56, 0.2, 0.16, 0.08], ['e', 0, -0.66, 0.16, 0.09]] },
  { name: 'La Grande Roue', mot: 'Celle-ci ne figure sur aucune carte : elle n’appartient qu’au parc.', stars: [[0, 0.78], [0.56, 0.56], [0.78, 0], [0.56, -0.5], [0, -0.7], [-0.56, -0.5], [-0.78, 0], [-0.56, 0.56], [0, 0.04]], edges: '01 12 23 34 45 56 67 70 08 82 84 86', art: [['l', Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * 6.2832) * 0.84, Math.sin((i / 24) * 6.2832) * 0.84 + 0.04]), 0.07], ...Array.from({ length: 8 }, (_, i) => ['e', Math.cos(i * 0.7854) * 0.97, Math.sin(i * 0.7854) * 0.97, 0.09, 0.07]), ['l', [[0, 0.04], [-0.5, -1.06]], 0.08], ['l', [[0, 0.04], [0.5, -1.06]], 0.08], ['e', 0, 0.04, 0.14, 0.14]] },
];
const pairs = (f) => (f.links ??= f.edges.split(' ').map((e) => [parseInt(e[0], 16), parseInt(e[1], 16)]));
pairs(FIGURES[0]);
// Une constellation inventée : des étoiles au hasard, reliées de proche en proche, et un nom pour rire.
const invent = (r) => {
  const stars = [];
  for (let tries = 0; stars.length < 9 && tries < 300; tries++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.95, q = [Math.cos(a) * d, Math.sin(a) * d]; if (stars.every((s) => Math.hypot(s[0] - q[0], s[1] - q[1]) > 0.42)) stars.push(q); }
  const links = [];
  for (let i = 1; i < stars.length; i++) { let best = 0; for (let j = 1; j < i; j++) if (Math.hypot(stars[j][0] - stars[i][0], stars[j][1] - stars[i][1]) < Math.hypot(stars[best][0] - stars[i][0], stars[best][1] - stars[i][1])) best = j; links.push([best, i]); }
  const who = ['Le Hérisson', 'La Théière', 'Le Cornet de glace', 'Le Pingouin', 'La Chaussette', 'Le Robot', 'La Licorne', 'Le Bretzel'][Math.floor(r() * 8)], how = ['endormi', 'magique', 'géant', 'qui rit', 'de minuit', 'à l’envers', 'à roulettes'][Math.floor(r() * 7)].replace(/^géant$/, 'de géant').replace(/^endormi$/, 'qui dort');
  return { name: `${who} ${how}`, mot: 'Personne ne l’avait jamais vue : elle est à vous.', stars, links, art: stars.flatMap((s, i) => [['e', s[0], s[1], 0.16 + (i % 3) * 0.05, 0.16 + (i % 3) * 0.05]]).concat(links.map(([a, b]) => ['l', [stars[a], stars[b]], 0.12])) };
};
// Le dessin de la figure : un remplissage bleuté, un contour de lumière.
const EXT = 1.2;
const drawing = (f) => canvasTexture(768, 768, (g, w) => {
  const X = (x) => ((x / EXT) * 0.5 + 0.5) * w, Y = (y) => (0.5 - (y / EXT) * 0.5) * w, K = w / EXT / 2;
  g.clearRect(0, 0, w, w);
  const path = ([kind, ...a]) => {
    g.beginPath();
    if (kind === 'e') return g.ellipse(X(a[0]), Y(a[1]), a[2] * K, a[3] * K, 0, 0, 7);
    const p = a[0].map(([x, y]) => [X(x), Y(y)]), n = p.length;
    if (kind === 'p') { p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); return g.closePath(); }
    if (kind === 'l') { g.moveTo(...p[0]); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); return g.lineTo(...p[n - 1]); }
    g.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2);
    for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; g.quadraticCurveTo(...p[i], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); }
  };
  g.lineJoin = g.lineCap = 'round';
  // Le contour d'abord, puis l'intérieur par-dessus : les formes se fondent en une seule.
  for (const [grow, color, blur] of [[9, '#bfe2ff', 22], [0, '#24529c', 0]]) {
    g.shadowColor = '#7fc4ff';
    g.shadowBlur = blur;
    for (const s of f.art) {
      path(s);
      g.strokeStyle = g.fillStyle = color;
      if (s[0] === 'l') { g.lineWidth = s[2] * K + grow; g.stroke(); } else { g.fill(); if (grow) { g.lineWidth = grow; g.stroke(); } }
    }
  }
  g.shadowBlur = 0;
  // Une poussière d'étoiles à l'intérieur, et l'œil.
  const r = rng(5);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(214,236,255,${0.15 + r() * 0.5})`; g.beginPath(); g.arc(r() * w, r() * w, 0.8 + r() * 1.9, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  if (f.eye) { g.fillStyle = '#fff3b0'; g.shadowColor = '#ffe27a'; g.shadowBlur = 16; g.beginPath(); g.arc(X(f.eye[0]), Y(f.eye[1]), 9, 0, 7); g.fill(); }
});

// ---------- Les ciels ----------
const CIELS = [
  ['Nuit claire', { top: '#050b2a', low: '#1b3470', clouds: [['#3a62b8', 9]], band: 0.3 }], ['La Voie lactée', { top: '#03061c', low: '#14224e', clouds: [['#8a7ad0', 7]], band: 1 }],
  ['Aurore boréale', { top: '#04102c', low: '#0d3a4c', clouds: [], band: 0.3, aurora: true }], ['Nébuleuse rose', { top: '#150728', low: '#4a1f5e', clouds: [['#ff5fa8', 15], ['#7a5aff', 10]], band: 0.4 }],
  ['Nébuleuse dorée', { top: '#120a1c', low: '#4e2c34', clouds: [['#ffb04a', 14], ['#ff6a4a', 9]], band: 0.4 }], ['Océan turquoise', { top: '#021a2c', low: '#0d5060', clouds: [['#2fd8c8', 14], ['#3f8fff', 10]], band: 0.4 }],
  ['Pluie d’étoiles filantes', { top: '#060a2c', low: '#232a66', clouds: [['#5a6ad8', 8]], band: 0.5, rain: true }],
];
const vault = (sky, seed) => canvasTexture(2048, 1024, (g, w, h) => {
  const r = rng(seed), wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, sky.top);
  wash.addColorStop(0.5, sky.low);
  wash.addColorStop(1, sky.top);
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  const puff = (x, y, s, color, a) => { for (const dx of [-w, 0, w]) { const c = g.createRadialGradient(x + dx, y, 0, x + dx, y, s); c.addColorStop(0, `${color}${a}`); c.addColorStop(1, `${color}00`); g.fillStyle = c; g.fillRect(x + dx - s, y - s, s * 2, s * 2); } };
  const way = (x) => h * (0.4 + 0.24 * Math.sin((x / w) * Math.PI * 2 + 0.6));
  for (const [color, n] of sky.clouds) { const cx = r() * w, cy = h * (0.25 + r() * 0.25); for (let i = 0; i < n * 7; i++) { const a = r() * 6.28, d = r() ** 0.6; puff(cx + Math.cos(a) * d * w * 0.2, cy + Math.sin(a) * d * h * 0.2, 50 + r() * 130, color, '16'); } for (let i = 0; i < n; i++) puff(r() * w, r() * h, 90 + r() * 170, color, '12'); }
  // La Voie lactée : un long voile clair, piqué de poussière et fendu d'ombre.
  for (let i = 0; i < 420 * sky.band; i++) { const x = r() * w; puff(x, way(x) + (r() - 0.5) * 110, 30 + r() * 70, r() < 0.5 ? '#a8b8ff' : '#e8d8ff', '0c'); }
  for (let i = 0; i < 90 * sky.band; i++) { const x = r() * w; puff(x, way(x) + (r() - 0.5) * 40, 20 + r() * 40, '#05081c', '26'); }
});
const dot = () => canvasTexture(64, 64, (g) => { const c = g.createRadialGradient(32, 32, 0, 32, 32, 32); c.addColorStop(0, '#ffffff'); c.addColorStop(0.28, 'rgba(255,255,255,0.95)'); c.addColorStop(0.45, 'rgba(255,255,255,0.3)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 64, 64); });
const weave = (kind) => canvasTexture(128, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const edge = (a) => { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h); };
  const body = g.createLinearGradient(0, 0, w, 0);
  for (const [k, a] of [[0, 0.75], [0.3, 0.3], [0.7, 0.3], [1, 0.75]]) body.addColorStop(k, `rgba(255,255,255,${a})`);
  g.fillStyle = body;
  g.fillRect(0, 0, w, h);
  if (kind === 'lumiere') { g.fillStyle = 'rgba(255,255,255,0.8)'; for (let y = 20; y < h; y += 64) { g.beginPath(); g.moveTo(64, y); g.lineTo(96, y + 26); g.lineTo(96, y + 38); g.lineTo(64, y + 12); g.lineTo(32, y + 38); g.lineTo(32, y + 26); g.fill(); } }
  else if (kind === 'cristal') { const r = rng(9); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.5})`; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 46 - 10, y + r() * 30); g.lineTo(x - r() * 30, y + r() * 44); g.fill(); } }
  else if (kind === 'arc') { ['#ff5f6a', '#ffa03a', '#ffe14d', '#5fd86a', '#4aa8ff', '#9a6aff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(8 + i * 18.7, 0, 18.7, h); }); }
  else if (kind === 'nuage') { const r = rng(4); for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, s = 14 + r() * 20; for (const d of [-h, 0, h]) { const c = g.createRadialGradient(x, y + d, 0, x, y + d, s); c.addColorStop(0, 'rgba(255,255,255,0.7)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(x - s, y + d - s, s * 2, s * 2); } } }
  else if (kind === 'planches') { for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(4, y + 3, w - 8, 24); g.clearRect(0, y + 27, w, 5); } }
  else { const r = rng(7); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; g.beginPath(); g.arc(r() * w, r() * h, 1.5 + r() * 4, 0, 7); g.fill(); } }
  edge(0.95);
}, [1, 1]);

// ---------- Les réglages ----------
const NOMBRES = [['Trois', 3], ['Cinq', 5], ['Sept', 7], ['Dix', 10], ['Les treize', 13]];
const NIVEAUX = [['Facile : elles brillent fort', [420, 12]], ['Moyen', [900, 9.5]], ['Difficile', [1700, 7.5]], ['Expert : un ciel fourmillant', [3000, 6]], ['Légendaire : presque cachées', [4600, 5]]];
const INDICES = [['Flèche, chaud ou froid et modèle', [1, 1, 1]], ['Chaud ou froid et modèle', [0, 1, 1]], ['Modèle seulement', [0, 0, 1]], ['Le nom et une phrase', [0, 0, 0]], ['Flèche seulement', [1, 0, 0]]];
const TAILLES = [['Petite : 15 m', 9], ['Moyenne : 30 m', 15], ['Grande : 45 m', 23], ['Géante : 70 m', 35], ['Colossale : 100 m', 50]];
const CHEMINS = [['De lumière', ['lumiere', '#8fd0ff']], ['De cristal', ['cristal', '#b8f4ff']], ['Arc-en-ciel', ['arc', '#ffffff']], ['De nuages', ['nuage', '#eef4ff']], ['En planches dorées', ['planches', '#ffc96a']], ['De poussière d’étoiles', ['poudre', '#e0b8ff']]];
const LARGEURS = [['Très large', 1.7], ['Large', 1.25], ['Normale', 0.9], ['Étroite', 0.5], ['Un simple fil', 0.22]];
const RELIEFS = [['Tout plat', 0], ['Petites bosses', 2.2], ['Collines', 5], ['Montagnes', 9], ['Vertigineux', 15]];
const RENCONTRES = [['Des planètes', 'planetes'], ['Des méduses de lumière', 'meduses'], ['Une baleine céleste', 'baleine'], ['Des lanternes volantes', 'lanternes'], ['Des comètes', 'cometes'], ['Tout le monde', 'tout'], ['Personne', '']];
const PESANTEURS = [['Normale', [5.6, 13.5]], ['Légère', [6, 9]], ['Lunaire', [6, 5]], ['Presque nulle', [5.4, 2.8]], ['Lourde', [5, 18]]];
const CASQUES = [['Un casque d’astronaute', 'astro'], ...COLOURS.slice(0, 6), ['Rien du tout', null]];

export function starry(ctx, { home, gestes }) {
  const root = group(ctx.moving, BX, 0, BZ);
  root.visible = false;
  const inside = new Set(), walking = new Set();
  let seed = 7, built = '', sky = null, walkway = null, hill = null, clock = 0, live = 0;
  const SETTINGS = [
    ['figure', 'Constellation', [['Au hasard', -1], ...FIGURES.map((f, i) => [f.name, i]), ['Une constellation inventée', 99]]],
    ['niveau', 'Difficulté du ciel', NIVEAUX], ['indices', 'Indices', INDICES], ['nombre', 'Figures de la grande chasse', NOMBRES, 1], ['ciel', 'Ciel', CIELS, 1], ['taille', 'Taille du voyage', TAILLES, 1],
    ['chemin', 'Chemin', CHEMINS], ['largeur', 'Largeur du chemin', LARGEURS, 1], ['relief', 'Relief', RELIEFS, 1], ['rencontres', 'On y croise', RENCONTRES, 5], ['pesanteur', 'Pesanteur', PESANTEURS, 1], ['casque', 'Sur la tête', CASQUES],
  ];
  const chosen = Object.fromEntries(SETTINGS.map(([key, , , start = 0]) => [key, start])), lists = Object.fromEntries(SETTINGS.map(([key, , list]) => [key, list]));
  const opt = (key) => lists[key][chosen[key]][1];
  const basic = (o) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...o });
  const wipe = (g) => { g?.removeFromParent(); g?.traverse((m) => { m.geometry?.dispose(); if (m.userData.own) { m.material.map?.dispose(); m.material.dispose(); } }); };
  const own = (m) => { m.userData.own = true; return m; };
  let spark = null;

  // ---------- La voûte : le fond, les étoiles et les figures à trouver ----------
  const buildSky = () => {
    wipe(sky?.g);
    spark ??= dot();
    const g = group(root), r = rng(seed * 37 + 5), look = opt('ciel'), [count, size] = opt('niveau');
    const dome = own(new THREE.Mesh(new THREE.SphereGeometry(DOME, 48, 32), basic({ map: vault(look, seed + 3), side: THREE.BackSide })));
    g.add(dome);
    const cloud = (n, px, pick) => {
      const at = [], color = [], tint = new THREE.Color();
      for (let i = 0; i < n; i++) { const [p, c] = pick(i); at.push(p.x, p.y, p.z); tint.set(c); color.push(tint.r, tint.g, tint.b); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
      const m = new THREE.Points(geo, new THREE.PointsMaterial({ size: px, sizeAttenuation: false, map: spark, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }));
      m.userData.own = true;
      m.material.map = spark;
      m.userData.own = false;
      m.frustumCulled = false;
      g.add(m);
      return m;
    };
    const tints = ['#ffffff', '#dfe9ff', '#fff2d8', '#cfe0ff', '#ffe0c8'];
    const anywhere = () => { const y = r() * 1.7 - 0.7, a = r() * 6.2832, q = Math.sqrt(Math.max(0, 1 - y * y)); return V3(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(FAR + 20); };
    const twinkle = [1.7, 2.6, 3.6].map((px, k) => cloud(Math.round(count * [1.4, 0.7, 0.3][k]), px, () => [anywhere(), tints[Math.floor(r() * 5)]]));
    // La poussière de la Voie lactée, serrée le long de son voile.
    if (look.band > 0.2) cloud(Math.round(2600 * look.band), 1.5, () => { const a = r() * 6.2832, e = (0.1 - 0.24 * Math.sin(a + 0.6)) * Math.PI + (r() + r() + r() - 1.5) * 0.2; return [V3(-Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(FAR + 30), ['#8fa4dc', '#b8a8e0', '#7f8fc0'][Math.floor(r() * 3)]]; });
    // Treize emplacements, mélangés à chaque ciel ; les figures ne se touchent pas.
    const slots = [...Array.from({ length: 8 }, (_, i) => [i * 0.7854 + (r() - 0.5) * 0.12, 0.42 + (r() - 0.5) * 0.08, 0.2]), ...Array.from({ length: 5 }, (_, i) => [i * 1.2566 + 0.35 + (r() - 0.5) * 0.15, 0.95 + (r() - 0.5) * 0.08, 0.19])].map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    const made = invent(rng(seed * 11 + 3)), list = [...FIGURES], main = [];
    if (opt('figure') === 99) list[Math.floor(r() * 12)] = made;
    const figures = list.map((f, i) => {
      const [az, el, half] = slots[i], dir = V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), S = Math.tan(half) * FAR;
      const pane = group(g, dir.x * FAR, dir.y * FAR, dir.z * FAR);
      pane.lookAt(V3(BX, 1.7, BZ));
      pane.rotateZ((r() - 0.5) * 0.4);
      pane.updateMatrix();
      const stars = f.stars.map(([x, y]) => V3(x * S, y * S, 0).applyMatrix4(pane.matrix));
      stars.forEach((p, k) => main.push([p, f.red === k ? '#ff9a6a' : '#ffffff']));
      // Les traits et le dessin n'apparaissent qu'une fois la figure trouvée.
      const at = [];
      for (const [a, b] of pairs(f)) {
        const [ax, ay] = f.stars[a], [bx, by] = f.stars[b], d = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / d) * 1.3, ny = ((bx - ax) / d) * 1.3;
        const q = [[ax * S + nx, ay * S + ny], [ax * S - nx, ay * S - ny], [bx * S - nx, by * S - ny], [bx * S + nx, by * S + ny]];
        for (const k of [0, 1, 2, 0, 2, 3]) at.push(q[k][0], q[k][1], 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      const lines = new THREE.Mesh(geo, basic({ color: '#cfe8ff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })), art = new THREE.Mesh(new THREE.PlaneGeometry(S * EXT * 2, S * EXT * 2), basic({ transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      pane.add(art, lines);
      lines.visible = art.visible = false;
      return { f, dir, half, lines, art, stars, shown: 0, goal: 0 };
    });
    const bright = cloud(main.length, size, (i) => main[i]);
    sky = { g, figures, twinkle, bright, look, aurora: null, streaks: [] };
    if (look.aurora) {
      sky.aurora = Array.from({ length: 3 }, (_, k) => {
        const geo = new THREE.PlaneGeometry(1, 1, 90, 1), veil = own(new THREE.Mesh(geo, basic({ map: canvasTexture(256, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(120,90,255,0)'); q.addColorStop(0.45, 'rgba(90,220,255,0.28)'); q.addColorStop(0.82, 'rgba(90,255,170,0.75)'); q.addColorStop(1, 'rgba(90,255,170,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; const s = rng(k + 2); for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(0,0,0,${s() * 0.35})`; c.fillRect(s() * w, 0, 1 + s() * 7, h); } }), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })));
        veil.frustumCulled = false;
        g.add(veil);
        return { veil, k };
      });
    }
    for (let i = 0; i < (look.rain ? 16 : 3); i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(1.1, 46, 5, 1, true), basic({ color: '#e8f4ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; g.add(m); sky.streaks.push({ m, t: 9, wait: r() * (look.rain ? 4 : 14), from: V3(0, 0, 0), to: V3(0, 0, 0) }); }
  };
  const show = (fig) => { if (!fig.art.material.map) { fig.art.material.map = drawing(fig.f); fig.art.material.needsUpdate = true; } fig.goal = 1; fig.lines.visible = fig.art.visible = true; };

  // ---------- La colline d'où l'on observe ----------
  const buildHill = () => {
    hill = group(root);
    const grass = paint('#3f7a4c', { rough: 1 }), rock = paint('#5a5670', { rough: 1 }), brass = paint('#ffc531', { rough: 0.25, metal: 0.7 });
    put(hill, ball(9, 30, 16), grass, [0, -2.6, 0], null, [1, 0.29, 1]);
    put(hill, cone(8.2, 9, 12), rock, [0, -7.2, 0], [Math.PI, 0, 0]);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 3 + (i % 9) * 0.6; put(hill, ball(0.07 + (i % 3) * 0.03, 6, 5), glow(['#fff1a8', '#a8e6ff', '#ffc4e2'][i % 3], 0.7, 2), [Math.cos(a) * d, -0.02 - d * d * 0.012, Math.sin(a) * d]); }
    const scope = group(hill, 2.2, 0, 1.4, 0.5);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; const leg = put(scope, cyl(0.03, 0.04, 1.5, 8), paint('#6a4a34'), [Math.cos(a) * 0.3, 0.65, Math.sin(a) * 0.3]); leg.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
    put(scope, cyl(0.17, 0.12, 1.7, 18), brass, [0, 1.65, 0.1], [0.9, 0, 0]);
    put(scope, cyl(0.2, 0.2, 0.12, 18), paint('#33294a'), [0, 2.16, 0.75], [0.9, 0, 0]);
    applyStyle(hill);
  };

  // ---------- La constellation où l'on marche ----------
  let N = [], E = [], tour = [], length = 1, f = FIGURES[0], L = 15, half = 1;
  const RN = () => Math.max(1.5, half + 0.55);
  // Le chemin qui passe par toutes les étoiles en revenant le moins possible sur ses pas.
  const wander = () => {
    const near = N.map(() => []);
    E.forEach((e, i) => { near[e.a].push([e.b, i]); near[e.b].push([e.a, i]); });
    const used = new Set(), out = [0];
    const go = (n) => { for (const [m, i] of near[n]) { if (used.has(i)) continue; used.add(i); out.push(m); go(m); out.push(n); } };
    go(0);
    const last = out.findLastIndex((n, i) => out.indexOf(n) === i);
    return out.slice(0, last + 1);
  };
  const deck = (e, t) => lerp(N[e.a].y, N[e.b].y, t * t * (3 - 2 * t)) + Math.sin(Math.PI * t) * e.arch;
  const buildWalk = (fig) => {
    wipe(walkway?.g);
    f = fig;
    L = opt('taille');
    half = opt('largeur');
    const g = group(root), r = rng(seed * 53 + f.stars.length), relief = opt('relief') * Math.min(1, L / 18), cz = L * 1.5 + 26, [kind, tint] = opt('chemin');
    N = f.stars.map(([x, y], i) => ({ i, x: -x * L, y: BASE + (i ? (r() - 0.35) * relief : 0), z: cz + y * L, lit: 0, glow: 0 }));
    E = pairs(f).map(([a, b]) => { const A = N[a], B = N[b], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); return { a, b, d, ux: dx / d, uz: dz / d, arch: 0.25 + d * 0.035, lit: 0 }; });
    const cloth = weave(kind), low = Math.min(...N.map((n) => n.y)) - 2.6, R = RN();
    // Le dessin s'étend sous les pas.
    const art = own(new THREE.Mesh(new THREE.PlaneGeometry(EXT * 2 * L, EXT * 2 * L), basic({ map: drawing(f), transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })));
    art.rotation.set(Math.PI / 2, Math.PI, 0, 'XYZ');
    art.position.set(0, low, cz);
    g.add(art);
    for (const e of E) {
      const n = Math.max(10, Math.round(e.d / 0.9)), at = [], uv = [], index = [];
      const A = N[e.a];
      for (let i = 0; i <= n; i++) { const t = i / n, x = A.x + e.ux * e.d * t, z = A.z + e.uz * e.d * t, y = deck(e, t) - 0.02; for (const s of [-1, 1]) { at.push(x + e.uz * s * half, y, z - e.ux * s * half); uv.push(s > 0 ? 1 : 0, (e.d * t) / (half * 4 + 0.6)); } if (i < n) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(index);
      e.m = new THREE.Mesh(geo, basic({ map: cloth, color: tint, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
      g.add(e.m);
    }
const ray = canvasTexture(64, 128, (c, w, h) => { const q = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = 1 - Math.abs((x / (w - 1)) * 2 - 1), k = (y * w + x) * 4, v = a * a * (3 - 2 * a) * (y / h) ** 1.6; q.data[k] = q.data[k + 1] = q.data[k + 2] = 255; q.data[k + 3] = v * 255; } c.putImageData(q, 0, 0); });
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 + Math.PI / 2, q = i % 2 ? R * 0.78 : R * 1.22; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    star.closePath();
    const plate = new THREE.ExtrudeGeometry(star, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 }).rotateX(Math.PI / 2);
    {
      const up = plate.attributes.normal, p = plate.attributes.position, tone = [];
      for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)) / R, top = up.getY(i) > 0.9, v = top ? 0.5 + d * 0.28 : up.getY(i) > 0.1 ? 1.25 : 0.34 + 0.12 * Math.abs(up.getX(i)); tone.push(v, v, v); }
      plate.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
    }
    const heart = new THREE.ShapeGeometry(star).rotateX(-Math.PI / 2).scale(0.5, 1, 0.5);
    for (const n of N) {
      n.g = group(g, n.x, n.y - 0.12, n.z);
      n.m = new THREE.Mesh(plate, basic({ color: '#5f86c8', vertexColors: true }));
      n.core = new THREE.Mesh(heart, basic({ color: '#dff0ff', transparent: true, opacity: 0.35, depthWrite: false }));
      n.core.position.y = 0.125;
      n.top = put(n.g, ring(R * 0.6, 0.05, 30), glow('#ffffff', 0.35, 0.8), [0, 0.14, 0]);
      n.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: f.red === n.i ? '#ff8a5a' : '#bcdcff', transparent: true, opacity: 0.5, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      n.halo.scale.setScalar(R * 3.4);
      n.halo.position.y = -0.9;
n.ray = new THREE.Sprite(new THREE.SpriteMaterial({ map: ray, color: '#ffe9a0', transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      n.ray.center.set(0.5, 0);
      n.ray.scale.set(R * 2.1, 15, 1);
      n.g.add(n.m, n.core, n.halo, n.ray);
    }
    const order = wander();
    tour = [];
    for (let k = 0; k < order.length - 1; k++) { const e = E.find((q) => (q.a === order[k] && q.b === order[k + 1]) || (q.b === order[k] && q.a === order[k + 1])), back = e.a !== order[k], n = Math.max(2, Math.round(e.d)); for (let i = 0; i < n; i++) { const t = back ? 1 - i / n : i / n; tour.push([N[e.a].x + e.ux * e.d * t, deck(e, t), N[e.a].z + e.uz * e.d * t]); } }
    const end = N[order.at(-1)];
    tour.push([end.x, end.y, end.z]);
    length = tour.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - tour[i - 1][0], p[2] - tour[i - 1][2]) : 0), 0);
    walkway = { g, art, cz, low, order, tint, movers: [] };
    meet(g, cz);
    applyStyle(g);
  };
  const at = (m) => {
    const k = clamp(m / length, 0, 0.9999) * (tour.length - 1), i = Math.floor(k), a = tour[i], b = tour[Math.min(i + 1, tour.length - 1)], t = k - i, c = tour[Math.min(i + 4, tour.length - 1)];
    return { x: BX + lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), z: BZ + lerp(a[2], b[2], t), heading: Math.atan2(c[0] - a[0], c[2] - a[2]) };
  };

  // ---------- Ceux que l'on croise ----------
  const meet = (g, cz) => {
    const who = opt('rencontres'), all = who === 'tout', r = rng(seed + 91), { movers } = walkway;
    if (!who) return;
    const around = (k, n, d, h) => { const a = (k / n) * 6.2832 + r() * 0.8; return [Math.cos(a) * (L * d + 9), BASE + h, cz + Math.sin(a) * (L * d + 9)]; };
    if (all || who === 'planetes') for (let i = 0; i < 5; i++) {
      const size = 2.6 + r() * 3.6, p = group(g, ...around(i, 5, 1.25 + r() * 0.4, (r() - 0.35) * 16));
      const map = canvasTexture(256, 128, (c, w, h) => { const tone = new THREE.Color().setHSL((i * 0.21 + 0.05) % 1, 0.65, 0.58), hex = (k) => `#${tone.clone().multiplyScalar(k).getHexString()}`; for (let y = 0; y < h; y += 4) { c.fillStyle = hex(0.7 + 0.5 * Math.abs(Math.sin(y * 0.09 + i * 2) * Math.cos(y * 0.031))); c.fillRect(0, y, w, 4); } for (let k = 0; k < 12; k++) { c.fillStyle = hex(k % 2 ? 1.15 : 0.6); c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 14, 3 + r() * 6, 0, 0, 7); c.fill(); } });
      const globe = own(new THREE.Mesh(new THREE.SphereGeometry(size, 30, 20), basic({ map })));
      p.add(globe);
      const shade = new THREE.Mesh(new THREE.SphereGeometry(size * 1.01, 30, 20, 0, Math.PI), basic({ color: '#050a24', transparent: true, opacity: 0.3, depthWrite: false }));
      shade.rotation.y = r() * 6;
      p.add(shade);
      if (i % 2 === 0) { const hoop = new THREE.Mesh(new THREE.RingGeometry(size * 1.35, size * 2, 60), basic({ color: ['#ffe2a8', '#a8d8ff', '#ffc0e0'][i % 3], transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); hoop.rotation.set(1.25, 0.3, 0); p.add(hoop); }
      movers.push((t, dt) => { globe.rotation.y += dt * 0.15; });
    }
    if (all || who === 'meduses') for (let i = 0; i < (all ? 5 : 11); i++) {
      const p = group(g), [x, y, z] = around(i, all ? 5 : 11, 0.5 + r() * 0.7, 2 + r() * 8), c = ['#8fe8ff', '#ffa8e0', '#c8a8ff', '#a8ffd8'][i % 4], veil = (o) => basic({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const bell = new THREE.Mesh(new THREE.SphereGeometry(1.2, 20, 10, 0, 6.2832, 0, 1.7), veil(0.45));
      p.add(bell, new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 8), veil(0.6)));
      const arms = Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 6.2832, m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.015, 2.8, 5).translate(0, -1.4, 0), veil(0.5)); m.position.set(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8); p.add(m); return m; });
      movers.push((t) => { const q = Math.sin(t * 1.6 + i); p.position.set(x + Math.sin(t * 0.14 + i) * 4, y + q * 0.7, z + Math.cos(t * 0.11 + i) * 4); bell.scale.set(1 + q * 0.12, 1 - q * 0.14, 1 + q * 0.12); arms.forEach((m, k) => (m.rotation.x = Math.sin(t * 1.6 + k + i) * 0.25, m.rotation.z = Math.cos(t * 1.3 + k) * 0.2)); });
    }
    if (all || who === 'baleine') {
      const p = group(g), body = basic({ color: '#3f6fd0', transparent: true, opacity: 0.85 }), pale = basic({ color: '#bfe0ff' });
      const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, to = p) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); to.add(q); return q; };
      const s = new THREE.SphereGeometry(1, 28, 18);
      add(s, body, 0, 0, 0, 3.2, 2.6, 7);
      add(s, pale, 0, -0.9, 1.4, 2.7, 1.9, 5.2);
      for (const e of [-1, 1]) { add(s, basic({ color: '#ffffff' }), e * 2.75, 0.2, 3.9, 0.34, 0.42, 0.34); add(s, basic({ color: '#0b1236' }), e * 2.98, 0.2, 4.05, 0.2, 0.26, 0.22); }
      const fins = [-1, 1].map((e) => { const h = group(p, e * 2.6, -0.8, 1.2); add(s, body, e * 2, 0, 0, 2.4, 0.22, 1, h); return h; }), tail = group(p, 0, 0.3, -6.2);
      add(s, body, 0, 0, -1, 1, 0.9, 2.4, tail);
      for (const e of [-1, 1]) { const q = add(s, body, e * 1.5, 0.2, -3.2, 1.9, 0.2, 0.9, tail); q.rotation.y = e * 0.5; }
      for (let i = 0; i < 60; i++) { const a = r() * 6.28, b = r() * 1.2, q = add(new THREE.SphereGeometry(0.07 + r() * 0.07, 6, 5), pale, Math.cos(a) * Math.cos(b) * 3.2, Math.sin(b) * 2.6, Math.sin(a) * Math.cos(b) * 7); q.castShadow = false; }
      movers.push((t) => { const a = t * 0.07, d = L * 1.15 + 15; p.position.set(Math.cos(a) * d, BASE + 7 + Math.sin(t * 0.3) * 4, cz + Math.sin(a) * d); p.rotation.set(Math.cos(t * 0.3) * 0.12, -a, 0); fins.forEach((h, i) => (h.rotation.z = Math.sin(t * 1.1) * 0.4 * (i ? 1 : -1))); tail.rotation.x = Math.sin(t * 1.1 + 1) * 0.3; });
    }
    if (all || who === 'lanternes') { const lit = ['#ffb04a', '#ff7a5a', '#ffd86a'].map((c) => basic({ color: c, vertexColors: true })), geo = new THREE.SphereGeometry(0.34, 14, 10).scale(1, 1.25, 1), tone = [], many = Array.from({ length: all ? 26 : 60 }, (_, i) => { const m = new THREE.Mesh(geo, lit[i % 3]), a = r() * 6.28, d = (0.3 + r() * 1.3) * L + 4; g.add(m); return { m, x: Math.cos(a) * d, z: cz + Math.sin(a) * d, at: r() * 40, up: 0.5 + r() * 0.5 }; }); for (let i = 0; i < geo.attributes.position.count; i++) { const y = geo.attributes.position.getY(i), v = Math.abs(y) > 0.37 ? 0.3 : 1.15 - (y + 0.4) * 0.6; tone.push(v, v, v); } geo.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); movers.push((t) => { for (const q of many) q.m.position.set(q.x + Math.sin(t * 0.5 + q.at) * 0.8, BASE - 10 + ((q.at + t * q.up) % 40), q.z); }); }
    if (all || who === 'cometes') for (let i = 0; i < (all ? 2 : 5); i++) { const p = group(g), c = ['#9fe0ff', '#ffe08a', '#ffa8d0'][i % 3], head = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), basic({ color: '#ffffff' })), tail = new THREE.Mesh(new THREE.ConeGeometry(0.95, 15, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -7.5), basic({ color: c, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); p.add(head, tail); movers.push((t) => { const a = t * 0.35 + i * 1.9, d = L * (0.9 + i * 0.16) + 10; p.position.set(Math.cos(a) * d, BASE + 10 + Math.sin(a * 2 + i) * 8, cz + Math.sin(a) * d); p.rotation.y = -a; }); }
  };

  const pickFigure = (r) => { const k = opt('figure'); return k === 99 ? sky.figures.find((q) => !FIGURES.includes(q.f)) : k < 0 ? sky.figures[Math.floor(r() * sky.figures.length)] : sky.figures[k]; };
  const SKY = ['niveau', 'ciel', 'figure'], WALK = ['figure', 'taille', 'chemin', 'largeur', 'relief', 'rencontres'];
  let chosenFig = null, skyKey = '';
  const ready = (fresh = false) => {
    if (!hill) buildHill();
    if (fresh && live === 0 && built.endsWith('!')) { seed++; built = ''; }
    const key = `${SKY.map((k) => (k === 'figure' ? chosen[k] === SETTINGS[0][2].length - 1 : chosen[k])).join()}|${seed}`;
    if (key !== skyKey) { buildSky(); skyKey = key; built = ''; }
    const sign = `${WALK.map((k) => chosen[k]).join()}|${seed}`;
    if (built.replace('!', '') !== sign) { chosenFig = pickFigure(rng(seed * 17 + 1)); buildWalk(chosenFig.f); built = sign; }
    if (fresh) built = `${sign}!`;
  };
  const helmet = (parent) => {
    const how = opt('casque');
    if (!how) return;
    const g = group(parent);
    if (how === 'astro') {
      put(g, new THREE.SphereGeometry(0.3, 22, 14, 0, 6.2832, 0, 1.25), paint('#f4f7ff', { rough: 0.25 }), [0, 0.15, -0.03]);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 16), new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.22, depthWrite: false })));
      g.children.at(-1).position.y = 0.13;
      put(g, ring(0.2, 0.035, 26), paint('#ffb52e', { rough: 0.3 }), [0, -0.05, 0]);
    } else { put(g, cone(0.19, 0.42, 16), paint(how, { rough: 0.6 }), [0, 0.38, 0]); put(g, ring(0.185, 0.03, 20), paint('#fff7ef'), [0, 0.19, 0]); put(g, ball(0.06), glow('#ffe27a', 1, 2.6), [0, 0.6, 0]); }
    applyStyle(g);
  };

  // ---------- La partie ----------
  const SAY = { voyage: 'Trouvez la constellation dans le ciel, montez-y et allumez toutes ses étoiles.', chasse: 'Cherchez les constellations l’une après l’autre, le plus vite possible.', poussiere: 'Ramassez la poussière d’étoiles avant l’aube, et gare aux étoiles filantes.', melodie: 'Écoutez la mélodie des étoiles, puis rejouez-la en marchant de l’une à l’autre.' };
  const card = (s) => {
    const [, , model] = opt('indices'), { f: fig } = s.goal;
    s.card.innerHTML = `${model ? `<svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true">${pairs(fig).map(([a, b]) => `<line x1="${fig.stars[a][0]}" y1="${-fig.stars[a][1]}" x2="${fig.stars[b][0]}" y2="${-fig.stars[b][1]}"/>`).join('')}${fig.stars.map(([x, y], i) => `<circle cx="${x}" cy="${-y}" r="0.085"${fig.red === i ? ' class="rouge"' : ''}/>`).join('')}</svg>` : ''}<strong></strong><small></small>`;
    s.card.querySelector('strong').textContent = fig.name;
    s.card.querySelector('small').textContent = fig.mot;
  };
  const defi = (mode, name) => ({
    id: `etoiles-${mode}`, name, kind: 'monde', verb: 'Agir', low: mode === 'voyage' || mode === 'chasse', freeze: true, rule: SAY[mode],
    buttons: mode === 'chasse' ? [{ key: 'a', label: 'Lunette' }, { key: 'x', label: 'Indice' }] : mode === 'voyage' ? [{ key: 'a', label: 'Lunette, puis sauter' }, { key: 'x', label: 'Indice' }] : [{ key: 'a', label: mode === 'melodie' ? 'Faire sonner' : 'Sauter' }],
    result: (run) => (mode === 'poussiere' ? `Poussière d’étoiles : ${run.score}` : mode === 'melodie' ? `Plus longue mélodie : ${run.score} étoiles` : `Temps : ${chrono(run.score)}`),
    start(run) {
      if (!run.match || run.p.n === run.match.players[0].n) ready(true);
      if (!live) { for (const q of sky.figures) { q.goal = q.shown = 0; q.lines.visible = q.art.visible = false; } for (const n of N) n.lit = 0; for (const e of E) e.lit = 0; }
      live++;
      inside.add(run.p.guest);
      root.visible = true;
      run.p.guest.cut = true;
      ctx.park.rideau?.();
      const thing = new THREE.Group(), ride = mount({ moving: ctx.moving, floor: () => 0 }, run, thing, { pose: 'course', seat: [0, 0, 0], cam: [6.6, 0.4] });
      run.p.walk.indoor.high = true;
      helmet(ride.rider.body.neck);
      const r = rng(seed * 29 + 3), list = mode === 'chasse' ? sky.figures.map((q) => [r(), q]).sort((a, b) => a[0] - b[0]).map((e) => e[1]).slice(0, opt('nombre')) : [chosenFig];
      const card0 = document.createElement('div');
      card0.className = 'carte-ciel';
      const arrow = document.createElement('i');
      arrow.className = 'vers';
      arrow.hidden = true;
      run.stage.append(card0, arrow);
      const side = run.match ? (run.p.n === 1 ? -0.8 : 0.8) : 0;
      const s = run.s = { ride, list, at: 0, goal: list[0], card: card0, arrow, phase: 'ciel', az: list[0] ? Math.atan2(list[0].dir.x, list[0].dir.z) + 2.1 + r() * 2 : 0, el: 0.35, zoom: 0, hold: 0, help: 0, t: 0, lost: 0, found: 0, wait: 1.1, side, own: group(ctx.moving), view: { pos: V3(0, 0, 0), target: V3(0, 0, 0), fov: 62, cut: true, own: true, stiff: 30 }, x: side, z: 0, y: BASE, vy: 0, vx: 0, vz: 0, look: 0, yaw: 0, air: false, node: 0, dust: [], lives: 3 };
      run.p.walk.camPitch = 0;
      run.p.walk.camYaw = 0;
      if (mode === 'voyage' || mode === 'chasse') { card(s); run.sight.hidden = false; run.p.walk.vitrine = s.view; } else land(run, mode);
    },
    action(run) { run.s.press = true; },
    button(run, key) { if (key === 'x' && run.s.phase === 'ciel' && run.s.help <= 0) { run.s.help = 2.5; run.s.lost += 10; sound.note(4, 0.2); } },
    update: (run, dt) => step(run, dt, mode),
    stop(run) {
      const s = run.s;
      if (!s) return;
      inside.delete(run.p.guest);
      walking.delete(run);
      s.own.removeFromParent();
      live = Math.max(0, live - 1);
      if (!live) root.visible = false;
      run.p.walk.vitrine = null;
      run.p.guest.cut = true;
      s.ride.release();
      const w = run.p.walk;
      w.pos.set(home.x + (run.match && run.p.n === 2 ? 1.2 : 0), 0, home.z);
      w.vel.set(0, 0, 0);
      w.facing = Math.PI;
      w.camYaw = 0;
      w.camPitch = 0.3;
    },
  });

  // On pose le pied sur la première étoile.
  const land = (run, mode) => {
    const s = run.s, n = N[0], e = E.find((q) => q.a === 0 || q.b === 0), to = N[e.a === 0 ? e.b : e.a];
    s.phase = 'marche';
    s.ride.thing.visible = true;
    walking.add(run);
    walkway.g.visible = true;
    s.card.hidden = true;
    s.arrow.hidden = true;
    run.sight.hidden = true;
    run.p.walk.vitrine = null;
    run.p.guest.cut = true;
    s.look = s.yaw = Math.atan2(to.x - n.x, to.z - n.z);
    Object.assign(s, { x: n.x - Math.cos(s.look) * s.side, z: n.z + Math.sin(s.look) * s.side, y: n.y, vy: 0, press: false, wait: 0.8 });
    if (mode === 'poussiere') {
      const geo = new THREE.OctahedronGeometry(0.24), pair = [glow('#fff1a8', 1.2, 2.6), glow('#ffb8e0', 1.2, 2.6), glow('#a8e6ff', 1.2, 2.6)];
      for (const e of E) for (let d = RN() + 0.8; d < e.d - RN(); d += 2.1) { const t = d / e.d, l = Math.sin(d * 1.7) * half * 0.6; s.dust.push({ x: N[e.a].x + e.ux * d + e.uz * l, y: deck(e, t) + 0.8, z: N[e.a].z + e.uz * d - e.ux * l }); }
      // Un grain sur chaque étoile aussi : même la plus petite figure a de quoi remplir sa besace.
      for (const q of N.slice(1)) s.dust.push({ x: q.x, y: q.y + 0.8, z: q.z });
      s.dust.forEach((q, i) => (q.m = put(s.own, geo, pair[i % 3], [BX + q.x, q.y, BZ + q.z])));
      s.left = 14 + length / 4.4;
      s.total = s.dust.length;
      s.rocks = Array.from({ length: 4 }, (_, i) => { const g = group(s.own), rock = put(g, ball(0.55, 12, 9), glow('#ffd08a', 1.4, 3), [0, 0, 0]), tail = new THREE.Mesh(new THREE.ConeGeometry(0.5, 6, 10, 1, true).translate(0, 3, 0), basic({ color: '#ff9a4a', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), mark = put(s.own, ring(0.9, 0.07, 26), glow('#ff5a4a', 1.4, 3), [0, -99, 0]); rock.add(tail); g.visible = mark.visible = false; return { g, mark, t: -2 - i * 1.3 }; });
      applyStyle(s.own);
    }
    if (mode === 'melodie') { s.song = [0, 1, 2].reduce((a) => { let n; do n = Math.floor(run.random() * N.length); while (n === a.at(-1)); return [...a, n]; }, []); s.tell = -0.8; s.k = 0; s.score = 0; }
  };

  // Le sol sous un point : l'étoile ou la passerelle la plus proche ; « off » : de combien l'on déborde.
  const ground = (x, z) => {
    let best = null;
    for (const n of N) { const d = Math.hypot(x - n.x, z - n.z), off = Math.max(0, d - RN()); if (!best || off < best.off) best = { off, y: n.y, n, x: off ? n.x + ((x - n.x) / d) * RN() : x, z: off ? n.z + ((z - n.z) / d) * RN() : z }; }
    if (best.off > 0) for (const e of E) {
      const A = N[e.a], dx = x - A.x, dz = z - A.z, m = clamp(dx * e.ux + dz * e.uz, 0, e.d), l = dx * e.uz - dz * e.ux, q = clamp(l, -half, half), off = Math.hypot(x - (A.x + e.ux * m + e.uz * q), z - (A.z + e.uz * m - e.ux * q));
      if (off < best.off) best = { off, y: deck(e, m / e.d), e, x: A.x + e.ux * m + e.uz * q, z: A.z + e.uz * m - e.ux * q };
    }
    return best;
  };
  const note = (i) => sound.note([5, 7, 9, 12, 14, 16, 17, 19, 21, 24, 26, 28][i % 12], 0.3);
  const aim = V3(0, 0, 0), to = V3(0, 0, 0), flat = V3(0, 0, 0);

  const step = (run, dt, mode) => {
    const s = run.s, walk = run.p.walk, st = s.wait > 0 ? { x: 0, y: 0 } : s.ride.steer();
    if (s.wait > 0) s.wait -= dt; else s.t += dt;
    s.help -= dt;
    // Le stick droit, la souris ou le doigt tournent la vue : on lit ce qui a changé, puis l'on remet à zéro.
    const dyaw = wrap(walk.camYaw - (s.cy ?? 0)), dpitch = walk.camPitch - (s.cp ?? 0);
    if (s.phase === 'ciel') return void seek(run, dt, mode, st, dyaw, dpitch);
    if (s.phase === 'fin') return void finale(run, dt, mode);
    const [leap, pull] = opt('pesanteur');
    s.look += dyaw;
    // On marche vers où l'on pousse, selon la vue.
    const h = s.look, push = Math.min(1, Math.hypot(st.x, st.y)), fx = Math.sin(h) * st.y - Math.cos(h) * st.x, fz = Math.cos(h) * st.y + Math.sin(h) * st.x, k = Math.min(1, 9 * dt);
    const fast = RUN * (L > 30 ? 1.35 : 1);
    s.vx += (fx * fast - s.vx) * k;
    s.vz += (fz * fast - s.vz) * k;
    const here = ground(s.x + s.vx * dt, s.z + s.vz * dt);
    s.x = here.x;
    s.z = here.z;
    if (push > 0.15) { const to = Math.atan2(fx, fz); s.yaw += wrap(to - s.yaw) * Math.min(1, 11 * dt); if (st.y > -0.4) s.look += wrap(to - s.look) * Math.min(1, 1.5 * dt); }
    const on = here.n && Math.abs(s.y - here.y) < 0.4 ? here.n : null;
    if (s.press) { s.press = false; if (mode === 'melodie' && on && s.tell === null) ringStar(run, on); else if (!s.air && mode !== 'melodie') { s.vy = leap; s.air = true; sound.tone(330, 0.2, { type: 'sine', gain: 0.06, to: 660 }); } }
    if (s.air) { s.vy -= pull * dt; s.y += s.vy * dt; if (s.y <= here.y && s.vy < 0) { s.y = here.y; s.air = false; s.vy = 0; } } else s.y += (here.y - s.y) * Math.min(1, 16 * dt);
    const speed = Math.hypot(s.vx, s.vz), rider = s.ride.rider;
    rider.speed = s.air ? 2.2 : speed < 0.3 ? 0 : speed;
    if (s.air) rider.armsUp = run.time + 0.05;
    s.ride.place(BX + s.x, s.y, BZ + s.z, s.look, run.time);
    s.ride.thing.rotation.set(0, s.yaw, 0);
    s.cy = walk.camYaw;
    s.cp = walk.camPitch;

    if (mode === 'voyage') {
      if (on && !on.lit) { on.lit = 1; s.lit = (s.lit ?? 0) + 1; note(s.lit); ctx.effects.confetti.burst(aim.set(BX + on.x, on.y + 1, BZ + on.z), 46, 4.5, 0.4, '#fff1a8'); for (const e of E) if (N[e.a].lit && N[e.b].lit) e.lit = 1; }
      const left = N.filter((n) => !n.lit);
      cue(run, s.t < 5 && s.wait <= 0 ? 'Marchez jusqu’à chaque étoile pour l’allumer' : '');
      run.stage.querySelector('.consigne').hidden = s.t >= 5;
      run.status(`Étoiles ${N.length - left.length} / ${N.length}`, `${s.goal.f.name} · ${chrono(s.t)}`);
      point(run, left);
      if (!left.length) { s.phase = 'fin'; s.end = 0; run.score = Math.round((s.t + s.lost) * 10) / 10; for (const e of E) e.lit = 1; [0, 1, 2, 3, 4, 5].forEach((i) => later(i * 130, () => note(i + 3))); run.p.guest.cut = true; }
    } else if (mode === 'poussiere') {
      if (s.wait <= 0) s.left -= dt;
      for (const q of s.dust) { if (q.got) continue; q.m.rotation.y += dt * 3; if (Math.hypot(q.x - s.x, q.z - s.z) < 0.95 && Math.abs(q.y - s.y - 0.6) < 1.5) { q.got = true; q.m.visible = false; run.score++; sound.note(8 + (run.score % 9), 0.07); } }
      // Un cercle rouge annonce chaque étoile filante : on s'écarte, ou l'on saute au bon moment.
      for (const q of s.rocks) {
        q.t += dt;
        if (q.t > 0 && !q.on) { q.on = true; const a = run.random() * 6.28, d = run.random() * 5, h = ground(s.x + s.vx * 1.2 + Math.cos(a) * d, s.z + s.vz * 1.2 + Math.sin(a) * d); q.at = [h.x, h.y, h.z]; q.mark.position.set(BX + h.x, h.y + 0.06, BZ + h.z); q.mark.visible = q.g.visible = true; }
        if (!q.on) continue;
        const u = q.t / 1.5;
        q.mark.scale.setScalar(1.5 - Math.min(1, u) * 0.5);
        q.g.position.set(BX + q.at[0] + (1 - u) * 9, q.at[1] + (1 - u) * 26, BZ + q.at[2] + (1 - u) * 6);
        if (u < 1) continue;
        ctx.effects.confetti.burst(aim.set(BX + q.at[0], q.at[1] + 0.6, BZ + q.at[2]), 40, 6, 0.5, '#ffb04a');
        sound.pop();
        if (Math.hypot(q.at[0] - s.x, q.at[2] - s.z) < 1.25 && s.y - q.at[1] < 0.9) { run.score = Math.max(0, run.score - 4); run.flash(); s.vy = 4; s.air = true; cue(run, 'Touché : quatre grains perdus'); s.said = 1.3; }
        q.on = q.mark.visible = q.g.visible = false;
        q.t = -0.6 - run.random() * 2.4;
      }
      s.said = (s.said ?? 0) - dt;
      if (s.said <= 0) { cue(run, s.wait > 0 ? 'Prêt ?' : ''); run.stage.querySelector('.consigne').hidden = s.wait <= 0; } else run.stage.querySelector('.consigne').hidden = false;
      run.status(`Poussière ${run.score} / ${s.total}`, `L’aube dans ${Math.max(0, Math.ceil(s.left))} s`);
      point(run, s.dust.filter((q) => !q.got));
      if (s.dust.every((q) => q.got)) run.end(true, 'Pas un grain n’est resté !');
      else if (s.left <= 0) run.end(run.score >= s.total * 0.6, run.score >= s.total * 0.6 ? 'L’aube se lève, la besace est pleine !' : 'L’aube est arrivée trop tôt');
    } else song(run, dt, on);
  };

  // ---------- Chercher dans le ciel ----------
  const seek = (run, dt, mode, st, dyaw, dpitch) => {
    const s = run.s, walk = run.p.walk, zoomed = s.zoom > 0.5, rate = lerp(1.5, 0.55, s.zoom);
    if (s.press) { s.press = false; s.scope = !s.scope; sound.click?.(1); }
    s.zoom += ((s.scope ? 1 : 0) - s.zoom) * Math.min(1, 7 * dt);
    if (s.show > 0) {
      // Trouvée : le dessin se révèle, la vue se pose dessus.
      s.show -= dt;
      s.az += wrap(Math.atan2(s.goal.dir.x, s.goal.dir.z) - s.az) * Math.min(1, 4 * dt);
      s.el += (Math.asin(s.goal.dir.y) - s.el) * Math.min(1, 4 * dt);
      if (s.show <= 0) {
        if (mode === 'voyage') { land(run, mode); s.cy = walk.camYaw = s.look + Math.PI; s.cp = walk.camPitch; return; }
        s.at++;
        if (s.at >= s.list.length) { run.score = Math.round((s.t + s.lost) * 10) / 10; return void run.end(true, `${s.list.length} constellations retrouvées !`); }
        s.goal = s.list[s.at];
        s.hold = 0;
        card(s);
      }
    } else {
      s.az += -st.x * rate * dt + dyaw * lerp(1, 0.45, s.zoom);
      s.el = clamp(s.el + st.y * rate * 0.8 * dt - dpitch * lerp(1, 0.45, s.zoom), -0.15, 1.45);
    }
    walk.camYaw = s.cy = 0;
    walk.camPitch = s.cp = 0;
    aim.set(Math.sin(s.az) * Math.cos(s.el), Math.sin(s.el), Math.cos(s.az) * Math.cos(s.el));
    s.view.pos.set(BX + s.side, 1.7, BZ);
    s.view.target.copy(s.view.pos).addScaledVector(aim, 10);
    s.close = (s.close ?? 0) + ((s.show > 0 ? 1 : 0) - (s.close ?? 0)) * Math.min(1, 3 * dt);
    s.view.fov = lerp(lerp(64, 34, s.zoom), 30, s.close);
    s.ride.place(BX + s.side, 0, BZ, s.az, run.time);
    walk.camYaw = s.cy = 0;
    s.ride.thing.visible = false;
    const [arrow, warm] = opt('indices'), angle = aim.angleTo(s.goal.dir);
    if (!(s.show > 0) && s.wait <= 0) {
      s.hold = angle < (zoomed ? 0.085 : 0.12) ? s.hold + dt : Math.max(0, s.hold - dt * 2);
      if (s.hold >= 0.85) { s.show = mode === 'voyage' ? 3.4 : 2.5; s.found++; s.scope = false; show(s.goal); sound.star(); [0, 1, 2].forEach((i) => later(i * 140, () => note(i * 2 + 2))); }
    }
    run.sight.classList.toggle('sur', s.hold > 0 || s.show > 0);
    run.sight.style.setProperty('--plein', String(Math.min(1, s.hold / 0.85)));
    // La flèche : avec l'aide choisie, ou quelques secondes contre dix secondes de pénalité.
    const near = arrow || s.help > 0;
    s.arrow.hidden = !near || angle < 0.2 || s.show > 0;
    if (!s.arrow.hidden) { const gx = -wrap(Math.atan2(s.goal.dir.x, s.goal.dir.z) - s.az) * Math.cos(s.el), gy = Math.asin(s.goal.dir.y) - s.el; s.arrow.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(-gy, gx).toFixed(3)}rad) translateX(${Math.min(150, innerHeight * 0.2)}px)`; }
    const text = s.show > 0 ? s.goal.f.name : '';
    cue(run, text);
    run.stage.querySelector('.consigne').hidden = !text;
    run.sight.hidden = s.show > 0;
    const heat = s.show > 0 ? 'Trouvée !' : !warm ? 'Cherchez son dessin dans le ciel' : s.hold > 0 ? 'Ne bougez plus…' : angle < 0.3 ? 'Vous brûlez' : angle < 0.7 ? 'C’est chaud' : angle < 1.3 ? 'C’est tiède' : 'C’est froid';
    run.status(mode === 'chasse' ? `Trouvées ${s.found} / ${s.list.length}` : heat, `${mode === 'chasse' ? `${heat} · ` : ''}${chrono(s.t + s.lost)}`);
  };
  // Une flèche au bord de l'écran vers ce qui reste de plus proche.
  const point = (run, list) => {
    const s = run.s;
    let best = null, far = Infinity;
    for (const q of list) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < far) (far = d, best = q); }
    s.arrow.hidden = !best || far < 7;
    if (s.arrow.hidden) return;
    const a = Math.atan2(best.x - s.x, best.z - s.z) - s.look;
    s.arrow.style.transform = `translate(-50%, -50%) rotate(${(-a - Math.PI / 2).toFixed(3)}rad) translateX(${Math.min(170, innerHeight * 0.24)}px)`;
  };

  // ---------- La mélodie ----------
  const ringStar = (run, n) => {
    const s = run.s;
    note(n.i);
    n.glow = 1;
    if (n.i !== s.song[s.k]) { s.lives--; run.flash(); sound.tone(150, 0.35, { type: 'square', gain: 0.05 }); if (s.lives <= 0) return void run.end(false, 'Trois fausses notes'); s.tell = -0.9; s.k = 0; return; }
    ctx.effects.confetti.burst(aim.set(BX + n.x, n.y + 1, BZ + n.z), 30, 4, 0.4, '#a8e6ff');
    if (++s.k < s.song.length) return;
    run.score = s.song.length;
    if (s.song.length >= 8) return void run.end(true, 'La mélodie entière, sans faute !');
    let next;
    do next = Math.floor(run.random() * N.length); while (next === s.song.at(-1));
    s.song.push(next);
    s.tell = -1.1;
    s.k = 0;
  };
  const song = (run, dt, on) => {
    const s = run.s, walk = run.p.walk, showing = s.tell !== null;
    run.lives = s.lives;
    if (showing) {
      // Pendant qu'elle joue, on voit toute la constellation d'en haut.
      if (!walk.vitrine) { walk.vitrine = s.view; s.view.cut = true; }
      s.view.pos.set(BX, BASE + L * 1.75 + 5, BZ + walkway.cz - L * 0.9 - 3);
      s.view.target.set(BX, BASE - 2, BZ + walkway.cz + L * 0.12);
      s.view.fov = 58;
      s.wait = 0.3;
      const was = s.tell;
      s.tell += dt;
      const beat = 0.75;
      for (let i = 0; i < s.song.length; i++) if (was < i * beat && s.tell >= i * beat) { N[s.song[i]].glow = 1; note(s.song[i]); }
      if (s.tell > s.song.length * beat + 0.5) { s.tell = null; walk.vitrine = null; run.p.guest.cut = true; }
    }
    const text = showing ? 'Écoutez et regardez bien…' : on ? 'A : faire sonner cette étoile' : 'Allez à l’étoile suivante';
    cue(run, text);
    run.stage.querySelector('.consigne').hidden = false;
    run.status(showing ? `Mélodie de ${s.song.length} étoiles` : `À vous : ${s.k} / ${s.song.length}`, '');
  };

  // ---------- La constellation s'éveille : on la voit d'en haut, entière ----------
  const finale = (run, dt) => {
    const s = run.s, u = Math.min(1, (s.end += dt) / 4.6), a = -0.5 + u * 0.7, d = lerp(L * 0.9, L * 1.5, u) + 9;
    if (!run.p.walk.vitrine) { run.p.walk.vitrine = s.view; s.view.cut = true; }
    s.view.pos.set(BX + Math.sin(a) * d, BASE + lerp(6, L * 1.7 + 12, u * u * (3 - 2 * u)), BZ + walkway.cz - Math.cos(a) * d);
    s.view.target.set(BX, BASE - 2, BZ + walkway.cz);
    s.view.fov = 58;
    s.ride.rider.cheer?.();
    s.ride.place(BX + s.x, s.y, BZ + s.z, s.look, run.time);
    s.arrow.hidden = true;
    walkway.wake = 1;
    cue(run, s.goal.f.name);
    run.stage.querySelector('.consigne').hidden = false;
    if (Math.random() < dt * 5) { const n = N[Math.floor(Math.random() * N.length)]; ctx.effects.confetti.burst(aim.set(BX + n.x, n.y + 2, BZ + n.z), 30, 6, 0.5); }
    if (u >= 1) run.end(true, `${s.goal.f.name} brille de toutes ses étoiles !`);
  };

  ctx.updaters.push((dt) => {
    if (!root.visible || !sky) return;
    clock += dt;
    sky.twinkle.forEach((m, i) => (m.material.opacity = 0.75 + Math.sin(clock * (1.1 + i * 0.7) + i * 2) * 0.25));
    sky.bright.material.opacity = 0.92 + Math.sin(clock * 2.1) * 0.08;
    for (const q of sky.figures) { if (!q.goal) continue; q.shown = Math.min(1, q.shown + dt * 0.9); q.lines.material.opacity = Math.min(1, q.shown * 2) * 0.9; q.art.material.opacity = Math.max(0, q.shown - 0.25) * 0.95; }
    for (const q of sky.aurora ?? []) {
      const p = q.veil.geometry.attributes.position;
      for (let i = 0; i <= 90; i++) { const a = (i / 90) * 2.6 + q.k * 1.9 + Math.sin(clock * 0.05 + q.k) * 0.3, d = FAR * (0.86 - q.k * 0.07) + Math.sin(a * 7 + clock * 0.35 + q.k) * 34, y = 120 + q.k * 50 + Math.sin(a * 4 + clock * 0.25) * 26; p.setXYZ(i, Math.cos(a) * d, y + 185, Math.sin(a) * d); p.setXYZ(i + 91, Math.cos(a) * d, y, Math.sin(a) * d); }
      p.needsUpdate = true;
    }
    for (const q of sky.streaks) {
      if ((q.wait -= dt) > 0) continue;
      if (q.t > 1) { q.t = 0; const a = Math.random() * 6.28, e = 0.5 + Math.random() * 0.8; q.from.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(500); q.to.copy(q.from).add(flat.set(Math.random() - 0.5, -0.5, Math.random() - 0.5).normalize().multiplyScalar(260)); q.m.quaternion.setFromUnitVectors(to.set(0, 1, 0), flat.copy(q.to).sub(q.from).normalize()); }
      q.t += dt * 1.2;
      q.m.position.lerpVectors(q.from, q.to, q.t);
      q.m.material.opacity = Math.sin(Math.PI * Math.min(1, q.t)) * 0.9;
      if (q.t > 1) q.wait = sky.look.rain ? Math.random() * 2.2 : 3 + Math.random() * 9;
    }
    if (!walkway) return;
    // Tant que l'on cherche dans le ciel, les îles restent cachées.
    walkway.g.visible = walking.size > 0 || !live;
    hill.visible = !live || walking.size < live;
    if (!walkway.g.visible) return;
    const wake = walkway.wake ?? 0;
    walkway.art.material.opacity += ((wake ? 1 : 0.34 + (N.filter((n) => n.lit).length / N.length) * 0.4) - walkway.art.material.opacity) * Math.min(1, dt * 1.5);
    for (const n of N) {
      n.glow = Math.max(0, n.glow - dt * 1.6);
      const k = Math.max(n.lit, n.glow), warm = f.red === n.i;
      n.m.material.color.set(warm ? '#ff8a5a' : '#6a94dc').lerp(flatColor.set('#fff0b0'), k);
      n.halo.material.opacity = 0.3 + k * 0.1 + Math.sin(clock * 2 + n.i) * 0.08;
      n.core.material.opacity = 0.3 + k * 0.5;
      let near = 99;
      for (const run of walking) near = Math.min(near, Math.hypot(run.s.x - n.x, run.s.z - n.z));
      n.ray.material.opacity = k * 0.4 * clamp((near - 3) / 6, 0.12, 1);
      n.g.rotation.y = Math.sin(clock * 0.4 + n.i) * 0.12;
    }
    for (const e of E) { e.m.material.opacity += ((e.lit ? 0.95 : 0.55) - e.m.material.opacity) * Math.min(1, dt * 4); }
    for (const move of walkway.movers) move(clock, dt);
  });
  const flatColor = new THREE.Color();

  // ---------- L'aperçu pendant les réglages ----------
  const WAY = { root, half: 4.5, at, floor: () => 0, get length() { return length; }, leave: () => { if (!live) root.visible = false; } };
  let last = 'figure', since = 0;
  const vue = apercu(ctx, WAY, {
    ready: () => ready(false), first: true, front: SETTINGS.map((q) => q[0]),
    dress: (g) => {
      const p = at(0.01), v = group(g, p.x, p.y, p.z, p.heading + Math.PI);
      if (last !== 'casque') return;
      put(v, cyl(0.16, 0.24, 0.9, 16), paint('#f1e4d0'), [0, 0.45, 0]);
      put(v, ball(0.2, 20, 14), paint('#e8bf94'), [0, 1.16, 0]);
      const head = group(v, 0, 1.04, 0);
      helmet(head);
    },
    tick: (dt) => { since += dt; },
    near: (spin, view) => {
      if (last === 'niveau' || last === 'ciel' || last === 'indices' || last === 'nombre') {
        const a = since * 0.16 + 0.4, e = 0.5 + Math.sin(since * 0.3) * 0.12;
        view.pos.set(BX, 1.9, BZ);
        view.target.set(BX + Math.sin(a) * Math.cos(e) * 10, 1.9 + Math.sin(e) * 10, BZ + Math.cos(a) * Math.cos(e) * 10);
        return;
      }
      if (last === 'casque') { const p = at(0.01), a = p.heading + Math.PI + 0.3 + Math.sin(since * 0.6) * 0.5; view.pos.set(p.x + Math.sin(a) * 2.3, p.y + 1.5, p.z + Math.cos(a) * 2.3); view.target.set(p.x, p.y + 1.1, p.z); return; }
      if (last === 'chemin' || last === 'largeur' || last === 'pesanteur') { const m = (since * 4) % length, p = at(m), q = at(Math.max(0, m - 7)); view.pos.set(q.x - Math.sin(p.heading) * 2, q.y + 3.2, q.z - Math.cos(p.heading) * 2); view.target.set(p.x, p.y, p.z); if (m < 0.1) view.cut = true; return; }
      const a = -0.35 + Math.sin(since * 0.25) * 0.4, d = L * 1.35 + 11;
      view.pos.set(BX + Math.sin(a) * d, BASE + (last === 'relief' ? L * 0.35 + 8 : L * 1.35 + 10), BZ + walkway.cz - Math.cos(a) * d);
      view.target.set(BX, BASE, BZ + walkway.cz);
    },
  });
  const changed = vue.changed;
  vue.changed = (key, p) => { last = key; since = 0; root.visible = true; changed(key, p); if (key === 'figure') for (const q of sky.figures) { q.goal = 0; q.shown = 0; q.lines.visible = q.art.visible = false; } };
  const open = vue.open;
  vue.open = (p) => { last = 'figure'; since = 0; open(p); };
  const tell = (key) => {
    const name = lists[key][chosen[key]][0];
    if (key === 'figure') return chosen.figure === 0 ? 'Une constellation au hasard : surprise.' : chosenFig && chosen.figure < lists.figure.length - 1 ? `${name}. ${FIGURES[opt('figure')].mot}` : 'Une constellation inventée, différente à chaque partie.';
    return `${name}.`;
  };
  const defis = [defi('voyage', 'Le voyage dans les étoiles'), defi('chasse', 'La grande chasse'), defi('poussiere', 'La poussière d’étoiles'), defi('melodie', 'La mélodie des étoiles')];
  ctx.dark.push((guest) => (root.visible && guest && (inside.has(guest) || guest.walk?.vitrine) ? 0.5 : 0));
  return {
    figures: FIGURES, home,
    place: (p) => ({
      id: 'etoiles', name: 'La colline aux constellations', defis, apercu: vue, gestes: gestes(p),
      settings: SETTINGS.map(([key, title, list]) => ({ id: key, title, names: list.map((v) => v[0]), at: chosen[key], set: (i, who) => { chosen[key] = i; ctx.open('toast', who.guest, tell(key)); } })),
    }),
    playing(p) { const run = ctx.park.croix?.defis.runs.get(p); return Boolean(run && run.host.id === 'etoiles' && !run.over); },
    // Pour les essais : où sont les étoiles et la figure cherchée.
    get nodes() { return N; }, get edges() { return E; }, get way() { return at; }, get length() { return length; }, get sky() { return sky; },
  };
}
