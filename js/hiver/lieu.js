// Le plan du Parc des neiges : sa place dans le monde et le relief (colline de luge et montagne).
import { THREE } from '../core.js';

export const NEIGES = { x: 0, z: -2000 };
export const RADIUS = 100;
export const HILL = { x: NEIGES.x + 24, z: NEIGES.z - 18, r: 17, h: 8 };
// La montagne des pistes, au nord : on monte de « foot » (le pied) à « top » (le sommet).
export const SLOPE = { foot: -46, top: -92, h: 22, wide: 44, fade: 24 };

const smooth = THREE.MathUtils.smoothstep;

export function floor(x, z) {
  const d = Math.hypot(x - HILL.x, z - HILL.z) / HILL.r;
  const hill = d >= 1 ? 0 : HILL.h * (0.5 + 0.5 * Math.cos(Math.PI * d));
  const dx = Math.abs(x - NEIGES.x), dz = z - NEIGES.z;
  if (dz >= SLOPE.foot) return hill;
  const up = smooth(-dz, -SLOPE.foot, -SLOPE.top), side = 1 - smooth(dx, SLOPE.wide, SLOPE.wide + SLOPE.fade);
  return Math.max(hill, SLOPE.h * up * side);
}

// Les treize activités : leur nom et ce qu'annonce leur rond doré.
export const SNOW_ACTIVITIES = [
  ['Le ski alpin', 'Descendre à ski'], ['Le surf des neiges', 'Descendre en surf'], ['Le saut à ski', 'Sauter à ski'],
  ['La bataille de boules de neige', 'Lancer une bataille de boules de neige'], ['Le biathlon', 'Faire un biathlon'],
  ['Le patinage', 'Chausser les patins'], ['Le hockey sur glace', 'Jouer au hockey'], ['Le curling', 'Jouer au curling'],
  ['Le traîneau à chiens', 'Mener le traîneau à chiens'], ['La motoneige', 'Monter sur la motoneige'],
  ['L’igloo', 'Bâtir un igloo'], ['La pêche sous la glace', 'Pêcher sous la glace'], ['La fuite devant l’avalanche', 'Fuir devant l’avalanche'],
];
