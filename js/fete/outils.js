// Outils partagés par les propositions 101 à 150 : l'écran de choix, les personnages que l'on anime
// soi-même, les échoppes et les ronds d'action.
import { THREE } from '../core.js';
import { paint, box, cyl, ball, cone, ring, put, group, beam, board, cloth, sheet, glow } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';

export { paint, box, cyl, ball, cone, ring, put, group, beam, board, cloth, sheet, glow, Visitor };
export const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 });
export const white = () => paint('#fff7ef', { rough: 0.45 });
export const dark = () => paint('#33294a', { rough: 0.6 });
export const wood = () => paint('#9a6a3c', { rough: 0.9 });
export const stone = () => paint('#9c94ae', { rough: 0.95 });
export const leaf = () => paint('#3f8a4a', { rough: 0.95 });
export const sand = () => paint('#e8cf94', { rough: 1 });
export const chrome = () => paint('#d5dae4', { rough: 0.2, metal: 0.85 });
export const COLORS = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#8b4fc4', '#ff7ab8'];
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const clamp = THREE.MathUtils.clamp;
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const near = (a, b, d) => Math.hypot(a.x - b.x, a.z - b.z) < d;

export const el = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
// Un texte venu de l'extérieur (nom saisi, code reçu) n'est jamais lu comme du balisage.
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Un tirage qui ne change pas de toute la journée.
export function dayRandom(salt = 0, d = new Date()) {
  let s = (d.getFullYear() * 1000 + (d.getMonth() + 1) * 50 + d.getDate() + salt * 7919) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- L'écran de choix ----------
// Un seul écran pour toutes les listes : il se parcourt à la manette comme au doigt.
export class Screen {
  constructor() {
    this.box = el(`<div id="fete-screen" hidden role="dialog" aria-modal="true"><div class="feuille">
      <header><h2></h2><button type="button" class="chip" data-close>Fermer</button></header>
      <p class="text"></p><div class="extra"></div><div class="grid"></div>
    </div></div>`);
    document.body.append(this.box);
    this.title = this.box.querySelector('h2');
    this.text = this.box.querySelector('.text');
    this.extra = this.box.querySelector('.extra');
    this.grid = this.box.querySelector('.grid');
    this.box.querySelector('[data-close]').addEventListener('click', () => this.close());
    this.current = null;
    this.onOpen = this.onClose = () => {};
  }
  get isOpen() { return !this.box.hidden; }

  // « items » : { label, sub, run, disabled, pressed }. « extra » : un élément ajouté tel quel.
  open({ title, text = '', items = [], extra = null, kind = '', closed = null, keep = false }) {
    const already = this.isOpen;
    if (already && !keep) this.current?.closed?.();
    this.current = { closed };
    this.box.dataset.kind = kind;
    this.title.textContent = title;
    this.text.textContent = text;
    this.text.hidden = !text;
    this.extra.replaceChildren(...(extra ? [extra] : []));
    this.grid.replaceChildren(...items.map((item) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = Boolean(item.disabled);
      if (item.pressed !== undefined) b.setAttribute('aria-pressed', String(item.pressed));
      const strong = document.createElement('strong');
      strong.textContent = item.label;
      b.append(strong);
      if (item.art) {
        const art = document.createElement('canvas');
        art.width = item.art.width;
        art.height = item.art.height;
        art.getContext('2d').drawImage(item.art, 0, 0);
        art.setAttribute('aria-hidden', 'true');
        b.prepend(art);
      }
      if (item.sub) {
        const small = document.createElement('small');
        small.textContent = item.sub;
        b.append(small);
      }
      b.addEventListener('click', () => { b.blur(); item.run?.(); });
      return b;
    }));
    this.box.hidden = false;
    if (!already) this.onOpen();
  }
  close() {
    if (!this.isOpen) return;
    this.box.hidden = true;
    const closed = this.current?.closed;
    this.current = null;
    closed?.();
    this.onClose();
  }
}

// ---------- Des personnages que l'on anime soi-même ----------
export function actor(parent, x, z, ry = 0, scale = 1) {
  const v = new Visitor(parent, { scale });
  v.group.position.set(x, 0, z);
  v.group.rotation.y = ry;
  return v;
}
const limbs = (v, legL, legR, armL, armR) => {
  v.legs[0].rotation.x = legL;
  v.legs[1].rotation.x = legR;
  v.arms[0].rotation.set(armL[0], 0, armL[1]);
  v.arms[1].rotation.set(armR[0], 0, armR[1]);
};
export const poses = {
  stand: (v) => limbs(v, 0, 0, [0, -0.12], [0, 0.12]),
  march: (v, t) => {
    const s = Math.sin(t * 6 + v.phase);
    limbs(v, s * 0.55, -s * 0.55, [-s * 0.5, -0.12], [s * 0.5, 0.12]);
  },
  wave: (v, t) => limbs(v, 0, 0, [0, -0.12], [-0.2, 2.5 + Math.sin(t * 8 + v.phase) * 0.35]),
  cheer: (v, t) => {
    const s = Math.sin(t * 9 + v.phase) * 0.2;
    limbs(v, 0, 0, [-0.2, -2.6 - s], [-0.2, 2.6 + s]);
    v.group.position.y = Math.abs(Math.sin(t * 5.5 + v.phase)) * 0.16;
  },
  clap: (v, t) => {
    const s = Math.abs(Math.sin(t * 9 + v.phase)) * 0.35;
    limbs(v, 0, 0, [-1.25, 0.25 - s], [-1.25, -0.25 + s]);
  },
  dance: (v, t) => {
    const s = Math.sin(t * 4 + v.phase);
    limbs(v, Math.max(0, s) * 0.35, Math.max(0, -s) * 0.35, [-0.4 + s * 0.6, -1.2 - s * 0.7], [-0.4 - s * 0.6, 1.2 - s * 0.7]);
    v.body.rotation.z = s * 0.12;
    v.group.position.y = Math.abs(s) * 0.08;
  },
  hold: (v) => limbs(v, 0, 0, [-1.3, 0.35], [-1.3, -0.35]),
  drum: (v, t) => {
    const s = Math.sin(t * 12 + v.phase) * 0.4;
    limbs(v, 0, 0, [-1 + s, 0.1], [-1 - s, -0.1]);
  },
};

