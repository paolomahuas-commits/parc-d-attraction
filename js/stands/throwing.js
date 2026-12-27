// Les jeux où l'on lance : chamboule-tout, bowling, basket.
import { THREE, mat, mesh, canvasTexture, mergeGeometries } from '../core.js';
import { sound } from '../audio.js';
import { Game, CANNON, physics, lob, knock, swing } from './base.js';
import { box, ball, cyl, wood, paint, metal, glow, velvet, rr, pick } from './kit.js';

const UP = new CANNON.Vec3(0, 1, 0);
const tipped = new CANNON.Vec3();
const upright = (body) => body.quaternion.vmult(UP, tipped).y > 0.75;

// ---------- Chamboule-tout ----------
const TABLE = 0.92;

function canMesh(color) {
  const g = new THREE.Group();
  const label = canvasTexture(256, 96, (c, W, H) => {
    c.fillStyle = color;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff8f0';
    c.fillRect(0, 14, W, 7);
    c.fillRect(0, H - 21, W, 7);
    for (const x of [64, 192]) {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 9 : 21;
        c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, H / 2 + Math.sin(a) * r);
      }
      c.fill();
    }
  });
  mesh(cyl(0.125, 0.125, 0.3, 22, true), mat('#ffffff', { map: label, rough: 0.35, metal: 0.45 }), { parent: g });
  for (const y of [-0.152, 0.152]) {
    mesh(cyl(0.128, 0.128, 0.016, 22), metal(), { parent: g, pos: [0, y, 0] });
    mesh(new THREE.TorusGeometry(0.112, 0.009, 6, 24), metal('#aab3be'), { parent: g, pos: [0, y * 1.05, 0], rot: [Math.PI / 2, 0, 0] });
  }
  return g;
}

export class Chamboule extends Game {
  constructor(stands) {
    super(stands);
    this.facing(-2.7, [-1.1, 1.1], [0.98, 2.25]);
    this.charge = true;
    this.slide = true; // la table peut glisser
    this.clipSeconds = 4;
    this.action = 'Tenir puis lâcher';
    this.camera = { pos: new THREE.Vector3(0, 2.05, 2.1), target: new THREE.Vector3(0, 1.3, -2.8), fov: 48, width: 2.8 };
    this.sway = 0.055;
    const g = this.group;
    mesh(box(2.1, 0.09, 0.62), wood(), { parent: g, pos: [0, TABLE - 0.045, -2.85] });
    mesh(new THREE.PlaneGeometry(2.1, 0.46), velvet('#2f5fb8'), { parent: g, pos: [0, TABLE - 0.31, -2.535] });
    for (const x of [-0.95, 0.95]) mesh(box(0.1, TABLE - 0.09, 0.1), wood(), { parent: g, pos: [x, (TABLE - 0.09) / 2, -2.95] });
    // La balle en main, prête à partir.
    this.held = mesh(ball(0.105), paint('#e2475f', 0.55), { parent: g, pos: [0.55, 1.3, -0.15] });
    this.cans = Array.from({ length: 10 }, (_, i) => {
      const can = canMesh(['#e2475f', '#3f7fd8', '#2f9a5a', '#ffb52e'][i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3]);
      g.add(can);
      return can;
    });
    this.balls = [];
  }

  setup() {
    // En facile, une grosse balle et des boîtes légères ; en difficile, petite balle et boîtes lourdes.
    this.sway = this.by(0.01, 0.055, 0.12);
    this.radius = this.by(0.14, 0.105, 0.085);
    this.held.scale.setScalar(this.radius / 0.105);
    this.bounds.y = [0.98, TABLE + 1.33 * this.size + 0.1];
    this.charging = 0;
    this.gauge = null;
    this.throws = this.total = this.n(3);
    this.cleared = 0;
    this.wait = 0;
    this.held.visible = true;
    this.stack();
  }

