// Les gestes à deux : avec l'autre joueur ou avec la personne qui vous accompagne.
// Câlin et épaules, jeux de mains, danses : chacun se place face à l'autre,
// puis les deux personnages s'animent ensemble.
import { THREE, mat, mesh } from './core.js';
import { sound } from './audio.js';
import { HIP } from './humanoid.js';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const TAU = Math.PI * 2;
const bell = (k) => Math.sin(clamp(k, 0, 1) * Math.PI);
const env = (k, rise = 0.15, fall = 0.15) => clamp(Math.min(k / rise, (1 - k) / fall), 0, 1);
const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const tmp = new THREE.Vector3(), up = new THREE.Vector3();
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Les poses du jeu du miroir : main gauche (L), main droite (R), buste penché ou genoux pliés.
const MIRROR = [
  { L: [-0.42, 1.9, 0.1], R: [0.42, 1.9, 0.1] },
  { L: [-0.74, 1.4, 0.05], R: [0.27, 0.86, 0.05] },
  { L: [-0.27, 0.86, 0.05], R: [0.4, 1.95, 0.08] },
  { L: [-0.3, 1.0, 0.3], R: [0.2, 1.75, 0.25], tilt: 0.3 },
  { L: [-0.45, 1.15, 0.4], R: [0.45, 1.15, 0.4], squat: 0.2 },
  { L: [-0.16, 1.68, 0.1], R: [0.16, 1.68, 0.1] },
  { L: [-0.74, 1.4, 0.05], R: [0.74, 1.4, 0.05], tilt: -0.25 },
];
const SIGNS = ['Pierre', 'Feuille', 'Ciseaux'];
const BEATS = ['la pierre casse les ciseaux', 'la feuille enveloppe la pierre', 'les ciseaux coupent la feuille'];

