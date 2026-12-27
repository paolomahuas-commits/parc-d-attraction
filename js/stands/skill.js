// Les jeux d'adresse : anneaux, pêche aux canards, carabine à bouchons, fléchettes.
import { THREE, mat, mesh, canvasTexture } from '../core.js';
import { sound } from '../audio.js';
import { Game } from './base.js';
import { box, ball, cyl, wood, paint, metal, glow, velvet, rand, rr, pick, bulbs } from './kit.js';

const tmp = new THREE.Vector3();

// Un objet lancé en cloche de « from » à « to » ; renvoie vrai à l'arrivée.
function fly(shot, dt, height) {
  shot.k = Math.min(1, shot.k + dt / shot.time);
  shot.view.position.lerpVectors(shot.from, shot.to, shot.k);
  shot.view.position.y += Math.sin(shot.k * Math.PI) * height;
  return shot.k >= 1;
}

// ---------- Les anneaux ----------
const DECK = 0.78;

export class Anneaux extends Game {
  constructor(stands) {
    super(stands);
    this.lying(DECK + 0.46, [-1.05, 1.05], [-3.55, -2.25]);
    this.windy = true;
    this.camera = { pos: new THREE.Vector3(0, 2.55, 0.9), target: new THREE.Vector3(0, 0.95, -2.85), fov: 48, width: 2.6 };
    this.sway = 0.045;
    const g = this.group;
    mesh(box(2.5, 0.08, 1.75), paint('#2f9a5a', 0.95), { parent: g, pos: [0, DECK - 0.04, -2.9] });
    mesh(box(2.55, DECK - 0.1, 1.7), wood(), { parent: g, pos: [0, (DECK - 0.1) / 2, -2.9] });
    const profile = [[0, 0], [0.085, 0], [0.09, 0.2], [0.075, 0.27], [0.032, 0.34], [0.03, 0.43], [0.04, 0.44], [0.04, 0.46], [0, 0.46]];
    const glass = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 18);
    this.bottles = [];
    const colors = ['#2f7fd8', '#e2475f', '#8b4fc4', '#ff7a45', '#12a89a'];
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 5; k++) {
        const golden = row === 2 && k === 2;
        const x = (k - 2) * 0.42 + (row % 2 ? 0.21 : 0), z = -2.42 - row * 0.46;
        if (x > 1.1) continue;
        const b = new THREE.Group();
        mesh(glass, golden ? glow('#ffd34a', 0.35, 0.6) : mat(colors[(row * 2 + k) % colors.length], { rough: 0.12, metal: 0.3 }), { parent: b });
        mesh(cyl(0.091, 0.091, 0.09, 18, true), paint('#fff8f0', 0.8), { parent: b, pos: [0, 0.13, 0] });
        b.position.set(x, DECK, z);
        g.add(b);
        this.bottles.push({ view: b, golden, x, z, taken: false });
      }
    }
    this.ringGeo = new THREE.TorusGeometry(0.085, 0.015, 10, 30).rotateX(Math.PI / 2);
    this.held = mesh(this.ringGeo, paint('#ffd34a', 0.3), { parent: g, pos: [0.4, 1.3, -0.4] });
    this.rings = [];
  }

  setup() {
    for (const r of this.rings) this.group.remove(r.view);
    this.rings = [];
    for (const b of this.bottles) b.taken = false;
    this.sway = this.by(0.02, 0.045, 0.07);
    this.throws = 8;
    this.hits = 0;
    this.golden = false;
    this.wait = 0;
  }

  left() { return [this.throws, this.throws > 1 ? 'anneaux' : 'anneau']; }

  step(dt, time, input) {
    this.wait -= dt;
    this.held.visible = !this.over && this.throws > 0 && this.wait <= 0;
    this.held.rotation.y = time * 2;
    if (input.press && this.held.visible) {
      this.throws--;
      this.wait = 0.55;
      const view = mesh(this.ringGeo, paint(pick(['#e2475f', '#3f7fd8', '#ffd34a', '#ff7ab8']), 0.3), { parent: this.group });
      const to = this.shot.clone();
      to.y = DECK + 0.47;
      to.x += this.wind * 0.55; // l'anneau est léger : le vent le pousse
      this.gust();
      // Les goulots sont pris si l'anneau tombe assez près.
      let target = null, best = this.by(0.095, 0.075, 0.062);
      for (const b of this.bottles) {
        const d = Math.hypot(to.x - b.x, to.z - b.z);
        if (d < best && !b.taken) { best = d; target = b; }
      }
      if (target) to.set(target.x, DECK + 0.47, target.z);
      this.rings.push({ view, from: this.held.position.clone(), to, k: 0, time: 0.75, target, stage: 0, spin: rr(5, 9) });
      sound.hiss(0.18, { freq: 900, q: 2, gain: 0.2, to: 1700 });
      this.stands.refresh();
      if (this.throws === 0) this.later(2.2, () => this.result());
    }
    for (const r of this.rings) {
      if (r.stage === 0) {
        r.view.rotation.z = Math.sin(r.k * 9) * 0.25 * (1 - r.k);
        r.view.rotation.y += r.spin * dt;
        if (fly(r, dt, 0.55)) {
          r.stage = 1;
          r.fall = 0;
          if (r.target) {
            r.target.taken = true;
            this.hits++;
            this.golden ||= r.target.golden;
            this.points(r.target.golden ? 500 : 100, r.view.position, r.target.golden ? 'La dorée ! +500' : '+100');
            sound.star();
          } else {
            sound.tone(1900 + rand() * 500, 0.18, { type: 'triangle', gain: 0.12 });
            // Il rebondit sur le verre puis retombe sur le tapis.
            r.drift = new THREE.Vector3(rr(-0.22, 0.22), 0, rr(-0.16, 0.22));
            r.rest = DECK + 0.02;
          }
        }
      } else if (r.stage === 1) {
        r.fall += dt;
        if (r.target) {
          r.view.position.y = Math.max(DECK + 0.3, DECK + 0.47 - r.fall * r.fall * 2.2);
          r.view.rotation.z = Math.sin(r.fall * 22) * 0.3 * Math.max(0, 1 - r.fall * 1.6);
          if (r.fall > 0.8) r.stage = 2;
        } else {
          const k = Math.min(1, r.fall / 0.55);
          r.view.position.addScaledVector(r.drift, dt);
          r.view.position.y = THREE.MathUtils.lerp(DECK + 0.47, r.rest, k * k) + Math.sin(k * Math.PI) * 0.14;
          r.view.rotation.x = Math.sin(k * 9) * (1 - k);
          if (k >= 1) r.stage = 2;
        }
      }
    }
  }

  result() {
    const prize = this.golden || this.hits >= 3 ? 'grand' : this.hits >= 1 ? 'petit' : null;
    this.end(this.hits ? `${this.hits} ${this.hits > 1 ? 'goulots encerclés' : 'goulot encerclé'} !` : 'Aucun goulot cette fois.', prize);
  }
}

