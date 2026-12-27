// Le Taj Mahal : porte de grès, jardins et bassin miroir, tour du mausolée, salle des cénotaphes et crypte.
import { Builder, FLAG } from '../track.js';
import { leafy, plantTrees } from './props.js';
import * as K from './m-commun.js';
import { dress } from './dress.js';

const { THREE, V } = K;

function track() {
  const b = new Builder(0, 3.2, 218, 180).straight(18, 0, FLAG.STATION);
  b.spline([
    [0, 3.2, 186, { m: 'gate', v: 7 }], [0, 3.4, 176],
    [9, 3.2, 160, { m: 'garden', v: 9 }], [9, 3.2, 138], [9, 3.2, 116], [9, 3.4, 96],
    [12, 5, 84, { v: 11 }], [22, 9, 77],
    // Le tour du mausolée, en montant.
    ...K.ring(0, 0, 82, 82, 30, 330, 12, 42),
    [0, 50, 56, { m: 'dome', v: 12 }],
    ...K.ring(0, 0, 32, 32, 40, 450, 57, 64, 14),
    // Le plongeon vers la rivière.
    [36, 61, -18, { m: 'drop', v: 0 }], [40, 55, -44], [46, 38, -72], [46, 16, -94], [39, 4.5, -110, { m: 'river', v: 10 }],
    [20, 3.5, -124], [-20, 3.5, -128], [-52, 4, -118], [-72, 6, -94],
    [-80, 8, -58, { m: 'mosque' }], [-79, 10, -18], [-74, 11, 22], [-62, 11, 52],
    [-36, 10.5, 67, { m: 'iwan', v: 8 }], [-14, 10.5, 64], [-3, 10.5, 54], [0, 10.5, 42], [0, 10.5, 30],
    // La salle des cénotaphes.
    [0, 10.5, 22, { m: 'chamber', v: 5.5 }], [-8, 10.5, 14.5], [-13.8, 10.5, 4], [-12, 10.5, -8], [-4, 10.5, -13.8], [6, 10.5, -13], [13, 10.5, -6], [14, 10.5, 2],
    // L'escalier qui descend à la crypte.
    [11.5, 10, 9], [5, 7.4, 13], [-4, 4.6, 13], [-10, 2.9, 8, { m: 'crypt', v: 5 }],
    [-11.6, 2.6, -1], [-7.5, 2.6, -9], [1, 2.6, -11], [10, 2.6, -8.5], [18, 2.6, -5], [28, 2.6, -4], [42, 2.6, -4],
    [56, 2.8, -3, { m: 'return', v: 9 }], [68, 3, 8], [69, 3, 30], [64, 3, 56], [52, 3.2, 74], [44, 3.2, 90], [44, 3.2, 108],
  ], { v: 9 });
  return b.arrive();
}

