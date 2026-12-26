// 260 et 262. Des visiteurs qui ont leurs envies et leur emploi du temps, et des employés aux routines visibles.
import { THREE, instanced, mat } from './core.js';
import { group, put, paint, cyl, box, ball } from './park/kit.js';
import { Visitor } from './park/crowd.js';
import { parler } from './voix.js';
import { sound } from './audio.js';

const one = (list) => list[Math.floor(Math.random() * list.length)];

// Le plan de circulation : les allées du parc, et une ronde autour de la place.
function graph(routes) {
  const nodes = [];
  const link = (a, b) => {
    if (a !== b && !a.next.includes(b)) { a.next.push(b); b.next.push(a); }
  };
  const node = (x, z) => {
    const n = { x, z, next: [], id: nodes.length };
    nodes.push(n);
    return n;
  };
  const starts = routes.map((route) => {
    let first, last;
    for (const [x, z] of route) {
      const n = node(x, z);
      if (last) link(last, n);
      first ??= n;
      last = n;
    }
    return first;
  });
  const ring = Array.from({ length: 10 }, (_, i) => node(Math.sin((i * Math.PI) / 5) * 19, Math.cos((i * Math.PI) / 5) * 19));
  ring.forEach((n, i) => link(n, ring[(i + 1) % ring.length]));
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  for (const a of nodes) for (const b of nodes) if (a.id < b.id && gap(a, b) < 9) link(a, b);
  for (const s of starts) if (Math.hypot(s.x, s.z) < 40) link(s, ring.reduce((best, n) => (gap(n, s) < gap(best, s) ? n : best)));
  // Les morceaux restés à part sont reliés au plus proche.
  for (;;) {
    const seen = new Set([nodes[0]]), stack = [nodes[0]];
    while (stack.length) for (const n of stack.pop().next) if (!seen.has(n)) (seen.add(n), stack.push(n));
    if (seen.size === nodes.length) return nodes;
    let best = null;
    for (const a of seen) for (const b of nodes) if (!seen.has(b) && (!best || gap(a, b) < best.d)) best = { a, b, d: gap(a, b) };
    link(best.a, best.b);
  }
}

const nearest = (nodes, x, z) => nodes.reduce((best, n) => (Math.hypot(n.x - x, n.z - z) < Math.hypot(best.x - x, best.z - z) ? n : best));

// Le plus court chemin d'un point à un autre en suivant les allées.
export function route(nodes, from, to) {
  const start = nearest(nodes, from.x, from.z), goal = nearest(nodes, to.x, to.z);
  const cost = new Map([[start, 0]]), back = new Map(), open = new Set([start]);
  while (open.size) {
    let at = null;
    for (const n of open) if (!at || cost.get(n) < cost.get(at)) at = n;
    open.delete(at);
    if (at === goal) break;
    for (const n of at.next) {
      const c = cost.get(at) + Math.hypot(n.x - at.x, n.z - at.z);
      if (c < (cost.get(n) ?? Infinity)) {
        cost.set(n, c);
        back.set(n, at);
        open.add(n);
      }
    }
  }
  const path = [[to.x, to.z]];
  for (let n = goal; n; n = back.get(n)) path.unshift([n.x, n.z]);
  path.unshift([from.x, from.z]);
  return path;
}

// Les envies : ce qui les fait monter, ce que chacun en dit en partant puis en arrivant.
const RATES = { manege: 1 / 45, jeu: 1 / 70, faim: 1 / 80, repos: 1 / 95 };
const TASTES = [
  { manege: 1.4, jeu: 1.4, faim: 1, repos: 0.5 }, // les enfants
  { manege: 1, jeu: 0.9, faim: 1.1, repos: 0.9 }, // les grands
  { manege: 0.6, jeu: 0.7, faim: 1, repos: 1.7 }, // ceux qui aiment s'asseoir
];
const ARRIVE = { manege: ['Waouh !', 'Qu’elle est haute !', 'Encore un tour !'], jeu: ['À moi de jouer !', 'Cette fois, je gagne.'], faim: ['Miam !', 'Ça sent bon !'], repos: ['Enfin assis.', 'On est bien ici.'], spectacle: ['Oooh !', 'Que c’est beau !'] };
const SNACKS = { barbe: 'Une barbe à papa !', pommes: 'Une pomme d’amour !', crepes: 'Une crêpe !' };
const CALLS = ['Approchez, approchez !', 'Tentez votre chance !', 'Une partie pour le plaisir ?', 'Ici, on gagne des peluches !', 'Venez viser !'];

