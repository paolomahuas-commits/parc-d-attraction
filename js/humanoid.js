// Personnage articulé : pièces modelées avec Blender, bras et jambes guidés par leurs extrémités.
import { THREE, mat, mesh, mergeGeometries, noise3 } from './core.js';
import { part, paint, strands, grain, probe } from './charparts.js';
import { woven, softPair, shirtPair, manePair, DENIM, WOOL, COTTON, LEATHER } from './fx/cloth.js';

const THIGH = 0.42, SHIN = 0.466, UPPER = 0.28, FORE = 0.33;
export const HIP = 0.91;

export const DEFAULT_LOOK = {
  hairStyle: 'court', hair: '#6a3d22', skin: '#e9b48c', eyes: '#3f7fc4', shirt: '#f2b42c', trim: '#fff0cf',
  pants: '#2a6f86', shoes: '#e2475f', belt: '#5a3520', cap: false, capColor: '#12a89a',
  face: 'ovale', build: 'normale', age: 'adulte', glasses: 'sans', beard: 'sans', voice: 'moyenne',
};

// Forme du visage (largeur, hauteur, profondeur), silhouette et âge.
const FACE_SHAPES = { ovale: [1, 1, 1], rond: [1.1, 0.95, 1.05], carre: [1.11, 0.98, 1.03], fin: [0.9, 1.05, 0.95] };
const BUILDS = {
  fine: { x: 0.85, z: 0.86, limb: 0.85, shoulder: 0.93 },
  normale: { x: 1, z: 1, limb: 1, shoulder: 1 },
  ronde: { x: 1.27, z: 1.4, limb: 1.22, shoulder: 1.14 },
  sportive: { x: 1.16, z: 1.08, limb: 1.16, shoulder: 1.1 },
};
const AGES = {
  enfant: { size: 0.73, head: 1.34, stoop: 0 },
  ado: { size: 0.89, head: 1.12, stoop: 0 },
  adulte: { size: 1, head: 1, stoop: 0 },
  aine: { size: 0.95, head: 1.02, stoop: 0.17 },
};
// Les expressions : ouverture et largeur de la bouche, hauteur des sourcils, ouverture des yeux.
const FACES = {
  rire: { my: 2.3, mx: 1.3, brow: 0.009, eyes: 0.28, shake: 0.45 },
  surprise: { my: 2.7, mx: 0.6, brow: 0.021, eyes: 1.35 },
  joie: { my: 1.7, mx: 1.48, brow: 0.012, eyes: 0.68 },
  peur: { my: 2.3, mx: 0.78, brow: 0.024, eyes: 1.45, shake: 0.2 },
  dodo: { my: 0.8, mx: 0.8, brow: -0.004, eyes: 0.07 },
  plaisir: { my: 1.25, mx: 1.4, brow: 0.006, eyes: 0.1 },
};

const DOWN = new THREE.Vector3(0, -1, 0);
const dir = new THREE.Vector3(), axis = new THREE.Vector3(), first = new THREE.Vector3(), elbow = new THREE.Vector3(), second = new THREE.Vector3();
const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
const basis = new THREE.Matrix4();
const q = new THREE.Quaternion();

// Oriente un segment (qui pend le long de -y) vers « d », en gardant son avant vers « front ».
function point(object, d, front, parentInverse = null) {
  by.copy(d).negate();
  bz.copy(front).addScaledVector(by, -front.dot(by));
  if (bz.lengthSq() < 1e-5) bz.set(0, 1, 0).addScaledVector(by, -by.y);
  bz.normalize();
  bx.crossVectors(by, bz);
  object.quaternion.setFromRotationMatrix(basis.makeBasis(bx, by, bz));
  if (parentInverse) object.quaternion.premultiply(parentInverse);
}

// Deux os, une cible : le coude ou le genou part du côté de « pole ».
function reach(upper, lower, target, a, b, pole, front) {
  dir.copy(target).sub(upper.position);
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(a - b) + 0.01, a + b - 0.002);
  dir.normalize();
  const angle = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  axis.crossVectors(dir, pole);
  if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0);
  axis.normalize();
  first.copy(dir).applyAxisAngle(axis, angle);
  point(upper, first, front);
  elbow.copy(upper.position).addScaledVector(first, a);
  second.copy(dir).multiplyScalar(d).add(upper.position).sub(elbow).normalize();
  q.copy(upper.quaternion).invert();
  point(lower, second, front, q);
}

