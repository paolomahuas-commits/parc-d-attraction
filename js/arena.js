// L'arène des dominos : un plateau de spectacle, les numéros et la caméra qui suit la chute.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { THREE, rng, canvasTexture, setInstance, applyStyle } from './core.js';
import { Dominoes } from './dominoes.js';
import { SHOWS } from './shows.js';
import { buildDecor } from './decors.js';
import { water, waterUniforms } from './world.js';
import { Confetti, PARTY } from './effects.js';
import { sound } from './audio.js';

const clamp = THREE.MathUtils.clamp;
const RISE = 2.4;
// Mélodie jouée par la chute : une gamme qui monte et redescend.
const TUNE = [0, 2, 4, 5, 7, 5, 4, 2, 1, 3, 5, 6, 8, 6, 5, 3, 2, 4, 6, 7, 9, 7, 6, 4];
export const CAMERAS = [['auto', 'Réalisateur'], ['pres', 'De près'], ['ras', 'Au ras du sol'], ['tour', 'Tourbillon'], ['ciel', 'Vue du ciel']];
const newSeed = () => 1 + Math.floor(Math.random() * 1e6);

export class Arena {
  constructor(renderer, events) {
    this.renderer = renderer;
    this.events = events;
    this.scene = new THREE.Scene();
    this.index = 0;
    this.word = 'PARC';
    this.dominoes = null;
    this.state = 'ready';
    this.view = 'auto';
    this.speed = 1;
    this.t = 0;
    this.elapsed = 0;
    this.built = false;
    this.focus = new THREE.Vector3();
    this.usable = 1;
    this.front = { pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), h: 0 };
    this.azimuth = 1.2;
    this.distance = 8;
    this.clickWait = 0;
    this.noteWait = 0;
    this.note = 0;
    // Réglages
    this.decorId = 'salle';
    this.decor = null;
    this.decors = {};
    this.palette = 'origine';
    this.matter = 'laque';
    this.trails = 1;
    this.audience = true;
    this.chain = false;
    this.seed = newSeed();
    this.wait = 0;
    this.spin = 0;
  }

  get show() { return this.custom ?? SHOWS[this.index]; }
  get total() { return this.dominoes?.count ?? 0; }
  get fallen() {
    if (!this.dominoes || this.state === 'ready') return 0;
    return this.state === 'falling' ? this.dominoes.next : this.total;
  }
  get progress() { return this.total ? this.fallen / this.total : 0; }

  // ---------- Décor, construit à la première visite ----------
  build() {
    if (this.built) return;
    this.built = true;
    const scene = this.scene;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.room = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    const hall = this.hall = new THREE.Group();
    scene.add(hall);
    this.nearGroup = new THREE.Group();
    scene.add(this.nearGroup);

    const tiles = canvasTexture(512, 512, (g, w, h) => {
      g.fillStyle = '#23273f';
      g.fillRect(0, 0, w, h);
      const r = rng(17);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.02 + r() * 0.04})`;
        g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
      }
      g.strokeStyle = 'rgba(150,165,230,0.16)';
      g.lineWidth = 3;
      g.strokeRect(1.5, 1.5, w - 3, h - 3);
    });
    tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
    tiles.repeat.set(42, 42);
    tiles.anisotropy = 8;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(98, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.58, metalness: 0.15 }));
    floor.receiveShadow = true;
    floor.position.y = -0.04; // sous le tapis, sans scintillement vu de loin
    hall.add(floor);

    // Gradins du fond de salle.
    const dark = new THREE.MeshStandardMaterial({ color: '#1a1b33', roughness: 0.9, side: THREE.DoubleSide });
    this.dark = dark;
    const seats = [];
    for (let i = 0; i < 5; i++) {
      const r = 98 + i * 4, y = 1.7 * (i + 1);
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.7, 96, 1, true), dark);
      riser.position.y = y - 0.85;
      const step = new THREE.Mesh(new THREE.RingGeometry(r, r + 4, 96).rotateX(-Math.PI / 2), dark);
      step.position.y = y;
      hall.add(riser, step);
      const n = 170 + i * 8;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + i * 0.02;
        seats.push({ x: Math.cos(a) * (r + 2), z: Math.sin(a) * (r + 2), y, s: 1.3 });
      }
    }
    this.crowdRandom = rng(5);
    this.createCrowd(seats, hall);
    this.stage = new THREE.Group();
    scene.add(this.stage);
    const halo = canvasTexture(128, 128, (g) => {
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(255,255,255,0.9)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.35)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
    });
    this.pools = PARTY.slice(0, 4).map((color) => new THREE.MeshBasicMaterial({ map: halo, color, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.leds = ['#2fe6ff', '#ff4fc0'].map((color) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6) }));
    this.carpet = new THREE.MeshStandardMaterial({ color: '#151936', roughness: 0.36, metalness: 0.35 });

    // Fond de salle et rubans lumineux.
    const sky = canvasTexture(4, 256, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#05050d');
      grad.addColorStop(0.55, '#14123a');
      grad.addColorStop(1, '#3a1d5c');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(130, 130, 60, 96, 1, true), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide }));
    wall.position.y = 30;
    hall.add(wall);
    for (const [y, color] of [[11, '#2fe6ff'], [15, '#ff4fc0'], [32, '#ffd23f']]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(128, 0.25, 6, 160).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7) }));
      ring.position.y = y;
      hall.add(ring);
    }

    // Enseigne.
    const banner = canvasTexture(1024, 200, (g, w, h) => {
      g.fillStyle = '#14123a';
      g.fillRect(0, 0, w, h);
      g.font = '400 96px Shrikhand, Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#ff4f8b';
      g.fillText('Arène des dominos', w / 2 + 5, h / 2 + 9);
      g.fillStyle = '#fff8f0';
      g.fillText('Arène des dominos', w / 2, h / 2 + 2);
      for (let x = 20; x < w; x += 46) for (const y of [16, h - 16]) {
        g.fillStyle = '#ffd23f';
        g.beginPath();
        g.arc(x, y, 7, 0, Math.PI * 2);
        g.fill();
      }
    });
    for (const [z, turn] of [[-112, 0], [112, Math.PI]]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(56, 11), new THREE.MeshBasicMaterial({ map: banner, color: new THREE.Color(1.15, 1.15, 1.15) }));
      sign.position.set(0, 21, z);
      sign.rotation.y = turn;
      hall.add(sign);
    }

    // Faisceaux des projecteurs.
    this.beams = [];
    const cone = new THREE.ConeGeometry(7, 50, 24, 1, true).translate(0, -25, 0);
    for (let i = 0; i < 10; i++) {
      const beam = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: PARTY[i % 6], transparent: true, opacity: 0.035, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      const a = (i / 10) * Math.PI * 2;
      beam.position.set(Math.cos(a) * 80, 46, Math.sin(a) * 80);
      beam.userData.a = a;
      this.beams.push(beam);
      hall.add(beam);
    }

    this.hemi = new THREE.HemisphereLight('#cfdcff', '#2a1c34', 0.75);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff0da', 1.75);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    scene.add(this.sun, this.sun.target);
    this.rims = [['#ff4fc0', -1], ['#2fd8ff', 1]].map(([color, x]) => {
      const rim = new THREE.DirectionalLight(color, 0.35);
      rim.position.set(x * 40, 12, -20);
      scene.add(rim);
      return rim;
    });
    this.confetti = new Confetti(scene, 1600);
    this.ambiance();
  }

  // Ciel, brume et lumières du décor choisi.
  ambiance() {
    const scene = this.scene;
    for (const d of Object.values(this.decors)) d.group.visible = false;
    let d = null;
    if (this.decorId !== 'salle') {
      d = this.decors[this.decorId];
      if (!d) {
        d = this.decors[this.decorId] = buildDecor(this.decorId, this.renderer);
        scene.add(d.group);
      }
      d.group.visible = true;
    }
    this.decor = d;
    this.hall.visible = !d;
    scene.background = new THREE.Color(d ? (d.background ?? '#000000') : '#0b0c1c');
    scene.environment = d?.environment ?? this.room;
    scene.environmentIntensity = d ? d.env : 0.32;
    scene.fog = d ? new THREE.Fog(d.fog[0], d.fog[1], d.fog[2]) : null;
    const [sky, ground, power] = d?.hemi ?? ['#cfdcff', '#2a1c34', 0.75];
    this.hemi.color.set(sky);
    this.hemi.groundColor.set(ground);
    this.hemi.intensity = power;
    const [light, strength] = d?.sun ?? ['#fff0da', 1.75];
    this.sun.color.set(light);
    this.sun.intensity = strength;
    for (const rim of this.rims) rim.visible = !d;
  }

  // ---------- Réglages ----------
  setDecor(id) {
    if (id === this.decorId) return;
    this.decorId = id;
    if (!this.built) return;
    this.ambiance();
    if (this.box) this.dressStage(this.box);
  }

  setPalette(id) {
    this.palette = id;
    this.dominoes?.paint(id);
  }

  setMatter(id) {
    this.matter = id;
    this.dominoes?.finish(id);
  }

  // Le public : « 1 » présent, « 0 » absent, « few » clairsemé, « party » en liesse, « giant » des géants.
  setAudience(kind) {
    const on = kind !== '0' && kind !== false;
    this.audience = on;
    this.crowdKind = kind;
    for (const c of this.crowds ?? []) (c.bodies.visible = c.heads.visible = on), this.pose(c, 0, 0);
    if (this.decorId === 'banquise' && this.box && this.built) this.dressStage(this.box);
  }

  setChain(on) {
    this.chain = on;
    this.wait = 0;
    if (on && this.built && this.state === 'ready') this.act();
    else this.events.change();
  }

  // Spectateurs : un corps et une tête par place.
  createCrowd(seats, parent = this.scene) {
    const r = this.crowdRandom;
    const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.4, 0.8, 3, 8), new THREE.MeshStandardMaterial({ roughness: 0.85 }), seats.length);
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.7 }), seats.length);
    const c = new THREE.Color();
    const skins = ['#b8957c', '#a17758', '#7d5439', '#573624', '#bfa592'];
    const people = seats.map((seat, i) => {
      bodies.setColorAt(i, c.setHSL(r(), 0.35, 0.1 + r() * 0.16));
      heads.setColorAt(i, c.set(skins[Math.floor(r() * skins.length)]));
      const s = seat.s * (0.88 + r() * 0.24);
      return { x: seat.x, z: seat.z, y: seat.y + 0.8 * s, ph: r() * 6, s };
    });
    bodies.frustumCulled = heads.frustumCulled = false;
    const crowd = { bodies, heads, people };
    this.pose(crowd, 0, 0);
    bodies.visible = heads.visible = this.audience;
    parent.add(bodies, heads);
    this.crowds = [...(this.crowds ?? []), crowd];
    return crowd;
  }

  pose({ bodies, heads, people }, time, joy) {
    const kind = this.crowdKind;
    if (kind === 'party') joy = Math.max(joy, 0.75);
    people.forEach((p, i) => {
      const s = kind === 'giant' ? p.s * 1.75 : kind === 'few' && i % 4 ? 0 : p.s;
      const y = p.y + (s - p.s) * 0.8 + joy * Math.abs(Math.sin(time * 7 + p.ph)) * 0.7 * p.s;
      setInstance(bodies, i, p.x, y, p.z, s);
      setInstance(heads, i, p.x, y + 1.02 * s, p.z, s);
    });
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  }

  // Un dessin se regarde de face ; une file tout en longueur, de profil.
  get picture() { return this.show.cat === 'tableaux' && this.dominoes.layout.fields.length === 1 && this.total > 500; }
  viewSide(box) { return !this.picture && box.z1 - box.z0 > (box.x1 - box.x0) * 1.3 ? 1.25 : 0; }

  // Retire ce qui entoure le numéro précédent.
  clearStage() {
    for (const group of [this.stage, this.nearGroup]) {
      for (const child of [...group.children]) {
        group.remove(child);
        child.traverse((o) => {
          o.geometry?.dispose();
          if (o.isInstancedMesh) o.dispose();
        });
      }
    }
    if (this.near) {
      this.crowds = this.crowds.filter((c) => c !== this.near);
      this.scene.remove(this.near.bodies, this.near.heads);
      for (const m of [this.near.bodies, this.near.heads]) {
        m.geometry.dispose();
        m.material.dispose();
        m.dispose();
      }
      this.near = null;
    }
  }

  // Le plateau s'ajuste au numéro : tapis, bordures et décor au plus près.
  dressStage(box) {
    this.clearStage();
    const decor = this.decor, stage = this.stage;
    const size = Math.max(box.x1 - box.x0, box.z1 - box.z0);
    const margin = clamp(size * 0.1 + 3, 4, 9);
    const x0 = box.x0 - margin, x1 = box.x1 + margin, z0 = box.z0 - margin, z1 = box.z1 + margin;
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const add = (geometry, material, x, y, z) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      stage.add(m);
      return m;
    };
    const edges = decor?.edges ?? this.leds;
    add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), decor?.carpet ?? this.carpet, cx, 0.006, cz).receiveShadow = true;
    add(new THREE.BoxGeometry(w + 0.16, 0.16, 0.16), edges[0], cx, 0.08, z0);
    add(new THREE.BoxGeometry(w + 0.16, 0.16, 0.16), edges[0], cx, 0.08, z1);
    add(new THREE.BoxGeometry(0.16, 0.16, d), edges[1], x0, 0.08, cz);
    add(new THREE.BoxGeometry(0.16, 0.16, d), edges[1], x1, 0.08, cz);
    if (!decor || this.decorId === 'espace' || this.decorId === 'banquise') {
      const pool = margin * 3.4;
      [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z], i) => add(new THREE.PlaneGeometry(pool, pool).rotateX(-Math.PI / 2), this.pools[i], x, 0.03 + i * 0.002, z));
    }
    // Le côté du spectateur reste dégagé.
    const open = this.viewSide(box) ? 'droite' : 'avant';
    if (decor) {
      decor.group.position.set(cx, 0, cz);
      decor.near(this.nearGroup, { x0, x1, z0, z1 }, open, size);
      if (this.decorId === 'banquise' && !this.audience) for (const o of this.nearGroup.children) if (o.userData.audience) o.visible = false;
      return;
    }
    if (size > 60) return; // le plus grand numéro occupe toute la salle

    // Trois rangées de gradins sur trois côtés.
    const sides = [
      { name: 'fond', along: 'x', from: x0, to: x1, edge: z0, dir: -1 },
      { name: 'avant', along: 'x', from: x0, to: x1, edge: z1, dir: 1 },
      { name: 'gauche', along: 'z', from: z0, to: z1, edge: x0, dir: -1 },
      { name: 'droite', along: 'z', from: z0, to: z1, edge: x1, dir: 1 },
    ].filter((side) => side.name !== open);
    const spacing = Math.max(0.72, (w + d * 2) * 3 / 800);
    const seats = [];
    for (let row = 0; row < 3; row++) {
      const out = 1 + row * 1.1, height = 0.4 * (row + 1);
      for (const side of sides) {
        const flat = side.along === 'x', at = side.edge + side.dir * out, length = side.to - side.from;
        const mid = (side.from + side.to) / 2;
        add(new THREE.BoxGeometry(flat ? length : 1.1, height, flat ? 1.1 : length), this.dark, flat ? mid : at, height / 2, flat ? at : mid);
        for (let k = side.from + 0.4; k < side.to - 0.2; k += spacing) seats.push({ x: flat ? k : at, z: flat ? at : k, y: height, s: 0.62 });
      }
    }
    this.near = this.createCrowd(seats);
  }

  // ---------- Numéros ----------
  enter() {
    this.build();
    if (!this.dominoes) this.select(this.index);
  }

  select(index) {
    this.build();
    this.index = (index + SHOWS.length) % SHOWS.length;
    this.custom = null;
    this.load();
  }

  // Un numéro composé par le joueur : son parcours, une énigme ou la machine.
  play(def) {
    this.build();
    this.wait = 0;
    this.custom = def;
    this.load();
    def.props?.(this.nearGroup, this);
    applyStyle(this.nearGroup);
  }

  load() {
    this.dominoes?.dispose();
    this.dominoes = new Dominoes(this.show.build(this.word, this.seed));
    this.dominoes.paint(this.palette);
    this.dominoes.finish(this.matter);
    this.scene.add(this.dominoes.mesh);
    const d = this.dominoes.layout.d;
    const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, h: 0 };
    for (const a of d) {
      box.x0 = Math.min(box.x0, a.x - a.h * 0.3);
      box.x1 = Math.max(box.x1, a.x + a.h * 0.3);
      box.z0 = Math.min(box.z0, a.z - a.h * 0.4);
      box.z1 = Math.max(box.z1, a.z + a.h * 0.4);
      box.h = Math.max(box.h, a.h);
    }
    this.box = box;
    this.dressStage(box);
    this.state = 'ready';
    this.t = this.elapsed = 0;
    this.focus.set((box.x0 + box.x1) / 2, 0.5, (box.z0 + box.z1) / 2);
    this.events.change();
  }

  // Le bouton principal : faire tomber, ou relever quand tout est couché.
  act() {
    if (this.state === 'ready') {
      this.state = 'falling';
      this.t = this.elapsed = 0;
      const first = this.dominoes.layout.d[this.dominoes.layout.order[0]];
      this.focus.set(first.x, first.h / 2, first.z);
      this.front.dir.set(Math.sin(first.yaw), 0, Math.cos(first.yaw));
      sound.domino(first.h);
    } else if (this.state === 'done') this.raise();
    this.events.change();
  }

  raise() {
    if (this.state === 'ready') return;
    this.state = 'rising';
    this.t = 0;
  }

  // Choisir un autre numéro pendant qu'un autre est à terre ou en cours.
  choose(index) {
    this.wait = 0;
    this.select(index);
  }

  // Une figure inédite, lancée tout de suite.
  surprise() {
    this.seed = newSeed();
    this.choose(SHOWS.findIndex((s) => s.random));
    this.wait = 0.9;
  }

  // Le numéro qui suit : les surprises se renouvellent sans fin, les autres défilent dans l'ordre.
  next() {
    let i = this.index;
    if (this.show.random) this.seed = newSeed();
    else do i = (i + 1) % SHOWS.length; while (SHOWS[i].id === 'mot' || SHOWS[i].random);
    this.select(i);
    this.wait = 1.6;
  }

  setWord(word) {
    const next = word.trim().slice(0, 12) || 'PARC';
    if (next === this.word) return;
    this.word = next;
    if (this.built && this.show.word) this.select(this.index);
  }

  update(dt, time, active) {
    if (!this.built || !active) return;
    this.custom?.update?.(dt, this);
    const dom = this.dominoes;
    this.t += dt;
    this.clickWait -= dt;
    this.noteWait -= dt;
    if (this.wait > 0 && this.state === 'ready') {
      this.wait -= dt;
      if (this.wait <= 0) this.act();
    }
    if (this.chain && this.state === 'done' && this.t > (this.dominoes.layout.fields.length > 1 ? 20 : 6.5)) this.next();
    if (this.state === 'falling') {
      this.elapsed += dt;
      let left = dt * this.show.pace * this.speed;
      while (left > 1e-6) {
        const step = Math.min(left, 0.05);
        left -= step;
        const started = dom.step(step);
        if (!started.length) continue;
        const h = dom.layout.d[started[started.length - 1]].h;
        if (this.clickWait <= 0) {
          this.clickWait = 0.028 + Math.random() * 0.012;
          sound.domino(h);
        }
        if (this.noteWait <= 0) {
          this.noteWait = 0.16;
          sound.marimba(TUNE[this.note++ % TUNE.length]);
        }
      }
      if (dom.done) {
        this.state = 'done';
        this.t = 0;
        sound.cheer();
        this.events.done();
        this.events.change();
      }
    } else if (this.state === 'done') {
      if (this.t < 3.5 && Math.random() < dt * 9) {
        const b = this.box;
        const p = new THREE.Vector3(b.x0 + Math.random() * (b.x1 - b.x0), 2 + Math.random() * 4, b.z0 + Math.random() * (b.z1 - b.z0));
        this.confetti.burst(p, 90, 9, 1 + this.distance / 40);
        sound.pop();
      }
    } else if (this.state === 'rising') {
      dom.rise(Math.min(1, this.t / RISE));
      if (this.t >= RISE) {
        dom.reset();
        this.state = 'ready';
        this.t = 0;
        this.events.change();
      }
    }
    this.confetti.update(dt);
    const now = this.dominoes, rising = this.state === 'rising';
    now.shine(this.state === 'ready' ? 0 : this.trails, now.tau + (this.state === 'falling' ? 0 : 1 + this.t * 0.2), rising ? Math.max(0, 1 - this.t) : 1);
    const joy = this.state === 'done' ? clamp(2 - this.t / 4, 0, 1) : 0;
    if (joy > 0 || this.joy > 0 || this.crowdKind === 'party') for (const crowd of this.crowds) this.pose(crowd, time, joy);
    this.joy = joy;
    if (this.decor) {
      this.decor.update(dt, time, joy);
      if (this.decor.skyTime) this.decor.skyTime.value = time;
      if (this.decorId === 'jardin' || this.decorId === 'plage') {
        waterUniforms.time.value = time;
        water().normals.offset.set(time * 0.012, time * 0.02);
      }
    }
    for (const beam of this.beams) {
      const a = beam.userData.a;
      beam.rotation.set(Math.sin(time * 0.4 + a * 3) * 0.25 - Math.sin(a) * 0.55, 0, Math.cos(time * 0.33 + a * 2) * 0.25 + Math.cos(a) * 0.55);
    }
  }

  // ---------- Caméra ----------
  // Cadre une zone du sol entière, vue avec l'inclinaison demandée.
  frame(out, x, z, w, depth, elevation, azimuth, aspect, fov, min = 4) {
    const half = Math.tan(THREE.MathUtils.degToRad(fov) / 2), tv = half * this.usable, th = half * aspect;
    const c = Math.abs(Math.cos(azimuth)), s = Math.abs(Math.sin(azimuth));
    const wide = w * c + depth * s, deep = w * s + depth * c;
    const near = deep * Math.cos(elevation) * 0.5;
    const dist = Math.max(min, (wide / 2) / th * 1.08 + near, (deep * Math.sin(elevation) / 2) / tv * 1.2 + near * 0.6);
    out.target.set(x, 0.3, z);
    out.pos.set(x + Math.sin(azimuth) * Math.cos(elevation) * dist, 0.3 + Math.sin(elevation) * dist, z + Math.cos(azimuth) * Math.cos(elevation) * dist);
    return dist;
  }

  cameraPose(out, look, aspect, time, dt, usable = 1) {
    this.usable = usable;
    const fov = 50;
    out.fov = fov;
    out.stiff = 2.6;
    out.up.set(0, 1, 0);
    const b = this.box, L = this.dominoes.layout;
    const bx = (b.x0 + b.x1) / 2, bz = (b.z0 + b.z1) / 2, bw = b.x1 - b.x0, bd = b.z1 - b.z0;
    const picture = this.picture, side = this.viewSide(b);
    const whole = (elevation, azimuth) => (this.distance = this.frame(out, bx, bz, bw, bd, elevation + look.pitch, azimuth + look.yaw, aspect, fov, 3.6 + b.h * 2.2));

    if (this.view === 'ciel') return whole(1.28, 0), out;
    // Après un numéro à plusieurs dessins, la caméra repasse sur chacun d'eux.
    if (this.state === 'done' && this.view === 'auto' && L.fields.length > 1) {
      const k = Math.floor((this.t - 7) / 6);
      const field = k >= 0 ? L.fields[k % (L.fields.length + 1)] : null;
      if (field) {
        this.distance = this.frame(out, field.x, field.z, field.w, field.depth, 1.12 + look.pitch, look.yaw + Math.sin(time * 0.3) * 0.08, aspect, fov);
        out.stiff = 1.6;
        return out;
      }
    }
    const wide = this.show.wide;
    if (this.state !== 'falling') {
      const sway = Math.sin(time * 0.12) * 0.14;
      const final = this.state === 'done';
      if (this.view === 'tour') return whole(0.62, time * 0.1), out;
      whole(picture || (wide && final) ? (final ? 1.12 : 0.85) : final ? 0.95 : wide ? 0.66 : 0.46, (final ? 0 : side) + sway);
      return out;
    }

    const tau = this.dominoes.tau;
    if (this.view === 'auto') {
      const field = L.fields.find((f) => tau >= f.from - 0.6 && tau <= f.to + 3);
      if (field) {
        this.distance = this.frame(out, field.x, field.z, field.w, field.depth, 1.0 + look.pitch, look.yaw + Math.sin(time * 0.15) * 0.06, aspect, fov);
        this.focus.set(field.x, 0.3, field.z);
        return out;
      }
      if (this.show.id === 'crescendo') return whole(0.34, side + Math.sin(this.elapsed * 0.1) * 0.2), out;
      if (picture) return whole(0.82, side + Math.sin(this.elapsed * 0.05) * 0.7), out;
      if (wide) {
        // La figure entière, qui tourne lentement et respire : on s'approche puis on recule.
        const round = bw / bd > 0.65 && bw / bd < 1.5;
        whole(0.82 + Math.sin(this.elapsed * 0.13) * 0.22, side + (round ? this.elapsed * 0.07 : Math.sin(this.elapsed * 0.09) * 0.55));
        out.pos.lerp(out.target, 0.2 * (0.5 - 0.5 * Math.cos(this.elapsed * 0.21)));
        return out;
      }
    }

    const view = this.view, low = view === 'ras', orbit = view === 'tour';
    const f = this.dominoes.front(this.front, this.focus);
    if (f.h > 0) {
      const aim = f.pos.clone().setY(f.h * (low ? 0.5 : 0.45));
      this.focus.lerp(aim, 1 - Math.exp((low ? -7 : -4) * dt));
      // Vue de trois quarts, du côté déjà choisi ; la caméra tourne sans jamais se presser.
      // Au ras du sol, elle se place devant la vague et la regarde arriver.
      const along = Math.atan2(f.dir.x, f.dir.z);
      let best = 0, gap = Infinity;
      for (const turn of low ? [0.95, -0.95] : [1.15, -1.15]) {
        const d = Math.atan2(Math.sin(along + turn - this.azimuth), Math.cos(along + turn - this.azimuth));
        if (Math.abs(d) < Math.abs(gap)) { gap = d; best = d; }
      }
      const rate = low ? 0.9 : 0.45;
      this.azimuth += clamp(best, -rate * dt, rate * dt);
    }
    if (orbit) this.azimuth += dt * 0.42;
    const close = view === 'pres';
    const h = Math.max(f.h, 0.25);
    const wanted = low ? 2.4 + h * 3.4 : orbit ? 4 + h * 5.5 + Math.sin(this.elapsed * 0.23) * 2 : close ? 1.6 + h * 2.4 : 2.6 + h * 4.6;
    this.distance += (wanted - this.distance) * (1 - Math.exp(-1.4 * dt));
    const tilt = low ? 0.13 : orbit ? 0.46 + Math.sin(this.elapsed * 0.37) * 0.28 : close ? 0.24 : 0.52;
    const elevation = clamp(tilt + look.pitch * (low ? 0.6 : 1), 0.02, 1.45);
    const azimuth = this.azimuth + look.yaw;
    out.target.copy(this.focus);
    out.pos.set(
      this.focus.x + Math.sin(azimuth) * Math.cos(elevation) * this.distance,
      this.focus.y + Math.sin(elevation) * this.distance,
      this.focus.z + Math.cos(azimuth) * Math.cos(elevation) * this.distance,
    );
    out.stiff = 3.2;
    return out;
  }

  // Lumière et ombres suivent ce que la caméra regarde.
  prepare(target, position, style) {
    applyStyle(this.scene);
    // La brume commence toujours derrière le plateau, même quand la caméra prend de la hauteur.
    if (this.decor) {
      const away = position.distanceTo(target);
      this.scene.fog.near = this.decor.fog[1] + away;
      this.scene.fog.far = this.decor.fog[2] + away;
    }
    const span = clamp(position.distanceTo(target) * 0.62, 6, 70);
    const cam = this.sun.shadow.camera;
    if (!this.span || Math.abs(span - this.span) / this.span > 0.15) {
      this.span = span;
      cam.left = cam.bottom = -span;
      cam.right = cam.top = span;
      cam.near = 1;
      cam.far = span * 6 + 40;
      cam.updateProjectionMatrix();
    }
    const k = this.span * 1.5 + 12;
    this.sun.target.position.copy(target);
    this.sun.position.set(target.x + k * 0.35, target.y + k, target.z + k * 0.45);
  }
}
