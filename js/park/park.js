// La fête foraine du parc : l'allée des stands, les attractions, les endroits où l'on peut agir
// et la caméra quand on est monté dans un manège.
import { THREE, mat, applyStyle, reducedMotion, steady } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { CARTES, compose } from '../fete/comptoir.js';
import { buildMidway } from './midway.js';
import { buildAttractions } from './attractions.js';
import { buildRides2 } from './rides2.js';
import { Folk } from './folk.js';
import { buildDecor } from './decor.js';
import { buildThemes } from './themes.js';
import { buildSkate } from './skate.js';
import { Plus } from '../plus/index.js';
import { buildFete } from '../fete/lieux.js';
import { buildExcursions } from '../fete/excursions.js';
import { FOODS, makeFood, makeTreat } from '../fete/gourmandises.js';
import { FERRIS, CAROUSEL, LAGOON, WHEELS, ICE_CREAM, ACTIVITIES, ATTRACTIONS, TOWER, OCTOPUS, COASTER, SKATE, THEMES, nearCycle, FETE, TRAJETS } from '../layout.js';
import { paint, box, ball, cyl, cone, put, ring } from './kit.js';

const UP = new THREE.Vector3(0, 1, 0);
const eye = new THREE.Vector3(), ahead = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3();
const turned = new THREE.Quaternion(), drift = new THREE.Vector3();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SPEEDS = [['Douce', 0.5], ['Normale', 1], ['Rapide', 1.7], ['Folle', 2.6], ['Extrême', 3.8], ['Turbo', 5.5]];
// Ce que les visiteurs répondent aux gestes du promeneur.
const ANSWERS = { wave: 'salut', pet: 'salut', bell: 'salut', horn: 'salut', lights: 'salut', dance: 'danse' };
const IDLE = { x: 0, y: 0, boost: false };
const SPARK = new THREE.Vector3();

// Les endroits animés : où, combien de scènes, et les trajets de ceux qui se promènent.
function crowdZones() {
  const [big, flowers, small, ...giants] = WHEELS, a = ATTRACTIONS;
  return [
    { x: 0, z: 0, from: 9, to: 28.5, count: 19, routes: [[[-22, 0], [-9, -1], [-6, 10], [-8, 21], [-2, 25]], [[23, -3], [6, -3], [3, 12], [5, 25]], [[-5, -13], [-7, -6], [8, -7], [10, -19]]] },
    { x: 0, z: -63, w: 13, d: 56, count: 12, routes: [[[-3.4, -35], [-3.4, -49], [-6, -52], [-6.4, -55.7], [-6, -59.6], [-3.4, -62], [-3.4, -89]], [[3.4, -89], [3.4, -62], [6, -59.6], [6.4, -55.7], [6, -52], [3.4, -49], [3.4, -36]]] },
    { x: FERRIS.x, z: FERRIS.z, from: 10, to: big.deck, count: 6 },
    { x: flowers.x, z: flowers.z, from: 8, to: flowers.deck, count: 5 },
    { x: small.x, z: small.z, from: 6, to: small.deck, count: 4 },
    { x: a.chaises.x, z: a.chaises.z, from: 10, to: 15, count: 5 },
    { x: a.tasses.x, z: a.tasses.z, from: 9, to: 14, count: 4 },
    { x: a.pirate.x, z: a.pirate.z, from: 8, to: 13, count: 4 },
    { x: a.toboggan.x, z: a.toboggan.z, from: 8, to: 12, count: 3, routes: [[[-31, 13], [-36, 18], [-41, 22]]] },
    { x: a.autos.x, z: a.autos.z, from: 12, to: 17, count: 4 },
    { x: CAROUSEL.x, z: CAROUSEL.z, from: 11, to: 18, count: 5, routes: [[[14, 27], [18, 42], [24, 52]]] },
    { x: 0, z: 45, w: 52, d: 16, count: 7, routes: [[[-20, 25], [-30, 34], [-34, 47], [-60, 52], [-67, 54]]] },
    // Les grandes allées des défilés : on s'y promène dans les deux sens.
    { x: -12, z: 78, w: 16, d: 24, count: 4, routes: [[[-2, 48], [-7, 63], [-14, 79], [-16, 91]], [[3, 47], [-2, 62], [-9, 78], [-11, 90]]] },
    { x: -50, z: 6, w: 30, d: 14, count: 4, routes: [[[-31, 3], [-44, 3], [-57, 3], [-61, -2], [-63, -11]], [[-30, 10], [-44, 10], [-59, 9.5], [-67.5, 2], [-69.5, -9]]] },
    { x: 66, z: 54, w: 44, d: 16, count: 4, routes: [[[50, 44], [61, 57], [82, 54.6], [95, 53]], [[55, 42], [64, 52], [82, 49.6], [95, 48]]] },
    { x: 43, z: -5, w: 8, d: 30, count: 4, routes: [[[37, -20], [39, -2], [36, 14]]] },
    // Les nouveaux quartiers, moins peuplés : on y circule à l'aise.
    ...giants.map((w) => ({ x: w.x, z: w.z, from: Math.min(w.R * 0.42 + 3, 12), to: w.deck, count: 3 })),
    { x: TOWER.x, z: TOWER.z, from: TOWER.r + 1, to: TOWER.r + 7, count: 3 },
    { x: OCTOPUS.x, z: OCTOPUS.z, from: OCTOPUS.r + 1, to: OCTOPUS.r + 7, count: 3 },
    { x: COASTER.x, z: COASTER.z - COASTER.d / 2 - 4, w: COASTER.w - 20, d: 5, count: 3 },
    { x: SKATE.x + SKATE.w / 2 + 5, z: SKATE.z, w: 7, d: SKATE.d - 6, count: 3 },
  ];
}

