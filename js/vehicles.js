// Les façons de se promener : à pied, sur roulettes, sur deux ou quatre roues, ou à cheval.
import { THREE, RoundedBoxGeometry, mat, mesh } from './core.js';
import { Humanoid, HIP } from './humanoid.js';
import { Horse } from './horse.js';
import { sound } from './audio.js';
import { ACTIONS, moveSound, fallSound } from './moves.js';

// « top » : vitesse de pointe ; « sprint » : en courant ; « accel » et « turn » : reprise et maniabilité ;
// « radius » : la place que prend le promeneur, pour ne rien traverser.
export const TRAVELS = [
  { id: 'walk', name: 'À pied', top: 5.5, sprint: 11, radius: 0.32 },
  { id: 'rollers', name: 'Rollers', top: 10, accel: 5, turn: 3.4, radius: 0.36 },
  { id: 'skate', name: 'Skateboard', top: 11, accel: 4.5, turn: 2.8, radius: 0.42 },
  { id: 'trott', name: 'Trottinette électrique', top: 12, accel: 7, turn: 3, radius: 0.5 },
  { id: 'velo', name: 'Vélo', top: 13.5, accel: 4, turn: 2.6, radius: 0.62 },
  { id: 'scooter', name: 'Scooter', top: 18, accel: 6.5, turn: 2.5, radius: 0.68 },
  { id: 'auto', name: 'Voiturette', top: 14, accel: 5, turn: 2.3, radius: 1.2 },
  { id: 'cheval', name: 'Cheval', top: 17, accel: 5, turn: 2.7, radius: 0.9 },
  // 197. Les véhicules rares, à gagner : ils volent tant que l'on tient le bouton de saut.
  { id: 'tapis', name: 'Tapis volant', top: 10, accel: 4, turn: 2.6, radius: 0.6, rare: true, fly: { lift: 4.5, ceiling: 26 } },
  { id: 'jetpack', name: 'Jetpack', top: 8.5, accel: 5, turn: 3.2, radius: 0.4, rare: true, fly: { lift: 8, ceiling: 34 } },
];

export const SCALE = 1.25;
const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (color, rough = 0.45, metal = 0.25, extra = {}) => mat(color, { realColor: color, rough, metal, ...extra });
const add = (parent, geo, pair, o = {}) => mesh(geo, pair, { parent, outline: 0.016, ...o });
const box = (parent, w, h, d, pair, pos, o = {}) => add(parent, new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.3), pair, { pos, ...o });
const up = new THREE.Vector3(0, 1, 0);
const lerp = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;
// Montée, palier, retour : la force d'un geste au fil de sa durée « k » (0 à 1).
const env = (k, rise = 0.18, fall = 0.22) => smooth(k, 0, rise) * (1 - smooth(k, 1 - fall, 1));
const ease = (k) => smooth(k, 0, 1);

function tube(parent, a, b, radius, pair) {
  const d = b.clone().sub(a);
  const m = add(parent, new THREE.CylinderGeometry(radius, radius, d.length(), 10), pair, { pos: [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2] });
  m.quaternion.setFromUnitVectors(up, d.normalize());
  return m;
}

const rubber = () => paint('#17151c', 0.85, 0);
const chrome = () => paint('#c9ccd6', 0.22, 0.9);

// Roue qui tourne autour de l'axe x ; « spokes » rayons visibles.
function wheel(parent, pos, radius, tyre, rim, spokes = 0) {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  add(g, new THREE.TorusGeometry(radius - tyre, tyre, 10, 32).rotateY(Math.PI / 2), rubber());
  if (spokes) {
    add(g, new THREE.TorusGeometry(radius - tyre * 2.2, 0.012, 6, 32).rotateY(Math.PI / 2), rim);
    for (let i = 0; i < spokes; i++) add(g, new THREE.CylinderGeometry(0.006, 0.006, (radius - tyre) * 2, 5), rim, { rot: [(i / spokes) * Math.PI, 0, 0], outline: 0 });
    add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.09, 10).rotateZ(Math.PI / 2), rim);
  } else {
    add(g, new THREE.CylinderGeometry(radius - tyre * 1.6, radius - tyre * 1.6, tyre * 1.7, 20).rotateZ(Math.PI / 2), rim);
    add(g, new THREE.BoxGeometry(tyre * 1.85, (radius - tyre * 1.6) * 1.5, radius * 0.16), rubber(), { outline: 0 });
  }
  g.userData.radius = radius;
  return g;
}
const spin = (wheels, distance) => wheels.forEach((w) => { w.rotation.x = distance / w.userData.radius; });

// Le promeneur, avec son sac à dos assorti aux chaussures.
function explorer(look) {
  const h = new Humanoid({ outline: 0.009, ...look });
  const bag = new THREE.Group();
  h.spine.add(bag);
  h.bag = bag;
  h.dressBag = () => {
    bag.clear();
    bag.position.z = -((h.shape?.z ?? 1) - 1) * 0.12; // le sac suit la carrure
    const color = new THREE.Color(h.look.shoes);
    const dark = `#${color.clone().multiplyScalar(0.68).getHexString()}`;
    add(bag, new RoundedBoxGeometry(0.27, 0.33, 0.15, 3, 0.065), paint(h.look.shoes, 0.65, 0), { pos: [0, 0.27, -0.185], outline: 0.009 });
    add(bag, new RoundedBoxGeometry(0.19, 0.13, 0.055, 2, 0.024), paint(dark, 0.7, 0), { pos: [0, 0.2, -0.265], outline: 0.008 });
  };
  h.dressBag();
  return h;
}

// La hauteur de la voix : choisie par le joueur, plus aiguë chez les enfants.
export const pitchOf = (look) => ({ aigue: 1.38, grave: 0.72 }[look.voice] ?? 1) * ({ enfant: 1.28, ado: 1.12, aine: 0.92 }[look.age] ?? 1);
// Sur ces véhicules, les appuis ne bougent pas avec la taille du promeneur.
const ANCHORED = new Set(['auto', 'velo', 'cheval', 'scooter']);

// Les gestes de la roue : expressions, danses en mesure, petits mouvements.
function emote(h, s, a) {
  const e = env(a.k, 0.12, 0.14);
  const beat = (s.beat ?? a.t * 2.2) * Math.PI;
  if (a.id === 'rire') {
    const shake = Math.sin(a.t * 14) * 0.06;
    h.posture(HIP - 0.04 * e, 0, (-0.16 + shake) * e);
    for (let i = 0; i < 2; i++) h.foot(i, (i ? 1 : -1) * 0.13, 0, 0);
    h.hand(0, lerp(-0.27, -0.07, e), lerp(0.86, 1.05 + shake, e), lerp(0.05, 0.2, e));
    h.hand(1, lerp(0.27, 0.1, e), lerp(0.86, 1.0 + shake, e), lerp(0.05, 0.2, e));
  } else if (a.id === 'surprise') {
    for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * lerp(0.27, 0.17, e), lerp(0.86, 1.52, e), lerp(0.05, 0.19, e));
    s.move.dy = Math.sin(Math.min(1, a.t * 2.8) * Math.PI) * 0.16;
  } else if (a.id === 'joie') {
    const hop = Math.abs(Math.sin(a.t * 7.5));
    s.move.dy = hop * 0.22 * e;
    for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * lerp(0.27, 0.42, e), lerp(0.86, 1.95 + hop * 0.08, e), 0.06);
  } else if (a.id === 'peur') {
    const tremble = Math.sin(a.t * 34) * 0.012 * e;
    h.posture(HIP - 0.16 * e, -0.06 * e, 0.2 * e);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.13, 0, i ? 0.1 : -0.16 * e);
      h.hand(i, side * lerp(0.27, 0.1, e) + tremble, lerp(0.86, 1.32, e), lerp(0.05, 0.3, e));
    }
  } else if (a.id === 'twist') {
    const turn = Math.sin(beat) * 0.6 * e;
    h.posture(HIP - (0.09 + Math.abs(Math.sin(beat * 0.5)) * 0.05) * e, 0, 0.12 * e, turn);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.16, 0, side * -turn * 0.12);
      h.hand(i, side * 0.27 - Math.sin(beat) * 0.22 * e, lerp(0.86, 1.04, e), 0.3 * e + side * Math.sin(beat) * 0.16 * e);
    }
  } else if (a.id === 'disco') {
    const up = Math.floor((s.beat ?? a.t * 2.2) / 1) % 2 === 0;
    h.posture(HIP - Math.abs(Math.sin(beat)) * 0.07 * e, 0, 0, Math.sin(beat * 0.5) * 0.2 * e, Math.sin(beat) * 0.12 * e);
    for (let i = 0; i < 2; i++) h.foot(i, (i ? 1 : -1) * 0.17, 0, 0);
    h.hand(0, -0.22, lerp(0.86, 0.96, e), 0.06);
    if (up) h.hand(1, lerp(0.27, 0.56, e), lerp(0.86, 2.02, e), 0.1);
    else h.hand(1, lerp(0.27, -0.24, e), lerp(0.86, 0.72, e), 0.26);
  } else if (a.id === 'valse') {
    const three = (s.beat ?? a.t * 2.2) % 3;
    h.posture(HIP - 0.02 + Math.sin((three / 3) * Math.PI) * 0.06 * e, 0, -0.04 * e, 0, Math.sin(a.t * 1.6) * 0.07 * e);
    for (let i = 0; i < 2; i++) {
      const lift = Math.max(0, Math.sin(beat + i * Math.PI)) * 0.09 * e;
      h.foot(i, (i ? 1 : -1) * 0.12, lift, Math.sin(beat * 0.5 + i * Math.PI) * 0.18 * e);
    }
    h.hand(0, lerp(-0.27, -0.42, e), lerp(0.86, 1.38, e), lerp(0.05, 0.24, e));
    h.hand(1, lerp(0.27, 0.14, e), lerp(0.86, 1.16, e), lerp(0.05, 0.34, e));
    s.move.ry = a.k * TAU * 2;
  } else if (a.id === 'robot') {
    const step = Math.floor((s.beat ?? a.t * 2.2) * 2) % 4;
    h.posture(HIP, 0, 0, [-0.35, 0, 0.35, 0][step]);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, high = (step + i * 2) % 4 < 2;
      h.foot(i, side * 0.12, 0, 0);
      h.hand(i, side * (high ? 0.4 : 0.26), high ? 1.5 : 1.06, high ? 0.08 : 0.3);
    }
    h.neck.rotation.y += [0.5, 0, -0.5, 0][step];
  } else if (a.id === 'tape') {
    h.hand(1, lerp(0.27, a.meet ? 0.03 : 0.24, e), lerp(0.86, 1.74, e), lerp(0.05, 0.36 + Math.sin(a.k * Math.PI * 3) * 0.1, e));
  } else if (a.id === 'lancer') {
    const back = a.k < 0.4;
    h.posture(HIP - 0.03, 0, back ? -0.1 : 0.22, back ? 0.3 : -0.15);
    h.foot(0, -0.12, 0, 0.18);
    h.foot(1, 0.12, 0, -0.16);
    h.hand(1, back ? 0.36 : 0.14, back ? 1.55 : 1.5 - (a.k - 0.4) * 0.9, back ? -0.24 : 0.56);
    h.hand(0, -0.3, 1.1, 0.3);
  }
}