// Panneau de fleurs en pierres incrustées (pietra dura).
function inlay() {
  return K.canvasTexture(512, 512, (g, W, H) => {
    g.fillStyle = '#f4efe4';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#6a8a58';
    g.lineWidth = 5;
    const flower = (x, y, s, petals) => {
      g.save();
      g.translate(x, y);
      for (let i = 0; i < 6; i++) {
        g.rotate(Math.PI / 3);
        g.fillStyle = petals;
        g.beginPath();
        g.ellipse(0, -s * 0.62, s * 0.26, s * 0.52, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#e8b03a';
      g.beginPath();
      g.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    for (const [x, y] of [[128, 128], [384, 384], [128, 384], [384, 128]]) {
      g.beginPath();
      g.moveTo(x, y + 116);
      g.bezierCurveTo(x - 60, y + 70, x + 60, y + 30, x, y);
      g.stroke();
      for (const k of [-1, 1]) {
        g.beginPath();
        g.ellipse(x + k * 30, y + 66, 26, 9, -k * 0.7, 0, Math.PI * 2);
        g.fillStyle = '#5a8a62';
        g.fill();
        flower(x + k * 52, y + 20, 18, '#3a6ab0');
      }
      flower(x, y - 14, 40, (x + y) % 512 ? '#c0453a' : '#d8704a');
    }
  }, [1, 1]);
}

// Frise d'entrelacs sombres sur marbre blanc.
function frieze() {
  return K.canvasTexture(256, 256, (g, W, H) => {
    g.fillStyle = '#efe9dc';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#3a3438';
    g.lineWidth = 9;
    for (let k = 0; k < 2; k++) {
      const x = 64 + k * 128;
      for (const y of [64, 192]) {
        g.beginPath();
        for (let i = 0; i <= 16; i++) {
          const a = (i / 16) * Math.PI * 2, r = i % 2 ? 24 : 58;
          g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        g.stroke();
      }
    }
    g.lineWidth = 14;
    g.strokeRect(0, 0, W, H);
  }, [1, 1]);
}

// Claustra de marbre : un treillis d'étoiles, ajouré.
function lattice() {
  return K.canvasTexture(256, 256, (g, W, H) => {
    g.fillStyle = '#efe8da';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const cx = x * 64 + (y % 2) * 32, cy = y * 64;
        g.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2, r = i % 2 ? 13 : 27;
          g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        g.fill();
      }
    }
  }, [1, 1]);
}

export default {
  id: 'taj',
  name: 'Le Taj Mahal',
  about: 'Le reflet dans le long bassin, le tour de la coupole, puis la salle des cénotaphes et la crypte.',
  merveille: 'Inde, Agra',
  track,
  theme: {
    seed: 111, rail: '#e8c060', spine: '#8a3a2c', realRail: '#d8a848', realSpine: '#6a2a20', accent: '#8a2a2a',
    trail: 'plumes', beads: ['#ffe0a0', '#ffb8c8'],
    cars: ['#1f8a8a', '#f4c430', '#1f8a8a', '#c0457a', '#1f8a8a'], real: { paint: '#0f6a72', accent: '#e8c060' },
  },
  look: {
    top: '#6f93d6', hor: '#ffc7a4', bot: '#c99c92', sun: '#ffd6a8', dir: [-0.75, 0.3, 0.45], sunI: 2.6,
    hs: '#dfe4ff', hg: '#a8785a', hi: 1.15, fog: '#eec2b2', near: 220, far: 900, env: 0.7, exposure: 0.92, bloom: 0.32, clouds: 0.4, glow: 0.2,
  },
  zones: [
    { mark: 'gate', name: 'La porte de grès rouge' }, { mark: 'garden', name: 'Les jardins et le bassin' }, { mark: 'dome', name: 'Au ras de la coupole' },
    { mark: 'river', name: 'La rivière Yamuna' }, { mark: 'iwan', name: 'Le grand porche' }, { mark: 'chamber', name: 'La salle des cénotaphes' },
    { mark: 'crypt', name: 'La crypte des tombeaux' }, { mark: 'return', name: 'Le retour aux jardins' },
  ],
  ambience: { birds: true },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    w.ground = () => 0;

    const marble = K.skin(K.stone({ base: '#f7f2e9', joint: '#d5ccbf', rows: 12, cols: 6, seed: 3, vary: 0.07, gap: 2 }), { rough: 0.45 });
    const smooth = K.skin(K.veined('#f8f4ec', '#b9b0ac', 5), { rough: 0.35 });
    const red = K.skin(K.stone({ base: '#b9573c', joint: '#7e3526', rows: 14, cols: 6, seed: 4 }));
    const deco = K.skin(frieze(), { rough: 0.5 });
    const flowers = K.skin(inlay(), { rough: 0.5 });
    const gold = K.plain('#e8b848', { rough: 0.25, metal: 0.9, glow: [0.15, 0.6] });
    const dark = K.plain('#3a2a30', { rough: 0.9 });

    // ---------- Le sol, percé pour le bassin et la rivière ----------
    const flat = (points, holes, y, pair, unit) => {
      const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
      for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
      const g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0);
      return K.put(w, K.metric(g, unit), pair, { cast: false });
    };
    const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const pools = [rect(-7, 62, 7, 106), rect(-7, 120, 7, 165)];
    const river = rect(-650, -210, 650, -60);
    const earth = K.skin(K.veined('#c8a67c', '#9a7a58', 8, 90), { rough: 1 });
    const lawn = K.skin(K.veined('#5f8a3e', '#3f6a2a', 9, 110), { rough: 1 });
    flat(rect(-700, -700, 700, 700), [river, ...pools], 0, earth, 18);
    flat(rect(-62, 52, 62, 178), pools, 0.04, lawn, 14);
    for (const z of [[113]]) flat(rect(-62, z[0] - 2.5, -8, z[0] + 2.5), [], 0.08, K.plain('#4a8aa8', { rough: 0.1, metal: 0.4 }), 6);
    flat(rect(8, 110.5, 62, 115.5), [], 0.08, K.plain('#4a8aa8', { rough: 0.1, metal: 0.4 }), 6);
    // Allées de pierre claire et bordures du bassin.
    const paving = K.skin(K.stone({ base: '#e6d8c0', joint: '#b8a488', rows: 8, cols: 8, seed: 12 }));
    for (const x of [-18, 18]) flat(rect(x - 3, 52, x + 3, 178), [], 0.09, paving, 5);
    for (const z of [58, 172]) flat(rect(-62, z - 4, 62, z + 4), [], 0.1, paving, 5);
    for (const [z0, z1] of [[62, 106], [120, 165]]) {
      for (const x of [-7.3, 7.3]) K.put(w, K.block(0.6, 0.4, z1 - z0 + 1.2, 2), smooth).position.set(x, 0.2, (z0 + z1) / 2);
      for (const z of [z0 - 0.3, z1 + 0.3]) K.put(w, K.block(15.2, 0.4, 0.6, 2), smooth).position.set(0, 0.2, z);
      K.water(w, new THREE.PlaneGeometry(14, z1 - z0).rotateX(-Math.PI / 2).translate(0, -0.03, (z0 + z1) / 2), '#3f7f90', 0.62);
      // Une file de petits jets d'eau au milieu.
      const jets = [];
      for (let z = z0 + 3; z < z1; z += 5.5) jets.push({ x: 0, y: 0.45, z, w: 0.5, h: 1.3 });
      w.billboards(jets, { color: '#f0fbff', shade: '#cfe8f4', opacity: 0.75 });
    }
    // Le bassin aux lotus, à la croisée des allées.
    K.put(w, K.block(15.6, 1.1, 14, 3), smooth).position.set(0, 0.55, 113);
    K.water(w, new THREE.PlaneGeometry(9, 8).rotateX(-Math.PI / 2).translate(0, 1.12, 113), '#3f7f90', 0.9);
    w.scatter(new THREE.SphereGeometry(0.45, 10, 6).scale(1, 0.45, 1), K.plain('#f0a0c0', { glow: [0.1, 0.5] }), Array.from({ length: 9 }, () => ({ x: rr(-3.5, 3.5), y: 1.2, z: 113 + rr(-3, 3) })), { cast: false });

    // Cyprès en files, massifs de fleurs.
    const cypress = [], blooms = [];
    for (let z = 66; z <= 165; z += 7.5) {
      if (Math.abs(z - 113) < 10) continue;
      for (const x of [-13.5, 13.5]) cypress.push({ x, y: 0, z, s: rr(0.85, 1.1) });
    }
    for (let i = 0; i < 900; i++) {
      const x = (w.random() < 0.5 ? -1 : 1) * rr(26, 58), z = rr(64, 168);
      if (Math.abs(z - 113) < 5 || Math.abs(x - 22) < 5 || Math.abs(x - 69) < 6) continue;
      blooms.push({ x, y: 0.25, z, s: rr(0.5, 1.2), c: w.pick(['#e8506a', '#ffb52e', '#f4f0e8', '#c05ad0', '#ff7a45']) });
    }
    w.scatter(new THREE.ConeGeometry(1.1, 6.5, 10).translate(0, 3.6, 0), K.plain('#2f5a34', { rough: 1 }), cypress);
    w.scatter(new THREE.IcosahedronGeometry(0.34, 0), K.plain('#ffffff', { rough: 0.9 }), blooms, { cast: false });

    // ---------- Le mausolée et sa terrasse ----------
    const shell = []; // ce que le bassin et la rivière refléteront
    const add = (geo, pair, x, y, z, ry = 0) => {
      const m = K.put(w, geo, pair);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      shell.push(m);
      return m;
    };
    // La terrasse : quatre faces, percées à l'est au sortir de la crypte.
    const niches = (n, step) => Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * step, y: 1.2, w: 3.2, h: 4.4, kind: 'point' }));
    for (const [x, z, ry] of [[0, 49, 0], [0, -49, Math.PI], [-49, 0, -Math.PI / 2]]) add(K.wall(100, 7, 2, niches(15, 6.2)), marble, x, 0, z, ry);
    // Face est : la porte est en z = -4, soit x = 4 sur le mur tourné d'un quart.
    add(K.wall(100, 7, 2, [{ x: 4, w: 8, h: 6.4, kind: 'point' }, ...niches(15, 6.2).filter((o) => Math.abs(o.x - 4) > 6.5)]), marble, 49, 0, 0, Math.PI / 2);
    // Dessus de la terrasse : un anneau autour du mausolée.
    flat(rect(-50, -50, 50, 50), [rect(-27, -27, 27, 27)], 7.02, marble, 6).userData.solid = true;

    // Les corps du mausolée : un carré aux angles coupés.
    const H = 29, C = 8;
    const faces = [[0, H - 1, 0], [H - 1, 0, Math.PI / 2], [0, -(H - 1), Math.PI], [-(H - 1), 0, -Math.PI / 2]];
    const sideNiches = [];
    for (const x of [-16.2, 16.2]) for (const y of [2, 15.5]) sideNiches.push({ x, y, w: 6, h: 11, kind: 'point' });
    faces.forEach(([x, z, ry], k) => {
      const door = k === 0 ? [{ x: 0, w: 9, h: 11.5, kind: 'point' }] : [];
      add(K.wall(42, 30, 2, door), marble, x, 7, z, ry);
      const out = V(Math.sin(ry), 0, Math.cos(ry)), side = V(Math.cos(ry), 0, -Math.sin(ry));
      const spot = (dx, dy, dz) => [x + out.x * dz + side.x * dx, 7 + dy, z + out.z * dz + side.z * dx];
      // Le grand porche saillant et sa voûte en retrait.
      add(K.wall(24, 34, 2.6, [{ x: 0, w: 18, h: 28, kind: 'point' }]), marble, ...spot(0, 0, 2.2), ry);
      add(K.archFrame(18, 28, 'point', 1.3, 0.5, 4), deco, ...spot(0, 0, 3.6), ry);
      add(K.block(24, 1.4, 0.5, 4), deco, ...spot(0, 33, 3.6), ry);
      for (const s of [-1, 1]) add(K.block(1.4, 34, 0.5, 4), deco, ...spot(s * 11.3, 17, 3.6), ry);
      // Au fond : la porte ajourée et les fleurs incrustées.
      if (k !== 0) add(K.archFrame(9, 11.5, 'point', 1, 0.4, 4), deco, ...spot(0, 0, 1.15), ry);
      else add(K.archFrame(9, 11.5, 'point', 1.2, 0.6, 4), deco, ...spot(0, 0, 1.2), ry);
      for (const s of [-1, 1]) {
        add(K.block(3.6, 9, 0.3, 3.6), flowers, ...spot(s * 8, 6, 1.12), ry);
        add(K.block(3.6, 9, 0.3, 3.6), flowers, ...spot(s * 8, 17, 1.12), ry);
      }
      for (const n of sideNiches) {
        add(K.archFrame(n.w, n.h, 'point', 0.55, 0.5, 4), smooth, ...spot(n.x, n.y, 1.2), ry);
        const shade = new THREE.ShapeGeometry(new THREE.Shape(K.archPoints(0, 0, n.w, n.h, 'point').map(([px, py]) => new THREE.Vector2(px, py))));
        add(shade, K.plain('#c9bfb6', { rough: 0.8 }), ...spot(n.x, n.y, 1.04), ry);
      }
      // Petites flèches aux coins du porche.
      for (const s of [-1, 1]) {
        add(new THREE.CylinderGeometry(0.3, 0.34, 7, 8), smooth, ...spot(s * 12.4, 34, 2.2));
        add(K.lathe([[0.3, 0], [0.75, 0.7], [0.45, 1.5], [0.1, 2.4]], 10), gold, ...spot(s * 12.4, 37.4, 2.2));
      }
    });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const ry = Math.atan2(sx, sz);
        const m = (H - C / 2) - 0.7;
        add(K.wall(11.6, 30, 1.6, [{ x: 0, y: 2, w: 6, h: 11, kind: 'point' }, { x: 0, y: 15.5, w: 6, h: 11, kind: 'point' }]), marble, sx * m, 7, sz * m, ry);
        add(K.block(9, 26, 0.5, 4), K.plain('#c9bfb6'), sx * (m - 1), 21, sz * (m - 1), ry);
      }
    }
    // La toiture, le tambour et la coupole en bulbe.
    flat([[-H, -(H - C)], [-(H - C), -H], [H - C, -H], [H, -(H - C)], [H, H - C], [H - C, H], [-(H - C), H], [-H, H - C]], [], 37.05, marble, 6);
    add(new THREE.CylinderGeometry(14, 14.4, 9, 40, 1, true), K.skin(K.stone({ base: '#f4efe6', joint: '#cbc2b4', rows: 3, cols: 16, seed: 9, vary: 0.05 }), { side: THREE.DoubleSide }), 0, 41.5, 0);
    add(new THREE.TorusGeometry(14.3, 0.45, 8, 48).rotateX(Math.PI / 2), deco, 0, 46, 0);
    add(K.lathe([[13.8, 0], [16.6, 3], [17.8, 7], [17, 12], [14, 17], [9.5, 21], [5, 24.5], [2, 27], [0.6, 28.6]], 56), smooth, 0, 45.8, 0);
    add(K.lathe([[2.6, 0], [1.2, 0.9], [0.5, 1.6], [1.1, 2.4], [0.4, 3.2], [0.8, 4], [0.2, 4.8], [0.15, 7]], 14), gold, 0, 74, 0);
    // Quatre kiosques à coupole sur le toit.
    const kiosk = (x, y, z, r, h) => {
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        add(new THREE.CylinderGeometry(r * 0.09, r * 0.1, h, 8), smooth, x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r);
      }
      add(new THREE.CylinderGeometry(r * 1.3, r * 1.22, r * 0.2, 8), marble, x, y + h + r * 0.1, z);
      add(K.lathe([[r * 0.86, 0], [r * 1.08, r * 0.35], [r * 0.95, r * 0.75], [r * 0.5, r * 1.15], [r * 0.08, r * 1.45]], 24), smooth, x, y + h + r * 0.2, z);
      add(new THREE.ConeGeometry(r * 0.07, r * 0.7, 6), gold, x, y + h + r * 1.95, z);
    };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kiosk(sx * 19, 37, sz * 19, 5.2, 6);

    // Les quatre minarets, très légèrement penchés vers l'extérieur.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x = sx * 45.5, z = sz * 45.5;
        const tower = K.weld([
          K.lathe([[3.4, 0], [3.1, 14], [3.5, 14.3], [3.5, 15.2], [2.8, 15.5], [2.6, 28], [3, 28.3], [3, 29.2], [2.3, 29.5], [2.2, 41], [3, 41.4], [3, 42.4]], 22),
        ]);
        const t = K.metric(tower, 4);
        const m = add(t, marble, x, 7, z);
        m.rotation.z = -sx * 0.012;
        m.rotation.x = sz * 0.012;
        for (const y of [22.2, 36.2, 49.4]) add(new THREE.TorusGeometry(y > 45 ? 3 : y > 30 ? 3 : 3.5, 0.25, 6, 28).rotateX(Math.PI / 2), deco, x + sx * (y - 7) * 0.012, y, z + sz * (y - 7) * 0.012);
        kiosk(x + sx * 0.5, 49.4, z + sz * 0.5, 2.5, 3.6);
        w.mass(x, z, 7, 58);
      }
    }
    w.mass(0, 0, 40, 82);

    // ---------- Mosquée et maison des hôtes, en grès rouge ----------
    for (const side of [-1, 1]) {
      const x = side * 108, face = -side;
      add(K.wall(56, 17, 3, [{ x: -18, w: 10, h: 12, kind: 'point' }, { x: 0, w: 14, h: 15, kind: 'point' }, { x: 18, w: 10, h: 12, kind: 'point' }]), red, x + face * 9, 0, 0, (face * Math.PI) / 2);
      add(K.wall(20, 22, 3.4, [{ x: 0, w: 14, h: 18, kind: 'point' }]), red, x + face * 10.5, 0, 0, (face * Math.PI) / 2);
      add(K.archFrame(14, 18, 'point', 1, 0.5, 4), deco, x + face * 12.4, 0, 0, (face * Math.PI) / 2);
      add(K.block(18, 17, 56, 5), red, x - face, 8.5, 0);
      for (const [z, r] of [[0, 7], [-18, 5], [18, 5]]) {
        add(new THREE.CylinderGeometry(r, r, 3, 24), red, x, 18.5, z);
        add(K.lathe([[r, 0], [r * 1.15, r * 0.4], [r, r * 0.95], [r * 0.45, r * 1.4], [0.2, r * 1.75]], 28), smooth, x, 20, z);
        add(new THREE.ConeGeometry(0.2, 2.4, 6), gold, x, 20 + r * 1.75 + 1, z);
      }
      for (const z of [-28, 28]) kiosk(x, 17, z, 2.6, 3.4);
      w.mass(x, 0, 30, 34);
    }

    // ---------- La porte monumentale ----------
    const archway = [{ x: 0, w: 15, h: 19, kind: 'point' }, { x: -13, w: 4.6, h: 8, kind: 'point' }, { x: 13, w: 4.6, h: 8, kind: 'point' }];
    for (const z of [184.5, 196]) {
      add(K.wall(36, 27, 2, archway), red, 0, 0, z);
      add(K.archFrame(15, 19, 'point', 1.4, 0.5, 4), deco, 0, 0, z + (z > 190 ? 1.2 : -1.2));
      for (let i = 0; i < 11; i++) kiosk((i - 5) * 2.9, 27, z, 1.05, 1.5);
    }
    for (const x of [-18.6, 18.6]) {
      add(new THREE.CylinderGeometry(2.4, 2.8, 30, 8), red, x, 15, 190);
      kiosk(x, 30, 190, 2.8, 3.6);
    }
    add(K.block(36, 1.2, 13.5, 4), red, 0, 26.4, 190);
    for (const x of [-64, 64]) add(K.wall(92, 8, 2), red, x, 0, 190);
    w.mass(0, 190, 24, 40);

    // ---------- La salle des cénotaphes ----------
    const inMarble = K.lit(K.stone({ base: '#f6efe2', joint: '#cdbfa8', rows: 10, cols: 5, seed: 17, vary: 0.08, gap: 2 }));
    const inFlowers = K.lit(inlay());
    const inDeco = K.lit(frieze());
    const lights = [{ p: [0, 19, 0], c: '#ffd9a0', k: 1.5, r: 11 }, { p: [0, 33, 0], c: '#bcd4ff', k: 0.5, r: 8 }];
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      lights.push({ p: [Math.sin(a) * 17.5, 14, Math.cos(a) * 17.5], c: '#ffbe70', k: 0.55, r: 5 });
    }
    const A = 20, W = 2 * A * Math.tan(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      // Huit pans : la porte au sud (i = 0), des claustras ajourées aux trois autres points cardinaux.
      const holes = i === 0 ? [{ x: 0, w: 9, h: 11, kind: 'point' }] : i % 2 ? [{ x: 0, y: 2, w: 8, h: 11, kind: 'point' }, { x: 0, y: 15, w: 6, h: 6, kind: 'point' }] : [{ x: 0, y: 1, w: 10, h: 13, kind: 'point' }];
      const g = K.wall(W + 0.4, 23, 0.6, holes, 5).rotateY(a).translate(Math.sin(a) * A, 7, Math.cos(a) * A);
      K.inner(w, g, inMarble, lights, '#4a3c34');
      // La lumière du jour derrière les treillis.
      for (const o of holes.filter((h) => h.y)) {
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), new THREE.MeshBasicMaterial({ color: '#ffe2bc', fog: false }));
        glow.position.set(Math.sin(a) * (A + 0.45), 7 + o.y + o.h / 2, Math.cos(a) * (A + 0.45));
        glow.rotation.y = a + Math.PI;
        w.scene.add(glow);
        const screen = K.plain('#f4ecdc', { side: THREE.DoubleSide, map: lattice() });
        for (const m of [screen.toon, screen.real]) m.alphaTest = 0.5;
        const panel = new THREE.PlaneGeometry(o.w, o.h);
        const uv = panel.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * o.w / 3, uv.getY(k) * o.h / 3);
        const p = K.put(w, panel, screen, { cast: false });
        p.position.set(Math.sin(a) * (A - 0.1), 7 + o.y + o.h / 2, Math.cos(a) * (A - 0.1));
        p.rotation.y = a + Math.PI;
      }
      // Frise et panneaux de fleurs.
      K.inner(w, K.block(W - 0.2, 1.4, 0.3, 2.8).rotateY(a).translate(Math.sin(a) * (A - 0.45), 29.4, Math.cos(a) * (A - 0.45)), inDeco, lights, '#4a3c34', 2);
      for (const s of [-1, 1]) {
        const g2 = K.block(3, 6.5, 0.25, 3).translate(s * 6.3, 11, -A + 0.45).rotateY(a + Math.PI);
        K.inner(w, g2, inFlowers, lights, '#4a3c34');
      }
    }
    // La coupole intérieure.
    const vaultGeo = K.metric(K.lathe([[A / Math.cos(Math.PI / 8), 0], [A * 0.98, 3], [A * 0.82, 7], [A * 0.55, 9.6], [A * 0.24, 11], [0.3, 11.6]], 48).translate(0, 30, 0), 6);
    K.inner(w, vaultGeo, inMarble, [...lights, { p: [0, 32, 0], c: '#ffd9a0', k: 0.9, r: 9 }], '#453832', 2);
    for (const [y, r] of [[33.2, 16], [37, 10.6], [40, 4.6]]) K.put(w, new THREE.TorusGeometry(r, 0.22, 6, 64).rotateX(Math.PI / 2), gold, { cast: false }).position.y = y;
    // Le sol, avec la trémie de l'escalier.
    const floorShape = new THREE.Shape(Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) / 8) * Math.PI * 2, r = A / Math.cos(Math.PI / 8);
      return new THREE.Vector2(Math.sin(a) * r, -Math.cos(a) * r);
    }));
    floorShape.holes.push(new THREE.Path([[-9, 8], [12.2, 8], [12.2, 15.2], [-9, 15.2]].map(([x, z]) => new THREE.Vector2(x, -z))));
    const floorGeo = () => new THREE.ShapeGeometry(floorShape).rotateX(-Math.PI / 2);
    K.inner(w, K.metric(floorGeo().translate(0, 7.6, 0), 4), K.lit(K.stone({ base: '#efe6d6', joint: '#c4b29a', rows: 6, cols: 6, seed: 22, gap: 4 })), lights, '#3f342c', 1.6);
    // Le couloir d'entrée, dans l'épaisseur du mur sud.
    K.inner(w, K.wall(8, 12.2, 0.5).rotateY(Math.PI / 2).translate(-4.75, 7, 24.6), inMarble, lights, '#4a3c34');
    K.inner(w, K.wall(8, 12.2, 0.5).rotateY(Math.PI / 2).translate(4.75, 7, 24.6), inMarble, lights, '#4a3c34');
    K.inner(w, K.block(10, 0.5, 8, 4).translate(0, 19, 24.6), inMarble, lights, '#4a3c34');
    // La balustrade de la trémie.
    for (const [x, z, sx, sz] of [[1.6, 7.8, 21.6, 0.25], [12.4, 11.6, 0.25, 7.6]]) K.inner(w, K.block(sx, 0.9, sz, 2).translate(x, 8.05, z), inDeco, lights, '#4a3c34', 2);
    // La claustra octogonale et les deux cénotaphes : elle au centre, lui à son côté.
    const screen = K.plain('#f6efdf', { side: THREE.DoubleSide, map: lattice(), glow: [0.22, 0.22] });
    for (const m of [screen.toon, screen.real]) m.alphaTest = 0.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, r = 7;
      const len = 2 * r * Math.tan(Math.PI / 8);
      const panel = new THREE.PlaneGeometry(len, 1.7);
      const uv = panel.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * len / 1.6, uv.getY(k) * 1.7 / 1.6);
      const p = K.put(w, panel, screen, { cast: false });
      p.position.set(Math.sin(a) * r, 8.45, Math.cos(a) * r);
      p.rotation.y = a;
      const b = a + Math.PI / 8;
      K.put(w, new THREE.CylinderGeometry(0.16, 0.2, 2.1, 8), gold, { cast: false }).position.set(Math.sin(b) * r / Math.cos(Math.PI / 8), 8.65, Math.cos(b) * r / Math.cos(Math.PI / 8));
    }
    const tomb = (x, y, z, k) => {
      K.inner(w, K.block(2.8 * k, 0.45, 4.6 * k, 2).translate(x, y + 0.22, z), inMarble, lights, '#5a4a3a', 1);
      K.inner(w, K.block(2.1 * k, 0.5, 3.8 * k, 2).translate(x, y + 0.68, z), inFlowers, lights, '#5a4a3a', 1);
      K.inner(w, K.block(1.3 * k, 0.85, 3 * k, 2).translate(x, y + 1.35, z), inFlowers, lights, '#5a4a3a', 1);
      K.inner(w, new THREE.CylinderGeometry(0.5 * k, 0.5 * k, 2.6 * k, 16, 4, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(x, y + 1.78, z), inMarble, lights, '#6a5a48', 0.6);
    };
    tomb(0, 7.6, 0, 1);
    tomb(-3.4, 7.6, 0, 1.18);
    // La grande lampe suspendue.
    K.put(w, new THREE.CylinderGeometry(0.05, 0.05, 20, 5), gold, { cast: false }).position.set(0, 29.6, 0);
    K.put(w, K.lathe([[0.1, 0], [1.1, 0.5], [1.3, 1.2], [0.7, 1.8], [0.9, 2.2], [0.1, 2.6]], 18), K.plain('#ffd48a', { glow: [1.3, 2.2], rough: 0.3 }), { cast: false }).position.set(0, 17.4, 0);
    w.billboards([{ x: 0, y: 18.6, z: 0, w: 9, h: 9 }], { color: '#ffca7a', shade: '#ffb060', opacity: 0.4, additive: true, fog: false });

    // ---------- La crypte et son couloir ----------
    const cryptStone = K.lit(K.stone({ base: '#e8dcc8', joint: '#a8957a', rows: 9, cols: 5, seed: 31 }));
    const deep = [{ p: [0, 5.6, 0], c: '#ffc880', k: 1.6, r: 6 }, { p: [-12, 4.4, -12], c: '#ffa850', k: 0.9, r: 4 }, { p: [12, 4.4, -12], c: '#ffa850', k: 0.9, r: 4 }, { p: [-12, 4.4, 12], c: '#ffa850', k: 0.9, r: 4 }, { p: [12, 4.4, 12], c: '#ffa850', k: 0.9, r: 4 }];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const holes = i === 1 ? [{ x: 4, w: 8, h: 5.6, kind: 'point' }] : [];
      K.inner(w, K.wall(30, 5.9, 0.5, holes, 4).rotateY(a).translate(Math.sin(a) * 15, 1.2, Math.cos(a) * 15), cryptStone, deep, '#3a2c24');
      // Des niches en arc brisé, simplement encadrées.
      if (i !== 1) for (const x of [-8, 0, 8]) K.inner(w, K.archFrame(3, 3.6, 'point', 0.45, 0.3, 3).translate(x, 2.2, -14.6).rotateY(a + Math.PI), inFlowers, deep, '#4a3a2c', 0.8);
    }
    K.inner(w, K.metric(new THREE.PlaneGeometry(30, 30, 1, 1).rotateX(-Math.PI / 2).translate(0, 1.2, 0), 4), K.lit(K.stone({ base: '#cbb89a', joint: '#6a5644', rows: 8, cols: 8, seed: 33, gap: 5 })), deep, '#322820', 1.6);
    const cryptTop = new THREE.Shape([[-15, -15], [15, -15], [15, 15], [-15, 15]].map(([x, z]) => new THREE.Vector2(x, -z)));
    cryptTop.holes.push(new THREE.Path([[-9, 8], [12.2, 8], [12.2, 14.7], [-9, 14.7]].map(([x, z]) => new THREE.Vector2(x, -z))));
    K.inner(w, K.metric(new THREE.ShapeGeometry(cryptTop).rotateX(-Math.PI / 2).translate(0, 7.1, 0), 4), cryptStone, deep, '#2c2420', 1.8);
    tomb(0, 1.2, 0, 1);
    tomb(-3.4, 1.2, 0, 1.18);
    const candles = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      candles.push({ x: Math.sin(a) * 5 - 1.6, y: 1.45, z: Math.cos(a) * 5, s: 1 });
    }
    w.scatter(new THREE.OctahedronGeometry(0.14).scale(0.7, 1.5, 0.7), K.plain('#ffc060', { glow: [2.6, 3] }), candles, { cast: false });
    w.billboards(candles.map((p) => ({ x: p.x, y: p.y + 0.1, z: p.z, w: 1.1, h: 1.3 })), { color: '#ffb050', shade: '#ff8020', opacity: 0.45, additive: true, fog: false });
    const [exitFrom] = K.ranges(w, (p) => p.y < 5 && p.x > 15 && p.x < 49 && Math.abs(p.z) < 12, w.mark('crypt'));
    if (exitFrom) {
      const [a, b] = exitFrom;
      K.vault(w, a - 1, b + 1, { profile: 'round', half: 3.7, high: 4.4, low: 1.35, pair: cryptStone, lights: K.lamps(w, a, b, { every: 8, x: 3.3, y: 2 }), ambient: '#3a2c24', enclosed: false });
    }
    // Quand le train est dans le mausolée ou la terrasse, les vues extérieures le suivent dedans.
    const enclosed = K.ranges(w, (p) => (Math.abs(p.x) < 28 && Math.abs(p.z) < 29.5 && p.y < 36) || (Math.abs(p.x) < 50 && Math.abs(p.z) < 50 && p.y < 6.6), w.mark('iwan'));
    (w.galleries ||= []).push(...enclosed);

    // ---------- La rivière, ses barques et le fort au loin ----------
    K.water(w, new THREE.PlaneGeometry(1300, 150).rotateX(-Math.PI / 2).translate(0, -0.6, -135), '#3a8ea0', 0.8);
    K.mirror(w, shell.filter((m) => m.position.z > -52 && m.position.z < 52 && Math.abs(m.position.x) < 60), -0.6);
    const wood = K.plain('#7a4a2a', { rough: 0.9 });
    const boats = [];
    for (let i = 0; i < 18; i++) {
      const g = new THREE.Group();
      K.mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.4, 0.8, 4), wood, { parent: g });
      K.mesh(new THREE.CylinderGeometry(0.2, 0.34, 1.2, 8), K.plain(w.pick(['#e8303c', '#ffb52e', '#2a8ad8'])), { parent: g, pos: [0, 0.6, 0.6] });
      K.mesh(new THREE.SphereGeometry(0.22, 10, 8), K.plain('#c08860'), { parent: g, pos: [0, 1.4, 0.6] });
      g.userData.sight = 'Barque de la Yamuna';
      w.add(g);
      boats.push({ g, x: -250 + i * 29 + rr(-9, 9), z: rr(-195, -74), v: rr(1.2, 2.6) * (i % 2 ? 1 : -1) });
    }
    w.animate((dt, time) => {
      for (const b of boats) {
        b.x += b.v * dt;
        if (Math.abs(b.x) > 260) b.v = -b.v;
        b.g.position.set(b.x, -0.45 + Math.sin(time * 1.2 + b.x) * 0.06, b.z);
        b.g.rotation.y = b.v > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    });
    // Lotus, roseaux et marches au bord de l’eau : la rivière n’est plus un miroir vide.
    const pads = [], lotus = [];
    for (let i = 0; i < 110; i++) {
      const cx = rr(-240, 240), cz = rr(-200, -68);
      for (let k = 0; k < 9; k++) {
        const x = cx + rr(-5, 5), z = cz + rr(-3.5, 3.5);
        pads.push({ x, y: -0.56, z, s: rr(0.5, 1.3), ry: rr(0, 6), c: w.pick(['#3f7a34', '#5a9a3c', '#2f6a30']) });
        if (k % 4 === 0) lotus.push({ x, y: -0.35, z, s: rr(0.6, 1.1), c: w.pick(['#ff8ac0', '#fff4f8', '#ff5a9a']) });
      }
    }
    w.scatter(new THREE.CircleGeometry(1, 10, 0.35, Math.PI * 2 - 0.7).rotateX(-Math.PI / 2), K.plain('#ffffff', { rough: 0.8 }), pads, { cast: false });
    w.scatter(new THREE.IcosahedronGeometry(0.5, 0).scale(1, 0.7, 1), K.plain('#ffffff', { rough: 0.7 }), lotus, { cast: false });
    for (const [bank, dir] of [[-60, -1], [-210, 1]]) {
      for (let k = 0; k < 4; k++) K.put(w, K.block(420, 0.5, 1.3, 6), paving, { cast: false }).position.set(0, -0.2 - k * 0.14, bank + dir * (0.65 + k * 1.3));
    }
    const reed = K.weld([0, 1, 2, 3, 4].map((i) => new THREE.ConeGeometry(0.07, 1.6 + (i % 3) * 0.5, 4).translate(Math.cos(i * 2.4) * 0.28, 0.8 + (i % 3) * 0.25, Math.sin(i * 2.4) * 0.28)));
    w.scatter(reed, K.plain('#8a9a4a', { rough: 1 }), Array.from({ length: 420 }, (_, i) => ({ x: rr(-280, 280), y: -0.7, z: i % 2 ? rr(-69, -65) : rr(-204, -200), s: rr(0.7, 1.4), ry: rr(0, 6) })), { cast: false });
    for (let i = 0; i < 9; i++) K.put(w, new THREE.CylinderGeometry(12, 13, 24, 12), red).position.set(-420 + i * 30, 12, -290);
    K.put(w, K.block(260, 18, 16, 8), red).position.set(-300, 9, -296);

    // ---------- Arbres, visiteurs, paons et oiseaux ----------
    const trees = [];
    for (let i = 0; i < 520; i++) {
      const x = rr(-330, 330), z = rr(-40, 330);
      if ((Math.abs(x) < 128 && z < 210) || (Math.abs(x) < 40 && z > 160 && z < 260)) continue;
      trees.push({ x, y: 0, z, s: rr(0.9, 2), ry: rr(0, 6), c: w.pick(['#6a9a3c', '#4f8438', '#86a84a']) });
    }
    for (let i = 0; i < 130; i++) trees.push({ x: rr(-600, 600), y: 0, z: rr(-330, -218), s: rr(1.4, 2.6), ry: rr(0, 6), c: w.pick(['#5a8a3c', '#3f7434']) });
    // Vergers le long des jardins, là où la voie ne passe pas.
    for (const side of [-1, 1]) {
      for (let x = 74; x <= 122; x += 11) {
        for (let z = 46; z <= 176; z += 11) {
          if (w.clear(side * x, 3, z, 7)) trees.push({ x: side * x + rr(-2, 2), y: 0, z: z + rr(-2, 2), s: rr(0.8, 1.2), ry: rr(0, 6), c: w.pick(['#5f9438', '#4a8030', '#7aa042']) });
        }
      }
    }
    plantTrees(w, leafy(3), trees);
    const crowd = [];
    for (let i = 0; i < 150; i++) {
      const x = w.pick([-18, 18]) + rr(-2.4, 2.4), z = rr(56, 176);
      crowd.push({ x, y: 0.1, z });
    }
    for (let i = 0; i < 70; i++) {
      const a = rr(0, 6.3), r = rr(36, 46);
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (Math.abs(x) < 7 && z > 0) continue;
      crowd.push({ x, y: 7.05, z });
    }
    K.people(w, crowd, ['#e8303c', '#ffb52e', '#1f8a8a', '#c0457a', '#f4f0e8', '#3a6ab0', '#ff7a45']);
    const birds = [];
    for (const [x, z] of [[34, 120], [-30, 96], [46, 156], [-40, 140]]) {
      const g = new THREE.Group();
      const blue = K.plain('#1f5ac8', { rough: 0.35, metal: 0.3 }), green = K.plain('#1f9a7a', { rough: 0.4, metal: 0.3 });
      K.mesh(new THREE.SphereGeometry(0.6, 16, 12).scale(0.8, 0.8, 1.2), blue, { parent: g, pos: [0, 1.1, 0] });
      K.mesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 10), blue, { parent: g, pos: [0, 1.75, 0.55], rot: [0.35, 0, 0] });
      K.mesh(new THREE.SphereGeometry(0.2, 12, 10), blue, { parent: g, pos: [0, 2.3, 0.75] });
      K.mesh(new THREE.ConeGeometry(0.07, 0.3, 6), K.plain('#e8b03a'), { parent: g, pos: [0, 2.28, 1.02], rot: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 0, 1]) K.mesh(new THREE.SphereGeometry(0.07, 8, 6), green, { parent: g, pos: [s * 0.14, 2.62, 0.68] });
      for (const s of [-0.2, 0.2]) K.mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), K.plain('#8a6a4a'), { parent: g, pos: [s, 0.35, 0] });
      const tail = new THREE.Group();
      tail.position.set(0, 1.2, -0.6);
      g.add(tail);
      for (let i = 0; i < 17; i++) {
        const a = -1.35 + (i / 16) * 2.7;
        const feather = K.mesh(new THREE.SphereGeometry(1, 8, 6).scale(0.16, 1.15, 0.04), green, { parent: tail, pos: [Math.sin(a) * 1.1, Math.cos(a) * 1.1, -Math.abs(a) * 0.05], rot: [0, 0, -a] });
        K.mesh(new THREE.SphereGeometry(0.19, 10, 8).scale(1, 1.25, 0.5), blue, { parent: feather, pos: [0, 0.78, 0.04] });
        K.mesh(new THREE.SphereGeometry(0.08, 8, 6), K.plain('#e8b03a', { glow: [0.2, 0.7] }), { parent: feather, pos: [0, 0.78, 0.14] });
      }
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(9 - x, 0);
      g.userData.sight = 'Paon';
      g.scale.setScalar(1.5);
      w.add(g);
      birds.push({ tail, ph: rr(0, 6) });
    }
    w.animate((dt, time) => {
      for (const b of birds) {
        const open = 0.35 + 0.65 * THREE.MathUtils.smoothstep(Math.sin(time * 0.5 + b.ph), -0.6, 0.6);
        b.tail.scale.set(open, open, 1);
        b.tail.rotation.x = -0.15 - (1 - open) * 1.1;
      }
    });
    // La ville d'Agra et ses champs, tout autour des jardins.
    const fields = [];
    for (let i = 0; i < 150; i++) {
      const x = rr(-560, 560), z = rr(-20, 560);
      if (Math.abs(x) < 150 && z < 270) continue;
      fields.push({ x, y: 0.02, z, sx: rr(16, 46), sz: rr(16, 46), c: w.pick(['#8aa850', '#a8b85a', '#c8b060', '#6f9440', '#b89060']) });
    }
    w.scatter(new THREE.BoxGeometry(1, 0.05, 1), K.plain('#ffffff', { rough: 1 }), fields, { cast: false });
    const homes = [];
    for (let i = 0; i < 260; i++) {
      const x = rr(-260, 260), z = rr(206, 380);
      if (Math.abs(x) < 34 && z < 260) continue;
      homes.push({ x, y: 0, z });
    }
    for (let i = 0; i < 90; i++) homes.push({ x: (i % 2 ? 1 : -1) * rr(135, 230), y: 0, z: rr(10, 200) });
    K.village(w, homes, ['#f2e8d8', '#e8b88a', '#d8906a', '#f4f0e8', '#c8d0e0']);
    w.admire(30, w.mark('garden', 100), [0, 36, 0], 0.3);
    w.admire(w.mark('garden', 130), w.mark('drop', -30), [0, 44, 0], 0.45);
    w.admire(w.mark('river', -10), w.mark('mosque'), [0, 30, 0], 0.55);
    w.admire(w.mark('iwan'), w.mark('chamber'), [0, 30, 28], 0.35);
    w.admire(w.mark('chamber', 14), w.mark('crypt', -50), [0, 9, 0], 0.55);
    w.admire(w.mark('crypt'), w.mark('crypt', 56), [-1.6, 3, 0], 0.5);
    w.particles({ count: 220, box: 56, color: '#ffd8c0', size: 0.14, fall: 0.35, sway: 1.1, opacity: 0.8 });
    w.supports({ color: '#e8d8c0', real: '#c8b8a0', from: w.mark('garden', 130), to: w.mark('dome', -30), every: 14 });
    w.blocked = (p) => (Math.hypot(p.x, p.z) < 60 && p.y < 84) || (Math.abs(p.x) > 92 && Math.abs(p.z) < 36) || (p.z > 172 && Math.abs(p.x) < 28);
    w.hoops([w.mark('drop', 26)], ['#ffd23f'], { radius: 3.8 });
    // Autour des jardins clos : massifs d’œillets d’Inde, herbes et buissons jusqu’à la rivière.
    dress(w, [
      ['bush', ['#3f6a2a', '#5f8a3e', '#4a7a34'], 380, { near: 6, far: 52, size: [0.8, 1.8] }],
      ['tuft', ['#8a9a4a', '#a8a050', '#7a8a3a'], 900, { near: 4, far: 48, size: [0.7, 1.5] }],
      [['stems', 'petals'], ['#ff9a1a', '#ffd23f', '#e8306a', '#f4f0ff'], 620, { near: 4, far: 36, base: '#4a7a2a', size: [0.9, 1.7] }],
      ['stone', ['#d8c0a0', '#b89878'], 200, { near: 4, far: 40, size: [0.4, 1.1] }],
    ], { seed: 65, avoid: (p) => (p.z > -214 && p.z < -56) || (p.x > -66 && p.x < 66 && p.z > 48 && p.z < 182) });
  },
};
