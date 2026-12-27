// Le plateau élévateur : tout un manège monte sur des colonnes télescopiques, jusqu'aux nuages.
import { THREE, settings } from '../core.js';
import { paint, glow, box, cyl, ring, put, group, bake, lamps } from './kit.js';
import { PLAINE } from '../layout.js';
import { occupy } from './plaine.js';

// Le verre d'une matière : la même peinture, que l'on traverse du regard.
const glassOf = (pair, cache) => {
  let out = cache.get(pair);
  if (!out) {
    out = {};
    for (const key of ['toon', 'real']) {
      out[key] = pair[key].clone();
      out[key].transparent = true;
      out[key].depthWrite = false;
    }
    cache.set(pair, out);
  }
  return out;
};

// Détache de chaque maillage les grandes faces plates à hauteur de plancher, pour les passer en verre.
function glassFloor(objects, base, k, cache) {
  const meshes = [];
  for (const object of objects) {
    object.updateMatrixWorld(true);
    object.traverse((m) => m.isMesh && !m.isInstancedMesh && m.userData.pair && !m.userData.glass && meshes.push(m));
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  for (const m of meshes) {
    const whole = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const p = whole.attributes.position, floor = [], rest = [];
    for (let i = 0; i + 2 < p.count; i += 3) {
      a.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      b.fromBufferAttribute(p, i + 1).applyMatrix4(m.matrixWorld);
      c.fromBufferAttribute(p, i + 2).applyMatrix4(m.matrixWorld);
      u.subVectors(b, a).cross(v.subVectors(c, a));
      const twice = u.length();
      const flat = twice > 1.4 * k * k && Math.abs(u.y) / twice > 0.92 && (a.y + b.y + c.y) / 3 - base < 1.05 * k;
      (flat ? floor : rest).push(i, i + 1, i + 2);
    }
    if (!floor.length) continue;
    const part = (list) => {
      const out = new THREE.BufferGeometry();
      for (const [name, from] of Object.entries(whole.attributes)) {
        const data = new from.array.constructor(list.length * from.itemSize);
        list.forEach((i, at) => data.set(from.array.subarray(i * from.itemSize, (i + 1) * from.itemSize), at * from.itemSize));
        out.setAttribute(name, new THREE.BufferAttribute(data, from.itemSize, from.normalized));
      }
      return out;
    };
    const pair = glassOf(m.userData.pair, cache);
    const pane = new THREE.Mesh(part(floor), pair[settings.style]);
    pane.userData = { pair, glass: true };
    pane.receiveShadow = true;
    m.geometry = part(rest);
    m.add(pane);
  }
}

export const ALTITUDES = [0, 30, 70, 130, 220];

const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 });

