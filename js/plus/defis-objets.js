// Les objets des défis : de petites figures en volume, faciles à reconnaître en plein vol.
import { THREE } from '../core.js';

const geo = {
  ball: new THREE.SphereGeometry(1, 18, 14),
  cone: new THREE.ConeGeometry(1, 2, 16),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  box: new THREE.BoxGeometry(1, 1, 1),
  ring: new THREE.TorusGeometry(1, 0.17, 10, 32),
  arc: new THREE.TorusGeometry(1, 0.26, 10, 24, Math.PI * 1.1),
  gem: new THREE.DodecahedronGeometry(1),
  rock: new THREE.IcosahedronGeometry(1),
  star: (() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    return new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15);
  })(),
};
const paints = new Map();
function paint(color, glow = 0.3) {
  const key = `${color}|${glow}`;
  if (!paints.has(key)) paints.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: glow }));
  return paints.get(key);
}
function part(g, shape, color, [x, y, z], scale = 1, rot, glow) {
  const m = new THREE.Mesh(geo[shape], paint(color, glow));
  m.position.set(x, y, z);
  if (Array.isArray(scale)) m.scale.set(...scale);
  else m.scale.setScalar(scale);
  if (rot) m.rotation.set(...rot);
  g.add(m);
  return m;
}
const eyes = (g, y, z, far = 0.16) => {
  for (const s of [-1, 1]) part(g, 'ball', '#1d2150', [s * far, y, z], 0.07, null, 0);
};

