// Le terrain de la bataille de boules de neige : six sortes d'éléments que l'on combine (murets, buttes,
// tours, châteaux, murailles, forts), posés au hasard dans un camp et recopiés en face, pour que la
// partie soit juste. Si tout ne tient pas, le terrain s'agrandit.

// Les demi-côtés du terrain, du plus petit au plus grand que permettent les pistes voisines.
export const FIELDS = [['Petit', [9, 10]], ['Moyen', [12, 12]], ['Grand', [14.5, 13.5]], ['Très grand', [16.5, 14.5]], ['Immense', [18.5, 15.25]]];
const COUNTS = (one) => [[`Sans ${one}`, 0], ['1 par équipe', 1], ['2 par équipe', 2], ['3 par équipe', 3], ['Au hasard', -1]];
// Les six sortes : clé, titre, choix, choix de départ.
export const KINDS = [
  ['murets', 'Murets', [['Sans muret', 0], ['2 par équipe', 2], ['4 par équipe', 4], ['6 par équipe', 6], ['Au hasard', -1]], 2],
  ['buttes', 'Buttes', COUNTS('butte'), 0],
  ['tours', 'Tours', COUNTS('tour'), 1],
  ['forts', 'Forts', COUNTS('fort'), 1],
  ['murailles', 'Murailles', COUNTS('muraille'), 0],
  ['chateaux', 'Châteaux', COUNTS('château'), 0],
];
// Des ensembles tout faits : les choix de chaque sorte, dans l'ordre ci-dessus.
export const PLANS = [
  ['À ma façon', null],
  ['Tout au hasard', [4, 4, 4, 4, 4, 4]],
  ['Simples murets', [3, 0, 0, 0, 0, 0]],
  ['Collines et tours', [1, 2, 2, 0, 0, 0]],
  ['Deux forteresses', [1, 0, 0, 2, 1, 1]],
  ['Le grand siège', [2, 1, 2, 1, 2, 2]],
  ['Terrain nu', [0, 0, 0, 0, 0, 0]],
];

export const TOP = 1.15; // la hauteur d'un muret : on lance par-dessus, on s'abrite dessous
export const TOWER = 2, KEEP = 1.6, MOUND = 0.9;
// La place prise : demi-largeur, puis ce qui avance vers le milieu et ce qui recule (rampe comprise).
const SHAPES = {
  murets: [{ v: 'droit', hw: 1.5, f: 0.35, b: 0.35 }, { v: 'travers', hw: 0.35, f: 1.3, b: 1.3 }, { v: 'angle', hw: 1.5, f: 0.35, b: 1.7 }],
  buttes: [{ hw: 1.8, f: 1.3, b: 3.7 }],
  tours: [{ hw: 1.6, f: 1.5, b: 5.4 }],
  forts: [{ hw: 2.3, f: 0.4, b: 2.5 }],
  murailles: [{ hw: 4.1, f: 0.4, b: 0.4 }],
  chateaux: [{ hw: 3.3, f: 1.8, b: 5.2 }],
};
const GAP = 1.1; // de quoi passer entre deux éléments
const START = { x: 0, d: 8.5, hw: 2.4, f: 1.1, b: 1.1 }; // là où commencent les joueurs

const pick = (list, r) => list[Math.floor(r() * list.length)];
const clear = (a, x, d, shape, gap) => Math.abs(a.x - x) >= a.hw + shape.hw + gap || d - shape.f >= a.d + a.b + gap || d + shape.b <= a.d - a.f - gap;

// Range les éléments dans un camp : « x » de part et d'autre du milieu, « d » la distance à la ligne.
function pack(list, [half, deep], r, tight) {
  const placed = [], flip = r() < 0.5 ? -1 : 1, ox = r() * 0.5, od = r() * 0.5;
  for (const it of list) {
    const spots = [];
    for (let x = -half + 0.5 + it.hw + (tight ? 0 : ox); x <= half - 0.5 - it.hw; x += 0.5) {
      for (let d = 1.7 + it.f + (tight ? 0 : od); d <= deep - 0.3 - it.b; d += 0.5) {
        if (clear(START, x, d, it, 0.3) && placed.every((a) => clear(a, x, d, it, GAP))) spots.push([x, d]);
      }
    }
    if (!spots.length) continue;
    // Serré : au fond et d'un côté d'abord. Sinon au hasard, les grands ouvrages plutôt au fond.
    let best = null, score = -Infinity;
    if (tight) {
      for (const [x, d] of spots) {
        const value = (it.b > 3 ? d + it.b : -d) * 3 - x * flip;
        if (value > score) (score = value), (best = [x, d]);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const s = pick(spots, r), value = it.b > 3 ? s[1] : it.kind === 'murailles' ? -s[1] : r();
        if (value > score) (score = value), (best = s);
      }
    }
    placed.push({ ...it, x: best[0], d: best[1] });
  }
  return placed;
}

// « want » : le nombre de chaque sorte (-1 : au hasard) et la taille voulue. Rend les éléments, la
// taille du terrain et ce qui n'a pas trouvé sa place.
export function plan(want, from, r = Math.random) {
  const list = [];
  for (const [kind] of KINDS) {
    const n = want[kind] < 0 ? (kind === 'murets' ? 1 + Math.floor(r() * 5) : pick([0, 0, 1, 1, 2, 3], r)) : want[kind];
    for (let i = 0; i < n; i++) list.push({ kind, seed: r(), ...pick(SHAPES[kind], r) });
  }
  const area = (it) => it.hw * 2 * (it.f + it.b);
  list.sort((a, b) => area(b) - area(a));
  const need = list.reduce((sum, it) => sum + (it.hw * 2 + 0.6) * (it.f + it.b + 0.6), 0);
  let best = null;
  for (let size = from; size < FIELDS.length; size++) {
    const field = FIELDS[size][1], last = size === FIELDS.length - 1;
    if (!last && need > 1.7 * field[0] * field[1]) continue; // inutile d'essayer
    for (let k = 0; k < (last ? 14 : 7); k++) {
      const placed = pack(list, field, r, k > 3);
      if (!best || placed.length > best.placed.length) best = { placed, size };
      if (placed.length === list.length) break;
    }
    if (best.placed.length === list.length) break;
  }
  return { ...best, left: list.length - best.placed.length };
}
