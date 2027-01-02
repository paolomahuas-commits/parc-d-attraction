// Ce que l'on sert au banquet : plats, garnitures, desserts, boissons et vaisselle, en petites maquettes.
import { THREE } from '../core.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group } from '../park/kit.js';

export const PLATS = [['Poulet rôti', 'poulet'], ['Tourte géante', 'tourte'], ['Poisson couronné', 'poisson'], ['Pizza du roi', 'pizza'], ['Soupe magique', 'soupe'], ['Hamburger médiéval', 'burger']];
export const GARNITURES = [['Frites croustillantes', 'frites'], ['Petits légumes', 'legumes'], ['Montagne de purée', 'puree'], ['Riz en étoile', 'riz'], ['Champignons', 'champignons'], ['Salade du jardin', 'salade']];
export const DESSERTS = [['Gâteau à étages', 'gateau'], ['Glace trois boules', 'glace'], ['Tarte aux fraises', 'tarte'], ['Flan tremblant', 'flan'], ['Tour de crêpes', 'crepes'], ['Beignets sucrés', 'beignets']];
export const BOISSONS = [['Jus de pomme', '#f2c04a'], ['Citronnade bleue', '#5fc8ff'], ['Chocolat chaud', '#6a3a1a'], ['Potion verte', '#5fd86a'], ['Lait à la fraise', '#ff9ac0'], ['Sirop d’étoiles', '#b88aff']];
export const VAISSELLES = [['Or', 'or'], ['Argent', 'argent'], ['Bois', 'bois'], ['Porcelaine bleue', 'bleue'], ['Arc-en-ciel', 'arc']];