export class Park {
  constructor(scene, world, walk, effects, games, events) {
    this.walk = walk;
    this.effects = effects;
    this.events = events;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.midway = buildMidway(this.group, games);
    this.attractions = buildAttractions(this.group, world, effects);
    this.rides2 = buildRides2(this.group, effects);
    // Les nouveautés : lieux, circuits, sensations et réglages de tous les manèges.
    this.plus = new Plus(this, world, effects);
    // Les lieux des propositions 101 à 150.
    this.fete = buildFete(this, world, effects);
    this.allRides = this.plus.all;
    this.spots = [
      ...this.midway.spots,
      ...[...this.attractions.rides, ...this.rides2.rides].map((ride) => ({ kind: 'ride', ride, x: ride.spot.x, z: ride.spot.z, r: 1.7, label: `Monter : ${ride.name}` })),
      ...this.plus.spots,
      ...this.fete.spots,
    ];
    walk.solids.push(...world.solids, ...this.midway.solids, ...this.attractions.solids, ...this.rides2.solids, ...this.plus.solids, ...this.fete.solids);
    this.excursions = buildExcursions(this.fete, this);
    this.spots.push(...this.fete.spots.filter((s) => s.area));
    this.themes = buildThemes(this.group, world, this.spots, walk.solids);
    this.skate = buildSkate(this.group, walk.solids, walk.grid);
    // Les cabines des forains prennent la place qui reste.
    const before = this.plus.ctx.solids.length;
    this.plus.ctx.spots.length = 0;
    this.plus.finish();
    this.spots.push(...this.plus.ctx.spots);
    walk.solids.push(...this.plus.ctx.solids.slice(before));
    // Les scènes de vie : ni sur un cercle de jeu, ni sur un obstacle, ni devant le départ.
    const clear = [[0, 7, 6], [ACTIVITIES.tiles.x, ACTIVITIES.tiles.z, 6.5], [ACTIVITIES.dominoes.x, ACTIVITIES.dominoes.z, 6], [ACTIVITIES.balloons.x, ACTIVITIES.balloons.z, 8.6],
      [ACTIVITIES.button.x, ACTIVITIES.button.z, 3], [ACTIVITIES.trampoline.x, ACTIVITIES.trampoline.z, 5.4], [ACTIVITIES.arena.x, ACTIVITIES.arena.z, 5], [ICE_CREAM.x, ICE_CREAM.z, 5], [LAGOON.x, LAGOON.z, LAGOON.r + 1],
      ...(world.cleared ?? []).map((p) => [p.x, p.z, 6])];
    // Les parcours de dominos de la place : on ne s'y installe pas.
    const courses = walk.challenges.map(({ dom }) => {
      const xs = dom.layout.d.map((q) => q.x), zs = dom.layout.d.map((q) => q.z);
      return [Math.min(...xs) - 1.2, Math.max(...xs) + 1.2, Math.min(...zs) - 1.2, Math.max(...zs) + 1.2];
    });
    const skating = (x, z, r) => Math.abs(x - SKATE.x) < SKATE.w / 2 + 1.5 + r && Math.abs(z - SKATE.z) < SKATE.d / 2 + 1.5 + r;
    const free = (x, z, r) => !nearCycle(x, z, r + 0.3)
      && !skating(x, z, r)
      && !clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + r)
      && !courses.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r)
      && !this.spots.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + r + 0.6)
      && !walk.solids.some((s) => !s.ghost && (s.hw ? Math.abs(x - s.x) < s.hw + r && Math.abs(z - s.z) < s.hd + r : Math.hypot(x - s.x, z - s.z) < s.r + r * 0.8));
    const zones = crowdZones();
    // On laisse le passage à ceux qui se promènent.
    const segments = (routes) => routes.flatMap((route) => route.slice(1).map((b, i) => [route[i], b]));
    const legs = segments(zones.flatMap((zone) => zone.routes ?? []));
    // Les allées pavées et les lignes droites qui les relient au départ restent dégagées.
    const lanes = segments([...TRAJETS, ...world.routes, ...world.routes.map((route) => [[0, 7], route[0]]).filter(([, [x, z]]) => Math.hypot(x, z) < 34)]);
    const off = (list, x, z, gap) => list.every(([[ax, az], [bx, bz]]) => {
      const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - ax - dx * k, z - az - dz * k) > gap;
    });
    const room = (x, z, r) => free(x, z, r) && off(legs, x, z, r + 0.6) && off(lanes, x, z, r + 2);
    this.room = room; // pour ce qui s'installe plus tard : terrasses, quilles, poubelles
    // Le décor d'abord : les scènes s'installent ensuite dans la place qui reste.
    // Le terrain de chaque thème lui est réservé : ni fleurs ni bancs au hasard par-dessus.
    const themed = (x, z, r) => [...Object.values(THEMES), FETE.ferme, FETE.golf].some((t) => (t.w ? Math.abs(x - t.x) < t.w / 2 + r && Math.abs(z - t.z) < t.d / 2 + r : Math.hypot(x - t.x, z - t.z) < t.r + r - 1));
    const roomDecor = (x, z, r) => free(x, z, r) && off(legs, x, z, r + 0.6) && off(segments(TRAJETS), x, z, r + 2) && !themed(x, z, r);
    this.decor = buildDecor(this.group, world, roomDecor, walk.solids);
    // Les comptoirs gourmands de la grande roue : on y compose sa commande.
    this.spots.push(...this.decor.snacks);
    this.folk = new Folk(this.group, zones, room, walk.solids, walk.grid);
    // Ce que ressentent les gens quand on les bouscule : « who.by » est le joueur fautif.
    this.crowd = { grid: walk.grid, shout: (who, text, time) => this.folk.shout(who, text, time), onBump: (event, who) => who.by.bumped(event) };
    this.folk.onBump = this.crowd.onBump;
    // Les bancs où l'on peut s'asseoir.
    this.benches = [...this.midway.benches, ...this.decor.benches, ...this.skate.benches].map((b) => ({
      kind: 'bench', bench: b, x: b.x + Math.sin(b.ry) * 0.5, z: b.z + Math.cos(b.ry) * 0.5, r: 1.6, label: 'S’asseoir sur le banc',
    }));
    walk.solids.push(...this.plus.ctx.late);
    this.routes = legs;
    this.cameras = null; // fournies par le jeu, pour ne dessiner que ce qu'on voit
    // Un anneau doré au sol montre où se placer.
    const gold = mat('#ffc531', { glow: [0.9, 2] });
    for (const s of this.spots) s.mark = put(this.group, ring(s.r * 0.78, 0.07, 40), gold, [s.x, s.y ?? 0.1, s.z]);
    this.guests = [new Guest(this, walk)];
  }

  // Le second joueur arrive dans le parc, ou le quitte.
  addGuest(walk) {
    const guest = new Guest(this, walk);
    this.guests.push(guest);
    return guest;
  }
  removeGuest(guest) {
    guest.leave();
    guest.drop();
    this.guests = this.guests.filter((g) => g !== guest);
    this.guests[0].who.other = null;
    // Plus personne à attendre.
    for (const ride of this.allRides) ride.waiting = false;
  }

  // Raccourcis vers le premier joueur.
  get riding() { return this.guests[0].riding; }
  get spot() { return this.guests[0].spot; }
  get view() { return this.guests[0].view; }
  get rider() { return this.guests[0].rider; }
  board(ride, time) { this.guests[0].board(ride, time); }
  leave() { this.guests[0].leave(); }

  // « ctls » : pour chaque joueur, s'il a la main, et ses commandes en manège.
  update(dt, time, ctls) {
    this.clock = time;
    const guests = this.guests, [first, second] = guests;
    for (const g of guests) g.sense();
    first.who.other = second ? second.who : null;
    this.midway.update(dt, time, first.who, this.crowd);
    this.decor.update(dt, time, first.who, this.crowd);
    this.themes.update(dt, time, first.who);
    this.skate.update(dt, time, first.who, this.crowd);
    for (const g of guests) g.react();
    if (this.cameras) this.folk.update(dt, time, first.who, this.cameras);
    for (const g of guests) g.pushed();
    // Quels manèges sont occupés, et par qui : « main » au premier siège, « duo » au second.
    const on = new Map();
    guests.forEach((g, i) => {
      if (!g.riding) return;
      let entry = on.get(g.base);
      if (!entry) on.set(g.base, (entry = { main: null, duo: null, boost: false }));
      const ctl = ctls[i] ?? IDLE;
      entry[g.riding === g.base ? 'main' : 'duo'] = ctl;
      entry.boost ||= ctl.boost;
      entry.climb = entry.climb || ctl.v || 0;
    });
    this.plus.occupy(on);
    // Le turbo se voit : des étincelles derrière le siège, et un souffle au moment où il démarre.
    for (const [ride, entry] of on) {
      const fast = Boolean(entry.boost && ride.boost && !ride.waiting);
      if (fast && !ride.fast) sound.hiss(0.5, { freq: 500, to: 1900, q: 0.8, gain: 0.14 });
      ride.fast = fast;
      if (!fast || ride.drives || (this.spark = (this.spark ?? 0) - dt) > 0) continue;
      this.spark = 0.16;
      for (const g of guests) if (g.base === ride && g.riding) this.effects.confetti.burst(g.rider.group.getWorldPosition(SPARK), 7, 2.2, 0.35, Math.random() < 0.5 ? '#ffd23f' : '#ff8a3c');
    }
    this.attractions.update(dt, time, on);
    this.rides2.update(dt, time, on);
    this.plus.update(dt, time, on);
    this.fete.update(dt, time);
    guests.forEach((g, i) => g.seek(Boolean(ctls[i]?.active)));
    for (const s of this.spots) {
      // Près d'un manège, un seul cercle jaune : celui où l'on monte. La cabine, le musicien ou le
      // médaillon voisins s'utilisent toujours, sans anneau au sol.
      s.hush ??= s.kind !== 'ride' && /^(Forain|Interroger|Applaudir|Ramasser)/.test(s.label) && this.spots.some((o) => o.kind === 'ride' && Math.hypot(o.x - s.x, o.z - s.z) < 16);
      if (s.hush) s.mark.visible = false;
      s.mark.scale.setScalar(guests.some((g) => g.spot === s) ? 1.15 + Math.sin(time * 8) * 0.08 : 1 + Math.sin(time * 2 + s.x) * 0.04);
    }
    for (const g of guests) g.after(dt, time);
  }

  // Avant de dessiner l'image vue par « viewer » : lui seul, à bord, ne voit pas son propre corps.
  // Le noir qu'il fait là où se trouve ce visiteur, et l'éclair qui passe.
  gloom(guest) { return Math.max(this.plus.gloom(guest), this.fete?.gloom(guest) ?? 0); }
  get lightning() { return this.plus.lightning; }

  prepareView(viewer) {
    this.plus.prepareView(viewer);
    this.fete.prepareView(viewer);
    for (const g of this.guests) g.rider.group.visible = Boolean(g.riding) && !(g === viewer && g.view === 'bord');
    for (const g of this.guests) if (g.riding?.front) g.riding.front.visible = g === viewer && g.view === 'bord';
  }
}