// « gap » : l'écart entre les deux, en mètres du parc. « pose » : le personnage « role » (0 : qui propose).
export const DUOS = {
  calin: {
    name: 'Câlin', time: 3.4, gap: 0.46, points: 60,
    pose(h, s, a) {
      // Un bras autour de la taille, l'autre par-dessus l'épaule, et les têtes côte à côte.
      const e = env(a.k, 0.2, 0.2), sway = Math.sin(a.t * 3) * 0.05 * e;
      h.posture(HIP, 0.02 * e, 0.08 * e, 0, sway);
      h.hand(0, lerp(-0.27, -0.12, e), lerp(0.86, 1.12, e), lerp(0.05, 0.52, e));
      h.hand(1, lerp(0.27, 0.08, e), lerp(0.86, 1.43, e), lerp(0.05, 0.46, e));
      h.neck.rotation.z += 0.24 * e;
    },
    tick(duo, s) {
      // Des petits cœurs roses au-dessus des deux têtes.
      if ((s.beat -= s.dt) > 0 || s.t > 2.8) return;
      s.beat = 0.16;
      duo.spark(s, '#ff5c9d');
    },
  },
  check: {
    name: 'Check secret', time: 3.5, gap: 0.78, points: 80,
    sounds: [0.4, 1.05, 1.65, 3.05],
    pose(h, s, a) {
      const t = a.t;
      if (t < 0.75) {
        const e = bell(t / 0.75);
        h.hand(1, lerp(0.27, 0.03, e), lerp(0.86, 1.76, e), lerp(0.05, 0.34, e));
      } else if (t < 1.35) {
        const e = bell((t - 0.75) / 0.6);
        h.posture(HIP - 0.08 * e, 0, 0.12 * e);
        h.hand(1, lerp(0.27, 0.03, e), lerp(0.86, 0.95, e), lerp(0.05, 0.38, e));
      } else if (t < 1.95) {
        const e = bell((t - 1.35) / 0.6);
        h.hand(1, lerp(0.27, 0.04, e), lerp(0.86, 1.3, e), lerp(0.05, 0.36, e));
        h.fist(1, true);
      } else if (t < 2.65) {
        const k = (t - 1.95) / 0.7;
        s.move.ry = smooth(k) * TAU;
        for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * 0.6, 1.2, 0.05);
      } else {
        const e = bell((t - 2.65) / 0.85);
        h.posture(HIP - 0.05 * e, 0, 0, 0, 0.32 * e);
        for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * lerp(0.27, 0.45, e), lerp(0.86, 1.9, e), 0.08);
      }
    },
  },
  chifoumi: {
    name: 'Pierre-feuille-ciseaux', time: 4.6, gap: 1, points: 40,
    sounds: [0.4, 1.2, 2, 2.4],
    pose(h, s, a, role) {
      const t = a.t;
      if (t < 2.4) {
        // On secoue le poing : une, deux, trois !
        const lift = Math.abs(Math.sin((t * Math.PI) / 0.8));
        h.posture(HIP - (1 - lift) * 0.03);
        h.hand(1, 0.14, 1.08 + lift * 0.42, 0.34);
        h.fist(1, true);
        return;
      }
      const sign = a.duo.session.signs[role];
      if (sign === 0) {
        h.hand(1, 0.08, 1.18, 0.5);
        h.fist(1, true);
      } else if (sign === 1) {
        h.hand(1, 0.06, 1.62, 0.4);
      } else {
        // Les ciseaux : les deux avant-bras croisés comme deux lames.
        h.hand(0, 0.2, 1.42, 0.42);
        h.hand(1, -0.2, 1.08, 0.46);
      }
    },
  },
  ronde: {
    name: 'Ronde', time: 7, gap: 0.95, points: 120, turn: 1.7,
    pose(h, s, a) {
      const e = env(a.k, 0.1, 0.1), step = a.t * 6.4;
      h.posture(HIP - (0.02 + Math.abs(Math.sin(step)) * 0.05) * e, 0, -0.06 * e);
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1, hop = Math.max(0, Math.sin(step + i * Math.PI));
        h.foot(i, side * (0.13 + hop * 0.12 * e), hop * 0.11 * e, 0);
        h.hand(i, side * lerp(0.27, 0.23, e), lerp(0.86, 1.14, e), lerp(0.05, 0.38, e));
      }
    },
  },
  miroir: {
    name: 'Danse miroir', time: 7.2, gap: 1.5, points: 120,
    pose(h, s, a, role) {
      // Qui imite réagit avec un léger retard, et reproduit le geste comme dans une glace.
      const t = Math.max(0, a.t - (role ? 0.12 : 0)), n = Math.floor(t / 0.9), seq = a.duo.session.seq;
      const now = MIRROR[seq[n % seq.length]], was = n ? MIRROR[seq[(n - 1) % seq.length]] : { L: [-0.27, 0.86, 0.05], R: [0.27, 0.86, 0.05] };
      const u = smooth((t % 0.9) / 0.3), e = env(a.k, 0.05, 0.08);
      const hands = (p) => (role ? [[-p.R[0], p.R[1], p.R[2]], [-p.L[0], p.L[1], p.L[2]]] : [p.L, p.R]);
      const from = hands(was), to = hands(now), tilt = lerp(was.tilt ?? 0, now.tilt ?? 0, u) * (role ? -1 : 1) * e;
      h.posture(HIP - lerp(was.squat ?? 0, now.squat ?? 0, u) * e, 0, 0, 0, tilt);
      for (let i = 0; i < 2; i++) h.hand(i, lerp(from[i][0], to[i][0], u), lerp(from[i][1], to[i][1], u), lerp(from[i][2], to[i][2], u));
    },
    sounds: [0.05, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4, 6.3],
  },
};

export class DuoGestes {
  constructor(gestes) {
    this.g = gestes;
    this.now = []; // les gestes en cours
    this.chat = null; // la partie de chat perché
  }

  get players() { return this.g.walkers; }
  get api() { return this.g.api; }

