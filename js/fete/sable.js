// Le sable de la plage : des pièces une à une ou des châteaux entiers, à la taille et avec le décor
// voulus, des trous à la pelle, et l'on peut s'ensevelir. Quelques châteaux sont déjà là pour donner des idées.
import { THREE, applyStyle, rng } from '../core.js';
import { FETE } from '../layout.js';
import { bake } from '../park/kit.js';
import { paint, box, cyl, ball, cone, ring, put, group, gold, dark, COLORS } from './outils.js';
import { swapSolids } from './dedales.js';
import { bit } from './epreuves.js';
import { sound } from '../audio.js';
import { OBJETS, TEINTES, MOTIFS, gear, reach } from './baigneurs.js';
import { SANDS, MODELS, SIZES, DECOS, AROUNDS, useSand, wet, pale, deep, flag, tower, wall, decorate, surround } from './sable-modeles.js';

const tmp = new THREE.Vector3(), fling = new THREE.Vector3();

// Chaque pièce : son nom, sa forme, son encombrement et sa hauteur (on peut empiler par-dessus).
export const SHAPES = [
  {
    name: 'Château fort', r: 1.35, top: 0.55,
    make(g, r) {
      put(g, box(2, 0.14, 2, 0.03), pale(), [0, 0.07, 0]);
      for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) tower(g, x, z, 0.28, 0.75, COLORS[Math.floor(r() * 6)]);
      wall(g, 0, -0.85, 1.3, 0);
      wall(g, -0.85, 0, 1.3, Math.PI / 2);
      wall(g, 0.85, 0, 1.3, Math.PI / 2);
      for (const x of [-0.5, 0.5]) wall(g, x, 0.85, 0.42, 0);
      put(g, box(0.5, 0.16, 0.3, 0.02), wet(), [0, 0.5, 0.85]);
      tower(g, 0, -0.15, 0.4, 1.05, '#3f7fd8');
      flag(g, 0, 2, -0.15);
    },
  },
  {
    name: 'Donjon', r: 0.65, top: 1.2,
    make(g) { tower(g, 0, 0, 0.55, 1.15); for (const s of [-0.5, 0.5]) tower(g, s, 0.35, 0.18, 0.55, '#8b4fc4'); },
  },
  { name: 'Tour pointue', r: 0.34, top: 0.95, make(g, r) { tower(g, 0, 0, 0.3, 0.75, COLORS[Math.floor(r() * 6)]); } },
  { name: 'Muraille', r: 0.6, top: 0.42, make(g) { wall(g, 0, 0, 1.3, 0); } },
  {
    name: 'Pyramide', r: 1, top: 1.05,
    make(g) { for (let i = 0; i < 6; i++) put(g, box(1.7 - i * 0.27, 0.18, 1.7 - i * 0.27, 0.015), i % 2 ? pale() : wet(), [0, 0.09 + i * 0.18, 0]); put(g, cone(0.12, 0.2, 4), gold(), [0, 1.18, 0]); },
  },
  {
    name: 'Palais à coupoles', r: 1.15, top: 0.7,
    make(g) {
      put(g, box(1.5, 0.6, 1.1, 0.04), wet(), [0, 0.3, 0]);
      put(g, ball(0.45, 14, 10), pale(), [0, 0.62, 0], null, [1, 0.9, 1]);
      put(g, cone(0.07, 0.3, 8), gold(), [0, 1.14, 0]);
      for (const x of [-0.88, 0.88]) {
        put(g, cyl(0.13, 0.15, 1.15, 10), wet(), [x, 0.57, 0.3]);
        put(g, ball(0.18, 10, 8), pale(), [x, 1.2, 0.3], null, [1, 1.3, 1]);
      }
      for (const x of [-0.42, 0, 0.42]) put(g, box(0.18, 0.32, 0.04), deep(), [x, 0.18, 0.56]);
    },
  },
  {
    name: 'Tortue de sable', r: 0.85, top: 0.45,
    make(g) {
      put(g, ball(0.6, 14, 10), wet(), [0, 0.02, 0], null, [1, 0.7, 1.15]);
      for (let i = 0; i < 6; i++) put(g, ball(0.16, 8, 6), pale(), [Math.cos(i * 1.047) * 0.3, 0.36, Math.sin(i * 1.047) * 0.34], null, [1, 0.35, 1]);
      put(g, ball(0.2, 10, 8), pale(), [0, 0.18, 0.82]);
      for (const x of [-0.07, 0.07]) put(g, ball(0.035), dark(), [x, 0.27, 0.98]);
      for (const [x, z] of [[-0.62, 0.38], [0.62, 0.38], [-0.55, -0.5], [0.55, -0.5]]) put(g, ball(0.22, 8, 6), pale(), [x, 0.05, z], null, [1.2, 0.35, 0.8]);
    },
  },
  {
    name: 'Sirène', r: 1, top: 0.35,
    make(g) {
      put(g, ball(0.26, 10, 8), pale(), [0, 0.16, -0.6]);
      put(g, ball(0.3, 10, 8), wet(), [0, 0.1, -0.2], null, [1, 0.6, 1.5]);
      for (let i = 0; i < 5; i++) put(g, ball(0.25 - i * 0.03, 10, 8), paint('#6fc7b0', { rough: 1 }), [Math.sin(i * 0.7) * 0.18, 0.09, 0.2 + i * 0.22], null, [1, 0.55, 1.2]);
      for (const s of [-1, 1]) put(g, cone(0.16, 0.36, 6), paint('#6fc7b0'), [s * 0.16, 0.06, 1.36], [Math.PI / 2, 0, -s * 0.8], [1, 1, 0.3]);
      for (let i = 0; i < 9; i++) put(g, ball(0.09, 7, 5), paint('#e8a23a'), [Math.cos(i * 0.6) * 0.34, 0.07, -0.75 - Math.abs(Math.sin(i * 0.9)) * 0.14]);
    },
  },
  { name: 'Drapeau', r: 0.1, top: 0, make(g, r) { flag(g, 0, 0, 0, COLORS[Math.floor(r() * 6)]); put(g, ball(0.09), pale(), [0, 0.02, 0]); } },
  {
    name: 'Coquillage', r: 0.18, top: 0.08,
    make(g, r) { const c = ['#ff9fbf', '#fff0d8', '#ffb27a'][Math.floor(r() * 3)]; for (let i = 0; i < 5; i++) put(g, ball(0.09, 8, 6), paint(c, { rough: 0.3 }), [Math.sin((i - 2) * 0.55) * 0.13, 0.04, Math.cos((i - 2) * 0.55) * 0.13], [0, (i - 2) * 0.55, 0], [0.55, 0.35, 1.4]); },
  },
  {
    name: 'Douve', r: 1.9, top: 0, ground: true,
    make(g) {
      put(g, new THREE.RingGeometry(1.45, 1.85, 40), paint('#3fb6d8', { rough: 0.15 }), [0, 0.07, 0], [-Math.PI / 2, 0, 0]);
      for (const r of [1.43, 1.87]) put(g, ring(r, 0.07, 40), wet(), [0, 0.07, 0]);
    },
  },
];

