// Les sols en hauteur et les toiles de saut ajoutés au parc : le promeneur les consulte à chaque pas.
const surfaces = [];
export const trampolines = [];

// « h(x, z) » : la hauteur du dessus ; on n'y monte que si l'on est déjà presque à cette hauteur.
// « slab » : l'épaisseur pleine sous le dessus ; on ne la traverse pas, ni par le côté ni par dessous.
// « guard » : des garde-corps ; en marchant, on n'en tombe pas. « levels(x, z) » : plusieurs dessus
// l'un au-dessus de l'autre, comme sur un toboggan en spirale.
export function addSurface(x0, z0, x1, z1, h, step = 0.55, { slab = 0, guard = false, levels = null } = {}) {
  const surface = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h: typeof h === 'function' ? h : () => h, step, slab, guard, levels };
  surfaces.push(surface);
  return surface;
}
export function removeSurface(surface) {
  const i = surfaces.indexOf(surface);
  if (i >= 0) surfaces.splice(i, 1);
}
export function surfaceAt(x, z, y = 0) {
  let top = 0;
  for (const s of surfaces) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    if (s.levels) for (const h of s.levels(x, z)) { if (y >= h - s.step && h > top) top = h; }
    else {
      const h = s.h(x, z);
      if (y >= h - s.step && h > top) top = h;
    }
  }
  return top;
}
const over = (s, x, z) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1;
// Un plancher, une marche ou un toboggan barre-t-il le passage à qui a les pieds à la hauteur « y » ?
export function blockedAt(x, z, y, tall = 1.5) {
  for (const s of surfaces) {
    if (!s.slab || !over(s, x, z)) continue;
    for (const h of s.levels ? s.levels(x, z) : [s.h(x, z)]) if (h > y + 0.5 && h - s.slab < y + tall) return true;
  }
  return false;
}
// Marche-t-on sur quelque chose qui a des garde-corps ?
export function guardedAt(x, z, y) {
  for (const s of surfaces) {
    if (!s.guard || !over(s, x, z)) continue;
    for (const h of s.levels ? s.levels(x, z) : [s.h(x, z)]) if (Math.abs(h - y) < 0.35) return true;
  }
  return false;
}
