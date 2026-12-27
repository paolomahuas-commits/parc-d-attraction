// De quoi faire peur : des murs peints à la lueur des bougies (ils restent visibles dans le noir),
// des créatures qui bondissent, et l'éclair qui accompagne chaque sursaut.
import { THREE, mat, canvasTexture, rng } from '../core.js';
import { comfort } from '../confort.js';
import { glow, ball, cone, ring, beam } from '../park/kit.js';
import { paint, box, cyl, put, group, bake, white, dark, wood, stone, gold, chrome } from './outils.js';

// ---------- Les matières peintes ----------
// Une surface qui n'attend rien du soleil : on la voit telle qu'elle est peinte.
export function selfLit(texture, strength = 0.9, extra = {}) {
  const pair = mat('#000000', extra);
  for (const m of [pair.toon, pair.real]) {
    m.color.set('#000000');
    m.emissive = new THREE.Color('#ffffff');
    m.emissiveMap = texture;
    m.emissiveIntensity = strength;
    if (extra.transparent) Object.assign(m, { map: texture, transparent: true, depthWrite: false, opacity: extra.opacity ?? 1 });
  }
  return pair;
}

// Des halos de bougie peints par-dessus le décor, puis l'ombre qui retombe du plafond.
function candlelight(g, w, h, r, spots = 2) {
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < spots; i++) {
    const x = w * ((i + 0.5) / spots) + (r() - 0.5) * w * 0.12, y = h * (0.45 + r() * 0.2);
    const light = g.createRadialGradient(x, y, 4, x, y, h * 0.75);
    light.addColorStop(0, 'rgba(150, 84, 30, 0.6)');
    light.addColorStop(0.4, 'rgba(90, 44, 20, 0.28)');
    light.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
  }
  g.globalCompositeOperation = 'source-over';
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  shade.addColorStop(0.35, 'rgba(0, 0, 0, 0.25)');
  shade.addColorStop(0.8, 'rgba(0, 0, 0, 0.1)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
}

function cracks(g, r, x, y, length, color = 'rgba(0, 0, 0, 0.75)') {
  g.strokeStyle = color;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0, a = r() * 6.3; i < 7; i++) {
    a += (r() - 0.5) * 1.5;
    x += Math.cos(a) * length * 0.16;
    y += Math.abs(Math.sin(a)) * length * 0.16;
    g.lineTo(x, y);
    if (r() < 0.35) (g.lineTo(x + (r() - 0.5) * 24, y + r() * 18), g.moveTo(x, y));
  }
  g.stroke();
}

function web(g, x, y, size, from, to, alpha = 0.5) {
  g.strokeStyle = `rgba(214, 222, 240, ${alpha})`;
  g.lineWidth = 1.2;
  const spokes = 7;
  const angle = (i) => from + ((to - from) * i) / (spokes - 1);
  for (let i = 0; i < spokes; i++) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(angle(i)) * size, y + Math.sin(angle(i)) * size);
    g.stroke();
  }
  for (let d = size * 0.18; d < size; d += size * 0.14) {
    g.beginPath();
    for (let i = 0; i < spokes; i++) {
      const px = x + Math.cos(angle(i)) * d, py = y + Math.sin(angle(i)) * d;
      if (!i) g.moveTo(px, py);
      else g.quadraticCurveTo(x + Math.cos(angle(i - 0.5)) * d * 0.86, y + Math.sin(angle(i - 0.5)) * d * 0.86, px, py);
    }
    g.stroke();
  }
}

