// La barre et les distractions à bord : tenir le cap, cueillir des lanternes, nourrir les canards,
// pêcher, sonner la cloche, photographier, faire la course ou enchaîner les balades.
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { RIVER_SPEED } from './world.js';

const clamp = THREE.MathUtils.clamp;
const paint = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...extra });
const glow = (color) => new THREE.MeshBasicMaterial({ color });
const part = (parent, geometry, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};
const FISH = [['un poisson-lune', '#ffb52e'], ['une truite arc-en-ciel', '#ff7ab8'], ['un poisson-clown', '#ff6a2e'], ['une carpe dorée', '#ffd23f'], ['un poisson bleu nuit', '#3f7fd8'], ['une vieille botte', '#6b4a2a']];

function makeLantern(i) {
  const g = new THREE.Group();
  const color = ['#ffcf5a', '#ff8fb1', '#8fe3ff', '#b9ff8a'][i % 4];
  part(g, new THREE.CylinderGeometry(0.42, 0.5, 0.1, 14), paint('#8a5a34'), 0, 0.05, 0);
  part(g, new THREE.CylinderGeometry(0.24, 0.3, 0.44, 14), glow(color), 0, 0.34, 0);
  part(g, new THREE.ConeGeometry(0.34, 0.2, 14), paint('#c9355a'), 0, 0.66, 0);
  const halo = part(g, new THREE.SphereGeometry(0.62, 16, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.36, 0);
  halo.name = 'halo';
  g.scale.setScalar(1.15);
  return g;
}

function makeDuck(i) {
  const g = new THREE.Group();
  const body = paint(i ? '#ffe36b' : '#fff7ef');
  part(g, new THREE.SphereGeometry(0.3, 16, 12).scale(0.85, 0.7, 1.15), body, 0, 0.16, 0);
  part(g, new THREE.SphereGeometry(0.16, 14, 10), body, 0, 0.45, 0.24);
  part(g, new THREE.ConeGeometry(0.07, 0.16, 10).rotateX(Math.PI / 2), paint('#ff8a1e'), 0, 0.43, 0.43);
  for (const x of [-0.07, 0.07]) part(g, new THREE.SphereGeometry(0.025, 8, 6), glow('#14122a'), x, 0.49, 0.37);
  part(g, new THREE.ConeGeometry(0.12, 0.24, 8).rotateX(-2.2), body, 0, 0.28, -0.36);
  g.visible = false;
  return g;
}

function makeBird() {
  const g = new THREE.Group();
  const white = paint('#f4f1ff', { side: THREE.DoubleSide });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, 0, 0, -0.14, 0.55, 0, -0.04], 3));
  wing.computeVertexNormals();
  g.userData.wings = [1, -1].map((side) => {
    const w = part(g, wing, white);
    w.scale.x = side;
    return w;
  });
  part(g, new THREE.SphereGeometry(0.09, 10, 8).scale(1, 1, 2), white);
  g.visible = false;
  return g;
}

function makeFish() {
  const g = new THREE.Group();
  const skin = paint('#ffb52e', { metalness: 0.3, roughness: 0.35 });
  part(g, new THREE.SphereGeometry(0.28, 16, 12).scale(0.45, 0.75, 1.3), skin);
  part(g, new THREE.ConeGeometry(0.2, 0.28, 4).rotateX(Math.PI / 2).scale(0.25, 1, 1), skin, 0, 0, -0.46);
  part(g, new THREE.SphereGeometry(0.035, 8, 6), glow('#14122a'), 0.11, 0.07, 0.24);
  g.userData.skin = skin;
  g.visible = false;
  return g;
}

