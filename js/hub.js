// La gare des voyages : une arche par destination et, au centre, la galerie des sept merveilles.
// On les traverse à pied.
import { THREE, mat, mesh, canvasTexture } from './core.js';
import { paintRide } from './rides/art.js';
import { neonSign } from './fx/signs.js';

const RADIUS = 35.5;
const rad = THREE.MathUtils.degToRad;
// Les arches se partagent l'arc, de part et d'autre de la galerie centrale.
const LEFT = [13, 69], RIGHT = [111, 167];
const DOOR_STEP = 4.68; // en degrés : un peu moins de trois mètres d'une porte à la suivante
const SHORT = { muraille: 'Grande Muraille', petra: 'Pétra', christ: 'Christ Rédempteur', machu: 'Machu Picchu', chichen: 'Chichén Itzá', colisee: 'Colisée', taj: 'Taj Mahal' };

// Porte en plein cintre : un rectangle surmonté d'un demi-cercle, avec sa vignette.
function doorway(half, straight) {
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, straight);
  shape.absarc(0, straight, half, 0, Math.PI, false);
  shape.lineTo(-half, 0);
  const geo = new THREE.ShapeGeometry(shape, 24);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / (half * 2) + 0.5, pos.getY(i) / (straight + half));
  return geo;
}

// Les maquettes posées au-dessus des portes : chaque merveille se reconnaît de loin.
function miniature(id) {
  const g = new THREE.Group();
  const add = (geo, color, x = 0, y = 0, z = 0, o = {}) => mesh(geo, mat(color, { realColor: color, rough: 0.7, ...o }), { parent: g, pos: [x, y, z] });
  const box = (w, h, d, color, x, y, z) => add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z);
  const cyl = (r0, r1, h, color, x, y, z, seg = 16) => add(new THREE.CylinderGeometry(r0, r1, h, seg), color, x, y + h / 2, z);
  if (id === 'muraille') {
    box(1.9, 0.32, 0.4, '#d8cbb0', 0, 0, 0);
    for (let x = -0.85; x <= 0.9; x += 0.34) box(0.16, 0.14, 0.42, '#d8cbb0', x, 0.32, 0);
    box(0.6, 0.85, 0.6, '#e8dcc0', 0, 0, 0);
    add(new THREE.ConeGeometry(0.58, 0.36, 4).rotateY(Math.PI / 4), '#a83424', 0, 1.03, 0);
  } else if (id === 'petra') {
    box(1.6, 1.35, 0.3, '#b85a3c', 0, 0, -0.1);
    for (const x of [-0.55, -0.25, 0.25, 0.55]) cyl(0.07, 0.08, 0.6, '#f4b490', x, 0, 0.12);
    add(new THREE.ConeGeometry(0.75, 0.25, 3).scale(1, 1, 0.3), '#f4b490', 0, 0.72, 0.1);
    cyl(0.19, 0.19, 0.34, '#f4b490', 0, 0.86, 0.1);
    add(new THREE.ConeGeometry(0.24, 0.2, 16), '#f4b490', 0, 1.3, 0.1);
    box(0.24, 0.42, 0.04, '#4a1c14', 0, 0, 0.07);
  } else if (id === 'christ') {
    cyl(0.28, 0.7, 0.45, '#2f6c30', 0, 0, 0, 12);
    box(0.34, 0.22, 0.34, '#4a4844', 0, 0.45, 0);
    cyl(0.11, 0.2, 0.7, '#f4f0e4', 0, 0.67, 0, 12);
    box(1.25, 0.13, 0.16, '#f4f0e4', 0, 1.2, 0);
    add(new THREE.SphereGeometry(0.11, 14, 10), '#f4f0e4', 0, 1.49, 0);
  } else if (id === 'machu') {
    add(new THREE.ConeGeometry(0.55, 1.35, 9), '#356a2c', 0.25, 0.67, -0.1);
    for (let i = 0; i < 3; i++) box(1.7 - i * 0.4, 0.14, 0.7 - i * 0.14, i % 2 ? '#80ac48' : '#b4ac9c', -0.15, i * 0.14, 0.12);
    for (const x of [-0.45, -0.1]) {
      box(0.22, 0.2, 0.2, '#d8d0c0', x, 0.42, 0.12);
      add(new THREE.ConeGeometry(0.19, 0.16, 4).rotateY(Math.PI / 4), '#c49a4c', x, 0.7, 0.12);
    }
  } else if (id === 'chichen') {
    for (let i = 0; i < 5; i++) box(1.6 - i * 0.26, 0.2, 1 - i * 0.15, i % 2 ? '#d8cba8' : '#c4b48c', 0, i * 0.2, 0);
    box(0.42, 0.3, 0.35, '#e8dcb8', 0, 1, 0);
    add(new THREE.BoxGeometry(0.26, 1.18, 0.06).rotateX(-0.36), '#e8d8a8', 0, 0.5, 0.33);
  } else if (id === 'colisee') {
    add(new THREE.CylinderGeometry(0.85, 0.85, 0.75, 32, 1, true, 0.7, Math.PI * 1.75).scale(1, 1, 0.55), '#d8b888', 0, 0.38, 0, { side: THREE.DoubleSide });
    for (let a = -1.5; a <= 1.5; a += 0.375) for (const y of [0.14, 0.45]) box(0.13, 0.2, 0.04, '#5a3c28', Math.sin(a) * 0.85, y, Math.cos(a) * 0.47);
  } else {
    box(1.7, 0.14, 0.9, '#c85a48', 0, 0, 0);
    box(0.85, 0.5, 0.6, '#fdf8f0', 0, 0.14, 0);
    add(new THREE.SphereGeometry(0.3, 18, 12).scale(1, 1.15, 1), '#fdf8f0', 0, 0.86, 0);
    add(new THREE.ConeGeometry(0.05, 0.28, 8), '#d8a838', 0, 1.33, 0, { metal: 0.6 });
    for (const x of [-0.75, 0.75]) {
      cyl(0.05, 0.07, 0.95, '#fdf8f0', x, 0.14, 0.3, 8);
      add(new THREE.SphereGeometry(0.08, 10, 8), '#fdf8f0', x, 1.13, 0.3);
    }
  }
  return g;
}