// Les nages : le crawl, le dos crawlé, la brasse et le plongeon.
// Les pieds dans l'eau : les bras flottent à la surface, et le corps répond à ce qui lui arrive.
function wadePose(h, s, move) {
  const { depth, react, moving } = s.wade, t = s.time, water = depth + 0.08;
  const id = react?.id, k = react?.t ?? 0;
  const both = (x, y, z) => [0, 1].forEach((i) => h.hand(i, (i ? 1 : -1) * x(i), y(i), z(i)));
  if (id === 'froid') {
    // Les bras croisés sur la poitrine, et l'on grelotte.
    h.hand(0, 0.13, 1.24, 0.22);
    h.hand(1, -0.13, 1.32, 0.24);
    move.ry = Math.sin(t * 38) * 0.035;
    move.dy += 0.04;
  } else if (id === 'vague') {
    // Les bras en l'air, sur la pointe des pieds.
    both(() => 0.56, (i) => 1.85 + Math.sin(t * 9 + i) * 0.08, () => 0.14);
    move.dy += Math.sin(Math.min(1, k * 1.4) * Math.PI) * 0.22;
  } else if (id === 'eclabousse') {
    both(() => 0.2, (i) => water + Math.max(0, Math.sin(t * 9 + i * Math.PI)) * 0.4, (i) => 0.42 + Math.sin(t * 9 + i * Math.PI) * 0.22);
    h.neck.rotation.x += 0.15;
  } else if (id === 'asperge') {
    // Les mains puisent l'eau puis la versent sur la tête.
    const up = Math.min(1, Math.max(0, Math.sin(k * Math.PI * 2 - Math.PI / 2) * 1.4 + 0.3));
    both(() => 0.14, () => water + (1.95 - water) * up, () => 0.4 - up * 0.26);
  } else if (id === 'accroupi') {
    move.dy -= Math.max(0, 1.5 - depth) * Math.min(1, k * 3);
    const under = Math.min(1.45, water + Math.max(0, 1.5 - depth) * Math.min(1, k * 3));
    both(() => 0.62, (i) => under + Math.sin(t * 2 + i * 3) * 0.05, (i) => 0.18 + Math.sin(t * 1.6 + i * 2) * 0.14);
  } else if (id === 'essorer') {
    both(() => 0.46, () => 1.05, (i) => 0.08 + Math.sin(t * 24 + i * Math.PI) * 0.14);
    move.ry = Math.sin(t * 20) * 0.28 * (1 - k / react.time);
  } else if (depth > 0.7 && depth < 1.5) {
    both((i) => 0.55 + Math.sin(t * 1.3 + i) * 0.05, (i) => water + Math.sin(t * 2 + i) * 0.03, (i) => (moving ? Math.sin(t * 5 + i * Math.PI) * 0.3 : 0.14));
  }
}

function swimPose(h, s) {
  const p = s.stance, t = s.time, moving = Math.min(1, s.k * 6);
  const style = p.style ?? 'crawl', back = style === 'dos' || Boolean(p.float), dive = p.dive;
  h.posture(HIP, 0, 0.05);
  // Couché sur l'eau quand on avance, debout quand on flotte : sur le dos, on fait aussi la planche.
  // Avec une bouée, on reste droit dans son rond.
  p.lie = (p.lie ?? 0) + ((dive !== undefined || p.float ? 1 : p.buoy ? 0 : back || moving > 0.3 ? 1 : 0) - (p.lie ?? 0)) * Math.min(1, s.dt * 4);
  const lie = p.lie;
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    if (dive !== undefined) {
      // Les bras devant la tête, les jambes jointes qui battent.
      h.foot(i, side * 0.08, 0.04, Math.sin(t * 12 + i * Math.PI) * 0.14);
      h.hand(i, side * 0.09, 1.92, 0.08);
    } else if (back) {
      const a = t * 3.8 + i * Math.PI, push = moving > 0.3 && !p.float ? 1 : 0;
      h.foot(i, side * 0.12, 0.06 + Math.sin(t * 8 + i * Math.PI) * 0.06, Math.sin(t * 8 + i * Math.PI) * 0.18);
      // Le bras passe par-dessus, hors de l'eau, et revient le long du corps.
      if (push) h.hand(i, side * 0.34, 1.2 + Math.cos(a) * 0.74, 0.06 - Math.sin(a) * (Math.sin(a) < 0 ? 0.6 : 0.24));
      else h.hand(i, side * (0.62 + Math.sin(t * 2.2) * 0.06), 1.16, 0.05);
    } else if (moving <= 0.3) {
      h.foot(i, side * (0.14 + Math.sin(t * 3 + i * Math.PI) * 0.08), 0.18 + Math.cos(t * 3 + i * Math.PI) * 0.1, Math.sin(t * 3 + i * Math.PI) * 0.18);
      h.hand(i, side * (0.5 + Math.sin(t * 2.4) * 0.12), 1.18, 0.24 + Math.cos(t * 2.4) * 0.16);
    } else if (style === 'brasse') {
      // Les deux bras ensemble : ils s'allongent, s'écartent puis reviennent ; les jambes en grenouille.
      const a = t * 4.2, reach = Math.cos(a), sweep = Math.max(0, Math.sin(a));
      const kick = Math.max(0, -Math.cos(a));
      h.foot(i, side * (0.1 + Math.max(0, Math.sin(a)) * 0.3), 0.08 + kick * 0.34, -kick * 0.12);
      h.hand(i, side * (0.1 + sweep * 0.56), 1.32 + reach * 0.56, 0.3 + reach * 0.08);
    } else {
      const a = t * 4.6 + i * Math.PI;
      h.foot(i, side * 0.11, 0.12, Math.sin(t * 9 + i * Math.PI) * 0.2);
      // Sous le ventre on tire, par-dessus le dos on ramène : le bras sort de l'eau.
      h.hand(i, side * 0.32, 1.2 + Math.cos(a) * 0.72, 0.08 + Math.sin(a) * (Math.sin(a) > 0 ? 0.34 : 0.5));
    }
  }
  s.move.py = HIP;
  if (dive !== undefined) {
    // La tête la première, sous la surface, puis on remonte.
    const down = Math.sin(dive * Math.PI), rise = Math.cos(dive * Math.PI);
    s.move.rx = 1.5 + rise * 0.55;
    s.move.dy = -0.95 - down * 1.15;
    h.neck.rotation.x -= 0.5;
  } else if (back) {
    // Sur le dos : on se retourne et l'on se couche en arrière, la tête dans le sens de la nage.
    s.move.ry = Math.PI;
    s.move.rx = lie * 1.42;
    s.move.dy = -0.84 + Math.sin(t * 2.6) * 0.03;
    h.neck.rotation.x += lie * 0.42;
  } else {
    const flat = style === 'brasse' ? 0.98 : 1.1, bob = style === 'brasse' && moving > 0.3 ? Math.sin(t * 4.2) * 0.08 : Math.sin(t * 2.6) * 0.035;
    s.move.rx = 0.16 + lie * flat;
    s.move.dy = -1.22 + lie * 0.43 + bob;
    h.neck.rotation.x -= lie * flat * 0.95;
  }
  // Les acrobaties : grand plongeon, vrille, éclaboussures, et la nage sous la surface.
  if (p.leap !== undefined) {
    const up = Math.sin(p.leap * Math.PI);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.08, 0.04, 0);
      h.hand(i, side * 0.1, 1.95, 0.08);
    }
    s.move.ry = 0;
    s.move.rx = p.leap * 3.6;
    s.move.dy = -1.15 + up * 2.9 - (p.leap > 0.8 ? (p.leap - 0.8) * 4 : 0);
  } else if (p.splashing > 0) {
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, k = Math.sin(t * 15 + i * Math.PI);
      h.hand(i, side * (0.26 + k * 0.06), 1.3 + k * 0.28, 0.5 - k * 0.1);
    }
    s.move.ry = 0;
    s.move.rx = 0.05;
    s.move.dy = -1.05 + Math.abs(Math.sin(t * 15)) * 0.07;
  }
  if (p.roll !== undefined) s.move.ry += p.roll * Math.PI * 2;
  p.sunk = (p.sunk ?? 0) + ((p.under > 0 ? 1 : 0) - (p.sunk ?? 0)) * Math.min(1, s.dt * 5);
  s.move.dy -= p.sunk * 0.6;
  if (p.hit) {
    // Renversé par la vague : on tourbillonne, les bras battent l'air, la tête disparaît puis ressort.
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, k = t * 11 + i * Math.PI;
      h.hand(i, side * (0.42 + Math.sin(k) * 0.16), 1.5 + Math.cos(k) * 0.45, Math.sin(k * 0.7) * 0.4);
      h.foot(i, side * 0.16, 0.14 + Math.sin(k) * 0.14, Math.cos(k) * 0.3);
    }
    s.move.ry = p.hit.t * 4.5;
    s.move.rx = Math.sin(t * 5) * 0.55;
    s.move.dy = -1.55 + Math.sin(t * 6.5) * 0.45;
  }
  // La houle du large porte le nageur.
  s.move.dy += p.wave ?? 0;
  // Une vague passe : elle soulève un instant.
  if (p.bob > 0) {
    s.move.dy += Math.sin(p.bob * Math.PI) * 0.34;
    p.bob = Math.max(0, p.bob - s.dt * 1.3);
  }
  // On s'essuie le visage en remontant.
  if (p.wipe > 0 && lie < 0.5) for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * 0.07, 1.86 + Math.sin(t * 7) * 0.04, 0.2);
}

