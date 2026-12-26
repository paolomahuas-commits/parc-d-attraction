// Le décor commun des stands : baraque rayée, guirlandes, peluches à gagner.
import { THREE, mat, mesh, canvasTexture, signTexture, RoundedBoxGeometry, rng } from '../core.js';
import { drawWheel } from '../fete/identite.js';

export const rand = rng(91);
export const pick = (list) => list[Math.floor(rand() * list.length)];
export const rr = (a, b) => a + rand() * (b - a);

export const box = (w, h, d, radius = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2.2, h / 2.2, d / 2.2));
export const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
export const cyl = (a, b, h, seg = 20, open = false) => new THREE.CylinderGeometry(a, b, h, seg, 1, open);

export const wood = () => mat('#d99a5b', { realColor: '#9c6b3f', rough: 0.7, map: woodTexture() });
export const paint = (color, rough = 0.45) => mat(color, { rough });
export const metal = (color = '#cfd6de') => mat(color, { rough: 0.3, metal: 0.8 });
export const glow = (color, day = 0.7, dusk = 0.7) => mat(color, { glow: [day, dusk] });

let woodMap = null;
function woodTexture() {
  woodMap ??= canvasTexture(256, 256, (g) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(90, 52, 20, ${0.08 + rand() * 0.2})`;
      g.lineWidth = 1 + rand() * 4;
      const y = rand() * 256;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(80, y + rr(-9, 9), 170, y + rr(-9, 9), 256, y);
      g.stroke();
    }
    g.fillStyle = 'rgba(70, 40, 15, 0.35)';
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 2, 256);
  });
  woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping;
  return woodMap;
}

export function stripes(a, b, count = 8, repeat = 1) {
  const t = canvasTexture(256, 64, (g, W, H) => {
    for (let i = 0; i < count; i++) {
      g.fillStyle = i % 2 ? b : a;
      g.fillRect((i * W) / count, 0, W / count + 1, H);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = repeat;
  return t;
}

// Une toile rayée : toile mate en dessin animé comme en réaliste.
export const canvasCloth = (a, b, count = 8, repeat = 1) => mat('#ffffff', { map: stripes(a, b, count, repeat), rough: 0.9, side: THREE.DoubleSide });

export function sign(text, color, width = 3.4, height = 0.72) {
  const map = signTexture ? canvasTexture(640, 136, (g, W, H) => {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(0, 0, W, H, 40);
    g.fill();
    g.fillStyle = '#fff8f0';
    g.beginPath();
    g.roundRect(12, 12, W - 24, H - 24, 32);
    g.fill();
    g.fillStyle = '#1d2150';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 76;
    do g.font = `400 ${size--}px "Shrikhand", "Figtree", system-ui, sans-serif`;
    while (g.measureText(text).width > W - 70);
    g.fillText(text, W / 2, H / 2 + 4);
  }) : null;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
  return m;
}

// Une guirlande d'ampoules entre deux points, qui pend un peu ; elles clignotent en cascade.
export function bulbs(parent, from, to, count, sag = 0.18) {
  const colors = ['#fff1a8', '#ff8fb0', '#8fe0ff', '#b7ffa0', '#ffc27a'];
  const out = [];
  const wire = [];
  for (let i = 0; i <= count; i++) {
    const k = i / count;
    const p = new THREE.Vector3().lerpVectors(from, to, k);
    p.y -= Math.sin(k * Math.PI) * sag;
    wire.push(p.clone());
    const material = new THREE.MeshBasicMaterial({ color: colors[i % colors.length], toneMapped: false });
    const bulb = new THREE.Mesh(ball(0.034, 8, 6), material);
    bulb.position.copy(p).y -= 0.035;
    bulb.userData.color = material.color.clone();
    parent.add(bulb);
    out.push(bulb);
  }
  parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: '#2a2148' })));
  return out;
}

export function twinkle(list, time) {
  list.forEach((b, i) => {
    const k = 0.62 + 0.55 * Math.max(0, Math.sin(time * 3.2 - i * 0.75));
    b.material.color.copy(b.userData.color).multiplyScalar(k + 0.25);
  });
}

// ---------- Les peluches ----------
export const PLUSH_KINDS = ['ours', 'lapin', 'canard', 'panda', 'pingouin', 'pieuvre', 'licorne', 'dragon', 'chat', 'grenouille'];
export const PLUSH_NAMES = { ours: 'un ourson', lapin: 'un lapin', canard: 'un canard', panda: 'un panda', pingouin: 'un pingouin', pieuvre: 'une pieuvre', licorne: 'une licorne', dragon: 'un dragon', chat: 'un chat', grenouille: 'une grenouille' };
const COATS = {
  ours: ['#b9824e', '#e9b56a', '#d9707f'], lapin: ['#f4eee6', '#ffc4d4', '#cbb8f0'], canard: ['#ffd23f', '#ffe27a'], panda: ['#f7f4ee'], pingouin: ['#2f3550', '#3f5f8f'],
  pieuvre: ['#ff7ab0', '#8b6fe0', '#43c4c0'], licorne: ['#fbf7ff', '#ffd9ec'], dragon: ['#5cc46a', '#8b4fc4', '#ff7a45'], chat: ['#f2a44a', '#8f95a3', '#2f2a35'], grenouille: ['#7bd45a', '#4fbf8a'],
};

const fur = new Map();
const furry = (color) => {
  if (!fur.has(color)) fur.set(color, mat(color, { rough: 0.95 }));
  return fur.get(color);
};

// 146. L'écusson cousu sur chaque peluche : la roue d'or du parc.
let badge = null;
const emblem = () => {
  badge ??= mat('#ffffff', {
    realColor: '#ffffff',
    rough: 0.8,
    map: canvasTexture(128, 128, (g) => {
      g.fillStyle = '#1d2150';
      g.fillRect(0, 0, 128, 128);
      drawWheel(g, 64, 64, 46, 0.2);
    }),
  });
  return badge;
};

// Une peluche assise d'environ 1 unité de haut ; « scale » la redimensionne.
export function plush(kind, color = pick(COATS[kind] ?? COATS.ours), scale = 0.5) {
  const g = new THREE.Group();
  const coat = furry(color);
  const soft = furry(kind === 'panda' ? '#26242c' : kind === 'pingouin' ? '#fbf7f0' : '#fff0dc');
  const dark = furry('#26242c');
  const part = (geo, material, pos, o = {}) => mesh(geo, material, { parent: g, pos, ...o });
  const limb = kind === 'panda' ? soft : coat;
  part(ball(0.27), coat, [0, 0.28, 0], { scale: [1, 1.05, 0.92] });
  if (kind !== 'pieuvre') part(ball(0.18), soft, [0, 0.27, 0.13], { scale: [1, 1.1, 0.75] });
  part(ball(0.25), coat, [0, 0.72, 0.02]);
  for (const s of [-1, 1]) {
    if (kind === 'pieuvre') {
      for (let k = 0; k < 4; k++) {
        const a = s * (0.35 + k * 0.7);
        part(new THREE.CapsuleGeometry(0.06, 0.2, 4, 10), coat, [Math.sin(a) * 0.3, 0.09, Math.cos(a) * 0.3], { rot: [Math.cos(a) * 1.35, 0, -Math.sin(a) * 1.35] });
      }
    } else {
      part(new THREE.CapsuleGeometry(0.075, 0.17, 4, 10), limb, [s * 0.27, 0.36, 0.05], { rot: [-0.3, 0, s * 0.85] });
      part(new THREE.CapsuleGeometry(0.095, 0.14, 4, 10), limb, [s * 0.18, 0.09, 0.19], { rot: [1.45, 0, s * -0.35] });
      part(ball(0.06, 10, 8), soft, [s * 0.22, 0.1, 0.33], { scale: [1, 1, 0.4] });
    }
    // Les yeux, avec un reflet.
    part(ball(0.042, 12, 10), dark, [s * 0.095, 0.77, 0.235], { scale: [1, 1.25, 0.55] });
    part(ball(0.014, 8, 6), furry('#ffffff'), [s * 0.095 + 0.012, 0.795, 0.262], { cast: false });
    part(ball(0.035, 10, 8), furry('#ff9fb4'), [s * 0.16, 0.69, 0.205], { scale: [1, 0.6, 0.35], cast: false });
    if (kind === 'ours' || kind === 'panda') {
      part(ball(0.095, 12, 10), kind === 'panda' ? dark : coat, [s * 0.17, 0.93, 0]);
      if (kind === 'panda') part(ball(0.07, 12, 10), dark, [s * 0.095, 0.765, 0.205], { scale: [1, 1.25, 0.4], rot: [0, 0, s * 0.5] });
    } else if (kind === 'lapin') {
      part(new THREE.CapsuleGeometry(0.06, 0.28, 4, 10), coat, [s * 0.11, 1.08, -0.02], { rot: [0, 0, s * -0.18] });
      part(new THREE.CapsuleGeometry(0.03, 0.22, 4, 8), furry('#ff9fb4'), [s * 0.11, 1.08, 0.035], { rot: [0, 0, s * -0.18] });
    } else if (kind === 'chat' || kind === 'licorne' || kind === 'dragon') {
      part(new THREE.ConeGeometry(0.08, 0.17, 10), coat, [s * 0.15, 0.95, 0], { rot: [0, 0, s * -0.35] });
    } else if (kind === 'grenouille') {
      part(ball(0.09, 12, 10), coat, [s * 0.12, 0.92, 0.05]);
      part(ball(0.05, 10, 8), furry('#ffffff'), [s * 0.12, 0.94, 0.12]);
      part(ball(0.028, 8, 6), dark, [s * 0.12, 0.945, 0.165]);
    }
  }
  if (kind === 'canard' || kind === 'pingouin') part(new THREE.ConeGeometry(0.085, 0.14, 12), furry('#ff9a2e'), [0, 0.69, 0.29], { rot: [Math.PI / 2, 0, 0], scale: [1.2, 1, 0.55] });
  else if (kind !== 'grenouille' && kind !== 'pieuvre') {
    part(ball(0.095, 12, 10), soft, [0, 0.66, 0.21], { scale: [1.15, 0.85, 0.8] });
    part(ball(0.032, 10, 8), dark, [0, 0.69, 0.29]);
  } else part(new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), dark, [0, 0.68, 0.262], { rot: [0, 0, Math.PI] });
  if (kind === 'licorne') {
    part(new THREE.ConeGeometry(0.045, 0.24, 10), glow('#ffd34a', 0.25, 0.6), [0, 1.04, 0.09], { rot: [0.3, 0, 0] });
    ['#ff7ab8', '#ffb52e', '#5cc4ff', '#b06ae8'].forEach((c, i) => part(ball(0.075, 10, 8), furry(c), [0, 0.97 - i * 0.12, -0.14 - i * 0.04]));
  }
  if (kind === 'dragon') {
    for (let i = 0; i < 4; i++) part(new THREE.ConeGeometry(0.045, 0.11, 8), furry('#ffd23f'), [0, 0.98 - i * 0.17, -0.19 - i * 0.03], { rot: [-0.6 - i * 0.2, 0, 0] });
    for (const s of [-1, 1]) part(new THREE.ConeGeometry(0.17, 0.3, 4), furry('#ffb52e'), [s * 0.3, 0.55, -0.17], { rot: [0, 0, s * -1.1], scale: [1, 1, 0.18] });
  }
  if (kind === 'ours' || kind === 'chat') part(new THREE.TorusGeometry(0.15, 0.028, 8, 20), furry('#e2475f'), [0, 0.52, 0.03], { rot: [1.75, 0, 0] });
  part(new THREE.CircleGeometry(0.072, 24), emblem(), [0, 0.3, kind === 'pieuvre' ? 0.262 : 0.272], { cast: false });
  g.scale.setScalar(scale);
  return g;
}

export const randomPlush = (scale) => plush(pick(PLUSH_KINDS), undefined, scale);

// La baraque : plancher, fond de toile, poteaux, auvent festonné, enseigne, guirlandes, peluches pendues.
export function booth({ title, colors = ['#e2475f', '#fff4e4'], accent = '#ffb52e', width = 6.4, depth = 4.6, floor = true }) {
  const g = new THREE.Group();
  const half = width / 2;
  const back = -depth;
  if (floor) mesh(box(width + 0.4, 0.2, depth + 1.2), wood(), { parent: g, pos: [0, -0.1, -depth / 2 + 0.4] });
  mesh(new THREE.PlaneGeometry(width, 3.7), canvasCloth(colors[0], colors[1], 16), { parent: g, pos: [0, 1.85, back] });
  for (const s of [-1, 1]) {
    mesh(new THREE.PlaneGeometry(depth * 0.62, 3.7), canvasCloth(colors[0], colors[1], 8), { parent: g, pos: [s * half, 1.85, back + depth * 0.31], rot: [0, -s * Math.PI / 2, 0] });
    for (const z of [0.25, back]) {
      mesh(cyl(0.09, 0.1, 3.75, 14), paint(accent), { parent: g, pos: [s * half, 1.87, z] });
      mesh(ball(0.15), glow('#fff1a8', 0.35, 0.9), { parent: g, pos: [s * half, 3.85, z] });
    }
  }
  // Auvent : une toile en pente puis une frise de festons.
  mesh(new THREE.PlaneGeometry(width + 0.5, 1.7), canvasCloth(colors[0], colors[1], 14), { parent: g, pos: [0, 4.06, -0.42], rot: [-1.15, 0, 0] });
  const n = 14, w = (width + 0.5) / n;
  for (let i = 0; i < n; i++) {
    const flap = new THREE.CircleGeometry(w / 2, 14, Math.PI, Math.PI);
    mesh(flap, mat(colors[i % 2], { rough: 0.9, side: THREE.DoubleSide }), { parent: g, pos: [-half - 0.25 + w * (i + 0.5), 3.71, 0.35], cast: false });
    mesh(box(w, 0.14, 0.05, 0.02), mat(colors[i % 2], { rough: 0.9 }), { parent: g, pos: [-half - 0.25 + w * (i + 0.5), 3.77, 0.35] });
  }
  const board = sign(title, colors[0], 3.7, 0.79);
  board.position.set(0, 4.3, 0.34);
  g.add(board);
  // La même enseigne au fond, bien en vue pendant le jeu, sous une frise de festons.
  const inner = sign(title, colors[0], 2.9, 0.62);
  inner.position.set(0, 3.33, back + 0.16);
  g.add(inner);
  for (let i = 0; i < 16; i++) {
    mesh(new THREE.CircleGeometry(width / 32, 14, Math.PI, Math.PI), mat(i % 2 ? colors[1] : accent, { rough: 0.9 }), { parent: g, pos: [-half + (width / 16) * (i + 0.5), 3.72, back + 0.05], cast: false });
  }
  const lights = [
    ...bulbs(g, new THREE.Vector3(-half, 3.62, 0.42), new THREE.Vector3(half, 3.62, 0.42), 30, 0.08),
    ...bulbs(g, new THREE.Vector3(-half + 0.1, 3.2, back + 0.12), new THREE.Vector3(half - 0.1, 3.2, back + 0.12), 22, 0.28),
  ];
  // Des peluches pendues de chaque côté, à gagner.
  const hanging = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const toy = plush(PLUSH_KINDS[(i * 3 + (s > 0 ? 1 : 5)) % PLUSH_KINDS.length], undefined, 0.48);
      toy.position.set(s * (half - 0.28), 2.5 - i * 0.66, -0.55 - i * 0.55);
      toy.rotation.y = -s * 0.55;
      g.add(toy);
      hanging.push(toy);
    }
  }
  return { group: g, lights, hanging };
}

// Le viseur : un anneau et un point, toujours face au joueur.
export function reticle() {
  const g = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const under = material.clone();
  under.color.set('#1d2150');
  const add = (geo, m, order) => {
    const x = new THREE.Mesh(geo, m);
    x.renderOrder = order;
    g.add(x);
  };
  add(new THREE.RingGeometry(0.1, 0.165, 32), under, 20);
  add(new THREE.RingGeometry(0.115, 0.148, 32), material, 21);
  add(new THREE.CircleGeometry(0.027, 16), material, 21);
  for (let k = 0; k < 4; k++) {
    const tick = new THREE.PlaneGeometry(0.03, 0.1).translate(0, 0.2, 0).rotateZ((k * Math.PI) / 2);
    add(tick, material, 21);
  }
  g.userData.material = material;
  return g;
}
