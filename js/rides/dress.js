// Ce qui habille le sol le long des voyages : herbes, buissons, pierres, fleurs… et, selon le pays,
// tentes, sucreries ou rochers de lave. Tout est posé sur le relief réel, jamais sur la voie, dans
// l'eau ni à l'intérieur d'un monument.
import { THREE, mergeGeometries, mat, rng } from '../core.js';

const clean = (list) => mergeGeometries(list.map((g) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const key of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(key)) n.deleteAttribute(key);
  return n;
}));

// Chaque forme tient dans environ un mètre, posée sur y = 0.
const SHAPES = {
  tuft: () => clean([0, 1, 2, 3, 4, 5, 6].map((i) => {
    const a = i * 2.4, r = i ? 0.16 : 0;
    return new THREE.ConeGeometry(0.06, 0.55 + (i % 3) * 0.18, 4).translate(0, 0.3 + (i % 3) * 0.09, 0).rotateZ(-Math.cos(a) * r * 2.4).rotateX(Math.sin(a) * r * 2.4).translate(Math.cos(a) * r, 0, Math.sin(a) * r);
  })),
  bush: () => clean([[0, 0.42, 0, 0.55], [0.45, 0.3, 0.1, 0.4], [-0.4, 0.28, -0.15, 0.42], [0.05, 0.3, 0.42, 0.36], [-0.1, 0.68, 0.05, 0.34]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z))),
  stone: () => clean([[0, 0.2, 0, 0.45], [0.42, 0.1, 0.18, 0.24], [-0.34, 0.08, -0.24, 0.18]].map(([x, y, z, r]) => new THREE.DodecahedronGeometry(r, 0).scale(1, 0.7, 0.9).translate(x, y, z))),
  stems: () => clean([[0, 0], [0.24, 0.1], [-0.2, 0.18], [0.06, -0.26], [-0.18, -0.14]].map(([x, z], i) => new THREE.CylinderGeometry(0.018, 0.022, 0.3 + (i % 3) * 0.08, 4).translate(x, 0.15 + (i % 3) * 0.04, z))),
  petals: () => clean([[0, 0], [0.24, 0.1], [-0.2, 0.18], [0.06, -0.26], [-0.18, -0.14]].map(([x, z], i) => new THREE.IcosahedronGeometry(0.09, 0).scale(1, 0.55, 1).translate(x, 0.33 + (i % 3) * 0.08, z))),
  tent: () => clean([new THREE.ConeGeometry(1.6, 1.4, 4).rotateY(Math.PI / 4).scale(1.3, 1, 1).translate(0, 0.7, 0)]),
  door: () => clean([new THREE.BoxGeometry(0.7, 0.8, 0.1).translate(0, 0.4, 1.02)]),
  drum: () => clean([new THREE.CylinderGeometry(0.34, 0.36, 0.8, 10).translate(0, 0.4, 0), new THREE.CylinderGeometry(0.34, 0.34, 1.1, 10).rotateZ(Math.PI / 2).translate(0.9, 0.34, 0.4)]),
  gumdrop: () => clean([new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.35, 1)]),
  stick: () => clean([new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8).translate(0, 0.85, 0)]),
  lolly: () => clean([new THREE.CylinderGeometry(0.55, 0.55, 0.18, 20).rotateX(Math.PI / 2).translate(0, 2.1, 0)]),
  swirl: () => clean([0.4, 0.24, 0.08].flatMap((r) => [-0.11, 0.11].map((z) => new THREE.TorusGeometry(r, 0.045, 6, 20).translate(0, 2.1, z)))),
  cake: () => clean([new THREE.CylinderGeometry(0.55, 0.4, 0.62, 14).translate(0, 0.31, 0)]),
  cream: () => clean([new THREE.SphereGeometry(0.6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).translate(0, 0.6, 0), new THREE.ConeGeometry(0.22, 0.4, 10).translate(0, 1.18, 0)]),
  cherry: () => clean([new THREE.SphereGeometry(0.14, 10, 8).translate(0, 1.45, 0)]),
  snag: () => clean([
    new THREE.CylinderGeometry(0.09, 0.22, 2.4, 6).translate(0, 1.2, 0),
    new THREE.CylinderGeometry(0.04, 0.08, 1.1, 5).translate(0, 0.55, 0).rotateZ(0.9).translate(0, 1.4, 0),
    new THREE.CylinderGeometry(0.04, 0.08, 0.9, 5).translate(0, 0.45, 0).rotateZ(-1.1).translate(0, 1.8, 0),
    new THREE.CylinderGeometry(0.03, 0.06, 0.7, 5).translate(0, 0.35, 0).rotateX(0.8).translate(0, 2.1, 0),
  ]),
  ember: () => clean([new THREE.CircleGeometry(0.55, 7).rotateX(-Math.PI / 2).scale(1.6, 1, 0.5).translate(0, 0.08, 0), new THREE.CircleGeometry(0.3, 6).rotateX(-Math.PI / 2).translate(0.7, 0.09, 0.35)]),
};