// Assis, nager, grimper, porter, tenir la main : ce qui dure tant qu'on ne bouge pas autrement.
export function stance(h, s) {
  const p = s.stance, t = s.time;
  if (p.kind === 'sit') {
    const seat = p.seat;
    // Sur un rebord, le bassin recule au-dessus de la margelle, derrière les pieds.
    h.posture(seat ? seat + 0.1 : 0.2, seat ? -0.3 : 0, seat ? -0.03 : -0.16);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.14, 0.02, seat ? 0.2 : 0.7 - i * 0.1);
      h.hand(i, side * (seat ? 0.25 : 0.31), seat ? seat + 0.05 : 0.08, seat ? -0.3 : -0.24);
    }
    h.neck.rotation.y += Math.sin(t * 0.37) * 0.35;
  } else if (p.kind === 'balls') {
    // Accroupi dans la mer de balles : la tête seule dépasse, et l'on regarde alentour.
    h.posture(HIP - 0.25, 0, 0.08);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.16, 0.02, 0.06);
      h.hand(i, side * 0.3, 0.8, 0.24);
    }
    h.neck.rotation.y += Math.sin(t * 0.9) * 0.55;
    s.move.dy = p.deep - 1.2 + Math.sin(t * 2.2) * 0.015;
  } else if (p.kind === 'swim') {
    swimPose(h, s);
  } else if (p.kind === 'climb') {
    const phase = p.y * 8.5;
    h.posture(HIP, 0.02, 0.06);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, swing = Math.sin(phase + i * Math.PI);
      h.foot(i, side * 0.14, 0.12 + Math.max(0, swing) * 0.34, 0.24);
      h.hold(i, side * 0.22, 1.56 + Math.max(0, -swing) * 0.36, 0.34);
    }
    h.neck.rotation.x -= 0.35;
  } else if (p.kind === 'buried') {
    // Sous le sable : sur le dos, sur le ventre, assis, debout jusqu'au cou ou la tête la première.
    const pose = p.pose ?? 'back';
    h.posture(pose === 'sit' ? 0.2 : HIP, pose === 'sit' ? -0.3 : 0, pose === 'sit' ? -0.1 : 0);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      if (pose === 'sit') {
        h.foot(i, side * 0.14, 0.02, 0.72);
        h.hand(i, side * 0.33, 0.1, -0.26);
        continue;
      }
      if (pose === 'knees') h.foot(i, side * 0.16, 0.42, 0.04);
      else if (pose === 'star') h.foot(i, side * 0.46, 0.1, 0);
      else h.foot(i, side * 0.13, 0.02, 0.04);
      if (pose === 'elbows') h.hand(i, side * 0.13, 1.8, -0.14);
      else if (pose === 'star') h.hand(i, side * 0.82, 1.4, 0);
      else h.hand(i, side * 0.26, 0.86, 0);
    }
    h.neck.rotation.y += Math.sin(t * 0.5) * 0.4;
    s.move.py = 0;
    if (pose === 'sit') s.move.dy = 0.02;
    else if (pose === 'neck') s.move.dy = -1.2;
    else if (pose === 'upside') {
      s.move.rx = Math.PI;
      s.move.py = HIP;
      s.move.dy = -0.82 + Math.sin(t * 5) * 0.03;
    } else if (pose === 'belly') {
      s.move.rx = 1.5;
      s.move.dy = 0.14;
      h.neck.rotation.x -= 0.55;
    } else {
      s.move.rx = -1.5;
      s.move.dy = 0.1;
      h.neck.rotation.x += 0.35;
    }
  } else if (p.kind === 'tube') {
    const pose = p.pose;
    if (pose === 'lie') {
      // Allongé sur la bouée, les mains derrière la tête.
      h.posture(HIP, 0, 0);
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        h.foot(i, side * 0.16, 0.02, 0.05);
        h.hand(i, side * 0.13, 1.8, -0.14);
      }
      s.move.rx = -1.45;
      s.move.py = 0;
      s.move.dy = 0.5;
      h.neck.rotation.x += 0.4;
    } else if (pose === 'seat') {
      // Assis dans le creux, les jambes par-dessus le boudin.
      h.posture(0.25, -0.3, -0.3);
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        h.foot(i, side * 0.24, 0.4 + Math.sin(t * 3 + i * Math.PI) * 0.07, 0.86);
        h.hand(i, side * 0.62, 0.42, -0.1 + (p.paddle ?? 0) * Math.sin(t * 7) * 0.25);
      }
      s.move.dy = 0.14;
    } else if (pose === 'jump') {
      // En l'air, les genoux repliés et les bras au ciel.
      h.posture(HIP, 0, 0.15);
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        h.foot(i, side * 0.18, 0.45, 0.3);
        h.hand(i, side * 0.45, 2.05, 0.1);
      }
    } else {
      // Le buste dans l'anneau, les bras posés dessus, les jambes dans l'eau.
      h.posture(HIP, 0, 0.05);
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        h.foot(i, side * 0.15, 0.12 + Math.sin(t * 4 + i * Math.PI) * 0.1, Math.sin(t * 4 + i * Math.PI) * 0.14);
        h.hand(i, side * 0.66, 1.3, 0.18 + (p.paddle ?? 0) * Math.sin(t * 7 + i * Math.PI) * 0.3);
      }
      s.move.dy = -0.95;
    }
  } else if (p.kind === 'transat') {
    if (p.flat) {
      // Sur la serviette : tout du long sur le dos, les bras le long du corps.
      h.posture(HIP, 0, 0);
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        h.foot(i, side * 0.13, 0.02, 0.04);
        h.hand(i, side * 0.34, 0.86, 0.02);
      }
      h.neck.rotation.x += 0.3;
      s.move.rx = -1.52;
      s.move.py = 0;
      s.move.dy = 0.16;
    } else {
      // Sur le transat : le dos contre le dossier, les jambes allongées.
      h.posture(p.seat + 0.14, -0.12, -0.72);
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        h.foot(i, side * 0.15, p.seat + 0.02, 0.7, 0.1);
        h.hand(i, side * 0.31, p.seat + 0.2, 0.08);
      }
    }
    h.neck.rotation.y += Math.sin(t * 0.4) * 0.3;
  } else if (p.kind === 'golf') {
    // Au mini-golf : penché sur la balle, le club tenu à deux mains.
    const sw = p.swing;
    h.posture(HIP - 0.07, -0.03, 0.34, sw * 0.5);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.2, 0.02, 0.04);
      h.hand(i, sw * 0.4 + side * 0.03, 0.86 + Math.abs(sw) * 0.42, 0.3);
    }
    h.neck.rotation.x += 0.3 - Math.abs(sw) * 0.15;
  } else if (p.kind === 'vendor') {
    // Derrière le comptoir : les mains s'affairent sur le plan de travail.
    const busy = p.busy ?? 0;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.hand(i, side * 0.2 + Math.cos(t * 9 + i * 3) * 0.07 * busy, 1.06 + Math.sin(t * 9 + i * 2) * 0.05 * busy, 0.36);
    }
    h.neck.rotation.x += 0.12;
  } else if (p.kind === 'pony') {
    // À califourchon sur le poney de la ferme, les mains sur les rênes.
    h.posture(1.11 + p.bounce, -0.05, 0.07);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.31, 0.54 + p.bounce, 0.14, 0.8);
      h.hold(i, side * 0.07, 1.25 + p.bounce, 0.36);
    }
  } else if (p.kind === 'zip' && p.sit) {
    // Assis dans le toboggan, les mains en l'air.
    h.posture(0.34, -0.25, -0.1);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.13, 0.1, 0.72);
      h.hand(i, side * 0.46, 1.3 + Math.sin(t * 6 + i * 2) * 0.08, 0.1);
    }
  } else if (p.kind === 'zip') {
    // Suspendu à la poulie, les jambes ramenées devant.
    h.posture(HIP, 0, 0.1);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.13, 0.3 + Math.sin(t * 5 + i) * 0.06, 0.3);
      h.hold(i, side * 0.13, 1.95, 0.08);
    }
  } else if (p.kind === 'porter') {
    // Quelqu'un sur les épaules : les mains tiennent ses chevilles.
    for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * 0.24, 1.16, 0.36);
  } else if (p.kind === 'epaules') {
    // Sur les épaules : les jambes pendent devant, les mains sur la tête du porteur.
    h.posture(HIP, 0, 0.06);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.22, 0.46 + Math.sin(t * 4 + i * 3) * 0.04, 0.4, 0.3);
      h.hand(i, side * 0.13, 1.25, 0.24);
    }
  } else if (p.kind === 'carry') {
    for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * p.wide, 1.04, 0.34);
  } else if (p.kind === 'hand') {
    h.hand(p.arm, (p.arm ? 1 : -1) * 0.41, 0.9 + Math.sin(t * 3) * 0.015, 0.03);
  }
}

