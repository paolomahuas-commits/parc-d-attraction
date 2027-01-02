// Les gens de la fête : de petites scènes entre visiteurs de toutes tailles.
// Tout le monde est dessiné en quelques appels : une forme par partie du corps, répétée pour chacun.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, settings, rng, canvasTexture } from '../core.js';
import { body, meet, word } from './physics.js';
import { clothe, woven, DENIM, WOOL, COTTON, LEATHER } from '../fx/cloth.js';

const SKINS = ['#f8d0b0', '#eab48c', '#c98d66', '#a66e48', '#7a4c32'];
const HAIRS = ['#2a1a14', '#5a3420', '#a8662c', '#e3b454', '#8a2f1a', '#3b2a55'];
const TOPS = ['#e2475f', '#3f9bd8', '#f2b42c', '#22b39a', '#7c5cd6', '#ff7a45', '#ff7ab8', '#f4f1ea', '#3f7a4a', '#2f4fbf'];
const PANTS = ['#2a4f76', '#2b2b33', '#7a5a3a', '#c0405a', '#4f7a3a', '#d8cdb8', '#5b6b8c'];
const SHOES = ['#2b2b33', '#e2475f', '#f4f1ea', '#3f7fd8'];
// Les silhouettes : taille, carrure, grosseur de la tête.
const SHAPES = {
  adulte: [1.1, 1, 1], grand: [1.29, 1.02, 0.94], petit: [0.95, 0.98, 1.05], rond: [1.07, 1.5, 1.06],
  mince: [1.17, 0.83, 0.96], enfant: [0.74, 0.98, 1.3], bambin: [0.56, 1.06, 1.45], aine: [1.02, 1.08, 1.02],
};
const ADULTS = ['adulte', 'adulte', 'grand', 'petit', 'rond', 'mince', 'aine'];

// ---------- Les formes ----------
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, r < 0.1 ? 6 : 12, r < 0.1 ? 4 : 9).scale(sx, sy, sz).translate(x, y, z);
const capsule = (r, l, x, y, z) => new THREE.CapsuleGeometry(r, l, 3, 8).translate(x, y, z);
const flat = (g) => (g.index ? g.toNonIndexed() : g);
const join = (list) => mergeGeometries(list.map(flat));
const tinted = (list) => mergeGeometries(list.map(([g, color]) => {
  const part = flat(g), c = new THREE.Color(color), a = new Float32Array(part.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
  part.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return part;
}));
const dome = (r, open, tilt, y, z = 0) => new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI * open).rotateX(tilt).translate(0, y, z);

// Les pièces de la tête sont placées par rapport au cou.
function shapes() {
  const face = [];
  for (const x of [-0.075, 0.075]) {
    face.push([ball(0.042, x, 0.225, 0.18, 1, 1.15, 0.6), '#ffffff'], [ball(0.024, x, 0.223, 0.206), '#22303f']);
    face.push([new THREE.BoxGeometry(0.07, 0.015, 0.012).translate(x, 0.29, 0.196), '#3a2418']);
  }
  face.push([new THREE.TorusGeometry(0.055, 0.012, 5, 10, Math.PI).rotateZ(Math.PI).translate(0, 0.13, 0.198), '#8a3030']);
  return {
    hips: new RoundedBoxGeometry(0.34, 0.2, 0.24, 2, 0.07).translate(0, 0.84, 0),
    torso: capsule(0.19, 0.3, 0, 1.08, 0).scale(1, 1, 0.82),
    skirt: new THREE.CylinderGeometry(0.17, 0.31, 0.44, 12).scale(1, 1, 0.85).translate(0, 0.65, 0),
    head: join([new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8), ball(0.21, 0, 0.2, 0, 1, 1.05, 1), ball(0.042, -0.21, 0.19, 0, 0.6, 1, 0.8), ball(0.042, 0.21, 0.19, 0, 0.6, 1, 0.8), ball(0.032, 0, 0.17, 0.208)]),
    face: tinted(face),
    hair: [
      dome(0.228, 0.5, -0.42, 0.225, -0.01),
      join([dome(0.228, 0.5, -0.42, 0.225, -0.01), ball(0.19, 0, 0.09, -0.11, 1.05, 1.25, 0.6)]),
      join([dome(0.228, 0.5, -0.42, 0.225, -0.01), ball(0.092, -0.16, 0.4, -0.04), ball(0.092, 0.16, 0.4, -0.04)]),
      join([dome(0.236, 0.42, -0.2, 0.25), new RoundedBoxGeometry(0.2, 0.03, 0.17, 2, 0.012).translate(0, 0.34, 0.24)]),
      new THREE.TorusGeometry(0.19, 0.035, 6, 16, Math.PI * 1.2).rotateX(-Math.PI / 2).rotateY(Math.PI * 1.9).translate(0, 0.17, -0.02),
    ],
    thigh: capsule(0.086, 0.25, 0, -0.19, 0),
    shin: capsule(0.072, 0.26, 0, -0.18, 0),
    shoe: new RoundedBoxGeometry(0.15, 0.1, 0.27, 2, 0.045).translate(0, -0.37, 0.05),
    sleeve: capsule(0.064, 0.18, 0, -0.13, 0),
    hand: join([capsule(0.048, 0.19, 0, -0.12, 0), ball(0.064, 0, -0.28, 0)]),
    box: new RoundedBoxGeometry(1, 1, 1, 2, 0.08),
    ball: new THREE.SphereGeometry(0.5, 12, 9),
    rod: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    cone: new THREE.ConeGeometry(0.5, 1, 14).rotateX(Math.PI), // la pointe en bas, comme un cornet
  };
}

// ---------- Les personnes ----------
class Person {
  constructor(rand, kind) {
    const pick = (a) => a[Math.floor(rand() * a.length)];
    const [h, w, head] = SHAPES[kind];
    this.kind = kind;
    this.small = kind === 'enfant' || kind === 'bambin';
    this.h = h * (0.95 + rand() * 0.1);
    this.w = w;
    this.head = head;
    this.skin = pick(SKINS);
    this.hair = kind === 'aine' ? '#d9d9de' : pick(HAIRS);
    this.top = pick(TOPS);
    this.pants = pick(PANTS);
    this.shoe = pick(SHOES);
    this.style = Math.floor(rand() * (kind === 'aine' || kind === 'rond' ? 5 : 4));
    this.skirt = (this.style === 1 || this.style === 2) && rand() < 0.55;
    this.capColor = pick(TOPS);
    this.phase = rand() * 9;
    this.x = this.y = this.z = this.ry = 0;
    this.b = body(); // ce que la personne ressent quand on la bouscule
    this.arms = [{}, {}];
    this.legs = [{}, {}];
    this.hands = [new THREE.Vector3(), new THREE.Vector3()];
    this.at = new THREE.Vector3(); // position dans le parc
    this.rest();
  }

  rest() {
    this.y = this.lean = this.tilt = this.twist = this.nod = this.turn = this.cock = 0;
    for (let i = 0; i < 2; i++) {
      const a = this.arms[i], l = this.legs[i];
      a.x = 0; a.out = 0.08; a.e = -0.12;
      l.x = 0; l.k = 0;
    }
    return this;
  }
}