  // ---------- Qui est là ----------
  // Un joueur, vu comme partenaire.
  walker(p) {
    const w = p.walk;
    return {
      p, walk: w, name: `le joueur ${p.n}`, label: `Joueur ${p.n}`, at: w.pos,
      face: (a) => (w.facing = a),
      play: (duo, time) => {
        w.stance = null;
        w.hero.fall = null;
        w.hero.act = { id: 'duo', name: 'À deux', time, t: 0, points: 0, duo };
      },
      playing: () => w.hero.act?.id === 'duo',
      stop: () => { if (w.hero.act?.id === 'duo') w.hero.act = null; },
      moved: () => Math.hypot(p.input.mx, p.input.my) > 0.6 || p.input.jump,
      here: () => this.g.free(p) && w.stance?.kind !== 'swim',
    };
  }
  // La personne qui vous accompagne.
  mate(f) {
    const at = f.body.group.position;
    return {
      f, name: f.name, label: f.name, at,
      face: (a) => { f.facing = a; f.body.group.rotation.y = a; },
      play: (duo, time) => (f.duo = { t: 0, time, duo }),
      playing: () => Boolean(f.duo),
      stop: () => (f.duo = null),
      moved: () => false,
      here: () => this.g.companions.includes(f) && f.leaving === undefined && !f.perch && f.body.group.visible,
    };
  }
  // Avec qui : l'autre joueur s'il est près et libre, sinon la personne qui vous accompagne,
  // sinon le passant qui se trouve là.
  partnerOf(p) {
    const o = this.players[2 - p.n];
    if (o && o !== p && this.g.free(o) && o.walk.stance?.kind !== 'swim' && far(o.walk.pos, p.walk.pos) < 4.5) return this.walker(o);
    const f = this.g.mateOf(p);
    if (f) return !f.perch && f.body.group.visible ? this.mate(f) : null;
    const near = this.g.passerbyNear(p);
    return near ? { stranger: near, name: 'le passant', label: 'Le passant', at: near.at } : null;
  }
  // Le passant accepte : il devient votre partenaire.
  resolve(p) {
    const b = this.partnerOf(p);
    if (!b?.stranger) return b;
    const f = this.g.recruit(p, b.stranger);
    return f ? this.mate(f) : null;
  }
  // Celui-ci s'en va : on arrête ce qu'on faisait avec lui.
  drop(f) {
    const s = this.sessionOf({ f });
    if (s) this.end(s);
    if (this.chat?.players.some((x) => x.f === f)) this.endChat(true);
  }
  who(p) {
    const b = this.partnerOf(p);
    return b ? `avec ${b.name}` : null;
  }
  sessionOf(who) { return this.now.find((s) => [s.a, s.b].some((x) => (who.p && x.p === who.p) || (who.f && x.f === who.f))); }

  // ---------- La roue ----------
  items(p) {
    const b = this.partnerOf(p), ready = Boolean(b) && this.g.free(p) && p.walk.stance?.kind !== 'swim';
    const sub = ready ? `avec ${b.name}` : 'approchez-vous ou appelez un ami';
    const item = (id, label = DUOS[id].name) => ({ label, sub, disabled: !ready, run: () => this.start(p, id) });
    const carried = this.carried(p);
    const shoulders = carried
      ? { label: carried.over ? 'Descendre des épaules' : 'Faire descendre', sub: carried.with, run: () => this.setDown(p) }
      : { label: 'Porter sur les épaules', sub, disabled: !ready, run: () => this.carry(p) };
    return [
      { label: 'Câlins', sub: 'à deux', items: [item('calin', 'Faire un câlin'), shoulders] },
      { label: 'Jeux à deux', sub: 'jeux de mains', items: [
        item('check'), item('chifoumi'),
        this.chat
          ? { label: 'Arrêter le chat perché', run: () => this.endChat() }
          : { label: 'Chat perché', sub, disabled: !ready, run: () => this.startChat(p) },
        { label: 'Tape là', disabled: !this.g.free(p), run: () => this.g.highFive(p) },
      ] },
      { label: 'Danses à deux', sub: 'valse, ronde, miroir', items: [
        { label: 'Valse', sub, disabled: !ready, run: () => { const x = this.resolve(p); if (x) this.g.danceTogether(p, x.p ?? null); } },
        item('ronde'), item('miroir'),
      ] },
    ];
  }