// ---------- Une échoppe : comptoir, auvent rayé, enseigne et marchand ----------
export function stall(ctx, x, z, ry, { name, color, width = 4, keeper = true, roof = true } = {}) {
  const g = group(ctx.still, x, 0, z, ry);
  put(g, box(width, 1.05, 0.9), paint(color, { rough: 0.8 }), [0, 0.53, 0.75]);
  put(g, box(width + 0.2, 0.1, 1.1), wood(), [0, 1.1, 0.75]);
  for (const sx of [-width / 2 + 0.15, width / 2 - 0.15]) for (const sz of [-0.9, 1.2]) put(g, cyl(0.07, 0.07, 3, 8), white(), [sx, 1.5, sz]);
  if (roof) {
    put(g, sheet(width + 0.6, 2.7), cloth(color, '#fff7ef', 14), [0, 3.12, 0.15], [-Math.PI / 2 + 0.16, 0, 0]);
    for (let i = 0; i < Math.floor(width * 2); i++) put(g, ball(0.17, 8, 6), paint(i % 2 ? color : '#fff7ef'), [-width / 2 + 0.25 + i * 0.5, 2.9, 1.56]);
  }
  put(g, box(width, 2.4, 0.16), paint('#fff0d8', { rough: 0.9 }), [0, 1.2, -1]);
  const plate = board(name, color, width + 0.4, 0.8);
  const c = Math.cos(ry), s = Math.sin(ry);
  plate.position.set(x + s * 1.3, 3.6, z + c * 1.3);
  plate.rotation.y = ry;
  ctx.root.add(plate);
  const half = { x: Math.abs(c) * (width / 2) + Math.abs(s) * 1.25, z: Math.abs(s) * (width / 2) + Math.abs(c) * 1.25 };
  ctx.solids.push({ x: x + s * 0.1, z: z + c * 0.1, hw: half.x, hd: half.z });
  let who = null;
  if (keeper) {
    who = actor(ctx.moving, x - s * 0.1, z - c * 0.1, ry, 1.02);
    ctx.keepers.push(who);
  }
  // Le point où le client se tient, devant le comptoir.
  return { x: x + s * 2.4, z: z + c * 2.4, keeper: who, plate };
}

// L'enseigne d'un lieu : deux mâts et un panneau lisible des deux côtés.
export function banner(ctx, x, z, name, color, facing = 0, width = 5) {
  const c = Math.cos(facing), s = Math.sin(facing);
  for (const side of [-1, 1]) {
    put(ctx.still, cyl(0.12, 0.15, 3.6, 10), dark(), [x + c * side * (width / 2), 1.8, z - s * side * (width / 2)]);
    put(ctx.still, ball(0.2), gold(), [x + c * side * (width / 2), 3.7, z - s * side * (width / 2)]);
    ctx.solids.push({ x: x + c * side * (width / 2), z: z - s * side * (width / 2), r: 0.2 });
  }
  for (const turn of [0, Math.PI]) {
    const plate = board(name, color, width, width * 0.24);
    plate.position.set(x, 3.9, z);
    plate.rotation.y = facing + turn;
    plate.translateZ(0.06);
    ctx.root.add(plate);
  }
}

// Un rond doré au sol, et ce qu'on peut y faire.
export function spot(ctx, x, z, label, verb, run, r = 1.6) {
  const s = { kind: 'use', x, z, r, label, verb, use: (guest) => run(guest), fete: true };
  ctx.spots.push(s);
  return s;
}

// Une clôture basse, et ses obstacles.
export function railing(ctx, x0, z0, x1, z1, { height = 0.9, pair = wood(), solid = true, step = 1.4 } = {}) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / step));
  for (let i = 0; i <= n; i++) put(ctx.still, cyl(0.07, 0.08, height, 7), pair, [x0 + (dx * i) / n, height / 2, z0 + (dz * i) / n]);
  beam(ctx.still, [x0, height, z0], [x1, height, z1], 0.055, pair, 6);
  beam(ctx.still, [x0, height * 0.55, z0], [x1, height * 0.55, z1], 0.04, pair, 6);
  if (!solid) return;
  const m = Math.max(1, Math.ceil(len / 0.7));
  for (let i = 0; i <= m; i++) ctx.solids.push({ x: x0 + (dx * i) / m, z: z0 + (dz * i) / m, r: 0.22 });
}

// Une plaque de sol posée juste au-dessus de l'herbe.
export function patch(ctx, x, z, w, d, pair, y = 0.035) {
  return put(ctx.still, box(w, 0.05, d, 0.01), pair, [x, y, z]);
}
export function disc(ctx, x, z, r, pair, y = 0.04) {
  return put(ctx.still, cyl(r, r, 0.05, 48), pair, [x, y, z]);
}
