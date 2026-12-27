// Les trois jeux où l'on s'affronte en même temps : le duel de taupes (172), la course de chevaux
// mécaniques (173) et la bataille de ballons d'eau (174). Seul, on joue contre un forain.
import { THREE, mat, mesh } from '../core.js';
import { sound } from '../audio.js';
import { Game } from './base.js';
import { Taupes } from './fair.js';
import { box, cyl, ball, wood, metal, extra, reticle } from './kit.js';

const paint = (color, rough = 0.6) => mat(color, { rough });
const clamp = THREE.MathUtils.clamp;
const rand = (a, b) => a + Math.random() * (b - a);

// Ce que les trois jeux partagent : le nom des deux camps et le viseur du second.
function names(stands) {
  return stands.second?.() ? ['Joueur 1', 'Joueur 2'] : ['Vous', 'Marcel'];
}
function sight(game, color) {
  const r = reticle();
  r.traverse((o) => { if (o.material) { o.material = o.material.clone(); if (o.material.color.getHexString() === 'ffffff') o.material.color.set(color); } });
  r.scale.setScalar(0.62);
  game.group.add(r);
  return r;
}

// ---------- Le duel de taupes ----------
export class DuelTaupes extends Taupes {
  constructor(stands) {
    super(stands);
    this.together = true;
    this.hammer2 = this.hammer.clone(true);
    this.hammer2.traverse((o) => {
      if (o.isMesh && o.userData.pair) o.userData.pair = mat('#3f7fd8', { rough: 0.35 });
    });
    this.group.add(this.hammer2);
    this.aim2 = new THREE.Vector3(0.5, this.aim.y, this.aim.z);
    this.sight2 = sight(this, '#8fd0ff');
    this.sight2.rotation.x = -Math.PI / 2;
  }

  setup() {
    super.setup();
    this.hammer2?.children[1].scale.copy(this.head.scale);
    this.other = 0;
    this.bonk2 = 0;
    this.think = 0.8;
    this.target = null;
    this.aim2?.set(0.5, this.aim2.y, this.aim2.z);
    this.stands.restyle(this.group);
  }

  strike(point) {
    const m = this.moles.find((q) => q.stay && !q.hit && q.up > 0.45 && Math.hypot(q.x - point.x, q.z - point.z) < this.reach);
    if (!m) return 0;
    m.hit = 1;
    m.t = m.stay;
    sound.boing();
    return m.golden ? 500 : 100;
  }

  score2() {
    const [a, b] = names(this.stands);
    this.say(`${a} : ${this.score} · ${b} : ${this.other}`);
  }

  step(dt, time, input) {
    const two = this.stands.second?.();
    // Le premier frappe comme au tape-taupes ; on compte sa frappe avant que la taupe ne soit prise.
    if (input.press && !this.over && this.bonk < 0.35) {
      this.bonk = 1;
      this.at = this.shot.clone();
      const v = this.strike(this.at);
      if (v) {
        this.points(v, this.at, `+${v}`);
        this.score2();
      }
    }
    let hit2 = false;
    if (two) {
      this.aim2.x = clamp(this.aim2.x + two.x * 1.5 * dt, this.bounds.x[0], this.bounds.x[1]);
      this.aim2.z = clamp(this.aim2.z - two.y * 1.3 * dt, this.bounds.z[0], this.bounds.z[1]);
      hit2 = two.press;
    } else {
      // Le forain : il repère une taupe, attend un instant, y va.
      if (!this.target?.stay || this.target.hit) {
        this.target = this.moles.find((q) => q.stay && !q.hit && q.up > 0.45) ?? null;
        this.think = (this.by(1.6, 0.83, 0.42) * rand(0.7, 1.35)) / Math.max(0.5, this.pace);
      }
      if (this.target) {
        const k = Math.min(1, dt * 7);
        this.aim2.x += (this.target.x - this.aim2.x) * k;
        this.aim2.z += (this.target.z - this.aim2.z) * k;
        hit2 = (this.think -= dt) <= 0;
      }
    }
    if (hit2 && !this.over && this.bonk2 < 0.35) {
      this.bonk2 = 1;
      const v = this.strike(this.aim2);
      if (v) {
        this.other += v;
        this.stands.pop(`+${v}`, this.aim2, false);
        this.score2();
      }
      this.target = null;
    }
    this.bonk2 = Math.max(0, this.bonk2 - dt * 4.5);
    // Le reste du jeu (les taupes, le temps) suit le tape-taupes, sans sa propre frappe.
    const over = this.over;
    this.duelEnd(dt);
    super.step(dt, time, { ...input, press: false });
    if (!over && this.over) return;
    const strike = this.bonk2 > 0 ? Math.sin(Math.min(1, (1 - this.bonk2) * 2.2) * Math.PI) : 0;
    this.hammer2.position.set(this.aim2.x + 0.5, 1.52, this.aim2.z + 0.12);
    this.hammer2.rotation.set(0, 0, -0.45 - strike * 0.95);
    this.sight2.position.set(this.aim2.x, this.aim2.y + 0.02, this.aim2.z);
    this.sight2.visible = !this.over;
  }

