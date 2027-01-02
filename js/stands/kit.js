// Le décor commun des stands : baraque rayée, guirlandes, peluches à gagner.
import { THREE, mat, mesh, canvasTexture, signTexture, RoundedBoxGeometry, rng } from '../core.js';
import { drawWheel } from '../fete/identite.js';
import { mural } from '../fx/paintings.js';
import { Visitor, everyone } from '../park/crowd.js';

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
export const PLUSH_KINDS = ['ours', 'lapin', 'canard', 'panda', 'pingouin', 'pieuvre', 'licorne', 'dragon', 'chat', 'grenouille', 'chien'];
export const PLUSH_NAMES = { ours: 'un ourson', lapin: 'un lapin', canard: 'un canard', panda: 'un panda', pingouin: 'un pingouin', pieuvre: 'une pieuvre', licorne: 'une licorne', dragon: 'un dragon', chat: 'un chat', grenouille: 'une grenouille', chien: 'un chien' };
const COATS = {
  ours: ['#b9824e', '#e9b56a', '#d9707f'], lapin: ['#f4eee6', '#ffc4d4', '#cbb8f0'], canard: ['#ffd23f', '#ffe27a'], panda: ['#f7f4ee'], pingouin: ['#2f3550', '#3f5f8f'],
  pieuvre: ['#ff7ab0', '#8b6fe0', '#43c4c0'], licorne: ['#fbf7ff', '#ffd9ec'], dragon: ['#5cc46a', '#8b4fc4', '#ff7a45'], chat: ['#f2a44a', '#8f95a3', '#2f2a35'], grenouille: ['#7bd45a', '#4fbf8a'], chien: ['#c8894f', '#f4eee6', '#3a2f2a', '#d9b48a'],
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
  if (kind === 'chien') {
    // Les oreilles tombantes, la langue, la queue ; le dalmatien a ses taches.
    for (const s of [-1, 1]) part(new THREE.CapsuleGeometry(0.07, 0.17, 4, 10), color === '#f4eee6' || color === '#fdfdf9' ? dark : furry('#6b4128'), [s * 0.24, 0.76, 0], { rot: [0, 0, s * 0.3], scale: [1, 1, 0.6] });
    part(new THREE.CapsuleGeometry(0.028, 0.05, 4, 8), furry('#ff6f8a'), [0, 0.6, 0.29], { rot: [0.5, 0, 0] });
    part(new THREE.CapsuleGeometry(0.04, 0.22, 4, 8), coat, [0.2, 0.22, -0.26], { rot: [-0.9, 0, -0.5] });
    if (color === '#fdfdf9') for (const [x, y, z] of [[-0.16, 0.36, 0.2], [0.2, 0.22, 0.13], [-0.1, 0.9, 0.14], [0.17, 0.68, 0.19], [0.05, 0.45, 0.24], [-0.24, 0.2, 0.05]]) part(ball(0.045, 8, 6), dark, [x, y, z], { scale: [1, 1, 0.5], cast: false });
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
  g.userData.color = color;
  g.scale.setScalar(scale);
  return g;
}

export const randomPlush = (scale) => plush(pick(PLUSH_KINDS), undefined, scale);

// ---------- Les belles toiles ----------
const shade = (color, k) => `#${new THREE.Color(color).multiplyScalar(k).getHexString()}`;
const tint = (color, k) => `#${new THREE.Color(color).lerp(new THREE.Color('#ffffff'), k).getHexString()}`;

// Un rideau de velours : des plis arrondis, un damas discret et un galon d'or en bas.
const velvets = new Map();
export function velvet(color, repeat = 1) {
  const key = `${color}/${repeat}`;
  if (!velvets.has(key)) {
    const r = rng(1234);
    const t = canvasTexture(512, 512, (g, W, H) => {
      g.fillStyle = shade(color, 0.72);
      g.fillRect(0, 0, W, H);
      // Les plis : clair sur le dessus, sombre au creux.
      for (let x = 0; x < W; x += 64) {
        const fold = g.createLinearGradient(x, 0, x + 64, 0);
        fold.addColorStop(0, 'rgba(10,4,18,0.55)');
        fold.addColorStop(0.45, 'rgba(255,240,230,0.2)');
        fold.addColorStop(0.6, 'rgba(255,240,230,0.06)');
        fold.addColorStop(1, 'rgba(10,4,18,0.55)');
        g.fillStyle = fold;
        g.fillRect(x, 0, 64, H);
      }
      // Le damas : de petites étoiles tissées.
      g.fillStyle = 'rgba(255,224,150,0.28)';
      for (let y = 36; y < H - 70; y += 68) {
        for (let x = 32 + ((y / 68) % 2) * 32; x < W; x += 64) {
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2, d = i % 2 ? 3 : 9;
            g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
          }
          g.fill();
        }
      }
      // Le grain du tissu.
      for (let i = 0; i < 5200; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
        g.fillRect(r() * W, r() * H, 1.5, 4);
      }
      // Le galon et ses glands, en bas.
      g.fillStyle = '#c8962c';
      g.fillRect(0, H - 40, W, 14);
      g.fillStyle = '#ffd86a';
      g.fillRect(0, H - 38, W, 5);
      for (let x = 8; x < W; x += 16) {
        g.fillStyle = x % 32 === 8 ? '#e2b13c' : '#ffd86a';
        g.beginPath();
        g.moveTo(x - 6, H - 26);
        g.lineTo(x + 6, H - 26);
        g.lineTo(x, H - 3);
        g.fill();
      }
    });
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.x = repeat;
    velvets.set(key, mat('#ffffff', { map: t, rough: 0.95, side: THREE.DoubleSide }));
  }
  return velvets.get(key);
}