// Saluer, danser, saluer de loin, salto : les gestes à pied, partagés avec l'ami qui vous accompagne.
export function actPose(h, s, a) {
  if (a.duo) return void a.duo.pose(h, s, a);
  if (a.id === 'etoile') {
    // Au trampoline : bras et jambes en croix.
    const e = env(a.k);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * lerp(0.13, 0.55, e), lerp(0.02, 0.24, e), 0);
      h.hand(i, side * lerp(0.27, 0.72, e), lerp(0.86, 1.82, e), 0.05);
    }
    return;
  }
  if (a.id !== 'wave' && a.id !== 'dance' && a.id !== 'salto') return emote(h, s, a);
  if (a.id === 'wave') {
    const e = env(a.k);
    h.hand(1, lerp(0.27, 0.46 + Math.sin(a.t * 11) * 0.13, e), lerp(0.86, 1.86, e), lerp(0.05, 0.12, e));
  } else if (a.id === 'dance') {
    const beat = s.beat != null ? s.beat * Math.PI : a.t * 7.4, e = env(a.k, 0.1, 0.1);
    h.posture(HIP - (0.06 + Math.abs(Math.sin(beat)) * 0.07) * e, 0, 0.05, Math.sin(beat * 0.5) * 0.5 * e, Math.sin(beat) * 0.14 * e);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, up = Math.sin(beat * 0.5 + i * Math.PI) > 0;
      h.foot(i, side * (0.13 + Math.max(0, Math.sin(beat * 0.5 + i * Math.PI)) * 0.16 * e), Math.max(0, Math.sin(beat + i * Math.PI)) * 0.15 * e, 0);
      h.hand(i, side * (up ? 0.36 : 0.45), lerp(0.86, up ? 1.82 + Math.sin(beat) * 0.1 : 1.05, e), up ? 0.12 : 0.3);
    }
    s.move.ry = ease(smooth(a.k, 0.62, 0.86)) * TAU;
  } else if (a.id === 'salto') {
    const tuck = Math.sin(a.k * Math.PI);
    h.posture(HIP - tuck * 0.1, 0, tuck * 0.7);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      h.foot(i, side * 0.11, tuck * 0.52, tuck * 0.2);
      h.hand(i, side * 0.25, lerp(0.86, 0.95, tuck), 0.05 + tuck * 0.4);
    }
    Object.assign(s.move, { rx: ease(a.k) * TAU, py: 1.0 });
  }
}

// La cadence et l'allure suivent la vraie vitesse (en m/s), pour que les pieds ne patinent pas :
// on marche jusqu'à 2,5 m/s, puis la course prend le relais, à grandes foulées.
export const cadence = (v) => (Math.PI * v) / Math.min(2.8, Math.max(0.72, 0.62 + 0.2 * v));
export const gait = (v) => (v < 1 ? v / 3 : v < 2.5 ? 1 / 3 + (v - 1) / 9 : Math.min(1, 0.5 + ((v - 2.5) / 3.5) * 0.45));