  // La fin du temps : c'est le duel qui juge, avant le tape-taupes.
  duelEnd(dt) {
    if (this.over || this.time - dt > 0) return;
    const [a, b] = names(this.stands);
    const won = this.score > this.other;
    const word = this.score === this.other ? 'Égalité !' : won ? `${a === 'Vous' ? 'Vous gagnez' : `${a} gagne`} !` : `${b} gagne !`;
    this.stands.duel?.(won, names(this.stands)[1] === 'Joueur 2');
    this.end(`Duel : ${a} ${this.score}, ${b} ${this.other}. ${word}`, won ? 'petit' : null);
  }
}

// ---------- La course de chevaux ----------
// Un cheval de manège et son jockey, de profil.
function galloper(color, coat) {
  const horse = new THREE.Group();
  const hide = paint(coat, 0.55), mane = paint('#2b2233', 0.8);
  mesh(new THREE.CapsuleGeometry(0.052, 0.13, 4, 12).rotateZ(Math.PI / 2), hide, { parent: horse });
  mesh(new THREE.CapsuleGeometry(0.028, 0.09, 4, 10), hide, { parent: horse, pos: [0.11, 0.055, 0], rot: [0, 0, -0.7] });
  mesh(new THREE.CapsuleGeometry(0.028, 0.055, 4, 10), hide, { parent: horse, pos: [0.165, 0.1, 0], rot: [0, 0, 1.15] });
  for (const z of [-0.017, 0.017]) mesh(new THREE.ConeGeometry(0.01, 0.03, 6), hide, { parent: horse, pos: [0.135, 0.138, z] });
  mesh(box(0.02, 0.1, 0.03, 0.008), mane, { parent: horse, pos: [0.095, 0.085, 0], rot: [0, 0, -0.7] });
  mesh(new THREE.CapsuleGeometry(0.018, 0.08, 4, 8), mane, { parent: horse, pos: [-0.135, -0.005, 0], rot: [0, 0, -0.8] });
  horse.userData.legs = [-0.085, -0.045, 0.055, 0.095].map((x, i) => {
    const leg = new THREE.Group();
    leg.position.set(x, -0.03, i % 2 ? 0.025 : -0.025);
    mesh(new THREE.CapsuleGeometry(0.012, 0.065, 3, 8), hide, { parent: leg, pos: [0, -0.045, 0] });
    mesh(box(0.028, 0.018, 0.028, 0.006), mane, { parent: leg, pos: [0, -0.09, 0] });
    horse.add(leg);
    return leg;
  });
  // La selle, la casaque et la toque du jockey.
  mesh(box(0.08, 0.022, 0.115, 0.008), paint(color, 0.4), { parent: horse, pos: [-0.005, 0.05, 0] });
  mesh(new THREE.CapsuleGeometry(0.028, 0.045, 4, 10), paint(color, 0.45), { parent: horse, pos: [0.005, 0.105, 0], rot: [0, 0, -0.55] });
  mesh(ball(0.028, 14, 10), paint('#f2c6a0', 0.7), { parent: horse, pos: [0.04, 0.16, 0] });
  mesh(new THREE.SphereGeometry(0.031, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), paint(color, 0.3), { parent: horse, pos: [0.04, 0.165, 0] });
  mesh(ball(0.009, 8, 6), metal('#ffd34a'), { parent: horse, pos: [0.04, 0.198, 0] });
  horse.scale.setScalar(1.15);
  return horse;
}
const FINISH = 18;
const HOLES3 = [[-0.55, 1.05, 1], [0, 1.05, 1], [0.55, 1.05, 1], [-0.3, 1.42, 2], [0.3, 1.42, 2], [0, 1.78, 3]];
// Chaque étage va et vient à son rythme, le trou du haut plus que les autres.
const SLIDE = { 1: [0.24, 1.15, 0], 2: [0.34, 1.75, Math.PI], 3: [0.62, 2.35, 1.3] };

