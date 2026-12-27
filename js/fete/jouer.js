// La mer de balles (taille et profondeur au choix) et les trampolines (hauteurs et rebonds réglables).
import { THREE, mat, applyStyle, rng, instanced } from '../core.js';
import { FETE } from '../layout.js';
import { bakeByArea } from '../park/kit.js';
import { paint, box, cyl, ball, ring, put, group, beam, glow, gold, white, dark, chrome, wood, banner, patch, disc, COLORS } from './outils.js';
import { trampolines, addSurface } from './sols.js';
import { swapSolids } from './dedales.js';
import { sound } from '../audio.js';

const onFoot = (p) => p.walk.hero.id === 'walk' && !p.guest.riding && !p.walk.stance;

// ---------- 139. La mer de balles ----------
const SIZES = [5, 10, 20]; // en mètres de large
const DEPTHS = [{ name: 'aux chevilles', h: 0.45, drag: 0.8 }, { name: 'à la taille', h: 0.95, drag: 2.2 }, { name: 'aux épaules', h: 1.4, drag: 3.6 }];
const R_BALL = 0.21, STEP = 0.4, MOST = 7200;

export function ballPool(ctx) {
  const c = FETE.balles;
  const pool = instanced(new THREE.SphereGeometry(R_BALL, 7, 5), mat('#ffffff', { realColor: '#ffffff', rough: 0.4 }), MOST, { parent: ctx.moving, cast: false });
  const color = new THREE.Color();
  for (let i = 0; i < MOST; i++) pool.setColorAt(i, color.set(COLORS[(i * 7 + Math.floor(i / 11)) % 6]));
  const all = group(ctx.root);
  let size = 1, depth = 1, items = [], solids = [], awake = 0;
  const radius = () => SIZES[size] / 2;

  const build = (walk) => {
    const R = radius(), deep = DEPTHS[depth], r = rng(808);
    all.clear();
    const still = group(all), next = [];
    put(still, cyl(R + 0.5, R + 0.5, 0.06, 48), paint('#3a3566', { rough: 0.9 }), [c.x, 0.04, c.z]);
    // Le rebord : des boudins matelassés, ouverts côté nord.
    const rim = R + 0.42, count = Math.round((Math.PI * 2 * rim) / 0.86), gap = 1.15 / rim, tall = deep.h + 0.35;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < gap) continue;
      const x = c.x + Math.cos(a) * rim, z = c.z + Math.sin(a) * rim, tint = paint(COLORS[i % 6], { rough: 0.5 });
      put(still, cyl(0.45, 0.45, tall, 12), tint, [x, tall / 2, z]);
      put(still, ball(0.45, 12, 6), tint, [x, tall, z], null, [1, 0.35, 1]);
      next.push({ x, z, r: 0.45, h: tall });
    }
    bakeByArea(still, 60);
    applyStyle(still);
    // Les balles : des rangs en quinconce, trois couches au plus (celles du fond ne se voient pas).
    const layers = depth === 0 ? 2 : 3;
    items = [];
    for (let layer = 0; layer < layers; layer++) {
      const y = deep.h - R_BALL - (layers - 1 - layer) * R_BALL * 1.5;
      for (let j = 0, z = -R; z <= R; j++, z += STEP * 0.9) {
        for (let x = -R + (j % 2) * (STEP / 2) + (layer % 2) * (STEP / 2); x <= R; x += STEP) {
          const hx = c.x + x + (r() - 0.5) * 0.12, hz = c.z + z + (r() - 0.5) * 0.12;
          if (Math.hypot(hx - c.x, hz - c.z) > R - R_BALL || items.length >= MOST) continue;
          const rest = Math.max(R_BALL, y + (r() - 0.5) * 0.08);
          items.push({ hx, hz, x: hx, z: hz, y: rest, rest, vy: 0 });
        }
      }
    }
    // Mélangées : les couleurs ne font pas de bandes.
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    pool.count = items.length;
    awake = 0.1;
    ctx.points.balles = { x: c.x, z: c.z - R - 1.4 };
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
  };
  const write = () => {
    const array = pool.instanceMatrix.array;
    for (let i = 0; i < items.length; i++) {
      const b = items[i], at = i * 16;
      array[at] = array[at + 5] = array[at + 10] = array[at + 15] = 1;
      array[at + 12] = b.x;
      array[at + 13] = b.y;
      array[at + 14] = b.z;
    }
    pool.instanceMatrix.needsUpdate = true;
    pool.instanceColor.needsUpdate = true;
  };
  build(null);
  write();
  pool.computeBoundingSphere?.();
  pool.frustumCulled = false;

  banner(ctx, c.x, c.z - SIZES[2] / 2 - 2.4, 'La Mer de Balles', '#3f7fd8', 0, 5);
  const rebuild = (walk, guest, text) => {
    build(walk);
    write();
    sound.click(1);
    ctx.open('toast', guest, text);
  };
  ctx.zones.push((p) => {
    const at = p.walk.pos;
    if (!onFoot(p) || Math.hypot(at.x - c.x, at.z - c.z) > radius() + 2.2) return null;
    return {
      rb: { label: `Taille : ${SIZES[size]} m`, run: () => { size = (size + 1) % SIZES.length; rebuild(p.walk, p.guest, `La mer de balles fait ${SIZES[size]} mètres de large.`); } },
      rt: { label: `Fond : ${DEPTHS[depth].name}`, run: () => { depth = (depth + 1) % DEPTHS.length; rebuild(p.walk, p.guest, `Des balles jusqu’${DEPTHS[depth].name.replace(/^aux? /, depth === 1 ? 'à la ' : 'aux ')} !`); } },
    };
  });

  const air = new WeakMap();
  ctx.updaters.push((dt) => {
    const R = radius(), deep = DEPTHS[depth], pushers = [];
    for (const { walk, guest } of ctx.walkers()) {
      const p = walk.pos;
      if (Math.hypot(p.x - c.x, p.z - c.z) > R || p.y > deep.h + 0.4) {
        if (p.y > deep.h + 0.4) air.set(walk, true);
        continue;
      }
      walk.vel.multiplyScalar(Math.exp(-deep.drag * dt)); // on s'enfonce : on avance moins vite
      const pace = Math.hypot(walk.vel.x, walk.vel.z);
      // Retomber de haut fait jaillir les balles.
      const splash = air.get(walk) && walk.onGround;
      if (splash) {
        air.set(walk, false);
        sound.hiss(0.5, { freq: 1800, q: 0.7, gain: 0.3, to: 600 });
      }
      pushers.push({ x: p.x, z: p.z, pace, splash, vx: walk.vel.x, vz: walk.vel.z });
      if (pace > 0.6 && Math.random() < dt * 7) ctx.open('rustle', guest);
    }
    if (pushers.length) awake = 2.5;
    if (awake <= 0) return;
    awake -= dt;
    const home = Math.min(1, dt * 2.4);
    for (const b of items) {
      // Chaque balle revient à sa place : la mer ne se vide jamais.
      b.x += (b.hx - b.x) * home;
      b.z += (b.hz - b.z) * home;
      for (const w of pushers) {
        const dx = b.x - w.x, dz = b.z - w.z, d2 = dx * dx + dz * dz;
        if (w.splash && d2 < 4) b.vy = Math.max(b.vy, (4 - d2) * (0.7 + Math.random() * 0.7));
        if (d2 > 0.2) continue;
        const d = Math.sqrt(d2) || 0.05, out = 0.45 / d;
        b.x = w.x + dx * out;
        b.z = w.z + dz * out;
        if (w.pace > 1.2 && b.vy <= 0 && Math.random() < dt * 5) b.vy = 1 + Math.random() * w.pace * 0.5;
      }
      if (b.vy || b.y > b.rest) {
        b.vy -= 11 * dt;
        b.y += b.vy * dt;
        if (b.y <= b.rest) { b.y = b.rest; b.vy = b.vy < -2 ? -b.vy * 0.3 : 0; }
      }
    }
    write();
  });
}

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
