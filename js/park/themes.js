// Un décor à thème autour de chaque attraction (sol peint, objets, lumières), et la piste cyclable.
import { THREE, mat, mesh, canvasTexture, rng, settings } from '../core.js';
import { THEMES, CYCLEWAY, CYCLE_HALF, WHEELS } from '../layout.js';
import { ribbon } from '../world.js';
import { paint, glow, cloth, box, cyl, ball, cone, ring, put, group, beam, bake, board, lamps, swag, bakeByArea } from './kit.js';

const rand = rng(808);
const between = (a, b) => a + rand() * (b - a);
const pick = (list) => list[Math.floor(rand() * list.length)];
const WHITE = () => paint('#fbf6ee'), GOLD = () => paint('#ffc531', { rough: 0.3, metal: 0.6 }), DARK = () => paint('#2f2a45', { rough: 0.6, metal: 0.3 });
const WOOD = () => paint('#9a6434', { rough: 0.85 }), LEAF = () => paint('#2f9a4a', { rough: 0.8 }), STONE = () => paint('#9a948c', { rough: 0.95 });

// ---------- Les sols peints ----------
const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
function star(g, x, y, r, color, points = 5, inner = 0.45) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? r * inner : r;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.fill();
}
const FLOORS = {
  // Conte de fées : rosace et étoiles.
  carrousel(g, W) {
    dot(g, W / 2, W / 2, W / 2, '#e9b6d0');
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f6dbe8' : '#dd9fc0'; g.beginPath(); g.moveTo(W / 2, W / 2); g.arc(W / 2, W / 2, W * 0.46, (i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2); g.fill(); }
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; star(g, W / 2 + Math.cos(a) * W * 0.47, W / 2 + Math.sin(a) * W * 0.47, 9, '#fff3b0'); }
  },
  // Ciel et nuages.
  chaises(g, W) {
    dot(g, W / 2, W / 2, W / 2, '#8cc7ee');
    for (let i = 0; i < 46; i++) { const x = between(40, W - 40), y = between(40, W - 40); for (let k = 0; k < 4; k++) dot(g, x + k * 13 - 20, y + (k % 2) * 7, between(9, 19), '#eef8ff'); }
  },
  // Nappe à pois.
  tasses(g, W) {
    dot(g, W / 2, W / 2, W / 2, '#f7d9e6');
    for (let y = 20; y < W; y += 46) for (let x = 20 + (y % 92 ? 23 : 0); x < W; x += 46) dot(g, x, y, 10, pick(['#ff7ab8', '#7fd8e8', '#ffd96a', '#b79cf0']));
  },
  // Lagon et plage.
  pirate(g, W) {
    dot(g, W / 2, W / 2, W / 2, '#dcc08a');
    dot(g, W / 2, W / 2, W * 0.4, '#3f9fc0');
    dot(g, W / 2, W / 2, W * 0.3, '#2a7fa8');
    for (let i = 0; i < 500; i++) dot(g, between(0, W), between(0, W), 1.6, 'rgba(120,90,50,0.35)');
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    g.lineWidth = 3;
    for (let i = 0; i < 40; i++) { const x = between(130, W - 130), y = between(130, W - 130); g.beginPath(); g.arc(x, y, 14, 0.3, Math.PI - 0.3); g.stroke(); }
  },
  // Jungle.
  toboggan(g, W) {
    dot(g, W / 2, W / 2, W / 2, '#3f7a3a');
    for (let i = 0; i < 260; i++) {
      g.fillStyle = pick(['#56a048', '#2f6a30', '#7ab84a', '#4c8c3c']);
      g.beginPath();
      g.ellipse(between(20, W - 20), between(20, W - 20), between(14, 28), between(5, 10), between(0, 3.14), 0, Math.PI * 2);
      g.fill();
    }
  },
  // Circuit : bitume et damier.
  autos(g, W, H) {
    g.fillStyle = '#54545e';
    g.fillRect(0, 0, W, H);
    const s = W / 24;
    for (let i = 0; i < 24; i++) for (const y of [0, s, H - s, H - 2 * s]) { g.fillStyle = (i + Math.round(y / s)) % 2 ? '#f4f1ea' : '#1c1a22'; g.fillRect(i * s, y, s, s); }
    for (let j = 2; j < H / s - 2; j++) for (const x of [0, W - s]) { g.fillStyle = j % 2 ? '#e2475f' : '#f4f1ea'; g.fillRect(x, j * s, s, s); }
  },
  // Espace : nuit étoilée.
  chute(g, W) {
    dot(g, W / 2, W / 2, W / 2, '#1d1f4a');
    for (let i = 0; i < 230; i++) dot(g, between(0, W), between(0, W), between(0.8, 2.6), pick(['#ffffff', '#ffe9a8', '#a8d8ff']));
    g.strokeStyle = '#6a6fd0';
    g.lineWidth = 4;
    for (const r of [0.22, 0.34, 0.45]) { g.beginPath(); g.arc(W / 2, W / 2, W * r, 0, Math.PI * 2); g.stroke(); }
  },
  // Fond de mer.
  pieuvre(g, W) {
    dot(g, W / 2, W / 2, W / 2, '#e8d09a');
    dot(g, W / 2, W / 2, W * 0.41, '#2aa6b8');
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = 4;
    for (let y = 40; y < W; y += 34) { g.beginPath(); for (let x = 50; x < W - 50; x += 8) g.lineTo(x, y + Math.sin(x / 26 + y) * 7); g.stroke(); }
    for (let i = 0; i < 14; i++) { const a = between(0, 6.28), d = W * between(0.43, 0.48); star(g, W / 2 + Math.cos(a) * d, W / 2 + Math.sin(a) * d, 11, '#ff7a45'); }
  },
  // Désert du Far West.
  mine(g, W, H) {
    g.fillStyle = '#c9955a';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) dot(g, between(0, W), between(0, H), between(1, 3), pick(['#b9844a', '#d9a96c', '#a8743e']));
    g.strokeStyle = 'rgba(110,70,35,0.5)';
    g.lineWidth = 3;
    for (let i = 0; i < 26; i++) { let x = between(0, W), y = between(0, H); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo((x += between(-24, 24)), (y += between(-24, 24))); g.stroke(); }
  },
  // Les places des géantes : une grande rosace.
  wheel(g, W, H, color) {
    dot(g, W / 2, W / 2, W / 2, '#e9dcc2');
    for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? color : '#f7efdc'; g.beginPath(); g.moveTo(W / 2, W / 2); g.arc(W / 2, W / 2, W * 0.44, (i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2); g.fill(); }
    dot(g, W / 2, W / 2, W * 0.26, '#e9dcc2');
    star(g, W / 2, W / 2, W * 0.22, color, 12, 0.55);
  },
};

