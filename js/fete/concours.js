// Au nord de la plage, deux concours de sable.
// La marée : voir maree.js, où l'on défend sa construction comme on veut.
// Le concours de châteaux : on pose les étages un à un, trois jurés notent, trois rivaux se mesurent.
import { THREE, applyStyle } from '../core.js';
import { everyone } from '../park/crowd.js';
import { SANDS } from './sable-modeles.js';
import { tideGame } from './maree.js';
import { FETE } from '../layout.js';
import { pick, actor, poses, spot, banner, paint, box, cyl, ball, cone, ring, put, group } from './outils.js';
import { sound } from '../audio.js';

const FORT = { x: 175.8, z: 105 };
const CONCOURS = { x: 167, z: 89.5 };

// Force d'un niveau de mur et temps qu'il faut pour le monter.
const MATERIALS = [
  { name: 'Sable sec', force: 0.8, time: 0.4 },
  { name: 'Sable mouillé', force: 1.5, time: 0.7 },
  { name: 'Sacs de sable', force: 2, time: 1 },
  { name: 'Galets', force: 2.4, time: 1.3 },
  { name: 'Gros rochers', force: 3, time: 1.8 },
];
// Chaque forme : la liste des emplacements. « deflect » : la part de la vague qui n'est pas détournée.
const SHAPES = [
  { name: 'Ligne droite', cols: 9, gap: 1, rows: [181.2], deflect: () => 1 },
  { name: 'Arc de cercle', cols: 9, gap: 1, rows: [182.2], bend: (k) => -((k / 4) ** 2) * 2.2, deflect: () => 0.86 },
  { name: 'Pointe en V', cols: 9, gap: 1, rows: [183.2], bend: (k) => -Math.abs(k) * 0.65, deflect: (k) => (k === 0 ? 1.3 : 0.74) },
  { name: 'Double rang', cols: 8, gap: 1.1, rows: [182.4, 180.6], deflect: () => 1 },
  { name: 'Triple rang', cols: 7, gap: 1.25, rows: [182.9, 181.3, 179.7], deflect: () => 1 },
];
const SEAS = [['Petite houle', 1.6], ['Vague', 2.5], ['Grosse vague', 3.5], ['Très grosse vague', 4.8], ['Raz-de-marée', 6.5]];
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120]];
const SHORE = 185.8, FAR = 193;

// ---------- Les murs ----------
function block(parent, material, wide, level) {
  const g = group(parent, 0, level * 0.3, 0);
  const shrink = 1 - level * 0.07;
  if (material === 0 || material === 1) {
    put(g, box(0.62 * shrink, 0.29, wide, material ? 0.04 : 0.12), paint(material ? '#b98f55' : '#f0d9a2', { rough: 1 }), [0, 0.15, 0]);
  } else if (material === 2) {
    for (const s of [-1, 1]) {
      put(g, box(0.6 * shrink, 0.27, wide * 0.47, 0.11), paint('#c2a878', { rough: 1 }), [0, 0.15, s * wide * 0.25]);
      put(g, box(0.62 * shrink, 0.05, 0.06, 0.02), paint('#7d5f3a', { rough: 1 }), [0, 0.2, s * wide * 0.25]);
    }
  } else if (material === 3) {
    for (let i = 0; i < 5; i++) put(g, ball(0.17, 8, 6), paint(['#a7a3b0', '#8d8998', '#bdb6ad'][(i + level) % 3], { rough: 0.8 }), [((i % 2) - 0.5) * 0.24 * shrink, 0.14 + (i % 2) * 0.04, ((i - 2) / 5) * wide], undefined, [1, 0.72, 1.1]);
  } else {
    for (let i = 0; i < 3; i++) put(g, ball(0.25, 6, 4), paint(['#6f6b78', '#5c5866', '#827d8a'][(i + level) % 3], { rough: 0.95 }), [((i % 2) - 0.5) * 0.18, 0.17, (i - 1) * wide * 0.33], [i, i * 2, 0], [1.1 * shrink, 0.75, 1]);
  }
  return g;
}