// ---------- La pêche aux canards ----------
const WATER = 0.78;

export class Canards extends Game {
  constructor(stands) {
    super(stands);
    this.lying(WATER + 0.22, [-1.3, 1.3], [-4.05, -1.75]);
    this.camera = { pos: new THREE.Vector3(0, 3.1, 0.55), target: new THREE.Vector3(0, 0.55, -2.85), fov: 48, width: 3.1 };
    this.action = 'Pêcher';
    const g = this.group;
    const at = new THREE.Group();
    at.position.set(0, 0, -2.9);
    g.add(at);
    mesh(cyl(1.5, 1.42, WATER + 0.02, 48, true), velvet('#2f6fc8', 4), { parent: at, pos: [0, (WATER + 0.02) / 2, 0] });
    mesh(new THREE.TorusGeometry(1.5, 0.08, 12, 60).rotateX(Math.PI / 2), paint('#e2475f', 0.3), { parent: at, pos: [0, WATER + 0.04, 0] });
    mesh(cyl(0.34, 0.34, 0.2, 28), paint('#fff4e4'), { parent: at, pos: [0, WATER + 0.05, 0] });
    mesh(new THREE.ConeGeometry(0.3, 0.34, 8), glow('#ffb52e', 0.2, 0.5), { parent: at, pos: [0, WATER + 0.32, 0] });
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.46, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4fc3e8', roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.88 }));
    water.position.y = WATER;
    at.add(water);
    this.ripples = Array.from({ length: 6 }, () => {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.11, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      r.position.y = WATER + 0.006;
      g.add(r);
      return { mesh: r, k: 1 };
    });
    this.ducks = Array.from({ length: 11 }, () => {
      const d = new THREE.Group();
      const body = mesh(ball(0.13, 18, 14), paint('#ffd23f', 0.35), { parent: d, scale: [1, 0.7, 1.3], pos: [0, 0.055, 0] });
      mesh(ball(0.085, 16, 12), paint('#ffd23f', 0.35), { parent: d, pos: [0, 0.17, 0.09] });
      mesh(new THREE.ConeGeometry(0.035, 0.08, 10), paint('#ff8a2e', 0.4), { parent: d, pos: [0, 0.155, 0.19], rot: [Math.PI / 2, 0, 0], scale: [1.4, 1, 0.55] });
      for (const s of [-1, 1]) mesh(ball(0.015, 8, 6), paint('#1d2150'), { parent: d, pos: [s * 0.045, 0.2, 0.155] });
      mesh(new THREE.TorusGeometry(0.045, 0.01, 8, 18), metal('#e8eef5'), { parent: d, pos: [0, 0.29, 0.05] });
      mesh(new THREE.ConeGeometry(0.05, 0.11, 8), paint('#ffd23f', 0.35), { parent: d, pos: [0, 0.09, -0.18], rot: [-1.0, 0, 0] });
      g.add(d);
      return { view: d, body };
    });
    // La canne et son crochet.
    this.hook = new THREE.Group();
    mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 18, Math.PI * 1.5), metal('#ffd34a'), { parent: this.hook });
    mesh(cyl(0.012, 0.012, 0.09, 8), metal('#ffd34a'), { parent: this.hook, pos: [0, 0.075, 0] });
    g.add(this.hook);
    this.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#f7f4ee' }));
    this.line.frustumCulled = false;
    g.add(this.line);
    this.rod = mesh(cyl(0.014, 0.028, 1, 10).translate(0, 0.5, 0), wood(), { parent: g });
  }

  setup() {
    this.time = this.by(35, 30, 26);
    this.caught = 0;
    this.dip = 0;
    this.prize = null;
    this.ducks.forEach((d, i) => {
      d.ring = i < 5 ? 0 : 1;
      d.angle = (i / this.ducks.length) * Math.PI * 2 * 2.2;
      d.value = i === 3 ? 5 : 1 + (i % 3);
      d.gone = 0;
      d.view.visible = true;
    });
  }

  left() { return [Math.ceil(this.time), 'secondes']; }

  step(dt, time, input) {
    if (!this.over) {
      const before = Math.ceil(this.time);
      this.time = Math.max(0, this.time - dt);
      if (Math.ceil(this.time) !== before) this.stands.refresh();
      if (this.time === 0 && !this.dip) this.end(`${this.caught} canards, ${this.score} points.`, this.score >= 1600 ? 'grand' : this.score >= 800 ? 'petit' : null);
    }
    const holding = this.dip > 0 ? this.prize : null;
    for (const d of this.ducks) {
      if (d === holding) continue;
      if (d.gone > 0) {
        d.gone -= dt;
        if (d.gone <= 0) {
          d.view.visible = true;
          d.angle += Math.PI;
        }
        continue;
      }
      const radius = d.ring ? 1.17 : 0.68;
      d.angle += dt * (d.ring ? 0.5 : -0.72) * this.by(0.65, 1, 1.55);
      d.view.position.set(Math.cos(d.angle) * radius, WATER + Math.sin(time * 3 + d.angle * 4) * 0.012, -2.9 + Math.sin(d.angle) * radius);
      d.view.rotation.set(Math.sin(time * 2.4 + d.angle * 3) * 0.07, d.ring ? -d.angle : Math.PI - d.angle, 0);
    }
    if (input.press && !this.over && !this.dip && this.time > 0) {
      this.dip = 0.001;
      this.prize = null;
      this.from = this.shot.clone();
    }
    let x = this.shot.x, z = this.shot.z, y = WATER + 0.55 + Math.sin(time * 4) * 0.012;
    if (this.dip) {
      const before = this.dip;
      this.dip += dt;
      x = this.from.x;
      z = this.from.z;
      const k = this.dip;
      y = WATER + (k < 0.28 ? THREE.MathUtils.lerp(0.55, 0.26, k / 0.28) : THREE.MathUtils.lerp(0.26, 0.85, Math.min(1, (k - 0.28) / 0.45)));
      if (before < 0.28 && k >= 0.28) this.bite(x, z);
      if (this.prize) {
        this.prize.view.position.set(x, y - 0.3, z);
        this.prize.view.rotation.z = Math.sin(k * 14) * 0.2;
      }
      if (k > 1.05) {
        if (this.prize) {
          this.prize.gone = 2.5;
          this.prize.view.visible = false;
          this.caught++;
          this.points(this.prize.value * 100, this.hook.position, this.prize.value === 5 ? 'Canard en or ! +500' : `+${this.prize.value * 100}`);
          sound.marimba(this.prize.value + 2, 0.16);
        }
        this.prize = null;
        this.dip = 0;
      }
    }
    this.hook.position.set(x, y, z);
    tmp.set(x * 0.55 + 0.3, 2.3, z * 0.55 - 0.3);
    this.line.geometry.setFromPoints([tmp, new THREE.Vector3(x, y + 0.11, z)]);
    this.rod.position.set(0.9, 0.9, -0.5);
    const dir = tmp.clone().sub(this.rod.position);
    this.rod.scale.y = dir.length();
    this.rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    for (const r of this.ripples) {
      if (r.k >= 1) continue;
      r.k += dt * 1.4;
      r.mesh.scale.setScalar(1 + r.k * 2.4);
      r.mesh.material.opacity = Math.max(0, 0.8 * (1 - r.k));
    }
  }

  bite(x, z) {
    const ripple = this.ripples.find((r) => r.k >= 1);
    if (ripple) {
      ripple.k = 0;
      ripple.mesh.position.x = x;
      ripple.mesh.position.z = z;
    }
    sound.hiss(0.2, { freq: 1100, q: 0.7, gain: 0.25, to: 400 });
    let best = this.by(0.2, 0.15, 0.11);
    for (const d of this.ducks) {
      if (d.gone > 0) continue;
      tmp.set(0, 0.29, 0.05).applyEuler(d.view.rotation).add(d.view.position);
      const dist = Math.hypot(tmp.x - x, tmp.z - z);
      if (dist < best) { best = dist; this.prize = d; }
    }
    if (!this.prize) sound.tone(180, 0.12, { gain: 0.08 });
  }
}

