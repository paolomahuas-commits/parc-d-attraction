// Ce que partagent les modules des aventures : où poser les choses, et les ronds d'action.
import { surTrajet } from '../layout.js';
import { THREE, mat } from '../core.js';
import { put, ring, group } from '../park/kit.js';

export const node = (tag, className = '', text) => {
  const out = document.createElement(tag);
  if (className) out.className = className;
  if (text !== undefined) out.textContent = text;
  return out;
};
// Une ligne avec sa jauge : « libellé   3 / 5 ».
export function gauge(label, value, max) {
  const row = node('div', 'envie-jauge');
  const fill = node('i');
  const share = Math.min(1, max ? value / max : 0);
  fill.style.width = `${Math.round(share * 100)}%`;
  const bar = node('span', 'envie-barre');
  bar.append(fill);
  row.append(node('span', 'nom', label), node('b', '', `${Math.min(value, max)} / ${max}`), bar);
  return row;
}

// La place libre la plus proche du point voulu ; le parc connaît ses allées, ses jeux et ses décors.
export function freeSpot(park, x, z, r, reach = 40) {
  // Jamais sur le passage des chars du défilé.
  const clear = (a, b) => park.room(a, b, r) && !surTrajet(a, b, r + 2.2);
  if (clear(x, z)) return [x, z];
  for (let d = 1.5; d <= reach; d += 1.5) {
    const turns = Math.max(8, Math.round((Math.PI * 2 * d) / 2));
    for (let i = 0; i < turns; i++) {
      const a = (i / turns) * Math.PI * 2;
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (clear(px, pz)) return [px, pz];
    }
  }
  return [x, z];
}

// Le contexte attendu par les outils de la fête (échoppes, clôtures), dans un groupe à part.
export function context(parent) {
  const g = group(parent);
  return { root: g, still: g, moving: g, solids: [], keepers: [], spots: [] };
}

const gold = () => mat('#ffc531', { glow: [0.9, 2] });
let shared = null;

// Un rond doré ; « r » à zéro tant qu'on ne doit pas pouvoir s'y arrêter.
export function addSpot(park, x, z, label, verb, run, r = 1.6) {
  const s = { kind: 'use', x, z, r, size: r, label, verb, use: (guest) => run(guest) };
  s.mark = put(park.group, ring(r * 0.78, 0.07, 40), (shared ??= gold()), [x, 0.1, z]);
  park.spots.push(s);
  return s;
}
export function showSpot(spot, on) {
  spot.r = on ? spot.size : 0;
  spot.mark.visible = on;
}

export const solid = (walk, x, z, r, extra = {}) => walk.solids.push({ x, z, r, ...extra });
export const block = (walk, x, z, hw, hd, extra = {}) => walk.solids.push({ x, z, hw, hd, ...extra });
export const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
