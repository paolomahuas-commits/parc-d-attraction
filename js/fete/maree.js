// La marée contre votre construction : on la plante où l'on veut sur la plage, puis on pose ses défenses
// à sa guise pendant que la mer monte et que les vagues frappent. Le but : qu'elle tienne jusqu'au bout.
// On règle avant de commencer ce que l'on défend, la durée, la force de la mer et la réserve de défenses.
import { THREE, applyStyle, rng } from '../core.js';
import { FETE } from '../layout.js';
import { bake } from '../park/kit.js';
import { MODELS, VILLAGE, useSand, wet, pale, flag, tower, wall } from './sable-modeles.js';
import { paint, box, cyl, ball, cone, ring, put, group } from './outils.js';
import { sound } from '../audio.js';

// Ce que l'on défend : « r » est son encombrement une fois posé.
const TOUR = { name: 'Tour', r: 0.45, k: 1, make(g) { put(g, cyl(0.6, 0.66, 0.1, 16), pale(), [0, 0.05, 0]); tower(g, 0, 0, 0.42, 1.25, '#e2475f'); flag(g, 0, 2, 0); } };
const HOLDS = [TOUR, ...[...MODELS, VILLAGE].map((m) => ({ name: m.name, r: (m.r ?? 1.55) * 0.7, k: 0.7, make: m.make }))];
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120]];
// Force d'une vague, et longueur dont elle court au-delà du bord de l'eau.
const POWERS = [['Douce', 1.2, 1.8], ['Moyenne', 2, 2.6], ['Forte', 3, 3.4], ['Très forte', 4.2, 4.2], ['Tempête', 5.6, 5]];
const STOCKS = [['10 défenses', 10], ['16 défenses', 16], ['24 défenses', 24], ['36 défenses', 36], ['Sans limite', Infinity]];

// Les défenses : « block », la force d'eau arrêtée ; « hp », ce qu'elles encaissent ; « wear », leur usure
// par seconde une fois noyées ; « half » et « thick », leur demi-longueur et leur demi-épaisseur.
const PIECES = [
  { name: 'Mur de sable', block: 1.2, hp: 7, wear: 0.3, half: 0.75, thick: 0.18, make: (g) => wall(g, 0, 0, 1.5, 0, 0.5) },
  {
    name: 'Sacs de sable', block: 1.9, hp: 13, wear: 0.14, half: 0.72, thick: 0.28,
    make(g) {
      for (const [y, n] of [[0.12, 3], [0.33, 2]]) {
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.48;
          put(g, box(0.46, 0.22, 0.42, 0.1), paint('#c2a878', { rough: 1 }), [x, y, 0]);
          put(g, box(0.06, 0.05, 0.44, 0.02), paint('#7d5f3a', { rough: 1 }), [x, y + 0.11, 0]);
        }
      }
    },
  },
  {
    name: 'Gros rochers', block: 3, hp: 30, wear: 0.03, half: 0.6, thick: 0.4,
    make(g, r) {
      for (let i = 0; i < 4; i++) put(g, new THREE.IcosahedronGeometry(0.3 + r() * 0.12, 0), paint(['#6f6b78', '#5c5866', '#827d8a'][i % 3], { rough: 0.95 }), [(i - 1.5) * 0.34, 0.2 + (i % 2) * 0.1, (r() - 0.5) * 0.25], [r() * 3, r() * 3, 0]);
    },
  },
  {
    name: 'Palissade de bois', block: 1.5, hp: 10, wear: 0.1, half: 1.1, thick: 0.1,
    make(g) {
      for (let i = 0; i < 11; i++) put(g, box(0.19, 0.7 + (i % 2) * 0.08, 0.09, 0.02), paint(i % 2 ? '#a9743f' : '#8d5f31', { rough: 0.9 }), [(i - 5) * 0.2, 0.36, 0]);
      for (const y of [0.22, 0.55]) put(g, box(2.2, 0.07, 0.06), paint('#6b4628', { rough: 0.9 }), [0, y, -0.07]);
    },
  },
  {
    name: 'Digue en pointe', block: 2.3, hp: 15, wear: 0.12, half: 0.9, thick: 0.45,
    make(g) {
      for (const s of [-1, 1]) {
        wall(g, s * 0.46, -0.02, 1.15, s * 0.55, 0.5);
        put(g, ball(0.14, 8, 6), pale(), [s * 0.95, 0.1, -0.3]);
      }
      put(g, cone(0.17, 0.4, 8), wet(), [0, 0.6, 0.27]);
    },
  },
  {
    name: 'Douve', block: 0.9, hp: Infinity, wear: 0, half: 1, thick: 0.45,
    make(g) {
      put(g, box(2, 0.02, 0.62), paint('#3f2b12', { rough: 1 }), [0, 0.035, 0]);
      put(g, box(1.9, 0.02, 0.4), paint('#3fb6d8', { rough: 0.15 }), [0, 0.05, 0]);
      for (const s of [-1, 1]) put(g, box(2, 0.1, 0.16, 0.06), wet(), [0, 0.05, s * 0.36]);
    },
  },
];

