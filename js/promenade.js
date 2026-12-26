// La promenade : un petit explorateur et des activités satisfaisantes à déclencher.
import { THREE, RoundedBoxGeometry, mat, mesh, instanced, setInstance, rng, signTexture } from './core.js';
import { SPAWN, ACTIVITIES, LAGOON, FERRIS, CAROUSEL, ICE_CREAM, WORLD_RADIUS, PASSERELLE } from './layout.js';
import { surfaceAt, trampolines } from './fete/sols.js';
import { sound } from './audio.js';
import { Dominoes } from './dominoes.js';
import { PLAZA_DOMINOES } from './shows.js';
import { Traveller } from './vehicles.js';
import { TURBO } from './moves.js';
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
    list.push({ x, z, r: 1.2 });
  }
  return list;
}
const SOLIDS = [
  { x: CAROUSEL.x, z: CAROUSEL.z, r: 9.6 },
  { x: FERRIS.x, z: FERRIS.z, r: 9 },
  { x: ICE_CREAM.x, z: ICE_CREAM.z, r: 5 },
  // Le lagon : une ceinture, ouverte à l'ouest pour la passerelle de l'île (131).
  ...shore(),
  // Les chapiteaux : la caméra ne passe pas à travers.
  ...[[-24, 37], [-7, 43], [33, 36], [-33, -34], [31, -34]].map(([x, z]) => ({ x, z, r: 4, tall: 6.5 })),
];