// Chaque véhicule renvoie son objet et la façon dont le promeneur s'y tient.
const BUILD = {
  walk() {
    return {
      group: new THREE.Group(),
      pose(h, s) {
        const kind = s.stance?.kind;
        h.walk(s.phase, gait(Math.abs(s.speed)), s.time, s.air && kind !== 'swim' && kind !== 'climb' ? 1 : 0, { ground: kind ? null : s.ground, turn: s.turn, crouch: kind ? 0 : s.crouch ?? 0 });
        if (s.stance) stance(h, s);
        if (s.act) actPose(h, s, s.act);
      },
    };
  },

  rollers() {
    const group = new THREE.Group();
    const boot = paint('#9b7bff', 0.4), roller = paint('#ffd23f', 0.35);
    return {
      group,
      attach(h) {
        this.parts = h.legs.map((leg) => {
          const g = new THREE.Group();
          g.position.set(0, -0.47, 0.035);
          box(g, 0.12, 0.09, 0.26, boot, [0, 0.015, 0]);
          box(g, 0.05, 0.035, 0.3, chrome(), [0, -0.045, 0]);
          g.userData.wheels = [-0.1, 0, 0.1].map((z) => add(g, new THREE.CylinderGeometry(0.038, 0.038, 0.035, 12).rotateZ(Math.PI / 2), roller, { pos: [0, -0.075, z] }));
          leg.lower.add(g);
          return g;
        });
      },
      detach() { this.parts.forEach((g) => g.removeFromParent()); },
      pose(h, s) {
        const glide = Math.min(1, s.k * 2.5);
        const a = s.phase * 0.55;
        const air = s.air;
        h.posture(HIP + 0.04 - 0.09 * glide - (air ? 0.06 : 0), 0, 0.12 + 0.3 * glide, 0, Math.sin(a) * 0.09 * glide);
        for (let i = 0; i < 2; i++) {
          const side = i ? 1 : -1;
          const push = Math.max(0, Math.sin(a + i * Math.PI)) * glide;
          const back = Math.max(0, -Math.sin(a + i * Math.PI)) * glide;
          h.foot(i, side * (0.11 + push * 0.3), 0.1 + back * 0.09 + (air ? 0.22 : 0), -push * 0.24 + back * 0.08);
          const swing = Math.sin(a + i * Math.PI) * 0.34 * glide;
          h.hand(i, side * (air ? 0.5 : 0.3), air ? 1.35 : 0.9 + Math.abs(swing) * 0.3, 0.1 + swing);
        }
        const a2 = s.act;
        if (!a2) return;
        const e = env(a2.k);
        if (a2.id === 'pirouette') {
          h.posture(HIP + 0.02, 0, 0.05);
          for (let i = 0; i < 2; i++) {
            const side = i ? 1 : -1;
            h.foot(i, side * 0.08, i ? 0.1 : 0.1 + 0.3 * e, i ? 0 : 0.05);
            h.hand(i, side * lerp(0.6, 0.08, e), lerp(1.2, 1.9, e), 0.1);
          }
          s.move.ry = ease(a2.k) * TAU * 3;
        } else if (a2.id === 'arabesque') {
          h.posture(HIP + 0.02 - 0.06 * e, 0, 0.1 + 1.0 * e);
          h.foot(0, -0.09, 0.1, 0.04);
          h.foot(1, 0.11, 0.1 + 0.82 * e, -0.82 * e);
          h.hand(0, -lerp(0.3, 0.72, e), lerp(0.9, 1.25, e), 0.2 + 0.35 * e);
          h.hand(1, lerp(0.3, 0.72, e), lerp(0.9, 1.25, e), 0.2 + 0.35 * e);
        } else if (a2.id === 'split') {
          h.posture(HIP - 0.06, 0, 0.25 * e);
          for (let i = 0; i < 2; i++) {
            const side = i ? 1 : -1;
            h.foot(i, side * lerp(0.12, 0.74, e), 0.1 + 0.42 * e, 0.06);
            h.hand(i, side * lerp(0.3, 0.55, e), lerp(1.0, 0.7, e), 0.2);
          }
        }
      },
    };
  },

  skate() {
    const group = new THREE.Group();
    const spinner = new THREE.Group(); // la planche tourne autour de son propre axe
    spinner.position.y = 0.1;
    group.add(spinner);
    const board = new THREE.Group();
    board.position.y = -0.1;
    spinner.add(board);
    box(board, 0.27, 0.035, 0.86, paint('#ff4f8b'), [0, 0.125, 0]);
    box(board, 0.25, 0.012, 0.8, paint('#211d2e', 0.95, 0), [0, 0.148, 0]);
    for (const z of [-0.45, 0.45]) box(board, 0.25, 0.028, 0.14, paint('#ff4f8b'), [0, 0.145, z], { rot: [-Math.sign(z) * 0.32, 0, 0] });
    const wheels = [];
    for (const z of [-0.29, 0.29]) {
      box(board, 0.2, 0.035, 0.06, chrome(), [0, 0.085, z]);
      for (const x of [-0.13, 0.13]) wheels.push(wheel(board, [x, 0.052, z], 0.052, 0.018, paint('#ffd23f')));
    }
    return {
      group,
      pose(h, s) {
        spin(wheels, s.distance);
        board.rotation.x = s.air ? Math.sin(Math.min(1, s.airTime * 2.6) * TAU) * 0.3 : 0;
        // Debout de côté ; un pied pousse de temps en temps.
        const cycle = (s.time * 0.9) % 2.2;
        const push = s.throttle && !s.air && cycle < 0.7 ? Math.sin((cycle / 0.7) * Math.PI) : 0;
        const turn = -1.3;
        h.group.rotation.y = turn;
        h.posture(HIP + 0.08 - push * 0.09 - (s.air ? 0.13 : 0), 0, 0.16, 0, -s.steer * 0.12);
        h.neck.rotation.y = -turn * 0.82;
        h.foot(0, -0.24, 0.155 + (s.air ? 0.1 : 0), 0);
        h.foot(1, 0.24 - push * 0.3, 0.155 - push * 0.155 + (s.air ? 0.1 : 0), push * 0.24);
        const sway = Math.sin(s.time * 2.1) * 0.04 + push * 0.12;
        h.hand(0, -0.47, 1.02 + sway + (s.air ? 0.25 : 0), 0.1);
        h.hand(1, 0.47, 1.02 - sway + (s.air ? 0.25 : 0), 0.1);
        spinner.rotation.z = 0;
        spinner.position.y = 0.1;
        const a = s.act;
        if (!a) return;
        if (a.id === 'kickflip') {
          const hop = Math.sin(a.k * Math.PI);
          spinner.rotation.z = ease(a.k) * TAU;
          spinner.position.y = 0.1 + hop * 0.14;
          for (let i = 0; i < 2; i++) h.foot(i, i ? 0.24 : -0.24, 0.155 + hop * 0.42, 0);
        } else if (a.id === 'manual') {
          const e = env(a.k);
          h.hand(0, -0.55, 1.15 + Math.sin(a.t * 7) * 0.12 * e, 0.1);
          h.hand(1, 0.55, 1.15 - Math.sin(a.t * 7) * 0.12 * e, 0.1);
          Object.assign(s.move, { rx: -0.27 * e, py: 0.05, pz: -0.3 });
        } else if (a.id === 'tour') s.move.ry = ease(a.k) * TAU;
      },
    };
  },

  trott() {
    const group = new THREE.Group();
    const body = paint('#2a2d3a', 0.35, 0.6), accent = paint('#ff7a1a', 0.35);
    box(group, 0.22, 0.07, 0.72, body, [0, 0.17, -0.02]);
    box(group, 0.2, 0.012, 0.6, paint('#14131a', 0.95, 0), [0, 0.212, -0.05]);
    box(group, 0.235, 0.025, 0.5, accent, [0, 0.14, -0.02]);
    const front = new THREE.Group();
    front.position.set(0, 0, 0.42);
    group.add(front);
    tube(front, V(0, 0.17, 0), V(0, 1.13, -0.07), 0.032, body);
    tube(front, V(-0.25, 1.13, -0.07), V(0.25, 1.13, -0.07), 0.022, body);
    for (const x of [-0.22, 0.22]) add(front, new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10).rotateZ(Math.PI / 2), rubber(), { pos: [x, 1.13, -0.07] });
    add(front, new THREE.SphereGeometry(0.045, 12, 10), mat('#fff6c8', { glow: [0.8, 2.2] }), { pos: [0, 0.99, -0.015] });
    box(front, 0.12, 0.05, 0.02, accent, [0, 1.15, -0.05]);
    const wheels = [wheel(front, [0, 0.12, 0.05], 0.12, 0.035, chrome()), wheel(group, [0, 0.12, -0.44], 0.12, 0.035, chrome())];
    add(group, new THREE.SphereGeometry(0.03, 10, 8), mat('#ff2d3a', { glow: [1.2, 2.5] }), { pos: [0, 0.2, -0.4] });
    return {
      group,
      pose(h, s) {
        spin(wheels, s.distance);
        front.rotation.y = s.steer * 0.3;
        h.posture(HIP + 0.19 - (s.air ? 0.12 : 0), -0.09, 0.14 + s.k * 0.1, 0, -s.steer * 0.08);
        h.foot(0, -0.06, 0.22 + (s.air ? 0.08 : 0), -0.18);
        h.foot(1, 0.06, 0.22 + (s.air ? 0.08 : 0), 0.12);
        const turn = s.steer * 0.09;
        h.hold(0, -0.21, 1.14, 0.34 + turn);
        h.hold(1, 0.21, 1.14, 0.34 - turn);
        const a = s.act;
        if (a?.id === 'wheelie') Object.assign(s.move, { rx: -0.42 * env(a.k, 0.25, 0.25), py: 0.12, pz: -0.44 });
        else if (a?.id === 'barspin') {
          front.rotation.y = ease(a.k) * TAU;
          const lift = Math.sin(a.k * Math.PI);
          h.hand(0, -0.3, 1.14 + lift * 0.4, 0.3);
          h.hand(1, 0.3, 1.14 + lift * 0.4, 0.3);
        }
      },
    };
  },

  velo() {
    const group = new THREE.Group();
    const frame = paint('#e8485f', 0.3, 0.55), metal = chrome(), leather = paint('#4a2f1d', 0.6, 0);
    const B = V(0, 0.34, -0.05), S = V(0, 0.85, -0.22), H = V(0, 0.87, 0.36), R = V(0, 0.34, -0.55), F = V(0, 0.34, 0.57);
    for (const [a, b] of [[B, S], [S, H], [H, B]]) tube(group, a, b, 0.026, frame);
    const stays = [];
    for (const x of [-0.045, 0.045]) {
      stays.push(tube(group, V(x, B.y, B.z), V(x, R.y, R.z), 0.015, frame));
      stays.push(tube(group, V(x, S.y - 0.04, S.z), V(x, R.y, R.z), 0.015, frame));
    }
    // Le tandem : une seconde selle, un guidon et un pédalier derrière.
    const BACK = 0.57, tandem = new THREE.Group();
    tandem.visible = false;
    group.add(tandem);
    const B2 = V(0, B.y, B.z - BACK), S2 = V(0, S.y, S.z - BACK), R2 = V(0, R.y, R.z - BACK);
    for (const [a, b] of [[B, B2], [B2, S2], [S2, S], [S2, B]]) tube(tandem, a, b, 0.024, frame);
    for (const x of [-0.045, 0.045]) {
      tube(tandem, V(x, B2.y, B2.z), V(x, R2.y, R2.z), 0.015, frame);
      tube(tandem, V(x, S2.y - 0.04, S2.z), V(x, R2.y, R2.z), 0.015, frame);
    }
    box(tandem, 0.11, 0.055, 0.28, leather, [0, 0.93, -0.25 - BACK]);
    tube(tandem, S2, V(0, 0.92, -0.24 - BACK), 0.017, metal);
    tube(tandem, S, V(0, 1.06, -0.26), 0.015, metal);
    tube(tandem, V(-0.21, 1.06, -0.26), V(0.21, 1.06, -0.26), 0.016, metal);
    const crank2 = new THREE.Group();
    crank2.position.copy(B2);
    tandem.add(crank2);
    add(crank2, new THREE.TorusGeometry(0.1, 0.012, 6, 24).rotateY(Math.PI / 2), metal);
    const pedals2 = [-1, 1].map((side) => box(tandem, 0.11, 0.03, 0.09, rubber(), [side * 0.11, B2.y, B2.z]));
    box(group, 0.11, 0.055, 0.28, leather, [0, 0.93, -0.25]);
    tube(group, S, V(0, 0.92, -0.24), 0.017, metal);
    const front = new THREE.Group();
    front.position.copy(H);
    group.add(front);
    const local = (p) => p.clone().sub(H);
    for (const x of [-0.05, 0.05]) tube(front, V(x, 0, 0), local(V(x, F.y, F.z)), 0.016, frame);
    tube(front, V(0, 0, 0), V(0, 0.19, -0.02), 0.02, metal);
    tube(front, V(-0.24, 0.19, -0.02), V(0.24, 0.19, -0.02), 0.017, metal);
    for (const x of [-0.21, 0.21]) add(front, new THREE.CylinderGeometry(0.028, 0.028, 0.11, 10).rotateZ(Math.PI / 2), leather, { pos: [x, 0.19, -0.02] });
    add(front, new THREE.SphereGeometry(0.04, 12, 10), mat('#fff6c8', { glow: [0.7, 2.2] }), { pos: [0, 0.12, 0.07] });
    // Panier fleuri à l'avant.
    box(front, 0.3, 0.17, 0.21, paint('#b98248', 0.9, 0), [0, 0.09, 0.19]);
    for (let i = 0; i < 7; i++) add(front, new THREE.SphereGeometry(0.035, 8, 6), paint(['#ff7aa8', '#ffd23f', '#fff4e6', '#9b7bff'][i % 4], 0.8, 0), { pos: [-0.1 + (i % 4) * 0.066, 0.2 + (i % 2) * 0.02, 0.15 + (i % 3) * 0.04] });
    const wheels = [wheel(front, [0, F.y - H.y, F.z - H.z], 0.34, 0.032, metal, 9), wheel(group, [0, R.y, R.z], 0.34, 0.032, metal, 9)];
    const crank = new THREE.Group();
    crank.position.copy(B);
    group.add(crank);
    add(crank, new THREE.TorusGeometry(0.1, 0.012, 6, 24).rotateY(Math.PI / 2), metal);
    const pedals = [-1, 1].map((side) => box(group, 0.11, 0.03, 0.09, rubber(), [side * 0.11, B.y, B.z]));
    let turning = 0;
    return {
      group,
      get turning() { return turning; },
      pose(h, s) {
        spin(wheels, s.distance);
        front.rotation.y = s.steer * 0.34;
        group.visible = s.place !== 'passenger';
        tandem.visible = s.place === 'driver';
        for (const stay of stays) stay.visible = !s.place;
        wheels[1].position.z = s.place ? R2.z : R.z;
        if (s.place === 'passenger') {
          // Derrière : mêmes gestes que devant, au rythme du même pédalier.
          h.group.position.z = -BACK;
          const t = s.crank ?? 0;
          h.posture(0.99 + Math.sin(t * 2) * 0.008, -0.23, 0.46, 0, Math.sin(t) * 0.02);
          for (let i = 0; i < 2; i++) h.foot(i, (i ? 1 : -1) * 0.11, B.y + Math.cos(t + i * Math.PI) * 0.16 + 0.04, B.z + Math.sin(t + i * Math.PI) * 0.16 - 0.02);
          h.hold(0, -0.18, 1.07, 0.3);
          h.hold(1, 0.18, 1.07, 0.3);
          if (s.act?.id === 'wave') h.hand(0, -0.5 + Math.sin(s.act.t * 11) * 0.1, 1.9, 0.1);
          return;
        }
        if (s.throttle) turning += s.dt * (1.5 + s.k * 6.5);
        crank.rotation.x = crank2.rotation.x = turning;
        h.posture(0.99 + Math.sin(turning * 2) * 0.008, -0.23, 0.52, 0, -s.steer * 0.1 + Math.sin(turning) * 0.02 * s.k);
        pedals.forEach((pedal, i) => {
          const a = turning + i * Math.PI;
          const y = B.y + Math.cos(a) * 0.16, z = B.z + Math.sin(a) * 0.16;
          pedal.position.set((i ? 1 : -1) * 0.11, y, z);
          pedals2[i].position.set((i ? 1 : -1) * 0.11, y, z - BACK);
          h.foot(i, (i ? 1 : -1) * 0.11, y + 0.04, z - 0.02);
        });
        h.hold(0, -0.2, 1.07, 0.33 + s.steer * 0.07);
        h.hold(1, 0.2, 1.07, 0.33 - s.steer * 0.07);
        const a = s.act;
        if (a?.id === 'wheelie') Object.assign(s.move, { rx: -0.45 * env(a.k, 0.25, 0.25), py: F.y, pz: R.z });
        else if (a?.id === 'nohands') {
          const e = env(a.k);
          h.posture(0.99 + Math.sin(turning * 2) * 0.008, -0.23, lerp(0.52, 0.02, e), 0, Math.sin(a.t * 3) * 0.05 * e);
          h.hand(0, -lerp(0.2, 0.58, e), lerp(1.07, 2.05, e), lerp(0.33, -0.1, e));
          h.hand(1, lerp(0.2, 0.58, e), lerp(1.07, 2.05, e), lerp(0.33, -0.1, e));
          pedals.forEach((pedal, i) => h.foot(i, (i ? 1 : -1) * 0.11, pedal.position.y + 0.04, pedal.position.z - 0.02));
        }
      },
    };
  },

  scooter() {
    const group = new THREE.Group();
    const body = paint('#2fb7c9', 0.24, 0.4), cream = paint('#fff1dc', 0.35), leather = paint('#5a3520', 0.55, 0), dark = paint('#24222c', 0.6, 0.3);
    box(group, 0.4, 0.34, 0.66, body, [0, 0.5, -0.36]);
    add(group, new THREE.SphereGeometry(0.24, 20, 14).scale(0.9, 0.9, 1.25), body, { pos: [0, 0.48, -0.56] });
    box(group, 0.3, 0.07, 0.56, dark, [0, 0.27, 0.12]);
    box(group, 0.42, 0.66, 0.09, body, [0, 0.6, 0.45], { rot: [-0.22, 0, 0] });
    box(group, 0.28, 0.5, 0.03, cream, [0, 0.62, 0.51], { rot: [-0.22, 0, 0] });
    box(group, 0.3, 0.11, 0.66, leather, [0, 0.73, -0.3]);
    const front = new THREE.Group();
    front.position.set(0, 0.92, 0.37);
    group.add(front);
    tube(front, V(0, -0.4, 0.14), V(0, 0.15, -0.02), 0.045, dark);
    box(front, 0.24, 0.17, 0.17, body, [0, 0.19, -0.01]);
    tube(front, V(-0.27, 0.2, -0.04), V(0.27, 0.2, -0.04), 0.022, chrome());
    for (const x of [-0.25, 0.25]) {
      add(front, new THREE.CylinderGeometry(0.03, 0.03, 0.11, 10).rotateZ(Math.PI / 2), leather, { pos: [x, 0.2, -0.04] });
      tube(front, V(x * 0.8, 0.2, -0.03), V(x * 1.15, 0.36, -0.01), 0.008, chrome());
      add(front, new THREE.SphereGeometry(0.045, 12, 8).scale(1, 0.7, 0.3), chrome(), { pos: [x * 1.15, 0.37, -0.01] });
    }
    add(front, new THREE.SphereGeometry(0.075, 16, 12), mat('#fff6c8', { glow: [0.9, 2.4] }), { pos: [0, 0.2, 0.08] });
    box(front, 0.2, 0.06, 0.34, body, [0, -0.33, 0.21]);
    const wheels = [wheel(front, [0, -0.7, 0.24], 0.23, 0.065, chrome()), wheel(group, [0, 0.23, -0.55], 0.23, 0.065, chrome())];
    add(group, new THREE.SphereGeometry(0.045, 10, 8), mat('#ff2d3a', { glow: [1.1, 2.6] }), { pos: [0, 0.55, -0.86] });
    return {
      group,
      pose(h, s) {
        spin(wheels, s.distance);
        front.rotation.y = s.steer * 0.3;
        h.posture(0.9 + Math.sin(s.time * 31) * 0.003 * s.k, -0.24, 0.24 + s.k * 0.08, 0, -s.steer * 0.12);
        h.foot(0, -0.13, 0.34, 0.24);
        h.foot(1, 0.13, 0.34, 0.24);
        h.hold(0, -0.23, 1.13, 0.31 + s.steer * 0.07);
        h.hold(1, 0.23, 1.13, 0.31 - s.steer * 0.07);
        const a = s.act;
        if (a?.id === 'wheelie') Object.assign(s.move, { rx: -0.36 * env(a.k, 0.25, 0.25), py: 0.23, pz: -0.55 });
        else if (a?.id === 'tour') s.move.ry = ease(a.k) * TAU;
      },
    };
  },

  auto() {
    const group = new THREE.Group();
    const body = paint('#ffc531', 0.28, 0.35), white = paint('#fff8f0', 0.4), seat = paint('#d8394f', 0.6, 0), dark = paint('#24222c', 0.5, 0.4);
    box(group, 0.98, 0.14, 1.72, dark, [0, 0.33, 0]);
    box(group, 1.02, 0.32, 0.5, body, [0, 0.55, 0.68]);
    box(group, 1.02, 0.32, 0.42, body, [0, 0.55, -0.72]);
    for (const x of [-0.49, 0.49]) box(group, 0.07, 0.17, 0.95, body, [x, 0.48, -0.05]);
    box(group, 0.9, 0.12, 0.46, seat, [0, 0.66, -0.34]);
    box(group, 0.9, 0.52, 0.1, seat, [0, 0.98, -0.55], { rot: [-0.08, 0, 0] });
    box(group, 0.94, 0.26, 0.12, white, [0, 0.82, 0.42]);
    for (const [x, z] of [[-0.47, 0.44], [0.47, 0.44], [-0.47, -0.66], [0.47, -0.66]]) tube(group, V(x, 0.6, z), V(x, 1.98, z), 0.022, chrome());
    box(group, 1.14, 0.08, 1.42, white, [0, 2.02, -0.11]);
    box(group, 1.18, 0.035, 1.46, seat, [0, 1.97, -0.11]);
    for (const x of [-0.32, 0.32]) add(group, new THREE.SphereGeometry(0.085, 14, 10), mat('#fff6c8', { glow: [0.9, 2.4] }), { pos: [x, 0.58, 0.93] });
    for (const x of [-0.38, 0.38]) add(group, new THREE.SphereGeometry(0.05, 10, 8), mat('#ff2d3a', { glow: [1, 2.5] }), { pos: [x, 0.6, -0.93] });
    const steering = new THREE.Group();
    steering.position.set(0, 1.04, 0.28);
    steering.rotation.x = -0.6;
    group.add(steering);
    const ring = add(steering, new THREE.TorusGeometry(0.16, 0.022, 8, 28), dark);
    add(ring, new THREE.BoxGeometry(0.3, 0.03, 0.02), dark);
    const column = tube(group, V(0, 0.84, 0.42), V(0, 1.04, 0.28), 0.02, dark);
    // Fanion au bout d'une antenne.
    tube(group, V(0.5, 0.7, -0.88), V(0.5, 2.45, -0.88), 0.008, chrome());
    const flag = add(group, new THREE.ConeGeometry(0.11, 0.34, 3).rotateX(-Math.PI / 2).scale(0.12, 1, 1), paint('#ff4f8b', 0.6, 0), { pos: [0.5, 2.36, -1.05] });
    const beamMat = new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beams = [-0.32, 0.32].map((x) => {
      const beam = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 18, 1, true).translate(0, -1.2, 0).rotateX(-Math.PI / 2), beamMat);
      beam.position.set(x, 0.58, 0.95);
      beam.visible = false;
      group.add(beam);
      return beam;
    });
    const rear = [-0.55, 0.55].map((x) => wheel(group, [x, 0.27, -0.66], 0.27, 0.08, chrome()));
    const front = [-0.55, 0.55].map((x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0, 0.66);
      group.add(pivot);
      return { pivot, wheel: wheel(pivot, [0, 0.27, 0], 0.27, 0.08, chrome()) };
    });
    return {
      group,
      pose(h, s) {
        spin(rear, s.distance);
        spin(front.map((f) => f.wheel), s.distance);
        front.forEach((f) => { f.pivot.rotation.y = s.steer * 0.42; });
        ring.rotation.z = -s.steer * 1.1;
        flag.rotation.y = Math.sin(s.time * (4 + s.k * 8)) * 0.3;
        // À deux, la caisse s'élargit : le volant à gauche, le passager à droite.
        group.visible = s.place !== 'passenger';
        group.scale.x = s.place ? 1.2 : 1;
        steering.position.x = column.position.x = s.place === 'driver' ? 0.21 : 0;
        if (s.place) h.group.position.x = s.place === 'driver' ? 0.25 : -0.25;
        if (s.place === 'passenger') {
          h.posture(0.84, -0.33, 0.03, 0, 0);
          h.foot(0, -0.12, 0.45, 0.26);
          h.foot(1, 0.12, 0.45, 0.26);
          h.hand(0, -0.17, 0.93, 0.02);
          h.hand(1, 0.17, 0.93, 0.02);
          if (s.act?.id === 'wave') h.hand(0, -0.46 + Math.sin(s.act.t * 11) * 0.1, 1.72, 0.06);
          else if (s.act?.id === 'horn') h.hand(1, 0.2, 1.08 + Math.abs(Math.sin(s.act.t * 15)) * 0.03, 0.34);
          return;
        }
        h.posture(0.84, -0.33, 0.06, 0, -s.steer * 0.06);
        h.foot(0, -0.12, 0.45, 0.26);
        h.foot(1, 0.12, 0.45, 0.26);
        h.hold(0, -0.14, 1.07 + s.steer * 0.08, 0.22);
        h.hold(1, 0.14, 1.07 - s.steer * 0.08, 0.22);
        const a = s.act;
        const flash = a?.id === 'lights' && Math.sin(a.t * 21) > 0;
        beams.forEach((beam) => (beam.visible = flash));
        if (a?.id === 'horn') h.hand(1, 0.02, 1.02 + Math.abs(Math.sin(a.t * 15)) * 0.03, 0.27);
        else if (a?.id === 'toupie') {
          s.move.ry = ease(a.k) * TAU * 2;
          s.move.rz = Math.sin(a.k * Math.PI) * 0.1;
          h.hand(1, 0.4, 1.7, 0.1);
        }
      },
    };
  },

  tapis() {
    const group = new THREE.Group();
    const rug = new THREE.Group();
    group.add(rug);
    // Le tapis, en bandes qui ondulent les unes après les autres.
    const red = paint('#c0405a', 0.9, 0), blue = paint('#35457e', 0.9, 0), gold = paint('#ffc531', 0.4, 0.6);
    const strips = Array.from({ length: 9 }, (_, i) => {
      const strip = new THREE.Group();
      strip.position.z = (i - 4) * 0.2;
      box(strip, 1.2, 0.05, 0.2, i % 8 === 0 ? gold : i % 2 ? blue : red, [0, 0, 0]);
      for (const x of [-0.56, 0.56]) box(strip, 0.08, 0.06, 0.2, gold, [x, 0.004, 0]);
      rug.add(strip);
      return strip;
    });
    for (let i = 0; i < 9; i++) for (const z of [-0.98, 0.98]) add(rug, new THREE.ConeGeometry(0.035, 0.16, 6), gold, { pos: [(i - 4) * 0.135, -0.03, z], rot: [z > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0], outline: 0 });
    return {
      group,
      pose(h, s) {
        const float = 0.42 + Math.sin(s.time * 2.4) * 0.05;
        rug.position.y = float;
        strips.forEach((strip, i) => {
          strip.position.y = Math.sin(s.time * 6 - i * 0.8) * (0.012 + s.k * 0.045) * (0.4 + i / 8);
        });
        rug.rotation.z = -s.steer * 0.18;
        // Assis au milieu du tapis, les jambes devant soi, les mains posées près des hanches.
        h.posture(float + 0.15, -0.12, 0.02 + s.k * 0.2, 0, -s.steer * 0.1);
        for (let i = 0; i < 2; i++) {
          const side = i ? 1 : -1;
          h.foot(i, side * 0.16, float + 0.09, 0.62, 0.4);
          h.hand(i, side * 0.33, float + 0.12, -0.08);
        }
        const a = s.act;
        if (a?.id === 'wave') h.hand(1, 0.42, float + 1.2, 0.1 + Math.sin(a.t * 9) * 0.14);
        else if (a?.id === 'lights') for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * (0.45 + 0.1 * Math.sin(a.t * 12)), float + 1.05, 0.2);
        else if (a?.id === 'tour') s.move.ry = ease(a.k) * TAU;
      },
    };
  },

  jetpack() {
    const group = new THREE.Group();
    const flame = mat('#ffb02e', { glow: [1.6, 2.8] });
    return {
      group,
      attach(h) {
        const pack = new THREE.Group();
        pack.position.set(0, 0.28, -0.24);
        for (const x of [-0.13, 0.13]) {
          add(pack, new THREE.CapsuleGeometry(0.1, 0.34, 4, 14), paint('#c9ccd6', 0.25, 0.85), { pos: [x, 0, 0] });
          add(pack, new THREE.CylinderGeometry(0.06, 0.085, 0.09, 12), paint('#33294a', 0.6, 0.3), { pos: [x, -0.31, 0] });
        }
        box(pack, 0.34, 0.14, 0.1, paint('#e2475f', 0.4, 0.3), [0, 0.06, 0.04]);
        this.flames = [-0.13, 0.13].map((x) => add(pack, new THREE.ConeGeometry(0.07, 0.5, 10).rotateX(Math.PI).translate(0, -0.25, 0), flame, { pos: [x, -0.34, 0], outline: 0 }));
        h.spine.add(pack);
        h.bag.visible = false; // le sac à dos laisse sa place
        this.pack = pack;
        this.wearer = h;
      },
      detach() {
        this.pack.removeFromParent();
        this.wearer.bag.visible = true;
      },
      pose(h, s) {
        const lift = s.air ? 1 : 0;
        h.posture(HIP + 0.03 - 0.06 * lift, 0, 0.08 + s.k * 0.38, 0, -s.steer * 0.12);
        for (let i = 0; i < 2; i++) {
          const side = i ? 1 : -1;
          h.foot(i, side * 0.13, 0.1 + lift * 0.14 * (i ? 1 : 0.4), -lift * (0.1 + s.k * 0.2));
          h.hand(i, side * (0.36 + lift * 0.12), 0.95 + lift * 0.1, 0.12);
        }
        this.flames.forEach((f, i) => {
          f.visible = lift > 0;
          f.scale.set(1, 0.75 + Math.abs(Math.sin(s.time * 31 + i * 2)) * 0.6, 1);
        });
        const a = s.act;
        if (a?.id === 'wave') h.hand(1, 0.42, 1.75, 0.1 + Math.sin(a.t * 9) * 0.14);
        else if (a?.id === 'lights') for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * 0.5, 1.6 + Math.sin(a.t * 12) * 0.1, 0.1);
        else if (a?.id === 'tour') s.move.ry = ease(a.k) * TAU * 2;
      },
    };
  },

  cheval() {
    const group = new THREE.Group();
    const horse = new Horse({ coat: '#8a5230', mane: '#23150c', sock: '#f2ece2', tack: true });
    group.add(horse.group);
    const hands = [new THREE.Vector3(), new THREE.Vector3()];
    return {
      group,
      pose(h, s) {
        const a = s.act;
        const rear = a?.id === 'rear' ? env(a.k, 0.25, 0.3) : 0;
        const spinning = a?.id === 'tour';
        horse.gait(spinning ? a.t * 9 : s.phase * 0.62, s.air ? 1 : spinning ? 0.3 : s.k, s.time, { rear, neigh: rear, angle: 0.55 * rear });
        const bounce = horse.body.position.y;
        h.posture(1.66 + bounce * 1.15, -0.06, 0.06 + s.k * 0.32 + (s.air ? 0.25 : 0) + rear * 0.6, 0, -s.steer * 0.08);
        h.foot(0, -0.39, 1.09 + bounce, 0.15, 0.8);
        h.foot(1, 0.39, 1.09 + bounce, 0.15, 0.8);
        hands[0].set(-0.1, 1.82 + bounce + rear * 0.06, 0.36 + s.k * 0.1 + rear * 0.12);
        hands[1].set(0.1, hands[0].y, hands[0].z);
        h.hold(0, hands[0].x, hands[0].y, hands[0].z);
        h.hold(1, hands[1].x, hands[1].y, hands[1].z);
        if (rear) Object.assign(s.move, { rx: -0.55 * rear, pz: -0.6 });
        else if (a?.id === 'pet') {
          // Une main flatte l'encolure, l'autre garde les rênes.
          const e = env(a.k), rub = Math.sin(a.t * 6);
          h.posture(1.66 + bounce * 1.15, -0.06, 0.06 + 0.42 * e, -0.15 * e);
          h.foot(0, -0.39, 1.09 + bounce, 0.15, 0.8);
          h.foot(1, 0.39, 1.09 + bounce, 0.15, 0.8);
          h.hold(0, hands[0].x, hands[0].y, hands[0].z);
          h.hand(1, 0.16, lerp(1.82, 1.8 + rub * 0.04, e), lerp(0.36, 0.66 + rub * 0.12, e));
          hands[1].copy(hands[0]);
          horse.neck.rotation.x -= 0.12 * e;
        } else if (spinning) s.move.ry = ease(a.k) * TAU;
        horse.reins(hands.map((v) => v.clone().setY(v.y - bounce)));
      },
    };
  },
};

