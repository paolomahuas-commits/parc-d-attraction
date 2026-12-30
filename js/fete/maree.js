// La marée contre votre construction : on la plante où l'on veut sur la plage, puis on pose ses défenses
// à sa guise pendant que la mer monte et que les vagues frappent. Le but : qu'elle tienne jusqu'au bout.
// On marche librement. Tout se choisit (ou se tire au hasard) : la construction, sa taille, son sable,
// son décor, la durée, la force de la mer et les surprises.
import { THREE, applyStyle, rng } from '../core.js';
import { FETE, GREVE } from '../layout.js';
import { bake } from '../park/kit.js';
import { MODELS, VILLAGE, SHAPES, SANDS, DECOS, AROUNDS, useSand, wet, pale, flag, tower, wall, decorate, surround } from './sable-modeles.js';
import { COURT } from './volley.js';
import { paint, box, cyl, ball, cone, ring, put, group } from './outils.js';
import { sound } from '../audio.js';

const capital = (s) => s[0].toUpperCase() + s.slice(1);
const shape = (name) => SHAPES.find((s) => s.name === name);
// Ce que l'on défend : « r » est son encombrement une fois posé, « k » son échelle de base.
const TOUR = { name: 'Tour', r: 0.45, k: 1, top: 2, make(g) { put(g, cyl(0.6, 0.66, 0.1, 16), pale(), [0, 0.05, 0]); tower(g, 0, 0, 0.42, 1.25, '#e2475f'); flag(g, 0, 2, 0); } };
const HOLDS = [
  TOUR,
  ...[...MODELS, VILLAGE].map((m) => ({ name: m.name, r: (m.r ?? 1.55) * 0.7, k: 0.7, tips: m.tips, make: m.make })),
  ...['Donjon', 'Pyramide', 'Palais à coupoles', 'Tortue de sable', 'Sirène'].map((n) => ({ name: n, r: shape(n).r, k: 1, top: shape(n).top, make: shape(n).make })),
];
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120], ['3 minutes', 180]];
// Force d'une vague, et longueur dont elle court au-delà du bord de l'eau.
const POWERS = [['Douce', 1.2, 1.8], ['Moyenne', 2, 2.6], ['Forte', 3, 3.4], ['Très forte', 4.2, 4.2], ['Tempête', 5.6, 5]];
const BIGNESS = [['Petite', 0.75], ['Moyenne', 1], ['Grande', 1.35], ['Géante', 1.8]];
const SURPRISES = [['Aucune', 0], ['Rares', 30], ['Quelques-unes', 17], ['Nombreuses', 9]];
const MOODS = ['À mon goût', 'Tout au hasard', 'Facile, au hasard', 'Costaud, au hasard', 'Épique, au hasard'];
// Les tailles d'une défense, à changer en cours de partie.
const SIZINGS = [['petite', 0.7], ['moyenne', 1], ['grande', 1.5], ['géante', 2.2]];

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
  // Tout ce que l'on bâtit d'ordinaire sur la plage fait aussi rempart.
  ...[['Tour pointue', 1.2, 9, 0.15, 0.34, 0.34], ['Donjon', 2.2, 17, 0.1, 0.65, 0.6], ['Pyramide', 2.6, 22, 0.08, 0.95, 0.95], ['Château fort', 2.8, 26, 0.08, 1.15, 1.15], ['Palais à coupoles', 2.2, 18, 0.1, 1.05, 0.7], ['Tortue de sable', 1.6, 13, 0.1, 0.7, 0.85], ['Sirène', 0.9, 8, 0.14, 0.6, 0.95]]
    .map(([name, block, hp, wear, half, thick]) => ({ name, block, hp, wear, half, thick, faced: true, make: shape(name).make })),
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
  const SHORE = c.x + 6.3;
  // Tout le sable de la côte : la grande plage puis les grèves, jusqu'au bout de la baie.
  const SAND = [{ x0: c.x - 14.5, z0: c.z - 40, z1: c.z + 41 }, ...GREVE.map((g) => ({ x0: g.x - g.w / 2, z0: g.z - g.d / 2, z1: g.z + g.d / 2 }))];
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
  const chosen = { mood: 0, hold: 0, size: 2, sand: 1, deco: 1, around: 1, time: 0, power: 0, surprise: 3 };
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
  const onCourt = (at, r) => Math.abs(at.z - COURT.z) < COURT.half + r + 1 && at.x - r < COURT.x + COURT.deep + 1.5;
  const onBeach = (at, r) => at.x + r < SHORE + 0.2 && SAND.some((s) => at.x > s.x0 && at.z > s.z0 && at.z < s.z1) && !onCourt(at, r);
  const why = (at, r) => (onCourt(at, r) ? 'Pas sur le terrain de volley : un peu plus loin' : at.x + r >= SHORE + 0.2 ? 'Trop près de la mer : reculez un peu' : 'Restez sur le sable de la plage');

  const sized = () => {
    const hold = HOLDS[game.opt.hold], k = BIGNESS[game.opt.size][1];
    return { hold, k: hold.k * k, r: hold.r * k };
  };
  const draw = (kind, seed, scale, tone, dress = null) => {
    const g = new THREE.Group();
    useSand(tone);
    const core = group(g);
    core.scale.setScalar(scale);
    kind.make(core, rng(seed));
    if (dress?.deco) decorate(core, DECOS[dress.deco], dress.R, kind.tips ?? (kind.top ? [[0, kind.top + 0.1, 0]] : []));
    if (dress?.around) surround(g, AROUNDS[dress.around], dress.r);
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
    const { hold, k, r } = sized(), at = aimed(w, r + 0.9);
    if (!onBeach(at, r)) return say(why(at, r));
    const g = draw(hold, 31 + game.opt.hold, k, game.opt.sand, { deco: game.opt.deco, around: game.opt.around, R: r / k, r });
    g.position.set(at.x, 0.03, at.z);
    g.rotation.y = Math.atan2(w.pos.x - at.x, w.pos.z - at.z);
    game.root.add(g);
    game.keep = { x: at.x, z: at.z, r, g };
    game.phase = 'defend';
    game.t = 0;
    game.next = 4;
    // La mer part du rivage, ou d'un peu au-delà de la construction si on l'a plantée tout au bord.
    game.from = SHORE + 0.4;
    game.to = Math.min(game.from, at.x + r * 0.6);
    burst(at.x, at.z, 40);
    sound.note(9, 0.2);
    say('La marée monte ! Posez vos défenses entre elle et la mer', 3);
  };

  // Ajoute une défense à un endroit donné, tournée vers « ry ».
  const lay = (kind, at, ry, k, tone) => {
    const g = draw(kind, game.count++ * 7 + 3, k, tone);
    g.position.set(at.x, 0.03, at.z);
    g.rotation.y = kind.faced ? ry + Math.PI : ry;
    game.root.add(g);
    // La pièce est en travers du regard : son axe est perpendiculaire à la direction du joueur.
    const hp = kind.hp * k;
    game.pieces.push({ kind, x: at.x, z: at.z, ax: Math.cos(ry), az: -Math.sin(ry), half: kind.half * k, thick: kind.thick * k, block: kind.block * Math.sqrt(k), wear: kind.wear, hp, max: hp, g, born: 0 });
    g.scale.y = 0.1;
    if (game.pieces.length > 90) drop(game.pieces[0]);
    burst(at.x, at.z, 12);
  };
  const reachOf = (w) => {
    const kind = PIECES[game.pick.get(w) ?? 0], k = SIZINGS[game.sizing.get(w) ?? 1][1];
    return { kind, k, far: Math.max(1.1, kind.thick * k + 0.8) };
  };
  const place = (w) => {
    if (game.t - (game.laid.get(w) ?? -1) < 0.45) return;
    const { kind, k, far } = reachOf(w), at = aimed(w, far);
    if (!onBeach(at, 0.2)) return say(why(at, 0.2));
    if (Math.hypot(at.x - game.keep.x, at.z - game.keep.z) < game.keep.r + kind.thick * k * 0.5) return say('Trop près de votre construction');
    game.laid.set(w, game.t);
    lay(kind, at, at.ry, k, game.tone.get(w) ?? game.opt.sand);
    w.hero.hail();
  };

  const drop = (piece) => {
    game.root.remove(piece.g);
    game.pieces.splice(game.pieces.indexOf(piece), 1);
  };

  const take = (w) => {
    let best = null, d = 2.4;
    for (const piece of game.pieces) {
      const dist = Math.hypot(piece.x - w.pos.x, piece.z - w.pos.z);
      if (dist < d) (best = piece), (d = dist);
    }
    if (!best) return say('Aucune de vos défenses à portée');
    burst(best.x, best.z, 8);
    drop(best);
  };

  // Où une vague de la colonne z rencontre une pièce (abscisse), ou null si elle passe à côté.
  const meet = (piece, z) => {
    const spanZ = Math.abs(piece.az) * piece.half + piece.thick;
    if (Math.abs(z - piece.z) > spanZ) return null;
    if (Math.abs(piece.az) < 0.2) return piece.x + piece.thick;
    const along = THREE.MathUtils.clamp((z - piece.z) / piece.az, -piece.half, piece.half);
    return piece.x + piece.ax * along + piece.thick;
  };

  // Une vague : pour chaque colonne, jusqu'où elle va et ce qu'elle abîme au passage.
  const surge = () => {
    const [, base, reach] = POWERS[game.opt.power], T = TIMES[game.opt.time][1];
    const boost = game.boost ?? 1;
    game.boost = null;
    const power = base * boost;
    const front = game.front, swell = (0.75 + 0.5 * Math.min(1, game.t / T)) * (0.88 + Math.random() * 0.24);
    let harm = 0, held = false, lanes = 0;
    for (const s of game.lanes) {
      const z = s.z, end = front - reach * boost;
      let energy = power * swell, stop = end;
      const inside = Math.abs(z - game.keep.z) < game.keep.r;
      const keepX = game.keep.x + game.keep.r * 0.8;
      const met = game.pieces.map((piece) => ({ piece, x: meet(piece, z) })).filter((m) => m.x !== null && m.x > end).sort((a, b) => b.x - a.x);
      s.hits = [];
      for (const { piece, x } of met) {
        // Derrière la construction, une pièce ne la protège plus.
        if (inside && x < keepX) continue;
        // Une pièce déjà sous l'eau freine encore la vague, mais moins bien.
        const taken = Math.min(piece.block * (piece.x - piece.thick > front ? 0.7 : 1), energy);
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
        piece.hp -= taken * 0.6;
        ctx.effects.water.splash(x, 0.15, s.z, 0.3 + taken * 0.14);
      }
    }
    for (const piece of [...game.pieces]) if (piece.hp <= 0) (burst(piece.x, piece.z, 26), drop(piece));
    if (w.harm > 0.5) {
      game.health = Math.max(0, game.health - w.harm);
      ctx.effects.water.splash(game.keep.x + game.keep.r, 0.25, game.keep.z, 1.4);
      sound.tone(110, 0.6, { type: 'sawtooth', gain: 0.09, to: 60 });
      if (game.until <= 0) say('Votre construction est touchée !', 1.2);
    }
  };

  // ---------- Les surprises ----------
  const chest = () => {
    const at = { x: Math.min(SHORE - 1, game.keep.x + (Math.random() - 0.3) * 6), z: game.keep.z + (Math.random() < 0.5 ? -1 : 1) * (game.keep.r + 2 + Math.random() * 3) };
    const g = group(game.root, at.x, 0.05, at.z, Math.random() * 6);
    put(g, box(0.62, 0.34, 0.42, 0.04), paint('#8d5f31', { rough: 0.8 }), [0, 0.18, 0]);
    put(g, cyl(0.21, 0.21, 0.62, 14), paint('#a9743f', { rough: 0.8 }), [0, 0.35, 0], [0, 0, Math.PI / 2]);
    for (const x of [-0.2, 0.2]) put(g, box(0.07, 0.6, 0.46, 0.02), paint('#ffc531', { metal: 0.7, rough: 0.3 }), [x, 0.27, 0]);
    applyStyle(g);
    game.chest = { ...at, g, left: 14 };
    burst(at.x, at.z, 20, '#ffe27a');
  };
  const SURPRISE = [
    () => { game.boost = 1.8; game.next = Math.min(game.next, 2); say('Une vague géante approche !', 2.4); sound.tone(90, 1, { type: 'sawtooth', gain: 0.1, to: 180 }); },
    () => { game.rush = game.t + 8; game.next = Math.min(game.next, 0.3); say('Rafale de vagues !', 2.2); },
    () => { game.next = 7; say('Accalmie : profitez-en pour bâtir !', 2.6); },
    () => {
      const x = Math.min(SHORE - 0.6, game.keep.x + game.keep.r + 1.2);
      for (const dz of [-1.45, 0, 1.45]) lay(PIECES[1], { x, z: game.keep.z + dz }, Math.PI / 2, 1, game.opt.sand);
      say('Les voisins accourent : trois sacs de sable en renfort !', 2.6);
    },
    () => { if (!game.chest) chest(); say('Un coffre s’échoue : touchez-le pour réparer !', 2.8); },
    () => { for (const piece of game.pieces) piece.hp *= 0.8; say('Le sable se gorge d’eau : vos remparts faiblissent !', 2.4); },
  ];

  const finish = (run, win) => {
    const h = Math.round(game.health);
    run.health = h;
    run.chests = game.chests;
    run.score = Math.round(h / 10) + game.chests;
    for (const s of game.lanes) s.water.visible = s.lame.visible = false;
    if (game.chest) (game.root.remove(game.chest.g), (game.chest = null));
    game.phase = 'done';
    run.end(win, !win ? 'La mer a emporté votre construction' : h >= 100 ? 'Pas une goutte : intacte !' : h >= 60 ? 'Elle a tenu !' : 'Abîmée, mais debout');
  };

  // ---------- Les réglages : chacun peut aussi se tirer au hasard ----------
  const LISTS = {
    hold: ['À défendre', HOLDS.map((h) => h.name)],
    size: ['Taille de la construction', BIGNESS.map((b) => b[0])],
    sand: ['Sable', SANDS.map((s) => capital(s.name))],
    deco: ['Décorations', DECOS.map(capital)],
    around: ['Décor autour', AROUNDS.map(capital)],
    time: ['Durée de la marée', TIMES.map((t) => t[0])],
    power: ['Force de la mer', POWERS.map((t) => t[0])],
    surprise: ['Surprises', SURPRISES.map((t) => t[0])],
  };
  const settings = () => [
    { id: 'humeur', title: 'Réglages', names: MOODS, at: chosen.mood, set: (i) => { chosen.mood = i; } },
    ...Object.entries(LISTS).map(([id, [title, names]]) => ({ id, title, names: ['Au hasard', ...names], at: chosen[id], set: (i) => { chosen[id] = i; } })),
  ];
  // Les bornes du tirage selon l'humeur choisie : [premier, dernier] pour chaque réglage.
  const RANGES = [null, {}, { power: [0, 1], time: [0, 2], surprise: [0, 1] }, { power: [2, 3], time: [2, 4], surprise: [2, 3] }, { power: [4, 4], time: [3, 5], surprise: [3, 3], size: [2, 3] }];
  const resolve = () => Object.fromEntries(Object.entries(LISTS).map(([id, [, names]]) => {
    if (!chosen.mood && chosen[id] > 0) return [id, chosen[id] - 1];
    const [a, b] = RANGES[chosen.mood]?.[id] ?? [0, names.length - 1];
    return [id, a + Math.floor(Math.random() * (b - a + 1))];
  }));

  const defi = {
    id: 'maree', name: 'La marée contre votre construction', kind: 'monde', verb: 'Poser', team: true, settings,
    // On marche librement pendant la partie : seules les flèches et les boutons servent au jeu.
    free: true, arrows: { left: 'Précédent', right: 'Suivant', up: 'Poser', down: 'Reprendre' },
    buttons: [{ key: 'a', label: 'Poser' }, { key: 'x', label: 'Taille' }, { key: 'y', label: 'Sable' }],
    rule: 'Plantez votre construction, puis posez vos défenses face à la mer. Vous marchez librement. Gauche et droite : changer. X : la taille. Y : le sable.',
    result: (run) => `Construction préservée à ${run.health ?? 0} %${run.chests ? ` · ${run.chests} coffre${run.chests > 1 ? 's' : ''}` : ''}`,
    start(run) {
      clear();
      keepPlace();
      const root = group(ctx.moving);
      const opt = resolve();
      game = { run, root, opt, phase: 'keep', t: 0, keep: null, pieces: [], pick: new Map(), sizing: new Map(), tone: new Map(), marks: new Map(), laid: new Map(), health: 100, count: 0, chests: 0, chest: null, boost: null, rush: 0, event: 0, lanes: [], wave: null, message: '', until: 0 };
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
    button(run, key, p) {
      if (!game || game.phase === 'done') return;
      const w = p?.walk ?? run.p.walk;
      if (game.phase === 'keep') {
        if (key === 'x') (game.opt.size = (game.opt.size + 1) % BIGNESS.length), say(`Taille : ${BIGNESS[game.opt.size][0].toLowerCase()}`);
        else (game.opt.sand = (game.opt.sand + 1) % SANDS.length), say(`Sable ${SANDS[game.opt.sand].name}`);
      } else if (key === 'x') game.sizing.set(w, ((game.sizing.get(w) ?? 1) + 1) % SIZINGS.length);
      else game.tone.set(w, ((game.tone.get(w) ?? game.opt.sand) + 1) % SANDS.length);
      sound.click(1);
    },
    dir(run, way, p) {
      if (!game || game.phase === 'done') return;
      const w = p?.walk ?? run.p.walk;
      if (way === 'left' || way === 'right') {
        const step = way === 'right' ? 1 : -1;
        if (game.phase === 'keep') game.opt.hold = (game.opt.hold + step + HOLDS.length) % HOLDS.length;
        else game.pick.set(w, ((game.pick.get(w) ?? 0) + step + PIECES.length) % PIECES.length);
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
        const m = game.marks.get(w);
        if (!m) continue;
        if (game.phase === 'keep') {
          const { r } = sized(), at = aimed(w, r + 0.9);
          m.position.set(at.x, 0.09, at.z);
          m.scale.set(r * 2, 1, r * 2);
          m.rotation.y = at.ry;
          m.material.color.set(onBeach(at, r) ? '#2fdc6a' : '#e2475f');
        } else {
          const { kind, k, far } = reachOf(w), at = aimed(w, far);
          m.position.set(at.x, 0.09, at.z);
          m.scale.set(kind.half * k * 2, 1, kind.thick * k * 2);
          m.rotation.y = at.ry;
          m.material.color.set(onBeach(at, 0.2) ? '#ffd23f' : '#e2475f');
        }
      }
      let cue;
      if (game.phase === 'keep') {
        cue = `${HOLDS[game.opt.hold].name} · ${BIGNESS[game.opt.size][0].toLowerCase()} : A pour planter`;
        run.status('Choisissez l’emplacement', `${TIMES[game.opt.time][0]} · ${POWERS[game.opt.power][0]}`);
      } else {
        const T = TIMES[game.opt.time][1];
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
        const gap = SURPRISES[game.opt.surprise][1];
        if (gap) {
          game.event ||= gap * (0.6 + Math.random() * 0.5);
          if (game.t > game.event && game.t < T - 6) {
            SURPRISE[Math.floor(Math.random() * SURPRISE.length)]();
            game.event = game.t + gap * (0.8 + Math.random() * 0.5);
          }
        }
        if (game.chest) {
          const chestAt = game.chest;
          chestAt.left -= dt;
          chestAt.g.position.y = 0.05 + Math.abs(Math.sin(game.t * 4)) * 0.08;
          const found = run.walkers.some((w) => Math.hypot(w.pos.x - chestAt.x, w.pos.z - chestAt.z) < 1.4);
          if (found) {
            game.chests++;
            game.health = Math.min(100, game.health + 15);
            burst(chestAt.x, chestAt.z, 34, '#ffe27a');
            sound.star?.();
            say('Coffre ouvert : construction réparée !', 2);
          }
          if (found || chestAt.left <= 0) (game.root.remove(chestAt.g), (game.chest = null));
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
            game.next = game.t < game.rush ? 0.2 : 1.4 + Math.random() * 1.2;
            for (const s of game.lanes) s.water.visible = s.lame.visible = false;
          }
        }
        // Les pièces noyées par la marée se délitent.
        for (const piece of [...game.pieces]) {
          if (piece.born < 1) piece.born = Math.min(1, piece.born + dt * 3);
          if (piece.x - piece.thick > game.front) piece.hp -= piece.wear * 1.4 * dt;
          if (piece.hp <= 0) {
            burst(piece.x, piece.z, 20);
            drop(piece);
            continue;
          }
          const whole = piece.max === Infinity ? 1 : piece.hp / piece.max;
          piece.g.scale.y = (0.1 + 0.9 * piece.born) * (0.4 + 0.6 * whole);
        }
        const g = game.keep.g;
        g.scale.y = 0.2 + 0.8 * (game.health / 100);
        g.rotation.z = (1 - game.health / 100) * 0.08;
        cue = run.walkers.map((w, i) => `${run.walkers.length > 1 ? `J${i + 1} : ` : ''}${PIECES[game.pick.get(w) ?? 0].name}, ${SIZINGS[game.sizing.get(w) ?? 1][0]}`).join(' · ');
        run.status(`Construction : ${Math.round(game.health)} %`, `${Math.max(0, Math.ceil(T - game.t))} s · ${POWERS[game.opt.power][0]}`);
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
