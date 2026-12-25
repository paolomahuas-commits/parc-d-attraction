// La gare des voyages : huit arches dans le parc, une par destination. On les traverse à pied.
import { THREE, mat, mesh, canvasTexture } from './core.js';
import { paintRide } from './rides/art.js';
import { neonSign } from './fx/signs.js';

const RADIUS = 35.5;

export class Hub {
  constructor(scene, rides) {
    this.group = new THREE.Group();
    scene.add(this.group);
    const stone = mat('#fff0e0', { realColor: '#cfc3b0', rough: 0.85 });
    // Porte en plein cintre : un rectangle surmonté d'un demi-cercle.
    const shape = new THREE.Shape();
    shape.moveTo(-2.3, 0);
    shape.lineTo(2.3, 0);
    shape.lineTo(2.3, 3.6);
    shape.absarc(0, 3.6, 2.3, 0, Math.PI, false);
    shape.lineTo(-2.3, 0);
    const door = new THREE.ShapeGeometry(shape, 24);
    const uv = door.attributes.uv, pos = door.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 4.6 + 0.5, pos.getY(i) / 5.9);

    this.portals = rides.map((def, i) => {
      const a = THREE.MathUtils.degToRad(22 + (i * 136) / (rides.length - 1));
      const x = Math.cos(a) * RADIUS, z = Math.sin(a) * RADIUS;
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(-x, -z);
      this.group.add(g);
      const color = def.theme.cars[0];
      for (const side of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.34, 0.42, 3.8, 14), stone, { parent: g, pos: [side * 2.65, 1.9, 0] });
        mesh(new THREE.SphereGeometry(0.38, 14, 10), mat(color, { glow: [0.5, 1.8] }), { parent: g, pos: [side * 2.65, 4.05, 0] });
      }
      mesh(new THREE.TorusGeometry(2.62, 0.3, 10, 48, Math.PI), mat(color, { glow: [0.15, 1], rough: 0.4 }), { parent: g, pos: [0, 3.6, 0] });
      const view = canvasTexture(256, 328, (c, W, H) => paintRide(c, W, H, def.id));
      const panel = new THREE.Mesh(door, new THREE.MeshBasicMaterial({ map: view, side: THREE.DoubleSide, toneMapped: false }));
      g.add(panel);
      for (const turn of [0, Math.PI]) {
        const plate = neonSign(def.name, color, 5.4, 1.18);
        plate.position.set(0, 7.1, turn ? -0.02 : 0.02);
        plate.rotation.y = turn;
        g.add(plate);
      }
      return { x, z, panel, i };
    });
  }

  // Positions à dégager de tout arbre.
  get footprints() {
    return this.portals.map((p) => ({ x: p.x, z: p.z }));
  }

  // Renvoie le numéro du voyage quand le promeneur franchit une arche.
  update(time, walker, active) {
    let nearest = Infinity, hit = null;
    for (const p of this.portals) {
      const d = Math.hypot(walker.pos.x - p.x, walker.pos.z - p.z);
      if (d < nearest) (nearest = d), (hit = p);
      p.panel.scale.setScalar(1 + (d < 6 ? Math.sin(time * 5) * 0.012 : 0));
    }
    // « walker » est le promeneur : chacun doit s'éloigner d'une porte avant de la repasser.
    if (nearest > 3.5) walker.doorReady = true;
    if (!active || !walker.doorReady || nearest > 1.7 || walker.pos.y > 1.5) return null;
    walker.doorReady = false;
    return hit.i;
  }

  // Devant l'arche d'où l'on est parti, tourné vers la place.
  landing(i) {
    const p = this.portals[i];
    const k = (RADIUS - 4.5) / RADIUS;
    return { x: p.x * k, z: p.z * k };
  }
}
