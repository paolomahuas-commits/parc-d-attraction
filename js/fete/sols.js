// Les sols en hauteur et les toiles de saut ajoutés au parc : le promeneur les consulte à chaque pas.
const surfaces = [];
export const trampolines = [];

// « h(x, z) » : la hauteur du dessus ; on n'y monte que si l'on est déjà presque à cette hauteur.
export function addSurface(x0, z0, x1, z1, h, step = 0.55) {
  const surface = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h: typeof h === 'function' ? h : () => h, step };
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
    const h = s.h(x, z);
    if (y >= h - s.step && h > top) top = h;
  }
  return top;
}