// 213. Chaque friandise a son geste : « lift » va du repos à la bouche, puis revient.
function eating(h, kind, lift, beat, age) {
  const chew = beat > 0.55 ? Math.sin(age * 22) * 0.045 : 0;
  const near = Math.max(0, lift - 0.6);
  if (kind === 'glace') {
    // On lèche : la boule reste près des lèvres, la tête monte et descend.
    const up = Math.min(1, lift * 1.5);
    h.hand(1, 0.26 - 0.2 * up, 1.04 + 0.28 * up, 0.25);
    h.neck.rotation.x += up * (0.1 + Math.sin(age * 9) * 0.13);
    h.neck.rotation.z += up * 0.09;
  } else if (kind === 'popcorn') {
    // Le cornet dans une main, l'autre y pioche.
    h.hand(1, 0.17, 1.02, 0.27);
    h.hand(0, 0.1 - 0.15 * lift, 1.1 + 0.45 * lift, 0.3 - 0.08 * lift);
    h.neck.rotation.x += 0.1 - 0.2 * near + chew;
  } else if (kind === 'barbe') {
    // On tire un flocon de barbe à papa, du bout des doigts.
    h.hand(1, 0.27, 1.2, 0.24);
    h.hand(0, 0.2 - 0.24 * lift, 1.34 + 0.21 * lift, 0.26 - 0.04 * lift);
    h.neck.rotation.z -= 0.16 * (1 - lift);
    h.neck.rotation.x += chew;
  } else if (kind === 'limonade') {
    // À la paille, puis un soupir d'aise.
    const sip = Math.min(1, lift * 1.6);
    h.hand(1, 0.2 - 0.13 * sip, 1.04 + 0.26 * sip, 0.25);
    h.hand(0, -0.2 + 0.13 * sip, 1.0 + 0.24 * sip, 0.25);
    h.neck.rotation.x += beat > 0.82 ? -0.22 : sip * 0.24;
  } else if (kind === 'gaufre' || kind === 'crepes') {
    // À deux mains, une bonne bouchée.
    for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * (0.17 - 0.08 * lift), 1.04 + 0.33 * lift, 0.26);
    h.neck.rotation.x += 0.24 * near + chew;
  } else if (kind === 'pommes' || kind === 'fraises') {
    // On croque de côté.
    h.hand(1, 0.3 - 0.2 * lift, 1.06 + 0.33 * lift, 0.23);
    h.neck.rotation.z += 0.42 * near;
    h.neck.rotation.y += 0.3 * near;
    h.neck.rotation.x += chew;
  } else if (kind === 'bretzel') {
    // On détache un morceau avant de le porter à la bouche.
    h.hand(1, 0.14, 1.12, 0.3);
    h.hand(0, -0.02 - 0.1 * (beat < 0.2 ? 1 - beat * 5 : 0) - 0.02 * lift, 1.12 + 0.43 * lift, 0.3 - 0.08 * lift);
    h.neck.rotation.x += 0.1 - 0.1 * lift + chew;
  } else {
    h.hand(1, 0.26 - 0.2 * lift, 1.04 + 0.34 * lift, 0.24 + 0.02 * lift);
    h.neck.rotation.x += 0.4 * near + chew;
  }
}

