// Les bonnets, écharpes et gants d'hiver : on les choisit au stand, puis on les garde sur soi partout,
// même pendant les jeux. Chaque joueur a sa tenue, retrouvée à la visite suivante.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group } from '../park/kit.js';
import { deguiser, deguise, COSTUMES, TEINTES, CAPES, OBJETS, MASQUES } from '../deguisements.js';
import { THEMES, MOTIFS, TISSUS, TOQUES, ACCESSOIRES, habiller, coiffe } from '../garderobe.js';

const COLORS = [['Rouge', '#e2475f'], ['Bleu', '#2f6fd0'], ['Jaune', '#ffc531'], ['Rose', '#ff7ab8']];
export const BONNETS = [['Tête nue', null], ['À pompon', 'pompon'], ['Chapka', 'chapka'], ['Ourson', 'ourson']];
const SCARVES = [['Sans écharpe', null], ['Unie', 'unie'], ['Rayée', 'rayee'], ['Très longue', 'longue']];
const GLOVES = [['Mains nues', null], ['Moufles', 'moufles'], ['Gants', 'gants'], ['Gants de ski', 'ski']];
const white = () => paint('#fffaf2', { rough: 1 });
const dome = (r, from = 0, to = Math.PI / 2) => new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, from, to);

// Un bonnet posé sur l'os du cou ; « g » peut aussi être une tête de présentoir.
export function makeBonnet(kind, color, g = new THREE.Group()) {
  const wool = paint(color, { rough: 0.95 }), fur = white(), Y = 0.215;
  const cap = (pair, tall = 1.12) => put(g, dome(0.168), pair, [0, Y, -0.012], [-0.14, 0, 0], [1, tall, 1.04]);
  const hem = (pair, r = 0.03) => put(g, new THREE.TorusGeometry(0.16, r, 9, 30).rotateX(Math.PI / 2), pair, [0, Y + 0.004, -0.012], [-0.14, 0, 0], [1, 1.35, 1.04]);
  if (kind === 'pompon') {
    cap(wool); hem(fur);
    put(g, ball(0.06, 12, 10), fur, [0, Y + 0.225, -0.04]);
  } else if (kind === 'raye') {
    cap(fur);
    for (let i = 0; i < 3; i++) put(g, dome(0.171, 0.35 + i * 0.4, 0.2), wool, [0, Y, -0.012], [-0.14, 0, 0], [1, 1.12, 1.04]);
    hem(wool);
    put(g, ball(0.05, 12, 10), wool, [0, Y + 0.22, -0.04]);
  } else if (kind === 'perou') {
    cap(wool, 1.25);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put(g, cone(0.022, 0.05, 4), i % 2 ? fur : paint('#ffc531', { rough: 0.9 }), [Math.sin(a) * 0.168, Y + 0.055, Math.cos(a) * 0.172 - 0.01]); }
    for (const s of [-1, 1]) {
      put(g, box(0.03, 0.15, 0.13, 0.014), wool, [s * 0.158, Y - 0.06, -0.01]);
      put(g, cyl(0.009, 0.009, 0.16, 6), fur, [s * 0.158, Y - 0.19, 0]);
      put(g, ball(0.024, 8, 6), fur, [s * 0.158, Y - 0.28, 0]);
    }
    put(g, ball(0.036, 10, 8), paint('#ffc531', { rough: 0.9 }), [0, Y + 0.235, -0.04]);
  } else if (kind === 'chapka') {
    cap(wool, 0.95);
    hem(paint('#b08a68', { rough: 1 }), 0.032);
    put(g, box(0.2, 0.085, 0.05, 0.022), paint('#b08a68', { rough: 1 }), [0, Y + 0.09, 0.145], [-0.25, 0, 0]);
    for (const s of [-1, 1]) put(g, box(0.05, 0.19, 0.14, 0.022), paint('#b08a68', { rough: 1 }), [s * 0.163, Y - 0.07, -0.01]);
  } else if (kind === 'oreilles') {
    put(g, new THREE.TorusGeometry(0.172, 0.014, 8, 26, Math.PI), wool, [0, Y - 0.03, -0.01]);
    for (const s of [-1, 1]) put(g, ball(0.066, 14, 10), fur, [s * 0.172, Y - 0.04, -0.01], null, [0.6, 1, 1]);
  } else if (kind === 'lutin') {
    hem(fur, 0.036);
    cap(wool, 1);
    put(g, cone(0.16, 0.26, 20), wool, [0, Y + 0.19, -0.03], [-0.16, 0, 0]);
    put(g, cone(0.07, 0.17, 12), wool, [0.05, Y + 0.31, -0.07], [-0.3, 0, -0.9]);
    put(g, ball(0.034, 10, 8), paint('#ffc531', { rough: 0.3, metal: 0.4 }), [0.13, Y + 0.33, -0.085]);
  } else if (kind === 'renne') {
    cap(wool); hem(fur);
    for (const s of [-1, 1]) {
      const horn = group(g, s * 0.07, Y + 0.15, -0.02, 0);
      horn.rotation.z = -s * 0.4;
      const bark = paint('#8a5a34', { rough: 0.9 });
      put(horn, cyl(0.013, 0.018, 0.2, 7), bark, [0, 0.1, 0]);
      put(horn, cyl(0.01, 0.013, 0.1, 6), bark, [s * 0.04, 0.12, 0], [0, 0, -s * 0.9]);
      put(horn, cyl(0.01, 0.013, 0.09, 6), bark, [-s * 0.03, 0.17, 0], [0, 0, s * 0.8]);
    }
  } else if (kind === 'ourson') {
    cap(wool); hem(wool);
    for (const s of [-1, 1]) {
      put(g, ball(0.055, 12, 10), wool, [s * 0.115, Y + 0.14, -0.02], null, [1, 1, 0.6]);
      put(g, ball(0.032, 10, 8), fur, [s * 0.115, Y + 0.14, 0.008], null, [1, 1, 0.5]);
    }
  } else if (kind === 'casque') {
    put(g, dome(0.18), paint(color, { rough: 0.18, metal: 0.1 }), [0, Y - 0.01, -0.012], [-0.1, 0, 0], [1, 1.05, 1.08]);
    for (const s of [-1, 1]) put(g, box(0.035, 0.13, 0.13, 0.015), paint('#2b2b38', { rough: 0.7 }), [s * 0.165, Y - 0.06, -0.02]);
    put(g, box(0.28, 0.075, 0.05, 0.022), paint('#2b2b38', { rough: 0.5 }), [0, Y + 0.06, 0.155], [-0.25, 0, 0]);
    put(g, box(0.245, 0.05, 0.03, 0.014), glow('#ffb04a', 0.35, 0.9), [0, Y + 0.063, 0.172], [-0.25, 0, 0]);
  }
  return g;
}

