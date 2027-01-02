// 36. La maison : meubles, murs, toit, jardin et trophées au choix, et trois épreuves de la vie chez soi.
import { THREE, applyStyle, mat, canvasTexture } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, cone, ball, ring, put, group, board, lamps } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { M, MAISON, attraction, survol, partie, mount, cue, clamp, wipe, dedans, reprendre, question, ORDRE } from './lieu.js';
import { STYLES, PLACES, NOMS, TONS, meuble } from './meubles.js';

const H = MAISON, AT = [0, 4.6], KINDS = Object.keys(PLACES);
const MURS = [['Blanc crème', ['#f7efe0', 'uni']], ['Rayures vert d’eau', ['#cfe8dc', 'rayures', '#8fc4b0']], ['Pois roses', ['#fff0f5', 'pois', '#ff9ac0']], ['Ciel étoilé', ['#27306e', 'etoiles', '#ffe08a']], ['Briques', ['#b8674a', 'briques', '#e0b9a0']], ['Fleurs des champs', ['#fff7d8', 'fleurs', '#ff8a5a']], ['Carreaux bleus', ['#e4f0fb', 'carreaux', '#5f9fe0']], ['Bois clair', ['#dcb583', 'lames', '#b98a54']]];
const SOLS = [['Parquet', ['#c08a54', 'lames', '#9a6a3c']], ['Damier', ['#fff7ef', 'damier', '#33294a']], ['Moquette rose', ['#f29ac0', 'uni']], ['Tomettes', ['#c8643c', 'carreaux', '#8f4226']], ['Herbe douce', ['#78b84c', 'fleurs', '#ffffff']], ['Piste étoilée', ['#1e1b46', 'etoiles', '#ff8ad0']]];
const FACADES = [['Blanche', '#fbf5ea'], ['Jaune soleil', '#ffd25a'], ['Rose bonbon', '#ff9ac4'], ['Bleu lavande', '#9db4f0'], ['Vert menthe', '#9fdcb8'], ['Brique', '#c0654a'], ['Violette', '#a07ad8'], ['Nuit d’encre', '#3a4070']];
const TOITS = [['Deux pentes', 'pentes'], ['Chapeau de champignon', 'champignon'], ['Flèches de château', 'fleches'], ['Terrasse fleurie', 'terrasse'], ['Coupole de verre', 'coupole'], ['Pagode', 'pagode']];
const JARDINS = [['Rosiers', 'roses'], ['Potager', 'potager'], ['Jardin zen', 'zen'], ['Piscine', 'piscine'], ['Tournesols', 'tournesols'], ['Nains de jardin', 'nains'], ['Terrain de jeux', 'jeux']];
const LUMIERES = [['Plein jour', { ciel: { dusk: 0, night: 0 } }], ['Coucher de soleil', { ciel: { dusk: 0.9, night: 0 } }], ['Nuit tranquille', { ciel: { dusk: 1, night: 1 } }], ['Chandelles', { ciel: { dusk: 1, night: 1 }, plus: 'chandelles' }], ['Boule à facettes', { ciel: { dusk: 1, night: 0.9 }, plus: 'disco' }], ['Guirlandes', { ciel: { dusk: 1, night: 0.6 }, plus: 'guirlandes' }]];
const EXPOS = [['Étagère à coupes', 'etagere'], ['Vitrine de verre', 'vitrine'], ['Grand podium', 'podium'], ['Mur de médailles', 'medailles'], ['Coupe géante', 'geante']];

// Un papier peint, un parquet, une moquette : un motif répété.
const motifs = new Map();
function motif([fond, kind, ton], echelle) {
  const key = `${fond}${kind}${echelle}`;
  if (!motifs.has(key)) motifs.set(key, mat('#ffffff', { realColor: '#ffffff', rough: 0.9, map: canvasTexture(256, 256, (g, w) => {
    g.fillStyle = fond; g.fillRect(0, 0, w, w); g.fillStyle = ton ?? fond; g.strokeStyle = ton ?? fond;
    const etoile = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.628, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.fill(); };
    if (kind === 'rayures') for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 26, w);
    if (kind === 'pois') for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(32 + i * 64, 32 + k * 64 + (i % 2 ? 0 : 0), i % 2 === k % 2 ? 15 : 8, 0, 7); g.fill(); }
    if (kind === 'etoiles') for (let i = 0; i < 13; i++) etoile((i * 97) % 240 + 10, (i * 61) % 236 + 12, 6 + (i % 3) * 5);
    if (kind === 'briques') { g.fillRect(0, 0, w, w); g.fillStyle = fond; for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); }
    if (kind === 'fleurs') for (let i = 0; i < 9; i++) { const x = (i * 89) % 236 + 12, y = (i * 53) % 236 + 12; g.fillStyle = i % 2 ? ton : '#ffffff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.sin(k * 1.257) * 9, y + Math.cos(k * 1.257) * 9, 7, 0, 7); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    if (kind === 'carreaux') { g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 64, -5, 0.1, 270); g.strokeRect(-5, i * 64, 270, 0.1); } }
    if (kind === 'damier') for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) g.fillRect(i * 64, k * 64, 64, 64);
    if (kind === 'lames') for (let i = 0; i < 8; i++) { g.globalAlpha = 0.25 + (i % 3) * 0.12; g.fillRect(i * 32, 0, 31, w); g.globalAlpha = 1; g.fillRect(i * 32, 0, 2, w); g.fillRect(i * 32, (i * 77) % 256, 32, 2); }
  }, echelle) }));
  return motifs.get(key);
}

