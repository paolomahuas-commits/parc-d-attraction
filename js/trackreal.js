// Habillage réaliste des montagnes russes : brides, passerelle et chaîne de montée,
// freins, contreventements des piliers et gare en charpente métallique.
import { THREE, mergeGeometries, canvasTexture, rng, glowMaterials } from './core.js';
import { sample, frame, FLAG } from './track.js';

const UP = new THREE.Vector3(0, 1, 0);
const one = new THREE.Vector3(1, 1, 1);

const steel = new THREE.MeshStandardMaterial({ color: '#8f949c', metalness: 0.85, roughness: 0.42 });
const darkSteel = new THREE.MeshStandardMaterial({ color: '#3a3d43', metalness: 0.75, roughness: 0.5 });
const concrete = new THREE.MeshStandardMaterial({ color: '#8d887f', roughness: 0.95 });
const warning = new THREE.MeshStandardMaterial({ color: '#d9a514', roughness: 0.55 });

function add(parent, geo, material, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r, h, seg = 8) => new THREE.CylinderGeometry(r, r, h, seg);

// Cylindre tendu entre deux points (géométrie prête à fusionner).
function beam(a, b, r, seg = 7) {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg).translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate(a.x, a.y, a.z);
}

function instances(parent, geo, material, matrices) {
  const m = new THREE.InstancedMesh(geo, material, matrices.length);
  matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Réunit les pièces immobiles d'une même matière : beaucoup moins d'appels de dessin.
function mergeByMaterial(group) {
  const sets = new Map();
  for (const m of [...group.children]) {
    if (!m.isMesh || m.isInstancedMesh) continue;
    const key = `${m.material.uuid}:${m.castShadow}`;
    if (!sets.has(key)) sets.set(key, { material: m.material, cast: m.castShadow, parts: [] });
    m.updateMatrix();
    sets.get(key).parts.push(m.geometry.clone().applyMatrix4(m.matrix));
    group.remove(m);
  }
  for (const { material, cast, parts } of sets.values()) add(group, mergeGeometries(parts), material, 0, 0, 0, cast);
  return group;
}

function frameMatrix(f, ox = 0, oy = 0) {
  const x = new THREE.Vector3().crossVectors(f.u, f.t);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, f.u, f.t));
  const p = f.p.clone().addScaledVector(x.normalize(), ox).addScaledVector(f.u, oy);
  return new THREE.Matrix4().compose(p, q, one);
}

// Portions de voie portant un même repère (montée, frein).
function ranges(track, flag) {
  const out = [];
  for (let i = 0; i < track.N; i++) {
    if (track.F[i] !== flag) continue;
    const last = out[out.length - 1];
    if (last && i * track.ds - last[1] <= track.ds * 1.5) last[1] = i * track.ds;
    else out.push([i * track.ds, i * track.ds]);
  }
  return out;
}

export function trackDetails(track, spineMaterial) {
  const g = new THREE.Group();
  g.userData.realOnly = true;
  const f = frame();
  const at = (s) => sample(track, s, f);

  // Brides boulonnées qui raccordent les tronçons du tube central.
  const flange = mergeGeometries([
    cyl(0.34, 0.09, 18).rotateX(Math.PI / 2),
    ...Array.from({ length: 8 }, (_, i) => cyl(0.035, 0.17, 6).rotateX(Math.PI / 2).translate(Math.cos((i / 8) * Math.PI * 2) * 0.295, Math.sin((i / 8) * Math.PI * 2) * 0.295, 0)),
  ]);
  const flanges = [];
  for (let s = 3; s < track.length; s += 5.6) flanges.push(frameMatrix(at(s), 0, -0.55));
  instances(g, flange, spineMaterial, flanges);

  // Platines soudées sous chaque rail, au droit des traverses.
  const clamps = mergeGeometries([-0.6, 0.6].map((x) => box(0.2, 0.09, 0.26).translate(x, -0.1, 0)));
  const count = Math.floor(track.length / 1.3);
  instances(g, clamps, spineMaterial, Array.from({ length: count }, (_, i) => frameMatrix(at((i * track.length) / count))));

  // Montée : chaîne, escalier de secours et garde-corps.
  for (const [from, to] of ranges(track, FLAG.LIFT)) {
    const links = [], treads = [], posts = [], brackets = [];
    for (let s = from; s < to; s += 0.21) links.push(frameMatrix(at(s), 0, -0.13));
    for (let s = from; s < to; s += 0.52) {
      at(s);
      const side = new THREE.Vector3().crossVectors(f.u, f.t).normalize();
      const q = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(f.t.x, f.t.z));
      treads.push(new THREE.Matrix4().compose(f.p.clone().addScaledVector(side, -1.3).addScaledVector(UP, -0.22), q, one));
    }
    for (let s = from; s <= to; s += 1.55) {
      at(s);
      const side = new THREE.Vector3().crossVectors(f.u, f.t).normalize();
      posts.push(new THREE.Matrix4().makeTranslation(...f.p.clone().addScaledVector(side, -1.64).addScaledVector(UP, 0.3).toArray()));
      brackets.push(frameMatrix(f, -0.82, -0.38));
    }
    instances(g, box(0.09, 0.06, 0.16), darkSteel, links);
    instances(g, box(0.62, 0.045, 0.3), steel, treads);
    instances(g, cyl(0.03, 1.06), warning, posts);
    instances(g, box(1.66, 0.09, 0.09), darkSteel, brackets);
    for (const [ox, oy, r, m] of [[-1.64, 0.83, 0.035, warning], [-1.64, 0.36, 0.022, warning], [-0.99, -0.28, 0.05, darkSteel], [-1.61, -0.28, 0.05, darkSteel]]) {
      const points = [];
      for (let s = from; s <= to; s += 1) {
        at(s);
        const side = new THREE.Vector3().crossVectors(f.u, f.t).normalize();
        points.push(f.p.clone().addScaledVector(side, ox).addScaledVector(UP, oy));
      }
      add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 2, r, 7), m);
    }
  }

  // Ailettes de freinage au milieu de la voie.
  const fins = [];
  for (const [from, to] of ranges(track, FLAG.BRAKE)) for (let s = from; s < to; s += 0.85) fins.push(frameMatrix(at(s), 0, -0.04));
  instances(g, box(0.035, 0.24, 0.62), steel, fins);
  return mergeByMaterial(g);
}

