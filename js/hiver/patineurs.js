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
    const lanes = { artiste: 0.3 + Math.random() * 0.25, debutant: 0.93, petit: 0.86, rapide: 0.74, chenille: 0.62, couple: 0.55, arriere: 0.48 }, speeds = { artiste: 3.4, debutant: 0.9, petit: 1, rapide: 5, chenille: 1.9, couple: 2.1, arriere: 2.6 };
    const k = {
      g, rider, kind, lead, lag, side, a: lead ? lead.a : (n * 2.39996) % TAU, lane: lanes[kind] ?? 0.5 + Math.random() * 0.35, speed: (speeds[kind] ?? 2.6) * (0.9 + Math.random() * 0.2),
      r: 0.6, next: 3 + Math.random() * 9, fig: null, fall: 0, wobble: 0, hush: 0, slow: 1, spin: 0, head: { at: new THREE.Vector3(), h: child ? 0.9 : 1.15 }, x: 0, z: 0, ry: 0, seed: Math.random() * 20,
    };
    k.r = k.lane;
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
    if (k.hush > 0) return;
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
    k.a = Math.atan2((k.z - this.R.z) / this.R.rz, (k.x - this.R.x) / this.R.rx);
    k.r = clamp(Math.hypot((k.x - this.R.x) / this.R.rx, (k.z - this.R.z) / this.R.rz), 0.2, 0.95);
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
    const aside = busy && !crowded;
    for (const [i, k] of all.entries()) {
      k.hush -= dt;
      k.wobble = Math.max(0, k.wobble - dt);
      k.cheer = Math.max(0, (k.cheer ?? 0) - dt);
      if (k.worry > 0 && (k.worry -= dt) <= 0) this.say(k, TALK.aide);
      if (k.fall > 0) k.fall = Math.max(0, k.fall - dt);
      if (k.held) this.follow(k, dt);
      else this.glide(k, i, dt, time, walkers, aside);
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

  glide(k, i, dt, time, walkers, aside) {
    const { R } = this, lead = k.lead;
    let speed = k.speed * (aside ? 0.45 : 1) * (k.fall > 0 || lead?.fall > 0 ? 0 : 1);
    if (!lead) {
      let want = aside ? 0.95 : k.lane + Math.sin(time * 0.35 + k.seed) * 0.06;
      // On contourne qui patine devant soi, et l'on ralentit plutôt que de le toucher.
      const ahead = (o, wide = 0.9) => { const dx = o[0] - k.x, dz = o[1] - k.z, s = Math.sin(k.ry), c = Math.cos(k.ry), f = dx * s + dz * c; return f > -0.3 && f < 2.6 && Math.abs(dx * c - dz * s) < wide; };
      const other = walkers.map((w) => [w.pos.x - O.x, w.pos.z - O.z]).find((o) => ahead(o, 1.3)) ?? this.all.filter((o) => o !== k && o.lead !== k && !o.held && (o.fall > 0 || o.now < k.speed)).map((o) => [o.x, o.z]).find((o) => ahead(o));
      if (other) {
        // On double du côté libre, sans jamais former de bouchon.
        const at = Math.hypot((other[0] - R.x) / R.rx, (other[1] - R.z) / R.rz);
        want = (at > 0.85 || (at > k.r && k.r > 0.3)) ? at - 0.16 : at + 0.16;
      }
      k.slow += clamp((other ? 0.82 : 1) - k.slow, -2 * dt, dt);
      speed *= k.slow;
      k.r = clamp(k.r + clamp(want - k.r, -0.34 * dt, 0.34 * dt) * (other ? 2 : 1), 0.14, 0.97);
      k.a += (speed * dt) / Math.max(2.5, Math.hypot(Math.sin(k.a) * R.rx, Math.cos(k.a) * R.rz) * k.r);
      // Chacun sa vie : l'artiste enchaîne les figures, le débutant finit par terre.
      k.next -= dt;
      if (k.next <= 0 && !aside) {
        k.next = k.kind === 'artiste' ? 3.5 + Math.random() * 4 : 9 + Math.random() * 14;
        if (k.kind === 'debutant') Math.random() < 0.6 ? this.tumble(k) : (k.wobble = 1.6);
        else if (k.kind === 'artiste') k.fig = { id: pick(Object.keys(FIGURES)), t: 0 };
        else if (k.kind === 'aise' || k.kind === 'rapide') k.fig = { id: pick(['pirouette', 'saut', 'aigle', 'fusee']), t: 0 };
        else if (k.kind === 'couple') k.spin = 1;
        if (k.fig && k.kind === 'artiste' && Math.random() < 0.35) this.applaud(k.x, k.z, 4);
      }
    }
    k.now = speed;
    const radius = Math.max(2.5, Math.hypot(Math.sin((lead ?? k).a) * R.rx, Math.cos((lead ?? k).a) * R.rz) * (lead ?? k).r), a = lead ? lead.a - k.lag / radius : k.a, r = lead ? lead.r + k.side / R.rx : k.r;
    k.a = a;
    k.x = R.x + Math.cos(a) * R.rx * r;
    k.z = R.z + Math.sin(a) * R.rz * r;
    const ry = Math.atan2(-Math.sin(a) * R.rx, Math.cos(a) * R.rz);
    k.ry = ry;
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
    else if (k.cheer > 0) both((i, s) => h.hand(i, s * (0.1 + Math.abs(Math.sin(t * 11)) * 0.12), 1.32, 0.3));
    if (k.held) h.hand(0, -0.42, 0.92, 0.04);
    // Un couple se tient la main ; de temps en temps, l'un fait tourner l'autre.
    if (k.kind === 'couple' && !k.fall && !k.fig) {
      const mate = k.lead ?? k, own = k.lead ? 0 : 1;
      if (!k.lead && k.spin > 0) k.spin = Math.max(0, k.spin - dt / 1.6);
      const up = Math.sin(Math.PI * (mate.spin ?? 0));
      if (k.lead) turn = (1 - (mate.spin || 1)) * TAU;
      h.hand(own, (own ? 1 : -1) * (0.43 - up * 0.1), 0.92 + up * 0.9, 0.04);
    }
    const back = k.kind === 'arriere' && !k.held && !k.fall ? Math.PI : 0;
    g.position.set(O.x + k.x, 0.04 + lift, O.z + k.z);
    g.rotation.y = k.ry + turn + back;
    k.head.at.set(O.x + k.x, lift - (k.fall > 0 ? 0.5 : 0), O.z + k.z);
  }
}
