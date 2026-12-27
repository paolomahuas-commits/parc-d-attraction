// Ce que tous les jeux partagent : la manche, le viseur, la jauge, la physique.
import * as CANNON from 'cannon-es';
import { THREE, applyStyle, mesh } from '../core.js';
import { sound } from '../audio.js';
import { rand } from './kit.js';
import { motion } from './reglages.js';

export { CANNON };

const down = new THREE.Vector3(0, 1, 0);
const step = new THREE.Vector3();

// Un cran plus loin que « end », à l'opposé de « middle » : de quoi faire « très facile » et « expert ».
function beyond(end, middle) {
  if (Array.isArray(end)) return end.map((v, i) => Math.max(0, Math.min(1, beyond(v, middle[i]))));
  if (typeof end !== 'number' || !end) return end;
  let value = end + (end - middle) * 0.5;
  if (Math.sign(value) !== Math.sign(end)) value = end * 0.6;
  return Number.isInteger(end) && Number.isInteger(middle) ? Math.round(value) : value;
}

export class Game {
  // « stands » donne accès à la scène commune : confettis, messages, lots.
  constructor(stands) {
    this.stands = stands;
    this.group = new THREE.Group();
    this.aim = new THREE.Vector3();
    this.shot = new THREE.Vector3(); // viseur + tremblement : l'endroit réellement visé
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.bounds = { x: [-1, 1], y: [0, 2], z: [0, 0] };
    this.camera = { pos: new THREE.Vector3(0, 2, 2.6), target: new THREE.Vector3(0, 1.3, -2.6), fov: 50, width: 3 };
    this.sway = 0;
    this.reticle = true;
    this.gauge = null; // { value, zone: [a, b] } pour les jeux à la jauge
    this.action = 'Lancer';
    this.tasks = [];
  }

  // Vise le plan vertical placé à la profondeur « z ».
  facing(z, x, y) {
    this.plane.set(new THREE.Vector3(0, 0, 1), -z);
    this.bounds = { x, y, z: [z, z] };
    this.aim.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, z);
    this.flat = false;
  }

  // Vise un plan horizontal à la hauteur « y » : le haut du stick éloigne le viseur.
  lying(y, x, z) {
    this.plane.set(down, -y);
    this.bounds = { x, y: [y, y], z };
    this.aim.set((x[0] + x[1]) / 2, y, (z[0] + z[1]) / 2);
    this.flat = true;
  }

  clampAim() {
    const b = this.bounds, c = THREE.MathUtils.clamp;
    this.aim.set(c(this.aim.x, ...b.x), c(this.aim.y, ...b.y), c(this.aim.z, ...b.z));
  }

  // La taille des cibles et la distance choisies (1 : comme d'habitude).
  get size() { return this.stands.size; }
  get far() { return this.stands.distance; }

  // Le nombre d'essais (ou la durée) choisi ; « share » ramène le score à la partie normale,
  // pour que les records et les médailles restent justes.
  n(usual) {
    const count = this.stands.choice('essais') ?? usual;
    this.need = count / usual;
    this.share = count > usual ? usual / count : 1;
    return count;
  }

  // Un objectif qui suit le nombre d'essais.
  goal(value) { return Math.max(1, Math.round(value * (this.need ?? 1))); }

  // Le stick déplace le viseur ; sur une machine qu'on a tournée, « vers le fond » suit la vue.
  steer(x, y, dt) {
    const k = this.aimSpeed ?? 1;
    if (!this.flat) {
      this.aim.x += x * 1.5 * dt * k;
      this.aim.y += y * 1.15 * dt * k;
    } else {
      step.set(x * 1.5 * dt * k, 0, -y * 1.3 * dt * k);
      if (this.turn) step.applyAxisAngle(down, -this.group.rotation.y);
      this.aim.add(step);
    }
    this.clampAim();
  }

  // D'un point du jeu au point correspondant de la scène (le jeu peut glisser ou tourner).
  toWorld(point) {
    if (!this.slide && !this.turn) return point;
    this.group.updateMatrixWorld();
    return this.group.localToWorld(point);
  }

  // 0 : facile, 1 : moyen, 2 : difficile ; « très facile » joue comme facile, « expert » comme difficile.
  get level() { const grade = this.stands.level; return grade === 3 ? 0 : grade === 4 ? 2 : grade; }
  // Choisit la valeur qui correspond au niveau ; au-delà des trois, on prolonge l'écart.
  by(easy, medium, hard) {
    const grade = this.stands.level;
    if (grade < 3) return [easy, medium, hard][grade];
    return grade === 3 ? beyond(easy, medium) : beyond(hard, medium);
  }

  reset() {
    this.score = 0;
    this.over = false;
    this.clock = 0;
    this.tasks.length = 0;
    this.need = this.share = 1;
    this.move = motion(this.stands.moving, 0);
    this.pace = this.move.pace;
    if (this.slide) {
      this.group.userData.slide = true;
      this.group.position.set(0, 0, 0);
    }
    this.setup();
    this.gust();
  }

  // Le vent dévie les tirs des jeux qui y sont sensibles : en mètres sur la cible.
  gust() {
    const most = this.windy ? this.by(0, 0.17, 0.34) : 0;
    this.wind = most ? (0.45 + Math.random() * 0.55) * most * (Math.random() < 0.5 ? -1 : 1) : 0;
    this.stands.showWind(most ? this.wind / 0.34 : null);
  }

  // Une action différée, abandonnée si l'on rejoue entre-temps.
  later(seconds, fn) { this.tasks.push({ at: this.clock + seconds, fn }); }

  tick(dt, time, input) {
    this.clock += dt;
    // Retenir son souffle : le viseur cesse presque de trembler, tant qu'il reste de l'air.
    if (this.steady) {
      this.air = Math.max(0, Math.min(1, (this.air ?? 1) + dt * (input.breath && !this.winded ? -0.45 : 0.3)));
      if (this.air === 0) this.winded = true;
      else if (this.air > 0.5) this.winded = false;
    }
    const calm = this.steady && input.breath && !this.winded ? 0.12 : 1;
    this.move = motion(this.stands.moving, this.clock);
    this.pace = this.move.pace;
    if (this.slide) this.group.position.set(this.move.x, this.move.y, 0);
    for (let i = this.tasks.length - 1; i >= 0; i--) {
      if (this.clock >= this.tasks[i].at) this.tasks.splice(i, 1)[0].fn();
    }
    this.shot.copy(this.aim);
    if (this.slide) this.shot.sub(this.group.position);
    if (this.sway) {
      // Plus on est loin, plus la main tremble sur la cible.
      const sway = this.sway * calm * this.far;
      this.shot.x += Math.sin(time * 2.3) * sway + Math.sin(time * 5.1) * sway * 0.35;
      this.shot[this.flat ? 'z' : 'y'] += Math.cos(time * 3.1) * sway * 0.8;
    }
    this.step(dt, time, input);
    if (this.steady) this.gauge = this.over || (this.air ?? 1) > 0.995 ? null : { value: this.air, zone: [0.5, 1] };
  }

  // Fin de manche : « prize » vaut null, 'petit', 'grand' ou une peluche précise.
  end(message, prize = null) {
    if (this.over) return;
    this.over = true;
    this.stands.finish(this, message, prize);
  }

  points(amount, at, text = `+${amount}`) {
    this.score += amount;
    if (amount > 0) this.stands.tape.good(); // une réussite, à revoir
    if (at) this.stands.pop(text, this.toWorld(at.clone()), amount >= 300);
    this.stands.refresh();
  }

  say(text) { this.stands.say(text); }
  setup() {}
  step() {}
  left() { return ['', '']; }
}

