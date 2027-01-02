// Les comptoirs gourmands : un fond peint, une façade illustrée, l'ardoise du jour, la machine du métier,
// et sur le plateau les mêmes gourmandises que celles que l'on achète.
import { THREE, mat, canvasTexture } from '../core.js';
import { paint, glow, cyl, ball, cone, ring, beam, put, group } from '../park/kit.js';
import { makeTreat, clear, slice, strawberry } from './gourmandises.js';
import { CARTES } from './comptoir.js';

// Dix étals bien garnis : les caisses y ont des arêtes franches, vingt-cinq fois plus légères à afficher.
const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const steel = () => paint('#d8dde6', { metal: 0.85, rough: 0.2 }), dark = () => paint('#4a3226', { rough: 0.9 }), wood = () => paint('#c98d52', { rough: 0.8 }), cream = () => paint('#fff7ef', { rough: 0.6 }), choc = () => paint('#5a2c16', { rough: 0.12 }), gold = () => paint('#ffc531', { metal: 0.6, rough: 0.3 });

// ---------- Les dessins peints : chaque gourmandise dans un carré de 100 sur 100 ----------
const INK = '#4a2a1c';
const shape = (g, fill, draw, line = 4, ink = INK) => { g.beginPath(); draw(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = ink; g.lineWidth = line; g.lineJoin = g.lineCap = 'round'; g.stroke(); } };
const disc = (g, x, y, r, fill, line = 0, sy = 1) => shape(g, fill, () => g.ellipse(x, y, r, r * sy, 0, 0, 7), line);
const lemon = (g, x, y, r, rind = '#ffc61a', flesh = '#ffe14d') => {
  disc(g, x, y, r, rind, 2.5);
  disc(g, x, y, r * 0.86, '#fffbe6');
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; shape(g, flesh, () => { g.moveTo(x + Math.cos(a) * r * 0.1, y + Math.sin(a) * r * 0.1); g.arc(x, y, r * 0.74, a - 0.3, a + 0.3); g.closePath(); }, 0); }
};
const berry = (g, x, y, s, dip) => {
  const body = () => { g.moveTo(x, y + 34 * s); g.bezierCurveTo(x - 20 * s, y + 24 * s, x - 36 * s, y - 2 * s, x - 31 * s, y - 15 * s); g.bezierCurveTo(x - 27 * s, y - 28 * s, x - 10 * s, y - 27 * s, x, y - 26 * s); g.bezierCurveTo(x + 10 * s, y - 27 * s, x + 27 * s, y - 28 * s, x + 31 * s, y - 15 * s); g.bezierCurveTo(x + 36 * s, y - 2 * s, x + 20 * s, y + 24 * s, x, y + 34 * s); };
  shape(g, '#dc1f38', body);
  for (let i = 0; i < 9; i++) disc(g, x - 20 * s + (i % 3) * 20 * s, y - 14 * s + Math.floor(i / 3) * 9 * s, 1.8 * s, '#ffe08a');
  if (dip) {
    g.save(); g.beginPath(); body(); g.clip();
    shape(g, dip, () => { g.moveTo(x - 50 * s, y + 2 * s); for (let i = 0; i < 6; i++) g.quadraticCurveTo(x + (-42 + i * 17) * s, y + (i % 2 ? -6 : 14) * s, x + (-33 + i * 17) * s, y + 2 * s); g.lineTo(x + 50 * s, y + 50 * s); g.lineTo(x - 50 * s, y + 50 * s); g.closePath(); }, 0);
    shape(g, null, () => { g.moveTo(x - 24 * s, y + 10 * s); g.lineTo(x + 24 * s, y + 16 * s); g.moveTo(x - 18 * s, y + 20 * s); g.lineTo(x + 14 * s, y + 25 * s); }, 3 * s, dip === '#fff0d8' ? '#5a2c16' : '#fff0d8');
    g.restore();
    shape(g, null, body);
  }
  shape(g, '#3f9a3a', () => { for (let i = 0; i < 5; i++) { const a = -Math.PI + (i / 4) * Math.PI; g.moveTo(x, y - 24 * s); g.quadraticCurveTo(x + Math.cos(a - 0.3) * 18 * s, y - 24 * s + Math.sin(a - 0.3) * 12 * s, x + Math.cos(a) * 26 * s, y - 24 * s + Math.sin(a) * 15 * s); g.quadraticCurveTo(x + Math.cos(a + 0.3) * 18 * s, y - 24 * s + Math.sin(a + 0.3) * 12 * s, x, y - 24 * s); } }, 2);
};
export const ICONS = {
  limonade(g, tint = '#ffe14d') {
    shape(g, '#eafaff', () => { g.moveTo(-24, -34); g.lineTo(24, -34); g.lineTo(17, 44); g.lineTo(-17, 44); g.closePath(); });
    shape(g, tint, () => { g.moveTo(-22, -22); g.lineTo(22, -22); g.lineTo(16, 41); g.lineTo(-16, 41); g.closePath(); }, 0);
    for (const [x, y, a] of [[-9, -14, 0.3], [8, -10, -0.4], [0, 4, 0.7]]) { g.save(); g.translate(x, y); g.rotate(a); shape(g, 'rgba(255,255,255,0.75)', () => g.rect(-7, -7, 14, 14), 1.5, 'rgba(255,255,255,0.95)'); g.restore(); }
    for (let i = 0; i < 7; i++) disc(g, -11 + ((i * 7) % 23), 36 - i * 5, 1.6, 'rgba(255,255,255,0.9)');
    shape(g, 'rgba(255,255,255,0.55)', () => g.rect(-17, -24, 5, 52), 0);
    shape(g, null, () => { g.moveTo(4, -20); g.lineTo(18, -50); }, 7, '#ffffff');
    g.setLineDash([6, 7]); shape(g, null, () => { g.moveTo(4, -20); g.lineTo(18, -50); }, 7, '#e2475f'); g.setLineDash([]);
    lemon(g, -24, -34, 15, tint === '#ffe14d' ? '#ffc61a' : tint, tint);
  },
  bretzel(g) {
    const knot = () => { g.moveTo(20, 28); g.bezierCurveTo(12, 6, 2, -2, -10, -16); g.bezierCurveTo(-26, -40, -48, -26, -42, 0); g.bezierCurveTo(-37, 24, -18, 36, 0, 36); g.bezierCurveTo(18, 36, 37, 24, 42, 0); g.bezierCurveTo(48, -26, 26, -40, 10, -16); g.bezierCurveTo(-2, -2, -12, 6, -20, 28); };
    for (const [w, c] of [[21, INK], [15, '#a8621f'], [5, '#d08a3c']]) { g.save(); if (w === 5) g.translate(-1, -3); shape(g, null, knot, w, c); g.restore(); }
    for (const [x, y] of [[-42, -4], [-32, 20], [-12, 34], [12, 34], [32, 20], [42, -4], [-30, -28], [30, -28], [-2, -6], [-14, -20], [16, -22]]) { g.save(); g.translate(x, y); g.rotate(x); g.fillStyle = '#ffffff'; g.fillRect(-2.6, -2.6, 5.2, 5.2); g.restore(); }
  },
  fraises(g, tint = '#4a2410') { berry(g, 0, 2, 1.15, tint); },
  gaufre(g, tint = '#ffffff') {
    g.save(); g.rotate(-0.14);
    shape(g, '#dc9a3c', () => g.roundRect(-36, -36, 72, 72, 10));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) shape(g, '#b56f22', () => g.roundRect(-30 + i * 16, -30 + j * 16, 11, 11, 2), 0);
    shape(g, tint, () => { g.moveTo(-28, -18); g.quadraticCurveTo(-10, -34, 6, -18); g.quadraticCurveTo(26, -26, 26, -4); g.quadraticCurveTo(16, 10, 2, 0); g.quadraticCurveTo(-8, 14, -18, 2); g.quadraticCurveTo(-34, 0, -28, -18); }, 2.5);
    g.restore();
    berry(g, 6, -14, 0.38);
  },
  churros(g, tint = '#4a2410') {
    for (const [x, a] of [[-16, -0.28], [0, 0], [16, 0.28]]) { g.save(); g.translate(x, -8); g.rotate(a); shape(g, '#d08a3c', () => g.roundRect(-7, -38, 14, 62, 7), 3); for (let i = -2; i < 3; i++) shape(g, null, () => { g.moveTo(-5, i * 10 - 4); g.lineTo(5, i * 10 - 10); }, 2, '#a8621f'); shape(g, tint, () => g.roundRect(-7, -38, 14, 18, 7), 2); g.restore(); }
    shape(g, '#e2475f', () => { g.moveTo(-26, 2); g.lineTo(26, 2); g.lineTo(14, 46); g.lineTo(-14, 46); g.closePath(); });
    for (const x of [-12, 4]) shape(g, '#fff7ef', () => { g.moveTo(x, 4); g.lineTo(x + 8, 4); g.lineTo(x * 0.6 + 6, 44); g.lineTo(x * 0.6, 44); g.closePath(); }, 0);
  },
  glace(g, tint = '#ff8fb0') {
    shape(g, '#d8a25a', () => { g.moveTo(-20, 2); g.lineTo(20, 2); g.lineTo(0, 48); g.closePath(); });
    for (let i = -2; i < 3; i++) shape(g, null, () => { g.moveTo(i * 8, 4); g.lineTo(i * 3 + 6, 28); g.moveTo(i * 8, 4); g.lineTo(i * 3 - 6, 28); }, 1.6, '#a8723a');
    disc(g, 0, -28, 17, '#fff0c0', 3.5);
    disc(g, 0, -6, 22, tint, 3.5);
    disc(g, -7, -12, 5, 'rgba(255,255,255,0.6)');
    disc(g, 4, -47, 6, '#d81f3c', 2.5);
  },
  crepes(g, tint = '#4a2410') {
    shape(g, '#e8b45a', () => { g.moveTo(-42, -26); g.quadraticCurveTo(0, -46, 42, -26); g.lineTo(4, 44); g.quadraticCurveTo(0, 48, -4, 44); g.closePath(); });
    for (const [x, y] of [[-20, -22], [12, -26], [18, -6], [-4, 12]]) disc(g, x, y, 4, '#c98a36');
    shape(g, null, () => { g.moveTo(-26, -18); g.lineTo(24, -12); g.lineTo(-14, 2); g.lineTo(12, 10); g.lineTo(-2, 24); }, 7, tint);
  },
  barbe(g, tint = '#ffb0d8') {
    shape(g, null, () => { g.moveTo(0, 8); g.lineTo(0, 50); }, 6, '#f2e2c0');
    for (const [r, c] of [[17, INK], [14, tint]]) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; disc(g, Math.cos(a) * 20, -12 + Math.sin(a) * 20, r, c); }
    disc(g, 0, -12, 27, tint);
    for (const r of [8, 17, 26]) shape(g, null, () => g.arc(-2, -12, r, 2.4, 5.2), 2.5, 'rgba(255,255,255,0.75)');
  },
  pommes(g, tint = '#d81f3c') {
    shape(g, null, () => { g.moveTo(0, -20); g.lineTo(6, -52); }, 6, '#e8d0a0');
    shape(g, tint, () => { g.moveTo(0, -22); g.bezierCurveTo(-46, -42, -48, 40, -8, 40); g.quadraticCurveTo(0, 36, 8, 40); g.bezierCurveTo(48, 40, 46, -42, 0, -22); });
    shape(g, 'rgba(255,255,255,0.6)', () => g.ellipse(-18, -8, 5, 13, 0.4, 0, 7), 0);
    shape(g, '#a81830', () => { g.moveTo(-26, 32); g.quadraticCurveTo(0, 52, 26, 32); g.quadraticCurveTo(0, 42, -26, 32); }, 0);
  },
  popcorn(g, tint = '#fff2c0') {
    for (const [x, y] of [[-20, -18], [-6, -28], [10, -28], [22, -16], [0, -14], [-14, -36], [14, -40], [0, -44]]) { shape(g, tint, () => { for (let i = 0; i < 4; i++) { const a = i * 1.57 + x; g.moveTo(x + Math.cos(a) * 5 + 7, y + Math.sin(a) * 5); g.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 7, 0, 7); } }, 2); disc(g, x, y, 6, tint); disc(g, x + 2, y + 1, 2.5, '#e8b53a'); }
    shape(g, '#ffffff', () => { g.moveTo(-28, -10); g.lineTo(28, -10); g.lineTo(20, 46); g.lineTo(-20, 46); g.closePath(); });
    for (const x of [-22, -4, 14]) shape(g, '#e2475f', () => { g.moveTo(x, -10); g.lineTo(x + 9, -10); g.lineTo(x * 0.72 + 7, 46); g.lineTo(x * 0.72, 46); g.closePath(); }, 0);
    shape(g, null, () => { g.moveTo(-28, -10); g.lineTo(28, -10); g.lineTo(20, 46); g.lineTo(-20, 46); g.closePath(); });
  },
};