  // ---------- Un geste chronométré ----------
  start(p, id) {
    const a = this.walker(p), def = DUOS[id];
    const b = this.g.free(p) ? this.resolve(p) : null;
    if (!b) return void this.api.toast('Approchez-vous de l’autre joueur, d’un passant, ou appelez un ami.');
    for (const old of [this.sessionOf(a), this.sessionOf(b)]) if (old) this.end(old);
    if (b.f) this.g.releaseHand(b.f);
    for (const x of [a, b]) if (x.walk) { x.walk.tether = null; x.walk.stance = null; x.walk.hero.act = null; }
    const angle = far(a.at, b.at) > 0.05 ? Math.atan2(b.at.x - a.at.x, b.at.z - a.at.z) : p.walk.facing;
    const s = {
      id, def, a, b, angle, t: -0.45, beat: 0, sounded: 0,
      signs: [Math.floor(Math.random() * 3), Math.floor(Math.random() * 3)],
      chosen: [false, false],
      seq: [...MIRROR.keys()].sort(() => Math.random() - 0.5),
    };
    this.now.push(s);
    a.face(angle);
    b.face(angle + Math.PI);
    if (id === 'chifoumi') this.api.toast(b.p ? 'Choisissez avec les flèches : gauche pierre, haut feuille, droite ciseaux.' : 'Flèche de gauche : pierre ; haut : feuille ; droite : ciseaux.');
    else if (id === 'miroir') this.api.toast(`Danse miroir : ${b.name} vous imite.`);
    sound.note(9, 0.1);
  }

  // Pierre, feuille ou ciseaux : les flèches choisissent tant que les poings bougent.
  press(p, way) {
    const s = this.now.find((s) => s.id === 'chifoumi' && s.t < 2.4 && (s.a.p === p || s.b.p === p));
    const sign = { left: 0, up: 1, right: 2 }[way];
    if (!s || sign === undefined) return false;
    const role = s.a.p === p ? 0 : 1;
    s.signs[role] = sign;
    s.chosen[role] = true;
    sound.click(1.3);
    return true;
  }

  spark(s, color) {
    for (const x of [s.a, s.b]) this.g.park.effects.spray.emit(tmp.set(x.at.x + (Math.random() - 0.5) * 0.3, x.at.y + 2.35, x.at.z + (Math.random() - 0.5) * 0.3), up.set(0, 0.8, 0), color, 0.2);
  }

  end(s) {
    const i = this.now.indexOf(s);
    if (i >= 0) this.now.splice(i, 1);
    s.a.stop();
    s.b.stop();
  }

  step(s, dt) {
    const { def, a, b } = s;
    if (!a.here() || !b.here() || a.moved() || b.moved()) return this.end(s);
    if (s.t < 0) {
      // Le partenaire fait le pas qui manque.
      const gx = a.at.x + Math.sin(s.angle) * def.gap, gz = a.at.z + Math.cos(s.angle) * def.gap;
      const k = Math.min(1, dt / -s.t);
      b.at.x += (gx - b.at.x) * k;
      b.at.z += (gz - b.at.z) * k;
      a.face(s.angle);
      b.face(s.angle + Math.PI);
      if ((s.t += dt) < 0) return;
      s.t = 0;
      s.mid = { x: (a.at.x + b.at.x) / 2, z: (a.at.z + b.at.z) / 2 };
      a.play({ role: 0, session: s, pose: (h, st, act) => def.pose(h, st, act, 0) }, def.time);
      b.play({ role: 1, session: s, pose: (h, st, act) => def.pose(h, st, act, 1) }, def.time);
      return;
    }
    s.t += dt;
    s.dt = dt;
    if (s.t >= def.time) return this.finish(s);
    if (!a.playing() || !b.playing()) return this.end(s);
    if (def.turn) {
      // La ronde : les deux tournent autour du même point, sans se lâcher des yeux.
      const k = s.t / def.time, angle = s.angle + def.turn * (s.t - 0.6 * Math.sin(Math.PI * k)), half = def.gap / 2;
      for (const [x, sign] of [[a, -1], [b, 1]]) {
        x.at.x = s.mid.x + Math.sin(angle) * half * sign;
        x.at.z = s.mid.z + Math.cos(angle) * half * sign;
        x.walk?.obstacles.resolve(x.at, 0.25, x.at.y);
      }
      a.face(angle);
      b.face(angle + Math.PI);
    }
    while (def.sounds && s.sounded < def.sounds.length && s.t >= def.sounds[s.sounded]) {
      sound.hiss(0.08, { freq: 1500 + s.sounded * 90, q: 1.4, gain: 0.45 });
      s.sounded++;
      if (s.id === 'chifoumi' && s.sounded === def.sounds.length) this.reveal(s);
    }
    def.tick?.(this, s);
  }

