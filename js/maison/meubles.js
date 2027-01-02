// Les meubles de la maison : huit ambiances complètes, chaque meuble posé dans son propre groupe pour
// que l'on puisse le déplacer, le cacher ou le porter.
import { THREE, applyStyle } from '../core.js';
import { paint, glow, box, cyl, cone, ball, ring, put, group } from '../park/kit.js';

export const STYLES = [['Scandinave', 'nord'], ['Bateau pirate', 'pirate'], ['Fusée', 'fusee'], ['Conte de fées', 'fees'], ['Jungle', 'jungle'], ['Bonbon', 'bonbon'], ['Salle d’arcade', 'arcade'], ['Château fort', 'chateau']];
export const TONS = {
  nord: { bois: '#d9b88a', a: '#7fa8a0', b: '#f4efe4', c: '#e8a87c' }, pirate: { bois: '#6a4327', a: '#a8323e', b: '#e8d6a8', c: '#2b2440' }, fusee: { bois: '#dfe6f0', a: '#3f6fd8', b: '#ff8a2a', c: '#5a6478' },
  fees: { bois: '#f6c9dd', a: '#b48be8', b: '#fff1f7', c: '#ffd98a' }, jungle: { bois: '#8a5a34', a: '#3f9a4a', b: '#f2d48a', c: '#ff8a4a' }, bonbon: { bois: '#ff8ac0', a: '#6fd8e0', b: '#fff7ef', c: '#ffd23f' },
  arcade: { bois: '#2b2440', a: '#ff3fa0', b: '#22d3ee', c: '#8b5cf6' }, chateau: { bois: '#5a3a24', a: '#8f2438', b: '#d8b04a', c: '#8f93a0' },
};
// Où va chaque meuble dans la pièce (repère de la maison, la façade vers -z) : x, z, tour.
export const PLACES = { lit: [-5.9, 3.0, 0], canape: [4.2, 1.2, Math.PI], table: [0.4, -1.4, 0], etagere: [-2.6, 4.45, Math.PI], lampe: [6.9, 3.9, 0], tapis: [4.2, -0.9, 0], coffre: [-6.9, -2.6, Math.PI / 2], ecran: [4.2, -3.6, 0], plante: [1.7, 4.2, 0], bureau: [-3.3, -3.9, 0] };
export const NOMS = { lit: 'Le lit', canape: 'Le canapé', table: 'La table', etagere: 'L’étagère', lampe: 'La lampe', tapis: 'Le tapis', coffre: 'Le coffre', ecran: 'Le meuble à images', plante: 'La plante', bureau: 'Le bureau' };
const feuille = (g, n, h, ton, large = 0.16) => { for (let i = 0; i < n; i++) { const a = i * 2.4, k = 0.35 + (i % 3) * 0.25; put(g, ball(1, 10, 7), ton, [Math.sin(a) * 0.3 * k * 1.6, h + k * 0.9 - 0.2, Math.cos(a) * 0.3 * k * 1.6], [Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7], [large, 0.44, 0.04]); } };