const matte = () => mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.66 });
const glossy = () => mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.14 });
let MATTE = null, GLOSS = null;

// ---------- Visage ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let surface = null;
function faceZ(x, y) {
  surface ??= probe(part('head', 'skin'));
  return surface(V(x, y, 1), V(0, 0, -1))?.z ?? 0.11;
}
const ball = (x, y, z, rx, ry, rz, hex, seg = 18) => paint(new THREE.SphereGeometry(1, seg, Math.ceil(seg * 0.7)).scale(rx, ry, rz).translate(x, y, z), hex);
const arc = (points, r, hex) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 14, r, 7), hex);

const EYE_X = 0.044, EYE_Y = 0.192;

function faceParts(look) {
  const eyes = [], lines = [], brows = [], mouth = [];
  const hairDark = `#${new THREE.Color(look.hair).multiplyScalar(0.55).getHexString()}`;
  for (const s of [-1, 1]) {
    const z = faceZ(s * EYE_X, EYE_Y);
    const front = z + 0.006;
    eyes.push(ball(s * EYE_X, EYE_Y, z - 0.008, 0.026, 0.03, 0.014, '#fbf8f4', 22));
    eyes.push(ball(s * (EYE_X - 0.002), EYE_Y - 0.002, front - 0.001, 0.0165, 0.019, 0.0045, look.eyes));
    eyes.push(ball(s * (EYE_X - 0.002), EYE_Y - 0.002, front + 0.0026, 0.0088, 0.0102, 0.0025, '#140d0b'));
    eyes.push(ball(s * (EYE_X - 0.002) + 0.006, EYE_Y + 0.006, front + 0.0048, 0.0046, 0.0046, 0.0022, '#ffffff', 10));
    // Cils : un trait qui épouse le haut de l'œil.
    lines.push(arc([-1, -0.5, 0, 0.5, 1].map((u) => V(s * EYE_X + u * 0.028, EYE_Y + 0.031 - u * u * 0.014, faceZ(s * EYE_X + u * 0.026, EYE_Y + 0.02) + 0.006 - u * u * 0.003)), 0.0036, '#2a1811'));
    brows.push(arc([-1, -0.3, 0.4, 1].map((u) => V(s * (EYE_X + 0.002) + u * 0.024, EYE_Y + 0.05 - (u - 0.1) ** 2 * 0.007, faceZ(s * EYE_X + u * 0.022, EYE_Y + 0.047) + 0.002)), 0.0052, hairDark));
  }
  // Sourire ouvert : intérieur sombre, rangée de dents, langue et lèvre.
  const y = 0.135, w = 0.031, h = 0.021, z = faceZ(0, y - 0.008) + 0.0015;
  const smile = new THREE.Shape();
  smile.moveTo(-w, 0);
  smile.quadraticCurveTo(0, -0.004, w, 0);
  smile.bezierCurveTo(w * 0.8, -h * 1.35, -w * 0.8, -h * 1.35, -w, 0);
  const curved = (geo, lift) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getX(i) / w) ** 2 * 0.0065 + lift);
    geo.computeVertexNormals();
    return geo;
  };
  mouth.push(paint(curved(new THREE.ShapeGeometry(smile, 16), z).translate(0, y, 0), '#6d1f2b'));
  const teeth = new THREE.PlaneGeometry(w * 1.5, 0.0064, 8, 1).translate(0, -0.005, 0);
  mouth.push(paint(curved(teeth, z + 0.0006).translate(0, y, 0), '#fffdf6'));
  mouth.push(ball(0, y - 0.0165, z - 0.0016, 0.012, 0.0055, 0.003, '#d8626f', 12));
  mouth.push(arc([-1, -0.55, 0, 0.55, 1].map((u) => V(u * w, y - (1 - u * u) * h * 1.02, z + 0.001 - u * u * 0.0065)), 0.0032, '#c4666a'));
  return { eyes, lines, brows, mouth };
}
const BROW_Y = 0.242, MOUTH_Y = 0.135;

