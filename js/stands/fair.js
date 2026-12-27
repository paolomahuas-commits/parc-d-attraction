// La force, les réflexes et la chance : marteau, tape-taupes, pince à peluches.
import { THREE, mat, mesh, canvasTexture } from '../core.js';
import { sound } from '../audio.js';
import { Game, swing } from './base.js';
import { box, ball, cyl, wood, paint, metal, glow, velvet, bulbs, twinkle, plush, PLUSH_KINDS, PLUSH_NAMES, rand, rr, pick } from './kit.js';

// ---------- Le marteau de force ----------
export class Marteau extends Game {
  constructor(stands) {
    super(stands);
    this.facing(-3, [0, 0], [1, 1]);
    this.reticle = false;
    this.camera = { pos: new THREE.Vector3(0.35, 2.3, 3.4), target: new THREE.Vector3(0.05, 1.95, -3), fov: 52, width: 2.6 };
    this.action = 'Frapper';
    const g = this.group;
    const at = new THREE.Group();
    at.position.set(0, 0, -3);
    g.add(at);
    const face = canvasTexture(128, 1024, (c, W, H) => {
      const grad = c.createLinearGradient(0, H, 0, 0);
      ['#3f7fd8', '#2fbf6a', '#ffd34a', '#ff7a45', '#e2475f'].forEach((color, i) => grad.addColorStop(i / 4, color));
      c.fillStyle = grad;
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#fff8f0';
      c.textAlign = 'center';
      c.font = '800 21px "Figtree", system-ui, sans-serif';
      ['POUSSIN', 'MOINEAU', 'COSTAUD', 'CHAMPION', 'HERCULE'].forEach((name, i) => c.fillText(name, W / 2, H - 120 - i * 200));
      for (let y = 40; y < H; y += 40) {
        c.fillRect(0, y, 18, 4);
        c.fillRect(W - 18, y, 18, 4);
      }
    });
    mesh(box(0.55, 3.5, 0.14), mat('#ffffff', { map: face, rough: 0.4 }), { parent: at, pos: [0, 2.05, -0.08] });
    for (const s of [-1, 1]) mesh(cyl(0.04, 0.04, 3.55), metal('#ffd34a'), { parent: at, pos: [s * 0.3, 2.05, 0] });
    this.puck = mesh(cyl(0.14, 0.14, 0.11, 24), metal('#e2475f'), { parent: at, pos: [0, 0.42, 0.06] });
    this.bell = mesh(new THREE.SphereGeometry(0.28, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), metal('#ffd34a'), { parent: at, pos: [0, 3.9, 0] });
    mesh(ball(0.07), metal('#ffd34a'), { parent: at, pos: [0, 4.2, 0] });
    mesh(box(1.3, 0.24, 0.8), wood(), { parent: at, pos: [0, 0.12, 0.1] });
    this.pad = mesh(cyl(0.22, 0.26, 0.14, 24), paint('#e2475f'), { parent: at, pos: [0.45, 0.31, 0.3] });
    this.lights = bulbs(at, new THREE.Vector3(-0.42, 0.45, 0.02), new THREE.Vector3(-0.42, 3.75, 0.02), 18, 0);
    this.lights.push(...bulbs(at, new THREE.Vector3(0.42, 0.45, 0.02), new THREE.Vector3(0.42, 3.75, 0.02), 18, 0));
    // Le maillet, tenu à deux mains.
    this.mallet = new THREE.Group();
    this.mallet.position.set(1.35, 0.9, 0.35);
    mesh(cyl(0.035, 0.042, 1.0, 12).translate(0, 0.5, 0), wood(), { parent: this.mallet });
    mesh(cyl(0.17, 0.17, 0.42, 24).rotateZ(Math.PI / 2), mat('#8a5630', { rough: 0.7 }), { parent: this.mallet, pos: [0, 1.02, 0] });
    for (const x of [-0.17, 0.17]) mesh(cyl(0.178, 0.178, 0.04, 24).rotateZ(Math.PI / 2), metal(), { parent: this.mallet, pos: [x, 1.02, 0] });
    at.add(this.mallet);
  }

