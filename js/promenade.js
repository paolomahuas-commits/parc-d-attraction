// La promenade : un petit explorateur et des activités satisfaisantes à déclencher.
import { THREE, RoundedBoxGeometry, mat, mesh, instanced, setInstance, rng, signTexture } from './core.js';
import { SPAWN, ACTIVITIES, LAGOON, CAROUSEL, WORLD_RADIUS, PASSERELLE, inBeach, ROCHER, waterAt, MER, onGreve } from './layout.js';
import { surfaceAt, blockedAt, guardedAt, trampolines } from './fete/sols.js';
import { fence, inPlaine } from './park/plaine.js';
import { NEIGES, floor as snowFloor } from './hiver/lieu.js';
import { sound } from './audio.js';
import { Dominoes } from './dominoes.js';
import { PLAZA_DOMINOES } from './shows.js';
import { Traveller, cadence, TRAVELS } from './vehicles.js';
import { TURBO, EMOTES, DANCES, BALANCE } from './moves.js';
import { SolidGrid } from './park/physics.js';
import { skateFloor, skateLip, onRail } from './park/skate.js';

const UP = new THREE.Vector3(0, 1, 0);
const PITCH_SKY = -1.35, PITCH_GROUND = 1.2; // en dessous de zéro, on lève les yeux
const clamp = THREE.MathUtils.clamp;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const eye = new THREE.Vector3(), tmp = new THREE.Vector3(), drift = new THREE.Vector3();
const rand = (a, b) => a + Math.random() * (b - a);
const BALLOON_COLORS = ['#ff4f8b', '#ffc531', '#12d0bc', '#4aa8ff', '#9b7bff', '#ff7a45'];

function shore() {
  const R = LAGOON.r - 0.7, step = 1.5 / R, list = [];
  for (let a = 0; a < Math.PI * 2; a += step) {
    const x = LAGOON.x + Math.cos(a) * R, z = LAGOON.z + Math.sin(a) * R;
    if (x < LAGOON.x && Math.abs(z - PASSERELLE.z) < PASSERELLE.w / 2 + 1) continue;
    if (inBeach((a + Math.PI * 2) % (Math.PI * 2))) continue; // la plage : on entre dans l'eau
    list.push({ x, z, r: 1.2, shore: true }); // les promeneurs, eux, peuvent y entrer
  }
  return list;
}
const SOLIDS = [
  { x: CAROUSEL.x, z: CAROUSEL.z, r: 9.6 },
  // Le lagon : une ceinture, ouverte à l'ouest pour la passerelle de l'île (131).
  ...shore(),
  // Le rocher à grimper : au sommet, on passe au-dessus de lui.
  { x: ROCHER.x, z: ROCHER.z, r: ROCHER.r, h: ROCHER.h - 0.3, tall: ROCHER.h },
  // Les chapiteaux : la caméra ne passe pas à travers.
  ...[[-24, 37], [-7, 43], [33, 36], [-33, -34], [31, -34]].map(([x, z]) => ({ x, z, r: 4, tall: 6.5 })),
];

export const TOTAL_STARS = 12;

// Vrille, étoile et salto : Y, X et B pendant un rebond.
const TRICKS = [
  { id: 'dance', name: 'Vrille', twice: 'Double vrille', time: 0.8, spin: [0, Math.PI * 2, 0], points: 40 },
  { id: 'etoile', name: 'Étoile', time: 0.6, points: 25 },
  { id: 'salto', name: 'Salto', twice: 'Double salto', time: 0.85, spin: [Math.PI * 2, 0, 0], points: 60 },
];
const WALKER = { walker: true };

// Dans l'eau, les quatre boutons ont leur propre rôle : trois nages et le plongeon.
export const SWIMS = [{ id: 'crawl', name: 'Crawl', walk: 2.4, run: 3.8 }, { id: 'dos', name: 'Dos crawlé', walk: 2, run: 3.1 }, { id: 'brasse', name: 'Brasse', walk: 1.7, run: 2.6 }];
export const LEAP = 'Sauter';
const DIVE_TIME = 1.5;
// La mer s'approfondit à mesure que l'on avance : un mètre de fond tous les six mètres environ.
const SLOPE = 0.17;
// Jusqu'où l'on garde pied avant de nager (mètres d'eau).
export const WADE_DEPTHS = [0, 0.45, 0.85, 1.2, 1.55];
export const WADE_NAMES = ['Nager tout de suite', 'Jusqu’aux genoux', 'Jusqu’à la taille', 'Jusqu’à la poitrine', 'Jusqu’au cou'];
// Ce que le personnage fait tout seul au contact de l'eau : la durée de chaque réaction s'en ressent.
export const REACTIONS = ['Naturelles', 'Discrètes', 'Très vives', 'Comme un enfant', 'Aucune'];
const LIVELY = [1, 0.55, 1.6, 1.3, 0];
// Avec les pieds dans l'eau : ce que font Y, X et B.
export const WADE_ACTS = ['Éclabousser', 'S’asperger', 'S’accroupir'];

// Un promeneur. Le premier porte aussi les activités de la place (dalles, ballons, étoiles…) ;
// le second joueur partage ce monde avec lui : on le crée en lui passant « host ».
export class Walk {
  constructor(scene, effects, fireworks, events, host = null) {
    this.effects = effects;
    this.fireworks = fireworks;
    this.events = events;
    this.host = host;
    if (host) {
      this.group = host.group;
      this.solids = host.solids;
      this.grid = host.grid;
    } else {
      this.group = new THREE.Group();
      scene.add(this.group);
      this.solids = [...SOLIDS]; // la fête foraine y ajoute les siens
      this.grid = new SolidGrid(this.solids);
    }
    this.live = false; // à pied dans le parc, et maître de ses mouvements
    this.course = null; // le parc des pistes, quand on y est : il a son sol et ses obstacles
    this.lastTile = -1;
    this.archReady = this.buttonReady = this.doorReady = true;
    this.pos = new THREE.Vector3(SPAWN.x, 0, SPAWN.z);
    this.vel = new THREE.Vector3();
    this.vy = 0;
    this.speed = 0;
    this.facing = Math.PI;
    this.phase = 0;
    this.camYaw = 0;
    this.camPitch = 0.36;
    this.camDist = 9.5;
    this.lens = new THREE.Vector3(0, 100, 0); // où se trouve la caméra
    this.dragged = 0;
    this.yawGoal = this.pitchGoal = null; // la vue y glisse doucement
    this.watch = null; // regard levé de lui-même pendant un feu d'artifice
    this.showing = false;
    this.head = { yaw: 0, pitch: 0 };
    this.boost = 0; // élan de la course, qui élargit un peu la vue
    this.combo = this.comboLeft = this.score = 0;
    this.airDone = false;
    this.mate = null; // le conducteur, quand on est son passager
    this.tether = null; // la personne dont on tient la main
    this.stance = null; // assis, nage, escalade, au sommet
    // L'eau : profondeur où l'on a pied, réaction en cours, réglages du baigneur.
    Object.assign(this, { sunk: 0, wading: false, swimNow: false, react: null, wetFor: 0, dryFor: 99, drip: 0, push: 0, farFor: 0, wadeMax: 3, reactions: 0 });
    this.beat = null; // la mesure de la musique, pour danser
    this.turnRate = 0;
    this.balance = null; // l'aiguille d'une figure tenue en équilibre
    this.interest = null; // ce qui attire le regard
    this.dizzySpin = 0; // tournis en sortant d'un manège
    // Les réglages de confort.
    Object.assign(this, { level: 'normal', assist: false, slow: false, sens: 1, invertX: false, invertY: false, firstPerson: false, zoomPref: 1 });
    this.safe = []; // les dernières places sûres, pour « Me replacer »
    this.goal = null; // jouer d'une main : l'endroit touché
    this.drifting = 0; // le temps passé en dérapage
    this.falls = true; // on peut se ramasser en ratant une figure
    this.dizzy = 0;
    this.posing = null; // face à la caméra, pour choisir son personnage
    this.popped = 0;
    this.stars = 0;
    this.bounce = 0;
    this.squash = 0;
    this.hero = new Traveller(this.group);
    if (host) return;
    this.walkers = [this];
    this.buildTiles();
    this.buildDominoes();
    this.buildArch();
    this.buildBalloons();
    this.buildButton();
    this.buildTrampoline();
    this.buildStars();
    this.buildSigns();
  }

  // Ce qu'on peut heurter là où l'on se trouve.
  get obstacles() { return this.course?.grid ?? this.grid; }
  // La hauteur du sol sous (x, z), pour qui a les pieds à la hauteur « y ».
  floorAt(x, z, y = this.pos.y) { return this.course ? this.course.floor(x, z, y) : Math.max(skateFloor(x, z, y), surfaceAt(x, z, y), this.grid.topAt(x, z, y, WALKER)); }
  // Sort un promeneur de ce qu'il chevauche (lui, entre dans l'eau là où les passants s'arrêtent).
  settle(at = this.pos, radius = this.hero.travel.radius, y = this.pos.y, hit = null) { return this.obstacles.resolve(at, radius, y, hit, WALKER); }

  // Le second joueur entre ou sort de la partie.
  join(other) {
    if (!this.walkers.includes(other)) this.walkers.push(other);
    this.group.add(other.hero.group);
  }
  part(other) {
    this.walkers = this.walkers.filter((w) => w !== other);
    other.live = false;
    other.hero.group.removeFromParent();
  }