// Une jauge qui monte et descend ; « period » est la durée d'un aller.
export const swing = (clock, period) => {
  const k = (clock / period) % 2;
  return k < 1 ? k : 2 - k;
};

// ---------- Physique ----------
export function physics({ sleep = true } = {}) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.allowSleep = sleep;
  world.solver.iterations = 24;
  world.defaultContactMaterial.friction = 0.35;
  world.defaultContactMaterial.restitution = 0.22;
  const links = [];
  const add = (body, object = null) => {
    body.sleepSpeedLimit = 0.12;
    body.sleepTimeLimit = 0.4;
    world.addBody(body);
    if (object) links.push({ body, object });
    return body;
  };
  return {
    world,
    add,
    // Un bloc immobile (table, mur, sol).
    fixed(w, h, d, x, y, z) {
      const body = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)) });
      body.position.set(x, y, z);
      return add(body);
    },
    remove(body) {
      world.removeBody(body);
      const i = links.findIndex((l) => l.body === body);
      if (i >= 0) links.splice(i, 1);
    },
    step(dt) {
      world.step(1 / 120, dt, 10);
      for (const { body, object } of links) {
        object.position.copy(body.position);
        object.quaternion.copy(body.quaternion);
      }
    },
  };
}

// La vitesse à donner pour aller de « from » à « to » en « t » secondes.
export const lob = (from, to, t) => new CANNON.Vec3((to.x - from.x) / t, (to.y - from.y) / t + 4.91 * t, (to.z - from.z) / t);

// Bruit d'un choc, d'autant plus fort qu'il est violent.
let lastKnock = 0;
export function knock(body, kind = 'bois') {
  body.addEventListener('collide', (e) => {
    const speed = Math.abs(e.contact.getImpactVelocityAlongNormal());
    const now = performance.now();
    if (speed < 0.8 || now - lastKnock < 45) return;
    lastKnock = now;
    const gain = Math.min(0.4, speed * 0.06);
    if (kind === 'boite') sound.tone(700 + rand() * 900, 0.14, { type: 'triangle', gain: gain * 0.5 });
    sound.hiss(0.05, { freq: kind === 'boite' ? 2600 : 900, q: 4, gain });
  });
}

// Met un groupe au style courant avant de l'afficher.
export const styled = (object) => {
  applyStyle(object);
  return object;
};

export { mesh };
