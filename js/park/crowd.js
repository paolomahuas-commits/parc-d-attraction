// Les visiteurs du parc : de petits personnages légers qui se promènent, regardent les stands et saluent.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, settings, rng } from '../core.js';
import { body, meet, word } from './physics.js';

const rand = rng(404);
const pick = (a) => a[Math.floor(rand() * a.length)];
const SKINS = ['#f8d0b0', '#eab48c', '#c98d66', '#a66e48', '#7a4c32'];
const HAIRS = ['#2a1a14', '#5a3420', '#a8662c', '#e3b454', '#8a2f1a', '#d9d9de'];
const TOPS = ['#e2475f', '#3f9bd8', '#f2b42c', '#22b39a', '#7c5cd6', '#ff7a45', '#ff7ab8', '#f4f1ea', '#3f7a4a'];
const PANTS = ['#2a4f76', '#2b2b33', '#7a5a3a', '#c0405a', '#4f7a3a', '#d8cdb8'];
const SHOES = ['#2b2b33', '#e2475f', '#f4f1ea', '#3f7fd8'];

// Tous les visiteurs, pour leurs ombres, leurs parapluies et leurs bonnets.
export const everyone = [];
let pair = null;
const tint = (geo, color) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(color);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const solid = (parts, cast = false) => {
  pair ??= mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.8 });
  const m = new THREE.Mesh(mergeGeometries(parts.map(([g, c]) => tint(g, c))), pair[settings.style]);
  m.userData.pair = pair;
  m.castShadow = cast;
  return m;
};
// Les petits détails du visage se contentent de peu de facettes.
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, r < 0.1 ? 7 : 14, r < 0.1 ? 5 : 10).scale(sx, sy, sz).translate(x, y, z);
const capsule = (r, l, x, y, z) => new THREE.CapsuleGeometry(r, l, 4, 10).translate(x, y, z);

