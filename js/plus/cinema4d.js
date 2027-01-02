// 20. Le Cinéma 4D : une salle dont les sièges bougent, du vent, des gouttes, et sept films en relief
// que l'on traverse vraiment. En penchant le stick, on pilote un peu sa rangée.
import { THREE, applyStyle, rng } from '../core.js';
import { sound } from '../audio.js';
import { PLUS } from '../layout.js';
import { glow, cloth, ball, cone, ring } from '../park/kit.js';
import { signpost } from '../park/attractions.js';
import { paint, box, cyl, put, group, bake, board, gold, white, dark, stone, wood, COLORS, neighbour, seatAt, secondSeat, ease, clamp } from './outils.js';

const O = { x: -3600, z: -4200 }, TAU = Math.PI * 2, LONG = 1080, WIDE = 120;
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), tmp3 = new THREE.Vector3();

// La trajectoire de tous les films : un long couloir sinueux vers +z.
const curve = new THREE.CatmullRomCurve3(Array.from({ length: 19 }, (_, i) => new THREE.Vector3(O.x + Math.sin(i * 0.72) * 34, 30 + Math.sin(i * 1.15) * 9, O.z + i * 60)), false, 'centripetal');
const at = (s, out) => curve.getPointAt(clamp(s / LONG, 0, 1), out);

const eye = (g, x, y, z, r = 0.3) => { put(g, ball(r, 12, 9), white(), [x, y, z]); put(g, ball(r * 0.5, 10, 8), dark(), [x, y, z + r * 0.7]); };

