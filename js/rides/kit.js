// Moteur commun des voyages : voie, gares, train, caméras, terrain et outils de décor.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, mesh, rng, noise3, canvasTexture, applyStyle, settings, isTouch, glowMaterials, reducedMotion, steady } from '../core.js';
import { drive, sample, frame, FLAG } from '../track.js';
import { trackDetails, realStation } from '../trackreal.js';
import { Train, CARS, CAR_GAP } from './train.js';
import { beads, arches, Trail } from './magic.js';
import { makeSky, environmentOf } from './sky.js';
import { forgetLeaves } from './props.js';
import { sound } from '../audio.js';

const UP = new THREE.Vector3(0, 1, 0);
const START = 13;
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;

// Tube qui suit la voie entre deux distances, décalé sur le côté et vers le haut.
function rail(track, from, to, ox, oy, radius, sides = 7) {
  const steps = Math.max(2, Math.ceil((to - from) / 0.5));
  const pos = new Float32Array((steps + 1) * (sides + 1) * 3);
  const nor = new Float32Array((steps + 1) * (sides + 1) * 3);
  const idx = [];
  const side = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), f = frame();
  for (let k = 0; k <= steps; k++) {
    sample(track, from + ((to - from) * k) / steps, f);
    side.crossVectors(f.u, f.t).normalize();
    c.copy(f.p).addScaledVector(side, ox).addScaledVector(f.u, oy);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(f.u, Math.sin(a));
      const v = (k * (sides + 1) + j) * 3;
      pos.set([c.x + n.x * radius, c.y + n.y * radius, c.z + n.z * radius], v);
      nor.set([n.x, n.y, n.z], v);
      if (k < steps && j < sides) {
        const a0 = k * (sides + 1) + j, b0 = a0 + sides + 1;
        idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function grainTexture() {
  const r = rng(99);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#d9d9d9';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 22000; i++) {
      const v = Math.floor(158 + r() * 97);
      g.fillStyle = `rgba(${v},${v},${v},0.7)`;
      const x = r() * w, y = r() * h, a = 0.8 + r() * r() * r() * 9;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) g.fillRect(x + dx, y + dy, a, a * (0.5 + r()));
    }
  }, [1, 1]);
}