// ---------- La carabine à bouchons ----------
function targetFace(kind) {
  return canvasTexture(128, 128, (c) => {
    c.translate(64, 64);
    if (kind === 'mouche') {
      ['#e2475f', '#fff8f0', '#e2475f', '#fff8f0', '#ffd34a'].forEach((color, i) => {
        c.fillStyle = color;
        c.beginPath();
        c.arc(0, 0, 62 - i * 13, 0, Math.PI * 2);
        c.fill();
      });
    } else if (kind === 'etoile') {
      c.fillStyle = '#ffd34a';
      c.strokeStyle = '#b97a10';
      c.lineWidth = 5;
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 27 : 60;
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      c.fillStyle = '#ffd23f';
      c.beginPath();
      c.ellipse(-4, 18, 50, 32, 0, 0, Math.PI * 2);
      c.arc(22, -20, 27, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ff8a2e';
      c.beginPath();
      c.moveTo(44, -26);
      c.lineTo(63, -16);
      c.lineTo(43, -8);
      c.fill();
      c.fillStyle = '#1d2150';
      c.beginPath();
      c.arc(28, -26, 6, 0, Math.PI * 2);
      c.fill();
    }
  });
}

const RAILS = [
  { z: -3.0, y: 1.05, speed: 0.55, kind: 'canard', r: 0.19, value: 30, count: 4, color: '#3f7fd8' },
  { z: -3.55, y: 1.62, speed: -0.75, kind: 'mouche', r: 0.17, value: 50, count: 3, color: '#2f9a5a' },
  { z: -4.1, y: 2.2, speed: 1.15, kind: 'etoile', r: 0.14, value: 100, count: 3, color: '#8b4fc4' },
];

export class Carabine extends Game {
  constructor(stands) {
    super(stands);
    this.facing(-3.55, [-1.5, 1.5], [0.85, 2.45]);
    this.windy = true;
    this.steady = true;
    this.camera = { pos: new THREE.Vector3(0, 1.9, 1.6), target: new THREE.Vector3(0, 1.6, -3.5), fov: 48, width: 3.2 };
    this.sway = 0.035;
    this.action = 'Tirer';
    const g = this.group;
    this.targets = [];
    for (const rail of RAILS) {
      mesh(box(4.4, 0.16, 0.06), paint(rail.color, 0.55), { parent: g, pos: [0, rail.y - rail.r - 0.07, rail.z + 0.05] });
      for (const y of [0.075, -0.075]) mesh(box(4.4, 0.022, 0.02, 0.006), metal('#ffd34a'), { parent: g, pos: [0, rail.y - rail.r - 0.07 + y, rail.z + 0.08] });
      const map = targetFace(rail.kind);
      for (let i = 0; i < rail.count; i++) {
        const pivot = new THREE.Group();
        const face = new THREE.Mesh(new THREE.PlaneGeometry(rail.r * 2.1, rail.r * 2.1), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
        face.position.y = rail.r;
        if (rail.kind === 'canard' && rail.speed < 0) face.scale.x = -1;
        pivot.add(face);
        mesh(cyl(0.012, 0.012, 0.08, 8), metal(), { parent: pivot, pos: [0, -0.04, -0.01] });
        g.add(pivot);
        this.targets.push({ rail, pivot, face, x: (i / rail.count) * 3.8 - 1.9, down: 0 });
      }
    }
    // La carabine, devant, qui suit le viseur.
    this.gun = new THREE.Group();
    mesh(box(0.08, 0.1, 0.42), wood(), { parent: this.gun, pos: [0, -0.03, 0.15] });
    mesh(cyl(0.028, 0.032, 0.55, 14), metal('#5a6478'), { parent: this.gun, pos: [0, 0.035, -0.27], rot: [Math.PI / 2, 0, 0] });
    mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 18), metal('#ffd34a'), { parent: this.gun, pos: [0, 0.035, -0.54] });
    this.gun.position.set(0.28, 1.45, 0.45);
    g.add(this.gun);
    this.corkGeo = cyl(0.028, 0.038, 0.07, 12).rotateX(Math.PI / 2);
    this.corks = [];
  }

  setup() {
    for (const c of this.corks) this.group.remove(c.view);
    this.corks = [];
    this.sway = this.by(0.022, 0.035, 0.06);
    this.shots = this.by(18, 15, 13);
    this.hit = 0;
    this.wait = 0;
    this.recoil = 0;
    for (const t of this.targets) t.down = 0;
  }

  left() { return [this.shots, this.shots > 1 ? 'bouchons' : 'bouchon']; }

  step(dt, time, input) {
    this.wait -= dt;
    this.recoil = Math.max(0, this.recoil - dt * 5);
    for (const t of this.targets) {
      t.x += t.rail.speed * dt * this.by(0.7, 1, 1.45);
      if (t.x > 2.2) t.x -= 4.4;
      if (t.x < -2.2) t.x += 4.4;
      t.down = Math.max(0, t.down - dt);
      t.pivot.position.set(t.x, t.rail.y - t.rail.r, t.rail.z);
      const flat = t.down > 0 ? Math.min(1, (3 - t.down) * 7) * Math.min(1, t.down * 3) : 0;
      t.pivot.rotation.x = -flat * 1.5;
    }
    this.gun.lookAt(tmp.copy(this.gun.position).multiplyScalar(2).sub(this.shot));
    this.gun.position.z = 0.45 + this.recoil * 0.08;
    if (input.press && !this.over && this.shots > 0 && this.wait <= 0) {
      this.shots--;
      this.wait = 0.34;
      this.recoil = 1;
      const view = mesh(this.corkGeo, mat('#c89058', { rough: 0.9 }), { parent: this.group });
      // Le bouchon file droit depuis l'œil : on touche ce que le viseur recouvre.
      const eye = this.stands.eye;
      const dir = this.shot.clone().sub(eye).normalize();
      let victim = null, hitAt = this.shot.clone().addScaledVector(dir, 1.2), near = Infinity;
      for (const t of this.targets) {
        if (t.down > 0) continue;
        const k = (t.rail.z - eye.z) / dir.z;
        const p = eye.clone().addScaledVector(dir, k);
        p.x += this.wind * 0.6;
        if (k < near && Math.hypot(p.x - (t.x + t.rail.speed * 0.12 * this.by(0.7, 1, 1.45)), p.y - t.rail.y) < t.rail.r * this.by(1.1, 0.95, 0.9)) {
          near = k;
          victim = t;
          hitAt = p;
        }
      }
      if (!victim) hitAt.x += this.wind * 0.6;
      this.gust();
      const from = this.gun.position.clone().addScaledVector(dir, 0.55);
      view.lookAt(dir.clone().add(view.position));
      this.corks.push({ view, from, to: hitAt, k: 0, time: 0.12, victim, age: 0 });
      sound.tone(240, 0.09, { type: 'square', gain: 0.16, to: 80 });
      sound.hiss(0.05, { freq: 1500, q: 1, gain: 0.4 });
      this.stands.refresh();
      if (this.shots === 0) this.later(1.4, () => this.end(`${this.hit} cibles touchées, ${this.score} points.`, this.score >= 700 ? 'grand' : this.score >= 350 ? 'petit' : null));
    }
    for (const c of this.corks) {
      c.age += dt;
      if (c.k < 1) {
        if (fly(c, dt, 0.02) && c.victim && c.victim.down <= 0) {
          c.victim.down = 3;
          this.hit++;
          this.points(c.victim.rail.value, c.to, `+${c.victim.rail.value}`);
          sound.tone(c.victim.rail.value > 60 ? 1400 : 900, 0.22, { type: 'triangle', gain: 0.2 });
          sound.pop();
        }
      } else c.view.position.y -= (c.age - c.time) * dt * 5;
    }
    while (this.corks.length && this.corks[0].age > 1.2) this.group.remove(this.corks.shift().view);
  }
}