export function sandContests(ctx) {
  tide(ctx);
  castles(ctx);
}

// ---------- La marée : le rond doré du bout de la plage ----------
function tide(ctx) {
  const { x: fx, z: fz } = FORT;
  banner(ctx, fx - 4.6, fz + 7.6, 'La marée', '#2b7fd6', Math.PI / 2, 4.6);
  const defi = tideGame(ctx);
  ctx.zones.unshift((p) => (!p.guest.riding && p.walk.pos.x > fx - 5 && p.walk.pos.x < FETE.plage.x + 6.4 && Math.abs(p.walk.pos.z - fz) < 7 ? { place: { id: 'vague', name: 'La marée', settings: defi.settings(), defis: [defi] } } : null));
  spot(ctx, fx - 3.2, fz, 'Défendre votre construction', 'Jouer', (guest) => ctx.playPlace?.(guest), 1.5);
}

// ---------- Le concours de châteaux ----------
const FORMS = ['Tour ronde', 'Donjon carré', 'Pyramide', 'Gâteau de princesse', 'Serpent de mer'];
const FLOORS = [5, 6, 8, 10, 12];
const PACES = [['Très lent', 2.2], ['Lent', 1.8], ['Normal', 1.45], ['Rapide', 1.1], ['Très rapide', 0.8]];
const JURY = [['Gentils', 0.55], ['Justes', 0.9], ['Exigeants', 1.3], ['Très exigeants', 1.8], ['Impitoyables', 2.5]];
const RIVALS = [['Débutants', 0.45], ['Amateurs', 0.6], ['Habitués', 0.72], ['Experts', 0.84], ['Champions', 0.93]];
// Ce que l'on peut poser sur un étage, en plus du sable.
const TRIMS = [
  { name: 'nu', say: 'les étages tout simples' }, { name: 'coquillages', say: 'les coquillages' }, { name: 'algues', say: 'les algues' },
  { name: 'fanions', say: 'les fanions' }, { name: 'galets', say: 'les galets' }, { name: 'fleurs', say: 'les fleurs' },
];
// Ce que chaque juré trouve beau dans l'ordre des sables, de 0 à 1.
const same = (list) => list.slice(1).filter((v, i) => v === list[i]).length / Math.max(1, list.length - 1);
const ORDERS = [
  { say: 'un château d’une seule couleur', mark: (s) => same(s) },
  { say: 'les couleurs qui alternent', mark: (s) => 1 - same(s) },
  { say: 'le plus de sables différents', mark: (s) => new Set(s).size / Math.min(5, s.length) },
  { say: 'un haut différent du bas', mark: (s) => (s[0] === s.at(-1) ? 0 : 0.5) + 0.5 * Math.min(1, same(s) * 1.4) },
];
const TASTES = [['Annoncés', 'dit'], ['Un indice par étage', 'indice'], ['À deviner', 'mines'], ['Secrets', 'rien'], ['Changeants', 'change'], ['Sans goût particulier', 'aucun']];
const WEIGHTS = [['Rien que l’équilibre', 0.1], ['Un peu', 0.35], ['Autant que l’équilibre', 0.5], ['Beaucoup', 0.7], ['Presque tout', 0.9]];
const NAMES = ['Mme Rivage', 'M. Dune', 'Mlle Coquillette'];
const RANKS = ['Premier prix !', 'Deuxième place', 'Troisième place', 'Quatrième place'];