// La toile du toit : bandes satinées, coutures, étoiles peintes et liseré d'or.
const roofs = new Map();
export function awning(a, b, count = 7) {
  const key = a + b + count;
  if (!roofs.has(key)) {
    const r = rng(4321);
    const t = canvasTexture(512, 256, (g, W, H) => {
      const w = W / (count * 2);
      for (let i = 0; i < count * 2; i++) {
        const c = i % 2 ? b : a;
        const band = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
        band.addColorStop(0, shade(c, 0.74));
        band.addColorStop(0.5, tint(c, 0.16));
        band.addColorStop(1, shade(c, 0.74));
        g.fillStyle = band;
        g.fillRect(i * w, 0, w + 1, H);
        g.fillStyle = '#ffd86a';
        g.fillRect(i * w - 1, 0, 2, H);
        if (i % 2 === 0) {
          for (let y = 34; y < H - 40; y += 74) {
            g.beginPath();
            for (let k = 0; k < 10; k++) {
              const at = (k / 10) * Math.PI * 2 - Math.PI / 2, d = k % 2 ? w * 0.11 : w * 0.26;
              g.lineTo(i * w + w / 2 + Math.cos(at) * d, y + Math.sin(at) * d);
            }
            g.fill();
          }
        }
      }
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
        g.fillRect(r() * W, r() * H, 3, 1.5);
      }
      g.fillStyle = '#c8962c';
      g.fillRect(0, H - 16, W, 16);
      g.fillStyle = '#ffd86a';
      for (let x = 10; x < W; x += 26) {
        g.beginPath();
        g.arc(x, H - 8, 5, 0, Math.PI * 2);
        g.fill();
      }
    });
    roofs.set(key, mat('#ffffff', { map: t, rough: 0.8, side: THREE.DoubleSide }));
  }
  return roofs.get(key);
}

const RIBBONS = ['#ff7ab8', '#ffb52e', '#5cc4ff', '#8fd14f', '#b06ae8', '#e2475f'];

// Un lot emballé : la boîte, son ruban et son nœud.
function parcel(parent, x, y, z, color, s = 0.26) {
  mesh(box(s, s, s, 0.03), paint(color, 0.5), { parent, pos: [x, y + s / 2, z] });
  const gold = glow('#ffd34a', 0.18, 0.5);
  mesh(box(s * 0.2, s * 1.04, s * 1.04, 0.01), gold, { parent, pos: [x, y + s / 2, z] });
  mesh(box(s * 1.04, s * 0.2, s * 1.04, 0.01), gold, { parent, pos: [x, y + s / 2, z] });
  for (const e of [-1, 1]) mesh(new THREE.TorusGeometry(s * 0.16, s * 0.05, 6, 14), gold, { parent, pos: [x + e * s * 0.13, y + s * 1.08, z], rot: [0, 0, e * 0.6] });
}

// Une coupe dorée.
function cup(parent, x, y, z) {
  const gold = metal('#ffcf4a');
  mesh(cyl(0.09, 0.11, 0.05, 16), gold, { parent, pos: [x, y + 0.025, z] });
  mesh(cyl(0.025, 0.035, 0.11, 10), gold, { parent, pos: [x, y + 0.11, z] });
  mesh(cyl(0.12, 0.05, 0.17, 18), gold, { parent, pos: [x, y + 0.25, z] });
  for (const e of [-1, 1]) mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), gold, { parent, pos: [x + e * 0.125, y + 0.26, z] });
}

