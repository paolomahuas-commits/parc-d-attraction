// Le lieu que l'on explore à pied : la maison hantée (55). Le palais des glaces est dans fete/dedales.js.
import { THREE, mat, applyStyle, rng } from '../core.js';
import { sound } from '../audio.js';
import { PLUS } from '../layout.js';
import { glow, ball, cone, ring, beam } from '../park/kit.js';
import { paint, box, cyl, put, group, gold, white, dark, chrome, wood, COLORS, banner } from './outils.js';

const tmp = new THREE.Vector3();

// Un mur : ce qu'on voit, et l'obstacle qui l'accompagne.
function wallTo(ctx, parent, x0, z0, x1, z1, height, pair, thick = 0.24) {
  const w = Math.max(thick, Math.abs(x1 - x0)), d = Math.max(thick, Math.abs(z1 - z0));
  put(parent, box(w, height, d, 0.04), pair, [(x0 + x1) / 2, height / 2, (z0 + z1) / 2]);
  ctx.solids.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: w / 2, hd: d / 2 });
}

// ---------- 55. La maison hantée ----------
function manoir(ctx) {
  const still = group(ctx.still);
  const roof = group(ctx.root);
  const live = group(ctx.moving);
  const c = PLUS.manoir;
  const x0 = c.x - 7.6, x1 = c.x + 7.6, z0 = c.z - 7.6, z1 = c.z + 7.6, H = 3.2;
  const wall = paint('#4a3a5e', { rough: 0.95 }), inner = paint('#6b5178', { rough: 0.95 }), trim = paint('#2a2036', { rough: 0.8 });
  const floors = [paint('#5a3f34', { rough: 0.9 }), paint('#4a2f3a', { rough: 0.9 })];
  for (let i = 0; i < 10; i++) put(still, box((x1 - x0) / 10 - 0.02, 0.08, z1 - z0, 0.01), floors[i % 2], [x0 + (i + 0.5) * ((x1 - x0) / 10), 0.05, c.z]);
  // Les murs : une porte à l'est, puis quatre pièces qui communiquent.
  wallTo(ctx, still, x0, z0, x1, z0, H, wall);
  wallTo(ctx, still, x0, z1, x1, z1, H, wall);
  wallTo(ctx, still, x0, z0, x0, z1, H, wall);
  wallTo(ctx, still, x1, z0, x1, c.z - 1.2, H, wall);
  wallTo(ctx, still, x1, c.z + 1.2, x1, z1, H, wall);
  for (const [a, b, d, e] of [[c.x, z0, c.x, c.z - 4.6], [c.x, c.z - 2.4, c.x, c.z + 2.4], [c.x, c.z + 4.6, c.x, z1], [x0, c.z, c.x - 4.6, c.z], [c.x - 2.4, c.z, c.x, c.z], [c.x, c.z, c.x + 2.4, c.z]]) wallTo(ctx, still, a, b, d, e, 2.4, inner, 0.18);
  // Le toit, sa façade et ses tourelles : ils s'effacent quand on entre.
  put(roof, box(x1 - x0 + 0.8, 0.3, z1 - z0 + 0.8), trim, [c.x, H + 0.15, c.z]);
  put(roof, cone(8.6, 3.6, 4), paint('#2c2244', { rough: 0.9 }), [c.x, H + 2.1, c.z], [0, Math.PI / 4, 0]);
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, 1]]) {
    const px = c.x + sx * 6.6, pz = c.z + sz * 6.6;
    put(roof, cyl(1.1, 1.2, 2.4, 10), wall, [px, H + 1.2, pz]);
    put(roof, cone(1.45, 2.2, 10), trim, [px, H + 3.5, pz]);
    put(roof, box(0.6, 0.8, 0.12), glow('#ffcf5a', 0.6, 2.4), [px + sx * 1.14, H + 1.4, pz], [0, Math.PI / 2, 0]);
  }
  for (const dz of [-5, -2.9, 2.9, 5]) {
    put(still, box(0.1, 1.2, 0.9), glow('#8dff9a', 0.25, 2), [x1 + 0.14, 1.7, c.z + dz]);
    put(still, box(0.14, 0.1, 1.1), trim, [x1 + 0.16, 2.36, c.z + dz]);
  }
  put(still, new THREE.TorusGeometry(1.2, 0.2, 8, 20, Math.PI), trim, [x1, 2.2, c.z], [0, Math.PI / 2, 0]);
  banner(ctx.root, still, x1 + 3.2, c.z - 4.6, 'La Maison Hantée', '#7c4fc0', Math.PI / 2, 4.6);
  for (const s of [-1.8, 1.8]) {
    put(still, cyl(0.08, 0.1, 1.6, 8), dark(), [x1 + 1, 0.8, c.z + s]);
    put(still, ball(0.24), glow('#ff9a3a', 1, 2.6), [x1 + 1, 1.75, c.z + s]);
  }
  // La bibliothèque.
  for (let i = 0; i < 3; i++) {
    const x = x0 + 1.3 + i * 2.2;
    put(still, box(1.9, 2.2, 0.5), wood(), [x, 1.1, z0 + 0.45]);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) put(still, box(0.17, 0.34 + ((k * 3 + r) % 3) * 0.04, 0.36, 0.02), paint(COLORS[(k + r * 2 + i) % 6], { rough: 0.9 }), [x - 0.75 + k * 0.215, 0.36 + r * 0.5, z0 + 0.56]);
  }
  ctx.solids.push({ x: c.x - 4.4, z: z0 + 0.45, hw: 3.3, hd: 0.35 });
  // La salle à manger et sa longue table servie.
  const tx = c.x + 4, tz = c.z - 4.2;
  put(still, box(3.4, 0.12, 1.4), wood(), [tx, 0.95, tz]);
  for (const sx of [-1.5, 1.5]) for (const sz of [-0.55, 0.55]) beam(still, [tx + sx, 0, tz + sz], [tx + sx, 0.9, tz + sz], 0.07, wood(), 7);
  for (let i = 0; i < 4; i++) put(still, cyl(0.22, 0.2, 0.04, 14), white(), [tx - 1.2 + i * 0.8, 1.03, tz]);
  for (const sx of [-0.8, 0.8]) {
    beam(still, [tx + sx, 1, tz], [tx + sx, 1.45, tz], 0.025, gold(), 6);
    put(still, ball(0.07), glow('#ffb52e', 1.6, 3), [tx + sx, 1.54, tz]);
  }
  ctx.solids.push({ x: tx, z: tz, hw: 1.8, hd: 0.8 });
  // Le salon de musique.
  const px = c.x + 5.6, pz = c.z + 5.4;
  put(still, box(2, 1.1, 1, 0.12), dark(), [px, 0.8, pz]);
  put(still, box(1.9, 0.08, 0.34), white(), [px, 0.98, pz - 0.62]);
  const keys = Array.from({ length: 14 }, (_, i) => put(live, box(0.1, 0.05, 0.26, 0.01), white(), [px - 0.85 + i * 0.13, 1.03, pz - 0.66]));
  ctx.solids.push({ x: px, z: pz - 0.1, hw: 1.05, hd: 0.75 });
  // La chambre.
  put(still, box(2.2, 0.5, 3), paint('#7a2a3a', { rough: 0.9 }), [x0 + 1.6, 0.35, c.z + 5.2]);
  put(still, box(1.9, 0.24, 0.8, 0.1), white(), [x0 + 1.6, 0.68, c.z + 6.3]);
  put(still, box(2.4, 1.7, 0.24), wood(), [x0 + 1.6, 0.85, c.z + 6.9]);
  ctx.solids.push({ x: x0 + 1.6, z: c.z + 5.3, hw: 1.2, hd: 1.7 });
  // La chaise qui glisse toute seule.
  const chair = group(live, c.x - 4, 0, c.z + 3);
  put(chair, box(0.7, 0.12, 0.7), wood(), [0, 0.55, 0]);
  put(chair, box(0.7, 0.9, 0.1), wood(), [0, 1.05, -0.3]);
  for (const sx of [-0.28, 0.28]) for (const sz of [-0.28, 0.28]) beam(chair, [sx, 0, sz], [sx, 0.5, sz], 0.045, wood(), 6);
  // Le lustre qui se balance.
  const chandelier = group(live, c.x, 3.1, c.z);
  beam(chandelier, [0, 0, 0], [0, -0.5, 0], 0.03, dark(), 5);
  put(chandelier, ring(0.6, 0.04, 20), gold(), [0, -0.55, 0]);
  const flames = [0, 1, 2, 3, 4, 5].map((i) => put(chandelier, ball(0.07), glow('#ffc45a', 1.8, 3), [Math.cos(i) * 0.6, -0.45, Math.sin(i) * 0.6]));
  // Des portraits dont les yeux suivent le visiteur.
  const eyes = [];
  for (const [x, y, z, ry] of [[x0 + 0.16, 1.9, c.z - 3.6, Math.PI / 2], [x0 + 0.16, 1.9, c.z + 2.4, Math.PI / 2], [c.x + 3.4, 1.9, z1 - 0.16, Math.PI]]) {
    const frame = group(live, x, y, z, ry);
    put(frame, box(1.2, 1.4, 0.08), gold(), [0, 0, 0]);
    put(frame, box(1, 1.2, 0.06), paint('#2a3a4a', { rough: 1 }), [0, 0, 0.03]);
    put(frame, ball(0.3, 16, 12), paint('#e8c8a8'), [0, 0.05, 0.05], null, [0.9, 1.1, 0.3]);
    put(frame, box(0.62, 0.36, 0.05, 0.1), paint('#5a2a4a'), [0, -0.42, 0.08]);
    for (const s of [-0.11, 0.11]) {
      put(frame, ball(0.07), white(), [s, 0.1, 0.14], null, [1, 1, 0.5]);
      const pupil = put(frame, ball(0.035), dark(), [s, 0.1, 0.18]);
      eyes.push({ pupil, frame, x: s });
    }
  }
  // Le fantôme qui traverse les murs.
  const ghost = group(live);
  const sheetPair = mat('#eef4ff', { rough: 1 });
  for (const m of [sheetPair.toon, sheetPair.real]) Object.assign(m, { transparent: true, opacity: 0.55, depthWrite: false });
  put(ghost, ball(0.45, 16, 12), sheetPair, [0, 1.55, 0]);
  put(ghost, cone(0.55, 1.3, 16), sheetPair, [0, 0.95, 0]);
  for (const s of [-0.15, 0.15]) put(ghost, ball(0.08), dark(), [s, 1.62, 0.4]);
  // Trois clés à trouver, puis le coffre du hall.
  const keysAt = [[x0 + 2.2, c.z - 3], [c.x + 6.2, c.z - 1.6], [c.x - 1.4, c.z + 6.4]].map(([x, z]) => {
    const g = group(live, x, 1, z);
    put(g, ring(0.14, 0.045, 14).rotateX(Math.PI / 2), glow('#ffd23f', 1.2, 2.6), [0, 0.22, 0]);
    put(g, box(0.07, 0.36, 0.07), glow('#ffd23f', 1.2, 2.6), [0, -0.05, 0]);
    put(g, box(0.16, 0.07, 0.07), glow('#ffd23f', 1.2, 2.6), [0.08, -0.2, 0]);
    return { g, x, z, found: false };
  });
  const chest = group(live, c.x + 1.3, 0, c.z - 1.1);
  put(chest, box(1.1, 0.6, 0.7, 0.08), wood(), [0, 0.3, 0]);
  const lid = group(chest, 0, 0.6, -0.35);
  put(lid, box(1.14, 0.2, 0.74, 0.08), wood(), [0, 0.1, 0.35]);
  put(lid, box(0.18, 0.24, 0.1), gold(), [0, 0.04, 0.73]);
  ctx.solids.push({ x: c.x + 1.3, z: c.z - 1.1, r: 0.6 });

  let flicker = 0, creak = 0, note = 0, open = 0, room = '', inside = false;
  const inBox = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  ctx.updaters.push((dt, time) => {
    const walkers = ctx.walkers();
    const here = walkers.filter((w) => inBox(w.walk.pos));
    const p = here[0]?.walk.pos;
    for (const w of walkers) if (inBox(w.walk.pos)) w.walk.indoor = { pitch: 0.78, dist: 6.5, by: 'manoir' };
    else if (w.walk.indoor?.by === 'manoir') w.walk.indoor = null;
    roof.visible = !here.length;
    if (Boolean(here.length) !== inside) {
      inside = Boolean(here.length);
      if (inside) (ctx.events.say(here[0], 'La porte grince… Trouvez les trois clés dorées.'), sound.tone(110, 1.2, { type: 'sawtooth', gain: 0.09, to: 70 }));
    }
    chandelier.rotation.z = Math.sin(time * 1.3) * 0.12;
    flicker -= dt;
    if (flicker < 0) flicker = 0.08 + Math.random() * 0.3;
    flames.forEach((f, i) => (f.visible = !inside || flicker > 0.12 || i % 2 === 0));
    chair.position.x = c.x - 4 + THREE.MathUtils.smoothstep(Math.sin(time * 0.5), 0.6, 0.95) * 1.4;
    // Le fantôme fait sa ronde d'une pièce à l'autre.
    ghost.position.set(c.x + Math.sin(time * 0.33) * 5.4, Math.sin(time * 2) * 0.14, c.z + Math.sin(time * 0.66) * 4.6);
    ghost.rotation.y = Math.atan2(Math.cos(time * 0.33), Math.cos(time * 0.66) * 1.6);
    for (const e of eyes) {
      if (!p) continue;
      e.frame.worldToLocal(tmp.set(p.x, 1.6, p.z));
      e.pupil.position.x = e.x + THREE.MathUtils.clamp(tmp.x * 0.02, -0.03, 0.03);
    }
    // Le piano joue seul quand on s'approche.
    const near = p && Math.hypot(p.x - px, p.z - pz) < 3.4;
    note -= dt;
    if (near && note < 0) {
      note = 0.32;
      const k = Math.floor(Math.random() * keys.length);
      keys[k].position.y = 0.99;
      sound.note([0, 3, 7, 10, 12, 15][k % 6], 0.12);
    }
    for (const k of keys) k.position.y += (1.03 - k.position.y) * Math.min(1, dt * 10);
    // Les portes entre les pièces craquent au passage.
    if (p) {
      const now = `${p.x > c.x}${p.z > c.z}`;
      creak -= dt;
      if (room && now !== room && creak < 0) (creak = 1), sound.tone(180, 0.5, { type: 'sawtooth', gain: 0.05, to: 320 });
      room = now;
    }
    for (const key of keysAt) {
      key.g.rotation.y = time * 2.4;
      key.g.position.y = 1 + Math.sin(time * 3 + key.x) * 0.08;
      if (key.found) continue;
      const who = here.find((w) => Math.hypot(w.walk.pos.x - key.x, w.walk.pos.z - key.z) < 1);
      if (!who) continue;
      key.found = true;
      key.g.visible = false;
      const n = keysAt.filter((k) => k.found).length;
      sound.note(9 + n * 3, 0.2);
      ctx.events.say(who, n < 3 ? `Clé trouvée : ${n} sur 3.` : 'Les trois clés ! Le coffre du hall s’ouvre.');
      if (n === 3) {
        open = 1;
        setTimeout(() => sound.star(), 400);
        who.walk.score += 500;
        ctx.effects.confetti.burst(tmp.set(c.x + 1.3, 1.4, c.z - 1.1), 160, 5, 0.6, '#ffd23f', 3);
      }
    }
    lid.rotation.x += ((open ? -1.7 : 0) - lid.rotation.x) * Math.min(1, dt * 3);
    // Tout le monde dehors : le trésor se referme pour la prochaine visite.
    if (!here.length && open && walkers.every((w) => Math.hypot(w.walk.pos.x - c.x, w.walk.pos.z - c.z) > 30)) {
      open = 0;
      for (const key of keysAt) (key.found = false), (key.g.visible = true);
    }
  });
}

export function buildPlaces(ctx) {
  manoir(ctx);
}