// ---------- Les fléchettes sur ballons ----------
export class Flechettes extends Game {
  constructor(stands) {
    super(stands);
    this.facing(-3.45, [-1.4, 1.4], [0.8, 2.6]);
    this.windy = true;
    this.steady = true;
    this.camera = { pos: new THREE.Vector3(0, 1.85, 1.3), target: new THREE.Vector3(0, 1.68, -3.5), fov: 48, width: 3.1 };
    this.sway = 0.075;
    const g = this.group;
    mesh(box(3.0, 2.1, 0.08), mat('#b98354', { rough: 0.95 }), { parent: g, pos: [0, 1.7, -3.66] });
    for (const x of [-1.55, 1.55]) mesh(box(0.1, 2.25, 0.14), wood(), { parent: g, pos: [x, 1.7, -3.62] });
    for (const y of [0.6, 2.8]) mesh(box(3.2, 0.1, 0.14), wood(), { parent: g, pos: [0, y, -3.62] });
    const shape = new THREE.SphereGeometry(0.15, 22, 18);
    shape.scale(1, 1.18, 0.85);
    const colors = ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffb52e', '#8b4fc4', '#ff7ab8'];
    this.balloons = [];
    for (let row = 0; row < 4; row++) {
      for (let k = 0; k < 6; k++) {
        const x = (k - 2.5) * 0.45, y = 0.96 + row * 0.49;
        const b = new THREE.Group();
        const skin = mesh(shape, mat(colors[(row * 5 + k * 3) % colors.length], { rough: 0.15, metal: 0.1 }), { parent: b });
        mesh(new THREE.ConeGeometry(0.03, 0.05, 8), skin.userData.pair, { parent: b, pos: [0, -0.195, 0], rot: [Math.PI, 0, 0] });
        b.position.set(x, y, -3.45);
        g.add(b);
        this.balloons.push({ view: b, skin, x, y, golden: false, popped: false, color: colors[(row * 5 + k * 3) % colors.length] });
      }
    }
    this.gold = glow('#ffd34a', 0.35, 0.6);
    const dart = (color) => {
      const d = new THREE.Group();
      mesh(cyl(0.012, 0.012, 0.16, 8).rotateX(Math.PI / 2), metal(), { parent: d });
      mesh(new THREE.ConeGeometry(0.012, 0.07, 8).rotateX(-Math.PI / 2), metal('#5a6478'), { parent: d, pos: [0, 0, -0.11] });
      for (const a of [0, Math.PI / 2]) mesh(box(0.085, 0.004, 0.07, 0.002), paint(color), { parent: d, pos: [0, 0, 0.1], rot: [0, 0, a] });
      return d;
    };
    this.makeDart = dart;
    this.held = dart('#e2475f');
    g.add(this.held);
    this.darts = [];
    this.bits = [];
    this.bitGeo = new THREE.PlaneGeometry(0.06, 0.05);
  }

