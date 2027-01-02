// Point d'entrée des nouveautés 51 à 100 dans le parc : on construit les lieux et les manèges, on leur
// donne ce dont ils ont besoin, et on les fait vivre à chaque image.
import { THREE, applyStyle } from '../core.js';
import { scope } from '../profil.js';
import { nearCycle } from '../layout.js';
import { lamps, bakeByArea, group } from '../park/kit.js';
import { buildPlaces } from './lieux.js';
import { buildRailRides } from './rail.js';
import { manegeSurprise, doubleTourbillon } from './surprise.js';
import { grandPlongeon } from './plongeon.js';
import { cinema4d } from './cinema4d.js';
import { buildSensations } from './sensations.js';
import { buildWorkshop } from './atelier.js';
import { enrich } from './enrichis.js';
import { Experience } from './experience.js';

const tmp = new THREE.Vector3();

export class Plus {
  constructor(park, world, effects) {
    this.park = park;
    this.world = world;
    // Le jeu branche ici ses propres réactions.
    this.hooks = { say() {}, board() {}, photo() {}, souvenir() {}, mood() {} };
    const recall = (key) => { try { return localStorage.getItem(`parc-${scope}${key}`); } catch { return null; } };
    const store = (key, value) => { try { localStorage.setItem(`parc-${scope}${key}`, value); } catch { /* stockage fermé */ } };
    const root = group(park.group);
    const still = group(root);
    const moving = group(root);
    this.root = root;

    const taken = [...world.solids, ...park.midway.solids, ...park.attractions.solids, ...park.rides2.solids];
    const paths = [...world.routes, ...world.routes.map((route) => [[0, 7], route[0]]).filter(([, [x, z]]) => Math.hypot(x, z) < 34)];
    const segments = paths.flatMap((route) => route.slice(1).map((b, i) => [route[i], b]));
    const ctx = {
      root, still, moving, world, effects, recall, store,
      rides: [], solids: [], spots: [], updaters: [], views: [], bulbs: [], rare: null,
      dark: [], storm: { k: 0 }, // les lieux où il fait noir, et l'orage qui les éclaire
      zones: [], // les lieux à pied qui ont leurs défis et leurs réglages
      // Les obstacles ajoutés après coup : le décor déjà tiré au sort ne doit pas bouger pour eux.
      late: [],
      guests: () => park.guests,
      walkers: () => park.guests.filter((g) => !g.riding).map((guest) => ({ walk: guest.walk, guest })),
      // La place est-elle libre ? Ni piste, ni allée, ni place centrale, ni obstacle.
      free: (x, z, r) => !nearCycle(x, z, r + 0.3)
        && Math.hypot(x, z) > 31
        && segments.every(([[ax, az], [bx, bz]]) => {
          const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          return Math.hypot(x - ax - dx * k, z - az - dz * k) > r + 1.6;
        })
        && ![...taken, ...ctx.solids].some((s) => !s.ghost && (s.hw ? Math.abs(x - s.x) < s.hw + r && Math.abs(z - s.z) < s.hd + r : Math.hypot(x - s.x, z - s.z) < s.r + r)),
      mood: (mood) => this.hooks.mood(mood),
      events: {
        say: (target, text, spoken) => this.hooks.say(this.seen(target), text, spoken),
        fright: (guest) => this.hooks.fright?.(guest),
        tell: (ride, text) => this.hooks.say(this.seen(ride), text),
        board: (who, ride) => this.hooks.board(who, ride),
        photo: (guest, view) => this.hooks.photo(guest, view),
        keep: (data) => this.hooks.keep?.(data),
        rect: (guest) => this.hooks.rect?.(guest),
        toast: (text) => this.hooks.toast?.(text),
        souvenir: (guest, data) => this.hooks.souvenir(guest, data),
      },
    };
    this.ctx = ctx;

    // Les lieux d'abord : les piliers des circuits les éviteront.
    buildPlaces(ctx);
    buildRailRides(ctx);
    buildSensations(ctx);
    manegeSurprise(ctx);
    doubleTourbillon(ctx);
    grandPlongeon(ctx);
    cinema4d(ctx);
    this.workshop = buildWorkshop(ctx);

    this.rides = ctx.rides;
    this.all = [...park.attractions.rides, ...park.rides2.rides, ...ctx.rides];
    enrich(ctx, this.all);
    this.experience = new Experience(ctx, this.all);
    this.experience.bord.solids = () => [...taken, ...ctx.solids];
  }

  // Après les thèmes : les cabines des forains et les invitations prennent la place qui reste.
  finish() {
    const { ctx, experience } = this;
    // Les ronds de jeu déjà connus ne doivent pas être couverts.
    experience.buildBooths(this.park.spots);
    experience.buildInvites(this.park);
    lamps(ctx.still, ctx.bulbs);
    bakeByArea(ctx.still);
  }

  get spots() {
    return [
      ...this.ctx.spots,
      ...this.rides.map((ride) => ({ kind: 'ride', ride, x: ride.spot.x, z: ride.spot.z, r: 1.7, label: `Monter : ${ride.name}` })),
    ];
  }
  get solids() { return this.ctx.solids; }
  get rare() { return this.ctx.rare; }

  // D'où vient une annonce : d'un joueur, d'un point précis ou d'un manège.
  seen(target) {
    if (!target) return null;
    if (target.walk) return { guest: target.guest ?? (target.riding !== undefined ? target : null), at: target.walk.pos, h: 2.3 };
    if (target.at) return { at: target.at, h: target.h ?? 2 };
    const rider = this.park.guests.find((g) => g.base === (target.base ?? target));
    if (rider) return { guest: rider, at: rider.rider.group.getWorldPosition(tmp).clone(), h: 2 };
    if (target.spot) return { at: new THREE.Vector3(target.spot.x, 0, target.spot.z), h: 3 };
    return null;
  }

  occupy(on) { this.experience.occupy(on); }

  update(dt, time, on) {
    for (const ride of this.rides) ride.lift?.update?.(dt, on.has(ride));
    this.ctx.storm.k = Math.max(0, this.ctx.storm.k - dt * 3.2);
    for (const run of this.ctx.updaters) run(dt, time, on);
    this.experience.update(dt, time);
  }

  gloom(guest) { return this.ctx.dark.reduce((k, dark) => Math.max(k, dark(guest)), 0); }
  get lightning() { return this.ctx.storm.k; }

  // Avant de dessiner l'image d'un joueur : certains toits s'effacent pour ceux qui regardent dedans.
  prepareView(viewer) {
    for (const view of this.ctx.views) view(viewer);
  }

  restyle() { applyStyle(this.root); }
}