// ---------- Un joueur dans le parc : son passager, son manège, sa friandise ----------
export class Guest {
  constructor(park, walk) {
    this.park = park;
    this.walk = walk;
    this.who = { x: 0, y: 0, z: 0, vx: 0, vz: 0, speed: 0, radius: 0.32, push: { x: 0, z: 0 }, by: this };
    this.lastAct = this.lastFall = null;
    this.rider = new Passenger();
    this.riding = null;
    this.spot = null;
    this.view = 'cote';
    this.cut = false;
    this.held = null;
  }

  // Le manège lui-même, qu'on occupe la première ou la seconde place.
  get base() { return this.riding?.base ?? this.riding; }
  get mates() { return this.park.guests.filter((g) => g !== this); }
  // Le manège attend-il l'autre joueur avant de partir ?
  get waiting() { return Boolean(this.base?.waiting); }



  // Qui l'on est, où l'on va : de quoi permettre aux gens de s'écarter ou d'encaisser le choc.
  sense() {
    const walk = this.walk, who = this.who;
    who.x = walk.pos.x;
    who.z = walk.pos.z;
    who.y = this.riding || walk.mate || walk.hero.act?.id === 'calin' ? 99 : walk.pos.y; // le passager ne bouscule personne
    who.vx = walk.vel.x;
    who.vz = walk.vel.z;
    who.speed = Math.hypot(walk.vel.x, walk.vel.z);
    who.radius = walk.hero.travel.radius;
    who.push.x = who.push.z = 0;
  }

  // Les passants répondent aux gestes et aux chutes.
  react() {
    const { walk, park } = this;
    const { act, fall } = walk.hero;
    if (act && act !== this.lastAct) park.folk.react(ANSWERS[act.id] ?? 'bravo', walk.pos.x, walk.pos.z);
    if (fall && fall !== this.lastFall) park.folk.react('chute', walk.pos.x, walk.pos.z);
    this.lastAct = act;
    this.lastFall = fall;
  }

  pushed() {
    const { walk, who } = this;
    if (!who.push.x && !who.push.z) return;
    walk.pos.x += who.push.x;
    walk.pos.z += who.push.z;
    walk.obstacles.resolve(walk.pos, who.radius, walk.pos.y);
  }

  // L'endroit où l'on peut agir, s'il y en a un sous nos pieds.
  seek(active) {
    const walk = this.walk;
    this.spot = null;
    if (!active || this.riding || walk.mate) return;
    // Au golf, à poney ou derrière un comptoir, le bouton A appartient à l'activité en cours.
    if (walk.stance?.drive) return;
    // Un rond en hauteur (excursions) ne se prend qu'à sa hauteur.
    const within = (s) => Math.hypot(walk.pos.x - s.x, walk.pos.z - s.z) < s.r && (s.y === undefined ? walk.pos.y < 1 : Math.abs(walk.pos.y - s.y) < 1.2);
    // On ne propose le banc qu'à l'arrêt ou au pas : lancé, le bouton sert à sauter par-dessus.
    // Une invitation à un visiteur ne passe jamais devant une autre action ni devant le banc.
    this.spot = this.park.spots.find((s) => !s.last && within(s)) ?? (this.who.speed < 3 ? this.park.benches.find(within) : null) ?? this.park.spots.find(within) ?? null;
  }

  after(dt, time) {
    if (this.riding) {
      this.rider.update(time);
      this.walk.hero.group.visible = false;
      if (this.riding.done) {
        this.finished += dt;
        if (this.finished > 1.4) {
          // Un défi en cours, ou son résultat à l'écran : le manège repart pour un tour au lieu de
          // vous faire descendre.
          // De même si l'on a demandé plusieurs descentes à la suite.
          this.turns = (this.turns ?? 0) + 1;
          if (this.park.defiBusy?.(this) || this.turns < (this.base.wanted ?? 1)) {
            this.riding.board?.(time);
            this.finished = 0;
            this.cut = true;
          } else (this.turns = 0), this.leave();
        }
      }
    }
    this.level(dt);
  }

