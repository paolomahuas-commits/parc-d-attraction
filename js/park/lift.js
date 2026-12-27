// Le plateau élévateur : tout un manège monte sur des colonnes télescopiques, jusqu'aux nuages.
import { THREE } from '../core.js';
import { paint, glow, box, cyl, ring, put, group, bake, lamps } from './kit.js';

export const ALTITUDES = [0, 30, 70, 130, 220];

const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 });

// « raised » : les objets qui montent. « shape » : le plateau, rond { r } ou rectangulaire { w, d }.
export function lifter(parent, { x, z, ry = 0, r, w, d, color = '#7c5cd6', legs }, raised) {
  // Le plateau, sous les pieds du manège.
  const plate = group(parent, x, 0, z, ry);
  const slab = paint(color, { rough: 0.45, metal: 0.3 });
  const rim = [];
  if (r) {
    put(plate, cyl(r, r * 0.82, 0.8, 48), slab, [0, -0.45, 0]);
    put(plate, ring(r, 0.16, 64), gold(), [0, -0.1, 0]);
    const n = Math.round(r * 4);
    for (let i = 0; i < n; i++) rim.push([Math.cos((i / n) * Math.PI * 2) * (r + 0.2), -0.35, Math.sin((i / n) * Math.PI * 2) * (r + 0.2)]);
  } else {
    put(plate, box(w, 0.8, d, 0.2), slab, [0, -0.45, 0]);
    for (const s of [-1, 1]) {
      put(plate, box(w + 0.3, 0.22, 0.3), gold(), [0, -0.14, (s * d) / 2]);
      put(plate, box(0.3, 0.22, d + 0.3), gold(), [(s * w) / 2, -0.14, 0]);
    }
    for (let i = 0; i <= w / 1.6; i++) for (const s of [-1, 1]) rim.push([-w / 2 + i * 1.6, -0.45, s * (d / 2 + 0.2)]);
    for (let i = 1; i < d / 1.6; i++) for (const s of [-1, 1]) rim.push([s * (w / 2 + 0.2), -0.45, -d / 2 + i * 1.6]);
  }
  bake(plate);
  lamps(plate, rim);

  // Les colonnes restent plantées au sol et s'allongent avec la hauteur.
  const ground = group(parent, x, 0, z, ry);
  const size = r ?? Math.min(w, d) / 2;
  const thick = THREE.MathUtils.clamp(size * 0.17, 0.9, 3.2);
  const places = legs ?? (w > 20 ? [[-w * 0.3, -d * 0.28], [w * 0.3, -d * 0.28], [-w * 0.3, d * 0.28], [w * 0.3, d * 0.28]] : [[0, 0]]);
  const BANDS = 12;
  const columns = places.map(([px, pz]) => {
    const shaft = put(ground, cyl(1, 1, 1, 20).translate(0, 0.5, 0), paint('#e8e4f2', { rough: 0.35, metal: 0.5 }), [px, 0, pz]);
    const bands = Array.from({ length: BANDS }, (_, i) => put(ground, ring(thick * 1.12, thick * 0.09, 28), i % 2 ? gold() : glow(i % 4 ? '#8fe0ff' : '#ff8ab8', 0.6, 2.4), [px, 0, pz]));
    return { shaft, bands };
  });
  // La taille du manège : tout ce qui monte, et le plateau, grandissent autour du centre.
  const made = raised.map((o) => ({ x: o.position.x, z: o.position.z, size: o.scale.clone() }));
  const bases = raised.map((object) => object.position.y);
  const heights = [...bases];

  const lift = {
    level: 0, y: 0, climb: 0,
    get name() { return ALTITUDES[this.level] ? `${ALTITUDES[this.level]} m` : 'au sol'; },
    next() { this.level = (this.level + 1) % ALTITUDES.length; },
    resize(k) {
      raised.forEach((object, i) => {
        object.position.x = x + (made[i].x - x) * k;
        object.position.z = z + (made[i].z - z) * k;
        object.scale.copy(made[i].size).multiplyScalar(k);
        heights[i] = bases[i] * k;
        object.position.y = heights[i] + this.y;
      });
      plate.scale.set(k, 1, k);
      ground.scale.set(k, 1, k);
    },
    // Sans passager, le manège redescend tout seul.
    update(dt, busy) {
      if (!busy) this.level = 0;
      const goal = ALTITUDES[this.level], before = this.y, gap = goal - this.y;
      // Rapide loin du but, doux à l'arrivée.
      const speed = Math.min(32, Math.max(3, Math.abs(gap) * 0.9));
      this.y += THREE.MathUtils.clamp(gap, -speed * dt, speed * dt);
      this.climb = this.y - before;
      const up = this.y > 0.05;
      plate.visible = ground.visible = up;
      plate.position.y = this.y;
      raised.forEach((object, i) => (object.position.y = heights[i] + this.y));
      if (!up) return;
      for (const { shaft, bands } of columns) {
        shaft.scale.set(thick, Math.max(0.01, this.y - 0.8), thick);
        bands.forEach((band, i) => (band.position.y = ((i + 0.5) / BANDS) * Math.max(0.01, this.y - 0.8)));
      }
    },
  };
  lift.update(0, false);
  return lift;
}
