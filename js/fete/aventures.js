// Les deux aventures en hauteur : l'accrobranche (trois difficultés, choisies à l'entrée) et le mur
// d'escalade (trois voies, de vraies prises, des rochers à esquiver).
import { THREE, applyStyle, rng, canvasTexture, mat, settings as settingsOf } from '../core.js';
import { Particles } from '../effects.js';
import { Visitor } from '../park/crowd.js';
import { onFoot, collect, beacon, bit, squat, seconds } from './epreuves.js';
import { FETE } from '../layout.js';
import { bakeByArea } from '../park/kit.js';
import { paint, box, cyl, ball, cone, ring, put, group, beam, glow, gold, white, dark, wood, board, banner, spot, patch } from './outils.js';
import { treetops } from './cimes.js';
import { addSurface, removeSurface } from './sols.js';
import { swapSolids } from './dedales.js';
import { sound } from '../audio.js';
import { canopy, conifer, tinted, foliage, bark as treeBark } from '../arbres.js';

const tmp = new THREE.Vector3();
const HALF = 1.3; // demi-côté d'une plateforme

export const SEASONS = ['été', 'automne', 'neige', 'nuit aux lanternes', 'cerisiers en fleurs'];
const LEAVES = [
  ['#2f7a3c', '#3f9447', '#54a04e', '#6db35a'], ['#c8621f', '#e08a2a', '#b5432a', '#e8b53a'],
  ['#7f9c94', '#96b0a8', '#b0c6c0', '#cbdcd8'], ['#1f4a3a', '#2a5a46', '#346a50', '#3f7a58'], ['#ff9ac4', '#ffb3d4', '#ff7fb0', '#ffd1e6'],
];
export const COURSES = [
  {
    name: 'Facile', sub: 'À 2 mètres : des ponts larges et de petits sauts', h: 2, color: '#2fae5f', air: 3, prize: 15,
    spans: [['pont'], ['rondins', 0.7, 1.5], ['filet'], ['poutre', 1.2], ['pont'], ['rondins', 0.8, 1.5], ['filet']],
  },
  {
    name: 'Moyen', sub: 'À 3,5 mètres : des trous, des rondins, une plateforme qui bouge', h: 3.6, color: '#3f7fd8', air: 3.4, prize: 25,
    spans: [['trous', 1.2], ['rondins', 1.2, 1.4], ['poutre', 0.85], ['filet'], ['mobile', 0.9, 0.5], ['rondins', 1.3, 1.4], ['poutre', 0.8]],
  },
  {
    name: 'Difficile', sub: 'À 5,5 mètres : grands sauts, poutres étroites, plateformes mobiles', h: 5.4, color: '#e2475f', air: 4, prize: 40,
    spans: [['rondins', 1.7, 1.35], ['trous', 1.9], ['poutre', 0.6], ['mobile', 1.2, 0.8], ['mobile', 1.3, 0.9], ['rondins', 1.8, 1.35], ['poutre', 0.55]],
  },
  {
    name: 'Expert', sub: 'À 7,5 mètres : rien que des sauts et des poutres', h: 7.4, color: '#8b4fc4', air: 4.2, prize: 55,
    spans: [['poutre', 0.5], ['rondins', 1.9, 1.3], ['mobile', 1.4, 1], ['trous', 2], ['poutre', 0.48], ['mobile', 1.4, 1], ['rondins', 1.9, 1.3]],
  },
  {
    name: 'Tout en bois souple', sub: 'À 2,5 mètres : tout bouge, mais la chute est petite', h: 2.6, color: '#ffb52e', air: 3.4, prize: 20,
    spans: [['mobile', 0.8, 0.5], ['filet'], ['mobile', 0.9, 0.6], ['rondins', 0.9, 1.5], ['mobile', 0.9, 0.6], ['filet'], ['mobile', 1, 0.6]],
  },
];

