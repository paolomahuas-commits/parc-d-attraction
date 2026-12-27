// Les lots : huit familles, au choix sur chaque stand. Chaque objet mesure environ une unité de haut
// et repose sur son origine, comme une peluche assise.
import { THREE, mat, mesh } from '../core.js';
import { ball, box, cyl, metal, glow, plush, rand, PLUSH_KINDS, PLUSH_NAMES } from './kit.js';

const any = (list) => list[Math.floor(rand() * list.length)];
const made = new Map();
const tone = (color, rough = 0.6) => {
  const key = `${color}/${rough}`;
  if (!made.has(key)) made.set(key, mat(color, { rough }));
  return made.get(key);
};

// ---------- Les objets qui ne sont pas des peluches ----------
// Chaque recette reçoit « add(forme, couleur, place, options) » et sa couleur principale.
const ITEMS = {
  voiture: ['une petite voiture', ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffb52e'], (add, c) => {
    add(box(0.82, 0.24, 0.46, 0.1), c, [0, 0.3, 0]);
    add(box(0.42, 0.22, 0.42, 0.09), c, [-0.05, 0.5, 0]);
    add(box(0.3, 0.13, 0.44, 0.04), '#bfe8ff', [-0.04, 0.52, 0]);
    for (const x of [-0.28, 0.28]) for (const z of [-0.25, 0.25]) {
      add(cyl(0.14, 0.14, 0.09, 18), '#26242c', [x, 0.14, z], { rot: [Math.PI / 2, 0, 0] });
      add(cyl(0.06, 0.06, 0.1, 12), '#e8eef5', [x, 0.14, z], { rot: [Math.PI / 2, 0, 0] });
    }
  }],
  fusee: ['une fusée', ['#fbf7f0', '#8fe0ff', '#ffd9ec'], (add, c) => {
    add(cyl(0.18, 0.2, 0.55, 20), c, [0, 0.42, 0]);
    add(new THREE.ConeGeometry(0.18, 0.32, 20), '#e2475f', [0, 0.85, 0]);
    add(ball(0.075, 12, 10), '#3f7fd8', [0, 0.52, 0.17], { scale: [1, 1, 0.5] });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      add(box(0.04, 0.26, 0.18, 0.015), '#e2475f', [Math.sin(a) * 0.24, 0.16, Math.cos(a) * 0.24], { rot: [0, a, 0] });
    }
  }],
  robot: ['un robot', ['#9aa8bc', '#5cc4ff', '#ffb52e', '#8fd14f'], (add, c) => {
    add(box(0.42, 0.4, 0.3, 0.07), c, [0, 0.36, 0]);
    add(box(0.34, 0.26, 0.28, 0.07), c, [0, 0.72, 0]);
    for (const s of [-1, 1]) {
      add(ball(0.05, 10, 8), '#ffd34a', [s * 0.08, 0.74, 0.14]);
      add(box(0.1, 0.3, 0.12, 0.04), '#5a6478', [s * 0.28, 0.36, 0]);
      add(box(0.13, 0.16, 0.18, 0.04), '#5a6478', [s * 0.11, 0.08, 0]);
    }
    add(cyl(0.015, 0.015, 0.12, 8), '#5a6478', [0, 0.9, 0]);
    add(ball(0.045, 10, 8), '#e2475f', [0, 0.98, 0]);
    add(box(0.2, 0.1, 0.02, 0.01), '#26242c', [0, 0.38, 0.155]);
  }],
  cube: ['un cube à lettres', ['#ff7ab8', '#5cc4ff', '#8fd14f', '#ffd34a'], (add, c) => {
    add(box(0.56, 0.56, 0.56, 0.07), c, [0, 0.29, 0]);
    for (const [x, y, w, h] of [[-0.09, 0.29, 0.07, 0.34], [0.09, 0.29, 0.07, 0.34], [0, 0.31, 0.2, 0.07], [0, 0.45, 0.2, 0.07]]) add(box(w, h, 0.03, 0.01), '#fff8f0', [x, y, 0.285]);
  }],
  canardBain: ['un canard de bain', ['#ffd23f', '#ff7ab8', '#5cc4ff'], (add, c) => {
    add(ball(0.3, 20, 16), c, [0, 0.24, 0], { scale: [1, 0.8, 1.2] });
    add(ball(0.19, 18, 14), c, [0, 0.62, 0.17]);
    add(new THREE.ConeGeometry(0.08, 0.17, 12), '#ff8a2e', [0, 0.6, 0.38], { rot: [Math.PI / 2, 0, 0], scale: [1.4, 1, 0.55] });
    for (const s of [-1, 1]) add(ball(0.032, 8, 6), '#1d2150', [s * 0.09, 0.67, 0.32]);
    add(new THREE.ConeGeometry(0.11, 0.24, 10), c, [0, 0.36, -0.36], { rot: [-0.9, 0, 0] });
  }],
  ballon: ['un ballon', ['#e2475f', '#3f7fd8', '#2fbf6a'], (add, c) => {
    add(ball(0.34, 24, 18), c, [0, 0.35, 0]);
    add(new THREE.TorusGeometry(0.34, 0.035, 8, 36), '#fff8f0', [0, 0.35, 0], { rot: [Math.PI / 2, 0, 0.3] });
    add(new THREE.TorusGeometry(0.34, 0.035, 8, 36), '#ffd34a', [0, 0.35, 0], { rot: [0, 0.6, 0] });
  }],
  train: ['une locomotive', ['#2fbf6a', '#e2475f', '#3f7fd8'], (add, c) => {
    add(box(0.8, 0.12, 0.38, 0.04), '#26242c', [0, 0.2, 0]);
    add(cyl(0.17, 0.17, 0.46, 18), c, [0.14, 0.43, 0], { rot: [0, 0, Math.PI / 2] });
    add(box(0.3, 0.46, 0.38, 0.05), c, [-0.25, 0.49, 0]);
    add(box(0.38, 0.08, 0.44, 0.03), '#ffd34a', [-0.25, 0.76, 0]);
    add(cyl(0.085, 0.055, 0.2, 14), '#26242c', [0.26, 0.68, 0]);
    for (const x of [-0.27, 0, 0.27]) for (const z of [-0.2, 0.2]) add(cyl(0.11, 0.11, 0.07, 16), '#ffd34a', [x, 0.11, z], { rot: [Math.PI / 2, 0, 0] });
  }],
  toupie: ['une toupie', ['#8b4fc4', '#ff7a45', '#12a89a'], (add, c) => {
    add(new THREE.ConeGeometry(0.33, 0.4, 24), c, [0, 0.2, 0], { rot: [Math.PI, 0, 0] });
    add(cyl(0.33, 0.33, 0.1, 24), '#ffd34a', [0, 0.45, 0]);
    add(new THREE.ConeGeometry(0.3, 0.2, 24), c, [0, 0.6, 0]);
    add(cyl(0.035, 0.035, 0.24, 10), '#8a5630', [0, 0.8, 0]);
  }],

  cupcake: ['un cupcake', ['#ff7ab8', '#8b4fc4', '#5cc4ff', '#fff0dc'], (add, c) => {
    add(cyl(0.3, 0.22, 0.32, 16), '#c98a55', [0, 0.17, 0]);
    add(ball(0.31, 20, 14), c, [0, 0.4, 0], { scale: [1, 0.55, 1] });
    add(ball(0.22, 18, 12), c, [0, 0.55, 0], { scale: [1, 0.65, 1] });
    add(ball(0.12, 14, 10), c, [0, 0.68, 0], { scale: [1, 0.8, 1] });
    add(ball(0.085, 14, 10), '#e2475f', [0, 0.8, 0]);
  }],
  donut: ['un donut', ['#ff7ab8', '#6b3a22', '#fff0dc', '#8fd14f'], (add, c) => {
    add(new THREE.TorusGeometry(0.27, 0.15, 14, 30), '#e2b070', [0, 0.42, 0]);
    add(new THREE.TorusGeometry(0.27, 0.135, 12, 30), c, [0, 0.42, 0.045]);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      add(box(0.07, 0.022, 0.022, 0.008), ['#ffd34a', '#5cc4ff', '#fff8f0', '#e2475f'][i % 4], [Math.cos(a) * 0.27, 0.42 + Math.sin(a) * 0.27, 0.18], { rot: [0, 0, a * 3] });
    }
  }],
  partGateau: ['une part de gâteau', ['#ff9fb4', '#6b3a22', '#ffe27a'], (add, c) => {
    const slice = (h) => new THREE.CylinderGeometry(0.5, 0.5, h, 12, 1, false, -0.52, 1.04).translate(0, 0, -0.25);
    add(slice(0.16), '#f2cf8f', [0, 0.09, 0]);
    add(slice(0.08), c, [0, 0.21, 0]);
    add(slice(0.16), '#f2cf8f', [0, 0.33, 0]);
    add(slice(0.07), c, [0, 0.445, 0]);
    add(ball(0.085, 14, 10), '#e2475f', [0, 0.55, 0.1]);
  }],
  macaron: ['un macaron', ['#ff9fb4', '#b7e27a', '#cbb8f0', '#ffd27a'], (add, c) => {
    for (const y of [0.15, 0.43]) add(ball(0.34, 22, 14), c, [0, y, 0], { scale: [1, 0.42, 1] });
    add(cyl(0.31, 0.31, 0.11, 22), '#fff0dc', [0, 0.29, 0]);
  }],
  gateauFete: ['un gâteau d’anniversaire', ['#ff9fb4', '#8fe0ff', '#fff0dc'], (add, c) => {
    add(cyl(0.38, 0.38, 0.26, 26), c, [0, 0.15, 0]);
    add(cyl(0.27, 0.27, 0.2, 24), '#fff0dc', [0, 0.38, 0]);
    for (let i = 0; i < 12; i++) add(ball(0.05, 8, 6), '#e2475f', [Math.cos(i / 12 * 6.283) * 0.34, 0.29, Math.sin(i / 12 * 6.283) * 0.34]);
    for (const x of [-0.11, 0, 0.11]) {
      add(cyl(0.022, 0.022, 0.2, 8), '#5cc4ff', [x, 0.58, 0]);
      add(new THREE.ConeGeometry(0.035, 0.09, 8), '#ffb52e', [x, 0.73, 0]);
    }
  }],
  eclair: ['un éclair', ['#6b3a22', '#c98a55', '#ff9fb4'], (add, c) => {
    add(new THREE.CapsuleGeometry(0.16, 0.5, 6, 16), '#e2b070', [0, 0.18, 0], { rot: [0, 0, Math.PI / 2] });
    add(new THREE.CapsuleGeometry(0.13, 0.48, 6, 16), c, [0, 0.27, 0], { rot: [0, 0, Math.PI / 2] });
  }],

  burger: ['un burger', ['#e2a54f'], (add, c) => {
    add(cyl(0.34, 0.32, 0.14, 24), c, [0, 0.08, 0]);
    add(cyl(0.37, 0.37, 0.09, 24), '#6b3a22', [0, 0.2, 0]);
    add(box(0.56, 0.035, 0.56, 0.01), '#ffd23f', [0, 0.265, 0]);
    add(cyl(0.4, 0.4, 0.05, 14), '#59b852', [0, 0.31, 0]);
    add(cyl(0.33, 0.33, 0.05, 24), '#e2475f', [0, 0.355, 0]);
    add(ball(0.36, 22, 14), c, [0, 0.4, 0], { scale: [1, 0.62, 1] });
    for (let i = 0; i < 9; i++) add(ball(0.022, 6, 5), '#fff0dc', [Math.cos(i * 2.4) * (0.07 + (i % 3) * 0.07), 0.6 - (i % 3) * 0.022, Math.sin(i * 2.4) * (0.07 + (i % 3) * 0.07)]);
  }],
  pizza: ['une part de pizza', ['#ffd23f'], (add, c) => {
    add(new THREE.ConeGeometry(0.38, 0.72, 3), c, [0, 0.42, 0], { rot: [Math.PI, 0, 0], scale: [1, 1, 0.18] });
    add(new THREE.CapsuleGeometry(0.08, 0.6, 4, 10), '#c98a55', [0, 0.8, 0], { rot: [0, 0, Math.PI / 2] });
    for (const [x, y] of [[-0.12, 0.66], [0.13, 0.62], [0, 0.46], [0.02, 0.27]]) add(cyl(0.07, 0.07, 0.03, 14), '#c8323f', [x, y, 0.08], { rot: [Math.PI / 2, 0, 0] });
  }],
  glace: ['une glace', ['#ff9fb4', '#b7e27a', '#8b5a3a', '#fff0dc'], (add, c) => {
    add(new THREE.ConeGeometry(0.2, 0.52, 16), '#d99a5b', [0, 0.26, 0], { rot: [Math.PI, 0, 0] });
    add(ball(0.23, 18, 14), c, [0, 0.58, 0]);
    add(ball(0.18, 18, 14), '#fff0dc', [0, 0.82, 0]);
    add(ball(0.06, 10, 8), '#e2475f', [0, 1, 0]);
  }],
  pomme: ['une pomme d’amour', ['#d8232f'], (add, c) => {
    add(ball(0.3, 22, 18), c, [0, 0.31, 0]);
    add(cyl(0.028, 0.028, 0.46, 10), '#d99a5b', [0, 0.76, 0]);
  }],
  pasteque: ['une tranche de pastèque', ['#f0485c'], (add, c) => {
    add(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 28, 1, false, -Math.PI / 2, Math.PI), c, [0, 0.48, 0], { rot: [Math.PI / 2, 0, 0] });
    add(new THREE.TorusGeometry(0.455, 0.055, 10, 30, Math.PI), '#2f9a4a', [0, 0.48, 0], { rot: [0, 0, Math.PI] });
    for (const [x, y] of [[-0.2, 0.34], [0, 0.22], [0.2, 0.34], [-0.08, 0.38], [0.1, 0.39]]) add(ball(0.024, 8, 6), '#26242c', [x, y, 0.085], { scale: [0.7, 1.3, 0.5] });
  }],
  frites: ['des frites', ['#e2475f'], (add, c) => {
    add(cyl(0.26, 0.18, 0.4, 4), c, [0, 0.2, 0], { rot: [0, Math.PI / 4, 0] });
    for (let i = 0; i < 16; i++) add(box(0.055, 0.34, 0.055, 0.012), '#ffd23f', [((i % 4) - 1.5) * 0.085, 0.52 + (i % 3) * 0.05, (Math.floor(i / 4) - 1.5) * 0.065], { rot: [(i % 5 - 2) * 0.07, 0, (i % 3 - 1) * 0.12] });
  }],
  fraise: ['une fraise', ['#e8323f'], (add, c) => {
    add(new THREE.ConeGeometry(0.31, 0.6, 22), c, [0, 0.32, 0], { rot: [Math.PI, 0, 0] });
    add(ball(0.31, 22, 14), c, [0, 0.58, 0], { scale: [1, 0.55, 1] });
    for (let i = 0; i < 6; i++) add(new THREE.ConeGeometry(0.06, 0.22, 8), '#2f9a4a', [Math.cos(i) * 0.12, 0.74, Math.sin(i) * 0.12], { rot: [Math.sin(i) * 1.2, 0, -Math.cos(i) * 1.2] });
    for (let i = 0; i < 16; i++) add(ball(0.018, 6, 5), '#ffd34a', [Math.sin(i * 2.4) * (0.3 - (i % 4) * 0.055), 0.6 - (i % 4) * 0.12, Math.cos(i * 2.4) * (0.3 - (i % 4) * 0.055)]);
  }],

  diamant: ['un diamant', ['#8fe0ff', '#ff9fd8', '#b7ffa0', '#d9b0ff'], (add, c) => {
    add(new THREE.ConeGeometry(0.34, 0.42, 8), c, [0, 0.22, 0], { rot: [Math.PI, 0, 0], shine: true });
    add(cyl(0.22, 0.34, 0.2, 8), c, [0, 0.53, 0], { shine: true });
  }],
  couronne: ['une couronne', ['#ffcf4a'], (add, c) => {
    add(cyl(0.32, 0.3, 0.24, 24, true), c, [0, 0.14, 0], { shine: true });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(new THREE.ConeGeometry(0.085, 0.26, 4), c, [Math.sin(a) * 0.29, 0.38, Math.cos(a) * 0.29], { shine: true });
      add(ball(0.05, 10, 8), i % 2 ? '#e2475f' : '#3f7fd8', [Math.sin(a) * 0.31, 0.15, Math.cos(a) * 0.31]);
    }
  }],
  pieces: ['des pièces d’or', ['#ffcf4a'], (add, c) => {
    for (const [x, z, n] of [[-0.18, 0.05, 6], [0.17, 0.02, 9], [0.02, -0.2, 4]]) for (let i = 0; i < n; i++) add(cyl(0.16, 0.16, 0.055, 20), c, [x + (i % 2) * 0.014, 0.03 + i * 0.062, z], { shine: true });
  }],
  bague: ['une bague', ['#ffcf4a'], (add, c) => {
    add(new THREE.TorusGeometry(0.27, 0.06, 12, 36), c, [0, 0.34, 0], { shine: true });
    add(new THREE.OctahedronGeometry(0.16), '#8fe0ff', [0, 0.76, 0], { shine: true });
  }],
  coffre: ['un coffre au trésor', ['#8a5630'], (add, c) => {
    add(box(0.68, 0.32, 0.44, 0.03), c, [0, 0.17, 0]);
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.68, 18, 1, false, 0, Math.PI), c, [0, 0.33, 0], { rot: [0, 0, Math.PI / 2] });
    for (const x of [-0.24, 0.24]) add(box(0.06, 0.4, 0.47, 0.01), '#ffcf4a', [x, 0.22, 0]);
    add(box(0.11, 0.13, 0.04, 0.01), '#ffcf4a', [0, 0.32, 0.23]);
  }],
  etoile: ['une étoile d’or', ['#ffd34a'], (add, c) => {
    add(ball(0.19, 14, 10), c, [0, 0.5, 0], { scale: [1, 1, 0.55], shine: true });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      add(new THREE.ConeGeometry(0.14, 0.34, 4), c, [Math.sin(a) * 0.28, 0.5 + Math.cos(a) * 0.28, 0], { rot: [0, 0, -a], scale: [1, 1, 0.6], shine: true });
    }
  }],

  alien: ['un extraterrestre', ['#7bd45a', '#8b6fe0', '#43c4c0'], (add, c) => {
    add(ball(0.22, 18, 14), c, [0, 0.24, 0], { scale: [1, 1.1, 0.9] });
    add(ball(0.3, 20, 16), c, [0, 0.66, 0], { scale: [1.1, 0.9, 1] });
    for (const s of [-1, 1]) {
      add(ball(0.09, 14, 10), '#1d1a22', [s * 0.13, 0.68, 0.27], { scale: [1, 1.3, 0.6] });
      add(cyl(0.015, 0.015, 0.2, 8), c, [s * 0.14, 0.98, 0], { rot: [0, 0, -s * 0.35] });
      add(ball(0.055, 10, 8), '#ffd34a', [s * 0.18, 1.08, 0]);
    }
  }],
  planete: ['une planète', ['#ff9a45', '#5cc4ff', '#b06ae8'], (add, c) => {
    add(ball(0.3, 24, 18), c, [0, 0.42, 0]);
    add(new THREE.TorusGeometry(0.46, 0.035, 8, 44), '#fff0c0', [0, 0.42, 0], { rot: [Math.PI / 2 - 0.35, 0, 0] });
  }],
  soucoupe: ['une soucoupe volante', ['#9aa8bc'], (add, c) => {
    add(ball(0.42, 26, 14), c, [0, 0.26, 0], { scale: [1, 0.32, 1] });
    add(ball(0.2, 18, 12), '#8fe0ff', [0, 0.38, 0]);
    for (let i = 0; i < 8; i++) add(ball(0.045, 8, 6), i % 2 ? '#ffd34a' : '#ff7ab8', [Math.cos(i / 8 * 6.283) * 0.38, 0.24, Math.sin(i / 8 * 6.283) * 0.38]);
  }],
  astronaute: ['un astronaute', ['#fbf7f0'], (add, c) => {
    add(new THREE.CapsuleGeometry(0.18, 0.2, 6, 16), c, [0, 0.33, 0]);
    add(ball(0.24, 20, 16), c, [0, 0.72, 0]);
    add(ball(0.17, 18, 14), '#2a3560', [0, 0.72, 0.1], { scale: [1.1, 0.85, 0.8] });
    for (const s of [-1, 1]) {
      add(new THREE.CapsuleGeometry(0.065, 0.17, 4, 10), c, [s * 0.26, 0.36, 0], { rot: [0, 0, s * 0.6] });
      add(new THREE.CapsuleGeometry(0.085, 0.12, 4, 10), c, [s * 0.11, 0.1, 0]);
    }
    add(box(0.16, 0.1, 0.03, 0.01), '#e2475f', [0, 0.36, 0.18]);
  }],
  lune: ['un croissant de lune', ['#ffe9a8'], (add, c) => {
    add(new THREE.TorusGeometry(0.3, 0.13, 14, 30, Math.PI * 1.35), c, [0, 0.46, 0], { rot: [0, 0, 0.9] });
    add(ball(0.05, 10, 8), '#1d2150', [-0.3, 0.55, 0.13]);
  }],
  comete: ['une comète', ['#ffb52e', '#8fe0ff'], (add, c) => {
    add(ball(0.21, 18, 14), c, [0.14, 0.24, 0], { shine: true });
    for (let i = 1; i < 6; i++) add(ball(0.19 - i * 0.03, 12, 10), i % 2 ? '#fff0c0' : c, [0.14 - i * 0.13, 0.24 + i * 0.13, 0]);
  }],
};