function floor(root, spec, draw, y = 0.052) {
  const rect = spec.w !== undefined;
  const map = canvasTexture(512, rect ? Math.round((512 * spec.d) / spec.w) : 512, draw);
  const geo = rect ? new THREE.PlaneGeometry(spec.w, spec.d) : new THREE.CircleGeometry(spec.r, 72);
  const pair = mat('#ffffff', { map, realColor: '#c9c2ba', rough: 0.92 });
  mesh(geo.rotateX(-Math.PI / 2), pair, { parent: root, pos: [spec.x, y, spec.z], cast: false });
}

export function buildThemes(parent, world, spots, solids) {
  const root = group(parent);
  const still = group(root), moving = group(root);
  const updaters = [], bulbs = [];
  // On ne pose rien sur une allée, ni devant l'entrée d'une attraction.
  const free = (x, z, r = 0.6) => !spots.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + r + 1.2)
    && !world.pathSamples.some((p) => Math.hypot(x - p.x, z - p.z) < r + 2.6);
  const block = (x, z, r, h) => solids.push({ x, z, r, ...(h ? { h } : {}) });
  const perch = (x, z, r, top) => solids.push({ x, z, r, top, step: top <= 0.45 ? 0.45 : 0.06 });
  // Pose « make(x, z, a) » en « n » endroits sur un cercle, en sautant les places prises.
  const around = (spec, n, radius, make, turn = 0.3, r = 0.8) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + turn;
      const x = spec.x + Math.cos(a) * radius, z = spec.z + Math.sin(a) * radius;
      if (free(x, z, r)) make(x, z, a, i);
    }
  };
  const facing = (spec, x, z) => Math.atan2(spec.x - x, spec.z - z);
  // ---------- Les briques ----------
  const lantern = (x, z, color = '#ffd27a') => {
    put(still, cyl(0.07, 0.1, 3, 8), DARK(), [x, 1.5, z]);
    put(still, box(0.42, 0.5, 0.42, 0.1), glow(color, 0.5, 2.4), [x, 3.25, z]);
    put(still, cone(0.4, 0.35, 8), GOLD(), [x, 3.68, z]);
    block(x, z, 0.22);
  };
  const palm = (x, z, h = 4.4) => {
    const lean = between(-0.5, 0.5);
    let px = x, py = 0;
    for (let k = 0; k < 5; k++) {
      const nx = x + lean * ((k + 1) / 5) ** 2, ny = (h * (k + 1)) / 5;
      beam(still, [px, py, z], [nx, ny, z], 0.2 - k * 0.02, WOOD(), 8);
      [px, py] = [nx, ny];
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      put(still, ball(1, 10, 6), i % 2 ? LEAF() : paint('#48b05a', { rough: 0.8 }), [px + Math.cos(a) * 1.05, py - 0.15, z + Math.sin(a) * 1.05], [0, -a, -0.35], [1.25, 0.07, 0.3]);
    }
    for (const s of [-0.2, 0.2]) put(still, ball(0.19, 10, 8), WOOD(), [px + s, py - 0.3, z]);
    block(x, z, 0.3);
  };
  const barrel = (x, z) => {
    put(still, cyl(0.46, 0.46, 1.05, 14), WOOD(), [x, 0.52, z]);
    for (const y of [0.18, 0.86]) put(still, ring(0.48, 0.035, 20), DARK(), [x, y, z]);
    perch(x, z, 0.5, 1.06);
  };
  const rock = (x, z, s) => { put(still, ball(s, 7, 5), STONE(), [x, s * 0.45, z], [0, rand() * 3, 0], [1.2, 0.75, 1]); perch(x, z, s, 1.15 * s); };
  const planter = (x, z, color) => {
    put(still, cyl(0.62, 0.5, 0.55, 16), WHITE(), [x, 0.28, z]);
    for (let i = 0; i < 9; i++) put(still, ball(0.17, 8, 6), paint(i % 3 ? color : '#ffe27a'), [x + Math.cos(i * 2.4) * 0.36, 0.66 + (i % 2) * 0.1, z + Math.sin(i * 2.4) * 0.36]);
    perch(x, z, 0.65, 0.74);
  };

  // ---------- Le royaume du carrousel ----------
  {
    const t = THEMES.carrousel;
    floor(root, t, FLOORS.carrousel);
    around(t, 8, 12.6, (x, z) => lantern(x, z, '#ffb7d8'), 0.15);
    around(t, 8, 12.4, (x, z) => planter(x, z, '#ff5d97'), 0.55);
    // Deux tourelles de château.
    around(t, 2, 13, (x, z) => {
      put(still, cyl(0.9, 1.05, 3.6, 16), paint('#f7d9e6'), [x, 1.8, z]);
      put(still, cone(1.3, 2.1, 16), paint('#7c5cd6', { rough: 0.4 }), [x, 4.65, z]);
      put(still, ball(0.18), GOLD(), [x, 5.8, z]);
      put(still, box(0.5, 0.8, 0.1, 0.2), DARK(), [x + Math.sin(facing(t, x, z)) * 1.02, 2.2, z + Math.cos(facing(t, x, z)) * 1.02], [0, facing(t, x, z), 0]);
      block(x, z, 1.15);
    }, 2.3, 1.4);
    // Sucres d'orge géants.
    around(t, 5, 13.2, (x, z) => {
      for (let k = 0; k < 7; k++) put(still, cyl(0.17, 0.17, 0.42, 10), k % 2 ? WHITE() : paint('#e2475f'), [x, 0.21 + k * 0.42, z]);
      put(still, new THREE.TorusGeometry(0.42, 0.17, 8, 14, Math.PI), paint('#e2475f'), [x + 0.42, 2.95, z]);
      block(x, z, 0.25);
    }, 1.0);
  }

  // ---------- Les chaises dans les nuages ----------
  {
    const t = THEMES.chaises;
    floor(root, t, FLOORS.chaises);
    around(t, 7, 11.4, (x, z, a, i) => {
      const y = 2.6 + (i % 3) * 0.7;
      put(still, cyl(0.06, 0.08, y, 8), WHITE(), [x, y / 2, z]);
      for (const [dx, dy, r] of [[0, 0, 0.75], [0.7, -0.12, 0.55], [-0.7, -0.14, 0.58], [0.25, 0.38, 0.5]]) put(still, ball(r, 14, 10), paint('#f4fbff', { rough: 0.95 }), [x + dx, y + dy, z]);
      block(x, z, 0.2);
    }, 0.5);
    // Des cerfs-volants qui dansent au bout de leur ficelle.
    around(t, 5, 12.6, (x, z, a, i) => {
      const kite = group(moving, x, 0, z, facing(t, x, z));
      const head = group(kite, 0, 6.5, 0);
      const color = paint(pick(['#ff4f6b', '#ffc531', '#7c5cd6', '#2fbf6a', '#3f9bd8']), { side: THREE.DoubleSide });
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.95, 0, -0.65, 0, 0, 0.65, 0, 0, -0.65, 0, 0, 0, -1.25, 0, 0.65, 0, 0], 3));
      shape.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
      shape.computeVertexNormals();
      put(head, shape, color, [0, 0, 0]);
      for (let k = 1; k < 5; k++) put(head, ball(0.1, 8, 6), color, [Math.sin(k * 1.7) * 0.16, -1.25 - k * 0.32, 0]);
      beam(kite, [0, 0.2, 0], [0, 5.4, 0], 0.012, WHITE(), 4);
      put(still, cyl(0.12, 0.16, 0.25, 8), DARK(), [x, 0.12, z]);
      updaters.push((dt, time) => {
        head.position.x = Math.sin(time * 1.3 + i * 2) * 0.55;
        head.position.y = 6.5 + Math.sin(time * 2.1 + i) * 0.25;
        head.rotation.z = Math.sin(time * 1.3 + i * 2) * 0.25;
      });
    }, 1.2);
  }

  // ---------- Le goûter géant des tasses ----------
  {
    const t = THEMES.tasses;
    floor(root, t, FLOORS.tasses);
    around(t, 5, 9.4, (x, z, a, i) => {
      const frosting = paint(['#ff7ab8', '#7fd8e8', '#b79cf0', '#ffd96a', '#8fdc8a'][i % 5], { rough: 0.35 });
      put(still, cyl(0.95, 0.68, 1.05, 14), paint('#e8a060', { rough: 0.8 }), [x, 0.52, z]);
      put(still, ball(0.98, 18, 12), frosting, [x, 1.18, z], null, [1, 0.62, 1]);
      put(still, ball(0.66, 16, 10), frosting, [x, 1.7, z], null, [1, 0.7, 1]);
      put(still, cone(0.36, 0.55, 12), frosting, [x, 2.2, z]);
      put(still, ball(0.24, 10, 8), paint('#d81f3c', { rough: 0.15 }), [x, 2.55, z]);
      block(x, z, 1);
    }, 0.7, 1.2);
    around(t, 7, 9.9, (x, z) => {
      for (let k = 0; k < 3; k++) put(still, box(0.55, 0.45, 0.55, 0.08), paint('#fdfaf2', { rough: 0.9 }), [x + between(-0.12, 0.12), 0.23 + k * 0.46, z + between(-0.12, 0.12)], [0, rand() * 1.5, 0]);
      block(x, z, 0.45);
    }, 0.2);
    // La théière qui verse le thé, en arche.
    around(t, 1, 10, (x, z) => {
      const ry = facing(t, x, z);
      const pot = group(still, x, 0, z, ry + Math.PI / 2);
      put(pot, cyl(0.16, 0.2, 3, 10), WHITE(), [0, 1.5, 0]);
      put(pot, ball(1.15, 22, 16), paint('#7fd8e8', { rough: 0.2 }), [0, 3.9, 0], null, [1, 0.88, 1]);
      put(pot, ball(0.22), GOLD(), [0, 5.05, 0]);
      put(pot, new THREE.TorusGeometry(0.62, 0.15, 10, 24), GOLD(), [-1.2, 3.95, 0]);
      beam(pot, [0.9, 3.8, 0], [2.0, 4.55, 0], 0.2, paint('#7fd8e8', { rough: 0.2 }), 10);
      for (let k = 0; k < 11; k++) put(pot, ball(0.13, 8, 6), paint('#c98a3a', { rough: 0.2 }), [2.05 + k * 0.1, 4.45 - (k * k) * 0.035, 0]);
      block(x, z, 0.35);
    }, 1.9, 1.2);
  }

  // ---------- La crique des pirates ----------
  {
    const t = THEMES.pirate;
    floor(root, t, FLOORS.pirate);
    around(t, 6, 10.6, (x, z) => palm(x, z, between(3.6, 5.2)), 0.4, 0.6);
    around(t, 7, 9.6, (x, z, a, i) => { if (i % 2) barrel(x, z); else rock(x, z, between(0.5, 0.95)); }, 0.95);
    // Le coffre au trésor et les canons.
    around(t, 1, 9.2, (x, z) => {
      put(still, box(1.6, 0.8, 1, 0.08), WOOD(), [x, 0.4, z]);
      put(still, cyl(0.5, 0.5, 1.6, 16).rotateZ(Math.PI / 2), WOOD(), [x, 1.1, z - 0.55], [-0.9, 0, 0]);
      for (let i = 0; i < 26; i++) put(still, ball(0.12, 7, 5), GOLD(), [x + between(-0.62, 0.62), 0.82 + between(0, 0.18), z + between(-0.34, 0.34)], null, [1, 0.45, 1]);
      block(x, z, 1, 1);
    }, 2.0, 1.2);
    around(t, 2, 10, (x, z) => {
      const g = group(still, x, 0, z, facing(t, x, z) + Math.PI);
      put(g, cyl(0.24, 0.34, 1.7, 14).rotateX(Math.PI / 2 - 0.25), DARK(), [0, 0.78, 0.15]);
      put(g, box(0.75, 0.28, 1.1, 0.06), WOOD(), [0, 0.42, -0.1]);
      for (const s of [-0.45, 0.45]) put(g, cyl(0.3, 0.3, 0.14, 14).rotateZ(Math.PI / 2), WOOD(), [s, 0.3, -0.25]);
      for (let i = 0; i < 4; i++) put(g, ball(0.19, 10, 8), DARK(), [0.8 + (i % 2) * 0.3, 0.19 + (i > 2 ? 0.28 : 0), i > 1 ? 0.2 : -0.1]);
      block(x, z, 0.8, 1);
    }, 4.0, 1.2);
  }

  // ---------- La jungle du toboggan ----------
  {
    const t = THEMES.toboggan;
    floor(root, t, FLOORS.toboggan);
    around(t, 7, 8.6, (x, z) => palm(x, z, between(3, 6)), 1.1, 0.6);
    around(t, 11, 7.4, (x, z, a, i) => {
      for (let k = 0; k < 6; k++) {
        const b = (k / 6) * Math.PI * 2 + i;
        put(still, ball(1, 10, 6), k % 2 ? LEAF() : paint('#6fc04a', { rough: 0.8 }), [x + Math.cos(b) * 0.55, 0.5, z + Math.sin(b) * 0.55], [0, -b, 0.6], [0.75, 0.05, 0.26]);
      }
      block(x, z, 0.5, 0.9);
    }, 0.5);
    // Des totems rieurs.
    around(t, 3, 9.4, (x, z) => {
      const ry = facing(t, x, z);
      const g = group(still, x, 0, z, ry);
      ['#c2703a', '#e2a13f', '#b0552f'].forEach((color, k) => {
        put(g, box(0.95, 0.85, 0.8, 0.12), paint(color, { rough: 0.8 }), [0, 0.45 + k * 0.88, 0]);
        for (const s of [-0.22, 0.22]) { put(g, ball(0.13, 8, 6), WHITE(), [s, 0.6 + k * 0.88, 0.4]); put(g, ball(0.06, 8, 6), DARK(), [s, 0.6 + k * 0.88, 0.52]); }
        put(g, box(0.5, 0.12, 0.08), DARK(), [0, 0.26 + k * 0.88, 0.42]);
      });
      block(x, z, 0.6);
    }, 2.6);
  }

  // ---------- Le circuit des autos tamponneuses ----------
  {
    const t = THEMES.autos;
    floor(root, t, FLOORS.autos, 0.047);
    const tyres = (x, z) => {
      for (let k = 0; k < 3; k++) put(still, new THREE.TorusGeometry(0.46, 0.2, 10, 20).rotateX(Math.PI / 2), paint('#1c1a22', { rough: 0.95 }), [x, 0.2 + k * 0.38, z]);
      put(still, ring(0.46, 0.06, 20), paint('#e2475f'), [x, 1.16, z]);
      block(x, z, 0.66, 1.1);
    };
    for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) if (free(t.x + k * 4.6, t.z + s * 12.4, 0.7)) tyres(t.x + k * 4.6, t.z + s * 12.4);
    for (let k = -2; k <= 2; k++) if (free(t.x - 15.8, t.z + k * 4.4, 0.7)) tyres(t.x - 15.8, t.z + k * 4.4);
    const checker = canvasTexture(128, 96, (g, W, H) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#111111'; g.fillRect((i * W) / 8, (j * H) / 6, W / 8, H / 6); } });
    const flagPair = mat('#ffffff', { map: checker, side: THREE.DoubleSide, realColor: '#e0e0e0' });
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const x = t.x + sx * 15.4, z = t.z + sz * 11.6;
      if (!free(x, z, 0.4)) continue;
      put(still, cyl(0.07, 0.09, 6.4, 8), WHITE(), [x, 3.2, z]);
      const flag = put(moving, new THREE.PlaneGeometry(2, 1.4, 8, 1), flagPair, [x - sx * 1.05, 5.6, z]);
      block(x, z, 0.2);
      updaters.push((dt, time) => (flag.rotation.y = Math.sin(time * 3 + x) * 0.22));
    }
    // Un feu de départ et un podium.
    if (free(t.x + 15, t.z + 7.5, 0.5)) {
      const x = t.x + 15, z = t.z + 7.5;
      put(still, cyl(0.1, 0.12, 3.4, 8), DARK(), [x, 1.7, z]);
      put(still, box(0.7, 1.8, 0.45, 0.14), DARK(), [x, 4.1, z]);
      const lights = ['#ff3b3b', '#ffc531', '#3fe06a'].map((color, i) => put(moving, ball(0.22, 12, 10), glow(color, 1.2, 2.6), [x + 0.28, 4.62 - i * 0.52, z]));
      block(x, z, 0.3);
      updaters.push((dt, time) => lights.forEach((l, i) => (l.visible = Math.floor(time / 1.4) % 3 === i)));
    }
    if (free(t.x + 14.6, t.z - 8, 2)) {
      const x = t.x + 14.6, z = t.z - 8;
      [[0, 1.2], [-1.2, 0.8], [1.2, 0.5]].forEach(([dz, h], i) => {
        put(still, box(1.1, h, 1.15, 0.05), paint(['#ffc531', '#d5dae4', '#c98a50'][i], { rough: 0.3, metal: 0.5 }), [x, h / 2, z + dz]);
        block(x, z + dz, 0.6, 1.2);
      });
      put(still, cyl(0.3, 0.1, 0.45, 12), GOLD(), [x, 1.55, z]);
    }
  }

  // ---------- La base spatiale de la tour de chute ----------
  {
    const t = THEMES.chute;
    floor(root, t, FLOORS.chute);
    around(t, 1, 10, (x, z) => {
      put(still, cyl(0.95, 1.1, 5.2, 20), WHITE(), [x, 3.4, z]);
      put(still, cone(0.95, 2.1, 20), paint('#e2475f', { rough: 0.3 }), [x, 7.05, z]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        put(still, box(0.16, 1.9, 1.05, 0.04), paint('#e2475f', { rough: 0.3 }), [x + Math.sin(a) * 1.3, 1.1, z + Math.cos(a) * 1.3], [0, a, 0]);
      }
      put(still, cyl(0.55, 0.75, 0.6, 16), DARK(), [x, 0.5, z]);
      for (const y of [3.2, 4.7]) put(still, ball(0.34, 14, 10), glow('#8fe0ff', 0.8, 2.2), [x + Math.sin(facing(t, x, z)) * 0.86, y, z + Math.cos(facing(t, x, z)) * 0.86]);
      block(x, z, 1.5);
    }, 1.0, 1.8);
    around(t, 5, 10.6, (x, z, a, i) => {
      const planet = group(moving, x, 3 + (i % 3) * 0.8, z);
      put(planet, ball(0.55 + (i % 3) * 0.18, 18, 14), paint(['#ffa552', '#6fb7ff', '#c98bff', '#7fe0a0', '#ff8aa0'][i % 5], { rough: 0.5 }), [0, 0, 0]);
      if (i % 2) put(planet, ring(1.15, 0.07, 36), GOLD(), [0, 0, 0], [0.45, 0, 0]);
      put(still, cyl(0.05, 0.07, 3 + (i % 3) * 0.8, 8), DARK(), [x, (3 + (i % 3) * 0.8) / 2, z]);
      block(x, z, 0.2);
      updaters.push((dt) => (planet.rotation.y += dt * (0.4 + i * 0.1)));
    }, 2.4);
    around(t, 3, 8.4, (x, z) => {
      const g = group(still, x, 0, z, facing(t, x, z) + Math.PI);
      for (const s of [-0.2, 0.2]) put(g, box(0.28, 0.8, 0.3, 0.1), WHITE(), [s, 0.4, 0]);
      put(g, box(0.75, 0.85, 0.5, 0.2), WHITE(), [0, 1.2, 0]);
      put(g, ball(0.38, 18, 14), WHITE(), [0, 1.98, 0]);
      put(g, ball(0.28, 16, 12), paint('#27325c', { rough: 0.05, metal: 0.6 }), [0, 1.98, 0.17]);
      for (const s of [-0.52, 0.52]) put(g, box(0.22, 0.75, 0.24, 0.09), WHITE(), [s, 1.25, 0], [0, 0, s * 0.4]);
      block(x, z, 0.5);
    }, 3.9);
  }

  // ---------- Le fond des mers de la pieuvre ----------
  {
    const t = THEMES.pieuvre;
    floor(root, t, FLOORS.pieuvre);
    around(t, 14, 15.4, (x, z, a, i) => {
      const color = paint(['#ff7a8a', '#ff9d3f', '#c06bd8', '#ffd04a'][i % 4], { rough: 0.6 });
      const branch = (from, dir, len, depth) => {
        const to = [from[0] + dir[0] * len, from[1] + dir[1] * len, from[2] + dir[2] * len];
        beam(still, from, to, 0.05 + depth * 0.05, color, 6);
        if (!depth) return put(still, ball(0.12, 8, 6), color, to);
        for (const s of [-1, 1]) branch(to, [dir[0] + s * 0.55 + between(-0.2, 0.2), dir[1] * 0.85, dir[2] + between(-0.5, 0.5)], len * 0.78, depth - 1);
      };
      if (i % 3 === 2) rock(x, z, between(0.45, 0.8));
      else { branch([x, 0, z], [0, 1, 0], between(0.6, 1), 2); block(x, z, 0.45, 1.2); }
    }, 0.1);
    around(t, 5, 16.2, (x, z, a, i) => {
      put(still, cyl(0.05, 0.07, 2.6, 8), DARK(), [x, 1.3, z]);
      const fish = group(moving, x, 2.9, z, facing(t, x, z) + Math.PI / 2);
      const color = paint(['#ff7a45', '#3f9bd8', '#ffc531', '#2fbf6a', '#ff5d97'][i % 5], { rough: 0.3 });
      put(fish, ball(0.62, 18, 14), color, [0, 0, 0], null, [1.35, 0.85, 0.55]);
      put(fish, cone(0.45, 0.7, 12).rotateZ(-Math.PI / 2), color, [-1.1, 0, 0]);
      for (const s of [-0.34, 0.34]) { put(fish, ball(0.13, 10, 8), WHITE(), [0.45, 0.14, s]); put(fish, ball(0.06, 8, 6), DARK(), [0.5, 0.14, s * 1.28]); }
      bake(fish);
      block(x, z, 0.2);
      updaters.push((dt, time) => (fish.position.y = 2.9 + Math.sin(time * 1.5 + i * 2) * 0.3));
    }, 0.75);
    // Des bulles qui montent.
    const bubbles = Array.from({ length: 36 }, (_, i) => {
      const a = (i / 36) * Math.PI * 2;
      const b = put(moving, ball(0.14, 10, 8), paint('#d6f6ff', { rough: 0.02, metal: 0.5 }), [t.x + Math.cos(a) * 14.6, 0, t.z + Math.sin(a) * 14.6]);
      b.castShadow = false;
      return b;
    });
    updaters.push((dt, time) => bubbles.forEach((b, i) => {
      const k = (time * 0.22 + i * 0.37) % 1;
      b.position.y = k * 4.5;
      b.scale.setScalar(0.5 + k);
    }));
  }

  // ---------- Le village de la mine d'or ----------
  {
    const t = THEMES.mine;
    floor(root, t, FLOORS.mine, 0.046);
    const cactus = (x, z, h) => {
      const green = paint('#3f8a4a', { rough: 0.9 });
      put(still, cyl(0.28, 0.32, h, 10), green, [x, h / 2, z]);
      put(still, ball(0.28, 10, 8), green, [x, h, z]);
      for (const [s, at] of [[-1, 0.45], [1, 0.62]]) {
        beam(still, [x, h * at, z], [x + s * 0.7, h * at, z], 0.17, green, 8);
        beam(still, [x + s * 0.7, h * at, z], [x + s * 0.7, h * at + h * 0.3, z], 0.17, green, 8);
        put(still, ball(0.17, 8, 6), green, [x + s * 0.7, h * at + h * 0.3, z]);
      }
      block(x, z, 0.5);
    };
    for (const [dx, dz, h] of [[-39.5, -18, 2.6], [-39, -4, 3.4], [-39.5, 14, 2.2], [-22, 21.5, 3], [6, 21.6, 2.4], [39.5, 16, 3.2], [39, -2, 2.3], [38.5, -19, 3.1]]) {
      if (free(t.x + dx, t.z + dz, 0.8)) cactus(t.x + dx, t.z + dz, h);
    }
    // La clôture du corral, ouverte devant le quai.
    for (let dx = -40; dx <= 40; dx += 2.5) {
      for (const dz of [-22.4, 22.4]) {
        if (dz < 0 && dx > -24 && dx < 12) continue;
        const x = t.x + dx, z = t.z + dz;
        if (!free(x, z, 0.2)) continue;
        put(still, box(0.18, 1.1, 0.18, 0.03), WOOD(), [x, 0.55, z]);
        if (dx < 40 && free(x + 1.25, z, 0.2)) {
          for (const y of [0.5, 0.92]) put(still, box(2.5, 0.1, 0.08), WOOD(), [x + 1.25, y, z]);
          block(x + 1.25, z, 0.3, 1.15);
        }
        block(x, z, 0.25, 1.15);
      }
    }
    // Le château d'eau, le saloon et des wagonnets d'or.
    const tower = [t.x + 34, t.z + 19];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(still, [tower[0] + sx * 1.4, 0, tower[1] + sz * 1.4], [tower[0] + sx * 0.9, 4.6, tower[1] + sz * 0.9], 0.13, WOOD(), 8);
    put(still, cyl(1.7, 1.7, 2.4, 18), WOOD(), [tower[0], 5.8, tower[1]]);
    put(still, cone(1.95, 1.2, 18), paint('#8a3b2a', { rough: 0.8 }), [tower[0], 7.6, tower[1]]);
    block(tower[0], tower[1], 1.8);
    const saloon = [t.x - 33, t.z - 20];
    if (free(saloon[0], saloon[1], 3)) {
      put(still, box(7, 3.4, 2.6, 0.1), paint('#c9764a', { rough: 0.85 }), [saloon[0], 1.7, saloon[1]]);
      put(still, box(7.4, 1.5, 0.3, 0.06), WOOD(), [saloon[0], 4.1, saloon[1] - 1.2]);
      put(still, box(7.6, 0.18, 1.4, 0.05), WOOD(), [saloon[0], 2.75, saloon[1] - 1.9]);
      for (const s of [-3.5, 0, 3.5]) put(still, cyl(0.1, 0.1, 2.7, 8), WOOD(), [saloon[0] + s, 1.35, saloon[1] - 2.45]);
      for (const s of [-2.2, 2.2]) put(still, box(1.3, 1.1, 0.1, 0.04), glow('#ffd98a', 0.4, 2), [saloon[0] + s, 1.6, saloon[1] - 1.34]);
      put(still, box(1.2, 1.5, 0.12, 0.04), DARK(), [saloon[0], 0.75, saloon[1] - 1.34]);
      const title = board('Saloon', '#8a3b2a', 4, 0.95);
      title.position.set(saloon[0], 4.15, saloon[1] - 1.38);
      title.rotation.y = Math.PI;
      root.add(title);
      solids.push({ x: saloon[0], z: saloon[1], hw: 3.6, hd: 1.4, tall: 5 });
    }
    for (const [dx, dz] of [[17, -20], [21, -20.4], [-27, 20.6], [26, 20.8]]) {
      const x = t.x + dx, z = t.z + dz;
      if (!free(x, z, 1)) continue;
      put(still, box(1.5, 0.7, 1, 0.12), DARK(), [x, 0.72, z]);
      for (const sx of [-0.55, 0.55]) for (const sz of [-0.5, 0.5]) put(still, cyl(0.26, 0.26, 0.12, 14).rotateX(Math.PI / 2), STONE(), [x + sx, 0.28, z + sz]);
      for (let i = 0; i < 9; i++) put(still, ball(0.22, 6, 5), GOLD(), [x + between(-0.5, 0.5), 1.1 + between(0, 0.16), z + between(-0.3, 0.3)]);
      block(x, z, 0.85, 1);
    }
  }

  // ---------- Les places des trois géantes ----------
  for (const wheel of WHEELS.slice(3)) {
    const t = { x: wheel.x, z: wheel.z, r: wheel.deck };
    floor(root, t, (g, W, H) => FLOORS.wheel(g, W, H, wheel.color), 0.05);
    const ry = Math.atan2(-wheel.x, -wheel.z);
    // Le grand portique d'entrée, face au parc.
    const d = wheel.deck - 0.6, gx = wheel.x + Math.sin(ry) * d, gz = wheel.z + Math.cos(ry) * d;
    const side = [Math.cos(ry), -Math.sin(ry)];
    const half = 3.6 + wheel.R * 0.05;
    const trim = paint(wheel.color, { rough: 0.4 });
    for (const s of [-half, half]) {
      const x = gx + side[0] * s, z = gz + side[1] * s;
      put(still, cyl(0.45, 0.55, 5.4, 14), trim, [x, 2.7, z]);
      put(still, ball(0.6, 18, 14), GOLD(), [x, 5.8, z]);
      block(x, z, 0.6);
    }
    const plate = board(wheel.name, wheel.color, half * 2 - 0.4, 1.3 + wheel.R * 0.008);
    plate.position.set(gx, 5, gz);
    plate.rotation.y = ry;
    const back = plate.clone();
    back.rotation.y += Math.PI;
    root.add(plate, back);
    for (const p of swag([gx - side[0] * half, 5.9, gz - side[1] * half], [gx + side[0] * half, 5.9, gz + side[1] * half], 30, 0.6)) bulbs.push(p);
    around(t, 14, wheel.deck - 1.2, (x, z, a, i) => { if (i % 2) lantern(x, z); else planter(x, z, wheel.color); }, 0.2, 0.7);
    // Des lucioles qui flottent autour de la place.
    const flies = Array.from({ length: 24 }, () => {
      const a = rand() * Math.PI * 2, r = between(wheel.deck * 0.55, wheel.deck + 3);
      const f = put(moving, ball(0.09, 6, 4), glow(pick(['#fff1a8', '#b8ffd0', '#ffd0f0']), 1.2, 3), [wheel.x + Math.cos(a) * r, 2, wheel.z + Math.sin(a) * r]);
      f.castShadow = false;
      return { f, x: f.position.x, z: f.position.z, y: between(1.4, 5), p: rand() * 9 };
    });
    updaters.push((dt, time) => flies.forEach((o) => o.f.position.set(o.x + Math.sin(time * 0.7 + o.p) * 1.4, o.y + Math.sin(time * 1.1 + o.p * 2) * 0.6, o.z + Math.cos(time * 0.5 + o.p) * 1.4)));
  }

  // ---------- La grande boucle cyclable ----------
  {
    const curve = new THREE.CatmullRomCurve3(CYCLEWAY.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
    const length = curve.getLength();
    const lane = mat('#2f9e78', { realColor: '#2e6b56', rough: 0.85 });
    const line = mat('#fbf6ee', { realColor: '#d8d4cc', rough: 0.85 });
    mesh(ribbon(curve, Math.round(length / 2.5), -CYCLE_HALF, CYCLE_HALF, 0.066, 6), lane, { parent: root, cast: false });
    for (const s of [-1, 1]) mesh(ribbon(curve, Math.round(length / 2.5), s * CYCLE_HALF - 0.09, s * CYCLE_HALF + 0.09, 0.074, 6), line, { parent: root, cast: false });
    const p = new THREE.Vector3(), tan = new THREE.Vector3();
    for (let d = 1; d < length; d += 3.4) {
      curve.getPointAt(d / length, p);
      curve.getTangentAt(d / length, tan);
      put(still, box(0.13, 0.012, 1.5, 0.004), WHITE(), [p.x, 0.074, p.z], [0, Math.atan2(tan.x, tan.z), 0]);
    }
    // Des vélos peints sur la piste, et des réverbères sur le côté.
    const icon = canvasTexture(256, 256, (g) => {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 14;
      g.lineCap = g.lineJoin = 'round';
      for (const x of [62, 194]) { g.beginPath(); g.arc(x, 165, 46, 0, Math.PI * 2); g.stroke(); }
      g.beginPath();
      g.moveTo(62, 165); g.lineTo(108, 95); g.lineTo(170, 95); g.lineTo(128, 165); g.closePath();
      g.moveTo(170, 95); g.lineTo(194, 165); g.moveTo(108, 95); g.lineTo(100, 72); g.moveTo(86, 72); g.lineTo(118, 72);
      g.moveTo(170, 95); g.lineTo(162, 64); g.lineTo(188, 58);
      g.stroke();
    });
    const painted = new THREE.MeshBasicMaterial({ map: icon, transparent: true, depthWrite: false, opacity: 0.85 });
    for (let d = 8; d < length; d += 24) {
      curve.getPointAt(d / length, p);
      curve.getTangentAt(d / length, tan);
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2), painted);
      mark.position.set(p.x, 0.08, p.z);
      mark.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2;
      root.add(mark);
    }
    for (let d = 4; d < length; d += 17) {
      curve.getPointAt(d / length, p);
      curve.getTangentAt(d / length, tan);
      const x = p.x - tan.z * (CYCLE_HALF + 1), z = p.z + tan.x * (CYCLE_HALF + 1);
      if (!free(x, z, 0.3)) continue;
      put(still, cyl(0.06, 0.09, 3.1, 8), DARK(), [x, 1.55, z]);
      put(still, ball(0.24), glow('#d9ffe8', 0.3, 2.2), [x, 3.25, z]);
      block(x, z, 0.16);
    }
  }

  lamps(still, bulbs);
  bakeByArea(still);
  return {
    update(dt, time, player) {
      for (const run of updaters) run(dt, time, player);
    },
  };
}