export function ropeCourse(ctx) {
  const c = FETE.branches;
  const P = [[-12, -4], [-4, -4], [4, -4], [12.5, -4], [12.5, 4.5], [4, 4.5], [-4, 4.5], [-12, 4.5]].map(([x, z]) => [c.x + x, c.z + z]);
  const FOOT = c.x - 19.5; // le pied de l'escalier et l'arrivée de la tyrolienne
  patch(ctx, c.x - 1, c.z, 37, 18, paint('#9a7148', { rough: 1 }), 0.02);
  const all = group(ctx.root);
  let now = null, solids = [], floors = [], level = 1;
  // La saison, les cabanes et la passerelle qu'on secoue.
  let season = 0, cabins = 0, shaking = 0;
  const air = new Particles(ctx.moving, { capacity: 300, size: 0.22, gravity: 0.35, drag: 1.2, floor: 0 });
  const bark = () => paint('#6e4a2c', { rough: 1 }), rope = () => paint('#d2ad66', { rough: 1 }), plank = (i) => paint(['#b07a45', '#a06c3a', '#bd8a55'][i % 3], { rough: 0.9 });

  const build = (walk) => {
    const L = COURSES[level], H = L.h;
    floors.forEach(removeSurface);
    floors = [];
    all.clear();
    const still = group(all), movers = [], next = [], swings = [], slides = [];
    const snow = () => paint('#f4f8fc', { rough: 0.9 });
    if (season === 2) put(still, box(37, 0.02, 18, 0.005), paint('#e9eef5', { rough: 1 }), [c.x - 1, 0.035, c.z]);
    if (season === 1 || season === 4) {
      const fallen = rng(31), small = season === 4 ? 0.6 : 1;
      for (let k = 0; k < 260; k++) put(still, box(0.26 * small, 0.015, 0.18 * small, 0.004), paint(LEAVES[season][k % 4], { rough: 1 }), [c.x - 19 + fallen() * 36, 0.035, c.z - 9 + fallen() * 18], [0, fallen() * 6, 0]);
    }
    const flag = () => paint(L.color, { rough: 0.7 });
    const floor = (x0, z0, x1, z1) => {
      const s = addSurface(x0, z0, x1, z1, H);
      floors.push(s);
      return s;
    };
    // Un garde-fou que rien ne traverse : un bloc plein, une rangée de poteaux et deux cordes tendues.
    const rail = (ax, az, bx, bz, y0 = H, y1 = H) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 1.3));
      const along = Math.abs(bx - ax) >= Math.abs(bz - az);
      next.push({ x: (ax + bx) / 2, z: (az + bz) / 2, hw: along ? len / 2 : 0.07, hd: along ? 0.07 : len / 2, from: Math.min(y0, y1) - 0.5, h: Math.max(y0, y1) + 2.4 });
      for (let i = 0; i <= n; i++) {
        const k = i / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, y = y0 + (y1 - y0) * k;
        put(still, cyl(0.06, 0.07, 1.15, 8), bark(), [x, y + 0.55, z]);
        put(still, ball(0.09, 8, 6), flag(), [x, y + 1.17, z]);
      }
      for (const up of [1.02, 0.52]) {
        const points = [new THREE.Vector3(ax, y0 + up, az), new THREE.Vector3((ax + bx) / 2, (y0 + y1) / 2 + up - 0.1, (az + bz) / 2), new THREE.Vector3(bx, y1 + up, bz)];
        put(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 12, 0.035, 5), rope(), [0, 0, 0]);
      }
    };

    // Les arbres : un tronc à côté de chaque plateforme, des branches et une couronne bien au-dessus.
    const r = rng(77);
    P.forEach(([x, z], i) => {
      const out = z < c.z ? -1 : 1, tz = z + out * 2, top = H + 6.2;
      put(still, cyl(0.28, 0.55, top, 10), bark(), [x, top / 2, tz]);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + i;
        put(still, cyl(0.06, 0.2, 1.2, 6), bark(), [x + Math.cos(a) * 0.55, 0.15, tz + Math.sin(a) * 0.55], [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25]);
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + i * 0.7, d = k ? 1.3 : 0;
        const size = 1.15 + r() * 0.55, shade = Math.floor(r() * 4), y = top + r() * 1.1 - 0.2;
        const at = [x + Math.cos(a) * d, y, tz + Math.sin(a) * d], clump = canopy([[0, 0, 0, size]], 11 + k, { density: 26, card: 0.8 });
        put(still, tinted(clump.crown, LEAVES[season][shade]), treeBark(), at);
        put(still, tinted(clump.leaves, LEAVES[season][shade]), foliage(season === 4 ? 'fleur' : 'feuille'), at);
        if (season === 2) put(still, ball(size * 0.82, 10, 8), snow(), [x + Math.cos(a) * d, y + size * 0.66, tz + Math.sin(a) * d], null, [1, 0.5, 1]);
      }
      next.push({ x, z: tz, r: 0.5 });
      // La plateforme : des planches, une ceinture et deux jambes de force contre le tronc.
      for (let k = 0; k < 6; k++) put(still, box(HALF * 2, 0.14, 0.4, 0.02), plank(k + i), [x, H - 0.07, z - HALF + 0.22 + k * 0.432]);
      for (const s of [-HALF, HALF]) {
        put(still, box(HALF * 2 + 0.16, 0.2, 0.16), bark(), [x, H - 0.2, z + s]);
        put(still, box(0.16, 0.2, HALF * 2), bark(), [x + s, H - 0.2, z]);
        beam(still, [x + s * 0.85, H - 0.25, z + out * 1], [x, Math.max(0.4, H - 1.7), tz], 0.08, bark(), 7);
      }
      floor(x - HALF, z - HALF, x + HALF, z + HALF);
      if (season === 2) put(still, box(HALF * 2 - 0.16, 0.03, HALF * 2 - 0.16, 0.01), snow(), [x, H + 0.012, z]);
      if (season === 3) put(still, ball(0.17, 10, 8), glow('#ffcf5a', 1.6, 3), [x + HALF - 0.16, H + 1.42, z - out * (HALF - 0.16)]);
      // Des garde-fous du côté du vide, là où ne part aucun passage.
      const cabin = cabins && (i === 2 || i === 5);
      if (cabin) {
        // Une cabane sur la plateforme, avec sa trappe et son toboggan jusqu'au sol.
        rail(x - HALF, z + out * HALF, x + 0.4, z + out * HALF);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(still, box(0.14, 2.5, 0.14, 0.02), bark(), [x + sx * (HALF - 0.1), H + 1.25, z + sz * (HALF - 0.1)]);
        put(still, new THREE.ConeGeometry(2.15, 1.25, 4), paint('#c0453a', { rough: 0.9 }), [x, H + 3.1, z], [0, Math.PI / 4, 0]);
        for (let k = 0; k < 4; k++) put(still, box(0.5, 0.95, 0.08, 0.02), plank(k), [x - 0.95 + k * 0.42, H + 0.55, z + out * (HALF - 0.06)]);
        put(still, box(0.55, 0.45, 0.05, 0.01), glow('#ffdf8a', season === 3 ? 1.4 : 0.4, 2.4), [x - 0.6, H + 1.75, z + out * (HALF - 0.04)]);
        const from = [x + 0.86, H, z + out * HALF], to = [x + 0.86, 0.12, z + out * (HALF + H * 1.5)];
        const pipe = paint('#ffc531', { rough: 0.35, metal: 0.2 });
        for (const side of [-0.42, 0.42]) beam(still, [from[0] + side, from[1] + 0.2, from[2]], [to[0] + side, to[1] + 0.3, to[2]], 0.09, paint('#e2475f', { rough: 0.5 }), 8);
        for (let k = 0; k < 14; k++) {
          const u = (k + 0.5) / 14, step = Math.hypot(H, H * 1.5) / 14 + 0.06;
          put(still, box(0.84, 0.05, step, 0.01), pipe, [from[0], from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u], [out * Math.atan2(H, H * 1.5), 0, 0]);
        }
        slides.push({ x: from[0], z, out, from: new THREE.Vector3(...from), to: new THREE.Vector3(...to) });
      } else rail(x - HALF, z + out * HALF, x + HALF, z + out * HALF);
      if (i === 3) rail(x + HALF, z - HALF, x + HALF, z + HALF);
      if (i === 4) rail(x + HALF, z - HALF, x + HALF, z + HALF);
      if (cabins === 2 && !cabin) {
        // Un toit sur chaque autre plateforme : une cabane dans chaque arbre.
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(still, box(0.1, 2.4, 0.1, 0.02), bark(), [x + sx * (HALF - 0.08), H + 1.2, z + sz * (HALF - 0.08)]);
        put(still, new THREE.ConeGeometry(2.05, 0.95, 4), paint(['#3f7fd8', '#2fae5f', '#ffc531', '#8b4fc4'][i % 4], { rough: 0.9 }), [x, H + 2.9, z], [0, Math.PI / 4, 0]);
      }
      if (cabins === 3) {
        // Un nid d'aigle haut perché sur le tronc.
        put(still, cyl(0.85, 0.6, 0.6, 14), plank(i), [x, H + 4.2, tz]);
        put(still, ring(0.86, 0.07, 24).rotateX(Math.PI / 2), bark(), [x, H + 4.52, tz]);
        for (const e of [-0.2, 0.25]) put(still, ball(0.16, 10, 8), paint('#f4ecd8', { rough: 0.5 }), [x + e, H + 4.6, tz - out * 0.5], null, [1, 1.3, 1]);
      }
      if (cabins === 4) {
        // Des guirlandes d'ampoules tout autour de la plateforme.
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * Math.PI * 2, edge = HALF / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
          put(still, ball(0.09, 8, 6), glow(['#ff6a5a', '#ffd23f', '#5ad6ff', '#7dff9a'][k % 4], 1.2, 2.6), [x + Math.sin(a) * edge, H + 1.3 + Math.sin(a * 6) * 0.07, z + Math.cos(a) * edge]);
        }
      }
      // Un fanion par plateforme, numéroté par sa couleur de difficulté.
      put(still, cyl(0.03, 0.03, 1.3, 6), gold(), [x + HALF - 0.15, H + 1.8, z + out * (HALF - 0.15)]);
      put(still, box(0.62, 0.36, 0.04, 0.01), flag(), [x + HALF - 0.47, H + 2.25, z + out * (HALF - 0.15)]);
    });

    // Les passages, d'une plateforme à la suivante.
    L.spans.forEach(([kind, a, b], i) => {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      const along = Math.abs(bx - ax) > Math.abs(bz - az);
      const dir = Math.sign(along ? bx - ax : bz - az);
      const len = Math.abs(along ? bx - ax : bz - az) - HALF * 2;
      const at = (d, off = 0) => (along ? [ax + dir * (HALF + d), az + off] : [ax + off, az + dir * (HALF + d)]);
      const piece = (d0, d1, width, off = 0) => {
        const [x0, z0] = at(d0, off - width / 2), [x1, z1] = at(d1, off + width / 2);
        return floor(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1));
      };
      const slab = (parent, d, y, along0, across, height, material, off = 0) => {
        const [x, z] = at(d, off);
        return put(parent, box(along ? along0 : across, height, along ? across : along0, 0.02), material, [x, y, z]);
      };
      const guard = (width) => {
        for (const s of [-1, 1]) {
          const [x0, z0] = at(0, s * (width / 2 + 0.08)), [x1, z1] = at(len, s * (width / 2 + 0.08));
          rail(x0, z0, x1, z1);
        }
      };
      // Ce qui bouge quand on secoue : le tablier du passage, à part des garde-fous.
      const deck = group(all);
      swings.push({ group: deck, ax, az, bx, bz });
      const planks = (d0, d1, width) => {
        const n = Math.max(1, Math.round((d1 - d0) / 0.42));
        for (let k = 0; k < n; k++) slab(deck, d0 + ((k + 0.5) * (d1 - d0)) / n, H - 0.07, (d1 - d0) / n - 0.06, width, 0.12, plank(k + i));
        if (season === 2) slab(deck, (d0 + d1) / 2, H + 0.004, d1 - d0, width * 0.7, 0.015, snow());
      };
      // Les passages suspendus pendent à une poutre de bois, portée par deux portiques.
      if (kind === 'rondins' || kind === 'mobile') {
        const [s0x, s0z] = at(0), [s1x, s1z] = at(len);
        beam(still, [s0x, H + 2.9, s0z], [s1x, H + 2.9, s1z], 0.11, bark(), 8);
        for (const d of [0.02, len - 0.02]) {
          for (const s of [-0.98, 0.98]) {
            const [x, z] = at(d, s);
            beam(still, [x, H - 0.2, z], [x, H + 2.9, z], 0.09, bark(), 7);
            next.push({ x, z, r: 0.1, from: H - 0.5, h: H + 2.9 });
          }
          const [x0, z0] = at(d, -1.1), [x1, z1] = at(d, 1.1);
          beam(still, [x0, H + 2.9, z0], [x1, H + 2.9, z1], 0.1, bark(), 7);
        }
      }

      if (kind === 'pont' || kind === 'filet') {
        const width = kind === 'pont' ? 1.4 : 1.8;
        piece(-0.05, len + 0.05, width);
        if (kind === 'pont') planks(0, len, width);
        else {
          for (let k = 0; k <= Math.round(len / 0.35); k++) slab(deck, Math.min(len, k * 0.35), H - 0.05, 0.05, width, 0.05, rope());
          for (let k = -3; k <= 3; k++) slab(deck, len / 2, H - 0.05, len, 0.05, 0.05, rope(), k * 0.29);
        }
        guard(width);
      } else if (kind === 'trous') {
        const n = Math.max(1, Math.floor((len - a) / (0.95 + a))), size = (len - (n + 1) * a) / n;
        for (let k = 0; k < n; k++) {
          const d0 = a + k * (size + a);
          piece(d0, d0 + size, 1.3);
          planks(d0, d0 + size, 1.3);
        }
        guard(1.3);
      } else if (kind === 'rondins') {
        const n = Math.max(1, Math.round((len - a) / (b + a))), size = b, gap = (len - n * size) / (n + 1);
        for (let k = 0; k < n; k++) {
          const d0 = gap + k * (size + gap), off = n > 1 ? (k % 2 ? 0.3 : -0.3) : 0;
          piece(d0, d0 + size, 1.2, off);
          // Deux rondins côte à côte, pendus à la corde d'assurance.
          for (const s of [-0.3, 0.3]) {
            const [x0, z0] = at(d0, off + s), [x1, z1] = at(d0 + size, off + s);
            beam(deck, [x0, H - 0.24, z0], [x1, H - 0.24, z1], 0.26, bark(), 10);
          }
          for (const d of [d0 + 0.1, d0 + size - 0.1]) for (const s of [-0.55, 0.55]) {
            const [x0, z0] = at(d, off + s), [x1, z1] = at(d, 0);
            beam(still, [x0, H - 0.1, z0], [x1, H + 2.9, z1], 0.022, rope(), 5);
          }
        }
      } else if (kind === 'poutre') {
        piece(-0.05, len + 0.05, a);
        const [x0, z0] = at(0), [x1, z1] = at(len);
        beam(deck, [x0, H - a / 2, z0], [x1, H - a / 2, z1], a / 2, bark(), 12);
        for (let k = 1; k < 6; k++) slab(deck, (len * k) / 6, H - 0.01, 0.06, a * 0.7, 0.04, flag());
      } else if (kind === 'mobile') {
        // a : l'écart entre les plateformes ; b : l'ampleur du balancement.
        const size = 1.5, n = Math.max(1, Math.floor((len - a) / (size + a))), gap = (len - n * size) / (n + 1);
        for (let k = 0; k < n; k++) {
          const d0 = gap + k * (size + gap), surface = piece(d0, d0 + size, 1.4), holder = group(all);
          for (let p = 0; p < 4; p++) slab(holder, d0 + (p + 0.5) * (size / 4), H - 0.07, size / 4 - 0.04, 1.4, 0.12, plank(p + k));
          for (const d of [d0 + 0.08, d0 + size - 0.08]) for (const s of [-0.66, 0.66]) {
            const [x0, z0] = at(d, s), [x1, z1] = at(d, 0);
            beam(holder, [x0, H - 0.05, z0], [x1, H + 2.9, z1], 0.025, rope(), 5);
          }
          slab(holder, d0 + size / 2, H - 0.16, size, 0.1, 0.08, flag());
          movers.push({ surface, holder, along, amp: b, phase: i * 1.7 + k * 2.1, x0: surface.x0, x1: surface.x1, z0: surface.z0, z1: surface.z1, off: 0 });
        }
      }
    });

    // L'escalier d'accès, ses marches et ses deux rampes.
    const [px, pz] = P[0], head = px - HALF, run = head - FOOT;
    floors.push(addSurface(FOOT, pz - 0.75, head, pz + 0.75, (x) => ((x - FOOT) / run) * H));
    const steps = Math.ceil(H / 0.24);
    for (let k = 0; k < steps; k++) {
      const u = (k + 0.5) / steps;
      put(still, box(run / steps + 0.08, 0.12, 1.5, 0.02), plank(k), [FOOT + run * u, H * u - 0.04, pz]);
    }
    for (const s of [-0.75, 0.75]) {
      beam(still, [FOOT, 0, pz + s], [head, H - 0.15, pz + s], 0.1, bark(), 8);
      for (let u = 0.34; u < 1; u += 0.33) beam(still, [FOOT + run * u, 0, pz + s], [FOOT + run * u, H * u - 0.1, pz + s], 0.09, bark(), 8);
      // Les garde-fous suivent la pente, par tronçons.
      for (let k = 0; k < 6; k++) rail(FOOT + (run * k) / 6, pz + s * 1.13, FOOT + (run * (k + 1)) / 6, pz + s * 1.13, (H * k) / 6, (H * (k + 1)) / 6);
    }
    // La cloche du dernier arbre, puis la tyrolienne du retour.
    const [lx, lz] = P[7];
    put(still, cyl(0.05, 0.05, 1.4, 6), gold(), [lx + 0.9, H + 1.6, lz + HALF - 0.2]);
    put(still, cone(0.3, 0.45, 14), gold(), [lx + 0.9, H + 2.5, lz + HALF - 0.2]);
    const start = new THREE.Vector3(lx - HALF + 0.3, H, lz), end = new THREE.Vector3(FOOT, 0, lz);
    beam(still, [lx - 0.2, H + 2.35, lz], [FOOT - 0.5, 2.3, lz], 0.035, paint('#cfd6e2', { rough: 0.3, metal: 0.7 }), 6);
    for (const s of [-0.8, 0.8]) beam(still, [FOOT - 0.5, 0, lz + s], [FOOT - 0.5, 2.3, lz], 0.11, bark(), 8);
    put(still, box(1.6, 0.16, 2, 0.04), paint('#3f7fd8', { rough: 0.9 }), [FOOT, 0.08, lz]);
    put(still, box(0.1, 0.5, 0.9), glow(L.color, 0.8, 2.2), [lx - HALF + 0.05, H + 2.3, lz]);

    bakeByArea(still, 60);
    for (const s of swings) bakeByArea(s.group, 60);
    applyStyle(all);
    now = { H, L, movers, start, end, swings, slides };
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
  };
  build(null);

  banner(ctx, FOOT - 0.5, c.z + 0.4, 'L’Accrobranche', '#2fae5f', -Math.PI / 2, 4.6);
  const desk = { x: FOOT - 0.6, z: c.z - 1.7 };
  put(ctx.still, cyl(0.42, 0.52, 1.1, 12), wood(), [desk.x, 0.55, desk.z]);
  put(ctx.still, box(0.8, 0.08, 1), paint('#fff0d8'), [desk.x, 1.16, desk.z], [0, 0, 0.25]);
  ctx.solids.push({ x: desk.x, z: desk.z, r: 0.55 });
  const runs = new Map();
  ctx.spots.push({
    kind: 'use', x: desk.x - 1.1, z: desk.z, r: 1.4, label: 'Choisir le parcours', verb: 'Choisir', fete: true,
    use: (guest) => ctx.park.fete.playPlace(guest),
  });
  ctx.points.branches = { x: FOOT - 1.5, z: P[0][1] };

  // Le parcours, vu comme une ligne : où en est-on, et quel point est à telle distance ?
  const lengths = P.slice(1).map((b, i) => Math.hypot(b[0] - P[i][0], b[1] - P[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const pointAt = (s) => {
    for (let i = 0; i < lengths.length; i++) {
      if (s <= lengths[i] || i === lengths.length - 1) {
        const k = Math.max(0, Math.min(1, s / lengths[i]));
        return { x: P[i][0] + (P[i + 1][0] - P[i][0]) * k, z: P[i][1] + (P[i + 1][1] - P[i][1]) * k, i };
      }
      s -= lengths[i];
    }
  };
  const along = (p) => {
    let best = 0, near = Infinity, done = 0;
    lengths.forEach((len, i) => {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      const k = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / (len * len)));
      const d = Math.hypot(p.x - ax - (bx - ax) * k, p.z - az - (bz - az) * k);
      if (d < near) (near = d), (best = done + k * len);
      done += len;
    });
    return best;
  };
  const toStart = (walk) => {
    walk.stance = null;
    walk.pos.set(P[0][0] - 0.4, now.H, P[0][1]);
    walk.vel.set(0, 0, 0);
    walk.speed = walk.vy = 0;
    walk.facing = Math.PI / 2;
    walk.camYaw = -Math.PI / 2;
    walk.camPitch = 0.34;
    runs.delete(walk);
  };
  const atEnd = (p) => Math.abs(p.y - now.H) < 0.25 && Math.abs(p.x - P[7][0]) < HALF && Math.abs(p.z - P[7][1]) < HALF;
  const fallen = (run, p) => {
    if (p.y > now.H - 0.4) run.down = false;
    else if (!run.down && p.y < now.H - 1.3) return (run.down = true);
    return false;
  };

  const defis = [
    {
      id: 'ecroule', name: 'La passerelle qui s’écroule', kind: 'monde', verb: 'Sauter', low: true,
      rule: 'Les planches tombent derrière vous. Atteignez la dernière plateforme avant qu’elles ne vous rattrapent.',
      result: (run) => `Temps : ${seconds(run.score)}`,
      start(run) {
        toStart(run.p.walk);
        run.front = -7;
        run.clock = 0;
        run.fallen = [];
        run.drop1 = 0;
        const edge = new THREE.Group();
        for (let k = -2; k <= 2; k++) bit(edge, new THREE.BoxGeometry(0.22, 0.22, 0.22), '#ff3a2a', 0, 0, k * 0.4, 1.4);
        run.edge = edge;
        run.add(edge);
      },
      action(run) { run.p.padJump = true; },
      update(run, dt) {
        const p = run.p.walk.pos, H = now.H;
        run.clock += dt;
        run.front += dt * (1.15 + Math.min(0.9, run.clock * 0.035));
        const at = pointAt(Math.max(0, run.front)), ahead = pointAt(Math.max(0, run.front) + 0.5);
        run.edge.visible = run.front > 0;
        run.edge.position.set(at.x, H + 0.15, at.z);
        run.edge.rotation.y = Math.atan2(ahead.x - at.x, ahead.z - at.z) - Math.PI / 2;
        if (run.front > 0 && (run.drop1 -= dt) < 0) {
          run.drop1 = 0.16;
          const plankMesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 1.3), new THREE.MeshStandardMaterial({ color: '#a06c3a', roughness: 0.9 }));
          plankMesh.position.set(at.x, H, at.z);
          plankMesh.rotation.y = run.edge.rotation.y;
          run.add(plankMesh, { fall: 0 });
          sound.click(0.35);
        }
        for (const t of [...run.things]) {
          if (t.fall === undefined) continue;
          t.fall += dt * 14;
          t.mesh.position.y -= t.fall * dt;
          t.mesh.rotation.x += dt * 5;
          if (t.mesh.position.y < 0) run.drop(t);
        }
        const s = along(p);
        run.status(`${Math.round((s / total) * 100)} %`, seconds(run.clock));
        if (atEnd(p)) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(true, 'Vous avez distancé l’éboulement !');
        } else if (run.front > 0 && s < run.front - 0.3 && p.y > H - 1) run.end(false, 'La passerelle vous a rattrapé');
      },
    },
    collect({
      id: 'pommes', name: 'La cueillette des pommes de pin', time: 75, reach: 0.95,
      rule: 'Dix pommes de pin dorment sur le parcours. Cueillez-les toutes avant la fin du temps.',
      what: 'Pommes de pin',
      start: (run) => toStart(run.p.walk),
      spots: () => Array.from({ length: 10 }, (_, i) => {
        const q = pointAt(2.6 + (i / 10) * (total - 2.4));
        return { x: q.x, y: now.H + 0.75, z: q.z };
      }),
      make: () => beacon('#ffb52e', (g) => {
        bit(g, new THREE.SphereGeometry(0.2, 9, 7), '#a2662c', 0, 0, 0, 0.5).scale.y = 1.45;
        for (let k = 0; k < 8; k++) bit(g, new THREE.ConeGeometry(0.075, 0.13, 4), '#c8863c', Math.cos(k * 0.8) * 0.15, (k % 4) * 0.11 - 0.17, Math.sin(k * 0.8) * 0.15, 0.5).rotation.z = -Math.cos(k * 0.8);
      }),
    }),
    {
      id: 'vent', name: 'Le grand vent', kind: 'monde', verb: 'Sauter', low: true,
      rule: 'Traversez malgré les rafales. Quand le vent souffle, arrêtez-vous pour vous cramponner. Trois chutes au plus.',
      result: (run) => `Temps : ${seconds(run.score)}`,
      start(run) {
        toStart(run.p.walk);
        run.lives = 3;
        run.clock = 0;
        run.wait = 3;
        run.gust = 0;
        run.cue = document.createElement('p');
        run.cue.className = 'consigne';
        run.cue.hidden = true;
        run.stage.append(run.cue);
      },
      action(run) { run.p.padJump = true; },
      update(run, dt) {
        const walk = run.p.walk, p = walk.pos;
        run.clock += dt;
        if (run.gust <= 0 && (run.wait -= dt) <= 0) {
          run.gust = 2.3;
          run.side = Math.random() < 0.5 ? -1 : 1;
          run.cue.textContent = 'Rafale ! Cramponnez-vous';
          run.cue.hidden = false;
          sound.hiss(2.3, { freq: 500, q: 0.7, gain: 0.3, to: 1300 });
        }
        if (run.gust > 0) {
          run.gust -= dt;
          // La première seconde prévient ; ensuite le vent pousse en travers du passage.
          if (run.gust < 1.5) {
            const q = pointAt(along(p)), across = q.i === 3 ? { x: 1, z: 0 } : { x: 0, z: 1 };
            const push = (Math.hypot(walk.vel.x, walk.vel.z) < 0.6 ? 0.12 : 1.9) * run.side * dt;
            if (p.y > now.H - 0.4) (p.x += across.x * push), (p.z += across.z * push);
          }
          for (let k = 0; k < 3; k++) air.emit(tmp.set(p.x + (Math.random() - 0.5) * 5, p.y + Math.random() * 2, p.z - run.side * 3), new THREE.Vector3(0, 0, run.side * 9), '#ffffff', 0.7);
          if (run.gust <= 0) (run.cue.hidden = true), (run.wait = 2 + Math.random() * 2.5);
        }
        if (fallen(run, p)) {
          run.lives--;
          run.flash();
        }
        run.status(`${Math.round((along(p) / total) * 100)} %`, seconds(run.clock));
        if (run.lives <= 0) run.end(false, 'Trois chutes');
        else if (atEnd(p)) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(true, 'Vous avez traversé la tempête !');
        }
      },
    },
  ];

  const settings = (walk) => [
    { id: 'niveau', title: 'Parcours d’ici', names: COURSES.map((q) => q.name), at: level, set: (i) => { level = i; runs.clear(); build(walk); } },
    { id: 'saison', title: 'Saison', names: SEASONS, at: season, set: (i) => { season = i; build(walk); } },
    { id: 'cabanes', title: 'Cabanes', names: ['sans', 'avec toboggan', 'sur chaque arbre', 'avec nids d’aigle', 'avec guirlandes'], at: cabins, set: (i) => { cabins = i; build(walk); } },
  ];
  const gestes = {
    up: {
      label: 'Secouer la passerelle',
      run: (p) => {
        shaking = 2.4;
        sound.tone(140, 0.7, { type: 'sawtooth', gain: 0.1, to: 90 });
        sound.voice('youhou');
        if (p.walk.onGround) p.walk.vy = 3.4;
      },
    },
    down: { label: 'S’accroupir', run: (p) => squat(p.walk, 2) },
  };
  // À l'accueil, on choisit parmi les grands parcours de la forêt ; sur les passerelles, on joue ici.
  const woods = treetops(ctx, { home: { x: desk.x - 2, z: desk.z }, gestes: () => gestes });
  ctx.zones.push((p) => {
    const at = p.walk.pos;
    if (woods.playing(p) || (onFoot(p) && !p.walk.stance && at.y < 0.6 && Math.hypot(at.x - desk.x, at.z - desk.z) < 4.6)) return { place: woods.place(p) };
    if (!onFoot(p) || p.walk.stance || Math.abs(at.x - c.x + 1) > 23 || Math.abs(at.z - c.z) > 11) return null;
    return { place: { id: 'branches', name: 'L’Accrobranche', settings: settings(p.walk), defis, gestes } };
  });
  ctx.dark.push((guest) => (season === 3 && guest && !guest.riding && Math.abs(guest.walk.pos.x - c.x) < 24 && Math.abs(guest.walk.pos.z - c.z) < 14 ? 0.72 : 0));

  ctx.updaters.push((dt, time) => {
    const { H, L, movers, start, end, swings, slides } = now;
    const walkers = ctx.walkers();
    air.update(dt);
    // La passerelle secouée ondule, puis se calme.
    shaking = Math.max(0, shaking - dt);
    swings.forEach((s, i) => (s.group.position.y = Math.sin(time * 15 + i * 2) * 0.13 * Math.min(1, shaking)));
    // Feuilles mortes ou flocons, quand quelqu'un est dans les parages.
    if ((season === 1 || season === 2 || season === 4) && walkers.some(({ walk }) => Math.abs(walk.pos.x - c.x) < 34 && Math.abs(walk.pos.z - c.z) < 24) && Math.random() < dt * 26) {
      tmp.set(c.x - 18 + Math.random() * 34, H + 4 + Math.random() * 3, c.z - 8 + Math.random() * 16);
      air.emit(tmp, new THREE.Vector3((Math.random() - 0.5) * 0.8, -0.7, (Math.random() - 0.5) * 0.8), season === 2 ? '#ffffff' : LEAVES[season][Math.floor(Math.random() * 4)], 7);
    }
    // Les plateformes qui se balancent, avec ceux qui sont dessus.
    for (const m of movers) {
      const off = Math.sin(time * 1.5 + m.phase) * m.amp, delta = off - m.off;
      const riders = walkers.filter(({ walk }) => Math.abs(walk.pos.y - H) < 0.12 && walk.pos.x >= m.surface.x0 && walk.pos.x <= m.surface.x1 && walk.pos.z >= m.surface.z0 && walk.pos.z <= m.surface.z1);
      m.off = off;
      if (m.along) {
        m.surface.z0 = m.z0 + off;
        m.surface.z1 = m.z1 + off;
        m.holder.position.z = off;
        for (const { walk } of riders) walk.pos.z += delta;
      } else {
        m.surface.x0 = m.x0 + off;
        m.surface.x1 = m.x1 + off;
        m.holder.position.x = off;
        for (const { walk } of riders) walk.pos.x += delta;
      }
    }
    for (const { walk, guest } of walkers) {
      const p = walk.pos;
      // La trappe d'une cabane : on part sur le toboggan.
      const slide = !walk.stance && Math.abs(p.y - H) < 0.3 && slides.find((s) => Math.abs(p.x - s.x) < 0.45 && s.out * (p.z - s.z) > HALF - 0.28 && s.out * (p.z - s.z) < HALF + 0.9);
      if (slide) {
        const { from, to, out } = slide;
        let t = 0;
        walk.stance = {
          kind: 'zip',
          drive(step, input, w) {
            t = Math.min(1, t + step / (0.7 + H * 0.2));
            w.pos.lerpVectors(from, to, t * t);
            w.facing = out > 0 ? 0 : Math.PI;
            if (t >= 1) { w.stance = null; w.pos.y = 0; }
          },
        };
        sound.voice('youhou');
        runs.delete(walk);
        continue;
      }
      // En tyrolienne, le parcours est fini.
      if (walk.stance || p.x < FOOT - 4 || p.x > c.x + 18 || Math.abs(p.z - c.z) > 11) { runs.delete(walk); continue; }
      const deck = Math.abs(p.y - H) < 0.2 ? P.findIndex(([x, z]) => Math.abs(p.x - x) < HALF && Math.abs(p.z - z) < HALF) : -1;
      let run = runs.get(walk);
      if (!run && deck >= 0) runs.set(walk, (run = { last: deck, from: deck, time: 0, fallen: 0, rung: false }));
      if (!run) continue;
      run.time += dt;
      if (deck >= 0 && deck !== run.last) {
        run.last = deck;
        if (deck > 0 && deck < 7) sound.note(deck * 2, 0.16);
      }
      // En l'air, on saute à la bonne portée : ni trop court, ni trop loin.
      if (!walk.onGround && p.y > H - 0.4) {
        const speed = Math.hypot(walk.vel.x, walk.vel.z);
        if (speed > L.air) walk.vel.multiplyScalar(L.air / speed);
      }
      const stairs = p.x < P[0][0] - HALF + 0.05 && Math.abs(p.z - P[0][1]) < 0.9;
      if (stairs && p.y < 0.4) { runs.delete(walk); continue; }
      // Une chute : on reprend à la dernière plateforme atteinte.
      if (walk.onGround && !stairs && p.y < H - 1.2) {
        run.fallen += dt;
        if (run.fallen > 0.7) {
          const [x, z] = P[run.last];
          p.set(x, H, z);
          walk.vel.set(0, 0, 0);
          walk.speed = walk.vy = 0;
          run.fallen = 0;
          sound.note(1, 0.3);
          ctx.open('toast', guest, 'Raté ! On reprend à la dernière plateforme.');
        }
      } else run.fallen = 0;
      if (deck === 7 && !run.rung && run.from === 0) {
        run.rung = true;
        sound.ding?.();
        ctx.open('climbed', guest, { n: L.prize, name: L.name, time: Math.round(run.time * 10) / 10 });
        ctx.effects.confetti.burst(tmp.set(p.x, H + 2.4, p.z), 120, 5, 0.6);
      }
      // Au bout de la dernière plateforme, on attrape la tyrolienne.
      if (deck === 7 && p.x < P[7][0] - 0.75) {
        const from = start.clone(), to = end.clone();
        let t = 0;
        walk.stance = {
          kind: 'zip',
          drive(step, input, w) {
            t = Math.min(1, t + step / 2.4);
            const k = t * t * (3 - 2 * t);
            w.pos.lerpVectors(from, to, k);
            w.pos.y = Math.max(0, w.pos.y - Math.sin(Math.PI * k) * 0.3);
            w.facing = -Math.PI / 2;
            if (t >= 1) { w.stance = null; w.pos.y = 0; }
          },
        };
        sound.hiss(2.2, { freq: 1400, q: 0.8, gain: 0.16, to: 500 });
        sound.voice('youhou');
        runs.delete(walk);
      }
    }
  });
}