export class Chevaux extends Game {
  constructor(stands) {
    super(stands);
    this.together = true;
    this.facing(-2.6, [-0.9, 0.9], [0.9, 2.0]);
    this.action = 'Lancer';
    this.clipSeconds = 2;
    this.camera = { pos: new THREE.Vector3(0, 2.2, 1.9), target: new THREE.Vector3(0, 1.75, -2.9), fov: 50, width: 3.2 };
    const g = this.group;
    mesh(box(2.1, 1.35, 0.1), paint('#2f6f4a'), { parent: g, pos: [0, 1.4, -2.68] });
    mesh(box(2.25, 0.12, 0.45), wood(), { parent: g, pos: [0, 0.66, -2.55] });
    this.holes = HOLES3.map(([x, y, v]) => {
      const hole = new THREE.Group();
      hole.position.set(x, y, -2.61);
      mesh(new THREE.TorusGeometry(0.15, 0.028, 8, 28), paint(v === 3 ? '#ffd34a' : v === 2 ? '#e2475f' : '#fff4e4', 0.4), { parent: hole });
      mesh(new THREE.CircleGeometry(0.14, 24), paint('#10180f', 1), { parent: hole, pos: [0, 0, -0.01], cast: false });
      g.add(hole);
      return hole;
    });
    // Les rainures dans lesquelles les trous coulissent.
    for (const y of [1.05, 1.42, 1.78]) mesh(box(1.95, 0.03, 0.02, 0.008), paint('#1d4a32', 0.8), { parent: g, pos: [0, y, -2.625], cast: false });
    // La piste : une voie par cheval, au-dessus du plateau.
    mesh(box(3.1, 0.95, 0.08), paint('#3b2a6f'), { parent: g, pos: [0, 2.68, -2.95] });
    this.runners = ['#e2475f', '#3f7fd8', '#2fbf6a'].map((color, i) => {
      const y = 2.98 - i * 0.29;
      mesh(box(2.9, 0.025, 0.03), paint('#fff4e4'), { parent: g, pos: [0, y - 0.11, -2.88] });
      const horse = galloper(color, ['#8a5a34', '#e8ded0', '#3a2a28'][i]);
      horse.position.set(-1.3, y, -2.86);
      g.add(horse);
      return { view: horse, y };
    });
    mesh(box(0.04, 0.9, 0.02, 0.008), paint('#ffd34a'), { parent: g, pos: [1.34, 2.68, -2.9] });
    this.aim2 = new THREE.Vector3(0.4, 1.2, -2.6);
    this.sight2 = sight(this, '#8fd0ff');
    this.balls = [];
  }