// Les couleurs des dessins : les premières réponses du comptoir, quand elles en ont une.
const TINTS = { limonade: ['#ffe14d', '#ff6a8a', '#5fd8a8', '#ffb46a'], fraises: ['#3a1c10', '#8a5630', '#fff0d8', '#ff9ab8'], gaufre: ['#ffffff', '#4a2410', '#ffffff', '#ff8fb0'], churros: ['#fff7e8', '#4a2410', '#d8891c', '#4a2410'], glace: ['#ff8fb0', '#7a4a2a', '#a8d878', '#7a6ad0'], crepes: ['#fff6b8', '#4a2410', '#d8891c', '#d81f3c'], barbe: ['#ffb0d8', '#a8dcff', '#fffafa', '#c9b0ff'], pommes: ['#d81f3c', '#d8891c', '#4a2410', '#3f7fd8'], popcorn: ['#fff2c0', '#ffe9a0', '#d8912c', '#ff9ac0'], bretzel: [1, 1, 1, 1] };
const tintOf = (color, k) => `#${new THREE.Color(color).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#000000'), Math.abs(k)).getHexString()}`;
const icon = (g, kind, x, y, s, i, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); ICONS[kind](g, TINTS[kind][i % 4]); g.restore(); };

// Le fond du stand : des rayons de soleil, et les gourmandises en grand de chaque côté du vendeur.
const mural = (kind, color) => canvasTexture(1024, 400, (g, w, h) => {
  g.fillStyle = tintOf(color, 0.3);
  g.fillRect(0, 0, w, h);
  g.fillStyle = tintOf(color, 0.48);
  for (let i = 0; i < 18; i += 2) { g.beginPath(); g.moveTo(w / 2, h * 0.9); g.arc(w / 2, h * 0.9, 900, (i / 18) * Math.PI * 2, ((i + 1) / 18) * Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 46; i++) { g.beginPath(); g.arc((i * 197) % w, (i * 89) % h, 4 + (i % 3) * 3, 0, 7); g.fill(); }
  for (const [x, y, s, i] of [[130, 205, 3.1, 0], [330, 250, 2.1, 1], [700, 250, 2.1, 2], [895, 205, 3.1, 3]]) { const halo = g.createRadialGradient(x, y, 0, x, y, s * 62); halo.addColorStop(0, 'rgba(255,252,236,0.95)'); halo.addColorStop(0.6, 'rgba(255,252,236,0.6)'); halo.addColorStop(1, 'rgba(255,252,236,0)'); g.fillStyle = halo; g.fillRect(x - s * 62, y - s * 62, s * 124, s * 124); icon(g, kind, x, y, s, i, (x < 512 ? -1 : 1) * 0.12); }
  for (const [x, i] of [[430, 2], [595, 0]]) icon(g, kind, x, 105, 1.1, i);
  g.strokeStyle = color;
  g.lineWidth = 18;
  g.strokeRect(9, 9, w - 18, h - 18);
});
// La façade du comptoir : une rangée de médaillons entre deux festons.
const facade = (kind, color) => canvasTexture(1024, 288, (g, w, h) => {
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, tintOf(color, 0.1));
  wash.addColorStop(1, tintOf(color, -0.28));
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.1)';
  for (let i = 0; i < 16; i += 2) g.fillRect((i * w) / 16, 0, w / 16, h);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff7ef' : tintOf(color, 0.45); g.beginPath(); g.arc((i + 0.5) * (w / 16), 0, w / 32, 0, Math.PI); g.fill(); }
  for (let i = 0; i < 5; i++) {
    const x = w * (0.1 + i * 0.2), y = 168, r = i % 2 ? 76 : 92;
    g.fillStyle = '#ffd86a';
    g.beginPath(); g.arc(x, y, r + 7, 0, 7); g.fill();
    g.fillStyle = '#fffaf0';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    icon(g, kind, x, y, r / 62, i);
  }
});
// L'ardoise du jour : les quatre premières réponses du comptoir, dessinées.
const slate = (kind, color) => canvasTexture(512, 768, (g, w, h) => {
  g.fillStyle = '#1d3038';
  g.fillRect(0, 0, w, h);
  g.fillStyle = color;
  g.fillRect(0, 0, w, 132);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.font = '800 78px "Baloo 2", "Figtree", sans-serif';
  g.fillText('À la carte', w / 2, 72, w - 40);
  const first = CARTES[kind]?.etapes?.[0]?.choix ?? [];
  g.textAlign = 'left';
  first.slice(0, 4).forEach(([name], i) => {
    const y = 212 + i * 152;
    if (i) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(36, y - 76, w - 72, 3); }
    icon(g, kind, 90, y, 1.25, i);
    g.fillStyle = '#fff6e0';
    g.font = '700 54px "Baloo 2", "Figtree", sans-serif';
    const words = name.split(' '), cut = name.length > 13 ? Math.ceil(words.length / 2) : words.length;
    [words.slice(0, cut).join(' '), words.slice(cut).join(' ')].filter(Boolean).forEach((line, k, all) => g.fillText(line, 176, y + (k - (all.length - 1) / 2) * 54, w - 196));
  });
});
const pictures = new Map();
const picture = (what, draw, kind, color) => {
  const key = `${what}${kind}${color}`;
  if (!pictures.has(key)) pictures.set(key, mat('#ffffff', { map: draw(kind, color), realColor: '#f4f0ea', rough: 0.85 }));
  return pictures.get(key);
};