// ---------- Les gestes ----------
const { sin, cos, abs, max, min, PI } = Math;
const clamp01 = (v) => max(0, min(1, v));
const ease = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
const put = (p, x, z, ry = 0) => { p.x = x; p.z = z; p.ry = ry; return p; };
const arm = (p, i, x, out = 0.08, e = -0.12) => { const a = p.arms[i]; a.x = x; a.out = out; a.e = e; };
const both = (p, x, out, e) => { arm(p, 0, x, out, e); arm(p, 1, x, out, e); };
const talk = (p, t) => { arm(p, 1, -0.55 + sin(t * 4.6) * 0.25, 0.25, -1.25 + sin(t * 6.3) * 0.35); p.nod = sin(t * 5) * 0.06; p.turn = sin(t * 1.7) * 0.12; };
const listen = (p, t) => { p.nod = max(0, sin(t * 2.6)) * 0.13; p.cock = sin(t * 0.8) * 0.1; };
const laugh = (p, t) => { p.lean = -0.13 + sin(t * 13) * 0.05; p.nod = -0.22; both(p, -0.35, -0.08, -1.7); };
const wave = (p, t, i = 1) => arm(p, i, -0.2, 2.5 + sin(t * 9) * 0.3, -0.35);
const clap = (p, t) => both(p, -1.05, -0.12 + abs(sin(t * 8)) * 0.3, -0.85);
const cheer = (p, t) => { both(p, -0.1, 2.75 + sin(t * 9 + p.phase) * 0.18, -0.15); p.y += abs(sin(t * 5.5 + p.phase)) * 0.14; };
const dance = (p, t) => {
  const b = t * 5.6 + p.phase;
  p.y += abs(sin(b)) * 0.09;
  p.twist = sin(b * 0.5) * 0.35;
  arm(p, 0, -0.5 - sin(b) * 0.5, 0.9 + sin(b * 0.5) * 0.5, -1.1);
  arm(p, 1, -0.5 + sin(b) * 0.5, 0.9 - sin(b * 0.5) * 0.5, -1.1);
  p.legs[0].x = max(0, sin(b)) * -0.35; p.legs[0].k = max(0, sin(b)) * 0.7;
  p.legs[1].x = max(0, -sin(b)) * -0.35; p.legs[1].k = max(0, -sin(b)) * 0.7;
};
const step = (p, phase, k = 1) => {
  for (let i = 0; i < 2; i++) {
    const a = phase + i * PI;
    p.legs[i].x = sin(a) * 0.5 * k;
    p.legs[i].k = max(0, cos(a)) * 0.75 * k;
    p.arms[i].x = -sin(a) * 0.42 * k;
    p.arms[i].e = -0.3;
  }
  p.y += abs(cos(phase)) * 0.035 * k;
};
// Assis : « seat » est la hauteur de l'assise.
const sit = (p, seat) => {
  p.y = seat + 0.08 - 0.81 * p.h;
  for (const l of p.legs) { l.x = -1.5; l.k = 1.45; }
};
const kneel = (p, k) => {
  p.y = -0.36 * p.h * k;
  p.legs[0].x = -1.5 * k; p.legs[0].k = 1.5 * k;
  p.legs[1].x = 0.05 * k; p.legs[1].k = 1.55 * k;
};

