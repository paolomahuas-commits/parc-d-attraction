// Les défilés de chars : il y en a toujours un dans le parc. Chacun a son nom, de deux à dix chars,
// des conducteurs, des danseurs ; il suit la saison et la météo, puis un autre le remplace. Le long du
// parcours, un public salue ; quiconque se trouve sur le passage s'écarte, puis reprend sa place.
import { THREE, applyStyle } from '../core.js';
import { TRAJETS, surTrajet, ACTIVITIES as A } from '../layout.js';
import { paint, box, cyl, ball, cone, ring, put, group, beam, glow, gold, white, dark, COLORS, actor, poses, near, pick, board, wood, leaf } from './outils.js';
import { bake, lamps, swag } from '../park/kit.js';
import { everyone } from '../park/crowd.js';

const TAU = Math.PI * 2, GAP = 10.4, SPEED = 1.9;
const shiny = (c) => paint(c, { rough: 0.25 }), snow = () => paint('#ffffff', { rough: 0.95 });
const eyes = (g, y, z, gap, r) => { for (const s of [-1, 1]) (put(g, ball(r), white(), [s * gap, y, z]), put(g, ball(r * 0.5), dark(), [s * gap, y, z + r * 0.72])); };
const round = (n, run) => { for (let i = 0; i < n; i++) run((i / n) * TAU, i); };

