// Les grandes pistes de glisse (luge, ski, surf) : une vallée à part, taillée autour du tracé choisi.
// Un tracé est une suite de morceaux répétés jusqu'à la durée voulue, de dix secondes à une minute ;
// le relief, la forêt, les grottes, les ponts et les villages se construisent autour de lui.
import { THREE, applyStyle, mat, noise3, rng, settings, mergeGeometries, canvasTexture } from '../core.js';
import { paint, glow, box, cyl, ball, cone, put, group, board, lamps, bakeByArea, swag } from '../park/kit.js';
import { conifer, bark } from '../arbres.js';
import { clamp, lerp } from './commun.js';

const smooth = THREE.MathUtils.smoothstep, D2R = Math.PI / 180;
// Morceau : [longueur, cap en degrés, pente, ce qu'on y trouve (b : bosse, x : turbo, t : grotte, p : pont)].
export const TRACES = [
  ['La forêt enneigée', { parts: [[26, 0, 0.16], [30, 26, 0.16], [32, -26, 0.18], [22, 0, 0.2, 'b'], [34, -36, 0.15], [30, 20, 0.18]], trees: 1.5 }],
  ['Le serpentin', { parts: [[17, 46, 0.17], [17, -46, 0.17], [15, 38, 0.18], [15, -38, 0.18, 'x']], trees: 0.7 }],
  ['Le grand schuss', { parts: [[46, 6, 0.3], [34, -6, 0.33, 'b'], [44, 0, 0.3, 'x']], trees: 0.5 }],
  ['Les lacets', { parts: [[36, 66, 0.15], [36, -66, 0.15]], trees: 0.9 }],
  ['La grotte de glace', { parts: [[20, 0, 0.17], [48, 30, 0.18, 't'], [20, -12, 0.17, 'x'], [44, -34, 0.19, 't']], trees: 0.5, tint: '#d6ecff' }],
  ['Les mille bosses', { parts: [[17, 10, 0.2, 'b'], [15, -14, 0.18, 'b'], [15, 2, 0.2, 'b'], [20, 24, 0.17]], trees: 0.7 }],
  ['Le village de Noël', { parts: [[30, 16, 0.14], [28, -20, 0.14], [22, 0, 0.17, 'b'], [26, -6, 0.15]], trees: 0.5, houses: true }],
  ['Le canyon bleu', { parts: [[28, -42, 0.2], [20, 18, 0.22, 'x'], [32, 46, 0.18], [24, -8, 0.2, 'b']], trees: 0.15, walls: 15, tint: '#a9d4f2' }],
  ['Les ponts suspendus', { parts: [[24, 10, 0.16], [42, 14, 0.12, 'p'], [24, -26, 0.2], [38, -24, 0.12, 'p']], trees: 0.9 }],
  ['L’allée des lumières', { parts: [[30, -26, 0.17], [30, 26, 0.17], [20, 0, 0.2, 'x']], trees: 0.6, arches: true, tint: '#e6dcfa' }],
  ['Les géants de neige', { parts: [[28, 34, 0.17], [26, -10, 0.18, 'b'], [30, -38, 0.16]], trees: 0.35, giants: true }],
  ['Le tourbillon', { parts: [[24, 62, 0.2, 'x'], [12, 0, 0.18], [24, -62, 0.2, 'x'], [12, 0, 0.18]], trees: 0.6, walls: 5 }],
  ['La promenade', { parts: [[46, 14, 0.1], [46, -14, 0.11]], trees: 1.1, houses: true }],
  ['Le grand mélange', { parts: [[22, 20, 0.2, 'b'], [34, -30, 0.17, 't'], [26, 40, 0.18, 'x'], [34, 0, 0.13, 'p'], [20, -46, 0.19], [18, 10, 0.22, 'b']], trees: 0.8, arches: true }],
  ['Piste surprise', { random: true, trees: 0.8 }],
];
export const DUREES = [['Éclair : 10 secondes', 10], ['Courte : 20 secondes', 20], ['Normale : 30 secondes', 30], ['Longue : 45 secondes', 45], ['Très longue : 1 minute', 60]];
export const PENTES = [['Très douce', 0.6], ['Douce', 0.8], ['Normale', 1], ['Raide', 1.25], ['Vertigineuse', 1.55]];
// Plus la pente est forte, plus on va vite.
export const allureDe = (slope) => clamp(0.7 + slope * 1.7, 0.75, 1.45);

