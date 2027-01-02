// Les figures de patinage, et le public de la patinoire : des artistes, des couples main dans la main,
// une chenille d'enfants, des débutants qui vacillent et tombent, des petits qui poussent un pingouin.
// Ils s'écartent, s'excusent, applaudissent, se relèvent, et patinent avec vous si vous les invitez.
import { THREE, applyStyle } from '../core.js';
import { Passenger } from '../boats/passenger.js';
import { sound } from '../audio.js';
import { paint, ball, cone, box, cyl, put, bake } from '../park/kit.js';
import { O, clamp } from './commun.js';

const TAU = Math.PI * 2;
// Les patins tiennent aux pieds : ils les suivent dans toutes les figures.
export function lace(body, color) {
  const made = body.legs.map((leg) => {
    const g = new THREE.Group();
    put(g, box(0.125, 0.15, 0.3, 0.05), paint(color, { rough: 0.35 }), [0, -0.435, 0.045]);
    put(g, box(0.12, 0.13, 0.15, 0.05), paint(color, { rough: 0.35 }), [0, -0.34, -0.01]);
    put(g, box(0.13, 0.03, 0.155, 0.012), paint('#ffffff', { rough: 0.5 }), [0, -0.28, -0.01]);
    put(g, box(0.018, 0.06, 0.36, 0.008), paint('#cfd6e2', { metal: 0.9, rough: 0.2 }), [0, -0.54, 0.05]);
    bake(g, { cast: false });
    leg.lower.add(g);
    applyStyle(g);
    return g;
  });
  return () => made.forEach((g) => g.removeFromParent());
}
const both = (run) => { run(0, -1); run(1, 1); };
// L'entrée et la sortie d'une figure, en douceur.
export const env = (k, a = 0.18) => clamp(Math.min(k, 1 - k) / a, 0, 1);

// « pose(h, e, t, k) » : e va de 0 à 1 puis revient à 0. « turn » : tours sur soi ; « lift » : hauteur du saut.
export const FIGURES = {
  pirouette: { name: 'Pirouette', time: 1.4, turn: 4, points: 2, pose(h, e) {
    h.posture(0.9, 0, 0, 0, 0);
    h.foot(0, -0.05, 0.05, 0); h.foot(1, 0.05, 0.05 + 0.2 * e, 0.08);
    both((i, s) => h.hand(i, s * (0.55 - 0.43 * e), 1.05 + 0.12 * e, 0.1 + 0.14 * e));
  } },
  etoile: { name: 'Pirouette étoile', time: 1.7, turn: 5, points: 3, pose(h, e) {
    h.posture(0.91, 0, -0.06 * e, 0, 0);
    h.foot(0, -0.04, 0.05, 0); h.foot(1, 0.05, 0.05 + 0.34 * e, 0.1);
    both((i, s) => h.hand(i, s * (0.55 - 0.47 * e), 1.05 + 0.85 * e, 0.06));
  } },
  assise: { name: 'Pirouette assise', time: 1.8, turn: 5, points: 4, pose(h, e) {
    h.posture(0.9 - 0.46 * e, -0.08 * e, 0.5 * e, 0, 0);
    h.foot(0, -0.06, 0.05, 0.02); h.foot(1, 0.12, 0.05 + 0.24 * e, 0.66 * e);
    both((i, s) => h.hand(i, s * (0.5 - 0.36 * e), 1 - 0.38 * e, 0.1 + 0.5 * e));
  } },
  saut: { name: 'Saut', time: 0.8, turn: 1, lift: 1.1, points: 3, pose(h, e) {
    h.posture(0.92, 0, 0.05, 0, 0);
    both((i, s) => { h.foot(i, s * 0.05, 0.05, 0); h.hand(i, s * (0.5 - 0.36 * e), 1.1 + 0.05 * e, 0.16); });
  } },
  double: { name: 'Double saut', time: 1, turn: 2, lift: 1.5, points: 5, pose: (h, e) => FIGURES.saut.pose(h, e) },
  ecart: { name: 'Grand écart', time: 0.95, turn: 0, lift: 1.3, points: 4, pose(h, e) {
    h.posture(0.92, 0, 0.12 * e, 0, 0);
    both((i, s) => { h.foot(i, s * (0.1 + 0.52 * e), 0.05 + 0.62 * e, 0.3 * e); h.hand(i, s * (0.4 + 0.2 * e), 0.95 - 0.05 * e, 0.2 + 0.25 * e); });
  } },
  arabesque: { name: 'Arabesque', time: 1.7, turn: 0, points: 2, pose(h, e) {
    h.posture(0.9, 0, 0.18 + 0.95 * e, 0, 0);
    h.foot(0, -0.05, 0.05, 0.02); h.foot(1, 0.08, 0.05 + 0.95 * e, -0.1 - 0.68 * e);
    both((i, s) => h.hand(i, s * (0.5 + 0.22 * e), 1.05 + 0.12 * e, 0.1 + 0.3 * e));
    h.neck.rotation.x = -0.7 * e;
  } },
  aigle: { name: 'Grand aigle', time: 1.7, turn: 0.25, points: 3, pose(h, e) {
    h.posture(0.9 - 0.16 * e, 0, -0.16 * e, 0, 0);
    both((i, s) => { h.foot(i, s * (0.13 + 0.36 * e), 0.05, 0, 1.4 * e); h.hand(i, s * (0.5 + 0.26 * e), 1.1 + 0.3 * e, 0.02); });
  } },
  fusee: { name: 'Petite fusée', time: 1.5, turn: 0, points: 3, pose(h, e) {
    h.posture(0.9 - 0.5 * e, -0.06, 0.35 * e, 0, 0);
    h.foot(0, -0.08, 0.05, 0.05); h.foot(1, 0.1, 0.05 + 0.2 * e, 0.72 * e);
    both((i, s) => h.hand(i, s * 0.3, 0.9 - 0.2 * e, 0.3 + 0.35 * e));
  } },
};
// Applique une figure commencée depuis « t » secondes ; rend la rotation, la hauteur, et si elle est finie.
export function dance(h, id, t) {
  const f = FIGURES[id], k = Math.min(1, t / f.time), e = env(k);
  f.pose(h, e, t, k);
  return { turn: (f.turn ?? 0) * TAU * (k * k * (3 - 2 * k)), lift: (f.lift ?? 0) * Math.sin(Math.PI * k), over: t >= f.time };
}