function castles(ctx) {
  const { x: cx, z: cz } = CONCOURS;
  const chosen = { form: 0, floors: 1, pace: 2, jury: 1, rivals: 2, sand: 0, taste: 0, weight: 2, trim: 0 };
  banner(ctx, cx, cz + 8.6, 'Concours de châteaux', '#e2475f', 0, 4.8);

  // La table des trois jurés.
  put(ctx.still, box(0.9, 0.08, 4.4), paint('#9a6a3c', { rough: 0.9 }), [cx + 5.4, 0.92, cz + 1.5]);
  put(ctx.still, box(0.8, 0.9, 4.2), paint('#e2475f', { rough: 0.8 }), [cx + 5.4, 0.45, cz + 1.5]);
  ctx.solids.push(...[-1.4, 0, 1.4].map((dz) => ({ x: cx + 5.4, z: cz + 1.5 + dz, r: 0.75 })));
  const still = (v) => {
    const i = everyone.indexOf(v);
    if (i >= 0) everyone.splice(i, 1);
    return v;
  };
  const judges = [-1.4, 0, 1.4].map((dz) => still(actor(ctx.moving, cx + 6.2, cz + 1.5 + dz, -Math.PI / 2, 1)));

  // Un ouvrage, étage après étage. « err » : de combien l'étage est de travers (-0,5 à 0,5).
  const piece = (parent, form, sand, k, n, err, dress = 0) => {
    const tones = SANDS[sand].tones;
    const skin = paint(tones[k % 2], { rough: 1 }), trim = paint(tones[2], { rough: 1 });
    const h = 1.7 / n, r = 0.72 * (1 - (0.66 * k) / n), y = k * h + 0.04;
    const g = group(parent, err * 0.55, y, 0);
    g.rotation.z = -err * 0.34;
    const last = k === n - 1;
    if (form === 0) {
      put(g, cyl(r * 0.93, r, h, 18), skin, [0, h / 2, 0]);
      for (let i = 0; i < 8; i++) put(g, box(r * 0.3, h * 0.34, r * 0.18, 0.012), trim, [Math.cos(i * 0.785) * r * 0.86, h, Math.sin(i * 0.785) * r * 0.86], [0, -i * 0.785 + Math.PI / 2, 0]);
      if (last) put(g, cone(r * 1.1, 0.45, 18), paint('#e2475f', { rough: 0.8 }), [0, h + 0.24, 0]);
    } else if (form === 1) {
      put(g, box(r * 1.8, h, r * 1.8, 0.02), skin, [0, h / 2, 0]);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, box(r * 0.4, h * 0.45, r * 0.4, 0.012), trim, [sx * r * 0.7, h, sz * r * 0.7]);
      if (last) put(g, cone(r * 1.25, 0.45, 4), paint('#3f7fd8', { rough: 0.8 }), [0, h + 0.26, 0], [0, Math.PI / 4, 0]);
    } else if (form === 2) {
      put(g, box(r * 2.2, h * 0.94, r * 2.2, 0.01), skin, [0, h / 2, 0]);
      if (last) put(g, cone(r * 1.5, 0.34, 4), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [0, h + 0.17, 0], [0, Math.PI / 4, 0]);
    } else if (form === 3) {
      put(g, cyl(r, r, h * 0.9, 22), skin, [0, h / 2, 0]);
      put(g, ring(r, 0.035, 28), paint(k % 2 ? '#ff7ab8' : '#fff7ef'), [0, h * 0.95, 0]);
      for (let i = 0; i < 6; i++) put(g, ball(0.05, 8, 6), paint('#ffd23f'), [Math.cos(i * 1.047) * r, h * 0.5, Math.sin(i * 1.047) * r]);
      if (last) put(g, ball(0.17, 12, 8), paint('#e2475f', { rough: 0.4 }), [0, h + 0.14, 0]);
    } else {
      const s = Math.sin(k * 1.1) * 0.22;
      put(g, ball(r * 0.82, 14, 10), skin, [s, h / 2, 0], undefined, [1, Math.max(0.5, (h / (r * 0.82)) * 0.75), 1]);
      put(g, cone(r * 0.2, r * 0.42, 6), trim, [s - r * 0.82, h / 2, 0], [0, 0, Math.PI / 2]);
      if (last) {
        put(g, ball(0.24, 14, 10), skin, [s, h + 0.18, 0]);
        for (const e of [-1, 1]) {
          put(g, ball(0.08, 10, 8), paint('#fff7ef'), [s + e * 0.11, h + 0.3, -0.16]);
          put(g, ball(0.04, 8, 6), paint('#33294a'), [s + e * 0.11, h + 0.3, -0.23]);
        }
      }
    }
    // La parure de l'étage court tout autour, au milieu de sa hauteur.
    const wide = (form === 2 ? 1.12 : form === 1 ? 0.95 : form === 4 ? 0.84 : 1.02) * r, square = form === 1 || form === 2;
    if (dress) for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.39, far = square ? wide / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : wide;
      const at = [Math.cos(a) * far, h * 0.5, Math.sin(a) * far], turn = [0, -a + Math.PI / 2, 0];
      if (dress === 1) put(g, ball(0.06, 8, 6), paint(i % 2 ? '#ffe3d2' : '#ffb7a8', { rough: 0.35 }), at, turn, [1, 0.8, 0.5]);
      else if (dress === 2) for (const o of [-0.05, 0, 0.05]) put(g, box(0.026, h * 0.8, 0.02, 0.006), paint(o ? '#2f8f5a' : '#4fb573', { rough: 0.8 }), [at[0] - Math.sin(a) * o, h * 0.45 + o * 0.5, at[2] + Math.cos(a) * o], turn);
      else if (dress === 3) put(g, cone(0.055, 0.12, 3), paint(['#e2475f', '#ffd23f', '#3f7fd8', '#2fbf6a'][i % 4]), [at[0], h * 0.72, at[2]], [Math.PI, -a, 0]);
      else if (dress === 4) put(g, ball(0.065, 7, 5), paint(['#8d8998', '#a7a3b0', '#6f6b78'][i % 3], { rough: 0.8 }), [at[0], h * 0.22, at[2]], turn, [1, 0.75, 0.7]);
      else {
        for (let q = 0; q < 5; q++) put(g, ball(0.028, 6, 5), paint(i % 2 ? '#ff7ab8' : '#ffffff'), [at[0] - Math.sin(a) * Math.cos(q * 1.257) * 0.045, at[1] + Math.sin(q * 1.257) * 0.045, at[2] + Math.cos(a) * Math.cos(q * 1.257) * 0.045]);
        put(g, ball(0.028, 6, 5), paint('#ffd23f'), [at[0] * 1.02, at[1], at[2] * 1.02]);
      }
    }
    applyStyle(g);
    return g;
  };

  // ---------- Les goûts des jurés ----------
  // Chacun a son sable, sa parure et son idée de l'ensemble, tirés au sort à chaque concours.
  const draw = () => {
    const mix = (list) => [...list].map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    const sands = mix(SANDS.map((_, i) => i)), trims = mix(TRIMS.map((_, i) => i)), orders = mix(ORDERS);
    return judges.map((_, i) => ({ sand: sands[i], trim: trims[i], order: orders[i] }));
  };
  const share = (list, v) => list.filter((q) => q === v).length / Math.max(1, list.length);
  // Un tiers des étages à son goût suffit à combler un juré : on peut donc plaire aux trois.
  const pleased = (taste, sands, trims) => Math.min(1, 0.4 * Math.min(1, share(sands, taste.sand) * 2.7) + 0.35 * Math.min(1, share(trims, taste.trim) * 2.7) + 0.25 * taste.order.mark(sands));
  const liking = (taste) => [`le sable ${SANDS[taste.sand].name}`, TRIMS[taste.trim].say, taste.order.say];
  const bubble = (i, text, time = 2.6) => ctx.park.folk.shout({ at: judges[i].group.position, h: judges[i].group.scale.x }, text, time);
  // La mine d'un juré devant l'étage que l'on vient de poser.
  const react = (i) => {
    const mode = TASTES[chosen.taste][1], taste = game.tastes[i];
    if (mode === 'rien' || mode === 'aucun') return;
    const hits = (game.sands.at(-1) === taste.sand ? 1 : 0) + (game.trims.at(-1) === taste.trim ? 1 : 0);
    game.faces[i] = { hits, left: 1.6 };
    if (hits === 2) bubble(i, 'Magnifique !');
    else if (hits) bubble(i, pick(['Oh, joli !', 'Cela me plaît.', 'Mmh, bien !']));
    else if ((game.k + i) % 3 === 0) bubble(i, pick(['Mouais…', 'Bof.', 'Hmm.']));
  };
  const tell = () => {
    const mode = TASTES[chosen.taste][1];
    if (mode === 'dit' || mode === 'change') return game.tastes.map((t, i) => `${NAMES[i]} : ${liking(t).slice(0, 2).join(', ')}`);
    if (mode === 'indice') return game.tastes.map((t, i) => `${NAMES[i]} : ${liking(t).slice(0, Math.min(3, Math.floor((game.k + 2 - i) / 3))).join(', ') || '…'}`);
    return mode === 'aucun' ? ['Seul l’équilibre compte.'] : mode === 'mines' ? ['Regardez la mine des jurés !'] : ['Leurs goûts sont secrets.'];
  };

  // Les trois rivaux et leurs châteaux.
  const rivals = [[-3, 4.4], [0.6, 5.2], [3.4, 4.2]].map(([dx, dz], i) => {
    const at = group(ctx.moving, cx + dx, 0.02, cz + dz);
    const v = still(actor(ctx.moving, cx + dx - 0.1, cz + dz + 1.05, Math.PI, 0.92));
    v.group.position.y = -0.36;
    v.legs.forEach((leg) => (leg.rotation.x = -1.4));
    return { at, v, sand: [1, 4, 3][i], quality: 0, errs: [], sands: [], trims: [] };
  });
  const show = (floors) => rivals.forEach((r, i) => {
    r.at.clear();
    for (let k = 0; k < floors; k++) piece(r.at, chosen.form, r.sand, k, FLOORS[chosen.floors], Math.sin((i + 2) * (k + 1) * 1.7) * 0.16);
  });
  const idle = () => show(Math.ceil(FLOORS[chosen.floors] * 0.6));
  idle();

  let game = null;
  const release = () => {
    for (const { w, indoor } of game?.saved ?? []) if (w.indoor?.by === 'concours') w.indoor = indoor ?? null;
  };
  const clear = () => {
    if (!game) return;
    release();
    ctx.moving.remove(game.mine);
    game = null;
    judges.forEach((j) => (poses.stand(j), (j.group.position.y = j.body.rotation.y = 0)));
    idle();
  };
  // La note mêle l'aplomb et le goût, selon la part que vous avez donnée au goût.
  const blend = (q, i, sands, trims) => {
    const w = TASTES[chosen.taste][1] === 'aucun' ? 0 : WEIGHTS[chosen.weight][1];
    return q * (1 - w) + pleased(game.tastes[i], sands, trims) * w;
  };
  const note = (q) => (q >= 0.98 ? 10 : THREE.MathUtils.clamp(Math.round(10 * q ** JURY[chosen.jury][1] + (Math.random() - 0.5) * 1.1), 1, 10));
  const place = () => {
    if (!game || game.k >= game.n || game.wait > 0) return;
    const err = game.cursor - 0.5;
    // Tout près du milieu, l'étage est parfaitement droit.
    const off = Math.abs(err) < 0.07 ? 0 : err;
    piece(game.mine, chosen.form, game.sand, game.k, game.n, off, game.trim);
    game.sands.push(game.sand);
    game.trims.push(game.trim);
    game.q.push(1 - Math.min(1, Math.abs(off) / 0.5));
    const good = Math.abs(off) < 0.07 ? 'Parfait !' : Math.abs(off) < 0.18 ? 'Presque droit' : 'De travers !';
    game.message = good;
    game.until = 0.9;
    sound.tone(Math.abs(off) < 0.07 ? 880 : Math.abs(off) < 0.18 ? 520 : 200, 0.14, { type: 'triangle', gain: 0.11 });
    for (const r of rivals) {
      const q = THREE.MathUtils.clamp(RIVALS[chosen.rivals][1] + (Math.random() - 0.5) * 0.36, 0, 1);
      r.errs.push(q);
      // Les bons rivaux devinent souvent ce que les jurés aiment.
      const clever = Math.random() < RIVALS[chosen.rivals][1] - 0.2, idol = pick(game.tastes);
      r.sands.push(clever ? idol.sand : r.sand);
      r.trims.push(clever ? idol.trim : Math.floor(Math.random() * TRIMS.length));
      piece(r.at, chosen.form, r.sands.at(-1), game.k, game.n, (1 - q) * 0.5 * (Math.random() < 0.5 ? -1 : 1), r.trims.at(-1));
    }
    game.k++;
    judges.forEach((_, i) => react(i));
    // Les jurés changeants ont de nouvelles envies au milieu du concours.
    if (TASTES[chosen.taste][1] === 'change' && game.k === Math.ceil(game.n / 2)) {
      game.tastes = draw();
      bubble(0, 'Finalement, j’ai changé d’avis !', 3.4);
    }
    game.wait = 0.35;
    ghost();
    if (game.k === game.n) game.over = 1.4;
  };

  // L'étage que l'on s'apprête à poser flotte au-dessus du château, dans son sable et sa parure.
  const ghost = () => {
    if (game.next) game.mine.remove(game.next);
    game.next = null;
    if (game.k >= game.n) return;
    game.next = piece(game.mine, chosen.form, game.sand, game.k, game.n, 0, game.trim);
    game.base = game.next.position.y;
  };

  const defi = {
    id: 'concours', name: 'Le concours de châteaux', kind: 'monde', verb: 'Poser', team: true,
    rule: 'Gauche et droite : le sable. Haut et bas : la parure. Appuyez sur A quand le curseur est dans le vert, et flattez le goût des jurés !',
    arrows: { left: '‹ Sable', right: 'Sable ›', up: '‹ Parure', down: 'Parure ›' },
    dir(run, way) {
      if (!game || game.k >= game.n) return;
      if (way === 'left' || way === 'right') game.sand = (game.sand + (way === 'right' ? 1 : SANDS.length - 1)) % SANDS.length;
      else game.trim = (game.trim + (way === 'down' ? 1 : TRIMS.length - 1)) % TRIMS.length;
      sound.click(1);
      ghost();
    },
    result: (run) => run.detail ?? '',
    start(run) {
      clear();
      const mine = group(ctx.moving, cx, 0.02, cz);
      put(mine, box(1.9, 0.08, 1.9, 0.02), paint(SANDS[chosen.sand].tones[2], { rough: 1 }), [0, 0.02, 0]);
      applyStyle(mine);
      game = { run, mine, k: 0, n: FLOORS[chosen.floors], q: [], sands: [], trims: [], sand: chosen.sand, trim: chosen.trim, tastes: draw(), faces: [], cursor: 0, t: 0, wait: 0.5, over: 0, message: 'Visez le milieu', until: 1.6, saved: [], cheer: 0 };
      rivals.forEach((r) => {
        r.at.clear();
        r.errs = [];
        r.sands = [];
        r.trims = [];
      });
      ghost();
      run.walkers.forEach((w, i) => {
        game.saved.push({ w, indoor: w.indoor });
        w.stance = null;
        w.wear?.('walk');
        const side = i ? 1.7 : -1.7;
        w.pos.set(cx + side, 0, cz - 0.7);
        w.vel.set(0, 0, 0);
        w.facing = -side * 0.6;
        w.camYaw = Math.PI;
        w.indoor = { pitch: 0.46, dist: 7.6, by: 'concours' };
        game.saved[i].at = w.pos.clone();
      });
      run.stage.innerHTML = '<div class="gouts"></div><p class="choix"></p><p class="consigne" style="top:22%"></p><div style="position:absolute;left:50%;top:29%;transform:translateX(-50%);width:min(380px,72vw);height:24px;border-radius:12px;background:#1f2147;overflow:hidden;box-shadow:0 0 0 3px #fff">'
        + '<i style="position:absolute;top:0;bottom:0;left:43%;width:14%;background:#2fdc6a"></i><i class="curseur" style="position:absolute;top:2px;bottom:2px;width:8px;margin-left:-4px;border-radius:4px;background:#ffd23f"></i></div>';
    },
    action: place,
    stop(run) {
      if (!run.over) clear();
    },
    update(run, dt) {
      if (!game || game.phase === 'done') return;
      for (const { w, at } of game.saved) w.pos.set(at.x, 0, at.z);
      game.t += dt;
      game.wait -= dt;
      const lap = (game.t / PACES[chosen.pace][1]) % 2;
      game.cursor = 1 - Math.abs(lap - 1);
      // L'étage suit le curseur de gauche à droite : on voit où il va tomber.
      if (game.next) game.next.position.set((game.cursor - 0.5) * 0.9, game.base + 0.34 + Math.sin(game.t * 3) * 0.03, 0);
      const marker = run.stage.querySelector('.curseur');
      if (marker) marker.style.left = `${(game.cursor * 100).toFixed(1)}%`;
      game.until -= dt;
      const now = `${SANDS[game.sand].name} · ${TRIMS[game.trim].name}`, own = run.stage.querySelector('.choix');
      if (own && own.dataset.now !== now) {
        own.dataset.now = now;
        own.innerHTML = `<i style="background:${SANDS[game.sand].tones[0]}"></i>Sable ${SANDS[game.sand].name} · ${TRIMS[game.trim].name === 'nu' ? 'sans parure' : TRIMS[game.trim].name}`;
      }
      const likes = tell().join('|'), card = run.stage.querySelector('.gouts');
      if (card && card.dataset.now !== likes) {
        card.dataset.now = likes;
        card.innerHTML = likes.split('|').map((v) => `<span>${v}</span>`).join('');
      }
      const p = run.stage.querySelector('.consigne');
      const text = game.until > 0 ? game.message : game.k < game.n ? 'A quand le curseur est dans le vert' : 'Les jurés regardent…';
      if (p && p.textContent !== text) p.textContent = text;
      run.status(`Étage ${game.k} / ${game.n}`, `Jurés ${JURY[chosen.jury][0].toLowerCase()}`);
      if (game.over > 0 && (game.over -= dt) <= 0) {
        const mean = (list) => list.reduce((s, q) => s + q, 0) / list.length;
        const marks = judges.map((_, i) => note(blend(mean(game.q), i, game.sands, game.trims)));
        const total = marks.reduce((s, m) => s + m, 0);
        const others = rivals.map((r) => judges.reduce((s, _, i) => s + note(blend(mean(r.errs), i, r.sands, r.trims)), 0));
        const rank = 1 + others.filter((o) => o > total).length;
        run.score = total;
        run.detail = `${NAMES.map((n, i) => `${n} ${marks[i]}`).join(', ')} · total ${total} sur 30 · rivaux : ${others.sort((a, b) => b - a).join(', ')}`
          // On ne révèle que les goûts qui n'étaient pas annoncés.
          + (['mines', 'rien', 'indice'].includes(TASTES[chosen.taste][1]) ? ` · ils aimaient : ${game.tastes.map((t) => `${SANDS[t.sand].name} et ${TRIMS[t.trim].name}`).join(' ; ')}` : '');
        marks.forEach((m, i) => bubble(i, `${m} sur 10`, 4));
        game.marks = marks;
        game.phase = 'done';
        game.cheer = rank;
        run.end(rank === 1, RANKS[rank - 1]);
      }
    },
  };

  // Les jurés applaudissent, les rivaux tassent leur sable.
  ctx.updaters.push((dt, time) => {
    if (game?.run.gone) {
      release();
      if (game.saved.every(({ w }) => Math.hypot(w.pos.x - cx, w.pos.z - cz) > 14)) clear();
    }
    const near = [...ctx.walkers()].some(({ walk }) => Math.hypot(walk.pos.x - cx, walk.pos.z - cz) < 45);
    if (!near) return;
    rivals.forEach((r, i) => r.v.arms.forEach((arm, k) => arm.rotation.set(-1.1 + Math.sin(time * 4 + i * 2 + k * 2.4) * 0.35, 0, (k ? -1 : 1) * 0.12)));
    if (game?.phase === 'done') judges.forEach((j, i) => ((game.marks?.[i] ?? 0) >= 8 ? poses.cheer(j, time) : (game.marks?.[i] ?? 0) >= 5 ? poses.clap(j, time) : poses.stand(j)));
    // Un juré conquis applaudit ; un juré déçu secoue la tête.
    else if (game) judges.forEach((j, i) => {
      const face = game.faces[i];
      if (face) face.left -= dt;
      const on = face?.left > 0;
      if (on && face.hits === 2) poses.cheer(j, time);
      else if (on && face.hits) poses.clap(j, time);
      else poses.stand(j), (j.group.position.y = 0);
      j.body.rotation.y = on && !face.hits ? Math.sin(time * 9) * 0.3 : 0;
    });
  });

  const say = (key, text) => (i, p) => {
    chosen[key] = i;
    if (!game && (key === 'form' || key === 'floors')) idle();
    ctx.open('toast', p.guest, text(i));
  };
  const settings = () => [
    { id: 'forme', title: 'Forme', names: FORMS, at: chosen.form, set: say('form', (i) => `${FORMS[i]}.`) },
    { id: 'etages', title: 'Étages', names: FLOORS.map((n) => `${n} étages`), at: chosen.floors, set: say('floors', (i) => `${FLOORS[i]} étages à poser.`) },
    { id: 'gouts', title: 'Goûts des jurés', names: TASTES.map((s) => s[0]), at: chosen.taste, set: say('taste', (i) => `Goûts des jurés : ${TASTES[i][0].toLowerCase()}.`) },
    { id: 'part', title: 'Part du goût', names: WEIGHTS.map((s) => s[0]), at: chosen.weight, set: say('weight', (i) => `Part du goût dans la note : ${WEIGHTS[i][0].toLowerCase()}.`) },
    { id: 'curseur', title: 'Curseur', names: PACES.map((s) => s[0]), at: chosen.pace, set: say('pace', (i) => `Curseur : ${PACES[i][0].toLowerCase()}.`) },
    { id: 'jury', title: 'Jurés', names: JURY.map((s) => s[0]), at: chosen.jury, set: say('jury', (i) => `Jurés : ${JURY[i][0].toLowerCase()}.`) },
    { id: 'rivaux', title: 'Rivaux', names: RIVALS.map((s) => s[0]), at: chosen.rivals, set: say('rivals', (i) => `Rivaux : ${RIVALS[i][0].toLowerCase()}.`) },
    { id: 'sable', title: 'Premier sable', names: SANDS.map((s) => s.name), at: chosen.sand, set: say('sand', (i) => `Sable ${SANDS[i].name}.`) },
  ];
  ctx.zones.unshift((p) => (!p.guest.riding && Math.hypot(p.walk.pos.x - cx, p.walk.pos.z - cz) < 5.5 ? { place: { id: 'concours', name: 'Le concours de châteaux', settings: settings(), defis: [defi] } } : null));
  spot(ctx, cx, cz - 2.3, 'Participer au concours', 'Jouer', (guest) => ctx.playPlace?.(guest), 1.5);
}
