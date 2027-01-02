// Le dragon : on grimpe sur son dos et l'on survole le château. Il crache du feu… ou des bulles.
import { THREE, applyStyle, mat, canvasTexture } from '../core.js';
import { t } from '../fete/langue.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, board } from '../park/kit.js';
import { mount } from '../hiver/commun.js';
import { C, attraction, survol, clamp, lerp, wrap, chrono, wipe, repose, fleche, pierre, fut } from './lieu.js';

const AT = [-22, -4], NEST = [-26.5, -4];
const ROBES = [['Rouge rubis', ['#d8364a', '#ffc98a', '#7a1f38']], ['Vert émeraude', ['#2fa85f', '#eaf0a8', '#14563a']], ['Bleu saphir', ['#3f7fd8', '#d8ecff', '#1f3f8a']], ['Violet nuit', ['#7c4fd0', '#f0c9ff', '#3f2380']], ['Or ancien', ['#e8a92a', '#fff2b8', '#8a5a14']], ['Noir et braise', ['#3a3550', '#ff8a3a', '#e2475f']], ['Blanc des glaces', ['#eaf4ff', '#a9dcff', '#6aa8e8']]];
const TAILLES = [['Dragonnet', 0.62], ['Jeune', 0.8], ['Adulte', 1], ['Grand', 1.3], ['Géant', 1.7]];
const ALLURES = [['Flânerie', 0.62], ['Douce', 0.8], ['Normale', 1], ['Vive', 1.25], ['Éclair', 1.55]];
const SOUFFLES = [['Feu', ['#ff6a1f', '#ffc531', '#ff3a1f']], ['Glace', ['#bff0ff', '#ffffff', '#6ac8ff']], ['Bulles', ['#a9e8ff', '#ffd6f2', '#e6faff']], ['Étoiles', ['#ffe08a', '#ffffff', '#ffb52e']], ['Arc-en-ciel', ['#ff5d8f', '#ffc531', '#2fbf6a', '#3f9bf8', '#9a6bff']], ['Confettis', ['#ff5d8f', '#3fd8c8', '#ffd23f']]];
const COMBIEN = [['6', 6], ['8', 8], ['10', 10], ['14', 14], ['20', 20]];
const RIVAUX = [['1 dragon', 1], ['2 dragons', 2], ['3 dragons', 3], ['5 dragons', 5], ['7 dragons', 7]];