// ---------- Ce que l'on vend, posé sur le comptoir ----------
const TREATS = {
  limonade: ['#ffe14d', '#ff6a8a', '#5fd8a8', '#ffb46a'].map((color, i) => ({ color, forme: ['verre', 'bocal', 'verre', 'bouteille'][i], ice: 3, size: 1.6 })),
  bretzel: ['noeud', 'coeur', 'noeud', 'torsade'].map((form, i) => ({ form, size: 1.5, toppings: [{ color: ['#ffffff', '#4a2410', '#ffc23a', '#ffffff'][i], style: i === 1 || i === 2 ? 'filet' : 'poudre' }] })),
  fraises: [['#3a1c10', 'barquette'], ['#fff0d8', 'cornet'], ['#8a5630', 'bouquet'], ['#ff9ab8', 'barquette']].map(([chocolat, forme], i) => ({ chocolat, forme, size: 5, toppings: i === 2 ? [{ color: 'multi', style: 'poudre' }] : [] })),
  gaufre: ['carree', 'coeur', 'ronde', 'etoile'].map((form, i) => ({ form, size: 1.5, toppings: [[], [{ color: '#4a2410', style: 'filet' }], [{ color: '#d81f3c', style: 'morceaux' }], [{ color: '#ffffff', style: 'nuage' }]][i] })),
  churros: ['droit', 'coeur', 'boucle', 'spirale'].map((forme, i) => ({ forme, size: 6, toppings: i % 2 ? [{ color: '#4a2410', style: 'filet' }] : [] })),
  glace: [['cornet', ['#ffe9a8', '#ff8fb0']], ['coupe', ['#7a4a2a', '#ffe9a8', '#a8d878']], ['pot', ['#a8d878', '#7a4a2a']], ['geant', ['#ff8fb0', '#ffe9a8']]].map(([forme, scoops], i) => ({ forme, scoops, toppings: i % 2 ? [{ color: 'multi', style: 'poudre' }] : [] })),
  crepes: ['cornet', 'rouleau', 'cornet', 'carre'].map((forme, i) => ({ forme, size: 1.5, toppings: [{ color: ['#4a2410', '#d8891c', '#d81f3c', '#fff6b8'][i], style: 'filet' }] })),
  barbe: [['#ffb0d8', 'nuage'], ['#a8dcff', 'coeur'], ['#fffafa', 'ourson'], ['multi', 'fleur']].map(([color, forme]) => ({ color, forme, size: 1.5 })),
  pommes: ['#d81f3c', '#d8891c', '#4a2410', '#3f7fd8'].map((color, i) => ({ color, size: 1.5, toppings: i % 2 ? [{ color: '#fffdf6', style: 'poudre' }] : [] })),
  popcorn: [['sucre', 'boite'], ['caramel', 'cornet'], ['multi', 'seau'], ['sale', 'sac']].map(([gout, forme]) => ({ gout, forme, size: 1.2, toppings: [] })),
};
const around = new THREE.Box3();
// Pose une gourmandise, son pied exactement sur le plateau.
function stand(g, kind, o, x, y, z, k = 1, ry = 0, rot = 0) {
  const spot = group(g, x, y, z, ry), up = group(spot), food = group(up);
  makeTreat(kind, o, up, food);
  spot.scale.setScalar(k);
  spot.rotation.z = rot;
  spot.updateWorldMatrix(true, true);
  const base = new THREE.Vector3();
  spot.getWorldPosition(base);
  around.setFromObject(spot);
  spot.position.y += base.y - around.min.y;
  return spot;
}

