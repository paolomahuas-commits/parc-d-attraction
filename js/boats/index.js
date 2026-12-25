// Les balades en bateau : la liste, leur vignette et le passage de l'une à l'autre.
import { applyStyle, settings } from '../core.js';
import { Confetti } from '../effects.js';
import { motionTime } from '../creatures.js';
import { RiverWorld } from './world.js';
import sud from './rivers-sud.js';
import nature from './rivers-nature.js';
import reves from './rivers-reves.js';

// La première rivière est celle du parc lui-même : elle n'a pas de monde à part.
const jardin = {
  id: 'jardin', name: 'Le jardin des cerisiers', music: 'balade', ambience: { water: 0.07, birds: true },
  about: 'Allée de cerisiers, grotte de cristal, lac aux lanternes et jardin des lucioles.',
};

const [venise, lagon, nil] = sud;
const [jungle, bayou, fjord] = nature;
const [cristaux, bonbons, lanternes, contes] = reves;

export const RIVERS = [jardin, venise, lagon, contes, cristaux, nil, bonbons, jungle, fjord, lanternes, bayou];

export class Cruises {
  constructor(renderer) {
    this.renderer = renderer;
    this.world = null;
    this.cache = new Map();
    this.speed = 1;
  }

  // Construit la rivière au premier passage ; on n'en garde que deux en mémoire.
  select(index) {
    let w = this.cache.get(index);
    if (!w) w = new RiverWorld(RIVERS[index], this.renderer, (scene) => ({ confetti: new Confetti(scene, 300) }));
    this.cache.delete(index);
    this.cache.set(index, w);
    while (this.cache.size > 2) {
      const [old, gone] = this.cache.entries().next().value;
      // Le passager n'appartient pas à la rivière : on le débarque avant de la démonter.
      const guests = [];
      gone.scene.traverse((o) => { if (o.userData.guest) guests.push(o); });
      for (const guest of guests) guest.removeFromParent();
      gone.dispose();
      this.cache.delete(old);
    }
    w.reset();
    w.speed = this.speed;
    applyStyle(w.scene);
    this.world = w;
    return w;
  }

  setSpeed(speed) {
    this.speed = speed;
    if (this.world) this.world.speed = speed;
  }

  update(dt, time, dusk) {
    const w = this.world;
    motionTime.value = time;
    w.setDusk(dusk);
    w.update(dt, time, settings.style === 'toon');
  }
}

