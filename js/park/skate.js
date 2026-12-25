// Le mini-parc de glisse : rampes, table, tremplins, marches et barre, pour les rollers et le skateboard.
import { THREE, mat, mesh, canvasTexture, rng } from '../core.js';
import { SKATE } from '../layout.js';
import { paint, glow, box, cyl, ball, put, group, beam, board, lamps, swag, bakeByArea } from './kit.js';
import { Visitor } from './crowd.js';

const rand = rng(233);
const between = (a, b) => a + rand() * (b - a);
const smooth = (t) => Math.max(0, Math.min(1, t));

// ---------- Le relief (u, v : écarts au centre du parc de glisse) ----------
const R = 4.2;
const QUARTER = { from: 20.6, to: 24, half: 11 };
const QH = R - Math.sqrt(R * R - (QUARTER.to - QUARTER.from) ** 2);
const FUNBOX = { flat: 3.5, run: 2.6, half: 2.5, h: 0.9 };
const KICKERS = [{ from: -16, to: -12.8, v0: -11, v1: -8, dir: 1 }, { from: 12.8, to: 16, v0: 8, v1: 11, dir: -1 }];
const KH = 1.1;
const STEPS = { from: 5, step: 0.8, rise: 0.22, v0: -13.5, v1: -9, flat: 9.4, to: 12.2 };
const BANK = { from: 13.4, to: 16.4, half: 14, h: 1.15 };
export const RAIL = { from: -12, to: 3, v: 8, h: 0.55 };

// Hauteur du sol sous (x, z). « y » est la hauteur actuelle : la barre ne porte que celui qui saute dessus.
export function skateFloor(x, z, y = 0) {
  const u = x - SKATE.x, v = z - SKATE.z;
  if (Math.abs(u) > SKATE.w / 2 || Math.abs(v) > SKATE.d / 2) return 0;
  const au = Math.abs(u), av = Math.abs(v);
  let h = 0;
  if (au > QUARTER.from && av <= QUARTER.half) h = au >= QUARTER.to ? QH : R - Math.sqrt(R * R - (au - QUARTER.from) ** 2);
  if (av <= FUNBOX.half && au < FUNBOX.flat + FUNBOX.run) h = Math.max(h, FUNBOX.h * smooth((FUNBOX.flat + FUNBOX.run - au) / FUNBOX.run));
  for (const k of KICKERS) {
    if (u < k.from || u > k.to || v < k.v0 || v > k.v1) continue;
    const t = k.dir > 0 ? (u - k.from) / (k.to - k.from) : (k.to - u) / (k.to - k.from);
    h = Math.max(h, KH * t ** 1.5);
  }
  if (v >= STEPS.v0 && v <= STEPS.v1 && u >= STEPS.from && u <= STEPS.to) {
    const top = STEPS.rise * 4;
    const up = Math.min(4, Math.floor((u - STEPS.from) / STEPS.step) + 1) * STEPS.rise;
    h = Math.max(h, u <= STEPS.flat ? Math.min(top, up) : top * smooth((STEPS.to - u) / (STEPS.to - STEPS.flat)));
  }
  if (au <= BANK.half && v > BANK.from) h = Math.max(h, BANK.h * smooth((v - BANK.from) / (BANK.to - BANK.from)));
  if (y >= RAIL.h - 0.12 && u > RAIL.from && u < RAIL.to && Math.abs(v - RAIL.v) < 0.42) h = Math.max(h, RAIL.h);
  return h;
}

// Franchit-on le bord d'une rampe en la montant ? Alors on décolle, avec la pente du bord.
export function skateLip(x0, z0, x1, z1) {
  const u0 = x0 - SKATE.x, u1 = x1 - SKATE.x, v = z1 - SKATE.z;
  if (Math.abs(v) <= QUARTER.half) {
    for (const s of [-1, 1]) if (s * u0 < QUARTER.to && s * u1 >= QUARTER.to) return { slope: 1.35, quarter: true };
  }
  for (const k of KICKERS) {
    const lip = k.dir > 0 ? k.to : k.from;
    if (v >= k.v0 && v <= k.v1 && (u0 - lip) * k.dir < 0 && (u1 - lip) * k.dir >= 0) return { slope: 0.85, quarter: false };
  }
  return null;
}
export function onRail(x, z, y) {
  const u = x - SKATE.x, v = z - SKATE.z;
  return Math.abs(y - RAIL.h) < 0.06 && u > RAIL.from && u < RAIL.to && Math.abs(v - RAIL.v) < 0.42;
}