// Une étagère garnie : peluches, paquets et coupes, au hasard mais toujours pleine.
function prizeShelf(parent, width, seed, gift) {
  mesh(box(width, 0.07, 0.46), wood(), { parent, pos: [0, 0, 0] });
  mesh(box(width, 0.05, 0.03, 0.01), glow('#ffd34a', 0.2, 0.7), { parent, pos: [0, -0.005, 0.24] });
  const r = rng(seed), n = Math.max(2, Math.round(width / 0.46));
  for (let i = 0; i < n; i++) {
    const x = -width / 2 + (width / n) * (i + 0.5), kind = Math.floor(r() * 8);
    if (kind === 0) parcel(parent, x, 0.035, 0, RIBBONS[Math.floor(r() * RIBBONS.length)]);
    else if (kind === 1) cup(parent, x, 0.035, 0);
    else {
      const pet = PLUSH_KINDS[Math.floor(r() * PLUSH_KINDS.length)], coats = COATS[pet];
      const scale = 0.33 + r() * 0.07;
      const toy = gift ? gift(scale) : plush(pet, coats[Math.floor(r() * coats.length)], scale);
      toy.position.set(x, 0.035, 0.02);
      toy.rotation.y = (r() - 0.5) * 0.5;
      parent.add(toy);
    }
  }
}

// Le chapiteau au-dessus du stand : deux pans de toile, leurs chevrons, le pignon du fond et ses lanternes.
const EAVE = 3.72, RIDGE = 5.05;
function canopy(half, back, colors, accent, deep) {
  const g = new THREE.Group(), lift = RIDGE - EAVE, slope = Math.hypot(half, lift), tilt = Math.atan2(lift, half), long = 0.3 - back, mid = (0.3 + back) / 2;
  const cloth = awning(colors[0], colors[1], 5), timber = wood(), gold = glow('#ffd34a', 0.25, 0.8);
  const add = (geo, pair, pos, o = {}) => mesh(geo, pair, { parent: g, pos, cast: false, ...o });
  for (const s of [-1, 1]) {
    // La toile : ses bandes descendent du faîte vers les côtés.
    const sheet = new THREE.PlaneGeometry(long, slope).rotateX(Math.PI / 2).rotateY(Math.PI / 2);
    add(sheet, cloth, [s * half / 2, EAVE + lift / 2, mid], { rot: [0, 0, -s * tilt] });
    add(box(0.12, 0.14, long, 0.03), timber, [s * half, EAVE, mid]);
    const n = Math.max(3, Math.round(long / 1.5));
    for (let i = 0; i <= n; i++) add(box(slope, 0.09, 0.09, 0.02), timber, [s * half / 2, EAVE + lift / 2 - 0.07, back + 0.05 + ((long - 0.1) * i) / n], { rot: [0, 0, -s * tilt] });
  }
  add(box(0.14, 0.18, long, 0.03), timber, [0, RIDGE - 0.1, mid]);
  // Le pignon, derrière l'enseigne du fond : velours, galon et rosace.
  const gable = new THREE.Shape([new THREE.Vector2(-half, EAVE - 0.05), new THREE.Vector2(half, EAVE - 0.05), new THREE.Vector2(0, RIDGE)]);
  add(new THREE.ShapeGeometry(gable), paint(shade(deep, 0.62), 0.95), [0, 0, back + 0.01]);
  add(new THREE.CircleGeometry(0.42, 32), gold, [0, EAVE + 0.55, back + 0.03]);
  add(new THREE.CircleGeometry(0.34, 5, Math.PI / 2), paint(accent), [0, EAVE + 0.55, back + 0.05]);
  // Des lanternes au bout de leur cordon, le long du faîte.
  for (let i = 0; i < Math.round(long / 1.6); i++) {
    const z = back + 1 + i * 1.6;
    for (const s of [-1, 1]) {
      const x = s * half * 0.5, top = RIDGE - lift * 0.5, drop = 0.34 + (i % 2) * 0.16;
      add(cyl(0.01, 0.01, drop, 5), paint('#2a2148'), [x, top - drop / 2, z]);
      add(ball(0.13, 14, 10), glow(['#ffdf8a', '#ffc27a', '#fff1c4'][(i + (s > 0 ? 1 : 0)) % 3], 0.9, 1.5), [x, top - drop - 0.1, z], { scale: [1, 1.15, 1] });
      for (const e of [-0.125, 0.125]) add(cyl(0.06, 0.06, 0.035, 10), gold, [x, top - drop - 0.1 + e * 1.1, z]);
    }
  }
  return { g, under: (x) => RIDGE - (Math.abs(x) / half) * lift - 0.12 };
}

