// Les trains costumés : chaque voyage a le sien (oiseau doré, sous-marin, fusée, tricératops, traîneau, locomotive, bolide, dragon).
import { THREE, RoundedBoxGeometry, mergeGeometries, mat as newMat, mesh, settings } from '../core.js';

// Une matière par couleur et par train : les pièces identiques peuvent ainsi être soudées.
let palette = new Map();
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!palette.has(key)) palette.set(key, newMat(color, o));
  return palette.get(key);
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 20, 14).scale(sx, sy, sz);
const cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
const box = (x, y, z, r = 0.05) => new RoundedBoxGeometry(x, y, z, 2, Math.min(r, x / 2.1, y / 2.1, z / 2.1));
const gold = () => mat('#ffc531', { rough: 0.25, metal: 0.75 });
const chrome = () => mat('#dfe4ee', { rough: 0.18, metal: 0.9 });
const dark = () => mat('#22202c', { rough: 0.5, metal: 0.4 });
const lamp = (color, glow = [1, 2.6]) => mat(color, { glow });

const add = (parent, geo, pair, pos, rot, outline = 0) => mesh(geo, pair, { parent, pos, rot, outline });
const tube = (parent, points, radius, pair, sides = 8) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), points.length * 8, radius, sides), pair, { parent });
const pivot = (parent, x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};

// Les yeux d'une tête : blanc brillant et pupille.
function eyes(parent, x, y, z, r = 0.14, iris = '#20183a') {
  for (const s of [-1, 1]) {
    add(parent, ball(r), mat('#ffffff', { rough: 0.15 }), [s * x, y, z]);
    add(parent, ball(r * 0.58), mat(iris, { rough: 0.1 }), [s * (x + r * 0.18), y, z + r * 0.68]);
    add(parent, ball(r * 0.16), lamp('#ffffff', [0.7, 1.4]), [s * (x + r * 0.3), y + r * 0.3, z + r * 1.18]);
  }
}

// Une aile à membrane (dragon) ou à plumes (oiseau), qui bat.
function wing(parent, side, { feathers = null, skin = null, bone = null, y = 0.82, z = 0 }) {
  const root = pivot(parent, side * 0.76, y, z);
  if (feathers) {
    for (let i = 0; i < 7; i++) {
      const long = 1.55 - i * 0.13;
      add(root, ball(1, long / 2, 0.045, 0.17 - i * 0.008), feathers[i < 4 ? 0 : 1], [side * long * 0.44, 0.02 * i, 0.55 - i * 0.2], [0, side * (0.12 + i * 0.09), side * 0.06]);
    }
  } else {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.45);
    shape.quadraticCurveTo(0.9, 0.85, 1.85, 0.55);
    shape.quadraticCurveTo(1.45, 0.25, 1.5, -0.15);
    shape.quadraticCurveTo(1.1, 0.05, 0.95, -0.42);
    shape.quadraticCurveTo(0.6, -0.18, 0.35, -0.55);
    shape.lineTo(0, -0.35);
    const membrane = new THREE.ShapeGeometry(shape, 10).rotateX(Math.PI / 2).scale(side, 1, 1);
    add(root, membrane, skin, [0, 0, 0]);
    tube(root, [[0, 0, 0.45], [side * 0.9, 0.12, 0.72], [side * 1.85, 0, 0.55]], 0.055, bone, 7);
    for (const [x, zz] of [[1.5, -0.15], [0.95, -0.42]]) tube(root, [[side * 0.85, 0.08, 0.66], [side * x, 0, zz]], 0.026, bone, 5);
  }
  return root;
}

