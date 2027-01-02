// Les visiteurs du parc : de petits personnages légers qui se promènent, regardent les stands et saluent.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, settings, rng } from '../core.js';
import { body, meet, word } from './physics.js';
import { clothe, DENIM, WOOL, COTTON, LEATHER } from '../fx/cloth.js';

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
// 251. La forme d'un modèle est bâtie une fois puis partagée ; seules les couleurs sont propres à chacun.
// Chaque pièce dit quelle couleur du personnage elle porte : [forme, case de la palette].
const SKIN = 0, HAIR = 1, EYES = 2, TOP = 3, PANT = 4, SHOE = 5, CAP = 6, WHITE = 7, LIPS = 8;
const protos = new Map();
// 10. La matière de chaque pièce : haut en coton, pantalon en jean, casquette en laine, chaussures en cuir.
const FABRIC = { [TOP]: COTTON, [PANT]: DENIM, [CAP]: WOOL, [SHOE]: LEATHER };
const dressed = (key, build, colors, cast = false) => {
  pair ??= clothe(mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.8 }));
  let proto = protos.get(key);
  if (!proto) {
    const parts = build(), flat = parts.map(([g]) => (g.index ? g.toNonIndexed() : g));
    const shape = mergeGeometries(flat);
    shape.computeBoundingSphere();
    const slots = new Uint8Array(shape.attributes.position.count);
    let from = 0;
    flat.forEach((g, i) => slots.fill(parts[i][1], from, (from += g.attributes.position.count)));
    shape.setAttribute('fabric', new THREE.BufferAttribute(Float32Array.from(slots, (slot) => FABRIC[slot] ?? 0), 1));
    protos.set(key, (proto = { shape, slots }));
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(proto.shape.attributes)) geometry.setAttribute(name, attribute);
  const palette = colors.map((c) => c && new THREE.Color(c)), tones = new Float32Array(proto.slots.length * 3);
  proto.slots.forEach((slot, i) => {
    const c = palette[slot];
    tones[i * 3] = c.r;
    tones[i * 3 + 1] = c.g;
    tones[i * 3 + 2] = c.b;
  });
  geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  geometry.boundingSphere = proto.shape.boundingSphere.clone();
  const m = new THREE.Mesh(geometry, pair[settings.style]);
  m.userData.pair = pair;
  m.castShadow = cast;
  return m;
};
// Les petits détails du visage se contentent de peu de facettes.
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, r < 0.1 ? 7 : 14, r < 0.1 ? 5 : 10).scale(sx, sy, sz).translate(x, y, z);
const capsule = (r, l, x, y, z) => new THREE.CapsuleGeometry(r, l, 4, 10).translate(x, y, z);

