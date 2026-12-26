// Nature réaliste : arbres à feuillage découpé et touffes d'herbe.
import { THREE, mergeGeometries, rng, canvasTexture, noise3, isTouch } from './core.js';

const UP = new THREE.Vector3(0, 1, 0);

// Textures en niveaux de gris : la teinte vient de la couleur de chaque arbre ou touffe.
export function leafTexture() {
  const r = rng(101);
  return canvasTexture(256, 256, (g) => {
    for (let i = 0; i < 190; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 108;
      const shade = 150 + Math.floor(r() * 105);
      g.save();
      g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
      g.rotate(r() * Math.PI * 2);
      g.fillStyle = `rgb(${shade},${shade},${Math.floor(shade * 0.93)})`;
      g.beginPath();
      g.ellipse(0, 0, 9 + r() * 7, 4 + r() * 3, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.28)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-12, 0);
      g.lineTo(12, 0);
      g.stroke();
      g.restore();
    }
  });
}

export function barkTexture() {
  const r = rng(55);
  return canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#8a7a6a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const v = 40 + Math.floor(r() * 130);
      g.fillStyle = `rgb(${v},${Math.floor(v * 0.85)},${Math.floor(v * 0.7)})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 8 + r() * 34);
    }
  }, [2, 1]);
}

// Des cartes (rectangles texturés) visibles des deux côtés, éclairées d'après la forme d'ensemble.
function cards(list) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  list.forEach(({ corners, normal, shades }, k) => {
    corners.forEach((c, j) => {
      pos.push(c.x, c.y, c.z);
      nor.push(normal.x, normal.y, normal.z);
      col.push(shades[j], shades[j], shades[j]);
    });
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    const a = k * 4;
    idx.push(a, a + 1, a + 2, a, a + 2, a + 3, a, a + 2, a + 1, a, a + 3, a + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

export const SHAPES = [
  [[0, 4.0, 0, 1.6], [1.15, 3.3, 0.4, 1.1], [-1.05, 3.4, -0.5, 1.15], [0.2, 5.25, -0.2, 1.05], [0.3, 3.5, -1.1, 0.9]],
  [[0, 3.3, 0, 1.05], [0.15, 4.5, 0.1, 1.2], [-0.1, 5.8, 0, 0.95], [0, 6.85, 0, 0.6]],
  [[0, 3.8, 0, 1.4], [1.75, 3.65, 0.2, 1.15], [-1.75, 3.75, -0.2, 1.15], [0.3, 3.8, 1.65, 1.05], [-0.3, 3.95, -1.65, 1.05], [0, 4.95, 0, 1.15]],
];

export function treeGeometry(lobes, seed) {
  const r = rng(seed);
  const center = lobes.reduce((c, [x, y, z]) => c.add(new THREE.Vector3(x, y, z)), new THREE.Vector3()).divideScalar(lobes.length);
  const low = Math.min(...lobes.map(([, y, , s]) => y - s)), high = Math.max(...lobes.map(([, y, , s]) => y + s));
  const list = [];
  const dir = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  for (const [x, y, z, s] of lobes) {
    const count = Math.round(s * s * (isTouch ? 22 : 30));
    for (let i = 0; i < count; i++) {
      dir.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      const p = new THREE.Vector3(x, y, z).addScaledVector(dir, s * (0.5 + r() * 0.55));
      n.copy(dir).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.4)).normalize();
      u.crossVectors(n, Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize().applyAxisAngle(n, r() * 6.3);
      v.crossVectors(n, u);
      const h = (0.72 + r() * 0.5) / 2;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => p.clone().addScaledVector(u, a * h).addScaledVector(v, b * h));
      const shade = THREE.MathUtils.clamp(0.42 + 0.62 * ((p.y - low) / (high - low)) + (r() - 0.5) * 0.22, 0.35, 1.08);
      list.push({ corners, normal: p.clone().sub(center).add(new THREE.Vector3(0, 0.6, 0)).normalize(), shades: [shade, shade, shade, shade] });
    }
  }
  const branch = (a, b, r0, r1) => {
    const d = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r1, r0, d.length(), 7, 1, true).translate(0, d.length() / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    return g.translate(a.x, a.y, a.z);
  };
  const fork = new THREE.Vector3(0, 2.2, 0);
  const wood = [
    branch(new THREE.Vector3(0, -0.1, 0), fork, 0.36, 0.22),
    ...lobes.map(([x, y, z]) => branch(fork.clone().setY(1.7 + r() * 0.6), new THREE.Vector3(x, y, z), 0.15, 0.04)),
  ];
  return { trunk: mergeGeometries(wood), leaves: cards(list) };
}

export function realTrees(group, spots) {
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTexture(), vertexColors: true, alphaTest: 0.42, alphaToCoverage: true, roughness: 0.85 });
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTexture(), roughness: 1 });
  const colors = ['#5f8a2c', '#48732a', '#769a38', '#35602c', '#c4892a', '#e2a0b6'];
  const out = [];
  const m = new THREE.Object3D(), c = new THREE.Color();
  SHAPES.forEach((lobes, v) => {
    const mine = spots.map((_, i) => i).filter((i) => i % SHAPES.length === v);
    const geo = treeGeometry(lobes, 300 + v);
    const trunks = new THREE.InstancedMesh(geo.trunk, barkMat, mine.length);
    const leaves = new THREE.InstancedMesh(geo.leaves, leafMat, mine.length);
    mine.forEach((i, k) => {
      const p = spots[i];
      m.position.set(p.x, 0, p.z);
      m.rotation.set(0, p.ry, 0);
      m.scale.set(p.s, p.s * (1 + (p.c % 0.13) * 1.6), p.s);
      m.updateMatrix();
      trunks.setMatrixAt(k, m.matrix);
      leaves.setMatrixAt(k, m.matrix);
      const tone = p.c < 0.86 ? Math.floor((p.c / 0.86) * 4) : p.c < 0.93 ? 4 : 5;
      leaves.setColorAt(k, c.set(colors[tone]).multiplyScalar(1.15));
    });
    for (const mesh of [trunks, leaves]) {
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.realOnly = true;
      group.add(mesh);
      out.push({ mesh, spots: mine });
    }
  });
  return out;
}

export function grassTexture() {
  const r = rng(202);
  return canvasTexture(128, 128, (g) => {
    for (let i = 0; i < 46; i++) {
      const x = 14 + r() * 100, top = 8 + r() * 60, lean = (r() - 0.5) * 46, w = 2 + r() * 3.5;
      const shade = 165 + Math.floor(r() * 90);
      g.fillStyle = `rgb(${shade},${shade},${Math.floor(shade * 0.9)})`;
      g.beginPath();
      g.moveTo(x - w, 128);
      g.quadraticCurveTo(x, (128 + top) / 2, x + lean, top);
      g.quadraticCurveTo(x + w, (128 + top) / 2, x + w, 128);
      g.fill();
    }
  });
}

export function grassTufts(free) {
  const h = 0.42, w = 0.36;
  const list = [0, Math.PI / 2].map((a) => {
    const x = Math.cos(a) * w, z = Math.sin(a) * w;
    return {
      corners: [new THREE.Vector3(-x, 0, -z), new THREE.Vector3(x, 0, z), new THREE.Vector3(x, h, z), new THREE.Vector3(-x, h, -z)],
      normal: UP,
      shades: [0.55, 0.55, 0.92, 0.92],
    };
  });
  const material = new THREE.MeshStandardMaterial({ map: grassTexture(), vertexColors: true, alphaTest: 0.4, alphaToCoverage: true, roughness: 1 });
  const max = isTouch ? 9000 : 26000;
  const mesh = new THREE.InstancedMesh(cards(list), material, max);
  const r = rng(8);
  const m = new THREE.Object3D(), c = new THREE.Color();
  const colors = ['#66862c', '#537624', '#76892f', '#486928', '#7e7f38'];
  let n = 0;
  for (let tries = 0; n < max && tries < max; tries++) {
    const a = r() * Math.PI * 2, d = 28 + Math.pow(r(), 0.75) * 135;
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    const tone = colors[Math.floor(r() * colors.length)];
    for (let k = 0; k < 7 && n < max; k++) {
      const x = cx + (r() - 0.5) * 2.6, z = cz + (r() - 0.5) * 2.6;
      if (!free(x, z)) continue;
      m.position.set(x, 0, z);
      m.rotation.set(0, r() * 6.3, 0);
      m.scale.setScalar(0.6 + r() * 0.85);
      m.updateMatrix();
      mesh.setMatrixAt(n, m.matrix);
      mesh.setColorAt(n, c.set(tone).multiplyScalar(0.85 + r() * 0.3));
      n++;
    }
  }
  mesh.count = n;
  mesh.receiveShadow = true;
  mesh.userData.realOnly = true;
  mesh.userData.detail = true; // retiré sur les appareils modestes
  mesh.userData.tufts = true; // pour dégager une piste après coup
  return mesh;
}