const MAKE = {
  anneau: (g, c = '#ffd23f') => part(g, 'ring', c, [0, 0, 0], 0.42, null, 0.7),
  cerceau: (g, c = '#ff6a2a') => {
    part(g, 'ring', c, [0, 0, 0], 0.75, null, 0.9);
    for (let i = 0; i < 8; i++) part(g, 'cone', '#ffd23f', [Math.cos((i / 8) * Math.PI * 2) * 0.86, Math.sin((i / 8) * Math.PI * 2) * 0.86, 0], [0.08, 0.13, 0.08], [0, 0, (i / 8) * Math.PI * 2 - Math.PI / 2], 1);
  },
  etoile: (g, c = '#ffd23f') => part(g, 'star', c, [0, 0, 0], 0.45, null, 0.8),
  pompon: (g, c = '#ff4f9a') => {
    part(g, 'ball', c, [0, 0, 0], 0.26);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, y = 1 - (i / 13) * 2, r = Math.sqrt(1 - y * y);
      part(g, 'ball', i % 3 ? c : '#fff4e4', [Math.cos(a) * r * 0.27, y * 0.27, Math.sin(a) * r * 0.27], 0.11);
    }
  },
  peluche: (g, c = '#c98a50') => {
    part(g, 'ball', c, [0, -0.14, 0], [0.26, 0.3, 0.22]);
    part(g, 'ball', c, [0, 0.24, 0], 0.22);
    for (const s of [-1, 1]) {
      part(g, 'ball', c, [s * 0.18, 0.43, 0], 0.09);
      part(g, 'ball', c, [s * 0.28, -0.06, 0.04], 0.1);
      part(g, 'ball', c, [s * 0.15, -0.42, 0.08], 0.11);
    }
    part(g, 'ball', '#f1d9b0', [0, 0.18, 0.19], 0.09);
    eyes(g, 0.29, 0.2, 0.08);
  },
  pepite: (g) => {
    part(g, 'gem', '#ffc531', [0, 0, 0], [0.34, 0.27, 0.3], [0.4, 0.7, 0], 0.55);
    part(g, 'gem', '#ffe27a', [0.22, 0.14, 0.08], 0.14, null, 0.8);
  },
  poutre: (g) => {
    part(g, 'box', '#8a5a30', [0, 0, 0], [2.4, 0.34, 0.34], null, 0.15);
    for (const s of [-0.9, 0, 0.9]) part(g, 'box', '#5a3a1e', [s, 0, 0], [0.12, 0.37, 0.37], null, 0.1);
  },
  roche: (g, c = '#8d8798') => part(g, 'rock', c, [0, 0, 0], [0.45, 0.36, 0.4], [0.5, 0.3, 0.2], 0.12),
  meteore: (g) => {
    part(g, 'rock', '#8a4a2a', [0, 0, 0], 0.38, [0.4, 0.2, 0], 0.4);
    part(g, 'cone', '#ff8a2a', [0, 0.5, -0.2], [0.26, 0.45, 0.26], [-0.4, 0, 0], 1.2);
    part(g, 'cone', '#ffd23f', [0, 0.62, -0.25], [0.13, 0.35, 0.13], [-0.4, 0, 0], 1.4);
  },
  comete: (g, c = '#8fe8ff') => {
    part(g, 'ball', c, [0, 0, 0], 0.22, null, 1.1);
    part(g, 'cone', c, [-0.5, 0.14, 0], [0.16, 0.45, 0.16], [0, 0, Math.PI / 2 - 0.27], 0.6);
  },
  luciole: (g, c = '#d8ff5a') => {
    part(g, 'ball', '#3a3050', [0, 0.05, 0], [0.09, 0.09, 0.13], null, 0);
    part(g, 'ball', c, [0, 0, -0.13], 0.13, null, 2.2);
    for (const s of [-1, 1]) part(g, 'ball', '#eef6ff', [s * 0.12, 0.14, 0], [0.12, 0.02, 0.07], [0, 0, s * 0.5], 0.8);
  },
  banane: (g) => {
    part(g, 'arc', '#ffd92e', [0, 0.1, 0], 0.4, [0, 0, Math.PI * 1.45], 0.45);
    part(g, 'ball', '#5a3a1e', [-0.36, -0.08, 0], 0.08);
  },
  tasse: (g, c = '#ff6fa8') => {
    part(g, 'cyl', c, [0, 0, 0], [0.34, 0.42, 0.34]);
    part(g, 'ring', c, [0.38, 0.02, 0], 0.17);
    part(g, 'cyl', '#6a3a22', [0, 0.215, 0], [0.29, 0.02, 0.29], null, 0.1);
    part(g, 'cyl', '#fff4e4', [0, -0.24, 0], [0.5, 0.04, 0.5]);
  },
  balle: (g, c = '#3f7fd8') => part(g, 'ball', c, [0, 0, 0], 0.32),
  boulet: (g) => part(g, 'ball', '#2a2438', [0, 0, 0], 0.34, null, 0.05),
  branche: (g) => {
    part(g, 'cyl', '#7a4e2a', [0, 0, 0], [0.11, 2, 0.11], [0, 0, Math.PI / 2], 0.15);
    for (let i = 0; i < 9; i++) part(g, 'ball', i % 2 ? '#3fae5a' : '#2f8f4a', [-0.85 + i * 0.21, 0.14 * (i % 3 - 1), 0.05], 0.15, null, 0.2);
  },
  fer: (g) => part(g, 'arc', '#d5dae4', [0, 0, 0], 0.4, [0, 0, -Math.PI * 0.05], 0.35),
  poisson: (g, c = '#ff8a3c') => {
    part(g, 'ball', c, [0, 0, 0], [0.34, 0.2, 0.12]);
    part(g, 'cone', c, [-0.42, 0, 0], [0.18, 0.14, 0.05], [0, 0, -Math.PI / 2]);
    part(g, 'ball', '#1d2150', [0.2, 0.06, 0.11], 0.04, null, 0);
  },
  main: (g) => {
    part(g, 'box', '#f3b98f', [0, 0, 0], [0.34, 0.36, 0.12]);
    for (let i = 0; i < 4; i++) part(g, 'box', '#f3b98f', [-0.13 + i * 0.087, 0.3, 0], [0.07, 0.26, 0.11]);
    part(g, 'box', '#f3b98f', [0.24, 0.02, 0], [0.07, 0.22, 0.11], [0, 0, -0.8]);
    part(g, 'box', '#3f7fd8', [0, -0.28, 0], [0.3, 0.2, 0.16]);
  },
  lapin: (g) => {
    part(g, 'ball', '#f4efe6', [0, -0.1, 0], [0.3, 0.27, 0.34]);
    part(g, 'ball', '#f4efe6', [0, 0.24, 0.2], 0.2);
    for (const s of [-1, 1]) part(g, 'ball', '#f4efe6', [s * 0.09, 0.56, 0.16], [0.06, 0.24, 0.05], [0, 0, -s * 0.2]);
    part(g, 'ball', '#ff8fbf', [0, 0.22, 0.4], 0.045);
    eyes(g, 0.29, 0.37, 0.09);
  },
  lettre: (g) => {
    part(g, 'box', '#fff7ef', [0, 0, 0], [0.62, 0.42, 0.06]);
    for (const s of [-1, 1]) part(g, 'box', '#c9b7a0', [s * 0.14, 0.05, 0.04], [0.38, 0.025, 0.01], [0, 0, -s * 0.55]);
    part(g, 'ball', '#e2475f', [0, -0.03, 0.05], 0.065);
  },
  canard: (g, c = '#ffcf2e') => {
    part(g, 'ball', c, [0, -0.08, 0], [0.34, 0.26, 0.4]);
    part(g, 'ball', c, [0, 0.24, 0.2], 0.19);
    part(g, 'cone', '#ff7a1c', [0, 0.2, 0.42], [0.08, 0.09, 0.08], [Math.PI / 2, 0, 0]);
    eyes(g, 0.3, 0.35, 0.08);
  },
  fantome: (g, c = '#e8f0ff') => {
    part(g, 'ball', c, [0, 0.12, 0], 0.3, null, 0.7);
    part(g, 'cyl', c, [0, -0.1, 0], [0.3, 0.42, 0.3], null, 0.7);
    for (let i = 0; i < 6; i++) part(g, 'cone', c, [Math.cos(i) * 0.2, -0.38, Math.sin(i) * 0.2], [0.1, 0.11, 0.1], [Math.PI, 0, 0], 0.7);
    eyes(g, 0.16, 0.29, 0.11);
  },
  pomme: (g, c = '#e2475f') => {
    part(g, 'ball', c, [0, 0, 0], [0.34, 0.31, 0.34]);
    part(g, 'cyl', '#5a3a1e', [0, 0.36, 0], [0.025, 0.16, 0.025]);
    part(g, 'ball', '#3fae5a', [0.14, 0.4, 0], [0.14, 0.03, 0.08]);
  },
  drapeau: (g, c = '#ff4f6a') => {
    part(g, 'cyl', '#d5dae4', [-0.3, -0.1, 0], [0.035, 0.95, 0.035]);
    part(g, 'box', c, [0.03, 0.2, 0], [0.62, 0.36, 0.04], null, 0.6);
  },
  bulle: (g) => {
    part(g, 'ball', '#8fd8ff', [0, 0, 0], 0.34, null, 0.45);
    part(g, 'ball', '#ffffff', [0.12, 0.14, 0.28], 0.08, null, 1.4);
  },
  coeur: (g) => {
    for (const s of [-1, 1]) part(g, 'ball', '#ff4f6a', [s * 0.14, 0.1, 0], 0.2, null, 0.6);
    part(g, 'cone', '#ff4f6a', [0, -0.16, 0], [0.31, 0.19, 0.2], [0, 0, Math.PI], 0.6);
  },
};

// Fabrique un objet ; « color » remplace sa couleur habituelle quand l'objet s'y prête.
export function prop(name, color) {
  const g = new THREE.Group();
  g.name = `defi-${name}`;
  (MAKE[name] ?? MAKE.balle)(g, color);
  return g;
}