// Contreventements des grands piliers, selles sous la voie et platines au sol.
export function supportDetails(track, spots, material) {
  const g = new THREE.Group();
  g.userData.realOnly = true;
  const clear = (a, b) => {
    const p = new THREE.Vector3();
    for (let k = 0; k <= 14; k++) {
      p.lerpVectors(a, b, k / 14);
      if (track.P.some((q) => q.distanceToSquared(p) < 4.4)) return false;
    }
    return true;
  };
  const braces = [], feet = [], saddles = [];
  for (const f of spots) {
    const top = f.p.clone().addScaledVector(f.u, -0.65);
    saddles.push(frameMatrix(f, 0, -0.72));
    feet.push(new THREE.Matrix4().makeTranslation(top.x, 0.38, top.z));
    const H = top.y;
    if (H < 8) continue;
    const side = new THREE.Vector3(f.t.z, 0, -f.t.x).normalize();
    const reach = Math.min(H * 0.22, 5.5);
    const head = new THREE.Vector3(top.x, H * 0.74, top.z);
    for (const sign of [-1, 1]) {
      const base = new THREE.Vector3(top.x, 0, top.z).addScaledVector(side, sign * reach);
      if (!clear(base, head)) continue;
      braces.push(beam(base, head, 0.13));
      const mid = base.clone().lerp(head, 0.5);
      braces.push(beam(new THREE.Vector3(top.x, mid.y, top.z), mid, 0.07));
      braces.push(beam(new THREE.Vector3(top.x, 0.5, top.z), mid, 0.055));
      add(g, box(0.95, 0.5, 0.95), concrete, base.x, 0.2, base.z);
    }
  }
  if (braces.length) add(g, mergeGeometries(braces), material);
  const plate = mergeGeometries([
    box(0.82, 0.07, 0.82),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => cyl(0.045, 0.14, 6).translate(x * 0.32, 0.07, z * 0.32)),
  ]);
  instances(g, plate, darkSteel, feet);
  instances(g, box(0.5, 0.2, 0.5), material, saddles);
  return mergeByMaterial(g);
}

function planks() {
  const r = rng(14);
  return canvasTexture(256, 256, (g, w, h) => {
    for (let i = 0; i < 16; i++) {
      const v = 90 + Math.floor(r() * 50);
      g.fillStyle = `rgb(${v + 28},${v},${Math.floor(v * 0.7)})`;
      g.fillRect(0, (i * h) / 16, w, h / 16);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(0, (i * h) / 16, w, 2);
      g.fillRect(r() * w, (i * h) / 16, 2, h / 16);
      for (let k = 0; k < 14; k++) {
        g.fillStyle = 'rgba(60,35,15,0.18)';
        g.fillRect(r() * w, (i * h) / 16 + r() * 14, 10 + r() * 40, 1);
      }
    }
  }, [1, 6]);
}

function corrugated() {
  return canvasTexture(256, 64, (g, w, h) => {
    for (let x = 0; x < w; x++) {
      const v = Math.round(205 + 50 * Math.sin((x / w) * Math.PI * 2 * 16));
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, 0, 1, h);
    }
  }, [6, 1]);
}

