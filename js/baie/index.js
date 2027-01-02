// La baie du Phare : une plage entière au bout d'un portail, avec sa mer, sa jetée, son estran et son
// phare. Construite à la première visite. Chaque activité a ses réglages, son aperçu et ses défis.
import { THREE, applyStyle, mat, settings, rng, noise3 } from '../core.js';
import { SolidGrid } from '../park/physics.js';
import { Particles } from '../effects.js';
import { bark } from '../arbres.js';
import { palm, leafPair, boulder } from '../rides/props.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, beam, board, bakeByArea, lamps, swag, cloth } from '../park/kit.js';
import { B, SEA, PHARE, JETEE, clamp, smooth, sol, floorAt, keepInside } from './lieu.js';
import { mer } from './mer.js';
import { portique } from './portail.js';
import { tuba } from './tuba.js';
import { surf } from './surf.js';
import { pedalo } from './pedalo.js';
import { ricochets } from './ricochets.js';
import { barbecue } from './barbecue.js';
import { gonflable } from './gonflable.js';
import { pecheAPied } from './peche.js';
import { phare } from './phare.js';
import { artifices } from './artifices.js';
import { concert } from './concert.js';
import { drones } from './drones.js';
import { cinema } from './cinema.js';
import { parade } from './parade.js';
import { mousse } from './mousse.js';
import { anniversaire } from './anniversaire.js';