export function meuble(kind, style, parent) {
  const g = group(parent), T = TONS[style], bois = paint(T.bois, { rough: 0.8 }), a = paint(T.a, { rough: 0.85 }), b = paint(T.b, { rough: 0.85 }), c = paint(T.c, { rough: 0.7 }), or = paint('#ffc531', { rough: 0.3, metal: 0.6 }), noir = paint('#241f38', { rough: 0.5 }), vert = paint('#3f9a4a', { rough: 0.9 }), rond = style === 'bonbon' || style === 'fees';
  const pieds = (w, d, h, t = bois) => { for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) put(g, cyl(0.05, 0.035, h, 9), t, [x, h / 2, z]); };
  if (kind === 'lit') {
    if (style === 'fusee') { put(g, ball(1, 26, 18), b, [0, 0.45, -0.1], null, [0.95, 0.62, 1.7]); put(g, cone(0.58, 0.7, 24), a, [0, 0.45, 1.75], [1.57, 0, 0]); for (const s of [-1, 0, 1]) put(g, box(0.07, 0.8, 0.7, 0.03), a, [s * 0.9, 0.6, -1.5], [0, 0, -s * 0.5]); }
    else if (style === 'pirate') { put(g, ball(1, 24, 16), bois, [0, 0.38, 0], null, [1.05, 0.55, 1.75]); put(g, cyl(0.06, 0.08, 2.9, 9), bois, [0, 1.5, 0.7]); put(g, box(1.5, 1.1, 0.04, 0.02), b, [0, 2.1, 0.68], [0.12, 0, 0]); put(g, ball(0.17, 14, 10), noir, [0, 2.15, 0.63]); }
    else { put(g, box(1.9, 0.34, 2.9, rond ? 0.16 : 0.06), bois, [0, 0.3, 0]); put(g, box(1.9, rond ? 1.3 : 0.95, 0.16, rond ? 0.07 : 0.04), style === 'arcade' ? glow(T.a, 0.5, 1.6) : bois, [0, 0.62, 1.42]); }
    put(g, box(1.66, 0.26, 2.6, 0.12), b, [0, 0.6, 0]); put(g, box(1.72, 0.22, 1.7, 0.1), a, [0, 0.68, -0.48]); for (const s of [-1, 1]) put(g, box(0.66, 0.2, 0.44, 0.09), paint('#ffffff', { rough: 1 }), [s * 0.4, 0.8, 0.98], [-0.15, 0, 0]); put(g, box(1.74, 0.06, 0.22, 0.03), c, [0, 0.79, 0.3]);
    if (style === 'fees' || style === 'chateau') { for (const x of [-0.95, 0.95]) for (const z of [-1.4, 1.4]) { put(g, cyl(0.05, 0.05, 2.5, 9), bois, [x, 1.25, z]); put(g, ball(0.08), or, [x, 2.55, z]); } put(g, box(2.1, 0.1, 3, 0.04), a, [0, 2.46, 0]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(g, box(0.05, 1.5 - i * 0.2, 0.2, 0.02), b, [s * 0.98, 1.68 + i * 0.1, 1.3 - i * 0.2]); }
    if (style === 'jungle') feuille(g, 9, 1.5, vert);
  }
  if (kind === 'canape') {
    if (style === 'bonbon') { for (const s of [-1, 1]) put(g, new THREE.TorusGeometry(0.42, 0.2, 14, 28), s > 0 ? a : bois, [s * 1.15, 0.55, 0], [0, Math.PI / 2, 0]); }
    else for (const s of [-1, 1]) put(g, box(0.28, 0.72, 1, rond ? 0.13 : 0.08), style === 'pirate' || style === 'chateau' ? bois : a, [s * 1.2, 0.46, 0]);
    put(g, box(2.4, 0.34, 1, 0.1), a, [0, 0.36, 0]); put(g, box(2.4, 0.75, 0.28, 0.12), a, [0, 0.82, 0.4], [0.12, 0, 0]); for (const s of [-1, 1]) { put(g, box(1.06, 0.2, 0.8, 0.09), style === 'nord' ? b : a, [s * 0.54, 0.58, -0.05]); put(g, box(0.44, 0.42, 0.16, 0.08), s > 0 ? c : b, [s * 0.8, 0.86, 0.14], [0.25, 0, s * 0.18]); }
    pieds(2.3, 0.8, 0.2); if (style === 'chateau') for (const s of [-1, 0, 1]) put(g, cone(0.1, 0.3, 4), or, [s * 0.9, 1.36, 0.46]); if (style === 'arcade') put(g, box(2.5, 0.05, 0.05, 0.02), glow(T.b, 0.9, 2.4), [0, 0.2, -0.5]);
  }
  if (kind === 'table') {
    if (style === 'pirate') { put(g, cyl(0.62, 0.5, 0.74, 18), bois, [0, 0.37, 0]); for (const y of [0.12, 0.6]) put(g, ring(0.6, 0.035, 30), noir, [0, y, 0]); } else if (style === 'bonbon') { put(g, cyl(0.1, 0.1, 0.72, 12), b, [0, 0.36, 0]); } else if (style === 'jungle') put(g, cyl(0.34, 0.46, 0.72, 12), bois, [0, 0.36, 0]); else pieds(1.5, 0.8, 0.74);
    put(g, rond || style === 'pirate' || style === 'jungle' ? cyl(0.95, 0.95, 0.08, 36) : box(1.9, 0.08, 1.15, 0.04), rond ? b : bois, [0, 0.77, 0]);
    for (const s of [-1, 1]) { const q = group(g, s * 1.35, 0, 0, -s * Math.PI / 2); if (style === 'fees') { put(q, cyl(0.1, 0.16, 0.4, 12), b, [0, 0.2, 0]); put(q, new THREE.SphereGeometry(0.34, 20, 9, 0, 6.3, 0, 1.57), paint('#e2475f', { rough: 0.6 }), [0, 0.38, 0], null, [1, 0.6, 1]); for (let i = 0; i < 5; i++) put(q, ball(0.05, 8, 5), paint('#ffffff'), [Math.sin(i * 1.26) * 0.2, 0.53, Math.cos(i * 1.26) * 0.2]); } else { put(q, box(0.46, 0.07, 0.46, 0.03), a, [0, 0.46, 0]); put(q, box(0.46, 0.5, 0.06, 0.03), a, [0, 0.76, 0.22], [0.1, 0, 0]); for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) put(q, cyl(0.025, 0.02, 0.46, 7), bois, [x, 0.23, z]); } }
    put(g, cyl(0.15, 0.1, 0.13, 18), c, [0, 0.87, 0]); ['#e2475f', '#ffb52e', '#5fbf4a'].forEach((t, i) => put(g, ball(0.075, 12, 9), paint(t, { rough: 0.4 }), [Math.sin(i * 2.1) * 0.07, 0.97, Math.cos(i * 2.1) * 0.07]));
  }
  if (kind === 'etagere') {
    for (const s of [-1, 1]) put(g, box(0.1, 2.3, 0.42, 0.03), bois, [s * 1.1, 1.15, 0]); for (let i = 0; i < 4; i++) put(g, box(2.2, 0.07, 0.42, 0.02), bois, [0, 0.1 + i * 0.72, 0]); put(g, box(2.2, 2.2, 0.04, 0.01), c, [0, 1.15, -0.2]);
    for (let r = 0; r < 3; r++) for (let i = 0, x = -0.98; x < 0.35 + (r % 2) * 0.5; i++) { const w = 0.07 + ((i * 7 + r) % 4) * 0.02, h = 0.36 + ((i * 5 + r * 3) % 5) * 0.045; put(g, box(w, h, 0.28, 0.01), paint(['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf8a', '#8b4fc4', '#fff7ef'][(i + r * 2) % 6], { rough: 0.8 }), [x + w / 2, 0.14 + r * 0.72 + h / 2, 0.02]); x += w + 0.012; }
    if (style === 'pirate') put(g, ball(0.17, 16, 12), a, [0.7, 0.34, 0.02]); if (style === 'fusee') { put(g, ball(0.16, 16, 12), b, [0.7, 0.34, 0]); put(g, ring(0.25, 0.02, 26), c, [0.7, 0.34, 0], [0.4, 0, 0]); } if (style === 'arcade') for (let i = 0; i < 4; i++) put(g, box(2.18, 0.03, 0.03, 0.01), glow(i % 2 ? T.a : T.b, 0.9, 2.4), [0, 0.15 + i * 0.72, 0.22]); if (style === 'jungle') feuille(g, 6, 2.5, vert, 0.1);
  }
  if (kind === 'lampe') {
    const feu = glow({ nord: '#fff0c8', pirate: '#ffb45a', fusee: '#bfe8ff', fees: '#ffe08a', jungle: '#ffd08a', bonbon: '#ffb0dc', arcade: '#22d3ee', chateau: '#ff9a3a' }[style], 1, 3);
    put(g, cyl(0.26, 0.3, 0.07, 22), bois, [0, 0.04, 0]); put(g, cyl(0.03, 0.03, 1.8, 8), style === 'bonbon' ? paint('#ffffff') : bois, [0, 0.9, 0]);
    if (style === 'bonbon') { put(g, cyl(0.36, 0.36, 0.1, 28), feu, [0, 2.05, 0], [1.57, 0, 0]); for (let i = 0; i < 5; i++) put(g, new THREE.TorusGeometry(0.07 + i * 0.065, 0.02, 7, 26), a, [0, 2.05, 0.05]); } else if (style === 'fusee' || style === 'arcade') put(g, ball(0.28, 22, 16), feu, [0, 1.95, 0]); else if (style === 'chateau' || style === 'pirate') { put(g, cyl(0.2, 0.14, 0.34, 8), c, [0, 1.85, 0]); put(g, cone(0.14, 0.42, 9), feu, [0, 2.16, 0]); } else { put(g, new THREE.CylinderGeometry(0.2, 0.36, 0.42, 24, 1, true), feu, [0, 1.9, 0]); if (style === 'fees') for (let i = 0; i < 7; i++) put(g, ball(0.035), feu, [Math.sin(i * 0.9) * 0.36, 1.62 - (i % 2) * 0.08, Math.cos(i * 0.9) * 0.36]); }
  }
  if (kind === 'tapis') { const r = rond || style === 'pirate' || style === 'fusee'; if (r) { put(g, cyl(1.7, 1.7, 0.03, 44), a, [0, 0.03, 0]); put(g, cyl(1.35, 1.35, 0.034, 44), b, [0, 0.032, 0]); put(g, cyl(0.85, 0.85, 0.038, 44), c, [0, 0.034, 0]); } else { put(g, box(3.5, 0.03, 2.5, 0.01), a, [0, 0.03, 0]); put(g, box(3.1, 0.034, 2.1, 0.01), b, [0, 0.032, 0]); for (let i = -2; i <= 2; i++) put(g, box(0.3, 0.038, 2, 0.01), i % 2 ? c : a, [i * 0.62, 0.034, 0]); } }
  if (kind === 'coffre') {
    if (style === 'nord' || style === 'bonbon' || style === 'fees') { put(g, box(1.5, 1, 0.55, 0.06), bois, [0, 0.55, 0]); for (let i = 0; i < 3; i++) { put(g, box(1.38, 0.27, 0.04, 0.015), i % 2 ? b : a, [0, 0.24 + i * 0.31, 0.28]); put(g, ball(0.035), or, [0, 0.24 + i * 0.31, 0.32]); } }
    else { put(g, box(1.4, 0.6, 0.8, 0.05), bois, [0, 0.32, 0]); put(g, cyl(0.4, 0.4, 1.4, 20), bois, [0, 0.62, 0], [0, 0, 1.57]); for (const s of [-1, 0, 1]) put(g, new THREE.TorusGeometry(0.41, 0.035, 6, 24), s ? c : or, [s * 0.55, 0.6, 0], [0, 1.57, 0]); put(g, box(0.18, 0.2, 0.06, 0.02), or, [0, 0.56, 0.42]); }
    put(g, ball(0.16, 14, 10), c, [0.45, 1.16, 0]);
  }
  if (kind === 'ecran') {
    // Ce que l'on regarde depuis le canapé change avec l'ambiance.
    if (style === 'arcade') for (const s of [-1, 1]) { put(g, box(0.8, 1.9, 0.7, 0.05), s > 0 ? a : c, [s * 0.55, 0.95, 0]); put(g, box(0.62, 0.5, 0.05, 0.02), glow(s > 0 ? '#22d3ee' : '#ffd23f', 1, 2.4), [s * 0.55, 1.38, 0.34], [-0.2, 0, 0]); put(g, box(0.7, 0.07, 0.34, 0.02), noir, [s * 0.55, 1, 0.45]); for (let i = 0; i < 3; i++) put(g, ball(0.035), paint(['#e2475f', '#ffc531', '#2fbf8a'][i]), [s * 0.55 - 0.12 + i * 0.12, 1.05, 0.5]); }
    else if (style === 'chateau' || style === 'pirate') { put(g, box(2, 1.5, 0.6, 0.04), paint('#8f93a0', { rough: 1 }), [0, 0.75, 0]); put(g, box(1, 0.9, 0.3, 0.1), noir, [0, 0.5, 0.2]); for (let i = 0; i < 3; i++) put(g, cone(0.14, 0.5 - i * 0.08, 8), glow(i % 2 ? '#ffd23f' : '#ff7a1c', 1.2, 2.8), [-0.2 + i * 0.2, 0.36, 0.3]); put(g, box(2.2, 0.12, 0.75, 0.03), bois, [0, 1.54, 0]); put(g, ball(0.14), or, [-0.6, 1.74, 0]); put(g, ball(0.14), or, [0.6, 1.74, 0]); }
    else { put(g, box(2.2, 0.5, 0.5, 0.05), bois, [0, 0.3, 0]); put(g, box(1.9, 1.1, 0.08, 0.05), noir, [0, 1.16, 0]); const img = group(g, 0, 1.16, 0.05); put(img, box(1.76, 0.96, 0.02, 0.01), glow(style === 'fusee' ? '#1c2460' : '#8fd8ff', 0.8, 1.6), [0, 0, 0]); put(img, ball(0.16, 16, 10), glow('#ffd23f', 1, 2), [0.5, 0.24, 0], null, [1, 1, 0.1]); put(img, ball(0.4, 18, 10), paint(style === 'fusee' ? '#8b5cf6' : '#4fb86a'), [-0.35, -0.42, 0.0], null, [1.5, 0.7, 0.06]); }
  }
  if (kind === 'plante') {
    if (style === 'fusee') { put(g, cyl(0.34, 0.34, 0.16, 24), c, [0, 0.1, 0]); put(g, cyl(0.3, 0.3, 1.2, 24), paint('#bfe8ff', { rough: 0.1 }), [0, 0.8, 0], null, [0.2, 1, 0.2]); feuille(g, 5, 0.9, glow('#6fe08a', 0.5, 1.5), 0.1); put(g, cyl(0.34, 0.34, 0.1, 24), c, [0, 1.48, 0]); }
    else { put(g, cyl(0.32, 0.24, 0.5, 18), c, [0, 0.25, 0]); put(g, cyl(0.29, 0.29, 0.04, 18), paint('#5a3a24'), [0, 0.5, 0]); if (style === 'bonbon') for (let i = 0; i < 5; i++) { put(g, cyl(0.02, 0.02, 1, 6), paint('#ffffff'), [Math.sin(i * 1.26) * 0.14, 1, Math.cos(i * 1.26) * 0.14], [Math.cos(i * 1.26) * 0.2, 0, -Math.sin(i * 1.26) * 0.2]); put(g, ball(0.15, 14, 10), i % 2 ? a : bois, [Math.sin(i * 1.26) * 0.26, 1.5, Math.cos(i * 1.26) * 0.26]); } else { put(g, cyl(0.035, 0.05, 0.9, 7), bois, [0, 0.9, 0]); feuille(g, style === 'jungle' ? 18 : 11, 0.95, style === 'fees' ? paint('#ff9ad0', { rough: 0.8 }) : vert, 0.18); } }
  }
  if (kind === 'bureau') { put(g, box(1.7, 0.08, 0.75, 0.03), bois, [0, 0.76, 0]); for (const s of [-1, 1]) put(g, box(0.4, 0.72, 0.66, 0.04), s > 0 ? a : bois, [s * 0.62, 0.37, 0]); put(g, box(0.5, 0.06, 0.36, 0.02), b, [0, 0.83, 0.02], [0, 0.2, 0]); put(g, cyl(0.07, 0.06, 0.16, 12), c, [0.6, 0.88, 0.12]); for (let i = 0; i < 3; i++) put(g, cyl(0.012, 0.012, 0.24, 5), [a, b, or][i], [0.58 + i * 0.025, 1, 0.12], [0.1 * i, 0, 0.14 * (i - 1)]); put(g, ball(0.13, 16, 12), c, [-0.6, 0.97, 0]); put(g, cyl(0.08, 0.1, 0.05, 12), or, [-0.6, 0.83, 0]); }
  applyStyle(g);
  return g;
}
