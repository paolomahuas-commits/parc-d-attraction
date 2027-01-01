// Les nouveaux circuits : un même mécanisme (voie, train, gare) pour le grand huit à loopings,
// le grand huit suspendu, le rafting, le toboggan aquatique, le train fantôme et la chasse aux cibles.
import { THREE, mat, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { sample, frame, drive, FLAG } from '../track.js';
import { PLUS } from '../layout.js';
import { glow, cloth, ball, cone, ring, beam, lamps, swag } from '../park/kit.js';
import { signpost } from '../park/attractions.js';
import { paint, box, cyl, put, group, bake, board, gold, white, dark, chrome, wood, stone, COLORS, neighbour, seatAt, secondSeat, banner, clamp } from './outils.js';
import * as TRACES from './traces.js';
import { selfLit, stoneTexture, plankTexture, lining, ground, decor, creature, bats, flash } from './frisson.js';

const basis = new THREE.Matrix4(), side = new THREE.Vector3(), tmp = new THREE.Vector3(), aim = new THREE.Vector3();
const f = frame();

export function placeOn(object, track, s, lift = 0) {
  sample(track, s, f);
  side.crossVectors(f.u, f.t).normalize();
  object.position.copy(f.p).addScaledVector(f.u, lift);
  object.quaternion.setFromRotationMatrix(basis.makeBasis(side, f.u, f.t));
  return f;
}

// Rails, longeron, traverses et piliers d'une voie.
export function buildTrack(ctx, parent, track, { rail = '#e2475f', spine = '#3b2a6e', tie = '#fff7ef', gauge = 0.55, supports = 'post', support = '#d5dae4', closed = true, every = 7 } = {}) {
  const n = Math.max(24, Math.round(track.length / 0.8));
  const left = [], right = [], mid = [];
  for (let i = 0; i < n; i++) {
    sample(track, (i / (closed ? n : n - 1)) * track.length, f);
    side.crossVectors(f.u, f.t).normalize();
    left.push(f.p.clone().addScaledVector(side, gauge));
    right.push(f.p.clone().addScaledVector(side, -gauge));
    mid.push(f.p.clone().addScaledVector(f.u, -0.3));
  }
  const tube = (pts, radius, color, o) => put(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length, radius, 6, closed), paint(color, o), [0, 0, 0]);
  tube(left, 0.08, rail, { rough: 0.25, metal: 0.6 });
  tube(right, 0.08, rail, { rough: 0.25, metal: 0.6 });
  tube(mid, 0.17, spine, { rough: 0.4, metal: 0.4 });
  for (let s = 0.6; s < track.length; s += 1.4) {
    const tieMesh = put(parent, box(gauge * 2 + 0.2, 0.07, 0.18, 0.02), paint(tie, { rough: 0.5 }), [0, 0, 0]);
    placeOn(tieMesh, track, s, -0.12);
  }
  if (supports === 'none') return;
  const post = paint(support, { rough: 0.35, metal: 0.6 });
  const own = trail(track);
  // Les wagonnets suspendus se balancent vers l'extérieur des virages : on vérifie là où ils passent vraiment.
  const swung = supports === 'arch' ? own.map((p) => ({ s: p.s, x: p.x - p.up.x * 1.7, y: p.y - p.up.y * 1.7, z: p.z - p.up.z * 1.7 })) : null;
  const crosses = (x, z, top, s) => (swung ? cuts(swung, [x, 0, z], [x, top, z], 1.2, 1, -100, 1.3) : cuts(own, [x, 0, z], [x, top, z], 1.3, 2, s)) || (ctx.low ?? []).some((way) => cuts(way, [x, 0, z], [x, top, z], 1.9, 2.2));
  for (let s = 2; s < track.length; s += every) {
    sample(track, s, f);
    if (f.p.y < 2.4) continue;
    side.crossVectors(f.u, f.t).normalize();
    const p = f.p.clone(), u = f.u.clone(), lateral = side.clone().setY(0).normalize();
    if (supports === 'arch') {
      // Un mât à côté de la voie et une potence qui passe par-dessus.
      for (const way of [1, -1]) {
        const x = p.x + lateral.x * way * 2.2, z = p.z + lateral.z * way * 2.2;
        const top = p.y + 0.9;
        if (!ctx.free(x, z, 0.4) || crosses(x, z, top, s)) continue;
        beam(parent, [x, 0, z], [x, top, z], 0.17, post, 8);
        beam(parent, [x, top, z], [p.x, p.y + 0.45, p.z], 0.12, post, 8);
        ctx.solids.push({ x, z, r: 0.3, tall: top });
        break;
      }
    } else {
      // Sous les passages renversés, pas de pilier : il traverserait le train.
      if (u.y < 0.4 || !ctx.free(p.x, p.z, 0.4)) continue;
      const head = [p.x - u.x * 0.45, p.y - u.y * 0.45, p.z - u.z * 0.45];
      if (crosses(head[0], head[2], head[1], s)) continue;
      beam(parent, [p.x - u.x * 0.45, 0, p.z - u.z * 0.45], head, 0.16 + p.y * 0.003, post, 8);
      put(parent, cyl(0.45, 0.55, 0.3, 10), stone(), [head[0], 0.15, head[2]]);
      ctx.solids.push({ x: head[0], z: head[2], r: 0.4, tall: head[1] });
    }
  }
}

// La voie, échantillonnée tous les demi-mètres, pour les contrôles de passage.
function trail(track) {
  const pts = [];
  for (let s = 0; s <= track.length; s += 0.5) {
    sample(track, s, f);
    pts.push({ s, x: f.p.x, y: f.p.y, z: f.p.z, lean: Math.hypot(f.u.x, f.u.z), up: f.u.clone() });
  }
  return pts;
}

// Une poutre droite de « a » à « b » coupe-t-elle le passage, ailleurs qu'à l'abscisse « skip » ?
// « half » : demi-largeur du wagonnet, « high » : sa hauteur au-dessus de la voie.
function cuts(pts, a, b, half, high, skip = -100, under = 0.05) {
  const steps = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.3));
  for (let i = 0; i <= steps; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / steps, y = a[1] + ((b[1] - a[1]) * i) / steps, z = a[2] + ((b[2] - a[2]) * i) / steps;
    if (pts.some((p) => Math.abs(p.s - skip) > 4 && y > p.y - under && y < p.y + high && Math.hypot(x - p.x, z - p.z) < half)) return true;
  }
  return false;
}