// Les décors : « g » ne bouge pas, « m » bouge (tourne, se balance ou sautille). Le plateau est à y = 0,
// large de 2,6 et long de 4,6 ; l'avant est vers +z.
const DECORS = {
  gateau: ['tour', (g, m) => {
    let y = 0;
    for (const [r, h, c] of [[1.2, 0.8, '#ffb3d0'], [0.92, 0.7, '#fff0c0'], [0.62, 0.6, '#ffb3d0']]) {
      put(m, cyl(r, r, h, 28), paint(c), [0, y + h / 2, 0]);
      put(m, ring(r, 0.09, 30), white(), [0, y + h, 0]);
      round(10, (a) => put(m, ball(0.09), paint('#e2475f'), [Math.cos(a) * r, y + h * 0.45, Math.sin(a) * r]));
      y += h;
    }
    round(6, (a) => { put(m, cyl(0.04, 0.04, 0.45, 7), paint('#8fd0ff'), [Math.cos(a) * 0.38, y + 0.22, Math.sin(a) * 0.38]); put(m, ball(0.08), glow('#ffb52e', 1.6, 3), [Math.cos(a) * 0.38, y + 0.52, Math.sin(a) * 0.38]); });
  }],
  dragon: ['balance', (g, m) => {
    for (let i = 0; i < 9; i++) {
      put(m, ball(0.62 - i * 0.045, 16, 12), shiny(i % 2 ? '#2fae5f' : '#8fd14f'), [Math.sin(i * 0.9) * 0.45, 0.6 + Math.sin(i * 0.7) * 0.25, 1.2 - i * 0.44]);
      put(m, cone(0.15, 0.42, 4), paint('#ffb52e'), [Math.sin(i * 0.9) * 0.45, 1.25 + Math.sin(i * 0.7) * 0.25 - i * 0.04, 1.2 - i * 0.44]);
    }
    put(m, cyl(0.36, 0.5, 1.2, 14), shiny('#2fae5f'), [0, 1.3, 1.4], [0.35, 0, 0]);
    put(m, ball(0.55, 18, 14).scale(1, 0.85, 1.35), shiny('#2fae5f'), [0, 2.05, 1.85]);
    put(m, box(0.6, 0.2, 0.6, 0.08), paint('#e2475f'), [0, 1.78, 2.2]);
    eyes(m, 2.38, 2.05, 0.28, 0.17);
    for (const s of [-1, 1]) (put(m, cone(0.1, 0.55, 8), gold(), [s * 0.3, 2.7, 1.5], [-0.5, 0, 0]), put(m, box(0.06, 1.3, 1.5, 0.03), paint('#ffb52e'), [s * 1.05, 1.5, 0.3], [0, 0, -s * 0.9]));
  }],
  manege: ['tour', (g, m) => {
    put(m, cyl(1.25, 1.25, 0.14, 30), white(), [0, 0.08, 0]);
    put(m, cyl(0.2, 0.2, 2.6, 12), gold(), [0, 1.3, 0]);
    round(12, (a, i) => put(m, cone(0.48, 0.95, 4), paint(i % 2 ? '#e2475f' : '#fff7ef'), [Math.cos(a) * 0.95, 2.75, Math.sin(a) * 0.95], [0, -a, 0]));
    put(m, cone(1.35, 0.95, 24), paint('#e2475f'), [0, 2.95, 0]);
    put(m, ball(0.2), gold(), [0, 3.5, 0]);
    round(6, (a, i) => {
      const x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95, h = 0.8 + (i % 2) * 0.35, q = group(m, x, h, z, -a), c = shiny(['#fff7ef', '#8fd0ff', '#ffb3d0'][i % 3]);
      put(m, cyl(0.03, 0.03, 2.5, 7), gold(), [x, 1.3, z]);
      put(q, ball(0.22, 12, 10).scale(1, 0.9, 1.6), c);
      put(q, ball(0.13, 10, 8).scale(1, 1.4, 1), c, [0, 0.27, 0.3]);
      put(q, box(0.3, 0.08, 0.26), paint(COLORS[i]), [0, 0.2, 0]);
    });
  }],
  pirate: ['balance', (g, m) => {
    const hull = put(m, new THREE.CylinderGeometry(0.95, 0.6, 3.6, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).rotateZ(Math.PI), paint('#8a5a3b'), [0, 0.95, 0]);
    hull.scale.set(1.1, 1, 1);
    put(m, box(1.7, 0.12, 3.5, 0.05), wood(), [0, 0.98, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(m, cyl(0.1, 0.1, 0.4, 10), dark(), [s * 0.95, 0.72, -1.2 + i * 0.75], [0, 0, Math.PI / 2]);
    put(m, cyl(0.08, 0.1, 3.1, 9), wood(), [0, 2.4, 0]);
    put(m, box(2.1, 1.5, 0.08, 0.04), white(), [0, 2.7, 0.14]);
    put(m, ball(0.3, 14, 10), dark(), [0, 2.85, 0.16], null, [1, 1, 0.3]);
    for (const s of [-0.5, 0.5]) put(m, box(0.95, 0.12, 0.06), dark(), [0, 2.45, 0.2], [0, 0, s]);
    put(m, box(0.75, 0.4, 0.04), paint('#e2475f'), [0.4, 3.8, 0]);
  }],
  fusee: ['saut', (g, m) => {
    put(m, cyl(0.55, 0.62, 2, 22), shiny('#fff7ef'), [0, 1.75, 0]);
    put(m, cone(0.55, 1.1, 22), shiny('#e2475f'), [0, 3.3, 0]);
    put(m, ball(0.25, 16, 12), shiny('#3f7fd8'), [0, 2.2, 0.48]);
    put(m, ring(0.27, 0.05, 20).rotateX(Math.PI / 2), gold(), [0, 2.2, 0.52]);
    round(4, (a) => put(m, box(0.12, 1, 0.7, 0.05), shiny('#3f7fd8'), [Math.cos(a) * 0.75, 1, Math.sin(a) * 0.75], [0, -a + Math.PI / 2, 0]));
    put(m, cone(0.4, 0.8, 14), glow('#ffb52e', 1.6, 3), [0, 0.42, 0], [Math.PI, 0, 0]);
    round(7, (a, i) => put(g, ball(0.34 + (i % 3) * 0.08), snow(), [Math.cos(a) * 0.9, 0.22, Math.sin(a) * 0.9]));
    for (const [x, z, r, c] of [[1, -1.5, 0.3, '#ffb52e'], [-1, 1.5, 0.24, '#8b4fc4']]) (put(g, cyl(0.03, 0.03, 1.7, 6), gold(), [x, 0.85, z]), put(g, ball(r, 16, 12), shiny(c), [x, 1.8, z]), put(g, ring(r * 1.5, 0.04, 24), gold(), [x, 1.8, z], [0.4, 0, 0]));
  }],
  elephant: ['balance', (g, m) => {
    const grey = paint('#9aa6bd');
    put(m, ball(0.95, 22, 16).scale(1, 0.95, 1.25), grey, [0, 1.6, -0.3]);
    for (const sx of [-1, 1]) for (const sz of [-0.95, 0.35]) (put(m, cyl(0.26, 0.28, 1, 12), grey, [sx * 0.5, 0.5, sz]), put(m, cyl(0.29, 0.29, 0.14, 12), gold(), [sx * 0.5, 0.2, sz]));
    put(m, ball(0.66, 20, 14), grey, [0, 2.2, 1.05]);
    for (const s of [-1, 1]) (put(m, ball(0.6, 16, 12).scale(0.25, 1, 0.85), paint('#c6a5b8'), [s * 0.75, 2.2, 0.8], [0, s * 0.5, 0]), put(m, cone(0.08, 0.6, 9), white(), [s * 0.3, 1.75, 1.65], [1.9, 0, 0]));
    for (let i = 0; i < 7; i++) put(m, ball(0.23 - i * 0.02, 12, 9), grey, [0, 1.9 - i * 0.16 + Math.max(0, i - 3) * 0.24, 1.6 + i * 0.12]);
    eyes(m, 2.4, 1.55, 0.28, 0.09);
    put(m, box(1.5, 0.14, 1.3, 0.05), paint('#e2475f'), [0, 2.5, -0.35]);
    put(m, cone(0.6, 0.75, 16), paint('#ffc531'), [0, 2.95, -0.35]);
    put(m, ball(0.13), paint('#ff7ab8'), [0, 3.4, -0.35]);
  }],
  baleine: ['balance', (g, m) => {
    put(m, ball(1.05, 24, 16).scale(1, 0.85, 1.5), shiny('#3f8fd8'), [0, 1.2, 0.1]);
    put(m, ball(0.98, 22, 14).scale(0.95, 0.6, 1.42), paint('#e6f3ff'), [0, 0.85, 0.2]);
    eyes(m, 1.45, 1.3, 0.6, 0.13);
    put(m, cyl(0.3, 0.34, 0.9, 12), shiny('#3f8fd8'), [0, 1.35, -1.7], [-1.1, 0, 0]);
    for (const s of [-1, 1]) (put(m, ball(0.45, 14, 10).scale(1.2, 0.22, 0.7), shiny('#3f8fd8'), [s * 0.45, 1.75, -2.05], [0, s * 0.5, s * 0.25]), put(m, ball(0.45, 14, 10).scale(1.1, 0.16, 0.6), shiny('#3f8fd8'), [s * 1.1, 0.75, 0.3], [0, 0, -s * 0.5]));
    for (let i = 0; i < 9; i++) put(m, ball(0.16, 10, 8), glow('#bfeaff', 0.5, 1.4), [Math.sin(i * 2.4) * i * 0.07, 2.2 + Math.min(i, 9 - i) * 0.26, 0.1 + Math.cos(i * 2.4) * i * 0.07]);
    for (let i = 0; i < 14; i++) put(g, ball(0.34, 10, 8).scale(1, 0.55, 1), paint(i % 2 ? '#8fd0ff' : '#5fb0ea'), [i % 2 ? 1.15 : -1.15, 0.12, -2 + (i >> 1) * 0.66]);
  }],
  musique: ['saut', (g, m) => {
    put(m, box(2.3, 0.4, 1.1, 0.08), dark(), [0, 1.15, 0.5]);
    for (let i = 0; i < 12; i++) put(m, box(0.17, 0.1, 0.62, 0.02), white(), [-1 + i * 0.182, 1.4, 0.72]);
    for (let i = 0; i < 11; i++) if (i % 7 !== 2 && i % 7 !== 6) put(m, box(0.1, 0.12, 0.36, 0.02), dark(), [-0.91 + i * 0.182, 1.46, 0.58]);
    for (const s of [-1, 1]) put(g, cyl(0.12, 0.16, 1, 10), gold(), [s * 0.85, 0.5, 0.5]);
    put(m, box(2.3, 1.3, 0.14, 0.06), shiny('#8b4fc4'), [0, 2.1, -0.1], [-0.2, 0, 0]);
    for (const [x, y, z, c] of [[-0.85, 3, -0.8, '#e2475f'], [0.2, 3.5, -1, '#ffb52e'], [1, 2.9, -1.3, '#2fbf6a']]) {
      put(m, ball(0.24, 14, 10).scale(1.25, 0.9, 0.7), shiny(c), [x, y, z]);
      put(m, cyl(0.045, 0.045, 1, 7), shiny(c), [x + 0.25, y + 0.48, z]);
      put(m, box(0.4, 0.14, 0.06), shiny(c), [x + 0.42, y + 0.92, z], [0, 0, -0.4]);
    }
    for (const s of [-1, 1]) (put(g, cyl(0.45, 0.45, 0.6, 20), paint(s > 0 ? '#3f7fd8' : '#e2475f'), [s * 0.7, 0.45, -1.6]), put(g, cyl(0.46, 0.46, 0.06, 20), white(), [s * 0.7, 0.78, -1.6]));
  }],
  licorne: ['balance', (g, m) => {
    const body = shiny('#fff7ff');
    put(m, ball(0.72, 20, 14).scale(0.9, 0.95, 1.4), body, [0, 1.6, -0.2]);
    for (const sx of [-1, 1]) for (const sz of [-0.85, 0.5]) (put(m, cyl(0.14, 0.12, 1.1, 10), body, [sx * 0.36, 0.6, sz]), put(m, cyl(0.15, 0.16, 0.18, 10), gold(), [sx * 0.36, 0.1, sz]));
    put(m, cyl(0.26, 0.42, 1.1, 14), body, [0, 2.3, 0.75], [0.5, 0, 0]);
    put(m, ball(0.36, 16, 12).scale(0.85, 0.9, 1.45), body, [0, 2.85, 1.2]);
    put(m, cone(0.09, 0.8, 10), glow('#ffd23f', 1.1, 2.4), [0, 3.45, 1.3], [0.35, 0, 0]);
    eyes(m, 2.98, 1.42, 0.24, 0.08);
    for (let i = 0; i < 9; i++) put(m, ball(0.2, 10, 8), paint(['#ff7ab8', '#8fd0ff', '#ffd23f', '#a8f0b0'][i % 4]), [0, 3.15 - i * 0.2, 0.95 - i * 0.14]);
    for (let i = 0; i < 6; i++) put(m, ball(0.19 - i * 0.012, 10, 8), paint(['#ff7ab8', '#8fd0ff', '#ffd23f'][i % 3]), [0, 1.9 - i * 0.2, -1.25 - Math.sin(i * 0.6) * 0.25]);
    for (let k = 0; k < 4; k++) put(g, new THREE.TorusGeometry(1.5 - k * 0.14, 0.075, 8, 30, Math.PI), paint(['#e2475f', '#ffb52e', '#2fbf6a', '#3f7fd8'][k]), [0, 0.1, -1.9]);
  }],
  robot: ['saut', (g, m) => {
    const steel = paint('#b9c6d8', { metal: 0.6, rough: 0.3 });
    for (const s of [-1, 1]) (put(m, box(0.42, 0.9, 0.5, 0.08), steel, [s * 0.38, 0.5, 0]), put(m, box(0.5, 0.22, 0.75, 0.08), shiny('#e2475f'), [s * 0.38, 0.12, 0.1]));
    put(m, box(1.4, 1.25, 0.95, 0.14), shiny('#3f7fd8'), [0, 1.6, 0]);
    put(m, box(0.9, 0.6, 0.08, 0.04), dark(), [0, 1.7, 0.5]);
    for (let i = 0; i < 6; i++) put(m, ball(0.08), glow(COLORS[i], 1.4, 2.8), [-0.28 + (i % 3) * 0.28, 1.58 + (i > 2 ? 0.24 : 0), 0.55]);
    put(m, box(1, 0.8, 0.8, 0.16), steel, [0, 2.75, 0]);
    for (const s of [-1, 1]) (put(m, ball(0.16), glow('#8ff0ff', 1.5, 3), [s * 0.24, 2.85, 0.4]), put(m, cyl(0.13, 0.13, 1.1, 10), steel, [s * 0.95, 1.9, 0], [0, 0, s * 2.5]), put(m, ball(0.2), shiny('#e2475f'), [s * 1.28, 2.35, 0]));
    put(m, box(0.46, 0.08, 0.06), dark(), [0, 2.52, 0.41]);
    put(m, cyl(0.03, 0.03, 0.5, 6), steel, [0, 3.35, 0]);
    put(m, ball(0.13), glow('#ff5d5d', 1.5, 3), [0, 3.65, 0]);
  }],
  cirque: ['tour', (g, m) => {
    put(m, cyl(1.15, 1.2, 0.5, 26), paint('#e2475f'), [0, 0.25, 0]);
    round(12, (a) => put(m, ball(0.12), gold(), [Math.cos(a) * 1.19, 0.4, Math.sin(a) * 1.19]));
    put(m, ball(0.75, 24, 16), shiny('#3f7fd8'), [0, 1.25, 0]);
    round(8, (a) => put(m, new THREE.ConeGeometry(0.16, 0.2, 5), gold(), [Math.cos(a) * 0.74, 1.25, Math.sin(a) * 0.74], [0, -a, -Math.PI / 2]));
    // Un ours acrobate en équilibre sur le ballon.
    const fur = paint('#a8703f');
    put(m, ball(0.42, 16, 12).scale(1, 1.15, 0.9), fur, [0, 2.4, 0]);
    put(m, ball(0.34, 16, 12), fur, [0, 3.05, 0.05]);
    put(m, ball(0.16), paint('#e6c08f'), [0, 2.98, 0.33]);
    eyes(m, 3.14, 0.33, 0.13, 0.05);
    for (const s of [-1, 1]) (put(m, ball(0.12), fur, [s * 0.25, 3.33, 0]), put(m, cyl(0.1, 0.1, 0.75, 9), fur, [s * 0.6, 2.7, 0], [0, 0, s * 2]), put(m, ball(0.14), paint('#ffc531'), [s * 1, 2.9, 0]), put(m, cyl(0.13, 0.13, 0.4, 9), fur, [s * 0.2, 1.95, 0]));
    put(m, cone(0.17, 0.4, 12), paint('#ff7ab8'), [0, 3.5, 0]);
  }],
  chateau: ['saut', (g, m) => {
    put(g, box(1.9, 1.1, 1.9, 0.05), paint('#ffd9e8'), [0, 0.55, 0]);
    put(g, box(0.6, 0.8, 0.1, 0.04), paint('#8a5a3b'), [0, 0.4, 0.98]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) (put(g, cyl(0.32, 0.34, 1.9, 14), paint('#fff0f6'), [sx * 0.95, 0.95, sz * 0.95]), put(g, cone(0.42, 0.9, 14), shiny('#8b4fc4'), [sx * 0.95, 2.35, sz * 0.95]), put(m, box(0.34, 0.2, 0.03), paint(COLORS[(sx + sz + 4) % 6]), [sx * 0.95 + 0.17, 2.95, sz * 0.95]));
    put(g, cyl(0.45, 0.5, 2.6, 16), paint('#fff0f6'), [0, 1.9, 0]);
    put(g, cone(0.6, 1.2, 16), shiny('#3f7fd8'), [0, 3.8, 0]);
    for (const y of [1.7, 2.5]) put(g, box(0.24, 0.4, 0.06), glow('#ffd98a', 0.9, 2.6), [0, y, 0.48]);
  }],
  lune: ['balance', (g, m) => {
    put(m, new THREE.TorusGeometry(0.95, 0.34, 12, 26, Math.PI * 1.25), glow('#ffe7a0', 0.7, 2.2), [0.1, 1.75, 0], [0, 0, Math.PI * 0.87]);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 1 + (i % 3) * 0.16; put(m, new THREE.OctahedronGeometry(0.17 + (i % 3) * 0.05), glow(i % 2 ? '#8fe0ff' : '#ffd23f', 1, 2.6), [Math.cos(a) * r, 1 + i * 0.3, Math.sin(a) * r * 0.8]); }
    for (let i = 0; i < 12; i++) put(g, ball(0.4, 12, 8).scale(1, 0.6, 1), paint(i % 2 ? '#5b5fc0' : '#7c7fe0'), [Math.cos(i * 1.7) * 0.9, 0.18, -1.9 + i * 0.34]);
  }],
  lanternes: ['saut', (g, m) => {
    for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 0.85, z = (Math.floor(i / 3) - 1) * 1.4, y = 1.5 + ((i * 5) % 4) * 0.5; put(g, cyl(0.025, 0.025, y, 6), dark(), [x, y / 2, z]); put(m, ball(0.38, 14, 10).scale(1, 1.15, 1), glow(['#ff7a5c', '#ffd23f', '#ff8ac0', '#8fe0ff'][i % 4], 0.8, 2.5), [x, y + 0.35, z]); put(m, cyl(0.14, 0.14, 0.1, 10), gold(), [x, y + 0.8, z]); }
  }],
  // ---------- L'hiver et la neige ----------
  traineau: ['balance', (g, m) => {
    for (const s of [-1, 1]) (put(m, box(0.1, 0.1, 2.5, 0.04), gold(), [s * 0.6, 0.15, -0.5]), put(m, new THREE.TorusGeometry(0.28, 0.05, 8, 18, Math.PI * 1.3), gold(), [s * 0.6, 0.42, 0.75], [0, Math.PI / 2, 0]));
    put(m, box(1.3, 0.7, 1.9, 0.25), shiny('#c8102e'), [0, 0.75, -0.6]);
    put(m, box(1.3, 1, 0.25, 0.1), shiny('#c8102e'), [0, 1.35, -1.45]);
    put(m, ball(0.62, 16, 12), paint('#8a5a3b'), [0, 1.5, -0.8]);
    for (let i = 0; i < 6; i++) put(m, box(0.38, 0.38, 0.38, 0.03), paint(COLORS[i]), [-0.4 + (i % 3) * 0.4, 1.9 + (i % 2) * 0.28, -0.95 + (i > 2 ? 0.4 : 0)], [0, i, 0]);
    for (const s of [-1, 1]) {
      const q = group(m, s * 0.5, 0, 1.55), fur = paint('#9a6a3c');
      put(q, ball(0.34, 14, 10).scale(0.8, 0.85, 1.4), fur, [0, 0.95, 0]);
      put(q, ball(0.22, 12, 9), fur, [0, 1.45, 0.45]);
      put(q, ball(0.07), glow('#ff3b3b', s > 0 ? 1.6 : 0.3, 3), [0, 1.43, 0.67]);
      for (const a of [-1, 1]) { put(q, cyl(0.03, 0.03, 0.5, 6), wood(), [a * 0.15, 1.8, 0.4], [0, 0, -a * 0.5]); for (const b of [-0.2, 0.25]) put(q, cyl(0.06, 0.05, 0.7, 7), fur, [a * 0.16, 0.35, b]); }
    }
  }],
  sapin: ['tour', (g, m) => {
    put(m, cyl(0.2, 0.25, 0.6, 10), wood(), [0, 0.3, 0]);
    for (let i = 0; i < 5; i++) (put(m, cone(1.25 - i * 0.22, 1.1, 16), paint(i % 2 ? '#2f7a4a' : '#276a40'), [0, 1 + i * 0.58, 0]), put(m, cone(1 - i * 0.2, 0.3, 16), snow(), [0, 1.44 + i * 0.58, 0]));
    for (let i = 0; i < 30; i++) { const a = i * 2.4, h = 0.75 + i * 0.09, r = 1.15 - i * 0.034; put(m, ball(0.09), glow(COLORS[i % 6], 1, 2.8), [Math.cos(a) * r, h, Math.sin(a) * r]); }
    put(m, new THREE.OctahedronGeometry(0.28), glow('#ffd23f', 1.5, 3), [0, 4.2, 0]);
    for (let i = 0; i < 6; i++) (put(g, box(0.5, 0.45, 0.5, 0.03), paint(COLORS[i]), [i % 2 ? 0.95 : -0.95, 0.23, -1.8 + (i >> 1) * 1.8]), put(g, box(0.52, 0.47, 0.12), white(), [i % 2 ? 0.95 : -0.95, 0.23, -1.8 + (i >> 1) * 1.8]));
  }],
  bonhomme: ['balance', (g, m) => {
    put(m, ball(0.95, 22, 16), snow(), [0, 0.8, 0]);
    put(m, ball(0.7, 22, 16), snow(), [0, 2, 0]);
    put(m, ball(0.5, 20, 14), snow(), [0, 2.95, 0]);
    put(m, new THREE.TorusGeometry(0.47, 0.14, 8, 22).rotateX(Math.PI / 2), paint('#e2475f'), [0, 2.58, 0]);
    put(m, cone(0.09, 0.6, 9), paint('#ff8a2e'), [0, 2.95, 0.72], [Math.PI / 2, 0, 0]);
    eyes(m, 3.12, 0.44, 0.17, 0.07);
    for (let i = 0; i < 3; i++) put(m, ball(0.08), dark(), [0, 1.75 + i * 0.27, 0.68]);
    put(m, cyl(0.35, 0.38, 0.5, 18), dark(), [0, 3.6, 0]);
    put(m, cyl(0.6, 0.6, 0.07, 20), dark(), [0, 3.36, 0]);
    for (const s of [-1, 1]) put(m, cyl(0.04, 0.06, 1.2, 7), wood(), [s * 1, 2.3, 0], [0, 0, -s]);
    for (let i = 0; i < 10; i++) put(g, ball(0.36, 10, 8).scale(1, 0.5, 1), snow(), [i % 2 ? 1 : -1, 0.1, -2 + (i >> 1) * 0.95]);
  }],
  pingouins: ['saut', (g, m) => {
    put(g, ball(1.25, 22, 12).scale(1, 0.5, 1.5), paint('#bfe8fa', { rough: 0.2 }), [0, 0, 0]);
    for (const [x, z, k] of [[0, 0, 1.25], [-0.75, 1, 0.85], [0.75, 0.9, 0.75], [0.6, -1.2, 0.95], [-0.7, -1.1, 0.8]]) {
      const q = group(m, x, 0.35, z); q.scale.setScalar(k);
      put(q, ball(0.44, 16, 12).scale(1, 1.4, 0.95), dark(), [0, 0.65, 0]);
      put(q, ball(0.36, 16, 12).scale(0.95, 1.35, 0.8), white(), [0, 0.6, 0.15]);
      put(q, ball(0.3, 14, 10), dark(), [0, 1.35, 0]);
      eyes(q, 1.42, 0.24, 0.1, 0.06);
      put(q, cone(0.07, 0.22, 7), paint('#ffb52e'), [0, 1.33, 0.36], [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) (put(q, ball(0.14).scale(1.2, 0.4, 1.5), paint('#ffb52e'), [s * 0.17, 0.05, 0.15]), put(q, box(0.08, 0.6, 0.24, 0.04), dark(), [s * 0.46, 0.75, 0], [0, 0, s * 0.45]));
      put(q, cone(0.2, 0.36, 12), paint(COLORS[Math.round(k * 20) % 6]), [0, 1.72, 0]);
    }
  }],
  // ---------- Halloween et l'automne ----------
  citrouille: ['balance', (g, m) => {
    round(10, (a) => put(m, ball(0.62, 14, 12).scale(0.7, 1.15, 0.7), shiny('#f0802a'), [Math.cos(a) * 0.62, 1.1, Math.sin(a) * 0.62]));
    put(m, cyl(0.1, 0.18, 0.55, 8), leaf(), [0, 2, 0], [0.25, 0, 0]);
    for (const s of [-1, 1]) put(m, cone(0.2, 0.32, 3), glow('#ffd23f', 1.5, 3), [s * 0.38, 1.4, 1.02], [0, 0, 0]);
    for (let i = 0; i < 5; i++) put(m, box(0.22, 0.2, 0.1), glow('#ffd23f', 1.5, 3), [-0.44 + i * 0.22, 0.85 - Math.abs(i - 2) * -0.07, 1.05]);
    for (const [x, z, r] of [[0.85, -1.6, 0.4], [-0.8, -1.5, 0.5], [0.9, 1.8, 0.32], [-0.9, 1.75, 0.36]]) (put(g, ball(r, 14, 10).scale(1, 0.8, 1), shiny('#f0902f'), [x, r * 0.7, z]), put(g, cyl(0.05, 0.07, 0.2, 6), leaf(), [x, r * 1.5, z]));
  }],
  fantome: ['saut', (g, m) => {
    for (const [x, y, z, k] of [[0, 0.6, 0.2, 1.3], [-0.7, 1.5, -1.2, 0.8], [0.7, 1.2, -1.3, 0.9]]) {
      const q = group(m, x, y, z); q.scale.setScalar(k);
      put(q, ball(0.55, 18, 14), glow('#f4f8ff', 0.25, 1.1), [0, 1.2, 0]);
      put(q, cyl(0.55, 0.68, 1, 18), glow('#f4f8ff', 0.25, 1.1), [0, 0.7, 0]);
      round(7, (a) => put(q, ball(0.2), glow('#f4f8ff', 0.25, 1.1), [Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5]));
      for (const s of [-1, 1]) put(q, ball(0.1), dark(), [s * 0.2, 1.35, 0.48]);
      put(q, ball(0.12).scale(1, 1.4, 0.6), dark(), [0, 1.05, 0.54]);
    }
    for (const s of [-1, 1]) (put(g, cyl(0.06, 0.1, 2.2, 7), dark(), [s * 1, 1.1, -2]), put(g, cyl(0.04, 0.06, 0.9, 6), dark(), [s * 0.75, 2, -2], [0, 0, s * 0.9]));
  }],
  champignon: ['balance', (g, m) => {
    for (const [x, z, k] of [[0, 0, 1.35], [-0.8, 1.35, 0.6], [0.85, 1.2, 0.5], [0.8, -1.4, 0.7]]) {
      const q = group(m, x, 0, z); q.scale.setScalar(k);
      put(q, cyl(0.3, 0.42, 1.3, 16), paint('#fff0dc'), [0, 0.65, 0]);
      put(q, new THREE.SphereGeometry(0.95, 24, 12, 0, TAU, 0, Math.PI / 2).scale(1, 0.85, 1), shiny('#d8352f'), [0, 1.2, 0]);
      put(q, cyl(0.93, 0.5, 0.12, 24), paint('#ffe2c4'), [0, 1.16, 0]);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, t = 0.3 + (i / 9) * 0.95; put(q, ball(0.13, 9, 7), white(), [Math.cos(a) * Math.sin(t) * 0.94, 1.2 + Math.cos(t) * 0.8, Math.sin(a) * Math.sin(t) * 0.94]); }
    }
    for (let i = 0; i < 14; i++) put(g, box(0.34, 0.03, 0.26, 0.01), paint(['#e2782f', '#c0462a', '#e3b454'][i % 3]), [Math.cos(i * 2.1) * 1.1, 0.05 + (i % 3) * 0.02, -2 + i * 0.3], [0.2, i, 0.2]);
  }],
  // ---------- Carnaval ----------
  masque: ['balance', (g, m) => {
    put(m, ball(1, 24, 18).scale(1, 1.25, 0.6), shiny('#fff7ef'), [0, 1.9, 0.3]);
    for (const s of [-1, 1]) (put(m, ball(0.26, 16, 12).scale(1.5, 0.75, 0.5), dark(), [s * 0.4, 2.15, 0.84]), put(m, ball(0.2), paint('#ff7ab8'), [s * 0.58, 1.6, 0.78], null, [1, 0.7, 0.4]));
    put(m, ball(0.3, 14, 10).scale(1.3, 0.5, 0.5), shiny('#e2475f'), [0, 1.25, 0.85]);
    put(m, cone(0.14, 0.4, 8), white(), [0, 1.8, 0.95], [0.6, 0, 0]);
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; put(m, ball(0.5, 12, 9).scale(0.34, 1.9, 0.2), shiny(COLORS[i % 6]), [Math.sin(a) * 1.3, 2.75 + Math.cos(a) * 0.95, 0], [0, 0, -a]); put(m, ball(0.13), gold(), [Math.sin(a) * 1.55, 3.05 + Math.cos(a) * 1.25, 0.08]); }
  }],
  // ---------- L'été et le printemps ----------
  plage: ['balance', (g, m) => {
    put(g, ball(1.25, 20, 10).scale(1, 0.24, 1.75), paint('#f1d9a0'), [0, 0.02, 0]);
    for (let i = 0; i < 8; i++) put(m, cyl(0.13 - i * 0.006, 0.14 - i * 0.006, 0.42, 9), paint(i % 2 ? '#a8743f' : '#946234'), [-0.5 + Math.sin(i * 0.25) * 0.5, 0.4 + i * 0.38, -0.6]);
    round(7, (a, i) => put(m, ball(0.9, 12, 8).scale(0.22, 0.07, 0.9), paint(i % 2 ? '#2fae5f' : '#4fc46a'), [-0.02 + Math.sin(a) * 0.7, 3.25, -0.6 + Math.cos(a) * 0.7], [0.55, a, 0]));
    for (let i = 0; i < 3; i++) put(m, ball(0.14), paint('#7a4a22'), [-0.02 + Math.sin(i * 2) * 0.2, 3.1, -0.6 + Math.cos(i * 2) * 0.2]);
    put(g, cyl(0.04, 0.04, 2, 7), white(), [0.7, 1.1, 0.9]);
    round(10, (a, i) => put(g, cone(0.36, 0.6, 3), paint(i % 2 ? '#ff7ab8' : '#fff7ef'), [0.7 + Math.cos(a) * 0.48, 2, 0.9 + Math.sin(a) * 0.48], [0, -a, 0]));
    put(g, ball(0.4, 18, 14), paint('#3f7fd8'), [-0.7, 0.65, 1.4]);
    put(g, ball(0.405, 18, 14).scale(0.35, 1, 1), paint('#ffd23f'), [-0.7, 0.65, 1.4]);
    put(g, ball(0.4, 16, 10).scale(0.6, 2.6, 0.14), shiny('#ff7a2e'), [1, 1.2, -1.6], [0.1, 0.5, 0]);
  }],
  glace: ['tour', (g, m) => {
    put(m, cone(0.85, 1.9, 20), paint('#d99a52'), [0, 1, 0], [Math.PI, 0, 0]);
    [['#ffb3d0', 0, 2.2, 0.1, 0.78], ['#a8f0d0', -0.45, 2.95, 0, 0.62], ['#fff0c0', 0.4, 3, 0.1, 0.62], ['#8d5a3a', 0, 3.6, 0, 0.55]].forEach(([c, x, y, z, r]) => put(m, ball(r, 18, 14), paint(c), [x, y, z]));
    put(m, ball(0.2), shiny('#e2102e'), [0, 4.2, 0]);
    put(m, cyl(0.1, 0.1, 1.4, 9), paint('#b87338'), [0.5, 3.9, -0.1], [0, 0, -0.35]);
    for (let i = 0; i < 20; i++) put(m, box(0.05, 0.16, 0.05), paint(COLORS[i % 6]), [Math.cos(i * 2.4) * 0.74, 2.15 + (i % 5) * 0.14, Math.sin(i * 2.4) * 0.74], [i, i, 0]);
    round(6, (a) => put(g, ball(0.34), paint('#fff0f6'), [Math.cos(a) * 1, 0.25, Math.sin(a) * 1.4]));
  }],
  fleurs: ['balance', (g, m) => {
    for (const [x, z, h, k, c] of [[0, 0, 2.3, 1.25, '#ff7ab8'], [-0.8, 1.1, 1.3, 0.8, '#ffd23f'], [0.85, 1, 1.5, 0.75, '#8b4fc4'], [0.75, -1.3, 1.9, 0.9, '#ff5d5d'], [-0.8, -1.3, 1.6, 0.85, '#3f9fe8']]) {
      put(m, cyl(0.07 * k, 0.09 * k, h, 8), leaf(), [x, h / 2, z]);
      for (const s of [-1, 1]) put(m, ball(0.32 * k, 10, 8).scale(1.4, 0.25, 0.6), leaf(), [x + s * 0.3 * k, h * 0.45, z], [0, 0, s * 0.5]);
      round(7, (a) => put(m, ball(0.34 * k, 12, 9).scale(0.85, 1.2, 0.35), shiny(c), [x + Math.cos(a) * 0.48 * k, h + Math.sin(a) * 0.48 * k, z + 0.05], [0, 0, a - Math.PI / 2]));
      put(m, ball(0.27 * k, 14, 10), paint('#ffb52e'), [x, h, z + 0.12]);
    }
    for (let i = 0; i < 12; i++) put(g, ball(0.34, 9, 7), leaf(), [i % 2 ? 1.1 : -1.1, 0.16, -2 + (i >> 1) * 0.8]);
  }],
  papillon: ['saut', (g, m) => {
    put(m, ball(0.26, 14, 10).scale(1, 1, 3.8), dark(), [0, 1.9, 0]);
    put(m, ball(0.34, 14, 10), dark(), [0, 2.05, 1.05]);
    eyes(m, 2.15, 1.3, 0.15, 0.09);
    for (const s of [-1, 1]) {
      for (const [z, w, c, d] of [[0.4, 1.2, '#ff8a2e', '#ffd23f'], [-0.65, 0.85, '#8b4fc4', '#ff7ab8']]) (put(m, ball(w, 18, 12).scale(1, 0.07, 0.75), shiny(c), [s * (0.2 + w * 0.8), 2.3 + w * 0.25, z], [0, 0, s * 0.4]), put(m, ball(w * 0.5, 14, 10).scale(1, 0.09, 0.75), shiny(d), [s * (0.35 + w * 0.85), 2.36 + w * 0.28, z], [0, 0, s * 0.4]));
      put(m, cyl(0.025, 0.025, 0.7, 6), dark(), [s * 0.2, 2.6, 1.25], [0.4, 0, -s * 0.4]);
      put(m, ball(0.08), gold(), [s * 0.33, 2.92, 1.38]);
    }
    for (let i = 0; i < 10; i++) (put(g, ball(0.3, 9, 7), leaf(), [i % 2 ? 0.9 : -0.9, 0.18, -2 + (i >> 1)]), put(g, ball(0.14), paint(COLORS[i % 6]), [i % 2 ? 0.9 : -0.9, 0.46, -2 + (i >> 1)]));
  }],
  // ---------- La pluie ----------
  parapluies: ['tour', (g, m) => {
    for (const [x, z, h, r, c, d] of [[0, 0, 2.9, 1.25, '#e2475f', '#fff7ef'], [-0.75, 1.5, 1.9, 0.75, '#3f7fd8', '#ffd23f'], [0.75, -1.5, 2.2, 0.8, '#2fbf6a', '#fff7ef']]) {
      put(g, cyl(0.045, 0.045, h, 8), white(), [x, h / 2, z]);
      const q = group(x ? g : m, x, h, z);
      for (let i = 0; i < 8; i++) put(q, new THREE.SphereGeometry(r, 4, 8, (i / 8) * TAU, TAU / 8, 0, Math.PI * 0.42).scale(1, 0.75, 1), paint(i % 2 ? c : d, { side: THREE.DoubleSide }), [0, -0.35, 0]);
      put(q, ball(0.08), gold(), [0, r * 0.75 - 0.33, 0]);
      round(8, (a) => put(q, ball(0.06), gold(), [Math.cos(a) * r * 0.97, r * 0.75 * 0.25 - 0.36, Math.sin(a) * r * 0.97]));
    }
    for (let i = 0; i < 12; i++) put(g, ball(0.13, 10, 8).scale(1, 1.5, 1), glow('#8fd8ff', 0.5, 1.5), [Math.cos(i * 2.4) * 1.1, 0.3 + (i % 4) * 0.4, -2 + i * 0.36]);
  }],
  canard: ['balance', (g, m) => {
    put(g, cyl(1.25, 1, 0.75, 28), white(), [0, 0.38, 0], null, [1, 1, 1.4]);
    put(g, ring(1.25, 0.09, 30), gold(), [0, 0.76, 0], null, [1, 1, 1.4]);
    round(16, (a, i) => put(g, ball(0.24 + (i % 3) * 0.07, 10, 8), glow('#eaf7ff', 0.2, 0.8), [Math.cos(a) * 0.95, 0.85, Math.sin(a) * 1.35]));
    put(m, ball(0.85, 22, 16).scale(1, 0.75, 1.25), shiny('#ffd23f'), [0, 1.35, -0.1]);
    put(m, ball(0.55, 20, 14), shiny('#ffd23f'), [0, 2.3, 0.6]);
    put(m, ball(0.28, 14, 10).scale(1.2, 0.4, 1), shiny('#ff8a2e'), [0, 2.2, 1.15]);
    eyes(m, 2.5, 1, 0.22, 0.1);
    put(m, cone(0.25, 0.5, 9), shiny('#ffd23f'), [0, 1.75, -1.15], [-0.7, 0, 0]);
    for (const s of [-1, 1]) put(m, ball(0.5, 14, 10).scale(0.3, 0.6, 1), shiny('#ffc21a'), [s * 0.85, 1.4, -0.15], [0.2, 0, 0]);
  }],
  grenouille: ['saut', (g, m) => {
    put(g, cyl(1.2, 1.25, 0.16, 26), paint('#2f9a5a'), [0, 0.1, 0], null, [1, 1, 1.5]);
    put(m, ball(0.9, 22, 16).scale(1, 0.8, 1), shiny('#5fc24a'), [0, 1, 0]);
    put(m, ball(0.72, 20, 14).scale(1, 0.75, 0.8), paint('#d8f5b8'), [0, 0.88, 0.3]);
    for (const s of [-1, 1]) (put(m, ball(0.32, 16, 12), shiny('#5fc24a'), [s * 0.48, 1.75, 0.35]), put(m, ball(0.45, 14, 10).scale(0.7, 0.6, 1.2), shiny('#4fb03c'), [s * 0.95, 0.5, -0.1]), put(m, ball(0.24).scale(1.2, 0.3, 1.5), shiny('#4fb03c'), [s * 0.8, 0.25, 0.75]));
    eyes(m, 1.82, 0.6, 0.48, 0.17);
    put(m, new THREE.TorusGeometry(0.42, 0.045, 7, 20, Math.PI), dark(), [0, 1.25, 0.82], [0.1, 0, Math.PI]);
    put(m, cone(0.28, 0.45, 5), gold(), [0, 2.05, 0]);
    for (const [x, z] of [[0.9, -1.6], [-0.9, -1.7]]) { put(g, cyl(0.04, 0.05, 1.9, 7), leaf(), [x, 1, z]); put(g, cyl(0.12, 0.12, 0.55, 10), paint('#7a4a22'), [x, 2, z]); }
  }],
};
const ALWAYS = ['gateau', 'dragon', 'manege', 'pirate', 'fusee', 'elephant', 'baleine', 'musique', 'licorne', 'robot', 'cirque', 'chateau'];
// Ce qui mène le défilé : la météo d'abord, puis la fête ou la saison, puis un thème au hasard.
const LEADS = {
  pluie: [['Le défilé des parapluies', 'parapluies canard grenouille baleine'], ['Le défilé des flaques', 'grenouille canard parapluies']],
  neige: [['Le défilé des flocons', 'bonhomme pingouins sapin'], ['Le défilé des pingouins', 'pingouins bonhomme baleine']],
  nuit: [['Le défilé des lumières', 'lune lanternes fusee chateau'], ['Le défilé des lanternes', 'lanternes lune dragon']],
  noel: [['Le défilé de Noël', 'traineau sapin bonhomme pingouins'], ['Le défilé des cadeaux', 'sapin traineau gateau']],
  halloween: [['Le défilé des frissons', 'citrouille fantome champignon'], ['Le défilé des citrouilles', 'citrouille champignon fantome']],
  carnaval: [['Le défilé du carnaval', 'masque cirque musique gateau'], ['Le défilé des masques', 'masque dragon licorne']],
  hiver: [['Le défilé de l’hiver', 'bonhomme pingouins traineau'], ['Le défilé des neiges', 'bonhomme sapin baleine'], ['Le défilé des grands froids', 'pingouins lune robot'], ['Le défilé des patineurs', 'pingouins manege musique']],
  printemps: [['Le défilé des fleurs', 'fleurs papillon grenouille'], ['Le défilé du printemps', 'papillon fleurs licorne'], ['Le défilé des jardins', 'fleurs grenouille champignon']],
  ete: [['Le défilé de l’été', 'plage glace baleine'], ['Le défilé des vacances', 'glace plage pirate'], ['Le défilé du grand soleil', 'plage glace papillon']],
  automne: [['Le défilé de l’automne', 'champignon citrouille'], ['Le défilé des sous-bois', 'champignon grenouille fantome'], ['Le défilé des récoltes', 'citrouille champignon gateau']],
  libre: [['Le défilé des géants', 'elephant baleine robot dragon'], ['Le défilé des rêves', 'licorne chateau lune gateau'], ['Le défilé de la musique', 'musique manege cirque'], ['Le défilé des voyageurs', 'fusee pirate baleine'], ['Le grand cirque', 'cirque elephant manege'], ['Le défilé gourmand', 'gateau glace']],
};
// Un trajet en points rapprochés, poussé à l'écart des obstacles puis lissé : rien ne dépasse dans le char.
const DOMINOS = { x: 15.8, z: 14.2, hw: 9, hd: 11.6 }; // les quatre suites de la place : aucun char ne roule dessus
function trace(points, solids) {
  const p = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az)));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) p.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  const close = solids.filter((s) => !s.ghost && !(s.low > 3) && p.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < 5 + Math.max(s.r ?? 0, s.hw ?? 0, s.hd ?? 0)));
  for (let turn = 0; turn < 260; turn++) {
    for (let i = 1; i < p.length - 1; i++) for (const k of [0, 1]) p[i][k] += ((p[i - 1][k] + p[i + 1][k]) / 2 - p[i][k]) * (turn < 120 ? 0.6 : 0.25);
    if (turn < 256) for (let i = 2; i < p.length - 2; i++) for (const s of close) {
      const q = p[i], ex = q[0] - Math.max(s.x - (s.hw ?? 0), Math.min(s.x + (s.hw ?? 0), q[0])), ez = q[1] - Math.max(s.z - (s.hd ?? 0), Math.min(s.z + (s.hd ?? 0), q[1])), d = Math.hypot(ex, ez), want = 2.2 + (s.hw ? 0 : s.r);
      if (d < want && d > 0.01) (q[0] += (ex / d) * (want - d) * 0.7, q[1] += (ez / d) * (want - d) * 0.7);
    }
  }
  const far = [0];
  for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const total = far[far.length - 1], way = (i) => { const a = p[Math.max(0, i - 2)], b = p[Math.min(p.length - 1, i + 2)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  return {
    total,
    at(s) {
      let i = Math.max(1, Math.min(p.length - 1, Math.round((s / total) * (p.length - 1))));
      while (i > 1 && far[i - 1] > s) i--;
      while (i < p.length - 1 && far[i] < s) i++;
      const k = Math.max(0, Math.min(1, (s - far[i - 1]) / (far[i] - far[i - 1] || 1))), a = p[i - 1], b = p[i], ra = way(i - 1), rb = way(i);
      return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, ry: ra + Math.atan2(Math.sin(rb - ra), Math.cos(rb - ra)) * k };
    },
  };
}
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);

