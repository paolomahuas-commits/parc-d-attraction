// Plan du parc : toutes les positions partagées (unités : mètres, sol à y = 0).
import { THREE } from './core.js';

export const PLAZA_RADIUS = 30;
export const SPAWN = { x: 0, z: 7 };

export const LAGOON = { x: 95, z: -14, r: 46 };
export const FERRIS = { x: -80, z: 64 };
export const CAROUSEL = { x: 27, z: 63 };
export const ICE_CREAM = { x: -67, z: -10.5 };
export const WHALE = { x: 121, y: 8.2, z: -10 };

export const ACTIVITIES = {
  tiles: { x: -15, z: 9, label: 'Dalles musicales' },
  dominoes: { x: 15, z: 13, label: 'Défis dominos' },
  arena: { x: -9, z: -26.5, label: 'Arène des dominos' },
  balloons: { x: -16, z: -13, label: 'Jardin des ballons' },
  button: { x: 0, z: -20, label: 'Bouton à feux d\u2019artifice' },
  trampoline: { x: 16, z: -12, label: 'Trampoline' },
};

export const RIVER_POINTS = [
  [0, -112], [40, -115], [68, -136], [66, -170], [36, -194],
  [-4, -186], [-40, -200], [-72, -180], [-80, -146], [-48, -118],
];

export const RIVER_ZONES = [
  { from: 0.0, to: 0.07, name: 'Embarcadère' },
  { from: 0.07, to: 0.31, name: 'Allée des cerisiers' },
  { from: 0.34, to: 0.56, name: 'Grotte de cristal' },
  { from: 0.59, to: 0.80, name: 'Lac aux lanternes' },
  { from: 0.82, to: 0.97, name: 'Jardin des lucioles' },
];

// Les grandes roues : « R » leur rayon, « cabins » leur nombre de nacelles, « deck » la place autour.
// Les trois dernières sont alignées côte à côte à l'ouest : 10, 30 et 50 mètres de rayon.
export const WHEELS = [
  { id: 'roue', name: 'Grande roue', x: FERRIS.x, z: FERRIS.z, R: 19, cabins: 12, deck: 17, color: '#ff5d97' },
  { id: 'fleurs', name: 'Roue des fleurs', x: 50, z: -61, R: 11, cabins: 10, deck: 12.5, color: '#7c5cd6' },
  { id: 'petite', name: 'Petite roue', x: -54, z: -55, R: 7, cabins: 8, deck: 10, color: '#12b5a5' },
  { id: 'lucioles', name: 'Roue des lucioles', x: -128, z: -66, R: 10, cabins: 10, deck: 13, color: '#2fbf6a' },
  { id: 'nuages', name: 'Roue des nuages (3 fois plus grande)', x: -138, z: -20, R: 30, cabins: 18, deck: 21, color: '#3f7fd8' },
  { id: 'titan', name: 'Roue Titan (5 fois plus grande)', x: -135, z: 55, R: 50, cabins: 24, deck: 30, color: '#ffb52e' },
];

// Jusqu'où l'on peut se promener.
export const WORLD_RADIUS = 205;

// Les nouveaux quartiers : tour de chute, pieuvre, petit grand huit et skatepark.
export const TOWER = { x: 76, z: 68, r: 9 };
export const OCTOPUS = { x: 112, z: 50, r: 13 };
export const COASTER = { x: 72, z: 122, w: 76, d: 38 };
export const SKATE = { x: -14, z: 112, w: 52, d: 34 };

// Les nouveaux manèges, chacun dans son quartier. « w, d » : un rectangle ; « r » : un disque.
export const PLUS = {
  train: { x: -48, z: -8, w: 22, d: 18 },
  manoir: { x: -81, z: 6, w: 16, d: 16 },
  glaces: { x: -24, z: 141, w: 20, d: 20 },
  grand: { x: -34, z: 70, w: 22, d: 9 },
  faucon: { x: -124, z: -121, w: 52, d: 42 },
  rafting: { x: 108, z: -124, w: 50, d: 34 },
  aquagliss: { x: 147, z: -105, r: 15 },
  chenille: { x: -58, z: 146, r: 12 },
  elastique: { x: -34, z: 165, r: 8 },
  catapulte: { x: -6, z: 171, r: 8 },
  soufflerie: { x: 19, z: 163, r: 8 },
  tyrolienne: { x: 30, z: 148, r: 4 },
  karts: { x: -114, z: 124, w: 52, d: 36 },
  cibles: { x: 137, z: 114, w: 40, d: 40 },
  atelier: { x: -50, z: 32, r: 5 },
  rare: { x: -22, z: 47, r: 11 },
  // Les nouveaux venus : le Manège Surprise, le Double Tourbillon, le Grand Plongeon, le Cinéma 4D.
  surprise: { x: -99, z: -47, r: 7, sx: 6.6, sz: 4.4 },
  double: { x: 96, z: 74, r: 8, sx: -6.4, sz: -5.4 },
  plongeon: { x: 120, z: -73, r: 9 },
  cinema: { x: -80, z: -79, w: 11, d: 8 },
};