// ---------- Le mécanisme commun ----------
// La même voie, en plus haut : tout ce qui dépasse le quai monte, le reste ne bouge pas.
export function stretched(track, k) {
  if (k === 1) return track;
  const floor = track.P[0].y;
  const Q = track.P.map((p) => new THREE.Vector3(p.x, p.y > floor ? floor + (p.y - floor) * k : p.y, p.z));
  const cum = [0];
  for (let i = 1; i < Q.length; i++) cum[i] = cum[i - 1] + Q[i].distanceTo(Q[i - 1]);
  const length = cum[cum.length - 1], N = Math.round(length / track.ds) + 1, ds = length / (N - 1);
  const P = [], U = [], F = new Uint8Array(N), V = new Float32Array(N);
  for (let i = 0, j = 0; i < N; i++) {
    const at = i * ds;
    while (j < Q.length - 2 && cum[j + 1] < at) j++;
    const t = Math.min(1, (at - cum[j]) / (cum[j + 1] - cum[j] || 1));
    P.push(Q[j].clone().lerp(Q[j + 1], t));
    U.push(track.U[j].clone().lerp(track.U[j + 1], t).normalize());
    F[i] = track.F[j + 1];
    V[i] = track.V[j + 1];
  }
  const T = P.map((_, i) => P[Math.min(N - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  U.forEach((u, i) => u.addScaledVector(T[i], -u.dot(T[i])).normalize());
  const marks = Object.fromEntries(Object.entries(track.marks).map(([name, at]) => [name, cum[Math.min(cum.length - 1, Math.round(at / track.ds))]]));
  return { N, ds, length, P, T, U, F, V, marks };
}

// Un décor de circuit qu'on peut redessiner quand le tracé change.
function scenery(ctx, draw) {
  const own = new Set();
  let built = null;
  return (track) => {
    const first = !built;
    built?.traverse((m) => m.isMesh && m.geometry.dispose());
    built?.removeFromParent();
    built = group(ctx.root);
    // Les piliers d'origine ne comptent pas comme des obstacles pour les nouveaux.
    const solids = ctx.solids, before = solids.length;
    if (!first) ctx.solids = solids.filter((s) => !own.has(s));
    draw(ctx, built, track);
    if (first) for (const s of solids.slice(before)) own.add(s);
    else ctx.solids = solids;
    bake(built);
    if (!first) applyStyle(built);
  };
}

export function trackRide(ctx, o) {
  const { id, name, track, cars = 3, gap = 2.3, lift = 0, closed = true } = o;
  const train = Array.from({ length: cars }, (_, n) => {
    const g = group(ctx.moving);
    const car = o.car(g, n);
    bake(car.shape);
    return { g, ...car };
  });
  const head = train[0];
  const seat = seatAt(head.g, ...head.seat, head.facing ?? 0);
  const tracks = o.tracks ?? [track];
  const stop = o.stop ?? 8;
  let s = stop, v = 0, pause = 2, way = 0, clack = 0, tours = 1, passes = 0;
  const ride = {
    id, name, pose: o.pose ?? 'sit', seat, distance: o.distance ?? 8, eyeHeight: o.eyeHeight ?? 1.4, eyeAhead: o.eyeAhead ?? 0.25, roll: o.roll ?? 1,
    follow: o.follow ?? true, view0: o.view0, pitch0: o.pitch0, spot: o.spot, places: 1, placeName: 'Wagon', actName: o.actName ?? 'Lever les bras',
    boost: true, starts: true, speed: 0, yaw: 0, laps: 0, inverted: lift < 0, harness: o.harness ?? true, length: track.length,
    get s() { return s; }, get track() { return tracks[way]; }, get way() { return way; }, set way(value) { way = value; }, get resting() { return pause; },
    get centre() { return undefined; },
    board() { s = stop; v = 0; pause = o.wait ?? 3; way = 0; passes = 0; this.done = false; this.laps = 0; o.board?.(); this.put(); return 0; },
    place() {},
    leave() {
      if (!closed) { s = 0; pause = 2; }
      this.done = false;
      o.leave?.();
    },
    second() { return secondSeat(head.g, ...head.seat2, head.mate, head.facing2 ?? head.facing ?? 0); },
    act: o.act ?? ((rider) => { rider.cheer(); sound.voice('youhou'); }),
    // Les voitures le long de la voie.
    put(time = 0) {
      const t = tracks[way];
      for (let n = 0; n < train.length; n++) {
        let at = s - n * gap * (this.scale ?? 1);
        at = closed ? ((at % t.length) + t.length) % t.length : Math.max(0, at);
        placeOn(train[n].g, t, at, lift);
        train[n].move?.(time, at, ride);
      }
      sample(t, s, f);
      this.yaw = Math.atan2(f.t.x, f.t.z);
    },
  };
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), entry = on.get(ride);
    const rate = mine ? 0.45 + 0.55 * ride.rate : 0.85;
    if (pause > 0) {
      if (!(mine && ride.waiting)) pause -= dt;
      v = 0;
    } else {
      const t = tracks[way], before = s;
      v = drive(t, s, Math.max(v, 1.5), dt, f);
      v = o.speed?.(t, s, v, dt) ?? v;
      const step = v * rate * (mine && entry.boost ? 1.35 : 1) * dt;
      s += step;
      for (const trigger of o.triggers ?? []) {
        const at = typeof trigger.at === 'string' ? t.marks[trigger.at] : trigger.at;
        if (before < at && s >= at) trigger.run(mine, ride, entry);
      }
      // Après un aiguillage, on retrouve la voie principale.
      if (way && s >= t.marks.jonction) { s += tracks[0].marks.jonction - t.marks.jonction; way = 0; }
      if (closed) {
        if (s >= tracks[way].length) (s -= tracks[way].length), ride.laps++;
        if (before < stop && s >= stop) {
          // Un parcours plus long enchaîne les tours avant de rentrer en gare.
          if (mine && ++passes < tours) ctx.events.say(ride, tours < 1e3 ? `On continue : tour ${passes + 1} sur ${tours} !` : `Et c’est reparti : tour ${passes + 1} !`);
          else {
            passes = 0;
            s = stop;
            v = 0;
            pause = mine ? 6 : 3;
            if (mine) o.arrive?.(ride);
          }
        }
      } else if (s >= t.length) {
        s = t.length;
        v = 0;
        pause = mine ? 1e6 : 2.5;
        if (mine) (ride.done = true), o.arrive?.(ride);
        o.end?.(mine, ride);
      }
      // La chaîne qui tire dans la montée.
      if (mine && t.F[f.i] === FLAG.LIFT && (clack -= dt) < 0) (clack = 0.34), sound.clack();
    }
    if (!closed && !mine && s >= tracks[way].length && pause <= 0) (s = 0), (pause = 1.5);
    ride.speed = v * rate;
    ride.put(time);
    if (mine && pause <= 0) sound.thrill(f.t.y, ride.speed);
  });
  // Longueur, hauteur et taille au choix.
  const restart = () => {
    s = closed ? stop : 0;
    v = passes = 0;
    pause = 3;
    ride.done = false;
    ride.length = tracks[0].length;
    ride.put();
  };
  // Le tracé choisi (sa taille, ses figures), puis sa hauteur : l'un n'efface pas l'autre.
  let big = 1, figure = 0, tall = 1;
  const retrace = () => {
    tracks[0] = stretched(big > 1 ? o.longer(big, figure) : track, tall);
    o.redraw(tracks[0]);
    restart();
  };
  if (o.longer) {
    // Les noms disent la vraie longueur, mesurée sur chaque tracé.
    const words = o.courses ?? ['promenade', 'aventure', 'expédition', 'odyssée', 'légende'];
    ride.courses = words.map((w, i) => `${w} · ${Math.round((i ? o.longer(i + 1, 0) : track).length / 10) * 10} m`);
    ride.lengthen = (n) => { big = n; retrace(); };
  }
  if (o.figures) {
    ride.figures = TRACES.FIGURES.map((e) => e.name);
    ride.figure = (i) => { figure = i; if (big > 1) retrace(); };
  }
  // Un circuit fermé passe la gare sans s'arrêter ; une descente remonte toute seule (voir park.js).
  if (!closed) Object.assign(ride, { roundTitle: 'Nombre de descentes', roundWord: 'descente' });
  ride.rounds = (n) => { if (closed) (tours = n), (passes = 0); else ride.wanted = n; };
  if (o.stretch) ride.stretch = (k) => { tall = k; retrace(); };
  if (o.sizes) {
    ride.sizes = o.sizes;
    ride.sizeTitle = o.sizeTitle;
    ride.resize = (k) => { for (const c of train) c.g.scale.setScalar(k); };
  }
  ride.put();
  ctx.rides.push(ride);
  return { ride, train };
}

// ---------- Les voitures ----------
const coasterCar = (color, trim) => (g, n) => {
  const shape = group(g);
  const body = paint(color, { rough: 0.3, metal: 0.35 }), edge = paint(trim, { rough: 0.3, metal: 0.5 });
  put(shape, box(1.5, 0.42, 1.9, 0.18), body, [0, 0.3, 0]);
  put(shape, box(1.56, 0.1, 1.96, 0.04), edge, [0, 0.53, 0]);
  for (const x of [-0.36, 0.36]) {
    put(shape, box(0.62, 0.8, 0.16, 0.07), body, [x, 0.98, -0.66]);
    put(shape, box(0.62, 0.12, 0.6, 0.05), dark(), [x, 0.58, -0.36]);
  }
  if (!n) {
    put(shape, ball(0.62), body, [0, 0.36, 0.86], null, [1.15, 0.55, 0.95]);
    put(shape, ball(0.13), glow('#fff1a8', 1, 2.4), [0, 0.44, 1.43]);
    for (const x of [-0.5, 0.5]) put(shape, cone(0.12, 0.6, 8), edge, [x, 0.72, 0.9], [-1.1, 0, 0]);
  }
  for (const x of [-0.66, 0.66]) for (const z of [-0.62, 0.62]) put(shape, cyl(0.15, 0.15, 0.12, 12).rotateZ(Math.PI / 2), dark(), [x, 0.06, z]);
  const mate = group(g);
  for (const x of n ? [-0.36, 0.36] : [0.36]) neighbour(mate, x, 0.64, -0.34);
  return { shape, mate, seat: [-0.36, 0.17, -0.34], seat2: [0.36, 0.17, -0.34] };
};

const hangingCar = (color) => (g, n) => {
  const shape = group(g);
  const body = paint(color, { rough: 0.3, metal: 0.4 });
  // Le chariot roule sous la voie ; les sièges pendent au bout de deux bras.
  put(shape, box(0.9, 0.26, 1.1, 0.1), dark(), [0, 1.82, 0]);
  for (const x of [-0.3, 0.3]) beam(shape, [x, 1.8, 0], [x * 2.3, 1.0, -0.5], 0.07, chrome(), 8);
  put(shape, box(1.6, 0.14, 0.2, 0.05), body, [0, 1.55, -0.32]);
  for (const x of [-0.38, 0.38]) {
    put(shape, box(0.62, 0.9, 0.14, 0.06), body, [x, 1.0, -0.62]);
    put(shape, box(0.58, 0.12, 0.55, 0.05), dark(), [x, 0.52, -0.34]);
  }
  const mate = group(g);
  for (const x of n ? [-0.38, 0.38] : [0.38]) neighbour(mate, x, 0.58, -0.34);
  return { shape, mate, seat: [-0.38, 0.1, -0.34], seat2: [0.38, 0.1, -0.34] };
};

const raftCar = () => (g) => {
  // La bouée ronde tourne sur elle-même : tout est porté par « disc ».
  const disc = group(g);
  const shape = group(disc);
  put(shape, ring(1.25, 0.42, 36), paint('#ffb52e', { rough: 0.6 }), [0, 0.3, 0]);
  put(shape, ring(1.3, 0.1, 36), paint('#33294a'), [0, 0.68, 0]);
  put(shape, cyl(1.15, 1.15, 0.16, 28), paint('#2f6f9f', { rough: 0.5 }), [0, 0.2, 0]);
  put(shape, cyl(0.1, 0.1, 0.7, 10), chrome(), [0, 0.6, 0]);
  put(shape, ring(0.5, 0.05, 24), chrome(), [0, 0.95, 0]);
  const mate = group(disc);
  const spot = (a) => [Math.sin(a) * 0.82, 0.62, Math.cos(a) * 0.82];
  for (const a of [Math.PI / 2, -Math.PI / 2, 0]) { const [x, y, z] = spot(a); neighbour(mate, x, y, z, a + Math.PI); }
  let turn = 0, last = 0;
  return {
    shape, mate, disc,
    seat: [0, 0.14, -0.82], seat2: [0, 0.14, 0.82], facing: 0, facing2: Math.PI,
    move(time, at, ride) {
      const dt = Math.min(0.05, Math.max(0, time - last));
      last = time;
      const whirl = ride.track.marks.tourbillon;
      turn += dt * (ride.speed < 0.2 ? 0 : at > whirl && at < whirl + 40 ? 2.4 : 0.55 + Math.sin(at * 0.13) * 0.5);
      disc.rotation.y = turn;
      disc.position.y = Math.sin(time * 3.1) * 0.05;
      disc.rotation.z = Math.sin(time * 2.3 + at) * 0.04;
    },
  };
};