function makeScarf(kind, color) {
  const g = new THREE.Group(), wool = paint(color, { rough: 0.95 }), other = kind === 'rayee' || kind === 'plaid' ? white() : wool;
  put(g, new THREE.TorusGeometry(0.088, 0.04, 9, 24).rotateX(Math.PI / 2), wool, [0, 0.012, 0.008], [0.1, 0, 0], [1, kind === 'tube' ? 1.9 : 1.15, 1]);
  if (kind === 'tube') return g;
  const long = kind === 'longue' ? 9 : 5;
  for (let i = 0; i < long; i++) put(g, box(0.085, 0.064, 0.028, 0.01), i % 2 ? other : wool, [0.05, -0.05 - i * 0.06, 0.125 + Math.min(i, 3) * 0.008], [-0.1, 0, 0.06]);
  for (let i = 0; i < 4; i++) put(g, box(0.014, 0.045, 0.014, 0.004), white(), [0.02 + i * 0.021, -0.06 - long * 0.06, 0.145]);
  if (kind === 'longue') for (let i = 0; i < 7; i++) put(g, box(0.085, 0.064, 0.028, 0.01), wool, [-0.05, -0.03 - i * 0.06, -0.13], [0.08, 0, -0.05]);
  return g;
}

function makeGlove(kind, color, side) {
  const g = new THREE.Group(), wool = paint(color, { rough: kind === 'ski' ? 0.45 : 0.95 });
  if (kind !== 'mitaines') put(g, ball(0.056, 12, 10), wool, [0, -0.315, 0.008], null, [0.85, 1.3, 1]);
  put(g, cyl(0.05, 0.052, kind === 'revers' || kind === 'ski' ? 0.085 : 0.05, 14), kind === 'revers' ? white() : wool, [0, -0.25, 0]);
  if (kind === 'gants' || kind === 'ski') for (let i = 0; i < 3; i++) put(g, ball(0.02, 7, 6), wool, [0, -0.382, -0.02 + i * 0.024], null, [1, 1.3, 1]);
  if (kind !== 'mitaines') put(g, ball(0.022, 8, 6), wool, [side * 0.03, -0.3, 0.045], null, [1, 1.4, 1]);
  if (kind === 'ski') put(g, box(0.105, 0.02, 0.105, 0.008), paint('#2b2b38'), [0, -0.265, 0]);
  return g;
}

// ---------- Ce que porte chaque joueur ----------
const looks = new Map();
const key = (n) => `parc.tenue-hiver.${n}`;
export function outfit(n) {
  if (!looks.has(n)) {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key(n))); } catch { /* stockage refusé */ }
    const look = { bonnet: 0, couleur: 0, echarpe: 0, couleur2: 1, gants: 0, couleur3: 0, costume: 0, teinte: 0, cape: 0, objet: 0, masque: 0, theme: 0, motif: 0, tissu: 0, coiffe: 0, accessoire: 0, ...saved };
    // Une tenue gardée d'avant peut désigner un modèle qui n'est plus en vente.
    for (const [field, list] of [['bonnet', BONNETS], ['echarpe', SCARVES], ['gants', GLOVES], ['couleur', COLORS], ['couleur2', COLORS], ['couleur3', COLORS], ['costume', COSTUMES], ['teinte', TEINTES], ['cape', CAPES], ['objet', OBJETS], ['masque', MASQUES], ['theme', THEMES], ['motif', MOTIFS], ['tissu', TISSUS], ['coiffe', TOQUES], ['accessoire', ACCESSOIRES]]) look[field] %= list.length;
    looks.set(n, look);
  }
  return looks.get(n);
}
export const hasBonnet = (n) => Boolean(BONNETS[outfit(n).bonnet]?.[1]) || coiffe(outfit(n)) || deguise(outfit(n));