  // Un choc avec quelqu'un freine, et se fait entendre.
  bumped(event) {
    this.walk.speed *= event === 'hard' ? 0.3 : event === 'mid' ? 0.6 : 0.85;
    if (event === 'hard') sound.boing();
    else if (event === 'mid') sound.tone(300, 0.2, { type: 'triangle', gain: 0.12, to: 560 });
    else sound.tone(430, 0.12, { type: 'sine', gain: 0.07, to: 340 });
  }

  // Un banc se comporte comme un manège immobile : on s'y assoit, on regarde, on salue.
  sit(bench) {
    if (!bench.ride) {
      const { x, z, ry } = bench, park = this.park;
      const make = () => {
        const seat = new THREE.Group();
        seat.rotation.y = ry;
        park.group.add(seat);
        return seat;
      };
      // « along » : la place sur la longueur du banc.
      const settle = (seat, along) => seat.position.set(x + Math.cos(ry) * along, 0, z - Math.sin(ry) * along);
      const seat = make();
      let other = null;
      bench.ride = {
        id: 'banc', name: 'Banc', pose: 'banc', seat, rest: true, noSpeed: true, distance: 4.4, swing: 0.75, eyeHeight: 1.45, places: 2, actName: 'Saluer',
        spot: { x: x + Math.sin(ry) * 1.15, z: z + Math.cos(ry) * 1.15 },
        board() { settle(seat, park.guests.length > 1 ? -0.44 : 0); return 0; },
        second() {
          other ??= make();
          return { seat: other, board() { park.group.add(other); settle(other, 0.44); }, leave() { other.removeFromParent(); } };
        },
        act(rider) { rider.wave(); park.folk.react('salut', x, z); sound.note(9, 0.12); },
      };
    }
    this.board(bench.ride, 0);
  }

  // Le bouton d'action : chaque manège a son geste.
  get actName() { return this.park.defiVerb?.(this) ?? (this.waiting ? 'Partir' : this.riding?.actName ?? 'Saluer'); }
  act() {
    if (this.park.defiAct?.(this)) return;
    if (this.riding && this.park.plus.experience.press(this)) return;
    if (this.waiting) this.base.waiting = false; // tant pis, on part sans attendre
    else if (this.riding?.act) {
      sound.throat = this.walk.hero?.pitch ?? 1; // les cris ont la voix du personnage
      sound.action(() => this.riding.act(this.rider, this));
    } else this.rider.wave();
  }

  // LB / RB : la taille du manège, l'allure de la monture, la couleur des lumières…
  get sizeName() {
    const size = this.riding?.size;
    const value = size && String(size.names[size.at]);
    return size ? `${size.title} : ${value.charAt(0).toUpperCase()}${value.slice(1)}` : null;
  }
  cycleSize(step) {
    const size = this.riding?.size;
    if (!size) return;
    size.at = (size.at + step + size.names.length) % size.names.length;
    size.set?.(size.at);
    applyStyle(this.park.group);
    sound.note(4 + size.at * 2, 0.12);
  }

  // Croix vers le haut : le manège monte d'un cran, jusqu'aux nuages.
  get heightName() {
    const name = this.riding ? this.base.lift?.name : null;
    return name ? name.charAt(0).toUpperCase() + name.slice(1) : null;
  }
  cycleHeight() {
    // Sur les manèges où la croix se tient enfoncée pour monter ou descendre, elle ne fait que cela.
    if (this.riding && this.base.climbs) return true;
    const lift = this.riding && this.base.lift;
    if (!lift) return false;
    lift.next();
    applyStyle(this.park.group);
    sound.note(6 + (lift.level ?? this.base.size.at) * 2, 0.14);
    this.park.events.height?.(this, lift.name);
    return true;
  }

  photo() {
    this.tell('Ouistiti !');
    this.park.events.photo?.();
  }

  // Monte dans le manège de l'endroit désigné.
  board(ride, time) {
    const walk = this.walk;
    this.leave();
    this.drop();
    this.park.yieldSeat?.(ride); // celui qui vous accompagne laisse la seconde place au joueur
    const mate = this.mates.find((g) => g.base === ride);
    // L'autre occupe la première place : on prend la seconde.
    let seat = ride;
    if (mate && mate.riding === ride) seat = Object.create(ride, { ...Object.getOwnPropertyDescriptors(ride.second()), base: { value: ride } });
    this.riding = seat;
    this.finished = 0;
    if (!mate) {
      ride.speedAt = 1;
      ride.rate = 1;
    }
    seat.board?.(time);
    seat.size?.set?.(seat.size.at);
    // Sur un manège agrandi ou réduit, on garde sa propre taille.
    this.rider.own ??= this.rider.group.scale.x;
    this.rider.group.scale.setScalar(this.rider.own / (ride.scale ?? 1));
    // Les manèges à départ patientent tant que l'autre joueur n'est pas monté.
    if (ride.starts) ride.waiting = !mate && this.mates.some((g) => !g.riding);
    this.rider.sitOn(seat.seat, walk.hero.rider.look, ride.pose);
    applyStyle(this.rider.group);
    this.view = ride.view0 ?? 'cote';
    this.binoculars = false;
    this.cut = true;
    walk.vel.set(0, 0, 0);
    walk.speed = 0;
    walk.dragged = 0;
    // La caméra se place du côté d'où l'on arrive.
    seat.seat.updateWorldMatrix(true, false);
    seat.seat.getWorldPosition(eye);
    walk.camYaw = Math.atan2(ride.spot.x - eye.x, ride.spot.z - eye.z) + (ride.swing ?? 0);
    walk.camPitch = this.view === 'bord' ? ride.pitch0 ?? 0.1 : ride.pitch0 ?? 0.28;
    walk.yawGoal = walk.pitchGoal = walk.watch = null;
    this.base0 = { yaw: walk.camYaw, pitch: walk.camPitch };
    if (ride.id === 'autos') {
      ride.onBump = (hits, points, duo) => {
        const driver = this.park.guests.find((g) => g.base === ride && (g.riding !== ride) === duo);
        if (driver) this.park.events.bump(hits, points, driver);
      };
    }
    sound.star();
  }