const pivot = new THREE.Vector3();
const EULER = new THREE.Euler();

export class Traveller {
  constructor(parent, look) {
    this.group = new THREE.Group();
    this.group.scale.setScalar(SCALE);
    parent.add(this.group);
    this.tilt = new THREE.Group(); // salto, roue arrière, cabrage : tout bascule ensemble
    this.group.add(this.tilt);
    this.rider = explorer(look);
    this.cache = new Map();
    this.distance = 0;
    this.beat = 0;
    this.act = null;
    this.fall = null;
    this.place = null; // à deux sur le même véhicule : « driver » ou « passenger »
    this.crank = 0;
    this.set('walk');
  }

  get travel() { return TRAVELS.find((t) => t.id === this.id); }
  get actions() { return ACTIONS[this.place === 'passenger' ? (this.id === 'velo' ? 'porte' : 'passager') : this.id]; }

  // « base » garde l'allure choisie ; à deux, le haut prend la couleur du joueur.
  restyle(look) {
    this.base = { ...(this.base ?? this.rider.look), ...look };
    this.rider.restyle(this.tint ? { ...this.base, shirt: this.tint } : this.base);
    this.rider.dressBag();
  }

  paint(color) {
    if ((this.tint ?? null) === color) return false;
    this.tint = color;
    this.restyle({});
    return true;
  }