// Les solides et les eaux sous lesquels, ou dans lesquels, on ne sème rien.
function blockers(w) {
  w.scene.updateMatrixWorld(true);
  const list = [];
  w.scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !(o.userData.solid || o.userData.water)) return;
    list.push({ o, box: new THREE.Box3().setFromObject(o) });
  });
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  return (p) => list.some(({ o, box }) => {
    if (p.x < box.min.x || p.x > box.max.x || p.z < box.min.z || p.z > box.max.z || box.max.y < p.y - 0.2) return false;
    ray.set(from.set(p.x, Math.min(box.max.y, p.y + 40) + 1, p.z), down);
    const hit = ray.intersectObject(o, false)[0];
    if (!hit) return false;
    return o.userData.water ? hit.point.y > p.y - 0.1 : hit.point.y > p.y + 0.35;
  });
}

// « kinds » : [forme, couleurs, combien, { near, far, size: [min, max], sink, from, to, glow, ry }].
// Deux formes liées (tige et fleur, bâton et sucette) se donnent par un tableau de formes : la
// première prend les couleurs « base », les suivantes les couleurs indiquées, sauf celles données
// avec leur propre couleur, par [forme, couleur]. « height » remplace au besoin le relief du monde.
export function dress(w, kinds, { seed = 5, avoid = null, height = null } = {}) {
  const r = rng(seed);
  const pick = (list) => list[Math.floor(r() * list.length)];
  const blocked = blockers(w);
  for (const [shape, colors, count, o = {}] of kinds) {
    const { near = 4, far = 45, size = [0.7, 1.4], sink = 0.06, from, to, base = '#5a8a34', glow = 0, gap = 2.6 } = o;
    const spots = w.along(count, { from, to, near, far, gap, tries: 3 });
    if (height) for (const p of spots) p.y = height(p.x, p.z);
    const free = spots.filter((p) => !avoid?.(p) && !blocked(p));
    const items = free.map((p) => ({ x: p.x, y: p.y - sink, z: p.z, ry: o.ry ?? r() * 6.3, s: size[0] + r() * (size[1] - size[0]), c: pick(colors) }));
    if (!items.length) continue;
    const pair = mat('#ffffff', { realColor: '#ffffff', rough: 0.9, ...(glow ? { glow: [glow, glow], emissive: colors[0] } : {}) });
    const [first, ...others] = Array.isArray(shape) ? shape : [shape];
    w.scatter(SHAPES[first](), pair, others.length ? items.map((p) => ({ ...p, c: base })) : items, { cast: false, sector: 120 });
    for (const next of others) {
      const [name, color] = Array.isArray(next) ? next : [next];
      w.scatter(SHAPES[name](), pair, color ? items.map((p) => ({ ...p, c: color })) : items, { cast: false, sector: 120 });
    }
  }
}