  // Une pile neuve sur la table.
  stack() {
    const c = this.size;
    this.phys = physics();
    this.phys.fixed(2.1, 0.09, 0.62, 0, TABLE - 0.045, -2.85);
    this.phys.fixed(12, 0.2, 12, 0, -0.1, -3);
    this.phys.fixed(7, 4, 0.2, 0, 2, -4.75);
    for (const b of this.balls) this.group.remove(b);
    this.balls = [];
    this.bodies = [];
    let i = 0;
    [4, 3, 2, 1].forEach((n, row) => {
      for (let k = 0; k < n; k++, i++) {
        const body = new CANNON.Body({ mass: this.by(0.16, 0.28, 0.48), shape: new CANNON.Cylinder(0.126 * c, 0.126 * c, 0.316 * c, 14) });
        body.position.set((k - (n - 1) / 2) * 0.268 * c, TABLE + (0.159 + row * 0.317) * c, -2.85);
        this.phys.add(body, this.cans[i]);
        knock(body, 'boite');
        body.sleep();
        this.cans[i].scale.setScalar(c);
        this.cans[i].position.copy(body.position);
        this.cans[i].quaternion.set(0, 0, 0, 1);
        this.bodies.push(body);
      }
    });
    this.down = 0;
  }

  left() { return [this.throws, this.throws > 1 ? 'balles' : 'balle']; }

  step(dt, time, input) {
    this.wait -= dt;
    const zone = this.by([0.45, 0.95], [0.66, 0.86], [0.745, 0.825]);
    // La balle reste dans la main même quand la table glisse.
    this.held.position.set(0.55 - this.group.position.x, 1.3 - this.group.position.y, -0.15);
    const ready = !this.over && this.throws > 0 && this.wait <= 0;
    if (input.press && ready && !this.charging) this.charging = 0.001;
    let power = null;
    if (this.charging) {
      this.charging += dt;
      const value = swing(this.charging, this.by(1.05, 0.85, 0.62));
      this.gauge = { value, zone };
      if (!input.held) {
        // Relâché trop vite : on n'a pas encore armé le bras.
        if (this.charging > 0.14) power = value;
        else this.say('Maintenez le bouton, puis relâchez dans la zone dorée.');
        this.charging = 0;
        this.gauge = null;
      }
    }
    if (power !== null && ready) {
      this.throws--;
      this.wait = 0.75;
      const from = this.held.position;
      // Trop mou, la balle retombe ; trop fort, elle passe au-dessus.
      const force = power < zone[0] ? 0.6 + (power / zone[0]) * 0.36 : power > zone[1] ? 1 + (power - zone[1]) * 0.9 : 1;
      const body = new CANNON.Body({ mass: power >= zone[0] && power <= zone[1] ? 1.8 : 1.2, shape: new CANNON.Sphere(this.radius) });
      body.position.copy(from);
      const v = lob(from, this.shot, 0.42);
      body.velocity.set(v.x, v.y * (0.4 + 0.6 * force), v.z * force);
      const view = mesh(ball(this.radius), this.held.userData.pair, { parent: this.group });
      view.position.copy(from);
      this.balls.push(view);
      this.phys.add(body, view);
      sound.hiss(0.2, { freq: 700, q: 1.5, gain: 0.25, to: 1600 });
      this.stands.refresh();
      if (this.throws === 0) this.later(3.2, () => this.result());
    }
    this.held.visible = this.throws > 0 && this.wait <= 0.2 && !this.over;
    this.phys.step(dt);
    // Une boîte compte dès qu'elle quitte la table ou se couche.
    const down = this.bodies.filter((b) => b.position.y < TABLE - 0.1 || !upright(b)).length;
    if (down > this.down) {
      const gained = down - this.down;
      this.down = down;
      this.points(gained * 100, this.shot, gained > 1 ? `${gained} boîtes !` : '+100');
      if (down === 10) {
        // Avec beaucoup de balles, on remonte une pile.
        if (this.total > 3 && this.throws > 0) {
          this.cleared++;
          this.later(1.4, () => this.stack());
        } else this.later(0.9, () => this.result());
      }
    }
  }