export function maison(ctx) {
  const set = {}, h = group(ctx.live, H.x, 0, H.z), coque = group(h), facade = group(h), piece = group(h), jardin = group(ctx.live), expo = group(h, 4.5, 0, 4.72, Math.PI), lumieres = group(h), at = new THREE.Vector3();
  const bois = paint('#8a5a34', { rough: 0.9 }), blanc = paint('#fff7ef', { rough: 0.6 }), or = paint('#ffc531', { rough: 0.25, metal: 0.7 }), vert = paint('#3f8a4a', { rough: 1 });
  let meubles = {}, pris = null, vitrine = false, garder = () => {}, cheminee = 0;
  // ---------- Murs et sol ----------
  const batir = () => {
    for (const g of [coque, facade]) for (const o of [...g.children]) wipe(o);
    const mur = motif(set.opt('murs'), [3, 1.4]), long = motif(set.opt('murs'), [5, 1.4]), ext = paint(set.opt('facade'), { rough: 0.9 }), sol = motif(set.opt('sol'), [6, 4]);
    put(coque, box(H.w + 0.5, 0.16, H.d + 0.5, 0.03), paint('#cfc6bb', { rough: 1 }), [0, 0.0, 0]); put(coque, new THREE.PlaneGeometry(H.w, H.d).rotateX(-Math.PI / 2), sol, [0, 0.095, 0]);
    put(coque, box(H.w + 0.3, H.h, 0.2, 0.02), ext, [0, H.h / 2, H.d / 2 + 0.1]); put(coque, new THREE.PlaneGeometry(H.w, H.h), long, [0, H.h / 2, H.d / 2 - 0.02], [0, Math.PI, 0]);
    for (const s of [-1, 1]) { put(coque, box(0.2, H.h, H.d + 0.2, 0.02), ext, [s * (H.w / 2 + 0.1), H.h / 2, 0]); put(coque, new THREE.PlaneGeometry(H.d, H.h), mur, [s * (H.w / 2 - 0.02), H.h / 2, 0], [0, -s * Math.PI / 2, 0]); }
    put(coque, box(H.w, 0.18, 0.05, 0.01), blanc, [0, 0.18, H.d / 2 - 0.05]); for (const s of [-1, 1]) put(coque, box(0.05, 0.18, H.d, 0.01), blanc, [s * (H.w / 2 - 0.05), 0.18, 0]);
    // Une grande fenêtre sur le mur du fond.
    put(coque, box(2.6, 1.5, 0.1, 0.03), blanc, [-5.6, 2.1, H.d / 2 - 0.06]); for (const s of [-1, 1]) put(coque, box(1.1, 1.24, 0.06, 0.02), glow('#bfe6ff', 0.55, 0.25), [-5.6 + s * 0.6, 2.1, H.d / 2 - 0.1]);
    // La façade : la porte, deux fenêtres fleuries. Elle s'efface quand on est à l'intérieur.
    for (const s of [-1, 1]) {
      put(facade, box(1.4, H.h, 0.22, 0.02), ext, [s * 7.45, H.h / 2, -H.d / 2]); put(facade, box(2.6, H.h, 0.22, 0.02), ext, [s * 2.45, H.h / 2, -H.d / 2]); put(facade, box(3.1, 1.05, 0.22, 0.02), ext, [s * 5.25, 0.52, -H.d / 2]); put(facade, box(3.1, 0.75, 0.22, 0.02), ext, [s * 5.25, H.h - 0.37, -H.d / 2]);
      put(facade, box(2.9, 0.12, 0.3, 0.03), blanc, [s * 5.25, 1.1, -H.d / 2 - 0.05]); put(facade, box(0.1, 1.8, 0.14, 0.02), blanc, [s * 5.25, 1.95, -H.d / 2]); put(facade, box(3, 0.1, 0.14, 0.02), blanc, [s * 5.25, 1.95, -H.d / 2]); put(facade, box(2.9, 1.7, 0.03, 0.01), glow('#ffe9b0', 0.35, 1.6), [s * 5.25, 1.95, -H.d / 2 + 0.04]);
      put(facade, box(2.8, 0.3, 0.36, 0.05), bois, [s * 5.25, 0.92, -H.d / 2 - 0.28]); for (let i = 0; i < 13; i++) { put(facade, ball(0.13, 8, 6), vert, [s * 5.25 - 1.25 + i * 0.208, 1.13, -H.d / 2 - 0.28]); put(facade, ball(0.1, 9, 6), paint(['#ff5d8f', '#ffd23f', '#ffffff'][i % 3]), [s * 5.25 - 1.25 + i * 0.208, 1.24 + (i % 2) * 0.05, -H.d / 2 - 0.32]); }
      put(facade, box(0.5, 1.7, 0.08, 0.02), paint('#4f8fc0'), [s * 5.25 - 1.78, 1.95, -H.d / 2 - 0.14]); put(facade, box(0.5, 1.7, 0.08, 0.02), paint('#4f8fc0'), [s * 5.25 + 1.78, 1.95, -H.d / 2 - 0.14]);
    }
    put(facade, box(2.5, H.h - 2.5, 0.22, 0.02), ext, [0, H.h - (H.h - 2.5) / 2, -H.d / 2]); put(facade, new THREE.TorusGeometry(1.2, 0.12, 9, 26, Math.PI), blanc, [0, 2.4, -H.d / 2 - 0.1], null, [1, 0.35, 1]); const porte = group(facade, -1.15, 0, -H.d / 2, -1.9); put(porte, box(2.3, 2.45, 0.1, 0.04), paint('#e2475f', { rough: 0.5 }), [1.15, 1.25, 0]); put(porte, ball(0.08), or, [2.05, 1.2, -0.1]); for (const y of [0.7, 1.8]) put(porte, box(1.6, 0.8, 0.05, 0.03), paint('#c0354a', { rough: 0.5 }), [1.15, y, -0.05]);
    for (const [y, w] of [[0.1, 3.4], [0.03, 4.2]]) put(coque, cyl(w / 2, w / 2, 0.14, 30), paint('#e0d8cc', { rough: 1 }), [0, y - 0.03, -H.d / 2 - 0.5]);
    couvrir(ext); applyStyle(coque); applyStyle(facade);
  };
  function couvrir(ext) {
    const kind = set.opt('toit'), y = H.h, rouge = paint('#c84a4a', { rough: 0.8 }), W = H.w / 2 + 0.7, D = H.d / 2 + 0.8;
    if (kind === 'pentes') { for (const s of [-1, 1]) { const g = group(facade, 0, y + 1.5, s * D / 2); g.rotation.x = s * 0.53; put(g, box(W * 2, 0.22, D * 1.2, 0.04), rouge); for (let i = 0; i < 6; i++) put(g, box(W * 2 + 0.04, 0.09, 0.14, 0.03), paint('#a83a3e', { rough: 0.9 }), [0, 0.14, -D * 0.5 + i * D * 0.2]); } for (const s of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(-H.d / 2, 0); t.lineTo(H.d / 2, 0); t.lineTo(0, 2.95); put(facade, new THREE.ExtrudeGeometry(t, { depth: 0.2, bevelEnabled: false }), ext, [s * (H.w / 2) - (s > 0 ? 0 : 0.0), y, 0], [0, Math.PI / 2, 0]); } put(facade, box(1, 2.4, 1, 0.05), paint('#b8674a', { rough: 1 }), [5, y + 2.6, 1.6]); put(facade, box(1.3, 0.2, 1.3, 0.05), blanc, [5, y + 3.85, 1.6]); }
    if (kind === 'champignon') { put(facade, new THREE.SphereGeometry(1, 40, 18, 0, 6.3, 0, 1.57), paint('#e2374a', { rough: 0.45 }), [0, y - 0.15, 0], null, [W + 1.4, 4.4, D + 1.5]); put(facade, cyl(1, 0.9, 0.3, 40), paint('#fff0dc'), [0, y - 0.2, 0], null, [W + 1.2, 1, D + 1.3]); for (let i = 0; i < 17; i++) { const a = i * 2.4, k = 0.25 + (i % 5) * 0.16, yy = Math.sqrt(1 - k * k); put(facade, ball(0.55 + (i % 3) * 0.2, 14, 9), paint('#ffffff'), [Math.sin(a) * k * (W + 1.4), y - 0.15 + yy * 4.35, Math.cos(a) * k * (D + 1.5)], [Math.cos(a) * k * 1.2, 0, -Math.sin(a) * k * 1.2], [1, 0.3, 1]); } }
    if (kind === 'fleches') { put(facade, box(W * 2, 0.3, D * 2, 0.05), blanc, [0, y + 0.1, 0]); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) put(facade, box(0.8, 0.7, 0.3, 0.03), ext, [-7.7 + i * 1.4, y + 0.55, s * (D - 0.15)]); for (const [x, z, r, hh] of [[-6.8, -4.4, 1.5, 3.4], [6.8, -4.4, 1.5, 3.4], [0, 1, 2.3, 4.6], [-6.8, 4.4, 1.3, 2.6], [6.8, 4.4, 1.3, 2.6]]) { put(facade, cyl(r, r, hh, 26), ext, [x, y + hh / 2, z]); put(facade, cone(r * 1.25, r * 2, 26), paint('#4a62c0', { rough: 0.6 }), [x, y + hh + r, z]); put(facade, ball(0.15), or, [x, y + hh + r * 2.05, z]); put(facade, box(0.5, 0.9, 0.1, 0.04), glow('#ffdf8a', 0.3, 2), [x, y + hh * 0.6, z - r]); } }
    if (kind === 'terrasse') { put(facade, box(W * 2, 0.3, D * 2, 0.05), paint('#d8b98a', { rough: 1 }), [0, y + 0.1, 0]); for (let i = 0; i < 26; i++) for (const s of [-1, 1]) put(facade, cyl(0.05, 0.05, 0.9, 7), blanc, [-8.4 + i * 0.67, y + 0.7, s * (D - 0.15)]); for (const s of [-1, 1]) put(facade, box(W * 2, 0.1, 0.12, 0.03), blanc, [0, y + 1.15, s * (D - 0.15)]); for (let i = 0; i < 9; i++) { const x = -7 + i * 1.75, z = i % 2 ? 2.6 : -3.6; put(facade, cyl(0.5, 0.38, 0.6, 16), paint('#c8643c'), [x, y + 0.55, z]); for (let k = 0; k < 7; k++) { put(facade, ball(0.3, 9, 7), vert, [x + Math.sin(k * 0.9) * 0.34, y + 1.05 + (k % 3) * 0.16, z + Math.cos(k * 0.9) * 0.34]); put(facade, ball(0.14, 9, 6), paint(['#ff5d8f', '#ffd23f', '#ffffff', '#a06fe0'][(i + k) % 4]), [x + Math.sin(k * 0.9) * 0.55, y + 1.25 + (k % 3) * 0.16, z + Math.cos(k * 0.9) * 0.55]); } } put(facade, cyl(0.06, 0.06, 2.4, 8), blanc, [2, y + 1.4, -0.5]); put(facade, cone(2, 0.8, 16), paint('#ff8a45'), [2, y + 2.7, -0.5]); }
    if (kind === 'coupole') { put(facade, box(W * 2, 0.3, D * 2, 0.05), blanc, [0, y + 0.1, 0]); put(facade, new THREE.SphereGeometry(1, 36, 16, 0, 6.3, 0, 1.57), paint('#9fe0ff', { rough: 0.05, metal: 0.3 }), [0, y + 0.2, 0], null, [W - 1.4, 4, D - 0.8]); for (let i = 0; i < 6; i++) put(facade, new THREE.TorusGeometry(1, 0.016, 6, 40, Math.PI), blanc, [0, y + 0.2, 0], [0, i * 0.524, 0], [Math.hypot(Math.cos(i * 0.524) * (W - 1.35), Math.sin(i * 0.524) * (D - 0.75)), 4.05, 1]); put(facade, ball(0.35, 16, 12), or, [0, y + 4.3, 0]); }
    if (kind === 'pagode') for (let i = 0; i < 3; i++) { const k = 1 - i * 0.28, yy = y + i * 1.75; put(facade, cone(1, 1, 4), paint('#2f8f7a', { rough: 0.6 }), [0, yy + 0.55, 0], [0, Math.PI / 4, 0], [(W + 0.9) * 1.414 * k, 1.3, (D + 0.9) * 1.414 * k]); if (i < 2) put(facade, box(W * 1.15 * k, 1.1, D * 1.1 * k, 0.04), ext, [0, yy + 1.25, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) put(facade, cone(0.18, 0.8, 8), or, [a * (W + 0.85) * k, yy + 0.25, b * (D + 0.85) * k], [b * 0.5, 0, -a * 0.5]); if (i === 2) put(facade, ball(0.3, 14, 10), or, [0, yy + 1.35, 0]); }
  }
  // ---------- Meubles, trophées, éclairage, jardin ----------
  const meubler = () => { for (const g of Object.values(meubles)) wipe(g); meubles = {}; for (const k of KINDS) { const g = meuble(k, set.opt('meubles'), piece), [x, z, ry] = PLACES[k]; g.position.set(x, 0.09, z); g.rotation.y = ry; g.scale.setScalar(1.12); meubles[k] = g; } };
  const coupe = (parent, x, y, z, s, pair) => { const g = group(parent, x, y, z); g.scale.setScalar(s); put(g, cyl(0.12, 0.15, 0.08, 16), bois, [0, 0.04, 0]); put(g, cyl(0.03, 0.06, 0.16, 10), pair, [0, 0.15, 0]); put(g, new THREE.LatheGeometry([[0.03, 0], [0.12, 0.05], [0.16, 0.16], [0.17, 0.26]].map(([a, b]) => new THREE.Vector2(a, b)), 22), pair, [0, 0.21, 0]); for (const k of [-1, 1]) put(g, new THREE.TorusGeometry(0.075, 0.018, 7, 18), pair, [k * 0.19, 0.36, 0]); return g; };
  const exposer = () => {
    for (const o of [...expo.children]) wipe(o); const kind = set.opt('expo'), gagnes = Object.keys(ctx.envie?.()?.data.trophies ?? {}).length, n = 10, gris = paint('#8a8798', { rough: 0.9 }), ton = (i) => (i < gagnes ? [or, paint('#d5dae4', { rough: 0.2, metal: 0.8 }), paint('#c98750', { rough: 0.3, metal: 0.7 })][i % 3] : gris);
    if (kind === 'etagere') for (let r = 0; r < 2; r++) { put(expo, box(3.4, 0.08, 0.4, 0.02), bois, [0, 1.75 + r * 0.8, 0.05]); for (let i = 0; i < 5; i++) coupe(expo, -1.3 + i * 0.65, 1.79 + r * 0.8, 0.05, 1.05, ton(r * 5 + i)); }
    if (kind === 'vitrine') { put(expo, box(3.2, 0.4, 0.6, 0.04), bois, [0, 0.2, 0.15]); put(expo, box(3.2, 0.12, 0.6, 0.03), bois, [0, 2.75, 0.15]); put(expo, box(3.1, 2.3, 0.04, 0.01), glow('#fff0c0', 0.5, 1.3), [0, 1.55, -0.1]); for (const s of [-1, 0, 1]) put(expo, box(0.05, 2.3, 0.05, 0.01), or, [s * 1.55, 1.55, 0.42]); for (let r = 0; r < 2; r++) { put(expo, box(3.1, 0.04, 0.5, 0.01), paint('#d8f0ff', { rough: 0.1 }), [0, 0.5 + r * 1.1, 0.15]); for (let i = 0; i < 5; i++) coupe(expo, -1.25 + i * 0.62, 0.52 + r * 1.1, 0.15, 1.2, ton(r * 5 + i)); } }
    if (kind === 'podium') [[0, 1.5, 1.3], [-1.05, 1.05, 1.1], [1.05, 0.8, 1]].forEach(([x, hh, s], i) => { put(expo, box(1, hh, 0.7, 0.04), [paint('#e2475f'), paint('#3f7fd8'), paint('#2fbf8a')][i], [x, hh / 2, 0.15]); put(expo, cyl(0.2, 0.2, 0.03, 20), blanc, [x, hh * 0.65, 0.51], [1.57, 0, 0]); coupe(expo, x, hh, 0.15, s * 2, ton(i)); });
    if (kind === 'medailles') { put(expo, box(3.5, 2, 0.08, 0.05), paint('#3a2a5e', { rough: 0.9 }), [0, 2, -0.1]); for (let i = 0; i < n; i++) { const x = -1.35 + (i % 5) * 0.675, y = 2.45 - Math.floor(i / 5) * 0.95; for (const s of [-1, 1]) put(expo, box(0.09, 0.4, 0.02, 0.005), paint(['#e2475f', '#3f7fd8', '#2fbf8a', '#ffb52e', '#8b4fc4'][i % 5]), [x + s * 0.07, y + 0.22, -0.03], [0, 0, s * 0.3]); put(expo, cyl(0.2, 0.2, 0.05, 26), ton(i), [x, y, -0.01], [1.57, 0, 0]); put(expo, new THREE.TorusGeometry(0.15, 0.014, 6, 26), blanc, [x, y, 0.02]); } }
    if (kind === 'geante') { put(expo, cyl(0.9, 1, 0.4, 30), paint('#33294a'), [0, 0.2, 0.3]); coupe(expo, 0, 0.4, 0.3, 4.2, ton(0)); }
    applyStyle(expo);
  };
  let boule = null;
  const eclairer = () => {
    for (const o of [...lumieres.children]) wipe(o); boule = null; const plus = set.opt('lumiere').plus;
    if (plus === 'chandelles') for (const [x, y, z] of [[0.4, 0.95, -1.4], [-6.9, 1.35, -2.6], [-2.6, 2.35, 4.4], [6.9, 0.1, 0.5], [-7.4, 0.1, 1], [2, 0.1, -4.2], [-1.2, 0.1, 3.6]]) for (let i = 0; i < 3; i++) { put(lumieres, cyl(0.05, 0.05, 0.3 + i * 0.1, 10), blanc, [x + (i - 1) * 0.16, y + 0.2, z + (i % 2) * 0.12]); put(lumieres, cone(0.045, 0.16, 8), glow('#ffb13a', 1.6, 3.6), [x + (i - 1) * 0.16, y + 0.46 + i * 0.05, z + (i % 2) * 0.12]); }
    if (plus === 'disco') { boule = group(lumieres, 0, 2.9, 0); put(boule, new THREE.IcosahedronGeometry(0.42, 3), paint('#e8ecf8', { rough: 0.1, metal: 0.9 })); put(lumieres, cyl(0.015, 0.015, 0.6, 5), blanc, [0, 3.3, 0]); const r = group(boule); for (let i = 0; i < 46; i++) { const a = i * 2.4, k = 1.5 + (i % 9) * 0.72; put(r, new THREE.CircleGeometry(0.16, 12).rotateX(-Math.PI / 2), glow(['#ff5d97', '#3fb8ff', '#ffd23f', '#5fe08a'][i % 4], 1.4, 3), [Math.sin(a) * k, -2.77, Math.cos(a) * Math.min(k, 4.7)]); } }
    if (plus === 'guirlandes') lamps(lumieres, [0, 1, 2, 3].flatMap((k) => Array.from({ length: 22 }, (_, i) => [-7.7 + i * 0.73, 3.2 - Math.sin(((i % 11) / 10) * Math.PI) * 0.5, -3.6 + k * 2.8])), ['#ff5d97', '#ffd23f', '#3fb8ff', '#5fe08a'], 0.1);
    applyStyle(lumieres);
  };
  const jardiner = () => {
    for (const o of [...jardin.children]) wipe(o); const kind = set.opt('jardin'), terre = paint('#5a3a24', { rough: 1 });
    for (const s of [-1, 1]) {
      const g = group(jardin, s * 8.2, 0, 0.6), r = (i, n = 1) => ((i * 0.618) % 1) * n;
      if (kind === 'roses') for (let i = 0; i < 14; i++) { const x = -3.4 + (i % 7) * 1.13, z = i < 7 ? -1.2 : 1.1; put(g, ball(0.5, 11, 8), vert, [x, 0.42, z]); for (let k = 0; k < 7; k++) put(g, ball(0.13, 9, 7), paint(['#ff4d7a', '#ffffff', '#ffc531', '#ff9ac0'][(i + k) % 4]), [x + Math.sin(k * 0.9) * 0.43, 0.52 + (k % 3) * 0.17, z + Math.cos(k * 0.9) * 0.43]); }
      if (kind === 'potager') for (let r0 = 0; r0 < 3; r0++) { put(g, box(7.6, 0.25, 0.9, 0.1), terre, [0, 0.1, -1.5 + r0 * 1.4]); for (let i = 0; i < 9; i++) { const x = -3.4 + i * 0.85, z = -1.5 + r0 * 1.4; if (r0 === 0) { put(g, ball(0.3, 12, 8), paint('#ff8a2a'), [x, 0.42, z], null, [1.1, 0.8, 1.1]); put(g, cyl(0.03, 0.04, 0.16, 6), vert, [x, 0.7, z]); } else if (r0 === 1) { put(g, cone(0.11, 0.4, 9), paint('#ff7a1c'), [x, 0.3, z], [Math.PI, 0, 0]); for (let k = 0; k < 3; k++) put(g, cone(0.04, 0.4, 5), vert, [x + (k - 1) * 0.07, 0.62, z], [0, 0, (1 - k) * 0.4]); } else for (let k = 0; k < 6; k++) put(g, ball(0.2, 9, 6), paint(k % 2 ? '#8fd14f' : '#5faf3f'), [x + Math.sin(k * 1.05) * 0.16, 0.34, z + Math.cos(k * 1.05) * 0.16], null, [1, 0.8, 1]); } }
      if (kind === 'zen') { put(g, box(7.8, 0.08, 4.4, 0.03), paint('#efe6d2', { rough: 1 }), [0, 0.03, 0]); for (let i = 0; i < 5; i++) for (const [x, z] of [[-2, -0.5], [1.9, 0.6]]) put(g, ring(0.9 + i * 0.28, 0.03, 40), paint('#d8ccb0', { rough: 1 }), [x, 0.08, z], null, [1, 0.5, 1]); for (const [x, z, k] of [[-2, -0.5, 0.7], [1.9, 0.6, 0.55], [2.5, 0.3, 0.35]]) put(g, ball(k, 9, 6), paint('#7f8a8f', { rough: 1 }), [x, k * 0.5, z], [0, x, 0], [1, 0.9, 0.8]); put(g, cyl(0.14, 0.22, 1.5, 8), bois, [0.2, 0.7, 1.3], [0, 0, 0.25]); for (const [x, y] of [[-0.3, 1.5], [0.4, 1.85], [-0.9, 1.9]]) put(g, ball(0.6, 12, 8), vert, [x, y, 1.3], null, [1.2, 0.5, 1]); }
      if (kind === 'piscine') { put(g, box(7.8, 0.3, 4.4, 0.1), paint('#fff7ef'), [0, 0.1, 0]); put(g, box(6.9, 0.06, 3.5, 0.02), mat('#3fd0ef', { rough: 0.05, metal: 0.1, realColor: '#2fc0e4' }), [0, 0.26, 0]); put(g, new THREE.TorusGeometry(0.5, 0.2, 12, 28).rotateX(1.57), paint(s > 0 ? '#ff6fae' : '#ffd23f', { rough: 0.3 }), [1.5, 0.34, 0.4]); put(g, ball(0.34, 18, 12), paint('#ffffff'), [-1.6, 0.5, -0.6]); for (let i = 0; i < 2; i++) { const q = group(g, -2.4 + i * 1.6, 0, -2.9); put(q, box(0.9, 0.1, 1.8, 0.04), blanc, [0, 0.4, 0]); put(q, box(0.9, 0.1, 0.9, 0.04), blanc, [0, 0.72, 0.95], [-0.8, 0, 0]); } }
      if (kind === 'tournesols') for (let i = 0; i < 22; i++) { const x = -3.7 + r(i, 7.4), z = -1.9 + ((i * 0.41) % 1) * 3.8, hh = 1.3 + r(i * 3, 0.9); put(g, cyl(0.03, 0.045, hh, 6), vert, [x, hh / 2, z]); for (const k of [-1, 1]) put(g, ball(0.2, 8, 5), vert, [x + k * 0.18, hh * 0.5, z], [0, 0, k * 0.4], [1.3, 0.2, 0.7]); const t = group(g, x, hh, z - 0.06); t.rotation.x = -1.35; put(t, cyl(0.2, 0.2, 0.08, 18), paint('#5a3418')); for (let k = 0; k < 12; k++) put(t, ball(0.13, 8, 5), paint('#ffc531'), [Math.sin(k * 0.524) * 0.28, 0, Math.cos(k * 0.524) * 0.28], [0, k * 0.524, 0], [0.55, 0.25, 1.1]); }
      if (kind === 'nains') for (let i = 0; i < 5; i++) { const q = group(g, -3 + i * 1.5, 0, (i % 2) * 1.6 - 0.9, Math.PI - 0.3 + i * 0.15), c = ['#e2475f', '#3f7fd8', '#2fbf8a', '#ffb52e', '#8b4fc4'][(i + (s > 0 ? 2 : 0)) % 5]; put(q, cyl(0.2, 0.32, 0.55, 16), paint(c), [0, 0.35, 0]); put(q, ball(0.23, 16, 12), paint('#f2c6a0'), [0, 0.76, 0]); put(q, cone(0.2, 0.42, 12), paint('#ffffff'), [0, 0.56, 0.14], [Math.PI - 0.2, 0, 0], [1, 1, 0.6]); put(q, cone(0.25, 0.65, 18), paint('#e2374a'), [0, 1.16, 0], [0.1, 0, 0]); put(q, ball(0.06), paint('#ff9a7a'), [0, 0.77, 0.23]); for (const k of [-1, 1]) { put(q, ball(0.03), paint('#241f38'), [k * 0.08, 0.84, 0.2]); put(q, ball(0.1, 9, 7), bois, [k * 0.13, 0.06, 0.08], null, [1, 0.7, 1.5]); } }
      if (kind === 'jeux') { if (s < 0) { for (const x of [-2, 2]) for (const k of [-1, 1]) put(g, cyl(0.07, 0.07, 3.1, 8), paint('#e2475f'), [x, 1.45, k * 0.6], [k * -0.4, 0, 0]); put(g, cyl(0.07, 0.07, 4.2, 8), paint('#e2475f'), [0, 2.85, 0], [0, 0, 1.57]); for (const x of [-0.9, 0.9]) { for (const k of [-0.25, 0.25]) put(g, cyl(0.015, 0.015, 2.1, 5), blanc, [x + k, 1.8, 0]); put(g, box(0.7, 0.07, 0.32, 0.02), paint('#ffc531'), [x, 0.75, 0]); } } else { put(g, box(0.9, 0.1, 3.3, 0.03), paint('#ffc531', { rough: 0.3 }), [0.6, 1.1, 0.2], [0.55, 0, 0]); put(g, box(1, 0.1, 1, 0.03), bois, [0.6, 2, -1.6]); for (const x of [-0.45, 0.45]) for (const z of [-2.1, -1.1]) put(g, cyl(0.06, 0.06, 2.8, 8), paint('#3f7fd8'), [0.6 + x, 1.4, z]); put(g, cone(0.9, 0.7, 4), paint('#e2475f'), [0.6, 3.1, -1.6], [0, 0.785, 0]); put(g, cyl(1.1, 1.1, 0.25, 30), bois, [-2, 0.12, 0.4]); put(g, cyl(1, 1, 0.06, 30), paint('#f2dca6'), [-2, 0.26, 0.4]); } }
    }
    applyStyle(jardin);
  };
  // Les murs arrêtent ; on entre par la porte.
  const W = H.w / 2, D = H.d / 2;
  ctx.solid(H.x, H.z + D + 0.1, { hw: W + 0.2, hd: 0.2, tall: 4 }); for (const s of [-1, 1]) { ctx.solid(H.x + s * (W + 0.1), H.z, { hw: 0.2, hd: D + 0.1, tall: 4 }); ctx.solid(H.x + s * 4.6, H.z - D, { hw: 3.5, hd: 0.2, tall: 4 }); ctx.solid(s * 8.2, 0.6, { hw: 4, hd: 2.3, tall: 0.5 }); }
  for (const [k, r] of [['lit', 1.1], ['canape', 0.9], ['table', 0.9], ['etagere', 0.6], ['coffre', 0.6], ['ecran', 0.7], ['plante', 0.35], ['bureau', 0.6], ['lampe', 0.3]]) { const [x, z] = PLACES[k]; ctx.solid(H.x + x, H.z + z, { r, tall: 0.8 }); }
  // Les amis que l'on reçoit.
  const amis = [[-1, 0.6, 2.4], [2.2, -1, -1.5], [-3.4, -0.6, 1.2], [6.4, 1.4, -2], [-4, 1.4, 2.6], [1.6, 2.4, 3.1]].map(([x, z, ry], i) => { const v = new Visitor(h, { scale: 0.95 + (i % 3) * 0.09 }); v.group.position.set(x, 0.09, z); v.group.rotation.y = ry; v.group.visible = false; return v; });
  let fete = 0;
  const recevoir = () => { fete = 14; sound.cheer?.(); ctx.confetti.burst(at.set(M.x, 3, M.z + H.z), 70, 5, 0.5, TONS[set.opt('meubles')].a); ctx.say('Vos amis s’invitent chez vous !'); };

  ctx.updaters.push((dt, time, guests) => {
    fete = Math.max(0, fete - dt); cheminee -= dt;
    for (const w of guests) { if (dedans(w)) w.indoor ??= { dist: 6.6, pitch: 0.5, by: 'chez-vous' }; else if (w.indoor?.by === 'chez-vous') w.indoor = null; }
    const ouvert = vitrine === 'dedans' || pris === 'dedans' || guests.some((w) => dedans(w) && !w.away);
    facade.visible = !ouvert; lumieres.visible = ouvert; if (ouvert) ctx.ciels.set('maison', set.opt('lumiere').ciel); else ctx.ciels.delete('maison');
    if (boule) boule.rotation.y += dt * 0.5; amis.forEach((v, i) => { v.group.visible = fete > 0 && pris === null; if (v.group.visible) [poses.dance, poses.cheer, poses.clap, poses.wave][i % 4](v, time); });
    if (!ouvert && set.opt('toit') === 'pentes' && cheminee <= 0) { cheminee = 0.35; ctx.spray.emit(at.set(M.x + 5, 7.8, M.z + H.z + 1.6), new THREE.Vector3(0.3, 3.4, 0.2), '#f2efe8', 0.6, 1.4); }
  });

  // ---------- Trois épreuves ----------
  const DEFS = { demenage: ['Emménagement express', 'Regardez bien la pièce, puis remettez chaque meuble à sa place'], absent: ['Qui a disparu ?', 'Un meuble s’en va pendant que la lumière s’éteint : lequel ?'], arrose: ['La main verte', 'Gardez toutes les plantes en fleur : arrosez, et remplissez l’arrosoir au puits'] };
  const defi = (mode) => ({
    id: `maison-${mode}`, name: DEFS[mode][0], kind: 'monde', freeze: true, rule: DEFS[mode][1], verb: { demenage: 'Prendre ou poser', absent: 'Regarder', arrose: 'Arroser' }[mode], buttons: [{ key: 'a', label: { demenage: 'Prendre ou poser', absent: 'Regarder', arrose: 'Arroser ou remplir' }[mode] }],
    arrows: mode === 'absent' ? { left: 'Réponse de gauche', up: 'Réponse du haut', right: 'Réponse de droite', down: 'Réponse du bas' } : { left: '—', up: '—', right: '—', down: '—' },
    result: (run) => ({ demenage: `Meubles posés : ${run.score} sur 8`, absent: `Bonnes réponses : ${run.score} sur 8`, arrose: `Arrosages : ${run.score}` })[mode],
    start(run) {
      const s = partie(ctx, run, { fov: 56, stiff: 6, ciel: set.opt('lumiere').ciel, hide: mode === 'absent' }); pris = mode === 'arrose' ? 'dehors' : 'dedans'; s.x = 0; s.z = mode === 'arrose' ? -3 : 7.5; s.cap = 0; if (mode !== 'absent') s.ride = mount(ctx, run, new THREE.Group(), { pose: 'course' });
      if (mode === 'demenage') { s.liste = run.shuffle(KINDS.filter((k) => k !== 'tapis')).slice(0, 8); s.places = PLACES; s.fond = H.z; s.plan = 5; s.left = 95; }
      if (mode === 'absent') { run.lives = 3; s.n = 0; s.pause = 4.5; s.phase = 'voir'; }
      if (mode === 'arrose') { run.lives = 3; s.eau = 4; s.left = 60; s.pots = []; for (let i = 0; i < 9; i++) { const x = -6 + (i % 5) * 3 + (i > 4 ? 1.5 : 0), z = i > 4 ? -7.6 : -4.6, g = group(s.g, x, 0, z), t = group(g, 0, 0.5, 0), ton = paint(['#ff5d8f', '#ffd23f', '#8b6fe0', '#ff8a45', '#4fb8ff'][i % 5]); put(g, cyl(0.42, 0.3, 0.52, 18), paint('#c8643c'), [0, 0.26, 0]); put(t, cyl(0.035, 0.05, 1, 7), vert, [0, 0.5, 0]); for (let k = 0; k < 8; k++) put(t, ball(0.17, 10, 7), ton, [Math.sin(k * 0.785) * 0.22, 1.05, Math.cos(k * 0.785) * 0.22], null, [1, 0.5, 1]); put(t, ball(0.14), paint('#fff3a0'), [0, 1.1, 0]); const bulle = put(g, ball(0.16, 12, 9), glow('#3fb8ff', 1, 2.2), [0, 2.1, 0], null, [1, 1.35, 1]); s.pots.push({ x, z, soif: run.rand(0, 0.35), t, bulle, v: run.rand(0.8, 1.2) }); } const p = group(s.g, 0, 0, -11.5); put(p, cyl(0.9, 0.95, 0.9, 24), paint('#a8a2a4', { rough: 1 }), [0, 0.45, 0]); put(p, cyl(0.75, 0.75, 0.05, 24), paint('#3fa8d8', { rough: 0.1 }), [0, 0.86, 0]); for (const k of [-1, 1]) put(p, cyl(0.07, 0.07, 2, 8), bois, [k * 0.85, 1.4, 0]); put(p, cone(1.35, 0.7, 4), paint('#c84a4a'), [0, 2.6, 0], [0, 0.785, 0]); s.main = group(s.ride.rider.body.arms[1].lower, 0, -0.34, 0.1); put(s.main, cyl(0.12, 0.14, 0.24, 14), paint('#3f9bd8')); put(s.main, cyl(0.02, 0.035, 0.3, 7), paint('#3f9bd8'), [0, 0.06, 0.22], [1, 0, 0]); applyStyle(s.main); }
      s.dress();
    },
    action(run) { if (mode === 'demenage') porter(run); if (mode === 'arrose') verser(run); if (mode === 'absent') sound.click(0.4); },
    button() {}, dir(run, way) { if (mode === 'absent' && run.s.choix) repondre(run, way); },
    update(run, dt) { const s = run.s; s.t += dt; if (s.ride) marche(run, dt, mode === 'arrose' ? [-9, -13, 9, -2.6] : [-7.2, 5, 7.2, 18.3], mode === 'arrose' ? 6.2 : 5.6); ({ demenage, absent, arrose })[mode](run, dt); },
    stop(run) { if (!run.s) return; for (const g of Object.values(meubles)) g.visible = true; question(run); run.s.main?.removeFromParent(); pris = null; run.s.fin(...AT, 0); },
  });
  function marche(run, dt, [x0, z0, x1, z1], v) { const s = run.s, st = s.ride.steer(), m = Math.min(1, Math.hypot(st.x, st.y)); if (m > 0.15) { s.cap = Math.atan2(-st.x, st.y); s.x = clamp(s.x - st.x * v * dt, x0, x1); s.z = clamp(s.z + st.y * v * dt, z0, z1); } s.ride.rider.speed = m > 0.15 ? m * v : 0; s.ride.place(M.x + s.x, mode0(s.z), M.z + s.z, s.cap, run.time); }
  const mode0 = (z) => (z > 9 ? 0.09 : 0);
  // ---------- Emménager ----------
  function porter(run) {
    const s = run.s; if (s.plan > 0) { s.plan = 0; return; } const k = s.liste[run.score]; if (!k) return;
    if (!s.porte) { if (Math.hypot(s.x - 0, s.z - 6.2) < 2.4) { s.porte = k; s.depuis = s.t; s.charge = meuble(k, set.opt('meubles'), s.g); s.charge.scale.setScalar(0.5); sound.pop?.(); cue(run, NOMS[k]); } else cue(run, 'Les cartons sont devant la porte.'); return; }
    const [x, z] = PLACES[k]; if (Math.hypot(s.x - x, s.z - H.z - z) < 1.75) { wipe(s.charge); s.charge = s.porte = null; meubles[k].visible = true; meubles[k].scale.setScalar(0.3); run.score++; sound.star(); ctx.confetti.burst(at.set(M.x + x, 1.4, M.z + H.z + z), 26, 2.5, 0.4, TONS[set.opt('meubles')].c); cue(run, 'Parfaitement à sa place !'); } else { s.left -= 3; run.flash(); sound.boing(); cue(run, 'Ce n’était pas là. Trois secondes de perdues.'); }
  }
  function demenage(run, dt) {
    const s = run.s; for (const g of Object.values(meubles)) g.scale.setScalar(Math.min(1.12, g.scale.x + dt * 3));
    if (s.plan > 0) { s.plan -= dt; s.look(0, 9.5, 1.5, 0, 0.4, 13.6); run.status('Retenez la place de chaque meuble', `${Math.ceil(s.plan)} s`); if (s.plan > 0) return; for (const k of s.liste) meubles[k].visible = false; s.pile = group(s.g, 0, 0, 6.2); for (let i = 0; i < 5; i++) { const b = group(s.pile, -0.9 + (i % 3) * 0.9, 0.36 + Math.floor(i / 3) * 0.7, (i % 2) * 0.2); put(b, box(0.8, 0.7, 0.7, 0.03), paint('#c99a5e', { rough: 1 })); put(b, box(0.82, 0.12, 0.2, 0.01), paint('#e8d3a8')); } s.cible = put(s.g, ring(1.1, 0.08, 40), glow('#ffd23f', 1.2, 2.6), [0, 0.16, 0]); s.dress(); ctx.rideau(); return; }
    s.left -= dt; const k = s.porte; s.pile.visible = run.score < s.liste.length - (k ? 1 : 0); if (k) { s.charge.position.set(s.x, 1.95 + Math.sin(s.t * 8) * 0.03, s.z); s.charge.rotation.y = s.cap; const b = s.ride.rider.body; b.hand(0, -0.3, 1.75, 0.1); b.hand(1, 0.3, 1.75, 0.1); }
    // Au bout de quelques secondes d'hésitation, la bonne place s'éclaire.
    const aide = k && s.t - s.depuis > 6; s.cible.visible = Boolean(aide) || !k; const [cx, cz] = k ? [PLACES[k][0], PLACES[k][1] + H.z] : [0, 6.2]; s.cible.position.set(cx, 0.18, cz); s.cible.scale.setScalar(1 + Math.sin(s.t * 6) * 0.08);
    s.look(s.x * 0.4, 10, s.z * 0.35 - 3.2, s.x * 0.55, 0.5, 11.4 + (s.z - 11) * 0.3); run.status(k ? NOMS[k] : 'Prenez le carton suivant', `${Math.max(0, Math.ceil(s.left))} s`);
    if (run.score >= s.liste.length) return void run.end(true, 'Vous voilà chez vous !'); if (s.left <= 0) run.end(false, 'Le camion repart avec le reste…');
  }
  // ---------- Qui a disparu ? ----------
  function absent(run, dt) {
    const s = run.s; s.pause -= dt; const noir = s.phase === 'noir'; ctx.ciels.set(run, noir ? { dusk: 1, night: 1 } : set.opt('lumiere').ciel); s.look(Math.sin(s.t * 0.25) * 2.2, 5.4, 1.8, 0, 0.9, 14.4); run.status(`Bonnes réponses : ${run.score}`, `Pièce ${Math.min(8, s.n + 1)} sur 8`);
    if (s.phase === 'voir') cue(run, 'Regardez bien chaque meuble…'); if (s.pause > 0 || s.choix) return;
    if (s.phase === 'voir') { s.phase = 'noir'; s.pause = 0.9; s.bon = run.pick(KINDS.filter((k) => k !== s.bon)); ctx.rideau(); meubles[s.bon].visible = false; sound.hiss?.(0.3, { freq: 400, gain: 0.1 }); return; }
    if (s.phase === 'noir') { s.phase = 'dire'; cue(run, ''); s.choix = run.shuffle([s.bon, ...run.shuffle(KINDS.filter((k) => k !== s.bon)).slice(0, 3)]); question(run, 'Qui a disparu ?', s.choix.map((k) => NOMS[k])); return; }
    if (s.phase === 'suite') { for (const g of Object.values(meubles)) g.visible = true; s.n++; if (s.n >= 8) return void run.end(run.score >= 5, run.score >= 5 ? 'Rien ne vous échappe !' : 'Les meubles ont profité de la nuit…'); s.phase = 'voir'; s.pause = Math.max(1.8, 4 - s.n * 0.3); }
  }
  function repondre(run, way) { const s = run.s, k = s.choix[ORDRE.indexOf(way)]; question(run); s.choix = null; s.phase = 'suite'; s.pause = 1.6; meubles[s.bon].visible = true; if (k === s.bon) { run.score++; sound.star(); cue(run, 'Bien vu !'); } else { run.lives--; run.flash(); sound.boing(); cue(run, NOMS[s.bon]); if (run.lives <= 0) run.end(false, 'Les meubles ont profité de la nuit…'); } }
  // ---------- La main verte ----------
  function verser(run) {
    const s = run.s; s.geste = 0.6; if (Math.hypot(s.x, s.z + 11.5) < 2.4) { s.eau = 4; sound.splash?.(); cue(run, 'L’arrosoir est plein !'); return; }
    const p = s.pots.filter((q) => !q.mort).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (!p || Math.hypot(p.x - s.x, p.z - s.z) > 1.8) return void cue(run, 'Approchez-vous d’une plante.'); if (!s.eau) { run.flash(); return void cue(run, 'L’arrosoir est vide : courez au puits !'); }
    s.eau--; if (p.soif > 0.25) run.score++; p.soif = 0; sound.splash?.(); for (let i = 0; i < 18; i++) ctx.spray.emit(at.set(M.x + p.x, 1.7, M.z + p.z), new THREE.Vector3((Math.random() - 0.5) * 2, 0.5, (Math.random() - 0.5) * 2), '#8fe0ff', 0.4, 0.8);
  }
  function arrose(run, dt) {
    const s = run.s; s.left -= dt; s.geste = Math.max(0, (s.geste ?? 0) - dt); if (s.geste > 0) s.ride.rider.body.hand(1, 0.3, 1.25, 0.5); s.main.rotation.x = s.geste > 0 ? 0.9 : 0;
    for (const p of s.pots) { if (p.mort) { p.t.rotation.z += (1.5 - p.t.rotation.z) * dt * 3; p.bulle.visible = false; continue; } p.soif += dt * 0.052 * p.v * (1 + s.t * 0.012); const k = clamp((p.soif - 0.3) / 0.7, 0, 1); p.t.rotation.z = k * 1.05; p.t.scale.y = 1 - k * 0.25; p.bulle.visible = p.soif > 0.45; p.bulle.scale.setScalar(0.7 + k * 0.9 + Math.sin(s.t * (4 + k * 12)) * 0.12); if (p.soif >= 1) { p.mort = true; run.lives--; run.flash(); sound.boing(); cue(run, 'Une plante s’est fanée…'); } }
    s.look(s.x * 0.35, 8.6, -17.2, s.x * 0.5, 0.6, -6.4); run.status(`Eau : ${'●'.repeat(s.eau)}${'○'.repeat(4 - s.eau)}`, `${Math.max(0, Math.ceil(s.left))} s`); if (s.t < 5) cue(run, 'Les gouttes bleues signalent les plantes qui ont soif.'); if (run.lives <= 0) return void run.end(false, 'Le jardin a eu trop soif.'); if (s.left <= 0) run.end(true, 'Quel jardin ! Tout est en fleur.');
  }

  const interieur = ['meubles', 'murs', 'sol', 'lumiere', 'expo'], O = (x, y, z, o) => ({ x: M.x + x, y, z: M.z + z, ...o });
  const vue = survol(ctx, {
    around: (key) => { vitrine = key && interieur.includes(key) ? 'dedans' : key ? 'dehors' : 'dedans'; if (key === 'expo') return O(4.5, 1.7, 18.4, { far: 4.4, high: 0.8, from: Math.PI, span: 0.3 }); if (key === 'jardin') return O(0, 0.8, 1.5, { far: 15, high: 6.5, from: Math.PI, span: 0.5 }); if (vitrine === 'dehors') return O(0, 3, 13, { far: 22, high: 5, from: Math.PI, span: 0.5 }); return O(0, 1, 14.6, { far: 11.5, high: 5.2, from: Math.PI, span: 0.28 }); },
    close: () => { vitrine = false; },
  });
  Object.assign(set, attraction(ctx, {
    id: 'maison', name: 'La maison', at: [...AT, 2.4], label: 'Aménager la maison', verb: 'Aménager',
    settings: [['meubles', 'Meubles', STYLES], ['murs', 'Murs', MURS], ['sol', 'Sol', SOLS], ['lumiere', 'Lumière', LUMIERES], ['expo', 'Trophées', EXPOS], ['facade', 'Façade', FACADES], ['toit', 'Toit', TOITS], ['jardin', 'Jardin', JARDINS]],
    defis: ['demenage', 'absent', 'arrose'].map(defi),
    onSet: (k) => { ({ meubles: meubler, murs: batir, sol: batir, facade: batir, toit: batir, lumiere: eclairer, expo: exposer, jardin: jardiner })[k]?.(); garder(); },
    gestes: () => ({ up: { label: 'Recevoir des amis', run: recevoir }, down: { label: 'Tout redécorer au hasard', run: () => { for (const k of Object.keys(set.chosen)) set.chosen[k] = Math.floor(Math.random() * set.lists[k].length); tout(); garder(); sound.star(); ctx.say('Surprise : une maison toute neuve !'); } } }),
    apercu: vue,
  }));
  garder = reprendre('maison', set);
  const tout = () => { batir(); meubler(); exposer(); eclairer(); jardiner(); };
  tout();
  { const s = board('Ma maison', '#e2475f', 2.6, 0.6); s.position.set(0, 2.98, H.z - D - 0.35); s.rotation.y = Math.PI; facade.userData.plaque = s; h.add(s); s.position.z = -D - 0.35; ctx.updaters.push(() => { s.visible = facade.visible; }); }
}
