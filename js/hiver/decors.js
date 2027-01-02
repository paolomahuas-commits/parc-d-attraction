// Les petites décorations du Parc des neiges : bonshommes de neige qui racontent chacun une histoire,
// sculptures de glace éclairées, animaux, lanternes, moulins à vent, sucres d'orge… Chaque saynète
// cherche une place libre près de l'endroit voulu : jamais sur une piste, un rond ou un chemin.
import { THREE, applyStyle, mergeGeometries } from '../core.js';
import { paint, glow, box, cyl, cone, ball, put, group, board, bake, beam } from '../park/kit.js';
import { deer, penguin, fox, owl, bunny, dog, gallop, RACES } from './betes.js';
import { SLED, SNOWMOBILE } from './circuit.js';
import { LOOP } from './biathlon.js';
import { O } from './commun.js';

const TAU = Math.PI * 2;
// Les terrains de jeu, à leur plus grande taille : [x de, à, z de, à].
const RESERVES = [[12, 50, 11, 43], [-65, -39, -35, 1], [49.5, 58.5, 9, 51], [-64.5, -45.5, 6, 25.5], [-26, -12, 23, 37.5], [5, 43, -37, 0], [57, 76, -42, 40], [-56, -40, 30, 47], [-42, 30, -110, -30]];