export class Aboard {
  // « api » : { app, balade, cruises, players, toast, openRiver, photo, reward, block }
  constructor(api) {
    this.api = api;
    this.root = new THREE.Group();
    this.off = 0;
    this.turn = 0;
    this.input = 0;
    this.hold = 0; // les boutons « barre » maintenus au doigt
    this.rival = null;
    this.fishing = null;
    this.catchFx = null;
    this.duckTime = 0;
    this.birdTime = 0;
    this.boost = 0;
    this.lastU = 0;
    this.on = null; // la rivière sur laquelle on se trouve
    this.count = { lanternes: 0, canards: 0, poissons: 0 };
    this.lanterns = Array.from({ length: 7 }, (_, i) => ({ mesh: makeLantern(i), u: 0, off: 0 }));
    this.ducks = Array.from({ length: 5 }, (_, i) => makeDuck(i));
    this.birds = Array.from({ length: 14 }, () => ({ mesh: makeBird(), v: new THREE.Vector3() }));
    this.crumbs = Array.from({ length: 10 }, () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), paint('#d9a45b'));
      m.visible = false;
      return { mesh: m, v: new THREE.Vector3() };
    });
    this.fish = makeFish();
    this.float = new THREE.Group();
    part(this.float, new THREE.SphereGeometry(0.11, 12, 8), glow('#ff3b4e'), 0, 0.06, 0);
    part(this.float, new THREE.SphereGeometry(0.075, 10, 8), glow('#ffffff'), 0, 0.16, 0);
    this.rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.035, 1, 8), paint('#7a4a22'));
    this.line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5), glow('#f2f2f2'));
    this.float.visible = this.rod.visible = this.line.visible = false;
    this.root.add(...this.lanterns.map((l) => l.mesh), ...this.ducks, ...this.birds.map((b) => b.mesh), ...this.crumbs.map((c) => c.mesh), this.fish, this.float, this.rod, this.line);
    this.buildControls(api.block);
  }

  // ---------- Les boutons à l'écran, placés comme sur la manette ----------
  buildControls(block) {
    const make = (cls, html) => {
      const d = document.createElement('div');
      d.className = cls;
      d.innerHTML = html;
      block.append(d);
      return d;
    };
    const button = (act, key, label, cls = '') => `<button type="button" class="${cls}" data-act="${act}"><b class="key" data-key="${key}"></b><span>${label}</span></button>`;
    const cross = make('cluster boat-cross', button('greet', 'bell', 'Saluer', 'up') + button('customise', 'ducks', 'Personnaliser', 'left') + button('challenge', 'snap', 'Défi', 'right') + button('dabble', 'fish', 'Main dans l’eau', 'down'));
    const helm = make('boat-helm', `<button type="button" data-turn="-1" aria-label="Barre à gauche">‹ <span>Barre</span></button>${button('catch', 'grab', 'Attraper ou pêcher', 'grab')}<button type="button" data-turn="1" aria-label="Barre à droite"><span>Barre</span> ›</button>`);
    this.readout = make('boat-count', '');
    this.readout.setAttribute('aria-live', 'polite');
    for (const box of [cross, helm]) {
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-act]');
        if (!b) return;
        b.blur();
        sound.unlock();
        this[b.dataset.act](this.api.players[0]);
      });
    }
    for (const b of helm.querySelectorAll('[data-turn]')) {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.hold = Number(b.dataset.turn); });
      for (const type of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(type, () => (this.hold = 0));
    }
  }

  // ---------- Où l'on est ----------
  get sail() { return this.api.app.river ? this.api.cruises.world : this.api.balade; }
  get boat() { return this.api.app.river ? this.api.cruises.world?.boat.group : this.api.balade.boat; }
  get half() { return this.api.app.river ? this.api.cruises.world.width / 2 : 5; }
  get limit() { return Math.max(0.8, this.half - 1.8); }
  at(u, off, y, out) { return this.sail.side(u, off, y, out); }
  ahead(u) {
    const length = this.sail.length;
    const d = (((u - this.sail.u) % 1) + 1) % 1 * length;
    return d > length / 2 ? d - length : d;
  }
  heading(u) {
    const t = this.sail.curve.getTangentAt(((u % 1) + 1) % 1, (this.tangent ??= new THREE.Vector3()));
    return Math.atan2(t.x, t.z);
  }

  enter() {
    const sail = this.sail;
    this.on = sail;
    (this.api.app.river ? sail.scene : sail.group).add(this.root);
    this.off = this.turn = this.boost = 0;
    sail.off = sail.helm = 0;
    sail.mult = 1;
    this.lastU = sail.u;
    this.fishing = null;
    this.setRace(false, true);
    this.lanterns.forEach((l, i) => this.drop(l, 14 + i * 15));
    for (const d of this.ducks) d.visible = false;
    for (const b of this.birds) b.mesh.visible = false;
    for (const c of this.crumbs) c.mesh.visible = false;
    this.duckTime = this.birdTime = 0;
    this.fish.visible = this.float.visible = this.rod.visible = this.line.visible = false;
    this.catchFx = null;
  }

  drop(l, metres) {
    l.u = (this.sail.u + metres / this.sail.length) % 1;
    l.off = (Math.random() * 2 - 1) * this.limit;
  }

  steer(x) { this.input += x; }

  // La croix à bord : saluer sonne la cloche, la main dans l'eau attire les canards.
  greet(p = this.api.players[0]) { this.api.gesture?.(p, 'up'); }
  dabble(p = this.api.players[0]) { this.api.gesture?.(p, 'down'); }
  customise(p = this.api.players[0]) { this.api.gesture?.(p, 'left'); }
  challenge(p = this.api.players[0]) { this.api.gesture?.(p, 'right'); }

  update(dt, time) {
    if (!this.boat) return;
    if (this.on !== this.sail) this.enter();
    const sail = this.sail;
    // La barre : un décalage dans la rivière, que les berges limitent.
    const x = clamp(this.input + this.hold, -1, 1);
    this.input = 0;
    this.turn += (x - this.turn) * Math.min(1, dt * 5);
    const wanted = this.off - this.turn * 3.4 * dt; // un décalage positif va à gauche
    this.off = clamp(wanted, -this.limit, this.limit);
    this.bank = Math.abs(wanted) > this.limit + 0.001 ? 0.6 : Math.max(0, (this.bank ?? 0) - dt);
    this.boost = Math.max(0, this.boost - dt);
    sail.off = this.off;
    sail.helm = -this.turn;
    sail.mult = this.boost > 0 ? 1.4 : this.bank > 0 ? 0.65 : 1;

    const travelled = ((((sail.u - this.lastU) % 1) + 1) % 1) * sail.length;
    const lapped = sail.u < this.lastU - 0.5;
    this.lastU = sail.u;

    this.stepLanterns(dt, time);
    this.stepDucks(dt, time);
    this.stepBirds(dt);
    this.stepFishing(dt, time);
    if (this.rival) this.stepRace(dt, travelled < sail.length / 2 ? travelled : 0, time);
    else if (lapped && this.api.app.boatChain) {
      this.api.toast('Fin de la balade : la suivante commence.');
      this.api.openRiver(this.api.app.river + 1);
    }
    this.paintCount();
  }

  stepLanterns(dt, time) {
    for (const l of this.lanterns) {
      const d = this.ahead(l.u);
      if (d < -5) this.drop(l, 60 + Math.random() * 45);
      this.at(l.u, l.off, 0.02 + Math.sin(time * 2 + l.off) * 0.04, l.mesh.position);
      l.mesh.rotation.y += dt * 0.6;
      // Juste devant l'étrave : la lanterne monte à bord toute seule.
      if (d > -0.6 && d < 1.5 && Math.abs(l.off - this.off) < 1.1) this.collect(l, this.api.players[0]);
    }
  }

  collect(l, p) {
    this.count.lanternes += 1;
    this.boost = 3;
    sound.tone(880, 0.18, { gain: 0.1 });
    sound.tone(1320, 0.3, { gain: 0.08, delay: 0.08 });
    p?.pad.rumble(0.15, 0.5, 90);
    if (this.count.lanternes % 5 === 0) this.api.reward(10, `${this.count.lanternes} lanternes cueillies`);
    this.drop(l, 60 + Math.random() * 45);
  }

  // Le bouton A : la prise au bout de la ligne, sinon la lanterne à portée de main, sinon on pêche.
  catch(p = this.api.players[0]) {
    if (!this.boat || this.on !== this.sail) return;
    if (this.fishing?.bite) return this.land(p);
    const near = this.lanterns.find((l) => {
      const d = this.ahead(l.u);
      return d > -3 && d < 6 && Math.abs(l.off - this.off) < 2.8;
    });
    if (near) this.collect(near, p);
    else this.cast(p);
  }

  bell(p = this.api.players[0]) {
    if (!this.boat || this.on !== this.sail) return;
    sound.action(() => {
      for (const delay of [0, 0.34]) {
        sound.tone(1046, 1.1, { type: 'triangle', gain: 0.1, delay });
        sound.tone(2093, 0.7, { gain: 0.04, delay });
      }
    });
    p?.pad.rumble(0.3, 0.3, 160);
    // Les oiseaux des berges s'envolent.
    this.birdTime = 4.5;
    this.birds.forEach((b, i) => {
      const side = i % 2 ? 1 : -1;
      this.at(this.sail.u + (5 + Math.random() * 22) / this.sail.length, side * (this.half + Math.random() * 1.5), 0.4 + Math.random(), b.mesh.position);
      b.v.set((Math.random() - 0.5) * 3, 2.4 + Math.random() * 2.4, (Math.random() - 0.5) * 3);
      b.mesh.rotation.y = Math.atan2(b.v.x, b.v.z);
      b.mesh.visible = true;
    });
  }

  stepBirds(dt) {
    if (this.birdTime <= 0) return;
    this.birdTime -= dt;
    for (const b of this.birds) {
      b.mesh.position.addScaledVector(b.v, dt);
      b.mesh.userData.wings.forEach((w, i) => (w.rotation.z = Math.sin(this.birdTime * 18) * 0.7 * (i ? -1 : 1)));
      if (this.birdTime <= 0) b.mesh.visible = false;
    }
  }

  feed(p = this.api.players[0]) {
    if (!this.boat || this.on !== this.sail) return;
    const fresh = this.duckTime <= 0;
    this.duckTime = 9;
    for (let i = 0; i < 3; i++) sound.tone(430, 0.13, { type: 'sawtooth', gain: 0.05, to: 290, delay: i * 0.2 });
    const from = this.boat.position;
    for (const c of this.crumbs) {
      c.mesh.position.set(from.x, from.y + 1.4, from.z);
      this.at(this.sail.u + (1 + Math.random() * 4) / this.sail.length, this.off + (Math.random() < 0.5 ? -1.8 : 1.8), 0.1, c.v);
      c.v.sub(c.mesh.position);
      c.v.y += 4.5;
      c.mesh.visible = true;
    }
    if (!fresh) return;
    this.fed = false;
    this.ducks.forEach((d, i) => {
      d.visible = true;
      d.userData.off = clamp(this.off + (i % 2 ? 1 : -1) * (1.6 + (i % 3) * 0.55), -this.half + 0.6, this.half - 0.6);
      d.userData.lag = 5 - i * 1.4;
      this.at(this.sail.u + (d.userData.lag + 6) / this.sail.length, d.userData.off, 0, d.position);
    });
    p?.pad.rumble(0.1, 0.25, 80);
  }

  stepDucks(dt, time) {
    for (const c of this.crumbs) {
      if (!c.mesh.visible) continue;
      c.v.y -= 9.8 * dt;
      c.mesh.position.addScaledVector(c.v, dt);
      if (c.mesh.position.y < 0.05) c.mesh.visible = false;
    }
    if (this.duckTime <= 0) return;
    this.duckTime -= dt;
    const goal = new THREE.Vector3();
    this.ducks.forEach((d, i) => {
      this.at(this.sail.u + d.userData.lag / this.sail.length, d.userData.off, 0.02 + Math.abs(Math.sin(time * 4 + i)) * 0.05, goal);
      d.position.lerp(goal, Math.min(1, dt * (this.duckTime > 1.5 ? 4 : 1)));
      d.rotation.set(0, this.heading(this.sail.u) + Math.sin(time * 3 + i) * 0.3, Math.sin(time * 6 + i) * 0.1);
      if (this.duckTime <= 0) d.visible = false;
    });
    if (!this.fed && this.duckTime < 7) {
      this.fed = true;
      this.count.canards += this.ducks.length;
      this.api.toast('Les canards vous remercient de leur plus beau coin-coin.');
    }
  }

  cast(p = this.api.players[0]) {
    if (!this.boat || this.on !== this.sail) return;
    if (this.fishing?.bite) return this.land(p);
    if (this.fishing) {
      this.fishing = null;
      this.float.visible = this.rod.visible = this.line.visible = false;
      return this.api.toast('La ligne est rentrée.');
    }
    this.fishing = { t: 0, wait: 2 + Math.random() * 4, bite: false };
    this.float.visible = this.rod.visible = this.line.visible = true;
    sound.hiss(0.35, { freq: 1800, q: 2, gain: 0.15, to: 500 });
    this.api.toast('La ligne est à l’eau : attendez que le bouchon plonge.');
  }

  stepFishing(dt, time) {
    if (this.catchFx) {
      const fx = this.catchFx;
      fx.t += dt / 1.4;
      this.fish.position.lerpVectors(fx.from, this.boat.position, Math.min(1, fx.t));
      this.fish.position.y += Math.sin(Math.min(1, fx.t) * Math.PI) * 3 + Math.min(1, fx.t) * 1.2;
      this.fish.rotation.set(Math.sin(fx.t * 9) * 0.6, fx.t * 7, 0);
      if (fx.t >= 1.2) {
        this.fish.visible = false;
        this.catchFx = null;
      }
    }
    const f = this.fishing;
    if (!f) return;
    f.t += dt;
    // La ligne traîne à droite du bateau.
    const side = clamp(this.off - 2.6, -this.half + 0.4, this.half - 0.4);
    const dip = f.bite ? -0.09 - Math.abs(Math.sin(time * 16)) * 0.12 : Math.sin(time * 2.4) * 0.03;
    this.at(this.sail.u + 2.2 / this.sail.length, side, dip, this.float.position);
    const hand = this.at(this.sail.u + 0.2 / this.sail.length, this.off - 0.7, 1.35, (this.hand ??= new THREE.Vector3()));
    const tip = (this.tip ??= new THREE.Vector3()).lerpVectors(hand, this.float.position, 0.45);
    tip.y = 2.5;
    this.stick(this.rod, hand, tip);
    this.stick(this.line, tip, this.float.position);
    if (!f.bite && f.t > f.wait) {
      f.bite = true;
      f.t = 0;
      sound.splash();
      this.api.players[0].pad.rumble(0.6, 0.6, 220);
      this.api.toast('Ça mord ! Vite, attrapez-le.');
    } else if (f.bite && f.t > 2.4) {
      this.fishing = null;
      this.float.visible = this.rod.visible = this.line.visible = false;
      this.api.toast('Il s’est échappé. La rivière en cache d’autres.');
    }
  }

  stick(mesh, a, b) {
    const d = (this.dir ??= new THREE.Vector3()).subVectors(b, a);
    mesh.scale.y = d.length();
    mesh.position.lerpVectors(a, b, 0.5);
    mesh.quaternion.setFromUnitVectors((this.up ??= new THREE.Vector3(0, 1, 0)), d.normalize());
  }

  land(p) {
    const [name, color] = FISH[Math.floor(Math.random() * FISH.length)];
    this.fish.userData.skin.color.set(color);
    this.fish.visible = true;
    this.catchFx = { t: 0, from: this.float.position.clone() };
    this.fishing = null;
    this.float.visible = this.rod.visible = this.line.visible = false;
    this.count.poissons += 1;
    sound.cheer();
    p?.pad.rumble(0.5, 0.8, 260);
    this.api.fished?.(name, color);
    this.api.reward(10, `Vous avez pêché ${name}`);
  }

  snap() {
    if (!this.boat) return;
    this.api.photo();
  }

  setChain(on) {
    this.api.app.boatChain = on;
    this.api.toast(on ? 'La balade suivante commencera au bout de celle-ci.' : 'La balade tourne en boucle.');
  }

  // ---------- La course de deux bateaux, sur un tour de rivière ----------
  setRace(on, quiet = false) {
    if (this.rival) {
      this.root.remove(this.rival.mesh);
      this.rival = null;
    }
    if (!on || !this.boat || this.on !== this.sail) return;
    const mesh = this.boat.clone(true);
    const lights = [];
    mesh.traverse((o) => o.isLight && lights.push(o));
    for (const l of lights) l.removeFromParent();
    this.root.add(mesh);
    this.rival = { mesh, u: this.sail.u, mine: 0, theirs: 0, t: 0, off: this.off > 0 ? -this.limit * 0.8 : this.limit * 0.8 };
    if (!quiet) this.api.toast('Course lancée sur un tour : les lanternes font accélérer, les berges freinent.');
  }

  stepRace(dt, travelled, time) {
    const r = this.rival, length = this.sail.length;
    r.t += dt;
    r.mine += travelled;
    r.theirs += dt * RIVER_SPEED * this.sail.speed * (1.05 + Math.sin(r.t * 0.4) * 0.12);
    const goal = this.off > 0 ? -this.limit * 0.8 : this.limit * 0.8;
    r.off += (goal - r.off) * Math.min(1, dt * 0.9);
    const u = (r.u + r.theirs / length) % 1;
    this.at(u, r.off, 0.05 + Math.sin(time * 1.7) * 0.05, r.mesh.position);
    r.mesh.rotation.set(0, this.heading(u), Math.sin(time * 1.4) * 0.025);
    if (r.mine < length && r.theirs < length) return;
    const won = r.mine >= r.theirs, gap = Math.max(1, Math.round(Math.abs(r.mine - r.theirs)));
    this.setRace(false);
    if (won) {
      sound.cheer();
      this.api.reward(30, `Course gagnée avec ${gap} mètres d’avance`);
    } else this.api.toast(`Le rival l’emporte de ${gap} mètres. Revanche dans les options du trajet.`);
  }

  paintCount() {
    const c = this.count;
    let text = `Lanternes ${c.lanternes}  ·  Poissons ${c.poissons}  ·  Canards ${c.canards}`;
    if (this.rival) {
      const lead = Math.round(this.rival.mine - this.rival.theirs);
      text += `  ·  ${lead >= 0 ? `Vous menez de ${lead} m` : `Le rival mène de ${-lead} m`}`;
    }
    if (text !== this.painted) this.readout.textContent = this.painted = text;
  }

  // La balade est quittée : plus de course ni de ligne à l'eau.
  leave() {
    if (!this.on) return;
    this.setRace(false, true);
    this.fishing = null;
    this.float.visible = this.rod.visible = this.line.visible = false;
    this.hold = 0;
    this.on.off = this.on.helm = 0;
    this.on.mult = 1;
    this.root.removeFromParent();
    this.on = null;
  }
}