// Habille une silhouette (celle du promeneur, du passager ou du double d'un jeu).
const worn = new WeakMap();
export function dress(body, n, o = outfit(n)) {
  for (const o of worn.get(body) ?? []) o.removeFromParent();
  const list = [];
  const wear = (parent, piece) => {
    piece.traverse((m) => m.isMesh && (m.castShadow = false));
    applyStyle(piece);
    parent.add(piece);
    list.push(piece);
  };
  // Un costume du château l'emporte sur la tenue à thème.
  deguiser(body, o, wear);
  if (!deguise(o)) habiller(body, o, wear);
  const hat = !deguise(o) && !coiffe(o) && BONNETS[o.bonnet]?.[1], scarf = SCARVES[o.echarpe]?.[1], glove = GLOVES[o.gants]?.[1];
  if (hat) wear(body.neck, makeBonnet(hat, COLORS[o.couleur][1]));
  if (scarf) wear(body.neck, makeScarf(scarf, COLORS[o.couleur2][1]));
  if (glove) body.arms.forEach((arm, i) => wear(arm.lower, makeGlove(glove, COLORS[o.couleur3][1], i ? -1 : 1)));
  worn.set(body, list);
}
// Les doubles des jeux en cours suivent la tenue de leur joueur.
const doubles = new Map();
export function dressDouble(body, n) {
  doubles.set(body, n);
  dress(body, n);
}
export const undressDouble = (body) => doubles.delete(body);

export function wearAll(park, p) {
  try { localStorage.setItem(key(p.n), JSON.stringify(outfit(p.n))); } catch { /* stockage refusé */ }
  for (const [body, n] of doubles) if (n === p.n) dress(body, n);
  park.dressAll?.(); // habille aussi le promeneur ; le chapeau de la boutique cède la place au bonnet
}

// LB et RB, là où l'on ne prend pas de véhicule : le bonnet suivant, même en pleine partie.
export const bonnetSwap = (park) => ({
  title: 'Bonnet', names: BONNETS.map((b) => b[0]), at: (p) => outfit(p.n).bonnet,
  set(p, i) {
    outfit(p.n).bonnet = i;
    wearAll(park, p);
  },
});

// ---------- Le stand ----------
export function fitting(park, guest) {
  const p = { n: park.guests.indexOf(guest) + 1 };
  const o = outfit(p.n), open = (title, text, items) => park.fete.open('menu', guest, { title, text, items, kind: 'cote' });
  // Dos au comptoir : on se voit de face, le menu à droite.
  const walk = guest.walk;
  walk.camYaw = -Math.PI / 2 + 0.25;
  walk.facing = -Math.PI / 2;
  walk.camDist = 4.6;
  const put = (field, i) => {
    o[field] = i;
    wearAll(park, p);
    sound.note(6 + i, 0.12);
  };
  const colour = (field, then) => open('Bonnets et gants', 'Quelle couleur ?', COLORS.map(([name], i) => ({ label: name, sub: i === o[field] ? 'en cours' : null, run: () => { put(field, i); then(); } })));
  const choose = (field, tint, text, list) => open('Bonnets et gants', text, list.map(([name, kind], i) => ({
    label: name, sub: i === o[field] ? 'porté' : null, run: () => { put(field, i); kind ? colour(tint, main) : main(); },
  })));
  const main = () => open('Bonnets et gants', 'Votre tenue se voit aussitôt et reste sur vous dans tout le parc.', [
    { label: 'Un bonnet', sub: BONNETS[o.bonnet][0], run: () => choose('bonnet', 'couleur', 'Quel bonnet ?', BONNETS) },
    { label: 'Une écharpe', sub: SCARVES[o.echarpe][0], run: () => choose('echarpe', 'couleur2', 'Quelle écharpe ?', SCARVES) },
    { label: 'Des gants', sub: GLOVES[o.gants][0], run: () => choose('gants', 'couleur3', 'Quels gants ?', GLOVES) },
    { label: 'Toute une tenue au hasard', sub: 'Laissez faire la vendeuse', run: () => {
      const any = (list, from = 0) => from + Math.floor(Math.random() * (list.length - from));
      Object.assign(o, { bonnet: any(BONNETS, 1), echarpe: any(SCARVES, 1), gants: any(GLOVES, 1), couleur: any(COLORS), couleur2: any(COLORS), couleur3: any(COLORS) });
      wearAll(park, p);
      sound.star();
      main();
    } },
  ]);
  main();
}