  setup() {
    this.tries = 3;
    this.bells = 0;
    this.best = 0;
    this.swingT = -1;
    this.rise = null;
    this.mash = null;
  }

  left() { return [this.tries, this.tries > 1 ? 'coups' : 'coup']; }

  step(dt, time, input) {
    twinkle(this.lights, time);
    const ready = !this.over && this.tries > 0 && this.swingT < 0 && !this.rise;
    const low = this.by(0.84, 0.9, 0.94);
    this.gauge = ready ? { value: swing(this.clock, this.by(0.9, 0.62, 0.45)), zone: [low, 1] } : null;
    let angle = -0.35 + Math.sin(time * 2) * 0.04;
    let strike = input.press && ready;
    if (input.pad && ready) {
      // À la manette : trois secondes pour marteler le bouton et gonfler la force.
      if (input.press) {
        this.mash ??= { time: 3, power: 0 };
        this.mash.power += this.by(0.095, 0.085, 0.076);
        sound.tone(220 + this.mash.power * 500, 0.06, { type: 'square', gain: 0.06 });
      }
      const m = this.mash;
      strike = false;
      if (m) {
        m.power = Math.max(0, m.power - dt * 0.2);
        m.time -= dt;
        angle -= Math.min(1, m.power) * 0.55;
        strike = m.time <= 0 || m.power >= 1;
      }
      this.gauge = { value: Math.min(1, m?.power ?? 0), zone: [low, 1] };
    }
    if (strike) {
      this.force = this.gauge.value;
      this.mash = null;
      this.gauge = null;
      this.swingT = 0;
      this.tries--;
      sound.hiss(0.35, { freq: 300, q: 1, gain: 0.3, to: 900 });
      this.stands.refresh();
    }
    if (this.swingT >= 0) {
      this.swingT += dt;
      const k = this.swingT;
      angle = k < 0.35 ? THREE.MathUtils.lerp(-0.35, -1.25, k / 0.35) : THREE.MathUtils.lerp(-1.25, 1.62, Math.min(1, ((k - 0.35) / 0.16) ** 2));
      if (k >= 0.51 && !this.rise && !this.struck) {
        this.struck = true;
        sound.boom();
        const top = this.force >= this.by(0.84, 0.9, 0.94);
        this.rise = { t: 0, height: top ? 3.25 : Math.max(0.12, this.force ** 1.5 * 2.9), ring: top };
      }
      if (k > 1.3) {
        this.swingT = -1;
        this.struck = false;
      }
    }
    this.mallet.rotation.z = angle;
    this.pad.scale.y = this.swingT > 0.5 && this.swingT < 0.7 ? 0.45 : 1;
    if (this.rise) {
      const r = this.rise;
      const before = r.t;
      r.t += dt;
      const up = 0.75;
      const k = r.t < up ? Math.sin((r.t / up) * (Math.PI / 2)) : Math.max(0, 1 - ((r.t - up - 0.2) / 0.5) ** 2 * (r.t > up + 0.2 ? 1 : 0));
      this.puck.position.y = 0.42 + r.height * Math.min(1, k);
      if (before < up && r.t >= up) {
        const score = r.ring ? 1000 : Math.round((r.height / 3.25) * 90) * 10;
        this.best = Math.max(this.best, score);
        this.points(score, new THREE.Vector3(0, 0.55 + r.height, -2.8), r.ring ? 'DING ! +1000' : `+${score}`);
        if (r.ring) {
          this.bells++;
          for (let i = 0; i < 3; i++) sound.tone(880 * (i + 1) * 1.01, 1.6 - i * 0.4, { type: 'triangle', gain: 0.22 / (i + 1) });
          this.stands.celebrate(new THREE.Vector3(0, 3.9, -3));
          this.ringing = 1;
        }
      }
      if (r.t > up + 0.9) {
        this.rise = null;
        if (this.tries === 0) {
          this.later(0.4, () => this.end(this.bells ? `La cloche a sonné ${this.bells} fois !` : `Meilleur coup : ${this.best} sur 1000.`, this.bells >= 2 ? 'grand' : this.bells === 1 || this.best >= 700 ? 'petit' : null));
        }
      }
    }
    this.ringing = Math.max(0, (this.ringing ?? 0) - dt * 0.8);
    this.bell.rotation.z = Math.sin(time * 34) * 0.22 * this.ringing;
  }
}