// ---------- Les scènes ----------
// « cast » : les silhouettes (a = adulte au hasard, e = enfant, b = bambin, v = aîné). « run » anime la scène.
const SCENES = {
  causerie: { cast: 'aa', r: 1.1, run(s, t, [a, b]) {
    put(a, -0.55, 0, PI / 2); put(b, 0.55, 0, -PI / 2);
    const first = (t / 3.4) % 2 < 1, who = first ? a : b;
    talk(who, t); listen(first ? b : a, t);
    if (t % 3.4 < 1.8) s.say(who, ['Tu as vu ça ?', 'Quelle fête !', 'Et toi ?', 'On y retourne ?'][Math.floor(t / 3.4 + s.n) % 4]);
  } },
  bande: { cast: 'aaa', r: 1.3, run(s, t, people) {
    const talker = Math.floor(t / 3) % 3;
    people.forEach((p, i) => {
      const a = (i / 3) * PI * 2;
      put(p, sin(a) * 0.75, cos(a) * 0.75, a + PI);
      if (i === talker) talk(p, t); else if (t % 9 > 6.5) laugh(p, t + i); else listen(p, t + i * 2);
    });
    if (t % 9 > 6.5) s.say(people[(talker + 1) % 3], 'Ha ha ha !');
  } },
  calin: { cast: 'aa', r: 1.3, run(s, t, [a, b]) {
    const k = t % 9, near = ease(k / 1.6) * (1 - ease((k - 6.4) / 1.6));
    const d = 0.95 - near * 0.77;
    put(a, -d, 0, PI / 2); put(b, d, 0, -PI / 2);
    for (const p of [a, b]) {
      both(p, -1.35 * near, 0.08 - 0.55 * near, -0.12 - 1 * near);
      p.lean = 0.12 * near; p.cock = 0.2 * near; p.tilt = sin(t * 2.2) * 0.06 * near;
      if (near < 0.98 && near > 0.02) step(p, t * 8, 0.35);
    }
    if (near > 0.9) s.say(a, 'coeur');
  } },
  calinGroupe: { cast: 'aae', r: 1.3, run(s, t, people) {
    const k = t % 10, near = ease(k / 1.8) * (1 - ease((k - 7) / 1.8));
    people.forEach((p, i) => {
      const a = (i / 3) * PI * 2, d = 0.85 - near * 0.56;
      put(p, sin(a) * d, cos(a) * d, a + PI);
      both(p, -1.4 * near, 0.08 + 0.35 * near, -0.12 - 0.7 * near);
      p.lean = 0.14 * near; p.tilt = sin(t * 2 + i) * 0.05 * near;
    });
    if (near > 0.9) s.say(people[0], 'coeur');
  } },
  tapeCinq: { cast: 'aa', r: 1.4, run(s, t, [a, b]) {
    const k = t % 5, near = ease(k / 1.2) * (1 - ease((k - 3) / 1.2)), up = ease((k - 0.8) / 0.6) * (1 - ease((k - 2.6) / 0.6));
    put(a, -1.05 + near * 0.55, 0, PI / 2); put(b, 1.05 - near * 0.55, 0, -PI / 2);
    for (const p of [a, b]) { arm(p, 1, -2.5 * up, 0.1 - 0.15 * up, -0.2 - (k > 1.75 && k < 2 ? 0.5 : 0)); if (k < 1.2 || k > 3) step(p, t * 7, 0.45); }
    if (k > 1.8 && k < 3) s.say(a, 'Bravo !');
  } },
  photo: { cast: 'ae', r: 1.8, run(s, t, [a, b]) {
    put(a, -1.25, 0, PI / 2); put(b, 1.25, 0, -PI / 2);
    both(a, -1.5, -0.3, -0.75); a.nod = 0.08; a.legs[0].x = -0.3; a.legs[1].x = 0.25;
    const pose = Math.floor(t / 3) % 3;
    if (pose === 0) arm(b, 1, -0.3, 2.4, -0.5);
    else if (pose === 1) cheer(b, t);
    else { both(b, -0.2, 0.9, -2.2); b.cock = 0.3; }
    if (t % 3 < 1.4) s.say(a, 'Souriez !');
  }, props(s, t, [a]) {
    s.hold('box', a.hands[0].clone().add(a.hands[1]).multiplyScalar(0.5), [0.24, 0.16, 0.1], '#2b2b33');
    if (t % 3 > 2.6 && t % 3 < 2.72) s.hold('ball', a.hands[0].clone().add(a.hands[1]).multiplyScalar(0.5), [0.26, 0.26, 0.26], '#ffffff');
  } },
  selfie: { cast: 'aa', r: 1.3, run(s, t, [a, b]) {
    put(a, -0.24, 0, 0); put(b, 0.24, 0, 0);
    arm(a, 0, -1.65, 0.5, -0.35); arm(a, 1, 0, -0.1, -0.2); a.cock = -0.2; a.nod = -0.12;
    arm(b, 1, -0.3, 2.2 + sin(t * 3) * 0.15, -1.2); b.cock = 0.22; b.nod = -0.1;
    if (t % 6 < 1.4) s.say(b, 'Ouistiti !');
  }, props(s, t, [a]) {
    s.hold('box', a.hands[0], [0.09, 0.19, 0.04], '#2b2b33');
    if (t % 6 > 4 && t % 6 < 4.12) s.hold('ball', a.hands[0], [0.2, 0.2, 0.2], '#ffffff');
  } },
  valse: { cast: 'aa', r: 1.5, run(s, t, [a, b]) {
    const spin = t * 1.3, x = sin(spin) * 0.36, z = cos(spin) * 0.36;
    put(a, x, z, spin + PI); put(b, -x, -z, spin);
    for (const p of [a, b]) { both(p, -1.3, -0.12, -0.5); step(p, t * 5, 0.35); arm(p, 0, -1.45, 0.45, -0.4); arm(p, 1, -0.9, -0.2, -1); }
    if (t % 4 < 2) s.say(a, 'note');
  } },
  ronde: { cast: 'eeea', r: 1.9, run(s, t, people) {
    people.forEach((p, i) => {
      const a = (i / people.length) * PI * 2 + t * 0.75;
      put(p, sin(a) * 1.15, cos(a) * 1.15, a + PI);
      step(p, t * 6 + i, 0.6);
      both(p, -0.35, 1.25, -0.25); p.y += abs(sin(t * 4 + i)) * 0.07; p.tilt = 0.1;
    });
    if (t % 5 < 2) s.say(people[0], 'note');
  } },
  demande: { cast: 'aa', r: 1.5, run(s, t, [a, b]) {
    const k = t % 14, down = ease((k - 1) / 1) * (1 - ease((k - 7.5) / 1)), yes = k > 7.5 && k < 12.5;
    const near = ease((k - 8.3) / 1) * (1 - ease((k - 12.5) / 1));
    put(a, -0.7 + near * 0.5, 0, PI / 2); put(b, 0.7 - near * 0.5, 0, -PI / 2);
    kneel(a, down);
    if (down > 0.4) { arm(a, 1, -1.35, -0.15, -0.5); a.nod = -0.2; }
    if (k > 3.5 && k < 7.5) { both(b, -0.9, -0.38, -2.25); b.lean = -0.1; }
    if (yes) { both(a, -1.35 * near, -0.45 * near, -1); both(b, -1.5 * near, -0.5 * near, -1); b.y += abs(sin(t * 7)) * 0.1 * (1 - near); }
    if (k > 3.5 && k < 5.5) s.say(a, 'Veux-tu ?');
    else if (k > 7.6 && k < 9.4) s.say(b, 'Oui !');
    else if (k > 9.4 && k < 12) s.say(b, 'coeur');
  }, props(s, t, [a]) {
    const k = t % 14;
    if (k > 2 && k < 7.8) { s.hold('box', a.hands[1], [0.13, 0.1, 0.13], '#c0245a'); s.hold('ball', a.hands[1].clone().setY(a.hands[1].y + 0.09), [0.07, 0.07, 0.07], '#ffe27a'); }
  } },
  cadeau: { cast: 'ae', r: 1.5, run(s, t, [a, b]) {
    const k = t % 9;
    put(a, -0.62, 0, PI / 2); put(b, 0.62, 0, -PI / 2);
    const give = ease((k - 1) / 1.2) * (1 - ease((k - 3.4) / 0.8));
    arm(a, 1, -1.35 * give, -0.05, -0.35);
    b.nod = -0.15;
    if (k > 2.4 && k < 7.5) { arm(b, 1, -0.5, 0.35, -1.6); if (k > 3.6 && k < 6) { b.y += abs(sin(t * 8)) * 0.22; s.say(b, 'Merci !'); } }
    else arm(b, 1, -1.2 * give, -0.05, -0.4);
  }, props(s, t, [a, b]) {
    const k = t % 9, hand = k < 2.8 ? a.hands[1] : b.hands[1];
    if (k > 8.2) return;
    const top = hand.clone(); top.y += 1.15; top.x += sin(t * 1.7) * 0.08;
    s.link(hand, top, 0.012, '#f4f1ea');
    s.hold('ball', top, [0.46, 0.55, 0.46], s.color);
  } },
  fouRire: { cast: 'aa', r: 1.2, run(s, t, [a, b]) {
    put(a, -0.48, 0, PI / 2 - 0.4); put(b, 0.48, 0, -PI / 2 + 0.4);
    laugh(a, t); laugh(b, t + 1.3);
    if (t % 6 > 4) { a.lean = 0.45; a.nod = 0.3; arm(b, 0, -1.2, -0.3, -0.4); }
    if (t % 3 < 1.6) s.say(t % 6 < 3 ? a : b, 'Ha ha ha !');
  } },
  banc: { cast: 'aa', r: 1.3, seated: true, run(s, t, [a, b]) {
    put(a, -0.34, -0.04); put(b, 0.34, -0.04);
    sit(a, 0.45); sit(b, 0.45);
    const lean = ease((t % 16 - 8) / 1.5) * (1 - ease((t % 16 - 13) / 1.5));
    a.tilt = -0.2 * lean; a.cock = -0.3 * lean; arm(b, 0, -0.4, 1.2 * lean, -0.4 * lean);
    if (lean < 0.2) { const first = (t / 4) % 2 < 1; talk(first ? a : b, t); listen(first ? b : a, t); } else s.say(a, 'coeur');
  }, setup(s) {
    s.fixed('box', [0, 0.4, -0.04], [1.7, 0.1, 0.55], '#b9793f'); s.fixed('box', [0, 0.84, -0.32], [1.7, 0.46, 0.08], '#b9793f');
    for (const x of [-0.72, 0.72]) s.fixed('box', [x, 0.18, -0.04], [0.1, 0.35, 0.5], '#2e2a45');
    s.block(0.95, 0.75);
  } },
  piqueNique: { cast: 'aaee', r: 2, seated: true, run(s, t, people) {
    people.forEach((p, i) => {
      const a = (i / 4) * PI * 2 + 0.6;
      put(p, sin(a) * 0.95, cos(a) * 0.95, a + PI);
      p.y = 0.17 - 0.81 * p.h;
      for (const l of p.legs) { l.x = -1.5; l.k = 0.25; }
      p.legs[0].x = -1.38; p.legs[1].x = -1.62;
      const bite = max(0, sin(t * 1.4 + i * 1.9));
      arm(p, 1, -0.5 - bite * 0.75, 0.05 - bite * 0.3, -0.6 - bite * 1.6);
      arm(p, 0, 0.45, 0.3, -0.1);
      if (i === Math.floor(t / 4) % 4) talk(p, t);
    });
    if (t % 8 < 1.8) s.say(people[Math.floor(t / 8) % 4], 'Miam !');
  }, setup(s) {
    s.fixed('box', [0, 0.04, 0], [2.3, 0.03, 2.3], '#d8435b'); s.fixed('box', [0, 0.06, 0], [1.5, 0.02, 1.5], '#f7efe2');
    s.fixed('box', [0, 0.17, 0], [0.5, 0.22, 0.34], '#a96a2c'); s.fixed('ball', [0.42, 0.13, 0.2], [0.17, 0.17, 0.17], '#e2303f');
    s.fixed('ball', [-0.4, 0.13, -0.2], [0.17, 0.17, 0.17], '#8fc43a'); s.fixed('rod', [0.3, 0.2, -0.38], [0.13, 0.3, 0.13], '#2f8f6a');
    s.block(1.5, 1.5);
  } },
  jongleur: { cast: 'aee', r: 2.3, run(s, t, [a, b, c]) {
    put(a, 0, -0.5, 0);
    both(a, -0.55, 0.12, -1.2); a.arms[0].x += sin(t * 9) * 0.2; a.arms[1].x -= sin(t * 9) * 0.2; a.nod = -0.28;
    put(b, -0.75, 1.3, PI - 0.4); put(c, 0.75, 1.3, PI + 0.4);
    if (t % 8 > 5) { clap(b, t); clap(c, t + 0.3); s.say(b, 'Bravo !'); } else { b.nod = -0.2; c.nod = -0.2; }
  }, props(s, t, [a]) {
    const colors = ['#ff4f6b', '#ffc531', '#3fd6c0'];
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.15 + i / 3) % 1;
      const from = a.hands[i % 2], to = a.hands[1 - (i % 2)];
      const p = from.clone().lerp(to, k); p.y += sin(k * PI) * 1.25;
      s.hold('ball', p, [0.15, 0.15, 0.15], colors[i]);
    }
  } },
  musicien: { cast: 'aae', r: 2.3, run(s, t, [a, b, c]) {
    put(a, 0, -0.55, 0);
    const squeeze = sin(t * 3) * 0.16;
    both(a, -0.55, -0.02 + squeeze, -1.35); a.tilt = sin(t * 2.8) * 0.08; a.cock = 0.15;
    put(b, -0.85, 1.05, PI - 0.55); put(c, 0.85, 1.05, PI + 0.55);
    dance(b, t); dance(c, t);
    if (t % 3 < 1.6) s.say(a, 'note');
  }, props(s, t, [a]) {
    const l = a.hands[0], r = a.hands[1], n = 5;
    for (let i = 0; i <= n; i++) s.hold('box', l.clone().lerp(r, i / n), [0.07, 0.34, 0.2], i % 5 ? '#f4f1ea' : '#c0245a', a.ry);
  } },
  poursuite: { cast: 'eee', r: 2.3, run(s, t, people) {
    people.forEach((p, i) => {
      const a = t * 2.1 + (i / 3) * PI * 2;
      put(p, sin(a) * 1.6, cos(a) * 1.6, a + PI / 2);
      step(p, t * 12 + i * 2, 1.35);
      p.lean = 0.25;
      if (i === 2) both(p, -1.4, 0.15, -0.2);
    });
    if (t % 4 < 1.5) s.say(people[Math.floor(t / 4) % 3], ['Attrape-moi !', 'Youpi !', 'Attends !'][Math.floor(t / 4) % 3]);
  } },
  carte: { cast: 'aa', r: 1.2, run(s, t, [a, b]) {
    put(a, -0.26, 0, 0.12); put(b, 0.3, 0, -0.12);
    both(a, -1.05, -0.05, -0.75); a.nod = 0.3;
    b.nod = 0.25; b.cock = 0.2;
    if (t % 8 > 4.5) { arm(b, 1, -1.5, 0.45, -0.15); b.nod = -0.05; b.turn = 0.35; a.turn = 0.35; a.nod = 0; s.say(b, 'C’est par là !'); }
  }, props(s, t, [a]) {
    s.hold('box', a.hands[0].clone().add(a.hands[1]).multiplyScalar(0.5), [0.5, 0.34, 0.015], '#f2e6b8', a.ry);
  } },
  ciel: { cast: 'aae', r: 1.5, run(s, t, [a, b, c]) {
    put(a, -0.62, 0.1, 0.15); put(b, 0.6, 0, -0.15); put(c, 0, 0.55, 0);
    for (const p of [a, b, c]) p.nod = -0.42;
    arm(a, 1, -2.45, 0.15, -0.1); arm(c, 0, -2.6, 0.2, -0.05);
    both(b, -0.9, -0.35, -2.1);
    if (t % 6 < 2) s.say(c, 'Regarde !');
    else if (t % 6 < 3.6) s.say(b, 'Oh !');
  } },
  glace: { cast: 'ae', r: 1.2, run(s, t, [a, b]) {
    put(a, -0.42, 0, 0.5); put(b, 0.42, 0, -0.5);
    for (const [i, p] of [a, b].entries()) {
      const lick = max(0, sin(t * 2.4 + i * 2.2));
      arm(p, 1, -0.75 - lick * 0.35, -0.2, -1.3 - lick * 0.6); p.nod = lick * 0.18;
    }
    if (t % 7 < 1.7) s.say(b, 'Miam !');
  }, props(s, t, people) {
    for (const [i, p] of people.entries()) {
      const h = p.hands[1].clone(); h.y += 0.1;
      s.hold('cone', h, [0.12, 0.24, 0.12], '#d9a15a');
      s.hold('ball', h.setY(h.y + 0.16), [0.17, 0.17, 0.17], i ? '#ff8fc0' : '#a8e6c0');
    }
  } },
  secret: { cast: 'ee', r: 1.1, run(s, t, [a, b]) {
    const k = t % 9, close = ease(k / 1) * (1 - ease((k - 4.5) / 1));
    put(a, -0.5 + close * 0.18, 0, PI / 2); put(b, 0.36, 0, -PI / 2 + close * 1.2);
    arm(a, 1, -1.5 * close, -0.45 * close, -2 * close); a.lean = 0.22 * close; b.cock = -0.25 * close;
    if (k > 1 && k < 3) s.say(a, 'Chut…');
    else if (k > 5.5 && k < 7.5) { laugh(b, t); s.say(b, 'Hi hi !'); }
  } },
  poignee: { cast: 'aa', r: 1.5, run(s, t, [a, b]) {
    const k = t % 9, near = ease(k / 1.4) * (1 - ease((k - 6.5) / 1.4));
    put(a, -1.2 + near * 0.72, 0, PI / 2); put(b, 1.2 - near * 0.72, 0, -PI / 2);
    for (const p of [a, b]) {
      if (near > 0.95) arm(p, 1, -0.9 + sin(t * 11) * 0.14, -0.14, -0.55);
      else step(p, t * 7, 0.45);
    }
    if (k > 1.5 && k < 3.2) s.say(a, 'Bonjour !'); else if (k > 3.2 && k < 5) s.say(b, 'Quel plaisir !');
  } },
  envol: { cast: 'ab', r: 1.3, run(s, t, [a, b]) {
    const k = t % 3.2, up = sin(clamp01(k / 1.8) * PI);
    put(a, 0, -0.22, 0); put(b, 0, 0.2, PI);
    both(a, -1.6 - up * 1.2, -0.12, -0.5 + up * 0.35); a.nod = -0.35 * up;
    b.y = 0.55 + up * 1.15;
    both(b, -0.3, 0.5 + up * 2, -0.2);
    for (const l of b.legs) { l.x = -0.5 * up; l.k = 0.6 * up; }
    if (up > 0.6) s.say(b, 'Youpi !');
  } },
  magicien: { cast: 'aee', r: 2.2, run(s, t, [a, b, c]) {
    const k = t % 10;
    put(a, 0, -0.6, 0); put(b, -0.6, 1, PI - 0.3); put(c, 0.6, 1, PI + 0.3);
    arm(a, 0, -1.2, 0.05, -0.5);
    arm(a, 1, -1.5 + sin(t * 7) * 0.25 * (k < 5 ? 1 : 0), 0.05, -0.4);
    if (k > 5 && k < 8.5) { clap(b, t); clap(c, t + 0.2); s.say(c, 'Oh !'); a.lean = 0.3; } else { b.nod = 0.05; c.nod = 0.05; }
  }, props(s, t, [a]) {
    const k = t % 10, hat = a.hands[0].clone();
    s.hold('rod', hat, [0.3, 0.24, 0.3], '#241d36');
    s.hold('rod', hat.clone().setY(hat.y + 0.12), [0.45, 0.03, 0.45], '#241d36');
    s.link(a.hands[1], a.hands[1].clone().add(new THREE.Vector3(sin(a.ry) * 0.35, 0.12, cos(a.ry) * 0.35)), 0.025, '#f4f1ea');
    if (k > 4.6 && k < 9) {
      const up = ease((k - 4.6) / 0.8) * 0.36;
      const r = hat.setY(hat.y + up);
      s.hold('ball', r, [0.24, 0.24, 0.24], '#ffffff');
      for (const d of [-0.06, 0.06]) s.hold('ball', new THREE.Vector3(r.x + cos(a.ry) * d, r.y + 0.2, r.z - sin(a.ry) * d), [0.07, 0.22, 0.07], '#ffd6e4');
    }
  } },
  bulles: { cast: 'ee', r: 2, run(s, t, [a, b]) {
    put(a, -0.9, 0, PI / 2);
    arm(a, 1, -1.05, -0.28, -1.7); a.nod = -0.08;
    put(b, 0.65 + sin(t * 1.3) * 0.45, cos(t * 1.7) * 0.5, -PI / 2);
    b.y = abs(sin(t * 4)) * 0.22; clap(b, t * 1.2); b.nod = -0.3;
    if (t % 6 < 1.6) s.say(b, 'Encore !');
  }, props(s, t, [a]) {
    const from = a.hands[1];
    for (let i = 0; i < 9; i++) {
      const k = (t * 0.32 + i / 9) % 1;
      const p = new THREE.Vector3(from.x + sin(a.ry) * k * 1.7 + sin(t + i * 2) * 0.2, from.y + 0.2 + k * 1.1 + sin(i * 5) * 0.2, from.z + cos(a.ry) * k * 1.7 + cos(t * 0.8 + i) * 0.2);
      const size = (0.09 + (i % 3) * 0.05) * sin(min(1, k * 1.25) * PI * 0.8);
      s.hold('ball', p, [size, size, size], ['#cfefff', '#ffd9ef', '#e6dcff'][i % 3]);
    }
  } },
  corde: { cast: 'eeee', r: 2.8, run(s, t, people) {
    const pull = sin(t * 1.6) * 0.3;
    people.forEach((p, i) => {
      const side = i < 2 ? -1 : 1, x = side * (0.75 + (i % 2) * 0.7) + pull;
      put(p, x, 0, -side * PI / 2);
      p.lean = -0.38 - sin(t * 1.6) * 0.1 * side;
      both(p, -1.15, -0.28, -0.4);
      p.legs[0].x = -0.6; p.legs[0].k = 0.2; p.legs[1].x = -0.2; p.legs[1].k = 0.7;
      p.y = -0.08;
    });
    if (t % 5 < 2) s.say(people[Math.floor(t / 5) % 4], 'Ho ! Hisse !');
  }, props(s, t, people) {
    const a = people[1].hands[1], b = people[3].hands[1];
    s.link(a, b, 0.05, '#c99a55');
    s.hold('box', a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.14, 0)), [0.1, 0.24, 0.03], '#e2303f');
  } },
  sauteMouton: { cast: 'ee', r: 2, run(s, t, [a, b]) {
    const turn = Math.floor(t / 2.2) % 2, k = (t % 2.2) / 2.2;
    const over = turn ? b : a, under = turn ? a : b;
    const dir = turn ? -1 : 1;
    put(under, 0, 0, dir * PI / 2);
    under.lean = 1.25; under.y = -0.12; both(under, -1.2, 0.1, -0.1);
    for (const l of under.legs) { l.x = -0.35; l.k = 0.6; }
    const go = ease((k - 0.2) / 0.6);
    put(over, dir * (-1.35 + go * 2.7), 0, dir * PI / 2);
    over.y = sin(go * PI) * 0.95;
    over.legs[0].x = -0.2; over.legs[1].x = -0.2;
    if (go > 0 && go < 1) { both(over, -0.9, 0.3, -0.3); arm(over, 0, -0.9, 1, 0); arm(over, 1, -0.9, 1, 0); over.legs[0].x = -0.9; over.legs[1].x = -0.9; }
    else step(over, t * 9, 0.6);
  } },
  brasDeFer: { cast: 'aa', r: 1.5, seated: true, run(s, t, [a, b]) {
    put(a, -0.72, 0, PI / 2); put(b, 0.72, 0, -PI / 2);
    sit(a, 0.55); sit(b, 0.55);
    const push = sin(t * 1.9) * 0.3 + sin(t * 5.3) * 0.07;
    arm(a, 1, -1.05, -0.25 + push, -1.1); arm(b, 1, -1.05, -0.25 - push, -1.1);
    arm(a, 0, -0.7, 0.2, -0.9); arm(b, 0, -0.7, 0.2, -0.9);
    a.lean = 0.28; b.lean = 0.28; a.tilt = push * 0.25; b.tilt = -push * 0.25;
    if (t % 5 < 1.6) s.say(push > 0 ? a : b, 'Gagné !');
  }, setup(s) {
    s.fixed('rod', [0, 0.45, 0], [0.12, 0.9, 0.12], '#4b3f7a'); s.fixed('rod', [0, 0.93, 0], [0.8, 0.07, 0.8], '#d99a5b');
    for (const x of [-0.74, 0.74]) s.fixed('rod', [x, 0.27, 0], [0.38, 0.54, 0.38], '#7c5cd6');
    s.block(0.95, 0.5);
  } },
  maquillage: { cast: 'ae', r: 1.5, seated: true, run(s, t, [a, b]) {
    put(b, 0.3, 0, -PI / 2); sit(b, 0.6); b.nod = -0.12; arm(b, 0, -0.5, -0.1, -0.7); arm(b, 1, -0.5, -0.1, -0.7);
    put(a, -0.36, 0, PI / 2); a.lean = 0.2; a.nod = 0.15;
    arm(a, 1, -1.35 + sin(t * 5) * 0.08, -0.25 + sin(t * 3.3) * 0.12, -0.8); arm(a, 0, -0.5, 0.2, -1.1);
    if (t % 8 < 2) s.say(b, 'Je suis un tigre !');
  }, props(s, t, [a, b]) {
    s.link(a.hands[1], a.hands[1].clone().lerp(new THREE.Vector3(b.at.x, a.hands[1].y + 0.05, b.at.z), 0.45), 0.02, '#c0245a');
  }, setup(s) {
    s.fixed('rod', [0.3, 0.3, 0], [0.42, 0.6, 0.42], '#12b5a5'); s.fixed('box', [-0.2, 0.25, -0.65], [0.55, 0.5, 0.35], '#ff7ab8');
    s.block(0.7, 0.6);
  } },
  statue: { cast: 'aae', r: 2.2, run(s, t, [a, b, c]) {
    a.skin = a.top = a.pants = a.shoe = a.hair = a.capColor = '#d9b15a';
    put(a, 0, -0.6, 0); a.y = 0.45;
    const pose = Math.floor(t / 5) % 4;
    if (pose === 0) { arm(a, 1, -2.9, 0.1, -0.1); arm(a, 0, -0.2, 0.7, -1.6); }
    else if (pose === 1) { both(a, -0.1, 1.55, -0.05); a.cock = 0.3; }
    else if (pose === 2) { both(a, -1.4, -0.2, -1.2); a.lean = 0.25; a.legs[1].x = 0.55; }
    else { arm(a, 1, -1.6, 0.9, -0.1); arm(a, 0, 0.5, 0.2, -0.2); a.legs[0].x = -0.45; a.legs[0].k = 0.8; }
    put(b, -0.6, 1.1, PI - 0.3); put(c, 0.6, 1.1, PI + 0.3);
    if (t % 5 < 1.2) { clap(b, t); s.say(c, 'Elle a bougé !'); } else { b.nod = -0.15; c.nod = -0.25; arm(c, 1, -1.7, 0.15, -0.2); }
  }, setup(s) {
    s.fixed('box', [0, 0.22, -0.6], [0.7, 0.45, 0.7], '#e8e0d0');
    s.block(0.45, 0.45, 0, -0.6);
  } },
  // Ceux qui se promènent.
  amoureux: { cast: 'aa', r: 0.8, walk: 0.75, run(s, t, [a, b]) {
    put(a, -0.3, 0); put(b, 0.3, 0);
    step(a, t * 3.6); step(b, t * 3.6);
    arm(a, 1, 0, 0.3, -0.1); arm(b, 0, 0, 0.3, -0.1);
    if (t % 10 < 2) { a.cock = -0.25; b.cock = 0.2; s.say(a, 'coeur'); }
  } },
  parentEnfant: { cast: 'ae', r: 0.8, walk: 0.8, run(s, t, [a, b]) {
    put(a, -0.3, 0); put(b, 0.3, 0.05);
    step(a, t * 3.8); step(b, t * 5.4, 0.9); b.y += abs(sin(t * 2.7)) * 0.1;
    arm(a, 1, 0, 0.32, -0.15); arm(b, 0, -0.2, 2.1, -0.2);
    b.turn = -0.3 * max(0, sin(t * 0.7)); a.turn = 0.3 * max(0, sin(t * 0.7));
    if (t % 9 < 2) s.say(b, 'Une glace ?');
  } },
  epaules: { cast: 'ae', r: 0.8, walk: 0.85, run(s, t, [a, b]) {
    put(a, 0, 0); put(b, 0, -0.06);
    step(a, t * 3.8);
    both(a, -2.6, 0.12, -1.3);
    b.y = a.h * 1.38 - b.h * 0.81 + a.y;
    for (const l of b.legs) { l.x = -1.35; l.k = 1.25; }
    if (t % 8 > 5) { both(b, -0.2, 2.6 + sin(t * 8) * 0.25, -0.2); s.say(b, 'Je vois tout !'); }
    else both(b, -1.1, -0.25, -0.9);
  } },
  aines: { cast: 'vv', r: 0.8, walk: 0.45, run(s, t, [a, b]) {
    put(a, -0.25, 0); put(b, 0.25, 0);
    step(a, t * 2.6, 0.55); step(b, t * 2.6, 0.55);
    a.lean = 0.16; b.lean = 0.14;
    arm(a, 1, -0.1, -0.05, -1.1); arm(b, 0, -0.1, -0.05, -1.1);
    arm(a, 0, -0.35, 0.12, -0.25);
    if (t % 11 < 2.2) s.say(b, 'De notre temps…');
  }, props(s, t, [a]) {
    s.link(a.hands[0], new THREE.Vector3(a.hands[0].x + sin(a.ry) * 0.15, 0.02, a.hands[0].z + cos(a.ry) * 0.15), 0.035, '#6b4226');
  } },
  copains: { cast: 'aaa', r: 1, walk: 0.9, run(s, t, people) {
    const talker = Math.floor(t / 3.5) % 3;
    people.forEach((p, i) => {
      put(p, (i - 1) * 0.62, i === 1 ? 0.12 : 0);
      step(p, t * 4 + i * 0.7);
      if (i === talker) { talk(p, t); p.turn = i === 1 ? 0 : (i - 1) * -0.4; }
      else p.turn = (talker - i) * 0.22;
    });
  } },
  famille: { cast: 'aaeb', r: 1.2, walk: 0.6, run(s, t, [a, b, c, d]) {
    put(a, -0.55, 0); put(b, 0.55, 0); put(c, 0, 0.12); put(d, -0.02, 0.85);
    step(a, t * 3.2); step(b, t * 3.2 + 1); step(c, t * 4.6); step(d, t * 6.5);
    arm(a, 1, 0, 0.3, -0.1); arm(c, 0, -0.1, 1.5, -0.2); arm(c, 1, -0.1, 1.5, -0.2); arm(b, 0, 0, 0.3, -0.1);
    if (t % 12 < 2) s.say(d, 'La grande roue !');
  } },
};