// ---------- Vignettes ----------
const CARDS = {
  jardin: { sky: ['#4a3a8a', '#ffb0d0'], water: '#4a6ac8', draw: (g) => { for (const x of [34, 166]) tree(g, x, 72, '#ffa8d0'); dot(g, 100, 26, 5, '#ffc766'); dot(g, 122, 40, 4, '#ff9a3c'); } },
  venise: { sky: ['#4a86d0', '#ffd2a0'], water: '#2a8a7a', draw: (g) => { [[8, 40, '#e8875a'], [34, 52, '#f2c063'], [140, 46, '#d9606a'], [170, 34, '#f4dcb8']].forEach(([x, h, c]) => house(g, x, 82, 24, h, c)); g.strokeStyle = '#f4e8d0'; g.lineWidth = 7; g.beginPath(); g.arc(100, 90, 34, Math.PI, 0); g.stroke(); rect(g, 94, 16, 12, 40, '#c96a4a'); tri(g, 92, 18, 108, 18, 100, 4, '#3f9a86'); } },
  lagon: { sky: ['#1c7fe0', '#c8f0ff'], water: '#22c8c0', draw: (g) => { tri(g, 110, 74, 196, 74, 152, 30, '#6a5a4c'); rect(g, 0, 72, 60, 12, '#f7e5b4'); palm(g, 30, 74); } },
  contes: { sky: ['#3a8ae8', '#e8f4ff'], water: '#5ac8e8', draw: (g) => { ['#ff4f5a', '#ffe04d', '#3ab8ff'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.arc(120, 82, 62 - i * 5, Math.PI, 0); g.stroke(); }); [[56, 40], [70, 56], [84, 34]].forEach(([x, h]) => { rect(g, x, 82 - h, 11, h, '#f4f0fa'); tri(g, x - 2, 82 - h, x + 13, 82 - h, x + 5.5, 66 - h, '#c0457a'); }); } },
  cristaux: { sky: ['#06041a', '#2a1c5a'], water: '#1a86a8', draw: (g) => { [[20, '#2ff3ff', 40], [34, '#9b7bff', 26], [164, '#ff4fd8', 36], [180, '#4dffa6', 22], [100, '#ffd257', 16]].forEach(([x, c, h]) => tri(g, x - 9, 80, x + 9, 80, x, 80 - h, c)); for (let i = 0; i < 9; i++) tri(g, i * 24, 0, i * 24 + 20, 0, i * 24 + 10, 14 + (i % 3) * 9, '#4a3a8a'); } },
  nil: { sky: ['#2f7ad0', '#ffdca0'], water: '#3a9880', draw: (g) => { tri(g, 90, 80, 180, 80, 135, 26, '#e8c078'); tri(g, 55, 80, 120, 80, 88, 44, '#d8a860'); palm(g, 28, 80); dot(g, 168, 22, 10, '#ffe08a'); } },
  bonbons: { sky: ['#7aa8ff', '#ffd0e8'], water: '#7a3a1c', draw: (g) => { [[30, '#ff5a8a'], [60, '#2fc8d8'], [160, '#ffb03a']].forEach(([x, c], i) => { rect(g, x - 2, 40 + i * 6, 4, 44, '#fff8f0'); dot(g, x, 38 + i * 6, 13, c); dot(g, x, 38 + i * 6, 5, '#fff0f4'); }); g.strokeStyle = '#d89a52'; g.lineWidth = 11; g.beginPath(); g.arc(112, 84, 30, Math.PI, 0); g.stroke(); g.strokeStyle = '#ff8fc4'; g.lineWidth = 5; g.stroke(); } },
  jungle: { sky: ['#2f8ad0', '#d8f4c8'], water: '#3a7a4a', draw: (g) => { for (let i = 0; i < 6; i++) rect(g, 72 + i * 5, 74 - i * 9, 66 - i * 10, 9, i % 2 ? '#9a9a80' : '#86866c'); for (const x of [18, 44, 164, 188]) tree(g, x, 78, x % 4 ? '#3f9a34' : '#55b03c'); dot(g, 104, 26, 5, '#5dffb0'); } },
  fjord: { sky: ['#050c28', '#1f4a74'], water: '#0c2a4a', draw: (g) => { g.strokeStyle = 'rgba(64,255,160,0.7)'; g.lineWidth = 9; g.beginPath(); g.moveTo(10, 30); g.bezierCurveTo(60, 4, 110, 46, 190, 14); g.stroke(); tri(g, -10, 84, 80, 84, 28, 30, '#4a5870'); tri(g, 120, 84, 214, 84, 170, 24, '#4a5870'); tri(g, 16, 46, 40, 46, 28, 30, '#eef5ff'); tri(g, 156, 40, 184, 40, 170, 24, '#eef5ff'); g.fillStyle = '#2f4a6c'; g.beginPath(); g.ellipse(102, 80, 20, 11, -0.3, Math.PI, 0); g.fill(); } },
  lanternes: { sky: ['#141a52', '#c8609a'], water: '#1c2460', draw: (g) => { rect(g, 62, 34, 7, 48, '#d8342a'); rect(g, 130, 34, 7, 48, '#d8342a'); rect(g, 52, 30, 96, 7, '#d8342a'); rect(g, 58, 44, 84, 5, '#d8342a'); [[24, 26], [42, 50], [168, 20], [182, 48], [100, 14]].forEach(([x, y]) => dot(g, x, y, 6, '#ffa04a')); } },
  bayou: { sky: ['#1a1c4a', '#d8707a'], water: '#1c3428', draw: (g) => { for (const x of [26, 58, 168]) { rect(g, x - 3, 34, 6, 50, '#3a2c2c'); g.fillStyle = '#3f5c3a'; g.beginPath(); g.ellipse(x, 34, 22, 10, 0, 0, 7); g.fill(); } dot(g, 130, 24, 11, '#fff4d0'); for (let i = 0; i < 16; i++) dot(g, 70 + ((i * 37) % 110), 36 + ((i * 23) % 46), 1.8, '#e8ff70'); } },
};
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const tri = (g, x1, y1, x2, y2, x3, y3, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.fill(); };
const tree = (g, x, y, c) => { rect(g, x - 2.5, y - 14, 5, 22, '#5a4130'); dot(g, x, y - 24, 14, c); dot(g, x - 11, y - 14, 9, c); dot(g, x + 11, y - 14, 9, c); };
const house = (g, x, y, w, h, c) => { rect(g, x, y - h, w, h, c); tri(g, x - 2, y - h, x + w + 2, y - h, x + w / 2, y - h - 10, '#9a4a34'); for (let j = 0; j < 3; j++) rect(g, x + 4 + j * 0, y - h + 7 + j * 12, 5, 7, '#32415e'), rect(g, x + w - 9, y - h + 7 + j * 12, 5, 7, '#32415e'); };
const palm = (g, x, y) => { g.strokeStyle = '#7a5c3c'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x - 2, y - 24, x + 8, y - 42); g.stroke(); g.strokeStyle = '#3f8a2c'; g.lineWidth = 4; for (const [dx, dy] of [[-22, 6], [-16, -8], [2, -14], [20, -6], [24, 10]]) { g.beginPath(); g.moveTo(x + 8, y - 42); g.quadraticCurveTo(x + 8 + dx * 0.6, y - 46 + dy * 0.3, x + 8 + dx, y - 42 + dy); g.stroke(); } };

export function riverCanvas(id, width = 200, height = 112) {
  const card = CARDS[id];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  g.scale(width / 200, height / 112);
  const sky = g.createLinearGradient(0, 0, 0, 82);
  sky.addColorStop(0, card.sky[0]);
  sky.addColorStop(1, card.sky[1]);
  rect(g, 0, 0, 200, 82, sky);
  rect(g, 0, 80, 200, 32, card.water);
  card.draw(g);
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    const x = (i * 53) % 180, y = 88 + ((i * 11) % 20);
    g.moveTo(x, y);
    g.lineTo(x + 18, y);
    g.stroke();
  }
  return canvas;
}
