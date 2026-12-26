// 257. La chasse systématique, exécutée dans la page : on quadrille le parc à la taille d'un promeneur.
// - blocages : un rond d'action ou un banc que l'on ne peut pas rejoindre à pied depuis l'entrée ;
// - poches : des cases libres mais enfermées ;
// - traversées : un décor à hauteur d'homme que rien n'arrête.
module.exports = async () => {
  const THREE = await import('three');
  const p = window.__parc, { park, walk, scene } = p;
  const STEP = 0.5, X0 = -150, Z0 = -150, N = 660, R = 0.3;
  const idx = (i, j) => j * N + i, blocked = new Uint8Array(N * N), covered = new Uint8Array(N * N);
  const cell = (x, z) => [Math.round((x - X0) / STEP), Math.round((z - Z0) / STEP)];
  const inside = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
  for (const s of walk.solids) {
    if (s.ghost || s.from) continue;
    const rx = (s.hw ?? s.r) + R, rz = (s.hd ?? s.r) + R, [ci, cj] = cell(s.x, s.z);
    for (let i = ci - Math.ceil(rx / STEP) - 1; i <= ci + Math.ceil(rx / STEP) + 1; i++) {
      for (let j = cj - Math.ceil(rz / STEP) - 1; j <= cj + Math.ceil(rz / STEP) + 1; j++) {
        if (!inside(i, j)) continue;
        const x = X0 + i * STEP, z = Z0 + j * STEP;
        const hit = s.hw ? Math.abs(x - s.x) < s.hw + R && Math.abs(z - s.z) < s.hd + R : Math.hypot(x - s.x, z - s.z) < s.r + R;
        const near = s.hw ? Math.abs(x - s.x) < s.hw + 0.9 && Math.abs(z - s.z) < s.hd + 0.9 : Math.hypot(x - s.x, z - s.z) < s.r + 0.9;
        if (near) covered[idx(i, j)] = 1;
        if (hit && !(s.h && s.h <= 1)) blocked[idx(i, j)] = 1;
      }
    }
  }
  // Ce que l'on atteint à pied depuis l'entrée.
  const seen = new Uint8Array(N * N), queue = new Int32Array(N * N);
  let head = 0, tail = 0;
  const [si, sj] = cell(0, 7);
  seen[idx(si, sj)] = 1;
  queue[tail++] = idx(si, sj);
  while (head < tail) {
    const at = queue[head++], i = at % N, j = (at / N) | 0;
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (!inside(a, b) || seen[idx(a, b)] || blocked[idx(a, b)]) continue;
      seen[idx(a, b)] = 1;
      queue[tail++] = idx(a, b);
    }
  }
  const reachable = (x, z, r) => {
    const [ci, cj] = cell(x, z), n = Math.ceil(r / STEP);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) if (inside(i, j) && seen[idx(i, j)] && Math.hypot(X0 + i * STEP - x, Z0 + j * STEP - z) <= r) return true;
    return false;
  };
  const lost = [...park.spots, ...park.benches].filter((s) => Math.abs(s.x) < 149 && Math.abs(s.z) < 178 && (s.y ?? 0) < 1 && s.r > 0 && !reachable(s.x, s.z, s.r))
    .map((s) => ({ quoi: s.label, x: +s.x.toFixed(1), z: +s.z.toFixed(1) }));
  // Les poches : les cases libres et enfermées, regroupées.
  const done = new Uint8Array(N * N), pockets = [];
  for (let k = 0; k < N * N; k++) {
    if (seen[k] || blocked[k] || done[k]) continue;
    const stack = [k];
    done[k] = 1;
    let size = 0;
    while (stack.length) {
      const at = stack.pop(), i = at % N, j = (at / N) | 0;
      size++;
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        const n = idx(a, b);
        if (inside(a, b) && !done[n] && !blocked[n] && !seen[n]) (done[n] = 1), stack.push(n);
      }
    }
    if (size >= 6) pockets.push({ x: X0 + (k % N) * STEP, z: Z0 + ((k / N) | 0) * STEP, m2: +(size * STEP * STEP).toFixed(1) });
  }
  // Les traversées : les triangles à hauteur d'homme que ne couvre aucun obstacle.
  const solidless = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Matrix4(), one = new THREE.Matrix4();
  const moving = new Set();
  // Les gens et ce qui se pousse ne sont pas du décor.
  const { everyone } = await import(new URL('js/park/crowd.js', location.href));
  for (const s of [p.ensemble.habitants.group, ...everyone.map((v) => v.group), ...park.guests.map((g) => g.walk.hero.group)]) s.traverse((o) => moving.add(o));
  for (const m of [...park.folk.pools, ...Object.values(p.ensemble.objets.meshes), p.ensemble.habitants.bitMesh]) moving.add(m);
  // Les véhicules qui circulent non plus.
  const { train, cable } = p.ensemble.transports;
  for (const v of [...train.cars, ...(cable.cabins ?? [])]) v.traverse((o) => moving.add(o));
  scene.updateMatrixWorld(true);
  const visible = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  scene.traverse((o) => {
    if (!o.isMesh || moving.has(o) || o.userData.detail || o.userData.tufts || !visible(o) || !o.geometry.attributes.position) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mat.transparent || mat.visible === false) return;
    const pos = o.geometry.attributes.position, ix = o.geometry.index, count = ix ? ix.count : pos.count;
    const copies = o.isInstancedMesh ? o.count : 1;
    if (copies > 3000) return;
    for (let n = 0; n < copies; n++) {
      m.copy(o.matrixWorld);
      if (o.isInstancedMesh) (o.getMatrixAt(n, one), m.multiply(one));
      for (let t = 0; t + 2 < count; t += 3) {
        a.fromBufferAttribute(pos, ix ? ix.getX(t) : t).applyMatrix4(m);
        b.fromBufferAttribute(pos, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(m);
        c.fromBufferAttribute(pos, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(m);
        const low = Math.min(a.y, b.y, c.y), high = Math.max(a.y, b.y, c.y);
        if (low > 1.3 || high < 0.55) continue;
        const x = (a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3;
        const [i, j] = cell(x, z);
        if (!inside(i, j) || covered[idx(i, j)] || !seen[idx(i, j)]) continue;
        const key = `${Math.round(x / 4)},${Math.round(z / 4)}`;
        const e = solidless.get(key) ?? { x, z, triangles: 0, haut: 0, genre: `${o.isInstancedMesh ? 'répété ' : ''}${o.geometry.type}` };
        e.triangles++;
        e.haut = Math.max(e.haut, +high.toFixed(2));
        solidless.set(key, e);
      }
    }
  });
  // Ce qui est fait pour être traversé : dominos, ballons à éclater, trampolines, piscine à balles.
  const { ACTIVITIES, FETE } = await import(new URL('js/layout.js', location.href));
  const courses = walk.challenges.map(({ dom }) => {
    const xs = dom.layout.d.map((q) => q.x), zs = dom.layout.d.map((q) => q.z);
    return [Math.min(...xs) - 1.5, Math.max(...xs) + 1.5, Math.min(...zs) - 1.5, Math.max(...zs) + 1.5];
  });
  const rings = [[ACTIVITIES.balloons.x, ACTIVITIES.balloons.z, 9], [FETE.balles.x, FETE.balles.z, FETE.balles.r + 1], [FETE.trampolines.x, FETE.trampolines.z, 13]];
  const wanted = (e) => courses.some(([x0, x1, z0, z1]) => e.x > x0 && e.x < x1 && e.z > z0 && e.z < z1) || rings.some(([x, z, r]) => Math.hypot(e.x - x, e.z - z) < r);
  const through = [...solidless.values()].filter((e) => e.triangles >= 30 && !wanted(e)).sort((u, v) => v.triangles - u.triangles)
    .map((e) => ({ ...e, x: +e.x.toFixed(1), z: +e.z.toFixed(1) }));
  return { inaccessibles: lost, poches: pockets.length, plusGrandesPoches: pockets.sort((u, v) => v.m2 - u.m2).slice(0, 8), traversees: through.length, exemples: through.slice(0, 40) };
};
