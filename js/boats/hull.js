// Coques de bateaux : de vraies formes galbées, lissées section par section.
import { THREE, RoundedBoxGeometry, mat, mesh, canvasTexture } from '../core.js';

// z va de la poupe (-L/2) à la proue (+L/2). « sheer » relève les extrémités.
export function hull({ length = 5, width = 2, depth = 0.7, bow = 0.55, stern = 0.3, pointBow = 2.2, pointStern = 2.6, sternWidth = 0.35, inner = 0.09 }) {
  const n = 40, m = 12;
  const half = (t) => {
    const k = t * 2 - 1; // -1 poupe, +1 proue
    const p = k > 0 ? pointBow : pointStern;
    const end = k > 0 ? 0 : sternWidth;
    return (width / 2) * (end + (1 - end) * Math.pow(1 - Math.pow(Math.abs(k), p), 0.75));
  };
  const lift = (t) => {
    const k = t * 2 - 1;
    return Math.pow(Math.abs(k), 2.6) * (k > 0 ? bow : stern);
  };
  // Chaque section : une courbe qui va d'un plat-bord à l'autre en passant sous la quille.
  const shell = (shrink, floor) => {
    const pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const w = Math.max(0, half(t) - shrink);
      const top = depth + lift(t);
      const keel = floor + lift(t) * 0.55;
      for (let j = 0; j <= m * 2; j++) {
        const a = (j / (m * 2)) * Math.PI; // 0 : bord droit, π/2 : quille, π : bord gauche
        const c = Math.cos(a), s = Math.sin(a);
        pos.push(Math.sign(c) * Math.pow(Math.abs(c), 0.55) * w, top - Math.pow(s, 0.8) * (top - keel), (t - 0.5) * (length - shrink * 2.4));
        if (i < n && j < m * 2) {
          const p0 = i * (m * 2 + 1) + j, q0 = p0 + m * 2 + 1;
          idx.push(p0, q0, p0 + 1, p0 + 1, q0, q0 + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uv = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m * 2; j++) uv.push(i / n, j / (m * 2));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const rail = (side, y = 0, out = 0) => new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    return new THREE.Vector3(side * (half(t) + out), depth + lift(t) + y, (t - 0.5) * length);
  }));
  return { outside: shell(0, 0), inside: shell(inner, inner), rail, half, lift, depth, length };
}

// Bois à lames : des bandes avec leurs veines.
export function planks(base, seam, count = 9) {
  return canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i <= count; i++) {
      const y = (i / count) * h;
      g.fillStyle = seam;
      g.fillRect(0, y - 1.5, w, 3);
      for (let k = 0; k < 26; k++) {
        g.fillStyle = `rgba(${k % 2 ? '255,255,255' : '60,30,10'},0.1)`;
        g.fillRect((k * 97 + i * 53) % w, y + 4 + ((k * 7) % (h / count - 8)), 30 + ((k * 13) % 80), 2);
      }
    }
  });
}

// Coque complète : extérieur peint, intérieur et fond en bois, plats-bords arrondis.
export function addHull(group, shape, { paint, inside = '#b97f4c', trim = '#ffd257', trimMetal = 0.5, floorY = 0.22, map = null, outline = 0.03 } = {}) {
  const h = hull(shape);
  const skin = mat(paint, { rough: 0.35, side: THREE.DoubleSide, map, realColor: paint });
  const wood = mat('#ffffff', { map: planks(inside, '#6d4526'), realColor: '#c9b8a8', rough: 0.7, side: THREE.DoubleSide });
  mesh(h.outside, skin, { parent: group, outline });
  mesh(h.inside, wood, { parent: group });
  const gold = mat(trim, { rough: 0.3, metal: trimMetal });
  for (const s of [-1, 1]) {
    mesh(new THREE.TubeGeometry(h.rail(s), 60, 0.07, 8), gold, { parent: group });
    mesh(new THREE.TubeGeometry(h.rail(s, -h.depth * 0.34, 0.012), 60, 0.028, 6), gold, { parent: group, cast: false });
  }
  // Plancher : suit la forme de la coque.
  const floor = new THREE.Shape();
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = 0.1 + (i / n) * 0.8;
    const p = [h.half(t) * 0.72, -(t - 0.5) * h.length];
    if (i) floor.lineTo(...p);
    else floor.moveTo(...p);
  }
  for (let i = n; i >= 0; i--) {
    const t = 0.1 + (i / n) * 0.8;
    floor.lineTo(-h.half(t) * 0.72, -(t - 0.5) * h.length);
  }
  const deck = new THREE.ShapeGeometry(floor).rotateX(-Math.PI / 2);
  const uv = deck.attributes.uv, p = deck.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getZ(i) / 3, p.getX(i) / 2);
  mesh(deck, wood, { parent: group, pos: [0, floorY, 0] });
  return h;
}

// Banc avec son coussin.
export function bench(group, z, width, { y = 0.46, cushion = '#e2475f', wood = '#a86c3c' } = {}) {
  mesh(new RoundedBoxGeometry(width, 0.09, 0.46, 2, 0.03), mat(wood, { rough: 0.6 }), { parent: group, pos: [0, y, z] });
  if (cushion) mesh(new RoundedBoxGeometry(width * 0.72, 0.1, 0.4, 3, 0.05), mat(cushion, { rough: 0.85 }), { parent: group, pos: [0, y + 0.08, z] });
}

export function tube(group, points, radius, pair, o = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return mesh(new THREE.TubeGeometry(curve, Math.max(8, points.length * 8), radius, o.sides ?? 7), pair, { parent: group, ...o });
}