  result() {
    if (this.over) return;
    if (this.total > 3) {
      const piles = this.cleared + (this.down === 10 ? 1 : 0), rest = this.down === 10 ? 0 : this.down, all = piles * 10 + rest;
      const told = piles ? `${piles} ${piles > 1 ? 'piles renversées' : 'pile renversée'} et ${rest} boîtes.` : `${rest} boîtes sur 10.`;
      return this.end(told, all >= this.goal(10) ? 'grand' : all >= this.goal(7) ? 'petit' : null);
    }
    if (this.down === 10) {
      if (this.throws) this.points(this.throws * 500);
      this.end('Chamboule-tout réussi : toutes les boîtes sont tombées !', 'grand');
    } else this.end(`${this.down} boîtes sur 10.`, this.down >= 7 ? 'petit' : null);
  }
}

// ---------- Bowling ----------
const LANE = 1.5;
const PINS_Z = -7.6;

function pinGeometry() {
  const profile = [[0, 0], [0.045, 0], [0.066, 0.05], [0.074, 0.11], [0.062, 0.19], [0.032, 0.265], [0.03, 0.3], [0.042, 0.345], [0.036, 0.378], [0, 0.39]];
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y - 0.19)), 18);
}

export class Bowling extends Game {
  constructor(stands) {
    super(stands);
    this.facing(-6.5, [-0.72, 0.72], [0.16, 0.16]);
    this.clipSeconds = 5.5;
    this.camera = { pos: new THREE.Vector3(0, 1.75, 2.1), target: new THREE.Vector3(0, 0.1, -5), fov: 46, width: 2.3 };
    this.action = 'Lancer la boule';
    const g = this.group;
    const boards = canvasTexture(256, 1024, (c, W, H) => {
      c.fillStyle = '#e8b878';
      c.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 16) {
        c.fillStyle = `hsl(31, 52%, ${58 + rr(-7, 9)}%)`;
        c.fillRect(x, 0, 15, H);
      }
      c.fillStyle = '#8a4a26';
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        const x = W / 2 + i * 30, y = H * 0.66 + Math.abs(i) * 26;
        c.moveTo(x, y - 30);
        c.lineTo(x + 9, y);
        c.lineTo(x - 9, y);
        c.fill();
      }
    });
    mesh(box(LANE, 0.1, 10.2, 0.01), mat('#ffffff', { map: boards, rough: 0.18 }), { parent: g, pos: [0, -0.05, -3.9] });
    for (const s of [-1, 1]) {
      mesh(box(0.28, 0.04, 10.2, 0.01), paint('#2b2f45', 0.3), { parent: g, pos: [s * (LANE / 2 + 0.14), -0.13, -3.9] });
      mesh(box(0.12, 0.24, 10.2), paint('#e2475f'), { parent: g, pos: [s * (LANE / 2 + 0.34), 0.02, -3.9] });
      for (let z = -8; z < 0; z += 1.1) mesh(ball(0.035, 8, 6), glow('#8fe0ff', 0.8, 1.4), { parent: g, pos: [s * (LANE / 2 + 0.34), 0.17, z], cast: false });
    }
    mesh(box(LANE + 0.9, 0.55, 0.2), paint('#3b2a6f'), { parent: g, pos: [0, 0.62, -9.1] });
    for (let i = 0; i < 11; i++) mesh(ball(0.05, 10, 8), glow('#ffd34a', 0.9, 1.4), { parent: g, pos: [-0.9 + i * 0.18, 0.62, -8.98], cast: false });
    const profile = pinGeometry();
    this.pins = Array.from({ length: 10 }, () => {
      const pin = new THREE.Group();
      mesh(profile, paint('#fbf7f0', 0.2), { parent: pin });
      mesh(cyl(0.037, 0.037, 0.035, 16, true), paint('#e2475f', 0.3), { parent: pin, pos: [0, 0.082, 0] });
      g.add(pin);
      return pin;
    });
    this.ball = new THREE.Group();
    mesh(ball(0.145, 28, 20), mat('#6c3fd1', { rough: 0.12, metal: 0.25 }), { parent: this.ball });
    for (const [x, y] of [[-0.035, 0.03], [0.035, 0.03], [0, -0.04]]) mesh(ball(0.022, 8, 6), paint('#1a1030'), { parent: this.ball, pos: [x, y, 0.137] });
    g.add(this.ball);
    this.arrow = mesh(new THREE.ConeGeometry(0.06, 0.5, 3).rotateX(-Math.PI / 2), glow('#ffd34a', 0.8, 0.8), { parent: g, cast: false, scale: [1, 0.2, 1] });
  }

  setup() {
    this.phys = physics();
    this.phys.fixed(LANE, 0.1, 10.2, 0, -0.05, -3.9);
    for (const s of [-1, 1]) {
      this.phys.fixed(0.28, 0.04, 10.2, s * (LANE / 2 + 0.14), -0.13, -3.9);
      this.phys.fixed(0.12, 0.6, 10.2, s * (LANE / 2 + 0.34), 0.1, -3.9);
    }
    this.phys.fixed(3, 1.4, 0.2, 0, 0.4, -9.3);
    this.phys.fixed(3, 0.1, 1.2, 0, -0.45, -9.0);
    this.ballBody = null;
    this.bodies = [];
    this.frames = this.n(3);
    this.frame = 0;
    this.throwNo = 0;
    this.rack();
    this.ready();
  }

  // Dix quilles neuves en triangle.
  rack() {
    for (const b of this.bodies) this.phys.remove(b.body);
    this.bodies = [];
    let i = 0;
    const c = (this.pinSize = Math.min(this.size, 1.35));
    for (let row = 0; row < 4; row++) {
      for (let k = 0; k <= row; k++, i++) {
        const body = new CANNON.Body({ mass: this.by(0.24, 0.32, 0.48), shape: new CANNON.Cylinder(0.04 * c, 0.052 * c, 0.39 * c, 10) });
        body.position.set((k - row / 2) * 0.29 * c, 0.196 * c, PINS_Z - row * 0.255 * c);
        const view = this.pins[i];
        view.scale.setScalar(c);
        view.visible = true;
        view.position.copy(body.position);
        view.quaternion.set(0, 0, 0, 1);
        this.phys.add(body, view);
        knock(body);
        body.sleep();
        this.bodies.push({ body, view, start: body.position.clone(), gone: false });
      }
    }
  }

  ready() {
    if (this.ballBody) this.phys.remove(this.ballBody);
    this.ballBody = null;
    this.clearing = false; // tant que la boule n'est pas revenue, on ne relance pas
    this.ball.visible = true;
    this.ball.quaternion.set(0, 0, 0, 1);
    this.rolling = 0;
  }

  left() { return [this.frames - this.frame, this.frames - this.frame > 1 ? 'manches' : 'manche']; }

  step(dt, time, input) {
    const aimX = this.aim.x;
    if (!this.ballBody) {
      // En mouvement, la boule va et vient sur son tapis : il faut lancer au bon moment.
      const from = aimX * 0.3 + this.move.x * 0.9;
      this.ball.position.set(from, 0.146, 0.15);
      this.gauge = this.over ? null : { value: swing(this.clock, this.by(1.4, 0.85, 0.45)), zone: this.by([0.35, 0.95], [0.55, 0.85], [0.68, 0.76]) };
      this.arrow.visible = !this.over && this.level < 2; // en difficile, plus de flèche pour viser
      this.arrow.position.set(from + (aimX - from) * 0.14, 0.02, -0.75);
      this.arrow.rotation.y = Math.atan2(-(aimX - from), 6.65);
      if (input.press && !this.over && !this.clearing) {
        const power = this.gauge.value;
        const speed = 4.5 + power * 6;
        const body = new CANNON.Body({ mass: 4.2, shape: new CANNON.Sphere(0.145) });
        body.position.copy(this.ball.position);
        const dir = new CANNON.Vec3(aimX - this.ball.position.x, 0, -6.65);
        dir.normalize();
        // Trop fort, la boule dévie un peu : la zone dorée est la plus précise.
        const [low, high] = this.by([0.35, 0.95], [0.55, 0.85], [0.68, 0.76]);
        const drift = (power > high ? rr(-0.06, 0.06) : power < low ? rr(-0.035, 0.035) : 0) * this.by(0.25, 1, 2.6) * this.far;
        body.velocity.set((dir.x + drift) * speed, 0, dir.z * speed);
        body.angularVelocity.set(-speed / 0.145, 0, 0);
        this.ballBody = this.phys.add(body, this.ball);
        this.throwNo++;
        this.rolling = 0.001;
        this.arrow.visible = false;
        this.gauge = null;
        sound.hiss(1.4, { freq: 140, q: 0.8, gain: 0.5, to: 260 });
      }
    } else {
      this.gauge = null;
      this.rolling += dt;
      // L'effet : le stick courbe la trajectoire tant que la boule roule sur la piste.
      const v = this.ballBody.velocity;
      if (input.x && !this.clearing && this.ballBody.position.z > -6.6 && v.z < -1) v.x += input.x * this.by(1.5, 1.2, 0.95) * dt;
    }
    this.phys.step(dt);
    if (this.ballBody && !this.clearing) {
      const p = this.ballBody.position;
      const done = p.z < -8.7 || p.y < -0.3 || (this.rolling > 1.5 && this.ballBody.velocity.length() < 0.25) || this.rolling > 6;
      if (done) {
        this.clearing = true;
        this.ball.visible = false;
        this.later(1.8, () => this.count());
      }
    }
  }

  count() {
    let fell = 0;
    for (const pin of this.bodies) {
      if (pin.gone) continue;
      if (!upright(pin.body) || pin.body.position.distanceTo(pin.start) > 0.16 * this.pinSize || pin.body.position.y < 0.1 * this.pinSize) {
        pin.gone = true;
        pin.view.visible = false;
        this.phys.remove(pin.body);
        fell++;
      }
    }
    const standing = this.bodies.filter((p) => !p.gone).length;
    const strike = standing === 0 && this.throwNo === 1, spare = standing === 0 && this.throwNo === 2;
    const at = new THREE.Vector3(0, 0.7, PINS_Z);
    if (strike) {
      this.points(fell + 10, at, 'STRIKE !');
      this.stands.celebrate(at);
    } else if (spare) {
      this.points(fell + 5, at, 'Spare !');
    } else this.points(fell, at, fell ? `+${fell}` : 'Raté');
    if (standing === 0 || this.throwNo === 2) {
      this.frame++;
      this.throwNo = 0;
      if (this.frame === this.frames) {
        this.ready();
        this.ball.visible = false;
        this.end(`Partie terminée : ${this.score} points.`, this.score >= this.goal(30) ? 'grand' : this.score >= this.goal(18) ? 'petit' : null);
        return;
      }
      this.later(0.5, () => this.rack());
    }
    this.later(0.55, () => this.ready());
    this.stands.refresh();
  }
}