// ---------- Tape-taupes ----------
const HOLES = [];
for (let row = 0; row < 3; row++) for (let k = 0; k < 3; k++) HOLES.push([(k - 1) * 0.62, -2.25 - row * 0.55]);
const TOP = 0.9;

export class Taupes extends Game {
  constructor(stands) {
    super(stands);
    this.lying(TOP + 0.14, [-0.85, 0.85], [-3.5, -2.1]);
    this.camera = { pos: new THREE.Vector3(0, 2.75, 0.35), target: new THREE.Vector3(0, 0.82, -2.85), fov: 46, width: 2.3 };
    this.action = 'Taper';
    const g = this.group;
    mesh(box(2.15, TOP, 1.85, 0.08), velvet('#b03a58', 2), { parent: g, pos: [0, TOP / 2 - 0.02, -2.8] });
    mesh(box(2.25, 0.07, 1.95, 0.03), mat('#59b852', { rough: 0.95 }), { parent: g, pos: [0, TOP, -2.8] });
    this.moles = HOLES.map(([x, z]) => {
      mesh(new THREE.TorusGeometry(0.2, 0.045, 10, 30).rotateX(Math.PI / 2), mat('#8a5630', { rough: 0.95 }), { parent: g, pos: [x, TOP + 0.04, z] });
      mesh(new THREE.CircleGeometry(0.2, 26).rotateX(-Math.PI / 2), mat('#20140e', { rough: 1 }), { parent: g, pos: [x, TOP + 0.037, z], cast: false });
      const mole = new THREE.Group();
      const skin = mat('#8a6248', { rough: 0.9 });
      const body = mesh(new THREE.CapsuleGeometry(0.15, 0.2, 6, 18), skin, { parent: mole, pos: [0, -0.02, 0] });
      mesh(ball(0.06, 14, 10), mat('#f7b4a8', { rough: 0.7 }), { parent: mole, pos: [0, 0.09, 0.13], scale: [1.3, 0.85, 0.9] });
      mesh(ball(0.025, 10, 8), paint('#c0405a'), { parent: mole, pos: [0, 0.11, 0.185] });
      for (const s of [-1, 1]) {
        mesh(ball(0.028, 10, 8), paint('#1d1a22', 0.2), { parent: mole, pos: [s * 0.065, 0.17, 0.125] });
        mesh(ball(0.008, 6, 5), paint('#ffffff'), { parent: mole, pos: [s * 0.065 + 0.01, 0.182, 0.15], cast: false });
        mesh(ball(0.05, 10, 8), skin, { parent: mole, pos: [s * 0.11, 0.25, 0] });
      }
      mesh(box(0.05, 0.045, 0.02, 0.008), paint('#fff8f0'), { parent: mole, pos: [0, 0.015, 0.155] });
      const crown = mesh(cyl(0.085, 0.07, 0.07, 6, true), glow('#ffd34a', 0.5, 0.9), { parent: mole, pos: [0, 0.29, 0] });
      mole.position.set(x, TOP - 0.45, z);
      g.add(mole);
      return { view: mole, body, crown, x, z, up: 0, t: 0, stay: 0, hit: 0 };
    });
    // Un capot cache les taupes sous la table.
    this.hammer = new THREE.Group();
    mesh(cyl(0.025, 0.03, 0.6, 10).translate(0, -0.3, 0), wood(), { parent: this.hammer, pos: [0, 0, 0] });
    const head = new THREE.Group();
    mesh(cyl(0.14, 0.14, 0.24, 24), paint('#e2475f', 0.35), { parent: head });
    for (const y of [-0.14, 0.14]) mesh(cyl(0.15, 0.15, 0.05, 24), paint('#ffd34a', 0.35), { parent: head, pos: [0, y, 0] });
    head.position.y = -0.6;
    this.hammer.add(head);
    g.add(this.hammer);
  }

  setup() {
    this.time = 30;
    this.whacked = 0;
    this.spawn = 0.6;
    this.bonk = 0;
    for (const m of this.moles) Object.assign(m, { up: 0, t: 0, stay: 0, hit: 0 });
  }