function head(style) {
  const list = [
    [ball(0.21, 0, 1.56, 0, 1, 1.05, 1), SKIN],
    [ball(0.04, -0.21, 1.55, 0, 0.6, 1, 0.8), SKIN], [ball(0.04, 0.21, 1.55, 0, 0.6, 1, 0.8), SKIN],
    [ball(0.032, 0, 1.53, 0.208), SKIN],
    [new THREE.SphereGeometry(0.228, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateX(-0.42).translate(0, 1.585, -0.01), HAIR],
    [new THREE.TorusGeometry(0.055, 0.011, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.49, 0.197), LIPS],
  ];
  for (const x of [-0.075, 0.075]) {
    list.push([ball(0.042, x, 1.585, 0.18, 1, 1.15, 0.6), WHITE], [ball(0.024, x, 1.583, 0.206), EYES], [ball(0.009, x + 0.008, 1.596, 0.227), WHITE]);
    list.push([new THREE.BoxGeometry(0.07, 0.014, 0.012).translate(x, 1.65, 0.195), HAIR]);
  }
  if (style === 1) list.push([ball(0.19, 0, 1.45, -0.11, 1.05, 1.25, 0.6), HAIR]); // cheveux longs
  if (style === 2) for (const x of [-0.16, 0.16]) list.push([ball(0.09, x, 1.76, -0.04), HAIR]); // chignons
  if (style === 3) {
    list.push([new THREE.SphereGeometry(0.235, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.42).rotateX(-0.2).translate(0, 1.61, 0), CAP],
      [new RoundedBoxGeometry(0.2, 0.03, 0.16, 2, 0.012).translate(0, 1.7, 0.24), CAP]);
  }
  return list;
}
const torso = (style) => () => [
  [capsule(0.19, 0.3, 0, 1.08, 0).scale(1, 1, 0.82), TOP],
  [new RoundedBoxGeometry(0.34, 0.2, 0.24, 2, 0.07).translate(0, 0.84, 0), PANT],
  [new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8).translate(0, 1.36, 0), SKIN],
  ...head(style),
];
const LEG = () => [[capsule(0.078, 0.6, 0, -0.38, 0), PANT], [new RoundedBoxGeometry(0.15, 0.1, 0.27, 2, 0.045).translate(0, -0.76, 0.05), SHOE]];
const ARM = () => [[capsule(0.062, 0.2, 0, -0.12, 0), TOP], [capsule(0.048, 0.26, 0, -0.38, 0), SKIN], [ball(0.062, 0, -0.57, 0), SKIN]];
// 253. Au loin, une silhouette d'une soixantaine de facettes suffit.
const LOW = () => [
  [new THREE.CylinderGeometry(0.15, 0.19, 0.6, 6).translate(0, 1.07, 0), TOP],
  [new THREE.SphereGeometry(0.21, 7, 5).translate(0, 1.57, 0), SKIN],
  [new THREE.SphereGeometry(0.228, 7, 3, 0, Math.PI * 2, 0, Math.PI * 0.45).rotateX(-0.35).translate(0, 1.6, 0), HAIR],
  [new THREE.BoxGeometry(0.11, 0.78, 0.14).translate(-0.09, 0.39, 0), PANT],
  [new THREE.BoxGeometry(0.11, 0.78, 0.14).translate(0.09, 0.39, 0), PANT],
  [new THREE.BoxGeometry(0.08, 0.55, 0.1).translate(-0.25, 1.05, 0), TOP],
  [new THREE.BoxGeometry(0.08, 0.55, 0.1).translate(0.25, 1.05, 0), TOP],
];
const FAR = 36; // au-delà, la silhouette remplace le personnage détaillé

export class Visitor {
  // « wear » : la tenue d'un employé, qui remplace les couleurs tirées au sort.
  constructor(parent, { scale = null, wear = null } = {}) {
    const skin = pick(SKINS), hair = pick(HAIRS), top = pick(TOPS), pants = pick(PANTS), shoe = pick(SHOES);
    this.group = new THREE.Group();
    this.group.scale.setScalar(scale ?? (rand() < 0.22 ? 0.82 : 1.05 + rand() * 0.18)); // quelques enfants
    parent.add(this.group);
    this.body = new THREE.Group();
    this.group.add(this.body);
    const eyes = pick(['#22303f', '#3a2410', '#1f4a3a']), style = Math.floor(rand() * 4);
    this.colors = [skin, hair, eyes, top, pants, shoe, style === 3 ? pick(TOPS) : top, '#ffffff', '#7a3030'];
    const cut = wear ? 3 : style; // l'uniforme comprend la casquette
    this.style = cut;
    this.staff = Boolean(wear); // un employé reste à son poste
    if (wear) [this.colors[TOP], this.colors[PANT], this.colors[CAP]] = [wear.top, wear.pants, wear.cap];
    this.body.add(dressed(`buste${cut}`, torso(cut), this.colors, true)); // seule la silhouette du buste porte une ombre
    this.legs = [-1, 1].map((s) => this.limb(this.group, 'jambe', LEG, s * 0.095, 0.81));
    this.arms = [-1, 1].map((s) => this.limb(this.body, 'bras', ARM, s * 0.235, 1.28));
    this.low = null;
    this.phase = rand() * 7;
    this.route = null;
    this.mood = 'stroll';
    this.b = body(); // ce que le visiteur ressent quand on le bouscule
    this.head = new THREE.Vector3(); // où s'affiche son exclamation
    everyone.push(this);
  }