const surprise = (r) => {
  const parts = [], marks = ['', '', 'b', 'x', 't', 'p', 'b', ''];
  let side = r() < 0.5 ? 1 : -1;
  for (let i = 0; i < 9; i++) {
    const mark = marks[Math.floor(r() * marks.length)], long = mark === 't' || mark === 'p' ? 34 + r() * 14 : 14 + r() * 22;
    parts.push([long, side * r() * 62, mark === 'p' ? 0.12 : 0.13 + r() * 0.16, mark]);
    side = -side;
  }
  return { parts, trees: 0.3 + r() * 1.2, houses: r() < 0.35, arches: r() < 0.35, giants: r() < 0.3, walls: r() < 0.25 ? 12 : 0, tint: ['#d3e3f8', '#e6dcfa', '#d6ecff', '#f7e3d6'][Math.floor(r() * 4)] };
};

let firs = null;
// « half » : demi-largeur de la piste ; « ice » : couloir de glace bordé, sinon neige damée.
export function makePiste(ctx, { x: BX, z: BZ, half, ice, arch = ice ? 4.4 : 5 }) {
  const root = group(ctx.moving), signs = group(root);
  root.visible = false;
  let scene = null, X, Y, Z, H, K, S, M = 0, length = 0, spec = null, gaps = [], caves = [];
  const piste = { root, half, bumps: [], turbos: [], get length() { return length; } };
  const pair = { ground: mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95 }) };
  // La surface : des rayures de glace, ou le velours laissé par la dameuse.
  const strokes = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    const r = rng(77);
    if (ice) for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '120,175,215' : '255,255,255'},${0.15 + r() * 0.4})`;
      g.lineWidth = 0.6 + r() * 2;
      const x = r() * w;
      g.beginPath();
      g.moveTo(x, r() * h);
      g.lineTo(x + (r() - 0.5) * 16, r() * h);
      g.stroke();
    } else for (let x = 0; x < w; x += 8) {
      g.fillStyle = `rgba(140,172,212,${0.3 + r() * 0.14})`;
      g.fillRect(x, 0, 3, h);
    }
  }, [1, 1]);
  pair.track = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: ice ? 0.16 : 0.9, map: strokes });
  const shell = new THREE.MeshBasicMaterial({ color: '#9fdcff', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const gates = [['Départ', '#2f6fb8'], ['Arrivée', '#c0405a']].map(([text, color]) => {
    const g = group(signs), w = half + 0.9, tall = arch;
    for (const s of [-1, 1]) {
      put(g, cyl(0.14, 0.17, tall, 10), paint('#8a5a3b'), [s * w, tall / 2, 0]);
      put(g, ball(0.34), paint('#ffffff'), [s * w, tall + 0.1, 0]);
    }
    for (const turn of [0, Math.PI]) {
      const sign = board(text, color, Math.min(w * 1.9, 7), ice ? 0.8 : 1.2);
      sign.position.set(0, tall, turn ? -0.06 : 0.06);
      sign.rotation.y = turn;
      g.add(sign);
    }
    return g;
  });

  // Un point du tracé : « m » mètres depuis le départ, « side » vers la droite de celui qui descend.
  const pick = (A, i, k) => A[i] + (A[i + 1] - A[i]) * k;
  const at = (m, side = 0) => {
    const q = clamp(m + 40, 0, M - 1.001), i = Math.floor(q), k = q - i, h = pick(H, i, k), turn = pick(K, i, k);
    const lean = clamp(turn * 3.2, -0.3, 0.3) * side;
    return { x: pick(X, i, k) - Math.cos(h) * side, y: pick(Y, i, k) + Math.max(0, lean), z: pick(Z, i, k) + Math.sin(h) * side, heading: h, turn, slope: Math.atan(pick(S, i, k)), fall: pick(S, i, k) };
  };
  // Le tracé le plus proche d'un point du terrain : sa distance, sa hauteur, son repère.
  const close = (x, z) => {
    let lo = 0, hi = M - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (Z[mid] < z) lo = mid; else hi = mid; }
    let best = Infinity, sum = 0, high = 0, far = 0;
    for (const way of [-1, 1]) for (let i = way > 0 ? lo + 1 : lo; i >= 0 && i < M && Math.abs(Z[i] - z) < 36; i += way * 2) {
      const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2, w = 1 / (d + 3) ** 2;
      if (d < best) best = d;
      sum += w; high += w * Y[i]; far += w * i;
    }
    if (!sum) return { d: 99, y: Y[lo], m: lo - 40 };
    return { d: Math.sqrt(best), y: high / sum, m: far / sum - 40 };
  };
  const ravine = (m) => gaps.reduce((v, [a, b]) => Math.max(v, smooth(m, a - 2, a + 7) * (1 - smooth(m, b - 7, b + 2))), 0);
  const ground = (x, z) => {
    const c = close(x, z), out = c.d - half;
    const relief = (noise3(x * 0.05, 3, z * 0.05) - 0.5) * 7 * smooth(out, 5, 26) + smooth(out, 8, 88) * 34;
    const wall = spec.walls ? smooth(out, 2.6, 8) * spec.walls * (0.75 + noise3(x * 0.16, 7, z * 0.16) * 0.6) : 0;
    return { y: c.y + relief + wall - (ice ? 0.75 : 1.3) * (1 - smooth(out, 1.4, 5)) - ravine(c.m) * 15 * (1 - 0.6 * smooth(out, 20, 70)), out, m: c.m };
  };

  const surface = (profile) => {
    const pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), n = profile.length, rows = M - 1;
    for (let i = 0; i < rows; i++) profile.forEach(([side, up, color], j) => {
      const p = at(i - 40, side);
      pos.push(p.x, p.y + up + 0.05, p.z);
      c.set(color).multiplyScalar(0.96 + noise3(side * 0.9, i * 0.13, 5) * 0.08);
      col.push(c.r, c.g, c.b);
      uv.push(ice ? side / 2.4 : side / 6, i / 9);
      if (i < rows - 1 && j < n - 1) { const a = i * n + j; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    });
    return build(pos, col, idx, pair.track, uv);
  };
  const build = (pos, col, idx, both, uv) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(Math.floor(g.attributes.normal.count / 2)) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, both[settings.style]);
    m.userData.pair = both;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  // « speed » : l'allure moyenne en m/s, pour que la durée annoncée soit la bonne.
  piste.build = (choice, { seconds, speed, steep = 1, seed = 1, extra = {}, most = 1400 }) => {
    const r = rng(seed * 7919 + 13);
    spec = choice.random ? surprise(r) : choice;
    if (scene) {
      scene.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); });
      scene.removeFromParent();
    }
    scene = group(root);
    // Le cap et la pente, mètre par mètre : d'abord voulus, puis adoucis.
    const heads = [], falls = [], marks = [];
    // L'élan du départ prend deux bonnes secondes : elles comptent dans la durée annoncée.
    let time = 2.3, m = 0, k = 0;
    const lead = [[14, 0, 0.12, '']];
    while (time < seconds && m < most) {
      const part = k < lead.length ? lead[k] : spec.parts[(k - lead.length) % spec.parts.length];
      k++;
      const [long, angle, fall, mark = ''] = part, f = fall * steep * (choice.calm ?? 1);
      // Un tour complet de la liste repart en miroir : la piste ne se répète pas à l'identique.
      const flip = Math.floor((k - 1 - lead.length) / spec.parts.length) % 2 === 1 ? -1 : 1;
      if (mark) marks.push([mark, m, m + long]);
      for (let i = 0; i < long && time < seconds; i++, m++) { heads.push(angle * flip * D2R); falls.push(f); time += 1 / (speed * allureDe(f)); }
    }
    length = heads.length;
    const pad = (A, a, b) => [...Array(40).fill(a), ...A, ...Array(60).fill(b)];
    const even = (A, w) => A.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(A.length - 1, i + w); j++) (s += A[j], n++); return s / n; });
    const soft = ice ? 6 : 9;
    let hs = even(even(pad(heads, 0, heads.at(-1) * 0.3), soft), soft), fs = even(even(pad(falls, 0.05, 0.02), 8), 6);
    // Une courbe trop serrée pour la largeur de la piste se replierait sur elle-même.
    for (let i = 1, most = 0.85 / (half + 4); i < hs.length; i++) hs[i] = hs[i - 1] + clamp(hs[i] - hs[i - 1], -most, most);
    M = hs.length;
    [X, Y, Z] = [0, 1, 2].map(() => new Float32Array(M));
    H = Float32Array.from(hs);
    S = Float32Array.from(fs);
    K = new Float32Array(M);
    for (let i = 1; i < M; i++) {
      X[i] = X[i - 1] + Math.sin(H[i]);
      Z[i] = Z[i - 1] + Math.cos(H[i]);
      Y[i] = Y[i - 1] - S[i];
      K[i] = H[i] - H[i - 1];
    }
    const low = Y[M - 1];
    for (let i = 0; i < M; i++) (X[i] += BX, Z[i] += BZ, Y[i] += 2 - low);
    const fits = ([, a, b]) => b < length - 22 && a > 12;
    piste.bumps = marks.filter((q) => q[0] === 'b' && fits(q)).map(([, a, b]) => (a + b) / 2);
    piste.turbos = marks.filter((q) => q[0] === 'x' && fits(q)).map(([, a, b]) => (a + b) / 2);
    // « extra » : 0 les retire, 1 garde celles de la piste, davantage en ajoute de loin en loin.
    for (const [key, name] of [['b', 'bumps'], ['x', 'turbos']]) {
      const n = extra[key] ?? 1;
      if (!n) piste[name] = [];
      for (let i = 0; i < (n > 1 ? n : 0); i++) {
        const mm = 20 + ((i + (key === 'b' ? 0.3 : 0.8)) / n) * (length - 44);
        if (mm < length - 20 && [...piste.bumps, ...piste.turbos].every((q) => Math.abs(q - mm) > 7)) piste[name].push(mm);
      }
      piste[name].sort((p, q) => p - q);
    }
    gaps = marks.filter((q) => q[0] === 'p' && fits(q)).map(([, a, b]) => [a + 3, b - 3]);
    caves = marks.filter((q) => q[0] === 't' && fits(q)).map(([, a, b]) => [a, b]);

    // ---------- La piste et la vallée ----------
    const edge = ice ? '#8fd0f0' : '#eaf3ff';
    surface(ice
      ? [[-half - 3.6, -1.3, '#eef5ff'], [-half - 1.1, 0.5, '#ffffff'], [-half - 0.45, 0.62, '#ffffff'], [-half, 0.16, '#5fb4e6'], [-half * 0.55, 0, edge], [0, -0.03, '#b9e4f8'], [half * 0.55, 0, edge], [half, 0.16, '#5fb4e6'], [half + 0.45, 0.62, '#ffffff'], [half + 1.1, 0.5, '#ffffff'], [half + 3.6, -1.3, '#eef5ff']]
      : [[-half - 5, -1.4, '#eef5ff'], [-half - 1.6, 0.45, '#ffffff'], [-half - 0.4, 0.1, '#f3f8ff'], ...[-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((k, i) => [k * half * 0.99, 0, i % 2 ? '#e4eefb' : '#f4f9ff']), [half + 0.4, 0.1, '#f3f8ff'], [half + 1.6, 0.45, '#ffffff'], [half + 5, -1.4, '#eef5ff']]);
    {
      const arms = [0, half * 0.6, half, half + 2, half + 4.5, half + 7.5, half + 11, half + 17, half + 25, half + 36, half + 50, half + 68, half + 92];
      const cols = [...arms.slice(1).reverse().map((v) => -v), ...arms], n = cols.length, pos = [], col = [], idx = [], c = new THREE.Color(), shade = new THREE.Color(spec.tint ?? '#cfe0f6'), rock = new THREE.Color('#7f97bd');
      const z0 = Z[0] - 30, rows = Math.ceil((Z[M - 1] + 24 - z0) / 4);
      let q = 0;
      for (let i = 0; i <= rows; i++) {
        const z = z0 + i * 4;
        while (q < M - 1 && Z[q] < z) q++;
        cols.forEach((dx, j) => {
          const x = X[q] + dx, y = ground(x, z);
          pos.push(x, y.y, z);
          const wide = noise3(x * 0.035, 1, z * 0.035), fine = noise3(x * 0.3, 2, z * 0.3);
          c.set('#f7fbff').lerp(shade, clamp((0.72 - wide) * 1.5, 0, 0.9));
          if (ravine(y.m) > 0.3 && y.out > half * 0.3) c.lerp(rock, ravine(y.m) * (0.3 + fine * 0.4));
          if (spec.walls && y.out > 2.6 && y.out < 10) c.lerp(rock, 0.15 + fine * 0.35);
          c.multiplyScalar(0.95 + fine * 0.1);
          col.push(c.r, c.g, c.b);
          if (i < rows && j < n - 1) { const a = i * n + j; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
        });
      }
      build(pos, col, idx, pair.ground);
    }

    // ---------- La forêt, en paquets pour ne dessiner que ce qui se voit ----------
    firs ??= [1, 2, 3].map((n) => conifer(true, n));
    const packs = new Map(), dummy = new THREE.Object3D(), many = Math.min(Math.max(520, length * 0.34), Math.round((length + 60) * 0.95 * spec.trees));
    for (let i = 0; i < many; i++) {
      const s = r() < 0.5 ? -1 : 1, mm = -36 + r() * (length + 80), p = at(mm, s * (half + 3.6 + r() ** 1.6 * 46)), g = ground(p.x, p.z), size = 0.55 + r() * 0.75;
      if (g.out < 3.2 + size * 1.4 || ravine(g.m) > 0.1 || caves.some(([a, b]) => g.m > a - 4 && g.m < b + 4 && g.out < 7)) continue;
      const key = `${i % 3},${Math.floor(g.m / 110)}`;
      if (!packs.has(key)) packs.set(key, []);
      dummy.position.set(p.x, g.y - 0.1, p.z);
      dummy.rotation.set(0, r() * 6.28, 0);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      packs.get(key).push(dummy.matrix.clone());
    }
    for (const [key, list] of packs) {
      const im = new THREE.InstancedMesh(firs[Number(key[0])].clone(), bark()[settings.style], list.length);
      im.userData.pair = bark();
      im.castShadow = true;
      list.forEach((mm, i) => im.setMatrixAt(i, mm));
      im.computeBoundingSphere();
      scene.add(im);
    }

    // ---------- Ce qui borde la piste ----------
    const still = group(scene), bulbs = [], wood = paint('#8a5a3b'), white = paint('#ffffff', { rough: 0.95 });
    const on = (mm, side, up = 0) => { const p = at(mm, side); return [p.x, p.y + up, p.z]; };
    const safe = (mm, room = 3) => !caves.some(([a, b]) => mm > a - room && mm < b + room) && !gaps.some(([a, b]) => mm > a - room && mm < b + room);
    for (let mm = 4, i = 0; mm < length; mm += ice ? 7 : 9, i++) for (const s of [-1, 1]) {
      put(still, cyl(0.05, 0.05, 1.5, 6), paint(i % 2 ? '#3f7fd8' : '#e2475f'), on(mm, s * (half + 0.85), 1.1));
      put(still, ball(0.13, 8, 6), paint('#ffc531'), on(mm, s * (half + 0.85), 1.9));
    }
    for (const [a, b] of caves) {
      const w = half + 2.4, tall = Math.max(8.6, half * 0.95), pos = [], idx = [], N = 14;
      for (let mm = a, row = 0; mm <= b; mm += 2, row++) {
        const p = at(mm, 0);
        for (let j = 0; j <= N; j++) {
          const t = (j / N) * Math.PI, side = -Math.cos(t) * w, rough = 1 + (noise3(j * 0.7, mm * 0.2, 9) - 0.5) * 0.14;
          const q = at(mm, side * rough);
          pos.push(q.x, p.y - 0.4 + Math.sin(t) * tall * rough, q.z);
          if (mm + 2 <= b && j < N) { const v = row * (N + 1) + j; idx.push(v, v + 1, v + N + 1, v + 1, v + N + 2, v + N + 1); }
        }
        if (row % 2 === 0) {
          const rib = put(still, new THREE.TorusGeometry(1, 0.05, 6, 20, Math.PI).scale(w, tall, 5), paint(row % 4 ? '#8fd4f4' : '#d5f1ff', { rough: 0.2 }), [p.x, p.y - 0.3, p.z], [0, p.heading, 0]);
          rib.castShadow = false;
          for (let j = 1; j < 8; j++) { const t = (j / 8) * Math.PI, q = at(mm, -Math.cos(t) * (w - 0.5)); bulbs.push([q.x, p.y + Math.sin(t) * (tall - 0.5), q.z]); }
          for (const s of [-1, 1]) put(still, cone(0.16, 1 + (row % 3) * 0.4, 6), paint('#c9efff', { rough: 0.2 }), on(mm + 1, s * w * 0.45, tall * 0.84 - 0.6), [Math.PI, 0, 0]);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      scene.add(new THREE.Mesh(g, shell));
    }
    for (const [a, b] of gaps) for (let mm = a; mm <= b; mm += 3.5) {
      const p = at(mm, 0), turn = [0, p.heading, 0];
      put(still, box(half * 2 + 3, 0.34, 0.5), wood, [p.x, p.y - 0.75, p.z], turn);
      for (const s of [-1, 1]) {
        put(still, cyl(0.1, 0.12, 2, 7), wood, on(mm, s * (half + 1.3), 0.7));
        const from = at(mm, s * (half + 1.3)), to = at(Math.min(b, mm + 3.5), s * (half + 1.3)), flat = Math.hypot(to.x - from.x, to.z - from.z), d = Math.hypot(flat, to.y - from.y);
        if (d > 0.5) for (const up of [0.9, 1.6]) put(still, cyl(0.05, 0.05, d, 5).rotateX(Math.PI / 2), paint('#d8b98a'), [(from.x + to.x) / 2, (from.y + to.y) / 2 + up, (from.z + to.z) / 2], [Math.atan2(from.y - to.y, flat), Math.atan2(to.x - from.x, to.z - from.z), 0]);
      }
      if (Math.round((mm - a) / 3.5) % 3 === 1) for (const s of [-1, 1]) put(still, cyl(0.28, 0.42, 17, 8), paint('#6e5540'), on(mm, s * half * 0.8, -9));
    }
    if (spec.arches) for (let mm = 12; mm < length - 6; mm += 11) if (safe(mm, 1)) {
      const p = at(mm, 0), w = half + 1.6;
      for (const s of [-1, 1]) put(still, cyl(0.07, 0.09, 5, 7), wood, on(mm, s * w, 2.3));
      for (let j = 0; j <= 16; j++) { const t = (j / 16) * Math.PI, q = at(mm, -Math.cos(t) * w); bulbs.push([q.x, p.y + 4.8 + Math.sin(t) * 3.8, q.z]); }
    }
    if (spec.houses) {
      const tints = ['#c0405a', '#3f7fb8', '#c98a3a', '#5f9a5a', '#8a5bb8'];
      for (let mm = 10, i = 0; mm < length - 4; mm += 15, i++) {
        if (!safe(mm)) continue;
        for (const s of [-1, 1]) {
          const p = at(mm + (s > 0 ? 5 : 0), s * (half + 6.4)), y = ground(p.x, p.z);
          if (y.out < 4.5) continue;
          const g = group(still, p.x, y.y - 0.3, p.z, p.heading + (s > 0 ? Math.PI / 2 : -Math.PI / 2)), tall = 2.8 + (i % 3) * 0.7;
          put(g, box(4, tall, 3.6, 0.06), paint(tints[(i * 2 + (s > 0 ? 1 : 0)) % 5], { rough: 0.8 }), [0, tall / 2, 0]);
          for (const q of [-1, 1]) {
            put(g, box(2.9, 0.34, 4.4, 0.12), white, [q * 1.15, tall + 0.75, 0], [0, 0, -q * 0.72]);
            put(g, box(0.8, 0.9, 0.08), glow('#ffd98a', 0.9, 2.4), [q * 1.1, tall * 0.55, 1.82]);
          }
          put(g, box(0.9, 1.7, 0.1), paint('#5b3a28'), [0, 0.95, 1.82]);
          put(g, box(0.6, 1.5, 0.6), paint('#8d6b5c'), [1.1, tall + 1.5, -0.8]);
        }
        const a = on(mm, -(half + 2), 7.6), b = on(mm, half + 2, 7.6);
        for (const s of [-1, 1]) put(still, cyl(0.08, 0.1, 7.8, 7), wood, on(mm, s * (half + 2), 3.7));
        bulbs.push(...swag(a, b, ice ? 14 : 30, 0.9));
      }
    }
    if (spec.giants) for (let mm = 16, i = 0; mm < length; mm += 24, i++) {
      const s = i % 2 ? 1 : -1, k = 2.2 + (i % 3) * 0.8, p = at(mm, s * (half + 5 + k * 1.4)), y = ground(p.x, p.z);
      if (y.out < k * 1.3 + 1.5) continue;
      const g = group(still, p.x, y.y - 0.4, p.z, p.heading + Math.PI + s * 0.7), scarf = paint(['#e2475f', '#3f7fd8', '#2fbf6a'][i % 3]);
      g.scale.setScalar(k);
      put(g, ball(0.95, 20, 14), white, [0, 0.8, 0]);
      put(g, ball(0.7, 20, 14), white, [0, 2.05, 0]);
      put(g, ball(0.48, 18, 12), white, [0, 3, 0]);
      put(g, new THREE.TorusGeometry(0.46, 0.13, 8, 20).rotateX(Math.PI / 2), scarf, [0, 2.62, 0]);
      put(g, cone(0.09, 0.6, 8), paint('#ff8a2e'), [0, 3, 0.7], [Math.PI / 2, 0, 0]);
      for (const e of [-1, 1]) {
        put(g, ball(0.07, 8, 6), paint('#20242e'), [e * 0.18, 3.15, 0.42]);
        put(g, cyl(0.05, 0.07, 1.3, 6), paint('#6a4a30'), [e * 1.05, 2.3, 0], [0, 0, e * -0.9]);
      }
      for (let b = 0; b < 3; b++) put(g, ball(0.08, 8, 6), paint('#20242e'), [0, 1.75 + b * 0.27, 0.68 - Math.abs(b - 1) * 0.04]);
      put(g, cyl(0.34, 0.38, 0.5, 16), paint('#20242e'), [0, 3.62, 0]);
      put(g, cyl(0.6, 0.6, 0.07, 18), paint('#20242e'), [0, 3.38, 0]);
    }
    if (spec.walls > 8) for (let mm = 6; mm < length; mm += 6) {
      const s = r() < 0.5 ? -1 : 1, h = 2 + r() * 3.5, p = at(mm, s * (half + 3.4 + r() * 1.5)), y = ground(p.x, p.z);
      if (y.out > 2.6) put(still, cone(0.5 + r() * 0.5, h, 5), paint(r() < 0.5 ? '#7cc8ee' : '#b5e4fa', { rough: 0.15 }), [p.x, y.y + h * 0.35, p.z], [(r() - 0.5) * 0.5, r() * 6, -s * 0.25]);
    }
    // Le public, à l'arrivée.
    for (let i = 0; i < 14; i++) {
      const s = i % 2 ? 1 : -1, p = at(length - 12 + (i >> 1) * 3.2, s * (half + 2.9 + (i % 3) * 0.5)), y = Math.max(ground(p.x, p.z).y, p.y + 0.25), coat = paint(['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a', '#7c5cd6', '#ff7a2e'][i % 6]);
      const g = group(still, p.x, y, p.z, p.heading + (s > 0 ? 1 : -1) * Math.PI / 2);
      put(g, cyl(0.2, 0.3, 0.95, 10), coat, [0, 0.85, 0]);
      for (const q of [-1, 1]) {
        put(g, cyl(0.1, 0.11, 0.5, 7), paint('#2c3550'), [q * 0.13, 0.25, 0]);
        put(g, cyl(0.07, 0.07, 0.6, 7), coat, [q * 0.34, i % 3 ? 1.5 : 1.05, 0.05], [0, 0, i % 3 ? -q * 0.5 : q * 0.3]);
      }
      put(g, ball(0.21), paint(['#f2c9a0', '#8d5a3a', '#e0ac7c'][i % 3]), [0, 1.52, 0]);
      put(g, ball(0.22).scale(1, 0.7, 1), coat, [0, 1.64, -0.01]);
    }
    for (const mm of piste.bumps) {
      const p = at(mm, 0);
      put(still, ball(1, 20, 10).scale(half * (ice ? 1 : 0.9), ice ? 0.34 : 0.6, ice ? 0.9 : 1.6), paint('#ffffff'), [p.x, p.y - 0.02, p.z], [p.slope, p.heading, 0]);
      put(still, box(half * 1.5, 0.05, 0.16), paint('#ff7a2e'), [p.x, p.y + (ice ? 0.33 : 0.59), p.z], [0, p.heading, 0]);
    }
    for (const mm of piste.turbos) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const p = at(mm + i * 1.1, s * Math.min(0.42, half * 0.3));
      put(still, box(Math.min(1.1, half * 0.7), 0.06, 0.26), glow('#ffb52e', 1.1, 2.6), [p.x, p.y + 0.1, p.z], [p.slope, p.heading - s * 0.75, 0], [1, 1, 1]);
    }
    bakeByArea(still, 90);
    if (bulbs.length) lamps(scene, bulbs, ['#fff1a8', '#ff8ab8', '#8fe0ff', '#a8ffb0'], ice ? 0.13 : 0.18);
    gates.forEach((g, i) => {
      const p = at(i ? length : 1.2, 0);
      g.position.set(p.x, p.y - 0.1, p.z);
      g.rotation.y = p.heading;
    });
    applyStyle(root);
    return piste;
  };
  piste.at = at;
  piste.ground = (x, z) => ground(x, z).y;
  piste.has = (x, z) => root.visible && M > 0 && z > Z[0] - 30 && z < Z[M - 1] + 24 && Math.abs(x - BX) < 390;
  // Sous la caméra et les pieds : la piste où elle passe, le terrain ailleurs.
  piste.floor = (x, z) => {
    if (!piste.has(x, z)) return 0;
    const g = ground(x, z), c = close(x, z);
    return g.out < 1.4 ? Math.max(c.y, g.y) : g.y;
  };
  return piste;
}

// L'aperçu pendant les réglages : la caméra survole la piste choisie, ou s'arrête au départ quand on
// change d'engin, de couleur ou d'adversaires. « dress(group) » pose ce qu'on verra au départ.
export function apercu(ctx, piste, { ready, dress, front = [], lay, near, tick, first = false }) {
  let who = null, m = 0, hold = 0, props = null, spin = 0, time = 0;
  const clear = () => { props?.removeFromParent(); props = null; };
  const refresh = () => {
    clear();
    props = group(ctx.moving);
    dress?.(props);
    lay?.(props);
    applyStyle(props);
  };
  const show = { pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 58, cut: true };
  ctx.updaters.push((dt) => {
    if (!who) return;
    tick?.(dt, (time += dt));
    if (hold > 0) {
      hold -= dt;
      spin += dt;
      if (near) {
        near(spin, show);
        if (hold <= 0) (show.cut = true, m = 0);
        return;
      }
      const p = piste.at(2.5), d = piste.half > 4 ? 8 : 6.2, a = p.heading + 0.28 + Math.sin(spin * 0.5) * 0.2;
      show.pos.set(p.x + Math.sin(a) * d, p.y + 1.9, p.z + Math.cos(a) * d);
      const q = piste.at(0.6);
      show.target.set(q.x, q.y + 0.8, q.z);
      if (hold <= 0) (show.cut = true, m = 0);
      return;
    }
    // Un survol complet en une douzaine de secondes, quelle que soit la longueur.
    m += dt * Math.max(16, piste.length / 12);
    if (m > piste.length + 4) (m = 0, show.cut = true);
    const back = piste.at(m - 13), here = piste.at(m + 9), up = piste.half > 4 ? 13 : 8.5;
    show.pos.set(back.x, Math.max(back.y + up, piste.floor(back.x, back.z) + 3), back.z);
    show.target.set(here.x, here.y + 0.5, here.z);
  });
  return {
    open(p) {
      ready();
      who = p;
      document.body.classList.toggle('en-vitrine', !ctx.duo?.());
      m = 0;
      hold = first ? 7 : 0;
      spin = 0;
      show.cut = true;
      piste.root.visible = true;
      refresh();
      p.walk.vitrine = show;
    },
    changed(key) {
      if (!who) return;
      ready();
      refresh();
      show.cut = true;
      if (front.includes(key)) (hold = near ? 9 : 5, spin = near ? spin : 0);
      else (hold = 0, m = 0);
    },
    close(p) {
      if (who !== p) return;
      who = null;
      document.body.classList.remove('en-vitrine');
      p.walk.vitrine = null;
      p.guest.cut = true;
      clear();
      piste.leave?.();
    },
  };
}