// Les quartiers du parc : un nom et une couleur, repris sur la carte et sur les panneaux.
export const QUARTIERS = [
  { id: 'place', name: 'La Place', color: '#f2b42c', x: 0, z: 0, r: 30 },
  { id: 'fete', name: 'La Fête foraine', color: '#e2475f', x: 0, z: -66, w: 76, d: 62 },
  { id: 'frissons', name: 'Le Village des Frissons', color: '#7c4fc0', x: -66, z: -10, w: 52, d: 62 },
  { id: 'roues', name: 'Les Grandes Roues', color: '#3f7fd8', x: -124, z: 8, w: 52, d: 160 },
  { id: 'envol', name: 'L’Envol', color: '#2fae5f', x: -124, z: -121, w: 60, d: 48 },
  { id: 'eaux', name: 'Les Eaux vives', color: '#1f9ad6', x: 120, z: -121, w: 86, d: 52 },
  { id: 'lagon', name: 'Le Lagon', color: '#12b5a5', x: 95, z: -14, r: 50 },
  { id: 'sensations', name: 'Les Sensations', color: '#f0559d', x: 90, z: 58, w: 62, d: 42 },
  { id: 'farwest', name: 'Le Far West', color: '#a9693a', x: 98, z: 120, w: 126, d: 48 },
  { id: 'carrousel', name: 'Le Carrousel', color: '#d8476a', x: 27, z: 62, w: 44, d: 34 },
  { id: 'glisse', name: 'La Glisse', color: '#ff7a45', x: -14, z: 104, w: 58, d: 52 },
  { id: 'circuit', name: 'Le Circuit', color: '#d99a06', x: -114, z: 122, w: 58, d: 44 },
  { id: 'hauteurs', name: 'Les Hauteurs', color: '#4a8fe0', x: -16, z: 162, w: 108, d: 40 },
  { id: 'portes', name: 'Les Portes du parc', color: '#2f9a7a', x: -174, z: -14, w: 34, d: 116, label: 84 },
  { id: 'plage', name: 'La Plage', color: '#1c9fc4', x: 175, z: 42, w: 32, d: 152 },
];
export function quartierAt(x, z) {
  let best = null, near = Infinity;
  for (const q of QUARTIERS) {
    const d = q.r ? Math.max(0, Math.hypot(x - q.x, z - q.z) - q.r) : Math.hypot(Math.max(0, Math.abs(x - q.x) - q.w / 2), Math.max(0, Math.abs(z - q.z) - q.d / 2));
    if (d < near) (near = d), (best = q);
  }
  return near < 14 ? best : null;
}

// Les lieux des propositions 101 à 150 : « w, d » un rectangle, « r » un disque.
export const FETE = {
  entree: { x: -9.5, z: 74, r: 10 },
  grotte: { x: -172, z: -62, r: 13 },
  ferme: { x: -173, z: -4, w: 36, d: 40 },
  plage: { x: 178, z: 10, w: 30, d: 82 },
  marche: { x: 78, z: -74, w: 28, d: 18 },
  golf: { x: 164, z: 67, w: 24, d: 28 },
  boutique: { x: 10, z: 79, w: 10, d: 9 },
  station: { x: -27, z: 80, w: 8, d: 6 },
  branches: { x: 60, z: 168, w: 34, d: 20 },
  labyrinthe: { x: 93.5, z: 160, w: 29, d: 29 },
  balles: { x: 119.5, z: 148, r: 10.5 },
  trampolines: { x: -74, z: 116, w: 22, d: 18 },
  concert: { x: -84, z: 154, w: 24, d: 19 },
  escalade: { x: 24, z: 124, w: 10, d: 8 },
  arcade: { x: -80, z: -58, w: 18, d: 14 },
  travaux: { x: -178, z: 36, w: 20, d: 22 },
};
// 211. La plage où l'on entre dans le lagon : une ouverture dans la barrière, au sud-ouest.
export const PLAGE_LAGON = { x: 50.2, z: -31.8, r: 6.5 };
export const inBeach = (angle) => angle > Math.PI + 0.25 && angle < Math.PI + 0.52;
// 212. Le rocher à grimper : une échelle d'un côté, des prises de couleur de l'autre.
export const ROCHER = { x: 46, z: 19, r: 2.5, h: 3.6 };
// L'île secrète du lagon, et la passerelle qui y mène depuis la rive ouest.
export const ILE = { x: 68, z: -14, r: 8 };
export const PASSERELLE = { x0: 47.6, x1: 60.6, z: -14, w: 2.8 };