// ---------- Les acteurs ----------
const soucoupe = (c) => (g) => {
  put(g, ball(4, 26, 14), paint('#aeb8d0', { rough: 0.2, metal: 0.7 }), [0, 0, 0], null, [1, 0.26, 1]);
  put(g, ball(1.8, 18, 12), glow('#7dffb0', 0.9, 2.2), [0, 0.8, 0]);
  for (let i = 0; i < 10; i++) put(g, ball(0.3, 8, 6), glow(c, 1.2, 2.6), [Math.sin(i * 0.63) * 3.9, 0, Math.cos(i * 0.63) * 3.9]);
};
const boulet = (g) => { put(g, new THREE.IcosahedronGeometry(3, 1), glow('#ff6a1f', 1.1, 2), [0, 0, 0]); for (let i = 0; i < 6; i++) put(g, new THREE.IcosahedronGeometry(1.4, 0), paint('#3a2622', { rough: 1 }), [Math.sin(i * 2.3) * 2.2, Math.cos(i * 1.7) * 2.2, Math.cos(i * 2.3) * 2.2]); };
const neige = (g) => put(g, ball(4, 18, 14), white(), [0, 0, 0]);
const trex = (g) => {
  const c = paint('#5f8a3c', { rough: 0.8 }), b = paint('#c9c07a', { rough: 0.9 });
  put(g, ball(3, 18, 14), c, [0, 7.4, -1], [0.35, 0, 0], [0.85, 1, 1.5]);
  put(g, ball(2.5, 16, 12), b, [0, 6.8, -0.2], [0.35, 0, 0], [0.75, 0.9, 1.3]);
  put(g, cyl(1.1, 1.7, 4, 14), c, [0, 10.4, 2.4], [0.6, 0, 0]);
  put(g, box(2.7, 1.5, 4.6, 0.5), c, [0, 12.9, 5]);
  put(g, box(2.4, 0.7, 4, 0.3), c, [0, 11.3, 4.7], [0.28, 0, 0]);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) put(g, cone(0.17, 0.7, 6), white(), [s * 1.1, 11.95, 3.4 + i * 0.6], [Math.PI, 0, 0]);
  for (const s of [-1, 1]) { eye(g, s * 1.25, 13.7, 5.2, 0.36); put(g, cyl(0.75, 1.2, 4.4, 12), c, [s * 1.9, 4, -1]); put(g, box(1.7, 0.7, 2.8, 0.3), c, [s * 1.9, 1.4, 0]); put(g, cyl(0.22, 0.3, 1.8, 8), c, [s * 1.8, 8.4, 2.4], [1, 0, 0]); }
  for (let i = 0; i < 6; i++) put(g, ball(1.9 - i * 0.28, 12, 9), c, [0, 7 - i * 0.2, -4.4 - i * 1.5]);
};
const diplo = (g) => {
  const c = paint('#6d8fa8', { rough: 0.85 });
  put(g, ball(5, 20, 14), c, [0, 9, 0], null, [0.9, 0.9, 1.5]);
  for (let i = 0; i < 10; i++) put(g, ball(1.9 - i * 0.09, 12, 9), c, [0, 11 + i * 1.5, 6.4 + Math.sin(i * 0.32) * 5]);
  put(g, ball(1.6, 14, 10), c, [0, 26, 8.4], null, [0.9, 0.8, 1.6]);
  for (const s of [-1, 1]) { eye(g, s * 1.1, 26.6, 9.4, 0.3); for (const k of [-4, 4]) put(g, cyl(1.2, 1.5, 9, 12), c, [s * 2.9, 4, k]); }
  for (let i = 0; i < 9; i++) put(g, ball(2 - i * 0.2, 10, 8), c, [0, 8 - i * 0.7, -7 - i * 1.7]);
};
const ptero = (g) => {
  const c = paint('#b0643c', { rough: 0.8 });
  put(g, ball(0.9, 14, 10), c, [0, 0, 0], null, [0.8, 0.8, 2]);
  put(g, cone(0.4, 2.6, 8).rotateX(Math.PI / 2), paint('#ffb52e'), [0, 0.5, 3]);
  put(g, cone(0.3, 1.9, 8).rotateX(-Math.PI / 2), c, [0, 1, 0.7]);
  for (const s of [-1, 1]) { const w = group(g, 0, 0, 0); w.userData.wing = s; put(w, new THREE.PlaneGeometry(6, 2.6).rotateX(-Math.PI / 2), paint('#d88a58', { side: THREE.DoubleSide }), [s * 3.2, 0.2, 0]); eye(g, s * 0.4, 0.8, 1.7, 0.16); }
};
const kraken = (g) => {
  const c = paint('#a8436e', { rough: 0.5 });
  put(g, ball(6, 24, 18), c, [0, 4, 0], null, [1, 1.35, 1]);
  for (const s of [-1, 1]) eye(g, s * 2.4, 4.4, 5, 1.3);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; for (let i = 0; i < 11; i++) put(g, ball(1.35 - i * 0.1, 10, 8), c, [Math.cos(a) * (5.5 + i * 0.9), Math.sin(i * 0.5) * 5 - 1, Math.sin(a) * (5.5 + i * 0.9)]); }
};
const voilier = (g) => { put(g, ball(3, 16, 10), wood(), [0, 0, 0], null, [0.8, 0.6, 2.3]); put(g, cyl(0.2, 0.28, 11, 8), wood(), [0, 6, 0]); put(g, box(6, 5, 0.12), cloth('#fff4e4', '#e2475f', 6), [0, 7, 0.4]); put(g, box(4, 2.4, 0.12), cloth('#fff4e4', '#e2475f', 6), [0, 11, 0.3]); };
const ourson = (g) => { const c = paint('#ff8ad0', { rough: 0.25 }); put(g, ball(3, 18, 14), c, [0, 3, 0], null, [1, 1.1, 0.9]); put(g, ball(2.2, 18, 14), c, [0, 7.2, 0]); for (const s of [-1, 1]) { put(g, ball(0.8, 12, 8), c, [s * 1.6, 9, 0]); put(g, ball(1.1, 12, 8), c, [s * 2.9, 4.4, 0.6]); put(g, ball(1.3, 12, 8), c, [s * 1.6, 0.8, 1]); eye(g, s * 0.8, 7.6, 1.9, 0.36); } };
const donut = (c) => (g) => { put(g, new THREE.TorusGeometry(7, 2.1, 14, 36), paint('#d99a55', { rough: 0.8 }), [0, 0, 0]); put(g, new THREE.TorusGeometry(7, 2, 14, 36), paint(c, { rough: 0.3 }), [0, 0, -0.5], null, [1.01, 1.01, 0.9]); for (let i = 0; i < 26; i++) put(g, box(0.26, 0.9, 0.26, 0.1), paint(COLORS[i % 6]), [Math.cos(i * 0.9) * (6.2 + (i % 3) * 0.8), Math.sin(i * 0.9) * (6.2 + (i % 3) * 0.8), -2.3], [0, 0, i]); };
const yeti = (g) => {
  const c = paint('#f4fbff', { rough: 1 }), b = paint('#8fc4e8', { rough: 0.8 });
  put(g, ball(4, 18, 14), c, [0, 7, 0], null, [1.1, 1.25, 0.9]); put(g, ball(2.5, 18, 14), c, [0, 12.6, 0.6]); put(g, ball(1.8, 16, 12), b, [0, 12.3, 1.8]);
  for (const s of [-1, 1]) { eye(g, s * 0.8, 13, 3.3, 0.42); put(g, cyl(1.1, 1.4, 6.5, 12), c, [s * 5.2, 11, 0], [0, 0, s * -0.7]); put(g, ball(1.5, 12, 9), b, [s * 7.4, 13.6, 0]); put(g, cyl(1.4, 1.6, 4, 12), c, [s * 2, 1.8, 0]); }
  put(g, box(1.5, 0.5, 0.3, 0.1), dark(), [0, 11.3, 3.4]);
};
const fourmi = (g) => { const c = paint('#7a2f22', { rough: 0.35 }); for (const [z, r] of [[-4, 2.4], [0, 1.5], [3, 1.8]]) put(g, ball(r, 16, 12), c, [0, 3, z], null, [0.9, 0.9, 1.15]); for (const s of [-1, 1]) { eye(g, s * 1, 3.8, 4.1, 0.45); put(g, cyl(0.1, 0.1, 3, 6), c, [s * 0.9, 5.4, 4.4], [0.6, 0, s * -0.4]); for (const k of [-1.5, 0, 1.5]) put(g, cyl(0.16, 0.16, 4.4, 6), c, [s * 2.5, 1.9, k], [0, 0, s * 0.9]); } };
const abeille = (g) => { for (let i = 0; i < 5; i++) put(g, ball(2 - Math.abs(i - 2) * 0.3, 16, 12), i % 2 ? dark() : paint('#ffc531'), [0, 0, (i - 2) * 1.1], null, [1, 1, 0.5]); for (const s of [-1, 1]) { eye(g, s * 0.8, 0.5, 2.9, 0.4); const w = group(g, 0, 1.5, 0); w.userData.wing = s; put(w, ball(2, 12, 8), paint('#e8f8ff', { rough: 0.1 }), [s * 2, 0.3, 0], null, [1, 0.06, 0.6]); } };
const arrosoir = (g) => { put(g, cyl(5, 5.4, 9, 24), paint('#2fae8f', { rough: 0.3, metal: 0.3 }), [0, 14, 0], [0, 0, 0.5]); put(g, cyl(0.9, 1.2, 9, 12), paint('#2fae8f', { rough: 0.3, metal: 0.3 }), [-7, 13.6, 0], [0, 0, 0.95]); put(g, cyl(2.4, 1.2, 1.4, 18), gold(), [-10.8, 10.9, 0], [0, 0, 0.95]); };
const arche = (c) => (g) => put(g, new THREE.TorusGeometry(9, 1, 10, 40), glow(c, 1.1, 2.4), [0, 0, 0]);