  set(id) {
    if (!BUILD[id]) id = 'walk';
    if (id === this.id) return;
    this.current?.detach?.();
    if (this.current) this.current.group.visible = false;
    let v = this.cache.get(id);
    if (!v) {
      v = BUILD[id]();
      this.cache.set(id, v);
      this.tilt.add(v.group);
    }
    this.id = id;
    this.current = v;
    this.act = this.fall = null;
    v.group.visible = true;
    this.seat();
    this.tilt.add(this.rider.group);
    this.rider.stand();
    v.attach?.(this.rider);
  }

  // Le promeneur revient à sa place sur l'engin : une chute ne doit jamais laisser de décalage.
  seat() {
    this.rider.group.position.set(0, 0, 0);
    this.rider.group.rotation.set(0, 0, 0);
  }

  // Lance le geste numéro « slot » ; un seul à la fois.
  perform(slot) {
    const def = this.actions[slot];
    if (!def || this.act || this.fall) return null;
    this.act = { ...def, t: 0 };
    moveSound(def.id);
    return def;
  }

  // Un geste de la roue (expression, danse) ; la voix et le visage suivent.
  emote(def) {
    if (this.act || this.fall) return false;
    this.act = { ...def, t: 0 };
    moveSound(def.id);
    return true;
  }