const TALK = {
  salut: ['Bonjour !', 'La glace est parfaite !', 'On fait la course ?', 'Quelle belle journée !', 'Vous patinez bien !'],
  pardon: ['Oups, pardon !', 'Attention !', 'Ce n’est rien !', 'Houlà !', 'Tout va bien !'],
  aie: ['Aïe !', 'Hé, doucement !', 'Mes fesses !', 'Ça glisse !'],
  chute: ['Oh là là !', 'Encore raté !', 'Ça glisse !', 'Hi hi !'],
  bravo: ['Bravo !', 'Magnifique !', 'Waouh !', 'Encore !', 'Quelle classe !'],
  aide: ['Ça va ?', 'Rien de cassé ?', 'Courage !'],
  merci: ['Merci beaucoup !', 'Vous êtes gentil !', 'Merci, ça va mieux !'],
  oui: ['Avec plaisir !', 'Oh oui !', 'On y va !'], fini: ['C’était super !', 'À bientôt !', 'Merci pour le tour !'],
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const SHIRTS = ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffc531', '#7c5cd6', '#ff8a3c', '#12b5a5', '#ff5d97'], PANTS = ['#31456b', '#23304e', '#4a3b5c', '#5a4636'];
// Un groupe de douze, répété : plus il y a de monde, plus la glace est variée.
const CAST = ['artiste', 'couple', 'aise', 'debutant', 'chenille', 'petit', 'arriere', 'rapide', 'artiste', 'debutant'];
export const AFFLUENCE = [['Personne', 0], ['Quelques habitués', 8], ['Du monde', 14], ['Beaucoup de monde', 22], ['Glace bondée', 32]];

export class Patineurs {
  constructor(ctx, R) {
    Object.assign(this, { ctx, R });
    this.all = [];
    this.was = new WeakMap();
    this.pace = new WeakMap(); // la vraie vitesse de chaque joueur sur la glace
    this.partners = new Map(); // le promeneur et celui qui lui tient la main
  }

  // Autant de patineurs que demandé ; un couple compte pour deux, une chenille pour quatre.
  fill(n) {
    while (this.all.length > n) this.drop(this.all.pop());
    for (let turn = this.turn ?? 0; this.all.length < n; turn++) {
      const kind = CAST[turn % CAST.length], room = n - this.all.length;
      this.turn = turn + 1;
      const head = this.add(kind === 'couple' && room < 2 ? 'aise' : kind === 'chenille' && room < 4 ? 'petit' : kind);
      if (head.kind === 'couple') this.add('couple', head, 0, 0.86);
      if (head.kind === 'chenille') for (let i = 1; i < 4; i++) this.add('chenille', head, i * 0.95, 0);
    }
  }
  drop(k) {
    k.g.removeFromParent();
    for (const [walk, o] of this.partners) if (o === k) this.partners.delete(walk);
  }

  add(kind, lead = null, lag = 0, side = 0) {
    const n = this.all.length, child = kind === 'petit' || kind === 'chenille' || (kind === 'debutant' && Math.random() < 0.3);
    const g = new THREE.Group();
    this.ctx.moving.add(g);
    const rider = new Passenger();
    rider.sitOn(g, { age: child ? 'enfant' : 'adulte', shirt: kind === 'artiste' ? pick(['#ff5d97', '#7c5cd6', '#12b5a5', '#e2475f']) : SHIRTS[(n * 3) % 8], pants: PANTS[n % 4], cap: kind !== 'artiste' && n % 3 !== 0, capColor: SHIRTS[(n + 3) % 8] }, 'patin');
    rider.group.position.y = 0.07;
    lace(rider.body, pick(SHIRTS));
    if (kind === 'petit') {
      const pal = new THREE.Group();
      this.penguin(pal);
      bake(pal);
      g.add(pal);
    }
    applyStyle(g);
    const speeds = { artiste: 3.4, debutant: 1, petit: 1.1, rapide: 5, chenille: 1.9, couple: 2.3, arriere: 2.6 }, at = lead ?? this.point(0.85);
    g.rotation.order = 'YXZ';
    const k = {
      g, rider, kind, lead, lag, side, speed: (speeds[kind] ?? 2.7) * (0.85 + Math.random() * 0.3), v: 0, om: 0, tilt: 0, rev: 0, back: 0, trail: [], plan: null,
      next: 3 + Math.random() * 9, fig: null, fall: 0, wobble: 0, hush: 0, spin: 0, head: { at: new THREE.Vector3(), h: child ? 0.9 : 1.15 }, x: at.x, z: at.z, ry: lead?.ry ?? Math.random() * TAU, seed: Math.random() * 20,
    };
    this.all.push(k);
    return k;
  }

  // Le petit pingouin que l'on pousse pour apprendre.
  penguin(g) {
    const dark = paint('#2b2f45', { rough: 0.5 }), white = paint('#ffffff', { rough: 0.5 }), orange = paint('#ffb52e', { rough: 0.5 });
    put(g, ball(0.2, 14, 10).scale(1, 1.5, 0.9), dark, [0, 0.36, 0.52]);
    put(g, ball(0.17, 14, 10).scale(0.9, 1.4, 0.8), white, [0, 0.34, 0.59]);
    put(g, ball(0.15, 12, 9), dark, [0, 0.72, 0.52]);
    put(g, cone(0.04, 0.12, 7), orange, [0, 0.7, 0.69], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) (put(g, ball(0.03), white, [s * 0.06, 0.76, 0.64]), put(g, box(0.09, 0.03, 0.34, 0.01), orange, [s * 0.1, 0.05, 0.54]), put(g, cyl(0.018, 0.018, 0.24, 6), orange, [s * 0.16, 0.66, 0.42], [0, 0, Math.PI / 2]));
  }

  say(k, list, time = 1.5) {
    // Jamais un nuage de bulles : les politesses attendent leur tour.
    const small = list === TALK.salut || list === TALK.bravo;
    if (k.hush > 0 || (small && this.voice > 0)) return;
    if (small) this.voice = 1.6;
    k.hush = 2.6;
    this.ctx.park.crowd.shout(k.head, pick(list), time);
  }
  // Ceux qui sont près de « x, z » applaudissent une belle figure.
  applaud(x, z, d = 8) {
    let n = 0;
    for (const k of this.all) {
      if (k.fall > 0 || k.fig || !k.g.visible || Math.hypot(k.x - x, k.z - z) > d) continue;
      k.cheer = 1.5;
      if (n++ < 2) this.say(k, TALK.bravo);
    }
    return n;
  }
  tumble(k, list = TALK.chute) {
    if (k.fall > 0 || k.kind === 'chenille') return;
    k.fall = 4.2;
    k.fig = null;
    this.say(k, list, 1.8);
    const friend = this.all.find((o) => o !== k && !o.fall && o.kind !== 'chenille' && Math.hypot(o.x - k.x, o.z - k.z) < 4);
    if (friend) friend.worry = 1.2;
  }
  fallen(x, z, d = 2.6) { return this.all.find((k) => k.fall > 0.9 && Math.hypot(k.x - x, k.z - z) < d) ?? null; }
  help(k) {
    k.fall = 0.9;
    k.hush = 0;
    this.say(k, TALK.merci, 1.8);
    k.cheer = 1.6;
  }

  // Inviter quelqu'un, ou lui rendre sa liberté.
  invite(walk) {
    const x = walk.pos.x - O.x, z = walk.pos.z - O.z, held = this.partners.get(walk);
    if (held) return this.free(walk);
    const k = this.all.filter((o) => !o.lead && !o.fall && !o.held && !['couple', 'chenille', 'petit'].includes(o.kind)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!k || Math.hypot(k.x - x, k.z - z) > 9) return null;
    k.held = walk;
    k.fig = null;
    k.hush = 0;
    this.say(k, TALK.oui);
    this.partners.set(walk, k);
    return k;
  }
  free(walk) {
    const k = this.partners.get(walk);
    if (!k) return null;
    this.partners.delete(walk);
    k.held = null;
    k.hush = 0;
    this.say(k, TALK.fini);
    k.plan = null;
    return k;
  }

  // « busy » : un programme occupe la glace, on se range ; « crowded » : on reste sur la piste quand même.
  update(dt, time, walkers, { busy = false, crowded = false } = {}) {
    for (const w of walkers) {
      const was = this.was.get(w);
      this.pace.set(w, was ? Math.hypot(w.pos.x - was.x, w.pos.z - was.z) / Math.max(dt, 0.001) : 0);
      this.was.set(w, { x: w.pos.x, z: w.pos.z });
    }
    const { R, all } = this, near = walkers.some((w) => Math.hypot(w.pos.x - O.x - R.x, w.pos.z - O.z - R.z) < 80);
    for (const k of all) k.g.visible = near;
    if (!near) return;
    for (const walk of this.partners.keys()) {
      const x = walk.pos.x - O.x, z = walk.pos.z - O.z;
      if (!walkers.includes(walk) || walk.away || ((x - R.x) / R.rx) ** 2 + ((z - R.z) / R.rz) ** 2 > 1.02) this.free(walk);
    }
    this.voice = (this.voice ?? 0) - dt;
    const aside = busy && !crowded;
    for (const k of all) {
      k.hush -= dt;
      k.wobble = Math.max(0, k.wobble - dt);
      k.cheer = Math.max(0, (k.cheer ?? 0) - dt);
      if (k.worry > 0 && (k.worry -= dt) <= 0) this.say(k, TALK.aide);
      if (k.fall > 0) k.fall = Math.max(0, k.fall - dt);
      if (k.held) this.follow(k, dt);
      else if (k.lead) this.trailing(k, dt);
      else this.roam(k, dt, walkers, aside);
      this.meet(k, dt, walkers, busy);
      this.pose(k, dt, time, aside);
    }
  }

  // À côté de celui qui tient la main : on va où il va.
  follow(k, dt) {
    const w = k.held, c = Math.cos(w.facing), s = Math.sin(w.facing), x = w.pos.x - O.x + c * 0.82, z = w.pos.z - O.z - s * 0.82, pull = 1 - Math.exp(-7 * dt), bx = k.x, bz = k.z;
    k.x += (x - k.x) * pull;
    k.z += (z - k.z) * pull;
    k.now = Math.min(8, Math.hypot(k.x - bx, k.z - bz) / Math.max(dt, 0.001));
    k.ry += Math.atan2(Math.sin(w.facing - k.ry), Math.cos(w.facing - k.ry)) * Math.min(1, 8 * dt);
  }

  // Un point au hasard sur la glace, jamais plus loin du centre que « most » (1 : la balustrade).
  point(most = 0.85, least = 0) {
    const a = Math.random() * TAU, q = Math.sqrt(least * least + Math.random() * (most * most - least * least));
    return { x: this.R.x + Math.cos(a) * this.R.rx * q, z: this.R.z + Math.sin(a) * this.R.rz * q };
  }

  // Ce que l'on a envie de faire maintenant : aller quelque part, s'arrêter souffler, ou bavarder avec un voisin.
  decide(k, aside) {
    const { R } = this, calm = { rapide: 0.05, chenille: 0.06, artiste: 0.14, petit: 0.3, debutant: 0.34 }[k.kind] ?? 0.2;
    k.back = !aside && (k.kind === 'arriere' ? Math.random() < 0.65 : ['aise', 'artiste', 'rapide'].includes(k.kind) && Math.random() < 0.16) ? 1 : 0;
    k.geste = null;
    if (aside) {
      const a = Math.atan2((k.z - R.z) / R.rz, (k.x - R.x) / R.rx) + Math.random() * 0.5;
      return { x: R.x + Math.cos(a) * R.rx * 0.93, z: R.z + Math.sin(a) * R.rz * 0.93, t: 6, pace: 0.5, aside: true };
    }
    if (Math.random() < calm) {
      const long = 2.5 + Math.random() * 3.5;
      k.back = 0;
      k.geste = { id: pick(k.kind === 'chenille' || k.kind === 'petit' ? ['salue'] : ['salue', 'souffle', 'photo', 'etire', 'dos']), t: 0 };
      const mate = this.all.find((o) => o !== k && !o.lead && !o.held && !o.fall && !o.fig && o.kind !== 'chenille' && o.kind !== 'couple' && Math.hypot(o.x - k.x, o.z - k.z) < 4.5 && !o.plan?.stop);
      if (mate && k.kind !== 'chenille') {
        // Deux patineurs se croisent, s'arrêtent face à face et se parlent.
        for (const [one, other] of [[k, mate], [mate, k]]) Object.assign(one, { plan: { stop: true, t: long, face: other }, geste: { id: 'parle', t: Math.random() * 2 }, back: 0 });
        this.say(k, TALK.salut, 1.8);
        return k.plan;
      }
      return { stop: true, t: long };
    }
    // Une fois sur deux, on longe la balustrade un moment ; sinon, on traverse la glace.
    if (Math.random() < (k.kind === 'rapide' ? 0.75 : k.kind === 'artiste' ? 0.2 : 0.5)) {
      const ex = (k.x - R.x) / R.rx, ez = (k.z - R.z) / R.rz, a = Math.atan2(ez, ex), way = ex * Math.cos(k.ry) - ez * Math.sin(k.ry) > 0 ? 1 : -1;
      const b = a + way * (0.5 + Math.random() * 0.45), q = 0.8 + Math.random() * 0.13;
      return { x: R.x + Math.cos(b) * R.rx * q, z: R.z + Math.sin(b) * R.rz * q, t: 9, pace: 0.85 + Math.random() * 0.3, push: Math.random() < 0.7 };
    }
    // Le rapide prend de grandes courbes, l'artiste aime le milieu, les autres vont partout.
    let to = null;
    for (let n = 0; n < 8; n++) {
      const p = k.kind === 'rapide' ? this.point(0.9, 0.55) : k.kind === 'artiste' ? this.point(0.72) : this.point(k.kind === 'couple' ? 0.8 : 0.93, 0.25), d = Math.hypot(p.x - k.x, p.z - k.z), dx = (p.x - k.x) / d, dz = (p.z - k.z) / d;
      const score = Math.min(d, 13) + (dx * Math.sin(k.ry) + dz * Math.cos(k.ry)) * 5;
      if (!to || score > to.score) to = { ...p, score };
    }
    return { x: to.x, z: to.z, t: 12, pace: 0.8 + Math.random() * 0.35, push: Math.random() < 0.7 };
  }

  // Patiner librement : on vise un point, on s'incline dans le virage, on évite les autres et la balustrade.
  roam(k, dt, walkers, aside) {
    const { R } = this, down = k.fall > 0;
    if (!k.plan || (k.plan.t -= dt) <= 0 || Boolean(k.plan.aside) !== Boolean(aside)) k.plan = this.decide(k, aside);
    const plan = k.plan, s = Math.sin(k.ry), c = Math.cos(k.ry);
    let wx = 0, wz = 0, want = 0;
    if (plan.stop) {
      if (plan.face) ((wx = plan.face.x - k.x), (wz = plan.face.z - k.z));
      else ((wx = s), (wz = c));
    } else {
      const d = Math.hypot(plan.x - k.x, plan.z - k.z) || 1;
      if (d < 1.5 + k.v * 0.2) plan.t = Math.min(plan.t, plan.aside ? 3 : 0);
      (wx = (plan.x - k.x) / d), (wz = (plan.z - k.z) / d);
      want = k.speed * plan.pace * (plan.aside && d < 1.5 ? 0 : 1);
    }
    // Ceux que l'on va croiser : un écart du côté libre, et un coup de frein si c'est vraiment trop près.
    let brake = 1;
    const dodge = (ox, oz, wide, strong) => {
      const dx = ox - k.x, dz = oz - k.z, f = dx * s + dz * c, side = dx * c - dz * s, reach = 1.6 + k.v * 0.75;
      if (f < -0.2 || f > reach || Math.abs(side) > wide) return;
      const near = 1 - f / reach, way = side > 0 ? -1 : 1;
      (wx += c * way * near * strong), (wz -= s * way * near * strong);
      if (f < 1.5) brake = Math.min(brake, 0.6);
    };
    if (!plan.stop) {
      for (const o of this.all) if (o !== k && o.lead !== k) dodge(o.x, o.z, 0.95, 1.7);
      for (const w of walkers) if (!w.away) dodge(w.pos.x - O.x, w.pos.z - O.z, 1.2, 2.4);
      const ex = (k.x - R.x) / R.rx, ez = (k.z - R.z) / R.rz, q = Math.hypot(ex, ez), edge = Math.max(0, q - (aside ? 0.93 : 0.88)) * 11;
      (wx -= (ex / (q || 1)) * edge), (wz -= (ez / (q || 1)) * edge);
    }
    const gap = Math.atan2(wx * c - wz * s, wx * s + wz * c), spry = plan.stop ? 2 : clamp(4.4 / Math.max(1, k.v), 0.75, 2);
    const turning = down || k.fig ? 0 : clamp(gap * 1.9, -spry, spry);
    k.om += (turning - k.om) * Math.min(1, dt * 4.5);
    k.ry += k.om * dt;
    want *= brake * (1 - 0.5 * Math.min(1, Math.abs(gap) / 1.7)) * (down ? 0 : 1) * (k.fig ? (FIGURES[k.fig.id].turn > 1 && !FIGURES[k.fig.id].lift ? 0.1 : 1) : 1);
    k.v += clamp(want - k.v, (down ? -7 : -3.4) * dt, 1.9 * dt);
    k.x += Math.sin(k.ry) * k.v * dt;
    k.z += Math.cos(k.ry) * k.v * dt;
    for (const o of this.all) {
      if (o === k || o.lead === k) continue;
      const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz);
      if (d < 0.72 && d > 0.01) ((k.x += (dx / d) * (0.72 - d) * 0.5), (k.z += (dz / d) * (0.72 - d) * 0.5));
    }
    const ex = (k.x - R.x) / R.rx, ez = (k.z - R.z) / R.rz, q = Math.hypot(ex, ez);
    if (q > 0.955) ((k.x = R.x + (ex / q) * R.rx * 0.955), (k.z = R.z + (ez / q) * R.rz * 0.955), (k.v *= 1 - Math.min(1, 2 * dt)));
    k.now = k.v;
    k.effort = plan.stop || plan.push === false || want < k.v - 0.2 ? 0.12 : 1;
    // La chenille garde la trace du chemin, pour que chacun passe exactement où le premier est passé.
    const last = k.trail[0];
    if (k.kind === 'chenille' && (!last || Math.hypot(last.x - k.x, last.z - k.z) > 0.1)) (k.trail.unshift({ x: k.x, z: k.z, ry: k.ry }), (k.trail.length = Math.min(k.trail.length, 48)));
    // Chacun sa vie : l'artiste enchaîne les figures, le débutant finit par terre.
    k.next -= dt;
    if (k.next > 0 || aside || down || k.held) return;
    k.next = k.kind === 'artiste' ? 3.5 + Math.random() * 4 : 8 + Math.random() * 13;
    if (plan.stop) return;
    if (k.kind === 'debutant') Math.random() < 0.6 ? this.tumble(k) : (k.wobble = 1.6);
    else if (k.kind === 'artiste') (k.fig = { id: pick(Object.keys(FIGURES)), t: 0 }), (k.back = 0);
    else if ((k.kind === 'aise' || k.kind === 'rapide' || k.kind === 'arriere') && Math.random() < 0.6) (k.fig = { id: pick(['pirouette', 'saut', 'aigle', 'fusee', 'arabesque']), t: 0 }), (k.back = 0);
    else if (k.kind === 'couple') k.spin = 1;
    else if (k.kind !== 'chenille' && k.kind !== 'petit') k.geste = { id: pick(['dos', 'salue', 'dos']), t: 0 };
    if (k.fig && k.kind === 'artiste' && Math.random() < 0.35) this.applaud(k.x, k.z, 4);
  }

  // Le reste de la chenille, et celui ou celle qui tient la main.
  trailing(k, dt) {
    const o = k.lead, bx = k.x, bz = k.z;
    let x, z, ry = o.ry;
    if (k.kind === 'chenille') {
      const at = o.trail[Math.min(o.trail.length - 1, Math.round(k.lag / 0.1))];
      if (at) ({ x, z, ry } = at);
      else ((x = o.x - Math.sin(ry) * k.lag), (z = o.z - Math.cos(ry) * k.lag));
    } else ((x = o.x + Math.cos(ry) * k.side), (z = o.z - Math.sin(ry) * k.side));
    const pull = 1 - Math.exp(-10 * dt), { R } = this;
    k.x += (x - k.x) * pull;
    k.z += (z - k.z) * pull;
    const ex = (k.x - R.x) / R.rx, ez = (k.z - R.z) / R.rz, q = Math.hypot(ex, ez);
    if (q > 0.965) ((k.x = R.x + (ex / q) * R.rx * 0.965), (k.z = R.z + (ez / q) * R.rz * 0.965));
    k.ry += Math.atan2(Math.sin(ry - k.ry), Math.cos(ry - k.ry)) * pull;
    k.now = Math.min(8, Math.hypot(k.x - bx, k.z - bz) / Math.max(dt, 0.001));
    (k.om = o.om), (k.v = k.now), (k.effort = o.effort);
  }

  // Les gestes de tous les jours, en glissant ou à l'arrêt.
  gesture(k, h, t, dt) {
    const g = k.geste;
    if (!g) return;
    g.t += dt;
    const e = clamp(g.t / 0.4, 0, 1), to = (i, x, y, z) => h.hand(i, x * e + (i ? 0.3 : -0.3) * (1 - e), y * e + 0.88 * (1 - e), z * e + 0.08 * (1 - e));
    if (g.id === 'dos') both((i, s) => to(i, s * 0.07, 0.93, -0.2));
    else if (g.id === 'salue') to(1, 0.42 + Math.sin(t * 9) * 0.1, 1.72, 0.12);
    else if (g.id === 'souffle') both((i, s) => to(i, s * 0.05, 1.38 + Math.sin(t * 7) * 0.015, 0.24));
    else if (g.id === 'photo') both((i, s) => to(i, s * 0.1, 1.48, 0.36));
    else if (g.id === 'etire') both((i, s) => to(i, s * (0.14 + 0.06 * Math.sin(t * 1.6)), 1.86, 0.02));
    else if (g.id === 'parle') { const m = Math.sin(t * 2.3 + k.seed) > 0; both((i, s) => to(i, s * (0.26 + 0.08 * Math.sin(t * 5 + i * 2)), 1.02 + (m === Boolean(i) ? 0.18 + 0.08 * Math.sin(t * 6) : 0), 0.26)); h.neck.rotation.x += Math.sin(t * 3.1) * 0.06; }
    if (g.t > (k.plan?.stop ? 6 : 3.2)) k.geste = null;
  }

  // Ce qui se passe quand un joueur s'approche : un mot, un écart, ou une bonne glissade.
  meet(k, dt, walkers, busy) {
    k.touch = Math.max(0, (k.touch ?? 0) - dt);
    for (const w of walkers) {
      if (k.held === w || (w.away && !busy)) continue;
      const dx = k.x + O.x - w.pos.x, dz = k.z + O.z - w.pos.z, d = Math.hypot(dx, dz);
      if (d < 3 && !w.away && k.hush <= 0 && Math.random() < dt * 0.12) this.say(k, TALK.salut, 1.8);
      if (d > 0.75 || d < 0.01 || w.pos.y > 1) continue;
      if (!w.away) { w.pos.x = k.x + O.x - (dx / d) * 0.75; w.pos.z = k.z + O.z - (dz / d) * 0.75; }
      const pace = this.pace.get(w) ?? 0;
      if (k.touch > 0 || k.fall > 0 || pace < 1) continue; // qui reste sur place n'y est pour rien
      k.touch = 2.5;
      k.hush = 0;
      this.bumps = (this.bumps ?? 0) + 1;
      if (pace + (k.now ?? 0) > 7.5) this.tumble(k, TALK.aie);
      else (k.wobble = 1.3, this.say(k, TALK.pardon));
      sound.boing?.();
    }
  }

  pose(k, dt, time, aside) {
    const { rider, g } = k, h = rider.body, t = time + k.seed;
    let turn = 0, lift = 0;
    rider.speed = k.now ?? 0;
    rider.pose = (k.now ?? 0) < 0.25 && !k.held ? 'idle' : 'patin';
    rider.effort = k.held ? 1 : k.effort;
    rider.upright(t);
    if (k.fall > 0) {
      // Assis sur la glace, puis on se relève.
      const e = clamp(Math.min((4.2 - k.fall) / 0.25, k.fall / 0.8), 0, 1);
      h.posture(0.82 - 0.62 * e, 0, -0.28 * e, 0, Math.sin(t * 3) * 0.04);
      both((i, s) => { h.foot(i, s * 0.17, 0.05 + 0.05 * e, 0.55 * e, 0.3); h.hand(i, s * (0.35 + Math.sin(t * 9 + i) * 0.03 * e), 0.8 - 0.62 * e, -0.05 - 0.15 * e); });
      if (k.fall > 1.2 && Math.sin(t * 1.4) > 0.3) h.hand(1, 0.12, 1.02, 0.14);
    } else if (k.fig) {
      k.fig.t += dt;
      const f = dance(h, k.fig.id, k.fig.t);
      turn = f.turn;
      lift = f.lift;
      if (f.over) k.fig = null;
    } else if (k.wobble > 0 || k.kind === 'debutant') {
      const w = k.wobble > 0 ? 1 : 0.45;
      h.posture(0.84, 0, 0.12 + Math.sin(t * 4.3) * 0.16 * w, 0, Math.sin(t * 5.7) * 0.22 * w);
      both((i, s) => h.hand(i, s * 0.66, 1.15 + Math.sin(t * 9 + i * 2.2) * 0.28 * w, Math.cos(t * 8 + i) * 0.2 * w));
    } else if (k.kind === 'petit') both((i, s) => h.hold(i, s * 0.13, 0.72, 0.4));
    else if (k.kind === 'chenille' && k.lead) both((i, s) => h.hold(i, s * 0.16, 1.02, 0.5));
    else if (k.cheer > 0) (rider.body.express?.('joie', 0.5), both((i, s) => h.hand(i, s * (0.1 + Math.abs(Math.sin(t * 11)) * 0.12), 1.32, 0.3)));
    else if (!k.held) this.gesture(k, h, t, dt);
    if (k.held) h.hand(0, -0.42, 0.92, 0.04);
    // Un couple se tient la main ; de temps en temps, l'un fait tourner l'autre.
    if (k.kind === 'couple' && !k.fall && !k.fig) {
      const mate = k.lead ?? k, own = k.lead ? 0 : 1;
      if (!k.lead && k.spin > 0) k.spin = Math.max(0, k.spin - dt / 1.6);
      const up = Math.sin(Math.PI * (mate.spin ?? 0));
      if (k.lead) turn = (1 - (mate.spin || 1)) * TAU;
      h.hand(own, (own ? 1 : -1) * (0.43 - up * 0.1), 0.92 + up * 0.9, 0.04);
    }
    // À reculons, on regarde par-dessus son épaule ; dans un virage, tout le corps penche.
    k.rev += ((k.back && !k.held && !k.fall && !k.fig && (k.now ?? 0) > 0.6 ? 1 : 0) - k.rev) * Math.min(1, dt * 3.2);
    if (k.rev > 0.3 && !k.fig) h.neck.rotation.y += 0.75 * k.rev;
    k.tilt += ((k.fall || k.held ? 0 : clamp((k.om ?? 0) * (k.v ?? 0) * 0.085, -0.32, 0.32)) - k.tilt) * Math.min(1, dt * 5);
    g.position.set(O.x + k.x, 0.04 + lift, O.z + k.z);
    g.rotation.set(0, k.ry + turn + k.rev * Math.PI, -k.tilt * Math.cos(k.rev * Math.PI));
    k.head.at.set(O.x + k.x, lift - (k.fall > 0 ? 0.5 : 0), O.z + k.z);
  }
}
