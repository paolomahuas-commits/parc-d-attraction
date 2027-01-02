// La course de traîneau à chiens : on compose son attelage (nombre, race, formation, harnais), on
// choisit son parcours et sa longueur, puis l'on mène ses chiens à travers une vallée entière.
// Les chiens de tête vont où va le stick ; le reste de l'attelage, puis le traîneau, suivent leur trace.
import { THREE, applyStyle, rng } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, glow, box, cyl, cone, ball, put, group, board, bake } from '../park/kit.js';
import { RACES, dog, gallop, penguin, deer } from './betes.js';
import { SLED } from './circuit.js';
import { makePiste, apercu } from './piste.js';
import { O, clamp, chrono, COLOURS, activity, cue, mount } from './commun.js';

const HALF = 4.2, EDGE = HALF - 0.9, SPEED = 11.5; // la demi-largeur de la piste ; l'allure d'un bon attelage
// Morceau : [longueur, cap, pente, ce qu'on y trouve (t : grotte, p : pont)].
const PARCOURS = [
  ['La taïga', { parts: [[40, 24, 0.045], [46, -26, 0.05], [30, 0, 0.03], [44, 38, 0.05], [36, -20, 0.04]], trees: 1.7 }],
  ['Le village du Nord', { parts: [[44, 16, 0.035], [40, -22, 0.04], [30, 0, 0.045], [38, 28, 0.035]], trees: 0.5, houses: true }],
  ['Le canyon bleu', { parts: [[34, -44, 0.055], [28, 20, 0.05], [38, 46, 0.05], [26, -10, 0.06]], trees: 0.15, walls: 15, tint: '#a9d4f2' }],
  ['Les ponts de la rivière', { parts: [[34, 12, 0.045], [46, 14, 0.035, 'p'], [30, -28, 0.05], [42, -24, 0.035, 'p']], trees: 0.9 }],
  ['Les grottes de cristal', { parts: [[30, 0, 0.045], [56, 28, 0.045, 't'], [28, -14, 0.05], [50, -34, 0.045, 't']], trees: 0.5, tint: '#d6ecff' }],
  ['L’allée des lanternes', { parts: [[40, -26, 0.045], [40, 26, 0.045], [26, 0, 0.05]], trees: 0.7, arches: true, tint: '#e6dcfa' }],
  ['La vallée des géants', { parts: [[40, 34, 0.045], [34, -10, 0.045], [40, -38, 0.045]], trees: 0.35, giants: true }],
  ['Les mille lacets', { parts: [[30, 62, 0.05], [30, -62, 0.05]], trees: 1 }],
  ['Le grand voyage', { parts: [[40, 20, 0.05], [48, -30, 0.045, 't'], [36, 40, 0.05], [44, 0, 0.035, 'p'], [32, -46, 0.05], [40, 10, 0.05]], trees: 0.9, arches: true, houses: true }],
  ['Parcours surprise', { random: true, trees: 0.8, calm: 0.28 }],
];
const LONGUEURS = [['Essai : 30 secondes', 30], ['Courte : 1 minute', 60], ['Moyenne : 2 minutes', 120], ['Longue : 4 minutes', 240], ['Très longue : 6 minutes', 360], ['Expédition : 10 minutes', 600]];
const ATTELAGES = [['2 chiens', 2], ['3 chiens', 3], ['4 chiens', 4], ['6 chiens', 6], ['8 chiens', 8], ['10 chiens', 10], ['12 chiens', 12]];
const FORMATIONS = [['En double file', 'double'], ['En file indienne', 'file'], ['En éventail', 'eventail'], ['En pointe de flèche', 'fleche'], ['En zigzag', 'zigzag']];
const HARNAIS = [...COLOURS, ['Arc-en-ciel', 'arc'], ['Lumineux', 'feu']];
const TENUES = [['Rien de plus', ''], ['Écharpes', 'echarpe'], ['Bonnets de Noël', 'bonnet'], ['Bois de renne', 'bois'], ['Petites bottes', 'bottes'], ['Nœuds papillon', 'noeud'], ['Un peu de tout', 'tout']];
const TRAINEAUX = [['En bois', 'bois'], ['De course', 'course'], ['Du père Noël', 'noel'], ['Drakkar', 'drakkar'], ['Fusée des glaces', 'fusee'], ['Carrosse de givre', 'givre']];
const CHARGES = [['Rien', ''], ['Des cadeaux', 'cadeaux'], ['Un ours en peluche', 'ours'], ['Un pingouin', 'pingouin'], ['Un ami', 'ami'], ['Du bois', 'buches']];
const RIVAUX = [['Seul dans la neige', 0], ['1 rival', 1], ['2 rivaux', 2], ['3 rivaux', 3], ['5 rivaux', 5]];
const OBSTACLES = [['Piste dégagée', 0], ['Quelques-uns', 1], ['Des rochers et des troncs', 2], ['Beaucoup', 3.2], ['Champ de rochers', 4.6]];
const AIDES = [['Trace dorée et conseils', [1, 1]], ['Trace dorée', [1, 0]], ['Conseils', [0, 1]], ['Trace au début', [0.15, 1]], ['Sans aide', [0, 0]]];
const TETES = ['Flocon', 'Tempête', 'Biscuit', 'Luna', 'Comète', 'Moka', 'Nanouk', 'Caramel'].map((n) => [n, n]);
const DOSSARDS = ['#2fbf6a', '#7c5cd6', '#ffc531', '#12b5a5', '#ff5d97'];