  setup() {
    for (const d of this.darts) this.group.remove(d.view);
    for (const b of this.bits) this.group.remove(b.view);
    this.darts = [];
    this.bits = [];
    this.sway = this.by(0.045, 0.075, 0.1);
    this.shots = this.by(10, 8, 8);
    this.popped = 0;
    this.wait = 0;
    const golden = new Set();
    while (golden.size < 2) golden.add(Math.floor(rand() * this.balloons.length));
    this.balloons.forEach((b, i) => {
      b.golden = golden.has(i);
      b.popped = false;
      b.view.visible = true;
      const own = mat(b.color, { rough: 0.15, metal: 0.1 });
      const pair = b.golden ? this.gold : own;
      b.view.children.forEach((m) => {
        m.userData.pair = pair;
      });
    });
    this.stands.restyle(this.group);
  }

  left() { return [this.shots, this.shots > 1 ? 'fléchettes' : 'fléchette']; }

  step(dt, time, input) {
    this.wait -= dt;
    this.held.visible = !this.over && this.shots > 0 && this.wait <= 0;
    this.held.position.set(this.shot.x * 0.14 + 0.2, this.shot.y * 0.14 + 1.36, 0.1);
    this.held.lookAt(tmp.copy(this.held.position).multiplyScalar(2).sub(this.shot));
    this.balloons.forEach((b, i) => {
      // En difficile, les ballons vont et viennent par rangées.
      const row = Math.floor(i / 6);
      b.view.position.x = b.x + Math.sin(time * 1.7 + i) * 0.014 + Math.sin(time * 1.3 + row * 1.9) * this.by(0, 0.03, 0.16);
      b.view.position.y = b.y + Math.sin(time * 2.1 + i * 2) * this.by(0.016, 0.02, 0.04);
    });
    if (input.press && this.held.visible) {
      this.shots--;
      this.wait = 0.5;
      const view = this.makeDart(pick(['#e2475f', '#3f7fd8', '#2fbf6a', '#ffb52e']));
      this.group.add(view);
      this.stands.restyle(view);
      const to = this.shot.clone();
      to.z = -3.42;
      to.x += this.wind * 0.8;
      this.gust();
      view.position.copy(this.held.position);
      view.quaternion.copy(this.held.quaternion);
      this.darts.push({ view, from: this.held.position.clone(), to, k: 0, time: 0.3 });
      sound.hiss(0.14, { freq: 2400, q: 2, gain: 0.18, to: 3600 });
      this.stands.refresh();
      if (this.shots === 0) this.later(1.5, () => this.end(`${this.popped} ballons éclatés.`, this.popped >= 7 ? 'grand' : this.popped >= 5 ? 'petit' : null));
    }
    for (const d of this.darts) {
      if (d.k >= 1) continue;
      if (fly(d, dt, 0.08)) {
        const b = this.balloons.find((q) => !q.popped && ((d.to.x - q.view.position.x) / 0.15) ** 2 + ((d.to.y - q.view.position.y) / 0.18) ** 2 < 1);
        if (b) this.burst(b);
        else {
          d.view.position.z = -3.55;
          sound.hiss(0.05, { freq: 500, q: 4, gain: 0.35 });
        }
      }
    }
    for (const bit of this.bits) {
      bit.life -= dt;
      bit.v.y -= 6 * dt;
      bit.view.position.addScaledVector(bit.v, dt);
      bit.view.rotation.x += bit.spin * dt;
      bit.view.rotation.y += bit.spin * 0.7 * dt;
    }
    while (this.bits.length && this.bits[0].life <= 0) this.group.remove(this.bits.shift().view);
  }

  burst(b) {
    b.popped = true;
    b.view.visible = false;
    this.popped++;
    this.points(b.golden ? 500 : 100, b.view.position, b.golden ? 'Ballon doré ! +500' : '+100');
    const material = new THREE.MeshBasicMaterial({ color: b.golden ? '#ffd34a' : b.color, side: THREE.DoubleSide });
    for (let i = 0; i < 16; i++) {
      const view = new THREE.Mesh(this.bitGeo, material);
      view.position.copy(b.view.position);
      this.group.add(view);
      this.bits.push({ view, v: new THREE.Vector3(rr(-1.6, 1.6), rr(-0.6, 2.2), rr(-0.2, 1.4)), spin: rr(4, 16), life: rr(0.6, 1.1) });
    }
    sound.pop();
    if (b.golden) sound.star();
  }
}

export { bulbs };