// ---------- Les bulles ----------
function bubble(text) {
  const heart = text === 'coeur', note = text === 'note';
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = '800 52px "Figtree", system-ui, sans-serif';
  const w = heart || note ? 128 : Math.ceil(probe.measureText(text).width) + 56, h = 112;
  const map = canvasTexture(w, h, (g) => {
    g.fillStyle = '#fffaf2';
    g.strokeStyle = '#1d2150';
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(4, 4, w - 8, 84, 40);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(w / 2 - 16, 85);
    g.lineTo(w / 2, 108);
    g.lineTo(w / 2 + 16, 85);
    g.fill();
    g.stroke();
    g.fillRect(w / 2 - 13, 80, 26, 7);
    if (heart) {
      g.fillStyle = '#ff3d77';
      g.beginPath();
      g.moveTo(64, 72);
      g.bezierCurveTo(20, 46, 34, 16, 64, 34);
      g.bezierCurveTo(94, 16, 108, 46, 64, 72);
      g.fill();
    } else if (note) {
      g.fillStyle = '#7c5cd6';
      for (const [x, y] of [[44, 64], [82, 58]]) { g.beginPath(); g.ellipse(x, y, 13, 10, -0.4, 0, Math.PI * 2); g.fill(); }
      g.fillRect(52, 24, 6, 40); g.fillRect(90, 18, 6, 40);
      g.beginPath(); g.moveTo(52, 24); g.lineTo(96, 18); g.lineTo(96, 30); g.lineTo(52, 36); g.fill();
    } else {
      g.fillStyle = '#1d2150';
      g.font = '800 52px "Figtree", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, w / 2, 48);
    }
  });
  return { map, ratio: w / h };
}