// Un char : une petite voiture d'apparat devant, avec son conducteur, et un plateau de fête derrière,
// drapé jusqu'au sol, encadré de colonnes torsadées et d'un grand éventail.
const yellow = () => paint('#ffcb45', { rough: 0.3 }), silver = () => paint('#e6ebf3', { metal: 0.7, rough: 0.2 });
export function buildFloat(parent, kind, color, second) {
  const g = group(parent), still = group(g), [motion, decor] = DECORS[kind], body = shiny(color), trim = shiny(second), pale = white(), bulbs = [];
  // Le plateau : un tapis de couleur à losanges, un rebord blanc et son jonc doré.
  put(still, box(2.6, 0.5, 4.9, 0.12), trim, [0, 0.78, -1.2]);
  put(still, box(2.94, 0.15, 5.24, 0.07), pale, [0, 1.02, -1.2]);
  put(still, box(3.02, 0.07, 5.32, 0.03), yellow(), [0, 0.94, -1.2]);
  put(still, box(2.6, 0.04, 4.9, 0.02), body, [0, 1.1, -1.2]);
  for (let i = 0; i < 5; i++) for (const q of [-1, 0, 1]) put(still, box(0.44, 0.02, 0.44, 0.005), i % 2 ? trim : pale, [q * 0.86, 1.125, -3.1 + i * 0.95], [0, Math.PI / 4, 0]);
  // La draperie : des plis serrés, deux couleurs, et des guirlandes qui la relèvent.
  const fold = cyl(0.1, 0.155, 0.74, 9);
  const drape = (x, z, i) => put(still, fold, [body, pale, body, trim][i % 4], [x, 0.55, z]);
  for (const q of [-1, 1]) for (let i = 0; i < 24; i++) drape(q * 1.33, -3.68 + i * 0.215, i);
  for (let i = 0; i < 12; i++) drape(-1.2 + i * 0.218, -3.72, i);
  const swagged = new THREE.TorusGeometry(0.4, 0.045, 7, 14, Math.PI).rotateZ(Math.PI), rose = ball(0.1, 10, 8);
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) {
    put(still, swagged, yellow(), [q * 1.49, 0.93, -3.25 + i * 0.82], [0, Math.PI / 2, 0]);
    put(still, rose, i % 2 ? trim : pale, [q * 1.52, 0.9, -3.66 + i * 0.82]);
  }
  for (const q of [-1, 1]) for (let i = 0; i < 17; i++) bulbs.push([q * 1.5, 1.04, -3.7 + i * 0.31]);
  // Une ligne de lumière court au ras du sol.
  for (const q of [-1, 1]) put(still, box(0.05, 0.05, 5), glow(second, 0.5, 2.6), [q * 1.47, 0.17, -1.2]);
  // Quatre colonnes torsadées, coiffées d'une boule ou d'une étoile.
  for (const q of [-1, 1]) for (const z of [1.15, -3.5]) {
    const tall = z > 0 ? 1.7 : 2.5;
    put(still, cyl(0.2, 0.24, 0.2, 14), yellow(), [q * 1.22, 1.22, z]);
    for (let i = 0; i < tall / 0.17; i++) put(still, cyl(0.105, 0.105, 0.18, 10), i % 2 ? pale : body, [q * 1.22 + Math.cos(i * 0.9) * 0.018, 1.38 + i * 0.17, z + Math.sin(i * 0.9) * 0.018], [0.14, i * 0.9, 0.1]);
    put(still, ball(0.19, 14, 10), yellow(), [q * 1.22, 1.45 + tall, z]);
    if (z > 0) bulbs.push(...swag([q * 1.22, 1.4 + tall, 1.15], [q * 1.22, 3.85, -3.4], 15, 0.55));
    for (let i = 0; i < 5; i++) put(still, ball(0.2 + (i % 3) * 0.05, 12, 9), [body, trim, pale][i % 3], [q * (1.2 + Math.cos(i * 2.2) * 0.17), 1.28 + (i % 2) * 0.16, z + Math.sin(i * 2.2) * 0.2]);
  }
  // Le grand éventail du fond : des pétales bordés d'or et un soleil au centre.
  for (let i = 0; i < 11; i++) {
    const a = (i / 10) * Math.PI, c = Math.cos(a), h = Math.sin(a);
    put(still, ball(1, 16, 10).scale(0.34, 1.15, 0.07), i % 2 ? pale : i % 4 ? trim : body, [c * 1.05, 2.05 + h * 1.5, -3.55], [0, 0, a - Math.PI / 2]);
    put(still, ball(1, 16, 10).scale(0.39, 1.21, 0.04), yellow(), [c * 1.05, 2.05 + h * 1.5, -3.6], [0, 0, a - Math.PI / 2]);
    put(still, ball(1, 16, 10).scale(0.3, 1.08, 0.06), i % 2 ? pale : i % 4 ? body : trim, [c * 1.05, 2.05 + h * 1.5, -3.66], [0, 0, a - Math.PI / 2]);
    bulbs.push([c * 2.05 * 0.78, 2.05 + h * 2.62, -3.48]);
  }
  put(still, cyl(0.62, 0.62, 0.14, 26).rotateX(Math.PI / 2), yellow(), [0, 2.05, -3.5]);
  put(still, new THREE.OctahedronGeometry(0.42).scale(1, 1, 0.5), glow('#ffe27a', 1, 2.8), [0, 2.05, -3.38]);
  put(still, cyl(0.6, 0.6, 0.12, 26).rotateX(Math.PI / 2), trim, [0, 2.05, -3.7]);
  put(still, new THREE.OctahedronGeometry(0.4).scale(1, 1, 0.4), yellow(), [0, 2.05, -3.76]);
  // La voiture : des ailes rondes, une calandre chromée, des phares tournés vers la route.
  put(still, box(1.7, 0.5, 2.5, 0.2), body, [0, 0.7, 2.35]);
  put(still, ball(1, 24, 14).scale(0.72, 0.42, 0.98), body, [0, 0.92, 2.95]);
  put(still, box(0.16, 0.05, 1.3, 0.02), pale, [0, 1.33, 2.85]);
  for (const q of [-1, 1]) {
    for (const z of [3.05, 1.55]) put(still, new THREE.SphereGeometry(0.56, 20, 10, 0, TAU, 0, Math.PI / 2).scale(0.5, 1, 1.12), trim, [q * 0.92, 0.5, z]);
    put(still, box(0.34, 0.07, 1.05, 0.03), yellow(), [q * 1, 0.5, 2.3]);
    put(still, cyl(0.17, 0.12, 0.26, 16).rotateX(Math.PI / 2), silver(), [q * 0.55, 1.02, 3.72]);
    put(still, ball(0.15, 14, 10).scale(1, 1, 0.45), glow('#fff4cf', 1.2, 3), [q * 0.55, 1.02, 3.85]);
    put(still, cyl(0.03, 0.03, 0.66, 7), silver(), [q * 0.76, 1.5, 2.42], [-0.3, 0, 0]);
    put(still, cyl(0.02, 0.02, 0.8, 6), silver(), [q * 0.9, 1.35, 3.5]);
    put(still, box(0.03, 0.24, 0.36, 0.01), q > 0 ? trim : pale, [q * 0.9, 1.62, 3.32]);
  }
  put(still, cyl(0.3, 0.34, 0.5, 20, 1).scale(1, 1, 0.5), silver(), [0, 0.84, 3.76]);
  for (let i = -2; i <= 2; i++) put(still, box(0.03, 0.42, 0.05, 0.01), dark(), [i * 0.1, 0.84, 3.92]);
  put(still, box(1.75, 0.13, 0.16, 0.06), silver(), [0, 0.42, 3.84]);
  put(still, box(1.56, 0.05, 0.05, 0.02), silver(), [0, 1.82, 2.33]);
  put(still, box(1.4, 0.72, 0.28, 0.13), paint('#fff1dc', { rough: 0.5 }), [0, 1.3, 1.42]);
  put(still, box(1.4, 0.16, 0.66, 0.08), paint('#fff1dc', { rough: 0.5 }), [0, 1.02, 1.78]);
  put(still, new THREE.TorusGeometry(0.22, 0.035, 8, 20), dark(), [-0.35, 1.44, 2.26], [-0.5, 0, 0]);
  const fixed = group(still, 0, 1.13, -1.1), moving = group(g, 0, 1.13, -1.1);
  decor(fixed, moving);
  lamps(g, bulbs, ['#fff1a8', '#ffd0e4', '#c4efff'], 0.05);
  const wheels = [[-0.98, 3.05], [0.98, 3.05], [-0.98, 1.55], [0.98, 1.55]].map(([x, z]) => {
    const w = group(g, x, 0.4, z);
    put(w, cyl(0.4, 0.4, 0.2, 24).rotateZ(Math.PI / 2), dark());
    put(w, cyl(0.31, 0.31, 0.215, 24).rotateZ(Math.PI / 2), pale);
    put(w, cyl(0.24, 0.24, 0.225, 20).rotateZ(Math.PI / 2), dark());
    put(w, cyl(0.1, 0.1, 0.27, 12).rotateZ(Math.PI / 2), yellow());
    for (let i = 0; i < 3; i++) put(w, box(0.24, 0.05, 0.44, 0.01), silver(), [0, 0, 0], [(i * Math.PI) / 3, 0, 0]);
    return bake(w);
  });
  bake(still);
  bake(moving);
  applyStyle(g);
  return { g, moving, motion, wheels, base: moving.position.y };
}