// Un mur de vieilles pierres, moussu et fendu.
// « light » : la même pierre vue dehors, au grand jour.
export const stoneTexture = (seed = 3, candles = true, light = 0) => canvasTexture(768, 384, (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = light ? '#433a58' : '#0d0a12';
  g.fillRect(0, 0, w, h);
  for (let row = 0; row < 8; row++) {
    for (let x = -(row % 2) * 40; x < w; ) {
      const len = 66 + r() * 70, tone = 30 + r() * 30 + light;
      g.fillStyle = `rgb(${tone + 10}, ${tone + 4}, ${tone + 22})`;
      g.beginPath();
      g.roundRect(x + 3, row * 48 + 3, len - 6, 42, 10);
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.07)';
      g.fillRect(x + 10, row * 48 + 7, len - 24, 5);
      for (let k = 0; k < 14; k++) (g.fillStyle = `rgba(0, 0, 0, ${r() * 0.4})`), g.fillRect(x + r() * len, row * 48 + r() * 44, 3, 3);
      x += len;
    }
  }
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${40 + r() * 30}, ${90 + r() * 50}, 60, ${0.12 + r() * 0.2})`;
    g.beginPath();
    g.ellipse(r() * w, h - r() * r() * h * 0.5, 3 + r() * 12, 2 + r() * 7, r() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 7; i++) cracks(g, r, r() * w, r() * h * 0.6, 90);
  if (candles) candlelight(g, w, h, r, 2);
  web(g, 0, 0, 130, 0, Math.PI / 2, 0.45);
  web(g, w, 0, 110, Math.PI / 2, Math.PI, 0.4);
}, [1, 1]);

// Un papier peint passé, déchiré, griffé.
export const paperTexture = (seed = 5, ground = '#3a1a2a') => canvasTexture(768, 384, (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = ground;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255, 210, 170, 0.11)';
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 13; col++) {
      const x = col * 64 + (row % 2) * 32, y = row * 44 + 14;
      g.beginPath();
      g.moveTo(x, y - 14);
      g.quadraticCurveTo(x + 6, y - 4, x + 14, y);
      g.quadraticCurveTo(x + 6, y + 4, x, y + 16);
      g.quadraticCurveTo(x - 6, y + 4, x - 14, y);
      g.quadraticCurveTo(x - 6, y - 4, x, y - 14);
      g.fill();
      g.fillRect(x - 2, y + 18, 4, 8);
    }
  }
  for (let x = 32; x < w; x += 64) (g.fillStyle = 'rgba(0, 0, 0, 0.22)'), g.fillRect(x - 1, 0, 3, h);
  // Le papier arraché laisse voir le plâtre.
  for (let i = 0; i < 4; i++) {
    const x = r() * w, y = r() * h * 0.7;
    g.fillStyle = '#6b5f55';
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 1; k < 8; k++) g.lineTo(x + Math.cos(k * 0.9) * (20 + r() * 40), y + Math.sin(k * 0.9) * (16 + r() * 46));
    g.fill();
    cracks(g, r, x, y, 60);
  }
  // Trois coups de griffes.
  for (let i = 0; i < 2; i++) {
    const x = w * (0.2 + 0.6 * r()), y = h * (0.25 + r() * 0.3);
    g.strokeStyle = 'rgba(8, 2, 4, 0.9)';
    g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      g.lineWidth = 5 - Math.abs(k - 1);
      g.beginPath();
      g.moveTo(x + k * 18, y);
      g.quadraticCurveTo(x + k * 18 + 24, y + 40, x + k * 18 + 30, y + 92);
      g.stroke();
    }
  }
  // Le lambris du bas.
  g.fillStyle = '#1d0f0c';
  g.fillRect(0, h - 90, w, 90);
  for (let x = 0; x < w; x += 96) (g.strokeStyle = '#43241a'), (g.lineWidth = 4), g.strokeRect(x + 10, h - 76, 76, 62);
  g.fillStyle = '#5a3420';
  g.fillRect(0, h - 94, w, 7);
  candlelight(g, w, h, r, 2);
  web(g, w * 0.5, 0, 80, 0.2, Math.PI - 0.2, 0.35);
}, [1, 1]);

// Le plancher : lames disjointes, clous, taches, et un vieux tapis.
export const plankTexture = (seed = 9, carpet = true) => canvasTexture(512, 512, (g, w, h) => {
  const r = rng(seed);
  for (let i = 0; i < 12; i++) {
    const tone = 26 + r() * 22;
    g.fillStyle = `rgb(${tone + 24}, ${tone + 6}, ${tone})`;
    g.fillRect(0, i * (h / 12), w, h / 12 - 2);
    for (let k = 0; k < 26; k++) (g.fillStyle = `rgba(0, 0, 0, ${0.1 + r() * 0.3})`), g.fillRect(r() * w, i * (h / 12) + r() * 36, 20 + r() * 70, 1.5);
    for (const x of [r() * w, r() * w]) (g.fillStyle = '#0b0705'), g.fillRect(x, i * (h / 12) + 8, 4, 4);
  }
  if (carpet) {
    g.fillStyle = '#4a0f18';
    g.fillRect(w * 0.3, 0, w * 0.4, h);
    g.strokeStyle = '#a8813a';
    g.lineWidth = 6;
    g.strokeRect(w * 0.33, -8, w * 0.34, h + 16);
    for (let y = 20; y < h; y += 64) {
      g.fillStyle = 'rgba(190, 150, 70, 0.4)';
      g.beginPath();
      g.moveTo(w * 0.5, y - 20);
      g.lineTo(w * 0.57, y);
      g.lineTo(w * 0.5, y + 20);
      g.lineTo(w * 0.43, y);
      g.fill();
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * w, y = r() * h, big = 14 + r() * 40;
    const stain = g.createRadialGradient(x, y, 2, x, y, big);
    stain.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    stain.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = stain;
    g.fillRect(x - big, y - big, big * 2, big * 2);
  }
  g.fillStyle = 'rgba(0, 0, 10, 0.34)';
  g.fillRect(0, 0, w, h);
}, [1, 1]);

const face = (g, x, y, s, skull) => {
  g.fillStyle = skull ? '#d9d4c0' : '#d8b89c';
  g.beginPath();
  g.ellipse(x, y, 44 * s, 56 * s, 0, 0, 7);
  g.fill();
  for (const side of [-1, 1]) {
    g.fillStyle = skull ? '#0b0508' : '#2a1b1b';
    g.beginPath();
    g.ellipse(x + side * 17 * s, y - 8 * s, (skull ? 13 : 7) * s, (skull ? 15 : 5) * s, 0, 0, 7);
    g.fill();
    if (skull) {
      g.fillStyle = '#ff2a20';
      g.beginPath();
      g.arc(x + side * 17 * s, y - 8 * s, 5 * s, 0, 7);
      g.fill();
    }
  }
  g.strokeStyle = '#3a1a1a';
  g.lineWidth = 3 * s;
  g.beginPath();
  if (skull) {
    g.moveTo(x - 24 * s, y + 28 * s);
    g.lineTo(x + 24 * s, y + 28 * s);
    for (let k = -20; k <= 20; k += 8) (g.moveTo(x + k * s, y + 20 * s), g.lineTo(x + k * s, y + 38 * s));
  } else g.arc(x, y + 34 * s, 14 * s, Math.PI * 1.15, Math.PI * 1.85);
  g.stroke();
};

// Un portrait d'ancêtre… et ce qu'il devient quand on s'approche.
export const portraitTexture = (skull, seed = 1) => canvasTexture(256, 320, (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = skull ? '#1a0508' : '#1c2a30';
  g.fillRect(0, 0, w, h);
  g.fillStyle = skull ? '#1c060c' : ['#3a1c3a', '#1c3a2c', '#3a2a14'][seed % 3];
  g.beginPath();
  g.moveTo(40, h);
  g.quadraticCurveTo(60, 190, w / 2, 190);
  g.quadraticCurveTo(w - 60, 190, w - 40, h);
  g.fill();
  if (!skull) {
    g.fillStyle = '#241512';
    g.beginPath();
    g.ellipse(w / 2, 108, 60, 66, 0, 0, 7);
    g.fill();
  }
  face(g, w / 2, 128, 1.1, skull);
  g.fillStyle = 'rgba(0, 0, 0, 0.3)';
  for (let i = 0; i < 700; i++) g.fillRect(r() * w, r() * h, 2, 2);
  g.strokeStyle = '#a8813a';
  g.lineWidth = 18;
  g.strokeRect(9, 9, w - 18, h - 18);
  g.strokeStyle = '#5a4018';
  g.lineWidth = 4;
  g.strokeRect(20, 20, w - 40, h - 40);
});

// Le visage pâle qui monte dans le miroir.
export const phantomTexture = () => canvasTexture(256, 320, (g, w, h) => {
  const halo = g.createRadialGradient(w / 2, 140, 20, w / 2, 160, 150);
  halo.addColorStop(0, 'rgba(190, 220, 255, 0.95)');
  halo.addColorStop(1, 'rgba(60, 90, 160, 0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#0a0a14';
  g.beginPath();
  g.moveTo(56, h);
  g.quadraticCurveTo(30, 40, w / 2, 40);
  g.quadraticCurveTo(w - 30, 40, w - 56, h);
  g.fill();
  g.fillStyle = '#dfeaff';
  g.beginPath();
  g.ellipse(w / 2, 150, 50, 74, 0, 0, 7);
  g.fill();
  g.fillStyle = '#05040a';
  for (const s of [-1, 1]) (g.beginPath(), g.ellipse(w / 2 + s * 22, 130, 14, 20, s * 0.2, 0, 7), g.fill());
  g.beginPath();
  g.ellipse(w / 2, 188, 15, 28, 0, 0, 7);
  g.fill();
});

// Une fenêtre sur la nuit : la lune, des branches nues, une chauve-souris.
export const moonTexture = () => canvasTexture(256, 320, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#10204a');
  sky.addColorStop(1, '#3a2c66');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#f4f0d0';
  g.beginPath();
  g.arc(170, 92, 46, 0, 7);
  g.fill();
  g.strokeStyle = '#05040c';
  g.lineCap = 'round';
  const branch = (x, y, a, len, width) => {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x2, y2);
    g.stroke();
    if (width > 2) (branch(x2, y2, a - 0.6, len * 0.72, width * 0.66), branch(x2, y2, a + 0.45, len * 0.66, width * 0.6));
  };
  branch(20, h, -1.35, 100, 14);
  g.fillStyle = '#05040c';
  g.beginPath();
  g.moveTo(128, 120);
  g.quadraticCurveTo(150, 96, 172, 112);
  g.lineTo(178, 102);
  g.lineTo(184, 112);
  g.quadraticCurveTo(208, 96, 228, 120);
  g.quadraticCurveTo(204, 114, 196, 132);
  g.quadraticCurveTo(178, 118, 162, 132);
  g.quadraticCurveTo(152, 114, 128, 120);
  g.fill();
  g.strokeStyle = '#1a1020';
  g.lineWidth = 14;
  g.strokeRect(0, 0, w, h);
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(w / 2, 0);
  g.lineTo(w / 2, h);
  g.moveTo(0, h / 2);
  g.lineTo(w, h / 2);
  g.stroke();
});

const webTexture = () => canvasTexture(256, 256, (g) => web(g, 0, 0, 250, 0, Math.PI / 2, 0.85));
const mistTexture = () => canvasTexture(256, 256, (g, w, h) => {
  const r = rng(12);
  for (let i = 0; i < 70; i++) {
    const x = 30 + r() * (w - 60), y = 30 + r() * (h - 60), s = 14 + r() * 30;
    const puff = g.createRadialGradient(x, y, 1, x, y, s);
    puff.addColorStop(0, 'rgba(150, 255, 190, 0.22)');
    puff.addColorStop(1, 'rgba(150, 255, 190, 0)');
    g.fillStyle = puff;
    g.fillRect(x - s, y - s, s * 2, s * 2);
  }
});

// Un pan de mur peint, vu d'un seul côté : de (x0, z0) à (x1, z1), tourné vers « facing ».
export function lining(parent, pair, x0, z0, x1, z1, height, facing, tile = 4.8, y = 0) {
  const length = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.PlaneGeometry(length, height);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (length / tile));
  const m = put(parent, g, pair, [(x0 + x1) / 2, y + height / 2, (z0 + z1) / 2], [0, facing, 0]);
  return m;
}

// Un sol peint, d'un seul tenant.
export function ground(parent, pair, x0, z0, x1, z1, y, tile = 5) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) (uv.setX(i, uv.getX(i) * ((x1 - x0) / tile)), uv.setY(i, uv.getY(i) * ((z1 - z0) / tile)));
  return put(parent, g, pair, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
}

// ---------- Le petit mobilier macabre ----------
export function decor() {
  const webPair = selfLit(webTexture(), 0.55, { transparent: true, side: THREE.DoubleSide });
  const mistPair = selfLit(mistTexture(), 0.3, { transparent: true, opacity: 0.6 });
  return {
    cobweb(parent, x, y, z, ry, size = 1.2) {
      const m = put(parent, new THREE.PlaneGeometry(size, size), webPair, [x, y, z], [0, ry, 0]);
      m.castShadow = false;
      return m;
    },
    mist(parent, x, y, z, size = 4) {
      const m = put(parent, new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), mistPair, [x, y, z]);
      m.castShadow = false;
      return m;
    },
    candle(parent, x, y, z, tall = 0.3) {
      put(parent, cyl(0.045, 0.055, tall, 8), white(), [x, y + tall / 2, z]);
      put(parent, ball(0.05, 8, 6), glow('#ffb03a', 2.4, 3.2), [x, y + tall + 0.07, z], null, [0.75, 1.7, 0.75]);
    },
    coffin(parent, x, y, z, ry = 0, open = false) {
      const g = group(parent, x, y, z, ry);
      const shape = new THREE.Shape();
      [[-0.3, -1], [0.3, -1], [0.52, 0.45], [0.3, 1], [-0.3, 1], [-0.52, 0.45]].forEach(([px, py], i) => (i ? shape.lineTo(px, py) : shape.moveTo(px, py)));
      const body = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false });
      put(g, body, paint('#3a1f16', { rough: 0.5 }), [0, 1, -0.2]);
      const lid = group(g, -0.52, 1, 0.2);
      const top = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
      put(lid, top, paint('#4a2a1c', { rough: 0.4 }), [0.52, 0, 0]);
      put(lid, box(0.08, 0.8, 0.03), gold(), [0.52, 0.15, 0.1]);
      put(lid, box(0.42, 0.08, 0.03), gold(), [0.52, 0.32, 0.1]);
      if (open) lid.rotation.y = -1.8;
      return { g, lid };
    },
    tombstone(parent, x, z, ry = 0, h = 0.9) {
      const g = group(parent, x, 0, z, ry);
      g.rotation.z = (Math.sin(x * 7 + z) * 0.14);
      put(g, box(0.62, h, 0.16, 0.05), paint('#6a6a7a', { rough: 1 }), [0, h / 2, 0]);
      put(g, cyl(0.31, 0.31, 0.16, 20, 1).rotateX(Math.PI / 2), paint('#6a6a7a', { rough: 1 }), [0, h, 0]);
      put(g, box(0.09, 0.42, 0.03), dark(), [0, h * 0.86, 0.09]);
      put(g, box(0.28, 0.08, 0.03), dark(), [0, h * 0.94, 0.09]);
      put(g, ball(0.45, 10, 8), paint('#2a1d14', { rough: 1 }), [0, 0, 0.4], null, [1, 0.25, 1.4]);
      return g;
    },
    skull(parent, x, y, z, s = 1, eyes = '#ff4a3a') {
      const g = group(parent, x, y, z);
      g.scale.setScalar(s);
      put(g, ball(0.2, 16, 12), paint('#e8e2cc', { rough: 0.7 }), [0, 0, 0], null, [1, 1.05, 1]);
      put(g, box(0.2, 0.12, 0.14, 0.04), paint('#e8e2cc', { rough: 0.7 }), [0, -0.19, 0.05]);
      for (const sx of [-0.075, 0.075]) {
        put(g, ball(0.058, 10, 8), dark(), [sx, 0, 0.165]);
        put(g, ball(0.026, 8, 6), glow(eyes, 2.2, 3), [sx, 0, 0.212]);
      }
      for (let i = -2; i <= 2; i++) put(g, box(0.012, 0.075, 0.02), dark(), [i * 0.035, -0.19, 0.125]);
      put(g, cone(0.032, 0.07, 3), dark(), [0, -0.075, 0.185], [Math.PI, 0, 0]);
      for (const sx of [-1, 1]) {
        put(g, box(0.11, 0.028, 0.03), dark(), [sx * 0.075, 0.062, 0.175], [0, 0, sx * 0.42]);
        put(g, ball(0.045, 8, 6), dark(), [sx * 0.13, -0.09, 0.11], null, [0.8, 1.1, 0.6]);
      }
      return g;
    },
    pumpkin(parent, x, y, z, s = 1) {
      const g = group(parent, x, y, z);
      g.scale.setScalar(s);
      for (let i = 0; i < 6; i++) put(g, ball(0.22, 14, 10), paint('#d86a14', { rough: 0.6 }), [Math.cos(i) * 0.09, 0.22, Math.sin(i) * 0.09], null, [1, 0.95, 1]);
      beam(g, [0, 0.4, 0], [0.05, 0.52, 0], 0.03, paint('#3f6a2a'), 6);
      for (const sx of [-0.1, 0.1]) put(g, cone(0.05, 0.08, 3), glow('#ffc22a', 2.4, 3), [sx, 0.28, 0.29], [0, 0, 0]);
      put(g, box(0.24, 0.05, 0.03), glow('#ffc22a', 2.4, 3), [0, 0.15, 0.3]);
      return g;
    },
    chain(parent, x, top, z, length = 1.2) {
      for (let i = 0; i * 0.13 < length; i++) put(parent, ring(0.06, 0.016, 10), chrome(), [x, top - i * 0.11, z], [Math.PI / 2, i % 2 ? Math.PI / 2 : 0, 0]);
    },
    eyes(parent, x, y, z, ry = 0, color = '#ffe23a', size = 0.06) {
      const g = group(parent, x, y, z, ry);
      for (const sx of [-1, 1]) put(g, ball(size, 8, 6), glow(color, 2.4, 3), [sx * size * 1.8, 0, 0], null, [1, 0.6, 0.5]);
      return g;
    },
  };
}

// ---------- Les créatures ----------
// Chacune regarde vers +z ; « pose(k, t) » : k va de 0 (tapie) à 1 (jaillie).
export function creature(parent, kind, d = decor()) {
  const g = group(parent);
  const body = group(g);
  const bone = paint('#e8e2cc', { rough: 0.7 }), rags = paint('#2a2436', { rough: 1 }), blackness = paint('#0b0710', { rough: 0.8 });
  let pose = () => {};
  if (kind === 'squelette') {
    d.skull(body, 0, 1.92, 0.05, 1.35);
    beam(body, [0, 0.75, 0], [0, 1.68, 0], 0.05, bone, 6);
    for (let i = 0; i < 4; i++) put(body, ring(0.24 - i * 0.02, 0.028, 16), bone, [0, 1.56 - i * 0.13, 0], [Math.PI / 2, 0, 0], [1.25, 0.75, 1]);
    put(body, box(0.34, 0.14, 0.18, 0.05), bone, [0, 0.82, 0]);
    for (const s of [-1, 1]) (beam(body, [s * 0.12, 0.8, 0], [s * 0.18, 0.05, 0.05], 0.045, bone, 6));
    const arms = [-1, 1].map((s) => {
      const arm = group(body, s * 0.34, 1.6, 0);
      beam(arm, [0, 0, 0], [s * 0.26, -0.3, 0.22], 0.038, bone, 6);
      beam(arm, [s * 0.26, -0.3, 0.22], [s * 0.2, -0.16, 0.7], 0.032, bone, 6);
      for (let f = -1; f <= 1; f++) beam(arm, [s * 0.2, -0.16, 0.7], [s * 0.2 + f * 0.09, -0.24, 0.92], 0.012, bone, 4);
      return arm;
    });
    pose = (k, t) => arms.forEach((a, i) => (a.rotation.x = -k * 0.7 + Math.sin(t * 14 + i * 2) * 0.22 * k));
  } else if (kind === 'fantome') {
    // Un drap qu'on voit un peu au travers.
    const sheet = mat('#dbe8ff', { glow: [0.5, 0.8], emissive: '#8fb4ff', rough: 1 });
    for (const m of [sheet.toon, sheet.real]) Object.assign(m, { transparent: true, opacity: 0.66, depthWrite: false });
    put(body, ball(0.42, 18, 14), sheet, [0, 1.85, 0], null, [1, 1.1, 1]);
    put(body, new THREE.ConeGeometry(0.66, 1.7, 18, 3, true), sheet, [0, 1.05, 0]);
    for (const s of [-1, 1]) put(body, ball(0.11, 10, 8), blackness, [s * 0.16, 1.95, 0.36], null, [0.8, 1.3, 0.6]);
    put(body, ball(0.15, 10, 8), blackness, [0, 1.63, 0.38], null, [0.8, 1.5, 0.5]);
    const arms = [-1, 1].map((s) => {
      const arm = group(body, s * 0.34, 1.55, 0);
      put(arm, cone(0.17, 0.85, 10), sheet, [s * 0.3, 0.1, 0.18], [1.2, 0, -s * 1.1]);
      return arm;
    });
    pose = (k, t) => {
      body.position.y = Math.sin(t * 5) * 0.09;
      arms.forEach((a, i) => (a.rotation.x = -k * 0.5 + Math.sin(t * 9 + i * 3) * 0.3));
    };
  } else if (kind === 'araignee') {
    const thread = put(g, cyl(0.012, 0.012, 1, 4), white(), [0, 2.6, 0]);
    put(body, ball(0.46, 18, 14), blackness, [0, 1.75, -0.3], null, [1, 0.85, 1.2]);
    put(body, ball(0.3, 16, 12), blackness, [0, 1.68, 0.22]);
    put(body, ball(0.1, 8, 6), paint('#8a1420'), [0, 2.1, -0.3], null, [1, 0.3, 2]);
    for (let i = 0; i < 6; i++) put(body, ball(0.055, 8, 6), glow('#ff2a20', 2.6, 3.2), [((i % 3) - 1) * 0.13, 1.76 + (i < 3 ? 0.08 : -0.02), 0.48]);
    for (const s of [-1, 1]) put(body, cone(0.045, 0.26, 8), bone, [s * 0.09, 1.48, 0.46], [Math.PI, 0, s * 0.25]);
    const legs = Array.from({ length: 8 }, (_, i) => {
      const side = i < 4 ? -1 : 1, z = 0.34 - (i % 4) * 0.24;
      const leg = group(body, side * 0.22, 1.72, z);
      beam(leg, [0, 0, 0], [side * 0.62, 0.42, z * 0.7], 0.05, blackness, 6);
      beam(leg, [side * 0.62, 0.42, z * 0.7], [side * 1.02, -0.62, z * 1.5], 0.03, blackness, 6);
      return leg;
    });
    pose = (k, t) => {
      body.position.y = (1 - k) * 1.9;
      thread.scale.y = Math.max(0.05, 1.8 - (1.75 + body.position.y - 1.75) * 0.9);
      thread.position.y = 2.1 + body.position.y + thread.scale.y / 2;
      legs.forEach((leg, i) => (leg.rotation.z = Math.sin(t * 16 + i * 1.7) * 0.22 * k));
    };
  } else if (kind === 'vampire' || kind === 'sorciere') {
    const witch = kind === 'sorciere';
    const skin = glow(witch ? '#7ab84a' : '#d8d4e8', 0.28, 0.5);
    put(body, cone(0.62, 1.55, 14), witch ? rags : blackness, [0, 0.82, 0]);
    put(body, ball(0.26, 16, 12), skin, [0, 1.78, 0.04], null, [0.95, 1.1, 0.95]);
    for (const s of [-1, 1]) put(body, ball(0.048, 8, 6), glow('#ff2a20', 2.6, 3.2), [s * 0.09, 1.82, 0.27]);
    put(body, ball(0.09, 10, 8), blackness, [0, 1.65, 0.25], null, [1.2, 0.9, 0.5]);
    if (witch) {
      put(body, cone(0.09, 0.3, 8), skin, [0, 1.76, 0.36], [Math.PI / 2, 0, 0]);
      put(body, cyl(0.52, 0.52, 0.05, 20), blackness, [0, 2.0, 0]);
      put(body, cone(0.27, 0.72, 14), blackness, [0, 2.36, -0.04], [-0.2, 0, 0]);
    } else {
      put(body, ball(0.28, 14, 10), blackness, [0, 1.9, -0.07], null, [1.05, 0.8, 0.95]);
      for (const s of [-1, 1]) put(body, cone(0.025, 0.09, 6), white(), [s * 0.045, 1.6, 0.29], [Math.PI, 0, 0]);
      put(body, box(0.1, 0.12, 0.05), paint('#b01428'), [0, 1.42, 0.34]);
    }
    const arms = [-1, 1].map((s) => {
      const arm = group(body, s * 0.28, 1.45, 0);
      put(arm, cone(0.2, 0.9, 10), witch ? rags : blackness, [s * 0.34, 0.05, 0.14], [0.6, 0, s * 1.75]);
      for (let f = -1; f <= 1; f++) beam(arm, [s * 0.74, 0.04, 0.34], [s * 0.86 + f * 0.07, -0.06, 0.6], 0.016, skin, 4);
      return arm;
    });
    // La cape s'ouvre comme des ailes.
    const wings = witch ? [] : [-1, 1].map((s) => {
      const wing = group(body, s * 0.2, 1.5, -0.14);
      put(wing, new THREE.CircleGeometry(1.15, 10, s > 0 ? -1.35 : Math.PI - 0.0, 1.35), paint('#3a0a16', { rough: 0.9, side: THREE.DoubleSide }), [0, 0, 0]);
      return wing;
    });
    pose = (k, t) => {
      arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * k * 0.45 + Math.sin(t * 10 + i) * 0.1));
      wings.forEach((w, i) => (w.scale.setScalar(0.25 + 0.75 * k), (w.rotation.z = (i ? -1 : 1) * Math.sin(t * 7) * 0.08)));
    };
  } else if (kind === 'mains') {
    const flesh = glow('#7fa878', 0.25, 0.45);
    const hands = Array.from({ length: 5 }, (_, i) => {
      const h = group(body, ((i % 3) - 1) * 0.5 + (i > 2 ? 0.25 : 0), 0, (i > 2 ? 0.45 : 0));
      beam(h, [0, 0, 0], [0.03, 0.55, 0.05], 0.07, flesh, 7);
      put(h, ball(0.11, 10, 8), flesh, [0.03, 0.63, 0.05], null, [1, 1.2, 0.6]);
      for (let f = -2; f <= 1; f++) beam(h, [0.03 + f * 0.05, 0.68, 0.05], [0.03 + f * 0.085, 0.9 - Math.abs(f + 0.5) * 0.04, 0.14], 0.022, flesh, 5);
      put(h, cyl(0.12, 0.16, 0.22, 8), rags, [0, 0.11, 0]);
      return h;
    });
    pose = (k, t) => hands.forEach((h, i) => {
      h.position.y = -0.95 + k * (0.95 + (i % 2) * 0.25);
      h.rotation.z = Math.sin(t * 9 + i * 2) * 0.3 * k;
      h.rotation.x = Math.sin(t * 7 + i) * 0.22 * k;
    });
  } else if (kind === 'armure') {
    const steel = paint('#8b93a8', { rough: 0.25, metal: 0.85 });
    put(body, box(0.66, 0.8, 0.36, 0.14), steel, [0, 1.28, 0]);
    for (const s of [-1, 1]) {
      put(body, ball(0.2, 14, 10), steel, [s * 0.44, 1.6, 0]);
      put(body, cyl(0.12, 0.1, 0.8, 10), steel, [s * 0.18, 0.5, 0]);
      put(body, box(0.22, 0.14, 0.36, 0.05), steel, [s * 0.18, 0.07, 0.06]);
    }
    const head = group(body, 0, 1.88, 0);
    put(head, cyl(0.2, 0.23, 0.36, 14), steel, [0, 0, 0]);
    put(head, ball(0.2, 14, 10), steel, [0, 0.18, 0], null, [1, 0.6, 1]);
    put(head, box(0.3, 0.055, 0.04), blackness, [0, 0.03, 0.215]);
    for (const s of [-1, 1]) put(head, ball(0.028, 8, 6), glow('#ff2a20', 2.6, 3.2), [s * 0.07, 0.03, 0.235]);
    put(head, cone(0.06, 0.34, 8), paint('#8a1420'), [0, 0.42, 0]);
    const arm = group(body, 0.5, 1.55, 0);
    beam(arm, [0, 0, 0], [0.12, -0.5, 0.16], 0.09, steel, 8);
    beam(arm, [0.12, -0.85, 0.16], [0.12, 0.62, 0.16], 0.028, wood(), 6);
    put(arm, new THREE.CylinderGeometry(0.34, 0.34, 0.035, 20, 1, false, 0, Math.PI), paint('#c8d0e0', { rough: 0.12, metal: 0.95 }), [0.12, 0.55, 0.16], [Math.PI / 2, 0, 0]);
    beam(body, [-0.5, 1.55, 0], [-0.6, 1.0, 0.1], 0.09, steel, 8);
    pose = (k, t) => {
      head.rotation.y = (1 - k) * 0.9;
      arm.rotation.x = -k * 2.1 + (k > 0.9 ? Math.sin(t * 12) * 0.12 : 0);
      body.rotation.x = k * 0.2;
    };
  } else if (kind === 'crane') {
    const big = d.skull(body, 0, 1.8, 0, 4.2, '#8dff6a');
    const jaw = big.children[1];
    pose = (k, t) => {
      jaw.position.y = -0.19 - k * 0.12 - Math.abs(Math.sin(t * 9)) * 0.05 * k;
      body.rotation.z = Math.sin(t * 6) * 0.1;
    };
  } else {
    // Une paire d'yeux immenses dans le noir.
    for (const s of [-0.34, 0.34]) {
      put(body, ball(0.26, 14, 10), glow('#ffe23a', 1.6, 2.8), [s, 1.7, 0]);
      put(body, ball(0.1), blackness, [s, 1.7, 0.24], null, [0.6, 1.8, 0.6]);
    }
  }
  return { g, body, pose, kind };
}

// Une volée de chauves-souris qui traverse.
export function bats(parent, count = 14) {
  const black = paint('#0d0814', { rough: 1, side: THREE.DoubleSide });
  const r = rng(31);
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.3, 0.09, 0, 0.26, -0.08, 0, 0, 0, 0, 0.26, -0.08, 0, 0.1, -0.05, 0], 3));
  wing.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
  wing.computeVertexNormals();
  const g = group(parent);
  const list = Array.from({ length: count }, () => {
    const b = group(g);
    put(b, ball(0.06, 8, 6), black, [0, 0, 0], null, [1, 1.3, 1]);
    for (const s of [-0.022, 0.022]) put(b, ball(0.016, 6, 5), glow('#ff2a20', 2.4, 3), [s, 0.02, 0.055]);
    const wings = [-1, 1].map((s) => {
      const w = put(b, wing.clone(), black, [0, 0, 0]);
      w.scale.x = s;
      return w;
    });
    return { b, wings, dx: (r() - 0.5) * 3, dy: r() * 1.6, lag: r() * 0.7, beat: 14 + r() * 10 };
  });
  g.visible = false;
  let age = 9;
  return {
    g,
    burst() { age = 0; },
    update(dt, time) {
      age += dt;
      g.visible = age < 2.6;
      if (!g.visible) return;
      for (const o of list) {
        const k = age - o.lag;
        o.b.position.set(o.dx * (0.4 + k * 0.6) + Math.sin(time * 5 + o.lag * 9) * 0.2, 1.4 + o.dy + Math.sin(time * 7 + o.dx) * 0.2 + k * 0.25, -2.4 + k * 3.4);
        o.wings.forEach((w, i) => (w.rotation.y = (i ? 1 : -1) * Math.sin(time * o.beat) * 0.9));
      }
    },
  };
}

// L'éclair d'un sursaut, par-dessus l'écran.
let veil = null;
export function flash(color = 'rgba(190, 210, 255, 0.55)') {
  if (comfort.calm) return; // « Image calme » : pas d'éclair
  if (!veil) {
    veil = document.createElement('div');
    veil.id = 'frisson';
    veil.setAttribute('aria-hidden', 'true');
    document.body.append(veil);
  }
  veil.style.background = `radial-gradient(circle at 50% 45%, ${color}, rgba(10, 0, 20, 0.75))`;
  veil.classList.remove('coup');
  void veil.offsetWidth; // l'animation repart de zéro
  veil.classList.add('coup');
}