// ---------- Personnage ----------
export class Humanoid {
  constructor(options = {}) {
    const { scale = 1, outline = 0, ...look } = options;
    this.look = { ...DEFAULT_LOOK, ...look };
    this.outline = outline;
    MATTE ??= matte();
    GLOSS ??= glossy();
    const bone = (parent, x = 0, y = 0, z = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    };
    this.group = new THREE.Group();
    this.root = bone(this.group);
    this.root.scale.setScalar(scale);
    this.hips = bone(this.root, 0, HIP, 0);
    this.spine = bone(this.hips, 0, 0.03, 0);
    this.neck = bone(this.spine, 0, 0.5, 0);
    this.neck.rotation.order = 'YXZ'; // on tourne d'abord la tête, puis on la lève
    this.neck.scale.setScalar(1.14); // une tête un peu plus grande, plus expressive
    this.arms = [-1, 1].map((s) => {
      const upper = bone(this.spine, s * 0.197, 0.43, 0);
      const lower = bone(upper, 0, -UPPER, 0);
      return { upper, lower, s };
    });
    this.legs = [-1, 1].map((s) => {
      const upper = bone(this.hips, s * 0.088, -0.02, 0);
      const lower = bone(upper, 0, -THIGH, 0);
      return { upper, lower, s };
    });
    this.target = new THREE.Vector3();
    this.pole = new THREE.Vector3();
    this.front = new THREE.Vector3(0, 0, 1);
    this.seed = Math.random() * 4;
    this.worn = [];
    this.baseScale = scale;
    this.anchored = false; // sur un véhicule : les appuis restent à leur place, quelle que soit la taille
    this.shape = BUILDS.normale;
    this.stoop = 0;
    this.mood = null;
    // Le courant d'air qu'il reçoit, lu par sa chemise et ses cheveux.
    this.flow = { value: 0 };
    this.cloth = { soft: softPair(), shirt: shirtPair(this.flow), mane: manePair(this.flow) };
    this.dress();
    this.stand();
  }

  restyle(look) {
    Object.assign(this.look, look);
    this.dress();
  }

  wear(bones, geometries, { pair = MATTE, outline = this.outline, y = 0, fat = null } = {}) {
    if (!geometries.length) return null;
    for (const one of geometries) if (!one.attributes.fabric) woven(one, 0);
    const g = mergeGeometries(geometries);
    geometries.forEach((one) => one.dispose());
    if (y) g.translate(0, -y, 0);
    if (fat) g.scale(fat[0], 1, fat[1]);
    return [bones].flat().map((bone) => {
      const m = mesh(g, pair, { parent: bone, outline });
      m.position.y = y;
      this.worn.push(m);
      return m;
    });
  }