// ---------- 140. Le mur d'escalade ----------
export const ROUTES = [
  { name: 'Facile', h: 9, color: '#2fae5f', rock: '#9fa57f', every: 2.4, fall: 4.5, prize: 10, theme: 'mousse' },
  { name: 'Moyen', h: 14, color: '#3f7fd8', rock: '#a9c6e2', every: 1.6, fall: 6, prize: 20, theme: 'glace' },
  { name: 'Difficile', h: 20, color: '#e2475f', rock: '#5a444c', every: 1.1, fall: 7.5, prize: 35, theme: 'volcan' },
];
// La paroi peinte : des strates, des éclats et des fissures, sur toute la hauteur de la voie.
const rockFace = (base, H, crack) => mat('#ffffff', {
  rough: 1,
  map: canvasTexture(256, Math.round(H * 64), (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const r = rng(908 + H);
    for (let y = 0; y < h; y += 46 + r() * 60) {
      g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.12)';
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 9 + r() * 10);
      g.lineTo(w, y + 24 + r() * 20);
      for (let x = w; x >= 0; x -= 32) g.lineTo(x, y + 20 + r() * 24);
      g.fill();
    }
    for (let i = 0; i < H * 24; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.11)' : 'rgba(255,255,255,0.13)';
      g.beginPath();
      const x = r() * w, y = r() * h, size = 6 + r() * 22;
      g.moveTo(x, y);
      for (let k = 1; k < 5; k++) g.lineTo(x + Math.cos(k * 1.4) * size * (0.5 + r()), y + Math.sin(k * 1.4) * size * (0.5 + r()));
      g.fill();
    }
    g.strokeStyle = crack;
    g.lineWidth = 2.4;
    for (let i = 0; i < H * 2; i++) {
      let x = r() * w, y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) g.lineTo((x += (r() - 0.5) * 34), (y += 8 + r() * 18));
      g.stroke();
    }
  }),
});