const buoyCar = () => (g) => {
  const shape = group(g);
  put(shape, ring(0.72, 0.28, 30), paint('#ff5a8a', { rough: 0.25 }), [0, 0.32, 0]);
  put(shape, cyl(0.6, 0.6, 0.1, 24), paint('#fff7ef', { rough: 0.3 }), [0, 0.2, 0]);
  const mate = group(g);
  return { shape, mate, seat: [0, 0.02, -0.1], seat2: [0, 0.3, 0.62] };
};

const ghostCar = () => (g) => {
  const shape = group(g);
  const body = paint('#2b4a3a', { rough: 0.6 }), edge = paint('#8a7a3a', { rough: 0.4, metal: 0.5 });
  put(shape, box(1.5, 0.6, 1.8, 0.2), body, [0, 0.35, 0]);
  put(shape, box(1.6, 0.1, 1.9, 0.04), edge, [0, 0.68, 0]);
  put(shape, box(1.4, 0.9, 0.18, 0.08), body, [0, 1.05, -0.75]);
  put(shape, ball(0.22), white(), [0, 0.62, 0.95]);
  for (const x of [-0.08, 0.08]) put(shape, ball(0.05), glow('#8dff9a', 1.2, 2.6), [x, 0.66, 1.14]);
  put(shape, box(0.22, 0.14, 0.14), white(), [0, 0.42, 0.98]);
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) put(shape, cyl(0.14, 0.14, 0.1, 10).rotateZ(Math.PI / 2), dark(), [x, 0.05, z]);
  const mate = group(g);
  neighbour(mate, 0.34, 0.66, -0.35);
  return { shape, mate, seat: [-0.34, 0.19, -0.35], seat2: [0.34, 0.19, -0.35] };
};

const mineCart = () => (g) => {
  const shape = group(g);
  const body = paint('#8a5a30', { rough: 0.9 }), iron = paint('#4a4650', { rough: 0.5, metal: 0.6 });
  put(shape, box(1.5, 0.6, 1.9, 0.14), body, [0, 0.4, 0]);
  for (const y of [0.18, 0.66]) put(shape, box(1.56, 0.08, 1.96, 0.02), iron, [0, y, 0]);
  put(shape, box(1.4, 0.7, 0.16, 0.06), body, [0, 1.0, -0.82]);
  // Le lance-balles, sur son pivot à l'avant.
  put(shape, cyl(0.07, 0.07, 0.4, 10), iron, [0, 0.9, 0.7]);
  put(shape, cyl(0.11, 0.14, 0.62, 14).rotateX(Math.PI / 2), paint('#e2475f', { rough: 0.3, metal: 0.4 }), [0, 1.13, 0.86]);
  put(shape, ring(0.12, 0.028, 16).rotateX(Math.PI / 2), gold(), [0, 1.13, 1.18]);
  for (const x of [-0.66, 0.66]) for (const z of [-0.62, 0.62]) put(shape, cyl(0.2, 0.2, 0.12, 14).rotateZ(Math.PI / 2), iron, [x, 0.1, z]);
  const mate = group(g);
  neighbour(mate, 0.34, 0.72, -0.4);
  return { shape, mate, seat: [-0.34, 0.25, -0.4], seat2: [0.34, 0.25, -0.4] };
};

// Le quai, sa toiture et son enseigne le long de la voie, du côté « way ».
function station(ctx, still, track, from, to, way, { name, color, roof = true, sign = true, level = 0, gap = 2 } = {}) {
  sample(track, (from + to) / 2, f);
  side.crossVectors(f.u, f.t).normalize().multiplyScalar(way);
  const mid = f.p.clone(), dir = f.t.clone(), out = side.clone();
  const angle = Math.atan2(dir.x, dir.z), length = to - from;
  const at = (along, across, y) => [mid.x + dir.x * along + out.x * (across + gap - 2), y, mid.z + dir.z * along + out.z * (across + gap - 2)];
  const height = Math.max(0.25, mid.y + 0.45 + level);
  put(still, box(1.7, height, length, 0.08), paint('#c98a50', { rough: 0.85 }), at(0, 2, height / 2), [0, angle, 0]);
  if (roof) {
    for (const s of [-1, 0, 1]) beam(still, at((s * length) / 2.2, 2.7, height), at((s * length) / 2.2, 2.7, height + 3), 0.08, dark(), 8);
    put(still, box(2.4, 0.18, length + 0.6, 0.06), cloth(color, '#fff4e4', 18), at(0, 2.3, height + 3.1), [0, angle, 0]);
    for (const p of swag(at(-length / 2, 3.45, height + 2.9), at(length / 2, 3.45, height + 2.9), 20, 0.2)) ctx.bulbs.push(p);
  } else {
    // 2. Sans toiture, la guirlande court entre deux mâts.
    for (const s of [-1, 1]) beam(still, at((s * length) / 2.2, 2.7, height), at((s * length) / 2.2, 2.7, height + 3), 0.07, dark(), 8);
    for (const p of swag(at(-length / 2.2, 2.7, height + 3), at(length / 2.2, 2.7, height + 3), 16, 0.35)) ctx.bulbs.push(p);
  }
  ctx.solids.push(...Array.from({ length: Math.ceil(length / 1.4) }, (_, i) => {
    const [x, , z] = at(-length / 2 + 0.7 + i * 1.4, 2, 0);
    return { x, z, r: 0.85, tall: height };
  }));
  if (sign) {
    const [x, , z] = at(0, 3.1, 0);
    const plate = board(name, color, 5.4, 1.25);
    plate.position.set(x, height + 4, z);
    plate.rotation.y = Math.atan2(out.x, out.z);
    const back = plate.clone();
    back.rotation.y += Math.PI;
    ctx.root.add(plate, back);
  }
  const [x, , z] = at(0, 3.9, 0);
  return { x, z, at, angle };
}

// ---------- 52. Le grand huit à loopings ----------
function grand(ctx) {
  const track = TRACES.grand();
  const still = group(ctx.still);
  const redraw = scenery(ctx, (ctx, parent, line) => buildTrack(ctx, parent, line, { rail: '#ff4f8b', spine: '#3f2a8e', tie: '#ffd23f', every: 8 }));
  redraw(track);
  // 257. Là où la voie passe à hauteur d'homme, on ne la traverse pas à pied.
  for (let s = 0; s < track.length; s += 0.8) {
    sample(track, s, f);
    if (f.p.y > 0.45 && f.p.y < 2.4) ctx.late.push({ x: f.p.x, z: f.p.z, r: 0.7, h: f.p.y + 0.3 });
  }
  const quai = station(ctx, still, track, 1, 15, 1, { name: 'Le Tourbillon Royal', color: '#e2475f' });
  trackRide(ctx, {
    id: 'grand', name: 'Le Tourbillon Royal', track, spot: { x: quai.x, z: quai.z }, cars: 4, gap: 2.2, distance: 10, car: coasterCar('#e2475f', '#ffc531'),
    stretch: true, longer: TRACES.grand, figures: true, redraw, sizes: [['mini', 0.7], ['petit', 0.85], ['normal', 1], ['grand', 1.2], ['géant', 1.35]], sizeTitle: 'Taille des wagons',
  });
}

// ---------- 61. Le grand huit suspendu ----------
function faucon(ctx) {
  const track = TRACES.faucon();
  const still = group(ctx.still);
  const redraw = scenery(ctx, (ctx, parent, line) => buildTrack(ctx, parent, line, { rail: '#1fbf8f', spine: '#0b4a3a', tie: '#fff7ef', supports: 'arch', every: 8 }));
  redraw(track);
  const quai = station(ctx, still, track, 0.5, 11.5, 1, { name: 'Le Faucon suspendu', color: '#2fae5f', roof: false, level: -2.3 });
  trackRide(ctx, {
    id: 'faucon', name: 'Le Faucon suspendu', track, stop: 6, spot: { x: quai.x, z: quai.z }, cars: 3, gap: 2.1, lift: -2.05, distance: 9,
    car: hangingCar('#2fae5f'), eyeHeight: 1.35, stretch: true, longer: TRACES.faucon, figures: true, redraw, sizes: [['mini', 0.7], ['petit', 0.85], ['normal', 1], ['grand', 1.2], ['géant', 1.35]], sizeTitle: 'Taille des wagons',
  });
}