  setup() {
    this.length = this.n(FINISH);
    this.holeSize = Math.min(this.size, 1.3);
    for (const hole of this.holes) hole.scale.setScalar(this.holeSize);
    this.places = [0, 0, 0];
    this.wait = [0, 0, 1.2];
    this.think = 1.4;
    for (const b of this.balls) this.group.remove(b.view);
    this.balls.length = 0;
    this.stands.restyle(this.group);
  }

  left() { return [Math.max(0, Math.ceil(this.length - this.places[0])), 'pas à faire']; }

  // Où se trouvera un trou à l'instant « t » : plus le niveau monte, plus il court.
  holeAt(i, t) {
    const [x, y, v] = HOLES3[i];
    const [range, speed, phase] = SLIDE[v];
    return [x + Math.sin(t * speed * this.by(0.7, 1, 1.45) * (this.pace ?? 1) + phase) * range * this.by(0.6, 1, 1.3), y, v];
  }

  throwBall(who, aim, spread) {
    this.wait[who] = 0.75;
    const view = mesh(ball(0.085), paint(who ? '#3f7fd8' : '#e2475f', 0.35), { parent: this.group });
    const from = new THREE.Vector3(who ? 0.7 : -0.7, 0.9, -0.4);
    const to = new THREE.Vector3(aim.x + rand(-spread, spread), aim.y + rand(-spread, spread), -2.6);
    view.position.copy(from);
    this.balls.push({ view, from, to, t: 0, who });
    sound.hiss(0.15, { freq: 700, q: 1.5, gain: 0.2, to: 1500 });
  }

  step(dt, time, input) {
    const two = this.stands.second?.();
    this.wait = this.wait.map((w) => w - dt);
    if (!this.over) {
      if (input.press && this.wait[0] <= 0) this.throwBall(0, this.shot, 0.05);
      if (two) {
        this.aim2.x = clamp(this.aim2.x + two.x * 1.3 * dt, -0.9, 0.9);
        this.aim2.y = clamp(this.aim2.y + two.y * 1.1 * dt, 0.9, 2);
        if (two.press && this.wait[1] <= 0) this.throwBall(1, this.aim2, 0.05);
      } else if ((this.think -= dt) <= 0) {
        this.think = this.by(1.7, 1.35, 1.05) * rand(0.75, 1.3);
        const k = Math.random() < 0.55 ? Math.floor(rand(0, 3)) : Math.random() < 0.7 ? 3 + Math.floor(rand(0, 2)) : 5;
        const [x, y] = this.holeAt(k, this.clock + 0.55);
        this.aim2.set(x, y, -2.6);
        this.throwBall(1, this.aim2, this.by(0.2, 0.16, 0.12));
      }
      // Le troisième cheval avance tout seul, au petit trot.
      if (this.wait[2] <= 0) {
        this.wait[2] = this.by(2.1, 1.7, 1.4) * rand(0.6, 1.4);
        this.places[2] += 1;
      }
    }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      b.t += dt / 0.55;
      b.view.position.lerpVectors(b.from, b.to, Math.min(1, b.t));
      b.view.position.y += Math.sin(Math.min(1, b.t) * Math.PI) * 0.55;
      if (b.t < 1) continue;
      const reach = this.by(0.2, 0.125, 0.082) * this.holeSize;
      const hole = HOLES3.map((_, k) => this.holeAt(k, this.clock)).find(([x, y]) => Math.hypot(b.to.x - x, b.to.y - y) < reach);
      if (hole && !this.over) {
        this.places[b.who] += hole[2];
        sound.tone(520 + hole[2] * 180, 0.16, { type: 'triangle', gain: 0.14 });
        if (b.who === 0) this.points(hole[2] * 100, b.to, `+${hole[2]} pas`);
        else this.stands.pop(`+${hole[2]} pas`, b.to, false);
      } else sound.hiss(0.05, { freq: 250, q: 3, gain: 0.25 });
      this.group.remove(b.view);
      this.balls.splice(i, 1);
      this.stands.refresh();
    }
    this.holes.forEach((hole, k) => (hole.position.x = this.holeAt(k, this.clock)[0]));
    this.runners.forEach((r, i) => {
      const goal = -1.3 + Math.min(1, this.places[i] / this.length) * 2.6;
      r.view.position.x += (goal - r.view.position.x) * Math.min(1, dt * 6);
      const gallop = Math.abs(goal - r.view.position.x) > 0.01;
      r.view.position.y = r.y + 0.02 + (gallop ? Math.abs(Math.sin(time * 18)) * 0.03 : 0);
      r.view.userData.legs.forEach((leg, k) => (leg.rotation.z = gallop ? Math.sin(time * 18 + (k > 1 ? Math.PI : 0) + (k % 2) * 0.5) * 0.7 : 0));
    });
    this.sight2.position.copy(this.aim2);
    this.sight2.visible = !this.over && Boolean(two);
    const first = this.places.findIndex((p) => p >= this.length);
    if (first < 0 || this.over) return;
    const [a, b] = names(this.stands);
    this.stands.duel?.(first === 0, b === 'Joueur 2');
    this.end(`Course terminée : ${[a, b, 'Le cheval vert'][first]} ${first === 0 && a === 'Vous' ? 'gagnez' : 'gagne'} !`, first === 0 ? 'petit' : null);
  }
}