  left() { return [Math.ceil(this.time), 'secondes']; }

  step(dt, time, input) {
    if (!this.over) {
      const before = Math.ceil(this.time);
      this.time = Math.max(0, this.time - dt);
      if (Math.ceil(this.time) !== before) this.stands.refresh();
      if (this.time === 0) this.end(`${this.whacked} taupes tapées, ${this.score} points.`, this.score >= 2000 ? 'grand' : this.score >= 1100 ? 'petit' : null);
    }
    const hurry = 1 - this.time / 30;
    this.spawn -= dt;
    if (!this.over && this.spawn <= 0) {
      this.spawn = THREE.MathUtils.lerp(0.75, 0.34, hurry) * rr(0.8, 1.2) * this.by(1.15, 1, 0.85);
      const free = this.moles.filter((m) => !m.stay && m.up < 0.05);
      if (free.length) {
        const m = pick(free);
        m.golden = rand() < 0.12;
        m.stay = THREE.MathUtils.lerp(1.5, 0.85, hurry) * (m.golden ? 0.7 : 1) * this.by(1.35, 1, 0.72);
        m.t = 0;
        m.hit = 0;
        sound.tone(260 + rand() * 120, 0.09, { gain: 0.06, to: 520 });
      }
    }
    for (const m of this.moles) {
      if (m.stay) {
        m.t += dt;
        const want = m.hit ? 0 : m.t < m.stay ? 1 : 0;
        m.up += (want - m.up) * Math.min(1, dt * (m.hit ? 9 : 13));
        if (m.t > m.stay + 0.35 || (m.hit && m.up < 0.05)) Object.assign(m, { stay: 0, up: 0 });
      }
      m.view.visible = m.up > 0.06;
      m.view.position.y = TOP - 0.34 + m.up * 0.42;
      m.view.scale.set(1, m.hit ? 0.72 : 1, 1);
      m.view.rotation.y = Math.sin(time * 3 + m.x * 9 + m.z * 5) * 0.25;
      m.crown.visible = m.golden;
    }
    this.bonk = Math.max(0, this.bonk - dt * 4.5);
    if (input.press && !this.over && this.bonk < 0.35) {
      this.bonk = 1;
      this.at = this.shot.clone();
      const m = this.moles.find((q) => q.stay && !q.hit && q.up > 0.45 && Math.hypot(q.x - this.at.x, q.z - this.at.z) < 0.27);
      if (m) {
        m.hit = 1;
        m.t = m.stay;
        this.whacked++;
        this.points(m.golden ? 500 : 100, m.view.position, m.golden ? 'Taupe royale ! +500' : '+100');
        sound.boing();
      } else sound.hiss(0.07, { freq: 300, q: 2, gain: 0.45 });
    }
    const p = this.bonk > 0.35 ? this.at : this.shot;
    this.hammer.position.set(p.x + 0.5, TOP + 0.62, p.z + 0.12);
    const strike = this.bonk > 0 ? Math.sin(Math.min(1, (1 - this.bonk) * 2.2) * Math.PI) : 0;
    this.hammer.rotation.set(0, 0, -0.45 - strike * 0.95);
  }
}

// ---------- La pince à peluches ----------
const FLOOR = 0.86;
const CHUTE = new THREE.Vector2(-0.68, -2.45);