  reveal(s) {
    const [mine, theirs] = s.signs;
    this.g.bubble(tmp.copy(s.a.at), `${SIGNS[mine]} !`);
    this.g.bubble(tmp.copy(s.b.at), `${SIGNS[theirs]} !`);
    // Chaque signe bat celui qui le précède : feuille sur pierre, ciseaux sur feuille, pierre sur ciseaux.
    const gap = (mine - theirs + 3) % 3;
    s.winner = gap === 0 ? null : gap === 1 ? s.a : s.b;
    this.api.toast(!s.winner ? 'Égalité : on recommence ?' : `${s.winner.label} gagne : ${BEATS[s.winner === s.a ? mine : theirs]}.`);
  }

  finish(s) {
    const { def, a, b } = s;
    this.end(s);
    for (const x of [a, b]) x.walk?.reward(def.name, def.points);
    if (s.id !== 'chifoumi') this.g.park.effects.confetti.burst(tmp.set((a.at.x + b.at.x) / 2, a.at.y + 2.3, (a.at.z + b.at.z) / 2), 40, 3, 0.4);
    sound.star();
  }

  // ---------- Sur les épaules ----------
  // Qui porte qui, du point de vue de ce joueur.
  carried(p) {
    const w = p.walk, f = this.g.mateOf(p);
    if (w.tether?.shoulders) return { over: true, with: 'du joueur ' + (3 - p.n) };
    const rider = this.players.find((o) => o.walk.tether?.shoulders && o.walk.tether.walk === w);
    if (rider) return { rider, with: `le joueur ${rider.n}` };
    return f?.perch === w ? { friend: f, with: f.name } : null;
  }

  carry(p) {
    const w = p.walk, b = this.g.free(p) ? this.resolve(p) : null;
    if (!b) return void this.api.toast('Approchez-vous de l’autre joueur, d’un passant, ou appelez un ami.');
    if (this.g.held(p)) this.g.drop(this.g.held(p));
    w.hero.act = null;
    w.stance = { kind: 'porter' };
    if (b.p) {
      if (this.g.held(b.p)) this.g.drop(this.g.held(b.p));
      b.walk.hero.act = null;
      b.walk.stance = null;
      b.walk.tether = { walk: w, side: 0, shoulders: true };
      this.api.toast(`Le joueur ${p.n} porte le joueur ${b.p.n}. Joueur ${b.p.n} : ${this.api.label(b.p, 'a')} pour descendre.`);
    } else {
      this.g.releaseHand(b.f);
      b.f.perch = w;
      b.f.to = w;
      this.api.toast(`${b.name} est sur vos épaules.`);
    }
    w.reward('Sur les épaules', 60);
    sound.star();
  }

  setDown(p) {
    const c = this.carried(p);
    if (!c) return;
    if (c.over) p.walk.letGo();
    else if (c.rider) c.rider.walk.letGo();
    else {
      c.friend.perch = null;
      p.walk.stance = null;
    }
    sound.note(4, 0.1);
  }

  // ---------- Chat perché ----------
  startChat(p) {
    const b = this.g.free(p) ? this.resolve(p) : null;
    if (!b) return void this.api.toast('Approchez-vous de l’autre joueur, d’un passant, ou appelez un ami.');
    this.endChat(true);
    const mark = mesh(new THREE.ConeGeometry(0.2, 0.42, 8), mat('#ff2f55', { emissive: '#ff2f55', emissiveIntensity: 0.6 }), { parent: this.g.group, cast: false });
    mark.rotation.x = Math.PI;
    const players = [this.walker(p), b];
    if (b.f) this.g.releaseHand(b.f);
    for (const x of players) if (x.walk) x.walk.tether = null;
    this.chat = { players, cat: 0, left: 40, safe: 2, mark, clock: 0, hop: 0, jumps: 2 };
    this.api.toast(`Chat perché ! ${players[0].label} est le chat. En plein saut, on est perché : on ne peut pas être touché.`);
    sound.star();
  }