  leave() {
    const ride = this.riding;
    if (!ride) return;
    const base = this.base;
    this.riding = null;
    this.binoculars = false;
    ride.leave?.();
    if (ride.front) ride.front.visible = true;
    // Descendre ne doit pas rhabiller la place de celui qui reste.
    const stays = this.mates.find((g) => g.base === base);
    if (stays) stays.riding.rehide?.();
    else base.waiting = false;
    this.rider.group.removeFromParent();
    const walk = this.walk;
    walk.hero.group.visible = true;
    const exit = ride.exit ?? ride.spot;
    walk.pos.set(exit.x, 0, exit.z);
    // À deux, on ne descend pas l'un dans l'autre.
    if (this.mates.some((g) => !g.riding && Math.hypot(g.walk.pos.x - walk.pos.x, g.walk.pos.z - walk.pos.z) < 0.9)) walk.pos.x += 1;
    walk.vel.set(0, 0, 0);
    walk.speed = 0;
    walk.vy = 0;
    // On se retrouve tourné vers l'attraction qu'on vient de quitter.
    ride.seat.getWorldPosition(eye);
    walk.facing = Math.atan2(eye.x - exit.x, eye.z - exit.z);
    walk.camYaw = wrap(walk.facing + Math.PI);
    walk.camPitch = 0.36;
    this.cut = true;
  }

  get speedName() { return SPEEDS[this.base?.speedAt ?? 1][0]; }

  // « stop » : aux gâchettes, on s'arrête aux deux bouts au lieu de repartir de l'autre côté.
  cycleSpeed(step, stop = false) {
    if (!this.riding || this.riding.noSpeed) return;
    const ride = this.base, next = ride.speedAt + step;
    if (stop && (next < 0 || next >= SPEEDS.length)) return;
    ride.speedAt = (next + SPEEDS.length) % SPEEDS.length;
    ride.rate = SPEEDS[ride.speedAt][1];
    sound.note(ride.speedAt * 3, 0.12);
  }

  nextView() {
    this.view = this.view === 'bord' ? 'cote' : 'bord';
    if (this.view === 'bord') {
      const walk = this.walk;
      walk.camPitch = 0.1;
      // Dans les autos, la vue suit le volant ; ailleurs, elle part de l'avant du siège.
      this.base0 = { yaw: walk.camYaw, pitch: 0.1 };
    } else this.walk.camPitch = 0.28;
    this.cut = true;
  }

  cameraPose(out) {
    // On cadre sa photo : la vue passe devant le siège, dans le viseur.
    if (this.park.plus.experience.bord.pose(this, out, this.park.clock ?? 0)) return (out.cut = this.cut), (this.cut = false), out;
    const ride = this.riding, walk = this.walk, k = this.base.scale ?? 1;
    ride.seat.updateWorldMatrix(true, false);
    if (this.view === 'bord') {
      eye.set(0, (ride.eyeHeight ?? (ride.pose === 'slide' ? 1.45 : 1.38)) / Math.sqrt(k), (ride.eyeAhead ?? 0.16) / Math.sqrt(k)).applyMatrix4(ride.seat.matrixWorld);
      ride.seat.getWorldQuaternion(turned);
      ahead.set(0, 0, 1).applyQuaternion(turned);
      // Sur les manèges qui penchent beaucoup, la tête reste en partie droite.
      up.set(0, 1, 0).applyQuaternion(turned).lerp(UP, 1 - (ride.roll ?? 1)).normalize();
      if (reducedMotion) steady(up, ahead);
      ahead.applyAxisAngle(up, wrap(walk.camYaw - this.base0.yaw) + (ride.turn ?? 0));
      side.crossVectors(ahead, up).normalize();
      ahead.applyAxisAngle(side, -(walk.camPitch - this.base0.pitch) - 0.08);
      // Certains manèges imposent leur regard : le saut à l'élastique vous fait voir le sol venir.
      ride.gaze?.(ahead, up);
      out.pos.copy(eye);
      out.target.copy(eye).addScaledVector(ahead, 10);
      out.up.copy(up);
      // Les jumelles : 1 ordinaires, 2 puissantes, 3 à grand angle, 4 détectrices de canards.
      out.fov = this.binoculars ? [74, 17, 8, 32, 17][this.binoculars] ?? 17 : 74;
      out.stiff = 1000;
    } else {
      ride.seat.getWorldPosition(eye);
      eye.y += 1;
      // Dans les autos, la caméra reste derrière le volant tant qu'on ne la tourne pas.
      if ((ride.drives || ride.follow) && walk.dragged <= 0) walk.camYaw += wrap(ride.yaw + Math.PI - walk.camYaw) * 0.05;
      const pitch = Math.max(-0.35, walk.camPitch), d = ride.distance * k * ((walk.aspect ?? innerWidth / innerHeight) < 1 ? 1.3 : 1);
      // Autour d'un manège qui tourne, la caméra accompagne le passager par l'extérieur.
      const yaw = ride.centre ? Math.atan2(eye.x - ride.centre.x, eye.z - ride.centre.z) + wrap(walk.camYaw - this.base0.yaw) : walk.camYaw;
      out.pos.set(eye.x + Math.sin(yaw) * Math.cos(pitch) * d, Math.max(0.6, eye.y + Math.sin(pitch) * d), eye.z + Math.cos(yaw) * Math.cos(pitch) * d);
      out.target.copy(eye);
      out.up.copy(UP);
      out.fov = 58;
      out.stiff = ride.centre ? 14 : 7;
    }
    // Le turbo élargit la vue : tout paraît filer plus vite.
    if (this.base.fast && !this.binoculars && !reducedMotion) out.fov += 11;
    // Ce que le manège a monté ou descendu à cette image : la caméra le suit sans retard.
    out.climb = this.base.lift?.climb ?? 0;
    out.cut = this.cut;
    // Et ce qu'un véhicule a parcouru : la caméra l'accompagne, sans traîner derrière.
    ride.seat.getWorldPosition(eye);
    out.carry = ride.follow && !this.cut && this.anchor ? drift.copy(eye).sub(this.anchor) : null;
    (this.anchor ??= new THREE.Vector3()).copy(eye);
    this.cut = false;
    // Ce qu'on regarde : pour viser, ou pour chercher aux jumelles.
    this.aim ??= { pos: new THREE.Vector3(), target: new THREE.Vector3() };
    this.aim.pos.copy(out.pos);
    this.aim.target.copy(out.target);
    return out;
  }

