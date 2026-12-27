// L'eau qui gicle comme de l'eau : des gouttes translucides, une gerbe en couronne et des ronds qui
// s'élargissent à la surface.
import { THREE } from '../core.js';
import { Particles } from '../effects.js';

const canvas = (size, paint) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

// Une goutte : le corps bleu transparent, un bord plus soutenu et un éclat blanc.
const drop = () => canvas(64, (g) => {
  const body = g.createRadialGradient(32, 34, 2, 32, 34, 28);
  body.addColorStop(0, 'rgba(215,244,255,0.75)');
  body.addColorStop(0.7, 'rgba(120,205,245,0.8)');
  body.addColorStop(0.9, 'rgba(60,160,220,0.9)');
  body.addColorStop(1, 'rgba(60,160,220,0)');
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(32, 2);
  g.bezierCurveTo(44, 22, 54, 30, 54, 42);
  g.arc(32, 42, 22, 0, Math.PI);
  g.bezierCurveTo(10, 30, 20, 22, 32, 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.ellipse(24, 40, 5, 8, 0.4, 0, Math.PI * 2);
  g.fill();
});

export class Water {
  constructor(scene) {
    this.drops = new Particles(scene, { capacity: 1400, size: 0.24, opacity: 0.95, gravity: 12, drag: 0.35, floor: -0.05 });
    this.drops.points.material.map = drop();
    // La couronne : un manchon évasé, dentelé en haut, qui s'efface vers ses pointes.
    const geo = new THREE.CylinderGeometry(1, 0.62, 1, 36, 1, true);
    geo.translate(0, 0.5, 0);
    const at = geo.attributes.position;
    for (let i = 0; i < at.count; i++) {
      if (at.getY(i) < 0.5) continue;
      const k = i % 37;
      at.setY(i, k % 2 ? 0.45 + ((k * 7) % 5) * 0.05 : 1 + ((k * 3) % 4) * 0.14);
    }
    const fade = canvas(64, (g, s) => {
      const up = g.createLinearGradient(0, 0, 0, s);
      up.addColorStop(0, '#000000');
      up.addColorStop(0.45, '#6a6a6a');
      up.addColorStop(1, '#ffffff');
      g.fillStyle = up;
      g.fillRect(0, 0, s, s);
    });
    fade.colorSpace = THREE.NoColorSpace;
    const pool = (count, geometry, options) => Array.from({ length: count }, () => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...options }));
      mesh.visible = false;
      mesh.renderOrder = 3;
      scene.add(mesh);
      return { mesh, t: 0, life: 0, from: 0, to: 0, height: 0 };
    });
    this.crowns = pool(14, geo, { color: '#bfeaff', alphaMap: fade });
    this.rings = pool(48, new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), { color: '#eafaff' });
    this.next = [0, 0];
  }

  // Comme les autres particules, pour les gouttes lancées une à une.
  emit(p, v, color, life) {
    this.drops.emit(p, v, '#ffffff', Math.max(0.45, life * 1.6));
  }

  ring(x, y, z, from = 0.3, to = 1.6, life = 1) {
    const r = this.rings[(this.next[1] = (this.next[1] + 1) % this.rings.length)];
    Object.assign(r, { t: 0, life, from, to });
    r.mesh.position.set(x, y + 0.04, z);
    r.mesh.visible = true;
    r.mesh.scale.setScalar(from);
  }

  // « size » : de 0,4 (une main qui tape l'eau) à 2,5 (un grand plongeon).
  splash(x, y, z, size = 1) {
    const c = this.crowns[(this.next[0] = (this.next[0] + 1) % this.crowns.length)];
    Object.assign(c, { t: 0, life: 0.55 + size * 0.12, from: 0.25 + size * 0.28, to: 0.6 + size * 0.75, height: 0.35 + size * 0.6 });
    c.mesh.position.set(x, y, z);
    c.mesh.visible = true;
    this.ring(x, y, z, 0.3 + size * 0.3, 1.4 + size * 1.5, 0.9 + size * 0.2);
    this.ring(x, y, z, 0.1, 0.8 + size * 0.9, 1.2);
    const tmp = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < 16 + size * 30; i++) {
      const a = Math.random() * Math.PI * 2, out = 0.4 + Math.random() * (0.8 + size * 0.9);
      tmp.set(x + Math.cos(a) * c.from, y + 0.1, z + Math.sin(a) * c.from);
      v.set(Math.cos(a) * out, 1.6 + Math.random() * (1.6 + size * 1.9), Math.sin(a) * out);
      this.emit(tmp, v, '#ffffff', 0.6 + size * 0.15);
    }
  }

  update(dt) {
    this.drops.update(dt);
    for (const c of this.crowns) {
      if (!c.mesh.visible) continue;
      const u = (c.t += dt) / c.life;
      if (u >= 1) { c.mesh.visible = false; continue; }
      const r = c.from + (c.to - c.from) * Math.sqrt(u);
      c.mesh.scale.set(r, Math.max(0.02, c.height * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.06))), r);
      c.mesh.material.opacity = 0.85 * (1 - u * u);
    }
    for (const r of this.rings) {
      if (!r.mesh.visible) continue;
      const u = (r.t += dt) / r.life;
      if (u >= 1) { r.mesh.visible = false; continue; }
      r.mesh.scale.setScalar(r.from + (r.to - r.from) * u);
      r.mesh.material.opacity = 0.65 * (1 - u);
    }
  }
}
