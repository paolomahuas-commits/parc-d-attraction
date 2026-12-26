// Le dallage de la fête foraine : au milieu des briques en chevrons, de chaque côté des pavés en
// éventail, puis une bordure de grandes dalles. La tuile couvre 16,4 m de large sur 8,2 m de long.
import { THREE, mesh, mat, rng, canvasTexture } from '../core.js';

const WIDE = 16.4, LONG = 8.2, W = 2048, H = 1024, M = W / WIDE;

const PALETTES = {
  toon: {
    brick: ['#e0795a', '#ea8a66', '#d96f52', '#f09a72'], brickGap: '#a4503c',
    fan: ['#eccf9f', '#e4bd8c', '#f3dcb4', '#dcb091', '#e9c6a4'], fanGap: '#b0926f',
    trim: ['#fff0cc', '#f9e6bb'], slab: ['#e9dcc0', '#dfd0b0', '#f2e8d2'], slabGap: '#a8977a', soldier: ['#b9684f', '#a85a44'],
  },
  real: {
    brick: ['#a9573f', '#b86a4c', '#98492f', '#c07c58', '#8f4a39'], brickGap: '#5d3224',
    fan: ['#bda183', '#ab8d70', '#cab093', '#9c8069', '#b59a88', '#c2a27c'], fanGap: '#6a5844',
    trim: ['#d9caa8', '#cfbe99'], slab: ['#bdb09a', '#ada08a', '#c9bda8'], slabGap: '#756a58', soldier: ['#7c4636', '#6c3b2e'],
  },
};

function paint(p) {
  const r = rng(1889), pick = (list) => list[Math.floor(r() * list.length)];
  return (g) => {
    const stone = (x, y, w, h, color, round = 5) => {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, round);
      g.fill();
    };
    // Les éventails : des arcs de petits pavés, rangée après rangée.
    g.fillStyle = p.fanGap;
    g.fillRect(0, 0, W, H);
    const R = H / 10, ring = R / 4.5;
    // Des rangées serrées : chacune recouvre le bas de la précédente, seuls les éventails restent.
    for (let row = -3; row <= 23; row++) {
      // La même graine d'une tuile à l'autre : le motif se raccorde sans couture.
      const seed = rng(300 + (((row % 20) + 20) % 20));
      const cy = (row * R) / 2 + R / 2;
      for (let cx = (row & 1 ? R : 0) - 2 * R; cx < W + 2 * R; cx += 2 * R) {
        g.fillStyle = p.fanGap;
        g.beginPath();
        g.arc(cx, cy, R * 1.04, 0, Math.PI * 2);
        g.fill();
        for (let out = R; out > ring * 0.6; out -= ring) {
          const n = Math.max(3, Math.round((Math.PI * out) / (ring * 1.15)));
          const inner = Math.max(2, out - ring + 3);
          for (let i = 0; i < n * 2; i++) {
            const a0 = (i / n) * Math.PI + Math.PI, a1 = ((i + 1) / n) * Math.PI + Math.PI;
            g.fillStyle = p.fan[Math.floor(seed() * p.fan.length)];
            g.beginPath();
            g.arc(cx, cy, out - 1.5, a0 + 1.5 / out, a1 - 1.5 / out);
            g.arc(cx, cy, inner, a1 - 1.5 / inner, a0 + 1.5 / inner, true);
            g.fill();
          }
        }
      }
    }
    const band = (from, to, draw) => {
      for (const s of [-1, 1]) {
        const a = W / 2 + s * from * M, b = W / 2 + s * to * M;
        draw(Math.min(a, b), Math.abs(b - a));
      }
    };
    // La bordure de grandes dalles, et un rang de briques debout.
    band(7, 8.2, (x, w) => {
      g.fillStyle = p.slabGap;
      g.fillRect(x, 0, w, H);
      for (let j = 0; j < 7; j++) stone(x, (j * H) / 7, w, H / 7, pick(p.slab), 8);
    });
    band(6.72, 7, (x, w) => {
      g.fillStyle = p.brickGap;
      g.fillRect(x, 0, w, H);
      for (let j = 0; j < 40; j++) stone(x, (j * H) / 40, w, H / 40, p.soldier[j & 1], 3);
    });
    // L'allée centrale en chevrons, bordée de pierre claire.
    const mid = 2.05 * M, cell = H / 40;
    g.fillStyle = p.brickGap;
    g.fillRect(W / 2 - mid, 0, mid * 2, H);
    g.save();
    g.beginPath();
    g.rect(W / 2 - mid, 0, mid * 2, H);
    g.clip();
    const cols = Math.ceil((mid * 2) / cell) + 2;
    for (let j = -2; j < 41; j++) {
      const seed = rng(900 + (((j % 40) + 40) % 40));
      for (let i = -2; i < cols; i++) {
        const k = (((i - j) % 4) + 4) % 4, x = W / 2 - mid + i * cell, y = j * cell, color = p.brick[Math.floor(seed() * p.brick.length)];
        if (k === 0) stone(x, y, cell * 2, cell, color, 4);
        else if (k === 3) stone(x, y, cell, cell * 2, color, 4);
      }
    }
    g.restore();
    band(2.05, 2.34, (x, w) => {
      g.fillStyle = p.slabGap;
      g.fillRect(x, 0, w, H);
      for (let j = 0; j < 10; j++) stone(x, (j * H) / 10, w, H / 10, p.trim[j & 1], 4);
    });
    // Quelques nuances, pour que la pierre ne paraisse pas neuve.
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(60,35,20,0.10)' : 'rgba(255,240,215,0.12)';
      const x = r() * W, y = 6 + r() * (H - 16);
      g.fillRect(x, y, 2 + r() * 5, 2 + r() * 4);
    }
  };
}

export function paveMidway(parent, z0, z1) {
  const long = z0 - z1 - 1;
  const texture = (p) => {
    const t = canvasTexture(W, H, paint(p), [1, long / LONG]);
    t.anisotropy = 8;
    return t;
  };
  const pair = mat('#ffffff', { map: texture(PALETTES.toon), realMap: texture(PALETTES.real), realColor: '#ffffff', rough: 0.88 });
  for (const m of [pair.toon, pair.real]) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  mesh(new THREE.PlaneGeometry(WIDE, long).rotateX(-Math.PI / 2), pair, { parent, pos: [0, 0.052, (z0 + z1) / 2], cast: false });
}