export class Defiles {
  // « free(x, z, r) » dit si la place est libre ; « choice » et « season » donnent la fête et la saison du moment.
  constructor({ root, game, walkers, free, choice, season }) {
    Object.assign(this, { game, walkers, choice, season });
    this.g = group(root);
    this.paths = TRAJETS.map((points) => trace(points, [...game.walk.solids, { ...A.button, r: 2.5 }, { ...A.trampoline, r: 3.2 }, { ...A.tiles, hw: 4.8, hd: 4.8 }, DOMINOS]));
    this.path = this.paths[0];
    this.pool = [];
    this.floats = [];
    this.others = [];
    this.t = 0;
    this.pause = 4;
    this.last = '';
    this.name = null;
    this.buildEnds();
    this.shifted = new Map(); // ceux qui se sont écartés, et de combien
    this.buildCrowd(free);
  }

  // Les acteurs servent d'un défilé à l'autre.
  cast(i) { return (this.pool[i] ??= actor(this.g, 0, 0, 0, 1)); }

  // Le nom et la composition du prochain défilé.
  compose(grand) {
    const weather = this.game.show.weather, party = this.choice(), season = this.season(), doors = [];
    if (weather.air.rain > 0.4 || weather.kind === 'pluie') doors.push('pluie', 'pluie');
    if (weather.air.snow > 0.4 || weather.kind === 'neige') doors.push('neige', 'neige');
    if (weather.dusk > 0.6) doors.push('nuit', 'libre');
    if (LEADS[party] && party !== 'aucune') doors.push(party);
    doors.push(season, 'libre');
    let found;
    for (let i = 0; i < 12 && (!found || found[0] === this.last); i++) found = pick(LEADS[pick(doors)]);
    const n = grand ? 10 : 2 + Math.floor(Math.random() * 9), first = shuffle(found[1].split(' ')), rest = shuffle(ALWAYS.filter((k) => !first.includes(k)));
    return { name: found[0], kinds: [...first, ...rest].slice(0, n) };
  }

