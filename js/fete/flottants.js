// Dans la mer : les bouées où l'on s'installe ou sur lesquelles on saute, et les ballons que l'on
// prend pour faire une passe, lancer au loin ou jongler. Les gestes sont sur Y, X et B.
import { THREE } from '../core.js';
import { MER, FETE } from '../layout.js';
import { sound } from '../audio.js';

const PLACES = ['inside', 'seat', 'lie'];
const PLACE_NAMES = { inside: 'Dans la bouée', seat: 'Assis sur la bouée', lie: 'Allongé sur la bouée' };
const from = new THREE.Vector3(), tmp = new THREE.Vector3(), puff = new THREE.Vector3();

export function floating(ctx) {
  const floats = ctx.floats ?? [], partners = ctx.partners ?? [], c = FETE.plage;
  const rings = floats.filter((t) => !t.rolls), balls = floats.filter((t) => t.rolls);
  const held = new Map(), flights = [];
  for (const b of balls) Object.assign(b, { calm: b.box, rest: b.y });
  for (const r of rings) r.calm = r.box;

  const onFoot = (p) => !p.guest.riding && !p.walk.mate && p.walk.hero.id === 'walk';
  const close = (list, at, reach) => {
    let best = null, d = reach;
    for (const t of list) {
      if (t.ridden) continue;
      const far = Math.hypot(t.mesh.position.x - at.x, t.mesh.position.z - at.z);
      if (far < d) (best = t), (d = far);
    }
    return best;
  };
  const say = (p, text) => ctx.open('toast', p.guest, text);
  const splash = (x, z, size) => {
    if (x < MER.x0 - 0.3) return void sound.hiss(0.18, { freq: 700, q: 1, gain: 0.18 });
    sound.splash();
    ctx.effects.water?.splash?.(x, 0.1, z, size);
    for (let i = 0; i < 14 * size; i++) {
      ctx.effects.spray.emit(tmp.set(x + (Math.random() - 0.5) * 1.4, 0.15, z + (Math.random() - 0.5) * 1.4), puff.set((Math.random() - 0.5) * 2, 1.4 + Math.random() * 2.4, (Math.random() - 0.5) * 2), '#dff6ff', 0.3);
    }
  };

  // ---------- Les bouées ----------
  function board(p, ring, jump) {
    const walk = p.walk;
    walk.wear?.('walk');
    drop(walk);
    ring.ridden = true;
    ring.vel.set(0, 0);
    const start = walk.pos.clone();
    const s = {
      kind: 'tube', pose: jump ? 'jump' : 'inside', place: jump ? 1 : 0, ring, at: jump ? 0 : 1, out: false, spin: 0, bounce: 0, age: 0,
      next() {
        this.place = (this.place + 1) % PLACES.length;
        this.pose = PLACES[this.place];
        this.bounce = 0.5;
        sound.tone?.(300 + this.place * 90, 0.12, { gain: 0.12 });
        say(p, PLACE_NAMES[this.pose]);
      },
      whirl() {
        this.spin = 9;
        splash(ring.mesh.position.x, ring.mesh.position.z, 0.6);
      },
      drive(dt, input, w) {
        this.age += dt;
        const m = ring.mesh.position;
        w.wading = false;
        w.sunk = 0;
        // Le grand saut jusqu'à la bouée : un arc, puis on y retombe assis.
        if (this.at < 1) {
          this.at = Math.min(1, this.at + dt / 0.85);
          const k = this.at;
          w.pos.set(start.x + (m.x - start.x) * k, start.y * (1 - k) + Math.sin(k * Math.PI) * 1.9, start.z + (m.z - start.z) * k);
          w.facing = Math.atan2(m.x - start.x, m.z - start.z) || w.facing;
          if (k >= 1) {
            this.pose = PLACES[this.place];
            this.bounce = 1;
            splash(m.x, m.z, 1.4);
          }
          return;
        }
        // On pagaie avec les mains, dans le sens du manche.
        const sin = Math.sin(w.camYaw), cos = Math.cos(w.camYaw);
        const mx = input.mx ?? 0, my = input.my ?? 0, push = Math.min(1, Math.hypot(mx, my));
        this.paddle = push;
        if (push > 0.1) {
          const vx = (mx * cos - my * sin) * 2, vz = (-mx * sin - my * cos) * 2;
          m.x = THREE.MathUtils.clamp(m.x + vx * dt, MER.x0 + 0.7, MER.x1 - 2);
          m.z = THREE.MathUtils.clamp(m.z + vz * dt, MER.z - MER.half + 1, MER.z + MER.half - 1);
          const goal = Math.atan2(vx, vz);
          w.facing += Math.atan2(Math.sin(goal - w.facing), Math.cos(goal - w.facing)) * Math.min(1, dt * 3);
          if ((this.drip = (this.drip ?? 0) - dt) <= 0) {
            this.drip = 0.4;
            ctx.effects.spray.emit(tmp.set(m.x - vx * 0.4, 0.15, m.z - vz * 0.4), puff.set(0, 0.8, 0), '#dff6ff', 0.25);
          }
        }
        if (this.spin > 0.1) {
          w.facing += this.spin * dt;
          this.spin *= Math.exp(-1.1 * dt);
        }
        this.bounce = Math.max(0, this.bounce - dt * 1.6);
        const bob = Math.sin(this.age * 2.3) * 0.045 - Math.sin(this.bounce * Math.PI) * 0.22;
        m.y = ring.y + bob;
        ring.mesh.rotation.y = w.facing;
        const back = this.pose === 'lie' ? 0.85 : 0;
        w.pos.set(m.x + Math.sin(w.facing) * back, bob, m.z + Math.cos(w.facing) * back);
        // A (ou un quai atteint) : on saute de la bouée dans un grand plouf.
        if ((input.jump || this.out) && this.age > 0.5) {
          ring.ridden = false;
          ring.home.copy(m);
          ring.box = [MER.x0 + 0.6, MER.x1 - 2, MER.z - MER.half + 1, MER.z + MER.half - 1];
          const x = THREE.MathUtils.clamp(m.x + Math.sin(w.facing) * 1.7, MER.x0 - 0.2, MER.x1 - 1);
          w.pos.set(x, 0, m.z + Math.cos(w.facing) * 1.7);
          w.stance = null;
          splash(w.pos.x, w.pos.z, 1.2);
        }
      },
    };
    walk.stance = s;
    say(p, jump ? 'Hop, sur la bouée !' : 'Manche : pagayer. A : sauter à l’eau.');
  }

  // ---------- Les ballons ----------
  const arms = (h) => { for (let i = 0; i < 2; i++) h.hand(i, (i ? 1 : -1) * 0.27, 1.2, 0.42); };
  function take(p, ball) {
    const walk = p.walk;
    drop(walk);
    ball.ridden = true;
    ball.vel.set(0, 0);
    held.set(walk, { ball, p });
    walk.hero.extraPose = (h) => { if (walk.stance?.kind !== 'swim') arms(h); };
    sound.tone?.(420, 0.07, { gain: 0.12 });
  }
  // Le ballon quitte les mains : il redevient un ballon qui flotte ou roule.
  function free(ball, x, z, vx = 0, vz = 0) {
    const sea = x > MER.x0;
    ball.ridden = false;
    ball.y = sea ? ball.rest : 0.42;
    ball.box = [c.x - 13, MER.x1 - 2, MER.z - MER.half + 1, MER.z + MER.half - 1];
    ball.mesh.position.set(x, ball.y, z);
    ball.vel.set(vx, vz);
    ball.idle = 40;
  }
  function release(walk) {
    const entry = held.get(walk);
    if (!entry) return null;
    held.delete(walk);
    walk.hero.extraPose = null;
    return entry.ball;
  }
  function drop(walk) {
    const ball = release(walk);
    if (ball) free(ball, walk.pos.x + Math.sin(walk.facing) * 0.6, walk.pos.z + Math.cos(walk.facing) * 0.6);
  }
  // Le ballon vole en cloche d'un point à un autre ; « land » dit la suite.
  function throwBall(ball, start, end, peak, dur, land) {
    ball.ridden = true;
    flights.push({ ball, start: start.clone(), end: end.clone(), peak, dur, t: 0, land });
  }
  const hands = (walk, out = from) => out.set(walk.pos.x + Math.sin(walk.facing) * 0.5, handHeight(walk), walk.pos.z + Math.cos(walk.facing) * 0.5);
  const handHeight = (walk) => walk.stance?.kind === 'swim' ? 0.45 : walk.pos.y + 1.2 - Math.min(0.8, walk.sunk ?? 0);
  const turnTo = (walk, x, z) => { walk.facing = Math.atan2(x - walk.pos.x, z - walk.pos.z); };
  // À qui faire la passe : l'autre joueur s'il est là, sinon le baigneur le plus proche, de préférence devant soi.
  function receiver(p) {
    const me = p.walk.pos;
    for (const other of ctx.walkers()) {
      if (other.walk !== p.walk && !other.walk.mate && other.walk.hero.id === 'walk' && !held.has(other.walk) && other.walk.pos.distanceTo(me) < 30) return { walk: other.walk, guest: other.guest };
    }
    let best = null, score = Infinity;
    for (const mate of partners) {
      const dx = mate.x - me.x, dz = mate.z - me.z, d = Math.hypot(dx, dz);
      if (d < 2 || d > 30) continue;
      const ahead = (dx * Math.sin(p.walk.facing) + dz * Math.cos(p.walk.facing)) / d;
      const value = d * (1.6 - ahead * 0.6);
      if (value < score) (best = mate), (score = value);
    }
    return best && { partner: best };
  }
  function pass(p) {
    const walk = p.walk, to = receiver(p);
    if (!to) return say(p, 'Personne pour recevoir la passe par ici.');
    const x = to.walk ? to.walk.pos.x : to.partner.x, z = to.walk ? to.walk.pos.z : to.partner.z;
    turnTo(walk, x, z);
    hands(walk);
    const ball = release(walk);
    if (to.walk) {
      const end = hands(to.walk, tmp).clone();
      return throwBall(ball, from, end, 1.8, 0.95, () => (to.walk.pos.distanceTo(tmp.set(end.x, to.walk.pos.y, end.z)) < 2.6 ? take({ walk: to.walk, guest: to.guest }, ball) : free(ball, end.x, end.z)));
    }
    const mate = to.partner;
    throwBall(ball, from, tmp.set(mate.x, 1.05, mate.z), 1.8, 1, () => {
      mate.hold = 1.7;
      sound.tone?.(360, 0.07, { gain: 0.1 });
      // Le baigneur le garde un instant, puis le renvoie.
      const start = new THREE.Vector3(mate.x, 1.25, mate.z);
      ball.mesh.position.copy(start);
      throwBall(ball, start, start, 0, 0.9, () => {
        const end = hands(walk, tmp).clone();
        mate.hold = 0.35;
        throwBall(ball, start, end, 2, 1.05, () => {
          if (onFoot(p) && !held.has(walk) && Math.hypot(walk.pos.x - end.x, walk.pos.z - end.z) < 2.6) {
            take(p, ball);
            p.streak = (p.streak ?? 0) + 1;
            if (p.streak > 1) say(p, `${p.streak} échanges sans faire tomber le ballon !`);
          } else {
            p.streak = 0;
            free(ball, end.x, end.z);
          }
        });
      });
    });
  }
  function hurl(p) {
    const walk = p.walk, far = 9 + Math.random() * 5;
    hands(walk);
    const ball = release(walk);
    const x = THREE.MathUtils.clamp(walk.pos.x + Math.sin(walk.facing) * far, c.x - 12, MER.x1 - 3);
    const z = THREE.MathUtils.clamp(walk.pos.z + Math.cos(walk.facing) * far, MER.z - MER.half + 2, MER.z + MER.half - 2);
    sound.hiss(0.2, { freq: 500, q: 1, gain: 0.15, to: 1200 });
    p.streak = 0;
    throwBall(ball, from, tmp.set(x, x > MER.x0 ? 0.34 : 0.42, z), 3.6, 1.25, () => {
      splash(x, z, 0.8);
      free(ball, x, z, Math.sin(walk.facing) * 1.6, Math.cos(walk.facing) * 1.6);
    });
  }
  function toss(p) {
    const walk = p.walk;
    hands(walk);
    const ball = release(walk), end = from.clone();
    sound.tone?.(520, 0.08, { gain: 0.12 });
    throwBall(ball, from, end, 2.6, 1.15, () => {
      if (onFoot(p) && !held.has(walk) && Math.hypot(walk.pos.x - end.x, walk.pos.z - end.z) < 1.8) {
        take(p, ball);
        p.juggle = (p.juggle ?? 0) + 1;
        if (p.juggle % 3 === 0) say(p, `${p.juggle} jongles de suite !`);
      } else {
        p.juggle = 0;
        free(ball, end.x, end.z);
      }
    });
  }

  // ---------- Les gestes proposés ----------
  const act = (label, run) => ({ label, run });
  const zone = (p) => {
    const walk = p.walk;
    if (!onFoot(p)) return null;
    const stance = walk.stance;
    if (stance?.kind === 'tube') {
      if (stance.at < 1) return {};
      return { y: act('Descendre', () => (stance.out = true)), x: act('Changer de position', () => stance.next()), b: act('Faire la toupie', () => stance.whirl()) };
    }
    if (stance && stance.kind !== 'swim') return null;
    let moves = null;
    if (held.has(walk)) moves = { y: act('Faire une passe', () => pass(p)), x: act('Lancer loin', () => hurl(p)), b: act('Jongler', () => toss(p)) };
    else {
      const ball = close(balls, walk.pos, stance ? 2 : 1.7);
      const ring = close(rings, walk.pos, 3.2);
      if (ball) moves = { y: act('Prendre le ballon', () => take(p, ball)) };
      if (ring) moves = { y: act('Entrer dans la bouée', () => board(p, ring, false)), x: act('Sauter sur la bouée', () => board(p, ring, true)), ...(ball ? { y: moves.y } : {}) };
    }
    if (!moves) return null;
    // Le reste de l'endroit (la baignade et ses défis) reste proposé avec ces gestes.
    const rest = ctx.zones.reduce((found, other) => found ?? (other === zone ? null : other(p)), null);
    return { ...rest, ...moves };
  };
  ctx.zones.unshift(zone);

  ctx.updaters.push((dt) => {
    for (const [walk, { ball, p }] of held) {
      // Monter, plonger sous le sable ou s'éloigner de la plage fait lâcher le ballon.
      if (p.guest.riding || walk.hero.id !== 'walk' || (walk.stance && walk.stance.kind !== 'swim') || walk.pos.x < c.x - 14) {
        drop(walk);
        continue;
      }
      ball.mesh.position.copy(hands(walk));
    }
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      f.ball.mesh.position.lerpVectors(f.start, f.end, k).y += Math.sin(k * Math.PI) * f.peak;
      f.ball.mesh.rotation.x += f.peak ? dt * 7 : 0;
      if (k < 1) continue;
      flights.splice(i, 1);
      f.land();
    }
    // Un ballon oublié loin de chez lui y retourne.
    for (const b of balls) {
      if (!b.idle || b.ridden || (b.idle -= dt) > 0) continue;
      b.idle = 0;
      b.y = b.rest;
      b.box = b.calm;
      b.mesh.position.copy(b.home);
      b.vel.set(0, 0);
    }
  });
}
