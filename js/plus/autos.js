// Les autos tamponneuses : jusqu'à trois étages vitrés avec leurs rampes, trois défis et deux gestes.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, ball, cyl, box, put, group, beam } from '../park/kit.js';
import { prop } from './defis-objets.js';
import { THINGS, furnish } from '../park/etages.js';

// Tout est mesuré sur la piste : un étage tous les trois mètres, des rampes de cinq mètres.
const TOP = 3, RUN = 5, EDGE = 7;
const STARTS = [-7, -2, 3];
const DEPTHS = [2.6, 3.4, 5, 6.6, 8];
// À quatre étages, les rampes sont plus courtes pour tenir sur la piste.
const TALL = [-8, -4, 0, 4];
// Les rampes montantes : la première sur toute la largeur, les suivantes sur une moitié, en quinconce.
const HALF = [[-1, 1], [-1, 0], [0, 1], [-1, 0]];

export function bumperPlus(ctx, ride, { x, z, restart, showHearts }) {
  const cars = ride.cars;
  const deck = group(ride.stage, x, 0.1, z);
  let floors = 0, size = 2, slide = 0, things = 0;

  const glass = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const tint = ['#8fd8ff', '#ffb8e0', '#c8ffb0', '#ffe9a0'];
  const start = (k) => (floors > 3 ? TALL : STARTS)[k];
  const run = () => (floors > 3 ? 4 : RUN);
  // La descente : en rampe, en toboggan, en vagues, en escalier ou en toboggan turbo. « u » va du bas vers le haut.
  const steps = () => Math.ceil((TOP * floors) / 0.6);
  const profile = (u) => [u, u ** 1.5, Math.min(1, Math.max(0, u + 0.055 * Math.sin(u * Math.PI * 8))), Math.ceil(u * steps()) / steps(), u ** 1.5][slide];
  const BOOST = [0, 12, 0, 0, 28];
  const gold = paint('#ffc531', { rough: 0.3, metal: 0.6 });

  // Les hauteurs praticables au-dessus d'un point de la piste.
  const surfaces = (gx, gz) => {
    const out = [0], B = DEPTHS[size];
    if (!floors || Math.abs(gz) > B) return out;
    for (let k = 0; k < floors; k++) {
      const from = start(k), long = run();
      if (gx >= from && gx <= EDGE) out.push(TOP * (k + 1));
      if (gx >= from - long && gx < from && gz >= HALF[k][0] * B && gz <= HALF[k][1] * B) out.push(TOP * (k + (gx - from + long) / long));
    }
    if (gx > EDGE && gx <= EDGE + RUN) out.push(TOP * floors * profile((EDGE + RUN - gx) / RUN));
    return out;
  };
  ride.floor = (gx, gz, h = 0) => Math.max(...surfaces(gx, gz).filter((y) => y <= h + 0.7));
  // Une rambarde au bord du vide, et le flanc des rampes : on ne les traverse pas.
  ride.blocked = (gx, gz, h) => floors > 0 && (h - ride.floor(gx, gz, h) > 0.9 || surfaces(gx, gz).some((y) => y > h + 0.7 && y < h + 2.2));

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
  // Une rampe : une plaque inclinée, des nez de marche peints et ses deux mains courantes.
  const ramp = (x0, y0, x1, y1, z0, z1, color, curve) => {
    const parts = curve ? 16 : 1;
    for (let i = 0; i < parts; i++) {
      const u = i / parts, v = (i + 1) / parts;
      const at = (t) => [x0 + (x1 - x0) * t, y1 + (y0 - y1) * (curve ? curve(1 - t) : 1 - t)];
      const [ax, ay] = at(u), [bx, by] = at(v);
      const len = Math.hypot(bx - ax, by - ay);
      const m = plate(len + 0.05, z1 - z0, color);
      m.position.set((ax + bx) / 2, (ay + by) / 2 - 0.05, (z0 + z1) / 2);
      m.rotation.z = Math.atan2(by - ay, bx - ax);
      for (const s of [z0, z1]) rail([ax, ay, s], [bx, by, s]);
      const treads = curve ? 1 : 9;
      for (let n = 0; n < treads; n++) {
        const t = (n + 0.5) / treads;
        const tread = put(deck, box(0.18, 0.06, z1 - z0 - 0.25), paint(n % 2 ? '#ff5d97' : '#ffc531', { rough: 0.35 }), [ax + (bx - ax) * t, ay + (by - ay) * t + 0.05, (z0 + z1) / 2]);
        tread.rotation.z = m.rotation.z;
      }
    }
  };

  const build = () => {
    for (const part of [...deck.children]) {
      deck.remove(part);
      part.traverse?.((m) => m.geometry?.dispose());
    }
    if (!floors) return;
    const B = DEPTHS[size];
    for (let k = 0; k < floors; k++) {
      const y = TOP * (k + 1), from = start(k);
      plate(EDGE - from, B * 2, tint[k]).position.set((from + EDGE) / 2, y - 0.08, 0);
      for (const s of [-B, B]) rail([from, y, s], [EDGE, y, s]);
      // Au bord gauche, la rambarde s'ouvre seulement là où la rampe arrive.
      if (k && HALF[k][0] === -1) rail([from, y, 0], [from, y, B]);
      if (k && HALF[k][0] === 0) rail([from, y, -B], [from, y, 0]);
      if (k < floors - 1) rail([EDGE, y, -B], [EDGE, y, B]);
      ramp(from - run(), TOP * k, from, y, HALF[k][0] * B, HALF[k][1] * B, tint[k]);
      for (const px of [from + 0.15, EDGE - 0.15]) for (const s of [-B, B]) put(deck, cyl(0.14, 0.18, y, 10), gold, [px, y / 2, s]);
      for (let n = 0; n < 12; n++) put(deck, ball(0.11, 8, 6), glow(n % 2 ? '#8fe8ff' : '#ff8ae0', 1.2, 2.6), [from + ((EDGE - from) * n) / 11, y - 0.22, B]);
      // Les objets se posent sur une tablette, hors de la rambarde : les autos ne les traversent pas.
      if (things) {
        const places = [];
        for (const s of [-1, 1]) {
          put(deck, box(EDGE - from, 0.08, 0.7), paint(tint[k], { rough: 0.4 }), [(from + EDGE) / 2, y - 0.08, s * (B + 0.36)]);
          for (const u of [0.15, 0.5, 0.85]) places.push([from + (EDGE - from) * u, y - 0.04, s * (B + 0.4), s > 0 ? 0 : Math.PI]);
        }
        furnish(group(deck), things, places);
      }
    }
    // La descente, à droite.
    if (slide === 3) {
      const n = steps(), tall = TOP * floors;
      for (let i = 0; i < n; i++) {
        const h = (tall * (n - i)) / n, at = EDGE + ((i + 0.5) * RUN) / n;
        plate(RUN / n, B * 2, i % 2 ? '#ffb8e0' : '#b9c8ff').position.set(at, h - 0.08, 0);
        for (const s of [-B, B]) rail([at - RUN / n / 2, h, s], [at + RUN / n / 2, h, s]);
      }
    } else ramp(EDGE, TOP * floors, EDGE + RUN, 0, -B, B, ['#b9c8ff', '#ffd23f', '#9dffb0', '', '#ff7a6a'][slide], slide ? profile : null);
    applyStyle(deck);
  };

  // Ce qui se trouvait là où l'on bâtit se range sur les côtés.
  const tidy = () => {
    const B = DEPTHS[size];
    for (const c of cars) {
      c.h = 0;
      c.tour = null;
      const gx = c.g.position.x - x, gz = c.g.position.z - z;
      if (floors && ride.blocked(gx, gz, 0)) c.g.position.z = z + Math.sign(gz || 1) * (B + 1.6);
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
    if (i) ctx.events.say(ride, 'Montez par la rampe de gauche, redescendez par la droite.');
  });
  option('palier', 'Taille de l’étage', ['mini', 'petit', 'moyen', 'grand', 'immense'], (i) => ((size = i), update()), 2);
  option('descente', 'Descente', ['en rampe', 'en toboggan', 'en vagues', 'en escalier', 'toboggan turbo'], (i) => ((slide = i), update()));
  option('objets', 'Sur les étages', THINGS, (i) => {
    things = i;
    // Pour les voir, on bâtit au moins un étage.
    const storeys = ride.options.find((o) => o.id === 'etages');
    if (i && !floors) storeys.set((storeys.at = 1));
    else update();
  });

  // ---------- Les autres autos visitent les étages, et le toboggan lance ----------
  const trip = () => {
    const B = DEPTHS[size], low = -B / 2, high = B / 2;
    if (floors === 1) return [[-12.4, 0], [-6, 0], [6, 0], [12.4, 0]];
    if (floors === 2) return [[-12.4, low], [-6.5, low], [-1, low], [6, 0], [12.4, 0]];
    if (floors === 4) return [[-12.4, low], [-8.4, low], [-4.4, low], [-4, high], [-0.4, high], [0, low], [4.4, low], [6, 0], [12.4, 0]];
    return [[-12.4, low], [-6.5, low], [-1.8, low], [-1, high], [4, high], [6, 0], [12.4, 0]];
  };

  // ---------- Les trois défis ----------
  let duel = null;
  const clash = ride.clash;
  ride.clash = (hitter, hit, force) => (duel ? duel.hit?.(hitter, hit, force) : clash?.(hitter, hit, force));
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
    duel = null;
    restart();
  };
  const result = (run) => `Autos éliminées : ${run.score}`;

  ride.defis = [
    {
      id: 'vies', name: 'Trois vies', kind: 'monde', verb: 'Klaxonner', result,
      rule: 'Chaque choc coûte une vie à l’auto tamponnée. Restez le dernier en piste.',
      start(run) {
        const state = gather(run, 6);
        run.lives = 3;
        if (state.lives) return;
        const lives = (state.lives = new Map(state.list.map((c) => [c, 3])));
        state.hit = (a, b, force) => {
          if (force < 1.4 || b.safe > 0 || !lives.has(b) || !state.list.includes(a)) return;
          b.safe = 1.5;
          const left = lives.get(b) - 1;
          lives.set(b, left);
          showHearts(b, left);
          const mine = state.players.get(b);
          if (mine) (mine.lives = left), mine.flash();
          if (left > 0) return;
          lives.delete(b);
          drop(state, b, 'Éliminé : touché trois fois');
        };
        state.tick = () => {
          for (const c of state.list) showHearts(c, lives.get(c) ?? 0);
          for (const r of state.players.values()) r.status(`Autos en lice : ${state.list.length}`);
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
      if (duel) (duel = null), restart();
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
      if (BOOST[slide] && floors && c.h > 0.3 && gx > EDGE && Math.abs(gz) < DEPTHS[size]) c.v.x += BOOST[slide] * dt;
      if (c.out || c === ride.mine || c === ride.theirs) continue;
      if (floors && !duel) {
        if (c.tour == null && tourists < 4 && Math.random() < dt * 0.2) (c.tour = 0), tourists++, (c.stuck = 0);
        if (c.tour != null) {
          const way = trip();
          const [wx, wz] = way[c.tour];
          c.goal.set(wx, wz);
          c.wait = 1;
          if (Math.hypot(wx - gx, wz - gz) < 1.8) c.tour++, (c.stuck = 0);
          if (c.tour >= way.length || (c.stuck = (c.stuck ?? 0) + dt) > 7) c.tour = null;
        }
      }
      // Pendant un défi, chacun vise une auto : le porteur de la bombe poursuit, les autres fuient.
      if (duel) {
        c.tour = null;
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