  endChat(quiet = false) {
    const c = this.chat;
    if (!c) return;
    c.mark.removeFromParent();
    this.chat = null;
    for (const x of c.players) if (x.f) x.f.tag = null;
    if (quiet) return;
    const loser = c.players[c.cat], winner = c.players[1 - c.cat];
    if (c.left <= 0) {
      this.api.toast(`Fin du chat perché : ${winner.label} gagne, ${loser.label} était le chat.`);
      winner.walk?.reward('Chat perché', 120);
      this.g.park.effects.confetti.burst(tmp.set(winner.at.x, winner.at.y + 2.4, winner.at.z), 60, 3.5, 0.5);
      sound.cheer?.();
    }
  }

  stepChat(dt) {
    const c = this.chat;
    if (!c) return;
    if (c.players.some((x) => (x.p ? !this.g.free(x.p) : !this.g.companions.includes(x.f) || x.f.leaving !== undefined))) return this.endChat(true);
    c.left -= dt;
    c.safe -= dt;
    const cat = c.players[c.cat], mouse = c.players[1 - c.cat];
    // La personne qui vous accompagne joue aussi : elle poursuit, ou elle fuit et saute.
    for (const x of c.players) {
      if (!x.f) continue;
      const other = x === cat ? mouse : cat, hunting = x === cat;
      const dx = other.at.x - x.at.x, dz = other.at.z - x.at.z, d = Math.hypot(dx, dz);
      const heading = Math.atan2(dx, dz) + (hunting ? 0 : Math.PI + Math.sin(c.left * 1.7) * 0.9);
      const speed = hunting ? (c.safe > 0 ? 0 : 3.4) : d < 9 ? 3.6 : 0;
      const host = other.walk ?? this.players[0].walk;
      x.f.tag = { heading, speed };
      x.at.x += Math.sin(heading) * speed * dt;
      x.at.z += Math.cos(heading) * speed * dt;
      host.obstacles.resolve(x.at, 0.32, x.at.y);
      // Sur le point d'être attrapée, elle saute pour se percher (deux fois par tour).
      if (!hunting && d < 1.7 && c.hop <= 0 && c.jumps > 0 && Math.random() < dt * 4) (c.hop = 0.7), c.jumps--;
      x.f.hop = !hunting && c.hop > 0 ? Math.sin((c.hop / 0.7) * Math.PI) * 1.1 : 0;
    }
    c.hop -= dt;
    // Perché : en l'air ou sur quelque chose.
    const perched = mouse.walk ? mouse.walk.pos.y > mouse.walk.floorAt(mouse.at.x, mouse.at.z) + 0.25 || mouse.walk.pos.y > 0.4 : c.hop > 0;
    if (c.safe <= 0 && !perched && far(cat.at, mouse.at) < 1.05) {
      c.cat = 1 - c.cat;
      c.safe = 2;
      c.jumps = 2;
      c.hop = 0;
      this.g.bubble(tmp.copy(mouse.at), 'Touché ! C’est toi le chat !');
      sound.boing();
    }
    const now = c.players[c.cat];
    c.mark.position.set(now.at.x, now.at.y + 2.75 + Math.sin(c.left * 6) * 0.08, now.at.z);
    if ((c.clock -= dt) <= 0 && c.left > 0 && (Math.ceil(c.left) % 10 === 0 || c.left < 4)) {
      c.clock = 1.1;
      this.api.toast(`Chat : ${now.label} — encore ${Math.ceil(c.left)} s`);
    }
    if (c.left <= 0) this.endChat();
  }

  // À chaque image.
  update(dt) {
    for (const s of [...this.now]) this.step(s, dt);
    this.stepChat(dt);
    // Qui porte monte dans un manège ou change de monture : on redescend d'abord.
    for (const p of this.players) {
      if (p.walk.tether?.shoulders && p.guest.riding) p.walk.letGo();
      if (p.walk.stance?.kind !== 'porter') continue;
      const c = this.carried(p);
      if (!c) p.walk.stance = null;
      else if (p.guest.riding || p.walk.hero.id !== 'walk') this.setDown(p);
    }
  }

  // Hors de la promenade : tout s'arrête.
  clear() {
    for (const s of [...this.now]) this.end(s);
    this.endChat(true);
  }
}