  // La figure est manquée : le promeneur tombe, reste un instant à terre, puis se relève.
  tumble(forward = false) {
    this.act = null;
    this.fall = { t: 0, time: 2.3, forward };
    fallSound();
    this.say('aie', 0.05);
  }

  // Klaxon ou hennissement au moment du saut.
  say(kind, delay = 0) { sound.voice(kind, pitchOf(this.rider.look), delay); }
  get pitch() { return pitchOf(this.rider.look); }

  hail() {
    if (this.id === 'walk') this.say('hop');
    if (this.id === 'cheval') sound.action(() => sound.tone(900, 0.4, { type: 'sawtooth', gain: 0.06, to: 320 }));
    else if (this.id === 'skate') sound.clack();
  }

  // Couché à terre : le corps bascule et glisse un peu à côté de l'engin.
  landFlat(k, forward) {
    const rider = this.rider.group;
    EULER.set((forward ? 1.45 : -1.45) * k, rider.rotation.y, 0, 'YXZ');
    rider.quaternion.setFromEuler(EULER);
    rider.position.set(this.id === 'walk' ? 0 : 0.75 * k, 0.16 * k, (forward ? -0.5 : 0.5) * k);
  }

  sprawl(fall) {
    const { t, time, forward } = fall;
    // Bascule rapide, pause à terre, puis on se relève.
    const k = smooth(t, 0, 0.32) * (1 - smooth(t, time - 0.75, time));
    const rider = this.rider, stars = Math.sin(t * 9) * 0.1;
    rider.posture(HIP - 0.28 * k, 0, -0.25 * k * (forward ? -1 : 1), stars * k, 0);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      rider.foot(i, side * (0.14 + 0.12 * k), 0.1 + (i ? 0.34 : 0.12) * k, (i ? 0.3 : -0.05) * k);
      rider.hand(i, side * (0.3 + 0.25 * k), 0.9 + (i ? 0.25 : 0.45) * k, 0.1);
    }
    this.landFlat(k, forward);
  }

  // Renvoie le geste qui vient de se terminer, s'il y en a un.
  update(state) {
    this.distance += (state.speed * state.dt) / SCALE;
    // Bruits de sabots, de roulettes.
    if (this.id === 'cheval' && state.k > 0.05 && !state.air) {
      this.beat -= state.dt * (2.2 + state.k * 5);
      if (this.beat <= 0) {
        this.beat = 1;
        sound.hiss(0.05, { freq: 420, q: 3, gain: 0.3 });
      }
    } else if ((this.id === 'skate' || this.id === 'rollers') && state.k > 0.2 && !state.air) {
      this.beat -= state.dt * state.k * 3.5;
      if (this.beat <= 0) {
        this.beat = 1;
        sound.hiss(0.09, { freq: 1500, q: 5, gain: 0.08 });
      }
    }
    let done = null, act = null;
    if (this.act) {
      this.act.t += state.dt;
      if (this.act.t >= this.act.time) {
        done = this.act;
        this.act = null;
      } else act = { id: this.act.id, t: this.act.t, k: this.act.t / this.act.time, duo: this.act.duo };
    }
    const move = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dy: 0 };
    // Chaque image repart de sa place : seules la pose et la chute en cours peuvent l'en écarter.
    this.rider.anchored = ANCHORED.has(this.id);
    this.seat();
    this.current.pose(this.rider, { ...state, act, move, distance: this.distance, place: this.place, crank: this.crank });
    if (this.id === 'walk' && state.wade && !act && !state.stance) wadePose(this.rider, state, move);
    this.extraPose?.(this.rider); // les bras qui tiennent quelque chose
    if (this.id !== 'jetpack' && this.rider.bag) this.rider.bag.visible = !['swim', 'buried', 'transat', 'tube'].includes(state.stance?.kind); // ni à l'eau, ni sous le sable, ni allongé
    this.tilt.rotation.set(move.rx, move.ry, move.rz);
    pivot.set(move.px, move.py, move.pz);
    this.tilt.position.copy(pivot).sub(pivot.applyEuler(this.tilt.rotation));
    if (this.act?.spin) {
      // Figure composée avec les deux manches : on tourne autour du bassin.
      const k = ease(Math.min(1, this.act.t / this.act.time));
      this.tilt.rotation.set(this.act.spin[0] * k, this.act.spin[1] * k, this.act.spin[2] * Math.sin(k * Math.PI));
      pivot.set(0, 0.9, 0);
      this.tilt.position.copy(pivot).sub(pivot.applyEuler(this.tilt.rotation));
    }
    this.tilt.position.y += move.dy;
    if (this.fall) {
      this.fall.t += state.dt;
      if (this.fall.t >= this.fall.time) this.fall = null;
      else this.sprawl(this.fall);
    }
    // La pose remet la tête en place : le regard s'ajoute ensuite.
    if (state.head) {
      this.rider.neck.rotation.y += state.head.yaw;
      this.rider.neck.rotation.x -= state.head.pitch;
    }
    this.rider.blink(state.time, state.air || this.fall ? 1 : 0);
    return done;
  }
}