  dress() {
    for (const m of this.worn) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    this.worn = [];
    this.fists?.open.dispose();
    this.fists?.closed.dispose();
    const L = this.look;
    const age = AGES[L.age] ?? AGES.adulte, face0 = FACE_SHAPES[L.face] ?? FACE_SHAPES.ovale;
    const shape = (this.shape = BUILDS[L.build] ?? BUILDS.normale);
    this.stoop = age.stoop;
    this.root.scale.setScalar(this.baseScale * age.size);
    this.neck.scale.set(face0[0], face0[1], face0[2]).multiplyScalar(1.14 * age.head);
    for (const a of this.arms) a.upper.position.x = a.s * 0.197 * shape.shoulder;
    for (const l of this.legs) l.upper.position.x = l.s * 0.088 * (1 + Math.max(0, shape.x - 1) * 0.55);
    const trunk = [shape.x, shape.z], limb = [shape.limb, shape.limb];
    const bits = (model, name, hex, shade, kind = 0) => {
      const g = part(model, name);
      return g ? [woven(paint(g, hex, shade), kind)] : [];
    };
    const darker = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

    // Tête : joues rosies, peau légèrement nuancée.
    const rosy = new THREE.Color('#e8696b');
    const cheeks = [V(0.068, 0.15, 0.095), V(-0.068, 0.15, 0.095), V(0, 0.163, 0.14)];
    const blush = (c, p) => {
      cheeks.forEach((at, i) => c.lerp(rosy, Math.max(0, 1 - p.distanceTo(at) / (i < 2 ? 0.043 : 0.022)) * (i < 2 ? 0.55 : 0.25)));
      c.multiplyScalar(0.97 + 0.06 * noise3(p.x * 30, p.y * 30, p.z * 30));
    };
    const headParts = [...bits('head', 'skin', L.skin, blush), ...bits('head', 'ear', L.skin, blush), ...bits('head', 'earIn', darker(L.skin, 0.72))];
    let style = L.hairStyle;
    if (L.cap && !['queue', 'long', 'carre', 'none'].includes(style)) style = 'rase';
    if (L.cap) headParts.push(...bits('cap', 'cap', L.capColor, grain(0.08), WOOL), ...bits('cap', 'capTrim', L.trim, null, WOOL));
    this.wear(this.neck, headParts);
    // Les cheveux à part : ils volent au vent.
    if (style === 'carre' || style === 'crete') this.wear(this.neck, madeHair(style, L.hair, L.cap), { pair: this.cloth.mane, outline: 0 });
    else if (style !== 'none') {
      this.wear(this.neck, [...bits(`hair_${style}`, 'hair', L.hair, strands(0.5, 80)), ...bits(`hair_${style}`, 'tie', L.capColor)], { pair: this.cloth.mane, outline: 0 });
    }
    if (L.glasses === 'rondes' || L.glasses === 'carrees') this.wear(this.neck, glassesParts(L.glasses), { pair: GLOSS, outline: 0 });
    if (L.beard === 'moustache' || L.beard === 'barbe') this.wear(this.neck, beardParts(L.beard, L.hair), { pair: MATTE, outline: 0 });

    const face = faceParts(L);
    this.wear(this.neck, face.lines, { pair: MATTE, outline: 0 });
    this.brows = this.wear(this.neck, face.brows, { pair: MATTE, outline: 0, y: BROW_Y })[0];
    this.mouth = this.wear(this.neck, face.mouth, { pair: MATTE, outline: 0, y: MOUTH_Y })[0];
    this.eyes = this.wear(this.neck, face.eyes, { pair: GLOSS, outline: 0, y: EYE_Y })[0];

    const { soft, shirt } = this.cloth;
    this.wear(this.spine, [...bits('torso', 'shirt', L.shirt, grain(0.1), COTTON), ...bits('torso', 'trim', L.trim, null, WOOL), ...bits('torso', 'metal', '#cfd6e0')], { pair: shirt, fat: trunk });
    this.wear(this.hips, [...bits('pelvis', 'pants', L.pants, grain(0.12), DENIM), ...bits('pelvis', 'belt', L.belt, null, LEATHER), ...bits('pelvis', 'metal', '#f1c14a')], { pair: soft, fat: trunk });
    this.wear(this.arms.map((a) => a.upper), [...bits('upperArm', 'shirt', L.shirt, grain(0.1), COTTON), ...bits('upperArm', 'trim', L.trim, null, WOOL), ...bits('upperArm', 'skin', L.skin)], { pair: soft, fat: limb });
    this.hands = this.wear(this.arms.map((a) => a.lower), bits('foreArm', 'skin', L.skin), { pair: soft, fat: limb });
    // La même main, refermée : elle prend la place de l'autre quand il serre quelque chose.
    const grip = bits('foreArm', 'grip', L.skin);
    this.fists = grip.length ? { open: this.hands[0].geometry.clone(), closed: grip[0].scale(limb[0], 1, limb[1]) } : null;
    this.wear(this.legs.map((l) => l.upper), bits('thigh', 'pants', L.pants, grain(0.12), DENIM), { pair: soft, fat: limb });
    this.wear(this.legs.map((l) => l.lower), [
      ...bits('shin', 'pants', L.pants, grain(0.12), DENIM), ...bits('shin', 'trim', darker(L.pants, 0.72), null, DENIM), ...bits('shin', 'sock', '#f4f1ea', null, WOOL),
      ...bits('shin', 'shoe', L.shoes, null, LEATHER), ...bits('shin', 'sole', '#f7f4ee'), ...bits('shin', 'stripe', L.trim),
    ], { pair: soft, fat: limb });
  }

