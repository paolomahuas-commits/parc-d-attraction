// Les autos tamponneuses : jusqu'à quatre étages vitrés, reliés par des rampes à double sens qui
// longent la piste, sept défis et deux gestes.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, ball, cyl, box, cone, board, put, group, beam } from '../park/kit.js';
import { carGames } from './autos-jeux.js';
import { prop } from './defis-objets.js';
import { THINGS, furnish } from '../park/etages.js';

// Tout est mesuré sur la piste : un étage tous les trois mètres. Les rampes montent le long des grands
// côtés, hors du plancher : la première devant, la suivante derrière, et ainsi de suite.
const TOP = 3, END = 12.5, LANE = 2.8, LAND = 3, BODY = 0.9;
const DEPTHS = [2.2, 2.8, 3.4, 4, 4.5];
const HALVES = [6, 6.6, 7.2, 7.8, 8.2];

export function bumperPlus(ctx, ride, { x, z, restart, showHearts }) {
  const cars = ride.cars;
  const deck = group(ride.stage, x, 0.1, z);
  let floors = 0, size = 2, slide = 0, things = 0;

  const glass = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const tint = ['#8fd8ff', '#ffb8e0', '#c8ffb0', '#ffe9a0'];
  // La descente, au bout de la piste : aucune, en rampe, en toboggan, en vagues, en escalier ou turbo. « u » va du bas vers le haut.
  const steps = () => Math.ceil((TOP * floors) / 0.6);
  const profile = (u) => [u, u, u ** 1.5, Math.min(1, Math.max(0, u + 0.055 * Math.sin(u * Math.PI * 8))), Math.ceil(u * steps()) / steps(), u ** 1.5][slide];
  const BOOST = [0, 0, 12, 0, 0, 28];
  const gold = paint('#ffc531', { rough: 0.3, metal: 0.6 });

  const L = () => HALVES[size], B = () => DEPTHS[size], W = () => Math.min(B(), 2.4);
  // La rampe qui monte de l'étage k au suivant : son côté, son sens, et où commence la pente.
  const rampOf = (k) => {
    const side = k % 2 ? -1 : 1, way = side, from = k ? -way * (L() - LAND) : -way * L(), to = way * (L() - LAND);
    return { side, way, from, to, y: TOP * k, z0: side > 0 ? B() : -B() - LANE, z1: side > 0 ? B() + LANE : -B(), h: (gx) => TOP * (k + THREE.MathUtils.clamp((gx - from) / (to - from), 0, 1)) };
  };
  const RUNS = () => END - L();

  // Les hauteurs praticables au-dessus d'un point de la piste.
  const surfaces = (gx, gz) => {
    const out = [0];
    if (!floors) return out;
    if (Math.abs(gx) <= L() && Math.abs(gz) <= B()) for (let k = 1; k <= floors; k++) out.push(TOP * k);
    if (Math.abs(gx) <= L()) {
      for (let k = 0; k < floors; k++) {
        const r = rampOf(k);
        if (gz >= r.z0 && gz <= r.z1) out.push(r.h(gx));
      }
    }
    if (slide && gx > L() && gx <= END && Math.abs(gz) <= W()) out.push(TOP * floors * profile((END - gx) / RUNS()));
    return out;
  };
  ride.floor = (gx, gz, h = 0) => Math.max(...surfaces(gx, gz).filter((y) => y <= h + 0.7));
  // Les murs : rambardes et flancs de rampes. { a, b : les bouts, lo et hi : du bas au haut, en chaque bout }
  let walls = [];
  const wall = (ax, az, bx, bz, ya, yb = ya, solid = false) => walls.push({ ax, az, bx, bz, ya, yb, solid });
  const layWalls = () => {
    walls = [];
    if (!floors) return;
    const l = L(), b = B();
    for (let k = 1; k <= floors; k++) {
      const y = TOP * k, last = k === floors;
      // Les deux bouts du plancher ; celui du sommet s'ouvre sur la descente.
      wall(-l, -b, -l, b, y);
      if (!(last && slide)) wall(l, -b, l, b, y);
      else for (const s of [-1, 1]) if (b > W()) wall(l, s * W(), l, s * b, y);
      // Les grands côtés, ouverts là où l'on rejoint un palier.
      for (const side of [-1, 1]) {
        const doors = [];
        const up = rampOf(k - 1), on = last ? null : rampOf(k);
        if (up.side === side) doors.push(up.way);
        if (on?.side === side) doors.push(-on.way);
        const x0 = doors.includes(-1) ? -l + LAND : -l, x1 = doors.includes(1) ? l - LAND : l;
        wall(x0, side * b, x1, side * b, y);
      }
    }
    for (let k = 0; k < floors; k++) {
      const r = rampOf(k), out = r.side * (b + LANE), close = r.side * b;
      // Le bord extérieur, sur toute la longueur ; le flanc intérieur, le long de la pente ; les deux bouts.
      wall(r.from, close, r.to, close, r.y, r.y + TOP, !k);
      wall(r.from, out, r.to, out, r.y, r.y + TOP, !k);
      wall(r.to, out, r.way * l, out, r.y + TOP);
      wall(r.way * l, close, r.way * l, out, r.y + TOP);
      if (k) (wall(-r.way * l, out, r.from, out, r.y), wall(-r.way * l, close, -r.way * l, out, r.y));
    }
    if (slide) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
      const u = i / 8, v = (i + 1) / 8, top = TOP * floors;
      wall(l + RUNS() * u, s * W(), l + RUNS() * v, s * W(), top * profile(1 - u), top * profile(1 - v));
    }
  };
  // Une auto a un corps : on l'écarte du mur qu'elle touche, et elle y rebondit.
  ride.contain = (c) => {
    if (!floors) return;
    const gx = c.g.position.x - x, gz = c.g.position.z - z, h = c.h ?? 0, body = BODY * Math.min(1.3, c.size);
    let px = gx, pz = gz;
    for (const w of walls) {
      const dx = w.bx - w.ax, dz = w.bz - w.az, t = THREE.MathUtils.clamp(((px - w.ax) * dx + (pz - w.az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const y = w.ya + (w.yb - w.ya) * t;
      if (h > y + 0.75 || h + 1.25 < (w.solid ? 0 : y - 0.2)) continue;
      const nx = px - (w.ax + dx * t), nz = pz - (w.az + dz * t), d = Math.hypot(nx, nz);
      if (d >= body || d < 1e-4) continue;
      px += (nx / d) * (body - d);
      pz += (nz / d) * (body - d);
      const into = (c.v.x * nx + c.v.y * nz) / d;
      if (into < 0) (c.v.x -= (nx / d) * into * 1.5), (c.v.y -= (nz / d) * into * 1.5);
    }
    c.g.position.x = x + px;
    c.g.position.z = z + pz;
  };

  const plate = (w, d, color) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), glass.clone());
    m.material.color.set(color);
    deck.add(m);
    return m;
  };
  const rail = (a, b) => {
    beam(deck, [a[0], a[1] + 0.75, a[2]], [b[0], b[1] + 0.75, b[2]], 0.07, gold, 6);
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.6));
    for (let i = 0; i <= steps; i++) {
      const p = a.map((v, n) => v + (b[n] - v) * (i / steps));
      beam(deck, p, [p[0], p[1] + 0.75, p[2]], 0.045, gold, 6);
    }
  };
  // Une pente : des plaques inclinées, et au sol deux files de flèches, l'une pour monter, l'autre pour descendre.
  const ramp = (x0, y0, x1, y1, z0, z1, color, { curve, both } = {}) => {
    const parts = curve ? 16 : 1, mid = (z0 + z1) / 2;
    for (let i = 0; i < parts; i++) {
      const at = (t) => [x0 + (x1 - x0) * t, y1 + (y0 - y1) * (curve ? curve(1 - t) : 1 - t)];
      const [ax, ay] = at(i / parts), [bx, by] = at((i + 1) / parts), len = Math.hypot(bx - ax, by - ay);
      const m = plate(len + 0.05, z1 - z0, color);
      m.position.set((ax + bx) / 2, (ay + by) / 2 - 0.05, mid);
      m.rotation.z = Math.atan((by - ay) / (bx - ax));
      for (const s of [z0, z1]) rail([ax, ay, s], [bx, by, s]);
      const marks = curve ? 1 : Math.round(len / 1.3);
      for (let n = 0; n < marks; n++) {
        const t = (n + 0.5) / marks, way = Math.sign(x1 - x0);
        for (const [dz, dir, tone] of both ? [[0.25, way, '#3dff9a'], [-0.25, -way, '#ffc531']] : [[0, way, '#ffc531']]) {
          const arrow = put(deck, cone(both ? 0.3 : 0.42, both ? 0.62 : 0.8, 3), glow(tone, 0.9, 2), [ax + (bx - ax) * t, ay + (by - ay) * t + 0.04, mid + dz * (z1 - z0)], null, [1, 1, 0.1]);
          arrow.rotation.set(-Math.PI / 2, 0, 0);
          arrow.rotation.order = 'ZYX';
          arrow.rotation.z = m.rotation.z;
          arrow.rotateZ((-dir * Math.PI) / 2);
        }
      }
    }
  };
  const sign = (text, color, px, py, pz, ry) => {
    const b = board(text, color, 2.4, 0.6);
    b.position.set(px, py, pz);
    b.rotation.y = ry;
    deck.add(b);
  };

  const build = () => {
    for (const part of [...deck.children]) {
      deck.remove(part);
      part.traverse?.((m) => m.geometry?.dispose());
    }
    layWalls();
    if (!floors) return;
    const l = L(), b = B();
    for (const w of walls) if (w.ya === w.yb) rail([w.ax, w.ya, w.az], [w.bx, w.yb, w.bz]);
    for (let k = 0; k < floors; k++) {
      const y = TOP * (k + 1), r = rampOf(k), mid = (r.z0 + r.z1) / 2;
      plate(l * 2, b * 2, tint[k]).position.set(0, y - 0.08, 0);
      ramp(r.from, r.y, r.to, y, r.z0, r.z1, tint[k], { both: true });
      plate(LAND, LANE, tint[k]).position.set(r.way * (l - LAND / 2), y - 0.08, mid);
      if (k) plate(LAND, LANE, tint[k - 1]).position.set(-r.way * (l - LAND / 2), r.y - 0.08, mid);
      // Les piliers se rangent aux coins, hors du passage.
      for (const e of [-1, 1]) for (const px of [-l, l]) put(deck, cyl(0.13, 0.17, y, 10), gold, [px, y / 2, e * b]);
      put(deck, cyl(0.13, 0.17, y, 10), gold, [r.way * l, y / 2, r.side * (b + LANE)]);
      for (let n = 0; n < 12; n++) put(deck, ball(0.11, 8, 6), glow(n % 2 ? '#8fe8ff' : '#ff8ae0', 1.2, 2.6), [-l + (2 * l * n) / 11, y - 0.22, r.side * b]);
      sign(k + 1 === 1 ? '1er étage' : `${k + 1}e étage`, ['#3f7fd8', '#d84a9a', '#2fbf6a', '#d88a1f'][k], r.from - r.way * 0.1, r.y + 2.3, mid, (-r.way * Math.PI) / 2);
      // Les objets se posent sur une tablette, hors de la rambarde : les autos ne les traversent pas.
      if (things) {
        const places = [], s = -r.side;
        put(deck, box(l * 2 - LAND * 2, 0.08, 0.7), paint(tint[k], { rough: 0.4 }), [0, y - 0.08, s * (b + 0.36)]);
        for (const u of [0.1, 0.5, 0.9]) places.push([(-1 + 2 * u) * (l - LAND), y - 0.04, s * (b + 0.4), s > 0 ? 0 : Math.PI]);
        furnish(group(deck), things, places);
      }
    }
    // Les flancs pleins de la première rampe : on voit que l'on ne passe pas dessous.
    const r = rampOf(0);
    for (const gz of [r.z0, r.z1]) {
      const side = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[r.from, 0], [r.to, 0], [r.to, TOP], [r.from, 0]].map(([px, py]) => new THREE.Vector2(px, py)))), glass.clone());
      side.material.color.set(tint[0]);
      side.material.opacity = 0.5;
      side.position.z = gz;
      deck.add(side);
    }
    // La descente, au bout de la piste.
    const long = RUNS(), tall = TOP * floors;
    if (slide === 4) {
      const n = steps();
      for (let i = 0; i < n; i++) {
        const h = (tall * (n - i)) / n, at = l + ((i + 0.5) * long) / n;
        plate(long / n, W() * 2, i % 2 ? '#ffb8e0' : '#b9c8ff').position.set(at, h - 0.08, 0);
        for (const s of [-W(), W()]) rail([at - long / n / 2, h, s], [at + long / n / 2, h, s]);
      }
    } else if (slide) ramp(l, tall, END, 0, -W(), W(), ['', '#b9c8ff', '#ffd23f', '#9dffb0', '', '#ff7a6a'][slide], { curve: slide > 1 ? profile : null });
    applyStyle(deck);
  };

  // Ce qui se trouvait là où l'on bâtit se range sur les côtés.
  const tidy = () => {
    for (const c of cars) {
      c.h = 0;
      c.tour = c.way = null;
      const gx = c.g.position.x - x, gz = c.g.position.z - z;
      // Là où monte une rampe, on se range sous l'étage.
      if (floors && Math.abs(gz) > B() - 1 && Math.abs(gx) < L() + 1) c.g.position.z = z + Math.sign(gz || 1) * (B() - 1.1);
      c.pole.visible = !floors; // les perches traverseraient les planchers
    }
  };

  const update = () => {
    build();
    tidy();
  };
  const option = (id, title, names, set, usual = 0) => ride.options.push({ id, title, names, at: usual, usual, set });
  option('etages', 'Étages', ['aucun', 'un étage', 'deux étages', 'trois étages', 'quatre étages'], (i) => {
    floors = i;
    update();
    if (i) ctx.events.say(ride, 'Suivez les flèches vertes pour monter, les jaunes pour redescendre : les rampes vont dans les deux sens.');
  });
  option('palier', 'Taille de l’étage', ['mini', 'petit', 'moyen', 'grand', 'immense'], (i) => ((size = i), update()), 2);
  option('descente', 'Descente en plus', ['aucune', 'en rampe', 'en toboggan', 'en vagues', 'en escalier', 'toboggan turbo'], (i) => ((slide = i), update()));
  option('objets', 'Sur les étages', THINGS, (i) => {
    things = i;
    // Pour les voir, on bâtit au moins un étage.
    const storeys = ride.options.find((o) => o.id === 'etages');
    if (i && !floors) storeys.set((storeys.at = 1));
    else update();
  });

  // ---------- Les autres autos visitent les étages, et le toboggan lance ----------
  const trip = () => {
    const way = [], goal = 1 + Math.floor(Math.random() * floors), l = L();
    for (let k = 0; k < goal; k++) {
      const r = rampOf(k), mid = (r.z0 + r.z1) / 2;
      if (!k) way.push([r.from - r.way * 2.8, mid], [r.from + r.way * 0.6, mid]); // bien en face, puis l'on monte
      else way.push([-r.way * (l - 1.5), 0], [-r.way * (l - 1.5), mid]);
      way.push([r.way * (l - 1.5), mid], [r.way * (l - 1.5), 0]);
    }
    if (goal === floors && slide) return [...way, [l - 1, 0], [END + 0.3, 0]];
    return [...way, [0, 0], ...[...way].reverse()]; // et l'on redescend par où l'on est venu
  };

  // ---------- Les défis ----------
  let duel = null;
  ride.clash = (hitter, hit, force) => duel?.hit?.(hitter, hit, force);
  const mineOf = (run) => (run.p.guest.riding === ride ? ride.mine : ride.theirs);
  const burst = (c, color) => ctx.effects.confetti.burst(ride.toWorld(c.g.position.x, c.g.position.y + 1.2, c.g.position.z), 90, 6, 0.6, color, 2);
  // Les autos en lice : celles des joueurs d’abord, puis quelques autres ; le reste quitte la piste.
  // À deux, la mêlée est la même : « players » dit quelle auto appartient à quelle épreuve.
  const gather = (run, many) => {
    if (duel && run.match && duel.match === run.match) {
      duel.players.set(mineOf(run), run);
      return duel;
    }
    restart();
    ride.fervour = run.tempo ?? 1; // la difficulté du défi : l'allure des adversaires
    const me = mineOf(run);
    const list = [me, ...[ride.mine, ride.theirs].filter((c) => c && c !== me), ...cars.slice(0, ride.count).filter((c) => c !== ride.mine && c !== ride.theirs)].slice(0, many);
    cars.slice(0, ride.count).forEach((c) => {
      c.out = !list.includes(c);
      c.g.visible = !c.out;
      c.safe = 0;
    });
    return { list, players: new Map([[me, run]]), match: run.match };
  };
  // Une auto sort. Si c'est celle d'un joueur, son épreuve s'arrête ; les autres continuent.
  const drop = (state, car, lost) => {
    burst(car, '#ff8ab8');
    sound.boing();
    state.list = state.list.filter((c) => c !== car);
    const run = state.players.get(car);
    if (run) {
      // On ne retire pas votre auto de sous vos pieds : elle reste, à l'arrêt.
      run.end(false, lost);
    } else {
      car.out = true;
      car.g.visible = false;
      for (const r of state.players.values()) r.score++;
    }
    if (state.list.length === 1) state.players.get(state.list[0])?.end(true, 'Dernier en piste : gagné !');
  };
  // Un autre que les joueurs, tant qu'il en reste.
  const anyone = (state) => {
    const others = state.list.filter((c) => !state.players.has(c)), pool = others.length ? others : state.list;
    return pool[Math.floor(Math.random() * pool.length)];
  };
  // Le temps ne passe qu'une fois par image, même à deux.
  const beat = (run, dt) => {
    if (run.drives) duel?.tick?.(dt);
  };
  const stop = (run) => {
    if (!duel) return;
    for (const [car, r] of duel.players) if (r === run) duel.players.delete(car);
    if (!run.alone) return;
    duel.mark?.removeFromParent();
    duel.bomb?.removeFromParent();
    duel.close?.();
    duel = null;
    ride.fervour = 1;
    restart();
  };
  const result = (run) => `Autos éliminées : ${run.score}`;

  ride.chase = true;
  Object.defineProperty(ride, 'dueling', { get: () => Boolean(duel) });
  ride.defis = [
    {
      id: 'vies', name: 'Trois vies', kind: 'monde', verb: 'Klaxonner', result,
      rule: 'Chaque choc coûte une vie à l’auto tamponnée. Après 90 secondes, un seul choc suffit ; puis les moins combatifs sortent un à un. Restez le dernier en piste.',
      start(run) {
        const state = gather(run, 6);
        run.lives = 3;
        if (state.lives) return;
        const lives = (state.lives = new Map(state.list.map((c) => [c, 3]))), hits = new Map();
        state.purge = 120;
        state.hit = (a, b, force) => {
          if (force < (state.sudden ? 0.5 : 1.4) || b.safe > 0 || !lives.has(b) || !state.list.includes(a)) return;
          b.safe = 1.5;
          hits.set(a, (hits.get(a) ?? 0) + 1);
          const left = state.sudden ? 0 : lives.get(b) - 1;
          lives.set(b, left);
          showHearts(b, left);
          const mine = state.players.get(b);
          if (mine) (mine.lives = left), mine.flash();
          if (left > 0) return;
          lives.delete(b);
          drop(state, b, 'Éliminé : touché trois fois');
        };
        state.tick = (dt) => {
          for (const c of state.list) c.safe = Math.max(0, (c.safe ?? 0) - dt);
          for (const c of state.list) showHearts(c, lives.get(c) ?? 0);
          // Au bout d'une minute et demie, la mort subite : un seul choc suffit.
          const time = Math.max(0, ...[...state.players.values()].map((r) => r.time));
          state.sudden ||= time > 90;
          // À deux minutes, l'auto qui a le moins tamponné sort toutes les huit secondes : la partie se termine toujours.
          if (time > state.purge && state.list.length > 1) {
            state.purge += 8;
            const meek = state.list.reduce((m, c) => ((hits.get(c) ?? 0) <= (hits.get(m) ?? 0) ? c : m));
            lives.delete(meek);
            showHearts(meek, 0);
            drop(state, meek, 'Éliminé : pas assez de chocs donnés');
          }
          for (const r of state.players.values()) r.status(`${state.sudden ? 'Mort subite ! ' : ''}Autos en lice : ${state.list.length}`);
        };
        duel = state;
      },
      action: () => sound.horn('poire'),
      update: beat,
      stop,
    },
    {
      id: 'dernier', name: 'Le dernier touché', kind: 'monde', verb: 'Klaxonner', result,
      rule: 'Toutes les douze secondes, la dernière auto touchée est éliminée. Ne soyez pas celle-là.',
      start(run) {
        const state = gather(run, 6);
        if (state.tick) return;
        let left = 12, last = null;
        const mark = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 8), new THREE.MeshBasicMaterial({ color: '#ff2f55' }));
        mark.rotation.x = Math.PI;
        state.mark = mark;
        state.hit = (a, b) => {
          if (!state.list.includes(a) || !state.list.includes(b)) return;
          last = b;
          b.g.add(mark);
          mark.position.set(0, 2.6, 0);
        };
        state.tick = (dt) => {
          left -= dt;
          for (const [car, r] of state.players) r.status(last === car ? 'Vous êtes visé !' : `Autos en lice : ${state.list.length}`, `${Math.max(0, Math.ceil(left))} s`);
          if (left > 0) return;
          left = 12;
          const loser = last && state.list.includes(last) ? last : anyone(state);
          last = null;
          mark.removeFromParent();
          drop(state, loser, 'Éliminé : dernier touché');
        };
        duel = state;
      },
      action: () => sound.horn('poire'),
      update: beat,
      stop,
    },
    {
      id: 'bombe', name: 'La bombe', kind: 'monde', verb: 'Klaxonner', result,
      rule: 'La bombe passe à l’auto que l’on tamponne. Débarrassez-vous-en avant qu’elle n’explose.',
      start(run) {
        const state = gather(run, 6);
        if (state.tick) return;
        const bomb = prop('boulet');
        bomb.scale.setScalar(1.8);
        state.bomb = bomb;
        let holder, left, safe = 0, blink = 0;
        const give = (car) => {
          holder = car;
          car.g.add(bomb);
          bomb.position.set(0, 2.5, 0);
        };
        const arm = () => {
          left = 11 + Math.random() * 7;
          give(anyone(state));
        };
        arm();
        state.hit = (a, b) => {
          if (safe > 0 || (a !== holder && b !== holder)) return;
          const next = a === holder ? b : a;
          if (!state.list.includes(next)) return;
          safe = 0.9;
          give(next);
          state.players.get(next)?.flash();
          sound.tone(520, 0.2, { type: 'square', gain: 0.08 });
        };
        state.tick = (dt) => {
          left -= dt;
          safe -= dt;
          if ((blink -= dt) <= 0) {
            blink = Math.max(0.12, left / 14);
            sound.tone(880, 0.05, { type: 'square', gain: 0.05 });
          }
          bomb.scale.setScalar(1.8 + Math.sin(left * (left < 4 ? 18 : 7)) * 0.2);
          for (const [car, r] of state.players) r.status(holder === car ? 'La bombe est chez vous !' : `Autos en lice : ${state.list.length}`);
          if (left > 0) return;
          const loser = holder;
          burst(loser, '#ffb52e');
          sound.boom();
          bomb.removeFromParent();
          drop(state, loser, 'Boum ! La bombe était chez vous');
          if (duel === state && state.players.size && state.list.length > 1) arm();
        };
        state.holder = () => holder;
        duel = state;
      },
      action: () => sound.horn('poire'),
      update: beat,
      stop,
    },
  ];

  ride.defis.unshift(...carGames(ctx, ride, { gather, mineOf, beat, stop, get: () => duel, set: (state) => (duel = state) }));
  // Le ballon se joue à plat : il retire les étages, puis les rend.
  ride.levels = (i) => {
    const was = floors, o = ride.options.find((q) => q.id === 'etages');
    if (i === floors) return null;
    floors = o.at = i;
    update();
    return was;
  };

  // ---------- Les gestes ----------
  const carOf = (g) => (g.riding === ride ? ride.mine : ride.theirs);
  ride.gestes = {
    up: {
      label: 'Bouclier',
      run: (g) => {
        const c = carOf(g);
        if (c.guard > 0) return;
        c.guard = 8;
        c.shield = 3;
        sound.tone(520, 0.6, { type: 'square', gain: 0.09, to: 1200 });
      },
    },
    down: {
      label: 'Tête-à-queue',
      run: (g) => {
        carOf(g).spin = 0.7;
        g.rider.move('derape');
        sound.hiss(0.7, { freq: 1800, q: 2, gain: 0.25, to: 900 });
      },
    },
  };

  ctx.updaters.push((dt, time, on) => {
    const busy = on.has(ride);
    // Sans passager, la piste reprend sa forme ordinaire.
    if (!busy) {
      if (duel) (duel.close?.(), (duel = null)), restart();
      if (floors) {
        floors = 0;
        ride.options.find((o) => o.id === 'etages').at = 0;
        update();
      }
      return;
    }
    let tourists = 0;
    for (const c of cars) if (c.tour != null) tourists++;
    for (const c of cars.slice(0, ride.count)) {
      c.guard = (c.guard ?? 0) - dt;
      const gx = c.g.position.x - x, gz = c.g.position.z - z;
      // Le toboggan lance les autos vers le bas.
      if (BOOST[slide] && floors && c.h > 0.3 && gx > L() && Math.abs(gz) < W()) c.v.x += BOOST[slide] * dt;
      if (c.out || c === ride.mine || c === ride.theirs) continue;
      if (floors && !duel) {
        if (c.tour == null && tourists < (slide ? 5 : 3) && Math.random() < dt * 0.35) (c.tour = 0), tourists++, (c.stuck = 0);
        if (c.tour != null) {
          const way = (c.way ??= trip());
          const [wx, wz] = way[c.tour];
          c.goal.set(wx, wz);
          c.wait = 1;
          if (Math.hypot(wx - gx, wz - gz) < 1.25) c.tour++, (c.stuck = 0);
          if (c.tour >= way.length || (c.stuck = (c.stuck ?? 0) + dt) > 9) (c.tour = null), (c.way = null);
        }
      }
      // Pendant un défi, chacun vise une auto : le porteur de la bombe poursuit, les autres fuient.
      if (duel) {
        c.tour = c.way = null;
        if (duel.lead) continue; // le jeu de ballon place lui-même les autos
        const holder = duel.holder?.();
        if (holder && holder !== c) {
          c.goal.set(gx * 2 - (holder.g.position.x - x), gz * 2 - (holder.g.position.z - z)).clampScalar(-9, 9);
          c.wait = 0.5;
        } else if ((c.hunt = (c.hunt ?? 0) - dt) <= 0) {
          c.hunt = 0.8 + Math.random() * 1.6;
          const others = duel.list.filter((o) => o !== c);
          const prey = others[Math.floor(Math.random() * others.length)];
          if (prey) c.goal.set(prey.g.position.x - x, prey.g.position.z - z);
          c.wait = 2;
        }
      }
    }
  });
}
