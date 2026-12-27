// Les trampolines, dont on règle la hauteur et les rebonds.
import { THREE, applyStyle } from '../core.js';
import { FETE } from '../layout.js';
import { bakeByArea } from '../park/kit.js';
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
