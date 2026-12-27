// Votre stand : on le tient soi-même, derrière le comptoir. Les clients font la queue ; on choisit le
// poste avec le manche, puis chaque gourmandise a son geste : retourner la crêpe au bon moment,
// empiler les boules dans l'ordre, tourner le manche pour la barbe à papa, verser jusqu'au trait.
import { THREE, mat, applyStyle } from '../core.js';
import { paint, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { actor, poses } from '../fete/outils.js';
import { sound } from '../audio.js';
import { freeSpot, addSpot, node } from './outils.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const CUSTOMERS_A_DAY = 8;
const STATIONS = [
  { id: 'crepe', name: 'Crêpes', x: -1.8 },
  { id: 'glace', name: 'Glaces', x: -0.6 },
  { id: 'barbe', name: 'Barbe à papa', x: 0.6 },
  { id: 'limonade', name: 'Limonade', x: 1.8 },
];
const TOPPINGS = ['sucre', 'Nutella', 'confiture']; // dans l'ordre Y, X, B
const FLAVORS = [['fraise', '#ff8fb0'], ['vanille', '#ffe9a8'], ['pistache', '#a8d878']]; // Y, X, B
const WHO = ['Un petit garçon', 'Une dame au chapeau', 'Un grand-père', 'Une musicienne', 'Un marin', 'Une cycliste', 'Une jeune fille', 'Un monsieur pressé'];

function order() {
  const type = pick(STATIONS).id;
  if (type === 'crepe') {
    const topping = Math.floor(Math.random() * 3);
    return { type, topping, text: `Une crêpe ${['au sucre', 'au Nutella', 'à la confiture'][topping]}` };
  }
  if (type === 'glace') {
    const scoops = Array.from({ length: Math.random() < 0.6 ? 2 : 3 }, () => Math.floor(Math.random() * 3));
    return { type, scoops, text: `Une glace : ${scoops.map((i) => FLAVORS[i][0]).join(', puis ')}` };
  }
  if (type === 'barbe') {
    const big = Math.random() < 0.5;
    return { type, turns: big ? 6 : 3, text: big ? 'Une grande barbe à papa' : 'Une petite barbe à papa' };
  }
  const full = Math.random() < 0.5;
  return { type, level: full ? 0.85 : 0.5, text: full ? 'Une limonade bien pleine' : 'Un demi-verre de limonade' };
}

export class Echoppe {
  constructor(envie, parent) {
    this.envie = envie;
    this.park = envie.park ?? envie.game.park;
    this.shift = null;
    this.build(parent);
  }

  build(parent) {
    const [x, z] = freeSpot(this.park, -44, 14, 3.4, 40);
    const ry = Math.atan2(-x, -z);
    this.at = { x, z, ry };
    const still = group(parent, x, 0, z, ry);
    this.stage = group(parent, x, 0, z, ry);
    const red = paint('#e2475f', { rough: 0.6 }), cream = paint('#fff2dc', { rough: 0.7 }), wood = paint('#9a6a3c', { rough: 0.9 });
    // Le comptoir, rayé sur le devant.
    for (let i = 0; i < 12; i++) put(still, box(0.46, 0.92, 0.56, 0.02), i % 2 ? red : cream, [-2.53 + i * 0.46, 0.46, 0.35]);
    put(still, box(5.75, 0.09, 0.8, 0.03), wood, [0, 0.97, 0.35]);
    for (const side of [-1, 1]) {
      put(still, cyl(0.07, 0.08, 3.5, 10), cream, [side * 2.85, 1.75, 0.62]);
      put(still, ball(0.14, 10, 8), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [side * 2.85, 3.55, 0.62]);
    }
    for (let i = 0; i < 12; i++) put(still, cone(0.25, 0.42, 3), i % 2 ? red : cream, [-2.53 + i * 0.46, 3.05, 0.62], [Math.PI, 0, 0], [1, 1, 0.2]);
    const sign = board('Votre stand', '#e2475f', 3.4, 0.72);
    sign.position.set(0, 3.62, 0.66);
    still.add(sign);
    // La plancha.
    put(still, cyl(0.42, 0.46, 0.1, 24), paint('#2b2b35', { rough: 0.4, metal: 0.6 }), [STATIONS[0].x, 1.06, 0.3]);
    // Les bacs de glace et les cornets.
    FLAVORS.forEach(([, color], i) => {
      put(still, box(0.3, 0.14, 0.3, 0.02), paint('#d5dae4', { rough: 0.3, metal: 0.7 }), [STATIONS[1].x - 0.34 + i * 0.34, 1.08, 0.52]);
      put(still, ball(0.13, 10, 8), paint(color, { rough: 0.8 }), [STATIONS[1].x - 0.34 + i * 0.34, 1.13, 0.52], null, [1, 0.6, 1]);
    });
    // La cuve à barbe à papa.
    put(still, cyl(0.45, 0.34, 0.28, 24), paint('#8fd8ff', { rough: 0.3, metal: 0.4 }), [STATIONS[2].x, 1.15, 0.32]);
    put(still, ring(0.45, 0.03, 28), cream, [STATIONS[2].x, 1.29, 0.32]);
    // La fontaine à limonade.
    put(still, cyl(0.22, 0.22, 0.5, 16), mat('#ffe66b', { rough: 0.15, opacity: 0.75, transparent: true }), [STATIONS[3].x, 1.42, 0.58]);
    put(still, cyl(0.24, 0.24, 0.08, 16), red, [STATIONS[3].x, 1.71, 0.58]);
    put(still, box(0.07, 0.07, 0.24, 0.02), paint('#d5dae4', { rough: 0.2, metal: 0.85 }), [STATIONS[3].x, 1.34, 0.34]);

    // Ce qui bouge : la crêpe, le cornet, le nuage de sucre, le verre.
    const live = this.stage;
    this.crepe = put(live, cyl(0.34, 0.34, 0.035, 28), paint('#f6dfa6'), [STATIONS[0].x, 1.13, 0.3]);
    this.spread = put(live, cyl(0.24, 0.24, 0.012, 24), paint('#5a2f16'), [STATIONS[0].x, 1.155, 0.3]);
    this.cornet = group(live, STATIONS[1].x, 1.02, 0.2);
    this.cornet.scale.setScalar(1.35);
    put(this.cornet, cone(0.12, 0.34, 12), paint('#d9a05a', { rough: 0.9 }), [0, 0.17, 0], [Math.PI, 0, 0]);
    this.scoops = [0, 1, 2].map((i) => put(this.cornet, ball(0.135, 14, 10), paint('#ffe9a8'), [0, 0.42 + i * 0.2, 0]));
    this.cotton = group(live, STATIONS[2].x, 1.3, 0.32);
    put(this.cotton, cyl(0.018, 0.018, 0.5, 6), paint('#f7ecd0'), [0, 0.1, 0]);
    this.puff = group(this.cotton, 0, 0.42, 0);
    for (const [dx, dy, dz, r] of [[0, 0, 0, 0.24], [0.17, 0.05, 0, 0.17], [-0.16, 0.08, 0.04, 0.17], [0.03, 0.18, -0.05, 0.18], [0, -0.04, 0.16, 0.16], [-0.04, 0.02, -0.17, 0.16]]) put(this.puff, ball(r, 12, 10), paint('#ff9ac0', { rough: 1 }), [dx, dy, dz]);
    this.glass = group(live, STATIONS[3].x, 1.02, 0.12);
    this.glass.scale.setScalar(1.5);
    put(this.glass, cyl(0.13, 0.1, 0.36, 18), mat('#e8f6ff', { rough: 0.05, opacity: 0.35, transparent: true }), [0, 0.18, 0]);
    this.juice = put(this.glass, cyl(0.115, 0.092, 1, 16), paint('#ffd23f', { rough: 0.2 }), [0, 0.02, 0]);
    this.mark = put(this.glass, ring(0.135, 0.012, 22), paint('#e2475f', { glow: [0.6, 1.4] }), [0, 0.2, 0]);
    // La marque du poste choisi.
    this.cursor = put(live, cone(0.14, 0.26, 4), paint('#ffd23f', { glow: [0.8, 1.8] }), [0, 2.05, 0.35], [Math.PI, 0, 0]);
    this.served = put(live, ball(0.16, 12, 9), paint('#ff9ac0'), [0, 1.2, 0.6]);
    applyStyle(parent);

    // Les trois places de la file.
    this.queue = [0, 1, 2].map((i) => {
      const who = actor(live, 7 + i, 3, 0, 0.95 + (i % 2) * 0.07);
      who.group.visible = false;
      return { who, x: 7 + i, z: 3, goal: null, seat: i };
    });
    this.leaving = [];
    // Le comptoir ne se traverse pas.
    const c = Math.cos(ry), s = Math.sin(ry), world = (lx, lz) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
    const solids = [];
    for (let lx = -2.7; lx <= 2.71; lx += 0.45) solids.push({ ...world(lx, 0.35), r: 0.34 });
    for (const side of [-1, 1]) solids.push({ ...world(side * 2.85, 0.62), r: 0.12 });
    this.envie.game.walk.solids.push(...solids);
    this.world = world;
    const door = world(0, 1.9);
    addSpot(this.park, door.x, door.z, 'Tenir votre stand', 'Ouvrir', () => this.open(), 1.6);
    this.idle();
  }

  idle() {
    this.crepe.visible = this.spread.visible = this.cornet.visible = this.cotton.visible = this.glass.visible = this.cursor.visible = this.served.visible = false;
    for (const q of this.queue) q.who.group.visible = false;
  }

  panel() {
    if (this.box) return this.box;
    const box = node('div', 'echoppe-panel');
    box.setAttribute('role', 'status');
    this.ui = { order: node('p', 'commande'), hint: node('p', 'geste'), bar: node('span', 'jauge'), zone: node('i', 'zone'), fill: node('i', 'niveau'), wait: node('span', 'patience'), left: node('i'), stats: node('p', 'note') };
    this.ui.bar.append(this.ui.zone, this.ui.fill);
    this.ui.wait.append(this.ui.left);
    box.append(this.ui.order, this.ui.wait, this.ui.hint, this.ui.bar, this.ui.stats);
    document.body.append(box);
    return (this.box = box);
  }

  open() {
    if (this.shift) return;
    this.envie.close();
    const walk = this.envie.game.walk;
    const stance = {
      kind: 'vendor', a: 'Préparer', labels: ['', '', 'Fermer le stand'], busy: 0,
      drive: (dt, input, w) => this.work(dt, input, w),
    };
    walk.stance = stance;
    walk.facing = this.at.ry;
    walk.camYaw = this.at.ry + Math.PI;
    walk.camPitch = 0.36;
    walk.indoor = { dist: 4.4, pitch: 0.6, by: 'echoppe' };
    this.shift = { walk, stance, served: 0, left: CUSTOMERS_A_DAY, waiting: CUSTOMERS_A_DAY, lost: 0, tips: 0, combo: 0, station: 1, phase: 'choose', nudge: 0, was: true, people: [] };
    for (const q of this.queue) Object.assign(q, { x: 6 + q.seat * 1.2, z: 2.8 + q.seat * 0.5, order: null });
    for (const q of this.queue) this.arrive(q);
    this.panel().hidden = false;
    document.body.classList.add('vendeur');
    this.place(walk);
    this.say('Le stand est ouvert. Manche : choisir le poste. A : préparer.');
  }

  say(text) {
    this.envie.game.toast(text);
  }

  arrive(q) {
    const shift = this.shift;
    if (shift.waiting <= 0) {
      q.order = null;
      q.who.group.visible = false;
      return;
    }
    shift.waiting--;
    q.order = order();
    q.name = pick(WHO);
    q.limit = q.patience = Math.max(16, 32 - shift.served * 1.4 - (this.envie.data.shopBest ?? 0) * 0.3);
    q.who.group.visible = true;
  }

  // Le premier de la file : celui qui attend depuis le plus longtemps.
  front() {
    return this.queue.filter((q) => q.order).sort((a, b) => a.seat - b.seat)[0] ?? null;
  }

  place(walk) {
    const shift = this.shift, p = this.world(STATIONS[shift.station].x + 0.66, -0.36);
    walk.pos.set(p.x, 0, p.z);
  }

  work(dt, input, walk) {
    const shift = this.shift;
    if (!shift) return;
    const press = input.jump && !shift.was;
    shift.was = input.jump;
    const act = input.act;
    walk.facing = this.at.ry;
    this.place(walk);
    const q = this.front();
    if (!q) return;
    const want = q.order;
    if (shift.phase === 'choose') {
      shift.nudge = Math.max(0, shift.nudge - dt);
      if (Math.abs(input.mx) < 0.3) shift.nudge = 0;
      else if (!shift.nudge) {
        // Derrière le comptoir, la droite de l'écran est le côté des abscisses négatives.
        shift.station = Math.max(0, Math.min(3, shift.station - Math.sign(input.mx)));
        shift.nudge = 0.28;
        sound.click(1.1);
      }
      if (act === 2) return this.close('Vous fermez le stand.');
      if (!press) return;
      const id = STATIONS[shift.station].id;
      if (id !== want.type) return this.fail('Ce n’est pas ce qui est commandé.', 3, false);
      shift.quality = [];
      if (id === 'crepe') Object.assign(shift, { phase: 'cook', side: 0, t: 0 });
      else if (id === 'glace') Object.assign(shift, { phase: 'scoops', added: [] });
      else if (id === 'barbe') Object.assign(shift, { phase: 'spin', turns: 0, angle: null });
      else Object.assign(shift, { phase: 'fill', level: 0, armed: false, pouring: false });
      sound.click(1.4);
      return;
    }
    if (shift.phase === 'cook') {
      if (act === 2) return void (shift.phase = 'choose');
      shift.t += dt * 0.42;
      if (shift.flip > 0) shift.flip -= dt;
      if (Math.floor(shift.t * 12) !== Math.floor((shift.t - dt * 0.42) * 12)) sound.hiss(0.08, { freq: 5200, gain: 0.05 });
      if (shift.t > 1.15) {
        this.fail('Brûlée ! On recommence.', 2);
        Object.assign(shift, { side: 0, t: 0, phase: 'cook' });
        return;
      }
      if (!press) return;
      if (shift.t < 0.45) return this.say('Pas encore cuite.');
      shift.quality.push(shift.t >= 0.6 && shift.t <= 0.85 ? 1 : 0.6);
      shift.flip = 0.35;
      sound.note(7 + shift.side * 3, 0.14);
      if (shift.side === 0) Object.assign(shift, { side: 1, t: 0 });
      else shift.phase = 'topping';
      return;
    }
    if (shift.phase === 'topping') {
      if (act === null || act === undefined) return;
      if (act !== want.topping) return this.fail(`Ce n’est pas la bonne garniture.`, 2);
      shift.topping = act;
      return this.serve(q);
    }
    if (shift.phase === 'scoops') {
      if (act === null || act === undefined) return;
      if (act !== want.scoops[shift.added.length]) {
        this.fail('Mauvais parfum : le cornet est à refaire.', 3);
        shift.added = [];
        return;
      }
      shift.added.push(act);
      sound.note(6 + shift.added.length * 2, 0.16);
      if (shift.added.length === want.scoops.length) {
        shift.quality.push(1);
        return this.serve(q);
      }
      return;
    }
    if (shift.phase === 'spin') {
      if (act === 2) return void (shift.phase = 'choose');
      if (Math.hypot(input.mx, input.my) > 0.5) {
        const angle = Math.atan2(input.my, input.mx);
        // On garde le dernier cap, même manche relâché : au clavier, les flèches se suivent une à une.
        const swept = shift.angle === null ? 0 : Math.abs(wrap(angle - shift.angle));
        if (swept > 0 && swept < 2.4) {
          const before = shift.turns;
          shift.turns += swept / (Math.PI * 2);
          if (Math.floor(shift.turns * 2) !== Math.floor(before * 2)) sound.hiss(0.15, { freq: 1500 + shift.turns * 200, gain: 0.08 });
        }
        shift.angle = angle;
      }
      if (shift.turns > want.turns + 2) {
        this.fail('Beaucoup trop grosse : elle s’envole.', 2);
        shift.turns = 0;
        return;
      }
      if (!press) return;
      if (shift.turns < want.turns - 0.8) return this.say('Encore un peu de sucre.');
      shift.quality.push(Math.abs(shift.turns - want.turns) < 0.6 ? 1 : 0.6);
      return this.serve(q);
    }
    if (shift.phase === 'fill') {
      if (act === 2) return void (shift.phase = 'choose');
      if (!input.held) shift.armed = true;
      if (input.held && shift.armed) {
        shift.pouring = true;
        shift.level += dt * 0.45;
        if (Math.floor(shift.level * 25) !== Math.floor((shift.level - dt * 0.45) * 25)) sound.hiss(0.06, { freq: 900 + shift.level * 1800, gain: 0.07 });
        if (shift.level > 1.02) {
          this.fail('Ça déborde ! On recommence.', 2);
          Object.assign(shift, { level: 0, armed: false, pouring: false });
        }
        return;
      }
      if (!shift.pouring) return;
      shift.pouring = false;
      const gap = shift.level - want.level;
      if (gap < -0.1) return this.say('Pas assez : continuez à verser.');
      if (gap > 0.11) {
        this.fail('Trop rempli : on recommence.', 2);
        shift.level = 0;
        return;
      }
      shift.quality.push(Math.abs(gap) < 0.05 ? 1 : 0.6);
      return this.serve(q);
    }
  }

  fail(text, seconds, breakCombo = true) {
    const q = this.front();
    if (q) q.patience -= seconds;
    if (breakCombo) this.shift.combo = 0;
    sound.tone(220, 0.2, { type: 'square', gain: 0.07 });
    this.say(text);
  }

  serve(q) {
    const shift = this.shift;
    const quality = shift.quality.length ? shift.quality.reduce((a, b) => a + b, 0) / shift.quality.length : 1;
    shift.combo = quality === 1 ? shift.combo + 1 : 0;
    const tip = Math.max(1, Math.round(quality * (1 + (Math.max(0, q.patience) / q.limit) * 3)) + Math.min(3, Math.max(0, shift.combo - 1)));
    shift.tips += tip;
    shift.served++;
    this.envie.give(tip);
    this.envie.add('clients');
    sound.note(12 + shift.served, 0.2);
    sound.voice?.('youpi', 0.9 + Math.random() * 0.6, 0.15, 0.6);
    this.say(`${quality === 1 ? 'Parfait' : 'Bien'} ! ${tip} jeton${tip > 1 ? 's' : ''} de pourboire.${shift.combo > 1 ? ` Série de ${shift.combo}.` : ''}`);
    const colors = { crepe: '#e9bd62', glace: FLAVORS[q.order.scoops?.[0] ?? 1][1], barbe: '#ff9ac0', limonade: '#ffd23f' };
    this.served.userData.pair = paint(colors[q.order.type]);
    applyStyle(this.served);
    this.fly = { from: STATIONS[shift.station].x, to: q, t: 0 };
    this.depart(q, true);
    shift.phase = 'choose';
  }

  depart(q, happy) {
    const shift = this.shift;
    shift.left--;
    if (!happy) shift.lost++;
    this.leaving.push({ who: q.who, x: q.x, z: q.z, t: 0, happy });
    // Les autres avancent ; un nouveau venu prend la dernière place.
    const who = actor(this.stage, 7, 3.4, 0, 0.92 + Math.random() * 0.14);
    who.group.visible = false;
    const line = this.queue.filter((o) => o !== q && o.order).sort((a, b) => a.seat - b.seat);
    const next = { who, x: 7, z: 3.4, order: null, seat: line.length };
    line.forEach((o, i) => (o.seat = i));
    this.queue = [...line, next];
    this.arrive(next);
    if (shift.left <= 0) this.end();
  }

  end() {
    const shift = this.shift, data = this.envie.data;
    const summary = `${shift.served} clients servis sur ${CUSTOMERS_A_DAY}, ${shift.tips} jetons de pourboires.`;
    const record = shift.served > (data.shopBest ?? 0);
    if (record) {
      data.shopBest = shift.served;
      this.envie.touch();
    }
    this.close();
    sound.cheer();
    this.envie.show('Fin du service', record ? `${summary} C’est votre record.` : summary, [
      { label: 'Ouvrir à nouveau', sub: 'Huit autres clients', run: () => { this.envie.close(); this.open(); } },
      { label: 'Fermer le stand', sub: 'Retourner à la fête', run: () => this.envie.close() },
    ]);
  }

  close(message) {
    const shift = this.shift;
    if (!shift) return;
    this.shift = null;
    const walk = shift.walk;
    if (walk.stance === shift.stance) {
      walk.stance = null;
      const p = this.world(0, 2.3);
      walk.pos.set(p.x, 0, p.z);
    }
    if (walk.indoor?.by === 'echoppe') walk.indoor = null;
    if (this.box) this.box.hidden = true;
    document.body.classList.remove('vendeur');
    for (const l of this.leaving) l.who.group.visible = false;
    this.leaving.length = 0;
    this.fly = null;
    this.idle();
    if (message) this.say(message);
  }

  // Les personnages marchent vers leur place.
  walkTo(q, x, z, dt, time, speed = 2.4) {
    const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz);
    if (d > 0.05) {
      const step = Math.min(d, speed * dt);
      q.x += (dx / d) * step;
      q.z += (dz / d) * step;
      q.who.group.rotation.y = Math.atan2(dx, dz);
      poses.march(q.who, time);
    } else {
      q.who.group.rotation.y = Math.PI;
      poses.stand(q.who);
    }
    q.who.group.position.set(q.x, q.who.group.position.y, q.z);
    return d <= 0.05;
  }

  update(dt, time) {
    const shift = this.shift;
    if (!shift) return;
    if (shift.walk.stance !== shift.stance) return this.close();
    const paused = this.envie.game.fete().screen.isOpen;
    const q = this.front();
    for (const o of this.queue) {
      if (!o.order) continue;
      // Le premier vient à la hauteur du poste où l'on travaille, les autres suivent.
      this.walkTo(o, STATIONS[shift.station].x - 0.35 - o.seat * 0.45, 1.35 + o.seat * 1.05, dt, time);
      if (!paused) o.patience -= dt * (o === q ? 1 : 0.3);
      if (o === q && o.patience < o.limit * 0.3) poses.wave(o.who, time * 1.8);
    }
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const l = this.leaving[i];
      l.t += dt;
      this.walkTo(l, -7, 3, dt, time, 3);
      if (l.happy && l.t < 1) poses.wave(l.who, time * 2);
      if (l.t > 4) {
        l.who.group.visible = false;
        l.who.group.removeFromParent();
        this.leaving.splice(i, 1);
      }
    }
    if (q && q.patience <= 0 && !paused) {
      shift.combo = 0;
      sound.tone(200, 0.3, { type: 'sawtooth', gain: 0.06, to: 120 });
      this.say('Trop d’attente : le client s’en va.');
      this.depart(q, false);
      if (!this.shift) return;
      shift.phase = 'choose';
    }
    this.draw(dt, time);
  }

  draw(dt, time) {
    const shift = this.shift, q = this.front(), stance = shift.stance, phase = shift.phase;
    const want = q?.order;
    this.cursor.visible = phase === 'choose';
    this.cursor.position.set(STATIONS[shift.station].x, 1.85 + Math.sin(time * 6) * 0.08, 0.35);
    this.cursor.rotation.y = time * 2.5;
    this.crepe.visible = phase === 'cook' || phase === 'topping';
    if (this.crepe.visible) {
      const t = phase === 'topping' ? 0.75 : shift.t;
      const color = t > 1 ? '#4a2c14' : t > 0.6 ? '#e9bd62' : '#f6dfa6';
      const pair = paint(color);
      this.crepe.userData.pair = pair;
      applyStyle(this.crepe);
      const flip = Math.max(0, shift.flip ?? 0) / 0.35;
      this.crepe.position.y = 1.13 + Math.sin(flip * Math.PI) * 0.55;
      this.crepe.rotation.x = flip * Math.PI;
    }
    this.spread.visible = false;
    this.cornet.visible = phase === 'scoops';
    if (this.cornet.visible) {
      this.scoops.forEach((s, i) => {
        s.visible = i < shift.added.length;
        if (!s.visible) return;
        s.userData.pair = paint(FLAVORS[shift.added[i]][1]);
        applyStyle(s);
      });
    }
    this.cotton.visible = phase === 'spin';
    if (this.cotton.visible) {
      this.puff.scale.setScalar(0.15 + Math.min(1.5, shift.turns / 5));
      this.cotton.rotation.y = shift.turns * Math.PI * 2;
    }
    this.glass.visible = phase === 'fill';
    if (this.glass.visible) {
      this.juice.scale.y = Math.max(0.01, Math.min(1, shift.level) * 0.32);
      this.juice.position.y = 0.02 + this.juice.scale.y / 2;
      this.mark.position.y = 0.02 + want.level * 0.32;
    }
    if (this.fly) {
      const f = this.fly;
      f.t += dt * 2.2;
      this.served.visible = f.t < 1;
      this.served.position.set(f.from + (f.to.x - f.from) * f.t, 1.25 + Math.sin(f.t * Math.PI) * 0.9, 0.3 + (f.to.z - 0.3) * f.t);
      if (f.t >= 1) this.fly = null;
    }
    // Les boutons disent ce qu'ils font, à chaque étape.
    stance.a = { choose: 'Préparer', cook: 'Retourner', spin: 'C’est prêt', fill: 'Maintenir : verser' }[phase] ?? 'Choisir';
    stance.labels = phase === 'topping' ? ['Sucre', 'Nutella', 'Confiture'] : phase === 'scoops' ? ['Fraise', 'Vanille', 'Pistache'] : ['—', '—', phase === 'choose' ? 'Fermer le stand' : 'Jeter'];
    stance.busy = phase === 'choose' ? 0 : 1;
    if (!q) return;
    const ui = this.ui;
    ui.order.textContent = `${q.name} : « ${want.text}, s’il vous plaît. »`;
    ui.left.style.width = `${Math.max(0, (q.patience / q.limit) * 100)}%`;
    ui.wait.classList.toggle('presse', q.patience < q.limit * 0.3);
    ui.hint.textContent = {
      choose: `Manche : choisir le poste (${STATIONS[shift.station].name}). A : préparer.`,
      cook: `Retournez la crêpe avec A quand l’aiguille est dans le doré (face ${shift.side + 1} sur 2).`,
      topping: 'La garniture : Y sucre, X Nutella, B confiture.',
      scoops: `Les boules dans l’ordre : Y fraise, X vanille, B pistache (${shift.added?.length ?? 0} sur ${want.scoops?.length ?? 0}).`,
      spin: `Tournez le manche en rond pour filer le sucre (${Math.min(9, shift.turns ?? 0).toFixed(1).replace('.', ',')} tours sur ${want.turns}), puis A.`,
      fill: 'Maintenez A pour verser, lâchez au niveau du trait.',
    }[phase];
    const gauge = phase === 'cook' ? [shift.t / 1.15, 0.6 / 1.15, 0.85 / 1.15] : phase === 'spin' ? [shift.turns / (want.turns + 2), (want.turns - 0.6) / (want.turns + 2), (want.turns + 0.6) / (want.turns + 2)]
      : phase === 'fill' ? [shift.level, want.level - 0.1, want.level + 0.11] : null;
    ui.bar.hidden = !gauge;
    if (gauge) {
      ui.fill.style.width = `${Math.min(100, gauge[0] * 100)}%`;
      ui.zone.style.left = `${gauge[1] * 100}%`;
      ui.zone.style.width = `${(gauge[2] - gauge[1]) * 100}%`;
    }
    ui.stats.textContent = `Servis : ${shift.served}. Restent : ${shift.left}. Pourboires : ${shift.tips} jetons.`;
  }
}
