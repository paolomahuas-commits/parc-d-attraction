// Le plan du Parc des neiges : sa place dans le monde et le relief (colline de luge et montagne).
import { THREE } from '../core.js';

export const NEIGES = { x: 0, z: -2000 };
export const RADIUS = 100;
export const HILL = { x: NEIGES.x + 24, z: NEIGES.z - 18, r: 17, h: 8 };
// La montagne des pistes, au nord : on monte de « foot » (le pied) à « top » (le sommet).
export const SLOPE = { foot: -46, top: -92, h: 22, wide: 44, fade: 12 };

const smooth = THREE.MathUtils.smoothstep;

export function floor(x, z) {
  const d = Math.hypot(x - HILL.x, z - HILL.z) / HILL.r;
  const hill = d >= 1 ? 0 : HILL.h * (0.5 + 0.5 * Math.cos(Math.PI * d));
  const dx = Math.abs(x - NEIGES.x), dz = z - NEIGES.z;
  if (dz >= SLOPE.foot) return hill;
  const up = smooth(-dz, -SLOPE.foot, -SLOPE.top), side = 1 - smooth(dx, SLOPE.wide, SLOPE.wide + SLOPE.fade);
  return Math.max(hill, SLOPE.h * up * side);
}