// ---------- La bataille de ballons d'eau ----------
const NEAR = -1.1, FAR = -4.1, SIDE = 1.5;

function fighter(group, color, cap, z, ry) {
  const v = extra(group, 0, z, ry, 0.8, { top: color, pants: '#f4f1ea', cap });
  // Un brassard de flottaison et un ballon prêt dans la main.
  const inflate = paint(cap, 0.25);
  mesh(new THREE.TorusGeometry(0.085, 0.035, 8, 18), inflate, { parent: v.arms[0], pos: [0, -0.2, 0], rot: [Math.PI / 2, 0, 0] });
  const hand = mesh(ball(0.11, 16, 12), paint(color, 0.15), { parent: v.arms[1], pos: [0, -0.66, 0.02], scale: [1, 1.15, 1] });
  return { group: v.group, body: v.body, legs: v.legs, arms: v.arms, hand, throwing: 0, was: 0, phase: 0 };
}

// La petite vie d'un combattant : il court, arme son bras, et s'ébroue quand il est trempé.
function move(f, dt, time, x, wet, ready) {
  const pace = Math.min(1, Math.abs(x - f.was) / Math.max(1e-3, dt) / 1.2);
  f.was = x;
  f.phase += dt * 11 * pace;
  f.group.position.x = x;
  f.throwing = Math.max(0, f.throwing - dt * 3.2);
  const swing = Math.sin(f.phase) * 0.75 * pace;
  f.legs[0].rotation.x = swing;
  f.legs[1].rotation.x = -swing;
  f.group.position.y = Math.abs(Math.sin(f.phase)) * 0.06 * pace;
  f.body.rotation.z = wet > 0 ? Math.sin(time * 28) * 0.14 * Math.min(1, wet) : 0;
  f.arms[0].rotation.set(-swing * 0.8, 0, wet > 0 ? -2.4 : -0.15);
  if (wet > 0) f.arms[1].rotation.set(0, 0, 2.4);
  else if (f.throwing > 0) f.arms[1].rotation.set(-3 + (1 - f.throwing) * 2.4, 0, 0.15);
  else f.arms[1].rotation.set(ready ? -2.3 + Math.sin(time * 4) * 0.08 : swing * 0.8, 0, 0.2);
  f.hand.visible = ready && f.throwing < 0.6 && !wet;
}