// « raised » : les objets qui montent. « shape » : le plateau, rond { r } ou rectangulaire { w, d }.
export function lifter(parent, { x, z, ry = 0, r, w, d, color = '#7c5cd6', legs, keep, span = r ? r * 2 : Math.max(w, d) }, raised) {
  const at = { x, z }; // le centre du moment : chez lui, ou dans la plaine des géants
  // Le plateau, sous les pieds du manège.
  const plate = group(parent, x, 0, z, ry);
  const slab = paint(color, { rough: 0.45, metal: 0.3 });
  const rim = [];
  if (r) {
    put(plate, ring(r, 0.16, 64), gold(), [0, -0.1, 0]);
    put(plate, ring(r * 0.55, 0.07, 56), gold(), [0, -0.08, 0]);
    for (let i = 0; i < 8; i++) put(plate, box(r * 2, 0.07, 0.09), gold(), [0, -0.09, 0], [0, (i / 8) * Math.PI, 0]);
    const n = Math.round(r * 4);
    for (let i = 0; i < n; i++) rim.push([Math.cos((i / n) * Math.PI * 2) * (r + 0.2), -0.35, Math.sin((i / n) * Math.PI * 2) * (r + 0.2)]);
  } else {
    for (let at = -w / 2 + 4; at < w / 2 - 1; at += 4) put(plate, box(0.09, 0.07, d), gold(), [at, -0.09, 0]);
    for (let at = -d / 2 + 4; at < d / 2 - 1; at += 4) put(plate, box(w, 0.07, 0.09), gold(), [0, -0.09, 0]);
    for (const s of [-1, 1]) {
      put(plate, box(w + 0.3, 0.22, 0.3), gold(), [0, -0.14, (s * d) / 2]);
      put(plate, box(0.3, 0.22, d + 0.3), gold(), [(s * w) / 2, -0.14, 0]);
    }
    for (let i = 0; i <= w / 1.6; i++) for (const s of [-1, 1]) rim.push([-w / 2 + i * 1.6, -0.45, s * (d / 2 + 0.2)]);
    for (let i = 1; i < d / 1.6; i++) for (const s of [-1, 1]) rim.push([s * (w / 2 + 0.2), -0.45, -d / 2 + i * 1.6]);
  }
  bake(plate);
  // La dalle est en verre : plus elle monte, plus on voit à travers. Elle est posée après la fusion
  // des autres pièces, pour garder sa matière à elle.
  const glass = new Map(), pane = glassOf(slab, glass);
  const floor = r ? put(plate, cyl(r, r * 0.82, 0.8, 48), pane, [0, -0.52, 0]) : put(plate, box(w, 0.8, d, 0.2), pane, [0, -0.52, 0]);
  floor.userData.glass = true;
  floor.castShadow = false;
  let split = keep;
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
    names: ALTITUDES.map((h) => (h ? `${h} m` : 'au sol')),
    set(i) { this.level = i; },
    get name() { return ALTITUDES[this.level] ? `${ALTITUDES[this.level]} m` : 'au sol'; },
    next() { this.level = (this.level + 1) % ALTITUDES.length; },
    resize(k) {
      raised.forEach((object, i) => {
        object.position.x = at.x + (made[i].x - x) * k;
        object.position.z = at.z + (made[i].z - z) * k;
        object.scale.copy(made[i].size).multiplyScalar(k);
        heights[i] = bases[i] * k;
        object.position.y = heights[i] + this.y;
      });
      plate.scale.set(k, 1, k);
      ground.scale.set(k, 1, k);
    },
    span,
    get dx() { return at.x - x; },
    get dz() { return at.z - z; },
    move(to) {
      at.x = to?.x ?? x;
      at.z = to?.z ?? z;
      plate.position.set(at.x, plate.position.y, at.z);
      ground.position.set(at.x, 0, at.z);
    },
    // Sans passager, le manège redescend tout seul, et rentre de la plaine des géants.
    update(dt, busy) {
      if (!busy) {
        this.level = 0;
        if (at.x !== x || at.z !== z) this.home?.();
      }
      const goal = ALTITUDES[this.level], before = this.y, gap = goal - this.y;
      // Rapide loin du but, doux à l'arrivée.
      const speed = Math.min(32, Math.max(3, Math.abs(gap) * 0.9));
      this.y += THREE.MathUtils.clamp(gap, -speed * dt, speed * dt);
      this.climb = this.y - before;
      const up = this.y > 0.05;
      plate.visible = ground.visible = up;
      plate.position.y = this.y;
      raised.forEach((object, i) => (object.position.y = heights[i] + this.y));
      if (!up) {
        // De retour au sol, le plancher du manège redevient plein.
        for (const pair of glass.values()) for (const m of [pair.toon, pair.real]) if (m.transparent) (m.transparent = false), (m.opacity = 1), (m.depthWrite = true), (m.needsUpdate = true);
        return;
      }
      if (!split) (split = true), glassFloor(raised, this.y, raised[0]?.scale.x ?? 1, glass);
      const clear = THREE.MathUtils.clamp(this.y / 150, 0, 1);
      for (const [source, pair] of glass) {
        const opacity = source === slab ? 0.5 - 0.38 * clear : 0.62 - 0.42 * clear;
        for (const m of [pair.toon, pair.real]) {
          if (!m.transparent) (m.transparent = true), (m.depthWrite = false), (m.needsUpdate = true);
          m.opacity = opacity;
        }
      }
      for (const { shaft, bands } of columns) {
        shaft.scale.set(thick, Math.max(0.01, this.y - 0.8), thick);
        bands.forEach((band, i) => (band.position.y = ((i + 0.5) / BANDS) * Math.max(0.01, this.y - 0.8)));
      }
    },
  };
  lift.update(0, false);
  return lift;
}

// La taille d'un manège entier : au-delà de ce que sa place permet, il part dans la plaine des géants,
// avec ses passagers.
export function sized(ride, parent) {
  const lift = ride.lift, home = ride.centre?.clone();
  ride.span = lift.span;
  ride.resize = (k) => {
    const far = k * lift.span > Math.max(22, lift.span * 1.15);
    lift.move(far ? PLAINE : null);
    lift.resize(k);
    if (home) ride.centre.set(home.x + lift.dx, home.y, home.z + lift.dz);
    occupy(ride, far, parent);
  };
  lift.home = () => {
    ride.resize(1);
    ride.scale = 1;
    const option = ride.options?.find((o) => o.id === 'taille');
    if (option) option.at = option.usual;
  };
}
