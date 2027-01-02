// « Chez vous » : un vallon à soi au bout d'un portail. La maison, l'animal, le dressing, le studio de
// danse, le journal et le terrain de parcours y ont chacun leur coin. Construit à la première visite.
import { THREE, applyStyle, mat, settings, rng, noise3 } from '../core.js';
import { SolidGrid } from '../park/physics.js';
import { Particles } from '../effects.js';
import { broadleaf, foliage, bark, tinted } from '../arbres.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { sound } from '../audio.js';
import { paint, box, cyl, ball, cone, put, group, board, bakeByArea, lamps, swag } from '../park/kit.js';
import { portique } from '../baie/portail.js';
import { M, clamp, smooth, sol, floorAt, keepInside } from './lieu.js';
import { maison } from './maison.js';
import { animal } from './animal.js';
import { dressing } from './dressing.js';
import { danse } from './danse.js';
import { bureau } from './journal-lieu.js';
import { parcours } from './parcours.js';

const GOLD = '#ffc531';
export function buildMaison(park, { say, confetti, envie, journal, suiveurs }) {
  const root = group(park.group), site = group(root, M.x, 0, M.z), still = group(site), live = group(site), moving = group(root);
  const solids = [], spots = [], updaters = [], names = [], ciels = new Map(), rand = rng(4077);
  const wood = paint('#9a6a3c', { rough: 0.95 }), white = paint('#fff7ef', { rough: 0.6 }), stone = paint('#cfc6bb', { rough: 1 }), vert = paint('#4f9a46', { rough: 1 });
  const solid = (x, z, o) => solids.push({ x: M.x + x, z: M.z + z, ...o });
  const area = {
    id: 'maison', name: 'Chez vous', music: 'feerie', solids, spots, far: 900, center: M,
    spawn: { x: M.x, z: M.z - 23, facing: 0 },
    story: 'Chez vous : une maison, un jardin et un vallon rien qu’à vous. Suivez les ronds dorés !',
    floor: floorAt, ceiling: () => Infinity, lip: () => null, keepInside,
    place: (pos) => ({ name: names.find(([x, z, r]) => Math.hypot(pos.x - M.x - x, pos.z - M.z - z) < r)?.[3] ?? 'Votre jardin', music: 'feerie' }),
  };
  const sparks = new Particles(root, { capacity: 900, size: 0.7, additive: true, gravity: -1, drag: 1.2, floor: -60 }), spray = new Particles(root, { capacity: 700, size: 0.5, gravity: 8, drag: 0.6, floor: -3 });
  const ctx = {
    park, root, still, live, moving, solids, solid, spots, updaters, names, area, confetti, sparks, spray, rand, ciels, center: M, prefix: 'maison', envie, journal, suiveurs,
    floor: floorAt, toast: (guest, text) => say(text), say,
    zone: (fn) => park.plus.ctx.zones.unshift(fn),
    duo: () => (park.joueurs?.() ?? 1) > 1, play: (guest) => park.fete.playPlace(guest), rideau: () => park.rideau?.(),
    spot(x, z, label, verb, run, r = 1.6) {
      const y = floorAt(M.x + x, M.z + z), s = { kind: 'use', x: M.x + x, y: y + 0.1, z: M.z + z, r, label, verb, use: (guest) => run(guest) };
      s.mark = put(live, new THREE.TorusGeometry(r * 0.78, 0.07, 6, 40).rotateX(Math.PI / 2), mat(GOLD, { glow: [0.9, 2] }), [x, y + 0.16, z]);
      spots.push(s);
      park.spots.push(s);
      return s;
    },
  };

  // ---------- Le vallon ----------
  {
    const g = new THREE.PlaneGeometry(2, 2, 220, 220).rotateX(-Math.PI / 2), p = g.attributes.position, colors = new Float32Array(p.count * 3), c = new THREE.Color(), q = new THREE.Color();
    const spread = (v) => Math.sign(v) * (Math.abs(v) < 0.66 ? Math.abs(v) * 100 : 66 + (Math.abs(v) - 0.66) ** 1.25 * 760);
    for (let i = 0; i < p.count; i++) {
      const x = spread(p.getX(i)) + 8, z = spread(p.getZ(i)), y = sol(x, z), grain = noise3(x * 0.6, 2, z * 0.6), wide = noise3(x * 0.05, 1, z * 0.05);
      p.setXYZ(i, x, y, z);
      // Des bandes de tonte près de la maison, des prés plus haut.
      const tonte = Math.hypot(x, z) < 46 && Math.floor((x + z * 0.4 + 200) / 3) % 2 ? 1.05 : 0.98;
      c.set('#7fbe4c').lerp(q.set('#5fa546'), clamp(wide * 1.5 - 0.3, 0, 1)).multiplyScalar((0.93 + grain * 0.12) * tonte);
      c.lerp(q.set('#b9c95a'), smooth(y, 6, 20) * 0.5);
      c.lerp(q.set('#c9b07a'), smooth(-y, 0.02, 0.5) * 0.9); // le fond de l'étang
      c.toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const pair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 }), ground = new THREE.Mesh(g, pair[settings.style]);
    ground.userData.pair = pair;
    ground.receiveShadow = true;
    site.add(ground);
  }
  // L'étang, ses nénuphars et son ponton.
  {
    const eau = put(live, new THREE.CircleGeometry(8.6, 48).rotateX(-Math.PI / 2), mat('#4fb6d8', { rough: 0.08, metal: 0.1, realColor: '#4aa9cc' }), [-33, -0.34, 19], null, [1.35, 1, 1]);
    eau.receiveShadow = true;
    for (let i = 0; i < 16; i++) { const a = rand() * 6.28, r = 3 + rand() * 4.4, x = -33 + Math.sin(a) * r * 1.3, z = 19 + Math.cos(a) * r; put(still, cyl(0.45, 0.45, 0.03, 16, 1, false, 0.3, 5.7), paint(i % 3 ? '#4f9a4c' : '#62b058'), [x, -0.31, z], [0, i, 0]); if (i % 3 === 0) { put(still, ball(0.13, 9, 7), paint(i % 2 ? '#ff9ac0' : '#ffffff'), [x, -0.22, z], null, [1, 0.8, 1]); put(still, ball(0.05), paint('#ffd23f'), [x, -0.13, z]); } }
    for (let i = 0; i < 26; i++) { const a = rand() * 6.28, x = -33 + Math.sin(a) * 11.2, z = 19 + Math.cos(a) * 8.2; if (x > -25 && Math.abs(z - 15) < 4) continue; for (let k = 0; k < 4; k++) put(still, cyl(0.015, 0.03, 1.1 + rand() * 0.6, 4), vert, [x + rand() * 0.5, 0.2, z + rand() * 0.5], [(rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3]); put(still, cyl(0.055, 0.055, 0.26, 8), paint('#7a4a24'), [x + 0.25, 0.9, z + 0.25]); }
    for (let i = 0; i < 9; i++) put(still, box(0.5, 0.08, 2, 0.02), i % 3 ? wood : paint('#b98a54', { rough: 0.95 }), [-23.6 - i * 0.54, 0.02, 16]);
    solid(-35, 19, { r: 7.2, tall: 0.4 });
  }
  // ---------- L'allée, la clôture, la boîte aux lettres, les fleurs et les arbres ----------
  for (let i = 0; i < 34; i++) { const z = -26 + i * 0.99; for (let k = 0; k < 3; k++) put(still, cyl(0.42 + rand() * 0.12, 0.46, 0.06, 7), i % 3 ? stone : paint('#e0d8cc', { rough: 1 }), [(k - 1) * 0.92 + (rand() - 0.5) * 0.16, 0.03, z + (rand() - 0.5) * 0.2], [0, rand() * 6, 0]); }
  const chemin = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.round(d / 1.25); for (let i = 1; i < n; i++) put(still, cyl(0.5, 0.54, 0.05, 8), stone, [x0 + ((x1 - x0) * i) / n + (rand() - 0.5) * 0.3, 0.025, z0 + ((z1 - z0) * i) / n + (rand() - 0.5) * 0.3], [0, rand() * 6, 0]); };
  chemin(0, -4, -17, -6); chemin(0, -4, 18, -8); chemin(0, 2, -17, 12); chemin(0, 2, 20, 12); chemin(18, -8, 30, 2);
  const fence = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.round(d / 0.5), ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; put(still, box(0.22, 0.95, 0.06, 0.02), white, [x, 0.47, z], [0, ry, 0]); put(still, cone(0.15, 0.16, 4), white, [x, 1.02, z], [0, ry + Math.PI / 4, 0], [1, 1, 0.4]); } for (const y of [0.3, 0.7]) put(still, box(d, 0.08, 0.05, 0.02), white, [(x0 + x1) / 2, y, (z0 + z1) / 2], [0, ry, 0]); };
  fence(-42, -31, -4.6, -31); fence(4.6, -31, 64, -31); fence(-42, -31, -42, 6); fence(64, -31, 64, 33);
  put(still, cyl(0.06, 0.06, 1.1, 8), wood, [3.4, 0.55, -23]); put(still, box(0.5, 0.36, 0.7, 0.1), paint('#e2475f', { rough: 0.4 }), [3.4, 1.25, -23]); put(still, box(0.04, 0.3, 0.06, 0.01), paint(GOLD), [3.68, 1.45, -22.85]); solid(3.4, -23, { r: 0.35, tall: 1.5 });
  // Pas de fleurs sous la maison, la gloriette, la piste de danse, le dressing ni le coin de l'animal.
  const LIEUX = [[0, 14, 10, 7], [0, 1, 13.5, 4.5], [-17, 17, 6.5, 6.5], [20, 20, 7.5, 7.5], [18, -17, 7.5, 11.5], [-20, -11, 9.5, 9]];
  const fleurs = ['#ff5d8f', '#ffffff', '#ffd23f', '#8b6fe0', '#ff8a45'];
  for (let i = 0; i < 150; i++) { const a = rand() * 6.28, d = 16 + rand() * 46, x = Math.sin(a) * d + 8, z = Math.cos(a) * d * 0.7; if (Math.abs(x) < 3 || (x > 28 && x < 64 && z > -18 && z < 27) || Math.hypot((x + 33) / 1.35, z - 19) < 9 || LIEUX.some(([lx, lz, hw, hd]) => Math.abs(x - lx) < hw && Math.abs(z - lz) < hd)) continue; const y = sol(x, z); for (let k = 0; k < 3; k++) { const fx = x + (rand() - 0.5) * 1.4, fz = z + (rand() - 0.5) * 1.4; put(still, cyl(0.015, 0.02, 0.34, 4), vert, [fx, y + 0.15, fz]); put(still, ball(0.1, 8, 5), paint(fleurs[(i + k) % 5], { rough: 0.8 }), [fx, y + 0.35, fz], null, [1, 0.55, 1]); put(still, ball(0.04, 6, 4), paint('#ffb52e'), [fx, y + 0.39, fz]); } }
  const arbre = (x, z, s, i, green) => { const t = broadleaf(i % 7, ['chene', 'tilleul', 'bouleau', 'pommier'][i % 4]), y = sol(x, z) - 0.15, at = [x, y, z], ry = [0, rand() * 6, 0], k = [s, s, s]; put(still, t.trunk, bark(), at, ry, k); put(still, tinted(t.crown, green), bark(), at, ry, k); if (Math.hypot(x, z) < 90) put(still, tinted(t.leaves, green), foliage(), at, ry, k); };
  const greens = ['#6fb23c', '#55993a', '#8cbd3e', '#438c4a', '#e8a8c8'];
  [[-13, 24, 1.3], [-22, 27, 1.5], [13, 25, 1.4], [23, 28, 1.3], [-38, 0, 1.2], [-37, -22, 1.4], [-24, -26, 1.2], [26, -26, 1.3], [-10, -27, 1], [12, -28, 1.1], [2, 30, 1.5]].forEach(([x, z, s], i) => { arbre(x, z, s, i, greens[i % 5]); solid(x, z, { r: 0.5, tall: 4 }); });
  for (let i = 0, n = 0; n < 88 && i < 700; i++) { const a = rand() * 6.28, d = 58 + rand() ** 0.8 * 120, x = Math.sin(a) * d + 8, z = Math.cos(a) * d; if (noise3(x * 0.03, 7, z * 0.03) < 0.4 || (Math.abs(x - 11) < 58 && Math.abs(z) < 37)) continue; n++; arbre(x, z, 1.2 + rand(), n, greens[Math.floor(rand() * 4.3)]); }
  // Des voisins passent dire bonjour, et des papillons volent au-dessus des fleurs.
  const voisins = [[-6, -19, 0.8, 'wave'], [7.5, -16, -1, 'stand'], [-10, 5.5, 2.4, 'clap']].map(([x, z, ry, pose]) => { const v = new Visitor(live, { scale: 1 + rand() * 0.1 }); v.group.position.set(x, 0, z); v.group.rotation.y = ry; return { v, pose }; });
  const ailes = Array.from({ length: 14 }, (_, i) => { const g = group(live), c = paint(fleurs[i % 5], { rough: 0.6, side: THREE.DoubleSide }); const a = [-1, 1].map((s) => { const w = group(g); put(w, new THREE.CircleGeometry(0.11, 10).rotateX(-Math.PI / 2), c, [s * 0.1, 0, 0]); return w; }); return { g, a, x: (rand() - 0.3) * 50, z: (rand() - 0.5) * 44, p: rand() * 9 }; });
  let fete = 0;
  ctx.ola = (s = 3) => (fete = s);
  const tick = (dt, time) => {
    fete = Math.max(0, fete - dt);
    for (const q of voisins) (fete > 0 ? poses.cheer : poses[q.pose])(q.v, time);
    for (const q of ailes) { const t = time * 0.3 + q.p; q.g.position.set(q.x + Math.sin(t) * 3 + Math.sin(t * 2.7), 0.9 + Math.sin(t * 3.1) * 0.5 + Math.max(0, sol(q.x, q.z)), q.z + Math.cos(t * 1.3) * 3); q.g.rotation.y = t * 2; q.a.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(time * 16 + q.p) * 0.9; }); }
  };
  lamps(live, [...swag([-4, 3.4, -18], [0, 4.4, -18], 9, 0.5), ...swag([0, 4.4, -18], [4, 3.4, -18], 9, 0.5)], ['#fff1a8', '#ff9ac0', '#8fe0ff'], 0.09);
  for (const s of [-1, 1]) { put(still, cyl(0.08, 0.11, 3.5, 8), wood, [s * 4, 1.75, -18]); put(still, ball(0.16), paint(GOLD), [s * 4, 3.55, -18]); solid(s * 4, -18, { r: 0.25, tall: 3 }); }

  // ---------- Le portail du retour ----------
  area.gate = portique(site, { x: 0, z: -28, ry: 0, title: 'Le Parc', color: '#e2475f', baie: false, maison: false });
  for (const s of area.gate.solids) solid(s.x, s.z, { r: s.r, tall: s.tall });
  { const crossed = area.gate.crossed; area.gate.crossed = (w) => crossed({ pos: { x: w.pos.x - M.x, y: w.pos.y, z: w.pos.z - M.z } }, w); }
  { const title = board('Chez vous', '#8b4fc4', 4.2, 1); title.position.set(0, 4.95, -18); title.rotation.y = Math.PI; live.add(title); }

  for (const build of [maison, animal, dressing, danse, bureau, parcours]) build(ctx);

  const gestes = {
    up: { label: 'Saluer les voisins', run: (p) => { fete = 3; p.walk.emote?.('coucou'); sound.cheer?.(); say('Bonjour, voisin !'); } },
    down: { label: 'Jeter des pétales', run: (p) => { for (let i = 0; i < 5; i++) confetti.burst(new THREE.Vector3(p.walk.pos.x + (Math.random() - 0.5) * 3, 2.4, p.walk.pos.z + (Math.random() - 0.5) * 3), 14, 2, 0.5, fleurs[i]); sound.pop?.(); } },
  };
  park.plus.ctx.zones.push((p) => (!p.guest.riding && p.walk.course === area && !park.croix?.defis.runs.get(p) ? gestes : null));

  bakeByArea(still, 50);
  applyStyle(root);
  area.grid = new SolidGrid(solids);
  area.group = root;
  root.visible = false;
  area.ctx = ctx;
  area.update = (dt, time, guests) => {
    const on = guests.length > 0;
    root.visible = on;
    if (!on) { if (area.was) park.ciel = null; area.was = false; return; }
    area.was = true;
    park.ciel = [...ciels.values()].at(-1) ?? null;
    tick(dt, time);
    for (const u of updaters) u(dt, time, guests);
    sparks.update(dt);
    spray.update(dt);
    for (const s of spots) s.mark?.scale.setScalar(1 + Math.sin(time * 2 + s.x) * 0.04);
  };
  return area;
}