  // Referme ou ouvre une main.
  fist(i, closed) {
    const m = this.hands?.[i];
    if (!m || !this.fists || Boolean(m.userData.closed) === closed) return;
    m.userData.closed = closed;
    const g = closed ? this.fists.closed : this.fists.open;
    m.geometry = g;
    // Le contour du dessin animé suit la même forme.
    for (const child of m.children) child.geometry = g;
  }
  // La main posée au point demandé, les doigts serrés autour de la barre.
  hold(i, x, y, z) {
    this.hand(i, x, y, z);
    this.fist(i, true);
  }

  // Clignement des yeux, de temps en temps.
  // Et les sourcils se lèvent, la bouche s'ouvre : « joy » de 0 (calme) à 1 (grands cris).
  blink(time, joy = 0) {
    if (!this.eyes) return;
    const t = (time + this.seed) % 3.7;
    this.eyes.scale.y = t < 0.16 ? Math.max(0.08, Math.abs(t - 0.08) / 0.08) : 1;
    const surprise = Math.max(joy, Math.max(0, Math.sin(time * 0.7 + this.seed * 3) - 0.82) * 5);
    let brow = Math.min(1, surprise) * 0.012;
    const chat = Math.max(0, Math.sin(time * 0.43 + this.seed * 5) - 0.75) * 4 * Math.abs(Math.sin(time * 8));
    let my = 1 + Math.max(joy * 1.15, chat * 0.5), mx = 1 + joy * 0.18, open = this.eyes.scale.y;
    const mood = this.mood;
    if (mood) {
      mood.end ??= time + mood.time;
      if (time > mood.end || mood.end - time > mood.time + 0.5) this.mood = null;
      else {
        const f = FACES[mood.name], k = THREE.MathUtils.clamp(Math.min((time - mood.end + mood.time) * 5, (mood.end - time) * 4), 0, 1);
        const pulse = f.shake ? Math.sin(time * 19) * f.shake : 0;
        my = THREE.MathUtils.lerp(my, f.my + pulse, k);
        mx = THREE.MathUtils.lerp(mx, f.mx, k);
        brow = THREE.MathUtils.lerp(brow, f.brow, k);
        open = THREE.MathUtils.lerp(open, f.eyes, k);
      }
    }
    this.eyes.scale.y = open;
    if (this.brows) this.brows.position.y = BROW_Y + brow;
    if (this.mouth) {
      this.mouth.scale.y = my;
      this.mouth.scale.x = mx;
    }
  }

  // Rire, surprise, joie ou peur, le temps de « time » secondes.
  express(name, time = 2.4) {
    if (FACES[name]) this.mood = { name, time, end: null };
  }

  // Bassin et buste : hauteur, avancée, inclinaison et rotation.
  posture(y = HIP, z = 0, lean = 0, twist = 0, tilt = 0) {
    const k = this.root.scale.x / this.baseScale;
    const fixed = this.anchored && k !== 1;
    this.root.position.y = fixed ? y * (1 - k) * this.baseScale : 0;
    this.hips.position.set(0, y, fixed ? z / k : z);
    this.hips.rotation.set(lean * 0.35, twist, tilt * 0.5);
    this.spine.rotation.set(lean * 0.65 + this.stoop, -twist * 1.6, tilt * 0.5);
    this.neck.rotation.set(-lean * 0.7 - this.stoop * 0.8, twist * 0.6, -tilt);
    this.root.updateMatrixWorld(true);
  }

  // Un point donné dans le repère du personnage, ramené dans celui de son squelette.
  inside(x, y, z) {
    const k = this.root.scale.x / this.baseScale;
    if (!this.anchored || k === 1) return this.target.set(x, y, z);
    return this.target.set(x / k, (y - this.root.position.y / this.baseScale) / k, z / k);
  }

  // Pied posé au point (x, y, z) du personnage : la cheville est un peu au-dessus de la semelle.
  foot(i, x, y, z, spread = 0) {
    const leg = this.legs[i];
    this.inside(x, y + 0.03, z).sub(this.hips.position).applyQuaternion(q.copy(this.hips.quaternion).invert());
    this.pole.set(leg.s * spread, 0, 1);
    reach(leg.upper, leg.lower, this.target, THIGH, SHIN - 0.01, this.pole, this.front);
  }

