// La vie du parc : parade (106), spectacle de clôture (107), fêtes de saison (108), événement du jour
// (109), spectacles de rue (110), fanfare (111), annonces (112), applaudissements (113), concert (136),
// phénomènes rares (130), tombola (149) et la mascotte Tourbi (103).
import { THREE, applyStyle, mat, mesh } from '../core.js';
import { sound } from '../audio.js';
import { LAGOON, FETE } from '../layout.js';
import { announce, jingle } from '../plus/outils.js';
import { parler } from '../voix.js';
import { paint, box, cyl, ball, cone, ring, put, group, beam, glow, gold, white, dark, COLORS, actor, poses, near, pick, dayRandom, wrap, spot, wood, leaf } from './outils.js';

const tmp = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3();

// ---------- Le programme de la journée ----------
export const PROGRAMME = [
  { id: 'parade', name: 'La grande parade', every: 20, at: 0, long: 100 },
  { id: 'rue', name: 'Spectacles de rue', every: 20, at: 7, long: 90 },
  { id: 'concert', name: 'Concert à la Scène des Lucioles', every: 30, at: 12, long: 90 },
  { id: 'tombola', name: 'Tombola sur scène', every: 30, at: 17, long: 24 },
  { id: 'cloture', name: 'Spectacle de clôture sur le lagon', every: 30, at: 24, long: 75 },
];
// La prochaine heure ronde à laquelle un spectacle commence.
export function nextStart(show, now = new Date(), every = show.every) {
  const t = new Date(now);
  t.setSeconds(0, 0);
  let m = t.getMinutes() + 1;
  while ((m - show.at % every + 60) % every !== 0) m++;
  t.setMinutes(m);
  return t;
}
export const clock = (d) => `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;

export const EVENTS = [
  { id: 'ballons', name: 'La journée des ballons', text: 'Des ballons s’envolent de partout, et chaque ballon que vous éclatez rapporte 2 jetons.' },
  { id: 'stands', name: 'La journée des champions', text: 'Aux stands de la fête, tous les points gagnés comptent double pour vos jetons.' },
  { id: 'etoiles', name: 'La chasse aux étoiles d’or', text: 'Dix étoiles d’or sont cachées dans le parc : retrouvez-les avant ce soir.' },
  { id: 'gourmand', name: 'La journée gourmande', text: 'Chaque spécialité goûtée au marché rapporte 10 jetons.' },
  { id: 'tresor', name: 'La journée des pirates', text: 'Les coffres cachés sont remplis : trois fois plus de jetons à l’intérieur.' },
  { id: 'lanternes', name: 'La nuit des lanternes', text: 'Des lanternes s’envolent de la place pendant toute la journée.' },
  { id: 'parade', name: 'La fête de la parade', text: 'La grande parade passe toutes les cinq minutes.' },
];
export const eventOfDay = (d = new Date()) => EVENTS[Math.floor(dayRandom(3, d)() * EVENTS.length)];

export const SEASONS = [['auto', 'Selon la date'], ['aucune', 'Aucune'], ['halloween', 'Halloween'], ['noel', 'Noël'], ['carnaval', 'Carnaval'], ['ete', 'Été']];
export function seasonOf(d = new Date()) {
  const k = (d.getMonth() + 1) * 100 + d.getDate();
  if (k >= 1015 && k <= 1105) return 'halloween';
  if (k >= 1201 || k <= 106) return 'noel';
  if (k >= 201 && k <= 310) return 'carnaval';
  if (k >= 621 && k <= 901) return 'ete';
  return 'aucune';
}

// Un chemin fait de segments droits, parcouru à la distance.
function path(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = lengths[lengths.length - 1];
  return {
    total,
    at(s) {
      let i = 1;
      while (i < points.length - 1 && lengths[i] < s) i++;
      const [ax, az] = points[i - 1], [bx, bz] = points[i], k = Math.max(0, Math.min(1, (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)));
      return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, ry: Math.atan2(bx - ax, bz - az) };
    },
  };
}

const PARADE_ROUTE = [[0, -90], [0, -33], [18, -23], [26, 0], [22, 18], [2, 30], [0, 46], [-5, 62], [-9.5, 74], [-11, 84]];
const BAND_ROUTE = [[0, 31], [0, 46], [-5, 62], [-9.5, 74], [-11, 83]];

const horn = (v, color = '#ffc531') => {
  put(v.group, cyl(0.03, 0.03, 0.5, 7), gold(), [0, 1.22, 0.42], [Math.PI / 2, 0, 0]);
  put(v.group, cone(0.16, 0.22, 12), paint(color, { metal: 0.6, rough: 0.3 }), [0, 1.22, 0.74], [-Math.PI / 2, 0, 0]);
};
const drum = (v) => {
  put(v.group, cyl(0.26, 0.26, 0.24, 16), paint('#e2475f'), [0, 0.95, 0.36], [Math.PI / 2, 0, 0]);
  put(v.group, ring(0.26, 0.03, 20), white(), [0, 0.95, 0.48], [Math.PI / 2, 0, 0]);
};
const cap = (v, color) => {
  put(v.group, cyl(0.2, 0.22, 0.26, 14), paint(color), [0, 1.85, 0]);
  put(v.group, ball(0.07), gold(), [0, 2.02, 0]);
};

function musician(parent, i) {
  const v = actor(parent, 0, 0, 0, 1.05);
  cap(v, i % 2 ? '#3f7fd8' : '#e2475f');
  if (i % 3 === 2) drum(v);
  else horn(v);
  v.play = (t) => {
    poses.march(v, t);
    if (i % 3 === 2) { v.arms[0].rotation.set(-1 + Math.sin(t * 12) * 0.3, 0, 0.1); v.arms[1].rotation.set(-1 - Math.sin(t * 12) * 0.3, 0, -0.1); }
    else { v.arms[0].rotation.set(-1.45, 0, 0.3); v.arms[1].rotation.set(-1.45, 0, -0.3); }
  };
  return v;
}

function float(parent, kind) {
  const g = group(parent);
  put(g, box(2.6, 0.6, 4.2, 0.25), paint(kind === 'gateau' ? '#e2475f' : kind === 'dragon' ? '#2fae5f' : '#7c5cd6'), [0, 0.65, 0]);
  put(g, box(2.75, 0.16, 4.35, 0.08), gold(), [0, 0.98, 0]);
  for (const sx of [-1.25, 1.25]) for (const sz of [-1.4, 1.4]) put(g, cyl(0.42, 0.42, 0.24, 16), dark(), [sx, 0.42, sz], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 14; i++) put(g, ball(0.1), glow(COLORS[i % 6], 0.8, 2.6), [(i % 2 ? 1.33 : -1.33), 0.68, -1.9 + Math.floor(i / 2) * 0.62]);
  const spin = group(g, 0, 1.05, 0);
  if (kind === 'gateau') {
    [[1.1, 0.7, '#ffd9e8'], [0.82, 0.62, '#fff0c0'], [0.55, 0.55, '#ffd9e8']].reduce((y, [r, h, c]) => {
      put(spin, cyl(r, r, h, 24), paint(c), [0, y + h / 2, 0]);
      put(spin, ring(r, 0.07, 30), paint('#e2475f'), [0, y + h, 0]);
      return y + h;
    }, 0);
    for (let i = 0; i < 5; i++) { const a = i * 1.26; put(spin, cyl(0.04, 0.04, 0.4, 7), white(), [Math.cos(a) * 0.3, 2.07, Math.sin(a) * 0.3]); put(spin, ball(0.08), glow('#ffb52e', 1.6, 3), [Math.cos(a) * 0.3, 2.33, Math.sin(a) * 0.3]); }
  } else if (kind === 'dragon') {
    for (let i = 0; i < 7; i++) put(spin, ball(0.55 - i * 0.045, 14, 10), paint(i % 2 ? '#2fae5f' : '#8fd14f'), [Math.sin(i * 0.9) * 0.35, 0.55 + Math.sin(i * 0.7) * 0.2 + i * 0.05, 1 - i * 0.5]);
    put(spin, box(0.7, 0.55, 0.9, 0.2), paint('#2fae5f'), [0, 1.35, 1.6]);
    for (const s of [-0.22, 0.22]) { put(spin, ball(0.13), white(), [s, 1.6, 1.95]); put(spin, ball(0.06), dark(), [s, 1.6, 2.06]); put(spin, cone(0.09, 0.4, 7), gold(), [s * 1.2, 1.85, 1.35]); }
    for (let i = 0; i < 5; i++) put(spin, cone(0.14, 0.36, 4), paint('#ffb52e'), [Math.sin(i * 0.9) * 0.35, 1.12 + Math.sin(i * 0.7) * 0.2 - i * 0.02, 0.8 - i * 0.55]);
  } else {
    put(spin, cyl(0.09, 0.09, 2.2, 10), gold(), [0, 1.1, 0]);
    put(spin, cone(1.6, 0.9, 16), paint('#e2475f'), [0, 2.6, 0]);
    put(spin, ball(0.18), gold(), [0, 3.15, 0]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(spin, ball(0.24, 12, 10), paint(COLORS[i]), [Math.cos(a) * 1.1, 0.75 + (i % 2) * 0.35, Math.sin(a) * 1.1], null, [1, 0.9, 1.5]); beam(spin, [Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1], [Math.cos(a) * 1.1, 2.3, Math.sin(a) * 1.1], 0.03, gold(), 5); }
  }
  // Une arche de ballons, une étoile et des fanions : le char se voit de loin, au-dessus de la foule.
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    put(g, ball(0.34, 12, 10), paint(COLORS[i % 6], { rough: 0.3 }), [Math.cos(a) * 1.35, 1.2 + Math.sin(a) * 3.3, -2.05]);
  }
  put(g, ball(0.42, 8, 6), glow('#ffd23f', 1.2, 2.8), [0, 5.05, -2.05]);
  for (const sx of [-1.4, 1.4]) for (let i = 0; i < 9; i++) put(g, cone(0.19, 0.42, 3), paint(COLORS[(i + (sx > 0 ? 3 : 0)) % 6]), [sx, 0.66, -1.76 + i * 0.44], [Math.PI, 0, 0]);
  for (const sx of [-1.2, 1.2]) { beam(g, [sx, 0.95, 2.05], [sx, 2.7, 2.05], 0.045, gold(), 6); put(g, box(0.06, 0.45, 0.7), paint(sx > 0 ? '#ffc531' : '#ff7ab8'), [sx, 2.45, 1.68]); }
  const rider = actor(g, 0, 1.6, 0, 0.95);
  rider.group.position.set(0, 0.95, -1.6);
  g.scale.setScalar(1.25);
  return { g, spin, rider, kind };
}

export class Vie {
  constructor(game, ctx) {
    this.game = game;
    this.ctx = ctx;
    const { park, scene } = game;
    this.root = group(park.group);
    this.event = eventOfDay();
    this.running = {}; // les spectacles en cours : nom -> secondes écoulées
    this.next = {};
    this.schedule();
    this.said = 0;
    this.wait = 40;
    this.buildParade();
    this.buildBand();
    this.buildStreet();
    this.buildShow(scene);
    this.buildSeasons();
    this.buildMascot();
    this.buildPhenomena(scene);
    this.buildStars();
    this.lanterns = [];
    this.music = null;
  }

  get walkers() { return this.ctx.walkers(); }
  here(p, d) { return this.walkers.some(({ walk }) => near(walk.pos, p, d)); }

  every(show) { return this.event.id === 'parade' && show.id === 'parade' ? 5 : show.every; }
  schedule() {
    for (const s of PROGRAMME) this.next[s.id] = nextStart(s, new Date(), this.every(s));
  }

  // Lancer un spectacle, à son heure ou à la demande.
  start(id) {
    const show = PROGRAMME.find((s) => s.id === id);
    if (!show || this.running[id] !== undefined) return false;
    this.running[id] = 0;
    const lines = {
      parade: 'Mesdames et messieurs, la grande parade quitte la fête foraine !',
      rue: 'Jongleur, cracheur de feu et magicien vous attendent : les spectacles de rue commencent !',
      concert: 'Le concert commence à la Scène des Lucioles. Venez danser !',
      tombola: 'La tombola va être tirée sur la scène. Préparez vos tickets !',
      cloture: 'Le spectacle de clôture commence sur le lagon !',
    };
    this.tell(lines[id]);
    if (id === 'tombola') this.drawTombola();
    if (id === 'cloture') this.game.show.weather.force = 22 / 24;
    return true;
  }
  stop(id) {
    delete this.running[id];
    if (id === 'cloture') this.game.show.weather.force = null;
  }

  // Une annonce au haut-parleur (112) : carillon, texte et voix.
  tell(text) {
    // Les annonces de la fête ne s'entendent pas depuis les parcs à part (neiges, pistes).
    if (this.game.app.mode !== 'walk' || (this.walkers.length && this.walkers.every(({ walk }) => walk.course))) return;
    jingle();
    this.game.hud.say(text);
    announce(text);
  }

  // ---------- 106. La parade ----------
  buildParade() {
    const g = group(this.root);
    g.visible = false;
    this.parade = { g, path: path(PARADE_ROUTE), items: [] };
    const add = (mover, gap) => this.parade.items.push({ ...mover, gap });
    let offset = 0;
    const next = (mover, gap = 4.6) => { add(mover, offset); offset += gap; };
    for (let row = 0; row < 2; row++) for (let i = 0; i < 2; i++) add({ kind: 'musician', v: musician(g, row * 2 + i), side: (i - 0.5) * 1.5 }, offset + row * 1.6);
    offset += 5.5;
    for (const kind of ['gateau', 'dragon', 'manege']) {
      next({ kind: 'float', f: float(g, kind), side: 0 }, 5.5);
      for (let i = 0; i < 4; i++) {
        const v = actor(g, 0, 0, 0, i % 2 ? 0.92 : 1.02);
        for (const s of [0, 1]) put(v.arms[s], ball(0.17, 10, 8), paint(COLORS[(i + s + offset) % 6 | 0]), [0, -0.66, 0]);
        add({ kind: 'dancer', v, side: ((i % 2) - 0.5) * 1.8 }, offset + Math.floor(i / 2) * 1.5);
      }
      offset += 5;
    }
    this.parade.length = offset;
  }

  stepParade(dt, time) {
    const p = this.parade, t = this.running.parade;
    p.g.visible = t !== undefined;
    if (t === undefined) return;
    const head = t * 1.9;
    let shown = false;
    for (const item of p.items) {
      const s = head - item.gap, inside = s >= 0 && s <= p.path.total;
      const obj = item.kind === 'float' ? item.f.g : item.v.group;
      obj.visible = inside;
      if (!inside) continue;
      shown = true;
      const at = p.path.at(s);
      const x = at.x + Math.cos(at.ry) * item.side, z = at.z - Math.sin(at.ry) * item.side;
      obj.rotation.y = at.ry;
      if (item.kind === 'float') {
        obj.position.set(x, 0, z);
        item.f.spin.rotation.y = item.f.kind === 'dragon' ? Math.sin(time * 1.4) * 0.18 : time * 0.6;
        poses.wave(item.f.rider, time);
        item.f.rider.group.position.y = 0.95;
      } else {
        obj.position.set(x, obj.position.y, z);
        if (item.kind === 'musician') item.v.play(time);
        else { poses.dance(item.v, time); item.v.group.rotation.y = at.ry + Math.sin(time * 2 + item.gap) * 0.7; }
        item.v.group.position.x = x;
        item.v.group.position.z = z;
      }
      // On ne traverse pas le cortège.
      for (const { walk } of this.walkers) {
        const r = item.kind === 'float' ? 2.7 : 0.7, dx = walk.pos.x - x, dz = walk.pos.z - z, d = Math.hypot(dx, dz);
        if (d < r && d > 0.01) { walk.pos.x = x + (dx / d) * r; walk.pos.z = z + (dz / d) * r; }
      }
    }
    if (shown && Math.random() < dt * 3) {
      const item = pick(p.items.filter((i) => i.kind === 'float' && i.f.g.visible)) ?? null;
      if (item) this.game.confetti.burst(tmp.copy(item.f.g.position).setY(4.5), 12, 4, 0.5);
    }
    if (head - p.length > p.path.total) this.stop('parade');
  }
  get paradeHead() {
    const t = this.running.parade;
    return t === undefined ? null : this.parade.path.at(Math.min(t * 1.9, this.parade.path.total));
  }

  // ---------- 111. La fanfare que l'on peut suivre ----------
  buildBand() {
    const g = group(this.root);
    const members = Array.from({ length: 6 }, (_, i) => ({ v: musician(g, i), side: (i % 2 ? 0.75 : -0.75), back: Math.floor(i / 2) * 1.5 }));
    this.band = { g, members, path: path(BAND_ROUTE), s: 6, way: 1, followed: 0, at: { x: 0, z: 34 } };
  }
  stepBand(dt, time) {
    const b = this.band;
    b.g.visible = this.running.parade === undefined;
    if (!b.g.visible) return;
    b.s += dt * 1.15 * b.way;
    if (b.s > b.path.total) { b.s = b.path.total; b.way = -1; }
    if (b.s < 3) { b.s = 3; b.way = 1; }
    const head = b.path.at(b.s);
    b.at.x = head.x;
    b.at.z = head.z;
    if (!this.here(b.at, 75)) return;
    for (const m of b.members) {
      const at = b.path.at(Math.max(0, Math.min(b.path.total, b.s - m.back * b.way)));
      const ry = at.ry + (b.way < 0 ? Math.PI : 0);
      m.v.group.position.set(at.x + Math.cos(ry) * m.side, m.v.group.position.y, at.z - Math.sin(ry) * m.side);
      m.v.group.rotation.y = ry;
      m.v.play(time);
      for (const { walk } of this.walkers) {
        const dx = walk.pos.x - m.v.group.position.x, dz = walk.pos.z - m.v.group.position.z, d = Math.hypot(dx, dz);
        if (d < 0.65 && d > 0.01) { walk.pos.x += (dx / d) * (0.65 - d); walk.pos.z += (dz / d) * (0.65 - d); }
      }
    }
    // Suivre la fanfare une vingtaine de secondes vaut une petite récompense.
    const follower = this.walkers.find(({ walk }) => near(walk.pos, b.at, 7) && walk.speed > 0.6);
    if (follower) {
      b.followed += dt;
      if (b.followed > 20) {
        b.followed = -90;
        this.game.reward(follower.guest, 30, 'Vous avez suivi la fanfare !');
      }
    }
  }

  // ---------- 110. Les spectacles de rue ----------
  buildStreet() {
    const acts = [
      { kind: 'jongleur', x: -21, z: 19.5, name: 'le jongleur' },
      { kind: 'feu', x: 20, z: 22, name: 'le cracheur de feu' },
      { kind: 'magie', x: 8, z: 58, name: 'la magicienne' },
    ];
    this.street = acts.map((act) => {
      const g = group(this.root, act.x, 0, act.z);
      const face = Math.atan2(-act.x, 7 - act.z);
      put(g, cyl(1.5, 1.6, 0.12, 28), paint('#7c4fc0'), [0, 0.06, 0]);
      put(g, ring(1.55, 0.05, 36), gold(), [0, 0.13, 0]);
      const v = actor(g, 0, 0, face, 1.1);
      if (act.kind === 'magie') { put(v.group, cyl(0.17, 0.19, 0.42, 14), dark(), [0, 1.95, 0]); put(v.group, cyl(0.3, 0.3, 0.04, 16), dark(), [0, 1.75, 0]); }
      if (act.kind === 'feu') put(v.group, cyl(0.02, 0.02, 0.7, 6), paint('#7a4a22'), [0.34, 1.15, 0.2], [0.3, 0, 0]);
      const balls = act.kind === 'jongleur' ? [0, 1, 2, 3, 4].map((i) => put(g, ball(0.13, 10, 8), paint(COLORS[i]), [0, 1, 0])) : [];
      // Le public, en arc de cercle du côté de la place.
      const public_ = Array.from({ length: 7 }, (_, i) => {
        const a = face + (i - 3) * 0.33, x = Math.sin(a) * 3.6, z = Math.cos(a) * 3.6;
        const w = actor(g, x, z, a + Math.PI, 0.85 + (i % 3) * 0.12);
        w.group.visible = false;
        return w;
      });
      const s = spot(this.ctx, act.x + Math.sin(face) * 2.3, act.z + Math.cos(face) * 2.3, `Applaudir ${act.name}`, 'Applaudir', (guest) => this.game.applaudShow(guest, act), 1.1);
      this.game.addSpot(s);
      this.game.addSolid({ x: act.x, z: act.z, r: 0.7 });
      return { ...act, g, v, face, balls, public: public_ };
    });
  }
  stepStreet(dt, time) {
    const live = this.running.rue !== undefined;
    for (const act of this.street) {
      if (!this.here(act, 70)) continue;
      act.public.forEach((w, i) => {
        w.group.visible = live;
        if (live) (i % 3 === 0 ? poses.cheer : i % 3 === 1 ? poses.clap : poses.stand)(w, time);
      });
      const pace = live ? 1 : 0.35;
      if (act.kind === 'jongleur') {
        poses.hold(act.v);
        act.v.arms.forEach((arm, i) => (arm.rotation.x = -1.2 + Math.sin(time * 9 * pace + i * Math.PI) * 0.35));
        act.balls.forEach((b, i) => {
          const k = (time * pace * 0.9 + i / 5) % 1;
          const x = Math.sin(k * Math.PI * 2) * 0.45;
          b.visible = live || i < 3;
          b.position.set(Math.cos(act.face) * x + Math.sin(act.face) * 0.4, 1.15 + Math.sin(k * Math.PI) * (live ? 2.2 : 0.9), -Math.sin(act.face) * x + Math.cos(act.face) * 0.4);
        });
      } else if (act.kind === 'feu') {
        const blow = live && time % 3 < 0.9;
        poses.hold(act.v);
        act.v.body.rotation.x = blow ? -0.3 : 0;
        if (blow) {
          for (let i = 0; i < 4; i++) {
            tmp.set(act.x + Math.sin(act.face) * 0.35, 1.75, act.z + Math.cos(act.face) * 0.35);
            dir.set(Math.sin(act.face) * 3 + Math.random() - 0.5, 2.5 + Math.random() * 1.5, Math.cos(act.face) * 3 + Math.random() - 0.5);
            this.game.spray.emit(tmp, dir, pick(['#ffb52e', '#ff6a2a', '#ffe14d']), 0.55, 1.5);
          }
        }
      } else {
        if (live && time % 4 < 2) poses.wave(act.v, time);
        else poses.hold(act.v);
        if (live && time % 4 > 3.9) this.game.confetti.burst(tmp.set(act.x, 2.6, act.z), 6, 3.5, 0.6);
      }
    }
    if (live && this.running.rue > PROGRAMME[1].long) this.stop('rue');
  }

  // ---------- 107. Le spectacle de clôture ----------
  buildShow(scene) {
    const n = 220;
    const geo = new THREE.IcosahedronGeometry(0.34, 1);
    const material = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false });
    const drones = new THREE.InstancedMesh(geo, material, n);
    drones.frustumCulled = false;
    drones.visible = false;
    scene.add(drones);
    const c = { x: LAGOON.x - 8, y: 24, z: LAGOON.z };
    // Les figures, vues depuis la rive ouest : « u » vers le sud, « v » vers le haut.
    const fill = (make) => Array.from({ length: n }, (_, i) => make(i / n, i));
    const heart = fill((k) => { const t = k * Math.PI * 2; return [16 * Math.sin(t) ** 3 * 0.85, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.85]; });
    const star = fill((k) => { const i = Math.floor(k * 10), f = k * 10 - i; const p = (j) => { const a = Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? 6 : 15; return [Math.cos(a) * r, Math.sin(a) * r]; }; const a = p(i), b = p(i + 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; });
    const wheel = fill((k, i) => { if (i % 3 === 2) { const s = Math.floor(i / 3) % 8, a = (s / 8) * Math.PI * 2, d = ((i % 24) / 24) * 14; return [Math.cos(a) * d, Math.sin(a) * d]; } const a = k * Math.PI * 2 * 3; return [Math.cos(a) * 14, Math.sin(a) * 14]; });
    const word = letters('BRAVO', n);
    const colors = ['#ff4f8b', '#ffd23a', '#66e0ff', '#ffffff'];
    const color = new THREE.Color();
    for (let i = 0; i < n; i++) drones.setColorAt(i, color.set(colors[0]));
    this.drones = { mesh: drones, n, c, shapes: [heart, star, wheel, word], colors, at: Array.from({ length: n }, () => new THREE.Vector3(c.x, 0.5, c.z)), phase: -1, dummy: new THREE.Object3D() };
    this.jets = Array.from({ length: 14 }, (_, i) => ({ x: LAGOON.x - 24 + (i % 2) * 6, z: LAGOON.z - 26 + i * 4 }));
  }
  stepShow(dt, time) {
    const t = this.running.cloture, d = this.drones;
    if (t === undefined) {
      if (d.mesh.visible) d.mesh.visible = false;
      return;
    }
    d.mesh.visible = true;
    const phase = Math.min(3, Math.floor(t / 17));
    if (phase !== d.phase) {
      d.phase = phase;
      const color = new THREE.Color(d.colors[phase]);
      for (let i = 0; i < d.n; i++) d.mesh.setColorAt(i, color);
      d.mesh.instanceColor.needsUpdate = true;
    }
    const shape = d.shapes[phase];
    for (let i = 0; i < d.n; i++) {
      const [u, v] = shape[i];
      tmp.set(d.c.x + Math.sin(time * 1.3 + i) * 0.15, d.c.y + v + Math.sin(time * 2 + i * 0.7) * 0.2, d.c.z + u);
      d.at[i].lerp(tmp, Math.min(1, dt * 1.3));
      d.dummy.position.copy(d.at[i]);
      d.dummy.scale.setScalar(0.85 + 0.3 * Math.sin(time * 5 + i * 1.7));
      d.dummy.updateMatrix();
      d.mesh.setMatrixAt(i, d.dummy.matrix);
    }
    d.mesh.instanceMatrix.needsUpdate = true;
    // Les fontaines montent au rythme de la musique.
    this.jets.forEach((jet, i) => {
      const beat = 0.55 + 0.45 * Math.abs(Math.sin(t * 2.6 + i * 0.45));
      for (let k = 0; k < 2; k++) {
        this.game.spray.emit(tmp.set(jet.x, 0.4, jet.z), dir.set((Math.random() - 0.5) * 1.2, 9 + beat * 9, (Math.random() - 0.5) * 1.2), pick(['#bfe8ff', '#ffd0ea', '#fff2b0']), 1.7, 1.1);
      }
    });
    if (Math.random() < dt * (t > 55 ? 3.5 : 1.1)) this.game.fireworks.volley(tmp.set(LAGOON.x + 6, 0, LAGOON.z).clone(), t > 55 ? 4 : 1);
    if (t > PROGRAMME[4].long) {
      this.stop('cloture');
      this.tell('Merci de votre visite. À très bientôt au Parc Tourbillon !');
    }
  }

  // ---------- 108. Les saisons ----------
  buildSeasons() {
    const { world, walk, recall } = this.game;
    const paths = world.routes.flatMap((r) => r.slice(1).map((b, i) => [r[i], b]));
    const clear = (x, z) => paths.every(([[ax, az], [bx, bz]]) => {
      const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - ax - dx * k, z - az - dz * k) > 3.5;
    }) && !walk.solids.some((s) => !s.ghost && Math.hypot(x - s.x, z - s.z) < (s.r ?? Math.max(s.hw, s.hd)) + 1.4);
    this.places = [];
    for (let i = 0; i < 40 && this.places.length < 12; i++) {
      const a = (i / 40) * Math.PI * 2 + 0.07, x = Math.cos(a) * 28.6, z = Math.sin(a) * 28.6;
      if (clear(x, z) && this.places.every((p) => Math.hypot(p.x - x, p.z - z) > 6)) this.places.push({ x, z });
    }
    this.solids = this.places.map((p) => ({ x: p.x, z: p.z, r: 0.55, ghost: true }));
    for (const s of this.solids) walk.solids.push(s);
    this.choice = recall('saison') ?? 'auto';
    this.season = null;
    this.deco = null;
    this.setSeason(this.choice);
  }
  setSeason(choice) {
    this.choice = choice;
    this.game.store('saison', choice);
    const season = choice === 'auto' ? seasonOf() : choice;
    if (season === this.season) return;
    this.season = season;
    this.deco?.g.removeFromParent();
    this.deco = season === 'aucune' ? null : this.decorate(season);
    for (const s of this.solids) s.ghost = !this.deco;
    this.game.walk.grid.seen = -1;
  }
  decorate(season) {
    const g = group(this.root), moving = group(g);
    const flakes = [];
    this.places.forEach(({ x, z }, i) => {
      if (season === 'noel') {
        put(g, cyl(0.18, 0.22, 0.7, 8), wood(), [x, 0.35, z]);
        for (let k = 0; k < 4; k++) put(g, cone(1.25 - k * 0.24, 1.1, 12), paint('#1f6a3a', { rough: 1 }), [x, 1.1 + k * 0.62, z]);
        put(g, ball(0.2), glow('#ffd23a', 1.4, 3), [x, 3.75, z]);
        for (let k = 0; k < 18; k++) { const a = k * 2.4, h = 0.9 + k * 0.13, r = 1.12 - k * 0.052; put(g, ball(0.09), glow(COLORS[k % 6], 1, 2.8), [x + Math.cos(a) * r, h, z + Math.sin(a) * r]); }
        const gift = COLORS[(i * 2) % 6];
        put(g, box(0.55, 0.45, 0.55), paint(gift), [x + 0.95, 0.23, z + 0.3]);
        put(g, box(0.58, 0.48, 0.12), white(), [x + 0.95, 0.23, z + 0.3]);
      } else if (season === 'halloween') {
        for (const [dx, dz, s] of [[0, 0, 1], [0.8, 0.3, 0.6], [-0.6, 0.6, 0.45]]) {
          put(g, ball(0.6 * s, 14, 10), paint('#e87a1e'), [x + dx, 0.48 * s, z + dz], null, [1.15, 0.82, 1.15]);
          put(g, cyl(0.07 * s, 0.1 * s, 0.26 * s, 7), paint('#4f7a3a'), [x + dx, 1.02 * s, z + dz]);
        }
        const face = Math.atan2(-x, -z);
        const eyes = group(g, x, 0, z, face);
        for (const e of [-0.22, 0.22]) put(eyes, cone(0.1, 0.16, 3), glow('#ffe14d', 1.6, 3), [e, 0.6, 0.66]);
        put(eyes, box(0.4, 0.08, 0.06), glow('#ffe14d', 1.6, 3), [0, 0.32, 0.68]);
        if (i % 3 === 0) { put(g, cyl(0.06, 0.08, 2.6, 7), dark(), [x - 0.9, 1.3, z]); put(g, ball(0.32), glow('#c58bff', 1, 2.8), [x - 0.9, 2.75, z]); }
      } else if (season === 'carnaval') {
        put(g, cyl(0.07, 0.09, 3.4, 8), gold(), [x, 1.7, z]);
        const face = Math.atan2(-x, -z);
        const mask = group(g, x, 3.5, z, face);
        put(mask, ball(0.55, 16, 12), paint(COLORS[i % 6]), [0, 0, 0], null, [1, 1.15, 0.35]);
        for (const e of [-0.2, 0.2]) put(mask, ball(0.11), dark(), [e, 0.1, 0.19], null, [1.2, 0.8, 0.4]);
        for (let k = 0; k < 5; k++) put(mask, cone(0.09, 0.55, 6), paint(COLORS[(i + k + 1) % 6]), [(k - 2) * 0.2, 0.75, 0], [0, 0, (2 - k) * 0.3]);
        const q = this.places[(i + 1) % this.places.length];
        if (Math.hypot(q.x - x, q.z - z) < 16) for (let k = 1; k < 12; k++) put(g, cone(0.16, 0.3, 3), paint(COLORS[(i + k) % 6]), [x + ((q.x - x) * k) / 12, 3.2 - Math.sin((k / 12) * Math.PI) * 0.6, z + ((q.z - z) * k) / 12], [Math.PI, 0, 0]);
      } else {
        put(g, cyl(0.05, 0.05, 2.4, 7), white(), [x, 1.2, z]);
        put(g, cone(1.5, 0.65, 10), paint(COLORS[i % 6]), [x, 2.45, z]);
        put(g, box(1.4, 0.05, 0.8), paint(COLORS[(i + 3) % 6]), [x + 1, 0.06, z + 0.4]);
        put(g, ball(0.3, 12, 10), paint(COLORS[(i + 1) % 6]), [x - 0.8, 0.3, z + 0.5]);
      }
    });
    if (season === 'noel' || season === 'carnaval') {
      const colors = season === 'noel' ? ['#ffffff'] : COLORS;
      const n = 260, geo = season === 'noel' ? new THREE.IcosahedronGeometry(0.03, 1) : new THREE.PlaneGeometry(0.1, 0.16);
      const points = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), n);
      points.frustumCulled = false;
      const color = new THREE.Color();
      for (let i = 0; i < n; i++) {
        points.setColorAt(i, color.set(colors[i % colors.length]));
        flakes.push({ x: (Math.random() - 0.5) * 36, y: Math.random() * 13, z: (Math.random() - 0.5) * 36, v: 0.7 + Math.random() * 0.9, p: Math.random() * 6 });
      }
      moving.add(points);
      moving.userData.points = points;
    }
    if (season === 'halloween') {
      moving.userData.bats = Array.from({ length: 12 }, (_, i) => {
        const b = group(moving);
        for (const s of [-1, 1]) put(b, cone(0.22, 0.6, 3), dark(), [s * 0.34, 0, 0], [0, 0, (s * Math.PI) / 2], [1, 1, 0.12]);
        put(b, ball(0.13), dark(), [0, 0, 0]);
        return b;
      });
    }
    applyStyle(g);
    return { g, moving, flakes, season };
  }
  stepSeason(dt, time) {
    const d = this.deco;
    if (!d) return;
    const eye = this.walkers[0]?.walk.pos;
    if (!eye) return;
    const points = d.moving.userData.points;
    if (points) {
      const dummy = this.drones.dummy;
      d.flakes.forEach((f, i) => {
        f.y -= f.v * dt;
        if (f.y < 0) f.y += 13;
        dummy.position.set(eye.x + f.x + Math.sin(time + f.p) * 0.5, f.y, eye.z + f.z);
        dummy.rotation.set(time * f.v + f.p, f.p, time + f.p);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        points.setMatrixAt(i, dummy.matrix);
      });
      points.instanceMatrix.needsUpdate = true;
      dummy.rotation.set(0, 0, 0);
    }
    d.moving.userData.bats?.forEach((b, i) => {
      const a = time * (0.25 + (i % 3) * 0.08) + i * 1.9, r = 14 + (i % 4) * 5;
      b.position.set(Math.cos(a) * r, 8 + Math.sin(time * 2 + i) * 1.5 + (i % 3), Math.sin(a) * r);
      b.rotation.y = -a;
      b.children[0].rotation.x = Math.sin(time * 14 + i) * 0.6;
      b.children[1].rotation.x = Math.sin(time * 14 + i) * 0.6;
    });
  }

  // ---------- 103. La mascotte ----------
  buildMascot() {
    const home = { x: -3.6, z: 70.5 };
    const g = group(this.root, home.x, 0, home.z);
    const body = group(g);
    put(body, ball(0.62, 24, 18), paint('#ffb52e', { rough: 0.6 }), [0, 0.95, 0], null, [1, 1.05, 0.95]);
    put(body, ball(0.45, 20, 14), paint('#fff0c0'), [0, 0.82, 0.26], null, [0.9, 0.95, 0.75]);
    for (const e of [-0.2, 0.2]) {
      put(body, ball(0.15, 14, 12), white(), [e, 1.22, 0.5]);
      put(body, ball(0.075, 10, 8), dark(), [e, 1.22, 0.63]);
      put(body, ball(0.028), white(), [e + 0.03, 1.26, 0.69]);
      put(body, ball(0.11, 10, 8), paint('#ff7ab8'), [e * 2.1, 1.02, 0.46], null, [1, 0.7, 0.4]);
    }
    put(body, new THREE.TorusGeometry(0.12, 0.022, 8, 16, Math.PI), paint('#7a2a3a'), [0, 1.02, 0.6], [0, 0, Math.PI]);
    const feet = [-0.26, 0.26].map((x) => put(body, ball(0.2, 12, 10), paint('#e2475f'), [x, 0.18, 0.1], null, [1, 0.7, 1.5]));
    const hands = [-1, 1].map((s) => put(body, ball(0.15, 12, 10), paint('#ffb52e'), [s * 0.74, 0.88, 0.08]));
    put(body, cyl(0.025, 0.025, 0.42, 6), dark(), [0, 1.75, 0]);
    const pinwheel = group(body, 0, 1.98, 0);
    for (let i = 0; i < 4; i++) put(pinwheel, cone(0.13, 0.4, 3), paint(COLORS[i]), [Math.cos((i * Math.PI) / 2) * 0.2, Math.sin((i * Math.PI) / 2) * 0.2, 0], [0, 0, (i * Math.PI) / 2 - Math.PI / 2], [1, 1, 0.2]);
    put(pinwheel, ball(0.06), gold(), [0, 0, 0.04]);
    const s = spot(this.ctx, home.x + 0.2, home.z - 1.7, 'Parler à Tourbi', 'Parler', (guest) => this.game.openMascot(guest), 1.3);
    this.game.addSpot(s);
    this.mascot = { g, body, hands, feet, pinwheel, home, spot: s, goal: null, greeted: false };
  }
  // 267. Ce que dit Tourbi s'affiche, et s'entend.
  mascotSays(text) {
    this.tell(text);
    parler(text, { pitch: 1.6, rate: 1.05, force: true });
  }
  // Tourbi prend les devants jusqu'au lieu demandé.
  guide(place) {
    this.mascot.goal = place;
    this.mascotSays(`Tourbi vous guide vers : ${place.name}. Suivez Tourbi !`);
  }
  stepMascot(dt, time) {
    const m = this.mascot, me = this.walkers[0]?.walk;
    m.pinwheel.rotation.z = time * (m.goal ? 9 : 2);
    let hop = Math.abs(Math.sin(time * 2.2)) * 0.06, facing;
    if (m.goal && me) {
      const dx = m.goal.x - me.pos.x, dz = m.goal.z - me.pos.z, d = Math.hypot(dx, dz);
      const lead = Math.min(4, Math.max(0, d - 0.5));
      tmp.set(me.pos.x + (dx / (d || 1)) * lead, 0, me.pos.z + (dz / (d || 1)) * lead);
      m.g.position.x += (tmp.x - m.g.position.x) * Math.min(1, dt * 3.5);
      m.g.position.z += (tmp.z - m.g.position.z) * Math.min(1, dt * 3.5);
      hop = Math.abs(Math.sin(time * 9)) * 0.28;
      facing = d > 6 ? Math.atan2(dx, dz) : Math.atan2(me.pos.x - m.g.position.x, me.pos.z - m.g.position.z);
      if (d < 7) {
        sound.star();
        this.mascotSays(`Nous y sommes : ${m.goal.name}. Bonne visite !`);
        m.goal = null;
      }
    } else {
      m.g.position.x += (m.home.x - m.g.position.x) * Math.min(1, dt * 1.5);
      m.g.position.z += (m.home.z - m.g.position.z) * Math.min(1, dt * 1.5);
      const watcher = this.walkers.find(({ walk }) => near(walk.pos, m.g.position, 9));
      facing = watcher ? Math.atan2(watcher.walk.pos.x - m.g.position.x, watcher.walk.pos.z - m.g.position.z) : Math.PI;
      if (watcher && !m.greeted) { m.greeted = true; this.mascotSays('Bienvenue ! Je suis Tourbi. Venez me parler si vous cherchez quelque chose.'); }
    }
    m.g.rotation.y += wrap(facing - m.g.rotation.y) * Math.min(1, dt * 6);
    m.body.position.y = hop;
    m.hands[1].position.y = 0.88 + (m.goal ? 0 : Math.max(0, Math.sin(time * 1.3)) * 0.55);
    m.g.visible = true;
    // Tant que Tourbi se promène, son rond le suit.
    m.spot.x = m.g.position.x + Math.sin(m.g.rotation.y) * 1.5;
    m.spot.z = m.g.position.z + Math.cos(m.g.rotation.y) * 1.5;
    m.spot.mark?.position.set(m.spot.x, 0.1, m.spot.z);
  }

  // ---------- 109. Ce que change l'événement du jour ----------
  buildStars() {
    this.gold = [];
    if (this.event.id !== 'etoiles') return;
    const places = [[-21, 3], [22, 40], [50, -86], [-86, -20], [-44, 46], [60, 34], [-12, 100], [86, 84], [-118, 20], [12, 150]];
    const found = JSON.parse(this.game.recall(`etoiles-${new Date().toDateString()}`) ?? '[]');
    places.forEach(([x, z], i) => {
      if (found.includes(i)) return;
      const m = put(this.root, new THREE.OctahedronGeometry(0.45), glow('#ffd23a', 1.6, 3), [x, 1.3, z]);
      this.gold.push({ m, x, z, i });
    });
  }
  stepStars(time) {
    for (let k = this.gold.length - 1; k >= 0; k--) {
      const s = this.gold[k];
      s.m.rotation.y = time * 2.2 + s.i;
      s.m.position.y = 1.3 + Math.sin(time * 2 + s.i) * 0.18;
      const who = this.walkers.find(({ walk }) => near(walk.pos, s, 1.2));
      if (!who) continue;
      s.m.removeFromParent();
      this.gold.splice(k, 1);
      const key = `etoiles-${new Date().toDateString()}`;
      const found = JSON.parse(this.game.recall(key) ?? '[]');
      found.push(s.i);
      this.game.store(key, JSON.stringify(found));
      this.game.confetti.burst(tmp.set(s.x, 1.6, s.z), 30, 4, 0.6);
      this.game.reward(who.guest, 15, found.length >= 10 ? 'Les dix étoiles d’or sont à vous !' : `Étoile d’or ${found.length} sur 10`);
    }
  }
  stepAmbient(dt) {
    const me = this.walkers[0]?.walk;
    if (!me) return;
    const evening = this.event.id === 'lanternes', balloons = this.event.id === 'ballons';
    if ((evening || balloons) && this.lanterns.length < 26 && Math.random() < dt * 1.4) {
      const color = evening ? '#ffb45a' : pick(COLORS);
      const m = mesh(evening ? new THREE.CylinderGeometry(0.3, 0.22, 0.55, 10) : new THREE.SphereGeometry(0.34, 12, 10), mat(color, { glow: evening ? [0.9, 2.8] : [0.05, 0.5] }), { parent: this.root, cast: false });
      m.position.set((Math.random() - 0.5) * 44, 0.4, (Math.random() - 0.5) * 44);
      this.lanterns.push({ m, v: 0.9 + Math.random() * 0.8, p: Math.random() * 6 });
    }
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.m.position.y += l.v * dt;
      l.m.position.x += Math.sin(l.m.position.y * 0.3 + l.p) * dt * 0.5;
      if (l.m.position.y > 34) { l.m.removeFromParent(); this.lanterns.splice(i, 1); }
    }
  }

  // ---------- 130. Les phénomènes rares ----------
  buildPhenomena(scene) {
    const streak = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.02, 34, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff7d0', transparent: true, fog: false, depthWrite: false }));
    streak.visible = false;
    const balloon = new THREE.Group();
    const skin = new THREE.MeshBasicMaterial({ color: '#ffd23a', toneMapped: false });
    balloon.add(new THREE.Mesh(new THREE.SphereGeometry(5, 20, 16), skin));
    const basket = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2), new THREE.MeshBasicMaterial({ color: '#8a5a2a' }));
    basket.position.y = -7;
    balloon.add(basket);
    balloon.visible = false;
    const whale = new THREE.Group();
    const blue = new THREE.MeshStandardMaterial({ color: '#3f6f9a', roughness: 0.4 });
    const pale = new THREE.MeshStandardMaterial({ color: '#dcecf5', roughness: 0.5 });
    const black = new THREE.MeshBasicMaterial({ color: '#10182a' });
    // Le corps, le ventre clair, la queue qui s'amincit et ses deux palettes, les nageoires et les yeux.
    const part = (geometry, material, x, y, z, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      m.rotation.set(0, ry, rz);
      whale.add(m);
    };
    part(new THREE.SphereGeometry(3.2, 24, 16).scale(1, 0.82, 1.75), blue, 0, 0, 0.6);
    part(new THREE.SphereGeometry(2.95, 24, 16).scale(0.96, 0.62, 1.7), pale, 0, -0.95, 0.9);
    part(new THREE.CylinderGeometry(0.45, 2.3, 4.4, 14).rotateX(-Math.PI / 2), blue, 0, 0.1, -5.6);
    for (const side of [-1, 1]) {
      part(new THREE.SphereGeometry(1.5, 16, 10).scale(1.25, 0.18, 0.62), blue, side * 1.45, 0.1, -8, side * 0.55);
      part(new THREE.SphereGeometry(1.4, 14, 10).scale(1.3, 0.2, 0.55), blue, side * 3.2, -1.2, 2, side * 0.6, -side * 0.5);
      part(new THREE.SphereGeometry(0.3, 10, 8), black, side * 2.62, 0.25, 4.1);
    }
    whale.scale.setScalar(2); // elle doit se voir depuis la rive d'en face
    whale.visible = false;
    scene.add(streak, balloon, whale);
    this.rare = { streak, balloon, whale, t: 0, kind: null, wait: 45 + Math.random() * 60 };
  }
  wonder(kind) {
    const r = this.rare;
    r.kind = kind;
    r.t = 0;
    const me = this.walkers[0]?.walk.pos ?? { x: 0, z: 0 };
    r.from = { x: me.x - 90 + Math.random() * 180, z: me.z - 120 - Math.random() * 60 };
    const seen = JSON.parse(this.game.recall('phenomenes') ?? '[]');
    if (!seen.includes(kind)) {
      seen.push(kind);
      this.game.store('phenomenes', JSON.stringify(seen));
    }
    const names = { filante: 'Une étoile filante ! Faites un vœu.', montgolfiere: 'La montgolfière d’or passe au-dessus du parc : on dit qu’elle porte chance.', baleine: 'Incroyable : une baleine saute dans le lagon !' };
    this.tell(names[kind]);
    sound.star();
  }
  stepPhenomena(dt, time) {
    const r = this.rare;
    if (!r.kind) {
      r.wait -= dt;
      if (r.wait <= 0 && this.game.app.mode === 'walk') {
        r.wait = 100 + Math.random() * 140;
        const night = this.game.app.dusk > 0.45;
        this.wonder(night ? 'filante' : Math.random() < 0.5 ? 'montgolfiere' : 'baleine');
      }
      return;
    }
    r.t += dt;
    const long = r.kind === 'filante' ? 2.4 : r.kind === 'baleine' ? 3.4 : 40;
    const k = r.t / long;
    if (r.kind === 'filante') {
      r.streak.visible = true;
      r.streak.position.set(r.from.x + k * 150, 110 - k * 45, r.from.z);
      r.streak.lookAt(r.from.x + (k + 1) * 150, 110 - (k + 1) * 45, r.from.z);
      r.streak.material.opacity = Math.sin(Math.min(1, k) * Math.PI);
    } else if (r.kind === 'montgolfiere') {
      r.balloon.visible = true;
      r.balloon.position.set(r.from.x + k * 160 - 40, 46 + Math.sin(time * 0.6) * 2, r.from.z + k * 90);
    } else {
      r.whale.visible = true;
      r.whale.position.set(LAGOON.x + 6, -9 + Math.sin(Math.min(1, k) * Math.PI) * 15, LAGOON.z - 14 + k * 26);
      r.whale.rotation.x = -0.8 + k * 1.6;
      if ((k < 0.12 || k > 0.86) && Math.random() < 0.8) {
        for (let i = 0; i < 8; i++) this.game.spray.emit(tmp.set(r.whale.position.x, 0.5, r.whale.position.z), dir.set((Math.random() - 0.5) * 9, 5 + Math.random() * 7, (Math.random() - 0.5) * 9), '#dff6ff', 1.2);
      }
    }
    if (k >= 1) {
      r.streak.visible = r.balloon.visible = r.whale.visible = false;
      r.kind = null;
    }
  }

  // ---------- 149. La tombola ----------
  get ticket() {
    let n = Number(this.game.recall('ticket') ?? 0);
    if (!n) { n = 100 + Math.floor(Math.random() * 900); this.game.store('ticket', String(n)); }
    return n;
  }
  drawTombola() {
    const mine = this.ticket;
    const other = () => { let n; do n = 100 + Math.floor(Math.random() * 900); while (n === mine); return n; };
    const win = Math.random() < 0.5;
    this.tombola = { numbers: [other(), other(), win ? mine : other()], step: 0, win };
    const stage = this.ctx.stage;
    const host = this.tombola.host = actor(this.root, stage.x, stage.z - 2.4, Math.PI, 1.12);
    host.group.position.y = stage.y;
    put(host.group, cyl(0.2, 0.22, 0.3, 14), paint('#7c5cd6'), [0, 1.9, 0]);
    this.tombola.prize = put(this.root, ball(0.5, 16, 12), paint('#ff7ab8'), [stage.x + 1.6, stage.y + 0.5, stage.z - 2.4]);
    applyStyle(this.tombola.prize);
  }
  stepTombola(dt, time) {
    const t = this.running.tombola, draw = this.tombola;
    if (t === undefined || !draw) return;
    poses.wave(draw.host, time);
    draw.host.group.position.y = this.ctx.stage.y;
    draw.prize.rotation.y = time;
    const step = Math.min(3, Math.floor(t / 5));
    if (step > draw.step) {
      draw.step = step;
      const n = draw.numbers[step - 1], won = n === this.ticket;
      this.tell(`${['Troisième', 'Deuxième', 'Grand'][step - 1]} lot : le ticket numéro ${n}. ${won ? 'C’est le vôtre, bravo !' : `Le vôtre porte le ${this.ticket}.`}`);
      sound.note(4 + step * 3, 0.2);
      if (won) {
        this.game.confetti.burst(tmp.set(this.ctx.stage.x, 4, this.ctx.stage.z - 3), 120, 8, 0.8);
        sound.cheer();
        this.game.prize('Grande peluche de la tombola', 120);
        // Un nouveau ticket pour la prochaine fois.
        this.game.store('ticket', String(100 + Math.floor(Math.random() * 900)));
      }
    }
    if (t > PROGRAMME[3].long) {
      draw.host.group.removeFromParent();
      draw.prize.removeFromParent();
      this.tombola = null;
      this.stop('tombola');
    }
  }

  // ---------- 112. Les annonces du haut-parleur ----------
  stepAnnounce(dt) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 110 + Math.random() * 70;
    const upcoming = PROGRAMME.map((s) => ({ s, at: this.next[s.id] })).sort((a, b) => a.at - b.at)[0];
    const lines = [
      `Prochain rendez-vous : ${upcoming.s.name.toLowerCase()}, à ${clock(upcoming.at)}.`,
      `Aujourd’hui : ${this.event.name.toLowerCase()}. ${this.event.text}`,
      'Un gant rouge a été retrouvé près du carrousel. Son propriétaire peut le réclamer à la boutique.',
      'Le Marché Gourmand vous propose ses dix spécialités, à l’est de la fête foraine.',
      'Sept médaillons d’or sont cachés dans le parc. Saurez-vous reconstituer la légende ?',
      `Tombola : n’oubliez pas votre ticket numéro ${this.ticket}.`,
    ];
    this.tell(lines[this.said++ % lines.length]);
  }

  update(dt, time) {
    const walking = this.game.app.mode === 'walk';
    this.music = null;
    // Les heures du programme passent même pendant une autre activité.
    const now = new Date();
    for (const s of PROGRAMME) {
      if (now < this.next[s.id]) continue;
      this.next[s.id] = nextStart(s, now, this.every(s));
      if (walking && !this.walkers[0]?.walk.course) this.start(s.id);
    }
    for (const id of Object.keys(this.running)) this.running[id] += dt;
    if (!walking) return;
    this.stepParade(dt, time);
    this.stepBand(dt, time);
    this.stepStreet(dt, time);
    this.stepShow(dt, time);
    this.stepSeason(dt, time);
    this.stepMascot(dt, time);
    this.stepStars(time);
    this.stepAmbient(dt);
    this.stepPhenomena(dt, time);
    this.stepTombola(dt, time);
    this.stepAnnounce(dt);
    const stage = this.ctx.stage;
    stage.live = this.running.concert !== undefined;
    if (stage.live && this.running.concert > PROGRAMME[2].long) this.stop('concert');
    const head = this.paradeHead;
    // La clôture s'entend là d'où on la voit : autour du lagon et depuis le cœur du parc.
    if (this.running.cloture !== undefined && this.here(LAGOON, 150)) this.music = 'finale';
    else if (stage.live && this.here(stage, 45)) this.music = 'neon';
    else if (head && this.here(head, 32)) this.music = 'parade';
    else if (this.band.g.visible && this.here(this.band.at, 14)) this.music = 'parade';
  }
}

// Les lettres du mot final, en points : chaque drone en prend un.
function letters(text, n) {
  const c = document.createElement('canvas');
  c.width = 190;
  c.height = 44;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = '900 40px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 95, 23, 186);
  const data = g.getImageData(0, 0, c.width, c.height).data, points = [];
  for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width; x += 3) if (data[(y * c.width + x) * 4 + 3] > 120) points.push([(x - 95) * 0.3, (22 - y) * 0.3]);
  if (!points.length) points.push([0, 0]);
  return Array.from({ length: n }, (_, i) => points[Math.floor((i * points.length) / n)] ?? points[i % points.length]);
}