export function sandPlay(ctx) {
  const c = FETE.plage;
  const bounds = { x0: c.x - 14.5, x1: c.x + 6.4, z0: c.z - 40, z1: c.z + 40 };
  const onSand = (p) => p.x > bounds.x0 && p.x < bounds.x1 && p.z > bounds.z0 && p.z < bounds.z1;
  const root = group(ctx.moving);
  const pieces = [], holes = [];
  let shape = 0, seed = 5, solids = [];
  // Les choix en cours : château entier (0 : pièce par pièce), taille, décorations, décor, sable.
  let model = 0, size = 1, deco = 0, around = 0, sand = 0;

  // Les objets de plage posés par les promeneurs : lequel, sa couleur et son motif.
  let thing = 0, tint = 0, motif = 0, thingSolids = [];
  const things = [];
  const settle = (walk) => {
    const next = things.flatMap((t) => t.solids);
    swapSolids(walk, thingSolids, next);
    thingSolids = next;
  };
  const lift = (t) => {
    root.remove(t.g);
    const i = t.spot ? ctx.park.spots.indexOf(t.spot) : -1;
    if (i < 0) return;
    ctx.park.spots.splice(i, 1);
    t.spot.mark.removeFromParent();
  };
  const mine = (walk) => [...things].reverse().find((t) => t.owner === walk);
  const nearby = (walk) => things.find((t) => Math.hypot(t.x - walk.pos.x, t.z - walk.pos.z) < t.r + 0.9);

  const collide = (walk) => {
    const next = pieces.flatMap((p) => p.solids);
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
  };
  // Une pièce posée par-dessus une autre se perche sur elle.
  const under = (x, z) => pieces.reduce((best, p) => (!p.ground && p.top > 0 && Math.hypot(p.x - x, p.z - z) < p.r * 0.7 ? Math.max(best, p.y + p.top) : best), 0);
  const describe = (k, m) => (m ? MODELS[m - 1] : SHAPES[k]);
  // Dessine un ouvrage d'après sa fiche (forme ou château, taille, sable, décorations, décor).
  const raise = (piece) => {
    const made = describe(piece.shape, piece.model), k = SIZES[piece.size].k;
    const s = made.ground ? 1 : k;
    Object.assign(piece, { r: made.r * s, ground: made.ground, top: piece.model ? 0 : made.top * s });
    piece.y = made.ground || piece.model ? 0 : under(piece.x, piece.z);
    const g = group(root, piece.x, piece.y + 0.03, piece.z, piece.ry);
    const core = group(g);
    core.scale.setScalar(s);
    useSand(piece.sand);
    made.make(core, rng(piece.seed));
    if (piece.deco) decorate(core, DECOS[piece.deco], made.r, made.tips ?? (made.top ? [[0, made.top + 0.1, 0]] : []));
    surround(g, AROUNDS[piece.around], made.r * s);
    bake(g);
    applyStyle(g);
    piece.g = g;
    // Les obstacles : un rond pour une pièce ; mur par mur pour un château, on peut entrer dans sa cour.
    const cos = Math.cos(piece.ry), sin = Math.sin(piece.ry);
    piece.solids = piece.model ? made.walk.map(([x, z, r, h]) => ({ x: piece.x + (x * cos + z * sin) * s, z: piece.z + (-x * sin + z * cos) * s, r: r * s, h: h * s }))
      : !made.ground && piece.r > 0.25 ? [{ x: piece.x, z: piece.z, r: piece.r * 0.7, h: piece.y + piece.top }] : [];
  };
  const place = (what) => {
    const piece = { shape: 0, model: 0, size: 1, deco: 0, around: 0, sand: 0, seed: seed++, born: 0, solids: [], ...what };
    raise(piece);
    pieces.push(piece);
    if (pieces.length > 60) root.remove(pieces.shift().g);
    return piece;
  };
  // Les châteaux déjà bâtis par les vacanciers, tout le long de la plage.
  [[0, -11, -33], [4, -10, -19], [1, 3, -31], [6, -9.5, -6], [0, -3, 3], [5, -11, 17], [7, 3.5, 12], [2, -8.5, 28], [0, 2.5, 30], [8, -3, 3]].forEach(([k, x, z], i) => place({ shape: k, x: c.x + x, z: c.z + z, ry: i * 1.3 }));
  place({ shape: 10, x: c.x - 3, z: c.z + 3, ry: 0 });
  collide(null);

  const aim = (walk, d) => tmp.set(walk.pos.x + Math.sin(walk.facing) * d, 0, walk.pos.z + Math.cos(walk.facing) * d);
  const sandBurst = (x, z, count = 18, y = 0.3) => {
    for (let i = 0; i < count; i++) ctx.effects.spray.emit(tmp.set(x + (Math.random() - 0.5) * 0.7, y, z + (Math.random() - 0.5) * 0.7), fling.set((Math.random() - 0.5) * 2, 1 + Math.random() * 2.4, (Math.random() - 0.5) * 2), '#e8cf94', 0.24);
    sound.hiss(0.3, { freq: 900, gain: 0.2 });
  };
  // Assez de sable de part et d'autre pour un ouvrage de ce rayon.
  const fits = (at, r) => onSand(at) && at.x - r * 0.75 > bounds.x0 && at.x + r * 0.75 < bounds.x1;

  // Rien de fixe (parasol, transat, poste de secours) là où l'on veut bâtir ?
  const roomy = (walk, at, r) => {
    const ours = new Set(solids), margin = r > 1.5 ? 1.3 : 0;
    return fits(at, r) && !walk.solids.some((o) => !ours.has(o) && !o.shore && Math.abs(o.x - at.x) < 12 && Math.hypot(o.x - at.x, o.z - at.z) < r * 0.8 + (o.r ?? Math.max(o.hw ?? 0.3, o.hd ?? 0.3)) + margin);
  };
  // Devant soi ; si la place est prise, un peu de côté ou plus loin.
  const free = (walk, r) => {
    const d = Math.max(1.1, r + 0.75);
    if (r > 0.5) {
      for (const further of [0, 1.2, 2.4]) {
        for (const turn of [0, 0.4, -0.4, 0.8, -0.8]) {
          const at = { x: walk.pos.x + Math.sin(walk.facing + turn) * (d + further), z: walk.pos.z + Math.cos(walk.facing + turn) * (d + further) };
          if (roomy(walk, at, r)) return at;
        }
      }
    }
    return aim(walk, d);
  };

  // « plain » : la pièce seule, telle quelle, pour les défis.
  const build = (p, { plain = false } = {}) => {
    const what = plain ? { shape, sand } : { shape, model, size, deco, around, sand };
    const made = describe(shape, what.model ?? 0), r = made.r * (made.ground ? 1 : SIZES[what.size ?? 1].k);
    const at = plain ? aim(p.walk, Math.max(1.1, r + 0.75)) : free(p.walk, r);
    if (!fits(at, r)) return ctx.open('toast', p.guest, onSand(at) ? 'Pas assez de place ici : éloignez-vous du bord.' : 'Trop près de l’eau : reculez un peu.');
    // La façade regarde son bâtisseur.
    const piece = place({ ...what, x: at.x, z: at.z, ry: Math.atan2(p.walk.pos.x - at.x, p.walk.pos.z - at.z), owner: plain ? null : p.walk });
    piece.g.scale.y = 0.05;
    piece.born = 0.001;
    collide(p.walk);
    sandBurst(piece.x, piece.z, 20 + Math.round(r * 8), piece.y + 0.3);
    p.walk.hero.perform?.(1);
    ctx.open('sand', p.guest, { name: made.name, total: pieces.length });
  };

  // La taille, le sable, les décorations et le décor changent aussitôt le dernier ouvrage du joueur.
  const redress = (p, change) => {
    const walk = p?.walk;
    const piece = walk && [...pieces].reverse().find((x) => x.owner === walk);
    if (!piece || Math.hypot(piece.x - walk.pos.x, piece.z - walk.pos.z) > 16) return;
    Object.assign(piece, change);
    root.remove(piece.g);
    const made = describe(piece.shape, piece.model), r = made.r * (made.ground ? 1 : SIZES[piece.size].k);
    // Devenu trop grand pour rester là, il recule.
    const dx = piece.x - walk.pos.x, dz = piece.z - walk.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d < r + 0.75) {
      const at = { x: walk.pos.x + (dx / d) * (r + 0.75), z: walk.pos.z + (dz / d) * (r + 0.75) };
      if (fits(at, r)) Object.assign(piece, at);
    }
    const at = pieces.indexOf(piece);
    pieces.splice(at, 1);
    raise(piece);
    pieces.splice(at, 0, piece);
    piece.born = 0;
    collide(walk);
    sandBurst(piece.x, piece.z, 16);
  };

  const setDown = (p) => {
    const walk = p.walk, r = reach(thing), at = free(walk, r);
    if (!fits(at, r)) return ctx.open('toast', p.guest, onSand(at) ? 'Pas assez de place ici : éloignez-vous du bord.' : 'Trop près de l’eau : reculez un peu.');
    const t = { what: thing, x: at.x, z: at.z, ry: walk.facing, owner: walk };
    Object.assign(t, gear(ctx, root, t.what, t.x, t.z, t.ry, tint, motif, { live: true }));
    things.push(t);
    if (things.length > 40) lift(things.shift());
    settle(walk);
    sandBurst(t.x, t.z, 16);
    walk.hero.perform?.(1);
  };
  const tidy = (p) => {
    const t = nearby(p.walk);
    if (!t) return;
    lift(t);
    things.splice(things.indexOf(t), 1);
    settle(p.walk);
    sandBurst(t.x, t.z, 12);
  };
  // La couleur et le motif changent aussitôt le dernier objet posé par le joueur.
  const repaint = (p) => {
    const walk = p?.walk, t = walk && mine(walk);
    if (!t || Math.hypot(t.x - walk.pos.x, t.z - walk.pos.z) > 16) return;
    lift(t);
    Object.assign(t, gear(ctx, root, t.what, t.x, t.z, t.ry, tint, motif, { live: true }));
    settle(walk);
  };

  const dig = (p, quiet) => {
    const at = aim(p.walk, 1.15);
    if (!onSand(at)) return ctx.open('toast', p.guest, 'Ici, la mer rebouche tout. Reculez un peu.');
    let hole = holes.find((h) => Math.hypot(h.x - at.x, h.z - at.z) < h.size + 0.3);
    if (!hole) {
      hole = { x: at.x, z: at.z, depth: 0, size: 0.4, g: group(root, at.x, 0.07, at.z) };
      holes.push(hole);
      if (holes.length > 24) root.remove(holes.shift().g);
    }
    hole.depth = Math.min(4, hole.depth + 1);
    hole.size = 0.32 + hole.depth * 0.17;
    hole.g.clear();
    useSand(sand);
    const s = hole.size;
    // Le creux : des cercles de plus en plus sombres, et le bourrelet de sable retiré.
    ['#b08a50', '#8a6636', '#63461f', '#3f2b12'].slice(0, hole.depth).forEach((color, i) => put(hole.g, new THREE.CircleGeometry(s * (1 - i * 0.2), 24), paint(color, { rough: 1 }), [0, i * 0.004, -i * 0.03], [-Math.PI / 2, 0, 0]));
    put(hole.g, ring(s + 0.07, 0.07 + hole.depth * 0.02, 24), pale(), [0, 0, 0]);
    put(hole.g, ball(0.2 + hole.depth * 0.09, 10, 8), wet(), [s + 0.35, -0.02, 0.1], null, [1, 0.6, 1]);
    applyStyle(hole.g);
    sandBurst(hole.x, hole.z, 14);
    p.walk.hero.perform?.(1);
    // De temps en temps, la pelle tombe sur quelque chose.
    if (quiet) return;
    if (hole.depth > 1 && Math.random() < 0.3) ctx.open('reward', p.guest, { n: 3, text: ['Un coquillage nacré !', 'Une vieille pièce d’or !', 'Un crabe tout surpris !', 'Une bouteille avec un message !'][Math.floor(Math.random() * 4)] });
    else ctx.open('toast', p.guest, hole.depth < 4 ? 'Un coup de pelle. Creusez encore au même endroit.' : 'Quel trou ! On ne peut pas aller plus profond.');
  };

  // S'ensevelir : couché sur le dos, un monticule par-dessus, seule la tête dépasse.
  const mounds = new Map();
  const bury = (p) => {
    const walk = p.walk;
    if (walk.stance?.kind === 'buried') return void (walk.stance.out = true);
    walk.wear?.('walk');
    useSand(sand);
    const x = walk.pos.x, z = walk.pos.z, facing = walk.facing;
    const mound = group(root, x, 0, z, facing);
    put(mound, ball(0.5, 16, 12), pale(), [0, 0.04, -0.66], null, [1.05, 0.98, 1.75]);
    put(mound, ball(0.3, 12, 10), wet(), [0, 0.02, 0.06], null, [1.25, 1.1, 1.1]);
    for (let i = 0; i < 6; i++) put(mound, ball(0.07, 7, 5), paint(['#fff0d8', '#ff9fbf', '#ffb27a'][i % 3]), [Math.sin(i * 2.4) * 0.28, 0.5 + Math.cos(i) * 0.02, -0.35 - i * 0.15]);
    applyStyle(mound);
    mounds.set(walk, mound);
    walk.stance = {
      kind: 'buried',
      drive(dt, input, w) {
        this.t = (this.t ?? 0) + dt;
        mound.scale.y = Math.min(1, this.t * 1.4);
        w.pos.set(x, 0, z);
        w.facing = facing;
        if ((input.jump || this.out) && this.t > 0.4) {
          w.stance = null;
          sandBurst(x, z, 45);
          root.remove(mound);
          mounds.delete(w);
        }
      },
      mound,
    };
    sandBurst(x, z, 30);
    ctx.open('toast', p.guest, 'Plus que la tête qui dépasse. A ou Y pour sortir.');
  };

  // ---------- Les défis du sable ----------
  const drop = (piece) => {
    root.remove(piece.g);
    const i = pieces.indexOf(piece);
    if (i >= 0) pieces.splice(i, 1);
  };
  const inFront = (walk, k) => aim(walk, Math.max(1.1, SHAPES[k].r + 0.75));
  const defis = [
    {
      id: 'maree', name: 'La marée montante', kind: 'monde', verb: 'Bâtir',
      rule: 'La mer monte. Bâtissez huit ouvrages au sec avant qu’elle ne recouvre la plage. Marchez, puis bâtissez.',
      result: (run) => `Ouvrages au sec : ${run.score}`,
      start(run) {
        run.clock = 0;
        const walk = run.p.walk;
        // La mer est à l'est : elle avance vers l'ouest.
        run.from = Math.max(c.x + 7.4, walk.pos.x + 9);
        const water = new THREE.Mesh(new THREE.PlaneGeometry(30, 34).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3fc4e0', roughness: 0.15, transparent: true, opacity: 0.72 }));
        water.position.set(run.from + 15, 0.11, walk.pos.z);
        const foam = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.09, 34), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfeeff', emissiveIntensity: 0.4 }));
        run.add(water, { water: true });
        run.add(foam, { foam: true });
        run.made = [];
        run.wet = 0;
        run.shape = shape % 8;
      },
      action(run) {
        // À deux, la forme en main est celle de ce joueur, pas celle de son voisin.
        shape = run.shape;
        const at = inFront(run.p.walk, shape);
        if (at.x > run.edge - 0.3) return run.flash();
        const last = pieces[pieces.length - 1];
        build(run.p, { plain: true });
        if (pieces[pieces.length - 1] !== last && !SHAPES[shape].ground) {
          run.made.push(pieces[pieces.length - 1]);
          shape = run.shape = (shape + 1) % 8;
        }
      },
      update(run, dt) {
        run.clock += dt;
        run.edge = run.from - run.clock * 0.27;
        for (const t of run.things) {
          if (t.water) t.mesh.position.x = run.edge + 15;
          if (t.foam) t.mesh.position.x = run.edge + Math.sin(run.clock * 3) * 0.2;
        }
        for (const piece of [...run.made]) {
          if (piece.x + piece.r * 0.5 < run.edge) continue;
          run.made.splice(run.made.indexOf(piece), 1);
          sandBurst(piece.x, piece.z, 30, 0.4);
          drop(piece);
          run.wet++;
          collide(run.p.walk);
        }
        run.score = run.made.length;
        run.status(`${run.score} / 8 au sec`, `${Math.max(0, Math.ceil(40 - run.clock))} s`);
        if (run.score >= 8) run.end(true, 'Votre royaume tient bon !');
        else if (run.clock >= 40) run.end(run.score >= 6, 'La marée est haute');
      },
    },
    {
      id: 'commande', name: 'La commande du roi', kind: 'monde', verb: 'Bâtir', low: true,
      rule: 'Le roi commande cinq ouvrages. Choisissez la bonne forme avec gauche et droite, puis posez-la avec la flèche haut.',
      result: (run) => `Temps : ${run.score.toFixed(1).replace('.', ',')} s`,
      start(run) {
        run.clock = 0;
        run.done = 0;
        run.lives = 3;
        const pool = [0, 1, 2, 4, 5, 6, 7];
        run.order = Array.from({ length: 5 }, () => pool.splice(Math.floor(run.random() * pool.length), 1)[0]);
        run.shape = shape % 8;
        run.cue = document.createElement('p');
        run.cue.className = 'consigne';
        run.stage.append(run.cue);
      },
      dir(run, way) {
        const n = 8;
        shape = run.shape;
        if (way === 'left' || way === 'right') {
          shape = run.shape = (shape + (way === 'right' ? 1 : -1) + n) % n;
          return sound.click(1);
        }
        if (way !== 'up') return;
        if (shape !== run.order[run.done]) {
          run.lives--;
          run.flash();
          sound.boing();
          if (run.lives <= 0) run.end(false, 'Le roi est très fâché');
          return;
        }
        const walk = run.p.walk;
        // Chaque ouvrage sa place : on se tourne d'un cinquième de tour après chacun.
        const last = pieces[pieces.length - 1];
        build(run.p, { plain: true });
        walk.facing += 1.25;
        if (pieces[pieces.length - 1] === last) return;
        if (++run.done >= run.order.length) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(true, 'Le roi est enchanté !');
        }
      },
      action(run) { this.dir(run, 'up'); },
      update(run, dt) {
        run.clock += dt;
        run.cue.textContent = `Le roi veut : ${SHAPES[run.order[Math.min(run.done, run.order.length - 1)]].name}. Vous tenez : ${SHAPES[run.shape].name}`;
        run.status(`${run.done} / 5`, `${run.clock.toFixed(1).replace('.', ',')} s`);
      },
    },
    {
      id: 'tresor', name: 'Le trésor enfoui', kind: 'monde', verb: 'Creuser',
      rule: 'Trois coffres dorment sous le sable. Creusez : on vous dira si vous chauffez. Trois trésors avant la fin.',
      result: (run) => `Trésors : ${run.score} / 3`,
      start(run) {
        run.left = 90;
        run.cue = document.createElement('p');
        run.cue.className = 'consigne';
        run.cue.textContent = 'Creusez pour chercher';
        run.stage.append(run.cue);
        run.hide = () => {
          const p = run.p.walk.pos;
          for (let i = 0; i < 30; i++) {
            const a = Math.random() * Math.PI * 2, d = 4 + Math.random() * 7;
            run.spot = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d };
            if (onSand(run.spot)) return;
          }
          run.spot = { x: p.x, z: p.z };
        };
        run.hide();
      },
      action(run) {
        const at = aim(run.p.walk, 1.15);
        dig(run.p, true);
        const d = Math.hypot(at.x - run.spot.x, at.z - run.spot.z);
        if (d < 1.4) {
          run.score++;
          const chest = new THREE.Group();
          bit(chest, new THREE.BoxGeometry(0.7, 0.45, 0.45), '#8a5a2a', 0, 0.25, 0, 0.3);
          bit(chest, new THREE.BoxGeometry(0.74, 0.1, 0.49), '#ffd23f', 0, 0.5, 0, 0.9);
          chest.position.set(at.x, 0.05, at.z);
          run.add(chest);
          ctx.effects.confetti.burst(tmp.set(at.x, 1, at.z), 90, 4, 0.5, '#ffd23f', 2);
          sound.cheer();
          run.cue.textContent = run.score < 3 ? 'Trouvé ! Un autre coffre est enterré' : 'Les trois trésors !';
          if (run.score >= 3) return run.end(true, 'Vous êtes riche !');
          run.hide();
        } else {
          run.cue.textContent = d < 3 ? 'Brûlant !' : d < 5 ? 'Chaud' : d < 8 ? 'Tiède' : 'Froid';
          sound.note(Math.max(2, 14 - Math.round(d)), 0.14);
        }
      },
      update(run, dt) {
        run.left -= dt;
        run.status(`${run.score} / 3`, `${Math.ceil(run.left)} s`);
        if (run.left <= 0) run.end(run.score >= 2, 'Temps écoulé');
      },
    },
  ];
  const capital = (word) => word[0].toUpperCase() + word.slice(1);
  const settings = () => [
    { id: 'objet', title: 'Que poser ?', names: OBJETS.map(capital), at: thing, set: (i) => { thing = i; } },
    ...(thing ? [
      { id: 'teinte', title: 'Couleur', names: TEINTES.map((t) => capital(t[0])), at: tint, set: (i, p) => { tint = i; repaint(p); } },
      { id: 'motif', title: 'Motif', names: MOTIFS.map(capital), at: motif, set: (i, p) => { motif = i; repaint(p); } },
    ] : [
      { id: 'modele', title: 'Château entier', names: ['non', 'médiéval', 'oriental', 'conte de fées', 'pirate'], at: model, set: (i) => { model = i; } },
      { id: 'forme', title: 'Forme', names: SHAPES.map((s) => s.name), at: shape, set: (i) => { shape = i; model = 0; } },
      { id: 'taille', title: 'Taille', names: SIZES.map((s) => s.name), at: size, set: (i, p) => { size = i; redress(p, { size: i }); } },
      { id: 'parure', title: 'Décorations', names: DECOS, at: deco, set: (i, p) => { deco = i; redress(p, { deco: i }); } },
      { id: 'autour', title: 'Décor autour', names: AROUNDS, at: around, set: (i, p) => { around = i; redress(p, { around: i }); } },
      { id: 'sable', title: 'Sable', names: SANDS.map((s) => s.name), at: sand, set: (i, p) => { sand = i; redress(p, { sand: i }); } },
    ]),
  ];
  const gestes = (walk) => ({
    up: thing ? { label: 'Poser', run: (p) => setDown(p) } : { label: 'Bâtir', run: (p) => build(p) },
    down: nearby(walk) ? { label: 'Ranger', run: (p) => tidy(p) } : { label: 'Creuser', run: (p) => dig(p) },
  });

  ctx.zones.push((p) => {
    const walk = p.walk;
    if (walk.hero.id !== 'walk' || p.guest.riding || walk.pos.y > 1.6 || !onSand(walk.pos)) return null;
    const place = { id: 'sable', name: 'Le sable de la plage', settings: settings(), defis, gestes: gestes(walk) };
    if (walk.stance?.kind === 'buried') return { y: { label: 'Sortir du sable', run: () => bury(p) } };
    if (walk.stance) return null;
    return { place, y: { label: 'S’ensevelir', run: () => bury(p) } };
  });

  ctx.updaters.push((dt) => {
    // Les pièces neuves montent du sable.
    for (const piece of pieces) {
      if (!piece.born) continue;
      piece.born = Math.min(1, piece.born + dt * 1.8);
      piece.g.scale.y = 0.05 + 0.95 * (1 - (1 - piece.born) ** 3);
      if (piece.born >= 1) piece.born = 0;
    }
    // Si l'on est sorti du sable autrement (retour à l'entrée, etc.), le monticule disparaît.
    for (const [walk, mound] of mounds) if (walk.stance?.mound !== mound) root.remove(mound), mounds.delete(walk);
  });
}