  // Main posée au point (x, y, z) du personnage.
  hand(i, x, y, z) {
    this.fist(i, false);
    const arm = this.arms[i];
    this.hips.updateMatrix();
    this.spine.updateMatrix();
    this.inside(x, y, z).applyMatrix4(basis.copy(this.hips.matrix).multiply(this.spine.matrix).invert());
    this.pole.set(arm.s * 0.8, -0.3, -1);
    reach(arm.upper, arm.lower, this.target, UPPER, FORE, this.pole, this.front);
  }

  stand() {
    this.posture();
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      this.foot(i, s * 0.11, 0, 0);
      this.hand(i, s * 0.27, 0.82, 0.04);
    }
  }

  // Marche et course : « phase » avance avec la distance, « k » va de 0 (arrêt) à 1 (course).
  // « ground(x, z) » : la hauteur du sol sous ce point, pour poser chaque pied sur la marche.
  // « crouch » : de 0 à 1, on avance baissé, genoux pliés et dos courbé.
  walk(phase, k, time, air = 0, { ground = null, turn = 0, crouch = 0 } = {}) {
    const run = THREE.MathUtils.smoothstep(k, 0.5, 0.95);
    const move = Math.min(1, k * 3);
    const stride = (0.32 + run * 0.32) * move * (1 - 0.35 * crouch);
    const lift = (0.11 + run * 0.22) * move;
    const bob = Math.abs(Math.sin(phase)) * (0.035 + run * 0.055) * move;
    const feet = [0, 1].map((i) => {
      const a = phase + (i ? Math.PI : 0);
      const z = air > 0 ? (i ? 0.16 : -0.12) : Math.sin(a) * stride;
      // Le talon attaque, puis la pointe repousse le sol derrière.
      const y = air > 0 ? 0.22 + (i ? 0.12 : 0) : Math.max(0, Math.cos(a)) * lift + Math.max(0, -Math.sin(a)) * Math.max(0, -Math.cos(a)) * 0.09 * move;
      const step = ground && !air ? ground((i ? 1 : -1) * 0.11, z) : 0;
      return { a, z, y, step };
    });
    const low = Math.min(0, feet[0].step, feet[1].step);
    // Au repos, on respire et l'on passe doucement d'un pied sur l'autre.
    const shift = Math.sin(time * 0.43 + this.seed * 2) * 0.028 * (1 - move) + Math.sin(phase) * 0.02 * move * (1 - run);
    const bank = THREE.MathUtils.clamp(-turn * (0.02 + run * 0.035) * move, -0.13, 0.13);
    this.posture(HIP - 0.035 * move - run * 0.04 - 0.4 * crouch + bob + Math.sin(time * 1.7) * 0.004 + low * 0.8, -0.1 * crouch, 0.05 * move + run * 0.27 + 0.75 * crouch, Math.sin(phase) * 0.11 * move, bank + shift * 0.7);
    this.hips.position.x = shift;
    this.root.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      const { a, z, y, step } = feet[i];
      let hy = 0.86 + run * 0.24 - Math.abs(Math.sin(a)) * 0.02 + Math.max(0, -Math.sin(a)) * 0.05 * move;
      let hz = -Math.sin(a) * (0.24 + run * 0.16) * move + 0.05 + run * 0.12;
      if (air > 0) {
        hy = 1.42;
        hz = 0.22;
      }
      this.foot(i, s * (0.11 + 0.05 * crouch), y + step, z, 0.3 * crouch);
      this.hand(i, s * (0.27 * this.shape.shoulder - run * 0.02 + (air > 0 ? 0.18 : 0) + 0.06 * crouch), hy - 0.34 * crouch, hz + 0.3 * crouch);
    }
  }
}