  launch(grand = false, plan = this.compose(grand)) {
    this.clear();
    this.name = this.last = plan.name;
    this.t = 0;
    this.pause = 0;
    this.path = pick(this.paths.filter((p) => p !== this.path || this.fixed));
    this.back = Math.random() < 0.5;
    const n = plan.kinds.length, tints = shuffle(COLORS);
    let who = 0, offset = 0;
    this.others = [];
    for (let i = 0; i < 4; i++) this.others.push({ v: this.cast(who++), gap: (i >> 1) * 1.7, side: (i % 2 ? 1 : -1) * (i < 2 ? 1.56 : 0.85), kind: i < 2 ? 'porte' : 'tete' });
    offset += 7;
    plan.kinds.forEach((kind, i) => {
      this.floats.push({ kind, gap: offset, color: tints[i % 6], second: tints[(i + 3) % 6], driver: this.cast(who++), rider: this.cast(who++) });
      if (i < 6) for (const s of [-1, 1]) this.others.push({ v: this.cast(who++), gap: offset + GAP / 2 - 0.1, side: s * 0.95, kind: 'danse' });
      offset += GAP;
    });
    this.long = offset;
    // Les deux premiers portent le nom du défilé sur une grande bannière.
    this.flag?.traverse((o) => { o.geometry?.dispose(); });
    this.flag?.removeFromParent();
    this.flag = group(this.g);
    const sign = board(plan.name, tints[0], 3, 0.62);
    sign.position.set(0, 1.62, 0);
    this.flag.add(sign);
    for (const q of [-1, 1]) (put(this.flag, cyl(0.035, 0.035, 1.3, 8), yellow(), [q * 1.56, 1.35, 0]), put(this.flag, ball(0.09, 10, 8), yellow(), [q * 1.56, 2.03, 0]));
    applyStyle(this.flag);
    this.count = n;
    for (const v of this.pool) v.group.visible = false;
  }

