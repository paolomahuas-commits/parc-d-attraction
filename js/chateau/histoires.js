// Les autres lieux d'évasion (proposition 5) : la pyramide, le sous-marin, le vaisseau et le manoir.
import { THREE, applyStyle, rng } from '../core.js';
import { paint, glow, box, cyl, ball, cone, put, group, ring, bake } from '../park/kit.js';

const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 }), dark = () => paint('#2b2440'), steel = () => paint('#aab4c4', { rough: 0.3, metal: 0.8 }), wood = () => paint('#6a4427', { rough: 0.9 });
// « props(p, s, r) » habille un côté de la salle : p est un groupe au pied du mur, s vaut -1 ou 1.
const sable = (p, s, r) => {
  for (let i = 0; i < 2; i++) { const g = group(p, s * 0.3, 0, -0.8 + i * 1.6); put(g, cyl(0.3, 0.38, 2.6, 12), paint('#d9b46a', { rough: 1 }), [0, 1.3, 0]); put(g, cone(0.55, 0.5, 12), paint('#3f9a8a'), [0, 2.75, 0], [Math.PI, 0, 0]); for (let k = 0; k < 3; k++) put(g, cyl(0.33, 0.36, 0.12, 12), paint(['#c8402f', '#3f6fd8', '#ffc531'][k]), [0, 0.7 + k * 0.6, 0]); }
  const v = group(p, -s * 0.2, 0, 0); put(v, cyl(0.26, 0.2, 0.7, 14), paint(r() < 0.5 ? '#c8402f' : '#3f6fd8'), [0, 0.35, 0]); put(v, ball(0.2), gold(), [0, 0.85, 0]);
};
const tombeau = (p, s) => {
  const g = group(p, 0, 0, 0, -s * Math.PI / 2); put(g, box(1, 2.5, 0.7, 0.2), gold(), [0, 1.25, 0]); put(g, ball(0.34, 16, 12), paint('#e8c07a'), [0, 2.1, 0.36]); put(g, box(0.9, 0.9, 0.4, 0.15), paint('#3f6fd8'), [0, 2.15, 0.15]);
  for (let i = 0; i < 4; i++) put(g, box(0.84, 0.1, 0.74, 0.02), paint(i % 2 ? '#c8402f' : '#3f6fd8'), [0, 0.5 + i * 0.3, 0.02]); for (const e of [-1, 1]) put(g, ball(0.05), dark(), [e * 0.12, 2.15, 0.69]);
};
const sousmarin = (p, s, r) => {
  for (let i = 0; i < 3; i++) { put(p, cyl(0.12, 0.12, 3, 10), paint(['#e2475f', '#ffc531', '#2fbf6a'][i]), [s * 0.45, 1.5, -1 + i * 0.5]); put(p, ring(0.2, 0.06, 16), steel(), [s * 0.3, 1 + r() * 1.2, -1 + i * 0.5], [0, 0, Math.PI / 2]); }
  put(p, new THREE.TorusGeometry(0.62, 0.12, 10, 28), gold(), [s * 0.55, 1.8, 1], [0, Math.PI / 2, 0]); put(p, cyl(0.56, 0.56, 0.06, 28), glow('#4fc8ff', 0.7, 1.6), [s * 0.58, 1.8, 1], [0, 0, Math.PI / 2]);
};
const machines = (p, s, r) => { put(p, box(0.9, 1.5, 2.4, 0.12), steel(), [s * 0.2, 0.75, 0]); for (let i = 0; i < 5; i++) { put(p, cyl(0.17, 0.17, 0.06, 16), paint('#fff7ef'), [s * -0.28, 1.05, -0.9 + i * 0.45], [0, 0, Math.PI / 2]); put(p, ball(0.06), glow(['#ff5a5a', '#5aff9a', '#ffd23f'][Math.floor(r() * 3)], 1.2, 2.4), [s * -0.27, 0.6, -0.9 + i * 0.45]); } put(p, cyl(0.1, 0.1, 1.4, 10), paint('#e2475f'), [0, 2.1, 0.6]); };
const vaisseau = (p, s, r) => { put(p, box(0.8, 1.2, 2.5, 0.15), paint('#e8ecf6', { rough: 0.3 }), [s * 0.25, 0.6, 0]); put(p, box(0.1, 0.9, 2.1, 0.04), glow('#4fe0ff', 0.9, 2), [s * 0.3, 1.9, 0], [0, 0, s * 0.3]); for (let i = 0; i < 8; i++) put(p, box(0.14, 0.05, 0.14, 0.02), glow(['#ff5a8a', '#5aff9a', '#ffd23f', '#8a9aff'][Math.floor(r() * 4)], 1, 2.2), [s * 0.1 + (i % 2) * 0.24 * -s, 1.24, -0.9 + Math.floor(i / 2) * 0.6]); };
const serre = (p, s, r) => { for (let i = 0; i < 3; i++) { const z = -1 + i; put(p, cyl(0.42, 0.42, 2.2, 18), paint('#cfeaff', { rough: 0.05 }), [s * 0.35, 0.2, z], null, [1, 0.12, 1]); put(p, ball(0.5, 14, 10), glow(['#7dff9a', '#c98aff', '#ff9ad8'][i], 0.5, 1.4), [s * 0.35, 1, z], null, [0.7, 1.1 + r() * 0.5, 0.7]); put(p, cyl(0.44, 0.44, 0.12, 18), steel(), [s * 0.35, 2, z]); for (const a of [0, 2.1, 4.2]) put(p, cyl(0.03, 0.03, 1.8, 6), steel(), [s * 0.35 + Math.cos(a) * 0.4, 1.1, z + Math.sin(a) * 0.4]); } };
const salon = (p, s) => { put(p, box(0.7, 2.7, 1.1, 0.08), wood(), [s * 0.35, 1.35, -0.8]); put(p, cyl(0.38, 0.38, 0.06, 24), paint('#fff3d6'), [s * -0.02, 2.1, -0.8], [0, 0, Math.PI / 2]); put(p, box(0.04, 0.3, 0.05), dark(), [s * -0.07, 2.2, -0.8]); put(p, ball(0.16), gold(), [s * 0.02, 0.9, -0.8]); const a = group(p, 0, 0, 0.9, -s * Math.PI / 2); put(a, box(1.1, 0.5, 0.9, 0.2), paint('#7a2a4a'), [0, 0.45, 0]); put(a, box(1.1, 1.4, 0.3, 0.2), paint('#7a2a4a'), [0, 1, -0.4]); for (const e of [-1, 1]) put(a, box(0.25, 0.75, 0.9, 0.12), paint('#6a2040'), [e * 0.55, 0.6, 0]); };
const grenier = (p, s, r) => { for (let i = 0; i < 3; i++) put(p, box(1, 0.8, 0.9, 0.05), wood(), [s * 0.15, 0.4 + (i === 2 ? 0.8 : 0), i === 2 ? -0.3 : -0.8 + i], [0, r() * 0.5, 0]); const f = group(p, 0, 0, 1.1); put(f, cone(0.45, 1.5, 16), glow('#dfe8ff', 0.5, 1.5), [0, 1.3, 0]); put(f, ball(0.42, 16, 12), glow('#dfe8ff', 0.5, 1.5), [0, 1.95, 0]); for (const e of [-1, 1]) put(f, ball(0.08), dark(), [e * 0.15 - s * 0.25, 2, 0.34]); };

