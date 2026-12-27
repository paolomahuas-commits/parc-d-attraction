// Les trampolines, dont on règle la hauteur et les rebonds.
import { THREE, applyStyle } from '../core.js';
import { FETE } from '../layout.js';
import { bakeByArea } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { swapSolids } from './dedales.js';
import { collect, copy, beacon, bit, squat } from './epreuves.js';
import { paint, box, cyl, ball, ring, put, group, beam, glow, gold, white, dark, chrome, wood, banner, patch, disc, COLORS } from './outils.js';
import { trampolines, addSurface } from './sols.js';
import { sound } from '../audio.js';

const onFoot = (p) => p.walk.hero.id === 'walk' && !p.guest.riding && !p.walk.stance;

// ---------- 141. Les trampolines ----------
export const HEIGHTS = [0.8, 1.8, 3, 4.4];
export const BOUNCES = [{ name: 'doux', v: 10 }, { name: 'normal', v: 14 }, { name: 'fort', v: 18.5 }, { name: 'géant', v: 24 }];
const R_TRAMP = 2.6;

export function trampolinePark(ctx) {
  const c = FETE.trampolines;
  patch(ctx, c.x, c.z, 24, 19, paint('#2b2748', { rough: 1 }), 0.03);
  const spots = [[-7.4, -4.6, 0, 0], [0, -4.6, 1, 1], [7.4, -4.6, 0, 2], [-7.4, 4.6, 1, 3], [0, 4.6, 2, 4], [7.4, 4.6, 3, 5]];
  let power = 2;
  const parts = spots.map(([sx, sz, level, i]) => {
    const x = c.x + sx, z = c.z + sz, color = COLORS[i];
    const whole = group(ctx.root), top = group(whole, x, 0, z), legs = group(whole, x, 0, z), still = group(top);
    // Le dessus : le boudin, la toile, ses marques et les ressorts qui la tendent.
    put(still, ring(R_TRAMP + 0.14, 0.3, 40), paint(color, { rough: 0.45 }), [0, 0, 0]);
    put(still, cyl(R_TRAMP - 0.42, R_TRAMP - 0.42, 0.07, 40), paint('#15132a', { rough: 0.8 }), [0, -0.03, 0]);
    put(still, ring(1.2, 0.05, 30), glow(color, 0.7, 2.2), [0, 0.03, 0]);
    put(still, cyl(0.28, 0.28, 0.08, 20), paint(color), [0, -0.02, 0]);
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2, c0 = Math.cos(a), s0 = Math.sin(a);
      beam(still, [c0 * (R_TRAMP - 0.44), -0.06, s0 * (R_TRAMP - 0.44)], [c0 * (R_TRAMP - 0.04), -0.1, s0 * (R_TRAMP - 0.04)], 0.035, chrome(), 5);
    }
    // Dessous : la ceinture d'acier et les rayons de la toile.
    put(still, ring(R_TRAMP, 0.09, 40), chrome(), [0, -0.22, 0]);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      beam(still, [0, -0.12, 0], [Math.cos(a) * (R_TRAMP - 0.5), -0.09, Math.sin(a) * (R_TRAMP - 0.5)], 0.03, paint(color), 5);
    }
    bakeByArea(still, 60);
    // Les pieds s'allongent avec la hauteur.
    const feet = [], braces = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3, lx = Math.cos(a) * (R_TRAMP + 0.05), lz = Math.sin(a) * (R_TRAMP + 0.05);
      feet.push(put(legs, cyl(0.1, 0.12, 1, 8), chrome(), [lx, 0.5, lz]));
      put(legs, cyl(0.2, 0.24, 0.12, 10), paint(color), [lx, 0.06, lz]);
      const b = a + Math.PI / 3;
      braces.push({ m: put(legs, cyl(0.05, 0.05, 1, 6), paint('#c4c9d6', { metal: 0.6 }), [0, 0, 0]), from: [lx, lz], to: [Math.cos(b) * (R_TRAMP + 0.05), Math.sin(b) * (R_TRAMP + 0.05)] });
      ctx.solids.push({ x: x + lx, z: z + lz, r: 0.14, h: HEIGHTS[0] - 0.1 });
    }
    applyStyle(whole);
    const entry = { x, z, r: R_TRAMP, h: HEIGHTS[level], power: BOUNCES[power].v };
    trampolines.push(entry);
    const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    const part = {
      entry, level, x, z,
      set(next) {
        part.level = next;
        const h = HEIGHTS[next];
        entry.h = h;
        top.position.y = h - 0.05;
        for (const foot of feet) (foot.scale.y = h - 0.3), (foot.position.y = (h - 0.3) / 2);
        for (const { m, from, to } of braces) {
          dir.set(to[0] - from[0], h - 0.55, to[1] - from[1]);
          const len = dir.length();
          m.position.set((from[0] + to[0]) / 2, (h - 0.55) / 2 + 0.12, (from[1] + to[1]) / 2);
          m.scale.y = len;
          m.quaternion.setFromUnitVectors(up, dir.divideScalar(len));
          m.visible = h > 1;
        }
      },
    };
    part.set(level);
    return part;
  });

  // Une estrade et son escalier pour atteindre les toiles hautes, au bout du parc.
  const deck = { x: c.x + 11.8, z: c.z + 4.6 };
  put(ctx.still, box(2.2, 0.18, 3, 0.04), wood(), [deck.x, 2.9, deck.z]);
  for (const [dx, dz] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) put(ctx.still, cyl(0.1, 0.12, 2.9, 8), dark(), [deck.x + dx, 1.45, deck.z + dz]);
  addSurface(deck.x - 1.1, deck.z - 1.5, deck.x + 1.1, deck.z + 1.5, 3);
  addSurface(deck.x - 0.9, deck.z - 7.5, deck.x + 0.9, deck.z - 1.45, (x, z) => ((z - (deck.z - 7.5)) / 6) * 3);
  for (let k = 0; k < 14; k++) put(ctx.still, box(1.8, 0.1, 0.46, 0.02), wood(), [deck.x, ((k + 0.5) / 14) * 3 - 0.05, deck.z - 7.5 + ((k + 0.5) / 14) * 6]);
  for (const s of [-0.95, 0.95]) {
    beam(ctx.still, [deck.x + s, 0.9, deck.z - 7.5], [deck.x + s, 3.9, deck.z - 1.45], 0.05, gold(), 6);
    for (let k = 0; k <= 4; k++) beam(ctx.still, [deck.x + s, (k / 4) * 3, deck.z - 7.5 + (k / 4) * 6], [deck.x + s, (k / 4) * 3 + 0.95, deck.z - 7.5 + (k / 4) * 6], 0.04, dark(), 6);
  }

  banner(ctx, c.x, c.z - 11, 'Les Trampolines', '#f0559d', 0, 5.2);
  ctx.points.trampolines = { x: c.x, z: c.z - 10 };

  // ---------- Le décor, les murs et la compagnie ----------
  let theme = 0, walls = 0, company = 0, wallSolids = [];
  const RAINBOW = ['#e2475f', '#ff8a2a', '#ffd23a', '#2fbf6a', '#3f7fd8', '#8b4fc4'];
  const scenes = [null, null, null, null, null];
  const scenery = (i) => {
    const g = group(ctx.root);
    const r = (n) => ((Math.sin(n * 91.7) * 43758.5) % 1 + 1) % 1;
    if (i === 1) {
      RAINBOW.forEach((color, k) => put(g, new THREE.TorusGeometry(13.4 - k * 0.5, 0.25, 8, 72, Math.PI), paint(color, { rough: 0.6 }), [c.x, 0, c.z + 10.4]));
      for (const sx of [-12.2, 12.2]) for (let k = 0; k < 9; k++) put(g, ball(0.8 + r(k) * 0.6, 10, 8), white(), [c.x + sx + (r(k + 3) - 0.5) * 2.6, 0.6 + r(k + 7) * 0.8, c.z + 10.4 + (r(k + 9) - 0.5)]);
    } else if (i === 2) {
      for (const [dx, y, dz, size, color] of [[-13, 8, 6, 1.5, '#e8a23a'], [13, 10, -3, 1.1, '#6fc7ff'], [-6, 12, 11, 0.8, '#e2475f'], [8, 9, 11, 1.9, '#b28bff']]) {
        put(g, ball(size, 20, 14), glow(color, 0.4, 0.9), [c.x + dx, y, c.z + dz]);
        put(g, ring(size * 1.6, size * 0.08, 40), glow('#ffe9b0', 0.6, 1.4), [c.x + dx, y, c.z + dz], [0.35, 0, 0.3]);
      }
      for (let k = 0; k < 90; k++) put(g, new THREE.OctahedronGeometry(0.1 + r(k) * 0.09, 0), glow('#fff4c8', 1.4, 2.6), [c.x - 16 + r(k + 1) * 32, 5 + r(k + 2) * 10, c.z - 13 + r(k + 3) * 26]);
      const ship = group(g, c.x + 13.5, 0, c.z - 8);
      put(ship, cyl(0.9, 0.9, 3.4, 16), white(), [0, 2.6, 0]);
      put(ship, new THREE.ConeGeometry(0.9, 1.6, 16), paint('#e2475f'), [0, 5.1, 0]);
      put(ship, ball(0.42), glow('#8fe0ff', 0.9, 2), [0, 3.2, -0.72]);
      for (let k = 0; k < 3; k++) put(ship, box(0.18, 1.4, 0.9, 0.03), paint('#e2475f'), [Math.cos(k * 2.09) * 1, 1.1, Math.sin(k * 2.09) * 1], [0, -k * 2.09, 0]);
    } else if (i === 4) {
      // Le pays des bonbons : des sucettes géantes, des sucres d'orge et des guimauves.
      for (const [k, [dx, dz, h]] of [[-14, -7, 6], [-14.4, 4, 7.6], [-9, 11.4, 5.6], [0, 11.8, 8], [9, 11.4, 6], [14.6, 5, 7], [14.2, -7, 5.4]].entries()) {
        put(g, cyl(0.16, 0.16, h, 8), white(), [c.x + dx, h / 2, c.z + dz]);
        const face = Math.atan2(-dx, -dz);
        for (let j = 0; j < 4; j++) put(g, ring(0.35 + j * 0.34, 0.18, 32), paint(RAINBOW[(k + j) % 6], { rough: 0.3 }), [c.x + dx, h + 1.2, c.z + dz], [0, face, 0]);
        put(g, ball(0.3), paint(RAINBOW[(k + 4) % 6], { rough: 0.3 }), [c.x + dx, h + 1.2, c.z + dz]);
      }
      for (let k = 0; k < 6; k++) {
        const x = c.x - 11 + k * 4.4;
        for (let j = 0; j < 7; j++) put(g, cyl(0.2, 0.2, 0.4, 10), paint(j % 2 ? '#e2475f' : '#ffffff', { rough: 0.3 }), [x, 0.2 + j * 0.4, c.z + 10.6]);
        put(g, new THREE.TorusGeometry(0.45, 0.2, 8, 24, Math.PI), paint('#e2475f', { rough: 0.3 }), [x + 0.45, 2.8, c.z + 10.6]);
      }
      for (let k = 0; k < 22; k++) put(g, cyl(0.45, 0.45, 0.6, 14), paint(['#ffd1e6', '#ffffff', '#c8f0ff'][k % 3], { rough: 0.9 }), [c.x + (k % 2 ? 13 : -13) + (r(k) - 0.5) * 2.4, 0.35, c.z - 9 + r(k + 4) * 20]);
    } else {
      for (const [dx, dz, h] of [[-14, -8, 6], [-14.5, 3, 7.5], [-13.6, 10.5, 5.5], [-4, 11.2, 6.8], [6, 11.6, 7.2], [14.4, 9, 6], [15, -6, 7], [9, -11, 5]]) {
        const tree = group(g, c.x + dx, 0, c.z + dz);
        for (let k = 0; k < 6; k++) put(tree, cyl(0.26 - k * 0.02, 0.3 - k * 0.02, h / 6 + 0.05, 8), paint(k % 2 ? '#7a5230' : '#8a6238', { rough: 1 }), [k * 0.06, (k + 0.5) * (h / 6), 0]);
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + dx;
          put(tree, box(2.6, 0.07, 0.7, 0.02), paint(k % 2 ? '#2f8a45' : '#4aa84e', { rough: 1 }), [0.36 + Math.cos(a) * 1.15, h - 0.2, Math.sin(a) * 1.15], [0, -a, -0.3]);
        }
        for (let k = 0; k < 3; k++) put(tree, ball(0.22), paint('#8a5a2a'), [0.36 + Math.cos(k * 2) * 0.3, h - 0.45, Math.sin(k * 2) * 0.3]);
      }
      for (let k = 0; k < 8; k++) {
        const x = c.x - 12 + k * 3.4, color = ['#e2475f', '#3f7fd8', '#ffd23a'][k % 3];
        put(g, ball(0.2), paint(color), [x, 5.4 + r(k) * 2, c.z + 11], null, [1, 1.4, 1]);
        put(g, box(0.5, 0.06, 0.2, 0.02), paint(color), [x, 5.45 + r(k) * 2, c.z + 11]);
        for (let j = 0; j < 9; j++) put(g, ball(0.09, 6, 5), paint('#3f8a3a'), [x + 1.6 + Math.sin(j) * 0.14, 6.8 - j * 0.3, c.z + 10.6]);
      }
    }
    bakeByArea(g, 80);
    applyStyle(g);
    return g;
  };
  const decorate = (i) => {
    theme = i;
    if (i && !scenes[i]) scenes[i] = scenery(i);
    scenes.forEach((g, k) => g && (g.visible = k === i));
  };
  // Les murs rembourrés, avec leur entrée côté enseigne : quatre façons de les bâtir, à la demande.
  const W = 13.4, D = 9.8;
  const panels = [[c.x - W, c.z - D, c.x - 2.6, c.z - D], [c.x + 2.6, c.z - D, c.x + W, c.z - D], [c.x - W, c.z + D, c.x + W, c.z + D], [c.x - W, c.z - D, c.x - W, c.z + D], [c.x + W, c.z - D, c.x + W, c.z + D]];
  const PADS = [null, { high: 1.5, net: true, tall: 3.6 }, { high: 0.7, net: false, tall: 0.9 }, { high: 3.2, net: true, tall: 5.2 }, { high: 2.4, net: true, tall: 3.6, clear: true }];
  const glassy = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.25, roughness: 0.08, depthWrite: false });
  const builtPads = [];
  const padsOf = (i) => {
    const kind = PADS[i], padded = group(ctx.root);
    for (const [ax, az, bx, bz] of panels) {
      const len = Math.hypot(bx - ax, bz - az), along = az === bz, n = Math.round(len / 1.6);
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n;
        const pane = put(padded, box(along ? len / n - 0.06 : 0.45, kind.high, along ? 0.45 : len / n - 0.06, 0.18), paint(RAINBOW[k % 6], { rough: 0.8 }), [ax + (bx - ax) * u, kind.high / 2, az + (bz - az) * u]);
        if (kind.clear) (pane.material = glassy), (pane.userData.pair = null), (pane.castShadow = false);
      }
      if (!kind.net) continue;
      for (let k = 0; k <= n; k += 2) put(padded, cyl(0.05, 0.05, kind.tall - kind.high + 0.1, 6), dark(), [ax + (bx - ax) * (k / n), (kind.tall + kind.high) / 2, az + (bz - az) * (k / n)]);
      for (const y of [(kind.tall + kind.high) / 2 + 0.05, kind.tall]) beam(padded, [ax, y, az], [bx, y, bz], 0.03, white(), 5);
    }
    if (!kind.clear) bakeByArea(padded, 80);
    applyStyle(padded);
    return padded;
  };
  const wall = (i, walk) => {
    walls = i;
    if (i && !builtPads[i]) builtPads[i] = padsOf(i);
    builtPads.forEach((g, k) => g && (g.visible = k === i));
    const next = i ? panels.map(([ax, az, bx, bz]) => ({ x: (ax + bx) / 2, z: (az + bz) / 2, hw: az === bz ? Math.abs(bx - ax) / 2 : 0.25, hd: az === bz ? 0.25 : Math.abs(bz - az) / 2, tall: PADS[i].tall })) : [];
    swapSolids(walk, wallSolids, next);
    wallSolids = next;
  };
  const friends = group(ctx.moving);
  const mates = [0, 2, 5, 3, 4].map((i, k) => {
    const v = new Visitor(friends, { scale: 0.95 });
    v.group.visible = false;
    // Le costume de clown : un chapeau pointu, son pompon et un nez rouge.
    const clown = group(v.group);
    put(clown, new THREE.ConeGeometry(0.17, 0.46, 14), paint(RAINBOW[k % 6], { rough: 0.6 }), [0, 1.99, 0]);
    put(clown, ball(0.07, 10, 8), paint(RAINBOW[(k + 3) % 6], { rough: 0.6 }), [0, 2.24, 0]);
    put(clown, ball(0.06, 10, 8), paint('#e2475f', { rough: 0.3 }), [0, 1.6, 0.17]);
    applyStyle(clown);
    clown.visible = false;
    return { v, at: parts[i], clown, speed: 3.1 + (k % 3) * 0.5, phase: k * 1.7 };
  });
  // Qui saute avec vous : personne, un ami, trois visiteurs, cinq, ou une troupe de clowns.
  const crowdOf = (i) => {
    company = i;
    mates.forEach((m, k) => {
      m.v.group.visible = k < [0, 1, 3, 5, 5][i];
      m.clown.visible = i === 4;
    });
  };

  // ---------- Les défis ----------
  const stand = (walk, t = parts[1]) => {
    walk.pos.set(t.x, t.entry.h, t.z);
    walk.vel.set(0, 0, 0);
    walk.speed = walk.vy = 0;
  };
  const over = (walk) => parts.find((t) => Math.hypot(walk.pos.x - t.x, walk.pos.z - t.z) < R_TRAMP + 0.2 && walk.pos.y >= t.entry.h - 0.6);
  const boost = (walk) => {
    if (!over(walk)) return;
    walk.vy = Math.max(walk.vy, 21);
    walk.pos.y += 0.1;
    sound.boing();
    sound.voice('youpi');
  };
  const defis = [
    collect({
      id: 'ballons', name: 'Les ballons perchés', time: 75, reach: 1.6, tall: 2.3, verb: 'Grand bond', what: 'Ballons',
      rule: 'Douze ballons flottent au-dessus des toiles. Rebondissez d’un trampoline à l’autre pour les attraper.',
      start: (run) => stand(run.p.walk),
      action: (run) => boost(run.p.walk),
      spots: () => parts.flatMap((t, i) => [{ x: t.x - 1.1, y: t.entry.h + 2.2 + (i % 3) * 0.5, z: t.z - 0.6 }, { x: t.x + 1.1, y: t.entry.h + 3.8 + (i % 2), z: t.z + 0.8 }]),
      make: (i) => beacon(RAINBOW[i % 6], (g) => {
        bit(g, new THREE.SphereGeometry(0.46, 14, 11), RAINBOW[i % 6], 0, 0, 0, 0.6).scale.y = 1.25;
        bit(g, new THREE.CylinderGeometry(0.012, 0.012, 0.9, 4), '#ffffff', 0, -1, 0, 0.6);
      }, false),
    }),
    copy({
      id: 'figures', name: 'Copiez la figure', rounds: 8,
      rule: 'Une figure s’affiche : refaites-la avec la flèche, pendant le rebond. Trois erreurs au plus.',
      moves: [{ way: 'left', label: '◀ Vrille', slot: 0 }, { way: 'up', label: '▲ Étoile', slot: 1 }, { way: 'right', label: '▶ Salto', slot: 2 }],
      start: (run) => stand(run.p.walk),
      hit: (run, move) => run.p.walk.trick(move.slot),
    }),
    {
      id: 'volley', name: 'Le volley géant', kind: 'monde', verb: 'Frapper',
      rule: 'Gardez le grand ballon en l’air : placez-vous dessous et frappez. Dix touches pour gagner, trois chutes au plus.',
      result: (run) => `Touches : ${run.score} / 10`,
      start(run) {
        stand(run.p.walk);
        run.lives = 3;
        const balloon = new THREE.Group();
        for (let k = 0; k < 6; k++) bit(balloon, new THREE.SphereGeometry(0.85, 8, 14, (k / 6) * Math.PI * 2, Math.PI / 3), RAINBOW[k], 0, 0, 0, 0.45);
        const mark = bit(new THREE.Group(), new THREE.TorusGeometry(0.8, 0.07, 6, 32).rotateX(Math.PI / 2), '#ffffff');
        run.add(balloon, { v: new THREE.Vector3() });
        run.add(mark);
        run.balloon = run.things[0];
        run.mark = mark;
        run.serve = () => {
          const t = parts[1];
          run.balloon.mesh.position.set(t.x, t.entry.h + 7.5, t.z);
          run.balloon.v.set(0, 0, 0);
        };
        run.serve();
      },
      action(run) {
        const p = run.p.walk.pos, b = run.balloon, at = b.mesh.position;
        if (Math.hypot(at.x - p.x, at.z - p.z) > 2.6 || at.y - p.y > 3.6 || at.y - p.y < -0.8) return;
        const to = parts[[0, 1, 2, 4][Math.floor(Math.random() * 4)]];
        b.v.set((to.x - at.x) * 0.36, 9, (to.z - at.z) * 0.36);
        run.score++;
        sound.boing();
        sound.note(6 + run.score, 0.14);
        if (run.score >= 10) run.end(true, 'Dix touches : quel volley !');
      },
      update(run, dt) {
        const b = run.balloon, at = b.mesh.position;
        b.v.y -= 5 * dt;
        b.v.multiplyScalar(1 - 0.22 * dt);
        at.addScaledVector(b.v, dt);
        b.mesh.rotation.x += dt * 1.6;
        b.mesh.rotation.z += dt * 0.9;
        if (Math.abs(at.x - c.x) > 10) (b.v.x *= -1), (at.x = c.x + Math.sign(at.x - c.x) * 10);
        if (Math.abs(at.z - c.z) > 7) (b.v.z *= -1), (at.z = c.z + Math.sign(at.z - c.z) * 7);
        const under = parts.find((t) => Math.hypot(at.x - t.x, at.z - t.z) < R_TRAMP);
        run.mark.position.set(at.x, (under?.entry.h ?? 0) + 0.12, at.z);
        if (at.y < (under?.entry.h ?? 0) + 0.7) {
          run.lives--;
          run.flash();
          run.serve();
          if (run.lives <= 0) return run.end(run.score >= 7, 'Le ballon est tombé trois fois');
        }
        run.status(`${run.score} / 10`, 'Frappez sous le ballon');
      },
    },
  ];
  const settings = (walk) => [
    { id: 'decor', title: 'Décor', names: ['aucun', 'arc-en-ciel', 'espace', 'jungle', 'bonbons'], at: theme, set: (i) => decorate(i) },
    { id: 'murs', title: 'Murs rembourrés', names: ['sans', 'avec', 'bas', 'très hauts', 'vitrés'], at: walls, set: (i) => wall(i, walk) },
    { id: 'monde', title: 'Compagnie', names: ['seul', 'un ami', 'quelques visiteurs', 'beaucoup de monde', 'une troupe de clowns'], at: company, set: (i) => crowdOf(i) },
  ];
  const gestes = {
    up: { label: 'Grand bond', run: (p) => boost(p.walk) },
    down: { label: 'Retomber assis', run: (p) => { if (!over(p.walk)) return; p.walk.vy = Math.min(p.walk.vy, -12); squat(p.walk, 1.4); sound.boing(); } },
  };
  ctx.updaters.push((dt, time) => {
    for (const m of mates) {
      if (!m.v.group.visible) continue;
      const k = Math.abs(Math.sin(time * m.speed * 0.6 + m.phase));
      m.v.group.position.set(m.at.x, m.at.entry.h + k * 2.4, m.at.z);
      m.v.group.rotation.y = time * 0.4 + m.phase;
      m.v.arms.forEach((arm, i) => arm.rotation.set(0, 0, (i ? 1 : -1) * (0.3 + k * 2)));
    }
  });
  ctx.zones.push((p) => {
    const at = p.walk.pos;
    if (!onFoot(p) || Math.abs(at.x - c.x) > 13 || Math.abs(at.z - c.z) > 10) return null;
    const here = parts.find((t) => Math.hypot(at.x - t.x, at.z - t.z) < R_TRAMP + 0.2 && at.y >= Math.min(t.entry.h - 0.6, 0));
    const actions = {
      rb: {
        label: `Rebond : ${BOUNCES[power].name}`,
        run: () => {
          power = (power + 1) % BOUNCES.length;
          for (const t of parts) t.entry.power = BOUNCES[power].v;
          sound.boing();
          ctx.open('toast', p.guest, `Rebond ${BOUNCES[power].name}. Tenez A pour monter le plus haut.`);
        },
      },
      tricks: ['Vrille', 'Étoile', 'Salto'],
      place: { id: 'trampolines', name: 'Les trampolines', settings: settings(p.walk), defis, gestes },
    };
    if (here) {
      actions.rt = {
        label: `Hauteur : ${HEIGHTS[here.level].toLocaleString('fr-FR')} m`,
        run: () => {
          here.set((here.level + 1) % HEIGHTS.length);
          if (p.walk.pos.y > 0.3 || HEIGHTS[here.level] <= 1) (p.walk.pos.y = here.entry.h), (p.walk.vy = 0);
          sound.click(1);
          ctx.open('toast', p.guest, `Cette toile est à ${HEIGHTS[here.level].toLocaleString('fr-FR')} m.`);
        },
      };
    }
    return actions;
  });
}