export const TOTAL_STARS = 12;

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
  floorAt(x, z, y = this.pos.y) { return this.course ? this.course.floor(x, z, y) : Math.max(skateFloor(x, z, y), surfaceAt(x, z, y)); }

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
        if (this.stars === TOTAL_STARS) {
          this.events.toast('Bravo, vous avez trouvé toutes les étoiles !');
          this.fireworks.show(finder.pos.clone());
        }
        this.events.change();
      }
    });
  }

  // Un geste : certains font un petit bond, les figures se font en l'air.
  perform(slot, grounded = (this.course ? this.onGround : this.pos.y < 0.9) && this.vy <= 0) {
    const def = this.hero.actions[slot];
    if (!def || this.hero.act || this.hero.fall) return;
    if (grounded && (def.hop || def.air)) {
      this.vy = def.hop ?? 9.4;
      this.airDone = true;
    }
    this.hero.perform(slot);
  }

  // Vrai quand une figure en cours attend d'être rattrapée : c'est le moment d'appuyer.
  get landing() {
    const a = this.hero.act;
    if (!this.falls || !a?.risk || a.caught) return false;
    const window = Math.min(0.3, 0.42 / a.time); // au moins quatre dixièmes de seconde pour réagir
    return a.t / a.time > a.risk - window / 2;
  }

  // Appui pendant une figure : renvoie vrai si l'appui a servi à la rattraper.
  land() {
    const a = this.hero.act;
    if (!this.falls || !a?.risk) return false;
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
    this.camYaw += yaw;
    this.camPitch = clamp(this.camPitch + pitch, PITCH_SKY, PITCH_GROUND);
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
    const yaw = clamp(rel, -1.25, 1.25) * clamp((2.5 - wide) / 0.6, 0, 1) * (1 - 0.65 * pace);
    const pitch = clamp(-this.camPitch * 0.85, 0, 0.8);
    const k = Math.min(1, dt * 7);
    this.head.yaw += (yaw - this.head.yaw) * k;
    this.head.pitch += (pitch - this.head.pitch) * k;
  }

  restoreStars(count) {
    this.starList.slice(0, count).forEach((s) => { s.got = true; s.m.visible = false; });
    this.stars = count;
  }

  setTravel(id) {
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
    // À terre, plus rien ne répond le temps de se relever.
    if (this.hero.fall) mx = my = 0, jump = held = run = false, act = null;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    const travel = this.hero.travel;
    let steer = 0, throttle = 0;
    const onFoot = travel.id === 'walk';
    const top = onFoot ? (run ? travel.sprint : travel.top) : travel.top * (run ? TURBO : 1);
    if (run && !onFoot && my > -0.15) my = 1; // le bouton d'accélération suffit à rouler
    if (onFoot) {
      // À pied, on va dans la direction indiquée à l'écran.
      const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw);
      const wish = new THREE.Vector3(mx * cos - my * sin, 0, -mx * sin - my * cos).multiplyScalar(top);
      this.vel.lerp(wish, Math.min(1, dt * 10));
    } else {
      // En véhicule : avant et arrière pour rouler ou freiner, gauche et droite pour tourner.
      steer = -mx;
      throttle = my > 0.15 ? my : 0;
      if (throttle) this.speed += (top * throttle - this.speed) * Math.min(1, ((travel.accel * (run ? 1.6 : 1)) / travel.top) * dt * 2.2);
      else if (my < -0.15) this.speed = Math.max(-travel.top * 0.25, this.speed + my * travel.accel * 3 * dt);
      else if (!this.flight && !this.grind) {
        // On lâche tout : le véhicule s'arrête vite et ne repart jamais de lui-même.
        this.speed *= Math.exp(-3.4 * dt);
        if (Math.abs(this.speed) < 0.6) this.speed = 0;
      }
      const grip = Math.min(1, 0.45 + Math.abs(this.speed) / 4);
      this.facing += steer * travel.turn * grip * dt * (this.speed < -0.1 ? -1 : 1);
      this.vel.set(Math.sin(this.facing) * this.speed, 0, Math.cos(this.facing) * this.speed);
      // La vue se replace derrière le véhicule, sauf si l'on vient de la tourner.
      if (active && this.dragged <= 0 && Math.abs(this.speed) > 0.4) {
        const goal = this.facing + Math.PI;
        this.camYaw += Math.atan2(Math.sin(goal - this.camYaw), Math.cos(goal - this.camYaw)) * Math.min(1, dt * 2.6);
      }
    }
    const margin = travel.radius;
    const pace = Math.abs(this.speed);
    let bumped = false, touched = false;
    const hit = (nx, nz) => { bumped ||= this.headOn(nx, nz); touched = true; };
    // On avance par petits pas : même lancé, on ne passe pas à travers un banc.
    const steps = Math.min(8, Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.25)));
    let lip = null;
    for (let i = 0; i < steps; i++) {
      const px = this.pos.x, pz = this.pos.z;
      this.pos.addScaledVector(this.vel, dt / steps);
      this.obstacles.resolve(this.pos, margin, this.pos.y, hit);
      // Le flanc d'une rampe est trop haut pour une marche : il arrête comme un mur.
      const tooHigh = (x, z) => this.floorAt(x, z) - this.pos.y > 0.45;
      if (tooHigh(this.pos.x, this.pos.z)) {
        if (!tooHigh(this.pos.x, pz)) this.pos.z = pz;
        else if (!tooHigh(px, this.pos.z)) this.pos.x = px;
        else this.pos.set(px, this.pos.y, pz);
        touched = true;
      }
      lip ||= this.course ? this.course.lip(px, pz, this.pos.x, this.pos.z) : skateLip(px, pz, this.pos.x, this.pos.z);
    }
    if (touched) this.speed *= Math.exp(-4 * dt);
    // Foncer de face dans un obstacle à vive allure fait tomber.
    if (bumped && this.falls && active && pace > 9.5 && travel.id !== 'auto') this.crash(true, 'Aïe ! Freinez avant l’obstacle.');
    const far = Math.hypot(this.pos.x, this.pos.z);
    if (this.course) this.course.keepInside(this.pos);
    else if (far > WORLD_RADIUS) { this.pos.x *= WORLD_RADIUS / far; this.pos.z *= WORLD_RADIUS / far; }

    // Saut, gravité, trampoline.
    const near = (t) => Math.hypot(this.pos.x - t.x, this.pos.z - t.z) < (t.r ?? 3.1);
    const tr = this.course ? ACTIVITIES.trampoline : trampolines.find(near) ?? ACTIVITIES.trampoline;
    const onTr = !this.course && near(tr);
    const tl = ACTIVITIES.tiles;
    const onTiles = Math.abs(this.pos.x - tl.x) < 4.75 && Math.abs(this.pos.z - tl.z) < 4.75;
    const floor = onTr ? 0.78 : onTiles ? 0.2 : this.floorAt(this.pos.x, this.pos.z);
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
    }
    const grounded = this.pos.y <= floor + 0.02 && this.vy <= 0;
    if (jump && grounded && !onTr) {
      this.vy = travel.id === 'walk' ? 9 : 7.5;
      this.hero.hail();
    } else if (jump && !grounded && !this.airDone && this.pos.y > floor + 0.3) {
      // Un second appui en l'air : la figure.
      this.airDone = true;
      this.perform(2, false);
    }
    if (grounded && !this.vy) this.airDone = false;
    if (act !== null) this.perform(act);
    this.vy -= 25 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= floor) {
      this.pos.y = floor;
      if (onTr && active) {
        this.bounce = held ? Math.min(19.5, Math.max(13, this.bounce + 2.4)) : 12;
        this.vy = this.bounce;
        this.squash = 1;
        sound.boing();
        this.effects.confetti.burst(new THREE.Vector3(tr.x, 1, tr.z), 18, 5, 0.8);
      } else this.vy = 0;
    }
    if (!onTr) this.bounce = 0;
    this.onGround = this.pos.y <= floor + 0.02 && this.vy <= 0;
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
    if (speed > 0.05) this.phase += dt * (travel.id === 'walk' ? 2.4 + speed * 1.05 : 3 + speed * 0.75);
    const air = this.pos.y > floor + 0.05;
    // Le temps de vol se garde jusqu'à la réception, même au ras du sol, pour que le saut soit compté.
    this.airTime = air || this.flight ? (this.airTime ?? 0) + dt : 0;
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
    this.hero.group.rotation.set(this.tilt, this.facing + this.turnFx, 0, 'YXZ');
    // Figure non rattrapée à temps : on tombe.
    const trick = this.hero.act;
    if (this.falls && trick?.risk && !trick.caught && trick.t / trick.time >= Math.min(0.97, trick.risk + Math.min(0.3, 0.42 / trick.time) / 2)) {
      this.crash(trick.id === 'kickflip' || trick.id === 'wheelie' ? false : Math.random() < 0.5, `${trick.name} manqué : appuyez au moment où le bouton devient vert.`);
    }
    const done = this.hero.update({ dt, time, speed: this.speed, k, phase: this.phase, air, airTime: this.airTime, steer, throttle, head: this.head });
    this.stars3d(dt, time);
    // Les figures enchaînées rapportent de plus en plus.
    this.comboLeft = Math.max(0, this.comboLeft - dt);
    if (done?.points) this.reward(done.name, done.points);
    this.boost += ((run && speed > 2 ? 1 : 0) - this.boost) * Math.min(1, dt * 3);
    this.trail(dt, speed, air);
  }

  reward(name, points) {
    this.combo = this.comboLeft > 0 ? Math.min(10, this.combo + 1) : 1;
    this.comboLeft = 4;
    const won = points * this.combo;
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

  cameraPose(out) {
    if (this.posing) return this.portrait(out);
    // Sur les pistes, la vue suit entièrement le relief.
    const course = this.course;
    const y = course ? this.pos.y : Math.min(this.pos.y, 9);
    // Dans une maison ou un labyrinthe, on regarde d'en haut, sans les murs devant l'objectif.
    const indoor = this.indoor;
    const sky = Math.max(0, -this.camPitch), pitch = Math.max(0, this.camPitch, indoor?.pitch ?? 0);
    // Pour lever les yeux, la caméra descend derrière les épaules du promeneur au lieu de passer sous terre.
    const low = THREE.MathUtils.smoothstep(sky, 0, 0.6);
    const near = this.hero.id === 'walk' ? 3.4 : 4.8;
    const dist = THREE.MathUtils.lerp(indoor ? Math.min(this.camDist, indoor.dist) : this.camDist, near, low);
    this.hero.rider.neck.getWorldPosition(eye);
    const under = Math.max(0.42, eye.y - this.pos.y + 0.25 - 1.7);
    const height = y * (course ? 1 : 0.6) + THREE.MathUtils.lerp(1.7, under, low);
    const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw);
    const side = 0.55 * low; // un peu de côté, pour que la tête ne masque pas le ciel
    // La caméra s'avance devant les échoppes au lieu de les traverser, et prend un peu de hauteur.
    let flat = Math.cos(pitch) * dist, high = height + Math.sin(pitch) * dist;
    const free = indoor ? flat : this.clearance(sin, cos, flat, high);
    if (free < flat) {
      // On glisse le long de la visée, pour passer sous les auvents.
      const near = Math.max(1.8, free - 0.3), eyes = this.pos.y + 1.7;
      high = eyes + (high - eyes) * (near / flat) + (1 - near / flat) * 0.6;
      flat = near;
    }
    out.pos.set(this.pos.x + sin * flat + cos * side, Math.max(0.4, high), this.pos.z + cos * flat - sin * side);
    if (course) this.fitView(out.pos);
    this.lens.copy(out.pos);
    if (sky > 0) {
      const tilt = sky + Math.atan2(y * 0.15, dist) * (1 - low);
      out.target.set(out.pos.x - sin * Math.cos(tilt) * 10, out.pos.y + Math.sin(tilt) * 10, out.pos.z - cos * Math.cos(tilt) * 10);
    } else out.target.set(this.pos.x, y * (course ? 1 : 0.75) + 1.7, this.pos.z);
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