export const LOOK2 = {
  sable: { floor: ['#e2c27e', '#a8854a'], wall: ['#e0bf7c', '#a8834a'], trim: '#3f9a8a', props: sable }, tombeau: { floor: ['#c79a58', '#8a6634'], wall: ['#d4a866', '#96713c'], trim: '#ffc531', props: tombeau },
  coque: { floor: ['#6f8a9c', '#3f5668'], wall: ['#8fa8b8', '#5a7284'], trim: '#ffc531', props: sousmarin }, moteur: { floor: ['#7a6a5c', '#4a3d34'], wall: ['#b08a6a', '#7a5c44'], trim: '#e2475f', props: machines },
  pont: { floor: ['#c4cce0', '#8a94b0'], wall: ['#e4e9f6', '#aab4d0'], trim: '#4fe0ff', props: vaisseau }, serre: { floor: ['#a8c4bc', '#6a8a80'], wall: ['#d4ece4', '#94b8ac'], trim: '#7dff9a', props: serre },
  salon: { floor: ['#7a4a3a', '#4a2a20'], wall: ['#8a5a8a', '#5c3a5e'], trim: '#ffc98a', props: salon }, grenier: { floor: ['#6a5a4a', '#40352a'], wall: ['#7c7466', '#504a40'], trim: '#b8c8ff', props: grenier },
};
// Nom du choix, clé, salles, première phrase, phrase de victoire.
export const HISTOIRES = [
  ['Surprise', 'surprise', null, '', ''],
  ['Le donjon', 'donjon', ['crypte', 'labo', 'livres', 'glace', 'tresor'], 'La porte claque derrière vous. Il faut sortir du donjon !', 'Vous êtes libres !'],
  ['La pyramide', 'pyramide', ['sable', 'tombeau'], 'Le sable a bouché l’entrée. Le pharaon n’aime pas les visiteurs…', 'Le soleil du désert, enfin !'],
  ['Le sous-marin', 'sousmarin', ['coque', 'moteur'], 'Alerte : l’eau monte ! Ouvrez les sas un par un.', 'Le sous-marin remonte à la surface !'],
  ['Le vaisseau spatial', 'vaisseau', ['pont', 'serre'], 'L’ordinateur de bord s’est verrouillé. Rejoignez la navette !', 'La navette décolle. Cap sur la Terre !'],
  ['Le manoir', 'manoir', ['salon', 'grenier'], 'Les horloges sonnent minuit. Qui a fermé la porte du manoir ?', 'Vous sortez du manoir avant l’aube !'],
];

