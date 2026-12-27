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
// Les bouteilles ne restent jamais sagement en place : il faut lancer un peu en avance.
const DECK = 0.78;
const COURSES = ['Selon le niveau', 'Plateau tournant', 'Deux plateaux', 'Chassé-croisé', 'Ascenseurs', 'Grand huit', 'Cache-cache', 'Tout mélangé'];
const MIXED = [1, 2, 3, 4, 5, 6];
const TAU = Math.PI * 2;
const CENTRE = -2.9; // le milieu de la table

// La place de la bouteille « i » au temps « t » d'un parcours : [x, z, hauteur], ou rien.
function place(course, i, t) {
  const slot = (i + 12) % 15, row = Math.floor(slot / 5), col = slot % 5;
  const gridX = (col - 2) * 0.42 + (row % 2 ? 0.21 : 0), gridZ = -2.42 - row * 0.46;
  switch (course) {
    case 1: // le plateau tourne d'un bloc
    case 2: { // deux plateaux qui tournent à contresens
      const inner = i < 5, r = inner ? 0.36 : 0.75;
      const a = (inner ? i / 5 : (i - 5) / 10) * TAU + t * (course === 2 && inner ? -1.5 : 1);
      return [Math.cos(a) * r, CENTRE + Math.sin(a) * r, 0];
    }
    case 3: { // trois tapis roulants, un sens sur deux
      const x = ((((col * 0.46 + (row % 2 ? 0.23 : 0) + (row % 2 ? -1 : 1) * t * 0.7) % 2.3) + 2.3) % 2.3) - 1.15;
      return [x, gridZ, 0];
    }
    case 4: { // elles montent, descendent et disparaissent sous la table
      const h = Math.sin(t * 2.1 + col * 1.25 + row * 2.1);
      return [gridX + Math.sin(t * 0.8 + row * 2) * 0.12 - 0.1, gridZ, h > 0 ? h * 0.34 : h * 0.4];
    }
    case 5: { // un huit avec des bosses
      if (i >= 9) return null;
      const a = (i / 9) * TAU + t * 0.7;
      return [Math.sin(a) * 1.0, CENTRE + Math.sin(a * 2) * 0.55, Math.max(0, Math.sin(a * 3)) * 0.24];
    }
    case 6: { // cache-cache
      const up = THREE.MathUtils.clamp(Math.sin(t * (1.5 + (i % 3) * 0.4) + i * 2.4) * 2.5 + 0.4, 0, 1);
      return [gridX - 0.1, gridZ, (up - 1) * 0.4];
    }
    default: return [gridX - 0.1, gridZ, 0];
  }
}