// ---------- La machine de chaque métier, à gauche du comptoir ----------
const MACHINES = {
  limonade(g, x, y, z) {
    // La fontaine de verre : la limonade, ses tranches, son robinet ; et la cagette de citrons.
    put(g, cyl(0.25, 0.28, 0.12, 24), steel(), [x, y + 0.06, z]);
    put(g, cyl(0.215, 0.215, 0.5, 24), paint('#ffe14d', { rough: 0.1 }), [x, y + 0.38, z]);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 - 0.9; slice(g, [x + Math.sin(a) * 0.222, y + 0.2 + ((i * 0.37) % 1) * 0.36, z + Math.cos(a) * 0.222], 0.065, '#ffc61a', '#fff0a0', [0, a, 0]); }
    put(g, new THREE.CylinderGeometry(0.245, 0.245, 0.6, 26, 1, true), clear(), [x, y + 0.42, z]);
    put(g, cyl(0.26, 0.26, 0.05, 24), steel(), [x, y + 0.74, z]);
    put(g, ball(0.06, 12, 8), paint('#ffc61a', { rough: 0.5 }), [x, y + 0.8, z], null, [1.25, 1, 1]);
    put(g, cyl(0.022, 0.022, 0.14, 8).rotateX(Math.PI / 2), gold(), [x, y + 0.17, z + 0.3]);
    put(g, box(0.03, 0.09, 0.03, 0.008), paint('#e2475f', { rough: 0.3 }), [x, y + 0.23, z + 0.34]);
    put(g, cyl(0.018, 0.018, 0.07, 8), gold(), [x, y + 0.13, z + 0.36]);
    for (const e of [-1, 1]) { put(g, box(0.5, 0.05, 0.02, 0.006), wood(), [x + 0.62, y + 0.05, z + e * 0.15]); put(g, box(0.5, 0.05, 0.02, 0.006), wood(), [x + 0.62, y + 0.12, z + e * 0.15]); put(g, box(0.02, 0.14, 0.3, 0.006), wood(), [x + 0.62 + e * 0.24, y + 0.08, z]); }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, q = Math.sqrt(i / 13) * 0.13; put(g, ball(0.062, 12, 9), paint(i % 4 === 3 ? '#7ac03a' : '#ffcf24', { rough: 0.45 }), [x + 0.62 + Math.cos(a) * q * 1.4, y + 0.19 - q * 0.5 + (i % 2) * 0.02, z + Math.sin(a) * q], [0, a, 0.3], [1.3, 1, 1]); }
    slice(g, [x + 0.62, y + 0.1, z + 0.18], 0.06);
  },
  bretzel(g, x, y, z) {
    // L'arbre à bretzels, et le panier de bâtons salés avec son pot de moutarde.
    put(g, cyl(0.16, 0.19, 0.06, 20), dark(), [x, y + 0.03, z]);
    put(g, cyl(0.025, 0.03, 1.05, 10), wood(), [x, y + 0.56, z]);
    put(g, ball(0.05, 12, 8), gold(), [x, y + 1.1, z]);
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
      put(g, cyl(0.012, 0.012, 0.28, 6).rotateZ(Math.PI / 2), wood(), [x + s * 0.15, y + 0.38 + k * 0.29, z]);
      stand(g, 'bretzel', { form: 'noeud', size: 1.15, toppings: [{ color: '#ffffff', style: 'poudre' }] }, x + s * 0.19, y + 0.17 + k * 0.29, z + 0.05, 1, s * 0.25);
    }
    put(g, cyl(0.15, 0.11, 0.18, 16), paint('#c9985a', { rough: 1 }), [x + 0.62, y + 0.09, z]);
    for (const h of [0.03, 0.09, 0.15]) put(g, ring(0.12 + h * 0.2, 0.012, 20), paint('#a8743a', { rough: 1 }), [x + 0.62, y + h, z]);
    for (let i = 0; i < 7; i++) { const a = i * 2.4; stand(g, 'bretzel', { form: 'baton', size: 1.1, toppings: [{ color: '#ffffff', style: 'poudre' }] }, x + 0.62 + Math.cos(a) * 0.07, y + 0.05, z + Math.sin(a) * 0.07, 1, a, Math.cos(a) * -0.22); }
  },
  fraises(g, x, y, z) {
    // La fontaine de chocolat à trois étages, et un grand saladier de fraises fraîches.
    put(g, cyl(0.28, 0.31, 0.1, 26), steel(), [x, y + 0.05, z]);
    put(g, cyl(0.25, 0.25, 0.03, 26), choc(), [x, y + 0.11, z]);
    put(g, cyl(0.035, 0.05, 0.7, 12), steel(), [x, y + 0.45, z]);
    for (const [h, r] of [[0.28, 0.2], [0.48, 0.14], [0.66, 0.085]]) {
      put(g, cyl(r, r * 0.5, 0.05, 22), steel(), [x, y + h, z]);
      put(g, cyl(r * 0.96, r * 0.96, 0.02, 22), choc(), [x, y + h + 0.03, z]);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; put(g, cyl(0.011, 0.007, 0.17, 6), choc(), [x + Math.cos(a) * r, y + h - 0.06, z + Math.sin(a) * r]); }
    }
    put(g, ball(0.06, 14, 10), choc(), [x, y + 0.82, z], null, [1, 1.2, 1]);
    put(g, new THREE.SphereGeometry(0.2, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paint('#fffaf0', { rough: 0.2 }), [x + 0.62, y + 0.19, z]);
    put(g, ring(0.2, 0.014, 26), paint('#e2475f', { rough: 0.2 }), [x + 0.62, y + 0.19, z]);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 12) * 0.16, b = group(g, x + 0.62 + Math.cos(a) * q, y + 0.27 - q * 0.45, z + Math.sin(a) * q, a); b.scale.setScalar(2); b.rotation.z = Math.PI * 0.5 + (i % 3) * 0.5; strawberry(b); }
  },
  gaufre(g, x, y, z) {
    for (const [d, open] of [[0, 1], [0.56, 0]]) {
      put(g, cyl(0.24, 0.26, 0.12, 24), paint('#2b2b33', { metal: 0.5, rough: 0.4 }), [x + d, y + 0.06, z]);
      put(g, cyl(0.2, 0.2, 0.03, 24), paint('#dc9a3c', { rough: 0.7 }), [x + d, y + 0.13, z]);
      for (let i = -2; i <= 2; i++) { put(g, box(0.36 - Math.abs(i) * 0.06, 0.02, 0.016, 0.004), paint('#a8621f'), [x + d, y + 0.146, z + i * 0.07]); put(g, box(0.016, 0.02, 0.36 - Math.abs(i) * 0.06, 0.004), paint('#a8621f'), [x + d + i * 0.07, y + 0.146, z]); }
      const lid = group(g, x + d, y + 0.15, z - 0.23);
      lid.rotation.x = open ? -1.3 : -0.35;
      put(lid, cyl(0.24, 0.24, 0.06, 24), paint('#2b2b33', { metal: 0.5, rough: 0.4 }), [0, 0.03, 0.23]);
      put(lid, box(0.06, 0.05, 0.2, 0.02), wood(), [0, 0.05, 0.52]);
    }
  },
  churros(g, x, y, z) {
    put(g, box(0.62, 0.26, 0.44, 0.04), steel(), [x + 0.1, y + 0.13, z]);
    put(g, box(0.54, 0.02, 0.36, 0.01), paint('#e8a42c', { rough: 0.08 }), [x + 0.1, y + 0.262, z]);
    for (let i = 0; i < 6; i++) put(g, cyl(0.02, 0.02, 0.3, 8).rotateX(Math.PI / 2), paint(i % 2 ? '#d08a3c' : '#c9772e', { rough: 0.7 }), [x - 0.1 + i * 0.08, y + 0.275, z], [0, (i % 3 - 1) * 0.12, 0]);
    for (const s of [-1, 1]) put(g, new THREE.TorusGeometry(0.07, 0.014, 6, 14, Math.PI), dark(), [x + 0.1 + s * 0.3, y + 0.24, z], [0, Math.PI / 2, 0]);
    put(g, cyl(0.13, 0.11, 0.2, 18), paint('#e2475f', { rough: 0.2 }), [x + 0.66, y + 0.1, z]);
    put(g, cyl(0.115, 0.115, 0.02, 18), choc(), [x + 0.66, y + 0.2, z]);
    put(g, cyl(0.016, 0.016, 0.3, 8), paint('#c9772e'), [x + 0.69, y + 0.28, z], [0, 0, -0.45]);
  },
  glace(g, x, y, z) {
    put(g, box(1.05, 0.16, 0.5, 0.04), steel(), [x + 0.3, y + 0.08, z]);
    ['#ffe9a8', '#ff8fb0', '#a8d878', '#7a4a2a'].forEach((c, i) => { const bx = x - 0.07 + i * 0.25; put(g, box(0.21, 0.05, 0.42, 0.02), cream(), [bx, y + 0.17, z]); for (const [dx, dz, r] of [[-0.04, 0.09, 0.075], [0.04, 0.02, 0.08], [-0.02, -0.09, 0.075]]) put(g, ball(r, 12, 9), paint(c, { rough: 0.7 }), [bx + dx, y + 0.21, z + dz], null, [1, 0.75, 1]); });
    for (let i = 0; i < 6; i++) put(g, cyl(0.06, 0.006, 0.17, 12), paint('#d8a25a', { rough: 0.9 }), [x - 0.34, y + 0.1 + i * 0.05, z]);
  },
  crepes(g, x, y, z) {
    for (const d of [0, 0.62]) {
      put(g, cyl(0.28, 0.3, 0.1, 28), paint('#26262e', { metal: 0.5, rough: 0.4 }), [x + d, y + 0.05, z]);
      put(g, cyl(0.245, 0.245, 0.018, 28), paint(d ? '#f3d28c' : '#e8b45a', { rough: 0.7 }), [x + d, y + 0.108, z]);
      for (let i = 0; i < 7; i++) put(g, cyl(0.02 + (i % 3) * 0.01, 0.02 + (i % 3) * 0.01, 0.004, 10), paint('#c98a36'), [x + d + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i * 2), y + 0.119, z + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i * 2)]);
    }
    beam(g, [x + 0.62, y + 0.14, z], [x + 0.78, y + 0.5, z + 0.05], 0.012, wood(), 6);
    beam(g, [x + 0.52, y + 0.13, z], [x + 0.72, y + 0.13, z], 0.012, wood(), 6);
    for (let i = 0; i < 9; i++) put(g, cyl(0.15, 0.15, 0.018, 22), paint(i % 2 ? '#e8b45a' : '#d09a3c', { rough: 0.8 }), [x + 0.31, y + 0.012 + i * 0.02, z - 0.28]);
  },
  barbe(g, x, y, z) {
    // La machine : sa cuve d'acier, le sucre filé qui tourne, et sa tête dorée.
    put(g, box(0.5, 0.2, 0.44, 0.05), paint('#ff7ab8', { rough: 0.3 }), [x + 0.05, y + 0.1, z]);
    for (const c of [-0.12, 0, 0.12]) put(g, ball(0.022, 8, 6), glow(c ? '#ffd23f' : '#8fe0ff', 1, 2.4), [x + 0.05 + c, y + 0.11, z + 0.225]);
    put(g, new THREE.CylinderGeometry(0.34, 0.24, 0.2, 28, 1, true), paint('#d8dde6', { metal: 0.85, rough: 0.2, side: THREE.DoubleSide }), [x + 0.05, y + 0.3, z]);
    put(g, ring(0.34, 0.015, 30), steel(), [x + 0.05, y + 0.4, z]);
    put(g, cyl(0.06, 0.07, 0.14, 16), gold(), [x + 0.05, y + 0.32, z]);
    for (let i = 0; i < 20; i++) { const a = i * 2.4; put(g, ball(0.055 + (i % 3) * 0.012, 9, 7), paint(i % 3 ? '#ffc4e2' : '#ffe4f2', { rough: 1 }), [x + 0.05 + Math.cos(a) * 0.23, y + 0.33 + (i % 4) * 0.03, z + Math.sin(a) * 0.23]); }
    for (const [i, c] of ['#ffb0d8', '#a8dcff', '#fff0a0'].entries()) { put(g, cyl(0.05, 0.05, 0.2, 14), clear(), [x + 0.52 + i * 0.13, y + 0.1, z]); put(g, cyl(0.043, 0.043, 0.14, 14), paint(c, { rough: 1 }), [x + 0.52 + i * 0.13, y + 0.08, z]); }
  },
  pommes(g, x, y, z) {
    put(g, box(0.95, 0.04, 0.52, 0.02), steel(), [x + 0.28, y + 0.02, z]);
    for (let i = 0; i < 8; i++) stand(g, 'pommes', { color: ['#d81f3c', '#d81f3c', '#d8891c', '#4a2410'][i % 4], size: 1, toppings: i % 3 === 2 ? [{ color: 'multi', style: 'poudre' }] : [] }, x - 0.06 + (i % 4) * 0.225, y + 0.04, z - 0.12 + Math.floor(i / 4) * 0.24, 1);
  },
  popcorn(g, x, y, z) {
    // La vitrine rouge et or, sa marmite et sa montagne de grains.
    put(g, box(0.72, 0.14, 0.52, 0.03), paint('#d8283c', { rough: 0.35 }), [x + 0.12, y + 0.07, z]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, box(0.035, 0.78, 0.035, 0.008), gold(), [x + 0.12 + sx * 0.33, y + 0.52, z + sz * 0.23]);
    put(g, box(0.66, 0.74, 0.46, 0.005), clear(), [x + 0.12, y + 0.51, z]);
    put(g, box(0.78, 0.12, 0.58, 0.04), paint('#d8283c', { rough: 0.35 }), [x + 0.12, y + 0.94, z]);
    put(g, box(0.6, 0.05, 0.42, 0.03), gold(), [x + 0.12, y + 1.02, z]);
    for (let i = 0; i < 90; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 90); put(g, ball(0.04 + (i % 3) * 0.006, 6, 5), paint(i % 5 ? '#fff6d8' : '#ffe08a', { rough: 0.9 }), [x + 0.12 + Math.cos(a) * q * 0.28, y + 0.17 + (1 - q * q) * 0.2 + (i % 3) * 0.015, z + Math.sin(a) * q * 0.18]); }
    put(g, cyl(0.1, 0.08, 0.13, 18), steel(), [x + 0.12, y + 0.66, z]);
    beam(g, [x + 0.12, y + 0.72, z], [x + 0.12, y + 0.88, z], 0.012, steel(), 6);
    for (let i = 0; i < 9; i++) put(g, ball(0.04, 6, 5), paint('#fff6d8', { rough: 0.9 }), [x + 0.12 + Math.cos(i * 2.4) * 0.07, y + 0.74 + (i % 2) * 0.02, z + Math.sin(i * 2.4) * 0.07]);
  },
};