// Tache douce et irrégulière : nuages, fumées, halos.
export function puffTexture(seed = 4, hard = false) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g) => {
    const blob = (x, y, s, a) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, s);
      grad.addColorStop(0, `rgba(255,255,255,${a})`);
      grad.addColorStop(0.55, `rgba(255,255,255,${a * (hard ? 0.75 : 0.5)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    };
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 66;
      blob(128 + Math.cos(a) * d * 1.25, 140 + Math.sin(a) * d * 0.6 - (1 - d / 66) * 16, 24 + r() * 34, 0.34);
    }
  });
}

export class RideWorld {
  constructor(def, renderer, makeEffects) {
    this.def = def;
    this.scene = new THREE.Scene();
    this.effects = makeEffects(this.scene);
    this.confetti = this.effects.confetti;
    this.track = def.track();
    this.random = rng(def.theme.seed * 31);
    this.updaters = [];
    this.triggers = [];
    this.tmp = frame();
    this.tmp2 = frame();
    this.ground = null;
    this.audible = false;
    this.speedFactor = 1;
    this.orbit = 0;
    this.dusk = 0;
    this.grid = new Map();
    this.track.P.forEach((p, i) => {
      if (i % 3) return;
      const key = `${Math.floor(p.x / 16)},${Math.floor(p.z / 16)}`;
      if (!this.grid.has(key)) this.grid.set(key, []);
      this.grid.get(key).push(p);
    });
    const firstGlow = glowMaterials.length;
    this.buildSky(renderer);
    this.buildTrack();
    this.buildStations();
    this.train = new Train(def.theme);
    this.scene.add(this.train.group);
    this.renderer = renderer;
    if (def.theme.beads) beads(this, def.theme.beads);
    this.trail = def.theme.trail ? new Trail(this.scene, def.theme.trail, isTouch ? 260 : 460) : null;
    this.tail = new THREE.Vector3();
    def.build(this);
    // Après le décor : les galeries sont alors connues, on n'y met pas d'arches.
    if (def.theme.arch) arches(this, def.theme.arch);
    // Les matières lumineuses de ce monde suivent son heure à lui, pas celle du parc.
    this.glows = glowMaterials.splice(firstGlow);
    this.applyGlow();
    applyStyle(this.scene);
    this.duration = this.measure();
    this.reset();
  }

  // ---------- Ciel et lumières ----------
  buildSky(renderer) {
    const L = this.def.look;
    this.sky = makeSky(L);
    this.scene.add(this.sky.mesh);
    this.scene.environment = environmentOf(renderer, L);
    this.scene.environmentIntensity = L.env ?? 0.8;
    this.scene.fog = new THREE.Fog(L.fog, L.near, L.far);
    this.hemi = new THREE.HemisphereLight(L.hs, L.hg, L.hi);
    this.sun = new THREE.DirectionalLight(L.sun, L.sunI);
    this.sunDir = new THREE.Vector3(...(L.lightDir ?? L.dir)).normalize();
    this.sun.castShadow = true;
    const size = isTouch ? 1024 : 2048;
    this.sun.shadow.mapSize.set(size, size);
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -55;
    c.right = c.top = 55;
    c.near = 10;
    c.far = 360;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.06;
    this.scene.add(this.hemi, this.sun, this.sun.target);
  }

  // « Soirée » : la même scène, à la tombée de la nuit.
  setDusk(k) {
    if (Math.abs(k - this.dusk) < 0.001) return;
    this.dusk = k;
    const L = this.def.look;
    this.sky.uniforms.night.value = k * 0.85;
    this.sky.uniforms.stars.value = Math.max(L.stars ?? 0, L.rays ? 0 : k);
    this.sun.intensity = L.sunI * (1 - 0.72 * k);
    this.hemi.intensity = L.hi * (1 - 0.5 * k);
    this.scene.fog.color.set(L.fog).multiply(new THREE.Color(1 - 0.75 * k, 1 - 0.72 * k, 1 - 0.5 * k));
    this.scene.environmentIntensity = (L.env ?? 0.8) * (1 - 0.6 * k);
    this.applyGlow();
  }

  applyGlow() {
    const night = Math.max(this.def.look.glow ?? 0, this.dusk);
    for (const m of this.glows ?? []) m.emissiveIntensity = THREE.MathUtils.lerp(m.userData.glow[0], m.userData.glow[1], night);
  }

  // ---------- Voie et gares ----------
  buildTrack() {
    const t = this.track, th = this.def.theme;
    const railPair = mat(th.rail, { rough: 0.3, metal: 0.55, realColor: th.realRail });
    const spinePair = mat(th.spine, { rough: 0.35, metal: 0.55, realColor: th.realSpine });
    this.spinePair = spinePair;
    const tie = mergeGeometries([
      new THREE.BoxGeometry(1.34, 0.1, 0.16).translate(0, -0.08, 0),
      new THREE.BoxGeometry(0.1, 0.62, 0.1).rotateZ(0.8).translate(-0.27, -0.33, 0),
      new THREE.BoxGeometry(0.1, 0.62, 0.1).rotateZ(-0.8).translate(0.27, -0.33, 0),
    ]);
    const f = frame(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), x = new THREE.Vector3();
    for (let from = 0; from < t.length; from += 140) {
      const to = Math.min(t.length, from + 140);
      for (const ox of [-0.6, 0.6]) this.mesh(rail(t, from, to, ox, 0, 0.11), railPair);
      this.mesh(rail(t, from, to, 0, -0.55, 0.24, 9), spinePair);
      const n = Math.floor((to - from) / 1.3);
      const ties = new THREE.InstancedMesh(tie, spinePair[settings.style], n);
      ties.userData.pair = spinePair;
      for (let i = 0; i < n; i++) {
        sample(t, from + i * 1.3, f);
        q.setFromRotationMatrix(m.makeBasis(x.crossVectors(f.u, f.t), f.u, f.t));
        ties.setMatrixAt(i, m.compose(f.p, q, one));
      }
      ties.castShadow = ties.receiveShadow = true;
      this.scene.add(ties);
    }
    this.scene.add(trackDetails(t, spinePair.real));
  }

  buildStations() {
    const t = this.track, th = this.def.theme;
    const wood = mat('#f2b56b', { realColor: '#7a5a3c', rough: 0.85 });
    const post = mat('#fff7ef', { realColor: '#c8c0b4' });
    for (const [a, b, title] of [[0, 18, this.def.name], [t.length - 18, t.length, 'Terminus']]) {
      const p = sample(t, a + 1, frame()).p, q = sample(t, b - 3, frame()).p;
      const g = new THREE.Group();
      g.position.set((p.x + q.x) / 2, (p.y + q.y) / 2 - 3, (p.z + q.z) / 2);
      g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
      this.scene.add(g);
      const toon = new THREE.Group();
      toon.userData.toonOnly = true;
      g.add(toon, realStation(th.accent));
      for (const x of [-2.3, 2.3]) {
        mesh(new RoundedBoxGeometry(2.2, 2.9, 15, 2, 0.2), wood, { parent: toon, pos: [x, 1.45, 0] });
        for (const z of [-6.8, 0, 6.8]) mesh(new THREE.CylinderGeometry(0.17, 0.17, 4.4, 8), post, { parent: toon, pos: [x * 1.33, 5, z] });
      }
      for (const side of [-1, 1]) mesh(new THREE.BoxGeometry(4.1, 0.16, 15.4), mat(th.rail, { realColor: th.realRail }), { parent: toon, pos: [side * 1.9, 7.75, 0], rot: [0, 0, -side * 0.35] });
      const sign = new THREE.MeshBasicMaterial({ map: signCanvas(title, th.accent), transparent: true });
      for (const side of [-1, 1]) {
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.8), sign);
        plate.position.set(0, 9.1, side * 7.95);
        plate.rotation.y = side > 0 ? 0 : Math.PI;
        g.add(plate);
      }
    }
  }

  // ---------- Déroulement ----------
  measure() {
    let s = START, v = 0, time = 0;
    while (s < this.track.length - 6 && time < 900) {
      v = drive(this.track, s, v, 1 / 30, this.tmp);
      s += v / 30;
      time += 1 / 30;
    }
    return time;
  }

  reset() {
    this.s = START;
    this.v = 0;
    this.wait = 2.5;
    this.elapsed = 0;
    this.arrived = false;
    this.fade = 0;
    this.since = 0;
    this.clackT = 0;
    this.shot = null;
    this.trail?.clear();
    this.place(0, 0);
  }

  get speed() { return this.v; }
  get progress() { return clamp((this.s - START) / (this.track.length - 6 - START), 0, 1); }
  get zone() {
    let name = '';
    for (const z of this.def.zones) if (this.s >= (this.track.marks[z.mark] ?? 0) - 4) name = z.name;
    return this.arrived ? 'Terminus' : name;
  }

  at(s, out = frame()) { return sample(this.track, s, out); }

  place(dt, time) {
    this.train.place((s) => this.at(s, this.tmp), this.s, this.v, dt, time);
  }

  update(dt, time) {
    const length = this.track.length;
    this.since += dt;
    this.fade = Math.max(0, 1 - this.since / 1.2);
    let moved = dt * this.speedFactor;
    if (this.wait > 0) {
      this.wait -= dt;
      this.v = 0;
      moved = 0;
      if (this.arrived) {
        this.fade = Math.max(this.fade, 1 - this.wait / 1.4);
        if (this.wait <= 0) {
          this.reset();
          this.onRestart?.();
        }
      }
    }
    const prev = this.s;
    while (moved > 0 && !this.arrived) {
      const h = Math.min(moved, 1 / 60);
      moved -= h;
      this.v = drive(this.track, this.s, this.v, h, this.tmp);
      this.s += this.v * h;
      this.elapsed += h;
      if (this.s >= length - 6) {
        this.s = length - 6;
        this.v = 0;
        this.arrived = true;
        this.wait = 9;
        this.onArrive?.();
      }
    }
    if (this.audible && this.v > 0 && this.track.F[this.at(this.s, this.tmp).i] === FLAG.LIFT) {
      this.clackT -= dt;
      if (this.clackT <= 0) {
        this.clackT = 0.17;
        sound.clack();
      }
    }
    for (const trig of this.triggers) if (prev < trig.s && this.s >= trig.s) trig.run(this.at(trig.s, this.tmp2).p.clone());
    this.place(dt, time);
    this.sky.uniforms.time.value = time;
    const focus = this.at(this.s, this.tmp2).p;
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sunDir, 150);
    for (const fn of this.updaters) fn(dt, time, this);
    this.sparkle(dt);
  }

  // La traînée sort de l'arrière du train ; la vapeur, elle, de la cheminée de la locomotive.
  sparkle(dt) {
    if (!this.trail) return;
    const kind = this.def.theme.trail;
    const smoke = kind === 'vapeur' && this.view !== 'bord';
    if (smoke) {
      const head = this.train.cars[0].car;
      this.tail.set(0, 1.75, 1.85).applyQuaternion(head.quaternion).add(head.position);
    } else {
      const f = this.at(this.s - (CARS - 1) * CAR_GAP - 1.6, this.tmp2);
      this.tail.copy(f.p).addScaledVector(f.u, 0.6);
    }
    // Les bulles n'existent que sous l'eau.
    const rate = kind === 'bulles' && this.tail.y > -0.5 ? 0 : 14 + this.v * (smoke ? 2.2 : 5.5);
    this.trail.update(dt, this.tail, rate);
  }

  // Après le placement de la caméra : ciel et particules la suivent.
  follow(camera, dt, time) {
    this.sky.mesh.position.copy(camera.position);
    this.trail?.resize(this.renderer.domElement.height, camera.fov);
    for (const p of this.particleSets ?? []) p(camera.position, dt, time);
    this.onCamera?.(camera.position, dt, time);
  }

  // Hauteur d'un relief qui accompagne la voie : « below » mètres plus bas près d'elle, « base » au loin.
  contour(x, z, below, base, radius = 34) {
    let sum = 0, weight = 0;
    const n = Math.ceil((radius * 2.2) / 16);
    for (let dx = -n; dx <= n; dx++) {
      for (let dz = -n; dz <= n; dz++) {
        for (const p of this.grid.get(`${Math.floor(x / 16) + dx},${Math.floor(z / 16) + dz}`) ?? []) {
          const k = Math.exp(-((p.x - x) ** 2 + (p.z - z) ** 2) / (radius * radius));
          sum += k * (p.y - below);
          weight += k;
        }
      }
    }
    const near = Math.min(1, weight * 2.5);
    return weight > 1e-6 ? (sum / weight) * near + base * (1 - near) : base;
  }

  // ---------- Caméras ----------
  lift(pos, margin = 1.8) {
    if (this.ground) pos.y = Math.max(pos.y, this.ground(pos.x, pos.z) + margin);
    return pos;
  }

  // « seat » : 0 pour le premier joueur, 1 pour son voisin, -1 pour une vue commune aux deux.
  cameraPose(view, out, time, dt, look, seat = 0) {
    this.view = view;
    out.up.copy(UP);
    out.cut = false;
    // Dans une grotte ou une galerie, les vues extérieures suivent le train de l'intérieur.
    const closed = view !== 'bord' && this.inside(this.s - 4);
    this.wasClosed ??= [];
    if (view !== 'bord' && closed !== Boolean(this.wasClosed[seat])) out.cut = true;
    this.wasClosed[seat] = closed;
    if (closed) {
      this.shot = null;
      const back = this.at(this.s - 17, this.tmp2);
      out.pos.copy(back.p).addScaledVector(back.u, 2.7);
      out.pos.x += look.yaw * 0.8;
      this.at(this.s - 2, this.tmp2);
      out.target.copy(this.tmp2.p).addScaledVector(this.tmp2.u, 1);
      this.gaze(out.target, 1);
      out.fov = 66;
      out.stiff = 14;
      return out;
    }
    if (view === 'bord' && settings.style === 'real') {
      if (seat !== 1) this.train.povFrame = true;
      if (seat !== 0) this.train.povFrame2 = true;
      const f = this.at(this.s, this.tmp2);
      const side = new THREE.Vector3().crossVectors(f.u, f.t).normalize();
      out.pos.copy(f.p).addScaledVector(f.u, 1.72).addScaledVector(f.t, -0.3).addScaledVector(side, seat < 0 ? 0 : seat ? -0.3 : 0.3);
      out.target.copy(out.pos).addScaledVector(f.t, 8).addScaledVector(f.u, -1.7);
      this.glance(out);
      out.up.copy(f.u);
      if (reducedMotion) steady(out.up, f.t);
      out.fov = 74 + (reducedMotion ? 0 : Math.min(20, this.v * 0.7));
      out.stiff = 1000;
    } else if (view === 'bord') {
      const f = this.at(this.s + 0.25, this.tmp2);
      out.pos.copy(f.p).addScaledVector(f.u, 2.3);
      if (seat) out.pos.addScaledVector(new THREE.Vector3().crossVectors(f.u, f.t).normalize(), seat < 0 ? -0.25 : -0.5);
      out.target.copy(out.pos).addScaledVector(f.t, 8).addScaledVector(f.u, -1.3);
      this.glance(out);
      out.up.copy(f.u);
      if (reducedMotion) steady(out.up, f.t);
      out.fov = 72 + (reducedMotion ? 0 : Math.min(20, this.v * 0.7));
      out.stiff = 60;
    } else if (view === 'suivi') {
      const back = this.at(this.s - 15, this.tmp2);
      const side = new THREE.Vector3().crossVectors(UP, back.t).setY(0).normalize();
      // Près d'un monument, la caméra se place de l'autre côté pour le garder dans le cadre.
      const seen = this.admired(this.s);
      const flip = seen && side.dot(seen.point.clone().sub(back.p)) > 0 ? -1 : 1;
      const offset = back.p.clone().addScaledVector(side, 3.5 * flip * (seen ? 1 + seen.k : 1));
      offset.y += 5;
      this.at(this.s - 2, this.tmp2);
      out.target.copy(this.tmp2.p).add(new THREE.Vector3(0, 1.2, 0));
      this.gaze(out.target, 0.8);
      out.pos.copy(offset).sub(out.target).applyAxisAngle(UP, look.yaw).add(out.target);
      out.pos.y += look.pitch * 12;
      this.lift(out.pos);
      out.fov = 60;
      out.stiff = 5;
    } else if (view === 'cinema') {
      this.director(out, time, dt);
      this.gaze(out.target, 0.7);
      // Le changement de plan doit être franc pour chacun de ceux qui le regardent.
      this.seen ??= [];
      if (this.seen[seat] !== this.shot) out.cut = true;
      this.seen[seat] = this.shot;
    }
    else {
      const a = time * 0.07 + this.orbit + 0.8;
      const d = 30 * (innerWidth < innerHeight ? 1.35 : 1);
      const p = this.at(this.s - 4, this.tmp2).p;
      out.target.set(p.x, p.y + 1, p.z);
      this.gaze(out.target, 0.5);
      out.pos.set(p.x + Math.cos(a) * d, p.y + 9 + look.pitch * 25, p.z + Math.sin(a) * d);
      this.lift(out.pos, 2.5);
      out.fov = 58;
      out.stiff = 4;
    }
    // Dans une galerie, la caméra suit la voie : les monuments ne la repoussent pas.
    if (view !== 'bord' && this.masses && !this.inside(this.s)) this.outside(out.pos);
    return out;
  }

  // « Admirer » : entre deux distances, les caméras se tournent vers un point remarquable.
  admire(from, to, point, k = 0.45) { (this.admires ??= []).push({ from, to, point: new THREE.Vector3(...point), k }); }
  admired(s) {
    for (const a of this.admires ?? []) {
      const fade = Math.min(1, (s - a.from) / 14, (a.to - s) / 14);
      if (fade > 0) return { point: a.point, k: a.k * fade };
    }
    return null;
  }
  gaze(target, share) {
    const seen = this.admired(this.s);
    if (seen) target.lerp(seen.point, seen.k * share);
  }
  // À bord, la tête se tourne un peu vers ce qu'il faut voir, sans quitter la voie des yeux.
  glance(out) {
    const seen = this.admired(this.s);
    if (!seen) return;
    const reach = out.target.distanceTo(out.pos);
    const toward = seen.point.clone().sub(out.pos).setLength(reach).add(out.pos);
    out.target.lerp(toward, seen.k * 0.6).sub(out.pos).setLength(reach).add(out.pos);
  }

  // Les monuments : la caméra extérieure les contourne au lieu d'entrer dans la pierre.
  mass(x, z, r, top) { (this.masses ??= []).push({ x, z, r, top }); }
  outside(pos) {
    for (const m of this.masses) {
      if (m.push) { m.push(pos); continue; }
      const d = Math.hypot(pos.x - m.x, pos.z - m.z);
      if (d >= m.r || pos.y >= m.top) continue;
      // On sort par le plus court : par le côté ou par le dessus.
      if (m.top - pos.y < m.r - d) pos.y = m.top;
      else {
        const k = m.r / Math.max(d, 0.01);
        pos.x = m.x + (pos.x - m.x) * k;
        pos.z = m.z + (pos.z - m.z) * k;
      }
    }
  }

  inside(s) {
    return !!this.galleries?.some(([a, b]) => s > a - 4 && s < b + 8);
  }

  // La caméra « cinéma » change de plan toutes les quelques secondes.
  director(out, time, dt, tries = 0) {
    const KINDS = ['passage', 'cote', 'face', 'large', 'passage', 'haut'];
    let shot = this.shot;
    if (!shot || shot.t > shot.length || (shot.kind === 'passage' && this.s - shot.s > 34)) {
      this.shotIndex = ((this.shotIndex ?? -1) + 1) % KINDS.length;
      // Après trois plans bouchés, on revient près de la voie, où la vue est toujours dégagée.
      const kind = tries < 3 ? KINDS[this.shotIndex] : 'proche';
      shot = this.shot = { kind, t: 0, s: this.s, length: kind === 'passage' ? 7 : 6.5, side: this.shotIndex % 2 ? 1 : -1 };
      if (kind === 'passage') {
        const ahead = Math.min(this.track.length - 1, this.s + Math.max(14, this.v * 2));
        const f = this.at(ahead, this.tmp2);
        const side = new THREE.Vector3().crossVectors(UP, f.t).setY(0).normalize();
        shot.pos = f.p.clone().addScaledVector(side, shot.side * 9);
        shot.pos.y += 2.5;
        this.lift(shot.pos);
      }
      out.cut = true;
    }
    shot.t += dt;
    const f = this.at(this.s - 4, this.tmp2);
    const p = f.p;
    const flat = new THREE.Vector3(f.t.x, 0, f.t.z);
    if (flat.lengthSq() < 0.01) flat.set(0, 0, 1);
    flat.normalize();
    const side = new THREE.Vector3().crossVectors(UP, flat);
    out.target.set(p.x, p.y + 1.2, p.z);
    out.fov = 56;
    out.stiff = 6;
    if (shot.kind === 'passage') {
      out.pos.copy(shot.pos);
      out.fov = clamp(2 * THREE.MathUtils.radToDeg(Math.atan(8 / Math.max(1, shot.pos.distanceTo(p)))), 30, 68);
    } else if (shot.kind === 'cote') {
      out.pos.copy(p).addScaledVector(side, shot.side * 12).addScaledVector(flat, -3 + shot.t * 0.8);
      out.pos.y += 3;
    } else if (shot.kind === 'face') {
      out.pos.copy(p).addScaledVector(flat, 17).addScaledVector(side, shot.side * 3);
      out.pos.y += 3.5;
      out.fov = 50;
    } else if (shot.kind === 'proche') {
      const back = this.at(this.s - 17, this.tmp2);
      out.pos.copy(back.p).addScaledVector(back.u, 4);
    } else if (shot.kind === 'large') {
      out.pos.copy(p).addScaledVector(side, shot.side * 34).addScaledVector(flat, -14);
      out.pos.y += 13;
      out.stiff = 2;
    } else {
      out.pos.copy(p).addScaledVector(flat, -18);
      out.pos.y += 20;
      out.target.addScaledVector(flat, 16);
      out.stiff = 2.5;
    }
    this.lift(out.pos);
    // Dans les merveilles, les monuments et les arbres sont grands : un plan bouché ne reste pas.
    if (this.def.merveille && shot.kind !== 'proche' && (shot.check || shot.t >= (shot.look ?? 0))) {
      // Au changement de plan, on vérifie tout de suite ; ensuite, un rayon par image.
      const first = shot.look === undefined;
      shot.check ??= this.sightlines(out.target.clone(), out.pos.clone());
      let step = shot.check.next();
      while (first && !step.done) step = shot.check.next();
      if (!step.done) return;
      shot.check = null;
      shot.look = shot.t + 0.4;
      shot.bad = step.value ? (shot.bad ?? 0) + 1 : 0;
      if (shot.bad && (first || shot.bad > 1)) {
        this.shot = null;
        this.director(out, time, dt, tries + 1);
      }
    }
  }
  // Le plan est-il bouché ? Soit un obstacle proche occupe le premier plan, soit les trois visées
  // vers le train (centre, gauche, droite) sont toutes arrêtées.
  *sightlines(target, pos) {
    if (!this.occluders) {
      this.occluders = [];
      this.scene.traverse((o) => {
        if (!o.isMesh || o.material.transparent) return;
        for (let up = o; up; up = up.parent) if (up === this.train.group) return;
        const geo = o.geometry;
        // Les très grands maillages coûteraient trop cher : le relief est vérifié à part.
        if ((geo.index ?? geo.attributes.position).count >= 60000) return;
        // Ce qui est tout petit ne masque rien.
        if (!o.isInstancedMesh) {
          if (!geo.boundingSphere) geo.computeBoundingSphere();
          if (geo.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < 1.2) return;
        }
        this.occluders.push(o);
      });
      this.ray = new THREE.Raycaster();
    }
    const from = new THREE.Vector3(), dir = new THREE.Vector3();
    const view = new THREE.Vector3().subVectors(target, pos).normalize();
    for (const turn of [0, -0.3, 0.3]) {
      this.ray.set(pos, dir.copy(view).applyAxisAngle(UP, turn));
      this.ray.near = 0.1;
      this.ray.far = Math.min(6, pos.distanceTo(target) - 4);
      if (this.ray.intersectObjects(this.occluders, false).length) return true;
      yield;
    }
    const across = new THREE.Vector3().subVectors(pos, target).cross(UP).normalize();
    for (const shift of [0, -2, 2]) {
      from.copy(target).addScaledVector(across, shift);
      dir.subVectors(pos, from);
      const far = dir.length();
      dir.divideScalar(far);
      let hit = false;
      if (this.ground) {
        for (let k = 1; k < 10 && !hit; k++) {
          const d = (far * k) / 10;
          hit = this.ground(from.x + dir.x * d, from.z + dir.z * d) > from.y + dir.y * d + 0.5;
        }
      }
      if (!hit) {
        this.ray.set(from, dir);
        this.ray.near = 4;
        this.ray.far = far;
        hit = this.ray.intersectObjects(this.occluders, false).length > 0;
      }
      if (!hit) return false;
      yield;
    }
    return true;
  }

  // ---------- Outils de décor ----------
  rand(a, b) { return a + this.random() * (b - a); }
  pick(list) { return list[Math.floor(this.random() * list.length)]; }
  add(...objects) { this.scene.add(...objects); return objects[0]; }
  mesh(geo, pair, o = {}) { return mesh(geo, pair, { parent: this.scene, ...o }); }
  animate(fn) { this.updaters.push(fn); }
  on(s, run) { this.triggers.push({ s, run }); }

  // Distance parcourue à un repère du tracé, éventuellement décalée.
  mark(name, plus = 0) {
    if (!(name in this.track.marks)) throw new Error(`repère inconnu : ${name}`);
    return this.track.marks[name] + plus;
  }

  // Point situé à côté de la voie : « side » vers la gauche, « up » vers le haut.
  beside(s, side = 0, up = 0) {
    const f = this.at(s, this.tmp2);
    const l = new THREE.Vector3(f.t.z, 0, -f.t.x);
    if (l.lengthSq() < 0.01) l.set(1, 0, 0);
    l.normalize();
    const p = f.p.clone().addScaledVector(l, side);
    p.y += up;
    return p;
  }

  heading(s) {
    const f = this.at(s, this.tmp2);
    return Math.atan2(f.t.x, f.t.z);
  }

  // Rien à moins de r mètres de la voie ?
  clear(x, y, z, r) {
    const n = Math.ceil(r / 16);
    for (let dx = -n; dx <= n; dx++) {
      for (let dz = -n; dz <= n; dz++) {
        for (const p of this.grid.get(`${Math.floor(x / 16) + dx},${Math.floor(z / 16) + dz}`) ?? []) {
          if ((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < r * r) return false;
        }
      }
    }
    return true;
  }

  // Hauteur la plus basse de la voie à moins de r mètres à l'horizontale (ou null).
  nearestFlat(x, z, r) {
    const n = Math.ceil(r / 16);
    let low = null;
    for (let dx = -n; dx <= n; dx++) {
      for (let dz = -n; dz <= n; dz++) {
        for (const p of this.grid.get(`${Math.floor(x / 16) + dx},${Math.floor(z / 16) + dz}`) ?? []) {
          if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r && (low === null || p.y < low)) low = p.y;
        }
      }
    }
    return low;
  }

  // Positions réparties le long du voyage, de part et d'autre, jamais sur les rails.
  along(count, { from = 0, to = this.track.length, near = 8, far = 60, gap = near, onGround = true, up = [0, 0], tries = 3 } = {}) {
    const out = [];
    for (let i = 0; i < count * tries && out.length < count; i++) {
      const s = this.rand(from, to);
      const side = (this.random() < 0.5 ? -1 : 1) * (near + Math.pow(this.random(), 1.3) * (far - near));
      const p = this.beside(s, side, this.rand(...up));
      if (onGround && this.ground) p.y = this.ground(p.x, p.z) + this.rand(...up);
      if (!this.clear(p.x, p.y, p.z, gap)) continue;
      out.push(p);
    }
    return out;
  }

  // Objets répétés, découpés en secteurs pour ne dessiner que ceux qu'on voit.
  scatter(geo, pair, items, { sector = 180, cast = true, receive = true, outline = 0 } = {}) {
    const groups = new Map();
    for (const it of items) {
      const key = `${Math.floor(it.x / sector)},${Math.floor(it.z / sector)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(it);
    }
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const meshes = [];
    for (const list of groups.values()) {
      const im = new THREE.InstancedMesh(geo, pair.isMaterial ? pair : pair[settings.style], list.length);
      if (!pair.isMaterial) im.userData.pair = pair;
      list.forEach((it, i) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
        const s = it.s ?? 1;
        dummy.scale.set(it.sx ?? s, it.sy ?? s, it.sz ?? s);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (it.c) im.setColorAt(i, color.set(it.c));
      });
      im.castShadow = cast;
      im.receiveShadow = receive;
      im.computeBoundingSphere();
      this.scene.add(im);
      meshes.push(im);
    }
    return meshes;
  }

  // Terrain : relief du décor, entaillé là où la voie passe.
  terrain({ height, color, cell = 7, clearance = 3.5, flat = 6, slope = 0.8, margin = 110, rough = 0.96, carve = true }) {
    const xs = this.track.P.map((p) => p.x), zs = this.track.P.map((p) => p.z);
    const axis = (lo, hi) => {
      const list = [];
      for (let v = lo - margin; v <= hi + margin; v += cell) list.push(v);
      // Au loin, des mailles de plus en plus larges jusqu'à l'horizon.
      for (let step = cell * 2, k = 0; k < 8; k++, step *= 1.45) {
        list.unshift(list[0] - step);
        list.push(list[list.length - 1] + step);
      }
      return list;
    };
    const X = axis(Math.min(...xs), Math.max(...xs)), Z = axis(Math.min(...zs), Math.max(...zs));
    const ground = (x, z) => {
      let h = height(x, z);
      if (!carve) return h;
      const reach = flat + 48;
      const n = Math.ceil(reach / 16);
      for (let dx = -n; dx <= n; dx++) {
        for (let dz = -n; dz <= n; dz++) {
          for (const p of this.grid.get(`${Math.floor(x / 16) + dx},${Math.floor(z / 16) + dz}`) ?? []) {
            const d = Math.hypot(p.x - x, p.z - z);
            if (d > reach) continue;
            const limit = p.y - clearance + Math.max(0, d - flat) * slope;
            if (limit < h) h = limit;
          }
        }
      }
      return h;
    };
    const W = X.length, H = Z.length;
    const heights = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) heights[j * W + i] = ground(X[i], Z[j]);
    const normal = new Float32Array(W * H * 3);
    const colors = new Float32Array(W * H * 3);
    const n = new THREE.Vector3(), c = new THREE.Color();
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const a = Math.max(0, i - 1), b = Math.min(W - 1, i + 1), d = Math.max(0, j - 1), e = Math.min(H - 1, j + 1);
        n.set((heights[j * W + a] - heights[j * W + b]) / (X[b] - X[a]), 1, (heights[d * W + i] - heights[e * W + i]) / (Z[e] - Z[d])).normalize();
        n.toArray(normal, (j * W + i) * 3);
        color(c, X[i], heights[j * W + i], Z[j], n.y);
        c.toArray(colors, (j * W + i) * 3);
      }
    }
    const pair = mat('#ffffff', { vertexColors: true, map: grainTexture(), realColor: '#ffffff', rough });
    const BLOCK = 28;
    for (let bj = 0; bj < H - 1; bj += BLOCK) {
      for (let bi = 0; bi < W - 1; bi += BLOCK) {
        const w = Math.min(BLOCK, W - 1 - bi) + 1, h = Math.min(BLOCK, H - 1 - bj) + 1;
        const pos = new Float32Array(w * h * 3), nor = new Float32Array(w * h * 3), col = new Float32Array(w * h * 3), uv = new Float32Array(w * h * 2), idx = [];
        for (let j = 0; j < h; j++) {
          for (let i = 0; i < w; i++) {
            const g = (bj + j) * W + bi + i, v = j * w + i;
            pos.set([X[bi + i], heights[g], Z[bj + j]], v * 3);
            nor.set(normal.subarray(g * 3, g * 3 + 3), v * 3);
            col.set(colors.subarray(g * 3, g * 3 + 3), v * 3);
            uv.set([X[bi + i] / 8, Z[bj + j] / 8], v * 2);
            if (i < w - 1 && j < h - 1) idx.push(v, v + w, v + 1, v + 1, v + w, v + w + 1);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geo.setIndex(idx);
        this.mesh(geo, pair, { cast: false });
      }
    }
    // La hauteur du sol tel qu'on le voit : celle du maillage, et non de la formule. C'est là qu'il faut
    // poser arbres, maisons et rochers, faute de quoi ils flottent là où la voie a entaillé le relief.
    const cellAt = (list, v) => {
      let lo = 0, hi = list.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (list[mid] <= v) lo = mid;
        else hi = mid;
      }
      return lo;
    };
    const surface = (x, z) => {
      const i = cellAt(X, x), j = cellAt(Z, z);
      const u = clamp((x - X[i]) / (X[i + 1] - X[i]), 0, 1), v = clamp((z - Z[j]) / (Z[j + 1] - Z[j]), 0, 1);
      const a = heights[j * W + i], b = heights[j * W + i + 1], c = heights[(j + 1) * W + i], d = heights[(j + 1) * W + i + 1];
      // Chaque maille est coupée en deux triangles, comme ci-dessus.
      return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
    };
    this.ground = surface;
    this.terrainPair = pair;
    return surface;
  }

  // Point voisin de la voie, repoussé jusqu'à rester à « gap » mètres de tout le tracé.
  away(s, side, up, gap) {
    const c = this.beside(s, side, up);
    for (let pass = 0; pass < 40; pass++) {
      let best = Infinity, near = null;
      for (let i = 0; i < this.track.N; i += 6) {
        const d = c.distanceToSquared(this.track.P[i]);
        if (d < best) (best = d), (near = this.track.P[i]);
      }
      const short = gap - Math.sqrt(best);
      if (short <= 0.5) break;
      c.add(c.clone().sub(near).normalize().multiplyScalar(short + 1));
    }
    return c;
  }

  // Liserés lumineux le long de la voie.
  neon(color, { from = 0, to = this.track.length, offsets = [[-0.78, -0.1], [0.78, -0.1]], radius = 0.045, glow = [2.4, 2.8] } = {}) {
    const pair = mat(color, { glow, realColor: color });
    for (let s = from; s < to; s += 140) {
      for (const [ox, oy] of offsets) this.mesh(rail(this.track, s, Math.min(to, s + 140), ox, oy, radius, 5), pair, { cast: false, receive: false });
    }
  }

  // Piliers jusqu'au sol, là où la voie est en l'air.
  supports({ color = '#fff0f6', real = '#b9b6b0', base = null, every = 9, from = 20, to = this.track.length - 20 } = {}) {
    const posts = [], feet = [];
    const low = (s) => {
      const f = this.at(s, this.tmp2);
      if (f.u.y < 0.55) return;
      const p = f.p;
      const floor = base ?? this.ground(p.x, p.z);
      const h = p.y - 0.65 - floor;
      if (h < 1.2 || h > 75) return;
      // Pas de pilier à travers un autre morceau de voie.
      if (this.track.P.some((q) => q.y < p.y - 2.5 && Math.abs(q.x - p.x) < 1.7 && Math.abs(q.z - p.z) < 1.7)) return;
      posts.push({ x: p.x, y: floor - 0.5, z: p.z, sx: 1, sy: h + 0.5, sz: 1 });
      feet.push({ x: p.x, y: floor + 0.1, z: p.z });
    };
    for (let s = from; s < to; s += every) low(s);
    const pair = mat(color, { rough: 0.45, metal: 0.4, realColor: real });
    this.scatter(new THREE.CylinderGeometry(0.2, 0.28, 1, 10).translate(0, 0.5, 0), pair, posts);
    this.scatter(new THREE.CylinderGeometry(0.55, 0.7, 0.4, 10), mat('#c9c2e8', { realColor: '#8b857c' }), feet);
  }

  // Confettis lancés des deux côtés de la voie, sans passer devant les yeux.
  party(s, width, count, speed, size, color) {
    const f = this.at(s);
    const right = new THREE.Vector3().crossVectors(f.t, f.u).normalize();
    for (const side of [-1, 1]) this.effects.confetti.burst(f.p.clone().addScaledVector(right, side * width).addScaledVector(f.u, 1.6), count, speed, size, color);
  }

  // Anneaux colorés que le train traverse.
  hoops(distances, colors, { radius = 3.3, thickness = 0.24, confetti = true, glow = [0.5, 1.6] } = {}) {
    distances.forEach((s, k) => {
      const f = this.at(s);
      const color = colors[k % colors.length];
      const ring = this.mesh(new THREE.TorusGeometry(radius, thickness, 10, 56), mat(color, { glow, rough: 0.3 }), { cast: false });
      ring.position.copy(f.p).addScaledVector(f.u, 0.9);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.t);
      this.on(s, (p) => {
        if (confetti) this.party(s, radius * 1.15, 22, 4, 0.7, color);
        if (this.audible) sound.note(4 + (k % 8), 0.14);
      });
    });
  }

  // Galerie autour de la voie : grotte, tunnel de verre, mine.
  tunnel(from, to, pair, { radius = 4.2, lift = 1.3, bumps = 0.3, sides = 18, step = 2.5, floor = -10, enclosed = true } = {}) {
    if (enclosed) (this.galleries ||= []).push([from, to]);
    const steps = Math.ceil((to - from) / step);
    const pos = [], uv = [], idx = [];
    const f = frame();
    for (let k = 0; k <= steps; k++) {
      const s = from + ((to - from) * k) / steps;
      sample(this.track, s, f);
      const side = new THREE.Vector3().crossVectors(UP, f.t).setY(0).normalize();
      const up = new THREE.Vector3().crossVectors(f.t, side).normalize();
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        const c = Math.cos(a), sn = Math.sin(a);
        const wobble = 1 + (noise3((j % sides) * 0.9, s * 0.16, 2) - 0.5) * bumps * 2;
        const r = radius * wobble;
        const x = f.p.x + side.x * c * r + up.x * sn * r;
        const y = f.p.y + lift + Math.max(floor, up.y * sn * r + side.y * c * r);
        const z = f.p.z + side.z * c * r + up.z * sn * r;
        pos.push(x, y, z);
        uv.push((j / sides) * 6, s / 6);
        if (k < steps && j < sides) {
          const a0 = k * (sides + 1) + j, b0 = a0 + sides + 1;
          idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return this.mesh(g, pair, { cast: false });
  }

  // Grandes taches douces toujours face à la caméra : mers de nuages, fumées, halos.
  billboards(items, { texture = puffTexture(), color = '#ffffff', shade = '#9fb4d0', opacity = 0.9, additive = false, fog = true } = {}) {
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    g.setAttribute('uv', base.attributes.uv);
    const offset = new Float32Array(items.length * 3), size = new Float32Array(items.length * 2), tint = new Float32Array(items.length * 3);
    const c = new THREE.Color(), white = new THREE.Color(color);
    items.forEach((it, i) => {
      offset.set([it.x, it.y, it.z], i * 3);
      size.set([it.w ?? it.s, it.h ?? (it.w ?? it.s) * 0.62], i * 2);
      (it.c ? c.set(it.c) : white).toArray(tint, i * 3);
    });
    g.setAttribute('offset', new THREE.InstancedBufferAttribute(offset, 3));
    g.setAttribute('size', new THREE.InstancedBufferAttribute(size, 2));
    g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
    g.instanceCount = items.length;
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, shade: { value: new THREE.Color(shade) }, opacity: { value: opacity } }]),
      vertexShader: `
        attribute vec3 offset, tint;
        attribute vec2 size;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vNear;
        #include <fog_pars_vertex>
        void main() {
          vUv = uv;
          vTint = tint;
          vec4 mvPosition = modelViewMatrix * vec4(offset, 1.0);
          mvPosition.xy += position.xy * size;
          vNear = smoothstep(2.0, 14.0 + size.x * 0.2, -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform sampler2D map;
        uniform vec3 shade;
        uniform float opacity;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vNear;
        #include <fog_pars_fragment>
        void main() {
          float a = texture2D(map, vUv).a * opacity * vNear;
          if (a < 0.01) discard;
          gl_FragColor = vec4(mix(shade, vTint, smoothstep(0.18, 0.72, vUv.y)), a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    material.uniforms.map.value = texture;
    const m = new THREE.Mesh(g, material);
    m.frustumCulled = false;
    this.scene.add(m);
    return m;
  }

  // Particules autour de la caméra : neige, bulles, lucioles, braises, poussières d'étoiles.
  particles({ count = 600, box = 40, color = '#ffffff', size = 0.16, fall = 0, drift = [0, 0], sway = 0.4, opacity = 0.9, additive = false }) {
    const pos = new Float32Array(count * 3);
    const items = Array.from({ length: count }, () => ({ x: this.rand(0, box), y: this.rand(0, box), z: this.rand(0, box), ph: this.rand(0, 6.3), k: this.rand(0.5, 1.5) }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const material = new THREE.PointsMaterial({ size, map: puffTexture(9, true), color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !additive });
    const points = new THREE.Points(g, material);
    points.frustumCulled = false;
    this.scene.add(points);
    const wrap = (v, c) => c - box / 2 + ((((v - c) % box) + box * 1.5) % box);
    (this.particleSets ??= []).push((cam, dt, time) => {
      items.forEach((it, i) => {
        it.y -= fall * it.k * dt;
        it.x += drift[0] * it.k * dt;
        it.z += drift[1] * it.k * dt;
        pos[i * 3] = wrap(it.x + Math.sin(time * it.k + it.ph) * sway, cam.x);
        pos[i * 3 + 1] = wrap(it.y + Math.sin(time * 0.7 * it.k + it.ph * 2) * sway * 0.5, cam.y);
        pos[i * 3 + 2] = wrap(it.z + Math.cos(time * 0.8 * it.k + it.ph) * sway, cam.z);
      });
      g.attributes.position.needsUpdate = true;
    });
    return points;
  }

  dispose() {
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      const u = o.userData;
      for (const m of u.pair ? [u.pair.toon, u.pair.real] : [o.material].flat()) {
        if (!m) continue;
        m.map?.dispose();
        m.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.sun.shadow.map?.dispose();
    forgetLeaves();
  }
}

function signCanvas(text, edge) {
  return canvasTexture(768, 192, (g, w, h) => {
    g.fillStyle = edge;
    g.beginPath();
    g.roundRect(0, 0, w, h, 56);
    g.fill();
    g.fillStyle = '#fff7ef';
    g.beginPath();
    g.roundRect(14, 14, w - 28, h - 28, 44);
    g.fill();
    g.fillStyle = '#1d2150';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 84;
    do {
      g.font = `700 ${size}px "Figtree", system-ui, sans-serif`;
      size -= 2;
    } while (g.measureText(text).width > w - 80);
    g.fillText(text, w / 2, h / 2 + 4);
  });
}