// Le terrain de chaque décor à thème, autour de son attraction : un disque, ou un rectangle.
export const THEMES = {
  carrousel: { x: CAROUSEL.x, z: CAROUSEL.z, r: 14 },
  chaises: { x: -30, z: -56, r: 13 },
  tasses: { x: 30, z: -51, r: 11 },
  pirate: { x: 31, z: -78, r: 12 },
  toboggan: { x: -44, z: -31, r: 10.5 },
  autos: { x: -42, z: -84, w: 34, d: 27 },
  chute: { x: TOWER.x, z: TOWER.z, r: 12 },
  pieuvre: { x: OCTOPUS.x, z: OCTOPUS.z, r: 17 },
  mine: { x: COASTER.x, z: COASTER.z - 1, w: 82, d: 46 },
};

// La grande boucle cyclable : personne ne s'y arrête.
export const CYCLEWAY = [
  [-40, 86], [0, 86], [34, 90], [62, 94], [96, 90], [134, 66], [152, 22], [152, -30], [136, -70], [102, -92], [58, -100],
  [20, -101], [-20, -101], [-60, -100], [-92, -88], [-106, -52], [-104, -6], [-101, 26], [-99.5, 56], [-94, 90], [-68, 97],
];
// Le parc des pistes est loin de la fête : on y passe par le portique planté sur la place.
export const COURSES = { x: 0, z: 2000 };
// La plaine des géants, loin de tout : là où les attractions de 50 à 200 mètres ont la place.
export const PLAINE = { x: -2400, z: 0, r: 440 };
export const COURSES_GATE = { x: 8, z: -13.5 };

// Le portail du Parc des neiges, au bout du téléphérique : on descend de la cabine, et l'arche est en face.
export const PORTAIL = { x: 36.5, z: -92.5, ry: -Math.PI / 2, allee: [[3, -98.2], [8, -97.8], [13, -96.8], [18, -95.6], [23, -94.5], [29, -93.3], [35.2, -92.6]] };
// Le portail du château, dans le pré derrière la fontaine : l'allée part du chemin et file droit dessus.
export const CHATEAU = { x: -46, z: 63.5, ry: Math.PI, allee: [[-46, 53.6], [-46, 57], [-46, 62.6]] };
// Celui de « Chez vous », le long de la piste cyclable, un peu au sud de celui de la baie.
export const CHEZ = { x: 160, z: 12, ry: -Math.PI / 2, allee: [[152.9, 12], [156, 12.2], [159.6, 12], [165, 12]] };
// Celui de la baie du Phare, entre la piste cyclable et la plage.
export const BAIE = { x: 160, z: 35, ry: -Math.PI / 2, allee: [[152.6, 35], [156, 35.3], [159.6, 35], [165, 35]] };

export const CYCLE_HALF = 2;
export const cycleCurve = () => new THREE.CatmullRomCurve3(CYCLEWAY.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
// Rien ne doit se poser sur la piste : on mesure la distance à la courbe réellement dessinée
// (et non à la ligne brisée qui joint ses points), rangée par cases de 10 m.
const CYCLE_CELLS = new Map();
for (const p of cycleCurve().getSpacedPoints(900)) {
  const key = `${Math.floor(p.x / 10)},${Math.floor(p.z / 10)}`;
  (CYCLE_CELLS.get(key) ?? CYCLE_CELLS.set(key, []).get(key)).push(p);
}
export function nearCycle(x, z, margin = 0) {
  const reach = CYCLE_HALF + margin;
  for (let i = Math.floor((x - reach) / 10); i <= Math.floor((x + reach) / 10); i++) {
    for (let j = Math.floor((z - reach) / 10); j <= Math.floor((z + reach) / 10); j++) {
      if (CYCLE_CELLS.get(`${i},${j}`)?.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < reach * reach)) return true;
    }
  }
  return false;
}