function item(kind, color, scale) {
  const [, colors, build] = ITEMS[kind];
  const main = color ?? any(colors);
  const g = new THREE.Group();
  const add = (geometry, paint, pos, { shine, ...o } = {}) => {
    const material = shine ? (paint === '#ffcf4a' ? metal(paint) : glow(paint, 0.35, 0.6)) : tone(paint);
    return mesh(geometry, material, { parent: g, pos, ...o });
  };
  build(add, main);
  g.userData.color = main;
  g.scale.setScalar(scale);
  return g;
}

// ---------- Les familles ----------
const DOGS = ['#c8894f', '#f4eee6', '#3a2f2a', '#d9b48a', '#8a5a34', '#fdfdf9'];
const CATS = ['#f2a44a', '#8f95a3', '#2f2a35', '#f4eee6', '#c98a55', '#f7c9a0'];
export const FAMILIES = [
  { id: 'peluches', name: 'Peluches', kinds: PLUSH_KINDS },
  { id: 'chats', name: 'Chats', kinds: ['chat'], coats: CATS },
  { id: 'chiens', name: 'Chiens', kinds: ['chien'], coats: DOGS },
  { id: 'jouets', name: 'Jouets', kinds: ['voiture', 'fusee', 'robot', 'cube', 'canardBain', 'ballon', 'train', 'toupie'] },
  { id: 'gateaux', name: 'Gâteaux', kinds: ['cupcake', 'donut', 'partGateau', 'macaron', 'gateauFete', 'eclair'] },
  { id: 'nourriture', name: 'Nourriture', kinds: ['burger', 'pizza', 'glace', 'pomme', 'pasteque', 'frites', 'fraise'] },
  { id: 'tresors', name: 'Trésors', kinds: ['diamant', 'couronne', 'pieces', 'bague', 'coffre', 'etoile'] },
  { id: 'espace', name: 'Espace', kinds: ['alien', 'planete', 'soucoupe', 'astronaute', 'lune', 'comete'] },
];
export const family = (id) => FAMILIES.find((f) => f.id === id) ?? FAMILIES[0];

// Un lot de n'importe quelle sorte.
export function prize(kind, color, scale = 0.5) {
  if (ITEMS[kind]) return item(kind, color, scale);
  const toy = plush(kind, color, scale);
  return toy;
}

// Un lot au hasard dans une famille.
export function pickPrize(id, scale = 0.5) {
  const f = family(id), kind = any(f.kinds);
  return { kind, view: prize(kind, f.coats ? any(f.coats) : undefined, scale) };
}

export const prizeName = (kind) => ITEMS[kind]?.[0] ?? PLUSH_NAMES[kind] ?? 'un lot';