  clear() {
    for (const f of this.floats) {
      for (const v of [f.driver, f.rider]) this.g.add(v.group);
      f.body?.g.traverse((o) => o.geometry?.dispose());
      f.body?.g.removeFromParent();
    }
    this.floats = [];
    this.others = [];
    if (this.flag) this.flag.visible = false;
    for (const v of this.pool) v.group.visible = false;
  }

  // « La grande parade » part aussitôt si personne ne regarde le défilé en cours ; sinon elle le suit.
  call() {
    this.grand = true;
    if (this.pause) return true;
    if (this.near(60)) return false;
    this.clear();
    this.name = null;
    this.pause = 1;
    return true;
  }
  // Un joueur est-il près de l'arche de départ ?
  aside(d) { const at = this.spot(0); return this.walkers().some(({ walk }) => !walk.course && Math.hypot(walk.pos.x - at.x, walk.pos.z - at.z) < d); }
  // Un joueur est-il à moins de « d » mètres d'un char ?
  near(d) { return this.floats.length > 0 && this.walkers().some(({ walk }) => !walk.course && (this.heard = this.nearest(walk.pos)).d < d); }
  // La voiture la plus proche d'un point, pour la musique et les saluts.
  nearest(p) {
    let best = null, d = Infinity;
    for (const f of this.floats) if (f.body?.g.visible) { const k = Math.hypot(f.body.g.position.x - p.x, f.body.g.position.z - p.z); if (k < d) (d = k, best = f.body.g.position); }
    return { d, at: best };
  }
  spot(s) {
    const at = this.path.at(this.back ? this.path.total - s : s);
    return this.back ? { x: at.x, z: at.z, ry: at.ry + Math.PI } : at;
  }