const ARC = ['#ff5d8f', '#ffb52e', '#ffe45e', '#4fd08a', '#4fb4ff', '#9a6bff'], m = (c, r = 0.6) => paint(c, { rough: r });
export const metal = (v) => ({ or: paint('#ffc531', { rough: 0.25, metal: 0.7 }), argent: paint('#d4dae6', { rough: 0.2, metal: 0.8 }), bois: m('#a8713e', 0.9), bleue: m('#f4f8ff', 0.15), arc: m('#ffffff', 0.3) })[v];
// Chaque aliment tient dans un rond d'environ 0,2 m.
export function mets(kind) {
  const g = new THREE.Group(), roux = m('#c97a32', 0.45), vert = m('#3f9a4a'), blanc = m('#fff7ea');
  const faire = {
    poulet: () => { put(g, ball(0.16, 18, 13), roux, [0, 0.11, 0], null, [1, 0.8, 1.25]); for (const s of [-1, 1]) { put(g, ball(0.075, 12, 9), roux, [s * 0.11, 0.12, -0.12], null, [0.8, 1, 1.3]); put(g, cyl(0.016, 0.02, 0.12, 7), blanc, [s * 0.14, 0.16, -0.24], [-1.1, 0, 0]); put(g, ball(0.028), blanc, [s * 0.145, 0.19, -0.295]); put(g, ball(0.06, 10, 8), roux, [s * 0.15, 0.11, 0.06], null, [0.5, 0.8, 1.2]); } },
    tourte: () => { put(g, cyl(0.21, 0.17, 0.12, 24), m('#d9a354'), [0, 0.07, 0]); put(g, new THREE.SphereGeometry(0.2, 22, 8, 0, 6.283, 0, 1.57), m('#e8b866'), [0, 0.12, 0], null, [1, 0.42, 1]); for (let i = 0; i < 12; i++) put(g, ball(0.03, 8, 6), m('#d9a354'), [Math.sin(i * 0.524) * 0.2, 0.13, Math.cos(i * 0.524) * 0.2]); for (const a of [0, 1.57]) put(g, box(0.16, 0.02, 0.025, 0.008), m('#a86a2a'), [0, 0.205, 0], [0, a, 0]); },
    poisson: () => { put(g, ball(0.11, 18, 12), m('#6ab0d8', 0.25), [0, 0.09, 0], null, [0.65, 0.8, 1.9]); put(g, cone(0.09, 0.12, 4), m('#4a8ab8', 0.3), [0, 0.09, -0.24], [Math.PI / 2, 0, 0], [0.35, 1, 1.2]); for (const s of [-1, 1]) { put(g, ball(0.022), blanc, [s * 0.06, 0.12, 0.13]); put(g, ball(0.011), m('#201830'), [s * 0.075, 0.123, 0.14]); } for (let i = 0; i < 6; i++) put(g, cone(0.016, 0.055, 5), metal('or'), [Math.sin(i * 1.047) * 0.045, 0.19, 0.08 + Math.cos(i * 1.047) * 0.045]); for (const z of [-0.06, 0.02]) put(g, cyl(0.045, 0.045, 0.012, 14), m('#ffe45e'), [0.09, 0.1, z], [0, 0, 1.2]); },
    pizza: () => { put(g, cyl(0.23, 0.23, 0.03, 30), m('#e0a050'), [0, 0.03, 0]); put(g, cyl(0.2, 0.2, 0.03, 28), m('#f6cf5a'), [0, 0.042, 0]); for (let i = 0; i < 8; i++) put(g, cyl(0.03, 0.03, 0.02, 12), m('#d8412f'), [Math.sin(i * 2.4) * 0.05 * Math.sqrt(i + 1), 0.06, Math.cos(i * 2.4) * 0.05 * Math.sqrt(i + 1)]); for (let i = 0; i < 6; i++) put(g, ball(0.02, 7, 5), vert, [Math.cos(i * 1.9) * 0.13, 0.062, Math.sin(i * 1.9) * 0.13], null, [1.4, 0.4, 0.8]); },
    soupe: () => { put(g, new THREE.SphereGeometry(0.2, 24, 10, 0, 6.283, 1.57, 1.1), m('#a8354a', 0.3), [0, 0.19, 0]); put(g, cyl(0.19, 0.19, 0.012, 26), glow('#8aff7a', 0.35, 0.9), [0, 0.17, 0]); put(g, ring(0.195, 0.018, 28), metal('or'), [0, 0.19, 0]); for (let i = 0; i < 5; i++) put(g, ball(0.022), glow('#d8ffb0', 0.4, 1), [Math.sin(i * 2.1) * 0.1, 0.19 + (i % 3) * 0.05, Math.cos(i * 2.1) * 0.1]); },
    burger: () => { put(g, cyl(0.16, 0.15, 0.05, 24), m('#d9943f'), [0, 0.04, 0]); put(g, cyl(0.175, 0.175, 0.045, 24), m('#6a3a1e'), [0, 0.09, 0]); put(g, box(0.28, 0.014, 0.28, 0.005), m('#ffc531'), [0, 0.12, 0], [0, 0.6, 0]); put(g, cyl(0.19, 0.18, 0.018, 11), vert, [0, 0.135, 0]); put(g, cyl(0.15, 0.15, 0.022, 20), m('#e2475f'), [0, 0.155, 0]); put(g, new THREE.SphereGeometry(0.17, 22, 9, 0, 6.283, 0, 1.57), m('#d9943f'), [0, 0.165, 0], null, [1, 0.75, 1]); put(g, cyl(0.005, 0.005, 0.16, 5), m('#8a5a34'), [0, 0.33, 0]); put(g, box(0.09, 0.055, 0.006, 0.002), m('#e2475f'), [0.045, 0.385, 0]); },
    frites: () => { for (let i = 0; i < 16; i++) put(g, box(0.022, 0.15, 0.022, 0.005), m('#ffd24a'), [Math.sin(i * 2.4) * 0.05, 0.08 + (i % 3) * 0.012, Math.cos(i * 2.4) * 0.05], [Math.cos(i * 2.4) * 0.35, i, -Math.sin(i * 2.4) * 0.35]); },
    legumes: () => { for (let i = 0; i < 5; i++) { put(g, cone(0.026, 0.13, 9), m('#ff8a2a'), [-0.07 + i * 0.035, 0.03, 0.03], [Math.PI / 2 + 0.1, 0, (i - 2) * 0.2]); put(g, ball(0.016, 6, 5), vert, [-0.07 + i * 0.035, 0.04, -0.045]); } for (let i = 0; i < 9; i++) put(g, ball(0.018, 9, 7), m('#6ac84a'), [-0.06 + (i % 5) * 0.03, 0.025 + (i > 4 ? 0.02 : 0), -0.08 - (i % 2) * 0.025]); for (const x of [-0.11, 0.11]) { put(g, cyl(0.014, 0.018, 0.06, 7), m('#9ad06a'), [x, 0.03, 0]); put(g, ball(0.038, 9, 7), vert, [x, 0.08, 0]); } },
    puree: () => { put(g, cone(0.13, 0.19, 18), m('#ffe9a8', 0.9), [0, 0.095, 0]); put(g, ball(0.05), m('#ffe9a8', 0.9), [0, 0.17, 0]); put(g, cyl(0.03, 0.05, 0.03, 12), m('#8a4a1e', 0.2), [0, 0.205, 0]); for (let i = 0; i < 3; i++) put(g, box(0.022, 0.13, 0.012, 0.005), m('#8a4a1e', 0.2), [Math.sin(i * 2.1) * 0.07, 0.11, Math.cos(i * 2.1) * 0.07], [Math.cos(i * 2.1) * 0.58, 0, -Math.sin(i * 2.1) * 0.58]); },
    riz: () => { for (let i = 0; i < 5; i++) put(g, cone(0.055, 0.14, 4), blanc, [Math.sin(i * 1.257) * 0.075, 0.035, Math.cos(i * 1.257) * 0.075], [Math.PI / 2, 0, -i * 1.257], [1, 1, 0.6]); put(g, ball(0.07, 12, 8), blanc, [0, 0.035, 0], null, [1, 0.55, 1]); for (let i = 0; i < 9; i++) put(g, ball(0.011, 6, 5), m(['#e2475f', '#6ac84a', '#ffb52e'][i % 3]), [Math.sin(i * 2.4) * 0.07, 0.075, Math.cos(i * 2.4) * 0.07]); },
    champignons: () => { for (let i = 0; i < 5; i++) { const x = Math.sin(i * 1.3) * 0.075, z = Math.cos(i * 1.3) * 0.07, h = 0.07 + (i % 3) * 0.025; put(g, cyl(0.02, 0.026, h, 9), blanc, [x, h / 2, z]); put(g, new THREE.SphereGeometry(0.05, 14, 7, 0, 6.283, 0, 1.57), m(i % 2 ? '#e2475f' : '#b0763f'), [x, h, z]); for (let k = 0; k < 3; k++) put(g, ball(0.009, 6, 5), blanc, [x + Math.sin(k * 2.1) * 0.028, h + 0.04, z + Math.cos(k * 2.1) * 0.028]); } },
    salade: () => { for (let i = 0; i < 13; i++) put(g, ball(0.055, 8, 5), m(['#6ac84a', '#4fae3e', '#a8dc6a'][i % 3], 0.9), [Math.sin(i * 2.4) * 0.03 * Math.sqrt(i), 0.05 + (13 - i) * 0.004, Math.cos(i * 2.4) * 0.03 * Math.sqrt(i)], [i, i * 2, 0], [1.2, 0.35, 1]); for (let i = 0; i < 4; i++) put(g, ball(0.028), m('#e2475f', 0.25), [Math.sin(i * 1.57) * 0.07, 0.1, Math.cos(i * 1.57) * 0.07]); },
    gateau: () => { for (let i = 0; i < 3; i++) { const r = 0.15 - i * 0.04; put(g, cyl(r, r, 0.08, 24), m(['#ff9ac0', '#fff1f7', '#b88aff'][i]), [0, 0.04 + i * 0.08, 0]); for (let k = 0; k < 9 - i * 2; k++) { const a = (k / (9 - i * 2)) * 6.283; put(g, ball(0.017, 7, 6), blanc, [Math.sin(a) * r, 0.08 + i * 0.08, Math.cos(a) * r]); } } put(g, ball(0.03), m('#e2475f', 0.15), [0, 0.265, 0]); },
    glace: () => { put(g, cyl(0.1, 0.05, 0.09, 18), m('#bfe8ff', 0.1), [0, 0.05, 0]); [['#ff9ac0', -0.055, 0], ['#8a5230', 0.055, 0], ['#a8e6c0', 0, 0.075]].forEach(([c, x, y]) => put(g, ball(0.065, 14, 10), m(c, 0.9), [x, 0.14 + y, 0])); put(g, cyl(0.013, 0.013, 0.14, 8), m('#d9a354'), [0.08, 0.24, -0.02], [0, 0, -0.5]); put(g, ball(0.02), m('#e2475f', 0.15), [0, 0.285, 0]); },
    tarte: () => { put(g, cyl(0.16, 0.14, 0.045, 24), m('#d9a354'), [0, 0.025, 0]); put(g, cyl(0.145, 0.145, 0.012, 22), m('#fff0c8'), [0, 0.05, 0]); for (let i = 0; i < 13; i++) { const r = i ? (i < 5 ? 0.055 : 0.11) : 0, a = i < 5 ? i * 1.571 : i * 0.785; put(g, cone(0.025, 0.05, 9), m('#e2304a', 0.2), [Math.sin(a) * r, 0.075, Math.cos(a) * r]); } },
    flan: () => { put(g, cyl(0.085, 0.12, 0.13, 22), m('#ffd98a', 0.25), [0, 0.065, 0]); put(g, cyl(0.088, 0.09, 0.022, 22), m('#8a4212', 0.1), [0, 0.135, 0]); for (let i = 0; i < 5; i++) put(g, ball(0.016, 8, 6), m('#8a4212', 0.1), [Math.sin(i * 1.257) * 0.1, 0.1 - (i % 2) * 0.03, Math.cos(i * 1.257) * 0.1], null, [1, 1.8, 1]); g.userData.wobble = true; },
    crepes: () => { for (let i = 0; i < 9; i++) put(g, cyl(0.13 - (i % 2) * 0.008, 0.13, 0.016, 22), m(i % 2 ? '#e8b866' : '#f6d48a'), [Math.sin(i) * 0.006, 0.01 + i * 0.019, 0]); put(g, box(0.05, 0.025, 0.05, 0.008), m('#fff2a8'), [0, 0.19, 0], [0, 0.5, 0]); put(g, cyl(0.1, 0.1, 0.006, 14), m('#a85a1a', 0.1), [0, 0.177, 0]); },
    beignets: () => { [['#ff9ac0', -0.07, 0, 0.02], ['#6a3a1e', 0.07, 0, 0.02], ['#8ad8ff', 0, 0.085, 0.05], ['#fff7ef', 0, -0.06, 0]].forEach(([c, x, y, z]) => { const t = new THREE.TorusGeometry(0.05, 0.026, 10, 22).rotateX(Math.PI / 2); put(g, t, m('#d9a354'), [x, 0.03 + Math.max(0, y), z]); put(g, new THREE.TorusGeometry(0.05, 0.024, 9, 22).rotateX(Math.PI / 2), m(c, 0.2), [x, 0.042 + Math.max(0, y), z]); }); },
  };
  faire[kind]();
  return g;
}
export function gobelet(color, v) {
  const g = new THREE.Group(), c = metal(v);
  put(g, cyl(0.06, 0.065, 0.014, 18), c, [0, 0.007, 0]); put(g, cyl(0.013, 0.018, 0.08, 10), c, [0, 0.05, 0]); put(g, cyl(0.06, 0.035, 0.1, 18, 1, true), c, [0, 0.14, 0]); put(g, cyl(0.055, 0.055, 0.008, 18), m(color, 0.1), [0, 0.18, 0]);
  return g;
}
// L'assiette composée : plat au centre, garniture, dessert et gobelet autour.
export function assiette([plat, garniture, dessert, boisson, v]) {
  const g = new THREE.Group(), c = metal(v);
  put(g, cyl(0.42, 0.3, 0.035, 36), c, [0, 0.018, 0]); put(g, cyl(0.3, 0.3, 0.006, 32), v === 'bois' ? m('#c8935a', 0.9) : c, [0, 0.038, 0]);
  if (v === 'bleue') for (let i = 0; i < 16; i++) put(g, ball(0.022, 8, 6), m('#3f6fd0'), [Math.sin(i * 0.3927) * 0.36, 0.038, Math.cos(i * 0.3927) * 0.36], null, [1, 0.2, 1]);
  if (v === 'arc') ARC.forEach((t, i) => put(g, ring(0.3 + i * 0.019, 0.011, 40), m(t, 0.3), [0, 0.037 + i * 0.001, 0]));
  const a = mets(plat); a.position.set(-0.08, 0.035, -0.06); g.add(a);
  const b = mets(garniture); b.position.set(0.2, 0.035, 0.12); b.scale.setScalar(0.85); g.add(b);
  const d = mets(dessert), sous = group(g, 0.62, 0, 0.1); put(sous, cyl(0.19, 0.14, 0.024, 26), c, [0, 0.012, 0]); d.position.y = 0.024; sous.add(d);
  const verre = gobelet(boisson, v); verre.position.set(-0.55, 0, -0.22); verre.scale.setScalar(1.35); g.add(verre);
  put(g, box(0.02, 0.012, 0.3, 0.004), c, [-0.5, 0.008, 0.14]); for (const x of [-0.013, 0, 0.013]) put(g, box(0.006, 0.01, 0.09, 0.002), c, [-0.5 + x, 0.008, -0.03]);
  return g;
}