export function realStation(accent) {
  const g = new THREE.Group();
  g.userData.realOnly = true;
  const wood = new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.8 });
  const paint = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.45, metalness: 0.25 });
  const roofSkin = new THREE.MeshStandardMaterial({ color: accent, map: corrugated(), roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: '#1b2a36', metalness: 0.9, roughness: 0.08 });
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff1d0', emissive: '#ffd58a', emissiveIntensity: 0.4 });
  lamp.userData.glow = [0.4, 2.6];
  glowMaterials.push(lamp);
  const frameParts = [], rails = [], gates = [];
  const v = (x, y, z) => new THREE.Vector3(x, y, z);

  for (const side of [-1, 1]) {
    add(g, box(2.2, 0.16, 15), wood, side * 2.3, 2.82, 0);
    add(g, box(0.1, 0.62, 15), paint, side * 3.42, 2.45, 0);
    add(g, box(0.14, 0.02, 15), warning, side * 1.27, 2.91, 0, false);
    // Pilotis et croisillons sous le quai.
    for (let z = -7.2; z <= 7.3; z += 3.6) {
      for (const x of [1.35, 3.25]) {
        frameParts.push(box(0.16, 2.75, 0.16).translate(side * x, 1.38, z));
        add(g, box(0.5, 0.2, 0.5), concrete, side * x, 0.1, z);
      }
      if (z < 7) {
        frameParts.push(beam(v(side * 3.25, 0.3, z), v(side * 3.25, 2.6, z + 3.6), 0.045));
        frameParts.push(beam(v(side * 3.25, 2.6, z), v(side * 3.25, 0.3, z + 3.6), 0.045));
      }
      // Charpente : poteaux et fermes du toit.
      frameParts.push(box(0.14, 3.9, 0.14).translate(side * 3.25, 4.85, z));
    }
    frameParts.push(box(0.12, 0.2, 15).translate(side * 3.25, 6.75, 0));
    // Garde-corps extérieur.
    for (let z = -7.4; z <= 7.4; z += 0.37) rails.push(cyl(0.018, 0.95, 5).translate(side * 3.32, 3.38, z));
    rails.push(cyl(0.045, 15, 8).rotateX(Math.PI / 2).translate(side * 3.32, 3.88, 0));
    // Portillons face aux sièges.
    for (let k = -5; k <= 5; k += 1.95) {
      gates.push(cyl(0.035, 1.05, 8).translate(side * 1.36, 3.42, k - 0.7), cyl(0.035, 1.05, 8).translate(side * 1.36, 3.42, k + 0.7));
      gates.push(box(0.04, 0.06, 1.4).translate(side * 1.36, 3.88, k), box(0.04, 0.06, 1.4).translate(side * 1.36, 3.45, k));
    }
    // Toit en tôle ondulée.
    add(g, box(4.1, 0.07, 15.8), roofSkin, side * 1.93, 7.63, 0).rotation.z = -side * 0.36;
    add(g, box(0.1, 0.24, 15.8), paint, side * 3.86, 6.9, 0);
    // Escalier d'accès.
    for (let k = 0; k < 14; k++) add(g, box(0.3, 0.07, 1.7), steel, side * (3.6 + k * 0.29), 2.75 - k * 0.2, -5);
    for (const dz of [-0.87, 0.87]) {
      frameParts.push(beam(v(side * 3.5, 2.7, -5 + dz), v(side * 7.55, 0, -5 + dz), 0.07));
      rails.push(beam(v(side * 3.5, 3.75, -5 + dz), v(side * 7.55, 1.05, -5 + dz), 0.04));
      for (let k = 0; k <= 4; k++) rails.push(cyl(0.028, 1.05, 6).translate(side * (3.5 + k), 3.22 - k * 0.667, -5 + dz));
    }
    for (const z of [-4.5, 0, 4.5]) {
      frameParts.push(cyl(0.015, 0.55, 5).translate(side * 2.1, 6.45, z));
      add(g, new THREE.CylinderGeometry(0.13, 0.26, 0.2, 14), darkSteel, side * 2.1, 6.15, z, false);
      add(g, new THREE.SphereGeometry(0.13, 12, 8), lamp, side * 2.1, 6.05, z, false);
    }
  }
  for (let z = -7.2; z <= 7.3; z += 3.6) {
    frameParts.push(beam(v(-3.25, 6.75, z), v(3.25, 6.75, z), 0.06));
    frameParts.push(beam(v(-3.25, 6.75, z), v(0, 8.22, z), 0.06), beam(v(3.25, 6.75, z), v(0, 8.22, z), 0.06), beam(v(0, 6.75, z), v(0, 8.22, z), 0.045));
    for (const x of [-1.6, 1.6]) frameParts.push(beam(v(x, 6.75, z), v(x, 7.5, z), 0.035), beam(v(x, 6.75, z), v(0, 8.22, z), 0.03));
  }
  add(g, cyl(0.11, 15.9, 10).rotateX(Math.PI / 2), darkSteel, 0, 8.37, 0);
  add(g, mergeGeometries(frameParts), darkSteel);
  add(g, mergeGeometries(rails), steel);
  add(g, mergeGeometries(gates), paint);

  // Pupitre de l'opérateur, derrière des vitres.
  add(g, box(1, 1, 1.9), paint, -2.75, 3.4, 5.6);
  add(g, box(0.96, 0.95, 1.86), glass, -2.75, 4.38, 5.6);
  add(g, box(1.16, 0.12, 2.06), darkSteel, -2.75, 4.92, 5.6);
  return mergeByMaterial(g);
}
