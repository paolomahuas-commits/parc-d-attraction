// Nature : les arbres du parc et les touffes d'herbe.
import { THREE, rng, canvasTexture, isTouch, settings } from './core.js';
import { broadleaf, conifer, foliage, bark } from './arbres.js';

const UP = new THREE.Vector3(0, 1, 0);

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

// Les arbres du parc : chênes, tilleuls, pommiers, bouleaux, sapins et cerisiers en fleurs.
export function realTrees(group, spots) {
  const greens = ['#6fb23c', '#55993a', '#8cbd3e', '#438c4a'];
  const kindOf = (p, i) => (p.c >= 0.93 ? 'cerisier' : i % 8 === 0 ? 'sapin' : ['chene', 'tilleul', 'pommier', 'chene', 'bouleau', 'tilleul', 'pommier'][i % 7]);
  const toneOf = (p, kind) => (kind === 'cerisier' ? '#f6a6c8' : kind === 'sapin' ? '#ffffff' : p.c >= 0.86 ? (p.c < 0.895 ? '#e6a02c' : '#d8632a') : kind === 'bouleau' ? '#a9c94a' : greens[Math.floor((p.c / 0.86) * 4) % 4]);
  const out = [];
  const m = new THREE.Object3D(), c = new THREE.Color();
  ['chene', 'tilleul', 'pommier', 'bouleau', 'sapin', 'cerisier'].forEach((kind, v) => {
    const mine = spots.map((_, i) => i).filter((i) => kindOf(spots[i], i) === kind);
    if (!mine.length) return;
    let parts;
    if (kind === 'sapin') parts = [[conifer(false, 3), bark(), true, false]];
    else {
      const tree = broadleaf(v + 1, kind === 'cerisier' ? 'pommier' : kind);
      parts = [[tree.trunk, bark(), true, false], [tree.crown, bark(), true, true], [tree.leaves, foliage(kind === 'cerisier' ? 'fleur' : 'feuille'), false, true]];
    }
    for (const [geo, pair, receive, dyed] of parts) {
      const mesh = new THREE.InstancedMesh(geo, pair[settings.style], mine.length);
      mine.forEach((i, k) => {
        const p = spots[i], tall = 1 + (p.c % 0.13) * 1.4;
        m.position.set(p.x, 0, p.z);
        m.rotation.set(0, p.ry, 0);
        m.scale.set(p.s, p.s * tall, p.s);
        m.updateMatrix();
        mesh.setMatrixAt(k, m.matrix);
        if (dyed) mesh.setColorAt(k, c.set(toneOf(p, kind)));
        else if (kind === 'sapin') mesh.setColorAt(k, c.set(['#ffffff', '#e2f2e0', '#f4ffe6'][i % 3]));
      });
      mesh.castShadow = true;
      mesh.receiveShadow = receive;
      mesh.userData.pair = pair;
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