// ---------- Les huit costumes ----------
// Chacun habille le wagon numéro k et rend la liste de ses mouvements.
const DRESS = {
  // L'oiseau d'or qui survole les nuages.
  oiseau(g, k, head, tail) {
    const white = mat('#ffffff', { rough: 0.4 }), blue = mat('#8fd0ff', { rough: 0.35 });
    const moves = [];
    const wings = [-1, 1].map((s) => wing(g, s, { feathers: [white, k % 2 ? blue : gold()], z: -0.1 }));
    moves.push((t) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.12 + Math.sin(t * 3.2 - k * 0.55) * 0.34); }));
    for (const s of [-1, 1]) tube(g, [[s * 0.8, 0.45, -0.95], [s * 0.86, 0.62, 0], [s * 0.8, 0.45, 0.95]], 0.045, gold());
    if (head) {
      tube(g, [[0, 0.45, 0.95], [0, 0.55, 1.45], [0, 0.95, 1.72]], 0.26, white, 12);
      add(g, ball(0.34, 0.95, 0.95, 1.05), white, [0, 1.02, 1.85], null, 0.025);
      add(g, cone(0.14, 0.55).rotateX(Math.PI / 2), mat('#ff9a2a', { rough: 0.3 }), [0, 0.95, 2.34]);
      eyes(g, 0.19, 1.1, 2.04, 0.1, '#1a3a7a');
      for (let i = -1; i <= 1; i++) add(g, ball(1, 0.04, 0.24, 0.07), gold(), [i * 0.09, 1.42 - Math.abs(i) * 0.05, 1.68], [-0.6, 0, -i * 0.4]);
    }
    if (tail) for (let i = -3; i <= 3; i++) add(g, ball(1, 0.11, 0.035, 0.72), i % 2 ? gold() : white, [i * 0.19, 0.78 + Math.abs(i) * -0.03 + 0.12, -1.55], [0.45, i * -0.17, 0]);
    return moves;
  },

  // Le sous-marin jaune.
  sousmarin(g, k, head, tail) {
    const yellow = mat('#ffc531', { rough: 0.3, metal: 0.3 }), glass = mat('#8fe8ff', { rough: 0.05, metal: 0.4, glow: [0.45, 1.6] });
    const moves = [];
    for (const s of [-1, 1]) {
      for (const z of [-0.5, 0.5]) {
        add(g, new THREE.TorusGeometry(0.23, 0.055, 10, 24).rotateY(Math.PI / 2), chrome(), [s * 0.8, 0.52, z]);
        add(g, ball(0.2, 0.35, 1, 1), glass, [s * 0.79, 0.52, z]);
        for (let i = 0; i < 6; i++) add(g, ball(0.028), dark(), [s * 0.855, 0.52 + Math.sin(i) * 0.23, z + Math.cos(i) * 0.23]);
      }
      tube(g, [[s * 0.82, 0.18, -0.98], [s * 0.82, 0.18, 0.98]], 0.075, mat('#ff7a45', { rough: 0.35 }));
    }
    if (head) {
      add(g, ball(0.7, 1.08, 0.66, 0.95), yellow, [0, 0.42, 1.08], null, 0.035);
      add(g, ball(0.32, 1, 1, 0.55), glass, [0, 0.46, 1.68]);
      add(g, new THREE.TorusGeometry(0.33, 0.06, 10, 30), chrome(), [0, 0.46, 1.77]);
      for (const s of [-1, 1]) {
        add(g, cyl(0.13, 0.17, 0.3).rotateX(Math.PI / 2), chrome(), [s * 0.55, 0.3, 1.6]);
        add(g, ball(0.11), lamp('#fff6c0'), [s * 0.55, 0.3, 1.76]);
      }
    }
    if (k === 1) {
      tube(g, [[-0.68, 0.8, -0.75], [-0.68, 2.25, -0.75], [-0.68, 2.4, -0.55]], 0.065, chrome(), 10);
      add(g, cyl(0.095, 0.095, 0.14).rotateX(Math.PI / 2), dark(), [-0.68, 2.4, -0.5]);
    }
    if (tail) {
      add(g, ball(0.55, 1.05, 0.85, 1), yellow, [0, 0.52, -1.0], null, 0.03);
      const prop = pivot(g, 0, 0.55, -1.72);
      add(prop, ball(0.14, 1, 1, 1.3), chrome(), [0, 0, 0]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        add(prop, ball(1, 0.13, 0.42, 0.04), mat('#ff7a45', { rough: 0.3, metal: 0.4 }), [-Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0], [0, 0.45, a]);
      }
      for (const s of [-1, 1]) add(g, ball(1, 0.04, 0.45, 0.32), mat('#12b5a5'), [s * 0.45, 0.9, -1.25], [-0.4, 0, -s * 0.55]);
      moves.push((t, v) => { prop.rotation.z = t * (4 + v * 0.6); });
    }
    return moves;
  },

  // La fusée.
  fusee(g, k, head, tail) {
    const white = mat('#f4f6ff', { rough: 0.2, metal: 0.45 }), red = mat('#ff4f5a', { rough: 0.3, metal: 0.3 });
    const moves = [];
    for (const s of [-1, 1]) {
      add(g, cyl(0.17, 0.17, 1.55, 14).rotateX(Math.PI / 2), white, [s * 0.98, 0.42, 0]);
      add(g, cone(0.17, 0.4).rotateX(Math.PI / 2), red, [s * 0.98, 0.42, 0.97]);
      add(g, new THREE.TorusGeometry(0.175, 0.03, 8, 20), red, [s * 0.98, 0.42, 0.3]);
      add(g, cyl(0.12, 0.17, 0.16).rotateX(Math.PI / 2), dark(), [s * 0.98, 0.42, -0.84]);
      add(g, ball(0.07), lamp(k % 2 ? '#4ad9ff' : '#c46cff'), [s * 0.82, 0.78, 0.75]);
    }
    if (head) {
      add(g, ball(0.7, 1.05, 0.58, 0.62), white, [0, 0.42, 1.02], null, 0.03);
      add(g, cone(0.6, 1.35, 28).rotateX(Math.PI / 2).scale(1, 0.72, 1), red, [0, 0.52, 1.95], null, 0.035);
      add(g, new THREE.TorusGeometry(0.6, 0.05, 8, 32).scale(1, 0.72, 1), chrome(), [0, 0.52, 1.3]);
      add(g, ball(0.09), lamp('#fff6c0'), [0, 0.52, 2.64]);
    }
    if (tail) {
      for (const [x, y, rz] of [[0, 1.0, 0], [-0.8, 0.45, Math.PI / 2], [0.8, 0.45, -Math.PI / 2]]) {
        const fin = new THREE.Shape();
        fin.moveTo(-0.45, 0);
        fin.lineTo(0.35, 0);
        fin.lineTo(-0.55, 0.85);
        fin.lineTo(-0.75, 0.85);
        add(g, new THREE.ExtrudeGeometry(fin, { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045).rotateY(-Math.PI / 2), red, [x, y, -0.85], [0, 0, rz]);
      }
      const flames = [-0.42, 0.42].map((x) => {
        add(g, cyl(0.2, 0.28, 0.34, 18).rotateX(Math.PI / 2), dark(), [x, 0.45, -1.18]);
        const f = pivot(g, x, 0.45, -1.35);
        add(f, cone(0.22, 1.2, 16).rotateX(-Math.PI / 2).translate(0, 0, -0.6), lamp('#ff8a2a', [2, 3]), [0, 0, 0]);
        add(f, cone(0.12, 0.7, 12).rotateX(-Math.PI / 2).translate(0, 0, -0.35), lamp('#fff2a0', [2.4, 3.2]), [0, 0, -0.02]);
        return f;
      });
      moves.push((t, v) => flames.forEach((f, i) => f.scale.set(1, 1, 0.55 + Math.min(1.1, v * 0.05) + Math.sin(t * 31 + i * 2) * 0.16)));
    }
    return moves;
  },

  // Le tricératops.
  triceratops(g, k, head, tail) {
    const skin = mat('#5f9a3c', { rough: 0.75 }), belly = mat('#d8c878', { rough: 0.8 }), horn = mat('#f4ead0', { rough: 0.4 });
    const moves = [];
    for (const s of [-1, 1]) {
      add(g, ball(1, 0.17, 0.33, 1.0), skin, [s * 0.8, 0.52, 0]);
      for (let i = 0; i < 6; i++) add(g, ball(0.055, 0.7, 1, 1), belly, [s * 0.965, 0.5 + Math.sin(i * 2.3) * 0.13, -0.7 + i * 0.28]);
      // Les pattes battent le rail en rythme.
      for (const z of [-0.62, 0.62]) {
        const leg = pivot(g, s * 0.94, 0.42, z);
        add(leg, cyl(0.15, 0.12, 0.45, 10).translate(0, -0.18, 0), skin, [0, 0, 0]);
        add(leg, ball(0.15, 1.1, 0.55, 1.25), belly, [0, -0.42, 0.04]);
        moves.push((t, v) => { leg.rotation.x = Math.sin(t * Math.min(14, 2 + v) + z * 4 + s + k) * 0.45; });
      }
    }
    for (const z of [-0.55, 0.05, 0.65]) for (const s of [-1, 1]) add(g, cone(0.12, 0.34, 4).scale(0.45, 1, 1), mat('#e8803a', { rough: 0.6 }), [s * 0.77, 0.95, z], [0, 0, -s * 0.45]);
    if (head) {
      const neck = pivot(g, 0, 0.36, 1.05);
      neck.scale.setScalar(0.88);
      add(neck, ball(0.5, 1, 0.85, 1), skin, [0, 0, 0.35], null, 0.03);
      add(neck, cyl(0.78, 0.66, 0.16, 26).rotateX(Math.PI / 2 - 0.35).scale(1, 0.85, 1), skin, [0, 0.22, 0.12], null, 0.03);
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        add(neck, cone(0.085, 0.22, 8), horn, [Math.cos(a) * 0.79, 0.22 + Math.sin(a) * 0.62, 0.06 - Math.sin(a) * 0.2], [-0.35 * Math.sin(a), 0, a - Math.PI / 2]);
      }
      add(neck, ball(0.36, 0.95, 0.8, 1.35), skin, [0, -0.05, 0.85], null, 0.025);
      add(neck, cone(0.17, 0.34, 8).rotateX(Math.PI / 2 + 0.25), mat('#c8a860', { rough: 0.5 }), [0, -0.15, 1.38]);
      for (const s of [-1, 1]) add(neck, cone(0.095, 0.82, 10).translate(0, 0.41, 0), horn, [s * 0.22, 0.16, 0.82], [1.0, 0, -s * 0.18], 0.018);
      add(neck, cone(0.08, 0.34, 8).translate(0, 0.17, 0), horn, [0, 0.06, 1.24], [0.55, 0, 0]);
      eyes(neck, 0.27, 0.08, 0.98, 0.09, '#3a2408');
      moves.push((t) => { neck.rotation.x = Math.sin(t * 2.1) * 0.06; neck.rotation.y = Math.sin(t * 0.9) * 0.1; });
    }
    if (tail) {
      const end = pivot(g, 0, 0.5, -1.0);
      tube(end, [[0, 0, 0], [0, 0.05, -0.6], [0, 0.25, -1.15]], 0.24, skin, 10);
      add(end, cone(0.2, 0.75, 10).rotateX(-Math.PI / 2 + 0.55), skin, [0, 0.48, -1.45]);
      moves.push((t) => { end.rotation.y = Math.sin(t * 2.6) * 0.3; });
    }
    return moves;
  },

  // Le traîneau et ses rennes.
  traineau(g, k, head, tail) {
    const red = mat('#c8202c', { rough: 0.3, metal: 0.2 }), fur = mat('#a86a3c', { rough: 0.9 }), cream = mat('#f4e0c0', { rough: 0.9 }), green = mat('#2f8a4a', { rough: 0.5 });
    const moves = [];
    for (const s of [-1, 1]) {
      tube(g, [[s * 0.86, 0.02, -1.05], [s * 0.86, -0.06, 0.55], [s * 0.86, 0.02, 0.95], [s * 0.86, 0.34, 1.12], [s * 0.86, 0.56, 0.96]], 0.055, gold(), 8);
      for (const z of [-0.6, 0.45]) tube(g, [[s * 0.86, -0.03, z], [s * 0.78, 0.35, z]], 0.035, gold(), 6);
      tube(g, [[s * 0.8, 0.86, -0.98], [s * 0.84, 0.66, -0.3], [s * 0.82, 0.62, 0.4], [s * 0.8, 0.84, 0.98]], 0.06, gold(), 8);
      for (let i = 0; i < 5; i++) add(g, ball(0.05), lamp(['#ff3a3a', '#3aff7a', '#ffd23a'][(i + k) % 3], [0.8, 2.6]), [s * 0.83, 0.5 + Math.sin(i * 1.6) * 0.05, -0.75 + i * 0.37]);
      add(g, ball(0.11), gold(), [s * 0.86, 0.56, 0.96]);
    }
    if (head) {
      [2.05, 3.55].forEach((z, row) => {
        for (const s of [-1, 1]) {
          const deer = pivot(g, s * 0.42, 0.18, z);
          add(deer, ball(1, 0.19, 0.21, 0.4), fur, [0, 0.45, 0]);
          add(deer, ball(1, 0.15, 0.13, 0.3), cream, [0, 0.36, 0.05]);
          tube(deer, [[0, 0.52, 0.28], [0, 0.76, 0.46]], 0.085, fur, 8);
          add(deer, ball(1, 0.12, 0.12, 0.19), fur, [0, 0.84, 0.55]);
          add(deer, ball(0.05), row && s > 0 ? lamp('#ff2a2a', [1.8, 3]) : dark(), [0, 0.82, 0.75]);
          for (const e of [-1, 1]) {
            add(deer, ball(0.028), dark(), [e * 0.09, 0.9, 0.62]);
            add(deer, cone(0.045, 0.15, 6), fur, [e * 0.12, 0.96, 0.46], [0, 0, -e * 0.8]);
            tube(deer, [[e * 0.06, 0.94, 0.5], [e * 0.17, 1.14, 0.42], [e * 0.15, 1.3, 0.54]], 0.02, cream, 5);
            tube(deer, [[e * 0.16, 1.12, 0.43], [e * 0.29, 1.2, 0.33]], 0.016, cream, 5);
          }
          const legs = [[-0.1, 0.22], [0.1, 0.22], [-0.1, -0.22], [0.1, -0.22]].map(([x, lz]) => {
            const leg = pivot(deer, x, 0.38, lz);
            add(leg, cyl(0.045, 0.028, 0.42, 7).translate(0, -0.2, 0), fur, [0, 0, 0]);
            return leg;
          });
          moves.push((t, v) => {
            const gallop = t * Math.min(13, 3 + v * 0.8) + row * 1.6 + (s > 0 ? 0.5 : 0);
            legs.forEach((leg, i) => { leg.rotation.x = Math.sin(gallop + (i > 1 ? 2.4 : 0) + (i % 2) * 0.4) * 0.7; });
            deer.position.y = 0.18 + Math.abs(Math.sin(gallop * 0.5)) * 0.1;
          });
        }
      });
      for (const s of [-1, 1]) tube(g, [[s * 0.5, 0.7, 1.05], [s * 0.66, 0.55, 2.1], [s * 0.6, 0.62, 3.6]], 0.016, red, 5);
      add(g, box(1.5, 0.75, 0.3, 0.14), red, [0, 0.55, 1.1], [-0.2, 0, 0], 0.025);
    }
    if (tail) {
      add(g, ball(0.55, 1.15, 0.9, 0.85), mat('#8a3a2a', { rough: 0.9 }), [0, 0.8, -1.3], null, 0.03);
      for (const [x, y, z, s, c, rb] of [[-0.45, 1.2, -1.2, 0.36, green, red], [0.35, 1.32, -1.35, 0.4, mat('#2f6ac8'), gold()], [0.05, 1.55, -1.15, 0.28, red, gold()]]) {
        add(g, box(s, s, s, 0.04), c, [x, y, z], [0.1, x * 2, 0.08]);
        add(g, box(s * 1.04, s * 0.14, s * 1.04, 0.01), rb, [x, y, z], [0.1, x * 2, 0.08]);
        add(g, new THREE.TorusGeometry(s * 0.2, s * 0.07, 6, 12), rb, [x, y + s * 0.62, z]);
      }
    }
    return moves;
  },

  // La locomotive à vapeur et ses wagons de bois.
  locomotive(g, k, head, tail) {
    const iron = mat('#2c2a30', { rough: 0.45, metal: 0.65 }), brass = mat('#d9a441', { rough: 0.3, metal: 0.75 }), wood = mat('#9a5a30', { rough: 0.85 });
    const moves = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) add(g, box(0.07, 0.15, 1.95, 0.02), wood, [s * 0.81, 0.3 + i * 0.19, 0]);
      for (const z of [-0.9, 0, 0.9]) add(g, box(0.09, 0.66, 0.09, 0.02), iron, [s * 0.84, 0.5, z]);
      for (const z of [-0.55, 0.55]) {
        const wheel = pivot(g, s * 0.93, 0.18, z);
        add(wheel, new THREE.TorusGeometry(0.3, 0.05, 8, 24).rotateY(Math.PI / 2), iron, [0, 0, 0]);
        add(wheel, cyl(0.07, 0.07, 0.1, 10).rotateZ(Math.PI / 2), brass, [0, 0, 0]);
        for (let i = 0; i < 4; i++) add(wheel, box(0.04, 0.56, 0.05, 0.01), brass, [0, 0, 0], [(i / 4) * Math.PI, 0, 0]);
        moves.push((t, v, dist) => { wheel.rotation.x = dist / 0.3; });
      }
    }
    if (head) {
      add(g, cyl(0.5, 0.5, 1.25, 24).rotateX(Math.PI / 2), iron, [0, 0.62, 1.55], null, 0.03);
      for (const z of [1.15, 1.65, 2.12]) add(g, new THREE.TorusGeometry(0.505, 0.035, 8, 32), brass, [0, 0.62, z]);
      add(g, cyl(0.4, 0.4, 0.1, 24).rotateX(Math.PI / 2), mat('#8a2a20', { rough: 0.4 }), [0, 0.62, 2.2]);
      add(g, cyl(0.13, 0.11, 0.42, 16), iron, [0, 1.22, 1.85]);
      add(g, cyl(0.24, 0.13, 0.22, 16), iron, [0, 1.52, 1.85], null, 0.015);
      add(g, ball(0.2, 1, 0.9, 1), brass, [0, 1.14, 1.3]);
      add(g, cyl(0.13, 0.16, 0.22, 14).rotateX(Math.PI / 2), brass, [0, 1.08, 2.14]);
      add(g, ball(0.1), lamp('#ffe6a0', [1.4, 3]), [0, 1.08, 2.27]);
      for (let i = -3; i <= 3; i++) tube(g, [[i * 0.06, 0.45, 2.22], [i * 0.25, -0.04, 2.7]], 0.032, mat('#8a2a20', { rough: 0.5 }), 5);
      tube(g, [[-0.78, -0.04, 2.7], [0, -0.04, 2.78], [0.78, -0.04, 2.7]], 0.045, iron);
    }
    if (tail) {
      add(g, cyl(0.3, 0.3, 0.7, 14), wood, [-0.4, 0.95, -0.95]);
      for (const y of [0.72, 1.18]) add(g, new THREE.TorusGeometry(0.31, 0.03, 6, 20).rotateX(Math.PI / 2), iron, [-0.4, y, -0.95]);
      tube(g, [[0.62, 0.8, -1.0], [0.62, 2.0, -1.0], [0.62, 2.1, -1.2]], 0.035, iron);
      add(g, ball(0.14, 1, 1.25, 1), lamp('#ffb040', [1.2, 2.8]), [0.62, 1.9, -1.22]);
    }
    return moves;
  },

  // Le bolide aux néons.
  bolide(g, k, head, tail) {
    const pink = lamp('#ff3ea5', [1.7, 2.8]), cyan = lamp('#3ee8ff', [1.7, 2.8]), shell = mat('#2a2450', { rough: 0.12, metal: 0.7 });
    const moves = [];
    for (const s of [-1, 1]) {
      add(g, box(0.16, 0.38, 2.0, 0.07), shell, [s * 0.84, 0.46, 0], null, 0.02);
      tube(g, [[s * 0.93, 0.28, -1.0], [s * 0.93, 0.34, 0.2], [s * 0.93, 0.62, 1.0]], 0.028, k % 2 ? pink : cyan, 6);
      tube(g, [[s * 0.8, 0.02, -0.9], [s * 0.8, 0.02, 0.9]], 0.04, k % 2 ? cyan : pink, 6);
    }
    if (head) {
      add(g, ball(0.72, 1.08, 0.5, 1.15), shell, [0, 0.45, 1.1], null, 0.03);
      tube(g, [[-0.66, 0.5, 1.55], [-0.35, 0.44, 1.92], [0, 0.42, 1.98], [0.35, 0.44, 1.92], [0.66, 0.5, 1.55]], 0.04, cyan, 8);
      for (const s of [-1, 1]) add(g, ball(0.1, 1.6, 0.7, 0.8), lamp('#fff6e0', [1.8, 3]), [s * 0.45, 0.66, 1.75], [0, s * 0.45, 0]);
    }
    if (tail) {
      for (const s of [-1, 1]) tube(g, [[s * 0.62, 0.7, -0.95], [s * 0.7, 1.45, -1.35]], 0.055, shell);
      add(g, box(1.95, 0.08, 0.46, 0.035), shell, [0, 1.48, -1.38], [0.12, 0, 0], 0.02);
      add(g, box(1.96, 0.04, 0.05, 0.01), pink, [0, 1.47, -1.62]);
      const flames = [-0.4, 0.4].map((x) => {
        add(g, cyl(0.16, 0.19, 0.24, 14).rotateX(Math.PI / 2), chrome(), [x, 0.4, -1.12]);
        const f = pivot(g, x, 0.4, -1.24);
        add(f, cone(0.14, 0.9, 12).rotateX(-Math.PI / 2).translate(0, 0, -0.45), cyan, [0, 0, 0]);
        return f;
      });
      moves.push((t, v) => flames.forEach((f, i) => f.scale.set(1, 1, 0.4 + Math.min(1.2, v * 0.055) + Math.sin(t * 27 + i) * 0.14)));
    }
    return moves;
  },

  // Le dragon de la forêt enchantée ; d'autres voyages le repeignent à leurs couleurs.
  dragon(g, k, head, tail, c = {}) {
    const skin = mat(c.skin ?? '#2f9a6a', { rough: 0.55 }), belly = mat(c.belly ?? '#ffd878', { rough: 0.6 }), membrane = mat(c.membrane ?? '#8b4fd0', { rough: 0.5, side: THREE.DoubleSide }), bone = mat(c.bone ?? '#1f6a4a', { rough: 0.5 });
    const moves = [];
    for (const s of [-1, 1]) {
      add(g, ball(1, 0.19, 0.34, 1.02), skin, [s * 0.79, 0.5, 0]);
      for (let i = 0; i < 6; i++) add(g, ball(1, 0.05, 0.13, 0.16), belly, [s * 0.95, 0.35, -0.75 + i * 0.3]);
    }
    for (const z of [-0.62, 0, 0.62]) for (const s of [-1, 1]) add(g, cone(0.11, 0.36, 4).scale(0.4, 1, 1), membrane, [s * 0.76, 0.98, z], [-0.35, 0, -s * 0.35]);
    if (k === 1 || k === 3) {
      const wings = [-1, 1].map((s) => wing(g, s, { skin: membrane, bone, y: 0.86, z: -0.1 }));
      moves.push((t) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.25 + Math.sin(t * 3.6 - k * 0.5) * 0.42); }));
    }
    if (head) {
      const neck = pivot(g, 0, 0.5, 0.95);
      tube(neck, [[0, 0, 0], [0, 0.08, 0.55], [0, 0.45, 0.9]], 0.29, skin, 12);
      add(neck, ball(0.36, 1.05, 0.9, 1.1), skin, [0, 0.55, 1.05], null, 0.025);
      add(neck, box(0.42, 0.22, 0.6, 0.11), skin, [0, 0.5, 1.48], null, 0.02);
      const jaw = pivot(neck, 0, 0.38, 1.1);
      add(jaw, box(0.34, 0.09, 0.65, 0.045), belly, [0, 0, 0.33]);
      for (const s of [-1, 1]) {
        add(neck, ball(0.05), dark(), [s * 0.11, 0.62, 1.76]);
        add(neck, cone(0.08, 0.52, 8), belly, [s * 0.2, 0.9, 0.86], [-0.85, 0, -s * 0.28], 0.012);
        add(neck, cone(0.13, 0.34, 4).scale(0.35, 1, 1), membrane, [s * 0.38, 0.62, 0.9], [-0.5, 0, -s * 1.25]);
        for (let i = 0; i < 3; i++) add(jaw, cone(0.028, 0.09, 5), mat('#fffaf0'), [s * 0.13, 0.08, 0.4 + i * 0.12]);
      }
      eyes(neck, 0.21, 0.69, 1.24, 0.095, '#c8501a');
      moves.push((t) => {
        neck.rotation.x = Math.sin(t * 1.7) * 0.05;
        neck.rotation.y = Math.sin(t * 0.8) * 0.12;
        jaw.rotation.x = Math.max(0, Math.sin(t * 1.3)) * 0.28;
      });
    }
    if (tail) {
      const end = pivot(g, 0, 0.5, -1.0);
      tube(end, [[0, 0, 0], [0.12, 0.1, -0.7], [-0.14, 0.38, -1.35], [0, 0.75, -1.8]], 0.19, skin, 10);
      add(end, cone(0.3, 0.55, 4).scale(0.3, 1, 1).rotateX(-0.9), membrane, [0, 0.95, -2.02], null, 0.015);
      moves.push((t) => { end.rotation.y = Math.sin(t * 2.3) * 0.24; });
    }
    return moves;
  },
};

