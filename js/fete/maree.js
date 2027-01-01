// La marée contre votre construction : on la plante où l'on veut sur la plage, on a tout le temps choisi
// pour bâtir ses défenses, puis la mer monte et les vagues frappent. Le but : qu'elle tienne jusqu'au bout.
// On marche librement. Tout se choisit (ou se tire au hasard) : la construction, sa taille, son sable,
// son décor, la durée, la force de la mer et les surprises.
import { THREE, applyStyle, rng, canvasTexture } from '../core.js';
import { FETE, GREVE } from '../layout.js';
import { swapSolids } from './dedales.js';
import { bakeSand, erodible } from './sable-vrai.js';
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
  ...[...MODELS, VILLAGE].map((m) => ({ name: m.name, r: (m.r ?? 1.55) * 0.7, k: 0.7, tips: m.tips, walk: m.walk, make: m.make })),
  ...['Donjon', 'Pyramide', 'Palais à coupoles', 'Tortue de sable', 'Sirène'].map((n) => ({ name: n, r: shape(n).r, k: 1, top: shape(n).top, make: shape(n).make })),
];
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120], ['3 minutes', 180]];
// Le temps laissé pour bâtir avant la première vague.
const PREPS = [['15 secondes', 15], ['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120], ['3 minutes', 180], ['5 minutes', 300], ['Sans limite', Infinity]];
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
    name: 'Sacs de sable', hard: true, block: 1.9, hp: 13, wear: 0.14, half: 0.72, thick: 0.28,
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
    name: 'Gros rochers', hard: true, block: 3, hp: 30, wear: 0.03, half: 0.6, thick: 0.4,
    make(g, r) {
      for (let i = 0; i < 4; i++) put(g, new THREE.IcosahedronGeometry(0.3 + r() * 0.12, 0), paint(['#6f6b78', '#5c5866', '#827d8a'][i % 3], { rough: 0.95 }), [(i - 1.5) * 0.34, 0.2 + (i % 2) * 0.1, (r() - 0.5) * 0.25], [r() * 3, r() * 3, 0]);
    },
  },
  {
    name: 'Palissade de bois', hard: true, block: 1.5, hp: 10, wear: 0.1, half: 1.1, thick: 0.1,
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
    name: 'Douve', hard: true, block: 0.9, hp: Infinity, wear: 0, half: 1, thick: 0.45,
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

// Une nappe d'eau d'un seul tenant : « cols » bandes le long du rivage, « rows » points du bord vers le large.
// La couleur va de l'écume, au bord, au turquoise.
const FOAM = new THREE.Color('#ffffff'), SHALLOW = new THREE.Color('#8fe3ee'), SEA = new THREE.Color('#3fb0d6'), ink = new THREE.Color();
function waterSheet(parent, cols, rows) {
  const geo = new THREE.BufferGeometry(), n = cols * rows, idx = [];
  for (let c = 1; c < cols; c++) for (let r = 1; r < rows; r++) { const b = c * rows + r, a = b - rows; idx.push(a - 1, b - 1, a, a, b - 1, b); }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0), 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  parent.add(mesh);
  // « of(c) » rend { z, edge, back, crest } ; l'eau va de « edge » à « back ».
  const draw = (of, time) => {
    const P = geo.attributes.position, K = geo.attributes.color;
    for (let c = 0; c < cols; c++) {
      const { z, edge, back, crest } = of(c), long = Math.max(0.02, back - edge);
      for (let r = 0; r < rows; r++) {
        const u = (r / (rows - 1)) ** 1.7, d = u * long;
        const lift = crest * Math.min(1, d / 0.16) * Math.exp(-Math.max(0, d - 0.3) / (0.5 + crest)) + Math.sin(d * 3.1 - time * 3 + z) * 0.012;
        P.setXYZ(c * rows + r, edge + d, 0.075 + Math.min(0.05, d * 0.2) + lift, z);
        const white = Math.max(0, 1 - d / 0.28, crest * 0.9 * Math.exp(-(((d - 0.3) / 0.28) ** 2)) + (Math.sin(z * 5.3 + d * 7 + time) * Math.sin(z * 2.1 - d * 4.7) > 0.72 ? 0.4 : 0));
        ink.copy(SHALLOW).lerp(SEA, Math.min(1, d / 4)).lerp(FOAM, Math.min(1, white));
        K.setXYZ(c * rows + r, ink.r, ink.g, ink.b);
      }
    }
    P.needsUpdate = K.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { mesh, draw };
}
// Le repère au-dessus de ce que l'on défend : son nom, sa jauge, une flèche et un cercle au sol.
function beacon(parent, x, z, r, high) {
  const g = group(parent, x, 0, z), W = 512, H = 190;
  const texture = canvasTexture(W, H, () => {}), ctx2d = texture.image.getContext('2d');
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }));
  sprite.scale.set(3, (3 * H) / W, 1);
  sprite.renderOrder = 30;
  g.add(sprite);
  const arrow = put(g, cone(0.22, 0.5, 4).rotateX(Math.PI), paint('#ffd23f', { glow: [0.8, 1.6] }), [0, high + 0.55, 0]);
  const halo = new THREE.Mesh(new THREE.RingGeometry(r + 0.28, r + 0.42, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.8, depthWrite: false }));
  halo.position.y = 0.07;
  g.add(halo);
  applyStyle(g);
  let shown = -1;
  return {
    g,
    update(time, health) {
      arrow.position.y = high + 0.5 + Math.abs(Math.sin(time * 2.6)) * 0.22;
      arrow.rotation.y = time * 1.6;
      sprite.position.y = high + 1.6;
      halo.material.opacity = 0.5 + Math.sin(time * 3) * 0.3;
      const h = Math.round(health);
      if (h === shown) return;
      shown = h;
      const c = ctx2d, tint = h > 60 ? '#2fbf6a' : h > 30 ? '#ffb52e' : '#e2475f';
      halo.material.color.set(h > 60 ? '#ffd23f' : tint);
      c.clearRect(0, 0, W, H);
      c.fillStyle = '#1d2150';
      c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 46); c.fill();
      c.fillStyle = '#ffffff';
      c.font = '800 62px Inter, system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('À protéger', W / 2, 80);
      c.fillStyle = 'rgba(255,255,255,0.25)';
      c.beginPath(); c.roundRect(44, 108, W - 88, 44, 22); c.fill();
      c.fillStyle = tint;
      c.beginPath(); c.roundRect(44, 108, Math.max(44, (W - 88) * (h / 100)), 44, 22); c.fill();
      texture.needsUpdate = true;
    },
  };
}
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
  const chosen = { mood: 0, hold: 0, size: 2, sand: 1, deco: 1, around: 1, prep: 4, time: 3, power: 0, surprise: 3 };
  let game = null;
  // Ce qui est bâti arrête le promeneur, comme le reste du parc.
  let solids = [];
  const firm = () => {
    const next = game ? [...(game.keep?.solids ?? []), ...game.pieces.flatMap((p) => p.solids)] : [], walkers = game?.run.walkers ?? [];
    if (walkers.length) swapSolids(walkers[0], solids, next);
    for (const w of walkers) w.grid?.dirty();
    solids = next;
  };

  const clear = () => {
    if (!game) return;
    ctx.moving.remove(game.root);
    game.pieces = [];
    game.keep = null;
    firm();
    game = null;
  };
  // La partie finie reste à admirer tant qu'on est auprès.
  ctx.updaters.push((dt) => {
    if (game?.phase === 'done') melt(dt);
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
    return bakeSand(g);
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
    const body = erodible(g, { half: r * 0.8, thick: r * 0.8, color: SANDS[game.opt.sand].tones[0] });
    // Mur par mur pour un château ; un seul rond pour une forme pleine.
    const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
    const walls = hold.walk ? hold.walk.map(([x, z, wr, h]) => ({ x: at.x + (x * cos + z * sin) * k, z: at.z + (z * cos - x * sin) * k, r: wr * k, h: h * k })) : [{ x: at.x, z: at.z, r: r * 0.8, h: body.high }];
    game.keep = { x: at.x, z: at.z, r, g, body, solids: walls };
    game.beacon = beacon(game.root, at.x, at.z, r, body.high);
    firm();
    game.phase = 'build';
    game.left = PREPS[game.opt.prep][1];
    game.t = 0;
    game.next = 4;
    // La mer part du rivage, ou d'un peu au-delà de la construction si on l'a plantée tout au bord.
    game.from = SHORE + 0.4;
    game.to = Math.min(game.from, at.x + r * 0.6);
    burst(at.x, at.z, 40);
    sound.note(9, 0.2);
    say(game.left < Infinity ? `Bâtissez ! La mer arrive dans ${PREPS[game.opt.prep][0]}` : 'Bâtissez ! Flèche haut, deux fois, pour appeler la mer', 3);
  };
  // La fin des travaux : la mer se met en marche.
  const flood = () => {
    game.phase = 'defend';
    game.t = 0;
    game.next = 1.2;
    sound.tone(150, 1.1, { type: 'sawtooth', gain: 0.1, to: 230 });
    say('La marée monte ! Tenez bon', 2.6);
  };
  const early = () => {
    if (game.clock - (game.asked ?? -9) < 2.5) return flood();
    game.asked = game.clock;
    say('Encore une fois pour faire venir la mer tout de suite', 2.4);
  };
  // Ce que l'eau ronge : chaque ouvrage suit son usure ; ce qui cède s'effondre, puis la mer l'étale.
  const melt = (dt) => {
    if (game.keep) game.keep.body.follow(dt, game.phase === 'fall' || game.health <= 0 ? 0.95 : 0.35);
    let busy = 0;
    for (const piece of game.pieces) if (busy < 4 && piece.body?.follow(dt)) busy++;
    for (const ruin of [...game.ruins]) {
      ruin.t += dt;
      ruin.body.follow(dt, 1.9);
      if (ruin.t > 2) ruin.body.g.scale.y = Math.max(0.02, 1 - (ruin.t - 2) / 7);
      if (ruin.t > 9) (game.root.remove(ruin.body.g), game.ruins.splice(game.ruins.indexOf(ruin), 1));
    }
  };

  // Ajoute une défense à un endroit donné, tournée vers « ry ».
  const lay = (kind, at, ry, k, tone) => {
    const g = draw(kind, game.count++ * 7 + 3, k, tone);
    g.position.set(at.x, 0.03, at.z);
    g.rotation.y = kind.faced ? ry + Math.PI : ry;
    game.root.add(g);
    // La pièce est en travers du regard : son axe est perpendiculaire à la direction du joueur.
    const hp = kind.hp * k, half = kind.half * k, thick = kind.thick * k, ax = Math.cos(ry), az = -Math.sin(ry);
    const body = erodible(g, { half, thick, color: SANDS[tone].tones[0], melts: !kind.hard });
    // Une rangée de ronds le long de la pièce : on bute dessus, sauf sur une douve, que l'on enjambe.
    const n = kind.hp === Infinity ? 0 : Math.max(1, Math.ceil(half / Math.max(thick, 0.2))), wide = Math.min(thick, half) + 0.04;
    const ronds = Array.from({ length: n }, (_, i) => { const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, d = u * Math.max(0, half - wide); return { x: at.x + ax * d, z: at.z + az * d, r: wide, h: body.high * 0.92 }; });
    game.pieces.push({ body, solids: ronds, tall: body.high, kind, x: at.x, z: at.z, ax: Math.cos(ry), az: -Math.sin(ry), half: kind.half * k, thick: kind.thick * k, block: kind.block * Math.sqrt(k), wear: kind.wear, hp, max: hp, g, born: 0 });
    g.scale.y = 0.1;
    if (game.pieces.length > 90) drop(game.pieces[0]);
    firm();
    burst(at.x, at.z, 12);
  };
  const reachOf = (w) => {
    const kind = PIECES[game.pick.get(w) ?? 0], k = SIZINGS[game.sizing.get(w) ?? 1][1];
    return { kind, k, far: Math.max(1.1, kind.thick * k + 0.8) };
  };
  const place = (w) => {
    if (game.clock - (game.laid.get(w) ?? -1) < 0.45) return;
    const { kind, k, far } = reachOf(w), at = aimed(w, far);
    if (!onBeach(at, 0.2)) return say(why(at, 0.2));
    if (Math.hypot(at.x - game.keep.x, at.z - game.keep.z) < game.keep.r + kind.thick * k * 0.5) return say('Trop près de votre construction');
    game.laid.set(w, game.clock);
    lay(kind, at, at.ry, k, game.tone.get(w) ?? game.opt.sand);
    w.hero.hail();
  };

  const drop = (piece) => {
    game.root.remove(piece.g);
    game.pieces.splice(game.pieces.indexOf(piece), 1);
    firm();
  };
  // La mer l'emporte : la pièce s'écroule sur place au lieu de disparaître.
  const collapse = (piece) => {
    game.pieces.splice(game.pieces.indexOf(piece), 1);
    piece.body.want = 1;
    piece.g.scale.y = 1;
    game.ruins.push({ body: piece.body, t: 0 });
    burst(piece.x, piece.z, 34, SANDS[game.opt.sand].tones[1]);
    sound.tone(95, 0.45, { type: 'triangle', gain: 0.12, to: 45 });
    firm();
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
        const taken = Math.min(piece.block * (piece.max === Infinity ? 1 : 0.45 + 0.55 * (piece.hp / piece.max)) * (piece.x - piece.thick > front ? 0.7 : 1), energy);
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
    for (const piece of [...game.pieces]) if (piece.hp <= 0) collapse(piece);
    if (w.harm > 0.5) {
      game.health = Math.max(0, game.health - w.harm);
      ctx.effects.water.splash(game.keep.x + game.keep.r, 0.25, game.keep.z, 1.4);
      sound.tone(110, 0.6, { type: 'sawtooth', gain: 0.09, to: 60 });
      if (game.until <= 0) say(w.held ? 'La mer passe par-dessus vos remparts !' : 'Votre construction est touchée !', 1.2);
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
    game.surf.mesh.visible = false;
    if (game.chest) (game.root.remove(game.chest.g), (game.chest = null));
    game.beacon.g.visible = false;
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
    prep: ['Temps avant les vagues', PREPS.map((t) => t[0])],
    time: ['Durée des vagues', TIMES.map((t) => t[0])],
    power: ['Force de la mer', POWERS.map((t) => t[0])],
    surprise: ['Surprises', SURPRISES.map((t) => t[0])],
  };
  const settings = () => [
    { id: 'humeur', title: 'Réglages', names: MOODS, at: chosen.mood, set: (i) => { chosen.mood = i; } },
    ...Object.entries(LISTS).map(([id, [title, names]]) => ({ id, title, names: ['Au hasard', ...names], at: chosen[id], set: (i) => { chosen[id] = i; } })),
  ];
  // Les bornes du tirage selon l'humeur choisie : [premier, dernier] pour chaque réglage.
  const RANGES = [null, {}, { power: [0, 1], prep: [3, 6], time: [0, 2], surprise: [0, 1] }, { power: [2, 3], prep: [2, 4], time: [2, 4], surprise: [2, 3] }, { power: [4, 4], prep: [1, 3], time: [3, 5], surprise: [3, 3], size: [2, 3] }];
  const resolve = () => Object.fromEntries(Object.entries(LISTS).map(([id, [, names]]) => {
    if (!chosen.mood && chosen[id] > 0) return [id, chosen[id] - 1];
    const [a, b] = RANGES[chosen.mood]?.[id] ?? [0, names.length - 1];
    return [id, a + Math.floor(Math.random() * (b - a + 1))];
  }));

  const defi = {
    id: 'maree', name: 'La marée contre votre construction', kind: 'monde', verb: 'Poser', team: true, settings,
    // On marche librement pendant la partie : seules les flèches et les boutons servent au jeu.
    free: true,
    get arrows() { return { left: 'Précédent', right: 'Suivant', up: game?.phase === 'build' ? 'Appeler la mer' : 'Poser', down: 'Reprendre' }; },
    buttons: [{ key: 'a', label: 'Poser' }, { key: 'x', label: 'Taille' }, { key: 'y', label: 'Sable' }],
    rule: 'Plantez votre construction, puis bâtissez ses défenses avant l’arrivée des vagues. Vous marchez librement. Gauche et droite : changer. X : la taille. Y : le sable.',
    result: (run) => `Construction préservée à ${run.health ?? 0} %${run.chests ? ` · ${run.chests} coffre${run.chests > 1 ? 's' : ''}` : ''}`,
    start(run) {
      clear();
      keepPlace();
      const root = group(ctx.moving);
      const opt = resolve();
      game = { run, root, opt, phase: 'keep', t: 0, clock: 0, keep: null, pieces: [], ruins: [], pick: new Map(), sizing: new Map(), tone: new Map(), marks: new Map(), laid: new Map(), health: 100, count: 0, chests: 0, chest: null, boost: null, rush: 0, event: 0, lanes: [], wave: null, message: '', until: 0 };
      run.walkers.forEach((w) => {
        w.stance = null;
        w.wear?.('walk');
        game.pick.set(w, 0);
        game.marks.set(w, marker('#ffd23f'));
      });
      // La nappe de la marée, et celle de la vague qui court.
      game.tide = waterSheet(root, 41, 12);
      game.surf = waterSheet(root, 33, 12);
      run.stage.innerHTML = '<p class="consigne haute"></p>';
    },
    action(run, cam, p) {
      if (!game || game.phase === 'done' || game.phase === 'fall') return;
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
      } else if (game.phase === 'build' || game.phase === 'defend') {
        if (way === 'up') game.phase === 'build' ? early() : place(w);
        else take(w);
      } else if (way === 'up') plant(w);
    },
    stop(run) {
      if (!run.over) clear();
    },
    update(run, dt) {
      if (!game || game.phase === 'done') return;
      game.clock += dt;
      melt(dt);
      game.beacon?.update(game.clock, game.health);
      if (game.phase === 'fall') {
        // On regarde la construction s'écrouler avant d'annoncer la fin.
        for (const m of game.marks.values()) m.visible = false;
        if ((game.fall -= dt) <= 0) finish(run, false);
        return;
      }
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
        run.status('Choisissez l’emplacement', `Mer dans ${PREPS[game.opt.prep][0]} · ${POWERS[game.opt.power][0]}`);
      } else {
        const T = TIMES[game.opt.time][1], building = game.phase === 'build';
        if (building) {
          const was = Math.ceil(game.left);
          game.left -= dt;
          const now = Math.ceil(game.left);
          if (now !== was && now > 0 && now <= 5) (say(`La mer arrive dans ${now}…`, 1.1), sound.note(12 - now, 0.12));
          if (game.left <= 0) flood();
        } else game.t += dt;
        const k = building ? 0 : Math.min(1, game.t / T);
        game.front = game.from + (game.to - game.from) * k;
        const front = game.front, kz = game.keep.z, back = SHORE + 1.4, half = Math.max(5, game.keep.r + 3.6);
        // La marée avance en langue d'eau vers la construction ; au loin, elle rejoint le rivage.
        const taper = (z, flat) => 1 - THREE.MathUtils.smoothstep(Math.abs(z - kz), flat, flat + 9);
        game.tide.mesh.visible = true;
        game.tide.draw((c) => {
          const z = kz + (c / 40 - 0.5) * 2 * (half + 9.5), wave = Math.sin(z * 1.3 + game.clock * 0.9) * 0.16 + Math.sin(z * 0.55 - game.clock * 1.7) * 0.14;
          return { z, edge: back - (back - front) * taper(z, half) + wave, back, crest: 0.03 };
        }, game.clock);
        // Les colonnes d'eau des vagues, de part et d'autre de la construction.
        if (!game.lanes.length) for (let z = kz - half; z <= kz + half + 0.01; z += 0.6) game.lanes.push({ z, hits: [] });
        const gap = SURPRISES[game.opt.surprise][1];
        if (gap && !building) {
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
        if (!building && !game.wave && (game.next -= dt) <= 0 && game.t < T - 1) surge();
        if (game.wave) {
          const w = game.wave;
          w.t += dt;
          const t = w.t;
          for (const s of game.lanes) {
            s.x = t < 1.3 ? s.from + (s.to - s.from) * (t / 1.3) ** 1.3 : t < 1.6 ? s.to : s.to + (front - s.to) * Math.min(1, (t - 1.6) / 1);
            s.crest = s.size * (t < 1.3 ? 1 : Math.max(0.05, 1 - (t - 1.3) * 1.8));
          }
          // Le bord de la vague est adouci d'une colonne à l'autre, et s'éteint de chaque côté.
          const L = game.lanes, z0 = L[0].z, z1 = L[L.length - 1].z;
          game.surf.mesh.visible = true;
          game.surf.draw((c) => {
            const z = z0 - 2.4 + (c / 32) * (z1 - z0 + 4.8), f = THREE.MathUtils.clamp((z - z0) / 0.6, 0, L.length - 1), i = Math.floor(f), a = L[i], b = L[Math.min(L.length - 1, i + 1)], m = f - i;
            const side = 1 - Math.max(0, z0 - z, z - z1) / 2.4, x = a.x + (b.x - a.x) * m;
            return { z, edge: front - (front - x) * side + Math.sin(z * 2.3 + game.clock * 2) * 0.07, back: front + 0.9, crest: (a.crest + (b.crest - a.crest) * m) * side };
          }, game.clock);
          if (!w.struck && t >= 1.3) strike();
          if (t > 2.6) {
            game.wave = null;
            game.next = game.t < game.rush ? 0.2 : 1.4 + Math.random() * 1.2;
            game.surf.mesh.visible = false;
          }
        }
        // Les pièces noyées par la marée se délitent.
        for (const piece of [...game.pieces]) {
          if (piece.born < 1) piece.born = Math.min(1, piece.born + dt * 3);
          if (!building && piece.x - piece.thick > game.front) piece.hp -= piece.wear * 1.4 * dt;
          if (piece.hp <= 0) {
            collapse(piece);
            continue;
          }
          const whole = piece.max === Infinity ? 1 : piece.hp / piece.max;
          piece.g.scale.y = 0.1 + 0.9 * piece.born;
          piece.body.want = (1 - whole) * 0.62;
          for (const o of piece.solids) o.h = piece.tall * (0.92 - 0.7 * piece.body.now);
        }
        game.keep.body.want = (1 - game.health / 100) * 0.68;
        cue = run.walkers.map((w, i) => `${run.walkers.length > 1 ? `J${i + 1} : ` : ''}${PIECES[game.pick.get(w) ?? 0].name}, ${SIZINGS[game.sizing.get(w) ?? 1][0]}`).join(' · ');
        run.status(`Construction : ${Math.round(game.health)} %`, building ? (game.left < Infinity ? `La mer dans ${Math.max(0, Math.ceil(game.left))} s` : 'Haut, deux fois : la mer') : `${Math.max(0, Math.ceil(T - game.t))} s · ${POWERS[game.opt.power][0]}`);
        if (game.health <= 0) {
          game.phase = 'fall';
          game.fall = 2.2;
          game.keep.body.want = 1;
          game.surf.mesh.visible = false;
          for (let i = 0; i < 4; i++) burst(game.keep.x + (Math.random() - 0.5) * game.keep.r, game.keep.z + (Math.random() - 0.5) * game.keep.r, 24);
          sound.tone(80, 1.2, { type: 'sawtooth', gain: 0.12, to: 35 });
          say('Elle s’écroule !', 2.2);
          return;
        }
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