// Votre dragon (proposition 7) : cornes, ailes, motifs et nom se choisissent.
const CORNES = [['Droites', 'droites'], ['De bélier', 'belier'], ['De licorne', 'licorne'], ['De cerf', 'cerf'], ['Couronne de pointes', 'couronne'], ['Oreilles de lapin', 'lapin']];
const AILES = [['De dragon', 'dragon'], ['De papillon', 'papillon'], ['Arc-en-ciel', 'arc'], ['De glace', 'glace'], ['Toutes petites', 'petites'], ['Immenses', 'immenses']];
const MOTIFS = [['Uni', 'uni'], ['Taches', 'taches'], ['Rayures', 'rayures'], ['Étoiles', 'etoiles'], ['Flammes', 'flammes'], ['Écailles dorées', 'or']];
const NOMS = ['Braise', 'Pissenlit', 'Tonnerre', 'Guimauve', 'Ouragan', 'Câlin', 'Sire Croquant', 'Nuage', 'Zigzag', 'Capitaine Fumée', 'Mirabelle', 'Éclair au chocolat'].map((n) => [n, n]);
const ARC = ['#ff5d8f', '#ffb52e', '#ffe45e', '#4fd08a', '#4fb4ff', '#9a6bff'];
// Le dragon : corps en écailles, cou souple, grandes ailes de toile, queue qui suit.
function dragonModel(robe, scale, { cornes = 'droites', ailes = 'dragon', motif = 'uni' } = {}) {
  const [skin, belly, wing] = robe, g = new THREE.Group(), all = group(g), c = paint(skin, { rough: 0.45 }), b = paint(belly, { rough: 0.6 }), d = paint(wing, { rough: 0.6 }), w = paint(wing, { rough: 0.7, side: THREE.DoubleSide }), bone = paint('#fff2d8', { rough: 0.5 });
  all.scale.setScalar(scale);
  const tone = { arc: '#ffffff', glace: '#bfeaff', papillon: belly }[ailes] ?? wing, toile = ailes === 'dragon' ? w : paint(tone, { rough: ailes === 'glace' ? 0.1 : 0.6, side: THREE.DoubleSide }), span = { petites: 0.5, immenses: 1.45, papillon: 1.1 }[ailes] ?? 1;
  // Le motif : des pastilles posées sur les flancs et le dos.
  if (motif !== 'uni') for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = 0.25 + (i % 3) * 0.5, z = 1.15 - Math.floor(i / 3) * 1.05 - (i % 3) * 0.2, R = Math.sqrt(Math.max(0.1, 1 - (z / 1.7) ** 2)), x = s * Math.cos(a) * 0.95 * R, y = Math.sin(a) * 0.88 * R, mark = group(all, x, y, z); mark.lookAt(all.localToWorld(new THREE.Vector3(x * 2, y * 2, z))); mark.rotation.order = 'XYZ'; mark.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(x, y, z * 0.2).normalize());
    if (motif === 'etoiles') for (let k = 0; k < 5; k++) put(mark, cone(0.06, 0.24, 4), paint('#ffe45e', { rough: 0.3 }), [Math.sin(k * 1.257) * 0.1, Math.cos(k * 1.257) * 0.1, 0], [0, 0, -k * 1.257], [1, 1, 0.4]);
    else if (motif === 'rayures') put(mark, box(0.13, 0.62, 0.08, 0.03), d, [0, 0, -0.02]);
    else if (motif === 'flammes') put(mark, cone(0.17, 0.55, 7), paint(i % 2 ? '#ffb52e' : '#ff5a2a'), [0, 0, 0], [0, 0, s * 0.5], [1, 1, 0.3]);
    else put(mark, ball(motif === 'or' ? 0.15 : 0.12 + (i % 3) * 0.06, 12, 8), motif === 'or' ? paint('#ffc531', { rough: 0.25, metal: 0.7 }) : b, [0, 0, 0], null, [1, 1, 0.3]);
  }
  put(all, ball(1, 24, 16), c, [0, 0, 0], null, [0.92, 0.85, 1.7]);
  put(all, ball(0.9, 20, 14), b, [0, -0.24, 0.1], null, [0.78, 0.76, 1.55]);
  for (let i = 0; i < 6; i++) put(all, cone(0.16, 0.5, 5), d, [0, 0.86 - Math.abs(i - 2.5) * 0.06, 0.1 - i * 0.28 - 0.35], [-0.5, 0, 0], [0.5, 1, 1]);
  put(all, box(0.9, 0.18, 0.9, 0.08), paint('#8a3a2a', { rough: 0.8 }), [0, 0.8, 0.35]);
  put(all, box(0.96, 0.1, 0.12, 0.04), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [0, 0.9, -0.05]);
  for (const s of [-1, 1]) for (const z of [0.75, -0.85]) { put(all, ball(0.42, 14, 10), c, [s * 0.62, -0.5, z], [0.3, 0, 0], [0.7, 1, 0.9]); put(all, cyl(0.15, 0.19, 0.6, 10), c, [s * 0.68, -0.95, z + 0.1], [-0.4, 0, 0]); for (let i = -1; i <= 1; i++) put(all, cone(0.05, 0.2, 6), bone, [s * 0.68 + i * 0.1, -1.2, z + 0.3], [1.5, 0, 0]); }
  const chain = (n, from, step, size) => { const list = []; let parent = group(all, ...from); for (let i = 0; i < n; i++) { const j = i ? group(parent, 0, 0, step) : parent, r = size(i / (n - 1)); put(j, ball(r, 16, 12), c, [0, 0, 0], null, [1, 1, 1.25]); put(j, ball(r * 0.82, 12, 9), b, [0, -r * 0.35, 0], null, [0.85, 0.8, 1.2]); put(j, cone(r * 0.34, r * 1.1, 5), d, [0, r * 1.05, 0], [step > 0 ? -0.4 : 0.4, 0, 0], [0.5, 1, 1]); list.push(j); parent = j; } return list; };
  const neck = chain(6, [0, 0.35, 1.35], 0.42, (k) => lerp(0.56, 0.34, k)), tail = chain(9, [0, -0.02, -1.5], -0.5, (k) => lerp(0.58, 0.12, k));
  put(tail.at(-1), cone(0.4, 0.8, 4), d, [0, 0, -0.5], [-Math.PI / 2, 0, 0], [1, 1, 0.3]);
  const head = group(neck.at(-1), 0, 0.12, 0.45), jaw = group(head, 0, -0.14, 0.1);
  put(head, ball(0.5, 20, 14), c, [0, 0.08, 0.05], null, [0.95, 0.85, 1.05]);
  put(head, box(0.56, 0.34, 0.85, 0.15), c, [0, 0.02, 0.62]);
  put(jaw, box(0.5, 0.15, 0.8, 0.07), b, [0, -0.06, 0.45]);
  for (const s of [-1, 1]) {
    put(head, ball(0.17, 14, 10), paint('#fffbe8', { rough: 0.15 }), [s * 0.33, 0.24, 0.34]);
    put(head, ball(0.1, 12, 9), paint('#20162e', { rough: 0.1 }), [s * 0.39, 0.25, 0.45], null, [0.6, 1.3, 0.8]);
    put(head, ball(0.1, 8, 6), d, [s * 0.17, 0.2, 0.98]);
    if (cornes === 'droites') put(head, cone(0.11, 0.75, 8), bone, [s * 0.27, 0.62, -0.25], [-0.75, 0, -s * 0.2]);
    if (cornes === 'belier') { put(head, new THREE.TorusGeometry(0.27, 0.11, 10, 22, 4.6), bone, [s * 0.5, 0.42, -0.15], [0, Math.PI / 2, 0]); put(head, ball(0.12, 10, 8), bone, [s * 0.5, 0.42, 0.12]); }
    if (cornes === 'cerf') { put(head, cyl(0.05, 0.08, 0.9, 8), bone, [s * 0.34, 0.85, -0.2], [-0.3, 0, -s * 0.4]); for (const [u, t] of [[0.85, 1], [1.1, -1]]) put(head, cyl(0.03, 0.05, 0.42, 7), bone, [s * (0.3 + u * 0.22), u + 0.08, -0.2 + t * 0.12], [t * 0.7, 0, -s * 0.9]); }
    if (cornes === 'lapin') { put(head, ball(0.2, 14, 10), c, [s * 0.24, 0.95, -0.2], [-0.2, 0, -s * 0.15], [0.7, 2.7, 0.45]); put(head, ball(0.13, 12, 8), b, [s * 0.24, 0.95, -0.13], [-0.2, 0, -s * 0.15], [0.65, 2.9, 0.4]); }
    put(head, cone(0.16, 0.5, 4), d, [s * 0.52, 0.12, -0.15], [-1.2, 0, -s * 0.8], [1, 1, 0.3]);
    for (let i = 0; i < 4; i++) put(head, cone(0.045, 0.15, 6), bone, [s * 0.2, -0.17, 0.45 + i * 0.15], [Math.PI, 0, 0]);
  }
  if (cornes === 'licorne') for (let i = 0; i < 6; i++) put(head, cyl(0.1 - (i + 1) * 0.015, 0.11 - i * 0.015, 0.18, 10), i % 2 ? paint('#ffc531', { rough: 0.3, metal: 0.6 }) : bone, [0, 0.52 + i * 0.165, 0.18 + i * 0.05], [0.3, 0, 0]);
  if (cornes === 'couronne') for (let i = 0; i < 7; i++) put(head, cone(0.07, 0.38, 7), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [Math.sin(i * 0.5 - 1.5) * 0.42, 0.45 + Math.cos(i * 0.5 - 1.5) * 0.14, -0.3], [-0.5, 0, -(i * 0.5 - 1.5)]);
  // Une aile : deux parties articulées, des nervures et une membrane festonnée.
  const wings = [-1, 1].map((s) => {
    const root = group(all, s * 0.65, 0.55, 0.35), outer = group(root, s * 2.3, 0, 0);
    const skinOf = (pts) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0] * s, pts[0][1]); for (const p of pts.slice(1)) if (p.length === 4) sh.quadraticCurveTo(p[0] * s, p[1], p[2] * s, p[3]); else sh.lineTo(p[0] * s, p[1]); return new THREE.ShapeGeometry(sh, 8).rotateX(Math.PI / 2); };
    put(root, skinOf([[0, 0.5], [2.3, 0.75], [2.3, -1.9], [1.5, -1.3, 1.1, -1.9], [0.6, -1.2, 0, -1.3]]), toile);
    put(outer, skinOf([[0, 0.75], [1.5, 0.5], [3.1, -0.9], [2.3, -0.9, 1.9, -1.9], [1.2, -1.3, 0.7, -2.2], [0.4, -1.6, 0, -1.9]]), toile);
    root.scale.setScalar(span);
    if (ailes === 'arc') ARC.forEach((t, i) => { const q = paint(t, { rough: 0.6, side: THREE.DoubleSide }), k = i / 6; put(root, box(2.2, 0.03, 0.27, 0.01), q, [s * 1.15, 0.03, 0.35 - k * 1.75]); put(outer, box(1.5 - k * 0.5, 0.03, 0.27, 0.01), q, [s * (0.85 + k * 0.2), 0.03, 0.35 - k * 1.85]); });
    if (ailes === 'papillon') for (const [o, x, z, r] of [[root, 1.1, -0.4, 0.5], [outer, 1, -0.5, 0.55], [outer, 2, -0.7, 0.28], [root, 1.7, -0.9, 0.25]]) { put(o, cyl(r, r, 0.05, 22), d, [s * x, 0.02, z]); put(o, cyl(r * 0.6, r * 0.6, 0.07, 20), paint('#ffe45e'), [s * x, 0.02, z]); }
    const rod = (parent, a, z, r = 0.08) => { const A = new THREE.Vector3(a[0] * s, 0.02, a[1]), B = new THREE.Vector3(z[0] * s, 0.02, z[1]), D = B.clone().sub(A), m = put(parent, cyl(r * 0.5, r, D.length(), 8), c, A.clone().addScaledVector(D, 0.5).toArray()); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); };
    rod(root, [0, 0.5], [2.3, 0.75], 0.13); rod(root, [2.2, 0.7], [1.1, -1.9]); rod(outer, [0, 0.75], [1.5, 0.5], 0.1); rod(outer, [1.5, 0.5], [3.1, -0.9], 0.07); rod(outer, [0, 0.7], [1.9, -1.9], 0.06); rod(outer, [0, 0.7], [0.7, -2.2], 0.06);
    put(outer, cone(0.08, 0.35, 6), bone, [0, 0.05, 0.95], [1.2, 0, 0]);
    return { root, outer, s };
  });
  let phase = 0;
  const mouth = new THREE.Vector3();
  return {
    g, head, scale,
    fly(dt, time, { effort = 1, turn = 0, climb = 0, open = 0, rest = false } = {}) {
      phase += dt * (rest ? 1.4 : 3.2 + effort * 4.2);
      const beat = Math.sin(phase);
      for (const { root, outer, s } of wings) { root.rotation.z = s * (rest ? 0.9 + beat * 0.04 : beat * (0.25 + 0.4 * effort) + 0.12); outer.rotation.z = s * (rest ? -2.3 : Math.sin(phase - 0.9) * (0.25 + 0.4 * effort)); }
      neck.forEach((j, i) => { j.rotation.y = -turn * 0.16; j.rotation.x = (i < 3 ? -0.2 : 0.17) - climb * 0.06 + Math.sin(time * 1.6 - i * 0.5) * 0.03; });
      tail.forEach((j, i) => { j.rotation.y = turn * 0.13 + Math.sin(time * 2 - i * 0.6) * 0.1; j.rotation.x = (rest ? -0.02 : 0.02) + Math.sin(time * 1.3 - i * 0.5) * 0.05; });
      jaw.rotation.x = open * 0.55 + 0.05;
      all.position.y = rest ? 0 : -beat * 0.16 * effort;
    },
    mouth() { return head.localToWorld(mouth.set(0, -0.05, 1.15)); },
  };
}

