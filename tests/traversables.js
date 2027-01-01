// Ce que l'on traverse alors qu'on ne devrait pas : tous les points où le promeneur peut se tenir et où
// son buste se trouve à l'intérieur d'un volume plein. Chaque triangle du décor est projeté une seule
// fois sur un quadrillage ; un point est « dedans » si la face au-dessus regarde vers le haut et celle
// du dessous vers le bas. Le code s'exécute dans la page : passthrough({ x0, x1, z0, z1, step }).
module.exports = async function passthrough({ x0, x1, z0, z1, step = 0.4, root = null, max = 60 }) {
  const { THREE } = await import(new URL('js/core.js', location.href));
  const P = window.__parc, w = P.players[0].walk, course = w.course;
  const nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step), cells = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  (root ?? P.scene).updateMatrixWorld(true);
  const meshes = [];
  (root ?? P.scene).traverse((o) => {
    if (!o.isMesh || !shown(o) || o.isSkinnedMesh) return;
    for (let q = o; q; q = q.parent) if (q.userData.guest || q.userData.visitor) return;
    const m = [o.material].flat()[0];
    if (m?.transparent && m.opacity < 0.75) return;
    meshes.push(o);
  });
  const inst = new THREE.Matrix4(), world = new THREE.Matrix4();
  meshes.forEach((o, id) => {
    const p = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : p.count;
    o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere();
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) { o.getMatrixAt(k, inst); world.multiplyMatrices(o.matrixWorld, inst); } else world.copy(o.matrixWorld);
      const s = o.geometry.boundingSphere, r = s.radius * world.getMaxScaleOnAxis();
      a.copy(s.center).applyMatrix4(world);
      if (a.x + r < x0 || a.x - r > x1 || a.z + r < z0 || a.z - r > z1) continue;
      for (let t = 0; t < n; t += 3) {
        a.fromBufferAttribute(p, idx ? idx.getX(t) : t).applyMatrix4(world);
        b.fromBufferAttribute(p, idx ? idx.getX(t + 1) : t + 1).applyMatrix4(world);
        c.fromBufferAttribute(p, idx ? idx.getX(t + 2) : t + 2).applyMatrix4(world);
        const area = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
        if (Math.abs(area) < 1e-9) continue;
        const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - x0) / step)), i1 = Math.min(nx - 1, Math.floor((Math.max(a.x, b.x, c.x) - x0) / step));
        const j0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - z0) / step)), j1 = Math.min(nz - 1, Math.floor((Math.max(a.z, b.z, c.z) - z0) / step));
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const x = x0 + i * step, z = z0 + j * step;
          const u = ((x - a.x) * (c.z - a.z) - (z - a.z) * (c.x - a.x)) / area, v = ((b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const key = i * 100000 + j;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push([a.y + (b.y - a.y) * u + (c.y - a.y) * v, area < 0 ? 1 : -1, id]);
        }
      }
    }
  });
  // Le buste, à 90 cm du sol : dans quel volume est-il ?
  const inside = (list, y) => {
    const by = new Map();
    for (const [h, s, id] of list) (by.get(id) ?? by.set(id, []).get(id)).push([h, s]);
    for (const [id, hits] of by) {
      // Combien de volumes fermés entourent le point : on compte les faces au-dessus, puis au-dessous.
      let above = 0, below = 0, up = Infinity, down = -Infinity;
      for (const [h, s] of hits) h > y ? ((above += s), s > 0 && (up = Math.min(up, h))) : ((below -= s), s < 0 && (down = Math.max(down, h)));
      if (above > 0 && below > 0 && up - down > 0.15 && up - down < 60 && up - y > 0.1) return [id, up, down];
    }
    return null;
  };
  const found = [], at = new THREE.Vector3(), ground = (x, z) => (course ? course.floor(x, z) : w.floorAt ? w.floorAt(x, z) : 0);
  for (const [key, list] of cells) {
    const i = Math.floor(key / 100000), j = key % 100000, x = x0 + i * step, z = z0 + j * step, y = ground(x, z), hit = inside(list, y + 0.9);
    if (!hit) continue;
    at.set(x, y, z);
    w.settle(at, w.hero.travel.radius, y);
    if (Math.hypot(at.x - x, at.z - z) > 0.04) continue;
    found.push({ x, z, y, hit });
  }
  // On confirme en y posant vraiment le promeneur : certains jeux repoussent à leur façon.
  const clock = performance.now();
  const groups = [], keep = w.pos.clone();
  for (const f of found) {
    const g = groups.find((q) => q.id === f.hit[0] && q.list.some((p) => Math.abs(p.x - f.x) < 1 && Math.abs(p.z - f.z) < 1));
    g ? g.list.push(f) : groups.push({ id: f.hit[0], list: [f] });
  }
  const out = [];
  groups.sort((p, q) => q.list.length - p.list.length);
  for (const g of groups.slice(0, max * 2)) {
    const f = g.list[g.list.length >> 1];
    w.pos.set(f.x, f.y, f.z); w.vel.set(0, 0, 0);
    P.advance(0.1, 0.05);
    if (Math.hypot(w.pos.x - f.x, w.pos.z - f.z) > 0.08) continue;
    const o = meshes[g.id], tint = [o.material].flat()[0]?.color?.getHexString?.();
    out.push({ x: +f.x.toFixed(1), z: +f.z.toFixed(1), points: g.list.length, haut: +(f.hit[1] - f.y).toFixed(1), bas: +(f.hit[2] - f.y).toFixed(1), couleur: tint, nom: o.name || o.parent?.name || '' });
  }
  w.pos.copy(keep);
  return out.sort((p, q) => q.points - p.points).slice(0, max);
};