const seaSkin = () => new THREE.MeshStandardMaterial({ color: '#2f9fd0', roughness: 0.12, transparent: true, opacity: 0.8 });
const tmp = new THREE.Vector3(), fling = new THREE.Vector3();

// Un seul jeu, lancé de la plage ou du rond doré.
const made = new WeakMap();
export function tideGame(ctx) {
  if (!made.has(ctx)) made.set(ctx, build(ctx));
  return made.get(ctx);
}

function build(ctx) {
  const c = FETE.plage;
  const SHORE = c.x + 6.3, WEST = c.x - 13.5, NORTH = c.z - 39, SOUTH = c.z + 39;
  // Tant que la partie dure, le lieu reste celui du jeu, où que l'on aille sur la plage.
  let held = false;
  const keepPlace = () => {
    if (held) return;
    held = true;
    ctx.zones.unshift((p) => {
      const run = ctx.park.croix?.defis.runs.get(p);
      if (!run || run.def.id !== 'maree' || p.guest.riding) return null;
      const spot = run.over ? (run.endedAt ??= p.walk.pos.clone()) : null;
      if (run.over && p.walk.pos.distanceTo(spot) > 5) return null;
      return { place: { id: run.host.id, name: run.host.name, settings: [], defis: [defi] } };
    });
  };
  const chosen = { hold: 0, time: 2, power: 1, stock: 2 };
  let game = null;

  const clear = () => {
    if (!game) return;
    ctx.moving.remove(game.root);
    game = null;
  };
  // La partie finie reste à admirer tant qu'on est auprès.
  ctx.updaters.push(() => {
    if (!game?.run.gone) return;
    if (game.run.walkers.every((w) => !game.keep || Math.hypot(w.pos.x - game.keep.x, w.pos.z - game.keep.z) > 18)) clear();
  });

  const say = (text, seconds = 1.6) => {
    game.message = text;
    game.until = seconds;
  };
  const burst = (x, z, n = 20, color = '#e8cf94') => {
    for (let i = 0; i < n; i++) ctx.effects.spray.emit(tmp.set(x + (Math.random() - 0.5) * 0.8, 0.3, z + (Math.random() - 0.5) * 0.8), fling.set((Math.random() - 0.5) * 2, 1 + Math.random() * 2.4, (Math.random() - 0.5) * 2), color, 0.3);
    sound.hiss(0.25, { freq: 900, gain: 0.18 });
  };

  // Là où ce joueur posera : à un pas devant lui.
  const aimed = (w, far = 1.2) => ({ x: w.pos.x + Math.sin(w.facing) * far, z: w.pos.z + Math.cos(w.facing) * far, ry: w.facing });
  const onBeach = (at, r) => at.x > WEST && at.x + r < SHORE + 0.2 && at.z > NORTH && at.z < SOUTH;

  const draw = (kind, seed, scale = 1) => {
    const g = new THREE.Group();
    useSand(0);
    const core = group(g);
    core.scale.setScalar(scale);
    kind.make(core, rng(seed));
    bake(g);
    applyStyle(g);
    return g;
  };

  // Un contour au sol, pour voir où la pièce ira.
  const marker = (color) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }));
    game.root.add(m);
    return m;
  };

  const plant = (w) => {
    const hold = HOLDS[chosen.hold], at = aimed(w, hold.r + 0.9);
    if (!onBeach(at, hold.r)) return say('Trop près de la mer : reculez un peu');
    const g = draw(hold, 31 + chosen.hold, hold.k);
    g.position.set(at.x, 0.03, at.z);
    g.rotation.y = Math.atan2(w.pos.x - at.x, w.pos.z - at.z);
    game.root.add(g);
    game.keep = { x: at.x, z: at.z, r: hold.r, g };
    game.phase = 'defend';
    game.t = 0;
    game.next = 3.5;
    // La mer part du rivage, ou d'un peu au-delà de la construction si on l'a plantée tout au bord.
    game.from = SHORE + 0.4;
    game.to = Math.min(game.from, at.x + hold.r * 0.6);
    burst(at.x, at.z, 40);
    sound.note(9, 0.2);
    say('La marée monte ! A : poser une défense entre elle et la mer', 3);
  };

  const place = (w) => {
    const kind = PIECES[game.pick.get(w) ?? 0];
    if (game.stock <= 0) return say('Plus de défenses : flèche du bas pour en reprendre une');
    const at = aimed(w, Math.max(1.1, kind.thick + 0.8));
    if (!onBeach(at, 0.2)) return say('On ne bâtit pas dans la mer');
    if (Math.hypot(at.x - game.keep.x, at.z - game.keep.z) < game.keep.r + kind.thick * 0.5) return say('Trop près de votre construction');
    const g = draw(kind, game.count++ * 7 + 3);
    g.position.set(at.x, 0.03, at.z);
    g.rotation.y = at.ry;
    game.root.add(g);
    // La pièce est en travers du regard : son axe est perpendiculaire à la direction du joueur.
    game.pieces.push({ kind, x: at.x, z: at.z, ax: Math.cos(at.ry), az: -Math.sin(at.ry), hp: kind.hp, g, born: 0 });
    g.scale.y = 0.1;
    game.stock--;
    w.hero.hail();
    burst(at.x, at.z, 12);
  };

  const drop = (piece) => {
    game.root.remove(piece.g);
    game.pieces.splice(game.pieces.indexOf(piece), 1);
  };

  const take = (w) => {
    let best = null, d = 2.2;
    for (const piece of game.pieces) {
      const dist = Math.hypot(piece.x - w.pos.x, piece.z - w.pos.z);
      if (dist < d) (best = piece), (d = dist);
    }
    if (!best) return say('Aucune de vos défenses à portée');
    burst(best.x, best.z, 8);
    drop(best);
    game.stock++;
  };

  // Où une vague de la colonne z rencontre une pièce (abscisse), ou null si elle passe à côté.
  const meet = (piece, z) => {
    const spanZ = Math.abs(piece.az) * piece.kind.half + piece.kind.thick;
    if (Math.abs(z - piece.z) > spanZ) return null;
    if (Math.abs(piece.az) < 0.2) return piece.x + piece.kind.thick;
    const along = THREE.MathUtils.clamp((z - piece.z) / piece.az, -piece.kind.half, piece.kind.half);
    return piece.x + piece.ax * along + piece.kind.thick;
  };

  // Une vague : pour chaque colonne, jusqu'où elle va et ce qu'elle abîme au passage.
  const surge = () => {
    const [, power, reach] = POWERS[chosen.power], T = TIMES[chosen.time][1];
    const front = game.front, swell = (0.75 + 0.45 * Math.min(1, game.t / T)) * (0.88 + Math.random() * 0.24);
    let harm = 0, held = false, lanes = 0;
    for (const s of game.lanes) {
      const z = s.z, end = front - reach;
      let energy = power * swell, stop = end;
      const inside = Math.abs(z - game.keep.z) < game.keep.r;
      const keepX = game.keep.x + game.keep.r * 0.8;
      const met = game.pieces.map((piece) => ({ piece, x: meet(piece, z) })).filter((m) => m.x !== null && m.x > end).sort((a, b) => b.x - a.x);
      s.hits = [];
      for (const { piece, x } of met) {
        // Derrière la construction, une pièce ne la protège plus.
        if (inside && x < keepX) continue;
        // Une pièce déjà sous l'eau freine encore la vague, mais moins bien.
        const taken = Math.min(piece.kind.block * (piece.x - piece.kind.thick > front ? 0.7 : 1), energy);
        energy -= taken;
        s.hits.push({ piece, x, taken });
        held = true;
        if (energy <= 0.05) {
          stop = x;
          energy = 0;
          break;
        }
      }
      if (inside) {
        lanes++;
        if (energy > 0 && end < keepX) {
          harm += energy;
          stop = keepX;
        }
      }
      s.from = front;
      s.to = Math.min(front, stop);
      s.size = 0.2 + power * 0.12;
    }
    game.wave = { t: 0, harm: lanes ? (harm / lanes) * 10 : 0, struck: false, held };
    sound.hiss(1.2, { freq: 600, q: 0.6, gain: 0.22, to: 200 });
  };

  const strike = () => {
    const w = game.wave;
    w.struck = true;
    for (const s of game.lanes) {
      for (const { piece, x, taken } of s.hits) {
        piece.hp -= taken * 0.42;
        ctx.effects.water.splash(x, 0.15, s.z, 0.3 + taken * 0.14);
      }
    }
    for (const piece of [...game.pieces]) if (piece.hp <= 0) (burst(piece.x, piece.z, 26), drop(piece));
    if (w.harm > 0.5) {
      game.health = Math.max(0, game.health - w.harm);
      ctx.effects.water.splash(game.keep.x + game.keep.r, 0.25, game.keep.z, 1.4);
      sound.tone(110, 0.6, { type: 'sawtooth', gain: 0.09, to: 60 });
      say('La vague atteint votre construction !', 1.4);
    } else if (w.held) say('Vos défenses tiennent !', 1.2);
  };

  const finish = (run, win) => {
    const h = Math.round(game.health);
    run.health = h;
    run.score = Math.round(h / 10);
    for (const s of game.lanes) s.water.visible = s.lame.visible = false;
    game.phase = 'done';
    run.end(win, !win ? 'La mer a emporté votre construction' : h >= 100 ? 'Pas une goutte : intacte !' : h >= 60 ? 'Elle a tenu !' : 'Abîmée, mais debout');
  };

  const settings = () => [
    { id: 'quoi', title: 'À défendre', names: HOLDS.map((h) => h.name), at: chosen.hold, set: (i) => { chosen.hold = i; } },
    { id: 'duree', title: 'Durée de la marée', names: TIMES.map((t) => t[0]), at: chosen.time, set: (i) => { chosen.time = i; } },
    { id: 'force', title: 'Force de la mer', names: POWERS.map((t) => t[0]), at: chosen.power, set: (i) => { chosen.power = i; } },
    { id: 'reserve', title: 'Réserve', names: STOCKS.map((t) => t[0]), at: chosen.stock, set: (i) => { chosen.stock = i; } },
  ];

  const hud = () => `${game.stock === Infinity ? 'sans limite' : `${game.stock} en réserve`}`;

  const defi = {
    id: 'maree', name: 'La marée contre votre construction', kind: 'monde', verb: 'Poser', team: true, settings,
    rule: 'Plantez votre construction où vous voulez, puis posez vos défenses face à la mer. Gauche et droite : changer de défense. Bas : en reprendre une.',
    result: (run) => `Construction préservée à ${run.health ?? 0} %`,
    start(run) {
      clear();
      keepPlace();
      const root = group(ctx.moving);
      game = { run, root, phase: 'keep', t: 0, keep: null, pieces: [], pick: new Map(), marks: new Map(), stock: STOCKS[chosen.stock][1], health: 100, count: 0, lanes: [], wave: null, message: '', until: 0 };
      run.walkers.forEach((w) => {
        w.stance = null;
        w.wear?.('walk');
        game.pick.set(w, 0);
        game.marks.set(w, marker('#ffd23f'));
      });
      // La nappe de la marée et son liseré d'écume.
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#46bfe0', roughness: 0.15, transparent: true, opacity: 0.6, depthWrite: false }));
      const foam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfeeff', emissiveIntensity: 0.4 }));
      sheet.visible = foam.visible = false;
      root.add(sheet, foam);
      game.sheet = sheet;
      game.foam = foam;
      run.stage.innerHTML = '<p class="consigne haute"></p>';
    },
    action(run, cam, p) {
      if (!game || game.phase === 'done') return;
      const w = p?.walk ?? run.p.walk;
      if (game.phase === 'keep') plant(w);
      else place(w);
    },
    dir(run, way, p) {
      if (!game || game.phase === 'done') return;
      const w = p?.walk ?? run.p.walk;
      if (way === 'left' || way === 'right') {
        if (game.phase === 'keep') {
          chosen.hold = (chosen.hold + (way === 'right' ? 1 : -1) + HOLDS.length) % HOLDS.length;
        } else {
          game.pick.set(w, ((game.pick.get(w) ?? 0) + (way === 'right' ? 1 : -1) + PIECES.length) % PIECES.length);
        }
        sound.click(1);
      } else if (game.phase === 'defend') {
        if (way === 'up') place(w);
        else take(w);
      } else if (way === 'up') plant(w);
    },
    stop(run) {
      if (!run.over) clear();
    },
    update(run, dt) {
      if (!game || game.phase === 'done') return;
      for (const w of run.walkers) {
        w.pos.x = THREE.MathUtils.clamp(w.pos.x, WEST, SHORE);
        w.pos.z = THREE.MathUtils.clamp(w.pos.z, NORTH, SOUTH);
        const m = game.marks.get(w);
        if (!m) continue;
        if (game.phase === 'keep') {
          const hold = HOLDS[chosen.hold], at = aimed(w, hold.r + 0.9);
          m.position.set(at.x, 0.09, at.z);
          m.scale.set(hold.r * 2, 1, hold.r * 2);
          m.rotation.y = at.ry;
          m.material.color.set(onBeach(at, hold.r) ? '#2fdc6a' : '#e2475f');
        } else {
          const kind = PIECES[game.pick.get(w) ?? 0], at = aimed(w, Math.max(1.1, kind.thick + 0.8));
          m.position.set(at.x, 0.09, at.z);
          m.scale.set(kind.half * 2, 1, kind.thick * 2);
          m.rotation.y = at.ry;
          m.material.color.set(game.stock > 0 && onBeach(at, 0.2) ? '#ffd23f' : '#e2475f');
        }
      }
      let cue;
      if (game.phase === 'keep') {
        cue = `A : planter ${HOLDS[chosen.hold].name.toLowerCase()} ici. Gauche et droite : autre construction`;
        run.status('Choisissez l’emplacement', TIMES[chosen.time][0]);
      } else {
        const T = TIMES[chosen.time][1];
        game.t += dt;
        const k = Math.min(1, game.t / T);
        game.front = game.from + (game.to - game.from) * k;
        const front = game.front, kz = game.keep.z;
        game.sheet.visible = game.foam.visible = true;
        game.sheet.scale.set(Math.max(0.01, SHORE + 1.2 - front), 1, 24);
        game.sheet.position.set((front + SHORE + 1.2) / 2, 0.1, kz);
        game.foam.scale.z = 24;
        game.foam.position.set(front + Math.sin(game.t * 2.6) * 0.18, 0.12, kz);
        // Les colonnes d'eau des vagues, de part et d'autre de la construction.
        if (!game.lanes.length) {
          const half = Math.max(5, game.keep.r + 3.6), step = 0.6;
          for (let z = kz - half; z <= kz + half + 0.01; z += step) {
            const water = new THREE.Mesh(game.sheet.geometry, new THREE.MeshStandardMaterial({ color: '#58c8e6', roughness: 0.15, transparent: true, opacity: 0.6, depthWrite: false }));
            const lame = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10).rotateX(Math.PI / 2), seaSkin());
            water.visible = lame.visible = false;
            game.root.add(water, lame);
            game.lanes.push({ z, water, lame, hits: [] });
          }
        }
        if (!game.wave && (game.next -= dt) <= 0 && game.t < T - 1) surge();
        if (game.wave) {
          const w = game.wave;
          w.t += dt;
          const t = w.t;
          for (const s of game.lanes) {
            const x = t < 1.3 ? s.from + (s.to - s.from) * (t / 1.3) ** 1.3 : t < 1.6 ? s.to : s.to + (game.front - s.to) * Math.min(1, (t - 1.6) / 1);
            const crest = s.size * (t < 1.3 ? 1 : Math.max(0.1, 1 - (t - 1.3) * 1.8));
            s.water.visible = s.lame.visible = true;
            s.lame.scale.set(crest * 0.9, crest, 0.64);
            s.lame.position.set(x + crest * 0.6, 0.08 + crest * 0.3, s.z);
            s.water.scale.set(Math.max(0.01, game.front - x + 0.4), 1, 0.62);
            s.water.position.set((x + game.front + 0.4) / 2, 0.13, s.z);
          }
          if (!w.struck && t >= 1.3) strike();
          if (t > 2.6) {
            game.wave = null;
            game.next = 1.4 + Math.random() * 1.2;
            for (const s of game.lanes) s.water.visible = s.lame.visible = false;
          }
        }
        // Les pièces noyées par la marée se délitent.
        for (const piece of [...game.pieces]) {
          if (piece.born < 1) piece.born = Math.min(1, piece.born + dt * 3);
          if (piece.x - piece.kind.thick > game.front) piece.hp -= piece.kind.wear * dt;
          if (piece.hp <= 0) {
            burst(piece.x, piece.z, 20);
            drop(piece);
            continue;
          }
          const whole = piece.kind.hp === Infinity ? 1 : piece.hp / piece.kind.hp;
          piece.g.scale.y = (0.1 + 0.9 * piece.born) * (0.4 + 0.6 * whole);
        }
        const g = game.keep.g;
        g.scale.y = 0.2 + 0.8 * (game.health / 100);
        g.rotation.z = (1 - game.health / 100) * 0.08;
        cue = run.walkers.map((w) => `${run.walkers.length > 1 ? `J${run.walkers.indexOf(w) + 1} : ` : ''}${PIECES[game.pick.get(w) ?? 0].name}`).join(' · ') + ` · ${hud()}`;
        run.status(`Construction : ${Math.round(game.health)} %`, `${Math.max(0, Math.ceil(T - game.t))} s · ${POWERS[chosen.power][0]}`);
        if (game.health <= 0) return finish(run, false);
        if (game.t >= T && !game.wave) return finish(run, true);
      }
      game.until -= dt;
      const p = run.stage.querySelector('.consigne');
      const text = game.until > 0 ? game.message : cue;
      if (p && p.textContent !== text) p.textContent = text;
    },
  };
  return defi;
}