function head(skin, hair, eyes) {
  const style = Math.floor(rand() * 4);
  const list = [
    [ball(0.21, 0, 1.56, 0, 1, 1.05, 1), skin],
    [ball(0.04, -0.21, 1.55, 0, 0.6, 1, 0.8), skin], [ball(0.04, 0.21, 1.55, 0, 0.6, 1, 0.8), skin],
    [ball(0.032, 0, 1.53, 0.208), skin],
    [new THREE.SphereGeometry(0.228, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateX(-0.42).translate(0, 1.585, -0.01), hair],
    [new THREE.TorusGeometry(0.055, 0.011, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.49, 0.197), '#7a3030'],
  ];
  for (const x of [-0.075, 0.075]) {
    list.push([ball(0.042, x, 1.585, 0.18, 1, 1.15, 0.6), '#ffffff'], [ball(0.024, x, 1.583, 0.206), eyes], [ball(0.009, x + 0.008, 1.596, 0.227), '#ffffff']);
    list.push([new THREE.BoxGeometry(0.07, 0.014, 0.012).translate(x, 1.65, 0.195), hair]);
  }
  if (style === 1) list.push([ball(0.19, 0, 1.45, -0.11, 1.05, 1.25, 0.6), hair]); // cheveux longs
  if (style === 2) for (const x of [-0.16, 0.16]) list.push([ball(0.09, x, 1.76, -0.04), hair]); // chignons
  if (style === 3) {
    const cap = pick(TOPS);
    list.push([new THREE.SphereGeometry(0.235, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.42).rotateX(-0.2).translate(0, 1.61, 0), cap],
      [new RoundedBoxGeometry(0.2, 0.03, 0.16, 2, 0.012).translate(0, 1.7, 0.24), cap]);
  }
  return list;
}

export class Visitor {
  constructor(parent, { scale = null } = {}) {
    const skin = pick(SKINS), hair = pick(HAIRS), top = pick(TOPS), pants = pick(PANTS), shoe = pick(SHOES);
    this.group = new THREE.Group();
    this.group.scale.setScalar(scale ?? (rand() < 0.22 ? 0.82 : 1.05 + rand() * 0.18)); // quelques enfants
    parent.add(this.group);
    this.body = new THREE.Group();
    this.group.add(this.body);
    this.body.add(solid([
      [capsule(0.19, 0.3, 0, 1.08, 0).scale(1, 1, 0.82), top],
      [new RoundedBoxGeometry(0.34, 0.2, 0.24, 2, 0.07).translate(0, 0.84, 0), pants],
      [new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8).translate(0, 1.36, 0), skin],
      ...head(skin, hair, pick(['#22303f', '#3a2410', '#1f4a3a'])),
    ], true)); // seule la silhouette du buste porte une ombre
    const leg = [[capsule(0.078, 0.6, 0, -0.38, 0), pants], [new RoundedBoxGeometry(0.15, 0.1, 0.27, 2, 0.045).translate(0, -0.76, 0.05), shoe]];
    const arm = [[capsule(0.062, 0.2, 0, -0.12, 0), top], [capsule(0.048, 0.26, 0, -0.38, 0), skin], [ball(0.062, 0, -0.57, 0), skin]];
    this.legs = [-1, 1].map((s) => this.limb(this.group, leg, s * 0.095, 0.81));
    this.arms = [-1, 1].map((s) => this.limb(this.body, arm, s * 0.235, 1.28));
    this.phase = rand() * 7;
    this.route = null;
    this.mood = 'stroll';
    this.b = body(); // ce que le visiteur ressent quand on le bouscule
    this.head = new THREE.Vector3(); // où s'affiche son exclamation
    everyone.push(this);
  }

  limb(parent, parts, x, y) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    pivot.add(solid(parts.map(([g, c]) => [g.clone(), c])));
    parent.add(pivot);
    return pivot;
  }

  // Un aller-retour sans fin entre des points [x, z].
  walk(points, speed = 1 + rand() * 0.6) {
    this.route = points.map(([x, z]) => new THREE.Vector2(x, z));
    this.speed = speed;
    this.next = 1 + Math.floor(rand() * (points.length - 1));
    const a = this.route[this.next - 1], b = this.route[this.next], t = rand();
    this.at = new THREE.Vector2().lerpVectors(a, b, t);
    this.lane = new THREE.Vector2((rand() - 0.5) * 1.6, (rand() - 0.5) * 1.6);
    this.step = 1;
    return this;
  }

  // Debout à un endroit, tourné vers « ry ».
  stand(x, z, ry, mood = 'watch') {
    this.at = new THREE.Vector2(x, z);
    this.group.rotation.y = ry;
    this.mood = mood;
    this.route = null;
    return this;
  }

  // « who » décrit le promeneur ; « crowd » gère les obstacles et les exclamations.
  update(dt, time, who, crowd) {
    const at = this.at, b = this.b;
    // Trop loin pour être vu : inutile de le dessiner.
    this.group.visible = !at || Math.hypot(at.x - who.x, at.y - who.z) < 62 || Boolean(who.other && Math.hypot(at.x - who.other.x, at.y - who.other.z) < 62);
    const t = time + this.phase;
    let stride = 0;
    if (this.route) {
      const goal = this.route[this.next];
      const dx = goal.x + this.lane.x - at.x, dz = goal.y + this.lane.y - at.y, d = Math.hypot(dx, dz);
      if (d < 0.4) {
        if (this.next + this.step >= this.route.length || this.next + this.step < 0) this.step = -this.step;
        this.next += this.step;
      } else if (b.hit <= 0.3) {
        at.x += (dx / d) * this.speed * dt;
        at.y += (dz / d) * this.speed * dt;
        const turn = Math.atan2(dx, dz) - this.group.rotation.y;
        this.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6);
        stride = 0.55;
        this.phase += dt * this.speed * 3.6;
      }
    }
    // On ne le traverse pas ; le forain reste derrière son comptoir.
    const size = this.group.scale.x, fixed = this.mood === 'vendor';
    const event = meet(b, at.x, at.y, 0.25 * size, who, dt, crowd.grid, { fixed, alert: this.phase % 1 < 0.7, moving: Boolean(this.route) });
    this.group.position.set(at.x + b.ox, stride ? Math.abs(Math.sin(this.phase)) * 0.045 : 0, at.y + b.oz);
    if (event) {
      this.head.copy(this.group.position);
      crowd.shout({ at: this.head, h: size }, word(event), b.long);
      crowd.onBump?.(event, b.who);
    }
    const swing = Math.sin(this.phase) * stride;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    this.arms[0].rotation.set(-swing * 0.8, 0, -0.08);
    this.arms[1].rotation.set(swing * 0.8, 0, 0.08);
    this.body.rotation.x = 0;
    if (this.mood === 'cheer') {
      // Bras en l'air de temps en temps.
      const up = Math.max(0, Math.sin(t * 0.7)) ** 0.4;
      this.arms.forEach((arm, i) => arm.rotation.set(-2.7 * up, 0, (i ? 1 : -1) * (0.1 + Math.sin(t * 9) * 0.15 * up)));
    } else if (this.mood === 'vendor') {
      const wave = Math.max(0, Math.min(1, 2 - Math.abs((t % 11) - 8)));
      this.arms[1].rotation.set(-wave * 0.3, 0, 0.08 + wave * (2.3 + Math.sin(t * 9) * 0.3));
    }
    if (!stride) this.body.rotation.y = Math.sin(t * 0.55) * 0.18;
    if (b.hit > 0) this.reel(b.who ?? who, t, size, fixed);
  }

  reel(who, t, size, fixed) {
    const b = this.b, gone = b.long - b.hit;
    const ease = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
    if (!fixed) this.group.rotation.y = Math.atan2(who.x - this.group.position.x, who.z - this.group.position.z);
    this.body.rotation.y = 0;
    this.legs.forEach((leg) => (leg.rotation.x = 0));
    if (b.hard) {
      // Assis par terre, puis debout, le poing levé.
      const down = ease(gone / 0.3) * (1 - ease((gone - 1.6) / 0.6));
      this.group.position.y = -0.62 * size * down;
      this.legs[0].rotation.x = -1.5 * down;
      this.legs[1].rotation.x = -1.3 * down;
      this.body.rotation.x = -0.3 * down;
      this.arms.forEach((arm, i) => arm.rotation.set(0.7 * down, 0, (i ? 1 : -1) * 0.45));
      if (gone > 2.1) this.arms[1].rotation.set(-0.6, 0, 2.2 + Math.sin(t * 15) * 0.25);
    } else {
      const k = ease(gone / 0.18) * (1 - ease((gone - b.long + 0.5) / 0.5));
      if (b.long > 1.3) this.body.rotation.x = -0.2 * k;
      this.arms.forEach((arm, i) => arm.rotation.set(-1.4 * k, 0, (i ? 1 : -1) * 0.45 * k));
    }
  }
}