export class Habitants {
  constructor(scene, park, routes) {
    this.park = park;
    this.nodes = graph(routes);
    this.group = group(scene);
    this.places = this.gather(park);
    this.residents = [];
    for (let i = 0; i < 12; i++) this.residents.push(this.resident(i));
    this.staff = [];
    this.litter = this.scatter();
    this.sweeper(0);
    this.sweeper(1);
    this.agent(0);
    this.agent(1);
    this.seller();
    this.stalls = park.spots.filter((s) => s.kind === 'stand');
    this.callIn = 4;
  }

  gather(park) {
    const places = { manege: [], jeu: [], faim: [], repos: [] };
    for (const s of park.spots) {
      if (s.y !== undefined && s.y > 1) continue;
      if (s.kind === 'ride' && s.ride?.name && Math.abs(s.z) < 400 && Math.abs(s.x) < 400) places.manege.push({ x: s.x, z: s.z, want: `${s.ride.name} !` });
      else if (s.kind === 'stand') places.jeu.push({ x: s.x, z: s.z, want: one(['Un petit jeu ?', 'Je veux une peluche !']) });
      else if (s.kind === 'snack' && s.snack !== 'ballons') places.faim.push({ x: s.x, z: s.z, want: SNACKS[s.snack] ?? 'J’ai faim !' });
      else if (s.label?.startsWith('Goûter')) places.faim.push({ x: s.x, z: s.z, want: 'J’ai un petit creux.' });
    }
    for (const b of park.benches) places.repos.push({ x: b.bench.x, z: b.bench.z, ry: b.bench.ry, want: one(['Ouf, une pause.', 'Mes pieds !']) });
    return places;
  }

  person(x, z, o) {
    const v = new Visitor(this.group, o);
    v.at = new THREE.Vector2(x, z);
    v.mood = 'watch';
    v.group.position.set(x, 0, z);
    return v;
  }

  resident(i) {
    const taste = i % 4 === 0 ? 0 : i % 5 === 1 ? 2 : 1;
    const start = this.nodes[(i * 37 + 5) % this.nodes.length];
    const v = this.person(start.x, start.z, { scale: taste === 0 ? 0.82 : null });
    const needs = {};
    for (const k of Object.keys(RATES)) needs[k] = Math.random();
    return { v, taste, needs, want: null, wait: Math.random() * 6, stuck: 0, last: start };
  }

  // Ce que chacun a le plus envie de faire, à cette heure.
  choose(r, dusk) {
    if (dusk > 0.55 && Math.random() < 0.35) {
      const a = Math.random() * Math.PI * 2;
      return { kind: 'spectacle', place: { x: Math.sin(a) * 12, z: Math.cos(a) * 12, want: 'Le spectacle commence !' } };
    }
    let kind = null, best = -1;
    for (const k of Object.keys(RATES)) {
      const score = r.needs[k] * TASTES[r.taste][k];
      if (score > best && this.places[k].length) (best = score), (kind = k);
    }
    // Parmi les quatre plus proches, pour ne pas traverser tout le parc.
    const at = r.v.at;
    const close = this.places[kind].map((p) => ({ p, d: Math.hypot(p.x - at.x, p.z - at.y) })).sort((a, b) => a.d - b.d).slice(0, 4);
    return { kind, place: one(close).p };
  }

  send(r, dusk) {
    const { v } = r;
    const want = this.choose(r, dusk);
    r.want = want;
    const { place, kind } = want;
    // On s'arrête à côté du rond, qui reste libre pour les joueurs.
    const a = Math.random() * Math.PI * 2, off = kind === 'repos' ? 0 : 1.9 + Math.random();
    r.goal = { x: place.x + Math.sin(a) * off, z: place.z + Math.cos(a) * off };
    v.trip(route(this.nodes, { x: v.at.x, z: v.at.y }, r.goal), 1.1 + Math.random() * 0.7 + (r.taste === 0 ? 0.3 : 0), () => this.arrive(r));
    r.stuck = 0;
    r.last = { x: v.at.x, z: v.at.y };
    this.tell(v, place.want, 2.6);
  }

  arrive(r) {
    const { v } = r, { kind, place } = r.want;
    r.needs[kind] = 0;
    if (kind === 'repos') {
      const side = Math.random() < 0.5 ? -0.45 : 0.45;
      v.at.set(place.x + Math.cos(place.ry) * side, place.z - Math.sin(place.ry) * side);
      v.group.rotation.y = place.ry;
      v.mood = 'sit';
      r.wait = 9 + Math.random() * 8;
    } else {
      v.group.rotation.y = Math.atan2(place.x - v.at.x, place.z - v.at.y);
      v.mood = kind === 'faim' || Math.random() < 0.5 ? 'watch' : 'cheer';
      r.wait = 5 + Math.random() * 6;
    }
    this.tell(v, one(ARRIVE[kind]), 2.2);
  }