  // Une friandise se mange sur-le-champ, en quelques bouchées ; un ballon s'envole aussitôt.
  // « o » compose la commande : garniture, boules, couleur, forme ; « keep » pour se promener avec,
  // « count » à deux pour en avoir une dans chaque main.
  take(kind, o = {}) {
    this.drop();
    const rider = this.walk.hero.rider;
    const carry = (arm) => {
      const g = new THREE.Group();
      g.position.set(0, -0.34, 0.02);
      rider.arms[arm].lower.add(g);
      // La friandise reste droite quel que soit le bras.
      const up = new THREE.Group();
      g.add(up);
      const food = new THREE.Group();
      up.add(food);
      const color = serving(kind, o, up, food);
      applyStyle(g);
      return { g, up, food, color, units: food.userData.units };
    };
    const main = carry(1);
    this.held = { ...main, kind, age: 0, bites: 0, keep: Boolean(o.keep), extra: o.count === 2 ? carry(0) : null, biteAt: null };
    this.tell(kind === 'ballons' ? 'Qu’il est beau !' : kind === 'boule' ? 'Il neige !' : 'Miam !');
    sound.note(7, 0.14);
    sound.note(11, 0.12);
  }

  // Une bouchée de ce que l'on promène.
  bite() {
    const held = this.held;
    if (!held?.keep || held.kind === 'ballons' || held.biteAt !== null) return;
    // Une boule à neige ne se croque pas : on la secoue.
    if (held.food.userData.shake) {
      held.food.userData.shake();
      held.jolt = 0.9;
      for (let i = 0; i < 4; i++) sound.note(14 + i * 2, 0.07);
      return;
    }
    held.biteAt = held.age;
    held.chewed = false;
  }

  // Lâcher le ballon, ou ranger ce que l'on tenait.
  release() {
    const held = this.held;
    if (!held) return;
    if (held.kind !== 'ballons') return this.drop();
    held.keep = false;
    held.age = 1.5;
  }

  // Une bulle au-dessus du promeneur.
  tell(text) {
    this.park.folk.shout({ at: this.walk.pos, h: 1.25 }, text, 1.4);
  }

  // Les bouchées, ou le ballon qui s'échappe : à appeler après l'animation du personnage.
  level(dt = 0) {
    const held = this.held;
    if (!held) return;
    const walk = this.walk, h = walk.hero.rider;
    held.age += dt;
    const busy = walk.hero.act || walk.hero.fall;
    if (held.kind === 'ballons' && !held.keep) {
      if (held.age > 1.4 && !held.free) {
        // On le lâche : il monte droit vers le ciel.
        held.free = true;
        held.g.getWorldScale(eye);
        held.g.getWorldPosition(held.g.position);
        held.g.quaternion.identity();
        held.g.scale.copy(eye);
        this.park.group.add(held.g);
      }
      if (held.free) {
        held.g.position.y += dt * (1.2 + held.age * 0.7);
        held.g.position.x += Math.sin(held.age * 1.7) * dt * 0.4;
        if (held.age > 9) this.drop();
        return;
      }
      if (!busy) h.hand(1, 0.27, 1.04, 0.24);
    } else if (held.kind === 'ballons') {
      if (!busy) h.hand(1, 0.27, 1.04, 0.24);
    } else if (held.keep) {
      // On se promène avec : une dans chaque main s'il y en a deux, et l'on croque quand on veut.
      if (!busy) {
        h.hand(1, 0.27, 1.08, 0.26);
        if (held.extra) h.hand(0, -0.27, 1.08, 0.26);
      }
      if (held.biteAt !== null) {
        const beat = (held.age - held.biteAt) / 0.8;
        if (!busy && beat < 1) {
          const lift = Math.sin(Math.min(1, beat / 0.8) * Math.PI);
          h.hand(1, 0.27 - 0.21 * lift, 1.08 + 0.3 * lift, 0.26);
          h.neck.rotation.x += 0.3 * Math.max(0, lift - 0.6);
        }
        if (beat >= 0.45 && !held.chewed) {
          held.chewed = true;
          if (this.chew(held, h)) return;
        }
        if (beat >= 1) held.biteAt = null;
      }
      if (held.extra) {
        held.extra.g.getWorldQuaternion(turned);
        held.extra.up.quaternion.copy(turned.invert());
      }
    } else {
      // Quatre bouchées : la main monte à la bouche, la friandise diminue.
      const PERIOD = 0.8, beat = (held.age % PERIOD) / PERIOD;
      const lift = Math.sin(Math.min(1, beat / 0.8) * Math.PI);
      if (!busy) eating(h, held.kind, lift, beat, held.age);
      if (Math.floor((held.age + PERIOD * 0.6) / PERIOD) > held.bites) {
        const done = this.nibble(held);
        this.crunch(held, h);
        if (done) {
          this.tell('Délicieux !');
          sound.note(12, 0.14);
          this.drop();
          return;
        }
      }
    }
    held.food.userData.live?.(dt);
    if (held.jolt > 0) {
      held.jolt -= dt;
      if (!busy) h.hand(1, 0.2 + Math.sin(held.age * 30) * 0.05, 1.2 + Math.cos(held.age * 37) * 0.04, 0.32);
    }
    held.g.getWorldQuaternion(turned);
    held.up.quaternion.copy(turned.invert());
  }

  crunch(held, h) {
    sound.nibble();
    h.neck.getWorldPosition(eye);
    this.park.effects.confetti.burst(eye, 7, 1.2, 0.2, held.color);
  }