export class Bataille extends Game {
  constructor(stands) {
    super(stands);
    this.together = true;
    this.facing(FAR, [-SIDE, SIDE], [0.6, 0.6]);
    this.reticle = false;
    this.action = 'Lancer';
    this.timed = true;
    this.clipSeconds = 1.8;
    this.camera = { pos: new THREE.Vector3(0, 3.1, 1.75), target: new THREE.Vector3(0, 0.55, -2.7), fov: 50, width: 3.6 };
    const g = this.group;
    mesh(box(4, 0.06, 4.4), paint('#59b852', 0.95), { parent: g, pos: [0, 0.01, -2.6] });
    mesh(box(4, 0.02, 0.08), paint('#fff4e4', 0.8), { parent: g, pos: [0, 0.05, -2.6] });
    // Des caisses de ballons de chaque côté et deux tonneaux d'eau.
    for (const z of [NEAR - 0.55, FAR + 0.55]) {
      for (const x of [-1.25, 1.25]) {
        mesh(box(0.42, 0.24, 0.3, 0.03), wood(), { parent: g, pos: [x, 0.16, z] });
        for (let k = 0; k < 5; k++) mesh(ball(0.075, 12, 9), paint(['#ff6a8a', '#4aa8ff', '#ffd34a', '#7be0a0', '#b48bff'][k], 0.15), { parent: g, pos: [x - 0.13 + k * 0.065, 0.32 + (k % 2) * 0.04, z + (k % 2) * 0.05] });
      }
    }
    for (const x of [-1.78, 1.78]) {
      mesh(cyl(0.22, 0.19, 0.56, 18), wood(), { parent: g, pos: [x, 0.32, -2.6] });
      for (const y of [0.15, 0.48]) mesh(cyl(0.225, 0.225, 0.04, 18), metal('#8a93a8'), { parent: g, pos: [x, y, -2.6] });
      mesh(cyl(0.2, 0.2, 0.02, 18), paint('#7fdcff', 0.05), { parent: g, pos: [x, 0.6, -2.6] });
    }
    this.mine = fighter(g, '#e2475f', '#ffd34a', NEAR, Math.PI);
    this.foe = fighter(g, '#3f7fd8', '#fff4e4', FAR, 0);
    this.stature = this.foe.group.scale.x;
    this.balls = [];
    this.splashes = [];
    this.marks = [0, 1].map((i) => {
      const m = mesh(new THREE.RingGeometry(0.22, 0.3, 28).rotateX(-Math.PI / 2), paint(i ? '#1f4f9a' : '#9a1f3a', 1), { parent: g, cast: false });
      m.visible = false;
      return m;
    });
  }

  setup() {
    this.time = this.n(40);
    this.foe.group.scale.setScalar(this.stature * this.size);
    this.other = 0;
    this.cool = [0, 0.8];
    this.x = [0, 0];
    this.wet = [0, 0];
    this.want = 0;
    for (const b of this.balls) this.group.remove(b.view);
    this.balls.length = 0;
    this.stands.restyle(this.group);
  }

  left() { return [Math.ceil(this.time), 'secondes']; }

  toss(who) {
    this.cool[who] = 0.66;
    (who ? this.foe : this.mine).throwing = 1;
    const view = mesh(ball(0.12, 14, 10), paint(who ? '#4aa8ff' : '#ff6a8a', 0.15), { parent: this.group });
    const x = this.x[who], z = who ? FAR : NEAR;
    this.balls.push({ view, who, x, z, to: who ? NEAR : FAR, t: 0 });
    sound.hiss(0.18, { freq: 900, q: 1, gain: 0.18, to: 2000 });
  }