// Une personne au fond du stand. Elle ne compte pas parmi les promeneurs du parc.
export function extra(parent, x, z, ry, scale, wear = null) {
  const v = new Visitor(parent, { scale, wear });
  everyone.splice(everyone.indexOf(v), 1);
  v.group.position.set(x, 0, z);
  v.group.rotation.y = ry;
  return v;
}

// La baraque : plancher, velours, fresque peinte, murs de lots, auvent festonné, enseigne, guirlandes,
// le forain et ses clients au fond.
export function booth({ id = 'canards', title, colors = ['#e2475f', '#fff4e4'], accent = '#ffb52e', width = 8.4, depth = 4.6, floor = true, cast = true, painted = true, gift = null }) {
  const g = new THREE.Group();
  const half = width / 2;
  const back = -depth;
  // La couleur profonde du stand : la première, sauf si elle est trop claire.
  const deep = colors[0];
  if (floor) {
    mesh(box(width + 0.4, 0.2, depth + 1.2), wood(), { parent: g, pos: [0, -0.1, -depth / 2 + 0.4] });
    mesh(box(2.3, 0.02, depth - 0.6, 0.01), velvet(deep, 1), { parent: g, pos: [0, 0.005, -depth / 2 + 0.2], cast: false });
    for (const s of [-1, 1]) mesh(box(0.07, 0.03, depth - 0.6, 0.01), paint('#ffd86a', 0.4), { parent: g, pos: [s * 1.19, 0.008, -depth / 2 + 0.2], cast: false });
  }
  mesh(new THREE.PlaneGeometry(width, 3.7), velvet(deep, 2), { parent: g, pos: [0, 1.85, back] });
  // La fresque peinte du stand, dans son cadre ; pas derrière des cibles qui lui ressembleraient.
  if (painted) {
    const picture = mural(id, colors);
    picture.material.color.setScalar(0.86);
    picture.position.set(0, 1.7, back + 0.03);
    picture.scale.setScalar(0.94);
    g.add(picture);
  }
  for (const s of [-1, 1]) {
    // Le rideau va jusqu'au comptoir : les lots du devant ont eux aussi leur mur.
    mesh(new THREE.PlaneGeometry(depth + 0.3, 3.75), velvet(deep, 2), { parent: g, pos: [s * half, 1.87, back + (depth + 0.3) / 2], rot: [0, -s * Math.PI / 2, 0], cast: false });
    for (const z of [0.25, back]) {
      mesh(cyl(0.09, 0.1, 3.75, 14), paint(accent), { parent: g, pos: [s * half, 1.87, z] });
      mesh(ball(0.15), glow('#fff1a8', 0.35, 0.9), { parent: g, pos: [s * half, 3.85, z] });
    }
    // Les murs de lots, au fond de chaque côté de la fresque.
    const wide = half - 2.62;
    [0.72, 1.55, 2.38].forEach((y, row) => {
      const shelf = new THREE.Group();
      shelf.position.set(s * (2.58 + wide / 2), y, back + 0.27);
      prizeShelf(shelf, wide, 300 + row * 7 + (s > 0 ? 50 : 0) + id.length, gift);
      g.add(shelf);
    });
    // Et le long des côtés, tournés vers le joueur.
    [1.25, 2.3].forEach((y, row) => {
      const shelf = new THREE.Group();
      shelf.position.set(s * (half - 0.26), y, back + depth * 0.34);
      shelf.rotation.y = -s * Math.PI / 2;
      prizeShelf(shelf, depth * 0.42, 700 + row * 11 + (s > 0 ? 90 : 0) + id.length, gift);
      g.add(shelf);
    });
  }
  const roof = canopy(half, back, colors, accent, deep);
  g.add(roof.g);
  // Auvent : une toile en pente puis une frise de festons. À part, pour pouvoir l'effacer.
  const front = new THREE.Group();
  g.add(front);
  mesh(new THREE.PlaneGeometry(width + 0.5, 1.7), awning(colors[0], colors[1], 8), { parent: front, pos: [0, 4.06, -0.42], rot: [-1.15, 0, 0] });
  const n = 18, w = (width + 0.5) / n;
  for (let i = 0; i < n; i++) {
    const flap = new THREE.CircleGeometry(w / 2, 14, Math.PI, Math.PI);
    mesh(flap, mat(colors[i % 2], { rough: 0.9, side: THREE.DoubleSide }), { parent: front, pos: [-half - 0.25 + w * (i + 0.5), 3.71, 0.35], cast: false });
    mesh(box(w, 0.14, 0.05, 0.02), mat(colors[i % 2], { rough: 0.9 }), { parent: front, pos: [-half - 0.25 + w * (i + 0.5), 3.77, 0.35] });
    mesh(ball(0.035, 8, 6), metal('#ffcf4a'), { parent: front, pos: [-half - 0.25 + w * (i + 0.5), 3.71 - w / 2, 0.35], cast: false });
  }
  const board = sign(title, colors[0], 3.7, 0.79);
  board.position.set(0, 4.3, 0.34);
  front.add(board);
  // La même enseigne au fond, bien en vue pendant le jeu, sous une frise de festons.
  const inner = sign(title, colors[0], 2.9, 0.62);
  inner.position.set(0, 3.33, back + 0.16);
  g.add(inner);
  const flags = Math.round(width / 0.4);
  for (let i = 0; i < flags; i++) {
    mesh(new THREE.CircleGeometry(width / flags / 2, 14, Math.PI, Math.PI), mat(i % 2 ? colors[1] : accent, { rough: 0.9 }), { parent: g, pos: [-half + (width / flags) * (i + 0.5), 3.72, back + 0.05], cast: false });
  }
  const lights = [
    ...bulbs(front, new THREE.Vector3(-half, 3.62, 0.42), new THREE.Vector3(half, 3.62, 0.42), 38, 0.08),
    ...bulbs(g, new THREE.Vector3(-half + 0.1, 3.2, back + 0.12), new THREE.Vector3(half - 0.1, 3.2, back + 0.12), 30, 0.28),
  ];
  // Des peluches pendues de chaque côté, à gagner.
  const hanging = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const toy = gift ? gift(0.5) : plush(PLUSH_KINDS[(i * 3 + (s > 0 ? 1 : 5)) % PLUSH_KINDS.length], undefined, 0.5);
      // Chacun pend d'un crochet de la charpente, au bout de son cordon.
      const x = s * (half - 0.45), z = -0.15 - i * 0.55, top = roof.under(x), hook = new THREE.Group();
      hook.position.set(x, top, z);
      const drop = top - (2.62 - i * 0.55) - 0.5;
      toy.position.set(0, -drop - 0.5, 0);
      toy.rotation.y = -s * 0.55;
      hook.add(toy);
      mesh(cyl(0.012, 0.012, drop, 6), paint('#ffd86a', 0.5), { parent: hook, pos: [0, -drop / 2, 0], cast: false });
      mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), metal('#ffcf4a'), { parent: hook, pos: [0, -0.02, 0], cast: false });
      mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 14), glow('#ffd34a', 0.2, 0.5), { parent: hook, pos: [0, -drop, 0], rot: [Math.PI / 2, 0, 0], cast: false });
      g.add(hook);
      hanging.push(hook);
    }
  }
  // Au fond : le forain d'un côté, un enfant et un visiteur de l'autre.
  const people = [];
  if (cast) {
    people.push(extra(g, -(half - 0.75), back + 0.8, 0.42, 1.04, { top: deep, pants: '#2b2b33', cap: accent }));
    people.push(extra(g, half - 0.65, back + 0.75, -0.45, 0.98));
    people.push(extra(g, half - 1.15, back + 1.1, -0.3, 0.72));
  }
  return { group: g, lights, hanging, people, front, roof: roof.g };
}

// La petite vie du fond : on salue, on regarde, et l'on applaudit quand le lot tombe.
export function cheer(people, time, joy) {
  people.forEach((v, i) => {
    const t = time + i * 2.3;
    const wave = i === 0 ? Math.max(0, Math.min(1, 2 - Math.abs((t % 9) - 6))) : 0;
    v.body.rotation.y = Math.sin(t * 0.55) * 0.18;
    v.group.position.y = joy > 0 ? Math.abs(Math.sin(t * 8)) * 0.14 * Math.min(1, joy) : 0;
    v.arms.forEach((arm, k) => {
      const side = k ? 1 : -1;
      if (joy > 0) arm.rotation.set(-2.7, 0, side * (0.25 + Math.sin(t * 11) * 0.22));
      else if (k === 1 && wave) arm.rotation.set(-wave * 0.3, 0, 0.08 + wave * (2.3 + Math.sin(t * 9) * 0.3));
      else arm.rotation.set(Math.sin(t * 1.4 + k) * 0.05, 0, side * 0.1);
    });
  });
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
