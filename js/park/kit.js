// Briques de la fête foraine : matières partagées, formes courantes et soudure des pièces immobiles.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, mesh, settings, canvasTexture } from '../core.js';
import { stripes } from '../stands/kit.js';
import { chasing, rippling } from '../fx/common.js';
import { neonSign } from '../fx/signs.js';

const cache = new Map();
const shared = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};
// Une matière par couleur : les pièces de même couleur se soudent ensemble.
export const paint = (color, o = {}) => shared(color + JSON.stringify(o), () => {
  const pair = mat(color, o);
  if (!o.glow && !o.map && !o.vertexColors) pair.plain = { rough: o.rough ?? 0.72, metal: o.metal ?? 0, side: o.side };
  return pair;
});
// Les peintures unies d'un même aspect (mat, brillant, métal) partagent une seule matière,
// la couleur étant alors portée par les sommets.
const family = ({ rough, metal, side }) => {
  const gloss = rough < 0.3, metallic = metal >= 0.5;
  return shared(`famille${gloss}${metallic}${side}`, () => mat('#ffffff', {
    vertexColors: true, realColor: '#d8d8d8', rough: gloss ? 0.18 : 0.66, metal: metallic ? 0.75 : 0, ...(side === undefined ? {} : { side }),
  }));
};
export const glow = (color, day = 0.6, dusk = 2) => paint(color, { glow: [day, dusk] });
// La matière commune à tous les chromes soudés : les miroirs du carrousel la partagent.
export const gleam = () => family({ rough: 0.18, metal: 0.8 });
// La toile ondule au vent (32).
export const cloth = (a, b, count = 12) => shared(`toile${a}${b}${count}`, () => rippling(mat('#ffffff', { map: stripes(a, b, count), rough: 0.9, side: THREE.DoubleSide })));
// Une toile découpée assez finement pour plier.
export const sheet = (w, h) => new THREE.PlaneGeometry(w, h, Math.ceil(w * 4), Math.ceil(h * 4));

// Les mêmes caisses reviennent des milliers de fois : on les recopie au lieu de les recalculer.
const boxes = new Map();
export const box = (w, h, d, r = 0.06) => {
  const radius = Math.min(r, w / 2.2, h / 2.2, d / 2.2), key = `${w},${h},${d},${radius}`;
  let model = boxes.get(key);
  if (!model) boxes.set(key, (model = new RoundedBoxGeometry(w, h, d, 2, radius)));
  return new THREE.BufferGeometry().copy(model);
};
export const cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
export const ball = (r, w = r < 0.16 ? 9 : 14, h = r < 0.16 ? 6 : 10) => new THREE.SphereGeometry(r, w, h);
export const cone = (r, h, n = 16) => new THREE.ConeGeometry(r, h, n);
export const ring = (r, t, n = 40) => new THREE.TorusGeometry(r, t, 8, n).rotateX(Math.PI / 2);

export const put = (parent, geo, pair, pos, rot, scale) => mesh(geo, pair, { parent, pos, rot, scale });
export function group(parent, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}
// Barre ronde d'un point à un autre.
const UP = new THREE.Vector3(0, 1, 0);
export function beam(parent, a, b, radius, pair, sides = 8) {
  const from = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(from);
  const m = put(parent, cyl(radius, radius, d.length(), sides), pair, [from.x + d.x / 2, from.y + d.y / 2, from.z + d.z / 2]);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}

// Soude toutes les pièces immobiles d'un groupe, une seule forme par matière.
export function bake(root, { cast = true } = {}) {
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert(), local = new THREE.Matrix4();
  const sets = new Map(), used = [];
  root.traverse((m) => {
    // Un contour de dessin animé (enfant sans matière propre) disparaît avec sa pièce.
    if (!m.isMesh || m.isInstancedMesh || !m.userData.pair || m.children.some((c) => c.userData.pair)) return;
    const own = m.userData.pair, pair = own.plain ? family(own.plain) : own;
    if (!sets.has(pair)) sets.set(pair, []);
    local.multiplyMatrices(back, m.matrixWorld);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    if (own.plain) {
      const { r, g: green, b } = own.toon.color;
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) colors.set([r, green, b], i);
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    sets.get(pair).push(g.applyMatrix4(local));
    used.push(m);
  });
  for (const m of used) m.removeFromParent();
  for (const [pair, parts] of sets) {
    // La soudure exige les mêmes attributs partout : on ne garde que ceux qu'ils ont en commun.
    const names = Object.keys(parts[0].attributes).filter((name) => parts.every((g) => g.attributes[name]));
    for (const g of parts) for (const name of Object.keys(g.attributes)) if (!names.includes(name)) g.deleteAttribute(name);
    const one = new THREE.Mesh(mergeGeometries(parts), pair[settings.style]);
    one.userData.pair = pair;
    one.castShadow = cast;
    one.receiveShadow = true;
    parts.forEach((g) => g.dispose());
    root.add(one);
  }
  return root;
}

// La même soudure, quartier par quartier : ce qui est hors de la vue n'est alors pas dessiné.
export function bakeByArea(root, size = 70) {
  root.updateMatrixWorld(true);
  const areas = new Map(), box3 = new THREE.Box3(), mid = new THREE.Vector3();
  for (const child of [...root.children]) {
    box3.setFromObject(child);
    if (box3.isEmpty()) continue;
    box3.getCenter(mid);
    const key = `${Math.round(mid.x / size)},${Math.round(mid.z / size)}`;
    let area = areas.get(key);
    if (!area) {
      areas.set(key, (area = new THREE.Group()));
      root.add(area);
    }
    area.add(child);
  }
  for (const area of areas.values()) bake(area);
  return root;
}

// Un panneau peint le jour, au néon le soir : voir fx/signs.js.
export const board = (text, color, width = 4.2, height = 0.95) => neonSign(text, color, width, height);

// Des centaines d'ampoules en un seul dessin par couleur.
export function lamps(parent, points, colors = ['#fff1a8', '#ff8ab8', '#8fe0ff'], radius = 0.09) {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const dummy = new THREE.Object3D();
  colors.forEach((color, k) => {
    const mine = points.filter((_, i) => i % colors.length === k);
    if (!mine.length) return;
    const pair = chasing(paint(color, { glow: [0.55, 2.4], chase: 1 }));
    const im = new THREE.InstancedMesh(geo, pair[settings.style], mine.length);
    im.userData.pair = pair;
    mine.forEach((p, i) => {
      dummy.position.set(...p);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.computeBoundingSphere();
    parent.add(im);
  });
}
// Les points d'une guirlande qui pend entre deux attaches.
export const swag = (a, b, count, sag = 0.4) => Array.from({ length: count }, (_, i) => {
  const t = (i + 0.5) / count;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t];
});