// Ce que l'on voit autour des salles : le désert, la mer, les étoiles ou la lande.
export function decors(root) {
  const scenes = {}, night = (color, size = 900) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, fog: false })); m.position.y = -1.05; return m; };
  let now = null;
  const make = {
    pyramide(g) { const r = rng(5); g.add(night('#d9b066')); const f = group(g); for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 17 + r() * 50; put(f, ball(4 + r() * 6, 14, 8), paint(i % 2 ? '#e6c27a' : '#cfa558', { rough: 1 }), [Math.cos(a) * d, -1.4, Math.sin(a) * d], null, [1.5, 0.16, 1]); } for (const [x, z, h] of [[-34, -26, 14], [30, -32, 10], [38, 8, 6]]) put(f, cone(h, h * 1.1, 4), paint('#c99a50', { rough: 1 }), [x, h * 0.45 - 1, z], [0, 0.78, 0]); return f; },
    sousmarin(g) { const r = rng(6); g.add(night('#0b4a72')); const f = group(g); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 13 + r() * 34; put(f, i % 3 ? cone(0.3 + r() * 0.4, 1.5 + r() * 2.4, 6) : ball(0.8 + r() * 1.2, 10, 8), paint(['#2fae7a', '#ff7a8a', '#ffb52e', '#8a6ad8'][i % 4], { rough: 0.9 }), [Math.cos(a) * d * 1.2, -0.6, Math.sin(a) * d]); } return f; },
    vaisseau(g) { const r = rng(7); g.add(night('#05061a')); const f = group(g); for (let i = 0; i < 240; i++) put(f, ball(0.08 + r() * 0.12, 5, 4), glow(r() < 0.2 ? '#ffd9a0' : '#ffffff', 1.3, 2.4), [(r() - 0.5) * 110, -0.9, (r() - 0.5) * 90]); put(f, ball(9, 30, 20), paint('#3f8ad8'), [-27, -9, 10]); put(f, ball(5, 24, 16), paint('#d88a5a'), [27, -5, -14]); put(f, ring(8, 0.5, 50), paint('#ffe0b0'), [27, -2.4, -14], [0.3, 0, 0.2]); return f; },
    manoir(g) { const r = rng(8); g.add(night('#1d2a26')); const f = group(g); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 14 + r() * 36, x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d; if (i % 3) { put(f, cyl(0.16, 0.3, 3 + r() * 2, 7), paint('#3a2e2a', { rough: 1 }), [x, 0.8, z], [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4]); for (let k = 0; k < 3; k++) put(f, cyl(0.05, 0.12, 1.8, 5), paint('#3a2e2a', { rough: 1 }), [x, 2 + k * 0.4, z], [Math.cos(k * 2) * 0.9, 0, Math.sin(k * 2) * 0.9]); } else { put(f, box(0.9, 1.3, 0.25, 0.3), paint('#7c8290', { rough: 1 }), [x, -0.2, z], [0, r() - 0.5, 0]); } } return f; },
  };
  const fish = Array.from({ length: 24 }, (_, i) => i);
  return {
    show(key) {
      if (now && now !== key && scenes[now]) scenes[now].g.visible = false;
      now = make[key] ? key : null;
      if (!now) return;
      if (!scenes[key]) {
        const g = group(root), f = make[key](g), swim = key === 'sousmarin' ? fish.map((i) => { const m = group(g); put(m, ball(0.42, 12, 9), paint(['#ff8a2a', '#ffd23f', '#5fd0ff', '#ff7ab8'][i % 4]), [0, 0, 0], null, [0.5, 0.75, 1.3]); put(m, cone(0.3, 0.5, 4), paint(['#ff8a2a', '#ffd23f', '#5fd0ff', '#ff7ab8'][i % 4]), [0, 0, -0.7], [Math.PI / 2, 0, 0], [0.3, 1, 1]); return m; }) : [];
        bake(f, { cast: false });
        scenes[key] = { g, swim };
        applyStyle(g);
      }
      scenes[key].g.visible = true;
    },
    // Le décor accompagne la salle où l'on se trouve.
    update(dt, time, x, z) {
      const s = scenes[now];
      if (!s) return;
      s.g.position.set(x, 0, z);
      s.swim.forEach((m, i) => { const w = time * (0.22 + (i % 4) * 0.05) + i * 1.9, R = 13 + (i % 6) * 2.6; m.position.set(Math.cos(w) * R * 1.2, 0.4 + (i % 3) * 0.8, Math.sin(w) * R); m.rotation.y = -w; });
    },
  };
}