  limb(parent, key, build, x, y) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    pivot.add(dressed(key, build, this.colors));
    parent.add(pivot);
    return pivot;
  }

  // La silhouette lointaine n'est bâtie que si l'on en a besoin.
  detail(far) {
    if (far === Boolean(this.low?.visible)) return;
    if (far && !this.low) this.group.add((this.low = dressed('loin', LOW, this.colors)));
    this.low.visible = far;
    this.body.visible = !far;
    for (const leg of this.legs) leg.visible = !far;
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
    this.arrived = null;
    return this;
  }

  // Un trajet à sens unique : « arrived » est appelé au bout.
  trip(points, speed, arrived) {
    this.route = points.map(([x, z]) => new THREE.Vector2(x, z));
    this.speed = speed;
    this.next = 1;
    this.step = 1;
    this.at ??= new THREE.Vector2(...points[0]);
    this.lane ??= new THREE.Vector2();
    this.lane.set((rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9);
    this.mood = 'stroll';
    this.arrived = arrived;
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
    // Parti faire un tour avec un joueur : il n'est plus là pour l'instant.
    if (this.taken) return void (this.group.visible = false);
    if (this.pause > 0) this.pause -= dt;
    const at = this.at, b = this.b;
    // Trop loin pour être vu : inutile de le dessiner.
    const gap = at ? Math.min(Math.hypot(at.x - who.x, at.y - who.z), who.other ? Math.hypot(at.x - who.other.x, at.y - who.other.z) : Infinity) : 0;
    this.group.visible = gap < 62;
    // Un visiteur assis garde sa forme : la silhouette lointaine le montrerait debout.
    this.detail(gap > FAR && this.legs[0].rotation.x > -0.9);
    const t = time + this.phase;
    let stride = 0;
    if (this.route) {
      const goal = this.route[this.next];
      const dx = goal.x + this.lane.x - at.x, dz = goal.y + this.lane.y - at.y, d = Math.hypot(dx, dz);
      if (d < 0.4) {
        const end = this.next + this.step >= this.route.length || this.next + this.step < 0;
        if (end && this.arrived) {
          this.route = null;
          this.arrived(this);
        } else {
          if (end) this.step = -this.step;
          this.next += this.step;
        }
      } else if (b.hit <= 0.3 && !(this.pause > 0) && !this.acting) {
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
    const heading = this.route ? [Math.sin(this.group.rotation.y), Math.cos(this.group.rotation.y)] : null;
    const event = meet(b, at.x, at.y, 0.25 * size, who, dt, crowd.grid, { fixed, alert: this.phase % 1 < 0.7, moving: Boolean(this.route), heading });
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
    if (this.mood === 'sit') {
      // Assis : les jambes devant soi, les mains sur les genoux.
      // La hanche se pose sur l'assise (45 cm), quelle que soit la taille.
      this.group.position.y = 0.45 + 0.085 * size - 0.81 * size;
      this.legs[0].rotation.x = this.legs[1].rotation.x = -1.45;
      this.arms[0].rotation.set(-0.55, 0, -0.1);
      this.arms[1].rotation.set(-0.55, 0, 0.1);
    } else if (this.mood === 'salute') {
      this.arms[1].rotation.set(-2.2, 0, 0.9);
    } else if (this.mood === 'sweep') {
      // Le balai va et vient devant soi.
      const s = Math.sin(t * 6);
      this.body.rotation.x = 0.18;
      this.body.rotation.y = s * 0.35;
      this.arms[1].rotation.set(-0.7, 0, 0.1 + s * 0.3);
      this.arms[0].rotation.set(-0.9, 0, -0.1 + s * 0.2);
    } else if (this.mood === 'cheer') {
      // Bras en l'air de temps en temps.
      const up = Math.max(0, Math.sin(t * 0.7)) ** 0.4;
      this.arms.forEach((arm, i) => arm.rotation.set(-2.7 * up, 0, (i ? 1 : -1) * (0.1 + Math.sin(t * 9) * 0.15 * up)));
    } else if (this.mood === 'vendor') {
      const wave = Math.max(0, Math.min(1, 2 - Math.abs((t % 11) - 8)));
      this.arms[1].rotation.set(-wave * 0.3, 0, 0.08 + wave * (2.3 + Math.sin(t * 9) * 0.3));
    }
    if (!stride && this.mood !== 'sweep') this.body.rotation.y = Math.sin(t * 0.55) * 0.18;
    if (b.hit > 0) this.reel(b.who ?? who, t, size, fixed);
    else this.acting?.pose(this); // il répond à un joueur (js/fete/rencontres.js)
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