  // Une bulle au-dessus d'une personne, si elle est assez près pour être lue.
  tell(v, text, time) {
    if (!v.group.visible) return;
    v.head.copy(v.group.position);
    this.park.folk.shout({ at: v.head, h: v.group.scale.x }, text, time);
  }

  // ---------- 262. Les employés ----------
  scatter() {
    const count = 44, pair = mat('#ffffff', { rough: 0.8, side: THREE.DoubleSide });
    const m = instanced(new THREE.PlaneGeometry(0.22, 0.16).rotateX(-Math.PI / 2), pair, count);
    m.frustumCulled = false;
    this.group.add(m);
    const bits = Array.from({ length: count }, (_, i) => {
      const ring = i % 2 ? 15 : 23, a = (i / count) * Math.PI * 2 + (i % 3) * 0.04;
      return { x: Math.sin(a) * ring + (Math.random() - 0.5) * 2, z: Math.cos(a) * ring + (Math.random() - 0.5) * 2, turn: Math.random() * 6, gone: 0 };
    });
    const color = new THREE.Color();
    bits.forEach((_, i) => m.setColorAt(i, color.set(one(['#fff8ee', '#ffc531', '#ff8ab8', '#8fe0ff']))));
    this.bitMesh = m;
    bits.forEach((b, i) => this.lay(b, i));
    return bits;
  }