// ---------- La troupe ----------
const M = new THREE.Matrix4, T = new THREE.Matrix4(), R = new THREE.Matrix4(), ROOT = new THREE.Matrix4(), BODY = new THREE.Matrix4(), LIMB = new THREE.Matrix4(), LOW = new THREE.Matrix4();
const Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// « out » devient « base », puis une translation, puis une rotation.
const joint = (out, base, x, y, z, rx, ry = 0, rz = 0) => out.copy(base).multiply(T.makeTranslation(x, y, z)).multiply(R.makeRotationFromEuler(E.set(rx, ry, rz)));

export class Folk {
  // « zones » : où installer les scènes ; « free(x, z, r) » dit si la place est libre.
  constructor(parent, zones, free, solids, grid) {
    const rand = rng(2024);
    this.solids = solids;
    this.grid = grid;
    this.shouts = []; // les exclamations de ceux que l'on bouscule
    this.onBump = null;
    this.group = new THREE.Group();
    parent.add(this.group);
    this.fixedGroup = new THREE.Group();
    this.group.add(this.fixedGroup);
    this.colors = new Map();
    this.frusta = [];
    this.sphere = new THREE.Sphere();
    this.scenes = [];
    this.requests = [];
    this.fixedParts = [];
    this.populate(rand, zones, free);
    this.build();
    this.counts = { scenes: this.scenes.length, people: this.scenes.reduce((n, s) => n + s.people.length, 0), kinds: new Set(this.scenes.map((s) => s.type)).size };
    this.sprites = Array.from({ length: 16 }, () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, toneMapped: false }));
      sprite.visible = false;
      this.group.add(sprite);
      return sprite;
    });
    this.bubbles = new Map();
  }

  make(rand, type, x, z, ry) {
    const def = SCENES[type];
    const people = [...def.cast].map((c) => new Person(rand, c === 'e' ? 'enfant' : c === 'b' ? 'bambin' : c === 'v' ? 'aine' : ADULTS[Math.floor(rand() * ADULTS.length)]));
    const scene = {
      type, def, x, z, ry, people, t: rand() * 40, n: Math.floor(rand() * 8), color: TOPS[Math.floor(rand() * TOPS.length)],
      react: null, folk: this, visible: false,
    };
    scene.say = (p, text) => this.requests.push({ p, text });
    scene.hold = (shape, pos, size, color, turn = 0) => this.piece(shape, pos, size, color, turn);
    scene.link = (a, b, radius, color) => this.rod(a, b, radius, color);
    // Ce qui ne bouge jamais, posé dans le repère de la scène.
    scene.fixed = (shape, [lx, ly, lz], size, color) => {
      const c = cos(scene.ry), s = sin(scene.ry);
      this.fixedParts.push({ shape, x: scene.x + lx * c + lz * s, y: ly, z: scene.z - lx * s + lz * c, size, color, ry: scene.ry });
    };
    // Un meuble arrête la marche : on le couvre de quelques ronds, un saut permet de passer.
    scene.block = (w, d, lx = 0, lz = 0) => {
      const c = cos(scene.ry), s = sin(scene.ry), r = min(w, d);
      const along = max(w, d) - r;
      for (const o of along > 0.05 ? [-along, 0, along] : [0]) {
        const px = lx + (w >= d ? o : 0), pz = lz + (w >= d ? 0 : o);
        this.solids.push({ x: scene.x + px * c + pz * s, z: scene.z - px * s + pz * c, r, h: 0.75 });
      }
    };
    def.setup?.(scene);
    this.scenes.push(scene);
    return scene;
  }

  populate(rand, zones, free) {
    const still = Object.keys(SCENES).filter((k) => !SCENES[k].walk), moving = Object.keys(SCENES).filter((k) => SCENES[k].walk);
    const taken = [];
    let next = 0;
    // Chaque zone reçoit ses scènes à tour de rôle, pour que tous les genres soient répartis partout.
    for (const zone of zones) {
      let placed = 0, miss = 0;
      while (placed < zone.count && miss < 600) {
        let x, z;
        if (zone.w) { x = zone.x + (rand() - 0.5) * zone.w; z = zone.z + (rand() - 0.5) * zone.d; }
        else { const a = rand() * PI * 2, d = Math.sqrt(zone.from ** 2 + rand() * (zone.to ** 2 - zone.from ** 2)); x = zone.x + sin(a) * d; z = zone.z + cos(a) * d; }
        const type = still[next % still.length], r = SCENES[type].r * 0.85;
        if (!free(x, z, r) || taken.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 0.5)) { miss++; continue; }
        taken.push({ x, z, r });
        // La plupart des scènes regardent le centre de leur zone, pour qu'on les voie bien.
        const face = Math.atan2(zone.x - x, (zone.w ? z : zone.z) - z) + (rand() - 0.5) * 1.4;
        this.make(rand, type, x, z, face);
        placed++;
        next++;
      }
    }
    let lane = 0;
    for (const zone of zones) {
      for (const route of zone.routes ?? []) {
        const scene = this.make(rand, moving[lane % moving.length], route[0][0], route[0][1], 0);
        scene.route = route.map(([x, z]) => new THREE.Vector2(x, z));
        scene.next = 1;
        scene.way = 1;
        scene.at = new THREE.Vector2().lerpVectors(scene.route[0], scene.route[1], rand());
        lane++;
      }
    }
  }

  // Les grandes formes répétées : une par partie du corps.
  build() {
    const g = shapes();
    // 10. Les vêtements des scènes ont leur matière ; la peau et les accessoires restent unis.
    for (const [geo, kind] of [[g.torso, COTTON], [g.sleeve, COTTON], [g.skirt, WOOL], [g.hips, DENIM], [g.thigh, DENIM], [g.shin, DENIM], [g.shoe, LEATHER]]) woven(geo, kind);
    const skin = clothe(mat('#ffffff', { realColor: '#ffffff', rough: 0.72 }));
    const gloss = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.4 });
    const n = this.scenes.reduce((k, s) => k + s.people.length, 0);
    const white = new THREE.Color(1, 1, 1);
    this.pools = [];
    const pool = (geo, pair, capacity, cast = false) => {
      const m = new THREE.InstancedMesh(geo, pair[settings.style], capacity);
      m.userData.pair = pair;
      m.castShadow = cast;
      m.frustumCulled = false;
      for (let i = 0; i < capacity; i++) m.setColorAt(i, white);
      m.count = 0;
      this.group.add(m);
      this.pools.push(m);
      return m;
    };
    this.parts = {
      hips: pool(g.hips, skin, n), torso: pool(g.torso, skin, n, true), skirt: pool(g.skirt, skin, n, true), head: pool(g.head, skin, n, true), face: pool(g.face, gloss, n),
      hair: g.hair.map((geo) => pool(geo, skin, n)), thigh: pool(g.thigh, skin, n * 2, true), shin: pool(g.shin, skin, n * 2), shoe: pool(g.shoe, skin, n * 2),
      sleeve: pool(g.sleeve, skin, n * 2), hand: pool(g.hand, skin, n * 2),
    };
    this.props = { box: pool(g.box, skin, 700, true), ball: pool(g.ball, skin, 800), rod: pool(g.rod, skin, 500), cone: pool(g.cone, skin, 120) };
  }

  color(hex) {
    let c = this.colors.get(hex);
    if (!c) this.colors.set(hex, (c = new THREE.Color(hex)));
    return c;
  }

  add(pool, matrix, hex) {
    if (pool.count >= pool.instanceMatrix.count) return;
    pool.setMatrixAt(pool.count, matrix);
    pool.setColorAt(pool.count, this.color(hex));
    pool.count++;
  }

  piece(shape, pos, size, color, turn = 0) {
    M.compose(P.copy(pos), Q.setFromEuler(E.set(0, turn, 0)), S.set(...size));
    this.add(this.props[shape], M, color);
  }

  rod(a, b, radius, color) {
    const d = S.copy(b).sub(a), len = d.length();
    if (len < 0.01) return;
    Q.setFromUnitVectors(UP, d.divideScalar(len));
    M.compose(P.copy(a).add(b).multiplyScalar(0.5), Q, S.set(radius * 2, len, radius * 2));
    this.add(this.props.rod, M, color);
  }

  draw(p) {
    const q = this.parts;
    ROOT.compose(p.at, Q.setFromEuler(E.set(0, p.ry, 0)), S.set(p.h * p.w, p.h, p.h * p.w));
    joint(BODY, ROOT, 0, 0.81, 0, p.lean, p.twist, p.tilt).multiply(T.makeTranslation(0, -0.81, 0));
    this.add(q.torso, BODY, p.top);
    this.add(q.hips, BODY, p.pants);
    if (p.skirt) this.add(q.skirt, BODY, p.pants);
    // La tête des petits est plus grosse, sans s'aplatir avec la carrure.
    joint(LIMB, BODY, 0, 1.36, 0, p.nod, p.turn, p.cock).multiply(T.makeScale(p.head / Math.sqrt(p.w), p.head, p.head / Math.sqrt(p.w)));
    this.add(q.head, LIMB, p.skin);
    this.add(q.face, LIMB, '#ffffff');
    this.add(q.hair[p.style], LIMB, p.style === 3 ? p.capColor : p.hair);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, a = p.arms[i], l = p.legs[i];
      joint(LIMB, BODY, side * 0.235, 1.28, 0, a.x, 0, side * a.out);
      this.add(q.sleeve, LIMB, p.top);
      joint(LOW, LIMB, 0, -0.28, 0, a.e);
      this.add(q.hand, LOW, p.skin);
      p.hands[i].set(0, -0.28, 0).applyMatrix4(LOW);
      joint(LIMB, ROOT, side * 0.095, 0.81, 0, l.x);
      this.add(q.thigh, LIMB, p.pants);
      joint(LOW, LIMB, 0, -0.39, 0, l.k);
      this.add(q.shin, LOW, p.pants);
      this.add(q.shoe, LOW, p.shoe);
    }
  }

  // Le promeneur fait quelque chose : ceux qui sont tout près lui répondent.
  react(kind, x, z) {
    for (const s of this.scenes) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < 11) s.react = { kind, x, z, left: 2.4 + (d % 1) };
    }
  }

  // Une réaction prend le pas sur la scène, le temps de saluer le promeneur.
  answer(s, t) {
    const { kind, x, z } = s.react;
    s.people.forEach((p, i) => {
      if (s.def.seated || s.def.walk) {
        p.turn = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(Math.atan2(x - p.at.x, z - p.at.z) - p.ry), Math.cos(Math.atan2(x - p.at.x, z - p.at.z) - p.ry))));
        if (kind !== 'chute') wave(p, t + i);
        return;
      }
      p.ry = Math.atan2(x - p.at.x, z - p.at.z);
      p.lean = p.tilt = p.twist = p.nod = p.turn = p.cock = 0;
      for (const l of p.legs) l.x = l.k = 0;
      p.y = 0;
      if (kind === 'salut') wave(p, t + i);
      else if (kind === 'danse') dance(p, t);
      else if (kind === 'chute') { both(p, -0.9, -0.35, -2.2); p.lean = 0.12; }
      else if (i % 2) cheer(p, t); else clap(p, t + i);
    });
    const first = s.people[0];
    this.requests.push({ p: first, text: { salut: 'Salut !', danse: 'note', chute: 'Aïe !', bravo: 'Bravo !' }[kind] });
  }

  shout(who, text, time) { this.shouts.push({ p: who, text, left: time }); }

  // La réaction de quelqu'un que l'on vient de bousculer : il se retourne, proteste, ou tombe assis.
  reel(p, s, who) {
    const b = p.b, gone = b.long - b.hit;
    const toward = Math.atan2(who.x - p.at.x, who.z - p.at.z);
    if (s.def.seated) {
      p.turn = max(-1.2, min(1.2, Math.atan2(sin(toward - p.ry), cos(toward - p.ry))));
      arm(p, 1, -0.7, 1.4 + sin(s.t * 12) * 0.3, -1.2);
      return;
    }
    p.ry = toward;
    p.lean = p.tilt = p.twist = p.nod = p.turn = p.cock = 0;
    for (const l of p.legs) l.x = l.k = 0;
    p.y = 0;
    if (b.hard) {
      // Il tombe sur les fesses, se relève, puis montre le poing.
      const down = ease(gone / 0.3) * (1 - ease((gone - 1.6) / 0.6));
      p.y = (0.22 - 0.81 * p.h) * down;
      p.lean = -0.35 * down;
      p.legs[0].x = -1.5 * down; p.legs[0].k = 0.3 * down;
      p.legs[1].x = -1.3 * down; p.legs[1].k = 0.9 * down;
      both(p, 0.7 * down, 0.45, -0.3);
      if (gone > 2.1) { arm(p, 1, -0.9, 1.9 + sin(s.t * 15) * 0.25, -1.5); arm(p, 0, 0, 0.55, -1.5); }
    } else if (b.long > 1.3) {
      // Il recule d'un pas, les mains en avant.
      const k = ease(gone / 0.18) * (1 - ease((gone - 1.1) / 0.5));
      p.lean = -0.2 * k;
      both(p, -1.1 * k, 0.45 * k, -0.2 - 1.3 * k);
      p.legs[0].x = 0.35 * k; p.legs[1].x = -0.3 * k; p.legs[1].k = 0.5 * k;
    } else {
      p.nod = 0.18;
      arm(p, 1, -0.8, 0.35, -1.7);
    }
  }

  update(dt, time, who, cameras) {
    for (const pool of this.pools) pool.count = 0;
    this.requests.length = 0;
    // Une caméra, ou deux quand l'écran est partagé : on dessine ce que l'une ou l'autre voit.
    cameras.forEach((camera, i) => {
      const frustum = (this.frusta[i] ??= new THREE.Frustum());
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    });
    const eyes = cameras.map((c) => c.position);
    const distance = (x, z) => Math.min(...eyes.map((e) => Math.hypot(e.x - x, e.z - z)));
    const players = who.other ? [who, who.other] : [who];
    for (const s of this.scenes) {
      s.t += dt;
      // Ceux qui marchent avancent même hors de vue ; bousculés, ils s'arrêtent.
      if (s.route) {
        const goal = s.route[s.next], dx = goal.x - s.at.x, dz = goal.y - s.at.y, d = Math.hypot(dx, dz);
        if (d < 0.35) {
          if (s.next + s.way >= s.route.length || s.next + s.way < 0) s.way = -s.way;
          s.next += s.way;
        } else {
          const stop = s.react || this.traffic?.(s.at, dt) || s.people.some((p) => p.b.hit > 0.3 || p.acting) ? 0 : 1;
          s.at.x += (dx / d) * s.def.walk * dt * stop;
          s.at.y += (dz / d) * s.def.walk * dt * stop;
          const turn = Math.atan2(dx, dz) - s.ry;
          s.ry += Math.atan2(Math.sin(turn), Math.cos(turn)) * min(1, dt * 4);
        }
        s.x = s.at.x;
        s.z = s.at.y;
      }
      if (s.react && (s.react.left -= dt) <= 0) s.react = null;
      this.sphere.center.set(s.x, 1.2, s.z);
      this.sphere.radius = s.def.r + 1.6;
      // Tout près du promeneur, on compte les gens même derrière la caméra.
      const close = players.some((w) => Math.hypot(w.x - s.x, w.z - s.z) < s.def.r + 8);
      s.visible = close || (distance(s.x, s.z) < 85 && cameras.some((c, i) => this.frusta[i].intersectsSphere(this.sphere)));
      if (!s.visible) continue;
      const c = cos(s.ry), n = sin(s.ry), asked = this.requests.length;
      for (const p of s.people) p.rest();
      s.def.run(s, s.t, s.people);
      for (const p of s.people) {
        // Du repère de la scène à celui du parc.
        const x = s.x + p.x * c + p.z * n, z = s.z - p.x * n + p.z * c;
        p.ry += s.ry;
        const b = p.b;
        // Parti faire un tour avec un joueur : ni visible ni gênant.
        if (p.taken) {
          p.at.set(x, -20, z);
          continue;
        }
        if (close || s.route || b.hit > 0 || b.ox || b.oz) {
          const event = meet(b, x, z, 0.24 * p.w * p.h, who, dt, this.grid, { fixed: s.def.seated, alert: p.phase % 1 < 0.7, moving: Boolean(s.route), heading: s.route ? [n, c] : null });
          if (event) {
            this.shout(p, word(event), b.long);
            this.onBump?.(event, b.who);
          }
        }
        p.at.set(x + b.ox, p.y, z + b.oz);
      }
      if (s.react) {
        this.requests.length = asked;
        this.answer(s, s.t);
      }
      for (const p of s.people) {
        if (p.taken) {
          for (const h of p.hands) h.copy(p.at); // ce qu'il tenait disparaît avec lui
          continue;
        }
        if (p.b.hit > 0) {
          this.reel(p, s, p.b.who ?? who);
          p.at.y = p.y;
        } else p.acting?.fold(p, s.def.seated); // il répond à un joueur (js/fete/rencontres.js)
        this.draw(p);
      }
      s.def.props?.(s, s.t, s.people);
    }
    for (const f of this.fixedParts) {
      if (distance(f.x, f.z) > 85) continue;
      M.compose(P.set(f.x, f.y, f.z), Q.setFromEuler(E.set(0, f.ry, 0)), S.set(...f.size));
      this.add(this.props[f.shape], M, f.color);
    }
    for (const pool of this.pools) {
      pool.instanceMatrix.needsUpdate = true;
      pool.instanceColor.needsUpdate = true;
    }
    // Les exclamations passent avant les bavardages.
    this.requests = this.requests.filter((r) => !(r.p.b?.hit > 0) && !r.p.taken);
    this.shouts = this.shouts.filter((r) => (r.left -= dt) > 0);
    this.requests.push(...this.shouts.map((r) => ({ ...r, loud: true })));
    this.speak(eyes);
  }

  // Les bulles les plus proches de la caméra.
  speak(eyes) {
    const list = this.requests.map((r) => ({ ...r, d: Math.min(...eyes.map((eye) => eye.distanceTo(r.p.at))) })).filter((r) => r.d < 30 && r.d > 3).sort((a, b) => (b.loud ? 1 : 0) - (a.loud ? 1 : 0) || a.d - b.d);
    this.sprites.forEach((sprite, i) => {
      const r = list[i];
      sprite.visible = Boolean(r);
      if (!r) return;
      let look = this.bubbles.get(r.text);
      if (!look) this.bubbles.set(r.text, (look = bubble(r.text)));
      if (sprite.material.map !== look.map) {
        sprite.material.map = look.map;
        sprite.material.needsUpdate = true;
      }
      const size = 0.56 * max(0.4, min(1, r.d / 11)); // de près, la bulle reste discrète
      sprite.scale.set(size * look.ratio, size, 1);
      sprite.position.set(r.p.at.x, r.p.at.y + 1.72 * r.p.h + 0.55, r.p.at.z);
    });
  }
}