// Les médaillons peints au sol, un par quartier : [x, z, rayon]. L'herbe ne les traverse pas.
export const MEDALLIONS = { roues: [-96, 40, 9], lagon: [44, 6, 8], mine: [58, 92, 8], glisse: [-10, 78, 8], sensations: [66, 58, 8], carrousel: [19, 46, 6.5] };

// La fête foraine : une allée qui part de la place vers le nord, entourée d'attractions.
export const MIDWAY = { x: 0, z0: -32, z1: -97, half: 15 };
export const ATTRACTIONS = {
  chaises: { x: -30, z: -56, r: 10 },
  tasses: { x: 30, z: -51, r: 9 },
  pirate: { x: 31, z: -78, r: 9 },
  autos: { x: -42, z: -84, w: 28, d: 22 },
  toboggan: { x: -44, z: -31, r: 7 },
};
// Vrai là où la fête occupe le terrain : ni arbre ni herbe.
export const occupied = (x, z, margin = 0) =>
  (Math.abs(x - MIDWAY.x) < MIDWAY.half + margin && z < MIDWAY.z0 + margin && z > MIDWAY.z1 - margin) ||
  WHEELS.some((w) => Math.hypot(x - w.x, z - w.z) < w.deck + margin) ||
  [...Object.values(ATTRACTIONS), ...Object.values(THEMES), ...Object.values(PLUS), ...Object.values(FETE), ...GREVE, SKATE, PLAGE_LAGON, { x: ROCHER.x, z: ROCHER.z, r: 4.5 }, { x: 128, z: 148, w: 14, d: 5 }].some((a) => (a.r
    ? Math.hypot(x - a.x, z - a.z) < a.r + margin
    : Math.abs(x - a.x) < a.w / 2 + margin && Math.abs(z - a.z) < a.d / 2 + margin)) ||
  nearCycle(x, z, margin);

// Là où l'on nage : le lagon (hors de l'île et de la passerelle) et la mer, devant la plage.
export const MER = { x0: FETE.plage.x + 7.6, x1: FETE.plage.x + 107, z: FETE.plage.z + 30, half: 76 };
// La plage prolongée vers la droite : un passage le long du mini-golf, puis une grande grève.
export const GREVE = [{ x: 181.3, z: 67.5, w: 8.6, d: 33 }, { x: 171.8, z: 100, w: 27.6, d: 36 }];
export const onGreve = (x, z) => x > 150 && x <= MER.x0 + 4 && z > 40 && z < 118;
export const onBridge = (x, z) => x > PASSERELLE.x0 - 0.5 && x < PASSERELLE.x1 + 0.2 && Math.abs(z - PASSERELLE.z) < PASSERELLE.w / 2 + 0.2;
// « slack » : on est déjà dans l'eau, le bord retient un peu avant que l'on reprenne pied.
export function waterAt(x, z, slack = 0) {
  if (Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r - 0.8 + slack) {
    return Math.hypot(x - ILE.x, z - ILE.z) >= ILE.r + 0.5 - slack && !onBridge(x, z);
  }
  return x > MER.x0 - slack && Math.abs(z - MER.z) < MER.half;
}

// Les défilés : leurs trajets suivent les allées pavées : vers le sud, l'ouest ou l'est, depuis la fontaine de la fête.
export const TRAJETS = [
  [[0, -44], [0, -33], [-5.9, -24.5], [-5, -18], [-1.5, -8], [-0.5, 6], [-0.5, 18], [-1.2, 26], [-0.5, 30], [3, 31.5], [9.5, 31], [14, 34], [15, 38], [11, 40.5], [7, 44], [4, 50.5], [-4, 60], [-12, 78], [-14, 92]],
  [[0, -44], [0, -33], [-5.9, -24.5], [-4, -19.5], [-3, -13], [-6, -6], [-15, -1], [-28, 6.5], [-44, 6.5], [-57, 6], [-64, 1], [-66, -10], [-69, -18]],
  [[0, -44], [0, -33], [-5.9, -24.5], [-5, -18], [-1.5, -8], [-0.5, 6], [-0.5, 18], [-1.2, 26], [-0.5, 30], [3, 31.5], [10, 30.5], [17, 28.5], [22, 31], [26, 30], [31, 25], [35, 23], [41, 26.5], [46, 34], [52, 42], [62, 55], [82, 52], [96, 50.4]],
];
// Le passage des chars reste dégagé : ce point en est-il à moins de « d » mètres ?
export const surTrajet = (x, z, d) => TRAJETS.some((t) => t.slice(1).some(([bx, bz], i) => {
  const [ax, az] = t[i], dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * k, z - az - dz * k) < d;
}));