  step(dt, time, input) {
    const two = this.stands.second?.();
    if (!this.over) {
      const before = Math.ceil(this.time);
      this.time = Math.max(0, this.time - dt);
      if (before !== Math.ceil(this.time)) this.stands.refresh();
    }
    this.cool = this.cool.map((c) => c - dt);
    this.wet = this.wet.map((w) => Math.max(0, w - dt));
    // Le premier court avec le stick (ou la souris, ou le doigt).
    this.x[0] = clamp(this.aim.x, -SIDE, SIDE);
    if (!this.over && input.press && this.cool[0] <= 0 && !this.wet[0]) this.toss(0);
    if (two) {
      this.x[1] = clamp(this.x[1] + two.x * 1.5 * dt, -SIDE, SIDE);
      if (!this.over && two.press && this.cool[1] <= 0 && !this.wet[1]) this.toss(1);
    } else {
      // Le forain esquive ce qui vient, sinon il cherche à se placer face à vous.
      const incoming = this.balls.find((b) => b.who === 0 && b.t > this.by(0.75, 0.45, 0.2) && Math.abs(b.x - this.x[1]) < 0.45);
      this.want = incoming ? clamp(incoming.x + (incoming.x > 0 ? -0.9 : 0.9), -SIDE, SIDE) : this.x[0];
      const speed = this.by(0.5, 1.15, 2.1) * this.pace;
      if (!this.wet[1]) this.x[1] += clamp(this.want - this.x[1], -speed * dt, speed * dt);
      if (!this.over && !incoming && this.cool[1] <= 0 && !this.wet[1] && Math.abs(this.x[1] - this.x[0]) < 0.4) {
        this.toss(1);
        this.cool[1] = this.by(2.4, 1.55, 1) * rand(0.8, 1.3);
      }
    }
    this.marks.forEach((m) => (m.visible = false));
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      b.t += dt / 0.68;
      b.view.position.set(b.x, 1.05 + Math.sin(Math.min(1, b.t) * Math.PI) * 0.85 - b.t * 0.45, b.z + (b.to - b.z) * Math.min(1, b.t));
      b.view.scale.set(1, 1 + Math.sin(time * 26) * 0.12, 1);
      const mark = this.marks[1 - b.who];
      mark.visible = true;
      mark.position.set(b.x, 0.07, b.to);
      if (b.t < 1) continue;
      const target = 1 - b.who;
      this.splash(b.view.position);
      if (Math.abs(this.x[target] - b.x) < 0.34 * (target ? this.size : 1) && !this.over && !this.wet[target]) {
        this.wet[target] = 1.1;
        sound.splash();
        if (b.who === 0) this.points(100, b.view.position, 'Touché ! +100');
        else {
          this.other += 100;
          this.stands.pop('Trempé !', b.view.position, false);
        }
        const [a, c] = names(this.stands);
        this.say(`${a} : ${this.score} · ${c} : ${this.other}`);
      }
      this.group.remove(b.view);
      this.balls.splice(i, 1);
    }
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.t += dt;
      s.view.scale.setScalar(1 + s.t * 5);
      if (s.t > 0.25) (this.group.remove(s.view), this.splashes.splice(i, 1));
    }
    move(this.mine, dt, time, this.x[0], this.wet[0], !this.over && this.cool[0] <= 0.15);
    move(this.foe, dt, time, this.x[1], this.wet[1], !this.over && this.cool[1] <= 0.15);
    if (this.over || this.time > 0) return;
    const [a, c] = names(this.stands);
    const won = this.score > this.other;
    this.stands.duel?.(won, c === 'Joueur 2');
    const word = this.score === this.other ? 'Égalité !' : `${won ? a : c} ${won && a === 'Vous' ? 'gagnez' : 'gagne'} !`;
    this.end(`Bataille : ${a} ${this.score}, ${c} ${this.other}. ${word}`, won ? 'petit' : null);
  }

  splash(at) {
    const view = new THREE.Group();
    const water = paint('#cfefff', 0.1);
    mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 20).rotateX(Math.PI / 2), water, { parent: view, cast: false });
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      mesh(ball(0.028, 8, 6), water, { parent: view, pos: [Math.cos(a) * 0.14, 0.09 + (k % 3) * 0.06, Math.sin(a) * 0.14], cast: false });
    }
    view.position.set(at.x, 0.12, at.z);
    this.group.add(view);
    this.splashes.push({ view, t: 0 });
  }
}