// Un pic rocheux : un cône dont on a bousculé les arêtes, à facettes franches.
const crag = (radius, height, seed, sides = 9) => {
  const cut = new THREE.ConeGeometry(radius, height, sides, 6);
  const p = cut.attributes.position, r = rng(seed), moved = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > height / 2 - 0.01) continue;
    const key = `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`;
    if (!moved.has(key)) moved.set(key, [0.74 + r() * 0.46, (r() - 0.5) * height / 13]);
    const [k, lift] = moved.get(key);
    p.setXYZ(i, x * k, y < -height / 2 + 0.01 ? y : y + lift, z * k);
  }
  const flat = cut.toNonIndexed();
  flat.computeVertexNormals();
  cut.dispose();
  return flat;
};

// La montagne derrière les trois voies : pics enneigés, sapins, rochers sur les côtés et cascade.
function cliff(ctx, still, c, front) {
  const r = rng(611);
  const rock = (color) => paint(color, { rough: 1 });
  const snow = paint('#f4f8ff', { rough: 0.8 });
  // [x, z, rayon, hauteur, teinte, neige]
  const peaks = [
    [-3.6, 3.4, 4, 25.5, '#6f6470', true], [0.6, 4, 4.4, 20.5, '#85798a', true], [4.4, 3.3, 3.5, 13.5, '#938a7c', false],
    [-6.7, 2.8, 2.7, 15, '#7a6e78', true], [6.4, 3.1, 2.4, 9, '#877f70', false], [-1.4, 3.1, 2.6, 12, '#968a96', false], [2.6, 3, 2.5, 11, '#776c7a', false],
  ];
  peaks.forEach(([dx, dz, radius, tall, color, capped], i) => {
    put(still, crag(radius, tall, 30 + i), rock(color), [c.x + dx, tall / 2, front + dz]);
    if (capped) put(still, crag(radius * 0.36, tall * 0.3, 60 + i, 9), snow, [c.x + dx, tall * 0.855, front + dz]);
  });
  ctx.solids.push({ x: c.x - 1, z: front + 4.5, hw: 8.4, hd: 3.6, tall: 24 });
  // Les éboulis des deux côtés.
  for (const [side, top] of [[1, 6], [-1, 11]]) {
    for (let k = 0; k < top * 2.4; k++) {
      const y = (k / (top * 2.4)) * top;
      put(still, new THREE.DodecahedronGeometry(0.5 + r() * 0.55, 0), rock(k % 3 ? '#8b808c' : '#6f6570'), [c.x + side * (6 + r() * 0.8 - (y / top) * 0.4), y + 0.3, front + 0.7 + r() * 0.9], [r() * 3, r() * 3, r() * 3]);
    }
    ctx.solids.push({ x: c.x + side * 6.4, z: front + 0.7, r: 0.9, tall: top });
  }
  // Des sapins au pied et sur les corniches.
  for (const [dx, y, dz, size] of [[7.6, 0, 1.8, 1.2], [8.4, 0, 3.6, 0.9], [-8.6, 0, 3.4, 1.3], [5.6, 4.6, 1.7, 0.6], [-5.8, 8.4, 1.5, 0.7], [1.9, 14.4, 2.3, 0.7], [-1.6, 16.2, 2.6, 0.6]]) {
    const tree = group(still, c.x + dx, y, front + dz);
    put(tree, conifer(false, 1 + Math.round(y) % 3), treeBark(), [0, 0, 0], [0, dx, 0], [size * 0.4, size * 0.4, size * 0.4]);
    if (!y) ctx.solids.push({ x: c.x + dx, z: front + dz, r: 0.3 * size, tall: 4 });
  }
  // La cascade, du côté du grand mur, et son bassin.
  const water = canvasTexture(64, 256, (g, w, h) => {
    g.fillStyle = '#4fa9e6';
    g.fillRect(0, 0, w, h);
    const rand = rng(77);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.55})`;
      const x = rand() * w, y = rand() * h, long = 14 + rand() * 46;
      g.fillRect(x, y, 2 + rand() * 3, long);
      if (y + long > h) g.fillRect(x, y - h, 2, long);
    }
  }, [1, 3]);
  const fx = c.x - 7.4, pool = group(ctx.moving);
  const fall = put(pool, new THREE.PlaneGeometry(1.3, 10.4), mat('#ffffff', { map: water, rough: 0.25, side: THREE.DoubleSide }), [fx, 5.2, front + 0.2], [0, Math.PI, 0]);
  for (let k = 0; k < 9; k++) put(still, new THREE.DodecahedronGeometry(0.42 + r() * 0.3, 0), rock('#6f6570'), [fx - 1.1 + k * 0.27, 10.4 + r() * 0.4, front + 0.6], [r() * 3, r() * 3, r()]);
  put(still, box(1.7, 10.6, 0.5), rock('#5d5462'), [fx, 5.3, front + 0.5]);
  put(still, cyl(1.45, 1.45, 0.08, 32), paint('#3f9ad8', { rough: 0.15 }), [fx, 0.06, front - 0.9]);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    put(still, new THREE.DodecahedronGeometry(0.22 + r() * 0.12, 0), rock('#a59aa6'), [fx + Math.cos(a) * 1.55, 0.15, front - 0.9 + Math.sin(a) * 1.55], [r() * 3, r() * 3, 0]);
  }
  ctx.solids.push({ x: fx, z: front - 0.9, r: 1.6, tall: 0.5 });
  const foam = Array.from({ length: 9 }, (_, k) => put(pool, ball(0.2, 8, 6), white(), [fx - 0.7 + k * 0.17, 0.14, front - 0.05 - (k % 3) * 0.18]));
  // Nuages accrochés aux sommets, et des choucas qui tournent.
  const sky = group(ctx.moving);
  const clouds = [[-8, 19, 4.6], [3, 16, 5.6], [-1, 23.5, 5]].map(([dx, y, dz], i) => {
    const cloud = group(sky, c.x + dx, y, front + dz);
    for (let k = 0; k < 5; k++) put(cloud, ball(0.55 + ((k * 7) % 3) * 0.22, 10, 8), white(), [k * 0.62 - 1.3, ((k * 5) % 3) * 0.16, ((k % 2) - 0.5) * 0.5], null, [1.2, 0.7, 1]);
    return { cloud, from: c.x + dx, i };
  });
  const birds = [0, 1, 2].map((i) => {
    const bird = group(sky);
    const wings = [-1, 1].map((side) => {
      const wing = group(bird);
      put(wing, box(0.55, 0.04, 0.2), dark(), [side * 0.28, 0, 0]);
      return { wing, side };
    });
    return { bird, wings, i };
  });
  ctx.updaters.push((dt, time) => {
    fall.material.map.offset.y = (time * 0.9) % 1;
    foam.forEach((f, k) => f.scale.setScalar(0.6 + Math.abs(Math.sin(time * 5 + k * 1.7)) * 0.8));
    for (const { cloud, from, i } of clouds) cloud.position.x = from + Math.sin(time * 0.09 + i * 2) * 2.5;
    for (const { bird, wings, i } of birds) {
      const a = time * (0.5 + i * 0.08) + i * 2.1;
      bird.position.set(c.x - 2 + Math.cos(a) * (6 + i), 27 + Math.sin(time + i) * 0.8, front + 3 + Math.sin(a) * 4);
      bird.rotation.y = -a;
      for (const { wing, side } of wings) wing.rotation.z = side * Math.sin(time * 9 + i) * 0.55;
    }
  });
}

// Ce qui habille la face d'une voie, à plat contre la paroi pour ne jamais cacher le grimpeur.
function dress(still, route, x, H, front, r) {
  const flat = front - 0.1;
  if (route.theme === 'mousse') {
    const moss = [paint('#5f9e4a', { rough: 1 }), paint('#79b556', { rough: 1 })];
    for (let k = 0; k < H * 2.2; k++) put(still, ball(0.24 + r() * 0.2, 8, 6), moss[k % 2], [x - 1.35 + r() * 2.7, 0.6 + r() * (H - 1), flat + 0.06], [0, 0, r() * 3], [1.3, 0.55, 0.22]);
    for (const edge of [-1.38, 1.34, 0.2]) {
      for (let y = H - 0.3; y > H * 0.25; y -= 0.22) put(still, ball(0.09, 7, 5), moss[1], [x + edge + Math.sin(y * 2.4 + edge) * 0.17, y, flat - 0.02], [0, 0, Math.sin(y * 7)], [1.5, 0.8, 0.4]);
    }
    const petals = ['#ff7ab8', '#ffd23a', '#ffffff'].map((color) => paint(color, { rough: 0.7 }));
    for (let k = 0; k < H * 1.4; k++) put(still, ball(0.06, 7, 5), petals[k % 3], [x - 1.3 + r() * 2.6, 0.7 + r() * (H - 1.2), flat - 0.08]);
  } else if (route.theme === 'glace') {
    const ice = glow('#cfeaff', 0.3, 0.9), snow = paint('#f4f8ff', { rough: 0.8 });
    for (let y = 2.6, k = 0; y < H - 0.6; y += 2.1, k++) {
      const at = x + (k % 2 ? 1 : -1) * (0.65 + r() * 0.3);
      put(still, box(1.05, 0.16, 0.34, 0.06), snow, [at, y, flat - 0.02]);
      for (let i = 0; i < 6; i++) {
        const long = 0.22 + r() * 0.42;
        put(still, cone(0.06, long, 6), ice, [at - 0.42 + i * 0.17, y - 0.08 - long / 2, flat - 0.08], [Math.PI, 0, 0]);
      }
    }
    for (let k = 0; k < H; k++) put(still, new THREE.OctahedronGeometry(0.16 + r() * 0.12, 0), ice, [x + (k % 2 ? 1.38 : -1.38), 0.8 + k * 0.95, flat], [r(), r(), r()], [0.8, 1.8, 0.6]);
  } else {
    const lava = glow('#ff7a1a', 1.5, 2.6), ember = glow('#ffb52e', 1.2, 2.4);
    for (let k = 0; k < H * 0.7; k++) {
      let px = x - 1.2 + r() * 2.4, py = 0.8 + r() * (H - 3);
      for (let i = 0; i < 4; i++) {
        const nx = Math.max(x - 1.4, Math.min(x + 1.4, px + (r() - 0.5) * 0.9)), ny = py + 0.25 + r() * 0.45;
        beam(still, [px, py, flat + 0.03], [nx, ny, flat + 0.03], 0.035 - i * 0.005, lava, 5);
        px = nx;
        py = ny;
      }
    }
    for (let k = 0; k < H * 1.2; k++) put(still, new THREE.OctahedronGeometry(0.07, 0), ember, [x - 1.35 + r() * 2.7, 0.5 + r() * (H - 1), flat - 0.04]);
  }
}

const WEATHERS = ['soleil', 'pluie glissante', 'neige', 'nuit à la frontale', 'grand vent'];
// Les bandes lisses : rien à quoi s'accrocher, il faut sauter par-dessus jusqu'à la prise jaune.
const GAPS = [['aucune', 0], ['une seule', 1], ['quelques-unes', 2], ['beaucoup', 3], ['partout', 5]];
const LEAPS = ['tout seuls', 'd’une pression', 'à bien doser', 'à bien viser', 'd’expert : doser et viser'];
const STONES = [['aucun', Infinity], ['rares', 2.2], ['normal', 1], ['pluie de rochers', 0.5], ['avalanche', 0.28]];
const PACES = [['tranquille', 0.7], ['normale', 1], ['vive', 1.4], ['éclair', 1.9], ['araignée', 2.8]];
const REACH = 1.7; // des pieds aux mains
const ROPES = [{ name: 'sable et rouge', color: '#f4e3b0', glove: '#e2475f' }, { name: 'bleu', color: '#3f7fd8', glove: '#1c9fc4' }, { name: 'rose', color: '#ff7ab8', glove: '#b0489f' }, { name: 'vert fluo', color: '#8dff6a', glove: '#2fae5f' }, { name: 'doré', color: '#ffc531', glove: '#c98a1a' }];
const ropeTop = new THREE.Vector3(), ropeEnd = new THREE.Vector3(), ropeDir = new THREE.Vector3(), upAxis = new THREE.Vector3(0, 1, 0);

export function climbingWalls(ctx) {
  let weather = 0, rope = 0, smooths = 2, leaping = 1, stones = 2, pace = 1;
  const c = FETE.escalade, front = c.z + 0.9;
  const still = group(ctx.still);
  const star = new THREE.OctahedronGeometry(0.24);
  cliff(ctx, still, c, front);
  const towers = ROUTES.map((route, i) => {
    // Vus de face, de gauche à droite : facile, moyen, difficile.
    const x = c.x + (1 - i) * 3.5, H = route.h, r = rng(4040 + i);
    put(still, box(3.3, H, 0.8, 0.12), paint('#6d6470', { rough: 1 }), [x, H / 2, front + 0.4]);
    put(still, box(3.1, H - 0.2, 0.1, 0.02), rockFace(route.rock, H, route.theme === 'glace' ? 'rgba(255,255,255,0.75)' : route.theme === 'volcan' ? 'rgba(0,0,0,0.5)' : 'rgba(60,45,25,0.45)'), [x, H / 2, front - 0.02]);
    dress(still, route, x, H, front, rng(880 + i));
    for (let k = 0; k < H * 2; k++) put(still, new THREE.DodecahedronGeometry(0.24 + r() * 0.26, 0), paint(route.rock, { rough: 1, flat: true }), [x - 1.4 + r() * 2.8, 0.5 + r() * (H - 1.2), front], [r() * 3, r() * 3, r() * 3], [1, 0.7, 0.35]);
    for (let k = 0; k < H * 5; k++) {
      const mine = k % 3 !== 0;
      // Des prises de plusieurs formes : galets, anses et plots.
      const size = 0.09 + r() * 0.07;
      const grip = k % 5 === 0 ? new THREE.TorusGeometry(size * 1.15, size * 0.45, 6, 12, Math.PI) : k % 7 === 0 ? cone(size * 1.2, size * 2, 7).rotateX(-Math.PI / 2) : ball(size, 8, 6);
      put(still, grip, paint(mine ? route.color : '#ffd23a', { rough: 0.5 }), [x - 1.3 + r() * 2.6, 0.4 + (k / (H * 5)) * (H - 0.8), front - 0.16], null, [1.4, 0.8, 0.9]);
    }
    for (const s of [-1.66, 1.66]) put(still, box(0.16, H + 0.4, 0.95), paint(route.color), [x + s, (H + 0.4) / 2, front + 0.4]);
    put(still, box(3.6, 0.3, 1.5, 0.04), wood(), [x, H + 0.15, front + 0.2]);
    put(still, cyl(0.05, 0.05, 1.8, 6), gold(), [x + 1.2, H + 1.2, front + 0.3]);
    put(still, box(1, 0.6, 0.05, 0.01), paint(route.color), [x + 0.68, H + 1.8, front + 0.3]);
    for (const side of [-0.45, 0.45]) put(still, cyl(0.06, 0.06, 1.2, 7), wood(), [x - 0.7 + side, H + 0.9, front]);
    put(still, box(1.1, 0.12, 0.14), wood(), [x - 0.7, H + 1.52, front]);
    const bell = group(ctx.moving, x - 0.7, H + 1.45, front);
    put(bell, cyl(0.1, 0.34, 0.46, 16), gold(), [0, -0.34, 0]);
    put(bell, ball(0.1), gold(), [0, -0.08, 0]);
    put(bell, ball(0.09), dark(), [0, -0.6, 0]);
    // La hauteur, marquée tous les cinq mètres.
    for (let m = 5; m < H; m += 5) {
      const mark = board(`${m} m`, route.color, 0.78, 0.34);
      mark.position.set(x + 1.5, m, front - 0.22);
      mark.rotation.y = Math.PI;
      ctx.root.add(mark);
    }
    // La corde d'assurance (elle suit le grimpeur), les gants et le tapis de réception.
    const rope = put(group(ctx.moving), cyl(0.028, 0.028, 1, 5), paint(ROPES[0].color), [x, 0, front]);
    const gloves = [-1, 1].map(() => {
      const m = put(group(ctx.moving), ball(0.13, 8, 6), paint(ROPES[0].glove), [x, 0, front]);
      m.visible = false;
      return m;
    });
    put(still, box(3.3, 0.3, 2.4, 0.1), paint(route.color, { rough: 0.9 }), [x, 0.15, front - 1.2]);
    addSurface(x - 1.65, front - 2.4, x + 1.65, front, 0.3);
    const plate = board(`${route.name} · ${H} m`, route.color, 2.6, 0.66);
    plate.position.set(x, 2.5, front - 2.9);
    plate.rotation.y = Math.PI;
    for (const s of [-1.35, 1.35]) put(still, cyl(0.06, 0.07, 2.9, 8), dark(), [x + s, 1.45, front - 2.88]);
    ctx.root.add(plate);
    // Les rochers qui tombent, leur signal d'alarme et les étoiles à cueillir.
    const moving = group(ctx.moving);
    const rocks = Array.from({ length: 7 }, () => {
      const m = put(moving, new THREE.DodecahedronGeometry(0.36, 0), paint('#5a5058', { rough: 1, flat: true }), [0, 0, 0]);
      m.visible = false;
      const warn = put(moving, cone(0.3, 0.6, 3), glow('#ff3a2a', 1.3, 3), [0, H + 0.9, front - 0.3], [Math.PI, 0, 0]);
      warn.visible = false;
      return { m, warn, t: -1, x: 0, y: 0 };
    });
    const stars = Array.from({ length: 4 }, (_, k) => {
      const m = put(moving, star, glow('#ffd23a', 1.2, 2.8), [x - 1.1 + r() * 2.2, ((k + 1) / 5) * (H - 1) + 1.2, front - 0.35]);
      return m;
    });
    // L'anneau jaune : là où le prochain saut vous mènera. L'anneau blanc : la force du saut que l'on dose.
    const aim = group(moving), power = group(moving);
    put(aim, ring(0.34, 0.06, 28).rotateX(Math.PI / 2), glow('#ffe14a', 1.5, 3), [0, 0, 0]);
    put(aim, cone(0.16, 0.26, 3), glow('#ffe14a', 1.5, 3), [0, 0.62, 0]);
    put(power, ring(0.24, 0.05, 24).rotateX(Math.PI / 2), glow('#ffffff', 1.5, 3), [0, 0, 0]);
    aim.visible = power.visible = false;
    return { route, x, H, rocks, stars, bell, rope, gloves, aim, power, bands: group(ctx.moving), gaps: [], ringing: 0, wait: 1, who: null };
  });
  // Pose les bandes lisses de chaque voie ; « lo » et « hi » : la hauteur des pieds avant et après le saut.
  const smoothen = () => {
    for (const tower of towers) {
      const { x, H, route, bands } = tower;
      bands.traverse((m) => m.isMesh && m.geometry.dispose());
      bands.clear();
      const count = Math.min(Math.floor((H - 4) / 3.1), Math.round(GAPS[smooths][1] * (H / 14) + (smooths ? 0.3 : 0))), tall = 1.5;
      const slick = paint({ mousse: '#dfe9d8', glace: '#eaf7ff', volcan: '#2b2530' }[route.theme], { rough: 0.08, metal: 0.25 });
      tower.gaps = Array.from({ length: count }, (_, k) => {
        const from = 2.9 + ((k + 0.5) / count) * (H - 4.6) - tall / 2, at = x + [0.5, -0.6, 0.1, 0.75, -0.3][k % 5];
        put(bands, box(3.1, tall, 0.34, 0.05), slick, [x, from + tall / 2, front - 0.14]);
        for (const dy of [0.05, tall - 0.05]) for (let i = 0; i < 8; i++) put(bands, box(0.38, 0.1, 0.05), paint(i % 2 ? '#26222e' : '#ffd23f'), [x - 1.36 + i * 0.388, from + dy, front - 0.33]);
        for (const dy of [0.45, 0.8]) for (const e of [-1, 1]) put(bands, box(0.42, 0.11, 0.05), glow('#ffe14a', 0.9, 2), [at + e * 0.15, from + dy, front - 0.34], [0, 0, -e * 0.75]);
        const hold = group(bands, at, from + tall + 0.12, front - 0.24);
        put(hold, ball(0.24, 12, 9), glow('#ffd23f', 0.8, 1.8), [0, 0, 0], null, [1.5, 0.7, 0.8]);
        return { lo: from - REACH, hi: from + tall + 0.15 - REACH, x: at, home: at, hold };
      });
      applyStyle(bands);
    }
  };
  // Où mène un saut depuis ici ? Par-dessus la bande lisse si l'on est dessous, un bond plus haut sinon.
  const landing = (tower, climb) => {
    const gap = tower.gaps.find((g) => climb.y <= g.lo + 0.03 && g.lo - climb.y < 1);
    if (gap) return { y: gap.hi, x: gap.x, gap };
    const next = tower.gaps.find((g) => g.lo >= climb.y);
    return { y: Math.min(tower.H - REACH, next ? next.lo : Infinity, climb.y + 1.6), x: climb.x, gap: null };
  };
  // Le saut lui-même. « force » : 1 quand il est juste assez fort.
  const jumpTo = (tower, climb, force = 1) => {
    const to = landing(tower, climb), rise = (to.y - climb.y) * force, careful = climb.easy ? 1 : leaping;
    climb.cool = 0.9;
    climb.charge = null;
    sound.hiss(0.25, { freq: 700, q: 1, gain: 0.2, to: 1900 });
    const missed = to.gap && ((careful === 2 || careful === 4) && Math.abs(rise - (to.y - climb.y)) > 0.45 || careful >= 3 && Math.abs(to.x - climb.x) > 0.55);
    climb.miss = Boolean(missed);
    climb.goal = { y: missed ? climb.y + Math.min(rise, 1.6) : to.gap ? to.y : Math.min(climb.y + rise, to.y), x: to.gap && !missed ? to.x : climb.x };
  };
  ctx.solids.push({ x: c.x, z: front + 0.45, hw: 5.2, hd: 0.45, tall: 20 });
  banner(ctx, c.x + 7.2, c.z - 0.6, 'Escalade', '#ff7a45', -Math.PI / 2, 3.6);
  ctx.points.escalade = { x: c.x, z: front - 4.2 };

  const leave = (walk) => {
    walk.stance = null;
    walk.camDist = 9.5;
  };
  const mount = (tower, guest) => {
      const { route, x, H } = tower;
      const walk = guest.walk;
      if (walk.stance || tower.who) return;
      tower.stars.forEach((s) => (s.visible = true));
      tower.wait = 1.4;
      walk.wear?.('walk');
      const climb = {
        kind: 'climb', y: 0, x, time: 0, down: 0, got: 0, shake: 0,
        drive(dt, input, w) {
          this.time += dt;
          this.shake = Math.max(0, this.shake - dt * 3);
          this.hug = Math.max(0, (this.hug ?? 0) - dt);
          this.cool = Math.max(0, (this.cool ?? 0) - dt);
          const mode = this.easy ? 1 : leaping, doses = mode === 2 || mode === 4;
          if (this.goal) {
            // En plein saut vers l'anneau jaune.
            const left = this.goal.y - this.y, step = Math.min(Math.max(0, left), 6.5 * dt);
            this.y += step;
            this.x += (this.goal.x - this.x) * Math.min(1, dt * 9);
            if (left - step < 0.02) {
              if (this.miss) {
                // Raté : la corde retient la chute deux mètres plus bas.
                this.y = Math.max(0, this.y - 2.4);
                this.shake = 1;
                sound.boing();
                ctx.open('toast', guest, doses ? 'Raté ! Relâchez A quand l’anneau blanc est dans l’anneau jaune.' : 'Raté ! Sautez quand la prise jaune est juste au-dessus de vous.');
              } else (this.x = this.goal.x), sound.click(1.2);
              this.goal = null;
              this.settle();
            }
          } else if (!this.down && this.cool <= 0) {
            if (doses && input.jump) this.charge = 0;
            else if (!doses && input.jump) jumpTo(tower, this);
            if (this.charge !== null) {
              this.charge += dt / 0.9;
              if (!input.held && this.charge > 0.05) jumpTo(tower, this, this.force());
            }
            // Le réglage « tout seuls » : il suffit de continuer à monter.
            if (mode === 0 && input.my > 0.5 && !this.goal && landing(tower, this).gap && landing(tower, this).gap.lo - this.y < 0.05) jumpTo(tower, this);
          }
          if (this.down) {
            this.down += dt;
            // En haut, on savoure un instant avant de redescendre en rappel.
            if (this.down > (this.top ? 1.6 : 0)) this.y = Math.max(0, this.y - 8 * dt);
          } else if (!this.goal) {
            const up = this.only ? 0 : Math.max(-1, Math.min(1, input.my)), side = Math.max(-1, Math.min(1, input.mx));
            const before = this.y;
            // Sous la neige on monte moins vite ; sous la pluie on glisse dès qu'on s'arrête.
            this.y = Math.max(0, this.y + up * (up > 0 ? (weather === 2 ? 1.9 : weather === 4 ? 2.05 : 2.4) : 3) * PACES[pace][1] * dt);
            // Une bande lisse arrête la montée ; en descendant, on la franchit d'un pas.
            const wall = tower.gaps.find((g) => before <= g.lo + 0.001 && this.y > g.lo);
            if (wall) {
              this.y = wall.lo;
              if (up > 0.3 && !this.told) (this.told = true), ctx.open('toast', guest, ['Bande lisse : continuez à monter, vous sautez tout seul.', 'Bande lisse, rien à quoi s’accrocher : appuyez sur A pour sauter jusqu’à la prise jaune.', 'Bande lisse : gardez A enfoncé, relâchez quand l’anneau blanc est dans l’anneau jaune.', 'Bande lisse : la prise jaune bouge, appuyez sur A quand elle est au-dessus de vous.', 'Bande lisse : gardez A enfoncé, relâchez quand l’anneau blanc est dans l’anneau jaune.'][mode]);
            }
            this.settle();
            if (weather === 1 && up <= 0.1 && this.y > 0.2) this.y = Math.max(0, this.y - 0.45 * dt);
            this.x = Math.max(x - 1.2, Math.min(x + 1.2, this.x - side * 2.6 * dt));
            if (Math.floor(before * 2) !== Math.floor(this.y * 2)) sound.click(0.45);
            if (this.y >= H - 1.7) {
              this.y = H - 1.7;
              this.down = 0.01;
              this.top = true;
              sound.voice('youpi');
              tower.ringing = 1;
              for (const [i, f] of [880, 1318, 880, 1318].entries()) setTimeout(() => sound.tone(f, 0.7, { type: 'sine', gain: 0.16, to: f * 0.985 }), i * 240);
              ctx.effects.confetti.burst(tmp.set(this.x, H + 0.8, front - 0.6), 130, 5, 0.6);
              ctx.open('wall', guest, { time: Math.round(this.time * 10) / 10, route: route.name, n: route.prize + this.got * 3, stars: this.got, hard: route === ROUTES[2] });
            }
          }
          w.pos.set(this.x + Math.sin(this.shake * 30) * 0.08 * this.shake, this.y, front - 0.45 + (this.hug > 0 ? 0.22 : 0));
          w.facing = 0;
          // La vue reste face au mur, un peu en retrait, pour voir venir les rochers.
          if (w.dragged <= 0) {
            const look = this.gaze > 0 ? 0.5 : Math.PI;
            w.camYaw += Math.atan2(Math.sin(look - w.camYaw), Math.cos(look - w.camYaw)) * Math.min(1, dt * 4);
            w.camPitch += (0.04 - w.camPitch) * Math.min(1, dt * 2);
          }
          // Admirer la vue : on se retourne vers le parc un moment.
          this.gaze = Math.max(0, (this.gaze ?? 0) - dt);
          w.camDist = this.gaze > 0 ? 3.4 : 9;
          if (this.down && this.y <= 0) leave(w);
        },
      };
      Object.assign(climb, {
        goal: null, charge: null, miss: false, cool: 0.5, easy: false, a: 'Sauter',
        // La force monte et redescend tant que l'on garde le bouton enfoncé : 1 au milieu de la course.
        force() { const u = this.charge % 2; return 0.35 + (u < 1 ? u : 2 - u) * 1.1; },
        // Jamais suspendu au milieu d'une bande lisse.
        settle() { const g = tower.gaps.find((q) => this.y > q.lo && this.y < q.hi - 0.02); if (g) this.y = g.lo; },
      });
      walk.stance = climb;
      tower.who = walk;
      sound.click(1);
      ctx.open('toast', guest, 'Haut : grimper. A : sauter jusqu’à l’anneau jaune. Gauche et droite : éviter les rochers. B : redescendre.');
  };
  for (const tower of towers) {
    const { route, x, H } = tower;
    spot(ctx, x, front - 2, `Grimper : ${route.name.toLowerCase()} (${H} m)`, 'Grimper', (guest) => mount(tower, guest), 1.2);
  }

  // ---------- Les défis du mur ----------
  const climbOf = (walk) => (walk.stance?.kind === 'climb' ? walk.stance : null);
  const towerOf = (walk) => towers.find((t) => t.who === walk) ?? towers.reduce((a, b) => (Math.abs(b.x - walk.pos.x) < Math.abs(a.x - walk.pos.x) ? b : a));
  const begin = (run) => {
    const walk = run.p.walk, tower = towerOf(walk);
    const now = climbOf(walk);
    if (now) Object.assign(now, { y: 0, down: 0, top: false, time: 0, goal: null, charge: null });
    else {
      tower.who = null;
      walk.stance = null;
      mount(tower, run.p.guest);
    }
    run.tower = tower;
    // Pendant un défi, une pression suffit toujours.
    climbOf(walk).easy = true;
  };
  const leap = (walk) => {
    const climb = climbOf(walk);
    if (!climb || climb.down || climb.goal || climb.cool > 0) return;
    jumpTo(towers.find((t) => t.who === walk), climb);
  };
  const rival = new Visitor(group(ctx.moving), { scale: 1.05, wear: { top: '#ff8a2a', pants: '#2b2748', cap: '#ffd23f' } });
  rival.group.visible = false;

  const defis = [
    {
      id: 'grimpeur', name: 'La course contre Sacha', kind: 'monde', verb: 'Sauter', low: true,
      rule: 'Atteignez la cloche avant Sacha, qui grimpe à côté. Montez avec le stick, et sautez pour gagner du terrain et passer les bandes lisses.',
      result: (run) => `Temps : ${seconds(run.score)}`,
      start(run) {
        begin(run);
        const i = towers.indexOf(run.tower), other = towers[i === 1 ? 0 : 1];
        // À deux, Sacha est le même pour les deux grimpeurs.
        run.rival = run.shared.rival ??= { x: other.x, y: 0, top: other.H - 1.7 };
        run.goal = run.tower.H - 1.7;
        run.wait = 2;
        run.clock = 0;
        rival.group.visible = true;
        rival.group.position.set(other.x, 0.3, front - 0.45);
        rival.group.rotation.y = 0;
      },
      action(run) { leap(run.p.walk); },
      update(run, dt) {
        const climb = climbOf(run.p.walk);
        if (!climb) return run.end(false, 'Vous avez quitté la paroi');
        if (run.wait > 0) {
          run.wait -= dt;
          run.status(run.wait > 0.7 ? 'Prêts…' : 'Partez !', `${Math.round(run.goal)} m`);
          return;
        }
        run.clock += dt;
        const r = run.rival, pause = Math.sin(run.clock * 1.3) < -0.75;
        if (run.drives) r.y += pause ? 0 : 2.1 * dt * (r.top / run.goal); // le même temps de montée, quelle que soit sa tour
        rival.group.position.y = Math.min(r.top, r.y);
        const swing = pause ? 0 : Math.sin(run.clock * 8) * 0.9;
        rival.arms.forEach((arm, i) => arm.rotation.set(-2.4 + (i ? swing : -swing) * 0.6, 0, 0));
        rival.legs.forEach((leg, i) => leg.rotation.set((i ? swing : -swing) * 0.5, 0, 0));
        run.status(`Vous ${Math.round(climb.y)} m · Sacha ${Math.round(Math.min(r.top, r.y))} m`, seconds(run.clock));
        if (climb.y >= run.goal - 0.05) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(true, 'Vous sonnez la cloche en premier !');
        } else if (r.y >= r.top) run.end(false, 'Sacha a sonné la cloche');
      },
      stop(run) { if (run.alone) rival.group.visible = false; },
    },
    {
      id: 'effritent', name: 'Les prises qui s’effritent', kind: 'monde', verb: 'Sauter', low: true,
      rule: 'Ne restez jamais au même endroit : la prise cède. Atteignez le sommet avec trois chutes au plus.',
      result: (run) => `Temps : ${seconds(run.score)}`,
      start(run) {
        begin(run);
        run.lives = 3;
        run.clock = 0;
        run.still = 0;
        run.mark = 0;
      },
      action(run) { leap(run.p.walk); },
      update(run, dt) {
        const climb = climbOf(run.p.walk);
        if (!climb) return run.end(false, 'Vous avez quitté la paroi');
        run.clock += dt;
        if (climb.y > 0.9 && Math.abs(climb.y - run.mark) < 0.5) run.still += dt;
        else (run.still = 0), (run.mark = climb.y);
        // La prise tremble avant de céder.
        if (run.still > 1) climb.shake = Math.max(climb.shake, 0.5);
        if (run.still > 1.7) {
          run.still = 0;
          climb.y = Math.max(0, climb.y - 2.4);
          climb.goal = null;
          climb.settle();
          run.mark = climb.y;
          run.lives--;
          run.flash();
          sound.voice('aie');
          for (let k = 0; k < 14; k++) air.emit(tmp.set(climb.x + Math.random() - 0.5, climb.y + 2.4, front - 0.6), new THREE.Vector3(Math.random() - 0.5, Math.random(), -0.5), '#8d8079', 1.2);
        }
        run.status(`${Math.round(climb.y)} / ${Math.round(run.tower.H - 1.7)} m`, seconds(run.clock));
        if (run.lives <= 0) run.end(false, 'La paroi a eu raison de vous');
        else if (climb.y >= run.tower.H - 1.75) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(true, 'Sommet atteint !');
        }
      },
    },
    {
      id: 'cristaux', name: 'Les cristaux de nuit', kind: 'monde', verb: 'Sauter',
      rule: 'La nuit tombe sur la paroi. Décrochez huit cristaux lumineux en une minute.',
      result: (run) => `Cristaux : ${run.score} / 8`,
      start(run) {
        run.shared.weather ??= weather;
        weather = 3;
        begin(run);
        run.left = 60;
        const top = run.tower.H - 1.6;
        for (let i = 0; i < 8; i++) {
          const gem = beacon(['#7ee7ff', '#ff8ac4', '#b28bff', '#8dff9a'][i % 4], (g) => bit(g, new THREE.OctahedronGeometry(0.2, 0), ['#7ee7ff', '#ff8ac4', '#b28bff', '#8dff9a'][i % 4], 0, 0, 0, 1.4).scale.y = 1.5, false);
          gem.position.set(run.tower.x + [-0.9, 0.8, -0.3, 1.05, -1.05, 0.3, -0.7, 0.9][i], 1.9 + ((i + 0.4) / 8) * (top - 1), front - 0.45);
          run.add(gem, { gem: true });
        }
      },
      action(run) { leap(run.p.walk); },
      update(run, dt) {
        const climb = climbOf(run.p.walk);
        if (!climb) return run.end(run.score >= 5, 'Vous avez quitté la paroi');
        run.left -= dt;
        for (const t of [...run.things]) {
          if (!t.gem) continue;
          t.mesh.rotation.y += dt * 2.4;
          if (Math.abs(t.mesh.position.x - climb.x) < 0.65 && Math.abs(t.mesh.position.y - (climb.y + 1.3)) < 0.85) {
            run.drop(t);
            run.score++;
            sound.note(8 + run.score, 0.16);
          }
        }
        run.status(`${run.score} / 8`, `${Math.ceil(run.left)} s`);
        if (run.score >= 8) run.end(true, 'Tous les cristaux sont à vous !');
        else if (run.left <= 0) run.end(run.score >= 5, 'Temps écoulé');
      },
      stop(run) { if (run.alone) weather = run.shared.weather; },
    },
    {
      id: 'bonds', name: 'Rien qu’en sautant', kind: 'monde', verb: 'Sauter', low: true,
      rule: 'Le stick ne fait plus monter : il faut tout gravir en sautant, sans se faire toucher par les rochers. Le moins de temps possible !',
      result: (run) => `Temps : ${seconds(run.score)}`,
      start(run) { begin(run); climbOf(run.p.walk).only = true; run.clock = 0; },
      action(run) { leap(run.p.walk); },
      update(run, dt) {
        const climb = climbOf(run.p.walk);
        if (!climb) return run.end(false, 'Vous avez quitté la paroi');
        climb.only = true;
        run.clock += dt;
        run.status(`${Math.round(climb.y)} / ${Math.round(run.tower.H - REACH)} m`, seconds(run.clock));
        if (climb.y >= run.tower.H - REACH - 0.05) (run.score = Math.round(run.clock * 10) / 10), run.end(true, 'Au sommet en sautant !');
        else if (run.clock > 90) run.end(false, 'Temps écoulé');
      },
      stop(run) { const climb = climbOf(run.p.walk); if (climb) climb.only = climb.easy = false; },
    },
  ];

  const settings = () => [
    { id: 'meteo', title: 'Météo', names: WEATHERS, at: weather, set: (i) => { weather = i; } },
    { id: 'sauts', title: 'Sauts', names: LEAPS, at: leaping, set: (i) => { leaping = i; } },
    { id: 'bandes', title: 'Bandes lisses à sauter', names: GAPS.map((g) => g[0]), at: smooths, set: (i) => { smooths = i; smoothen(); for (const t of towers) t.who?.stance?.settle?.(); } },
    { id: 'rochers', title: 'Rochers qui tombent', names: STONES.map((g) => g[0]), at: stones, set: (i) => { stones = i; } },
    { id: 'allure', title: 'Allure du grimpeur', names: PACES.map((g) => g[0]), at: pace, set: (i) => { pace = i; } },
    { id: 'corde', title: 'Corde et gants', names: ROPES.map((r) => r.name), at: rope, set: (i) => { rope = i; dressRopes(); } },
  ];
  const dressRopes = () => {
    for (const tower of towers) {
      const pairs = [[tower.rope, ROPES[rope].color], ...tower.gloves.map((g) => [g, ROPES[rope].glove])];
      for (const [mesh, color] of pairs) {
        mesh.userData.pair = paint(color);
        mesh.material = mesh.userData.pair[settingsOf.style];
      }
    }
  };
  smoothen();
  ctx.zones.push((p) => {
    const at = p.walk.pos, climb = climbOf(p.walk);
    if (!onFoot(p) || (p.walk.stance && !climb) || Math.abs(at.x - c.x) > 7 || at.z < front - 7 || at.z > front + 1) return null;
    const gestes = climb ? { up: { label: 'Admirer la vue', run: () => { if (climbOf(p.walk)) climbOf(p.walk).gaze = climbOf(p.walk).gaze > 0 ? 0 : 5; } }, down: { label: 'Se plaquer', run: () => { if (climbOf(p.walk)) (climbOf(p.walk).hug = 1.6), sound.click(0.6); } } } : {};
    return { place: { id: 'escalade', name: 'Le mur d’escalade', settings: settings(), defis, gestes }, ...(climb && !climb.down ? { b: { label: 'Redescendre', run: () => { const now = climbOf(p.walk); if (now && !now.down) (now.down = 0.01), (now.goal = now.charge = null); } } } : {}) };
  });
  ctx.dark.push((guest) => (weather === 3 && guest && !guest.riding && Math.abs(guest.walk.pos.x - c.x) < 14 && guest.walk.pos.z > front - 14 && guest.walk.pos.z < front + 2 ? 0.75 : 0));
  // La frontale, pour voir les prises la nuit.
  const headlamp = new THREE.PointLight('#fff1c8', 0, 9, 1.3);
  ctx.root.add(headlamp);

  const air = new Particles(ctx.moving, { capacity: 500, size: 0.13, gravity: 1.6, drag: 0.5, floor: 0 });
  ctx.updaters.push((dt, time) => {
    air.update(dt);
    // Pluie ou neige devant la paroi, tant qu'il y a du monde.
    if ((weather === 1 || weather === 2) && ctx.walkers().some(({ walk }) => Math.abs(walk.pos.x - c.x) < 25 && Math.abs(walk.pos.z - front) < 25)) {
      for (let k = 0; k < (weather === 1 ? 6 : 2); k++) {
        tmp.set(c.x - 8 + Math.random() * 16, 14 + Math.random() * 8, front - 6 + Math.random() * 6);
        air.emit(tmp, new THREE.Vector3(0, weather === 1 ? -12 : -1.4, 0), weather === 1 ? '#9fd4ff' : '#ffffff', weather === 1 ? 1.4 : 8);
      }
    }
    // Le grand vent emporte des feuilles devant la paroi et balance la corde.
    if (weather === 4 && ctx.walkers().some(({ walk }) => Math.abs(walk.pos.x - c.x) < 25 && Math.abs(walk.pos.z - front) < 25) && Math.random() < dt * 40) {
      tmp.set(c.x - 11, 1 + Math.random() * 14, front - 5 + Math.random() * 4);
      air.emit(tmp, new THREE.Vector3(7 + Math.random() * 6, Math.random() * 1.6, (Math.random() - 0.5) * 1.5), ['#57b450', '#e8b53a', '#c8621f'][Math.floor(Math.random() * 3)], 2.6);
    }
    headlamp.intensity = 0;
    for (const tower of towers) {
      const climb = tower.who?.stance?.kind === 'climb' ? tower.who.stance : null;
      if (!climb) tower.who = null;
      const { route, x, H, rocks, stars } = tower;
      // La corde va de la poulie au grimpeur, ou pend jusqu'au tapis.
      ropeTop.set(x - 0.7, H, front - 0.3);
      if (climb) ropeEnd.set(climb.x - 0.12, climb.y + 1.15, front - 0.42);
      else ropeEnd.set(x - 0.9, 0.3, front - 1);
      if (weather === 4) ropeEnd.x += Math.sin(time * 2.3 + x) * (climb ? 0.25 : 1.1);
      ropeDir.subVectors(ropeEnd, ropeTop);
      tower.rope.scale.y = ropeDir.length();
      tower.rope.position.copy(ropeTop).addScaledVector(ropeDir, 0.5);
      tower.rope.quaternion.setFromUnitVectors(upAxis, ropeDir.normalize());
      tower.gloves.forEach((g, i) => {
        g.visible = Boolean(climb);
        if (climb) g.position.set(climb.x + (i ? 0.34 : -0.34), climb.y + 1.62 + Math.sin(climb.y * 4 + i * Math.PI) * 0.18, front - 0.24);
      });
      if (climb && weather === 3) {
        headlamp.intensity = 9;
        headlamp.position.set(climb.x, climb.y + 2.2, front - 1.4);
      }
      // Les prises jaunes qui bougent, et les anneaux qui montrent où mène le saut.
      const sways = leaping >= 3 && !climb?.easy;
      for (const [k, g] of tower.gaps.entries()) {
        g.x = sways ? x + Math.sin(time * 1.1 + k * 2) * 1.05 : g.home;
        g.hold.position.x = g.x;
      }
      const shows = climb && !climb.down && !climb.goal;
      tower.aim.visible = Boolean(shows);
      tower.power.visible = Boolean(shows && climb.charge !== null);
      if (shows) {
        const to = landing(tower, climb), beat = 1 + Math.sin(time * 7) * 0.12;
        tower.aim.position.set(to.x, to.y + REACH, front - 0.62);
        tower.aim.scale.setScalar(to.gap ? beat * 1.25 : 0.7);
        if (climb.charge !== null) tower.power.position.set(climb.x, climb.y + REACH + (to.y - climb.y) * climb.force(), front - 0.66);
      }
      tower.ringing = Math.max(0, tower.ringing - dt * 0.45);
      tower.bell.rotation.z = Math.sin(time * 11) * 0.7 * tower.ringing;
      for (const s of stars) {
        s.rotation.y = time * 2;
        if (climb && s.visible && Math.abs(s.position.x - climb.x) < 0.7 && Math.abs(s.position.y - (climb.y + 1.2)) < 0.8) {
          s.visible = false;
          climb.got++;
          sound.star();
        }
      }
      if (climb && !climb.down) {
        tower.wait -= dt;
        const free = tower.wait <= 0 && stones > 0 && rocks.find((k) => k.t < 0);
        if (free) {
          tower.wait = route.every * STONES[stones][1] * (0.75 + Math.random() * 0.5);
          free.t = 0;
          // Le plus souvent, le rocher vise le grimpeur : il faut bouger.
          free.x = Math.random() < 0.65 ? climb.x + (Math.random() - 0.5) * 0.4 : x - 1.2 + Math.random() * 2.4;
          free.y = H + 0.3;
          sound.note(2, 0.14);
        }
      }
      for (const k of rocks) {
        if (k.t < 0) continue;
        k.t += dt;
        const falling = k.t > 0.8;
        k.warn.visible = !falling && Math.floor(k.t * 8) % 2 === 0;
        k.warn.position.x = k.x;
        k.m.visible = falling;
        if (!falling) continue;
        k.y -= route.fall * dt;
        k.m.position.set(k.x, k.y, front - 0.45);
        k.m.rotation.set(k.t * 5, k.t * 3, 0);
        if (climb && !climb.down && !(climb.hug > 0) && Math.abs(k.x - climb.x) < 0.55 && Math.abs(k.y - (climb.y + 1.3)) < 0.6) {
          climb.y = Math.max(0, climb.y - 2.2);
          climb.goal = climb.charge = null;
          climb.settle();
          climb.shake = 1;
          sound.voice('aie');
          k.t = -1;
          k.m.visible = false;
        } else if (k.y < 0.3) {
          k.t = -1;
          k.m.visible = false;
        }
      }
    }
  });
}