export class Anneaux extends Game {
  constructor(stands) {
    super(stands);
    this.lying(DECK + 0.46, [-1.15, 1.15], [-3.68, -2.12]);
    this.windy = true;
    this.courses = COURSES;
    this.clipSeconds = 2.5;
    this.camera = { pos: new THREE.Vector3(0, 2.75, 0.9), target: new THREE.Vector3(0, 0.95, -2.85), fov: 48, width: 2.6 };
    this.sway = 0.045;
    const g = this.group;
    mesh(box(2.5, 0.08, 1.95), paint('#2f9a5a', 0.95), { parent: g, pos: [0, DECK - 0.04, CENTRE] });
    mesh(box(2.55, DECK - 0.1, 1.9), wood(), { parent: g, pos: [0, (DECK - 0.1) / 2, CENTRE] });
    // Les plateaux tournants, rayés pour qu'on les voie tourner.
    this.plates = [[0.93, '#e8884a', 0.006], [0.55, '#8b4fc4', 0.012]].map(([r, color, h]) => {
      const plate = new THREE.Group();
      plate.position.set(0, DECK + h, CENTRE);
      mesh(cyl(r, r, 0.014, 48), paint(color, 0.8), { parent: plate });
      for (let i = 0; i < 8; i++) mesh(box(0.05, 0.004, r - 0.04, 0.001), paint('#fff4e4', 0.8), { parent: plate, pos: [Math.sin((i / 8) * TAU) * (r / 2), 0.009, Math.cos((i / 8) * TAU) * (r / 2)], rot: [0, (i / 8) * TAU, 0], cast: false });
      g.add(plate);
      return plate;
    });
    const profile = [[0, 0], [0.085, 0], [0.09, 0.2], [0.075, 0.27], [0.032, 0.34], [0.03, 0.43], [0.04, 0.44], [0.04, 0.46], [0, 0.46]];
    const glass = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 18);
    this.bottles = [];
    const colors = ['#2f7fd8', '#e2475f', '#8b4fc4', '#ff7a45', '#12a89a'];
    for (let i = 0; i < 15; i++) {
      const golden = i === 0;
      const b = new THREE.Group();
      mesh(glass, golden ? glow('#ffd34a', 0.35, 0.6) : mat(colors[(i * 2 + Math.floor(i / 5)) % colors.length], { rough: 0.12, metal: 0.3 }), { parent: b });
      mesh(cyl(0.091, 0.091, 0.09, 18, true), paint('#fff8f0', 0.8), { parent: b, pos: [0, 0.13, 0] });
      // La tige qui la pousse vers le haut.
      mesh(cyl(0.02, 0.02, 0.45, 8), metal('#5a6478'), { parent: b, pos: [0, -0.23, 0], cast: false });
      g.add(b);
      this.bottles.push({ view: b, golden, taken: false, from: new THREE.Vector3(), h: 0 });
    }
    this.ringGeo = new THREE.TorusGeometry(0.085, 0.015, 10, 30).rotateX(Math.PI / 2);
    this.held = mesh(this.ringGeo, paint('#ffd34a', 0.3), { parent: g, pos: [0.4, 1.3, -0.4] });
    this.rings = [];
  }

  setup() {
    this.clearRings();
    this.sway = this.by(0.006, 0.035, 0.07);
    this.throws = this.n(8);
    // La taille des anneaux et la marge d'erreur se voient d'un niveau à l'autre.
    this.ringSize = this.by(1.35, 1, 0.82) * this.size;
    this.reach = this.by(0.12, 0.075, 0.05) * this.size;
    this.tall = Math.min(this.size, 1.35);
    this.neck = 0.46 * this.tall + 0.01; // la hauteur du goulot au-dessus de son socle
    this.flight = this.by(0.5, 0.65, 0.75);
    this.held.scale.setScalar(this.ringSize);
    for (const b of this.bottles) b.view.scale.setScalar(this.tall);
    this.chosen = this.stands.choice('parcours') ?? 0;
    this.mixed = this.chosen === 7 || (this.chosen === 0 && this.level === 2);
    this.phase = 0;
    this.blend = 0;
    this.course = 0;
    this.follow(this.mixed ? 1 : this.chosen || this.by(1, 2, 1));
    this.blend = 0;
    this.arrange(0);
    this.hits = 0;
    this.golden = false;
    this.wait = 0;
    this.thrown = 0;
  }

  clearRings() {
    for (const r of this.rings) this.group.remove(r.view);
    this.rings = [];
    for (const b of this.bottles) b.taken = false;
  }

  // Passe à un parcours : les bouteilles glissent jusqu'à leur nouvelle place.
  follow(course) {
    for (const b of this.bottles) b.from.copy(b.view.position);
    this.course = course;
    this.blend = 1;
    this.plates[0].visible = course === 1 || course === 2;
    this.plates[1].visible = course === 2;
  }

  arrange(dt) {
    this.phase += dt * this.by(0.6, 0.85, 0.9) * this.pace;
    this.blend = Math.max(0, this.blend - dt / 0.7);
    const k = 1 - this.blend * this.blend;
    this.plates[0].rotation.y = -this.phase;
    this.plates[1].rotation.y = this.phase * 1.5;
    this.bottles.forEach((b, i) => {
      const at = place(this.course, i, this.phase);
      b.view.visible = Boolean(at);
      if (!at) return;
      const [x, z, h] = at;
      b.h = h;
      b.view.position.set(x, DECK + h, z);
      if (this.blend) b.view.position.lerpVectors(b.from, b.view.position, k);
    });
  }

  left() { return [this.throws, this.throws > 1 ? 'anneaux' : 'anneau']; }

  step(dt, time, input) {
    this.wait -= dt;
    this.arrange(dt);
    this.held.visible = !this.over && this.throws > 0 && this.wait <= 0;
    this.held.rotation.y = time * 2;
    if (input.press && this.held.visible) {
      this.throws--;
      this.thrown++;
      this.wait = this.flight + 0.2; // un anneau à la fois
      const view = mesh(this.ringGeo, paint(pick(['#e2475f', '#3f7fd8', '#ffd34a', '#ff7ab8']), 0.3), { parent: this.group });
      view.scale.setScalar(this.ringSize);
      const to = this.shot.clone();
      to.y = DECK + this.neck;
      to.x += this.wind * 0.55; // l'anneau est léger : le vent le pousse
      this.gust();
      this.rings.push({ view, from: this.held.position.clone(), to, k: 0, time: this.flight, target: null, stage: 0, spin: rr(5, 9) });
      sound.hiss(0.18, { freq: 900, q: 2, gain: 0.2, to: 1700 });
      this.stands.refresh();
      if (this.throws === 0) this.later(2.2, () => this.result());
      else if (this.mixed && this.thrown % 3 === 0) {
        this.later(this.flight + 0.7, () => {
          const next = MIXED.filter((c) => c !== this.course);
          this.follow(next[Math.floor(rand() * next.length)]);
          this.say(`Nouveau parcours : ${COURSES[this.course]}`);
        });
      }
    }
    for (const r of this.rings) {
      if (r.stage === 0) {
        r.view.rotation.z = Math.sin(r.k * 9) * 0.25 * (1 - r.k);
        r.view.rotation.y += r.spin * dt;
        if (fly(r, dt, 0.55)) this.land(r);
      } else if (r.target) {
        // Il reste autour du goulot et suit la bouteille.
        r.fall += dt;
        const p = r.target.view.position;
        r.view.position.set(p.x, p.y + this.neck - Math.min(0.17 * this.tall, r.fall * r.fall * 2.2), p.z);
        r.view.visible = r.target.view.visible;
        r.view.rotation.z = Math.sin(r.fall * 22) * 0.3 * Math.max(0, 1 - r.fall * 1.6);
      } else if (r.stage === 1) {
        r.fall += dt;
        const k = Math.min(1, r.fall / 0.55);
        r.view.position.addScaledVector(r.drift, dt);
        r.view.position.y = THREE.MathUtils.lerp(DECK + this.neck, r.rest, k * k) + Math.sin(k * Math.PI) * 0.14;
        r.view.rotation.x = Math.sin(k * 9) * (1 - k);
        if (k >= 1) r.stage = 2;
      }
    }
  }

  // L'anneau retombe : la bouteille qui passe dessous à ce moment-là est prise, une seule fois.
  land(r) {
    r.stage = 1;
    r.fall = 0;
    let best = this.reach;
    for (const b of this.bottles) {
      if (b.taken || !b.view.visible || b.h < -0.12) continue;
      const d = Math.hypot(r.to.x - b.view.position.x, r.to.z - b.view.position.z);
      if (d < best) { best = d; r.target = b; }
    }
    const b = r.target;
    if (b) {
      b.taken = true;
      this.hits++;
      this.golden ||= b.golden;
      this.points(b.golden ? 500 : 100, r.view.position, b.golden ? 'La dorée ! +500' : '+100');
      sound.star();
      // Toutes prises : on libère les goulots pour les anneaux qui restent.
      if (this.bottles.every((q) => q.taken || !q.view.visible) && this.throws > 0) this.later(1.2, () => this.clearRings());
    } else {
      sound.tone(1900 + rand() * 500, 0.18, { type: 'triangle', gain: 0.12 });
      // Il rebondit puis retombe sur la table.
      r.drift = new THREE.Vector3(rr(-0.22, 0.22), 0, rr(-0.16, 0.22));
      r.rest = DECK + 0.03;
    }
  }

  result() {
    const prize = this.golden || this.hits >= this.goal(3) ? 'grand' : this.hits >= 1 ? 'petit' : null;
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
    this.timed = true;
    this.clipSeconds = 1.8;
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
    this.time = this.n(this.by(35, 30, 26));
    this.sway = this.by(0, 0.008, 0.035);
    for (const d of this.ducks) d.view.scale.setScalar(this.size);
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
      if (this.time === 0 && !this.dip) this.end(`${this.caught} canards, ${this.score} points.`, this.score >= this.goal(1600) ? 'grand' : this.score >= this.goal(800) ? 'petit' : null);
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
      d.angle += dt * (d.ring ? 0.5 : -0.72) * this.by(0.45, 1, 2.1) * this.pace;
      d.view.position.set(Math.cos(d.angle) * radius, WATER + Math.sin(time * 3 + d.angle * 4) * 0.012 + Math.abs(this.move.y) * 0.5, -2.9 + Math.sin(d.angle) * radius);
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
    let best = this.by(0.27, 0.15, 0.068) * this.size;
    for (const d of this.ducks) {
      if (d.gone > 0) continue;
      tmp.set(0, 0.29, 0.05).multiplyScalar(this.size).applyEuler(d.view.rotation).add(d.view.position);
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
    this.clipSeconds = 1.8;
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
    this.sway = this.by(0.006, 0.035, 0.1);
    this.shots = this.n(this.by(18, 15, 13));
    this.targetSize = this.by(1.35, 1, 0.72) * this.size;
    this.hit = 0;
    this.wait = 0;
    this.recoil = 0;
    for (const t of this.targets) {
      t.down = 0;
      t.pivot.scale.setScalar(this.targetSize);
    }
  }

  left() { return [this.shots, this.shots > 1 ? 'bouchons' : 'bouchon']; }

  step(dt, time, input) {
    this.wait -= dt;
    this.recoil = Math.max(0, this.recoil - dt * 5);
    for (const t of this.targets) {
      t.x += t.rail.speed * dt * this.by(0.5, 1, 2) * this.pace;
      if (t.x > 2.2) t.x -= 4.4;
      if (t.x < -2.2) t.x += 4.4;
      t.down = Math.max(0, t.down - dt);
      t.pivot.position.set(t.x, t.rail.y - t.rail.r * this.targetSize + this.move.y, t.rail.z);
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
        if (k < near && Math.hypot(p.x - (t.x + t.rail.speed * 0.12 * this.by(0.5, 1, 2) * this.pace), p.y - t.rail.y - this.move.y) < t.rail.r * this.by(1.1, 0.95, 0.9) * this.targetSize) {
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
      if (this.shots === 0) this.later(1.4, () => this.end(`${this.hit} cibles touchées, ${this.score} points.`, this.score >= this.goal(700) ? 'grand' : this.score >= this.goal(350) ? 'petit' : null));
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
    this.slide = true;
    this.clipSeconds = 1.8;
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
    this.sway = this.by(0.015, 0.075, 0.16);
    this.shots = this.n(this.by(10, 8, 8));
    this.skin = Math.min(this.by(1.25, 1, 0.7) * this.size, 1.45);
    for (const b of this.balloons) b.view.scale.setScalar(this.skin);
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
    const shift = this.group.position;
    this.held.position.set((this.shot.x + shift.x) * 0.14 + 0.2 - shift.x, (this.shot.y + shift.y) * 0.14 + 1.36 - shift.y, 0.1);
    this.held.lookAt(tmp.copy(this.held.position).multiplyScalar(2).sub(this.shot));
    this.balloons.forEach((b, i) => {
      // En difficile, les ballons vont et viennent par rangées.
      const row = Math.floor(i / 6);
      b.view.position.x = b.x + Math.sin(time * 1.7 + i) * 0.014 + Math.sin(time * 1.3 + row * 1.9) * this.by(0, 0.03, 0.22) * Math.min(1, this.pace);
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
      if (this.shots === 0) this.later(1.5, () => this.end(`${this.popped} ballons éclatés.`, this.popped >= this.goal(7) ? 'grand' : this.popped >= this.goal(5) ? 'petit' : null));
    }
    for (const d of this.darts) {
      if (d.k >= 1) continue;
      if (fly(d, dt, 0.08)) {
        const b = this.balloons.find((q) => !q.popped && ((d.to.x - q.view.position.x) / (0.15 * this.skin)) ** 2 + ((d.to.y - q.view.position.y) / (0.18 * this.skin)) ** 2 < 1);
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