const GOLD = '#ffc531';
export function buildBaie(park, { say, confetti }) {
  const root = group(park.group), site = group(root, B.x, 0, B.z), still = group(site), live = group(site), moving = group(root);
  const solids = [], spots = [], updaters = [], names = [], ciels = new Map(), rand = rng(2128);
  const wood = paint('#9a6a3c', { rough: 0.95 }), pale = paint('#c8a06a', { rough: 0.95 }), white = paint('#fff7ef', { rough: 0.6 }), rock = [paint('#8f8b93', { rough: 1 }), paint('#a8a2a4', { rough: 1 }), paint('#77737f', { rough: 1 })];
  const solid = (x, z, o) => solids.push({ x: B.x + x, z: B.z + z, ...o });
  const area = {
    id: 'baie', name: 'La baie du Phare', music: 'marins', solids, spots, far: 1000, center: B,
    spawn: { x: B.x, z: B.z - 17, facing: 0 },
    story: 'La baie du Phare : la mer est à vous. Suivez les ronds dorés !',
    floor: floorAt, ceiling: () => Infinity, lip: () => null, keepInside,
    place: (pos) => ({ name: names.find(([x, z, r]) => Math.hypot(pos.x - B.x - x, pos.z - B.z - z) < r)?.[3] ?? 'La plage de la baie', music: 'marins' }),
  };
  const sparks = new Particles(root, { capacity: 1100, size: 0.9, additive: true, gravity: -1.2, drag: 1.2, floor: -60 }), spray = new Particles(root, { capacity: 1000, size: 0.55, gravity: 9, drag: 0.6, floor: -3 });
  const ctx = {
    park, root, still, live, moving, solids, solid, spots, updaters, names, area, confetti, sparks, spray, rand, ciels, center: B, prefix: 'baie', rock,
    floor: floorAt, toast: (guest, text) => say(text), say,
    zone: (fn) => park.plus.ctx.zones.unshift(fn),
    duo: () => (park.joueurs?.() ?? 1) > 1, play: (guest) => park.fete.playPlace(guest), rideau: () => park.rideau?.(),
    spot(x, z, label, verb, run, r = 1.6) {
      const y = floorAt(B.x + x, B.z + z), s = { kind: 'use', x: B.x + x, y: y + 0.1, z: B.z + z, r, label, verb, use: (guest) => run(guest) };
      s.mark = put(live, new THREE.TorusGeometry(r * 0.78, 0.07, 6, 40).rotateX(Math.PI / 2), mat(GOLD, { glow: [0.9, 2] }), [x, y + 0.16, z]);
      spots.push(s);
      park.spots.push(s);
      return s;
    },
  };

  // ---------- Le sable, les dunes et le fond de la mer ----------
  {
    const g = new THREE.PlaneGeometry(2, 2, 260, 260).rotateX(-Math.PI / 2), p = g.attributes.position, colors = new Float32Array(p.count * 3), c = new THREE.Color(), q = new THREE.Color();
    const spread = (v) => Math.sign(v) * (Math.abs(v) < 0.62 ? Math.abs(v) * 125 : 77.5 + (Math.abs(v) - 0.62) ** 1.25 * 760);
    for (let i = 0; i < p.count; i++) {
      const x = spread(p.getX(i)), z = spread(p.getZ(i)) + 12, y = sol(x, z), grain = noise3(x * 0.5, 2, z * 0.5), wide = noise3(x * 0.045, 1, z * 0.045);
      p.setXYZ(i, x, y, z);
      c.set('#f0d9a4').lerp(q.set('#e2c284'), clamp(wide * 1.3 - 0.25, 0, 1)).multiplyScalar(0.94 + grain * 0.1);
      c.lerp(q.set('#c9a468'), smooth(-y, 0.12, 0.45) * 0.75); // le sable mouillé
      const herbe = smooth(y, 1.2, 5) * smooth(wide + grain * 0.3, 0.25, 0.6);
      c.lerp(q.set(wide > 0.5 ? '#8fb858' : '#6fa052'), herbe * 0.95);
      c.toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const pair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 }), ground = new THREE.Mesh(g, pair[settings.style]);
    ground.userData.pair = pair;
    ground.receiveShadow = true;
    site.add(ground);
  }
  Object.assign(ctx, { mer: mer(ctx) });
  // Les palmiers, les herbes des dunes et les rochers.
  const plant = (x, z, s, turn) => {
    const one = palm(), y = sol(x, z) - 0.1;
    put(still, one.trunk, bark(), [x, y, z], [0, turn, 0], [s, s, s]);
    put(still, one.fronds, leafPair('frond'), [x, y, z], [0, turn, 0], [s, s, s]);
    for (let i = 0; i < 3; i++) put(still, ball(0.2, 9, 7), paint('#7a4a24'), [x + Math.cos(turn) * 1.35 * s + Math.cos(i * 2.1) * 0.25, y + 6.3 * s, z - Math.sin(turn) * 1.35 * s + Math.sin(i * 2.1) * 0.25]);
  };
  for (const [x, z, s, t] of [[-7, -28, 0.9, 2.6], [12, -27, 1, 0.4], [-20, -27, 1.05, 1.2], [22, -28, 0.95, 2], [-52, -16, 1, 5.6], [-55, -6, 0.9, 5], [-47, -28, 1.1, 0.6], [52, -19, 1, 1.5], [47, -27, 1.1, 2.4], [28, -31, 0.9, 0.9]]) { plant(x, z, s, t); solid(x, z, { r: 0.4, tall: 5 }); }
  for (let i = 0, n = 0; n < 46 && i < 400; i++) { const a = rand() * 6.28, d = 62 + rand() * 120, x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > -34 && Math.abs(x) < 76 || sol(x, z) < 0.8) continue; n++; plant(x, z, 0.9 + rand() * 0.6, rand() * 6); }
  const blade = new THREE.ConeGeometry(0.05, 0.9, 4);
  for (let i = 0; i < 90; i++) { const x = (rand() - 0.5) * 128, z = -29 - rand() * 14, y = sol(x, z); if (Math.abs(x) < 5) continue; for (let k = 0; k < 5; k++) put(still, blade.clone(), paint(k % 2 ? '#8fae4c' : '#b8b85c', { rough: 1 }), [x + (rand() - 0.5) * 0.5, y + 0.35, z + (rand() - 0.5) * 0.5], [(rand() - 0.5) * 0.9, 0, (rand() - 0.5) * 0.9]); }
  const roc = (x, z, s, y = sol(x, z)) => put(still, boulder(Math.round(x * 3 + z), 2), rock[Math.floor(rand() * 3)], [x, y, z], [0, rand() * 6, 0], [s * (1 + rand() * 0.4), s * 0.72, s * (0.9 + rand() * 0.4)]);
  for (let i = 0; i < 62; i++) { const a = i * 0.34, far = 10.5 + rand() * 3.6, side = Math.sin(a), along = clamp(Math.cos(a) * 30, -2, 30); const x = PHARE.x + side * far, z = 6 + along * 0.72 + (Math.cos(a) > 0.6 ? far * 0.5 : 0); if (z < 13 && x < 64) continue; roc(x, z, 1.1 + rand() * 1.5); }
  for (const [x, z, s] of [[-70, 30, 4], [-76, 40, 5.5], [-66, 20, 2.6], [-82, 58, 6], [86, 44, 6], [96, 60, 7], [78, 30, 3.6], [-64, 46, 2.4]]) roc(x, z, s);
  for (const [x, z] of [[-41, 12], [-57, 13.4], [30, 11.5]]) { roc(x, z, 1.05); solid(x, z, { r: 1.1, tall: 1 }); }

  // ---------- La jetée de bois ----------
  {
    const { x, half, z0, z1, y } = JETEE;
    for (let z = z0 - 2.4; z < z1; z += 0.5) put(still, box(half * 2, 0.1, 0.46, 0.02), Math.round(z * 2) % 3 ? wood : pale, [x, Math.min(y, (z - z0 + 3) * 0.13) - 0.03, z]);
    for (let z = z0 + 2; z <= z1; z += 4) for (const s of [-1, 1]) { put(still, cyl(0.15, 0.17, 5, 9), wood, [x + s * half, -1.3, z]); put(still, ball(0.18, 10, 7), white, [x + s * half, 1.22, z]); solid(x + s * half, z, { r: 0.2, tall: 1.3 }); if (z + 4 <= z1) beam(still, [x + s * half, 1.05, z], [x + s * half, 1.05, z + 4], 0.035, white, 6); }
    lamps(live, [-1, 1].flatMap((s) => Array.from({ length: 10 }, (_, i) => [x + s * half, 1.42, z0 + 2 + i * 4])), ['#fff1a8', '#ffcf8a'], 0.12);
    const sign = board('La jetée', '#1c9fc4', 2.8, 0.7); sign.position.set(x, 3.2, z0 - 1); sign.rotation.y = Math.PI; live.add(sign);
    for (const s of [-1, 1]) put(still, cyl(0.06, 0.08, 3.6, 8), wood, [x + s * 1.6, 1.8, z0 - 1]);
  }
  // ---------- Le phare ----------
  {
    const { x, z, h } = PHARE, red = paint('#d8364a', { rough: 0.5 }), dark = paint('#33294a', { rough: 0.6 });
    put(still, cyl(5.4, 6, 0.9, 40), paint('#d8d0c4', { rough: 1 }), [x, 0.3, z]);
    for (let i = 0; i < 6; i++) put(still, cyl(2.15 + (5 - i) * 0.17, 2.32 + (5 - i) * 0.17, h / 6 + 0.02, 36), i % 2 ? red : white, [x, 0.7 + (i + 0.5) * (h / 6), z]);
    for (let i = 0; i < 7; i++) put(still, box(0.7, 1.1, 0.4, 0.08), glow('#ffdf8a', 0.25, 2.4), [x + Math.sin(2.6 + i * 1.1) * (2.95 - i * 0.12), 3 + i * 2.9, z + Math.cos(2.6 + i * 1.1) * (2.95 - i * 0.12)], [0, 2.6 + i * 1.1, 0]);
    put(still, cyl(3.5, 2.4, 0.9, 36), white, [x, h + 1, z]);
    put(still, cyl(3.5, 3.5, 0.16, 36), dark, [x, h + 1.5, z]);
    for (let i = 0; i < 20; i++) put(still, cyl(0.04, 0.04, 1.1, 6), dark, [x + Math.sin(i * 0.314) * 3.35, h + 2.1, z + Math.cos(i * 0.314) * 3.35]);
    put(still, ring(3.35, 0.06, 44), dark, [x, h + 2.65, z]);
    for (let i = 0; i < 10; i++) put(still, box(0.1, 3, 0.1, 0.02), dark, [x + Math.sin(i * 0.628) * 1.75, h + 3, z + Math.cos(i * 0.628) * 1.75]);
    put(still, new THREE.SphereGeometry(2.1, 30, 12, 0, 6.3, 0, 1.57), red, [x, h + 4.4, z], null, [1, 0.8, 1]);
    put(still, ring(2.05, 0.14, 36), paint(GOLD, { rough: 0.3, metal: 0.6 }), [x, h + 4.45, z]);
    put(still, ball(0.3), paint(GOLD, { rough: 0.3, metal: 0.6 }), [x, h + 6.2, z]); put(still, cyl(0.04, 0.05, 1.6, 6), dark, [x, h + 7, z]);
    put(still, box(1.5, 2.5, 0.4, 0.1), wood, [x, 1.9, z - 3.1]); put(still, new THREE.TorusGeometry(0.85, 0.16, 8, 22, Math.PI), white, [x, 3, z - 3.05]);
    for (let i = 0; i < 3; i++) put(still, box(2.4, 0.24, 0.6, 0.04), paint('#d8d0c4', { rough: 1 }), [x, 0.15 + i * 0.22, z - 5.2 + i * 0.6]);
    solid(x, z, { r: 3.3, tall: h });
    // La maison du gardien.
    put(still, box(5, 2.8, 3.8, 0.08), white, [x + 2.6, 1.4, z - 11.5]); put(still, cone(3.9, 2, 4), red, [x + 2.6, 3.8, z - 11.5], [0, Math.PI / 4, 0], [1, 1, 0.8]); put(still, box(0.9, 1.9, 0.1), paint('#2f6fb8'), [x + 0.02, 1, z - 11.5], [0, -Math.PI / 2, 0]); for (const k of [-1, 1]) put(still, box(0.1, 0.9, 0.9), glow('#ffdf8a', 0.25, 2), [x + 0.06, 1.7, z - 11.5 + k * 1.2]);
    solid(x + 2.6, z - 11.5, { hw: 2.7, hd: 2.1, tall: 3 });
  }
  // ---------- Les parasols, les serviettes et les vacanciers ----------
  const folk = [], tones = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf8a', '#8b4fc4', '#ff6fae'];
  const person = (x, z, ry, pose, o = {}) => { const v = new Visitor(live, { scale: o.scale ?? 1.02 + rand() * 0.1, wear: o.wear }); v.group.position.set(x, sol(x, z), z); v.group.rotation.y = ry; folk.push({ v, pose, x, z, ry, ...o }); return v; };
  for (const [x, z, i] of [[-15, 3, 0], [-8, 4.5, 1], [-22, -6.4, 2], [7, 4, 3], [34, 3, 4], [41, 4, 5], [-35, 3, 1], [-46, 4, 3]]) {
    const g = group(still, x, 0, z, i);
    put(g, cyl(0.04, 0.05, 2.5, 8), white, [0, 1.2, 0], [0.12, 0, 0]);
    put(g, new THREE.ConeGeometry(1.7, 0.62, 16, 1, true), cloth(tones[i], '#fff7ef', 16), [0, 2.35, 0.15], [0.12, 0, 0]);
    for (const s of [-1, 1]) { put(g, box(0.85, 0.03, 1.8, 0.01), paint(tones[(i + 2 + s) % 6], { rough: 1 }), [s * 0.95, 0.03, 0.9]); for (const k of [-0.6, 0, 0.6]) put(g, box(0.86, 0.034, 0.16, 0.01), white, [s * 0.95, 0.032, 0.9 + k]); }
    put(g, box(0.5, 0.36, 0.34, 0.06), paint(tones[(i + 3) % 6]), [0, 0.18, 1.5]); put(g, box(0.52, 0.08, 0.36, 0.03), white, [0, 0.38, 1.5]);
    solid(x, z, { r: 0.35, tall: 2 });
  }
  for (const [x, z, ry, pose] of [[-12, 6.5, 0.3, 'wave'], [-11, 7, -2, 'stand'], [3, 9, 0.2, 'cheer'], [37, 5, 2.4, 'clap'], [38, 6.4, -0.6, 'dance'], [-38, 6, 1, 'stand'], [26, -10, 1.4, 'wave'], [-4, -7, 0.5, 'stand']]) person(x, z, ry, pose);
  const walkers = [0, 1, 2, 3].map((i) => ({ v: person(0, 0, 0, 'march'), a: i * 1.6, s: (i % 2 ? 1 : -1) * 0.055, r: 1 + i * 0.1 }));
  for (const w of walkers) folk.find((q) => q.v === w.v).walk = w;
  // Les mouettes tournent au-dessus de l'eau.
  const gulls = Array.from({ length: 9 }, (_, i) => { const g = group(live), w = paint('#ffffff', { rough: 0.7 }); put(g, ball(0.2, 10, 7), w, [0, 0, 0], null, [0.8, 0.7, 2]); put(g, cone(0.05, 0.16, 6), paint('#ff9a2a'), [0, 0, 0.46], [Math.PI / 2, 0, 0]); const wings = [-1, 1].map((s) => { const a = group(g); put(a, box(0.85, 0.03, 0.26, 0.01), w, [s * 0.45, 0, 0]); put(a, box(0.24, 0.03, 0.18, 0.01), paint('#3a3a4a'), [s * 0.95, 0, -0.03]); return a; }); return { g, wings, p: i * 2.3, r: 14 + (i % 4) * 9, h: 9 + (i % 3) * 4, cx: (i - 4) * 14, cz: 40 + (i % 3) * 16 }; });
  // Au loin, des voiliers passent.
  const voiliers = [0, 1, 2, 3].map((i) => { const g = group(live, -160 + i * 90, SEA, 210 + (i % 2) * 70), hull = paint(tones[i], { rough: 0.5 }); put(g, ball(1, 18, 10), hull, [0, 0.4, 0], null, [5, 1.3, 1.5]); put(g, cyl(0.1, 0.13, 11, 8), wood, [0, 6, 0]); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(4.6, 0.4); s.quadraticCurveTo(2.6, 5, 0, 9.4); put(g, new THREE.ShapeGeometry(s, 8), paint('#ffffff', { side: THREE.DoubleSide }), [0.2, 1.8, 0]); const j = new THREE.Shape(); j.moveTo(0, 0); j.lineTo(-3.6, 0.2); j.quadraticCurveTo(-1.6, 3.6, 0, 7.6); put(g, new THREE.ShapeGeometry(j, 8), paint(tones[(i + 2) % 6], { side: THREE.DoubleSide }), [-0.2, 2, 0]); return g; });
  let ola = 0;
  ctx.ola = (s = 2.5) => (ola = s);
  const tick = (dt, time) => {
    ola = Math.max(0, ola - dt);
    for (const q of folk) {
      if (q.walk) { const w = q.walk; w.a += w.s * dt; const x = Math.sin(w.a) * 34, z = 2.6 + Math.cos(w.a * 2) * 0.7 + w.r; q.v.group.position.set(x, sol(x, z), z); q.v.group.rotation.y = Math.cos(w.a) * w.s > 0 ? Math.PI / 2 : -Math.PI / 2; poses.march(q.v, time * 0.75); continue; }
      (ola > 0 ? poses.cheer : poses[q.pose])(q.v, time);
    }
    for (const q of gulls) { const a = time * 0.16 + q.p; q.g.position.set(q.cx + Math.sin(a) * q.r, q.h + Math.sin(time * 0.7 + q.p) * 1.2, q.cz + Math.cos(a) * q.r * 0.7); q.g.rotation.set(0, a + Math.PI / 2, 0.25); const f = Math.sin(time * 5 + q.p) * (0.5 + 0.4 * Math.sin(time * 0.5 + q.p)); q.wings[0].rotation.z = -f; q.wings[1].rotation.z = f; }
    voiliers.forEach((g, i) => { g.position.x = ((time * (1.1 + i * 0.2) + i * 120) % 560) - 280; g.position.y = SEA + Math.sin(time * 0.9 + i) * 0.16; g.rotation.z = Math.sin(time * 0.7 + i * 2) * 0.05; });
  };

  // ---------- Le portail du retour et son allée de planches ----------
  for (let i = 0; i < 26; i++) put(still, box(3.4, 0.07, 0.62, 0.02), i % 3 ? pale : wood, [Math.sin(i * 0.4) * 0.1, 0.03, -23.5 + i * 0.74], [0, Math.sin(i * 1.7) * 0.03, 0]);
  area.gate = portique(site, { x: 0, z: -25, ry: 0, title: 'Le Parc', color: '#e2475f', baie: false });
  for (const s of area.gate.solids) solid(s.x, s.z, { r: s.r, tall: s.tall });
  { const crossed = area.gate.crossed; area.gate.crossed = (w) => crossed({ pos: { x: w.pos.x - B.x, y: w.pos.y, z: w.pos.z - B.z } }, w); }
  { const title = board('La baie du Phare', '#1c9fc4', 6.4, 1.1); title.position.set(0, 4.1, -12); title.rotation.y = Math.PI; live.add(title); for (const s of [-1, 1]) { put(still, cyl(0.09, 0.12, 4.6, 8), wood, [s * 3.3, 2.3, -12]); solid(s * 3.3, -12, { r: 0.25, tall: 4 }); } }

  for (const build of [tuba, surf, pedalo, ricochets, barbecue, gonflable, pecheAPied, phare, artifices, concert, drones, cinema, parade, mousse, anniversaire]) build(ctx);

  const gestes = {
    up: { label: 'Lancer une ola', run: (p) => { ola = 3; sound.cheer?.(); p.walk.emote?.('coucou'); say('Toute la plage lève les bras !'); } },
    down: { label: 'Sauter dans les vagues', run: (p) => { const w = p.walk; w.vy = 7; sound.splash?.(); for (let i = 0; i < 24; i++) spray.emit(new THREE.Vector3(w.pos.x, w.pos.y + 0.2, w.pos.z), new THREE.Vector3((Math.random() - 0.5) * 5, 3 + Math.random() * 3, (Math.random() - 0.5) * 5), '#dff6ff', 0.9, 1); } },
  };
  park.plus.ctx.zones.push((p) => (!p.guest.riding && p.walk.course === area && !park.croix?.defis.runs.get(p) ? { up: gestes.up, down: p.walk.pos.y < -0.3 ? gestes.down : undefined } : null));

  bakeByArea(still, 50);
  applyStyle(root);
  area.grid = new SolidGrid(solids);
  area.group = root;
  root.visible = false;
  area.update = (dt, time, guests) => {
    const on = guests.length > 0;
    root.visible = on;
    if (!on) { if (area.was) park.ciel = null; area.was = false; return; }
    area.was = true;
    // Le ciel demandé par une partie ou par un aperçu : le dernier qui a parlé l'emporte.
    park.ciel = [...ciels.values()].at(-1) ?? null;
    const noir = ctx.mer.uniforms.noir, sombre = park.ciel?.night ?? 0; noir.value += (sombre - noir.value) * Math.min(1, dt * 1.2);
    tick(dt, time);
    for (const u of updaters) u(dt, time, guests);
    sparks.update(dt);
    spray.update(dt);
    for (const s of spots) s.mark?.scale.setScalar(1 + Math.sin(time * 2 + s.x) * 0.04);
  };
  area.tuba = ctx.tuba;
  return area;
}