// Coiffures modelées sur place : le carré et la crête.
function madeHair(style, hex, capped = false) {
  const locks = (g) => paint(g, hex, strands(0.5, 80));
  if (style === 'carre') {
    const sides = locks(new THREE.SphereGeometry(0.146, 26, 14, Math.PI * 0.8, Math.PI * 1.4, Math.PI * 0.32, Math.PI * 0.45).scale(0.99, 1.06, 1.05).translate(0, 0.215, -0.008));
    // Sous la casquette, seuls les côtés dépassent.
    return capped ? [sides] : [locks(new THREE.SphereGeometry(0.146, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.34).scale(0.99, 1.06, 1.05).translate(0, 0.215, -0.008)), sides];
  }
  const tufts = [locks(new THREE.SphereGeometry(0.128, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.36).translate(0, 0.21, -0.006))];
  for (let i = 0; i < 9; i++) {
    const a = 0.85 - i * 0.29;
    const g = new THREE.ConeGeometry(0.028, 0.11 - Math.abs(i - 3) * 0.006, 7);
    g.translate(0, 0.04, 0).rotateX(a).translate(0, 0.2 + Math.cos(a) * 0.135, Math.sin(a) * 0.135);
    tufts.push(locks(g));
  }
  return tufts;
}

function glassesParts(kind) {
  const out = [], rim = '#2b2440';
  const z = faceZ(EYE_X, EYE_Y) + 0.016;
  for (const s of [-1, 1]) {
    if (kind === 'rondes') out.push(paint(new THREE.TorusGeometry(0.031, 0.0038, 8, 26).translate(s * EYE_X, EYE_Y, z), rim));
    else {
      for (const y of [-0.025, 0.025]) out.push(paint(new THREE.BoxGeometry(0.066, 0.0065, 0.006).translate(s * EYE_X, EYE_Y + y, z), rim));
      for (const x of [-0.031, 0.031]) out.push(paint(new THREE.BoxGeometry(0.0065, 0.056, 0.006).translate(s * EYE_X + x, EYE_Y, z), rim));
    }
    out.push(arc([V(s * 0.074, EYE_Y + 0.006, z), V(s * 0.114, EYE_Y + 0.008, z - 0.05), V(s * 0.126, EYE_Y, 0.004)], 0.0032, rim));
  }
  out.push(arc([V(-0.014, EYE_Y + 0.008, z), V(0, EYE_Y + 0.018, z + 0.004), V(0.014, EYE_Y + 0.008, z)], 0.0032, rim));
  return out;
}

function beardParts(kind, hex) {
  const dark = `#${new THREE.Color(hex).multiplyScalar(0.85).getHexString()}`;
  const on = (x, y, out = 0.004) => V(x, y, faceZ(x, y) + out);
  const out = [-1, 1].map((s) => arc([on(s * 0.004, 0.151, 0.008), on(s * 0.022, 0.149, 0.008), on(s * 0.04, 0.14, 0.004)], 0.0075, dark));
  if (kind === 'barbe') {
    for (const [r, y] of [[0.02, 0.092], [0.016, 0.108]]) out.push(arc([on(-0.082, y + 0.05, 0), on(-0.055, y + 0.012), on(0, y - 0.004), on(0.055, y + 0.012), on(0.082, y + 0.05, 0)], r, dark));
  }
  return out;
}

// Astronaute : combinaison blanche, casque à visière dorée.
export function astronaut(accent = '#ff7a45') {
  const h = new Humanoid({ shirt: '#e9ecf2', trim: accent, pants: '#d6dae4', skin: '#d6dae4', hair: '#e9ecf2', hairStyle: 'none', shoes: '#8d95a6', belt: accent });
  const shell = mat('#f4f5f8', { realColor: '#e8eaef', rough: 0.35, metal: 0.2 });
  mesh(new THREE.SphereGeometry(0.205, 20, 14), shell, { parent: h.neck, pos: [0, 0.195, -0.01] });
  mesh(new THREE.SphereGeometry(0.18, 20, 14, 0, Math.PI), mat('#ffb52e', { realColor: '#d89a20', rough: 0.08, metal: 0.95 }), { parent: h.neck, pos: [0, 0.2, 0.04], scale: [1, 0.82, 1] });
  mesh(new THREE.BoxGeometry(0.34, 0.46, 0.17), shell, { parent: h.spine, pos: [0, 0.28, -0.19] });
  mesh(new THREE.BoxGeometry(0.16, 0.1, 0.05), mat(accent), { parent: h.spine, pos: [0, 0.3, 0.15] });
  return h;
}