export class Pince extends Game {
  constructor(stands) {
    super(stands);
    this.lying(FLOOR + 0.02, [-0.72, 0.72], [-3.38, -2.4]);
    this.camera = { pos: new THREE.Vector3(0, 2.65, 0.3), target: new THREE.Vector3(0, 1.3, -2.85), fov: 46, width: 2.15 };
    this.action = 'Descendre la pince';
    const g = this.group;
    mesh(box(1.9, FLOOR, 1.5, 0.08), paint('#8b4fc4'), { parent: g, pos: [0, FLOOR / 2 - 0.03, -2.85] });
    mesh(box(1.8, 0.04, 1.4), mat('#ffd9ec', { rough: 0.9 }), { parent: g, pos: [0, FLOOR - 0.02, -2.85] });
    mesh(box(1.9, 0.2, 1.5, 0.08), paint('#8b4fc4'), { parent: g, pos: [0, 2.42, -2.85] });
    for (const x of [-0.91, 0.91]) for (const z of [-3.56, -2.14]) mesh(cyl(0.035, 0.035, 1.5), metal('#ffd34a'), { parent: g, pos: [x, 1.62, z] });
    const glass = new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.09, roughness: 0.02, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide });
    for (const [w, x, z, ry] of [[1.8, 0, -2.15, 0], [1.4, -0.9, -2.85, Math.PI / 2], [1.4, 0.9, -2.85, Math.PI / 2]]) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.45), glass);
      pane.position.set(x, 1.6, z);
      pane.rotation.y = ry;
      g.add(pane);
    }
    this.lights = bulbs(g, new THREE.Vector3(-0.9, 2.32, -2.1), new THREE.Vector3(0.9, 2.32, -2.1), 18, 0);
    mesh(new THREE.TorusGeometry(0.19, 0.03, 8, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4), metal('#ffd34a'), { parent: g, pos: [CHUTE.x, FLOOR + 0.02, CHUTE.y] });
    mesh(new THREE.PlaneGeometry(0.27, 0.27).rotateX(-Math.PI / 2), mat('#231640', { rough: 1 }), { parent: g, pos: [CHUTE.x, FLOOR + 0.004, CHUTE.y], cast: false });
    // La pince : chariot, câble, trois doigts.
    this.claw = new THREE.Group();
    mesh(cyl(0.085, 0.085, 0.09, 20), metal('#e2475f'), { parent: this.claw });
    this.fingers = [0, 1, 2].map((i) => {
      const arm = new THREE.Group();
      arm.rotation.y = (i / 3) * Math.PI * 2;
      const hinge = new THREE.Group();
      hinge.position.set(0, -0.04, 0.06);
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.08, 0.09), new THREE.Vector3(0, -0.2, 0.1), new THREE.Vector3(0, -0.27, 0.03)]);
      mesh(new THREE.TubeGeometry(curve, 12, 0.017, 8), metal(), { parent: hinge });
      arm.add(hinge);
      this.claw.add(arm);
      return hinge;
    });
    g.add(this.claw);
    this.cable = mesh(cyl(0.012, 0.012, 1, 8).translate(0, 0.5, 0), metal('#5a6478'), { parent: g });
    this.trolley = mesh(box(0.22, 0.08, 0.22), metal('#5a6478'), { parent: g });
    this.toys = [];
  }

  setup() {
    for (const t of this.toys) this.group.remove(t.view);
    this.toys = [];
    const spots = [[-0.25, -2.4], [0.22, -2.45], [0.64, -2.5], [-0.62, -2.9], [-0.18, -2.85], [0.3, -2.95], [0.66, -3.05], [-0.55, -3.3], [-0.05, -3.3], [0.45, -3.35]];
    for (const [x, z] of spots) {
      const kind = pick(PLUSH_KINDS);
      const view = plush(kind, undefined, 0.34);
      view.position.set(x + rr(-0.05, 0.05), FLOOR, z + rr(-0.05, 0.05));
      view.rotation.set(rr(-0.2, 0.2), rr(-0.8, 0.8), rr(-0.25, 0.25));
      this.group.add(view);
      this.toys.push({ view, kind, color: view.children[0].userData.pair.toon.color.getStyle() });
    }
    this.stands.restyle(this.group);
    this.tries = 5;
    this.won = [];
    this.phase = 'aim';
    this.t = 0;
    this.held = null;
    this.pos = new THREE.Vector3(0, 2.12, -2.85);
  }

  left() { return [this.tries, this.tries > 1 ? 'essais' : 'essai']; }

  step(dt, time, input) {
    twinkle(this.lights, time);
    const p = this.pos;
    let open = 0.55;
    this.t += dt;
    if (this.phase === 'aim') {
      // Plus c'est difficile, plus la pince se balance.
      const swayX = Math.sin(time * 2.4) * this.by(0, 0.035, 0.085), swayZ = Math.cos(time * 1.9) * this.by(0, 0.03, 0.07);
      p.x += (this.aim.x + swayX - p.x) * Math.min(1, dt * 6);
      p.z += (this.aim.z + swayZ - p.z) * Math.min(1, dt * 6);
      p.y = 2.12;
      if (input.press && !this.over && this.tries > 0) {
        this.tries--;
        this.go('down');
        this.stands.refresh();
        sound.tone(150, 1.0, { type: 'square', gain: 0.035, to: 110 });
      }
    } else if (this.phase === 'down') {
      p.y = THREE.MathUtils.lerp(2.12, FLOOR + 0.5, Math.min(1, this.t / 1.1));
      if (this.t > 1.15) this.go('grip');
    } else if (this.phase === 'grip') {
      open = 0.55 - Math.min(1, this.t / 0.4) * 0.5;
      if (this.t > 0.55) {
        let best = null, dist = 0.24;
        for (const toy of this.toys) {
          const d = Math.hypot(toy.view.position.x - p.x, toy.view.position.z - p.z);
          if (d < dist) { dist = d; best = toy; }
        }
        // Mieux on vise, plus la prise tient.
        if (best && rand() < Math.min(0.96, this.by(1.3, 1.15, 1.0) - dist * 4.2)) {
          this.held = best;
          this.slips = rand() < this.by(0.04, 0.1, 0.18) + dist * 0.6 ? rr(0.5, 1.4) : Infinity;
          sound.click(0.8);
        }
        this.go('up');
      }
    } else if (this.phase === 'up') {
      open = 0.05;
      p.y = THREE.MathUtils.lerp(FLOOR + 0.5, 2.12, Math.min(1, this.t / 1.1));
      if (this.t > 1.15) {
        this.from = p.clone();
        this.go('carry');
      }
    } else if (this.phase === 'carry') {
      open = 0.05;
      const k = THREE.MathUtils.smoothstep(this.t / 1.3, 0, 1);
      p.x = THREE.MathUtils.lerp(this.from.x, CHUTE.x, k);
      p.z = THREE.MathUtils.lerp(this.from.z, CHUTE.y, k);
      if (this.held && this.t > this.slips) {
        this.falling = { toy: this.held, v: 0 };
        this.held = null;
        this.say('Elle a glissé !');
        sound.tone(500, 0.4, { gain: 0.14, to: 120 });
      }
      if (this.t > 1.4) {
        if (this.held) {
          this.falling = { toy: this.held, v: 0, won: true };
          this.held = null;
        }
        this.go('drop');
      }
    } else if (this.phase === 'drop') {
      open = 0.05 + Math.min(1, this.t / 0.3) * 0.5;
      if (this.t > 1.1) {
        this.go('aim');
        if (this.tries === 0 && !this.over) {
          this.end(this.won.length ? `Vous avez attrapé ${this.won.map((t) => PLUSH_NAMES[t.kind]).join(', ')} !` : 'La pince est restée vide cette fois.', null);
        }
      }
    }
    this.fingers.forEach((f) => (f.rotation.x = -open));
    this.claw.position.copy(p);
    this.trolley.position.set(p.x, 2.3, p.z);
    this.cable.position.copy(p);
    this.cable.scale.y = 2.3 - p.y;
    if (this.held) this.held.view.position.set(p.x, p.y - 0.43, p.z);
    const f = this.falling;
    if (f) {
      f.v += dt * 6;
      f.toy.view.position.y -= f.v * dt;
      const floor = f.won ? FLOOR - 0.5 : FLOOR;
      if (f.toy.view.position.y <= floor) {
        f.toy.view.position.y = floor;
        this.falling = null;
        if (f.won) {
          this.group.remove(f.toy.view);
          this.toys.splice(this.toys.indexOf(f.toy), 1);
          this.won.push(f.toy);
          this.points(1000, new THREE.Vector3(CHUTE.x, 1.3, CHUTE.y), 'Gagné !');
          this.stands.award(f.toy.kind, f.toy.color);
        } else sound.hiss(0.1, { freq: 250, q: 2, gain: 0.4 });
      }
    }
  }

  go(phase) {
    this.phase = phase;
    this.t = 0;
  }
}