export function decors(ctx) {
  const { still, moving, solids, floor, rand } = ctx;
  const snow = paint('#f7fbff', { rough: 0.95 }), ink = paint('#20242e'), carrot = paint('#ff8a1f'), twig = paint('#5a3a26', { rough: 0.9 }), wood = paint('#8a5a3b', { rough: 0.85 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.4 }), red = paint('#d93a4e', { rough: 0.5 }), cream = paint('#fff7ef');
  const lively = [];

  // ---------- Où poser ----------
  const along = (track, x, z, room) => track.some(([ax, az], i) => {
    const [bx, bz] = track[(i + 1) % track.length], k = THREE.MathUtils.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
    return Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k) < room;
  });
  const marks = ctx.park.spots.filter((s) => Math.hypot(s.x - O.x, s.z - O.z) < 130);
  const free = (x, z, r) => {
    if (Math.hypot(x, z) > 97 - r) return false;
    if (along(SLED, x, z, 4.6 + r) || along(SNOWMOBILE, x, z, 5.2 + r)) return false;
    // L'allée du milieu, la patinoire, les terrains de jeu et les pistes restent dégagés.
    if (Math.abs(x) < 2.6 + r && z > -2 && z < 36) return false;
    if (((x + 21) / (17 + r)) ** 2 + ((z + 3) / (13 + r)) ** 2 < 1) return false;
    if (along(LOOP, x, z, 2.6 + r) || ctx.root.userData.onPath?.(O.x + x, O.z + z, r + 0.15)) return false;
    if (RESERVES.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r)) return false;
    if (marks.some((s) => Math.hypot(s.x - O.x - x, s.z - O.z - z) < 2.6 + r)) return false;
    return !solids.some((s) => Math.hypot(s.x - O.x - x, s.z - O.z - z) < (s.r ?? 0.5) + r + 0.35);
  };
  // La place libre la plus proche de l'endroit voulu, en spirale ; rien si tout est pris.
  const find = (x, z, r, far = 9) => {
    for (let k = 0; k < 320; k++) {
      const a = k * 2.4, d = k < 90 ? Math.sqrt(k / 90) * far : far + ((k - 90) / 230) * 34, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if (free(px, pz, r)) return [px, pz];
    }
    return null;
  };
  // « make(groupe) » : la saynète, tournée vers « ry » ; par défaut, vers le milieu du village.
  const posed = [];
  const at = (x, z, r, make, { ry, h = 1.6, live = false, near = false } = {}) => {
    const spot = near ? (free(x, z, r) ? [x, z] : null) : find(x, z, r);
    if (!spot) return null;
    const [px, pz] = spot, y = floor(O.x + px, O.z + pz);
    const g = group(live ? moving : still, O.x + px, y, O.z + pz, ry ?? Math.atan2(-px, 8 - pz));
    make(g);
    solids.push({ x: O.x + px, z: O.z + pz, r: Math.max(0.3, r * 0.85), h: y + h });
    posed.push([px, pz]);
    return g;
  };

  // ---------- Les bonshommes de neige ----------
  // Trois boules, un visage, puis ce qui en fait quelqu'un.
  const snowman = (parent, { x = 0, z = 0, y = 0, ry = 0, k = 1, scarf = '#e2475f', hat = 'haut', look = 0, arms = [1.05, 1.05], smile = true, tilt = 0, sleepy = false } = {}) => {
    const g = group(parent, x, y, z, ry);
    g.scale.setScalar(k);
    g.rotation.z = tilt;
    put(g, ball(0.55, 18, 14).scale(1, 0.92, 1), snow, [0, 0.46, 0]);
    put(g, ball(0.41, 18, 14), snow, [0, 1.18, 0]);
    const head = group(g, 0, 1.74, 0, look);
    put(head, ball(0.3, 18, 14), snow, [0, 0, 0]);
    put(head, cone(0.055, 0.34, 9), carrot, [0, 0, 0.43], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      if (sleepy) put(head, box(0.11, 0.022, 0.03, 0.005), ink, [s * 0.11, 0.08, 0.28], [0, 0, s * 0.15]);
      else put(head, ball(0.042, 9, 7), ink, [s * 0.11, 0.09, 0.265]);
      const a = arms[s < 0 ? 0 : 1], arm = group(g, s * 0.36, 1.27, 0.04);
      arm.rotation.z = s * -a + (s > 0 ? Math.PI / 2 : -Math.PI / 2);
      put(arm, cyl(0.022, 0.032, 0.62, 6), twig, [s * 0.28, 0, 0], [0, 0, Math.PI / 2]);
      for (const f of [-0.5, 0, 0.5]) put(arm, cyl(0.012, 0.016, 0.16, 5), twig, [s * 0.63, f * 0.1, 0], [0, 0, Math.PI / 2 + f]);
    }
    for (let i = -2; i <= 2; i++) put(head, ball(0.021, 7, 5), ink, [i * 0.05, -0.1 + (smile ? i * i * 0.011 : -i * i * 0.011), 0.28 - Math.abs(i) * 0.008]);
    for (let i = 0; i < 3; i++) put(g, ball(0.038, 8, 6), ink, [0, 1.02 + i * 0.15, 0.4 - Math.abs(i - 1) * 0.014]);
    if (scarf) {
      put(g, new THREE.TorusGeometry(0.28, 0.075, 9, 22).rotateX(Math.PI / 2), paint(scarf, { rough: 0.9 }), [0, 1.5, 0]);
      put(g, box(0.15, 0.48, 0.06, 0.025), paint(scarf, { rough: 0.9 }), [0.17, 1.26, 0.38], [-0.14, 0, 0.1]);
      for (const d of [-0.05, 0, 0.05]) put(g, box(0.025, 0.1, 0.03, 0.008), paint(scarf, { rough: 0.9 }), [0.2 + d, 0.99, 0.42]);
    }
    hats[hat]?.(head);
    return g;
  };
  const hats = {
    haut(h) { put(h, cyl(0.29, 0.29, 0.045, 22), ink, [0, 0.23, 0]); put(h, cyl(0.19, 0.18, 0.36, 20), ink, [0, 0.42, 0]); put(h, cyl(0.193, 0.193, 0.07, 20), red, [0, 0.29, 0]); },
    bonnet(h) { put(h, ball(0.3, 16, 10).scale(1, 0.72, 1), paint('#3f7fd8', { rough: 0.95 }), [0, 0.14, 0]); put(h, new THREE.TorusGeometry(0.27, 0.06, 8, 20).rotateX(Math.PI / 2), cream, [0, 0.13, 0]); put(h, ball(0.085), cream, [0, 0.4, 0]); },
    toque(h) { put(h, cyl(0.2, 0.19, 0.22, 18), cream, [0, 0.33, 0]); for (let i = 0; i < 6; i++) put(h, ball(0.12, 10, 8), cream, [Math.sin(i * TAU / 6) * 0.13, 0.5, Math.cos(i * TAU / 6) * 0.13]); put(h, ball(0.14), cream, [0, 0.56, 0]); },
    couronne(h) { put(h, cyl(0.24, 0.22, 0.14, 20), gold, [0, 0.27, 0]); for (let i = 0; i < 7; i++) { const a = (i * TAU) / 7; put(h, cone(0.055, 0.17, 5), gold, [Math.sin(a) * 0.22, 0.41, Math.cos(a) * 0.22]); put(h, ball(0.03, 8, 6), red, [Math.sin(a) * 0.22, 0.51, Math.cos(a) * 0.22]); } },
    pirate(h) { put(h, ball(0.33, 16, 10).scale(1.25, 0.5, 0.75), ink, [0, 0.27, 0]); put(h, box(0.06, 0.22, 0.03, 0.01), cream, [0, 0.33, 0.24], [0, 0, 0.8]); put(h, box(0.06, 0.22, 0.03, 0.01), cream, [0, 0.33, 0.24], [0, 0, -0.8]); put(h, ball(0.065, 9, 7).scale(1, 1, 0.4), ink, [-0.11, 0.09, 0.285]); put(h, new THREE.TorusGeometry(0.295, 0.014, 6, 24), ink, [0, 0.08, 0], [Math.PI / 2 - 0.1, 0, 0]); },
    paille(h) { const s = paint('#e8c46a', { rough: 0.95 }); put(h, cyl(0.44, 0.47, 0.035, 24), s, [0, 0.21, 0]); put(h, ball(0.24, 16, 10).scale(1, 0.75, 1), s, [0, 0.25, 0]); put(h, cyl(0.243, 0.245, 0.06, 20), paint('#3f7fd8'), [0, 0.27, 0]); },
    casque(h) { put(h, ball(0.325, 18, 12).scale(1, 0.95, 1), paint('#e2475f', { rough: 0.25 }), [0, 0.06, -0.035]); put(h, box(0.4, 0.13, 0.08, 0.05), paint('#ffb52e', { rough: 0.05, metal: 0.5 }), [0, 0.15, 0.27]); },
    viking(h) { const m = paint('#8f98a8', { metal: 0.7, rough: 0.3 }); put(h, ball(0.31, 16, 10).scale(1, 0.75, 1), m, [0, 0.11, 0]); put(h, cyl(0.315, 0.315, 0.06, 20), gold, [0, 0.13, 0]); for (const s of [-1, 1]) { put(h, cone(0.075, 0.24, 9), cream, [s * 0.34, 0.25, 0], [0, 0, -s * 1]); put(h, cone(0.045, 0.2, 9), cream, [s * 0.44, 0.38, 0], [0, 0, -s * 0.15]); } },
    noel(h) { put(h, new THREE.TorusGeometry(0.27, 0.07, 9, 20).rotateX(Math.PI / 2), cream, [0, 0.16, 0]); put(h, cone(0.26, 0.44, 16), red, [0.03, 0.37, 0], [0, 0, -0.16]); put(h, cone(0.12, 0.3, 12), red, [0.19, 0.53, 0], [0, 0, -1.25]); put(h, ball(0.08), cream, [0.35, 0.5, 0]); },
    chat(h) { for (const s of [-1, 1]) { put(h, cone(0.1, 0.19, 8).scale(1, 1, 0.6), snow, [s * 0.17, 0.3, 0], [0, 0, -s * 0.25]); for (const d of [-0.12, 0.05]) put(h, cyl(0.007, 0.007, 0.26, 4), ink, [s * 0.3, -0.02 + d * 0.5, 0.2], [0, 0.3 * s, Math.PI / 2 + d * s]); } },
  };
  const scarves = ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffb52e', '#8b4fc4', '#12b5a5', '#ff5d97'];
  const FOLK = [
    // Le chef et son chaudron fumant.
    [1.5, (g) => { snowman(g, { x: -0.5, hat: 'toque', scarf: '#ffffff', arms: [0.8, 1.5] }); put(g, cyl(0.42, 0.34, 0.5, 18), ink, [0.75, 0.32, 0.25]); put(g, cyl(0.39, 0.39, 0.03, 18), paint('#c98a3a'), [0.75, 0.56, 0.25]); put(g, new THREE.TorusGeometry(0.42, 0.035, 8, 22).rotateX(Math.PI / 2), ink, [0.75, 0.57, 0.25]); beam(g, [0.35, 1.5, 0.25], [0.8, 0.56, 0.25], 0.028, wood, 6); for (const [a, b] of [[0.55, 0.1], [0.95, 0.1], [0.75, 0.45]]) put(g, cyl(0.05, 0.05, 0.34, 6), twig, [a, 0.05, b], [Math.PI / 2, 0, a]); put(g, ball(0.1), glow('#ff8a2e', 1.3, 3), [0.75, 0.07, 0.25]); }],
    // Le capitaine sur son trésor.
    [1.6, (g) => { snowman(g, { x: -0.45, hat: 'pirate', scarf: '#20242e', arms: [1.05, 1.7] }); const c = group(g, 0.8, 0, 0.35, -0.5); put(c, box(0.8, 0.42, 0.5, 0.04), wood, [0, 0.21, 0]); put(c, cyl(0.25, 0.25, 0.8, 16).rotateZ(Math.PI / 2), wood, [0, 0.52, -0.22], [-0.6, 0, 0]); for (const s of [-0.3, 0.3]) put(c, box(0.07, 0.46, 0.53, 0.01), gold, [s, 0.22, 0]); for (let i = 0; i < 14; i++) put(c, cyl(0.065, 0.065, 0.022, 12), gold, [-0.28 + (i % 7) * 0.093, 0.44 + (i % 3) * 0.02, -0.06 + (i % 4) * 0.06], [0.4 * (i % 3), 0, 0.3 * (i % 2)]); }],
    // Le roi et la reine sur leurs trônes de neige.
    [1.9, (g) => { for (const s of [-1, 1]) { put(g, box(1, 1.9, 0.3, 0.12), snow, [s * 0.75, 0.95, -0.55]); for (const q of [-1, 1]) put(g, ball(0.14), gold, [s * 0.75 + q * 0.42, 1.95, -0.55]); snowman(g, { x: s * 0.75, hat: 'couronne', scarf: s > 0 ? '#ff5d97' : '#8b4fc4', k: s > 0 ? 0.88 : 1, look: -s * 0.35, ry: -s * 0.1 }); } }],
    // Une famille au complet, du plus grand au plus petit.
    [2.1, (g) => { [['haut', 1.1], ['bonnet', 0.95], ['noel', 0.72], ['bonnet', 0.55], ['noel', 0.4]].reduce((x, [hat, k], i) => (snowman(g, { x: x + k * 0.5, hat, k, scarf: scarves[i], ry: (0.5 - i * 0.22) * 0.5, arms: [1.1 + i * 0.1, 1.1 + i * 0.1] }), x + k * 0.98), -1.85); }],
    // Le skieur qui a raté son virage : on ne voit que ses skis… et son chapeau.
    [1.5, (g) => { put(g, ball(0.95, 18, 12).scale(1.15, 0.6, 1), snow, [0, 0.15, 0]); for (const s of [-1, 1]) { put(g, box(0.12, 1.9, 0.045, 0.02), paint('#3f7fd8'), [s * 0.28, 1.35, 0.05], [0.12, 0, s * 0.28]); put(g, ball(0.12), red, [s * 0.16, 0.72, 0.05]); beam(g, [s * 0.9, 0, 0.5], [s * 1.15, 1.15, 0.4], 0.02, ink, 6); } const h = group(g, 0.75, -0.04, 0.95); h.rotation.z = 0.35; hats.bonnet(h); put(g, ball(0.06), carrot, [0.1, 0.45, 0.85]); }],
    // Le dormeur, dans son lit de neige.
    [1.7, (g) => { put(g, box(1.5, 0.45, 2.3, 0.1), wood, [0, 0.22, 0]); put(g, box(1.5, 1.1, 0.14, 0.06), wood, [0, 0.55, -1.15]); put(g, box(1.3, 0.2, 0.55, 0.1), cream, [0, 0.53, -0.8]); const b = snowman(g, { y: 0.72, z: 0.55, hat: 'noel', sleepy: true, scarf: null, arms: [1.5, 1.5] }); b.rotation.set(-Math.PI / 2, 0, 0); put(g, box(1.42, 0.5, 1.5, 0.18), paint('#3f7fd8', { rough: 0.95 }), [0, 0.72, 0.45]); for (let i = 0; i < 6; i++) put(g, ball(0.07, 8, 5).scale(1, 0.3, 1), cream, [-0.5 + (i % 3) * 0.5, 0.97, 0.1 + Math.floor(i / 3) * 0.7]); }],
    // Le musicien et son accordéon.
    [1.1, (g) => { snowman(g, { hat: 'haut', scarf: '#2fbf6a', arms: [1.35, 1.35] }); for (let i = 0; i < 7; i++) put(g, box(0.07, 0.36 - (i % 2) * 0.05, 0.22, 0.01), i % 2 ? cream : red, [-0.24 + i * 0.08, 1.12, 0.52]); for (const s of [-1, 1]) put(g, box(0.09, 0.42, 0.26, 0.03), ink, [s * 0.34, 1.12, 0.52]); }],
    // Le viking et son bouclier.
    [1.2, (g) => { snowman(g, { hat: 'viking', scarf: '#b9875a', arms: [1, 1.6] }); put(g, cyl(0.36, 0.36, 0.06, 24), wood, [-0.66, 1.05, 0.28], [Math.PI / 2, 0, 0]); put(g, new THREE.TorusGeometry(0.36, 0.035, 8, 24), gold, [-0.66, 1.05, 0.3]); put(g, ball(0.1), gold, [-0.66, 1.05, 0.33]); beam(g, [0.72, 0, 0.2], [0.72, 2, 0.1], 0.03, wood, 7); for (const s of [-1, 1]) put(g, cyl(0.2, 0.2, 0.04, 14, 1).scale(1, 1, 0.8), paint('#aab4c4', { metal: 0.8, rough: 0.25 }), [0.72 + s * 0.14, 1.82, 0.1], [Math.PI / 2, 0, 0]); }],
    // Le jardinier de l'hiver et ses fleurs de givre.
    [1.5, (g) => { snowman(g, { x: -0.4, hat: 'paille', scarf: '#ffb52e', arms: [1, 0.9] }); put(g, cyl(0.14, 0.11, 0.28, 12), paint('#12b5a5'), [0.4, 1.02, 0.15], [0, 0, -0.5]); for (let i = 0; i < 5; i++) { const x = 0.35 + (i % 3) * 0.35, z = 0.3 + (i % 2) * 0.4; put(g, cyl(0.015, 0.02, 0.45, 5), paint('#2f9a6a'), [x, 0.22, z]); for (let q = 0; q < 6; q++) put(g, ball(0.055, 7, 5).scale(1, 0.5, 1), paint(['#8fd3ff', '#ffb9d6', '#ffffff'][i % 3]), [x + Math.sin(q * TAU / 6) * 0.08, 0.47, z + Math.cos(q * TAU / 6) * 0.08]); put(g, ball(0.04, 8, 6), gold, [x, 0.49, z]); } }],
    // Le pilote de course dans son bolide de neige.
    [1.7, (g) => { put(g, box(1, 0.5, 2.3, 0.2), snow, [0, 0.42, 0]); put(g, box(0.9, 0.3, 0.7, 0.14), snow, [0, 0.5, 1.2]); put(g, box(1.3, 0.06, 0.35, 0.02), snow, [0, 1.05, -1.1]); for (const s of [-1, 1]) { put(g, box(0.06, 0.4, 0.12, 0.02), snow, [s * 0.5, 0.85, -1.1]); for (const z of [-0.75, 0.85]) { put(g, cyl(0.33, 0.33, 0.24, 20), snow, [s * 0.58, 0.33, z], [0, 0, Math.PI / 2]); put(g, cyl(0.13, 0.13, 0.26, 12), ink, [s * 0.58, 0.33, z], [0, 0, Math.PI / 2]); } } snowman(g, { y: 0.2, z: -0.2, k: 0.78, hat: 'casque', arms: [1.5, 1.5] }); put(g, new THREE.TorusGeometry(0.17, 0.028, 8, 18), ink, [0, 1.05, 0.42], [-0.5, 0, 0]); put(g, box(0.5, 0.4, 0.02, 0.01), paint('#ffc531'), [0, 0.75, 0.9], [-1.35, 0, 0]); }],
    // Le chat de neige, assis bien droit.
    [1.1, (g) => { put(g, ball(0.55, 18, 14).scale(1, 1.05, 1), snow, [0, 0.52, 0]); const h = group(g, 0, 1.28, 0.08); put(h, ball(0.4, 18, 14).scale(1.1, 0.95, 1), snow); hats.chat(h); for (const s of [-1, 1]) { put(h, cone(0.13, 0.24, 8).scale(1, 1, 0.6), snow, [s * 0.24, 0.38, 0], [0, 0, -s * 0.25]); put(h, ball(0.055, 9, 7).scale(0.75, 1.2, 0.5), paint('#2f9a6a'), [s * 0.16, 0.08, 0.36]); put(g, ball(0.15, 12, 9).scale(0.8, 0.6, 1.2), snow, [s * 0.22, 0.1, 0.5]); } put(h, ball(0.045, 8, 6), paint('#ff7f9c'), [0, -0.05, 0.41]); put(g, new THREE.TorusGeometry(0.42, 0.11, 10, 22, Math.PI), snow, [0.35, 0.16, -0.3], [Math.PI / 2, 0, -0.6]); put(g, new THREE.TorusGeometry(0.3, 0.045, 8, 20).rotateX(Math.PI / 2), red, [0, 0.95, 0.05]); put(g, ball(0.07), gold, [0, 0.87, 0.36]); }],
    // La boule de neige géante poussée par deux petits.
    [2, (g) => { put(g, ball(1.05, 24, 18), snow, [0.75, 0.98, 0]); for (const z of [-0.45, 0.45]) snowman(g, { x: -0.75, z, ry: Math.PI / 2, k: 0.62, hat: z > 0 ? 'bonnet' : 'noel', scarf: z > 0 ? '#ffb52e' : '#12b5a5', arms: [1.5, 1.5], tilt: 0 }); }],
    // La tour de bonshommes, en équilibre.
    [1, (g) => { [['haut', 0.95, 0], ['noel', 0.7, 1.93], ['couronne', 0.5, 3.28]].forEach(([hat, k, y], i) => snowman(g, { y, k, hat: i < 2 ? null : hat, scarf: scarves[i + 2], ry: i * 0.5 - 0.4, tilt: (i - 1) * 0.05, arms: [1.6 + i * 0.3, 1.6 + i * 0.3] })); }],
    // Celui qui fond de rire : il ne reste presque rien.
    [1.1, (g) => { put(g, cyl(0.95, 1.05, 0.06, 26), paint('#cfe8fb', { rough: 0.1 }), [0, 0.03, 0]); put(g, ball(0.6, 18, 12).scale(1.1, 0.42, 1), snow, [0, 0.12, 0]); const h = group(g, 0.05, 0.5, 0.05, 0.3); put(h, ball(0.29, 16, 12).scale(1.05, 0.9, 1), snow); put(h, cone(0.055, 0.34, 9), carrot, [0, -0.02, 0.4], [Math.PI / 2 + 0.35, 0, 0]); for (const s of [-1, 1]) put(h, ball(0.042, 9, 7), ink, [s * 0.11, 0.08, 0.255]); hats.paille(h); put(g, box(0.5, 0.04, 0.14, 0.02), red, [-0.55, 0.11, 0.55], [0, 0.5, 0]); for (const s of [-1, 1]) put(g, cyl(0.022, 0.03, 0.6, 6), twig, [s * 0.72, 0.12, 0.3], [0, s, Math.PI / 2]); }],
  ];
  // Un peu partout, et d'abord là où l'on passe.
  const WHERE = [[-7, 31], [7, 20], [-8, 14], [9, 1], [-5, -12], [18, 20], [-20, 20], [28, 14], [-30, 18], [3, -22], [-40, 10], [40, 22], [-14, 34], [20, 36]];
  FOLK.forEach(([r, make], i) => at(...WHERE[i % WHERE.length], r, make, { h: 1.8 }));

  // ---------- Les sculptures de glace ----------
  // Une seule matière translucide ; un socle de neige et, dedans, une lueur qui s'allume le soir.
  const frost = [['#bfe8ff', '#4fb4ff'], ['#d9ccff', '#9a6bff'], ['#c6fff0', '#2fd8b0'], ['#ffd3ea', '#ff6fb0'], ['#fff2c9', '#ffc24a']].map(([c, lit]) => ({
    lit, both: ((m) => [m, m])(new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.76, roughness: 0.06, metalness: 0.15, emissive: lit, emissiveIntensity: 0.14 })),
  }));
  let hue = 0;
  const ice = (x, z, r, build, { ry, high = 2.4 } = {}) => at(x, z, r, (g) => {
    const tone = frost[hue++ % frost.length];
    put(g, cyl(r * 0.84, r * 0.95, 0.42, 26), snow, [0, 0.21, 0]);
    put(g, new THREE.TorusGeometry(r * 0.84, 0.05, 8, 34).rotateX(Math.PI / 2), glow(tone.lit, 0.9, 3), [0, 0.43, 0]);
    const s = new THREE.Group(), parts = [];
    s.position.set(g.position.x, g.position.y + 0.42, g.position.z);
    s.rotation.y = g.rotation.y;
    const add = (geo, pos = [0, 0, 0], rot = [0, 0, 0]) => {
      const q = geo.index ? geo.toNonIndexed() : geo;
      q.deleteAttribute('uv');
      parts.push(q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1))));
    };
    build(add);
    const m = new THREE.Mesh(mergeGeometries(parts), tone.both[0]);
    m.castShadow = true;
    s.add(m);
    ctx.root.add(s);
  }, { ry, h: high });
  const S = (r, a = 1, b = 1, c = 1) => new THREE.SphereGeometry(r, 18, 14).scale(a, b, c);
  const K = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
  const C = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
  // Un palais de conte, ses tours et ses flèches.
  ice(-34, 24, 2.1, (add) => {
    add(new THREE.BoxGeometry(2, 0.9, 1.4), [0, 0.45, 0]);
    for (const [x, z, h, r] of [[-1, 0.7, 1.7, 0.27], [1, 0.7, 1.7, 0.27], [-1, -0.7, 2.1, 0.25], [1, -0.7, 2.1, 0.25], [0, -0.2, 2.8, 0.42]]) {
      add(C(r, r * 1.08, h), [x, h / 2, z]);
      add(K(r * 1.35, r * 2.9, 14), [x, h + r * 1.45, z]);
      for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.09, 0.14, 0.09), [x + Math.sin(i * TAU / 6) * r, h + 0.02, z + Math.cos(i * TAU / 6) * r]);
    }
    add(new THREE.TorusGeometry(0.28, 0.06, 8, 18, Math.PI), [0, 0.4, 0.72]);
  }, { high: 4.2 });
  // Le dragon enroulé qui garde les lieux.
  ice(36, 30, 2, (add) => {
    for (let i = 0; i < 46; i++) {
      const u = i / 45, a = u * 7.2, d = 1.2 - u * 0.75, y = 0.24 + u * u * 2, r = 0.13 + Math.sin(Math.min(1, u * 1.25) * Math.PI) * 0.17;
      add(S(r), [Math.sin(a) * d, y, Math.cos(a) * d]);
      if (i % 2 === 0 && i > 4) add(K(0.07, 0.24, 5), [Math.sin(a) * d, y + r + 0.06, Math.cos(a) * d]);
    }
    const a = 7.2, hx = Math.sin(a) * 0.45, hz = Math.cos(a) * 0.45;
    add(S(0.27, 1, 0.85, 1.2), [hx, 2.5, hz + 0.25]);
    add(S(0.17, 1, 0.7, 1.5), [hx, 2.42, hz + 0.62]);
    for (const s of [-1, 1]) {
      add(K(0.06, 0.42, 7), [hx + s * 0.14, 2.82, hz + 0.02], [-0.7, 0, -s * 0.2]);
      for (let k = 0; k < 4; k++) add(K(0.14, 1.25 - k * 0.2, 4).scale(1, 1, 0.2), [s * (0.62 + k * 0.2), 1.75 - k * 0.16, -0.3], [0.15, 0, -s * (0.75 + k * 0.3)]);
    }
  }, { high: 3.2 });
  // Le dauphin qui saute dans sa vague.
  ice(-12, -18, 1.4, (add) => {
    for (let i = 0; i < 16; i++) { const u = i / 15, a = 0.35 + u * 2.3; add(S(0.11 + Math.sin(u * Math.PI) * 0.19), [0, 0.55 + Math.sin(a) * 1.15, Math.cos(a) * 1.05]); }
    add(K(0.09, 0.4, 9), [0, 0.86, 1.22], [Math.PI / 2 + 0.75, 0, 0]);
    add(K(0.15, 0.45, 5).scale(0.3, 1, 1), [0, 2, -0.1], [-0.5, 0, 0]);
    for (const s of [-1, 1]) { add(S(0.24, 0.9, 0.22, 0.45), [s * 0.2, 0.92, -0.98], [0.3, s * 0.5, 0]); add(S(0.24, 1, 0.2, 0.42), [s * 0.32, 1.3, 0.5], [0, 0, -s * 0.6]); }
    for (let i = 0; i < 11; i++) add(new THREE.TorusGeometry(0.3 + (i % 3) * 0.09, 0.06, 7, 14, Math.PI), [(i - 5) * 0.16, 0.06, -0.55 + (i % 4) * 0.35], [0, i * 1.1, 0]);
  });
  // Le cœur à traverser du regard.
  ice(17, 12, 1.3, (add) => {
    for (let i = 0; i < 44; i++) { const t = (i / 44) * TAU; add(S(0.14), [0.085 * 16 * Math.sin(t) ** 3, 1.5 + 0.085 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)), 0]); }
    for (const s of [-1, 1]) { add(S(0.2, 1, 0.8, 1.2), [s * 0.5, 0.35, 0.35]); add(S(0.13), [s * 0.34, 0.55, 0.45]); add(K(0.04, 0.12, 6), [s * 0.2, 0.55, 0.47], [0, 0, s * Math.PI / 2]); }
  }, { high: 2.9 });
  // Le papillon de givre.
  ice(-26, 31, 1.4, (add) => {
    add(S(0.11, 1, 4.6, 1), [0, 1.35, 0]);
    add(S(0.15), [0, 1.95, 0]);
    for (const s of [-1, 1]) {
      add(S(0.62, 1, 0.9, 0.09), [s * 0.66, 1.72, 0], [0, s * 0.35, s * 0.5]);
      add(S(0.42, 0.95, 1, 0.09), [s * 0.5, 0.95, 0], [0, s * 0.35, -s * 0.4]);
      add(new THREE.TorusGeometry(0.28, 0.05, 7, 18), [s * 0.74, 1.76, 0.08 - 0.25 * 0], [0, s * 0.35, 0]);
      add(C(0.014, 0.018, 0.5, 5), [s * 0.12, 2.24, 0], [0, 0, -s * 0.4]);
      add(S(0.045), [s * 0.22, 2.48, 0]);
    }
  });
  // Le hibou de cristal sur sa branche, et l'ours qui pêche.
  ice(25, 3, 1.1, (add) => {
    add(C(0.12, 0.14, 1.7, 8), [0, 0.6, 0], [0, 0, Math.PI / 2]);
    add(S(0.5, 0.95, 1.25, 0.85), [0, 1.2, 0]);
    add(S(0.42, 1.1, 0.9, 0.95), [0, 1.88, 0.02]);
    for (const s of [-1, 1]) { add(new THREE.TorusGeometry(0.15, 0.045, 8, 18), [s * 0.17, 1.93, 0.37]); add(S(0.085), [s * 0.17, 1.93, 0.38]); add(K(0.1, 0.26, 6), [s * 0.27, 2.27, 0], [0, 0, -s * 0.35]); add(S(0.34, 0.3, 1.4, 0.85), [s * 0.46, 1.15, 0]); }
    add(K(0.06, 0.18, 6), [0, 1.8, 0.45], [Math.PI * 0.8, 0, 0]);
  });
  ice(33, -6, 1.5, (add) => {
    add(S(0.62, 1, 1.1, 0.95), [0, 0.7, -0.2]); add(S(0.37), [0, 1.62, 0.02]); add(S(0.17, 1, 0.8, 1.2), [0, 1.55, 0.36]);
    for (const s of [-1, 1]) { add(S(0.12), [s * 0.26, 1.94, -0.02]); add(new THREE.CapsuleGeometry(0.14, 0.5, 6, 12), [s * 0.5, 1, 0.3], [0.9, 0, s * 0.35]); add(new THREE.CapsuleGeometry(0.19, 0.35, 6, 12), [s * 0.34, 0.2, 0.42], [Math.PI / 2, 0, -s * 0.2]); }
    add(C(0.022, 0.035, 2, 6), [0.35, 1.6, 1.15], [1.05, 0, 0]); add(C(0.008, 0.008, 1.5, 4), [0.35, 1.35, 2 - 0.02]); add(S(0.16, 0.5, 0.75, 1.4), [0.35, 0.55, 2], [1.2, 0, 0]);
  });
  // Le grand sapin de cristaux et la harpe du vent.
  ice(-44, -4, 1.4, (add) => {
    for (let l = 0; l < 5; l++) for (let i = 0; i < 8 - l; i++) { const a = (i / (8 - l)) * TAU + l * 0.4, d = 0.95 - l * 0.19; add(new THREE.OctahedronGeometry(0.2).scale(0.55, 1.7, 0.55), [Math.sin(a) * d, 0.45 + l * 0.55, Math.cos(a) * d], [Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7]); }
    add(C(0.09, 0.16, 2.8, 9), [0, 1.4, 0]);
    add(new THREE.OctahedronGeometry(0.26).scale(0.8, 1.5, 0.8), [0, 3.1, 0]);
  }, { high: 3.6 });
  ice(13, -33, 1.1, (add) => {
    for (let i = 0; i < 22; i++) { const u = i / 21; add(S(0.11 - u * 0.03), [-0.6 + u * 1.25, 2.1 + Math.sin(u * Math.PI * 1.15) * 0.42, 0]); add(S(0.1), [0.62 - u * 0.95, 0.15 + (1 - u) * 2, 0]); }
    add(C(0.09, 0.12, 2.1, 9), [-0.6, 1.05, 0]);
    for (let i = 0; i < 8; i++) add(C(0.012, 0.012, 1.7 - i * 0.17, 4), [-0.45 + i * 0.13, 1.35 + i * 0.05, 0]);
    add(S(0.45, 1.1, 0.35, 0.8), [-0.1, 0.1, 0]);
  }, { high: 2.8 });

  // ---------- Les sucres d'orge, les lanternes et les couronnes, le long des chemins ----------
  const cane = (g, k = 1) => {
    for (let i = 0; i < 12; i++) put(g, cyl(0.085 * k, 0.085 * k, 0.145 * k, 12), i % 2 ? red : cream, [0, (0.07 + i * 0.14) * k, 0]);
    for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; put(g, ball(0.092 * k, 10, 8), i % 2 ? cream : red, [(0.27 - Math.cos(a) * 0.27) * k, (1.7 + Math.sin(a) * 0.27) * k, 0]); }
    put(g, new THREE.TorusGeometry(0.11 * k, 0.04 * k, 7, 14), paint('#2f9a6a'), [0, 1.15 * k, 0.05 * k], [0, 0.5, 0]);
  };
  const lantern = (g) => {
    put(g, box(0.5, 0.5, 0.5, 0.06), paint('#cfeaff', { rough: 0.08, metal: 0.1 }), [0, 0.25, 0]);
    put(g, box(0.28, 0.28, 0.52, 0.04), glow('#ffb347', 1, 3.2), [0, 0.27, 0]);
    put(g, box(0.52, 0.28, 0.28, 0.04), glow('#ffb347', 1, 3.2), [0, 0.27, 0]);
    put(g, ball(0.3, 12, 8).scale(1, 0.35, 1), snow, [0, 0.53, 0]);
  };
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) at(s * 3.1, 33 - i * 3.9, 0.25, i % 2 ? lantern : (g) => cane(g, 0.95), { ry: s > 0 ? Math.PI : 0, h: i % 2 ? 0.6 : 1.9, near: true });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; at(-21 + Math.sin(a) * 19.5, -3 + Math.cos(a) * 15.5, 0.3, i % 3 ? lantern : (g) => cane(g, 1.1), { h: 0.7, near: true }); }

  // ---------- Les petites scènes ----------
  const gift = (g, x, z, k, color, band = '#fff7ef', y = 0) => {
    put(g, box(k, k * 0.86, k, 0.03), paint(color, { rough: 0.4 }), [x, y + k * 0.43, z]);
    put(g, box(k + 0.02, k * 0.88, k * 0.16, 0.01), paint(band), [x, y + k * 0.43, z]);
    put(g, box(k * 0.16, k * 0.88, k + 0.02, 0.01), paint(band), [x, y + k * 0.43, z]);
    for (const s of [-1, 1]) put(g, ball(k * 0.13, 9, 7).scale(1.4, 0.7, 0.7), paint(band), [x + s * k * 0.15, y + k * 0.93, z], [0, 0.4, s * 0.5]);
  };
  const SCENES = [
    // La boîte aux lettres du père Noël.
    [6.5, 31, 1, (g) => { put(g, cyl(0.07, 0.08, 1, 9), wood, [0, 0.5, 0]); put(g, box(0.62, 0.5, 0.8, 0.08), red, [0, 1.2, 0]); put(g, cyl(0.31, 0.31, 0.8, 18).rotateX(Math.PI / 2), red, [0, 1.42, 0]); put(g, box(0.36, 0.05, 0.03, 0.01), ink, [0, 1.35, 0.41]); put(g, ball(0.34, 12, 8).scale(1, 0.35, 1.25), snow, [0, 1.72, 0]); const s = board('Père Noël', '#2f9a6a', 1.1, 0.26); s.position.set(0, 1.1, 0.42); g.add(s); for (let i = 0; i < 5; i++) put(g, box(0.34, 0.015, 0.22, 0.004), i % 2 ? cream : paint('#ffd9df'), [-0.3 + i * 0.16, 0.03 + i * 0.012, 0.6 + (i % 2) * 0.1], [0, i, 0]); }],
    // Le traîneau du père Noël, plein de cadeaux, et ses rennes.
    [26, 24, 2.7, (g) => { const b = group(g, 0, 0, -1.3); put(b, box(1.25, 0.5, 1.7, 0.18), red, [0, 0.62, 0]); put(b, box(1.25, 0.85, 0.24, 0.12), red, [0, 1.05, -0.8]); put(b, box(1.25, 0.5, 0.2, 0.1), red, [0, 0.95, 0.85], [0.3, 0, 0]); for (const s of [-1, 1]) { put(b, box(0.08, 0.08, 2.4, 0.03), gold, [s * 0.5, 0.1, 0.1]); put(b, new THREE.TorusGeometry(0.28, 0.04, 7, 18, Math.PI), gold, [s * 0.5, 0.38, 1.28], [0, Math.PI / 2, 0]); for (const z of [-0.55, 0.55]) put(b, box(0.06, 0.34, 0.06, 0.01), gold, [s * 0.5, 0.26, z]); } [['#3f7fd8', -0.3, -0.3, 0.5], ['#2fbf6a', 0.28, -0.35, 0.46], ['#ffc531', 0, 0.1, 0.5], ['#8b4fc4', -0.05, -0.3, 0.42]].forEach(([c, x, z, k], i) => gift(b, x, z, k, c, '#fff7ef', i === 3 ? 1.3 : 0.86)); for (const [x, z, r] of [[-0.55, 1.5, 0], [0.55, 1.5, 0], [0, 3, 1]]) { const d = deer(Boolean(r), x > 0 ? 1 : 0); d.position.set(x, 0, z - 0.4); d.scale.setScalar(0.72); g.add(d); put(g, new THREE.TorusGeometry(0.19, 0.035, 7, 16), red, [x, 1.05, z + 0.02], [0.9, 0, 0]); } beam(g, [0, 0.72, 0], [0, 0.72, 2.4], 0.025, gold, 6); }],
    // Le feu de camp, ses bûches pour s'asseoir et la bouilloire.
    [-16, 27, 1.9, (g) => { for (let i = 0; i < 9; i++) put(g, ball(0.17, 9, 7), paint('#7d8594', { rough: 0.9 }), [Math.sin(i * TAU / 9) * 0.62, 0.07, Math.cos(i * TAU / 9) * 0.62]); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; beam(g, [Math.sin(a) * 0.42, 0.04, Math.cos(a) * 0.42], [-Math.sin(a) * 0.05, 0.55, -Math.cos(a) * 0.05], 0.06, twig, 7); } for (const [x, z, t] of [[-1.35, 0, 0], [1.35, 0, 0], [0, -1.4, Math.PI / 2]]) { put(g, cyl(0.2, 0.2, 1.3, 14).rotateX(Math.PI / 2), wood, [x, 0.2, z], [0, t, 0]); put(g, ball(0.2, 10, 6).scale(0.9, 0.3, 2.8), snow, [x, 0.38, z], [0, t, 0]); } for (const s of [-1, 1]) beam(g, [s * 0.85, 0, 0], [s * 0.7, 1.35, 0], 0.035, twig, 6); beam(g, [-0.72, 1.3, 0], [0.72, 1.3, 0], 0.028, twig, 6); put(g, ball(0.17, 12, 9).scale(1, 0.85, 1), ink, [0, 0.98, 0]); lively.push({ kind: 'feu', g, flames: [0, 1, 2].map((i) => put(group(moving, 0, 0, 0), cone(0.2 - i * 0.045, 0.62 - i * 0.12, 8), glow(['#ff6a1f', '#ffb52e', '#fff0a8'][i], 1.6, 3.2))) }); }],
    // Le poteau indicateur aux pancartes tordues.
    [4.5, 15.5, 0.6, (g) => { put(g, cyl(0.08, 0.1, 2.7, 9), wood, [0, 1.35, 0]); [['Pôle Nord', '#3f7fd8', 0.3], ['Goûter', '#c0405a', -0.5], ['Pingouins', '#2f9a6a', 0.15], ['Sieste', '#8b4fc4', -0.2]].forEach(([t, c, a], i) => { const s = board(t, c, 1.25, 0.32); s.position.set(i % 2 ? 0.35 : -0.35, 2.4 - i * 0.42, 0.11); s.rotation.set(0, a, (i % 2 ? 1 : -1) * 0.07); g.add(s); }); put(g, ball(0.17, 10, 7).scale(1, 0.6, 1), snow, [0, 2.75, 0]); }],
    // La corde à linge des moufles et des bonnets.
    [-29, 24, 2, (g) => { for (const s of [-1, 1]) { put(g, cyl(0.07, 0.09, 1.9, 8), wood, [s * 1.7, 0.95, 0]); put(g, ball(0.12, 9, 7), snow, [s * 1.7, 1.95, 0]); } for (let i = 0; i < 12; i++) { const a = -1.7 + i * 0.283, y = (q) => 1.8 - (1 - (q / 1.7) ** 2) * 0.16; beam(g, [a, y(a), 0], [a + 0.283, y(a + 0.283), 0], 0.012, ink, 4); } for (let i = 0; i < 7; i++) { const x = -1.3 + i * 0.43, c = paint(scarves[i], { rough: 0.95 }), y = 1.64; put(g, box(0.03, 0.1, 0.05, 0.005), wood, [x, y + 0.06, 0]); if (i % 3 === 0) { put(g, box(0.19, 0.27, 0.07, 0.07), c, [x, y - 0.15, 0]); put(g, ball(0.055, 9, 7).scale(0.8, 1.4, 0.7), c, [x + 0.12, y - 0.14, 0], [0, 0, -0.5]); put(g, box(0.17, 0.07, 0.08, 0.02), cream, [x, y - 0.01, 0]); } else if (i % 3 === 1) { put(g, box(0.12, 0.34, 0.06, 0.04), c, [x, y - 0.16, 0]); put(g, box(0.2, 0.11, 0.06, 0.04), c, [x + 0.05, y - 0.33, 0]); } else put(g, box(0.11, 0.6, 0.035, 0.015), c, [x, y - 0.29, 0]); } }],
    // Le fort de neige, ses créneaux et ses munitions.
    [44, 14, 2.4, (g) => { for (let i = 0; i < 11; i++) { const a = -1.35 + i * 0.27, x = Math.sin(a) * 2, z = Math.cos(a) * 2 - 0.8; for (let h = 0; h < (i % 2 ? 3 : 4); h++) put(g, box(0.54, 0.32, 0.42, 0.08), snow, [x, 0.17 + h * 0.32, z], [0, a, 0]); } put(g, cyl(0.03, 0.03, 1.7, 7), wood, [0, 1.4, 1.05]); put(g, box(0.7, 0.42, 0.03, 0.01), red, [0.36, 2, 1.05]); for (let i = 0; i < 10; i++) put(g, ball(0.13, 10, 8), snow, [-0.3 + (i < 6 ? (i % 3) * 0.24 : 0.12 + ((i - 6) % 2) * 0.24), i < 6 ? 0.13 : 0.34, -0.5 + (i < 6 ? Math.floor(i / 3) * 0.24 : 0.12)]); }],
    // Le petit igloo des lapins.
    [-37, 32, 1.5, (g) => { put(g, ball(0.95, 22, 12), snow, [0, 0, 0]); for (let r = 0; r < 3; r++) put(g, new THREE.TorusGeometry(0.955 * Math.cos(0.3 + r * 0.38), 0.014, 5, 34).rotateX(Math.PI / 2), paint('#bcd4ec'), [0, 0.95 * Math.sin(0.3 + r * 0.38), 0]); put(g, cyl(0.42, 0.42, 0.55, 18).rotateX(Math.PI / 2), snow, [0, 0.1, 0.95]); put(g, cyl(0.3, 0.3, 0.57, 18).rotateX(Math.PI / 2), glow('#ffcf8a', 0.7, 2.6), [0, 0.1, 0.96]); [[0.75, 1.3, -0.4], [-0.7, 1.35, 0.5], [0.15, 1.75, 0]].forEach(([x, z, t], i) => { const b = bunny(i); b.position.set(x, 0, z); b.rotation.y = t; g.add(b); }); put(g, cone(0.06, 0.3, 8), carrot, [0.35, 0.05, 1.55], [Math.PI / 2, 0, 0.8]); }],
    // Les skis et les bâtons, plantés en faisceau.
    [30, -2, 0.9, (g) => { for (let i = 0; i < 7; i++) { const a = i * TAU / 7; put(g, box(0.11, 1.9, 0.035, 0.015), paint(scarves[i], { rough: 0.3 }), [Math.sin(a) * 0.3, 0.92, Math.cos(a) * 0.3], [Math.cos(a) * -0.22, 0, Math.sin(a) * 0.22]); } }],
    // Un couple de rennes et son petit.
    [-50, 18, 2, (g) => { [[-0.6, 0, 0.3, 0.95, 0], [0.75, -0.2, -0.4, 0.88, 1], [0.1, 0.95, 0.1, 0.55, 2]].forEach(([x, z, t, k, c]) => { const d = deer(false, c); d.position.set(x, 0, z); d.rotation.y = t; d.scale.setScalar(k); g.add(d); }); }],
    [50, 24, 1.9, (g) => { [[-0.6, 0, -0.5, 0.9, 1], [0.7, 0.1, 0.7, 0.95, 2]].forEach(([x, z, t, k, c]) => { const d = deer(c === 2, c); d.position.set(x, 0, z); d.rotation.y = t; d.scale.setScalar(k); g.add(d); }); }],
    // Les renards : la maman et ses petits.
    [-46, -20, 1.2, (g) => { [[0, 0, 0.2, 1.5, true], [0.65, 0.35, -0.5, 0.9, true], [-0.6, 0.45, 0.6, 0.9, false]].forEach(([x, z, t, k, w]) => { const d = fox(w); d.position.set(x, 0, z); d.rotation.y = t; d.scale.setScalar(k); g.add(d); }); }],
    [39, 8, 0.8, (g) => { const d = fox(); d.scale.setScalar(1.5); g.add(d); }],
    // Les hiboux sur leurs souches.
    ...[[-12, 24], [21, 30], [-33, -16], [46, -4]].map(([x, z], i) => [x, z, 0.5, (g) => { put(g, cyl(0.24, 0.3, 0.9 + i * 0.12, 11), wood, [0, 0.45 + i * 0.06, 0]); put(g, ball(0.28, 11, 7).scale(1, 0.3, 1), snow, [0, 0.92 + i * 0.12, 0]); const o = owl(); o.position.y = 0.95 + i * 0.12; o.rotation.y = 0.3 - i * 0.2; g.add(o); }]),
    // Les cadeaux oubliés.
    ...[[10, 33], [-9, 1], [32, 20], [-25, 36], [6, -9]].map(([x, z], i) => [x, z, 0.9, (g) => { gift(g, -0.25, 0, 0.62, scarves[i], '#fff7ef'); gift(g, 0.38, 0.1, 0.46, scarves[(i + 2) % 7], '#ffe27a'); gift(g, 0.02, 0.48, 0.34, scarves[(i + 4) % 7]); gift(g, -0.2, 0.02, 0.36, scarves[(i + 5) % 7], '#fff7ef', 0.56); }]),
    // Les casse-noisettes géants, au garde-à-vous de part et d'autre de l'entrée.
    ...[[-5.2, 35], [5.2, 35]].map(([x, z]) => [x, z, 0.6, (g) => { put(g, box(0.8, 0.24, 0.8, 0.04), paint('#2f7a4a'), [0, 0.12, 0]); for (const s of [-1, 1]) { put(g, cyl(0.13, 0.15, 0.95, 12), paint('#2f6fb8'), [s * 0.17, 0.7, 0]); put(g, box(0.25, 0.2, 0.42, 0.08), ink, [s * 0.17, 0.32, 0.07]); put(g, cyl(0.09, 0.1, 0.8, 10), red, [s * 0.46, 1.6, 0], [0, 0, s * 0.08]); put(g, ball(0.11, 10, 8), cream, [s * 0.49, 1.16, 0]); put(g, cyl(0.15, 0.17, 0.07, 14), gold, [s * 0.42, 2, 0], [0, 0, s * 0.2]); put(g, ball(0.045, 8, 6), ink, [s * 0.1, 2.38, 0.26]); } put(g, cyl(0.35, 0.3, 0.95, 18), red, [0, 1.6, 0]); for (let i = 0; i < 3; i++) put(g, ball(0.05, 8, 6), gold, [0, 1.35 + i * 0.25, 0.34]); put(g, cyl(0.36, 0.34, 0.1, 18), ink, [0, 1.22, 0]); put(g, box(0.14, 0.12, 0.05, 0.01), gold, [0, 1.22, 0.35]); put(g, cyl(0.28, 0.27, 0.5, 18), paint('#f2c9a0'), [0, 2.32, 0]); put(g, box(0.3, 0.14, 0.05, 0.01), cream, [0, 2.2, 0.27]); put(g, box(0.36, 0.34, 0.1, 0.05), cream, [0, 2.06, 0.24]); put(g, cyl(0.33, 0.3, 0.55, 18), ink, [0, 2.84, 0]); put(g, cyl(0.34, 0.34, 0.07, 18), gold, [0, 2.6, 0]); put(g, ball(0.1), gold, [0, 2.78, 0.33]); put(g, cone(0.07, 0.4, 9), red, [0, 3.28, 0.05]); }]),
  ];
  for (const [x, z, r, make] of SCENES) at(x, z, r, make, { h: 1.6 });
  for (const f of lively) if (f.kind === 'feu') f.flames.forEach((m) => m.parent.position.set(f.g.position.x, f.g.position.y + 0.1, f.g.position.z));

  // Les moulins à vent multicolores, qui tournent.
  for (const [x, z] of [[-6.5, 20], [8, 15], [-18, 15.5], [22, 9], [34, 13], [-40, 22], [11, -12], [-7, -27]]) {
    at(x, z, 0.3, (g) => {
      put(g, cyl(0.03, 0.04, 1.35, 7), cream, [0, 0.67, 0]);
      const w = group(g, 0, 1.35, 0.08);
      for (let i = 0; i < 6; i++) { const b = group(w); b.rotation.z = (i * TAU) / 6; put(b, cone(0.13, 0.42, 3).scale(1, 1, 0.22), paint(scarves[i], { rough: 0.3 }), [0.06, 0.24, 0], [0, 0.5, 0]); }
      put(w, ball(0.07, 9, 7), gold, [0, 0, 0.05]);
      bake(w);
      lively.push({ kind: 'moulin', w, pace: 1.5 + rand() * 3 });
    }, { live: true, h: 1.4 });
  }

  // La colonie de pingouins : ils se dandinent, se retournent vers vous et font des glissades sur le ventre.
  {
    const home = find(-36, -10, 3.4, 16) ?? find(40, -12, 3.4, 20);
    if (home) {
      const [hx, hz] = home;
      put(still, ball(1.5, 20, 12).scale(1.5, 0.5, 1.1), snow, [O.x + hx, floor(O.x + hx, O.z + hz) - 0.1, O.z + hz - 2.4]);
      put(still, cyl(2.4, 2.5, 0.05, 36), paint('#a8dcf5', { rough: 0.08, metal: 0.25 }), [O.x + hx, floor(O.x + hx, O.z + hz) + 0.02, O.z + hz]);
      const sign = board('La colonie', '#2f6fb8', 1.8, 0.42);
      sign.position.set(O.x + hx + 2.6, 1.15, O.z + hz + 2.1);
      still.add(sign);
      put(still, cyl(0.05, 0.06, 1.2, 7), wood, [O.x + hx + 2.6, 0.6, O.z + hz + 2.06]);
      for (let i = 0; i < 9; i++) {
        const k = i > 6 ? 0.6 : 0.85 + rand() * 0.3, g = penguin(i % 3 === 0 ? scarves[i % 7] : null, i % 4 === 1 ? scarves[(i + 3) % 7] : null);
        g.scale.setScalar(k);
        moving.add(g);
        lively.push({ kind: 'pingouin', g, hx: O.x + hx, hz: O.z + hz, x: O.x + hx + Math.sin(i * 1.7) * 1.9, z: O.z + hz + Math.cos(i * 1.7) * 1.9, to: null, wait: rand() * 4, slide: 0, ry: rand() * 6, p: i * 1.3 });
      }
    }
  }

  // L'attelage du parc : deux chiens de chaque côté, un traîneau, et l'on fait le tour sans se presser.
  const tour = { u: 0, g: new THREE.Group() };
  {
    tour.path = new THREE.CatmullRomCurve3(SLED.map(([x, z]) => new THREE.Vector3(O.x + x, 0, O.z + z)), true);
    tour.long = tour.path.getLength();
    const sled = group(tour.g);
    for (const s of [-1, 1]) { put(sled, box(0.07, 0.08, 2.1, 0.02), wood, [s * 0.36, 0.06, 0.1]); put(sled, box(0.06, 0.9, 0.06, 0.02), wood, [s * 0.34, 0.5, -0.5], [0.18, 0, 0]); }
    put(sled, box(0.8, 0.3, 1.2, 0.08), paint('#2f6fb8', { rough: 0.5 }), [0, 0.34, 0.4]);
    put(sled, box(0.8, 0.07, 0.07, 0.02), wood, [0, 0.95, -0.58]);
    gift(sled, 0, 0.5, 0.45, '#e2475f', '#fff7ef', 0.48);
    snowman(sled, { y: 0.02, z: -0.95, k: 0.72, hat: 'bonnet', arms: [1.3, 1.3], ry: 0 });
    bake(sled);
    tour.dogs = [0, 1, 2, 3].map((i) => { const d = dog(RACES[0][1], i); d.userData.at = [i % 2 ? 0.42 : -0.42, 1.9 + Math.floor(i / 2) * 1.15]; tour.g.add(d); return d; });
    put(tour.g, box(0.03, 0.03, 2.4, 0.01), red, [0, 0.45, 2.1]);
    moving.add(tour.g);
  }

  applyStyle(moving);
  const here = new THREE.Vector3(), up = new THREE.Vector3();
  ctx.updaters.push((dt, time, walkers) => {
    const near = walkers[0]?.pos;
    if (!near) return;
    for (const o of lively) {
      if (o.kind === 'moulin') { o.w.rotation.z -= dt * o.pace * (1 + Math.sin(time * 0.4 + o.pace) * 0.6); continue; }
      if (o.kind === 'feu') { o.flames.forEach((m, i) => { m.scale.set(1 + Math.sin(time * 9 + i * 2) * 0.12, 1 + Math.sin(time * 13 + i) * 0.22, 1 + Math.cos(time * 8 + i * 3) * 0.12); m.position.set(Math.sin(time * 7 + i) * 0.03, 0.34 + i * 0.05, Math.cos(time * 6 + i) * 0.03); }); continue; }
      // Un pingouin.
      if (Math.hypot(near.x - o.hx, near.z - o.hz) > 60) continue;
      const you = Math.hypot(near.x - o.x, near.z - o.z);
      o.slide -= dt;
      if (!o.to && (o.wait -= dt) < 0) {
        const a = rand() * TAU, d = Math.sqrt(rand()) * 2.9;
        o.to = [o.hx + Math.sin(a) * d, o.hz + Math.cos(a) * d];
        if (rand() < 0.35) o.slide = 2.2;
      }
      let turn = o.ry, pace = 0;
      if (o.to) {
        const dx = o.to[0] - o.x, dz = o.to[1] - o.z, d = Math.hypot(dx, dz);
        if (d < 0.12) (o.to = null), (o.wait = 1 + rand() * 4), (o.slide = 0);
        else { pace = o.slide > 0 ? 2.1 : 0.55; o.x += (dx / d) * Math.min(d, pace * dt); o.z += (dz / d) * Math.min(d, pace * dt); turn = Math.atan2(dx, dz); }
      } else if (you < 5) turn = Math.atan2(near.x - o.x, near.z - o.z);
      // Ils s'écartent les uns des autres et de vos pieds.
      for (const q of lively) if (q !== o && q.kind === 'pingouin') { const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz) || 0.01; if (d < 0.62) { o.x += (dx / d) * (0.62 - d) * 0.5; o.z += (dz / d) * (0.62 - d) * 0.5; } }
      if (you < 0.75) { o.x += ((o.x - near.x) / (you || 1)) * (0.75 - you); o.z += ((o.z - near.z) / (you || 1)) * (0.75 - you); }
      o.ry += Math.atan2(Math.sin(turn - o.ry), Math.cos(turn - o.ry)) * Math.min(1, dt * 5);
      const flat = o.slide > 0 && pace ? 1 : 0;
      o.down = (o.down ?? 0) + (flat - (o.down ?? 0)) * Math.min(1, dt * 7);
      o.g.position.set(o.x, floor(o.x, o.z) + o.down * 0.24 + Math.abs(Math.sin(time * 6 + o.p)) * (pace && !flat ? 0.03 : 0), o.z);
      o.g.rotation.set(o.down * 1.35, o.ry, (pace && !flat ? Math.sin(time * 7 + o.p) * 0.17 : Math.sin(time * 1.6 + o.p) * 0.03) * (1 - o.down), 'YXZ');
    }
    // Le traîneau du parc s'arrête pour laisser passer.
    const k = (tour.u / tour.long) % 1;
    tour.path.getPointAt(k, here);
    tour.path.getTangentAt(k, up);
    const fx = near.x - here.x - up.x * 2.4, fz = near.z - here.z - up.z * 2.4, blocked = walkers.some((w) => { const ax = w.pos.x - here.x, az = w.pos.z - here.z, f = ax * up.x + az * up.z; return f > -2.5 && f < 8.5 && Math.abs(ax * up.z - az * up.x) < 2; });
    tour.v = (tour.v ?? 0) + ((blocked || Math.hypot(fx, fz) < 2 ? 0 : 4.2) - (tour.v ?? 0)) * Math.min(1, dt * 2.5);
    tour.u += tour.v * dt;
    tour.g.visible = !ctx.park.croix || [...ctx.park.croix.defis.runs.values()].every((r) => r.host.id !== 'hiver-traineau' || r.over);
    tour.g.position.set(here.x, floor(here.x, here.z) + 0.05, here.z);
    tour.g.rotation.y = Math.atan2(up.x, up.z);
    for (const d of tour.dogs) { d.position.set(d.userData.at[0], 0, d.userData.at[1]); gallop(d, tour.v, time); }
  });
  return posed.length;
}