// Les pièces immobiles d'une même matière sont soudées : le train se dessine bien plus vite.
function weld(group) {
  for (const child of [...group.children]) if (!child.isMesh) weld(child);
  const sets = new Map();
  for (const child of group.children) {
    if (!child.isMesh || child.children.length || !child.userData.pair) continue;
    if (!sets.has(child.userData.pair)) sets.set(child.userData.pair, []);
    sets.get(child.userData.pair).push(child);
  }
  for (const [pair, list] of sets) {
    if (list.length < 2) continue;
    const parts = list.map((m) => {
      m.updateMatrix();
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      return g.applyMatrix4(m.matrix);
    });
    const one = new THREE.Mesh(mergeGeometries(parts), pair[settings.style]);
    one.userData.pair = pair;
    one.castShadow = one.receiveShadow = true;
    parts.forEach((g) => g.dispose());
    group.remove(...list);
    group.add(one);
  }
}

// Habille un wagon et rend une fonction qui anime le costume.
export function dressCar(kind, car, k, count, colors) {
  const dress = DRESS[kind];
  if (!dress) return null;
  if (k === 0) palette = new Map(); // nouveau train
  const group = new THREE.Group();
  car.add(group);
  const moves = dress(group, k, k === 0, k === count - 1, colors);
  weld(group);
  return (time, speed, distance) => moves.forEach((move) => move(time, speed, distance));
}