  // Les grandes arches, d'où les chars sortent et où ils disparaissent.
  buildEnds() {
    const ends = group(this.g);
    for (const at of [this.paths[0].at(0), ...this.paths.map((p) => p.at(p.total))]) {
      const g = group(ends, at.x, 0, at.z, at.ry);
      for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI; put(g, ball(0.55, 14, 10), shiny(COLORS[i % 6]), [Math.cos(a) * 2.9, 1.2 + Math.sin(a) * 5.4, 0]); }
      for (const q of [-1, 1]) (put(g, ball(0.6, 14, 10), shiny(COLORS[1]), [q * 2.95, 0.5, 0]), put(g, new THREE.OctahedronGeometry(0.5), glow('#ffd23f', 1.2, 2.8), [q * 2.9, 1.9, 0.55]));
      for (const turn of [0, Math.PI]) {
        const sign = board('Le défilé', '#7c5cd6', 4, 0.9);
        sign.position.set(at.x + Math.sin(at.ry + turn) * 0.6, 6.1, at.z + Math.cos(at.ry + turn) * 0.6);
        sign.rotation.y = at.ry + turn;
        this.g.add(sign);
      }
      for (const q of [-1, 1]) this.game.addSolid({ x: at.x + Math.cos(at.ry) * q * 2.95, z: at.z - Math.sin(at.ry) * q * 2.95, r: 0.6 });
    }
    bake(ends);
    applyStyle(this.g);
  }

  buildCrowd(free) {
    this.crowd = [];
    for (const path of this.paths) for (let s = 6; s < path.total - 6; s += 7) for (const w of [-1, 1]) {
      const q = s + (w > 0 ? 2 : 0) + Math.random() * 1.5, at = path.at(q), far = 3.9 + Math.random() * 0.9, x = at.x + Math.cos(at.ry) * w * far, z = at.z - Math.sin(at.ry) * w * far;
      if (!free(x, z, 0.55) || surTrajet(x, z, 3.2) || this.crowd.some((o) => near(o, { x, z }, 4))) continue;
      this.crowd.push({ v: actor(this.g, x, z, at.ry - w * Math.PI / 2, Math.random() < 0.3 ? 0.78 : 1.02), x, z, ry: at.ry - (w * Math.PI) / 2, pose: pick(['wave', 'cheer', 'clap', 'dance']) });
    }
  }

  update(dt, time) {
    const { floats, walkers } = this, people = walkers(), seen = (x, z, d) => people.some(({ walk }) => !walk.course && Math.hypot(walk.pos.x - x, walk.pos.z - z) < d);
    if (this.pause > 0) {
      if ((this.pause -= dt) <= 0) {
        const grand = this.grand;
        this.pause = 0;
        this.grand = false;
        this.launch(grand);
        this.onStart?.(grand ? 'La grande parade' : this.name, this.count, grand);
      }
    } else {
      this.t += dt;
      const head = this.t * SPEED;
      for (const f of floats) this.stepFloat(f, head - f.gap, dt, time, seen, people);
      const lead = head >= 0 && head <= this.path.total ? this.spot(head) : null;
      this.flag.visible = Boolean(lead) && seen(lead.x, lead.z, 85);
      if (lead) (this.flag.position.set(lead.x + Math.sin(lead.ry) * 0.12, Math.abs(Math.sin(time * 6)) * 0.03, lead.z + Math.cos(lead.ry) * 0.12), (this.flag.rotation.y = lead.ry));
      for (const o of this.others) {
        const s = head - o.gap, on = s >= 0 && s <= this.path.total;
        const at = on && this.spot(s), x = at && at.x + Math.cos(at.ry) * o.side, z = at && at.z - Math.sin(at.ry) * o.side;
        o.v.group.visible = Boolean(on) && seen(x, z, 85);
        if (!o.v.group.visible) continue;
        o.v.detail(!seen(x, z, 26));
        o.v.group.position.set(x, 0, z);
        o.v.group.rotation.y = at.ry;
        if (o.kind === 'porte') (poses.march(o.v, time), o.v.arms[o.side > 0 ? 1 : 0].rotation.set(-0.9, 0, o.side > 0 ? 0.15 : -0.15));
        else if (o.kind === 'tete') (poses.march(o.v, time), o.side > 0 && o.v.arms[1].rotation.set(-0.2, 0, 2.5 + Math.sin(time * 7) * 0.3));
        else (poses.dance(o.v, time), (o.v.group.rotation.y = at.ry + Math.sin(time * 2 + o.gap) * 0.7));
        this.push(people, x, z, 0.65);
      }
      if (floats.length && Math.random() < dt * 2.5) {
        const f = pick(floats);
        if (f.body?.g.visible && seen(f.body.g.position.x, f.body.g.position.z, 60)) this.game.confetti.burst(f.body.g.position.clone().setY(5), 14, 4, 0.5);
      }
      if (head - this.long > this.path.total) {
        this.clear();
        this.pause = 7;
        this.name = null;
        this.onEnd?.();
      }
    }
    this.stepCrowd(time, seen, people);
    this.clearWay(dt);
  }

  stepFloat(f, s, dt, time, seen, people) {
    const inside = s > -1 && s < this.path.total + 1;
    // Le char se fabrique juste avant sa sortie : jamais plusieurs à la fois.
    if (!f.body && s > -6 && s < this.path.total) {
      f.body = buildFloat(this.g, f.kind, f.color, f.second);
      for (const [v, x, y, z] of [[f.driver, -0.35, 0.68, 1.82], [f.rider, 0, 1.12, 0.75]]) {
        f.body.g.add(v.group);
        v.group.position.set(x, y, z);
        v.group.rotation.set(0, 0, 0);
        v.group.visible = true;
      }
    }
    if (!f.body) return;
    const { g, moving, motion, wheels, base } = f.body, at = this.spot(Math.max(0, Math.min(this.path.total, s)));
    g.visible = inside;
    if (!inside) return;
    g.position.set(at.x, 0, at.z);
    g.rotation.y += Math.atan2(Math.sin(at.ry - g.rotation.y), Math.cos(at.ry - g.rotation.y)) * (f.out ? Math.min(1, 2.2 * dt) : 1);
    f.out = true;
    // Il grandit en sortant de son arche et rapetisse dans l'autre.
    g.scale.setScalar(0.001 + THREE.MathUtils.smoothstep(Math.min(s + 1, this.path.total + 1 - s), 0, 4.5));
    if (!seen(at.x, at.z, 110)) return;
    for (const w of wheels) w.rotation.x += (SPEED * dt) / 0.42;
    if (motion === 'tour') moving.rotation.y = time * 0.5;
    else if (motion === 'balance') moving.rotation.set(0, Math.sin(time * 0.9 + f.gap) * 0.16, Math.sin(time * 1.8 + f.gap) * 0.045);
    else moving.position.y = base + Math.abs(Math.sin(time * 2.2 + f.gap)) * 0.16;
    const d = f.driver, r = f.rider, turn = Math.sin(time * 1.3 + f.gap) * 0.14;
    d.legs[0].rotation.x = d.legs[1].rotation.x = -1.45;
    d.arms[0].rotation.set(-1.15 + turn, 0, 0.16);
    // De temps en temps, le conducteur lâche une main pour saluer.
    if (Math.sin(time * 0.5 + f.gap) > 0.55) d.arms[1].rotation.set(-0.2, 0, 2.5 + Math.sin(time * 8) * 0.3);
    else d.arms[1].rotation.set(-1.15 - turn, 0, -0.16);
    (Math.floor(time / 5 + f.gap) % 3 ? poses.wave : poses.dance)(r, time);
    r.group.position.y = 1.12;
    r.group.rotation.y = Math.sin(time * 0.6 + f.gap) * 0.9;
    // On ne traverse ni la voiture ni le plateau.
    const sin = Math.sin(g.rotation.y), cos = Math.cos(g.rotation.y);
    for (const k of [2.6, 0.2, -2.3]) this.push(people, at.x + sin * k, at.z + cos * k, 1.75);
  }

  push(people, x, z, r) {
    for (const { walk } of people) {
      if (walk.course || walk.pos.y > 3) continue;
      const dx = walk.pos.x - x, dz = walk.pos.z - z, d = Math.hypot(dx, dz);
      if (d < r && d > 0.01) { walk.pos.x = x + (dx / d) * r; walk.pos.z = z + (dz / d) * r; }
    }
  }

  // Un char arrive-t-il sur ce point ? « ahead » mètres devant lui, on attend qu'il passe.
  coming(x, z, ahead = 10, side = 3.4) {
    for (const f of this.floats) {
      const g = f.body?.g;
      if (!g?.visible) continue;
      const dx = x - g.position.x, dz = z - g.position.z, sin = Math.sin(g.rotation.y), cos = Math.cos(g.rotation.y), along = dx * sin + dz * cos;
      if (along > -5.5 && along < ahead && Math.abs(dx * cos - dz * sin) < side) return true;
    }
    return false;
  }
  // Un promeneur surpris sur le passage d'un char s'écarte sur le côté et attend. Vrai : il ne marche plus.
  makeWay(at, dt) {
    for (const f of this.floats) {
      const g = f.body?.g;
      if (!g?.visible) continue;
      const dx = at.x - g.position.x, dz = at.y - g.position.z, sin = Math.sin(g.rotation.y), cos = Math.cos(g.rotation.y), along = dx * sin + dz * cos, side = dx * cos - dz * sin;
      if (along < -5 || along > 8 || Math.abs(side) > 3.5) continue;
      if (Math.abs(side) < 2.8) {
        const way = (side < 0 ? -1 : 1) * 2 * dt;
        at.x += cos * way;
        at.y -= sin * way;
      }
      return true;
    }
    return false;
  }
  // Nul ne se laisse traverser : qui est sur le passage d'un char ou de ses danseurs glisse de côté, et
  // reprend sa place ensuite. Chacun garde son animation ; seul son écart est ajouté.
  // Le point du trajet le plus proche, la direction du bord et la distance qui nous en sépare.
  edge(x, z) {
    let best = null, far = Infinity;
    for (let k = 0; k <= this.path.total; k += 0.75) {
      const a = this.path.at(k), d = Math.hypot(x - a.x, z - a.z);
      if (d < far) (far = d), (best = a);
    }
    // Près de l'axe, la perpendiculaire au trajet ; plus loin, le chemin le plus court pour s'en éloigner.
    const cos = Math.cos(best.ry), sin = Math.sin(best.ry), side = (x - best.x) * cos - (z - best.z) * sin, way = side < 0 ? -1 : 1, sure = far > 1.5;
    return { x: best.x, z: best.z, nx: sure ? (x - best.x) / far : cos * way, nz: sure ? (z - best.z) / far : -sin * way, d: sure ? far : Math.abs(side) };
  }
  clearWay(dt) {
    const boxes = [];
    // Les danseurs d'abord, les chars ensuite : ce sont eux qui ont le dernier mot.
    for (const o of this.others) if (o.v.group.visible) boxes.push([o.v.group, -0.9, 1.8, 0.85]);
    for (const { body } of this.floats) if (body?.g.visible && body.g.scale.x > 0.5) boxes.push([body.g, -4.1, 7.5, 2.15]);
    const mine = new Set(this.pool);
    for (const v of everyone) {
      const q = v.group, e = this.shifted.get(v);
      if (mine.has(v) || !q.parent || (!e && !boxes.length)) continue;
      const { 0: pc, 4: tx, 6: tz, 8: ps, 12: ox, 14: oz } = q.parent.matrixWorld.elements, size = pc * pc + ps * ps, flat = size > 0.05 && Math.abs(tx) + Math.abs(tz) < 0.02; // le décor qui le porte peut être ailleurs, et tourné
      // La vraie place : celle que son propre programme lui donne, sans notre écart.
      const moved = !e || q.position.x !== e.px || q.position.z !== e.pz, hx = moved ? q.position.x : e.hx, hz = moved ? q.position.z : e.hz, X = pc * hx + ps * hz + ox, Z = pc * hz - ps * hx + oz;
      if (!e && (!q.visible || q.position.y > 0.6 || boxes.every(([g]) => Math.abs(g.position.x - X) > 12 || Math.abs(g.position.z - Z) > 12))) continue;
      // On s'écarte droit vers le bord de l'allée, du côté où l'on se tient déjà : personne ne traverse devant un char.
      let wx = 0, wz = 0;
      if (flat) {
        let want = 0, edge = null;
        for (const [g, back, front, wide] of boxes) {
          const sin = Math.sin(g.rotation.y), cos = Math.cos(g.rotation.y), dx = X - g.position.x, dz = Z - g.position.z, along = dx * sin + dz * cos;
          if (along < back || along > front || Math.abs(dx * cos - dz * sin) > wide + 0.5) continue;
          edge ??= this.edge(X, Z);
          const lane = (g.position.x - edge.x) * edge.nx + (g.position.z - edge.z) * edge.nz; // où passe celui-ci, de notre côté
          want = Math.max(want, Math.min(3.4, Math.max(0, lane) + wide + 0.25));
        }
        if (edge && want > edge.d) (wx = edge.nx * (want - edge.d)), (wz = edge.nz * (want - edge.d));
      }
      const o = e ?? { x: 0, z: 0 }, left = Math.hypot(wx - o.x, wz - o.z), step = Math.min(1, ((wx || wz ? 4.6 : 1.1) * dt) / Math.max(left, 0.001));
      o.x += (wx - o.x) * step;
      o.z += (wz - o.z) * step;
      // Dans un virage serré, le flanc du char balaie plus large que son trajet : il repousse qui le touche.
      if (flat) for (const [g, back, , wide] of boxes) {
        if (back > -2) continue;
        const sin = Math.sin(g.rotation.y), cos = Math.cos(g.rotation.y), dx = X + o.x - g.position.x, dz = Z + o.z - g.position.z, side = dx * cos - dz * sin, lack = wide - 0.4 - Math.abs(side);
        if (lack <= 0 || Math.abs(dx * sin + dz * cos) > 4.7) continue;
        const by = Math.min(lack, 0.4) * (side < 0 ? -1 : 1);
        o.x += cos * by;
        o.z -= sin * by;
      }
      q.position.x = hx + (pc * o.x - ps * o.z) / (size || 1);
      q.position.z = hz + (ps * o.x + pc * o.z) / (size || 1);
      if (Math.hypot(o.x, o.z) < 0.01 && !wx && !wz) { this.shifted.delete(v); continue; }
      Object.assign(o, { hx, hz, px: q.position.x, pz: q.position.z });
      this.shifted.set(v, o);
    }
  }
  stepCrowd(time, seen, people) {
    for (const o of this.crowd) {
      const show = (o.v.group.visible = seen(o.x, o.z, 65));
      if (!show) continue;
      o.v.detail(!seen(o.x, o.z, 26));
      this.push(people, o.x, o.z, 0.5);
      const n = this.pause ? { d: 99 } : this.nearest(o), g = o.v.group;
      if (n.d < 15) {
        const to = Math.atan2(n.at.x - o.x, n.at.z - o.z);
        g.rotation.y += Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y)) * 0.08;
        poses[o.pose](o.v, time);
      } else {
        poses.stand(o.v);
        g.position.y = 0;
        g.rotation.y = o.ry + Math.sin(time * 0.35 + o.x) * 0.35;
      }
    }
  }
}