// ---------- 56. Le rafting à tourbillons ----------
// L'eau du canal : des filets clairs qui filent et de l'écume le long des berges.
function riverMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const deep = g.createLinearGradient(0, 0, 256, 0);
  deep.addColorStop(0, '#8fe3ee');
  deep.addColorStop(0.22, '#35b6d8');
  deep.addColorStop(0.5, '#1c8fc4');
  deep.addColorStop(0.78, '#35b6d8');
  deep.addColorStop(1, '#8fe3ee');
  g.fillStyle = deep;
  g.fillRect(0, 0, 256, 256);
  g.lineCap = 'round';
  const roll = (i, k) => (Math.abs(Math.sin(i * 91.7 + k * 13.1) * 4375.5) % 1);
  // Chaque trait est dessiné deux fois, à un motif d'écart, pour que l'eau se raccorde.
  const stroke = (x, y, long, width, color, bend) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    for (const dy of [0, -256, 256]) {
      g.beginPath();
      g.moveTo(x, y + dy);
      g.quadraticCurveTo(x + bend, y + dy + long / 2, x, y + dy + long);
      g.stroke();
    }
  };
  for (let i = 0; i < 90; i++) stroke(14 + roll(i, 1) * 228, roll(i, 2) * 256, 18 + roll(i, 3) * 60, 1 + roll(i, 4) * 3, `rgba(255,255,255,${0.12 + roll(i, 5) * 0.3})`, (roll(i, 6) - 0.5) * 16);
  for (let i = 0; i < 150; i++) {
    const x = roll(i, 7) < 0.5 ? roll(i, 8) * 26 : 256 - roll(i, 8) * 26, y = roll(i, 9) * 256;
    g.fillStyle = `rgba(255,255,255,${0.35 + roll(i, 10) * 0.55})`;
    for (const dy of [0, -256, 256]) {
      g.beginPath();
      g.arc(x, y + dy, 1.5 + roll(i, 11) * 5, 0, Math.PI * 2);
      g.fill();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

function rafting(ctx) {
  const track = TRACES.rafting();
  const still = group(ctx.still);
  const flow = riverMap();
  const water = mat('#ffffff', { rough: 0.06, metal: 0.15, realColor: '#c4dce4', side: THREE.DoubleSide, map: flow });
  // Le canal : un ruban d'eau qui court, puis deux berges de terre et d'herbe.
  const n = Math.round(track.length / 0.8);
  const ribbon = (from, to, lift, material, drop = 0) => {
    const pos = [], uv = [], index = [];
    for (let i = 0; i <= n; i++) {
      sample(track, (i / n) * track.length, f);
      side.crossVectors(f.u, f.t).normalize();
      [from, to].forEach((w, k) => {
        pos.push(f.p.x + side.x * w, f.p.y + lift - (k === (drop < 0 ? 0 : 1) ? Math.abs(drop) : 0) + side.y * w, f.p.z + side.z * w);
        uv.push(k, ((i / n) * track.length) / 6);
      });
      if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  // Posé à part : la texture de l'eau défile, on ne le fond pas avec le décor.
  const river = put(ctx.moving, ribbon(-2.15, 2.15, -0.1, water), water, [0, 0, 0]);
  river.receiveShadow = true;
  river.castShadow = false;
  const earth = paint('#8a6a48', { rough: 1, side: THREE.DoubleSide }), grass = paint('#5fae4a', { rough: 1, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    put(still, ribbon(s * 2.15, s * 2.5, -0.02, earth), earth, [0, 0, 0]);
    put(still, ribbon(s * 2.5, s * 3.5, -0.04, grass, s * 0.5), grass, [0, 0, 0]);
  }
  ctx.updaters.push((dt) => (flow.offset.y = (flow.offset.y - dt * 0.55) % 1));
  const rock = [stone(), paint('#8d8398', { rough: 1 }), paint('#a99c8e', { rough: 1 })];
  const moss = paint('#4f9a3f', { rough: 1 }), reed = paint('#6fae3f', { rough: 0.9 }), tip = paint('#7a4a2a', { rough: 0.9 });
  const pebble = [0, 1, 2].map((k) => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bump = 1 + Math.sin(p.getX(i) * 4.1 + k * 2) * 0.13 + Math.sin(p.getZ(i) * 5.3 + p.getY(i) * 3.7 + k) * 0.11;
      p.setXYZ(i, p.getX(i) * bump, p.getY(i) * bump * 0.72, p.getZ(i) * bump);
    }
    g.computeVertexNormals();
    return g;
  });
  // La bouée fait 1,7 m de rayon : aucun rocher, aucun pilier ne doit s'en approcher davantage,
  // même dans les virages serrés ou là où le canal passe au-dessus de lui-même.
  const way = trail(track);
  for (let s = 0, i = 0; s < track.length; s += 1.05, i++) {
    sample(track, s, f);
    side.crossVectors(f.u, f.t).normalize();
    for (const w of [-2.75, 2.75]) {
      const y = f.p.y + 0.05 + side.y * w + Math.sin(i * 2.7 + w) * 0.12;
      const r = 0.55 + Math.sin(i * 1.9 + w) * 0.2;
      const x = f.p.x + side.x * w, z = f.p.z + side.z * w;
      // Du côté du quai, à la gare, il n'y a pas de rochers.
      if (w > 0 && (s < 9 || s > track.length - 1.5)) continue;
      if (way.some((p) => y + r > p.y && y - r < p.y + 1.5 && Math.hypot(x - p.x, z - p.z) < 1.82 + r + p.lean * 1.1)) continue;
      const kind = (i + (w > 0 ? 1 : 0)) % 3;
      put(still, pebble[kind], rock[kind], [x, y, z], [Math.sin(i) * 0.3, i * 2.1, Math.cos(i * 1.3) * 0.3], [r, r, r]);
      if ((i * 7 + (w > 0 ? 3 : 0)) % 5 === 0) put(still, ball(1, 10, 8), moss, [x, y + r * 0.52, z], null, [r * 0.75, r * 0.3, r * 0.75]);
      // Des touffes de roseaux derrière les rochers.
      if ((i + (w > 0 ? 4 : 0)) % 7 === 0) {
        for (let k = 0; k < 5; k++) {
          const rx = x + side.x * Math.sign(w) * 0.75 + Math.sin(k * 2.2) * 0.22, rz = z + side.z * Math.sign(w) * 0.75 + Math.cos(k * 2.2) * 0.22;
          put(still, cyl(0.018, 0.03, 1, 5), reed, [rx, y + 0.45, rz], [Math.sin(k) * 0.15, 0, Math.cos(k * 3) * 0.15]);
          if (k % 2 === 0) put(still, ball(0.055, 8, 8), tip, [rx, y + 0.97, rz], null, [1, 2.4, 1]);
        }
      }
    }
    if (f.p.y > 2.2 && i % 4 === 0 && !cuts(way, [f.p.x, 0, f.p.z], [f.p.x, f.p.y - 0.4, f.p.z], 2.1, 1.6, s)) {
      beam(still, [f.p.x, 0, f.p.z], [f.p.x, f.p.y - 0.4, f.p.z], 0.28, wood(), 8);
      placeOn(put(still, box(3.8, 0.3, 0.6), wood(), [0, 0, 0]), track, s, -0.55);
    }
    ctx.solids.push({ x: f.p.x, z: f.p.z, r: 2.9, tall: f.p.y + 1 });
  }
  // Des canards qui barbotent contre la berge et une arche de rondins avant la chute.
  const yellow = paint('#ffd23f', { rough: 0.5 }), beak = paint('#ff8a2a', { rough: 0.5 });
  const ducks = [0.3, 0.46, 0.62, 0.8].map((u, k) => {
    const g = group(ctx.moving);
    put(g, ball(0.24), yellow, [0, 0.12, 0], null, [1, 0.8, 1.25]);
    put(g, ball(0.15), yellow, [0, 0.38, 0.2]);
    put(g, cone(0.06, 0.16, 8), beak, [0, 0.36, 0.38], [Math.PI / 2, 0, 0]);
    for (const x of [-0.06, 0.06]) put(g, ball(0.022, 6, 5), dark(), [x, 0.43, 0.32]);
    bake(g);
    sample(track, u * track.length, f);
    side.crossVectors(f.u, f.t).normalize();
    g.position.copy(f.p).addScaledVector(side, k % 2 ? 1.85 : -1.85);
    g.position.y -= 0.12;
    g.rotation.y = Math.atan2(f.t.x, f.t.z) + (k % 2 ? 0.4 : -0.4);
    return { g, y: g.position.y, turn: g.rotation.y };
  });
  ctx.updaters.push((dt, time) => ducks.forEach((d, k) => {
    d.g.position.y = d.y + Math.sin(time * 2.6 + k * 1.7) * 0.05;
    d.g.rotation.y = d.turn + Math.sin(time * 0.7 + k) * 0.35;
  }));
  sample(track, track.marks.chute, f);
  side.crossVectors(f.u, f.t).normalize();
  const gate = [-3.1, 3.1].map((w) => [f.p.x + side.x * w, f.p.y, f.p.z + side.z * w]);
  for (const [x, y, z] of gate) beam(still, [x, 0, z], [x, y + 3.4, z], 0.22, wood(), 8);
  beam(still, [gate[0][0], gate[0][1] + 3.3, gate[0][2]], [gate[1][0], gate[1][1] + 3.3, gate[1][2]], 0.26, wood(), 8);
  for (let k = 1; k < 6; k++) put(still, ball(0.13), glow(k % 2 ? '#ffd23f' : '#ff7ab8', 0.9, 2.6), [gate[0][0] + ((gate[1][0] - gate[0][0]) * k) / 6, gate[0][1] + 2.95, gate[0][2] + ((gate[1][2] - gate[0][2]) * k) / 6]);
  // Des sapins et des rochers autour du canal.
  const c = PLUS.rafting;
  for (let i = 0; i < 46; i++) {
    const x = c.x + Math.sin(i * 47.3) * (c.w / 2), z = c.z + Math.cos(i * 29.7) * (c.d / 2);
    if (!ctx.free(x, z, 2.6)) continue;
    const h = 2.4 + (i % 5) * 0.5;
    put(still, cyl(0.14, 0.2, 1, 7), wood(), [x, 0.5, z]);
    put(still, cone(h * 0.34, h, 9), paint(i % 3 ? '#2e8b57' : '#3fa86a', { rough: 1 }), [x, 1 + h / 2, z]);
  }
  const quai = station(ctx, still, track, 0.5, 7.5, 1, { name: 'Les Rapides', color: '#1f9ad6', roof: false, gap: 3.05 });
  const foam = () => {
    sample(track, track.marks.splash, f);
    tmp.copy(f.p).setY(f.p.y + 0.6);
    for (let i = 0; i < 4; i++) ctx.effects.confetti.burst(tmp.setY(f.p.y + 0.4 + i * 0.4), 60, 7, 0.5, i % 2 ? '#ffffff' : '#bfeaff', 3);
    sound.hiss(1.2, { freq: 900, q: 0.6, gain: 0.5, to: 300 });
  };
  trackRide(ctx, {
    id: 'rafting', name: 'Les Rapides', track, stop: 4, spot: { x: quai.x, z: quai.z }, cars: 1, car: raftCar(), distance: 8, roll: 0.3, follow: false,
    harness: false, actName: 'Éclabousser', sizes: [['mini', 0.65], ['petite', 0.8], ['normale', 1], ['grande', 1.15], ['géante', 1.25]], sizeTitle: 'Taille de la bouée',
    triggers: [{ at: 'splash', run: foam }],
    act(rider) {
      rider.cheer();
      sample(this.track, this.s, f);
      ctx.effects.confetti.burst(tmp.copy(f.p).setY(f.p.y + 0.7), 50, 4, 0.35, '#bfeaff', 2);
      sound.hiss(0.5, { freq: 1500, q: 0.7, gain: 0.35, to: 500 });
    },
  });
}

// ---------- 57. Le toboggan aquatique ----------
// La gouttière, ses piliers, la tour de départ et le bassin : redessinés quand le tracé s'allonge.
function slideway(ctx, parent, track) {
  // La gouttière : une demi-coque colorée qui suit la descente.
  const n = Math.round(track.length / 0.5), SEG = 8;
  const inner = [paint('#ffcf3f', { rough: 0.2, side: THREE.DoubleSide }), paint('#2fb8e6', { rough: 0.2, side: THREE.DoubleSide })];
  const CHUNK = 6;
  for (let c = 0; c < n; c += CHUNK) {
    const pos = [], index = [];
    const rows = Math.min(CHUNK, n - c);
    for (let i = 0; i <= rows; i++) {
      sample(track, ((c + i) / n) * track.length, f);
      side.crossVectors(f.u, f.t).normalize();
      for (let j = 0; j <= SEG; j++) {
        const a = -1.9 + (j / SEG) * 3.8, r = 1.25;
        tmp.copy(f.p).addScaledVector(side, Math.sin(a) * r).addScaledVector(f.u, r - Math.cos(a) * r - 0.05);
        pos.push(tmp.x, tmp.y, tmp.z);
      }
      if (i < rows) for (let j = 0; j < SEG; j++) {
        const k = i * (SEG + 1) + j;
        index.push(k, k + SEG + 1, k + 1, k + 1, k + SEG + 1, k + SEG + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    put(parent, g, inner[(c / CHUNK) % 2], [0, 0, 0]);
  }
  // Un pilier sous la gouttière, ou, s'il devait traverser une boucle plus basse, un mât à côté
  // et un bras qui la soutient par-dessous.
  const way = trail(track), post = paint('#dfe8f5', { rough: 0.5 });
  for (let s = 4; s < track.length; s += 6) {
    sample(track, s, f);
    if (f.p.y <= 1.4) continue;
    const top = f.p.y - 0.15;
    if (!cuts(way, [f.p.x, 0, f.p.z], [f.p.x, top, f.p.z], 1.6, 2, s)) {
      beam(parent, [f.p.x, 0, f.p.z], [f.p.x, top, f.p.z], 0.2, post, 8);
      continue;
    }
    side.crossVectors(f.u, f.t).setY(0).normalize();
    for (const d of [2.4, -2.4, 3.2, -3.2, 4.2, -4.2]) {
      const x = f.p.x + side.x * d, z = f.p.z + side.z * d;
      if (cuts(way, [x, 0, z], [x, top, z], 1.6, 2) || cuts(way, [x, top, z], [f.p.x, top, f.p.z], 1.6, 2, s)) continue;
      beam(parent, [x, 0, z], [x, top, z], 0.2, post, 8);
      beam(parent, [x, top, z], [f.p.x, top, f.p.z], 0.13, post, 8);
      ctx.solids.push({ x, z, r: 0.35, tall: top });
      break;
    }
  }
  // La tour de départ, son escalier et le bassin d'arrivée.
  const a = track.P[0], b = track.P[track.N - 1];
  // Les pieds de la tour sont à l'arrière : à l'avant, le tube tourne juste en dessous.
  for (const z of [-1.6, 1.6]) {
    beam(parent, [a.x - 4, 0, a.z + z], [a.x - 4, a.y + 2.6, a.z + z], 0.2, wood(), 8);
    beam(parent, [a.x + 0.4, a.y - 0.5, a.z + z], [a.x - 4, a.y - 4.5, a.z + z], 0.16, wood(), 8);
    beam(parent, [a.x + 0.4, a.y - 0.4, a.z + z], [a.x + 0.4, a.y + 2.6, a.z + z], 0.14, wood(), 8);
  }
  put(parent, box(4.6, 0.3, 3.8), wood(), [a.x - 1.5, a.y - 0.35, a.z]);
  put(parent, cone(3.4, 1.8, 4), cloth('#1f9ad6', '#fff4e4', 12), [a.x - 1.5, a.y + 3.5, a.z], [0, Math.PI / 4, 0]);
  const steps = Math.round(a.y / 0.75);
  for (let i = 1; i <= steps; i++) put(parent, box(1.4, 0.16, 0.5), wood(), [a.x - 4.6, (i / steps) * (a.y - 0.4), a.z + 7 - (i * 7.2) / steps]);
  put(parent, ring(4.4, 0.35, 40), stone(), [b.x, 0.3, b.z]);
  put(parent, cyl(4.3, 4.3, 0.12, 40), mat('#4fc3ea', { rough: 0.08, metal: 0.1, realColor: '#2a7f9e' }), [b.x, 0.24, b.z]);
  if (!ctx.slid) ctx.solids.push({ x: b.x, z: b.z, r: 4.7, tall: 1 }, { x: a.x - 1.5, z: a.z, r: 2.9, tall: a.y });
}

function aquagliss(ctx) {
  const track = TRACES.aquagliss();
  const still = group(ctx.still);
  const draw = scenery(ctx, slideway);
  const redraw = (line) => { draw(line); ctx.slid = true; };
  redraw(track);
  const a = track.P[0], b = track.P[track.N - 1];
  const spot = { x: a.x - 6.4, z: a.z + 7.6 };
  signpost(ctx.root, still, spot.x - 2.4, spot.z + 1.4, 'Aquagliss', '#1f9ad6', 0);
  trackRide(ctx, {
    id: 'aquagliss', name: 'Aquagliss géant', track, closed: false, stop: 0, wait: 2.5, spot, cars: 1, car: buoyCar(), pose: 'slide', distance: 9, roll: 0.5,
    harness: false, actName: 'Lever les bras', redraw, longer: (n) => TRACES.aquagliss(n), courses: ['plouf', 'grand plouf', 'cascade', 'torrent', 'chutes géantes'], sizes: [['mini', 0.65], ['petite', 0.8], ['normale', 1], ['grande', 1.2], ['géante', 1.35]], sizeTitle: 'Taille de la bouée',
    speed: (t, s) => clamp(5 + s * 0.16, 5, 15),
    end(mine) {
      for (let i = 0; i < 3; i++) ctx.effects.confetti.burst(tmp.set(b.x, 0.6 + i * 0.5, b.z), 70, 6, 0.5, i % 2 ? '#ffffff' : '#9fe0ff', 4);
      if (mine) sound.hiss(1, { freq: 1000, q: 0.6, gain: 0.45, to: 300 });
    },
    act(rider) { rider.cheer(); sound.voice('youhou'); },
  });
}

// ---------- 53. Le train fantôme ----------
function fantome(ctx) {
  const tracks = [TRACES.fantome(0), TRACES.fantome(1)];
  const track = tracks[0];
  const still = group(ctx.still);
  const roof = group(ctx.root);
  const front = group(roof);
  const inner = group(ctx.root); // les surfaces peintes, dehors comme dedans
  const live = group(ctx.moving);
  const wall = paint('#2a2036', { rough: 0.9 }), trim = paint('#6a4a9a', { rough: 0.6 }), black = paint('#0b0710', { rough: 1 });
  const x0 = -58.5, x1 = -36.5, z0 = -17.5, z1 = -4.6, H = 3.6, mx = (x0 + x1) / 2;
  // Dehors, de la vieille pierre ; dedans, ce qu'en montrent les bougies.
  const facade = mat('#efe8ff', { map: stoneTexture(11, false, 100), rough: 0.95 });
  const stones = selfLit(stoneTexture(4)), planks = selfLit(plankTexture(15, false));
  const d = decor();
  put(still, box(x1 - x0, 0.1, z1 - z0), black, [mx, 0.05, (z0 + z1) / 2]);
  ground(inner, planks, x0 + 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15, 0.11);
  put(still, box(x1 - x0, H, 0.3), wall, [mx, H / 2, z0]);
  for (const x of [x0, x1]) put(still, box(0.3, H, z1 - z0), wall, [x, H / 2, (z0 + z1) / 2]);
  lining(inner, facade, x0, z0 - 0.16, x1, z0 - 0.16, H, Math.PI);
  lining(inner, facade, x0 - 0.16, z0, x0 - 0.16, z1, H, -Math.PI / 2);
  lining(inner, facade, x1 + 0.16, z0, x1 + 0.16, z1, H, Math.PI / 2);
  lining(inner, stones, x0, z0 + 0.16, x1, z0 + 0.16, H, 0);
  lining(inner, stones, x0 + 0.16, z0, x0 + 0.16, z1, H, Math.PI / 2);
  lining(inner, stones, x1 - 0.16, z0, x1 - 0.16, z1, H, -Math.PI / 2);
  // La façade, percée là où la voie entre et sort.
  const holes = [];
  for (let i = 1; i < track.N; i++) if ((track.P[i - 1].z - z1) * (track.P[i].z - z1) < 0) holes.push(track.P[i].x);
  holes.sort((p, q) => p - q);
  const piece = (a, b, height, y) => {
    put(front, box(b - a, height, 0.3), wall, [(a + b) / 2, y + height / 2, z1]);
    lining(front, facade, a, z1 + 0.16, b, z1 + 0.16, height, 0, 4.8, y);
    lining(front, stones, a, z1 - 0.16, b, z1 - 0.16, height, Math.PI, 4.8, y);
  };
  let from = x0;
  // La voie franchit la façade de biais : l'ouverture laisse de la marge au wagonnet.
  for (const hole of [...holes, x1 + 1.65]) {
    const to = Math.min(x1, hole - 1.65);
    if (to > from + 0.2) piece(from, to, H, 0);
    from = hole + 1.65;
  }
  // Chaque ouverture est une gueule : des crocs, deux yeux, des lambeaux de rideau.
  for (const hole of holes) {
    piece(hole - 1.65, Math.min(x1, hole + 1.65), 0.6, H - 0.6);
    put(front, new THREE.TorusGeometry(1.65, 0.2, 8, 28, Math.PI), trim, [hole, 1.4, z1 + 0.2]);
    for (let i = 1; i < 10; i++) {
      const a = (i / 10) * Math.PI, long = i % 2 ? 0.55 : 0.32;
      put(front, cone(0.11, long, 8), white(), [hole + Math.cos(a) * 1.5, 1.4 + Math.sin(a) * 1.5 - long / 2, z1 + 0.22], [Math.PI, 0, 0]);
    }
    d.eyes(front, hole, H + 0.12, z1 + 0.26, 0, '#ff3a2a', 0.2);
    for (let i = 0; i < 7; i++) put(front, box(0.2, 0.3 + ((i * 5) % 4) * 0.12, 0.03), black, [hole - 1.2 + i * 0.4, 2.55 - ((i * 5) % 4) * 0.06, z1], [0, 0, ((i % 3) - 1) * 0.09]);
  }
  // Toit, tours penchées, crâne géant et fenêtres qui luisent.
  put(roof, box(x1 - x0 + 0.6, 0.3, z1 - z0 + 0.6), paint('#1c1430', { rough: 0.9 }), [mx, H + 0.15, (z0 + z1) / 2]);
  for (const [x, z, tall, lean] of [[x0 + 1.4, z1 - 1.6, 2.4, 0.07], [x1 - 1.4, z1 - 1.6, 2.6, -0.08], [mx, z1 - 2.4, 3.8, 0.02], [x0 + 1.4, z0 + 1.6, 1.8, -0.05], [x1 - 1.4, z0 + 1.6, 1.6, 0.09]]) {
    const tower = group(roof, x, H, z);
    tower.rotation.z = lean;
    put(tower, cyl(1.15, 1.35, tall, 10), paint('#8a76b0', { rough: 0.95 }), [0, tall / 2, 0]);
    put(tower, cone(1.65, 2.8, 10), paint('#4c3878', { rough: 0.9 }), [0, tall + 1.4, 0]);
    put(tower, ball(0.16), gold(), [0, tall + 2.85, 0]);
    for (const a of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) put(tower, box(0.5, 0.8, 0.1), glow('#ffb52e', 0.7, 2.4), [Math.sin(a) * 1.24, tall * 0.55, Math.cos(a) * 1.24], [0, a, 0]);
  }
  const big = d.skull(roof, mx - 5.5, H + 1.35, z1 + 0.1, 5.6, '#8dff6a');
  big.rotation.z = -0.08;
  const title = board('Le Train Fantôme', '#7c4fc0', 9, 1.7);
  title.position.set(mx + 2.6, H + 0.95, z1 + 0.45);
  roof.add(title);
  // Les côtés et le dos ne sont pas des murs nus : contreforts, fenêtres à barreaux, tombes, enseigne.
  const side3 = [[x0 - 0.16, z0, 0, 1, -1, 0, z1 - z0], [x1 + 0.16, z0, 0, 1, 1, 0, z1 - z0], [x0, z0 - 0.16, 1, 0, 0, -1, x1 - x0]];
  for (const [ox, oz, ux, uz, nx, nz, length] of side3) {
    const at = (along, out, y) => [ox + ux * along + nx * out, y, oz + uz * along + nz * out];
    const ry = Math.atan2(nx, nz), bays = Math.round(length / 3.4);
    for (let i = 0; i <= bays; i++) {
      const along = 0.3 + (i * (length - 0.6)) / bays;
      put(still, box(0.55, H + 0.3, 0.45, 0.08), paint('#9a86c0', { rough: 0.95 }), at(along, 0.15, (H + 0.3) / 2), [0, ry, 0]);
      put(still, cone(0.42, 0.7, 4), wall, at(along, 0.15, H + 0.65), [0, ry + Math.PI / 4, 0]);
      if (i === bays) continue;
      const mid = along + (length - 0.6) / bays / 2;
      put(still, box(1, 1.3, 0.1, 0.05), glow(i % 2 ? '#8dff6a' : '#ff9a3a', 0.55, 2.2), at(mid, 0.04, 1.75), [0, ry, 0]);
      for (const k of [-0.25, 0.25]) put(still, box(0.08, 1.4, 0.08), black, at(mid + k, 0.12, 1.75), [0, ry, 0]);
      put(still, box(1.3, 0.14, 0.24), wall, at(mid, 0.1, 2.48), [0, ry, 0]);
      d.eyes(still, ...at(mid, 0.14, 1.9), ry, '#1a0a10', 0.07);
      const [tx, , tz] = at(mid + (i % 2 ? 0.5 : -0.4), 0.75, 0);
      if (i % 3 === 2) d.pumpkin(still, tx, 0, tz, 1).rotation.y = ry;
      else d.tombstone(still, tx, tz, ry + (i % 2 ? 0.2 : -0.15), 0.65);
    }
    const name = board('Le Train Fantôme', '#7c4fc0', 6.4, 1.3);
    name.position.set(...at(length / 2, 0.45, H - 0.45));
    name.rotation.y = ry;
    ctx.root.add(name);
  }
  for (const x of [-52.6, -48.4, -44.2]) {
    d.pumpkin(still, x, 0, z1 + 0.55, 1);
    d.candle(still, x + 0.6, 0, z1 + 0.45, 0.5);
  }
  // ----- Dedans -----
  for (const [a, b, e, g] of [[-54.85, -6.6, -42.35, -6.6], [-44, -10.8, -44, -8.4]]) {
    const flat = b === g, face = flat ? [0, Math.PI] : [Math.PI / 2, -Math.PI / 2];
    put(still, box(flat ? e - a : 0.16, 2.6, flat ? 0.16 : g - b), wall, [(a + e) / 2, 1.3, (b + g) / 2]);
    lining(inner, stones, a, b + (flat ? 0.09 : 0), e + (flat ? 0 : 0.09), g + (flat ? 0.09 : 0), 2.6, face[0]);
    lining(inner, stones, a - (flat ? 0 : 0.09), b - (flat ? 0.09 : 0), e - (flat ? 0 : 0.09), g - (flat ? 0.09 : 0), 2.6, face[1]);
  }
  for (const [x, z] of [[-37.2, -7.6], [-37.2, -11.4]]) d.coffin(still, x, 0.1, z, -Math.PI / 2, z < -9);
  for (let i = 0; i < 7; i++) d.tombstone(still, -55 + i * 2.6 + (i % 2) * 0.4, -16.95, (i % 3 - 1) * 0.2, 0.8);
  for (const [x, z, sc] of [[-37.4, -16.5, 1.4], [-57.6, -16.4, 1.2], [-37.3, -5.6, 0.9], [-42.6, -10.2, 1], [-50.6, -8.7, 0.75]]) d.pumpkin(still, x, 0.1, z, sc);
  for (const [x, z] of [[-37.1, -9.4], [-37.1, -13.6], [-44.4, -11.2], [-50.2, -16.9], [-41, -16.9], [-57.8, -13.8], [-57.9, -8.4], [-44.8, -7.3], [-48.4, -8.7]]) {
    d.candle(still, x, 0.1, z, 0.65);
    d.candle(still, x + 0.14, 0.1, z + 0.12, 0.4);
    d.candle(still, x - 0.1, 0.1, z + 0.18, 0.25);
  }
  for (const [x, z, long] of [[-40.6, -10.4, 1.1], [-38, -13.5, 1.6], [-46, -14, 1], [-50, -10.4, 0.8], [-56, -14.6, 1.5], [-53, -15, 1.1], [-41, -6.6, 0.7]]) d.chain(still, x, H, z, long);
  for (const [x, y, z, ry, size] of [[-39, 3.05, -7.2, 0, 1.3], [-44.6, 2.95, -12.6, Math.PI / 2, 1.4], [-49.6, 2.95, -12, Math.PI / 2, 1.5], [-57, 3, -7.4, 0, 1.3], [-37.3, 2.8, -16.6, -Math.PI / 4, 1.6], [-57.7, 2.8, -16.6, Math.PI / 4, 1.6], [-57.7, 2.8, -5.4, (3 * Math.PI) / 4, 1.4], [-37.3, 2.8, -5.4, (-3 * Math.PI) / 4, 1.4]]) d.cobweb(still, x, y, z, ry, size);
  for (const [x, y, z, ry] of [[-36.72, 2.4, -13, -Math.PI / 2], [-46.5, 2.7, -17.3, 0], [-52.6, 1.5, -17.3, 0], [-58.3, 2.2, -15.6, Math.PI / 2], [-51, 2.2, -6.74, Math.PI], [-46.4, 1.3, -6.74, Math.PI]]) d.eyes(still, x, y, z, ry, ry ? '#ff3a2a' : '#ffe23a', 0.09);
  for (const [x, y, z, ry] of [[-42.6, 1.9, -17.2, 0], [-48.8, 2.3, -6.8, Math.PI], [-58.2, 1.6, -8.4, Math.PI / 2]]) d.skull(still, x, y, z, 1.7, '#8dff6a').rotation.y = ry;
  const mists = [[-39, -9], [-44, -13], [-50, -12.4], [-46, -15.2], [-55.6, -12], [-57, -7.6], [-41, -15.6]].map(([x, z]) => d.mist(live, x, 0.24, z, 4.6));
  bake(inner);
  ctx.solids.push({ x: mx, z: (z0 + z1) / 2, hw: (x1 - x0) / 2 + 0.3, hd: (z1 - z0) / 2 + 0.3, tall: H });

  // ----- Ceux qui guettent au bord de la voie -----
  const shout = (low, high) => () => {
    sound.tone(low, 0.9, { type: 'sawtooth', gain: 0.17, to: high });
    sound.hiss(0.6, { freq: 800, q: 1.3, gain: 0.35, to: 2600 });
  };
  const cackle = () => [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => sound.tone(640 - i * 40, 0.14, { type: 'square', gain: 0.1, to: 920 - i * 50 }), i * 150));
  const clang = () => (sound.tone(95, 1.1, { type: 'square', gain: 0.16, to: 60 }), sound.hiss(0.3, { freq: 3400, q: 4, gain: 0.35 }));
  const lurkers = [];
  // « way » : le chemin où elle guette (null : les deux). « at » : la distance sur la voie.
  const lurk = (way, at, hand, kind, o = {}) => {
    sample(tracks[way ?? 0], at, f);
    side.crossVectors(f.u, f.t).normalize();
    const by = f.p.clone(), ahead = f.t.clone();
    const home = by.clone().addScaledVector(side, hand * (o.off ?? 1.7));
    const it = creature(live, kind, d);
    it.g.position.set(home.x, o.y ?? 0, home.z);
    // Tournée vers le wagonnet qui arrive.
    it.g.rotation.y = Math.atan2(by.x - ahead.x * 2 - home.x, by.z - ahead.z * 2 - home.z);
    it.g.scale.setScalar(o.scale ?? 1);
    it.g.visible = !o.hide;
    lurkers.push({ it, by, home, way, at, age: 9, done: false, lunge: 0.3, hold: 1.8, ...o });
  };
  const fork = tracks[0].marks.aiguillage, m0 = tracks[0].marks, m1 = tracks[1].marks;
  lurk(null, fork - 4.6, -1, 'fantome', { off: 1.6, hide: true, cry: shout(320, 980), tint: 'rgba(200, 230, 255, 0.5)' });
  // Le couloir des squelettes.
  lurk(0, fork + 5.5, -1, 'squelette', { off: 1.55, cry: shout(150, 620) });
  lurk(0, fork + 9.5, 1, 'mains', { off: 1.3, lunge: 0.15, hide: true, cry: shout(100, 400) });
  lurk(0, fork + 13.2, -1, 'sorciere', { off: 2.15, hide: true, cry: cackle, tint: 'rgba(120, 255, 130, 0.45)' });
  // Le couloir aux araignées.
  lurk(1, m1.aiguillage + 6, 1, 'araignee', { off: 1.45, lunge: 0.2, hide: true, cry: shout(150, 900), tint: 'rgba(255, 80, 60, 0.4)' });
  lurk(1, m1.aiguillage + 10.6, 1, 'vampire', { off: 1.6, hide: true, cry: shout(240, 1400), tint: 'rgba(255, 60, 80, 0.45)' });
  lurk(1, m1.jonction - 2.2, 1, 'araignee', { off: 1.3, scale: 0.7, lunge: 0.2, hide: true, cry: shout(180, 1000) });
  // La fin, commune : l'armure avant la montée, le grand crâne au sommet, le dernier fantôme après la chute.
  lurk(null, m0.jonction + 1, -1, 'armure', { off: 1.6, lunge: 0.15, cry: clang });
  // Le détour a ses propres guetteurs, plus petits : la place est comptée entre les deux voies.
  lurk(null, m0.detour + 1.6, -1, 'squelette', { off: 1.05, scale: 0.7, hide: true, cry: shout(170, 700) });
  lurk(null, m0.detour + 5.2, 1, 'araignee', { off: 1.05, scale: 0.65, lunge: 0.2, hide: true, cry: shout(200, 1100), tint: 'rgba(255, 80, 60, 0.4)' });
  lurk(null, m0.retour + 2.6, -1, 'sorciere', { off: 1.05, scale: 0.65, hide: true, cry: cackle, tint: 'rgba(120, 255, 130, 0.45)' });
  lurk(null, m0.sommet + 1.6, -1, 'mains', { off: 1.1, lunge: 0.15, hide: true, cry: shout(110, 440) });
  lurk(null, m0.chute + 0.8, 1, 'fantome', { off: 1.35, lunge: 0.2, hide: true, cry: shout(460, 1500), tint: 'rgba(200, 230, 255, 0.6)' });
  // Un convive attablé à gauche de l'entrée, et le grand crâne face à la montée.
  const skeleton = creature(live, 'squelette', d);
  skeleton.g.position.set(-37.7, -0.1, -14.6);
  skeleton.g.rotation.y = -0.6;
  const giant = creature(live, 'crane', d);
  giant.g.position.set(x0 + 0.75, 0.1, -12.2);
  giant.g.rotation.y = Math.PI / 2;
  giant.g.scale.setScalar(1.15);
  // Au bout du premier couloir, deux yeux énormes qui foncent sur le wagonnet.
  const stare = creature(live, 'yeux', d).g;
  stare.position.set(-39, 0.2, -17);
  const flock = bats(live, 16);
  flock.g.position.set(-39, 0.2, -9);

  // La lanterne du wagonnet.
  const lantern = new THREE.PointLight('#ffb070', 0, 8, 1.4);
  ctx.root.add(lantern);
  // La voie passe devant la maison : on ne la traverse pas à pied, et rien ne s'y installe.
  for (let s = 0; s < track.length; s += 0.9) {
    sample(track, s, f);
    if (f.p.z > z1 + 0.6) ctx.late.push({ x: f.p.x, z: f.p.z, r: 0.75, tall: 1.3 });
  }
  const quai = station(ctx, still, track, 0.5, 7.5, -1, { name: 'Embarquement', color: '#7c4fc0', roof: false, sign: false });
  const spot = { x: quai.x, z: quai.z };
  const triggers = [
    {
      at: 'entree',
      run(mine) {
        if (mine) sound.tone(110, 1.6, { type: 'sawtooth', gain: 0.12, to: 62 });
      },
    },
    {
      at: m0.entree + 7.6, // la porte
      run(mine, ride) {
        if (!mine) return;
        flock.burst();
        ctx.storm.k = 1;
        flash();
        sound.hiss(2, { freq: 170, q: 0.4, gain: 0.5, to: 40 });
        ctx.events.fright(ride);
      },
    },
    // À l'aiguillage : le manche à gauche ou à droite choisit le couloir.
    {
      at: fork - 0.4,
      run(mine, ride, entry) {
        const x = entry?.main?.x ?? 0;
        ride.way = x > 0.4 ? 1 : x < -0.4 ? 0 : mine ? ride.chosen ?? Math.round(Math.random()) : Math.round(Math.random());
        ride.chosen = null;
        if (mine) ctx.events.tell(ride, ride.way ? 'À droite : le couloir aux araignées !' : 'À gauche : le couloir des squelettes !');
      },
    },
    {
      at: 'chute',
      run(mine, ride) {
        if (!mine) return;
        sound.voice('cri');
        ctx.events.fright(ride);
      },
    },
  ];
  const { ride, train } = trackRide(ctx, {
    id: 'fantome', name: 'Le Train Fantôme', track, tracks, stop: 4, spot, cars: 1, car: ghostCar(), distance: 5.5, view0: 'bord', pitch0: 0.9,
    roll: 0.4, harness: false, triggers, actName: 'Choisir le couloir',
    arrive: () => sound.tone(220, 1.2, { type: 'sine', gain: 0.08, to: 90 }),
    act() {
      const base = this.base ?? this;
      base.chosen = base.chosen === 0 ? 1 : 0;
      ctx.events.tell(base, base.chosen ? 'Aiguillage réglé à droite.' : 'Aiguillage réglé à gauche.');
    },
  });
  ride.noStars = true; // rien de rose qui flotte dans le noir
  ride.tip = 'À l’aiguillage, poussez le manche à gauche ou à droite.';
  const car = train[0].g;
  const within = () => car.position.z < z1 - 0.2 && car.position.x > x0 && car.position.x < x1;
  ctx.dark.push((guest) => (guest?.base === ride && within() ? 0.96 : 0));
  let clack = 0, beat = 0;
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), dark = mine && within();
    lantern.intensity = dark ? 4.5 + Math.sin(time * 13) * 0.6 + Math.random() * 0.5 : 0;
    if (dark) lantern.position.set(car.position.x + Math.sin(ride.yaw) * 1.6, car.position.y + 1.7, car.position.z + Math.cos(ride.yaw) * 1.6);
    mists.forEach((m, i) => (m.rotation.y = time * 0.1 * (i % 2 ? 1 : -1)));
    flock.update(dt, time);
    // La montée : la chaîne claque et le cœur cogne.
    const climbing = dark && ride.s >= m0.jonction && ride.s < m0.chute && ride.way === 0;
    if (climbing && (clack -= dt) < 0) (clack = 0.4), sound.clack();
    if (climbing && (beat -= dt) < 0) (beat = 0.8), sound.tone(60, 0.14, { type: 'sine', gain: 0.32, to: 40 });
    const sees = dark && ride.way === 0 && ride.s < fork && car.position.x > -41;
    stare.visible = car.position.x > -41 ? ride.s < fork - 1.2 : true;
    const rush = sees ? THREE.MathUtils.smoothstep(ride.s, fork - 4, fork - 1.2) : 0;
    stare.position.z = -17 + rush * 5.4;
    stare.scale.setScalar(1 + rush * 0.25);
    for (const l of lurkers) {
      l.age += dt;
      // Après la jonction, le couloir de droite est plus long : les guetteurs communs s'y décalent d'autant.
      const ahead = l.at + (l.way === null && ride.way === 1 && l.at >= m0.jonction ? m1.jonction - m0.jonction : 0) - ride.s;
      if (mine && !l.done && ahead < (l.lead ?? 2.6) && ahead > -0.5 && (l.way === null || l.way === ride.way)) {
        l.done = true;
        l.age = 0;
        l.cry();
        flash(l.tint);
        ctx.events.fright(ride);
      }
      if (ahead > 4) l.done = false; // au tour suivant
      const t = l.age;
      const k = t < 0.18 ? t / 0.18 : t < l.hold ? 1 : Math.max(0, 1 - (t - l.hold) / 0.5);
      l.it.g.visible = !l.hide || k > 0.01;
      l.it.g.position.x = l.home.x + (l.by.x - l.home.x) * l.lunge * k;
      l.it.g.position.z = l.home.z + (l.by.z - l.home.z) * l.lunge * k;
      l.it.pose(k, time);
    }
    const close = dark ? Math.max(0, 1 - car.position.distanceTo(giant.g.position) / 5) : 0;
    giant.pose(close, time);
    skeleton.pose(dark ? 0.6 : 0, time);
  });
  // Vu de dehors, le toit et la façade s'effacent pour que l'on suive le wagonnet.
  ctx.views.push((viewer) => { roof.visible = !(viewer && viewer.base === ride && viewer.view !== 'bord'); });
}

// ---------- 78. La chasse aux cibles ----------
function cibles(ctx) {
  const track = TRACES.cibles();
  const still = group(ctx.still);
  buildTrack(ctx, still, track, { rail: '#6a4a2a', spine: '#4a3020', tie: '#9a6a3c', supports: 'none' });
  // Le décor du Far West : façades, cactus, tonneaux.
  const c = PLUS.cibles;
  for (const [x, z, color, label, ry] of [[123, 86, '#c0503a', 'Saloon', 0], [153, 88, '#3f7a9a', 'Banque', 0], [159, 120, '#8a6a3a', 'Shérif', -Math.PI / 2]]) {
    const house = group(still, x, 0, z, ry);
    put(house, box(8, 4.4, 1.2), paint(color, { rough: 0.9 }), [0, 2.2, 0]);
    put(house, box(8.6, 1.2, 0.4), paint('#e8c48a', { rough: 0.9 }), [0, 4.9, 0.5]);
    put(house, box(8.8, 0.24, 2), wood(), [0, 2.9, 1.2]);
    for (const s of [-3.8, 3.8]) beam(house, [s, 0, 2], [s, 2.9, 2], 0.1, wood(), 7);
    put(house, box(1.4, 2.2, 0.1), dark(), [0, 1.1, 0.65]);
    for (const s of [-2.6, 2.6]) put(house, box(1.4, 1.1, 0.1), glow('#ffd98a', 0.4, 2), [s, 1.6, 0.65]);
    const plate = board(label, '#a9693a', 5, 1.1);
    plate.position.set(x + Math.sin(ry) * 1.2, 5, z + Math.cos(ry) * 1.2);
    plate.rotation.y = ry;
    ctx.root.add(plate);
    ctx.solids.push({ x, z, hw: ry ? 1 : 4.2, hd: ry ? 4.2 : 1, tall: 5 });
  }
  const cactus = paint('#3f8a4f', { rough: 0.9 });
  for (let i = 0; i < 34; i++) {
    const x = c.x + Math.sin(i * 61.7) * (c.w / 2 + 3), z = c.z + Math.cos(i * 37.1) * (c.d / 2 + 3);
    if (!ctx.free(x, z, 1.6) || near(track, x, z, 2.6)) continue;
    if (i % 3) {
      const h = 1.4 + (i % 4) * 0.5;
      put(still, new THREE.CapsuleGeometry(0.25, h, 4, 10), cactus, [x, h / 2 + 0.2, z]);
      put(still, new THREE.CapsuleGeometry(0.15, 0.6, 4, 8), cactus, [x + 0.42, h * 0.7, z]);
      beam(still, [x, h * 0.55, z], [x + 0.42, h * 0.55, z], 0.13, cactus, 8);
      // 257. Ils arrêtent le promeneur, comme ceux de la mine.
      ctx.late.push({ x: x + 0.1, z, r: 0.45 });
    } else {
      ctx.late.push({ x, z, r: 0.5, h: 1 });
      put(still, cyl(0.45, 0.45, 1, 12), wood(), [x, 0.5, z]);
      for (const y of [0.2, 0.8]) put(still, ring(0.47, 0.035, 16), dark(), [x, y, z]);
    }
  }
  // Les cibles : des disques, des boîtes et des bouteilles, qui basculent quand on les touche.
  const targets = [];
  const mobile = group(ctx.moving);
  for (let s = 14, i = 0; s < track.length - 6; s += 5.2, i++) {
    sample(track, s, f);
    side.crossVectors(f.u, f.t).normalize();
    const way = i % 2 ? 1 : -1, d = 3 + (i % 3) * 0.7;
    const x = f.p.x + side.x * way * d, z = f.p.z + side.z * way * d;
    if (near(track, x, z, 1.7)) continue;
    const y = 1.3 + (i % 3) * 0.55;
    beam(still, [x, 0, z], [x, y - 0.3, z], 0.07, wood(), 6);
    ctx.late.push({ x, z, r: 0.14 });
    const g = group(mobile, x, y, z, Math.atan2(f.p.x - x, f.p.z - z) - way * 0.35);
    const kind = i % 3;
    if (kind === 0) {
      for (const [r, color, d2] of [[0.55, '#e2475f', 0], [0.38, '#fff7ef', 0.03], [0.21, '#e2475f', 0.06], [0.08, '#ffc531', 0.09]]) put(g, cyl(r, r, 0.08, 24).rotateX(Math.PI / 2), paint(color, { rough: 0.5 }), [0, 0.25, d2]);
    } else if (kind === 1) {
      for (const [dx, dy] of [[-0.24, 0], [0.24, 0], [0, 0.46]]) put(g, cyl(0.18, 0.18, 0.4, 14), paint(COLORS[(i + Math.round(dy * 3)) % 6], { rough: 0.25, metal: 0.6 }), [dx, dy, 0]);
    } else {
      put(g, cyl(0.17, 0.2, 0.55, 14), paint('#2fae7f', { rough: 0.1, metal: 0.3 }), [0, 0.02, 0]);
      put(g, cyl(0.07, 0.11, 0.3, 10), paint('#2fae7f', { rough: 0.1, metal: 0.3 }), [0, 0.42, 0]);
    }
    bake(g);
    targets.push({ g, y, hit: 0, at: new THREE.Vector3(x, y + 0.2, z), points: kind === 0 ? 50 : kind === 1 ? 30 : 20 });
  }
  const balls = Array.from({ length: 6 }, () => {
    const m = put(mobile, ball(0.13), glow('#ffd23f', 1.2, 2.6), [0, -5, 0]);
    m.visible = false;
    return { m, from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1, target: null };
  });
  let score = 0, hits = 0, cool = 0, best = Number(ctx.recall('cibles')) || 0;
  const quai = station(ctx, still, track, 0.5, 7.5, 1, { name: 'La Vallée des cibles', color: '#a9693a' });
  const { ride, train } = trackRide(ctx, {
    id: 'cibles', name: 'La Vallée des cibles', track, stop: 4, spot: { x: quai.x, z: quai.z }, cars: 1, car: mineCart(), view0: 'bord', distance: 7,
    roll: 0.2, harness: false, actName: 'Tirer',
    board() {
      score = hits = 0;
      for (const t of targets) t.hit = 0;
    },
    arrive(r) {
      if (score > best) (best = score), ctx.store('cibles', score);
      ctx.events.say(r, `Terminus : ${hits} cibles sur ${targets.length}, ${score} points (record : ${best}).`);
    },
    act(rider, guest) {
      if (cool > 0) return;
      cool = 0.22;
      const shot = balls.find((b) => b.t >= 1);
      if (!shot) return;
      train[0].g.updateWorldMatrix(true, false);
      shot.from.set(0, 1.13, 1.2).applyMatrix4(train[0].g.matrixWorld);
      // Le tir part là où l'on regarde, et accroche la cible la plus proche de la mire.
      const pose = guest.aim;
      aim.copy(pose.target).sub(pose.pos).normalize();
      let best2 = null, score2 = 0.9;
      for (const t of targets) {
        if (t.hit) continue;
        tmp.copy(t.at).sub(pose.pos);
        const d = tmp.length(), cos = tmp.normalize().dot(aim);
        if (d < 19 && cos > score2) (score2 = cos), (best2 = t);
      }
      shot.target = best2;
      shot.to.copy(best2 ? best2.at : tmp.copy(pose.pos).addScaledVector(aim, 18));
      shot.t = 0;
      shot.m.visible = true;
      sound.tone(380, 0.12, { type: 'square', gain: 0.07, to: 120 });
    },
  });
  ride.aim = true;
  ride.hud = () => `Cibles ${hits}/${targets.length}  ·  ${score} points`;
  ctx.updaters.push((dt) => {
    cool -= dt;
    for (const b of balls) {
      if (b.t >= 1) continue;
      b.t += dt * 4.5;
      b.m.position.lerpVectors(b.from, b.to, Math.min(1, b.t));
      b.m.position.y += Math.sin(Math.PI * Math.min(1, b.t)) * 0.35;
      if (b.t < 1) continue;
      b.m.visible = false;
      const t = b.target;
      if (t && !t.hit) {
        t.hit = 0.001;
        hits++;
        score += t.points;
        ctx.effects.confetti.burst(t.at, 30, 3.5, 0.25, null, 1.5);
        sound.note(12 + (hits % 6), 0.18);
      }
    }
    for (const t of targets) {
      if (t.hit) t.hit = Math.min(30, t.hit + dt);
      // Touchée, la cible se couche ; elle se relève au bout d'un moment.
      const down = t.hit ? Math.min(1, t.hit * 6) * (t.hit > 12 ? Math.max(0, 13 - t.hit) : 1) : 0;
      t.g.rotation.x = -1.4 * down;
      if (t.hit > 13) t.hit = 0;
    }
  });
}
// Est-on trop près de la voie pour planter quelque chose ?
function near(track, x, z, gap) {
  for (let i = 0; i < track.N; i += 3) if (Math.abs(track.P[i].x - x) < gap && Math.abs(track.P[i].z - z) < gap) return true;
  return false;
}

export function buildRailRides(ctx) {
  // Les voies basses : aucun pilier d'un grand huit ne doit les couper.
  ctx.low = [TRACES.fantome(0), TRACES.fantome(1), TRACES.rafting(), TRACES.aquagliss(), TRACES.cibles()].map(trail);
  grand(ctx);
  faucon(ctx);
  rafting(ctx);
  aquagliss(ctx);
  fantome(ctx);
  cibles(ctx);
}