export function traineau(ctx) {
  const wood = paint('#8a5a3b', { rough: 0.8 }), dark = paint('#5a3a26', { rough: 0.9 }), steel = paint('#8a909e', { metal: 0.8, rough: 0.3 }), white = paint('#ffffff'), gold = paint('#ffc531', { rough: 0.3, metal: 0.5 }), rock = paint('#6d7484', { rough: 0.95 }), red = paint('#d93a4e');
  const piste = makePiste(ctx, { x: 3300, z: -2400, half: HALF, ice: false, arch: 8.6 });
  const set = {};
  let built = '', live = 0, seed = 1;
  // Pendant les réglages, seul le début du parcours est construit ; il l'est en entier au départ.
  const ready = (whole = false, fresh = false) => {
    if (live) return;
    const track = set.opt('parcours');
    if (fresh && track.random) seed++;
    const key = [set.chosen.parcours, set.chosen.longueur, track.random ? seed : '', whole || set.opt('longueur') <= 60].join();
    if (key === built || (!whole && built === key.replace(/false$/, 'true'))) return;
    built = key;
    piste.build(track, { seconds: set.opt('longueur'), speed: SPEED / 0.78, seed, extra: { b: 0, x: 0 }, most: whole ? 9000 : 700 });
  };
  piste.leave = () => (piste.root.visible = live > 0);
  ctx.deck(piste.floor);

  // ---------- Le traîneau ----------
  const sledge = (kind, color) => {
    const g = new THREE.Group(), c = paint(color, { rough: 0.35 });
    const runners = (pair, w = 0.38, long = 2.2) => {
      for (const s of [-1, 1]) {
        put(g, box(0.07, 0.08, long, 0.02), pair, [s * w, 0.05, 0.05]);
        put(g, new THREE.TorusGeometry(0.2, 0.036, 7, 14, Math.PI * 0.6), pair, [s * w, 0.25, long / 2 + 0.05], [0, Math.PI / 2, 0]);
        for (const z of [-0.5, 0.2, 0.8]) put(g, box(0.05, 0.24, 0.05, 0.01), pair, [s * w, 0.18, z]);
      }
    };
    const handle = (pair, h = 1.05) => {
      for (const s of [-1, 1]) put(g, cyl(0.03, 0.035, 0.95, 8), pair, [s * 0.34, h - 0.45, -0.5], [-0.14, 0, 0]);
      put(g, cyl(0.032, 0.032, 0.76, 8), pair, [0, h, -0.57], [0, 0, Math.PI / 2]);
    };
    if (kind === 'noel') {
      runners(gold, 0.46, 2.4);
      put(g, box(1, 0.46, 1.5, 0.16), c, [0, 0.52, 0.35]);
      put(g, box(1, 0.5, 0.2, 0.1), c, [0, 0.86, -0.38]);
      put(g, box(1, 0.42, 0.18, 0.09), c, [0, 0.72, 1.1], [0.35, 0, 0]);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(g, ball(0.05, 8, 6), gold, [s * 0.52, 0.6, -0.15 + i * 0.35]);
      handle(gold, 1.12);
    } else if (kind === 'drakkar') {
      runners(wood, 0.36, 2.3);
      for (let i = 0; i < 9; i++) { const u = i / 8, w = Math.sin(0.35 + u * 2.3) * 0.5, z = -0.5 + u * 1.9; put(g, box(w * 2 + 0.1, 0.4, 0.26, 0.05), i % 2 ? wood : dark, [0, 0.46 + Math.abs(u - 0.45) * 0.24, z]); }
      for (let i = 0; i < 9; i++) { const a = i * 0.28; put(g, ball(0.13 - i * 0.004, 10, 8), wood, [0, 0.72 + Math.sin(a) * 0.72, 1.45 + Math.sin(a * 1.6) * 0.16]); }
      put(g, ball(0.17, 12, 9).scale(0.85, 0.8, 1.5), c, [0, 1.5, 1.62]);
      for (const s of [-1, 1]) { put(g, cone(0.045, 0.2, 7), gold, [s * 0.09, 1.66, 1.5], [-0.6, 0, 0]); put(g, ball(0.03, 8, 6), glow('#ffd23f', 1, 3), [s * 0.11, 1.54, 1.72]); for (let i = 0; i < 3; i++) put(g, cyl(0.17, 0.17, 0.04, 16), i % 2 ? c : gold, [s * 0.52, 0.62, -0.05 + i * 0.42], [0, 0, Math.PI / 2]); }
      handle(wood, 1.1);
    } else if (kind === 'fusee') {
      runners(steel, 0.38, 2.1);
      put(g, cyl(0.38, 0.38, 1.3, 20).rotateX(Math.PI / 2), c, [0, 0.52, 0.3]);
      put(g, cone(0.38, 0.75, 20).rotateX(Math.PI / 2), white, [0, 0.52, 1.32]);
      for (const a of [0.6, 2.54]) put(g, box(0.5, 0.05, 0.5, 0.02), white, [Math.cos(a) * 0.48, 0.52 + Math.sin(a) * 0.4, -0.2], [0, 0, a]);
      put(g, new THREE.TorusGeometry(0.385, 0.035, 8, 24), gold, [0, 0.52, 0.72]);
      for (const s of [-1, 1]) put(g, cyl(0.11, 0.11, 0.03, 14).rotateZ(Math.PI / 2), paint('#bfe3ff', { rough: 0.05, metal: 0.3 }), [s * 0.37, 0.62, 0.35]);
      handle(steel);
    } else if (kind === 'givre') {
      const ice = paint('#a9ddff', { rough: 0.08, metal: 0.3 });
      runners(ice, 0.42, 2.3);
      put(g, ball(0.62, 22, 14).scale(0.9, 0.55, 1.35), ice, [0, 0.56, 0.35]);
      put(g, ball(0.5, 20, 12).scale(0.9, 0.5, 1.3), c, [0, 0.7, 0.35]);
      for (let i = 0; i < 7; i++) put(g, cone(0.05, 0.34 + (i % 2) * 0.16, 5), ice, [Math.cos(0.3 + i * 0.42) * 0.55, 0.85, -0.32 + Math.abs(i - 3) * 0.06], [-0.3, 0, (3 - i) * -0.1]);
      for (const s of [-1, 1]) put(g, ball(0.07), glow('#8fe0ff', 1, 3), [s * 0.5, 0.85, 1]);
      handle(ice);
    } else if (kind === 'course') {
      runners(steel, 0.36, 2.5);
      put(g, box(0.62, 0.1, 1.5, 0.05), c, [0, 0.33, 0.35]);
      put(g, cone(0.33, 0.6, 4).rotateX(Math.PI / 2).scale(1, 0.34, 1), c, [0, 0.35, 1.32]);
      put(g, box(0.5, 0.26, 0.9, 0.1), paint('#23304e'), [0, 0.5, 0.15]);
      for (const s of [-1, 1]) put(g, box(0.03, 0.22, 1.4, 0.01), c, [s * 0.34, 0.45, 0.3], [0, 0, s * -0.25]);
      handle(steel);
    } else {
      runners(wood);
      for (let i = -2; i <= 2; i++) put(g, box(0.13, 0.05, 1.6, 0.02), i % 2 ? dark : wood, [i * 0.15, 0.31, 0.3]);
      for (const s of [-1, 1]) for (const y of [0.45, 0.6]) put(g, box(0.04, 0.05, 1.5, 0.015), c, [s * 0.39, y, 0.3], [0.08, 0, 0]);
      put(g, box(0.8, 0.3, 0.05, 0.02), c, [0, 0.5, 1.08]);
      handle(wood);
    }
    return bake(g);
  };
  const charge = (g, kind, i = 0) => {
    const b = group(g, 0, 0.44, 0.35);
    if (kind === 'cadeaux') [['#3f7fd8', -0.18, 0, 0.4, 0], ['#2fbf6a', 0.2, 0.12, 0.36, 0], ['#ffc531', 0, 0.42, 0.36, 0], ['#ff5d97', -0.02, 0.1, 0.3, 0.36]].forEach(([c, x, z, k, y]) => { put(b, box(k, k, k, 0.03), paint(c, { rough: 0.4 }), [x, y + k / 2, z]); put(b, box(k + 0.02, k + 0.02, k * 0.18, 0.01), white, [x, y + k / 2, z]); put(b, ball(k * 0.16, 9, 7), white, [x, y + k * 1.06, z]); });
    if (kind === 'ours') { const f = paint('#b9824a', { rough: 1 }), l = paint('#e9cda0', { rough: 1 }); put(b, ball(0.27, 14, 11).scale(1, 1.1, 0.95), f, [0, 0.25, 0]); put(b, ball(0.2, 14, 11), f, [0, 0.62, 0.03]); put(b, ball(0.09, 10, 8), l, [0, 0.58, 0.2]); put(b, ball(0.03), dark, [0, 0.61, 0.28]); for (const s of [-1, 1]) { put(b, ball(0.075, 10, 8), f, [s * 0.15, 0.78, 0]); put(b, ball(0.022), dark, [s * 0.075, 0.66, 0.2]); put(b, ball(0.1, 10, 8).scale(0.8, 1.5, 0.8), f, [s * 0.26, 0.32, 0.08], [0.5, 0, s * 0.5]); put(b, ball(0.11, 10, 8).scale(1, 0.9, 1.5), f, [s * 0.15, 0.08, 0.24]); } put(b, new THREE.TorusGeometry(0.16, 0.045, 7, 16).rotateX(Math.PI / 2), red, [0, 0.47, 0.02]); }
    if (kind === 'pingouin') { const q = penguin('#ffc531', '#3f7fd8'); q.scale.setScalar(0.85); b.add(q); }
    if (kind === 'buches') for (let k = 0; k < 6; k++) put(b, cyl(0.11, 0.11, 1, 11).rotateX(Math.PI / 2), k % 2 ? wood : dark, [(k < 3 ? (k - 1) * 0.23 : k < 5 ? (k - 3.5) * 0.23 : 0), 0.1 + (k < 3 ? 0 : k < 5 ? 0.19 : 0.38), 0]);
    bake(b);
    if (kind === 'ami') {
      const mate = new Passenger();
      mate.sitOn(g, { shirt: '#2fbf6a', pants: '#23304e', cap: true, capColor: '#ffc531' }, 'car');
      mate.group.position.set(0, 0.4, 0.2);
      mate.update(i);
      return mate;
    }
    return null;
  };

  // ---------- L'attelage ----------
  // La place de chaque chien : [à droite, devant]. Les chiens de tête ferment la liste.
  const places = (n, form) => {
    if (form === 'file') return Array.from({ length: n }, (_, i) => [0, 1.95 + i * 1.12]);
    if (form === 'eventail') return Array.from({ length: n }, (_, i) => { const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, far = n > 7 && i % 2 ? 1.25 : 0; return [u * Math.min(2, 0.42 * (n - 1) * (n > 7 ? 0.5 : 0.9)), 3.5 - Math.abs(u) * 1.1 + far]; });
    if (form === 'zigzag') return Array.from({ length: n }, (_, i) => [i % 2 ? 0.42 : -0.42, 1.95 + i * 0.68]);
    if (form === 'fleche') { const rows = Math.ceil((n - 1) / 2); return Array.from({ length: n }, (_, i) => { if (i === n - 1) return [0, 2 + rows * 1.1]; const row = Math.floor(i / 2), side = i % 2 ? 1 : -1; return [side * (0.42 + (rows - 1 - row) * 0.24), 2 + row * 1.1]; }); }
    return Array.from({ length: n }, (_, i) => [n % 2 && i === n - 1 ? 0 : i % 2 ? 0.44 : -0.44, 1.95 + Math.floor(i / 2) * 1.16]);
  };
  const dressed = (d, i, harness, extra) => {
    const { belt, legs } = d.userData, color = harness === 'arc' ? COLOURS[i % COLOURS.length][1] : harness === 'feu' ? '#7df9ff' : harness, c = harness === 'feu' ? glow(color, 1.1, 3.4) : paint(color, { rough: 0.55 }), f = d.userData.race.fluff ?? 1;
    put(belt, new THREE.TorusGeometry(0.2 * f, 0.021, 7, 22), c, [0, 0.03, 0.14]);
    put(belt, new THREE.TorusGeometry(0.19 * f, 0.021, 7, 22), c, [0, 0.12, 0.34], [0.75, 0, 0]);
    for (const s of [-1, 1]) put(belt, box(0.022, 0.035, 0.52, 0.006), c, [s * 0.17 * f, 0.09, -0.12], [0, s * 0.18, 0]);
    put(belt, box(0.05, 0.03, 0.2, 0.01), c, [0, 0.23 * f, 0.18]);
    const kind = extra === 'tout' ? ['echarpe', 'bonnet', 'bois', 'bottes', 'noeud'][i % 5] : extra, t = paint(COLOURS[(i * 2 + 1) % COLOURS.length][1], { rough: 0.8 });
    if (kind === 'echarpe') { put(belt, new THREE.TorusGeometry(0.145 * f, 0.045, 8, 18), t, [0, 0.235, 0.385], [Math.PI / 2 + 0.6, 0, 0]); put(belt, box(0.08, 0.26, 0.03, 0.01), t, [0.1, 0.08, 0.5 * f], [0.2, 0, 0.15]); }
    if (kind === 'bonnet') { put(belt, new THREE.TorusGeometry(0.105, 0.035, 7, 16).rotateX(Math.PI / 2), white, [0, 0.5, 0.45]); put(belt, cone(0.1, 0.22, 12), red, [0, 0.6, 0.43], [-0.25, 0, 0]); put(belt, ball(0.04, 8, 6), white, [0, 0.71, 0.4]); }
    if (kind === 'bois') for (const s of [-1, 1]) { put(belt, cyl(0.014, 0.02, 0.26, 6), paint('#a9793f'), [s * 0.1, 0.6, 0.44], [0, 0, -s * 0.35]); put(belt, cyl(0.011, 0.014, 0.13, 6), paint('#a9793f'), [s * 0.17, 0.66, 0.46], [0.3, 0, -s * 1.1]); }
    if (kind === 'noeud') { for (const s of [-1, 1]) put(belt, cone(0.055, 0.1, 8), t, [s * 0.055, 0.17, 0.52 * f], [0, 0, s * Math.PI / 2]); put(belt, ball(0.03, 8, 6), t, [0, 0.17, 0.53 * f]); }
    bake(belt);
    if (kind === 'bottes') legs.forEach((leg) => put(leg, box(0.1, 0.13, 0.13, 0.03), t, [0, -d.userData.tall - 0.015, 0.012]));
    return d;
  };
  // Tout l'attelage, posé dans le monde : chaque rang suit la trace de celui de devant.
  const team = (parent, { race, n, form, harness, extra, color }) => {
    const root = group(parent), spots = places(n, form), cord = paint(harness === 'arc' || harness === 'feu' ? '#ffffff' : harness, { rough: 0.7 });
    const dogs = spots.map(([x, z], i) => { const d = dressed(dog(race, i), i, harness, extra); d.userData.x = x; d.userData.z = z; root.add(d); return d; });
    const rows = [...new Set(spots.map((q) => q[1]))].sort((a, b) => a - b), rowOf = new Map(rows.map((z, i) => [z, i]));
    const fan = form === 'eventail', rope = () => put(root, new THREE.BoxGeometry(0.026, 0.026, 1), cord);
    const main = fan ? [] : rows.map(rope), tugs = dogs.map(rope);
    const long = Math.max(...rows) + 0.7, lat = [0, ...rows.map(() => 0)], trail = [], from = new THREE.Vector3(), to = new THREE.Vector3();
    const stretch = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); m.scale.z = a.distanceTo(b); };
    return {
      root, dogs, long, lat, air: 0,
      start(side) { lat.fill(side); trail.length = 0; },
      // « m » : où est le traîneau ; « lead » : l'écart voulu des chiens de tête.
      lay(m, lead, v, dt, time, hurdles = []) {
        lat[lat.length - 1] = lead;
        const was = [...lat];
        // Le chemin des chiens de tête, mètre après mètre : chaque rang, puis le traîneau, y passe à son tour.
        const head = m + rows.at(-1);
        if (!trail.length || head > trail.at(-1)[0] + 0.05) trail.push([head, lead]); else trail.at(-1)[1] = lead;
        while (trail.length > 2 && trail[1][0] < m - 1) trail.shift();
        for (let i = lat.length - 2; i >= 0; i--) {
          const at = m + (i ? rows[i - 1] : 0);
          let k = trail.length - 1;
          while (k > 0 && trail[k - 1][0] >= at) k--;
          if (!k) { if (trail[0][0] <= at) lat[i] = trail[0][1]; continue; }
          const a = trail[k - 1], b = trail[k];
          lat[i] = a[1] + (b[1] - a[1]) * clamp((at - a[0]) / (b[0] - a[0]), 0, 1);
        }
        let px = from;
        const nose = piste.at(m + 1.25, lat[0]);
        px = from.set(nose.x, nose.y + 0.3, nose.z);
        const nodes = rows.map((z, i) => { const q = piste.at(m + z - 0.45, lat[i + 1]); return new THREE.Vector3(q.x, q.y + 0.42, q.z); });
        main.forEach((r, i) => stretch(r, i ? nodes[i - 1] : px, nodes[i]));
        for (const [i, d] of dogs.entries()) {
          const u = d.userData, k = rowOf.get(u.z) + 1, q = piste.at(m + u.z, lat[k] + u.x), drift = dt > 0 ? (lat[k] - was[k]) / dt : 0;
          // Devant un rocher ou un tronc, chacun saute à son tour.
          let up = 0;
          for (const h of hurdles) { const gap = h.u - (m + u.z); if (Math.abs(gap) < 1.5 && Math.abs(lat[k] + u.x - h.lat) < h.wide + 0.25) up = Math.max(up, Math.cos((gap / 1.5) * (Math.PI / 2)) * 1.05); }
          d.position.set(q.x, q.y + up + 0.03, q.z);
          d.rotation.set(q.slope, q.heading - Math.atan2(drift, Math.max(v, 3)) * 0.8, 0, 'YXZ');
          gallop(d, v, time, up);
          to.set(0, u.tall * 0.9 + 0.1, -0.34).applyEuler(d.rotation).multiplyScalar(u.base).add(d.position);
          const ahead = fan ? px : nodes[k - 1];
          stretch(tugs[i], ahead, to);
        }
        return lat[0];
      },
    };
  };
  const mine = (parent) => team(parent, { race: set.opt('race'), n: set.opt('chiens'), form: set.opt('formation'), harness: set.opt('harnais'), extra: set.opt('tenue') });
  const top = () => { const r = set.opt('race'), n = set.opt('chiens'); return (8.2 + Math.sqrt(n) * 1.35) * r.vite; };

  // ---------- Ce qu'on trouve en chemin ----------
  const scatter = (root, rand, mail) => {
    const L = piste.length, items = [], hard = set.opt('obstacles'), add = (kind, u, lat, more = {}) => items.push({ kind, u, lat, wide: 0.9, ...more });
    const step = mail ? 30 : 24;
    for (let u = 22, i = 0; u < L - 12; u += step, i++) {
      if (mail) add('boite', u, (i % 2 ? 1 : -1) * (EDGE - 0.1));
      else add(i % 4 === 3 ? 'os' : 'fanion', u + rand() * 5, (rand() - 0.5) * 2 * (EDGE - 0.6));
    }
    for (let u = 40; u < L - 20 && hard; u += 27 / hard) {
      const at = u + rand() * 9, log = rand() < 0.34;
      if (items.some((o) => Math.abs(o.u - at) < (log ? 6 : 4))) continue;
      if (log) add('tronc', at, (rand() < 0.5 ? -1 : 1) * 1.7, { wide: 1.95 });
      else add('rocher', at, (rand() - 0.5) * 2 * (EDGE - 0.4));
    }
    // Les étapes : une arche, un feu de joie et des chiens reposés.
    for (let k = 1, n = Math.floor(L / 420); k <= n; k++) add('etape', (k * L) / (n + 1), 0, { k, n });
    items.sort((a, b) => a.u - b.u);
    for (const o of items) {
      const p = piste.at(o.u, o.lat), g = group(root, p.x, p.y, p.z, p.heading);
      if (o.kind === 'fanion') { put(g, cyl(0.045, 0.045, 1.5, 7), wood, [0, 0.75, 0]); put(g, box(0.7, 0.44, 0.04, 0.01), glow('#ffd23f', 0.7, 2), [0.36, 1.25, 0]); }
      if (o.kind === 'os') { const b = group(g, 0, 0.75, 0, 0.5); b.rotation.z = 0.6; const c = paint('#fff3dc', { glow: [0.25, 0.9] }); put(b, cyl(0.085, 0.085, 0.6, 10), c, [0, 0, 0], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) for (const q of [-1, 1]) put(b, ball(0.13, 11, 9), c, [s * 0.34, q * 0.1, 0]); o.spin = b; }
      if (o.kind === 'rocher') { put(g, ball(0.62, 9, 7).scale(1.2, 0.8, 1), rock, [0, 0.3, 0]); put(g, ball(0.38, 9, 7).scale(1.25, 0.6, 1.1), white, [0, 0.74, 0]); }
      if (o.kind === 'tronc') { put(g, cyl(0.27, 0.29, o.wide * 2, 14).rotateZ(Math.PI / 2), wood, [0, 0.24, 0]); for (const s of [-1, 1]) put(g, cyl(0.22, 0.22, 0.02, 14).rotateZ(Math.PI / 2), paint('#e2b87e'), [s * (o.wide + 0.005), 0.24, 0]); put(g, ball(0.28, 12, 7).scale(o.wide * 2.6, 0.3, 0.9), white, [0, 0.5, 0]); for (const s of [-1, 1]) put(g, box(0.36, 0.14, 0.02, 0.005), red, [s * 0.5, 0.28, -0.28]); }
      if (o.kind === 'boite') { put(g, cyl(0.06, 0.07, 1.1, 8), wood, [0, 0.55, 0]); put(g, box(0.5, 0.4, 0.62, 0.07), red, [0, 1.25, 0]); put(g, cyl(0.25, 0.25, 0.62, 16).rotateX(Math.PI / 2), red, [0, 1.44, 0]); put(g, ball(0.27, 11, 7).scale(1, 0.35, 1.2), white, [0, 1.68, 0]); put(g, new THREE.TorusGeometry(0.75, 0.06, 7, 26).rotateX(Math.PI / 2), glow('#ffd23f', 1, 2.6), [0, 0.06, 0]); }
      if (o.kind === 'etape') {
        for (const s of [-1, 1]) { put(g, cyl(0.16, 0.2, 5, 10), dark, [s * (HALF + 1), 2.5, 0]); put(g, ball(0.34), glow('#ffb52e', 1.2, 3), [s * (HALF + 1), 5.1, 0]); const d = deer(s > 0, o.k); d.position.set(s * (HALF + 3.1), 0.3, 1.5); d.rotation.y = -s * 1.3; g.add(d); put(g, cone(0.35, 1, 9), glow('#ff8a2e', 1.5, 3.2), [s * (HALF + 2), 0.7, -1]); for (let i = 0; i < 4; i++) put(g, cyl(0.07, 0.07, 0.9, 6), dark, [s * (HALF + 2), 0.25, -1], [Math.PI / 2.4, i * 0.8, 0]); }
        const sign = board(`Étape ${o.k} sur ${o.n}`, '#c0405a', 5.4, 1);
        sign.position.set(0, 4.8, 0);
        sign.rotation.y = Math.PI;
        g.add(sign);
      }
      o.g = g;
    }
    return items;
  };
  // La meilleure trace : d'un fanion à l'autre, en contournant ce qui barre le chemin.
  const ideal = (items) => {
    const way = [{ u: 0, lat: 0 }, ...items.filter((o) => ['fanion', 'os', 'boite'].includes(o.kind)).map((o) => ({ u: o.u, lat: o.kind === 'boite' ? o.lat - Math.sign(o.lat) * 0.9 : o.lat })), { u: piste.length + 40, lat: 0 }];
    const at = (u) => { let i = 1; while (i < way.length - 1 && way[i].u < u) i++; const a = way[i - 1], b = way[i], k = clamp((u - a.u) / Math.max(1, b.u - a.u), 0, 1); return a.lat + (b.lat - a.lat) * k * k * (3 - 2 * k); };
    for (const o of items) {
      if (!['rocher', 'tronc'].includes(o.kind)) continue;
      const lat = at(o.u), off = lat - o.lat, need = o.wide + 1.05;
      if (Math.abs(off) >= need) continue;
      let side = Math.sign(off) || (o.lat > 0 ? -1 : 1);
      if (Math.abs(o.lat + side * need) > EDGE + 0.3) side = -side;
      // On s'écarte avant, et l'on reste écarté le temps de passer.
      for (const d of [-2.6, 2.6]) way.push({ u: o.u + d, lat: clamp(o.lat + side * need, -EDGE, EDGE) });
      way.sort((a, b) => a.u - b.u);
    }
    return at;
  };

  const race = (mail) => ({
    id: mail ? 'courrier' : 'traineau', name: mail ? 'Le courrier du Grand Nord' : 'La course de traîneau', kind: 'monde', verb: 'Allez !', low: !mail, freeze: true,
    buttons: [{ key: 'a', label: 'Allez !' }, { key: 'x', label: 'Tout doux' }, { key: 'y', label: 'Sauter' }],
    rule: mail ? 'Stick à gauche ou à droite : frôlez chaque boîte aux lettres.' : 'Stick à gauche ou à droite : vos chiens y vont. Suivez la trace dorée !',
    result: (run) => (mail ? `Colis livrés : ${run.s?.flags ?? 0} sur ${run.s?.total ?? 0}` : `Temps : ${chrono(run.score)} · Fanions : ${run.s?.flags ?? 0}`),
    start(run) {
      const lead = !run.match || run.p.n === run.match.players[0].n;
      if (lead) ready(true, true);
      live++;
      piste.root.visible = true;
      run.p.guest.cut = true;
      ctx.park.rideau?.();
      const root = new THREE.Group();
      ctx.moving.add(root);
      const thing = new THREE.Group();
      thing.rotation.order = 'YXZ';
      thing.add(sledge(set.opt('traineau'), set.opt('couleur')));
      const mate = charge(thing, set.opt('charge')), pack = mine(root);
      const ride = mount(ctx, run, thing, { pose: 'ski', seat: [0, 0.12, -0.85], cam: [8.5 + pack.long * 0.42, 0.44] });
      const items = scatter(root, run.random, mail), side = run.match ? (run.p.n === 1 ? -1.5 : 1.5) : 0;
      pack.start(side);
      const arrows = Array.from({ length: 16 }, () => { const g = group(root); for (const s of [-1, 1]) put(g, box(0.95, 0.06, 0.3, 0.03), glow('#ffc21f', 1, 2.6), [s * 0.32, 0.08, 0], [0, s * 0.72, 0]); return g; });
      run.s = { ride, root, pack, mate, items, arrows, path: ideal(items), m: 0, lead: side, vs: 0, v: 0, wait: 3, t: 0, boost: 0, slow: 0, energy: 1, air: 0, vy: 0, flags: 0, next: 0, total: items.filter((o) => o.kind === 'boite').length, top: top(), moved: 0, learnt: {}, said: null };
      // Les rivaux mènent des attelages plus courts, chacun sa race et sa couleur.
      const field = run.shared.rivals ? null : group(ctx.moving);
      run.shared.rivals ??= { root: field, list: mail ? [] : Array.from({ length: set.opt('rivaux') }, (_, i) => {
        const g = group(field), color = DOSSARDS[i];
        g.rotation.order = 'YXZ';
        g.add(sledge(TRAINEAUX[i % TRAINEAUX.length][1], color));
        const rider = new Passenger();
        rider.sitOn(g, { shirt: color, pants: '#23304e', cap: true, capColor: color }, 'ski');
        rider.group.position.set(0, 0.12, -0.85);
        const crew = team(field, { race: RACES[(set.chosen.race + i * 2 + 1) % (RACES.length - 1)][1], n: set.opt('rivaux') > 3 ? 2 : Math.min(4, set.opt('chiens')), form: 'double', harness: color, extra: '' }), side = [-2.9, 2.9, -2.9, 2.9, 0][i];
        crew.start(side);
        return { g, rider, crew, lead: side, lane: side * 0.5, m: i < 2 ? 0 : -9 - (i > 3 ? 8 : 0), v: 0, pace: 0.95 + run.random() * 0.11, done: null, air: 0 };
      }) };
      applyStyle(root);
      applyStyle(run.shared.rivals.root);
      const p = piste.at(0, side);
      ride.place(p.x, p.y, p.z, p.heading, 0);
      pack.lay(0, side, 0, 0.02, 0);
    },
    action(run) {
      const s = run.s;
      if (s.wait > 0) return;
      if (s.energy < 0.22) return void (s.said = ['Vos chiens reprennent leur souffle', 1.1]);
      s.energy -= 0.22;
      s.boost = 1.6;
      s.learnt.a = true;
      s.said = [`Allez ${set.opt('tete')} !`, 0.9];
      sound.voice?.('hop');
      sound.hiss?.(0.6, { freq: 700, gain: 0.14 });
    },
    button(run, key) {
      const s = run.s;
      if (key === 'x') (s.slow = 0.9), (s.learnt.x = true);
      if (key === 'y' && !s.air && s.wait <= 0) (s.vy = 4.6), (s.air = 0.01), (s.learnt.y = true), sound.tone(420, 0.14, { type: 'sine', gain: 0.07, to: 760 });
    },
    update(run, dt) {
      const s = run.s, L = piste.length, steer = s.ride.steer(), breed = set.opt('race'), [trace, tips] = set.opt('aide');
      const rivals = run.shared.rivals.list, rank = () => 1 + rivals.filter((r) => (r.done !== null ? r.done < s.t : r.m > s.m)).length;
      s.boost -= dt;
      s.slow -= dt;
      const near = s.items.filter((o) => Math.abs(o.u - s.m) < 30), hurdles = near.filter((o) => o.kind === 'rocher' || o.kind === 'tronc');
      if (s.wait > 0) {
        s.wait -= dt;
        if (s.wait <= 0) sound.voice?.('hop');
      } else {
        s.t += dt;
        s.energy = Math.min(1, s.energy + dt * 0.05 * breed.souffle);
        const fall = piste.at(s.m).fall, want = s.top * (s.boost > 0 ? 1.42 : 1) * (s.slow > 0 ? 0.45 : 1) * (1 + steer.y * 0.16) * (0.9 + fall * 2);
        s.v += (want - s.v) * Math.min(1, (s.boost > 0 ? 1.6 : 0.9) * dt);
        // Le stick à droite mène les chiens de tête à droite.
        s.vs += (steer.x * 6.4 * breed.agile - s.vs) * Math.min(1, 7 * dt);
        s.lead = clamp(s.lead + s.vs * dt, -EDGE, EDGE);
        s.moved += Math.abs(steer.x) * dt;
        const before = s.m;
        s.m += s.v * dt;
        if (s.air || s.vy > 0) { s.vy -= 11 * dt; s.air = Math.max(0, s.air + s.vy * dt); if (!s.air) (s.vy = 0), ctx.confetti.burst(s.ride.thing.position.clone(), 14, 2, 0.3, '#ffffff'); }
        const here = s.pack.lat[0];
        for (const o of near) {
          if (o.gone) continue;
          const d = o.u - s.m;
          if (o.kind === 'rocher' || o.kind === 'tronc') {
            if (d > 1.5 || d < -0.8 || Math.abs(here - o.lat) > o.wide + 0.35) continue;
            if (o.kind === 'tronc' ? s.air > 0.3 : s.air > 0.75) { if (!o.over) (o.over = true), (s.said = ['Beau saut !', 0.9]), sound.note(14, 0.12); continue; }
            // Un choc : on cale, puis on repart en glissant du côté le plus proche.
            o.gone = true;
            s.v *= 0.25;
            s.boost = 0;
            s.air = Math.max(s.air, 0.01);
            s.vy = 3.4;
            run.flash();
            sound.boing();
            ctx.confetti.burst(o.g.position.clone().setY(o.g.position.y + 0.9), 24, 3, 0.4, '#ffffff');
            s.said = [o.kind === 'tronc' ? 'Un tronc ! Y pour sauter' : 'Boum ! Un rocher', 1.2];
            continue;
          }
          if (o.kind === 'etape') { if (before < o.u && s.m >= o.u) { s.energy = 1; s.said = [`Étape ${o.k} sur ${o.n} : vos chiens sont reposés`, 2]; ctx.confetti.burst(s.ride.thing.position.clone().setY(s.ride.thing.position.y + 3), 50, 5, 0.5); sound.star?.(); } continue; }
          // Les chiens de tête ramassent, le traîneau aussi.
          const nose = s.pack.long, hit = (Math.abs(d) < 1.2 && Math.abs(here - o.lat) < 1.35) || (Math.abs(d - nose) < 1.1 && Math.abs(s.lead - o.lat) < 1.2);
          if (!hit) continue;
          o.gone = true;
          if (o.kind === 'os') { s.energy = Math.min(1, s.energy + 0.45); s.said = ['Un os ! Toute l’équipe retrouve ses forces', 1]; sound.note(16, 0.14); o.g.visible = false; }
          else { s.flags++; sound.note(9 + (s.flags % 8), 0.1); if (o.kind === 'boite') { s.said = ['Colis livré !', 0.8]; ctx.confetti.burst(o.g.position.clone().setY(o.g.position.y + 1.6), 26, 3, 0.4); } else { s.energy = Math.min(1, s.energy + 0.06); o.g.visible = false; } }
        }
      }
      // Les rivaux : ils suivent la bonne trace, sautent les troncs et s'écartent.
      if (run.drives) for (const r of rivals) {
        if (s.wait <= 0 && r.done === null) {
          const gap = clamp((s.m - r.m) / 70, -1, 1);
          r.v += (s.top * r.pace * (1 + gap * 0.13) * (0.9 + piste.at(r.m).fall * 2) - r.v) * Math.min(1, 0.8 * dt);
          r.m += r.v * dt;
          let aim = clamp(s.path(r.m + r.crew.long + 3) * 0.55 + r.lane, -EDGE, EDGE);
          for (const o of hurdles) { const d = o.u - r.m; if (o.kind === 'rocher' && d > -1 && d < 16 && Math.abs(aim - o.lat) < 2) aim = o.lat + (o.lat > 0 ? -2.1 : 2.1); }
          // Deux attelages ne se traversent pas : chacun se décale.
          for (const q of [{ m: s.m, v: s.v, lat: s.pack.lat[0], long: s.pack.long, me: true }, ...rivals.filter((o) => o !== r).map((o) => ({ m: o.m, v: o.v, lat: o.crew.lat[0], long: o.crew.long }))]) {
            const front = q.m + q.long + 1.2, mine = r.m + r.crew.long + 5;
            if (r.m - 1.6 > front || q.m - 1.6 > mine) continue;
            const off = r.crew.lat[0] - q.lat, way = Math.sign(off) || (r.lane < 0 ? -1 : 1);
            if (Math.abs(off) < 2.1) { aim = clamp(q.lat + way * 2.3, -EDGE, EDGE); if (Math.abs(aim - q.lat) < 1.9) { aim = q.lat - way * 2.3; } if (Math.abs(off) < 1.75) { if (r.m < q.m) r.v = Math.min(r.v, q.v * 0.82); else if (q.me) s.v = Math.min(s.v, Math.max(3, r.v * 0.9)); } if (q.me && Math.abs(off) < 1.7) s.lead = clamp(s.lead - way * 2.6 * dt, -EDGE, EDGE); }
          }
          r.lead += clamp(aim - r.lead, -4.6 * dt, 4.6 * dt);
          if (r.m >= L) r.done = s.t;
        }
        const log = hurdles.find((o) => Math.abs(o.u - r.m) < 1.8 && Math.abs(o.lat - r.crew.lat[0]) < o.wide + 0.4), side = r.crew.lay(r.m, r.lead, r.v, dt, run.time + r.pace * 9, hurdles), q = piste.at(r.m, side);
        r.air += ((log ? 0.75 : 0) - r.air) * Math.min(1, 9 * dt);
        r.g.position.set(q.x, q.y + r.air, q.z);
        r.g.rotation.set(q.slope, q.heading, 0);
        r.g.visible = r.crew.root.visible = Math.abs(r.m - s.m) < 130;
        r.rider.update(run.time);
      }
      const was = s.pack.lat[0], side = s.pack.lay(s.m, s.lead, s.v, dt, run.time, hurdles), p = piste.at(s.m, side), drift = dt > 0 ? (side - was) / dt : 0;
      s.ride.place(p.x, p.y + s.air, p.z, p.heading, run.time);
      s.ride.thing.rotation.set(p.slope - s.vy * 0.035, p.heading - Math.atan2(drift, Math.max(s.v, 4)) * 0.7, clamp(drift * 0.03, -0.14, 0.14));
      s.mate?.update(run.time);
      for (const o of s.items) { o.g.visible = o.u > s.m - 12 && o.u < s.m + 170 && !(o.gone && (o.kind === 'os' || o.kind === 'fanion')); if (o.spin && o.g.visible) o.spin.rotation.y += dt * 2; }
      // La trace dorée coule devant l'attelage.
      const shown = trace && s.m < L * trace;
      s.arrows.forEach((a, i) => {
        const u = (Math.floor(s.m / 2.6) + i) * 2.6 + s.pack.long + 2.5;
        a.visible = Boolean(shown) && u < L;
        if (!a.visible) return;
        const q = piste.at(u, s.path(u)), to = piste.at(u + 1, s.path(u + 1));
        a.position.set(q.x, q.y + 0.07, q.z);
        a.rotation.set(0, Math.atan2(to.x - q.x, to.z - q.z), 0);
      });
      if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
      // Les conseils disparaissent dès que le geste est fait.
      const log = hurdles.find((o) => o.kind === 'tronc' && o.u - s.m > 1.5 && o.u - s.m < 13 && Math.abs(side - o.lat) < o.wide + 0.3);
      const tip = !tips ? '' : s.moved < 0.7 ? '◀  Stick à gauche ou à droite : les chiens de tête y vont  ▶' : log && !s.learnt.y ? 'Un tronc : Y pour sauter !' : !s.learnt.a && s.t > 4 ? 'A : encouragez vos chiens' : '';
      const line = s.wait > 0 ? (s.wait > 1 ? (tips ? '◀  Stick à gauche ou à droite : les chiens de tête y vont  ▶' : 'Prêt ?') : 'Partez !') : s.said?.[0] ?? tip;
      cue(run, line);
      run.stage.querySelector('.consigne').hidden = !line;
      const bar = '▮'.repeat(Math.round(s.energy * 5)) + '▯'.repeat(5 - Math.round(s.energy * 5)), place = rank();
      run.status(mail ? `Colis ${s.flags} / ${s.total}` : `${rivals.length ? `${place}${place === 1 ? 'er' : 'e'} sur ${rivals.length + 1} · ` : ''}Fanions ${s.flags}`, `${bar} ${chrono(s.t)} · ${Math.max(0, Math.round(L - s.m))} m`);
      run.score = mail ? s.flags : Math.round(s.t * 10) / 10;
      if (s.m >= L) {
        ctx.confetti.burst(new THREE.Vector3(p.x, p.y + 3, p.z), 80, 6, 0.6);
        s.ride.rider.cheer?.();
        if (mail) run.end(s.flags >= s.total * 0.7, s.flags >= s.total ? 'Tout le courrier est livré !' : `${s.flags} colis livrés sur ${s.total}`);
        else run.end(place === 1, place === 1 ? (rivals.length ? `${set.opt('tete')} et son équipe gagnent la course !` : 'Arrivée !') : `Arrivée en ${place}e position`);
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      if (run.alone) (run.shared.rivals?.root.removeFromParent(), (run.shared.rivals = null));
      s.root.removeFromParent();
      live = Math.max(0, live - 1);
      piste.leave();
      run.p.guest.cut = true;
      s.ride.release([14, 40]);
    },
  });

  const [sx, sz] = SLED[0];
  let shown = null;
  const vue = apercu(ctx, piste, {
    ready: () => ready(false), first: true,
    front: ['chiens', 'race', 'formation', 'harnais', 'tenue', 'tete', 'traineau', 'couleur', 'charge', 'rivaux', 'aide'],
    dress: (g) => {
      const at = piste.at(1.2), q = group(g, at.x, at.y, at.z);
      q.rotation.set(at.slope, at.heading, 0, 'YXZ');
      q.add(sledge(set.opt('traineau'), set.opt('couleur')));
      const mate = charge(q, set.opt('charge')), pack = mine(g);
      pack.lay(1.2, 0, 0, 0.02, 0);
      for (let i = 0; i < set.opt('rivaux'); i++) {
        const side = (i % 2 ? 1 : -1) * 2.7, m = -6 - (i >> 1) * 8, p = piste.at(m, side), r = group(g, p.x, p.y, p.z, p.heading), crew = team(g, { race: RACES[(set.chosen.race + i * 2 + 1) % (RACES.length - 1)][1], n: 2, form: 'double', harness: DOSSARDS[i], extra: '' });
        r.add(sledge(TRAINEAUX[i % TRAINEAUX.length][1], DOSSARDS[i]));
        crew.start(side);
        crew.lay(m, side, 0, 0.02, 0);
      }
      shown = { pack, mate };
    },
    lay: (g) => scatter(g, rng(seed * 31 + 7), false),
    tick: (dt, time) => { shown?.pack.lay(1.2, 0, 0, dt, time); shown?.mate?.update(time); },
    // De trois quarts devant : on voit tous les chiens, puis le traîneau.
    near: (spin, show) => {
      const long = shown?.pack.long ?? 5, a = 0.95 + Math.sin(spin * 0.45) * 0.42, mid = piste.at(1.2 + long * 0.52), d = 5 + long * 0.8, h = mid.heading + a;
      show.pos.set(mid.x + Math.sin(h) * d, mid.y + 1.5 + long * 0.13, mid.z + Math.cos(h) * d);
      show.target.set(mid.x, mid.y + 0.5, mid.z);
    },
  });
  Object.assign(set, activity(ctx, {
    id: 'traineau', name: 'Le traîneau à chiens', apercu: vue,
    inside: (x, z) => Math.hypot(x - sx, z - sz) < 7,
    spot: [sx + 5.5, sz - 2, 'Mener le traîneau à chiens', 'Partir'],
    onSet: (key, value) => (key === 'race' ? `${RACES[set.chosen.race][0]} : ${value.mot}.` : key === 'tete' ? `${value} prend la tête de l’attelage.` : undefined),
    settings: [
      ['chiens', 'Attelage', ATTELAGES, 3], ['race', 'Race', RACES], ['parcours', 'Parcours', PARCOURS], ['longueur', 'Longueur', LONGUEURS, 1], ['rivaux', 'Rivaux', RIVAUX, 2], ['obstacles', 'Obstacles', OBSTACLES, 1],
      ['formation', 'Formation', FORMATIONS], ['harnais', 'Harnais', HARNAIS], ['tenue', 'Tenue des chiens', TENUES], ['tete', 'Chien de tête', TETES], ['traineau', 'Traîneau', TRAINEAUX], ['couleur', 'Couleur', COLOURS], ['charge', 'À bord', CHARGES], ['aide', 'Aide', AIDES],
    ],
    defis: [race(false), race(true)],
  }));
}