// Un volume dont le dessus suit la fonction « height » le long de u, sur une largeur en v.
function slab(parent, pair, u0, u1, v0, v1, height, parts = 14) {
  const pos = [], uv = [];
  const quad = (a, b, c, d) => {
    for (const p of [a, b, c, a, c, d]) {
      pos.push(SKATE.x + p[0], p[1], SKATE.z + p[2]);
      uv.push(p[0] / 4, (p[2] + p[1]) / 4);
    }
  };
  for (let i = 0; i < parts; i++) {
    const a = u0 + ((u1 - u0) * i) / parts, b = u0 + ((u1 - u0) * (i + 1)) / parts;
    const ha = height(a), hb = height(b);
    quad([a, ha, v0], [a, ha, v1], [b, hb, v1], [b, hb, v0]); // dessus
    quad([a, 0, v0], [a, ha, v0], [b, hb, v0], [b, 0, v0]);
    quad([b, 0, v1], [b, hb, v1], [a, ha, v1], [a, 0, v1]);
  }
  quad([u0, 0, v1], [u0, height(u0), v1], [u0, height(u0), v0], [u0, 0, v0]);
  quad([u1, 0, v0], [u1, height(u1), v0], [u1, height(u1), v1], [u1, 0, v1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return put(parent, g, pair, [0, 0, 0]);
}

export function buildSkate(parent, solids) {
  const root = group(parent);
  const still = group(root), moving = group(root);
  const benches = [], bulbs = [];
  const at = (u, v, y = 0) => [SKATE.x + u, y, SKATE.z + v];
  const block = (u, v, r, h) => solids.push({ x: SKATE.x + u, z: SKATE.z + v, r, ...(h ? { h } : {}) });
  const wood = paint('#c98a50', { rough: 0.7, side: THREE.DoubleSide });
  const concrete = paint('#b9b4c4', { rough: 0.85, side: THREE.DoubleSide });
  const metal = paint('#e3e7ef', { rough: 0.25, metal: 0.85 });
  const dark = paint('#2f2a45', { rough: 0.6, metal: 0.3 });
  const coping = paint('#e2475f', { rough: 0.3, metal: 0.6 });

  // La dalle, avec de grandes formes de couleur et les couloirs d'élan.
  const floorMap = canvasTexture(1040, 680, (g, W, H) => {
    g.fillStyle = '#a9a6b2';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 3000; i++) { g.fillStyle = rand() < 0.5 ? '#9d9aa6' : '#b6b3bf'; g.fillRect(rand() * W, rand() * H, 2, 2); }
    for (const color of ['#e2475f', '#ffc531', '#3f7fd8', '#2fbf6a', '#ff7ab8', '#8b4fc4']) {
      g.fillStyle = color;
      g.globalAlpha = 0.55;
      g.beginPath();
      g.arc(between(100, W - 100), between(100, H - 100), between(30, 80), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    g.setLineDash([26, 22]);
    g.strokeRect(46, 46, W - 92, H - 92);
  });
  mesh(new THREE.PlaneGeometry(SKATE.w + 1, SKATE.d + 1).rotateX(-Math.PI / 2), mat('#ffffff', { map: floorMap, realColor: '#c4bfb8', rough: 0.9 }), { parent: root, pos: [SKATE.x, 0.05, SKATE.z], cast: false });

  // Les deux grandes courbes et leur plateforme.
  for (const s of [-1, 1]) {
    const inner = s > 0 ? [QUARTER.from, QUARTER.to] : [-QUARTER.to, -QUARTER.from];
    slab(still, wood, inner[0], inner[1], -QUARTER.half, QUARTER.half, (u) => R - Math.sqrt(R * R - (Math.abs(u) - QUARTER.from) ** 2), 16);
    const deck = s > 0 ? [QUARTER.to, 26] : [-26, -QUARTER.to];
    slab(still, concrete, deck[0], deck[1], -QUARTER.half, QUARTER.half, () => QH, 1);
    beam(still, at(s * QUARTER.to, -QUARTER.half, QH + 0.03), at(s * QUARTER.to, QUARTER.half, QH + 0.03), 0.09, coping, 10);
    for (let v = -QUARTER.half; v <= QUARTER.half; v += 2.75) put(still, cyl(0.05, 0.05, 1, 6), metal, at(s * 25.9, v, QH + 0.5));
    beam(still, at(s * 25.9, -QUARTER.half, QH + 1), at(s * 25.9, QUARTER.half, QH + 1), 0.05, metal, 6);
    for (let v = -QUARTER.half; v <= QUARTER.half; v += 1.4) block(s * 26.2, v, 0.8);
  }

  // La table centrale et ses deux plans inclinés.
  slab(still, concrete, -FUNBOX.flat - FUNBOX.run, FUNBOX.flat + FUNBOX.run, -FUNBOX.half, FUNBOX.half,
    (u) => FUNBOX.h * smooth((FUNBOX.flat + FUNBOX.run - Math.abs(u)) / FUNBOX.run), 61);
  for (const v of [-FUNBOX.half, FUNBOX.half]) beam(still, at(-FUNBOX.flat, v, FUNBOX.h + 0.02), at(FUNBOX.flat, v, FUNBOX.h + 0.02), 0.06, coping, 8);

  // Les tremplins.
  for (const k of KICKERS) {
    slab(still, wood, k.from, k.to, k.v0, k.v1, (u) => KH * Math.max(0, k.dir > 0 ? (u - k.from) / (k.to - k.from) : (k.to - u) / (k.to - k.from)) ** 1.5, 10);
    const lip = k.dir > 0 ? k.to : k.from;
    beam(still, at(lip, k.v0, KH + 0.02), at(lip, k.v1, KH + 0.02), 0.06, coping, 8);
  }

  // Les marches, le palier et la pente.
  for (let i = 0; i < 4; i++) slab(still, concrete, STEPS.from + i * STEPS.step, STEPS.from + (i + 1) * STEPS.step, STEPS.v0, STEPS.v1, () => (i + 1) * STEPS.rise, 1);
  slab(still, concrete, STEPS.from + 4 * STEPS.step, STEPS.flat, STEPS.v0, STEPS.v1, () => 4 * STEPS.rise, 1);
  slab(still, wood, STEPS.flat, STEPS.to, STEPS.v0, STEPS.v1, (u) => 4 * STEPS.rise * smooth((STEPS.to - u) / (STEPS.to - STEPS.flat)), 8);

  // La grande pente du fond.
  {
    const pos = [];
    const quad = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) pos.push(...at(p[0], p[2], p[1])); };
    quad([-BANK.half, 0, BANK.from], [-BANK.half, BANK.h, BANK.to], [BANK.half, BANK.h, BANK.to], [BANK.half, 0, BANK.from]);
    quad([-BANK.half, BANK.h, BANK.to], [-BANK.half, BANK.h, 17], [BANK.half, BANK.h, 17], [BANK.half, BANK.h, BANK.to]);
    for (const s of [-BANK.half, BANK.half]) quad([s, 0, BANK.from], [s, 0, 17], [s, BANK.h, 17], [s, BANK.h, BANK.to]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.computeVertexNormals();
    put(still, g, concrete, [0, 0, 0]);
  }

  // La barre de glisse.
  beam(still, at(RAIL.from, RAIL.v, RAIL.h - 0.05), at(RAIL.to, RAIL.v, RAIL.h - 0.05), 0.07, coping, 10);
  for (let u = RAIL.from + 0.3; u < RAIL.to; u += 2.1) put(still, cyl(0.06, 0.08, RAIL.h - 0.1, 8), dark, at(u, RAIL.v, (RAIL.h - 0.1) / 2));
  solids.push({ x: SKATE.x + (RAIL.from + RAIL.to) / 2, z: SKATE.z + RAIL.v, hw: (RAIL.to - RAIL.from) / 2, hd: 0.14, h: RAIL.h - 0.13 });

  // Les murs peints du fond.
  const graffiti = (word, hue) => canvasTexture(512, 160, (g, W, H) => {
    g.fillStyle = `hsl(${hue},55%,62%)`;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      g.fillStyle = `hsl(${(hue + between(40, 320)) % 360},85%,${between(48, 70)}%)`;
      g.beginPath();
      g.arc(between(0, W), between(0, H), between(8, 34), 0, Math.PI * 2);
      g.fill();
    }
    g.font = '900 108px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 20;
    g.strokeStyle = '#1d1a2e';
    g.strokeText(word, W / 2, H / 2 + 4);
    g.fillStyle = '#fff7ef';
    g.fillText(word, W / 2, H / 2 + 4);
  });
  [['ROULE !', 200], ['SKATE', 330], ['ROLLER', 40], ['GLISSE', 130]].forEach(([word, hue], i) => {
    const u = -15 + i * 10;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: graffiti(word, hue), color: '#d8d4d0', side: THREE.DoubleSide }));
    wall.position.set(SKATE.x + u, BANK.h + 1.5, SKATE.z + 17.2);
    root.add(wall);
    put(still, box(10, 0.18, 0.3, 0.05), dark, at(u, 17.25, BANK.h + 3.05));
  });
  for (let u = -20; u <= 20; u += 1.6) block(u, 17.4, 0.9, BANK.h + 3);

  // La clôture basse, ouverte face au parc.
  const rail = paint('#12b5a5', { rough: 0.4 });
  const fenceLine = (a, b) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    for (let i = 0; i <= n; i++) {
      const u = a[0] + ((b[0] - a[0]) * i) / n, v = a[1] + ((b[1] - a[1]) * i) / n;
      put(still, cyl(0.07, 0.07, 1, 8), rail, at(u, v, 0.5));
      put(still, ball(0.11, 8, 6), paint('#ffc531', { rough: 0.3 }), at(u, v, 1.04));
      block(u, v, 0.3, 1);
      if (i < n) {
        const nu = a[0] + ((b[0] - a[0]) * (i + 1)) / n, nv = a[1] + ((b[1] - a[1]) * (i + 1)) / n;
        for (const y of [0.45, 0.85]) beam(still, at(u, v, y), at(nu, nv, y), 0.035, rail, 6);
        block((u + nu) / 2, (v + nv) / 2, 0.75, 1);
      }
    }
  };
  fenceLine([-26.4, -17.4], [-4, -17.4]);
  fenceLine([4, -17.4], [26.4, -17.4]);
  for (const s of [-26.4, 26.4]) {
    fenceLine([s, -17.4], [s, -12.4]);
    fenceLine([s, 12.4], [s, 17.4]);
  }

  // Le portique d'entrée, les enceintes et les réverbères.
  for (const s of [-4, 4]) {
    put(still, cyl(0.22, 0.28, 4.6, 12), paint('#8b4fc4'), at(s, -17.4, 2.3));
    put(still, ball(0.34), glow('#ffe9a8', 0.5, 2.3), at(s, -17.4, 4.9));
    block(s, -17.4, 0.4);
  }
  const title = board('Skatepark', '#8b4fc4', 7.4, 1.5);
  title.position.set(SKATE.x, 4.2, SKATE.z - 17.4);
  title.rotation.y = Math.PI;
  const back = title.clone();
  back.rotation.y = 0;
  root.add(title, back);
  for (const p of swag(at(-4, -17.4, 4.6), at(4, -17.4, 4.6), 26, 0.3)) bulbs.push(p);
  const speakers = [];
  for (const [u, v] of [[-23, -15], [23, -15], [-23, 14.5], [23, 14.5]]) {
    put(still, box(1.3, 1.8, 0.8, 0.1), dark, at(u, v, 0.9));
    for (const y of [0.55, 1.35]) speakers.push(put(moving, cyl(0.34, 0.34, 0.08, 18).rotateX(Math.PI / 2), metal, at(u, v + (v < 0 ? 0.42 : -0.42), y)));
    block(u, v, 0.85, 1.8);
  }
  for (const [u, v] of [[-24.5, -14], [-12, -16.2], [12, -16.2], [24.5, -14], [-24.5, 15.5], [24.5, 15.5]]) {
    put(still, cyl(0.08, 0.12, 4.4, 8), dark, at(u, v, 2.2));
    put(still, box(0.9, 0.34, 0.5, 0.1), glow('#e8f6ff', 0.35, 2.4), at(u, v, 4.55));
    block(u, v, 0.22);
  }
  // Des bancs pour regarder.
  const bench = (u, v, ry) => {
    const x = SKATE.x + u, z = SKATE.z + v;
    benches.push({ x, z, ry });
    const g = group(still, x, 0.05, z, ry);
    put(g, box(1.9, 0.11, 0.6), paint('#b9793f', { rough: 0.75 }), [0, 0.47, 0]);
    put(g, box(1.9, 0.46, 0.09), paint('#b9793f', { rough: 0.75 }), [0, 0.91, -0.3], [-0.12, 0, 0]);
    for (const s of [-0.8, 0.8]) put(g, box(0.1, 0.47, 0.55), dark, [s, 0.23, 0]);
    for (const o of [-0.65, 0, 0.65]) solids.push({ x: x + Math.cos(ry) * o, z: z - Math.sin(ry) * o, r: 0.42, h: 0.75 });
  };
  bench(-12, -15.6, 0);
  bench(-7.5, -15.6, 0);
  bench(18.5, -15.6, 0);

  // Des patineurs qui tournent dans le parc, et des spectateurs qui les encouragent.
  const loop = new THREE.CatmullRomCurve3(
    [[-23, -3], [-14, -6], [-5, -1], [4, 0], [14, -3], [23, 1], [21, 6.5], [10, 4.5], [1, 12], [-12, 13.5], [-21, 7]]
      .map(([u, v]) => new THREE.Vector3(SKATE.x + u, 0, SKATE.z + v)),
    true, 'centripetal',
  );
  const length = loop.getLength();
  const skaters = [0, 1, 2].map((i) => {
    const who = new Visitor(moving, { scale: 1 + (i % 2) * 0.12 });
    const deck = group(who.group);
    const color = paint(['#e2475f', '#2fbf6a', '#3f7fd8'][i], { rough: 0.35 });
    put(deck, box(0.34, 0.05, 1.05, 0.02), color, [0, -0.04, 0]);
    for (const s of [-0.13, 0.13]) for (const d of [-0.36, 0.36]) put(deck, cyl(0.055, 0.055, 0.05, 10).rotateZ(Math.PI / 2), dark, [s, -0.085, d]);
    return { who, deck, d: (i / 3) * length, v: 6, hop: 0, next: between(3, 8), y: 0 };
  });
  const spectators = [[-17, -15.4, 0.2], [-2.5, 15, Math.PI], [15, -15.4, -0.1]].map(([u, v, ry]) => new Visitor(moving).stand(SKATE.x + u, SKATE.z + v, ry, 'cheer'));

  lamps(still, bulbs);
  bakeByArea(still);

  const p = new THREE.Vector3(), t = new THREE.Vector3();
  function update(dt, time, who, crowd) {
    const players = who.other ? [who, who.other] : [who];
    const near = players.some((w) => Math.hypot(w.x - SKATE.x, w.z - SKATE.z) < 75);
    moving.visible = near;
    if (!near) return;
    for (const sk of skaters) {
      loop.getPointAt((sk.d % length) / length, p);
      loop.getTangentAt((sk.d % length) / length, t);
      // On ne fonce pas sur le promeneur : on freine devant lui.
      const blocked = players.some((w) => {
        const dx = w.x - p.x, dz = w.z - p.z;
        return w.y < 3 && Math.hypot(dx, dz) < 2.6 && dx * t.x + dz * t.z > 0;
      });
      sk.v += ((blocked ? 0 : 6) - sk.v) * Math.min(1, dt * 4);
      sk.d += sk.v * dt;
      const ground = skateFloor(p.x, p.z, sk.y);
      sk.y += (ground - sk.y) * Math.min(1, dt * 14);
      sk.next -= dt;
      if (sk.next <= 0 && sk.v > 3) { sk.hop = 0.8; sk.next = between(4, 9); }
      sk.hop = Math.max(0, sk.hop - dt);
      const air = sk.hop > 0 ? Math.sin((1 - sk.hop / 0.8) * Math.PI) : 0;
      const g = sk.who.group;
      g.position.set(p.x, sk.y + 0.19 + air * 0.9, p.z);
      g.rotation.y = Math.atan2(t.x, t.z);
      sk.deck.rotation.z = air * Math.PI * 2 * (sk.hop > 0 ? 1 - sk.hop / 0.8 : 0);
      sk.who.legs[0].rotation.x = -0.25 - air * 0.5;
      sk.who.legs[1].rotation.x = 0.25 + air * 0.5;
      sk.who.arms[0].rotation.set(0, 0, -0.5 - air * 1.6);
      sk.who.arms[1].rotation.set(0, 0, 0.5 + air * 1.6);
    }
    for (const s of spectators) s.update(dt, time, who, crowd);
    speakers.forEach((s, i) => s.scale.setScalar(1 + Math.max(0, Math.sin(time * 12.5 + i)) * 0.12));
  }
  return { benches, update };
}
