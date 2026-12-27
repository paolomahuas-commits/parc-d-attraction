// Le sable de la plage : des châteaux de toutes sortes, posés où l'on veut avec la croix, des trous à
// la pelle, et l'on peut s'ensevelir. Quelques châteaux sont déjà là pour donner des idées.
import { THREE, applyStyle, rng } from '../core.js';
import { FETE } from '../layout.js';
import { bake } from '../park/kit.js';
import { paint, box, cyl, ball, cone, ring, put, group, beam, glow, gold, white, dark, COLORS } from './outils.js';
import { swapSolids } from './dedales.js';
import { bit } from './epreuves.js';
import { sound } from '../audio.js';

const tmp = new THREE.Vector3(), fling = new THREE.Vector3();
// Les couleurs de sable au choix : humide, sec et ombre.
const SANDS = [{ name: 'doré', tones: ['#d9b877', '#ecd29a', '#b8925a'] }, { name: 'blanc', tones: ['#e4ddcb', '#f7f3e8', '#c4bba4'] }, { name: 'noir', tones: ['#4a4550', '#6a6470', '#322e38'] }, { name: 'rose', tones: ['#e59aa4', '#f7bfc4', '#bf7280'] }];
let sand = 0;
const wet = () => paint(SANDS[sand].tones[0], { rough: 1 }), pale = () => paint(SANDS[sand].tones[1], { rough: 1 }), deep = () => paint(SANDS[sand].tones[2], { rough: 1 });

const flag = (g, x, y, z, color = '#e2475f') => {
  put(g, cyl(0.015, 0.015, 0.5, 5), dark(), [x, y + 0.25, z]);
  put(g, box(0.28, 0.17, 0.02, 0.004), paint(color), [x + 0.15, y + 0.41, z]);
};
const tower = (g, x, z, r, h, roof) => {
  put(g, cyl(r * 0.85, r, h, 12), wet(), [x, h / 2, z]);
  for (let i = 0; i < 6; i++) put(g, box(r * 0.42, r * 0.4, r * 0.32, 0.015), pale(), [x + Math.cos(i * 1.047) * r * 0.72, h + r * 0.18, z + Math.sin(i * 1.047) * r * 0.72], [0, -i * 1.047 + Math.PI / 2, 0]);
  put(g, box(r * 0.36, r * 0.55, 0.04), deep(), [x, h * 0.55, z + r * 0.93]);
  if (roof) put(g, cone(r * 0.82, r * 1.5, 12), paint(roof, { rough: 0.8 }), [x, h + r * 0.95, z]);
};
const wall = (g, x, z, len, ry, h = 0.42) => {
  const w = group(g, x, 0, z, ry);
  put(w, box(len, h, 0.22, 0.02), wet(), [0, h / 2, 0]);
  for (let i = 0; i < Math.floor(len / 0.24); i++) if (i % 2 === 0) put(w, box(0.17, 0.13, 0.24, 0.01), pale(), [-len / 2 + 0.14 + i * 0.24, h + 0.06, 0]);
};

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
  const shapes = new Map();
  let shape = 0, seed = 5, solids = [];

  const collide = (walk) => {
    const next = pieces.filter((p) => !p.ground && p.r > 0.25).map((p) => ({ x: p.x, z: p.z, r: p.r * 0.7, h: p.y + p.top }));
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
  };
  // Une pièce posée par-dessus une autre se perche sur elle.
  const under = (x, z) => pieces.reduce((best, p) => (!p.ground && p.top > 0 && Math.hypot(p.x - x, p.z - z) < p.r * 0.7 ? Math.max(best, p.y + p.top) : best), 0);
  const place = (k, x, z, ry) => {
    const s = SHAPES[k], y = s.ground ? 0 : under(x, z);
    const g = group(root, x, y + 0.03, z, ry);
    s.make(g, rng(seed++));
    bake(g);
    applyStyle(g);
    const piece = { g, x, z, y, r: s.r, top: s.top, ground: s.ground, born: 0 };
    pieces.push(piece);
    if (pieces.length > 60) root.remove(pieces.shift().g);
    return piece;
  };
  // Les châteaux déjà bâtis par les vacanciers, tout le long de la plage.
  [[0, -11, -33], [4, -10, -19], [1, 3, -31], [6, -9.5, -6], [0, -3, 3], [5, -11, 17], [7, 3.5, 12], [2, -8.5, 28], [0, 2.5, 30], [8, -3, 3]].forEach(([k, x, z], i) => place(k, c.x + x, c.z + z, i * 1.3));
  place(10, c.x - 3, c.z + 3, 0);
  collide(null);

  const aim = (walk, d) => tmp.set(walk.pos.x + Math.sin(walk.facing) * d, 0, walk.pos.z + Math.cos(walk.facing) * d);
  const sandBurst = (x, z, count = 18, y = 0.3) => {
    for (let i = 0; i < count; i++) ctx.effects.spray.emit(tmp.set(x + (Math.random() - 0.5) * 0.7, y, z + (Math.random() - 0.5) * 0.7), fling.set((Math.random() - 0.5) * 2, 1 + Math.random() * 2.4, (Math.random() - 0.5) * 2), '#e8cf94', 0.24);
    sound.hiss(0.3, { freq: 900, gain: 0.2 });
  };

  const build = (p) => {
    const s = SHAPES[shape], d = Math.max(1.1, s.r + 0.75);
    const at = aim(p.walk, d);
    if (!onSand(at)) return ctx.open('toast', p.guest, 'Trop près de l’eau : reculez un peu.');
    const piece = place(shape, at.x, at.z, p.walk.facing + Math.PI);
    piece.g.scale.y = 0.05;
    piece.born = 0.001;
    collide(p.walk);
    sandBurst(piece.x, piece.z, 20, piece.y + 0.3);
    p.walk.hero.perform?.(1);
    ctx.open('sand', p.guest, { name: s.name, total: pieces.length });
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
      },
      action(run) {
        const at = inFront(run.p.walk, shape);
        if (at.x > run.edge - 0.3) return run.flash();
        const last = pieces[pieces.length - 1];
        build(run.p);
        if (pieces[pieces.length - 1] !== last && !SHAPES[shape].ground) {
          run.made.push(pieces[pieces.length - 1]);
          shape = (shape + 1) % 8;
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
        run.order = Array.from({ length: 5 }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
        run.cue = document.createElement('p');
        run.cue.className = 'consigne';
        run.stage.append(run.cue);
      },
      dir(run, way) {
        const n = 8;
        if (way === 'left' || way === 'right') {
          shape = (shape + (way === 'right' ? 1 : -1) + n) % n;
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
        build(run.p);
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
        run.cue.textContent = `Le roi veut : ${SHAPES[run.order[Math.min(run.done, run.order.length - 1)]].name}. Vous tenez : ${SHAPES[shape].name}`;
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
  const settings = () => [
    { id: 'forme', title: 'Forme', names: SHAPES.map((s) => s.name), at: shape, set: (i) => { shape = i; } },
    { id: 'sable', title: 'Sable', names: SANDS.map((s) => s.name), at: sand, set: (i) => { sand = i; } },
  ];
  const gestes = {
    up: { label: 'Bâtir', run: (p) => build(p) },
    down: { label: 'Creuser', run: (p) => dig(p) },
  };

  ctx.zones.push((p) => {
    const walk = p.walk;
    if (walk.hero.id !== 'walk' || p.guest.riding || walk.pos.y > 1.6 || !onSand(walk.pos)) return null;
    const place = { id: 'sable', name: 'Le sable de la plage', settings: settings(), defis, gestes };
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