// ---------- Basket ----------
const HOOP = new THREE.Vector3(0, 2.3, -3.6);
const RIM = 0.27;

export class Basket extends Game {
  constructor(stands) {
    super(stands);
    this.facing(HOOP.z, [-1.1, 1.1], [HOOP.y, HOOP.y]);
    this.camera = { pos: new THREE.Vector3(0, 2.05, 1.9), target: new THREE.Vector3(0, 1.8, -3.4), fov: 52, width: 2.8 };
    this.action = 'Tirer';
    this.clipSeconds = 3;
    const g = this.group;
    this.hoop = new THREE.Group();
    g.add(this.hoop);
    const face = canvasTexture(256, 168, (c, W, H) => {
      c.fillStyle = '#f7f4ee';
      c.fillRect(0, 0, W, H);
      c.strokeStyle = '#e2475f';
      c.lineWidth = 9;
      c.strokeRect(6, 6, W - 12, H - 12);
      c.strokeRect(W / 2 - 34, H - 78, 68, 52);
    });
    mesh(box(1.3, 0.85, 0.07, 0.02), mat('#ffffff', { map: face, rough: 0.3 }), { parent: this.hoop, pos: [0, 0.3, -0.36] });
    this.ring = mesh(new THREE.TorusGeometry(RIM, 0.022, 10, 40), metal('#ff7a2e'), { parent: this.hoop, rot: [Math.PI / 2, 0, 0] });
    mesh(box(0.12, 0.04, 0.1), metal('#ff7a2e'), { parent: this.hoop, pos: [0, 0, -0.3] });
    const net = [];
    for (let i = 0; i < 14; i++) {
      for (const side of [-1, 1]) {
        const a = (i / 14) * Math.PI * 2, b = a + side * 0.62;
        net.push(new THREE.Vector3(Math.cos(a) * RIM, 0, Math.sin(a) * RIM), new THREE.Vector3(Math.cos(b) * 0.15, -0.36, Math.sin(b) * 0.15));
      }
    }
    this.net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(net), new THREE.LineBasicMaterial({ color: '#f7f4ee' }));
    this.hoop.add(this.net);
    for (const s of [-1, 1]) mesh(cyl(0.05, 0.05, 3.6), metal(), { parent: g, pos: [s * 1.5, 1.8, -4.1] });
    mesh(box(3.1, 0.08, 0.08), metal(), { parent: g, pos: [0, 2.9, -4.1] });
    // Le râtelier où roulent les ballons.
    for (const x of [-0.75, 0.75]) mesh(cyl(0.035, 0.035, 2.4), metal(), { parent: g, pos: [x, 0.86, -1.4], rot: [Math.PI / 2 - 0.12, 0, 0] });
    const seams = () => {
      const parts = [new THREE.TorusGeometry(0.121, 0.0045, 6, 32), new THREE.TorusGeometry(0.121, 0.0045, 6, 32).rotateY(Math.PI / 2), new THREE.TorusGeometry(0.121, 0.0045, 6, 32).rotateX(Math.PI / 2)];
      return mergeGeometries(parts);
    };
    this.ballGeo = seams();
    this.held = this.makeBall();
    this.arrow = mesh(new THREE.ConeGeometry(0.07, 0.36, 3).rotateX(-Math.PI / 2), glow('#ffd34a', 0.8, 0.8), { parent: g, cast: false, scale: [1, 0.2, 1] });
    this.balls = [];
  }

  makeBall() {
    const b = new THREE.Group();
    mesh(ball(0.12, 24, 18), paint('#f08030', 0.65), { parent: b });
    mesh(this.ballGeo, paint('#3a2416', 0.6), { parent: b, cast: false });
    this.group.add(b);
    return b;
  }

  setup() {
    this.phys = physics({ sleep: false });
    this.phys.fixed(12, 0.2, 14, 0, -0.1, -3);
    this.phys.fixed(7, 4, 0.2, 0, 2, -4.75);
    this.board = this.phys.fixed(1.3, 0.85, 0.07, 0, HOOP.y + 0.3, HOOP.z - 0.36);
    this.rim = Array.from({ length: 18 }, () => {
      const body = new CANNON.Body({ mass: 0, shape: new CANNON.Sphere(0.022) });
      return this.phys.add(body);
    });
    for (const b of this.balls) this.group.remove(b.view);
    this.balls = [];
    this.shots = this.total = this.n(10);
    this.rimR = RIM * this.size;
    this.ring.scale.setScalar(this.size);
    this.net.scale.set(this.size, 1, this.size);
    this.made = 0;
    this.streak = 0;
    this.wait = 0;
    this.pull = 0; // l'élan pris au stick
    this.armed = 0;
    this.held2 = 0.5;
    this.placeHoop(0);
  }

  placeHoop(x, y = HOOP.y) {
    this.hoop.position.set(x, y, HOOP.z);
    this.board.position.x = x;
    this.board.position.y = y + 0.3;
    this.board.updateAABB?.();
    this.board.aabbNeedsUpdate = true;
    this.rim.forEach((b, i) => {
      const a = (i / this.rim.length) * Math.PI * 2;
      b.position.set(x + Math.cos(a) * this.rimR, y, HOOP.z + Math.sin(a) * this.rimR);
      b.aabbNeedsUpdate = true;
    });
  }

  left() { return [this.shots, this.shots > 1 ? 'ballons' : 'ballon']; }

  step(dt, time, input) {
    this.wait -= dt;
    // Après trois paniers, le cercle se promène.
    const from3 = this.made >= 3 ? Math.min(0.75, (this.made - 2) * this.by(0.14, 0.22, 0.22)) : 0;
    let x = Math.sin(this.clock * this.by(0.8, 0.95, 1.4)) * Math.max(from3, this.by(0, 0, 0.45));
    let y = HOOP.y;
    const moving = this.stands.moving;
    if (moving === 1) x = 0;
    else if (moving > 1) {
      x = this.move.x * 2.2;
      y += this.move.y;
    }
    this.placeHoop(x, y);
    const aimX = this.aim.x;
    const ready = !this.over && this.shots > 0 && this.wait <= 0;
    this.held.visible = ready;
    this.held.position.set(aimX * 0.22, 1.25, -0.1);
    this.arrow.visible = ready && this.level < 2;
    this.arrow.position.set(aimX * 0.36, 1.08, -0.75);
    this.arrow.rotation.y = Math.atan2(-aimX * 0.7, 3.5);
    const half = this.by(0.2, 0.085, 0.032) / Math.sqrt(this.far);
    let value = swing(this.clock, this.by(1.1, 0.9, 0.68));
    let shoot = input.press && ready;
    if (input.pad) {
      // À la manette : on arme en tirant le stick vers le bas, on lance en le remontant d'un coup.
      const pulling = ready && input.sy < -0.5;
      if (pulling) {
        this.pull = Math.min(1, this.pull + dt * 5);
        this.armed = 0.3;
        this.held2 = value;
      } else {
        this.pull = Math.max(0, this.pull - dt * 3);
        this.armed = Math.max(0, this.armed - dt);
        value = this.armed > 0 ? this.held2 : 0;
      }
      shoot = ready && this.armed > 0 && input.sy > 0.5;
      if (input.press && ready && !shoot) this.say('Stick vers le bas pour armer, puis d’un coup vers le haut.');
    }
    this.held.position.y -= this.pull * 0.22;
    this.gauge = ready ? { value, zone: [0.5 - half, 0.5 + half] } : null;
    if (shoot) {
      if (input.pad) this.gauge.value = this.held2;
      this.armed = this.pull = 0;
      this.shots--;
      this.wait = 0.9;
      const from = this.held.position;
      // La zone dorée donne la force juste.
      const off = this.gauge.value - 0.5;
      const perfect = Math.abs(off) < half;
      const v = lob(from, new THREE.Vector3(aimX + (perfect ? (x - aimX) * 0.35 : 0), y + 0.04, HOOP.z), 0.98);
      const force = perfect ? 1 : 1 + off * 0.24;
      const body = new CANNON.Body({ mass: 0.6, shape: new CANNON.Sphere(0.12), material: this.bouncy ??= new CANNON.Material({ restitution: 0.55, friction: 0.3 }) });
      body.position.copy(from);
      body.velocity.set(v.x, v.y * force, v.z * force);
      body.angularVelocity.set(9, 0, 0);
      const view = this.makeBall();
      view.position.copy(from);
      this.phys.add(body, view);
      knock(body);
      this.balls.push({ body, view, was: from.y, scored: false, age: 0, judged: false });
      sound.hiss(0.2, { freq: 600, q: 1.5, gain: 0.2, to: 1400 });
      this.stands.refresh();
    }
    this.phys.step(dt);
    for (const b of this.balls) {
      b.age += dt;
      const p = b.body.position;
      if (!b.scored && b.was > y && p.y <= y && Math.hypot(p.x - x, p.z - HOOP.z) < this.rimR - 0.05) {
        b.scored = true;
        this.made++;
        this.streak++;
        this.points(200 * Math.min(4, this.streak), this.hoop.position, this.streak > 1 ? `Panier ×${Math.min(4, this.streak)} !` : 'Panier !');
        this.net.scale.y = 1.35;
        sound.hiss(0.25, { freq: 3200, q: 0.8, gain: 0.35 });
        sound.star();
      }
      b.was = p.y;
      if (!b.judged && b.age > 2) {
        b.judged = true;
        if (!b.scored) this.streak = 0;
      }
    }
    this.net.scale.y += (1 - this.net.scale.y) * Math.min(1, dt * 7);
    while (this.balls.length && this.balls[0].age > 5) {
      const old = this.balls.shift();
      this.phys.remove(old.body);
      this.group.remove(old.view);
    }
    if (this.shots === 0 && !this.over && this.balls.every((b) => b.age > 2.2)) {
      this.end(`${this.made} paniers sur ${this.total}.`, this.made >= this.goal(7) ? 'grand' : this.made >= this.goal(4) ? 'petit' : null);
    }
  }
}