export class Hub {
  constructor(scene, rides) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.solids = []; // les piliers de la galerie
    const stone = mat('#fff0e0', { realColor: '#cfc3b0', rough: 0.85 });
    const arches = rides.filter((d) => !d.merveille), wonders = rides.filter((d) => d.merveille);
    const leftCount = Math.ceil(arches.length / 2);
    const archAngle = (k) => {
      const [from, to] = k < leftCount ? LEFT : RIGHT;
      const n = k < leftCount ? leftCount : arches.length - leftCount;
      const j = k < leftCount ? k : k - leftCount;
      return rad(n > 1 ? from + (j * (to - from)) / (n - 1) : (from + to) / 2);
    };
    const place = (a) => {
      const x = Math.cos(a) * RADIUS, z = Math.sin(a) * RADIUS;
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(-x, -z);
      this.group.add(g);
      return { x, z, g };
    };
    const painted = (g, geo, id) => {
      const view = canvasTexture(256, 328, (c, W, H) => paintRide(c, W, H, id));
      const panel = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: view, side: THREE.DoubleSide, toneMapped: false }));
      g.add(panel);
      return panel;
    };
    const sign = (g, text, color, width, height, y) => {
      for (const turn of [0, Math.PI]) {
        const plate = neonSign(text, color, width, height);
        plate.position.set(0, y, turn ? -0.02 : 0.02);
        plate.rotation.y = turn;
        g.add(plate);
      }
    };

    this.portals = [];
    const arch = doorway(2.3, 3.6);
    arches.forEach((def, k) => {
      const { x, z, g } = place(archAngle(k));
      const color = def.theme.cars[0];
      for (const side of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.34, 0.42, 3.8, 14), stone, { parent: g, pos: [side * 2.65, 1.9, 0] });
        this.solids.push({ x: x + Math.cos(g.rotation.y) * side * 2.65, z: z - Math.sin(g.rotation.y) * side * 2.65, r: 0.42 });
        mesh(new THREE.SphereGeometry(0.38, 14, 10), mat(color, { glow: [0.5, 1.8] }), { parent: g, pos: [side * 2.65, 4.05, 0] });
      }
      mesh(new THREE.TorusGeometry(2.62, 0.3, 10, 48, Math.PI), mat(color, { glow: [0.15, 1], rough: 0.4 }), { parent: g, pos: [0, 3.6, 0] });
      const panel = painted(g, arch, def.id);
      sign(g, def.name, color, 5.4, 1.18, 7.1);
      this.portals.push({ x, z, panel, i: rides.indexOf(def), reach: 1.7 });
    });

    // La galerie : sept portes serrées, chacune coiffée de sa maquette.
    const small = doorway(1.12, 2.7);
    const half = ((wonders.length - 1) / 2) * DOOR_STEP;
    const pillar = (deg) => {
      const { x, z, g } = place(rad(deg));
      mesh(new THREE.CylinderGeometry(0.27, 0.32, 4.3, 12), stone, { parent: g, pos: [0, 2.15, 0] });
      mesh(new THREE.BoxGeometry(0.72, 0.28, 0.72), stone, { parent: g, pos: [0, 4.44, 0] });
      mesh(new THREE.SphereGeometry(0.2, 12, 9), mat('#ffd23f', { glow: [0.5, 1.8] }), { parent: g, pos: [0, 4.8, 0] });
      this.solids.push({ x, z, r: 0.36 });
    };
    wonders.forEach((def, k) => {
      // Vu depuis la place, le premier voyage est à gauche.
      const deg = 90 - half + k * DOOR_STEP;
      const { x, z, g } = place(rad(deg));
      const color = def.theme.cars[0];
      pillar(deg - DOOR_STEP / 2);
      if (k === wonders.length - 1) pillar(deg + DOOR_STEP / 2);
      mesh(new THREE.TorusGeometry(1.2, 0.14, 8, 32, Math.PI), mat(color, { glow: [0.2, 1.1], rough: 0.4 }), { parent: g, pos: [0, 2.7, 0] });
      mesh(new THREE.BoxGeometry(2.55, 0.55, 0.5), stone, { parent: g, pos: [0, 4.4, 0] });
      const panel = painted(g, small, def.id);
      sign(g, SHORT[def.id] ?? def.name, color, 2.7, 0.62, k % 2 ? 6.95 : 6.3);
      const model = miniature(def.id);
      model.position.set(0, 4.68, 0);
      model.scale.setScalar(0.95);
      g.add(model);
      this.portals.push({ x, z, panel, i: rides.indexOf(def), reach: 1.15 });
    });
    if (wonders.length) {
      const { g } = place(rad(90));
      for (const side of [-1, 1]) mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.4, 8), stone, { parent: g, pos: [side * 6.2, 6.7, 0] });
      sign(g, 'Les sept merveilles du monde', '#ffd23f', 13, 1.5, 8.9);
    }
    this.portals.sort((a, b) => a.i - b.i);
  }

  // Positions à dégager de tout arbre.
  get footprints() {
    return this.portals.map((p) => ({ x: p.x, z: p.z }));
  }

  // Renvoie le numéro du voyage quand le promeneur franchit une porte.
  update(time, walker, active) {
    let nearest = Infinity, hit = null;
    for (const p of this.portals) {
      const d = Math.hypot(walker.pos.x - p.x, walker.pos.z - p.z);
      if (d < nearest) (nearest = d), (hit = p);
      p.panel.scale.setScalar(1 + (d < p.reach + 4.3 && d < 6 ? Math.sin(time * 5) * 0.012 : 0));
    }
    // « walker » est le promeneur : chacun doit s'éloigner d'une porte avant de la repasser.
    if (nearest > 3.2) walker.doorReady = true;
    if (!active || !walker.doorReady || nearest > hit.reach || walker.pos.y > 1.5) return null;
    walker.doorReady = false;
    return hit.i;
  }

  // Devant la porte d'où l'on est parti, tourné vers la place.
  landing(i) {
    const p = this.portals[i];
    const k = (RADIUS - 4.5) / RADIUS;
    return { x: p.x * k, z: p.z * k };
  }
}