// « w » : la largeur ; « y », « z » : le dessus du comptoir et son milieu ; « front » : sa façade ; « wall » : le fond ;
// « crown » : où trône l'emblème géant ; « side » : de quel côté poser l'ardoise.
export function dressCounter(g, kind, color, { w, y, z, front, wall, crown, side = 1, slateAt = 0.55, closed = false }) {
  put(g, new THREE.PlaneGeometry(w - 0.24, 1.42), picture('fond', mural, kind, color), [0, 1.84, wall]);
  for (const s of [-1, 1]) put(g, box(w - 0.16, 0.06, 0.05, 0.02), gold(), [0, 1.84 + s * 0.73, wall + 0.01]);
  // Le marché ferme ses étals : le mur monte jusqu'à la toile, et deux joues rayées tiennent le fond.
  if (closed) {
    const light = paint(tintOf(color, 0.72), { rough: 0.9 }), deep = paint(tintOf(color, 0.12), { rough: 0.9 });
    put(g, box(w, 0.66, 0.14, 0.02), light, [0, 2.72, wall - 0.1]);
    for (let i = 0; i < 9; i++) put(g, box(w / 18, 0.5, 0.02, 0.005), deep, [-w / 2 + (i + 0.5) * (w / 9), 2.8, wall - 0.02]);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) put(g, box(0.05, 2.9, 0.27, 0.01), i % 2 ? light : deep, [s * (w / 2 - 0.05), 1.45, wall + 0.1 + i * 0.262]);
    for (const x of [-w / 4, w / 4]) { put(g, cyl(0.008, 0.008, 0.3, 5), dark(), [x, 2.78, 0.1]); put(g, cone(0.16, 0.12, 16), paint(color, { rough: 0.3 }), [x, 2.62, 0.1]); put(g, ball(0.075, 12, 8), glow('#ffe2a0', 1, 2.8), [x, 2.56, 0.1]); }
  }
  put(g, new THREE.PlaneGeometry(w - 0.06, y - 0.14), picture('facade', facade, kind, color), [0, (y - 0.14) / 2 + 0.04, front + 0.012]);
  MACHINES[kind](g, -w / 2 + 0.5, y, z);
  const from = -w / 2 + 1.52, step = (w / 2 - 0.3 - from) / 3;
  TREATS[kind].forEach((o, i) => stand(g, kind, o, from + step * i, y, z + (i % 2 ? -0.1 : 0.12), kind === 'bretzel' || kind === 'gaufre' || kind === 'crepes' ? 1.05 : 1, (i - 1.5) * -0.12));
  // L'enseigne géante, sur son mât.
  if (crown) {
    beam(g, [0, crown[1] - 0.9, crown[2] - 0.2], [0, crown[1] + 0.1, crown[2] - 0.2], 0.06, dark(), 8);
    const big = { limonade: { color: '#ffe14d', forme: 'verre', ice: 4 }, fraises: null, churros: { forme: 'droit', size: 5, toppings: [{ color: '#4a2410', style: 'filet' }] }, glace: { forme: 'cornet', scoops: ['#ff8fb0', '#ffe9a8'] } }[kind];
    if (kind === 'fraises') { const b = group(g, 0, crown[1] + 0.62, crown[2]); b.scale.setScalar(13); strawberry(b, '#4a2410', '#fff0d8'); } else stand(g, kind, { ...TREATS[kind][0], ...big, size: kind === 'churros' ? 5 : 1 }, 0, crown[1], crown[2], kind === 'popcorn' ? 3.6 : kind === 'churros' || kind === 'glace' ? 3.4 : 4);
  }
  // L'ardoise, posée devant, un peu de biais.
  const easel = group(g, side * (w / 2 + slateAt), 0, front + 0.35, -side * 0.35);
  easel.rotation.order = 'YXZ';
  easel.rotation.x = -0.13;
  put(easel, box(0.86, 1.34, 0.05, 0.03), wood(), [0, 0.74, 0]);
  put(easel, new THREE.PlaneGeometry(0.76, 1.14), picture('ardoise', slate, kind, color), [0, 0.78, 0.028]);
  for (const s of [-1, 1]) { put(easel, box(0.05, 0.2, 0.05, 0.01), wood(), [s * 0.36, 0.08, 0]); beam(easel, [s * 0.34, 1.3, -0.02], [s * 0.34, 0.02, -0.42], 0.022, wood(), 6); }
  return [easel.position.x, easel.position.z];
}