export function dragon(ctx) {
  const parure = () => ({ cornes: set.opt('cornes'), ailes: set.opt('ailes'), motif: set.opt('motif') });
  const set = {}, gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), dark = paint('#2b2440');
  // Le nid : un socle de pierre, de la paille, des œufs tachetés, et le dragon qui attend.
  const [nx, nz] = NEST;
  put(ctx.still, fut(3.9, 4.3, 0.9, 30), pierre(), [nx, 0.45, nz]);
  for (let i = 0; i < 46; i++) { const a = i * 2.4; put(ctx.still, cyl(0.07, 0.07, 1.9, 5), paint(i % 3 ? '#d6b04e' : '#b98e36', { rough: 1 }), [nx + Math.cos(a) * 3.1, 1 + (i % 4) * 0.12, nz + Math.sin(a) * 3.1], [Math.PI / 2, 0, a + (i % 3) * 0.3]); }
  for (const [x, z, c] of [[2.6, 1.3, '#7fd8c8'], [2.3, -1.9, '#ffb6d4'], [-2.5, 1.9, '#c9b0ff']]) { put(ctx.still, ball(0.45, 16, 12), paint(c, { rough: 0.4 }), [nx + x, 1.35, nz + z], null, [1, 1.3, 1]); for (let i = 0; i < 5; i++) put(ctx.still, ball(0.09, 8, 6), paint('#ffffff'), [nx + x + Math.sin(i * 2) * 0.38, 1.25 + i * 0.13, nz + z + Math.cos(i * 2) * 0.38]); }
  ctx.solid(nx, nz, { r: 4.3, tall: 4 });
  const sign = board('Vol à dos de dragon', '#7c4fd0', 4, 0.85);
  sign.position.set(AT[0] + 1, 3.3, AT[1] - 4.4);
  sign.rotation.y = 0.5;
  ctx.live.add(sign);
  put(ctx.still, cyl(0.07, 0.09, 3, 8), dark, [AT[0] + 1, 1.5, AT[1] - 4.5]);
  ctx.solid(AT[0] + 1, AT[1] - 4.5, { r: 0.25 });
  let idle = null, flying = 0, key = '', had = {};
  try { had = JSON.parse(localStorage.getItem('parc.dragon')) ?? {}; } catch { /* stockage refusé */ }
  const garder = () => { try { localStorage.setItem('parc.dragon', JSON.stringify(set.chosen)); } catch { /* stockage refusé */ } };
  // Son nom, gravé sur une plaque devant le nid.
  const ecrit = canvasTexture(512, 112, () => {}), plate = put(ctx.live, new THREE.PlaneGeometry(3, 0.66), mat('#ffffff', { map: ecrit, realColor: '#ffffff', rough: 0.6 }), [nx + 4.3, 0.95, nz + 0.1], [0, Math.PI / 2, 0]);
  const plaque = () => { const g = ecrit.image.getContext('2d'), nom = t(set.opt('nom')); g.fillStyle = '#8a5a14'; g.fillRect(0, 0, 512, 112); g.fillStyle = '#ffe2a0'; g.fillRect(10, 10, 492, 92); g.fillStyle = '#4a2e10'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 64; do g.font = `800 ${z}px "Baloo 2", "Trebuchet MS", sans-serif`; while (g.measureText(nom).width > 460 && (z -= 3) > 20); g.fillText(nom, 256, 60); ecrit.needsUpdate = true; plate.visible = true; };
  const nest = () => { const k = `${set.chosen.robe},${set.chosen.taille},${set.chosen.cornes},${set.chosen.ailes},${set.chosen.motif},${set.chosen.nom}`; if (k === key) return; key = k; wipe(idle?.g); idle = dragonModel(set.opt('robe'), set.opt('taille'), parure()); plaque?.(); garder?.(); idle.g.position.set(nx, 1.05 + set.opt('taille') * 1.05, nz); idle.g.rotation.y = 1.9; ctx.live.add(idle.g); applyStyle(idle.g); };
  ctx.updaters.push((dt, time) => { if (!idle) return; idle.g.visible = !flying; if (!flying) idle.fly(dt, time, { rest: true, turn: Math.sin(time * 0.5) * 0.9 }); });

  // Les braseros à allumer : sur les tours, le donjon et dans les prés.
  const SPOTS = [[-34, 17.4, -36, 0], [34, 17.4, -36, 0], [-34, 17.4, 30, 0], [34, 17.4, 30, 0], [0, 1, 74], [60, 1, 40], [66, 1, -30], [-62, 1, 34], [-66, 1, -26], [0, 1, -78], [40, 1, -74], [-44, 1, -72], [90, 1, 8], [-92, 1, 6], [30, 1, 80], [-34, 1, 78], [110, 1, 52], [-104, 1, -60], [70, 1, -84], [-78, 1, 76]];
  const brasero = (parent, x, y, z) => { const g = group(parent, x, y, z), tall = y > 5 ? 6.6 : 3.4; if (y > 5) { put(g, cyl(0.16, 0.24, tall, 8), dark, [4.9, -tall / 2 + 0.2, 0]); } else put(g, fut(1, 1.3, 3, 14), pierre(), [0, 1, 0]); const o = group(g, y > 5 ? 4.9 : 0, y > 5 ? 0.3 : 2.6, 0); put(o, cyl(1.5, 0.7, 1, 18), dark); put(o, new THREE.TorusGeometry(1.5, 0.12, 8, 24).rotateX(Math.PI / 2), gold, [0, 0.5, 0]); const ringed = put(o, new THREE.TorusGeometry(2.6, 0.13, 8, 36).rotateX(Math.PI / 2), glow('#ffcf3a', 0.9, 2), [0, 1, 0]); return { o, ringed, lit: false }; };

  const DEFS = { libre: ['Le vol libre', 'Stick : virer, monter, descendre. Tenez l’air aussi longtemps que vous voulez'], anneaux: ['La ronde des anneaux', 'Traversez tous les anneaux, le plus vite possible'], braseros: ['La nuit des braseros', 'Approchez-vous des braseros et soufflez dessus'], course: ['La course des dragons', 'Passez les anneaux avant les autres dragons'], ballons: ['La chasse aux ballons', 'Crevez les ballons d’un souffle, ils s’enfuient !'] };
  const defi = (mode) => ({
    id: `drag-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Souffler', freeze: true, low: mode === 'anneaux' || mode === 'braseros', rule: DEFS[mode][1],
    buttons: [{ key: 'a', label: 'Souffler' }, { key: 'x', label: 'Accélérer' }, { key: 'y', label: mode === 'libre' ? 'Se poser' : 'Faire une vrille' }],
    result: (run) => (mode === 'libre' ? `Anneaux : ${run.score} · Vol : ${chrono(run.s?.t ?? 0)}` : mode === 'course' ? `Arrivée : ${run.s?.rank ?? '–'}ᵉ sur ${(run.s?.rivals.length ?? 0) + 1}` : mode === 'ballons' ? `Ballons : ${run.score}` : `Temps : ${chrono(run.score)}`),
    start(run) {
      flying++;
      run.p.guest.cut = true;
      ctx.rideau();
      const size = set.opt('taille'), beast = dragonModel(set.opt('robe'), size, parure()), thing = new THREE.Group();
      thing.add(beast.g);
      const ride = mount(ctx, run, thing, { pose: 'straddle', seat: [0, 0.72 * size, 0.35 * size], cam: [9 + size * 4, 0.34] }), things = group(ctx.live), n = mode === 'libre' ? 8 : set.opt('combien');
      const s = (run.s = { beast, ride, things, size, p: new THREE.Vector3(nx + (run.match ? (run.p.n === 1 ? -3 : 3) : 0), 5, nz), h: 1.1, v: 4, turn: 0, climb: 0.5, t: 0, breath: 0, dash: 0, roll: 0, rings: [], fires: [], balls: [], rivals: [], next: 0, arrow: fleche(run), wait: 2.2, aim: new THREE.Vector3() });
      if (mode === 'anneaux' || mode === 'course' || mode === 'libre') {
        // Une ronde tirée au hasard autour du château : elle plonge dans la cour et remonte.
        const phase = run.random() * 6.28, way = run.random() < 0.5 ? -1 : 1, wild = run.rand(0.6, 1.3);
        for (let i = 0; i < n; i++) { const a = phase + way * ((i + 1) / n) * Math.PI * (n > 12 ? 4 : 2), d = 56 + Math.sin(i * 2.3 + phase) * 15 * wild + run.rand(-6, 6), y = clamp(17 + Math.sin(i * 1.7 + phase) * 10 * wild, 6, 40); s.rings.push({ x: Math.sin(a) * d, y, z: Math.cos(a) * d - 4 }); }
        if (mode !== 'libre' && n > 7) Object.assign(s.rings[Math.floor(n / 2)], { x: 0, y: 11, z: 6 });
        s.rings.forEach((r, i) => { const q = s.rings[(i + 1) % n], o = s.rings[(i - 1 + n) % n]; r.g = group(things, r.x, r.y, r.z, Math.atan2(q.x - o.x, q.z - o.z)); r.r = 4.2 + size; put(r.g, new THREE.TorusGeometry(r.r, 0.34, 10, 44), glow(['#ffcf3a', '#ff7ab8', '#5fd8ff', '#9aff8a'][i % 4], 0.8, 2.2)); for (let k = 0; k < 8; k++) put(r.g, ball(0.26, 8, 6), gold, [Math.cos(k * 0.785) * r.r, Math.sin(k * 0.785) * r.r, 0.3]); });
      }
      if (mode === 'braseros') s.fires = run.shuffle(SPOTS).slice(0, n).map(([x, y, z]) => { const b = brasero(things, x, y, z); return { ...b, at: new THREE.Vector3(x + (y > 5 ? 4.9 : 0), y + (y > 5 ? 1.3 : 3.6), z) }; });
      if (mode === 'ballons') s.balls = Array.from({ length: n }, (_, i) => { const a = run.random() * 6.28, d = run.rand(44, 95), g = group(things), c = ['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a', '#ff7ab8'][i % 5]; put(g, ball(1.7, 20, 14), paint(c, { rough: 0.25 }), [0, 0, 0], null, [1, 1.15, 1]); put(g, cone(0.3, 0.5, 8), paint(c), [0, -2.05, 0]); put(g, cyl(0.03, 0.03, 3, 5), paint('#ffffff'), [0, -3.7, 0]); return { g, a, d, y: run.rand(9, 30), w: run.rand(0.03, 0.08) * (run.random() < 0.5 ? -1 : 1), p: run.random() * 6 }; });
      if (mode === 'course') s.rivals = Array.from({ length: set.opt('rivaux') }, (_, i) => { const m = dragonModel(ROBES[(set.chosen.robe + i + 1) % ROBES.length][1], 0.9, { cornes: CORNES[(i * 2 + 1) % 6][1], ailes: AILES[(i + 1) % 4][1], motif: MOTIFS[(i + 2) % 6][1] }); things.add(m.g); return { m, p: new THREE.Vector3(nx + (i % 2 ? -1 : 1) * (4 + i * 1.6), 5 + i, nz + 4), h: 1.1, next: 0, pace: run.rand(0.74, 0.95), off: new THREE.Vector3(run.rand(-1, 1), run.rand(-1, 1), run.rand(-1, 1)).multiplyScalar(2.2), done: false }; });
      if (mode === 'ballons') run.limit = 90;
      applyStyle(things);
      sound.tone(110, 0.9, { type: 'sawtooth', gain: 0.07, to: 70 });
      tick(run, 0, mode);
    },
    action(run) { run.s.breath = 0.75; sound.hiss(0.7, { freq: 900, to: 400, gain: 0.22 }); },
    button(run, k) { const s = run.s; if (k === 'x') { s.dash = 1.5; sound.hiss(0.5, { freq: 700, to: 1800, gain: 0.14 }); } if (k === 'y') { if (mode === 'libre') return void (run.s.t > 3 && run.end(true, 'Quel beau vol !')); s.roll = 1; sound.note(9, 0.14); } },
    update(run, dt) { tick(run, dt, mode); },
    stop(run) { flying--; const s = run.s; if (!s) return; s.ride.release(); wipe(s.things); repose(run.p, AT[0], AT[1] + 1, Math.PI / 2); run.p.guest.cut = true; },
  });
  const v = new THREE.Vector3(), m = new THREE.Vector3(), d = new THREE.Vector3();
  function tick(run, dt, mode) {
    const s = run.s, pace = set.opt('allure'), stick = s.ride.steer();
    s.wait -= dt;
    if (!(mode === 'course' && s.wait > 0)) s.t += dt;
    for (const k of ['breath', 'dash']) s[k] = Math.max(0, s[k] - dt);
    s.roll = Math.max(0, s.roll - dt / 0.9);
    const goal = (mode === 'course' && s.wait > 0 ? 0 : 17 + (s.dash > 0 ? 9 : 0) - s.climb * 3) * pace;
    s.v += (goal - s.v) * Math.min(1, dt * 1.5);
    s.turn += (stick.x - s.turn) * Math.min(1, dt * 4);
    s.climb += (clamp(stick.y, -1, 1) - s.climb) * Math.min(1, dt * 2.6);
    s.h -= s.turn * 1.35 * dt;
    s.p.x += Math.sin(s.h) * s.v * dt; s.p.z += Math.cos(s.h) * s.v * dt;
    s.p.y += s.climb * 11 * pace * dt;
    // Ni sous terre, ni au travers des tours, ni hors de la vallée.
    const far = Math.hypot(s.p.x, s.p.z), low = 1.6 * s.size + 0.6;
    if (far > 190) { s.p.x *= 190 / far; s.p.z *= 190 / far; s.h += dt * 1.6; }
    if (s.p.y < low) (s.p.y = low, s.climb = Math.max(0, s.climb));
    s.p.y = Math.min(s.p.y, 62);
    for (const o of ctx.solids) {
      if (!o.tall || s.p.y > o.tall + s.size) continue;
      const dx = s.p.x - (o.x - C.x), dz = s.p.z - (o.z - C.z), pad = 1.2 * s.size;
      if (o.hw) { const ox = o.hw + pad - Math.abs(dx), oz = o.hd + pad - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) s.p.x += Math.sign(dx) * ox; else s.p.z += Math.sign(dz) * oz; s.v *= 0.97; } } else { const q = Math.hypot(dx, dz) || 1, r = o.r + pad; if (q < r) { s.p.x += (dx / q) * (r - q); s.p.z += (dz / q) * (r - q); s.v *= 0.97; } }
    }
    const x = C.x + s.p.x, z = C.z + s.p.z;
    s.ride.place(x, s.p.y, z, s.h, run.time);
    s.ride.thing.rotation.set(-s.climb * 0.42, s.h, s.turn * 0.55 + (1 - s.roll) * (s.roll > 0 ? Math.PI * 2 : 0), 'YXZ');
    s.beast.fly(dt, run.time, { effort: clamp(0.45 + s.climb * 0.5 + (s.dash > 0 ? 0.6 : 0), 0.15, 1.3), turn: s.turn, climb: s.climb, open: s.breath > 0 ? 1 : 0 });
    s.ride.view(10 + s.size * 4 + (s.dash > 0 ? 2 : 0), 0.3 - s.climb * 0.1);
    d.set(Math.sin(s.h) * Math.cos(s.climb * 0.42), Math.sin(s.climb * 0.42) - 0.08, Math.cos(s.h) * Math.cos(s.climb * 0.42));
    if (s.breath > 0) { const tones = set.opt('souffle'); m.copy(s.beast.mouth()); for (let i = 0; i < 5; i++) ctx.sparks.emit(m, v.copy(d).multiplyScalar(s.v + 17 + Math.random() * 12).add(at3(5)), tones[Math.floor(Math.random() * tones.length)], 0.65 + Math.random() * 0.4, 1.5); }
    m.set(s.p.x, s.p.y, s.p.z);
    const blown = (p, reach) => s.breath > 0 && (v.copy(p).sub(m).length() < reach) && (v.length() < 7 || v.normalize().dot(d) > 0.72);
    let aim = null;
    if (s.rings.length) {
      const free = mode === 'libre', list = free ? s.rings : [s.rings[s.next]];
      for (const r of list) { if (!r || r.hit) continue; if (Math.hypot(s.p.x - r.x, s.p.y - r.y, s.p.z - r.z) < r.r + 0.6) { r.hit = true; s.next++; run.score++; r.g.visible = free ? false : r.g.visible; sound.note(5 + (s.next % 9), 0.2); ctx.confetti.burst(v.set(x, s.p.y, z), 24, 5, 0.5, '#ffe08a'); } }
      s.rings.forEach((r, i) => { if (!free) r.g.visible = i >= s.next; r.g.scale.setScalar(i === s.next && !free ? 1 + Math.sin(run.time * 5) * 0.05 : free ? 1 : 0.8); });
      if (!free) aim = s.rings[s.next];
      if (free && s.rings.every((r) => r.hit)) s.rings.forEach((r) => { r.hit = false; r.g.visible = true; });
    }
    for (const f of s.fires) {
      if (f.lit) { if (Math.random() < dt * 22) ctx.sparks.emit(v.set(C.x + f.at.x, f.at.y, C.z + f.at.z), at3(1.5).setY(4), set.opt('souffle')[Math.floor(Math.random() * 3)], 0.8, 1.4); continue; }
      f.ringed.scale.setScalar(1 + Math.sin(run.time * 4) * 0.08);
      if (blown(f.at, 34)) { f.lit = true; run.s.next++; f.ringed.visible = false; const flame = put(f.o, cone(1, 2.6, 12), glow(set.opt('souffle')[0], 1.4, 3), [0, 1.6, 0]); flame.material = flame.userData.pair.real; applyStyle(f.o); sound.star(); ctx.confetti.burst(v.set(C.x + f.at.x, f.at.y + 2, C.z + f.at.z), 30, 6, 0.5, '#ffb52e'); }
    }
    if (s.fires.length) aim = nearest(s.fires.filter((f) => !f.lit).map((f) => f.at), s.p);
    for (const b of s.balls) {
      if (b.gone) continue;
      const near = Math.hypot(s.p.x - b.g.position.x, s.p.z - b.g.position.z) < 26 ? 3.2 : 1;
      b.a += b.w * near * dt * 3;
      b.g.position.set(Math.sin(b.a) * b.d, b.y + Math.sin(run.time + b.p) * 1.6, Math.cos(b.a) * b.d);
      if (blown(b.g.position, 30) || b.g.position.distanceTo(s.p) < 2.6 + s.size) { b.gone = true; b.g.visible = false; run.score++; sound.pop(); ctx.confetti.burst(v.set(C.x + b.g.position.x, b.g.position.y, C.z + b.g.position.z), 40, 6, 0.5, '#ff7ab8'); }
    }
    if (s.balls.length) aim = nearest(s.balls.filter((b) => !b.gone).map((b) => b.g.position), s.p);
    for (const r of s.rivals) {
      if (r.done || s.wait > 0) { r.m.fly(dt, run.time, { effort: 0.5 }); r.m.g.position.copy(r.p); r.m.g.rotation.y = r.h; if (r.done) r.p.y += dt * 4; continue; }
      const to = s.rings[r.next]; v.set(to.x, to.y, to.z).add(r.off).sub(r.p);
      const q = v.length(), h = Math.atan2(v.x, v.z), bend = wrap(h - r.h);
      r.h += clamp(bend, -1.9 * dt, 1.9 * dt);
      const speed = 17 * pace * r.pace * (Math.abs(bend) > 1 ? 0.7 : 1);
      r.p.x += Math.sin(r.h) * speed * dt; r.p.z += Math.cos(r.h) * speed * dt; r.p.y += clamp((v.y / Math.max(q, 1)) * speed, -11, 11) * dt;
      if (q < 6) { r.next++; if (r.next >= s.rings.length) { r.done = true; s.out = (s.out ?? 0) + 1; } }
      r.m.g.position.copy(r.p); r.m.g.rotation.set(0, r.h, clamp(-bend, -0.6, 0.6));
      r.m.fly(dt, run.time + r.pace * 9, { effort: 0.8, turn: clamp(-bend, -1, 1) });
    }
    if (aim) { const b = wrap(Math.atan2(aim.x - s.p.x, aim.z - s.p.z) - s.h); s.arrow(Math.abs(b) > 0.5, b); } else s.arrow(false, 0);
    const n = s.rings.length || s.fires.length || s.balls.length;
    if (mode === 'libre') return run.status(`Anneaux : ${run.score}`, `Altitude : ${Math.round(s.p.y)} m`);
    if (mode === 'ballons') { const left = run.limit - s.t; run.status(`Ballons : ${run.score} sur ${n}`, `${Math.max(0, Math.ceil(left))} s`); if (run.score >= n) return run.end(true, 'Plus un seul ballon !'); if (left <= 0) return run.end(run.score >= n * 0.6, run.score >= n * 0.6 ? 'Belle chasse !' : 'Il en restait beaucoup'); return; }
    if (mode === 'course') { const rank = 1 + s.rivals.filter((r) => r.done || r.next > s.next || (r.next === s.next && aim && r.p.distanceTo(v.set(aim.x, aim.y, aim.z)) < s.p.distanceTo(v))).length; run.status(`Place : ${rank} sur ${s.rivals.length + 1}`, s.wait > 0 ? `Départ dans ${Math.ceil(s.wait)}` : `${s.next} sur ${n}`); if (s.next >= n) { s.rank = (s.out ?? 0) + 1; run.score = s.rivals.length + 2 - s.rank; run.end(s.rank === 1, s.rank === 1 ? 'Premier !' : `${s.rank}ᵉ sur ${s.rivals.length + 1}`); } return; }
    run.status(`${mode === 'anneaux' ? 'Anneaux' : 'Braseros'} : ${s.next} sur ${n}`, chrono(s.t));
    if (s.next >= n) { run.score = Math.max(0.1, Math.round(s.t * 10) / 10); run.end(true, mode === 'anneaux' ? 'La ronde est bouclée !' : 'Le château brille de mille feux !'); }
  }
  const spread = new THREE.Vector3();
  function at3(k) { return spread.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k); }
  const nearest = (list, p) => list.reduce((best, q) => (!best || q.distanceTo(p) < best.distanceTo(p) ? q : best), null);
  Object.assign(set, attraction(ctx, {
    id: 'dragon', name: 'Le vol à dos de dragon', at: [AT[0], AT[1], 3.6], label: 'Monter sur le dragon', verb: 'S’envoler',
    settings: [['robe', 'Robe du dragon', ROBES, had.robe], ['cornes', 'Cornes', CORNES, had.cornes], ['ailes', 'Ailes', AILES, had.ailes], ['motif', 'Motif', MOTIFS, had.motif], ['nom', 'Nom', NOMS, had.nom], ['taille', 'Taille', TAILLES, had.taille ?? 2], ['allure', 'Allure', ALLURES, 2], ['souffle', 'Souffle', SOUFFLES], ['combien', 'Anneaux, braseros, ballons', COMBIEN, 2], ['rivaux', 'Dragons rivaux', RIVAUX, 2]],
    defis: ['libre', 'anneaux', 'braseros', 'course', 'ballons'].map(defi), onSet: (k, v) => { nest(); return k === 'nom' ? `Votre dragon s’appelle ${v}.` : undefined; },
    gestes: () => ({ up: ctx.cour.up, down: ctx.cour.down }),
    apercu: survol(ctx, { refresh: nest, around: (key) => { const s = set.opt('taille'); if (key === 'nom') return { x: C.x + nx + 2, y: 1.5, z: C.z + nz, far: 7.5, high: 1.2, from: 1.6, span: 0.5 }; return { x: C.x + nx, y: 1.6 + s * 1.3, z: C.z + nz, far: key === 'allure' ? 12 : 6 + s * 3.4, high: 2 + s, from: 1.6, span: 1 }; } }),
  }));
  nest();
  ctx.dragon = { set, CORNES, AILES, MOTIFS, NOMS };
}
export { dragonModel, ROBES };