  lay(bit, i) {
    const s = bit.gone > 0 ? 0 : 1;
    this.bitMesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(bit.x, 0.08, bit.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), bit.turn), new THREE.Vector3(s, s, s)));
    this.bitMesh.instanceMatrix.needsUpdate = true;
  }

  sweeper(i) {
    const ring = i ? 15 : 23;
    const points = Array.from({ length: 16 }, (_, k) => {
      const a = ((i ? 15 - k : k) / 16) * Math.PI * 2;
      return [Math.sin(a) * ring, Math.cos(a) * ring];
    });
    const v = this.person(...points[0], { scale: 1.12, wear: { top: '#2f9e62', pants: '#2b3a55', cap: '#ffd23f' } });
    const broom = group(v.arms[1], 0.02, -0.56, 0.08);
    broom.rotation.x = -0.55;
    put(broom, cyl(0.022, 0.022, 1.15, 8), paint('#8a5a2b'), [0, -0.3, 0]);
    put(broom, box(0.34, 0.16, 0.1, 0.02), paint('#d9a441'), [0, -0.92, 0]);
    this.staff.push({ kind: 'balai', v, points, k: 1, wait: 0, since: 0 });
  }

  agent(i) {
    const points = i ? [[0, -32], [0, -55], [0, -88], [0, -55], [0, -32], [-19, -6], [0, -32]] : [[6, 20], [24, 4], [30, 18], [14, 27], [18, 42], [0, 29]];
    const v = this.person(...points[0], { scale: 1.16, wear: { top: '#23356b', pants: '#1d2150', cap: '#23356b' } });
    put(v.body, cyl(0.045, 0.045, 0.012, 12).rotateX(Math.PI / 2), paint('#ffc531'), [-0.09, 1.18, 0.17]);
    this.staff.push({ kind: 'agent', v, points, k: 1, wait: 0, since: 20 });
  }

  seller() {
    const points = [[-8, 24], [8, 25], [22, 14], [24, -6], [10, -22], [-10, -22], [-24, -4], [-20, 16]];
    const v = this.person(...points[0], { scale: 1.1, wear: { top: '#e2475f', pants: '#fff8ee', cap: '#e2475f' } });
    const bunch = group(v.group, 0.3, 0, 0);
    ['#e2475f', '#3f7fd8', '#ffc531', '#22b39a', '#7c5cd6', '#ff8ab8', '#fff8ee'].forEach((c, k) => {
      const a = k * 2.4, r = k ? 0.34 : 0, y = 2.75 + (k % 3) * 0.24;
      put(bunch, ball(0.21, 12, 9), paint(c, { rough: 0.3 }), [Math.sin(a) * r, y, Math.cos(a) * r], 0, [1, 1.18, 1]);
      const from = new THREE.Vector3(0, 1.1, 0), to = new THREE.Vector3(Math.sin(a) * r, y - 0.24, Math.cos(a) * r);
      const line = put(bunch, cyl(0.004, 0.004, from.distanceTo(to), 4), paint('#1d2150'), from.clone().add(to).multiplyScalar(0.5).toArray());
      line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    });
    this.staff.push({ kind: 'ballons', v, points, k: 1, wait: 0, since: 0 });
  }

  work(s, dt, players) {
    const { v } = s;
    s.since += dt;
    if (s.wait > 0) s.wait -= dt;
    const who = players.find((p) => p.y < 1.3 && Math.hypot(p.x - v.at.x, p.z - v.at.y) < 4.5);
    // L'agent salue et renseigne ; le vendeur vante ses ballons.
    if (who && s.since > 26 && s.kind !== 'balai') {
      s.since = 0;
      s.wait = 3.2;
      v.route = null;
      v.group.rotation.y = Math.atan2(who.x - v.at.x, who.z - v.at.y);
      const text = s.kind === 'ballons'
        ? one(['Un ballon, un sourire !', 'Des ballons de toutes les couleurs !'])
        : one(['Bonne visite !', 'Le Parc des neiges ? Par le téléphérique !', 'Le petit train fait le tour du parc.', 'La parade passe par la grande allée.']);
      v.mood = s.kind === 'agent' ? 'salute' : 'cheer';
      this.tell(v, text, 3);
      if (Math.hypot(who.x - v.at.x, who.z - v.at.y) < 4.5) parler(text, { pitch: s.kind === 'agent' ? 0.85 : 1.15 });
    }
    if (s.wait <= 0 && !v.route) {
      const to = s.points[s.k % s.points.length];
      s.k++;
      v.trip([[v.at.x, v.at.y], to], s.kind === 'agent' ? 1.25 : 0.95, () => {
        if (s.kind !== 'balai') return;
        v.mood = 'sweep';
        s.wait = 2.2;
        if (v.group.visible) sound.at(v.at.x, v.at.y, () => sound.hiss(0.5, { freq: 3200, q: 0.8, gain: 0.12, to: 1800 }), 16);
      });
    }
  }

  sweep(dt) {
    const sweepers = this.staff.filter((s) => s.kind === 'balai');
    this.litter.forEach((bit, i) => {
      if (bit.gone > 0) {
        if ((bit.gone -= dt) <= 0) this.lay(bit, i);
        return;
      }
      if (sweepers.some((s) => Math.hypot(s.v.at.x - bit.x, s.v.at.y - bit.z) < 2.1)) {
        bit.gone = 50 + Math.random() * 30;
        this.lay(bit, i);
      }
    });
  }

  // Les forains hèlent les passants qui approchent de leur stand.
  call(dt, players) {
    if ((this.callIn -= dt) > 0) return;
    const me = players[0];
    const stall = me.y < 1.3 && this.stalls.find((s) => Math.hypot(me.x - s.x, me.z - s.z) < 9 && Math.hypot(me.x - s.x, me.z - s.z) > 1.6);
    if (!stall) {
      this.callIn = 1;
      return;
    }
    this.callIn = 16 + Math.random() * 12;
    const text = one(CALLS), x = stall.x + Math.sign(stall.x || 1) * 1.6;
    this.park.folk.shout({ at: new THREE.Vector3(x, 0, stall.z), h: 1.15 }, text, 3);
    parler(text, { pitch: 1.05, rate: 1.1 });
  }

  // « players » : les promeneurs ; « who » : celui que la foule regarde.
  update(dt, time, players, who, dusk) {
    const crowd = this.park.crowd;
    for (const r of this.residents) {
      const { v } = r;
      for (const k in RATES) r.needs[k] = Math.min(1.5, r.needs[k] + RATES[k] * dt);
      if (!v.route) {
        if ((r.wait -= dt) <= 0) this.send(r, dusk);
      } else {
        // 257. Coincé ? On passe à l'étape suivante ; hors de vue, on se replace.
        r.stuck += dt;
        if (r.stuck > 4) {
          if (Math.hypot(v.at.x - r.last.x, v.at.y - r.last.z) < 0.6) {
            if (!v.group.visible) v.at.set(r.goal.x, r.goal.z);
            else if (v.next < v.route.length - 1) v.next++;
            else (v.route = null), this.arrive(r);
          }
          r.stuck = 0;
          r.last = { x: v.at.x, z: v.at.y };
        }
      }
      v.update(dt, time, who, crowd);
    }
    for (const s of this.staff) {
      this.work(s, dt, players);
      s.v.update(dt, time, who, crowd);
    }
    this.sweep(dt);
    this.call(dt, players);
  }
}