// ---------- Les films ----------
// « sol » : hauteur du terrain selon l'avancée u et le côté v ; « scene » pose les décors ;
// « acts » : [moment, acteur, mouvement(g, d, t), événement, réplique]. d = distance qui reste.
const side = (r, min = 16, max = 70) => (r() < 0.5 ? -1 : 1) * (min + r() * (max - min));
const passe = (x, y) => (g, d, t) => g.position.set(x + Math.sin(t) * 2, y, 0);
const fonce = (x, y) => (g, d, t) => { g.position.set(x * clamp(1 - d / 130, -0.2, 1.6), y + Math.sin(t * 2) * 1.4, 0); g.rotation.set(t, t * 1.3, 0); };
const surgit = (x, high) => (g, d, t) => { g.position.set(x, -24 + high * clamp((95 - d) / 45, 0, 1) + Math.sin(t * 2.5) * 0.9, 0); g.rotation.set(0, Math.PI, Math.sin(t * 3) * 0.09); };
const vole = (x, y) => (g, d, t) => { g.position.set(x + d * 0.12 * Math.sign(x), y + Math.sin(t * 1.7) * 1.6, 0); g.rotation.set(0.1, Math.PI, 0); g.children.forEach((w) => w.userData.wing && (w.rotation.z = Math.sin(t * 11) * 0.5 * w.userData.wing)); };
const porte = () => (g, d, t) => { g.position.set(0, 1, 0); g.rotation.z = t * 0.5; };
const DARK = 0.6, NOON = 0.4;
export const FILMS = [
  { name: 'La course dans l’espace', hour: DARK, sky: ['#05041c', '#2b1466'], music: 'envol', stars: true,
    scene(g, spot, r) {
      for (let i = 0; i < 210; i++) { const [x, y, z] = spot(r() * LONG, side(r, 12, 95), (r() - 0.5) * 70), k = 0.7 + r() * 4; put(g, new THREE.IcosahedronGeometry(k, 0), paint(['#8a7a72', '#6d6478', '#a08c70'][i % 3], { rough: 1 }), [x, y, z], [r() * 6, r() * 6, 0]); }
      for (const [s, v, h, k, c] of [[260, -120, 20, 34, '#ff9a5a'], [560, 130, -10, 44, '#5ac8ff'], [880, -110, 30, 30, '#b88aff']]) { const p = spot(s, v, h); put(g, ball(k, 40, 28), paint(c, { rough: 0.8 }), p); put(g, new THREE.RingGeometry(k * 1.3, k * 1.9, 60), paint('#ffe9b8', { side: THREE.DoubleSide, rough: 1 }), p, [1.2, 0.3, 0]); }
    },
    acts: [[90, arche('#3ee8ff'), porte(), 'vent', 'Accrochez-vous : vitesse lumière !'], [190, soucoupe('#ff5a5a'), vole(-9, 6), 'choc'], [270, boulet, fonce(7, 2), 'choc', 'Pluie de météorites !'], [330, boulet, fonce(-9, 5), 'choc'], [430, arche('#ff6ad5'), porte(), 'vent'], [540, soucoupe('#ffd23f'), vole(10, 3), 'choc', 'Une soucoupe volante !'], [650, arche('#5aff9a'), porte(), 'vent'], [740, boulet, fonce(3, 7), 'choc'], [840, soucoupe('#8a5aff'), vole(-8, -2), 'choc'], [940, arche('#ffd23f'), porte(), 'vent', 'Un saut dans l’hyperespace !']] },
  { name: 'Le volcan en colère', hour: DARK, sky: ['#1a0708', '#c2431c'], music: 'turbo', ground: '#6b4a42',
    sol: (u, v) => -18 + Math.min(34, Math.max(0, Math.abs(v) - 14) * 0.62) + Math.sin(u * 0.13 + v * 0.3) * 1.6, flood: ['#ff6a1f', -16.4],
    scene(g, spot, r, floor) {
      for (let i = 0; i < 120; i++) { const s = r() * LONG, v = side(r, 20, 70), h = 5 + r() * 16; const [x, y, z] = spot(s, v, floor(s, v)); put(g, cone(1.8 + r() * 2.6, h, 5), paint(i % 2 ? '#7d564a' : '#54393a', { rough: 1 }), [x, y + h / 2 - 1, z], [(r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4]); }
      for (let i = 0; i < 40; i++) { const [x, y, z] = spot(r() * LONG, (r() - 0.5) * 22, -16); put(g, ball(1 + r() * 2, 12, 8), glow('#ffb23c', 1.2, 2.2), [x, y, z], null, [1, 0.4, 1]); }
      const p = spot(LONG, 0, -20); put(g, new THREE.CylinderGeometry(16, 90, 90, 30, 1, true), paint('#352423', { rough: 1, side: THREE.DoubleSide }), [p[0], p[1] + 30, p[2] + 110]);
    },
    acts: [[120, boulet, fonce(8, 3), 'choc', 'Le volcan se réveille !'], [210, boulet, fonce(-8, 1), 'choc'], [290, boulet, surgit(6, 25), 'chaud'], [370, boulet, fonce(4, 7), 'choc'], [460, boulet, surgit(-7, 27), 'chaud', 'La lave monte !'], [540, boulet, fonce(-6, 4), 'choc'], [620, boulet, fonce(8, 0), 'choc'], [720, boulet, surgit(0, 15), 'chaud', 'Plus vite, elle nous rattrape !'], [800, boulet, fonce(6, 6), 'choc'], [880, boulet, fonce(-9, 3), 'choc'], [970, arche('#ffd23f'), porte(), 'vent', 'Sauvés, de justesse !']] },
  { name: 'La tempête en mer', hour: 0.42, sky: ['#26364c', '#7d95a6'], music: 'marins', ground: '#1f6f94',
    sol: (u, v) => -13 + Math.sin(u * 0.09 + v * 0.05) * 4.5 + Math.sin(v * 0.14 - u * 0.05) * 2.4 + Math.min(9, Math.abs(v) * 0.09),
    scene(g, spot, r, floor) {
      for (let i = 0; i < 46; i++) { const s = r() * LONG, v = side(r, 24, 80), h = 8 + r() * 18, [x, y, z] = spot(s, v, floor(s, v)); put(g, cone(4 + r() * 4, h, 6), paint('#3d4a55', { rough: 0.9 }), [x, y + h / 2 - 3, z], [0, r() * 6, (r() - 0.5) * 0.2]); }
      for (let i = 0; i < 90; i++) { const s = r() * LONG, v = (r() - 0.5) * 90, [x, y, z] = spot(s, v, floor(s, v) + 0.3); put(g, ball(1.4, 10, 6), white(), [x, y, z], null, [2.4, 0.3, 0.8]); }
      const [x, y, z] = spot(1000, 34, -12); put(g, cyl(3, 4.4, 34, 20), cloth('#ffffff', '#e2202f', 4), [x, y + 17, z]); put(g, cyl(3.6, 3.6, 3, 20), glow('#ffe27a', 1.4, 3), [x, y + 35, z]); put(g, cone(4, 3, 20), paint('#e2202f'), [x, y + 38, z]);
    },
    acts: [[110, voilier, passe(-16, -9), 'eau', 'Quel temps de chien !'], [230, kraken, surgit(0, 9), 'eau', 'Le kraken !'], [340, voilier, passe(15, -9), 'eau'], [450, kraken, surgit(13, 18), 'eau'], [560, voilier, passe(-13, -8), 'vent'], [660, kraken, surgit(-13, 20), 'eau', 'Il revient !'], [780, voilier, passe(14, -9), 'eau'], [900, kraken, surgit(0, 7), 'eau'], [990, arche('#ffe27a'), porte(), 'vent', 'Le phare ! Nous sommes sauvés.']] },
  { name: 'Au temps des dinosaures', hour: NOON, sky: ['#3f8fc4', '#f4e6a8'], music: 'jungle', ground: '#4f8a3a',
    sol: (u, v) => -17 + Math.max(0, Math.abs(v) - 24) * 0.28 + Math.sin(u * 0.08 + v * 0.11) * 1.8,
    scene(g, spot, r, floor) {
      for (let i = 0; i < 190; i++) { const s = r() * LONG, v = side(r, 15, 85), h = 9 + r() * 15, [x, y, z] = spot(s, v, floor(s, v)); put(g, cyl(0.5, 0.9, h, 8), wood(), [x, y + h / 2, z], [0, 0, (r() - 0.5) * 0.15]); for (let k = 0; k < 6; k++) put(g, cone(0.9, 6.4, 4), paint(i % 2 ? '#2f8a3f' : '#57a83c', { rough: 0.9 }), [x + Math.cos(k * 1.05) * 2.6, y + h + 0.4, z + Math.sin(k * 1.05) * 2.6], [Math.sin(k * 1.05) * 1.8, 0, -Math.cos(k * 1.05) * 1.8], [1, 1, 0.3]); }
      for (let i = 0; i < 90; i++) { const s = r() * LONG, v = (r() - 0.5) * 60, [x, y, z] = spot(s, v, floor(s, v)); put(g, ball(1.6 + r() * 1.6, 10, 7), paint(['#3f9a4a', '#77b84a', '#d86a9a'][i % 3], { rough: 1 }), [x, y, z], null, [1, 0.7, 1]); }
      for (const [s, v] of [[240, 44], [620, -48], [860, 46]]) { const p = spot(s, v, floor(s, v)), d = group(g, ...p, v > 0 ? -1.3 : 1.3); diplo(d); }
    },
    acts: [[100, ptero, vole(8, 7), 'vent', 'Regardez, un ptéranodon !'], [200, trex, surgit(13, 9), 'choc', 'Un tyrannosaure !'], [320, ptero, vole(-9, 4), 'vent'], [400, diplo, passe(-24, -17), 'eau', 'Il éternue sur nous !'], [520, trex, surgit(-13, 9), 'choc'], [640, ptero, vole(5, 3), 'vent'], [730, trex, surgit(0, 3), 'choc', 'Baissez-vous !'], [850, ptero, vole(-7, 8), 'vent'], [950, trex, surgit(15, 9), 'choc']] },
  { name: 'La planète des bonbons', hour: NOON, sky: ['#ff9ad8', '#fff1b8'], music: 'comptine', ground: '#ffb7dd',
    sol: (u, v) => -15 + Math.sin(u * 0.07) * 2 + Math.cos(v * 0.11) * 2.6 + Math.max(0, Math.abs(v) - 30) * 0.2,
    scene(g, spot, r, floor) {
      for (let i = 0; i < 130; i++) {
        const s = r() * LONG, v = side(r, 14, 80), h = 7 + r() * 14, [x, y, z] = spot(s, v, floor(s, v)), c = COLORS[i % 6];
        if (i % 3 === 0) { put(g, cyl(0.4, 0.4, h, 8), white(), [x, y + h / 2, z]); put(g, ball(3, 18, 12), paint(c, { rough: 0.2 }), [x, y + h + 2, z], null, [1, 1, 0.35]); put(g, new THREE.TorusGeometry(1.8, 0.3, 8, 24), white(), [x, y + h + 2, z - 1]); }
        else if (i % 3 === 1) { put(g, cyl(0.8, 0.8, h, 12), cloth('#ffffff', '#e2475f', 8), [x, y + h / 2, z]); put(g, new THREE.TorusGeometry(2, 0.8, 10, 20, Math.PI), cloth('#ffffff', '#e2475f', 8), [x + 2, y + h, z]); }
        else { put(g, cyl(3.4, 2.4, 3.4, 18), cloth('#c98a50', '#8a5a2c', 16), [x, y + 1.7, z]); put(g, ball(3.4, 18, 12), paint(c, { rough: 0.5 }), [x, y + 4, z], null, [1, 0.8, 1]); put(g, ball(0.8, 12, 9), paint('#e2202f', { rough: 0.2 }), [x, y + 7, z]); }
      }
    },
    acts: [[90, donut('#ff7ab8'), porte(), 'vent', 'À travers le beignet !'], [190, ourson, surgit(9, 12), 'choc', 'Un ourson géant !'], [290, donut('#8b5a3c'), porte(), 'vent'], [390, ourson, surgit(-9, 12), 'choc'], [480, donut('#5ac8ff'), porte(), 'eau', 'Averse de sirop !'], [590, ourson, surgit(0, 5), 'choc'], [700, donut('#ffd23f'), porte(), 'vent'], [800, ourson, surgit(11, 14), 'eau'], [930, donut('#8fe08a'), porte(), 'vent', 'Encore un pour la route !']] },
  { name: 'Le réveil du yéti', hour: 0.3, sky: ['#5f9fe0', '#eaf6ff'], music: 'flocons', ground: '#f2f9ff',
    sol: (u, v) => -16 + Math.min(50, Math.max(0, Math.abs(v) - 17) * 0.9) + Math.sin(u * 0.1 + v * 0.2) * 1.4,
    scene(g, spot, r, floor) {
      for (let i = 0; i < 170; i++) { const s = r() * LONG, v = side(r, 15, 60), h = 7 + r() * 9, [x, y, z] = spot(s, v, floor(s, v)); if (i % 3) for (let k = 0; k < 3; k++) put(g, cone(h * (0.34 - k * 0.08), h * 0.45, 9), k === 2 ? white() : paint('#2f6f5a', { rough: 1 }), [x, y + h * (0.25 + k * 0.25), z]); else put(g, cone(1.4, h * 1.4, 6), paint('#a8dcf8', { rough: 0.1, metal: 0.2 }), [x, y + h * 0.6, z], [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5]); }
    },
    acts: [[110, neige, fonce(7, 2), 'neige', 'Attention, boules de neige !'], [210, yeti, surgit(11, 12), 'choc', 'Le yéti !'], [320, neige, fonce(-8, 4), 'neige'], [400, neige, fonce(5, 1), 'neige'], [500, yeti, surgit(-11, 12), 'choc', 'Il veut jouer !'], [620, neige, fonce(-5, 6), 'neige'], [710, yeti, surgit(0, 3), 'choc'], [810, neige, fonce(8, 3), 'neige'], [930, yeti, surgit(12, 13), 'vent', 'Il vous dit au revoir.']] },
  { name: 'Rétrécis dans le jardin', hour: NOON, sky: ['#4fb0ee', '#e8f8d0'], music: 'balade', ground: '#6f9a45',
    sol: (u, v) => -15 + Math.sin(u * 0.11 + v * 0.17) * 1.5 + Math.max(0, Math.abs(v) - 40) * 0.2,
    scene(g, spot, r, floor) {
      for (let i = 0; i < 620; i++) { const s = r() * LONG, v = side(r, 11, i % 2 ? 34 : 80), h = 14 + r() * 30, [x, y, z] = spot(s, v, floor(s, v)); put(g, cone(1.5, h, 4), paint(i % 2 ? '#4fae3c' : '#7ccc4a', { rough: 0.8 }), [x, y + h / 2, z], [(r() - 0.5) * 0.35, r() * 6, (r() - 0.5) * 0.35], [1, 1, 0.3]); }
      for (let i = 0; i < 44; i++) {
        const s = r() * LONG, v = side(r, 17, 60), h = 15 + r() * 14, [x, y, z] = spot(s, v, floor(s, v)), c = ['#ffffff', '#ff6a9a', '#ffd23f', '#a97cff'][i % 4];
        put(g, cyl(0.5, 0.7, h, 8), paint('#3f9a3c'), [x, y + h / 2, z]);
        for (let k = 0; k < 9; k++) put(g, ball(2.4, 10, 7), paint(c, { rough: 0.7 }), [x + Math.cos(k * 0.7) * 3.6, y + h + Math.sin(k * 0.7) * 3.6, z - 0.4], [0, 0, k * 0.7], [1, 0.5, 0.25]);
        put(g, ball(2, 14, 10), paint('#ffb52e', { rough: 0.9 }), [x, y + h, z], null, [1, 1, 0.5]);
      }
      for (let i = 0; i < 16; i++) { const s = r() * LONG, v = side(r, 14, 40), [x, y, z] = spot(s, v, floor(s, v)); put(g, cyl(1.4, 1.9, 7, 14), white(), [x, y + 3.5, z]); put(g, ball(5, 20, 12), paint('#e2303f', { rough: 0.5 }), [x, y + 7, z], null, [1, 0.6, 1]); for (let k = 0; k < 7; k++) put(g, ball(0.8, 8, 6), white(), [x + Math.cos(k * 0.9) * 3.4, y + 9, z + Math.sin(k * 0.9) * 3.4]); }
    },
    acts: [[100, fourmi, surgit(-9, 10), 'choc', 'Une fourmi géante !'], [200, abeille, vole(7, 5), 'vent'], [300, arrosoir, passe(13, -4), 'eau', 'Quelqu’un arrose le jardin !'], [420, fourmi, surgit(9, 10), 'choc'], [520, abeille, vole(-7, 3), 'vent', 'Bzzz…'], [630, arrosoir, passe(13, -3), 'eau'], [740, fourmi, surgit(0, 6), 'choc'], [840, abeille, vole(4, 6), 'vent'], [940, arrosoir, passe(13, -4), 'eau', 'Et voilà la douche !']] },
];
const FORCES = [['immobiles', 0], ['doux', 0.5], ['normal', 1], ['forts', 1.6], ['déchaînés', 2.4]];
const EFFETS = [['tout', 'vent eau neige chaud'], ['vent seulement', 'vent'], ['eau seulement', 'eau neige'], ['aucun', ''], ['double dose', 'vent eau neige chaud fort']];

export function cinema4d(ctx) {
  const still = group(ctx.still), { x, z, w, d } = PLUS.cinema;
  // ---------- La salle, dans le parc ----------
  put(still, box(w, 6, d, 0.3), paint('#2a2463', { rough: 0.6 }), [x, 3, z]);
  put(still, box(w + 0.6, 0.5, d + 0.6, 0.15), gold(), [x, 6.1, z]);
  put(still, box(w - 1.4, 3.3, 0.16), paint('#120f33'), [x, 3.7, z + d / 2 + 0.06]);
  put(still, box(w - 1, 0.3, 2), cloth('#e2475f', '#fff4e4', 18), [x, 1.95, z + d / 2 + 1], [0.1, 0, 0]);
  for (let i = 0; i < 24; i++) ctx.bulbs.push([x - w / 2 + 0.5 + (i * (w - 1)) / 23, 5.5, z + d / 2 + 0.16]);
  // Une grande bobine et des lunettes rouge et bleu sur le toit.
  put(still, cyl(1.7, 1.7, 0.5, 30).rotateX(Math.PI / 2), paint('#d5dae4', { rough: 0.3, metal: 0.7 }), [x - 2.6, 8, z + 1]);
  for (let i = 0; i < 5; i++) put(still, cyl(0.42, 0.42, 0.56, 16).rotateX(Math.PI / 2), dark(), [x - 2.6 + Math.cos(i * 1.257) * 1, 8 + Math.sin(i * 1.257) * 1, z + 1]);
  for (const [s, c] of [[-1, '#ff3a4a'], [1, '#2aa8ff']]) { put(still, box(1.8, 1.3, 0.2, 0.1), white(), [x + 2.3 + s * 1.05, 7.4, z + 1]); put(still, box(1.4, 0.9, 0.26, 0.08), glow(c, 0.8, 2), [x + 2.3 + s * 1.05, 7.4, z + 1]); }
  for (let i = 0; i < 3; i++) put(still, box(1.9, 2.6, 0.1, 0.05), paint(['#ff8a3c', '#4fae7a', '#a97cff'][i], { rough: 0.6 }), [x - 3 + i * 3, 3.7, z + d / 2 + 0.18]), put(still, ball(0.6, 14, 10), glow(['#ffd23f', '#d8ffb0', '#ffb7e6'][i], 0.8, 2), [x - 3 + i * 3, 3.9, z + d / 2 + 0.26], null, [1, 1, 0.2]);
  ctx.solids.push({ x, z, hw: w / 2 + 0.2, hd: d / 2 + 0.2, tall: 6 });
  const spot = { x, z: z + d / 2 + 3 };
  signpost(ctx.root, still, x - w / 2 - 0.2, z + d / 2 + 2.6, 'Le Cinéma 4D', '#e2475f', 0);

  // ---------- La rangée de sièges ----------
  const field = group(ctx.root), cabin = group(field), row = group(cabin), solid = group(row);
  put(solid, box(4.6, 0.24, 2.2, 0.1), paint('#2a2463'), [0, -0.1, 0]);
  put(solid, box(4.6, 0.16, 0.2, 0.06), glow('#3ee8ff', 1, 2.2), [0, 0.02, 1.08]);
  for (let i = 0; i < 4; i++) { const sx = -1.5 + i; put(solid, box(0.84, 0.34, 0.8, 0.14), paint('#e2475f', { rough: 0.7 }), [sx, 0.26, 0]); put(solid, box(0.84, 1.15, 0.24, 0.12), paint('#e2475f', { rough: 0.7 }), [sx, 0.9, -0.46]); }
  for (let i = 0; i < 5; i++) put(solid, box(0.1, 0.5, 0.7, 0.05), gold(), [-2 + i, 0.48, 0.02]);
  put(solid, cyl(0.06, 0.06, 4.2, 8).rotateZ(Math.PI / 2), paint('#d5dae4', { rough: 0.2, metal: 0.8 }), [0, 0.86, 0.5]);
  for (const s of [-1.9, 1.9]) put(solid, cyl(0.06, 0.06, 0.8, 8), paint('#d5dae4', { rough: 0.2, metal: 0.8 }), [s, 0.48, 0.5]);
  bake(solid);
  const mates = [-1.5, -0.5, 0.5, 1.5].map((sx) => { const m = group(row); neighbour(m, sx, 0.46, 0.02); return m; });
  const place = (i) => seatAt(row, -1.5 + i, -0.02, 0.02);
  const seats = [place(1), place(2)];

  // ---------- Le décor du film ----------
  const sky = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, vertexColors: true });
  const dome = put(field, new THREE.SphereGeometry(560, 32, 20), { toon: sky, real: sky }, [0, 0, 0]);
  dome.castShadow = dome.receiveShadow = false;
  dome.renderOrder = -5;
  const stars = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false }));
  { const r = rng(9), a = []; for (let i = 0; i < 900; i++) { tmp.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(500); a.push(tmp.x, tmp.y, tmp.z); } stars.geometry.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
  stars.frustumCulled = false;
  field.add(stars);
  let film = -1, set = null, cast = [], s = 0, speed = 0, step = 0;
  const frameAt = (k) => { at(k, tmp); at(k + 2, tmp2); return Math.atan2(tmp2.x - tmp.x, tmp2.z - tmp.z); };
  const spotAt = (k, v, h) => { const a = frameAt(Math.min(k, LONG - 4)); return [tmp.x + Math.cos(a) * v, tmp.y + h, tmp.z - Math.sin(a) * v]; };
  const load = (n) => {
    if (n === film) return;
    film = n;
    const f = FILMS[n], r = rng(700 + n), floor = (u, v) => f.sol?.(u, v) ?? -20;
    set?.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    set?.removeFromParent();
    set = group(field);
    // Le ciel : un dégradé du haut vers l'horizon.
    const top = new THREE.Color(f.sky[0]), low = new THREE.Color(f.sky[1]), p = dome.geometry.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const k = clamp(p.getY(i) / 560 * 1.7 + 0.12, 0, 1), q = low.clone().lerp(top, k); c.push(q.r, q.g, q.b); }
    dome.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    stars.visible = Boolean(f.stars);
    const strip = (fn, pair, half, cols) => {
      const pos = [], idx = [], rows = 190;
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const u = (i / rows) * LONG, v = -half + (j / cols) * half * 2; pos.push(...spotAt(u, v, fn(u, v))); }
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      put(set, geo, pair, [0, 0, 0]);
    };
    if (f.sol) strip(f.sol, paint(f.ground, { rough: 1, side: THREE.DoubleSide }), WIDE, 26);
    if (f.flood) strip(() => f.flood[1], glow(f.flood[0], 1.1, 1.9), 22, 4);
    const fixed = group(set);
    f.scene(fixed, spotAt, r, floor);
    bake(fixed, { cast: false });
    cast = f.acts.map(([k, make, move, event, line]) => {
      const g = group(set), body = group(g);
      make(body);
      const wings = body.children.filter((o) => o.userData.wing);
      wings.forEach((o) => o.removeFromParent());
      bake(body, { cast: false });
      wings.forEach((o) => body.add(o));
      const a = frameAt(k);
      g.position.copy(tmp);
      g.rotation.y = a;
      g.visible = false;
      return { k, g, body, move, event, line, done: false };
    });
    applyStyle(set);
  };

  // ---------- Le vent, les gouttes, le fondu ----------
  const wet = document.createElement('div'), black = document.createElement('div');
  wet.className = 'gouttes';
  black.className = 'fondu-film';
  black.style.opacity = 0;
  document.body.append(wet, black);
  const frame = () => {
    const guests = ctx.guests().filter((g) => g.base === ride), r = guests.length === 1 ? ctx.events.rect?.(guests[0]) : null;
    for (const e of [wet, black]) e.style.inset = r ? 'auto' : '', e.style.left = r ? `${r.x}px` : '', e.style.top = r ? `${r.y}px` : '', e.style.width = r ? `${r.w}px` : '', e.style.height = r ? `${r.h}px` : '';
  };
  const drops = (n) => {
    for (let i = 0; i < n; i++) {
      const drop = document.createElement('i'), size = 8 + Math.random() * 26;
      drop.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 78}%;width:${size}px;height:${size * 1.15}px;animation-delay:${Math.random() * 0.3}s`;
      drop.addEventListener('animationend', () => drop.remove());
      wet.append(drop);
    }
  };
  const has = (what) => EFFETS[opt('effets')][1].includes(what);
  let jolt = 0, gust = 0, heat = 0, bank = 0, lift = 0, sx = 0, sy = 0;
  const opt = (id) => ride.options.find((o) => o.id === id).at;
  const event = (a) => {
    const more = has('fort') ? 2 : 1;
    jolt = 1;
    if (a.event === 'choc') sound.boom();
    if (a.event === 'vent') (gust = has('vent') ? 1.6 * more : 0), sound.hiss(1.4, { freq: 500, to: 2600, q: 0.6, gain: 0.3 });
    if (a.event === 'eau' || a.event === 'neige') { sound.splash(); if (has(a.event)) drops(26 * more); }
    if (a.event === 'chaud') { sound.hiss(1.2, { freq: 300, to: 900, gain: 0.4 }); if (has('chaud')) heat = 1; }
    if (a.line) ctx.events.say(ride, a.line);
    if (Math.random() < 0.4) sound.voice('youhou');
  };
  const begin = (n) => {
    load(n);
    s = 6;
    speed = 0;
    step = 1;
    cast.forEach((a) => (a.done = false));
    ride.music = FILMS[n].music;
    ctx.mood({ hour: FILMS[n].hour, music: FILMS[n].music });
    ctx.events.say(ride, `Silence dans la salle… ${FILMS[n].name} !`);
  };
  const choose = () => { if (opt('film')) return opt('film') - 1; let n; do n = Math.floor(Math.random() * FILMS.length); while (n === film); return n; };
  const ride = {
    id: 'cinema', name: 'Le Cinéma 4D', pose: 'sit', spot, places: 1, placeName: 'Place', distance: 5.2, eyeHeight: 1.45, eyeAhead: 0.3, roll: 0.8,
    noSpeed: true, boost: true, starts: true, speed: 0, seat: seats[0], follow: true, yaw: 0, actName: 'Changer de film',
    tip: 'Le stick penche la rangée : esquivez ce qui arrive. Le bouton d’action change de film.',
    place() {},
    board() { begin(choose()); return 0; },
    leave() { step = 0; ctx.mood(null); this.music = undefined; wet.textContent = ''; black.style.opacity = 0; },
    act() { black.style.opacity = 1; step = 3; },
    second() { return secondSeat(row, 0.5, -0.02, 0.02, mates[2]); },
  };
  ride.options = [
    { id: 'film', title: 'Film', names: ['surprise', ...FILMS.map((f) => f.name)], at: 0, usual: 0, set: (i) => { if (step && i && i - 1 !== film) begin(i - 1); } },
    { id: 'sieges', title: 'Sièges qui bougent', names: FORCES.map((f) => f[0]), at: 2, usual: 2, set() {} },
    { id: 'effets', title: 'Vent et eau', names: EFFETS.map((f) => f[0]), at: 0, usual: 0, set() {} },
    { id: 'rythme', title: 'Rythme du film', names: ['ralenti', 'calme', 'normal', 'rapide', 'accéléré'], at: 2, usual: 2, set() {} },
  ];
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    field.visible = mine;
    if (!mine) return;
    const entry = on.get(ride);
    frame();
    mates[1].visible = false;
    if (step === 3) { // le fondu, puis le film suivant
      black.style.opacity = Math.min(1, Number(black.style.opacity) + dt * 1.6);
      if (Number(black.style.opacity) >= 1 && (gust -= dt) < -0.3) (gust = 0), begin(choose());
    } else black.style.opacity = Math.max(0, Number(black.style.opacity) - dt * 1.2);
    const pace = [0.5, 0.75, 1, 1.35, 1.8][opt('rythme')], want = ride.waiting ? 0 : (23 + Math.sin(s * 0.03) * 6) * pace * (entry?.boost ? 1.9 : 1) * (1 + gust * 0.4);
    speed = ease(speed, want, dt, 1.4);
    s += speed * dt;
    if (s > LONG - 40 && step === 1) (step = 3), ctx.events.say(ride, 'Fin. Applaudissements !'), sound.applause?.();
    // Chaque joueur penche la rangée de son côté.
    const a = entry?.main, b = entry?.duo, px = clamp((a?.x ?? 0) + (b?.x ?? 0), -1, 1), py = clamp((a?.y ?? 0) + (b?.y ?? 0), -1, 1);
    sx = ease(sx, -px * 7, dt, 1.8);
    sy = ease(sy, py * 4, dt, 1.8);
    bank = ease(bank, px * 0.35, dt, 3);
    jolt = Math.max(0, jolt - dt * 1.1);
    if (step !== 3) gust = Math.max(0, gust - dt * 0.8);
    heat = Math.max(0, heat - dt * 0.7);
    const force = FORCES[opt('sieges')][1], ang = frameAt(Math.min(s, LONG - 4)), climb = Math.atan2(tmp2.y - tmp.y, 2), ahead = frameAt(Math.min(s + 24, LONG - 4)) - ang;
    at(s, tmp);
    cabin.position.set(tmp.x + Math.cos(ang) * sx, tmp.y + sy, tmp.z - Math.sin(ang) * sx);
    cabin.rotation.y = ride.yaw = ang;
    lift = ease(lift, -climb * 1.1, dt, 4);
    row.rotation.set(lift * force * 0.8 + Math.sin(time * 31) * jolt * 0.07 * force, 0, bank - ahead * 0.9 * force + Math.sin(time * 37) * jolt * 0.09 * force + Math.sin(time * 1.7) * 0.03 * force);
    row.position.set(Math.sin(time * 41) * jolt * 0.12 * force, Math.sin(time * 2.1) * 0.06 * force + Math.sin(time * 29) * jolt * 0.14 * force, 0);
    dome.position.copy(cabin.position);
    stars.position.copy(cabin.position);
    for (const c of cast) {
      const dist = c.k - s;
      c.g.visible = dist > -60 && dist < 300;
      if (!c.g.visible) continue;
      c.move(c.body, dist, time);
      if (!c.done && dist < 16) (c.done = true), event(c);
    }
    // Les traits de vent, la neige, les braises.
    const f = FILMS[film], spray = ctx.effects.spray;
    for (let i = 0; i < (gust > 0 ? 5 : 1); i++) if (speed > 4) {
      tmp3.set((Math.random() - 0.5) * 26, (Math.random() - 0.4) * 15, 22 + Math.random() * 14).applyEuler(cabin.rotation).add(cabin.position);
      spray.emit(tmp3, tmp2.set(0, film === 5 ? -3 : 0, -speed * 0.7).applyEuler(cabin.rotation), heat > 0 || film === 1 ? '#ffae5a' : film === 4 ? '#ffd0ee' : '#eef8ff', 1, 0.9);
    }
    if (f.name && film === 2 && Math.random() < dt * 0.25) sound.boom();
    ride.speed = speed;
  });
  field.visible = false;
  ctx.rides.push(ride);
  void stone; void wood; void cone; void ring; void board; void seats[1];
}