  buildTiles() {
    const { x, z } = ACTIVITIES.tiles;
    const geo = new RoundedBoxGeometry(1.72, 0.2, 1.72, 3, 0.09);
    const colors = ['#ff4f8b', '#ff7a45', '#ffc531', '#8fd14f', '#12d0bc', '#4aa8ff', '#6f7bff', '#9b7bff', '#d66cff'];
    this.tiles = [];
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 5; i++) {
        const pair = mat(colors[i + j], { glow: [0.02, 0.18], rough: 0.35 });
        const m = mesh(geo, pair, { parent: this.group, pos: [x + (i - 2) * 1.9, 0.1, z + (j - 2) * 1.9], cast: false });
        this.tiles.push({ m, pair, note: i + (4 - j), flash: 0 });
      }
    }
  }

  // Quatre défis de plus en plus grands : on marche sur l'anneau doré pour donner l'impulsion.
  buildDominoes() {
    const ringMaterial = mat('#ffc531', { glow: [0.9, 1.8] });
    this.challenges = PLAZA_DOMINOES.map((spec) => {
      const dom = new Dominoes(spec.build());
      dom.mesh.position.y = 0.05;
      this.group.add(dom.mesh);
      const first = dom.layout.d[dom.layout.order[0]];
      const ring = mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 40).rotateX(Math.PI / 2), ringMaterial, { parent: this.group, pos: [first.x, 0.12, first.z], cast: false });
      return { label: spec.label, dom, ring, first, state: 'idle', t: 0, notes: 0, wait: 0 };
    });
  }

  updateDominoes(dt, walkers) {
    const active = walkers.length > 0;
    for (const c of this.challenges) {
      c.ring.visible = c.state === 'idle';
      if (c.state === 'idle') {
        if (walkers.some((w) => w.pos.y < 0.8 && Math.hypot(w.pos.x - c.first.x, w.pos.z - c.first.z) < 0.95)) {
          c.state = 'falling';
          c.t = 0;
          this.events.toast(`${c.label} : c’est parti !`);
          sound.domino(c.first.h);
        }
        continue;
      }
      c.t += dt;
      c.wait -= dt;
      if (c.state === 'falling') {
        const started = c.dom.step(dt);
        if (started.length && active && c.wait <= 0) {
          c.wait = 0.03;
          sound.domino(c.dom.layout.d[started[0]].h);
          if (c.notes++ % 3 === 0) sound.marimba(Math.floor(c.notes / 3), 0.11);
        }
        if (c.dom.done) {
          c.state = 'down';
          c.t = 0;
          const last = c.dom.layout.d[c.dom.layout.order[c.dom.count - 1]];
          this.effects.confetti.burst(new THREE.Vector3(last.x, 1.2, last.z), 180, 10, 1.1);
          if (active) sound.cheer();
        }
      } else if (c.state === 'down' && c.t > 8) {
        c.state = 'rising';
        c.t = 0;
      } else if (c.state === 'rising') {
        c.dom.rise(Math.min(1, c.t / 2));
        if (c.t > 2.8) {
          c.dom.reset();
          c.state = 'idle';
        }
      }
    }
  }

  // La porte de l'arène : deux dominos géants et une enseigne.
  buildArch() {
    const { x, z, label } = ACTIVITIES.arena;
    // Le fronton ne bloque pas la marche, seulement la vue.
    this.solids.push({ x, z, hw: 3.8, hd: 0.5, low: 4.1, tall: 6.8, ghost: true });
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(SPAWN.x - x, SPAWN.z - z);
    for (const side of [-2.6, 2.6]) this.solids.push({ x: x + Math.cos(g.rotation.y) * side, z: z - Math.sin(g.rotation.y) * side, r: 0.8 });
    this.group.add(g);
    const body = mat('#26214a', { realColor: '#15141c', rough: 0.25 });
    const dot = mat('#fff8f0', { realColor: '#e8e2d6' });
    const block = new RoundedBoxGeometry(1.7, 4.6, 0.6, 3, 0.12);
    for (const side of [-1, 1]) {
      mesh(block, body, { parent: g, pos: [side * 2.6, 2.3, 0], outline: 0.05 });
      mesh(new THREE.BoxGeometry(1.3, 0.09, 0.05), dot, { parent: g, pos: [side * 2.6, 2.3, 0.31], cast: false });
      const dots = side < 0 ? [[0, 3.45], [-0.4, 1.6], [0.4, 0.8]] : [[-0.4, 3.9], [0.4, 3.0], [0, 1.15]];
      for (const [dx, dy] of dots) mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 20).rotateX(Math.PI / 2), dot, { parent: g, pos: [side * 2.6 + dx, dy, 0.31], cast: false });
    }
    mesh(new RoundedBoxGeometry(7.2, 0.5, 0.75, 3, 0.1), mat('#ff4f8b', { glow: [0.1, 0.8] }), { parent: g, pos: [0, 4.85, 0], outline: 0.05 });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: signTexture(label), transparent: true }));
    plate.position.set(0, 5.9, 0);
    g.add(plate);
    this.glow = mesh(new THREE.TorusGeometry(1.25, 0.1, 8, 48).rotateX(Math.PI / 2), mat('#2fe6ff', { glow: [0.9, 2] }), { parent: g, pos: [0, 0.13, 0], cast: false });
    this.arch = g;
  }

  updateArch(time, walkers) {
    const s = 1 + Math.sin(time * 3) * 0.06;
    this.glow.scale.set(s, 1, s);
    for (const w of walkers) {
      const d = Math.hypot(w.pos.x - this.arch.position.x, w.pos.z - this.arch.position.z);
      if (d > 3) w.archReady = true;
      if (w.archReady && d < 1.2 && w.pos.y < 1) {
        w.archReady = false;
        w.events.enter('domino');
      }
    }
  }

  buildBalloons() {
    const { x, z } = ACTIVITIES.balloons;
    const r = rng(91);
    const n = 48;
    this.balloons = Array.from({ length: n }, (_, i) => {
      const a = i * 2.39996, d = 0.9 + Math.sqrt(i / n) * 7;
      return { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: 1.1 + r() * r() * 2.6, ph: r() * 6, gone: 0, s: 1 };
    });
    const shape = new THREE.SphereGeometry(0.48, 20, 16).scale(1, 1.18, 1);
    this.balloonMesh = instanced(shape, mat('#ffffff', { realColor: '#d0cac6', rough: 0.15, metal: 0.15 }), n, { parent: this.group });
    this.knotMesh = instanced(new THREE.ConeGeometry(0.1, 0.16, 8), mat('#ffffff', { realColor: '#d0cac6' }), n, { parent: this.group, cast: false });
    this.stringMesh = instanced(new THREE.CylinderGeometry(0.012, 0.012, 1, 4).translate(0, -0.5, 0), mat('#ffffff'), n, { parent: this.group, cast: false });
    const c = new THREE.Color();
    this.balloons.forEach((b, i) => {
      b.color = BALLOON_COLORS[i % BALLOON_COLORS.length];
      this.balloonMesh.setColorAt(i, c.set(b.color));
      this.knotMesh.setColorAt(i, c);
    });
    this.balloonMesh.frustumCulled = this.knotMesh.frustumCulled = this.stringMesh.frustumCulled = false;
  }

  updateBalloons(dt, time, walkers) {
    this.balloons.forEach((b, i) => {
      if (b.gone > 0) {
        b.gone -= dt;
        if (b.gone <= 0) b.s = 0.01;
      } else if (b.s < 1) b.s = Math.min(1, b.s + dt * 1.6);
      const bx = b.x + Math.sin(time * 0.8 + b.ph) * 0.18;
      const bz = b.z + Math.cos(time * 0.65 + b.ph) * 0.18;
      const by = b.y + Math.sin(time * 1.3 + b.ph) * 0.16;
      const s = b.gone > 0 ? 0 : b.s < 1 ? b.s * (1 + Math.sin(b.s * Math.PI) * 0.35) : 1;
      if (b.gone <= 0 && b.s >= 1 && walkers.some((w) => Math.hypot(w.pos.x - bx, w.pos.z - bz) < 0.85 && by > w.pos.y - 0.1 && by < w.pos.y + 2.75)) {
        b.gone = 9;
        this.popped++;
        this.effects.confetti.burst(new THREE.Vector3(bx, by, bz), 40, 6, 0.9, b.color);
        sound.pop();
        sound.note(this.popped % 12, 0.1);
        this.events.change();
      }
      // Un ballon qui passe devant l'objectif s'efface pour ne pas boucher la vue.
      const near = Math.min(...this.walkers.map((w) => Math.hypot(w.lens.x - bx, w.lens.y - by, w.lens.z - bz)));
      const q = s * THREE.MathUtils.smoothstep(near, 1.4, 3.2);
      setInstance(this.balloonMesh, i, bx, by, bz, q);
      setInstance(this.knotMesh, i, bx, by - 0.6 * q, bz, q);
      setInstance(this.stringMesh, i, bx, by - 0.62, bz, q, q * Math.max(0.1, by - 0.62), q);
    });
    this.balloonMesh.instanceMatrix.needsUpdate = true;
    this.knotMesh.instanceMatrix.needsUpdate = true;
    this.stringMesh.instanceMatrix.needsUpdate = true;
  }

  buildButton() {
    const { x, z } = ACTIVITIES.button;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    this.group.add(g);
    mesh(new THREE.CylinderGeometry(1.7, 2.0, 0.5, 40), mat('#6f5fd0', { rough: 0.4, metal: 0.3 }), { parent: g, pos: [0, 0.25, 0], outline: 0.06 });
    mesh(new THREE.TorusGeometry(1.35, 0.14, 10, 48).rotateX(Math.PI / 2), mat('#ffc531', { glow: [0.3, 1.6], metal: 0.5, rough: 0.3 }), { parent: g, pos: [0, 0.52, 0] });
    this.cap = mesh(new THREE.SphereGeometry(1.15, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), mat('#ff2d55', { glow: [0.15, 0.9], rough: 0.15 }), { parent: g, pos: [0, 0.5, 0], outline: 0.06 });
    this.press = 0;
  }

  buildTrampoline() {
    const { x, z } = ACTIVITIES.trampoline;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    this.group.add(g);
    mesh(new THREE.TorusGeometry(3, 0.34, 14, 60).rotateX(Math.PI / 2), mat('#4aa8ff', { rough: 0.35 }), { parent: g, pos: [0, 0.75, 0], outline: 0.06 });
    this.mat = mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.08, 48), mat('#3a2f6e', { realColor: '#141418', rough: 0.9 }), { parent: g, pos: [0, 0.72, 0] });
    mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 40).rotateX(Math.PI / 2), mat('#ffc531', { glow: [0.2, 1.2] }), { parent: this.mat, pos: [0, 0.06, 0] });
    const leg = mat('#d9d4f0', { metal: 0.6, rough: 0.35 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.75, 8), leg, { parent: g, pos: [Math.cos(a) * 3, 0.37, Math.sin(a) * 3] });
    }
  }

  buildStars() {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.27 : 0.62;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }).translate(0, 0, -0.07);
    const pair = mat('#ffd23f', { glow: [0.45, 1.8], rough: 0.25, metal: 0.5 });
    const t = ACTIVITIES;
    const spots = [
      [t.tiles.x, 1.4, t.tiles.z], [t.dominoes.x, 3.2, t.dominoes.z], [t.balloons.x, 3.5, t.balloons.z],
      [t.trampoline.x, 4.6, t.trampoline.z], [t.trampoline.x, 7.4, t.trampoline.z], [0, 1.4, -26],
      [-36, 1.4, 18], [35, 1.4, 22], [2, 1.4, -52], [-62, 1.4, 53], [20, 1.4, 50], [48, 1.4, -2],
    ];
    this.starList = spots.map(([x, y, z]) => {
      const m = mesh(geo, pair, { parent: this.group, pos: [x, y, z], outline: 0.045 });
      return { m, y, got: false };
    });
  }

  buildSigns() {
    const spots = { tiles: [-15, 3.6, 2.6], dominoes: [13.6, 3.6, 0.6], balloons: [-10, 4.2, -21], button: [5, 3.4, -23], trampoline: [21, 3.8, -17] };
    const post = mat('#4b3f7a', { realColor: '#2c2a2c' });
    for (const [key, [x, y, z]] of Object.entries(spots)) {
      const tex = signTexture(ACTIVITIES[key].label);
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.FrontSide }));
      plate.position.set(x, y, z);
      plate.rotation.y = Math.atan2(SPAWN.x - x, SPAWN.z + 12 - z);
      this.group.add(plate);
      mesh(new THREE.CylinderGeometry(0.09, 0.09, y - 0.5, 8), post, { parent: this.group, pos: [x, (y - 0.5) / 2, z - 0.05] });
      this.solids.push({ x, z: z - 0.05, r: 0.22 });
    }
  }

  reset() {
    this.course = null;
    this.pos.set(SPAWN.x, 0, SPAWN.z);
    this.vel.set(0, 0, 0);
    this.vy = 0;
    this.speed = 0;
    this.facing = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.36;
    this.yawGoal = this.pitchGoal = this.watch = null;
    this.hero.act = this.hero.fall = null;
  }

  // Tout ce qui réagit sur la place, pour tous les promeneurs à la fois.
  world(dt, time) {
    const walkers = this.walkers.filter((w) => w.live);
    this.mat.position.y = 0.72 - Math.sin(Math.max(...this.walkers.map((w) => w.squash)) * Math.PI) * 0.4;

    // Dalles musicales.
    const tl = ACTIVITIES.tiles;
    const down = new Set();
    for (const w of this.walkers) {
      let tile = -1;
      if (w.live && w.pos.y < 0.3 && Math.abs(w.pos.x - tl.x) < 4.75 && Math.abs(w.pos.z - tl.z) < 4.75) {
        tile = this.tiles.findIndex((t) => Math.abs(t.m.position.x - w.pos.x) < 0.93 && Math.abs(t.m.position.z - w.pos.z) < 0.93);
      }
      if (tile >= 0) down.add(tile);
      if (tile >= 0 && tile !== w.lastTile) {
        this.tiles[tile].flash = 1;
        sound.note(this.tiles[tile].note);
        this.effects.confetti.burst(new THREE.Vector3(this.tiles[tile].m.position.x, 0.4, this.tiles[tile].m.position.z), 7, 3.5, 0.6);
      }
      w.lastTile = tile;
    }
    this.tiles.forEach((t, i) => {
      t.flash = Math.max(0, t.flash - dt * 1.1);
      t.m.position.y = 0.1 - (down.has(i) ? 0.07 : 0);
      for (const m of [t.pair.toon, t.pair.real]) m.emissiveIntensity = m.userData.glow[0] + t.flash * 1.5;
    });

    // Dominos.
    this.updateDominoes(dt, walkers);
    this.updateArch(time, walkers);
    this.updateBalloons(dt, time, walkers);

    // Bouton à feux d'artifice.
    const bt = ACTIVITIES.button;
    let pressed = false;
    for (const w of this.walkers) {
      const on = Math.hypot(w.pos.x - bt.x, w.pos.z - bt.z) < 1.9 && w.pos.y < 0.7;
      pressed ||= on;
      if (w.live && on && w.buttonReady) {
        if (!this.fireworks.active) this.events.toast('Que le spectacle commence !');
        this.events.firework(new THREE.Vector3(bt.x, 0, bt.z));
        w.buttonReady = false;
        sound.tone(220, 0.25, { to: 90, type: 'square', gain: 0.15 });
      }
      if (!on) w.buttonReady = true;
    }
    this.press += ((pressed ? 1 : 0) - this.press) * Math.min(1, dt * 14);
    this.cap.position.y = 0.5 - this.press * 0.25;

    // Étoiles.
    this.starList.forEach((s, i) => {
      if (s.got) return;
      s.m.rotation.y = time * 1.8 + i;
      s.m.position.y = s.y + Math.sin(time * 2 + i) * 0.18;
      const p = s.m.position;
      const finder = walkers.find((w) => Math.hypot(p.x - w.pos.x, p.z - w.pos.z) < 1.35 && p.y > w.pos.y - 0.4 && p.y < w.pos.y + 2.8);
      if (finder) {
        s.got = true;
        s.m.visible = false;
        this.stars++;
        this.effects.confetti.burst(p, 90, 8, 1.1, '#ffd23f');
        sound.star();
        if (this.stars === this.starList.length) {
          this.events.toast('Bravo, vous avez trouvé toutes les étoiles !');
          this.fireworks.show(finder.pos.clone());
        }
        this.events.change();
      }
    });
  }

  // Un geste : certains font un petit bond, les figures se font en l'air.
  // Les figures au trampoline : de vraies rotations, comptées à la retombée.
  trick(slot) {
    const def = TRICKS[slot];
    if (!def || this.hero.act || this.hero.fall) return;
    const high = this.vy > 9 && def.spin;
    this.hero.act = { ...def, name: high && def.twice ? def.twice : def.name, spin: high && def.twice ? def.spin.map((v) => v * 2) : def.spin, t: 0 };
    this.tricking = this.hero.act;
    sound.hiss(0.3, { freq: 900, to: 2400, gain: 0.14 });
  }

  landTrick() {
    const done = this.tricking;
    if (!done) return;
    this.tricking = null;
    // Retombé avant la fin : la figure est manquée, et la série repart de zéro.
    if (this.hero.act === done && done.t < done.time * 0.85) {
      this.hero.act = null;
      this.comboLeft = 0;
      return this.events.toast('Trop tard ! Lancez la figure plus tôt.');
    }
    if (this.hero.act === done) this.hero.act = null;
    // Les figures enchaînées d'un rebond à l'autre multiplient les points.
    this.reward(done.name, done.points);
  }

  perform(slot, grounded = (this.onGround || (!this.course && this.pos.y < 0.9)) && this.vy <= 0) {
    const def = this.hero.actions[slot];
    if (!def || this.hero.act || this.hero.fall || this.stance?.kind === 'swim') return;
    if (grounded && (def.hop || def.air)) {
      this.vy = def.hop ?? 9.4;
      this.airDone = true;
    }
    this.hero.perform(slot);
  }

  // Vrai quand une figure en cours attend d'être rattrapée : c'est le moment d'appuyer.
  get landing() {
    const a = this.hero.act;
    if (!this.falls || !a?.risk || a.caught || BALANCE.has(a.id)) return false;
    const window = Math.min(0.3, 0.42 / a.time) * (this.level === 'expert' ? 0.55 : 1); // au moins quatre dixièmes de seconde pour réagir
    return a.t / a.time > a.risk - window / 2;
  }

  // Appui pendant une figure : renvoie vrai si l'appui a servi à la rattraper.
  land() {
    const a = this.hero.act;
    if (!this.falls || !a?.risk || BALANCE.has(a.id)) return false;
    if (this.landing) {
      a.caught = true;
      sound.note(9, 0.14);
      sound.note(12, 0.12);
    } else a.early = true; // trop tôt : l'appui ne compte pas, on peut réessayer
    return true;
  }

  // Chute : la série s'arrête, on perd de l'élan.
  crash(forward, message) {
    if (this.hero.fall) return;
    this.hero.tumble(forward);
    this.dizzy = 0.01;
    this.combo = this.comboLeft = 0;
    this.speed = 0;
    this.vel.multiplyScalar(0.25);
    this.effects.confetti.burst(tmp.copy(this.pos).setY(this.pos.y + 0.6), 26, 3.5, 0.45, '#f3e6c8');
    this.events.fall(message);
  }

  // Le joueur tourne la vue : il garde la main, rien ne la lui reprend.
  turn(yaw, pitch) {
    this.camYaw += yaw * this.sens * (this.invertX ? -1 : 1);
    this.camPitch = clamp(this.camPitch + pitch * this.sens * (this.invertY ? -1 : 1), PITCH_SKY, PITCH_GROUND);
    this.dragged = 3;
    this.yawGoal = this.pitchGoal = this.watch = null;
  }

  recentre() {
    this.turn(0, 0);
    this.camYaw = this.facing + Math.PI;
    this.camPitch = 0.36;
  }

  get lookingUp() { return (this.pitchGoal ?? this.camPitch) < -0.35; }

  // Un seul bouton pour regarder le ciel, puis revenir.
  lookUp() {
    const up = !this.lookingUp;
    this.watch = null;
    this.yawGoal = null;
    this.pitchGoal = up ? -0.9 : 0.36;
    if (up && this.fireworks.active) this.aimShow();
  }

  // Tourne le regard vers les bouquets.
  aimShow() {
    const at = this.fireworks.aim;
    const dx = at.x - this.pos.x, dz = at.z - this.pos.z;
    this.yawGoal = Math.atan2(-dx, -dz);
    this.pitchGoal = -clamp(Math.atan2(23, Math.hypot(dx, dz) + 3.4), 0.55, 0.9);
  }

  // Pendant un feu d'artifice, le promeneur arrêté lève les yeux, tant qu'on ne touche pas à la vue.
  steerView(dt) {
    const on = this.fireworks.active;
    if (on && !this.showing) this.watch = { pitch: this.camPitch };
    this.showing = on;
    if (this.watch) {
      const still = Math.hypot(this.vel.x, this.vel.z) < 0.6;
      if (!on || !still) {
        this.pitchGoal = this.watch.pitch;
        this.yawGoal = null;
        if (!on) this.watch = null;
      } else if (this.dragged <= 0) this.aimShow();
    }
    const k = Math.min(1, dt * 2.4);
    if (this.pitchGoal !== null) {
      this.camPitch += (this.pitchGoal - this.camPitch) * k;
      if (Math.abs(this.pitchGoal - this.camPitch) < 0.004) this.pitchGoal = null;
    }
    if (this.yawGoal !== null) {
      const gap = wrap(this.yawGoal - this.camYaw);
      this.camYaw += gap * k;
      if (Math.abs(gap) < 0.004) this.yawGoal = null;
    }
  }

  // L'obstacle de normale (nx, nz) est-il pris de face ?
  headOn(nx, nz) {
    return this.speed * (Math.sin(this.facing) * nx + Math.cos(this.facing) * nz) < -0.8 * Math.abs(this.speed);
  }

  // La tête suit le regard : à gauche, à droite et vers le ciel.
  turnHead(dt, pace) {
    const rel = wrap(this.camYaw + Math.PI - this.facing), wide = Math.abs(rel);
    let yaw = clamp(rel, -1.25, 1.25) * clamp((2.5 - wide) / 0.6, 0, 1) * (1 - 0.65 * pace);
    // On ne lève la tête qu'à l'arrêt, et pas quand la caméra surplombe un terrain de jeu.
    const still = clamp(1 - pace * 2.5, 0, 1);
    let pitch = this.indoor?.pitch ? 0 : clamp(-this.camPitch * 0.85, 0, 0.55) * still;
    // 205. Sans consigne de la caméra, la tête se tourne vers ce qui attire l'œil.
    const look = this.interest;
    if (look && this.dragged <= 0 && pace < 0.6) {
      const at = Math.atan2(look.x - this.pos.x, look.z - this.pos.z) - this.facing, turn = wrap(at);
      if (Math.abs(turn) < 1.9) {
        yaw = clamp(turn, -1.25, 1.25);
        pitch = clamp(Math.atan2(look.y - this.pos.y - 1.6, Math.hypot(look.x - this.pos.x, look.z - this.pos.z)), -0.3, 0.55) * (this.indoor?.pitch ? 0.3 : still);
      }
    }
    const k = Math.min(1, dt * 7);
    this.head.yaw += (yaw - this.head.yaw) * k;
    this.head.pitch += (pitch - this.head.pitch) * k;
  }

  setTravel(id) {
    this.ashore = null; // on a choisi autre chose : la monture laissée sur la berge est rangée
    this.hero.set(id);
    this.speed = 0;
    this.vel.set(0, 0, 0);
    this.camDist = this.hero.id === 'walk' ? 9.5 : 11;
  }

  update(dt, time, input, active) {
    let mx = 0, my = 0, jump = false, held = false, run = false, act = null;
    if (this.posing) this.posing.aspect = this.aspect ?? innerWidth / innerHeight;
    this.live = active;
    if (active && !this.posing) ({ mx, my, jump, held, run, act = null } = input);
    if (this.mate) return this.carried(dt, time, act, active);
    // Pendant un grand saut, on retombe là d'où l'on est parti.
    if (this.rooted > 0) (this.rooted -= dt), (mx = my = 0);
    if (this.tether) return this.follow(dt, time, { mx, my, jump, act }, active);
    // À terre, plus rien ne répond le temps de se relever.
    if (this.hero.fall) mx = my = 0, jump = held = run = false, act = null;
    if (this.stance?.drive) return this.driven(dt, time, { mx, my, jump, held, act }, active);
    if (this.stance?.kind === 'climb') return this.climb(dt, time, my, jump, active);
    if (this.stance?.kind === 'sit') {
      // Assis : on se relève dès que l'on pousse franchement, ou d'un saut.
      if (Math.hypot(mx, my) > 0.6 || jump || this.hero.id !== 'walk') this.stance = null;
      else mx = my = 0;
      jump = held = run = false;
    }
    const swimming = this.stance?.kind === 'swim';
    if (swimming && this.stance.hit) {
      // Renversé par une vague : on ne fait plus que se débattre.
      if (jump) this.stance.hit.taps++;
      act = null;
      jump = held = run = false;
      mx = my = 0;
    } else if (swimming) {
      if (act !== null) this.waterTrick(act);
      if (jump) this.leap();
      // Faire la planche : on se laisse porter ; on repart dès que l'on pousse le manche.
      if (this.stance.float && Math.hypot(mx, my) > 0.5) this.stance.float = false;
      if (this.stance.float) mx = my = 0;
      act = null;
      jump = held = false;
    }
    this.climbOut = Math.max(0, (this.climbOut || 0) - dt);
    // Jouer d'une main : on marche jusqu'au point touché.
    if (this.goal) {
      const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.7 || mx || my || this.hero.fall) this.goal = null;
      else {
        const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw), ux = dx / d, uz = dz / d;
        mx = ux * cos - uz * sin;
        my = -ux * sin - uz * cos;
        // Bloqué contre un obstacle : on renonce.
        if ((this.goal.left -= dt * (Math.hypot(this.vel.x, this.vel.z) < 0.4 ? 1 : -0.2)) < 0) this.goal = null;
      }
    }
    // Pendant une figure en équilibre, le manche sert de balancier.
    const lean = this.balance ? mx : 0;
    if (this.balance) mx = 0;
    if (this.dizzySpin > 0 && Math.hypot(mx, my) > 0.2) mx += Math.sin(time * 5.3) * 0.35 * Math.min(1, this.dizzySpin);
    this.dizzySpin = Math.max(0, this.dizzySpin - dt);
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    let travel = this.hero.travel;
    let steer = 0, throttle = 0;
    const onFoot = travel.id === 'walk';
    const gentle = this.slow ? 0.62 : this.level === 'enfant' ? 0.8 : 1;
    const stroke = swimming ? SWIMS.find((s) => s.id === this.stance.style) ?? SWIMS[0] : null;
    // Les palmes font filer, la bouée freine ; « sprint » : le coup de reins d'une course.
    const fins = swimming ? [1, 1.25, 1.4, 1.55, 1.8][this.gear?.fins ?? 0] : 1;
    const ring = swimming && this.gear?.buoy ? 0.72 : 1;
    // Après avoir bu la tasse, on nage moins vite le temps de reprendre son souffle.
    const kick = swimming ? (1 + (this.stance.sprint ?? 0) * 0.35) * (this.stance.tired > 0 ? 0.55 : 1) : 1;
    const top = (swimming ? (run ? stroke.run : stroke.walk) * fins * ring * kick : onFoot ? (run ? travel.sprint : travel.top) * (1 - Math.min(0.55, this.sunk * 0.42)) : travel.top * (run ? TURBO : 1) * (this.zest ?? 1)) * gentle * (this.crouch ? 0.45 : 1) * (this.taille ?? 1) ** 0.4;
    if (this.crouch) jump = false; // baissé, on ne saute pas
    if (run && !onFoot && my > -0.15) my = 1; // le bouton d'accélération suffit à rouler
    if (onFoot) {
      // À pied, on va dans la direction indiquée à l'écran.
      const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw);
      const wish = new THREE.Vector3(mx * cos - my * sin, 0, -mx * sin - my * cos).multiplyScalar(top);
      // En plongeant, on file droit devant soi.
      if (this.stance?.dive !== undefined) wish.set(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(4.2 * gentle);
      this.vel.lerp(wish, Math.min(1, dt * (this.patine ? 1.1 : 10)));
    } else {
      // En véhicule : avant et arrière pour rouler ou freiner, gauche et droite pour tourner.
      steer = -mx;
      throttle = my > 0.15 ? my : 0;
      if (throttle) this.speed += (top * throttle - this.speed) * Math.min(1, ((travel.accel * (run ? 1.6 : 1)) / travel.top) * dt * 2.2);
      else if (my < -0.15) this.speed = Math.max(-travel.top * 0.25, this.speed + my * travel.accel * 3 * dt);
      else if (!this.flight && !this.grind) {
        // On lâche tout : le véhicule s'arrête vite et ne repart jamais de lui-même.
        // En expert, l'élan se conserve : il faut freiner.
        this.speed *= Math.exp((this.level === 'expert' ? -1.1 : -3.4) * dt);
        if (Math.abs(this.speed) < 0.6) this.speed = 0;
      }
      // Frein à main (voiturette) : l'arrière décroche, la voiture glisse.
      const slide = travel.id === 'auto' && held && this.onGround && Math.abs(this.speed) > 3.5 && this.live;
      if (slide) this.speed *= Math.exp(-0.75 * dt);
      const grip = Math.min(1, 0.45 + Math.abs(this.speed) / 4) * (this.level === 'expert' ? 1 - Math.min(0.35, Math.abs(this.speed) / 40) : 1);
      this.facing += steer * travel.turn * grip * dt * (this.speed < -0.1 ? -1 : 1) * (slide ? 1.75 : 1);
      tmp.set(Math.sin(this.facing) * this.speed, 0, Math.cos(this.facing) * this.speed);
      // En dérapage, la trajectoire suit le nez avec retard ; ensuite elle se rattrape.
      const off = Math.abs(this.speed) > 3 ? Math.abs(wrap(Math.atan2(this.vel.x, this.vel.z) - Math.atan2(tmp.x, tmp.z))) : 0;
      if (slide || (this.drifting > 0 && off > 0.12)) this.vel.lerp(tmp, Math.min(1, dt * (slide ? 1.7 : 5)));
      else this.vel.copy(tmp);
      this.drift(dt, slide, off);
      // La vue se replace derrière le véhicule, sauf si l'on vient de la tourner.
      if (active && this.dragged <= 0 && Math.abs(this.speed) > 0.4) {
        const goal = this.facing + Math.PI;
        this.camYaw += Math.atan2(Math.sin(goal - this.camYaw), Math.cos(goal - this.camYaw)) * Math.min(1, dt * 2.6);
      }
    }
    const margin = travel.radius;
    const pace = Math.abs(this.speed);
    let bumped = false, touched = false;
    // Un obstacle bas (pot, caillou, banc) arrête, mais ne fait pas tomber.
    const hit = (nx, nz, s) => { bumped ||= (s?.top ?? s?.h ?? 9) >= 1.3 && this.headOn(nx, nz); touched = true; };
    // Sortir de l'eau par la berge : le nageur grimpe plus haut qu'une marche.
    const step = swimming || this.climbOut > 0 ? 1.8 : 0.45;
    // On avance par petits pas : même lancé, on ne passe pas à travers un banc.
    const steps = Math.min(8, Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.25)));
    let lip = null;
    for (let i = 0; i < steps; i++) {
      const px = this.pos.x, pz = this.pos.z;
      this.pos.addScaledVector(this.vel, dt / steps);
      // En vol, au-dessus des toits, plus rien n'arrête.
      if (!(travel.fly && this.pos.y > 7)) this.settle(this.pos, margin, this.pos.y, hit);
      // Le flanc d'une rampe est trop haut pour une marche : il arrête comme un mur.
      const held0 = this.course || blockedAt(px, pz, this.pos.y), kept = !this.course && this.onGround && this.vy <= 0 && guardedAt(px, pz, this.pos.y);
      const tooHigh = (x, z) => {
        const rise = this.floorAt(x, z) - this.pos.y;
        if (rise > step && !(rise < 1.4 && this.grid.onRock(x, z))) return true;
        // Sous un toboggan ou contre un escalier : le plein arrête. Et un garde-corps retient qui marche dessus.
        return (!held0 && blockedAt(x, z, this.pos.y)) || (kept && rise < -0.9);
      };
      if (tooHigh(this.pos.x, this.pos.z)) {
        if (!tooHigh(this.pos.x, pz)) this.pos.z = pz;
        else if (!tooHigh(px, this.pos.z)) this.pos.x = px;
        else this.pos.set(px, this.pos.y, pz);
        touched = true;
      }
      lip ||= this.course ? this.course.lip(px, pz, this.pos.x, this.pos.z) : skateLip(px, pz, this.pos.x, this.pos.z);
    }
    if (touched) this.speed *= Math.exp(-4 * dt);
    // Au sommet du rocher, la rambarde retient.
    if (this.stance?.kind === 'top') {
      const dx = this.pos.x - ROCHER.x, dz = this.pos.z - ROCHER.z, d = Math.hypot(dx, dz), most = ROCHER.r - 0.45;
      if (d > ROCHER.r + 1 || this.hero.id !== 'walk') this.stance = null; // parti ailleurs
      else if (d > most) { this.pos.x = ROCHER.x + (dx / d) * most; this.pos.z = ROCHER.z + (dz / d) * most; }
    }
    // Foncer de face dans un obstacle à vive allure fait tomber.
    if (bumped && !onFoot && this.falls && active && pace > (this.level === 'expert' ? 6.5 : 9.5) && travel.id !== 'auto' && !travel.fly) this.crash(true, 'Aïe ! Freinez avant l’obstacle.');
    const far = Math.hypot(this.pos.x, this.pos.z);
    if (this.course) this.course.keepInside(this.pos);
    else if (inPlaine(this.pos)) {
      // La plaine des géants a sa propre barrière.
      const dx = this.pos.x - fence.x, dz = this.pos.z - fence.z, d = Math.hypot(dx, dz);
      if (d > fence.r) (this.pos.x = fence.x + (dx / d) * fence.r), (this.pos.z = fence.z + (dz / d) * fence.r);
    } else if (far > WORLD_RADIUS) {
      // La mer dépasse le bord du parc : le nageur peut aller jusqu'au large.
      if (this.pos.x > MER.x0 + 4 && Math.abs(this.pos.z - MER.z) < MER.half + 1) {
        this.pos.x = Math.min(this.pos.x, MER.x1 - 0.8);
        this.pos.z = clamp(this.pos.z, MER.z - MER.half + 0.5, MER.z + MER.half - 0.5);
      } else if (!onGreve(this.pos.x, this.pos.z)) { this.pos.x *= WORLD_RADIUS / far; this.pos.z *= WORLD_RADIUS / far; }
    }

    // Saut, gravité, trampoline.
    // Une toile haute ne compte que si l'on est déjà à sa hauteur : sinon, on passe dessous.
    const near = (t) => Math.hypot(this.pos.x - t.x, this.pos.z - t.z) < (t.r ?? 3.1) && ((t.h ?? 0.78) <= 0.9 || this.pos.y >= t.h - 0.6);
    const tr = this.course ? ACTIVITIES.trampoline : trampolines.find(near) ?? ACTIVITIES.trampoline;
    const onTr = !this.course && near(tr);
    const tl = ACTIVITIES.tiles;
    const onTiles = Math.abs(this.pos.x - tl.x) < 4.75 && Math.abs(this.pos.z - tl.z) < 4.75;
    const floor = this.stance?.kind === 'top' ? ROCHER.h : onTr ? tr.h ?? 0.78 : onTiles ? 0.2 : this.floorAt(this.pos.x, this.pos.z);
    // Les rampes : on les descend sans quitter le sol, et leur bord fait décoller.
    if (this.onGround && this.vy <= 0) {
      const rolling = Math.hypot(this.vel.x, this.vel.z);
      if (lip && rolling > (onFoot ? 5 : 3) && !(onFoot && lip.quarter)) {
        this.vy = Math.min(lip.max ?? 10.5, rolling * lip.slope);
        this.pos.y = Math.max(this.pos.y, floor); // lancé vite, on part bien du sommet
        this.flight = true;
        if (lip.quarter) {
          // Au sommet de la courbe, on fait demi-tour en l'air et l'on redescend.
          const before = this.facing;
          this.facing = -this.facing;
          this.turnFx = wrap(before - this.facing);
          this.dragged = Math.max(this.dragged, 1.6);
        }
      } else if (floor < this.pos.y && this.pos.y - floor <= 0.6) this.pos.y = floor;
      // On gravit un rocher au lieu de s'y trouver d'un coup.
      else if (floor - this.pos.y > 0.3 && this.climbOut <= 0) this.pos.y = Math.min(floor, this.pos.y + 6 * dt);
    }
    const grounded = this.pos.y <= floor + 0.02 && this.vy <= 0;
    if (jump && grounded && !onTr && travel.id !== 'auto' && !travel.fly) {
      this.vy = travel.id === 'walk' ? 9 : 7.5;
      this.hero.hail();
    } else if (jump && !grounded && !this.airDone && this.pos.y > floor + 0.3 && !travel.fly) {
      // Un second appui en l'air : la figure.
      this.airDone = true;
      this.perform(2, false);
    }
    if (grounded && !this.vy) this.airDone = false;
    // Au-dessus d'un trampoline, les boutons des gestes lancent des figures.
    if (act !== null && this.trampolining) this.trick(act);
    else if (act !== null && this.wading && this.sunk > 0.3) this.wadeTrick(act);
    else if (act !== null) this.perform(act);
    if (jump && grounded && this.wading) this.splash(0.7);
    this.vy -= 25 * (this.airy ?? 1) * dt;
    if (travel.fly) {
      // Tant que le bouton est tenu, on monte ; lâché, on redescend en douceur.
      if (held && active && !this.hero.fall) this.vy = Math.min(travel.fly.lift, this.vy + 55 * dt);
      else this.vy = Math.max(this.vy, -3.2);
      if (this.pos.y >= travel.fly.ceiling && this.vy > 0) this.vy = 0;
      this.airDone = false;
    }
    if (this.vy > 0 && !this.course && blockedAt(this.pos.x, this.pos.z, this.pos.y, 1.7)) this.vy = 0; // la tête touche le plancher
    const falling = this.vy;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= floor) {
      // Une berge haute se grimpe en un instant, sans saut brusque.
      this.pos.y = floor - this.pos.y > 0.35 && (this.climbOut > 0 || (this.onGround && this.vy <= 0)) ? Math.min(floor, this.pos.y + 7 * dt) : floor;
      if (onTr && active) {
        // En tenant le bouton, chaque rebond monte un peu plus, jusqu'au réglage de la toile.
        const most = tr.power ?? 19.5;
        this.bounce = held ? Math.min(most, Math.max(Math.min(most, 13), this.bounce + 2.4)) : Math.min(most, 12);
        this.vy = this.bounce;
        this.squash = 1;
        sound.boing();
        this.effects.confetti.burst(new THREE.Vector3(tr.x, (tr.h ?? 0.78) + 0.2, tr.z), 18, 5, 0.8);
        this.landTrick();
      } else this.vy = 0;
    }
    if (!onTr) this.bounce = 0;
    this.trampolining = !this.course && this.hero.id === 'walk' && Boolean(tr.h) && onTr && this.pos.y > floor + 0.35;
    const landed = !this.onGround && this.pos.y <= floor + 0.02 && falling < -5;
    this.onGround = this.pos.y <= floor + 0.02 && this.vy <= 0;
    this.haptics(dt, travel, landed, -falling, my);
    this.remember(dt, touched);
    // Atterrir d'un grand saut rapporte des points.
    if (this.flight && this.onGround) {
      this.flight = false;
      if (active && !this.hero.fall && this.airTime > 0.45) this.reward('Grand saut', Math.round(this.airTime * 60));
    }
    // Glisser sur la barre : des étincelles, puis des points.
    if (this.onGround && !this.course && onRail(this.pos.x, this.pos.z, this.pos.y) && Math.hypot(this.vel.x, this.vel.z) > 1) {
      const before = this.grind || 0;
      this.grind = before + dt;
      this.effects.spray.emit(tmp.set(this.pos.x, this.pos.y + 0.05, this.pos.z), drift.set((Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3), '#ffd23f', 0.22);
      if (active && before < 0.22 && this.grind >= 0.22) this.reward('Glissade sur la barre', 60);
    } else this.grind = 0;
    this.squash = Math.max(0, this.squash - dt * 3.5);
    if (!this.host) this.world(dt, time);
    this.swim(dt);
    travel = this.hero.travel; // la baignade a pu changer de monture

    // Animation du personnage.
    const speed = Math.hypot(this.vel.x, this.vel.z);
    if (travel.id === 'walk') {
      if (speed > 0.4) {
        const goal = Math.atan2(this.vel.x, this.vel.z);
        const diff = Math.atan2(Math.sin(goal - this.facing), Math.cos(goal - this.facing));
        this.facing += diff * Math.min(1, dt * 12);
      }
      this.speed = speed;
    }
    const k = Math.min(1, speed / (travel.id === 'walk' ? travel.sprint : travel.top));
    if (this.hero.act?.id === 'dance' && speed > 1.5) this.hero.act = null;
    if (speed > 0.05) this.phase += dt * (travel.id === 'walk' ? cadence(speed) : 3 + speed * 0.75);
    const air = this.pos.y > floor + 0.05;
    // Le temps de vol se garde jusqu'à la réception, même au ras du sol, pour que le saut soit compté.
    this.airTime = air || this.flight ? (this.airTime ?? 0) + dt : 0;
    this.turnRate += (clamp(wrap(this.facing - (this.lastFacing ?? this.facing)) / Math.max(dt, 1e-3), -6, 6) - this.turnRate) * Math.min(1, dt * 8);
    this.lastFacing = this.facing;
    this.balancing(dt, time, lean);
    this.steerView(dt);
    this.turnHead(dt, travel.id === 'walk' ? k : 0);
    // La monture épouse la pente, et pivote en douceur après un demi-tour.
    let tilt = 0;
    if (travel.id !== 'walk' && !air) {
      const fx = Math.sin(this.facing) * 0.45, fz = Math.cos(this.facing) * 0.45;
      const rise = this.floorAt(this.pos.x + fx, this.pos.z + fz) - this.floorAt(this.pos.x - fx, this.pos.z - fz);
      tilt = -Math.atan2(clamp(rise, -1.2, 1.2), 0.9);
    }
    this.tilt = (this.tilt || 0) + (tilt - (this.tilt || 0)) * Math.min(1, dt * 10);
    this.turnFx = (this.turnFx || 0) * Math.exp(-6 * dt);
    this.hero.group.position.copy(this.pos);
    this.hero.group.position.y -= this.sunk; // les jambes sous la surface
    this.hero.group.rotation.set(this.tilt, this.facing + this.turnFx, 0, 'YXZ');
    // Figure non rattrapée à temps : on tombe.
    const trick = this.hero.act;
    if (this.assist && this.landing) this.land();
    if (this.falls && trick?.risk && !BALANCE.has(trick.id) && !trick.caught && trick.t / trick.time >= Math.min(0.97, trick.risk + (Math.min(0.3, 0.42 / trick.time) / 2) * (this.level === 'expert' ? 0.55 : 1))) {
      this.crash(trick.id === 'kickflip' || trick.id === 'wheelie' ? false : Math.random() < 0.5, `${trick.name} manqué : appuyez au moment où le bouton devient vert.`);
    }
    // Une figure composée non terminée au moment de toucher terre : chute.
    if (this.falls && this.hero.act?.spin && !air && this.hero.act.t / this.hero.act.time < 0.82 && this.hero.act.t > 0.12) this.crash(true, 'Figure trop longue : lancez-la plus tôt dans le saut.');
    if (this.hero.act && DANCES.has(this.hero.act.id) && speed > 1.5) this.hero.act = null;
    const done = this.hero.update({ dt, time, speed: this.speed, k, phase: this.phase, air, airTime: this.airTime, steer: this.balance ? this.balance.x * 0.3 : steer, throttle, head: this.head, stance: this.stance, ground: this.stepAt, turn: this.turnRate, beat: this.beat, wade: this.stance?.kind !== 'swim' && (this.sunk > 0.05 || this.react) ? { depth: this.sunk, react: this.react, moving: speed > 0.6 } : null, crouch: (this.low = (this.low ?? 0) + ((this.crouch ? 1 : 0) - (this.low ?? 0)) * Math.min(1, dt * 14)) });
    this.stars3d(dt, time);
    // Les figures enchaînées rapportent de plus en plus.
    this.comboLeft = Math.max(0, this.comboLeft - dt);
    if (done?.points) this.reward(done.name, done.points);
    this.boost += ((run && speed > 2 ? 1 : 0) - this.boost) * Math.min(1, dt * 3);
    this.trail(dt, speed, air);
  }

  // 220. Fumée, crissement et points tant que la voiturette glisse.
  drift(dt, slide, off) {
    if (slide && off > 0.2) {
      this.drifting += dt;
      this.screech = (this.screech ?? 0) - dt;
      if (this.screech <= 0) {
        this.screech = 0.16;
        sound.hiss(0.18, { freq: 2100 + rand(-200, 200), q: 9, gain: 0.14 });
        sound.feel(0.15, 0.4, 90);
        const back = tmp.set(this.pos.x - Math.sin(this.facing) * 1.2, this.pos.y + 0.2, this.pos.z - Math.cos(this.facing) * 1.2);
        for (let i = 0; i < 3; i++) this.effects.spray.emit(back, drift.set(rand(-1, 1), rand(0.6, 1.6), rand(-1, 1)), '#e9e4ee', 0.45);
      }
    } else if (!slide && this.drifting > 0 && off <= 0.2) {
      if (this.drifting > 0.6 && !this.hero.fall) this.reward(`Dérapage ${this.drifting.toFixed(1).replace('.', ',')} s`, Math.round(this.drifting * 90));
      this.drifting = 0;
    }
  }

  // 229. La manette vibre au galop, au freinage et à la réception.
  haptics(dt, travel, landed, impact, my) {
    if (!this.live) return;
    if (landed) sound.feel(clamp(impact / 16, 0.2, 0.9), 0.3, 110);
    this.pulse = (this.pulse ?? 0) - dt;
    if (this.pulse > 0 || !this.onGround) return;
    const speed = Math.abs(this.speed);
    if (travel.id === 'cheval' && speed > 3) {
      // Deux chocs rapprochés au galop, un seul au pas.
      this.pulse = speed > 10 ? (this.beatHoof = !this.beatHoof) ? 0.12 : 0.3 : 0.44;
      sound.feel(0.28, 0.08, 55);
    } else if (travel.id !== 'walk' && my < -0.3 && speed > 4) {
      this.pulse = 0.12;
      sound.feel(0.08, 0.45, 70);
    }
  }

  // 228. Les dernières places sûres : sol ferme, hors de l'eau et sans obstacle contre soi.
  remember(dt, touched) {
    this.saveWait = (this.saveWait ?? 0) - dt;
    if (this.saveWait > 0 || touched || !this.onGround || this.stance || this.hero.fall || this.tether || this.inWater()) return;
    this.saveWait = 1.5;
    const last = this.safe.at(-1);
    if (last && last.course === this.course && Math.hypot(last.x - this.pos.x, last.z - this.pos.z) < 1.5) return;
    this.safe.push({ x: this.pos.x, y: this.pos.y, z: this.pos.z, facing: this.facing, course: this.course });
    if (this.safe.length > 8) this.safe.shift();
  }

  rescue() {
    this.letGo?.();
    this.stance = this.goal = this.balance = this.mate = null;
    this.hero.act = this.hero.fall = null;
    const here = this.pos;
    // La plus récente des places sûres à au moins quatre mètres : sinon, l'entrée.
    const back = [...this.safe].reverse().find((s) => s.course === this.course && Math.hypot(s.x - here.x, s.z - here.z) > 4);
    const at = back ?? (this.course ? this.safe.find((s) => s.course === this.course) : null) ?? { x: SPAWN.x, y: 0, z: SPAWN.z, facing: Math.PI };
    this.pos.set(at.x, at.y ?? 0, at.z);
    this.vel.set(0, 0, 0);
    this.speed = this.vy = 0;
    this.facing = at.facing;
    this.camYaw = at.facing + Math.PI;
    this.settle();
    sound.star();
  }

  // La hauteur du sol sous un point du personnage : chaque pied se pose sur sa marche.
  get stepAt() {
    if (!this.onGround) return null;
    return (this.stepper ??= (x, z) => {
      const sin = Math.sin(this.facing), cos = Math.cos(this.facing);
      const height = this.floorAt(this.pos.x + (x * cos + z * sin) * 1.25, this.pos.z + (-x * sin + z * cos) * 1.25);
      return clamp((height - this.floorAt(this.pos.x, this.pos.z)) / 1.25, -0.28, 0.28);
    });
  }

  inWater() {
    if (this.course) return false;
    const { x, y, z } = this.pos;
    return y < 0.25 && waterAt(x, z, this.stance?.kind === 'swim' ? 0.25 : 0);
  }

  // Combien d'eau sous le promeneur : la mer descend en pente, le lagon est profond dès le bord.
  depthHere() {
    const { x, z } = this.pos;
    return x > MER.x0 - 0.5 && Math.abs(z - MER.z) < MER.half ? Math.max(0.02, (x - MER.x0 + 0.2) * SLOPE) : 99;
  }

  // 211. Dans le lagon ou à la mer, on nage : la monture reste sur la berge et revient à la sortie.
  // À la mer, tant qu'on a pied, on marche dans l'eau : on ne nage qu'ensuite.
  swim(dt) {
    const s0 = this.stance;
    const over = !this.course && waterAt(this.pos.x, this.pos.z, s0?.kind === 'swim' ? 0.25 : 0);
    const wet = over && this.pos.y < 0.25;
    const depth = over ? this.depthHere() : 0, most = WADE_DEPTHS[this.wadeMax];
    if (!over || depth < 0.25) this.swimNow = false;
    const busy = s0?.kind === 'swim' && (s0.dive !== undefined || s0.leap !== undefined || s0.under > 0 || s0.hit || s0.locked || s0.float || s0.roll !== undefined || s0.splashing > 0);
    const footing = over && !this.swimNow && !busy && depth <= most - (s0?.kind === 'swim' ? 0.12 : 0);
    if (wet && this.hero.id !== 'walk') { this.ashore = this.hero.id; this.wear('walk'); }
    if (wet && !footing && s0?.kind !== 'swim') {
      if (this.wading && this.live) this.events.toast('Vous n’avez plus pied : vous nagez.');
      this.dipIn();
    } else if (s0?.kind === 'swim' && (!wet || footing)) {
      this.stance = null;
      this.climbOut = 0.8;
    }
    this.wading = !this.stance && this.hero.id === 'walk' && depth > 0.1 && depth <= most;
    this.sunk = this.stance?.kind === 'swim' ? 0 : this.sunk + ((this.wading ? depth : 0) - this.sunk) * Math.min(1, dt * 10);
    if (this.sunk < 0.01) this.sunk = 0;
    this.waterLife(dt, over, wet);
    if (!wet && !this.wading && this.ashore) this.remount();
    if (this.stance?.kind !== 'swim') return;
    const s = this.stance;
    if (s.dive !== undefined) {
      const before = s.dive;
      s.dive += dt / DIVE_TIME;
      if (before < 0.75 && s.dive >= 0.75) this.splash(0.5); // on refait surface
      if (s.dive >= 1) delete s.dive;
    }
    const down = s.dive !== undefined || s.under > 0;
    this.waterTime(s, dt);
    if (down && s.dive === undefined && !(s.under > 0)) s.wipe = 1.1 * LIVELY[this.reactions];
    else if (s.wipe > 0) s.wipe -= dt;
    this.stroke = (this.stroke ?? 0) - dt;
    if (this.stroke > 0 || s.dive !== undefined || s.leap !== undefined || s.under > 0 || s.float) return;
    const speed = Math.hypot(this.vel.x, this.vel.z);
    this.stroke = speed > 0.6 ? (s.style === 'brasse' ? 0.72 : 0.34) : 0.9;
    for (let i = 0; i < 3; i++) this.effects.spray.emit(tmp.set(this.pos.x + rand(-0.4, 0.4), 0.12, this.pos.z + rand(-0.4, 0.4)), drift.set(rand(-0.6, 0.6), rand(0.4, 1.4), rand(-0.6, 0.6)), '#dff6ff', 0.2);
    if (speed > 0.6) sound.hiss(0.18, { freq: 900, q: 1, gain: 0.12, to: 400 });
  }

  // Ce que l'eau fait au baigneur, sans qu'il ait rien à demander.
  waterLife(dt, over, wet) {
    const inside = wet || this.wading;
    if (inside) {
      if (this.dryFor > 15) {
        this.reactTo('froid', 1.5);
        if (this.reactions === 3) this.splash(0.9);
        if (this.live && this.reactions !== 4 && this.reactions !== 1) this.events.toast(this.reactions === 3 ? 'Youpi, à l’eau !' : 'Brr, elle est fraîche !');
      }
      this.wetFor += dt;
      this.dryFor = 0;
    } else {
      this.dryFor += dt;
      if (!over && this.wetFor > 3) {
        this.reactTo('essorer', 1.6);
        if (this.reactions !== 4) this.drip = 4;
        this.wetFor = 0;
      }
    }
    const r = this.react;
    if (r && ((r.t += dt) >= r.time || (r.id === 'accroupi' && (!this.wading || this.vel.lengthSq() > 1)) || (this.stance && this.stance.kind !== 'swim'))) this.react = null;
    // La poussée d'une grosse vague, vers le sable.
    if (this.push > 0.05) {
      this.pos.x -= this.push * dt;
      this.push *= Math.exp(-2.5 * dt);
    } else this.push = 0;
    const speed = this.vel.length();
    if (this.wading && this.sunk > 0.15) {
      // Des éclaboussures et des ronds autour des jambes.
      if (speed > 0.6 && Math.random() < dt * (6 + speed * 3)) this.effects.water.emit(tmp.set(this.pos.x + rand(-0.35, 0.35), 0.12, this.pos.z + rand(-0.35, 0.35)), drift.set(rand(-0.6, 0.6), rand(0.7, 1.9), rand(-0.6, 0.6)), '#dff6ff', 0.2);
      if (Math.random() < dt * (speed > 0.6 ? 4 : 1.2)) this.effects.water.ring(this.pos.x, 0.08, this.pos.z, 0.2, 1.1, 0.8);
      if (this.react?.id === 'eclabousse') {
        const sin = Math.sin(this.facing), cos = Math.cos(this.facing);
        for (let i = 0; i < 4; i++) this.effects.water.emit(tmp.set(this.pos.x + sin * 0.6 + rand(-0.3, 0.3), 0.2, this.pos.z + cos * 0.6 + rand(-0.3, 0.3)), drift.set(sin * rand(2, 4.2) + rand(-0.8, 0.8), rand(1.5, 3.4), cos * rand(2, 4.2) + rand(-0.8, 0.8)), '#cdf4ff', 0.4);
        if (Math.random() < dt * 8) sound.hiss(0.15, { freq: 1600, q: 0.8, gain: 0.16, to: 600 });
      } else if (this.react?.id === 'asperge' && this.react.t % 1 > 0.5 && Math.random() < dt * 30) {
        this.effects.water.emit(tmp.set(this.pos.x + rand(-0.25, 0.25), 2 - this.sunk, this.pos.z + rand(-0.25, 0.25)), drift.set(rand(-0.4, 0.4), rand(-0.2, 0.6), rand(-0.4, 0.4)), '#dff6ff', 0.18);
      }
    }
    // On sort trempé : des gouttes tombent encore un moment.
    if (this.drip > 0) {
      this.drip -= dt;
      if (Math.random() < dt * this.drip * 5) this.effects.spray.emit(tmp.set(this.pos.x + rand(-0.35, 0.35), this.pos.y + rand(0.5, 1.8), this.pos.z + rand(-0.35, 0.35)), drift.set(rand(-0.5, 0.5), rand(-0.6, 0.8), rand(-0.5, 0.5)), '#bfeaff', 0.14);
    }
    // Longtemps au large sans se reposer, on fatigue : faire la planche remet d'aplomb.
    const s = this.stance;
    const far = s?.kind === 'swim' && this.pos.x > MER.x0 + 45 && Math.abs(this.pos.z - MER.z) < MER.half && this.reactions !== 4;
    this.farFor = far && !s.float ? this.farFor + dt : Math.max(0, this.farFor - dt * (s?.float ? 4 : 2));
    if (this.farFor > 25) {
      s.tired = Math.max(s.tired ?? 0, 1.5);
      if (!this.warnedTired && this.live) this.events.toast('Vous fatiguez : faites la planche (X) ou revenez vers la plage.');
      this.warnedTired = true;
    } else if (this.farFor < 5) this.warnedTired = false;
  }

  reactTo(id, time) {
    const k = LIVELY[this.reactions];
    if (k) this.react = { id, t: 0, time: time * k };
  }

  // Y, X et B, les pieds dans l'eau : éclabousser, s'asperger, s'accroupir jusqu'au cou.
  wadeTrick(slot) {
    if (slot === 2) {
      this.react = this.react?.id === 'accroupi' ? null : { id: 'accroupi', t: 0, time: 30 };
      this.splash(0.4);
    } else {
      this.react = { id: slot ? 'asperge' : 'eclabousse', t: 0, time: slot ? 2 : 1.4 };
      this.splash(slot ? 0.3 : 0.7);
    }
  }

  // Une vague qui arrive sur quelqu'un qui a pied : il lève les bras, les grosses le repoussent.
  waveHit(power) {
    if (!this.wading || this.sunk < 0.3) return;
    this.splash(Math.min(1.6, 0.35 + power * 0.4));
    if (this.reactions === 4) return;
    this.reactTo('vague', 0.8 + power * 0.3);
    if (power >= 1.5 && this.reactions !== 1) {
      this.push = power * 1.7;
      if (this.live) this.events.toast('La vague vous bouscule !');
    }
  }

  dipIn() {
    if (this.hero.id !== 'walk') {
      this.ashore = this.hero.id;
      this.wear('walk');
    }
    this.stance = { kind: 'swim', style: this.style ?? 'crawl' };
    this.hero.act = this.balance = null;
    this.splash(1);
    if (this.live) this.events.swim?.(this);
  }

  // La monture attend sur la berge : on la reprend dès qu'on est au sec, assez loin du bord.
  remount() {
    if (this.course || this.stance || this.hero.fall || !this.onGround || this.hero.id !== 'walk' || this.mate || this.tether) return;
    const radius = TRAVELS.find((t) => t.id === this.ashore)?.radius ?? 0.6, { x, z } = this.pos;
    for (let i = 0; i < 8; i++) if (waterAt(x + Math.cos(i * 0.785) * (radius + 0.6), z + Math.sin(i * 0.785) * (radius + 0.6))) return;
    if (this.settle(tmp.copy(this.pos), radius)) return;
    const id = this.ashore;
    this.ashore = null;
    this.speed = 0;
    this.vel.set(0, 0, 0);
    this.wear(id);
    sound.click(1);
  }

  wear(id) {
    this.hero.set(id);
    this.camDist = id === 'walk' ? 9.5 : 11;
  }

  splash(size) {
    sound.splash();
    this.effects.water.splash(this.pos.x, this.pos.y + 0.08 + (this.stance?.wave ?? 0), this.pos.z, size);
  }

  // LB et RB dans l'eau : on passe d'une nage à l'autre.
  swimStyle(side) {
    if (this.stance?.kind !== 'swim') return;
    const at = SWIMS.findIndex((s) => s.id === this.stance.style);
    const style = SWIMS[(at + side + SWIMS.length) % SWIMS.length];
    this.style = this.stance.style = style.id;
    this.stance.float = false;
    this.events.toast(style.name);
    sound.click(1);
  }

  // Y, X et B dans l'eau : éclabousser, faire la planche, tourner en vrille.
  waterTrick(slot) {
    const s = this.stance;
    if (s?.kind !== 'swim' || s.leap !== undefined) return;
    if (slot === 0) {
      s.float = false;
      s.splashing = 1.1;
      this.splash(0.6);
    } else if (slot === 1) {
      s.float = !s.float;
      s.under = 0;
      this.events.toast(s.float ? 'Vous faites la planche.' : 'Vous repartez.');
      sound.click(1);
    } else if (s.roll === undefined) {
      s.float = false;
      s.roll = 0;
      this.splash(0.4);
    }
  }

  // Pour une épreuve : on reste à la nage jusqu'à la sortie de l'eau.
  keepAfloat() {
    this.plunge();
    if (this.stance?.kind === 'swim') this.stance.locked = true;
  }

  // Demander à plonger alors que l'on a pied : on se jette à la nage.
  plunge() {
    if (!this.wading) return;
    this.swimNow = true;
    this.wading = false;
    this.react = null;
    this.sunk = 0;
    this.dipIn();
  }

  // Le grand plongeon : on jaillit de l'eau et l'on pique la tête la première.
  leap() {
    this.plunge();
    const s = this.stance;
    if (s?.kind !== 'swim' || s.hit || s.leap !== undefined || s.dive !== undefined) return;
    Object.assign(s, { leap: 0, float: false, under: 0, splashing: 0 });
    this.splash(1.2);
  }

  // Nager sous la surface, le temps d'une longue apnée.
  goUnder() {
    this.plunge();
    const s = this.stance;
    if (s?.kind !== 'swim' || s.hit || s.leap !== undefined) return;
    s.float = false;
    s.under = s.under > 0 ? 0 : 8;
    this.splash(0.5);
    const deep = this.depthHere();
    if (s.under > 0 && deep < 99) this.events.toast(`Sous l’eau : ${Math.max(1, Math.round(deep))} m de fond.`);
  }

  waterTime(s, dt) {
    s.sprint = Math.max(0, (s.sprint ?? 0) - dt * 0.9);
    if (s.roll !== undefined && (s.roll += dt / 1.1) >= 1) delete s.roll;
    if (s.leap !== undefined && (s.leap += dt / 1.5) >= 1) {
      delete s.leap;
      this.splash(2.5);
    }
    if (s.splashing > 0) {
      s.splashing -= dt;
      const sin = Math.sin(this.facing), cos = Math.cos(this.facing);
      for (let i = 0; i < 7; i++) {
        this.effects.water.emit(tmp.set(this.pos.x + sin * 0.6 + rand(-0.3, 0.3), 0.2, this.pos.z + cos * 0.6 + rand(-0.3, 0.3)), drift.set(sin * rand(2, 4.5) + rand(-0.8, 0.8), rand(1.5, 3.6), cos * rand(2, 4.5) + rand(-0.8, 0.8)), '#cdf4ff', 0.45);
      }
      if (Math.random() < dt * 8) this.effects.water.ring(this.pos.x + sin * rand(1, 2.6), this.pos.y + 0.08, this.pos.z + cos * rand(1, 2.6), 0.1, 0.8, 0.7);
      if (Math.random() < dt * 9) sound.hiss(0.15, { freq: 1600, q: 0.8, gain: 0.18, to: 600 });
    }
    if (s.under > 0) {
      s.under -= dt;
      if (Math.random() < dt * 4) this.effects.water.ring(this.pos.x + rand(-0.4, 0.4), this.pos.y + 0.08 + (s.wave ?? 0), this.pos.z + rand(-0.4, 0.4), 0.05, 0.5, 0.9); // les bulles qui crèvent
      if (s.under <= 0) this.splash(0.8);
    }
  }

  // A dans l'eau : on pique sous la surface, puis on remonte.
  dive() {
    this.plunge();
    if (this.stance?.kind !== 'swim' || this.stance.dive !== undefined) return;
    this.stance.dive = 0;
    this.stroke = 0.9;
    this.splash(1);
  }

  // 212. À l'échelle ou aux prises : haut et bas avec le manche.
  climb(dt, time, my, jump, active) {
    const s = this.stance;
    if (jump || this.hero.id !== 'walk') {
      // On lâche tout : on retombe au pied du rocher.
      this.stance = null;
      this.pos.set(s.x, s.y, s.z);
      this.vy = 0;
      return;
    }
    const before = s.y;
    s.y = clamp(s.y + clamp(my, -1, 1) * 1.7 * dt, 0, ROCHER.h);
    this.pos.set(s.x, s.y, s.z);
    this.vel.set(0, 0, 0);
    this.speed = this.vy = 0;
    this.onGround = false;
    this.facing = s.facing;
    if (Math.floor(before * 3) !== Math.floor(s.y * 3)) sound.click(0.45);
    if (s.y >= ROCHER.h - 0.01 && my > 0) {
      this.stance = { kind: 'top' };
      this.pos.set(ROCHER.x + (s.x - ROCHER.x) * 0.55, ROCHER.h, ROCHER.z + (s.z - ROCHER.z) * 0.55);
      this.onGround = true;
      this.hero.say('youpi');
      this.events.summit?.(this);
    } else if (s.y <= 0.01 && my < 0) {
      this.stance = null;
      this.onGround = true;
    }
    this.carriedPose(dt, time);
  }

  // Un lieu conduit le promeneur : une voie d'escalade, la tyrolienne de l'accrobranche.
  driven(dt, time, input, active) {
    if (this.hero.id !== 'walk') this.wear('walk');
    this.stance.drive(dt, input, this);
    this.vel.set(0, 0, 0);
    this.speed = this.vy = 0;
    this.onGround = !this.stance;
    this.carriedPose(dt, time);
  }

  carriedPose(dt, time) {
    if (!this.host) this.world(dt, time);
    this.steerView(dt);
    this.turnHead(dt, 0);
    this.hero.group.position.copy(this.pos);
    this.hero.group.rotation.set(0, this.facing, 0, 'YXZ');
    this.hero.update({ dt, time, speed: 0, k: 0, phase: 0, air: false, airTime: 0, steer: 0, throttle: 0, head: this.head, stance: this.stance });
  }

  // 208. La main dans la main : on suit, à côté, jusqu'à ce qu'on tire de son côté.
  follow(dt, time, input, active) {
    if (this.tether.shoulders) return void this.perched(dt, time, input, active);
    const to = this.tether.walk, side = this.tether.side;
    if ((active && input.jump) || to.hero.id !== 'walk' || this.hero.id !== 'walk' || to.stance?.kind === 'climb') {
      this.letGo();
      return;
    }
    const right = tmp.set(-Math.cos(to.facing), 0, Math.sin(to.facing)).multiplyScalar(side * 0.72);
    const goal = eye.copy(to.pos).add(right);
    const step = goal.distanceTo(this.pos);
    this.pos.lerp(goal, Math.min(1, dt * 12));
    this.pos.y = to.pos.y;
    this.vel.copy(to.vel);
    Object.assign(this, { vy: 0, speed: to.speed, facing: to.facing, onGround: true, airTime: 0, boost: 0 });
    this.stance = to.stance?.kind === 'swim' ? { kind: 'swim', style: to.stance.style, dive: to.stance.dive } : null;
    if (input.act !== null && input.act !== undefined) this.perform(input.act);
    const speed = Math.hypot(to.vel.x, to.vel.z);
    if (speed > 0.05) this.phase = to.phase;
    if (active && this.dragged <= 0 && speed > 0.8) this.camYaw += wrap(to.camYaw - this.camYaw) * Math.min(1, dt * 2);
    if (!this.host) this.world(dt, time);
    this.steerView(dt);
    this.turnHead(dt, Math.min(1, speed / 9));
    this.hero.group.position.copy(this.pos);
    this.hero.group.rotation.set(0, this.facing, 0, 'YXZ');
    // La main du côté de l'autre.
    this.hero.update({ dt, time, speed, k: Math.min(1, speed / this.hero.travel.sprint), phase: this.phase, air: false, airTime: 0, steer: 0, throttle: 0, head: this.head, stance: this.stance ?? { kind: 'hand', arm: side > 0 ? 1 : 0 }, turn: to.turnRate });
    if (step > 6) this.letGo();
  }

  // Sur les épaules : on va où va le porteur ; un saut pour descendre.
  perched(dt, time, input, active) {
    const to = this.tether.walk;
    if ((active && input.jump) || to.hero.id !== 'walk' || this.hero.id !== 'walk' || to.stance?.kind !== 'porter') return void this.letGo();
    this.pos.copy(to.pos);
    this.vel.copy(to.vel);
    Object.assign(this, { vy: 0, speed: to.speed, facing: to.facing, onGround: true, airTime: 0, boost: 0 });
    this.stance = { kind: 'epaules' };
    if (input.act === 0) this.perform(0); // de là-haut, on peut saluer
    if (active && this.dragged <= 0 && Math.hypot(to.vel.x, to.vel.z) > 0.8) this.camYaw += wrap(to.camYaw - this.camYaw) * Math.min(1, dt * 2);
    if (!this.host) this.world(dt, time);
    this.steerView(dt);
    this.turnHead(dt, 0);
    this.hero.group.position.set(this.pos.x - Math.sin(this.facing) * 0.05, this.pos.y + 0.72, this.pos.z - Math.cos(this.facing) * 0.05);
    this.hero.group.rotation.set(0, this.facing, 0, 'YXZ');
    this.hero.update({ dt, time, speed: 0, k: 0, phase: 0, air: false, airTime: 0, steer: 0, throttle: 0, head: this.head, stance: this.stance, turn: 0 });
  }

  letGo() {
    const to = this.tether?.walk, perched = this.tether?.shoulders;
    this.tether = null;
    this.stance = null;
    if (to?.stance?.kind === 'hand' || to?.stance?.kind === 'porter') to.stance = null;
    if (perched) {
      // On se repose à côté du porteur, pas à sa place.
      this.pos.x -= Math.cos(to.facing) * 0.85;
      this.pos.z += Math.sin(to.facing) * 0.85;
      this.settle();
    }
  }

  // Une expression ou une danse, à pied ; en véhicule, seul le visage change.
  emote(id) {
    const def = EMOTES[id];
    if (!def || this.hero.fall) return false;
    const face = { rire: 'rire', surprise: 'surprise', joie: 'joie', peur: 'peur' }[id];
    if (face) {
      this.hero.rider.express(face, def.time);
      this.hero.say({ rire: 'rire', surprise: 'oh', joie: 'youpi', peur: 'peur' }[face]);
    }
    if (this.hero.id !== 'walk' || this.stance?.kind === 'swim') return Boolean(face);
    if (this.stance && this.stance.kind !== 'sit' && this.stance.kind !== 'top' && !face) return false;
    this.hero.act = null;
    return this.hero.emote(def);
  }

  // 218. L'aiguille dérive ; le manche la ramène. Trop loin, on tombe.
  balancing(dt, time, push) {
    const a = this.hero.act;
    if (!a || !BALANCE.has(a.id) || !this.falls || !a.risk) { this.balance = null; return; }
    if (!this.balance) a.time = Math.max(a.time, 3.6); // le temps de jouer avec l'aiguille
    const b = (this.balance ??= { x: 0, v: (Math.random() < 0.5 ? -1 : 1) * 0.55 });
    const hard = this.level === 'expert' ? 1.35 : 1;
    b.v += ((Math.sin(time * 3.1 + b.x * 2) * 1.3 + (Math.random() - 0.5) * 3 + b.x * 2.6) * hard - push * 4.4 - (this.assist ? b.x * 4 + b.v * 2 : 0)) * dt;
    b.v *= Math.exp(-1.2 * dt);
    b.x += b.v * dt;
    if (Math.abs(b.x) >= 1) {
      this.balance = null;
      this.crash(b.x > 0, `${a.name} : équilibre perdu. Penchez le manche à l’opposé de l’aiguille.`);
    }
  }

  // Passager : on suit le conducteur ; on regarde, on salue, on klaxonne.
  carried(dt, time, act, active) {
    const m = this.mate;
    this.course = m.course;
    this.pos.copy(m.pos);
    this.vel.copy(m.vel);
    Object.assign(this, { vy: m.vy, speed: m.speed, facing: m.facing, onGround: m.onGround, flight: false, airTime: 0, boost: 0 });
    if (active && this.dragged <= 0 && Math.abs(this.speed) > 0.4) {
      const goal = this.facing + Math.PI;
      this.camYaw += Math.atan2(Math.sin(goal - this.camYaw), Math.cos(goal - this.camYaw)) * Math.min(1, dt * 2.6);
    }
    if (!this.host) this.world(dt, time);
    this.steerView(dt);
    this.turnHead(dt, 0);
    this.hero.group.position.copy(m.hero.group.position);
    this.hero.group.quaternion.copy(m.hero.group.quaternion);
    if (act !== null) this.hero.perform(act);
    this.hero.crank = m.hero.current.turning ?? 0;
    this.hero.update({ dt, time, speed: this.speed, k: 0, phase: this.phase, air: false, airTime: 0, steer: 0, throttle: 0, head: this.head });
    // Les pirouettes et les roues arrière du conducteur emportent le passager.
    this.hero.tilt.rotation.copy(m.hero.tilt.rotation);
    this.hero.tilt.position.copy(m.hero.tilt.position);
    this.comboLeft = Math.max(0, this.comboLeft - dt);
  }

  reward(name, points) {
    this.combo = this.comboLeft > 0 ? Math.min(10, this.combo + 1) : 1;
    this.comboLeft = 4;
    const won = Math.round(points * this.combo * (this.level === 'expert' ? 1.5 : 1));
    this.onReward?.(name, won);
    this.score += won;
    this.events.trick(name, this.combo, won, this.score);
  }

  // Des petites étoiles tournent autour de la tête après une chute.
  stars3d(dt, time) {
    if (!this.hero.fall) { this.dizzy = 0; return; }
    this.dizzy += dt;
    if (this.dizzy < 0.5) return;
    this.dizzy -= 0.09;
    this.hero.rider.neck.getWorldPosition(tmp);
    const a = time * 7;
    tmp.x += Math.cos(a) * 0.5;
    tmp.z += Math.sin(a) * 0.5;
    tmp.y += 0.55;
    this.effects.spray.emit(tmp, drift.set(0, 3, 0), '#ffd23f', 0.35);
  }

  // Poussière sous les pieds et les roues quand on fonce ; petits cœurs quand on caresse le cheval.
  trail(dt, speed, air) {
    const spray = this.effects.spray;
    const back = -Math.sign(this.speed || 1);
    if (this.boost > 0.4 && !air && speed > 6) {
      this.puff = (this.puff ?? 0) + dt * speed * 2.4;
      while (this.puff > 1) {
        this.puff -= 1;
        tmp.set(this.pos.x + Math.sin(this.facing) * back * 0.7 + rand(-0.35, 0.35), this.pos.y + 0.12, this.pos.z + Math.cos(this.facing) * back * 0.7 + rand(-0.35, 0.35));
        spray.emit(tmp, drift.set(rand(-1, 1), rand(1, 3), rand(-1, 1)), Math.random() < 0.5 ? '#f3e6c8' : '#ffd9a8', rand(0.25, 0.55));
      }
    }
    if (this.hero.act?.id === 'pet' && Math.random() < dt * 14) {
      tmp.set(this.pos.x + Math.sin(this.facing) * 1.1 + rand(-0.4, 0.4), this.pos.y + rand(2.2, 3), this.pos.z + Math.cos(this.facing) * 1.1 + rand(-0.4, 0.4));
      spray.emit(tmp, drift.set(rand(-0.4, 0.4), rand(4, 6), rand(-0.4, 0.4)), '#ff5f9e', 0.8);
    }
  }

  // Vitesse de vent entendue en roulant.
  get wind() { return this.hero.id === 'walk' ? 0 : Math.abs(this.speed) * 0.7; }

  // 221. La vue à la première personne, à pied comme sur chaque véhicule.
  eyes(out) {
    this.hero.rider.neck.getWorldPosition(eye);
    const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw), flat = Math.cos(this.camPitch), up = -Math.sin(this.camPitch);
    // Sur un guidon, l'œil reste un peu en retrait pour le voir.
    const ahead = ['walk', 'rollers', 'skate'].includes(this.hero.id) ? 0.22 : -0.06;
    out.pos.set(eye.x - sin * ahead, eye.y + 0.2, eye.z - cos * ahead);
    out.target.set(out.pos.x - sin * flat * 6, out.pos.y + up * 6, out.pos.z - cos * flat * 6);
    out.up.set(0, 1, 0);
    out.fov = 68;
    out.stiff = 26;
    this.lens.copy(out.pos);
  }

  cameraPose(out) {
    // Pendant les réglages d'un jeu, on regarde ce que l'on règle plutôt que le personnage.
    if (this.vitrine) {
      out.pos.copy(this.vitrine.pos);
      out.target.copy(this.vitrine.target);
      // Le panneau occupe la droite (le bas sur un téléphone) : le sujet se range dans la place libre.
      const look = out.target.clone().sub(out.pos), far = look.length();
      if (this.vitrine.own); // une vue de jeu, sans panneau : elle reste centrée
      else if (this.aspect > 1) out.target.addScaledVector(look.cross(UP).normalize(), far * Math.min(0.5, this.aspect * 0.23));
      else out.target.y -= far * 0.26;
      out.up.copy(UP);
      out.fov = this.vitrine.fov;
      out.stiff = this.vitrine.stiff ?? 7;
      out.cut = this.vitrine.cut;
      this.vitrine.cut = false;
      this.lens.copy(out.pos);
      return out;
    }
    if (this.posing) return this.portrait(out);
    if (this.firstPerson) return this.eyes(out);
    // Sur les pistes et en vol, la vue suit entièrement la hauteur.
    // Dans la neige, la montagne monte haut : la caméra doit monter avec le promeneur.
    const snowy = !this.course && Math.hypot(this.pos.x - NEIGES.x, this.pos.z - NEIGES.z) < 260;
    const course = this.course, whole = course || this.hero.travel.fly || inPlaine(this.pos) || snowy || this.indoor?.high;
    const y = whole ? this.pos.y : Math.min(this.pos.y, 9);
    // Dans une maison, on regarde d'en haut, sans les murs devant l'objectif.
    const indoor = this.indoor;
    // Vue d'en haut imposée : le stick l'ajuste un peu, sans jamais envoyer le regard en plein ciel.
    const sky = indoor?.pitch ? 0 : Math.max(0, -this.camPitch);
    const pitch = indoor?.pitch ? THREE.MathUtils.clamp(indoor.pitch + (this.camPitch - 0.36) * 0.6, 0.3, 1.2) : Math.max(0, this.camPitch);
    // Pour lever les yeux, la caméra descend derrière les épaules du promeneur au lieu de passer sous terre.
    const low = THREE.MathUtils.smoothstep(sky, 0, 0.6);
    const near = this.hero.id === 'walk' ? 3.4 : 4.8;
    // Dans un jeu de neige, la distance choisie élargit ou resserre le cadrage prévu.
    const inside = indoor && (indoor.by === 'hiver' ? indoor.dist * (this.camDist / (this.hero.id === 'walk' ? 9.5 : 11)) : Math.min(this.camDist * this.zoomPref, indoor.dist));
    // Allongé, on se voit de tout près, à hauteur de transat.
    const lens = this.stance?.lens;
    const dist = THREE.MathUtils.lerp(lens ? lens.dist * (this.camDist / 9.5) : indoor ? inside : this.camDist * this.zoomPref * (this.taille ?? 1) ** 0.85, near, low);
    this.hero.rider.neck.getWorldPosition(eye);
    const under = Math.max(0.42, eye.y - this.pos.y + 0.25 - 1.7);
    const height = lens ? lens.high : y * (whole ? 1 : 0.6) + THREE.MathUtils.lerp(1.7 * (this.taille ?? 1), under, low);
    const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw);
    const side = 0.55 * low; // un peu de côté, pour que la tête ne masque pas le ciel
    // La caméra s'avance devant les échoppes au lieu de les traverser, et prend un peu de hauteur.
    let flat = Math.cos(pitch) * dist, high = height + Math.sin(pitch) * dist;
    // Sous un toit, on regarde d'en haut ; dans un dédale, les murs rapprochent seulement l'objectif.
    const free = indoor?.pitch ? flat : this.clearance(sin, cos, flat, high);
    if (free < flat) {
      // On glisse le long de la visée, pour passer sous les auvents. Dans un dédale, l'objectif
      // reste toujours devant le mur et regarde d'un peu plus haut.
      const tight = indoor?.squeeze;
      const near = tight ? Math.max(0.45, free - 0.35) : Math.max(1.8, free - 0.3), eyes = this.pos.y + 1.7;
      high = eyes + (high - eyes) * (near / flat) + (1 - near / flat) * (tight ? 1.8 : 0.6);
      flat = near;
    }
    out.pos.set(this.pos.x + sin * flat + cos * side, Math.max(0.4, high), this.pos.z + cos * flat - sin * side);
    if (course) this.fitView(out.pos);
    // Jamais sous la neige, même quand la pente monte derrière soi.
    if (snowy) out.pos.y = Math.max(out.pos.y, snowFloor(out.pos.x, out.pos.z) + 2);
    this.lens.copy(out.pos);
    if (sky > 0) {
      const tilt = sky + Math.atan2(y * 0.15, dist) * (1 - low);
      out.target.set(out.pos.x - sin * Math.cos(tilt) * 10, out.pos.y + Math.sin(tilt) * 10, out.pos.z - cos * Math.cos(tilt) * 10);
    } else out.target.set(this.pos.x, lens ? lens.high : y * (whole ? 1 : 0.75) + 1.7 * (this.taille ?? 1), this.pos.z);
    out.up.copy(UP);
    out.fov = 58 + this.boost * 9;
    out.stiff = 9;
    return out;
  }

  // La caméra reste au-dessus des talus et sous le tablier du pont quand on passe dessous.
  fitView(at, feet = this.pos.y) {
    at.y = Math.max(at.y, this.course.floor(at.x, at.z, feet) + 1.1);
    const roof = Math.min(this.course.ceiling(at.x, at.z, feet), this.course.ceiling(this.pos.x, this.pos.z, feet));
    at.y = Math.min(at.y, roof - 0.35);
  }

  // Distance libre derrière le promeneur avant la première construction qui cacherait la vue.
  clearance(sin, cos, far, high) {
    const eye = this.pos.y + 1.7;
    let free = far;
    for (const s of this.course?.solids ?? this.solids) {
      if (!s.tall) continue;
      const x = this.pos.x - s.x, z = this.pos.z - s.z;
      let near = Infinity;
      if (s.hw) {
        const ax = (-s.hw - x) / (sin || 1e-6), bx = (s.hw - x) / (sin || 1e-6);
        const az = (-s.hd - z) / (cos || 1e-6), bz = (s.hd - z) / (cos || 1e-6);
        const enter = Math.max(Math.min(ax, bx), Math.min(az, bz)), exit = Math.min(Math.max(ax, bx), Math.max(az, bz));
        if (exit > Math.max(enter, 0)) near = Math.max(enter, 0);
      } else {
        const b = x * sin + z * cos, d = b * b - (x * x + z * z - s.r * s.r);
        if (d > 0 && Math.sqrt(d) > b) near = Math.max(0, -b - Math.sqrt(d));
      }
      const y = eye + (high - eye) * (near / far);
      if (near < free && y < s.tall && y > (s.low ?? 0)) free = near;
    }
    return free;
  }

  // Le promeneur vu de face, décalé pour laisser la place au panneau des choix.
  portrait(out) {
    const sin = Math.sin(this.posing.angle), cos = Math.cos(this.posing.angle);
    const tall = this.posing.aspect < 1;
    const dist = tall ? 5 : 3.9;
    const side = tall ? 0 : 0.75;
    out.target.set(this.pos.x + cos * side, this.pos.y + (tall ? 0.75 : 1.45), this.pos.z - sin * side);
    out.pos.set(out.target.x + sin * dist, this.pos.y + 2.05, out.target.z + cos * dist);
    out.up.copy(UP);
    out.fov = 46;
    out.stiff = 6;
    return out;
  }
}