  // Une bouchée à la demande ; finie, la seconde passe dans la main droite. Vrai quand tout est mangé.
  chew(held, h) {
    const done = this.nibble(held);
    this.crunch(held, h);
    if (!done) return false;
    this.tell('Délicieux !');
    sound.note(12, 0.14);
    if (!held.extra) {
      this.drop();
      return true;
    }
    held.g.removeFromParent();
    this.walk.hero.rider.arms[1].lower.add(held.extra.g);
    Object.assign(held, held.extra, { extra: null, bites: 0, biteAt: null });
    return false;
  }

  // Quatre bouchées par friandise ; plusieurs pièces se mangent l'une après l'autre (deux bouchées
  // chacune quand il y en a beaucoup). Vrai quand il ne reste plus rien.
  nibble(held) {
    held.bites++;
    const units = held.units;
    if (!units) {
      const total = held.food.userData.bites ?? 4;
      held.food.scale.setScalar(Math.max(0, 1 - held.bites / total));
      return held.bites >= total;
    }
    const per = held.food.userData.per ?? (units.length > 2 ? 2 : 4);
    const unit = units[units.length - 1 - Math.floor((held.bites - 1) / per)];
    unit?.scale.setScalar(unit.userData.k * Math.max(0, 1 - (((held.bites - 1) % per) + 1) / per));
    return held.bites >= units.length * per;
  }

  drop() {
    this.held?.g.removeFromParent();
    this.held?.extra?.g.removeFromParent();
    this.held = null;
  }
}

// Ce que l'on tient : construit dans « food » (et « up » pour le bâton, le cornet ou la ficelle).
function serving(kind, o, up, food) {
  if (o.treat) return makeTreat(kind, o, up, food);
  const topping = o.color ? paint(o.color, { rough: 0.35 }) : null;
  if (kind === 'ballons') {
    const color = o.color ?? ['#e2475f', '#3f7fd8', '#ffb52e', '#8b4fc4'][Math.floor(Math.random() * 4)];
    const skin = paint(color, { rough: 0.12 });
    put(up, cyl(0.004, 0.004, 1.3, 4), paint('#fff7ef'), [0, 0.65, 0]);
    food.position.y = 1.52;
    if (o.shape === 'coeur') {
      for (const side of [-1, 1]) put(food, ball(0.17, 16, 12), skin, [side * 0.11, 0.08, 0], null, [1, 1, 0.8]);
      put(food, cone(0.235, 0.34, 18), skin, [0, -0.13, 0], [Math.PI, 0, 0], [1.05, 1, 0.55]);
    } else if (o.shape === 'etoile') {
      put(food, ball(0.17, 16, 12), skin, [0, 0, 0], null, [1, 1, 0.55]);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        put(food, cone(0.1, 0.26, 10), skin, [Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0], [0, 0, -a], [1, 1, 0.55]);
      }
    } else if (o.shape === 'chat') {
      put(food, ball(0.24, 16, 12), skin, [0, 0, 0], null, [1.1, 1, 0.9]);
      for (const side of [-1, 1]) {
        put(food, cone(0.09, 0.17, 4), skin, [side * 0.16, 0.24, 0], [0, 0, -side * 0.3]);
        put(food, ball(0.035, 8, 6), paint('#1d2150'), [side * 0.09, 0.03, 0.2]);
      }
      put(food, ball(0.025, 8, 6), paint('#ff9ac0'), [0, -0.05, 0.22]);
    } else put(food, ball(0.24, 14, 12), skin, [0, 0, 0], null, [1, 1.2, 1]);
    return color;
  }
  if (FOODS[kind]) {
    makeFood(kind, up, food);
    if (!topping) return FOODS[kind];
    if (kind === 'gaufre') {
      put(food, box(0.15, 0.1, 0.02, 0.008), topping, [0, 0.04, 0.042]);
      if (o.color === '#ffffff') for (const x of [-0.05, 0, 0.05]) put(food, ball(0.04, 8, 6), topping, [x, 0.14, 0]);
      if (o.color === '#d81f3c') for (const x of [-0.05, 0.05]) put(food, ball(0.035, 8, 6), topping, [x, 0.1, 0.06]);
    } else if (kind === 'churros') {
      for (let i = -1; i <= 1; i++) put(food, cyl(0.027, 0.027, 0.09, 6), topping, [i * -0.012, 0.16, 0], [0, 0, i * 0.22]);
    } else if (kind === 'limonade') {
      put(food, cyl(0.074, 0.062, 0.14, 12), topping, [0, 0.01, 0]);
    }
    return o.color;
  }
  if (kind === 'barbe') {
    put(up, cyl(0.01, 0.01, 0.3, 6), paint('#fff7ef'), [0, 0.12, 0]);
    food.position.y = 0.34;
    put(food, ball(0.14, 10, 8), paint('#ffb0d8', { rough: 1 }), [0, 0, 0], null, [1, 1.2, 1]);
    return '#ffb0d8';
  }
  if (kind === 'pommes') {
    put(up, cyl(0.01, 0.01, 0.2, 6), paint('#c98a50'), [0, 0.08, 0]);
    food.position.y = 0.22;
    put(food, ball(0.085, 12, 10), paint('#d81f3c', { rough: 0.05, metal: 0.25 }), [0, 0, 0]);
    return '#d81f3c';
  }
  // La crêpe, pliée en cornet, et ce qu'on a demandé dessus.
  food.position.y = 0.12;
  put(food, cyl(0.12, 0.02, 0.22, 3), paint('#e8b45a', { rough: 0.85 }), [0, 0, 0]);
  if (topping) {
    put(food, cyl(0.105, 0.105, 0.03, 3), topping, [0, 0.115, 0]);
    for (const [x, y, z] of [[0, 0.09, 0.11], [-0.075, 0.1, -0.035], [0.075, 0.08, -0.035]]) put(food, ball(0.028, 8, 6), topping, [x, y, z], null, [1, 1.5, 0.7]);
  }
  return o.color ?? '#e8b45a';
}
