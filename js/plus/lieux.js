// Le lieu que l'on explore à pied : la maison hantée (55). Le palais des glaces est dans fete/dedales.js.
import { THREE, mat, applyStyle } from '../core.js';
import { onFoot, collect, beacon, bit, squat, seconds } from '../fete/epreuves.js';
import { sound } from '../audio.js';
import { PLUS } from '../layout.js';
import { glow, ball, cone, ring, beam } from '../park/kit.js';
import { paint, box, cyl, put, group, bake, gold, white, dark, wood, banner } from './outils.js';
import { selfLit, stoneTexture, paperTexture, plankTexture, portraitTexture, phantomTexture, moonTexture, lining, ground, decor, creature, bats, flash } from './frisson.js';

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
  const inner = group(ctx.root); // les surfaces peintes du dedans
  const live = group(ctx.moving);
  const c = PLUS.manoir;
  const x0 = c.x - 7.6, x1 = c.x + 7.6, z0 = c.z - 7.6, z1 = c.z + 7.6, H = 3.3;
  const trim = paint('#2a2036', { rough: 0.8 });
  // Dehors, la vieille pierre sous le soleil ; dedans, ce qu'en montrent les bougies.
  const facade = mat('#efe8ff', { map: stoneTexture(11, false, 100), rough: 0.95 });
  const stones = selfLit(stoneTexture(4)), paper = selfLit(paperTexture(5)), green = selfLit(paperTexture(8, '#17302a'));
  const planks = selfLit(plankTexture(9)), bare = selfLit(plankTexture(15, false));
  const d = decor();
  // Le plancher de chaque pièce.
  ground(inner, planks, x0, z0, c.x, c.z, 0.06);
  ground(inner, bare, c.x, z0, x1, c.z, 0.06);
  ground(inner, bare, x0, c.z, c.x, z1, 0.06);
  ground(inner, planks, c.x, c.z, x1, z1, 0.06);
  // Les murs de façade : la porte à l'est.
  const outer = [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, c.z - 1.2], [x1, c.z + 1.2, x1, z1]];
  for (const [a, b, e, f] of outer) wallTo(ctx, still, a, b, e, f, H, trim);
  lining(inner, facade, x0, z0 - 0.13, x1, z0 - 0.13, H, Math.PI);
  lining(inner, facade, x0, z1 + 0.13, x1, z1 + 0.13, H, 0);
  lining(inner, facade, x0 - 0.13, z0, x0 - 0.13, z1, H, -Math.PI / 2);
  for (const [a, b] of [[z0, c.z - 1.2], [c.z + 1.2, z1]]) lining(inner, facade, x1 + 0.13, a, x1 + 0.13, b, H, Math.PI / 2);
  lining(inner, stones, x0, z0 + 0.13, x1, z0 + 0.13, H, 0);
  lining(inner, stones, x0, z1 - 0.13, x1, z1 - 0.13, H, Math.PI);
  lining(inner, stones, x0 + 0.13, z0, x0 + 0.13, z1, H, Math.PI / 2);
  for (const [a, b] of [[z0, c.z - 1.2], [c.z + 1.2, z1]]) lining(inner, stones, x1 - 0.13, a, x1 - 0.13, b, H, -Math.PI / 2);
  // Quatre pièces qui communiquent, tendues de papiers déchirés.
  const h = 2.8;
  for (const [a, b, e, f] of [[c.x, z0, c.x, c.z - 4.6], [c.x, c.z - 2.4, c.x, c.z + 2.4], [c.x, c.z + 4.6, c.x, z1]]) {
    wallTo(ctx, still, a, b, e, f, h, trim, 0.18);
    lining(inner, paper, a - 0.1, b, e - 0.1, f, h, -Math.PI / 2);
    lining(inner, green, a + 0.1, b, e + 0.1, f, h, Math.PI / 2);
  }
  for (const [a, b, e, f] of [[x0, c.z, c.x - 4.6, c.z], [c.x - 2.4, c.z, c.x, c.z], [c.x, c.z, c.x + 2.4, c.z]]) {
    wallTo(ctx, still, a, b, e, f, h, trim, 0.18);
    lining(inner, paper, a, b - 0.1, e, f - 0.1, h, Math.PI);
    lining(inner, green, a, b + 0.1, e, f + 0.1, h, 0);
  }
  // Le toit, sa façade et ses tourelles : ils s'effacent quand on entre.
  put(roof, box(x1 - x0 + 0.8, 0.3, z1 - z0 + 0.8), trim, [c.x, H + 0.15, c.z]);
  put(roof, cone(8.6, 4.2, 4), paint('#4c3878', { rough: 0.9 }), [c.x, H + 2.4, c.z], [0, Math.PI / 4, 0]);
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, 1]]) {
    const px = c.x + sx * 6.6, pz = c.z + sz * 6.6;
    put(roof, cyl(1.1, 1.2, 2.8, 10), paint('#8a76b0', { rough: 0.95 }), [px, H + 1.4, pz]);
    put(roof, cone(1.5, 2.8, 10), trim, [px, H + 4.2, pz], [sz * 0.08, 0, -sx * 0.08]);
    put(roof, box(0.6, 0.8, 0.12), glow('#ffcf5a', 0.9, 2.4), [px + sx * 1.14, H + 1.6, pz], [0, Math.PI / 2, 0]);
    d.eyes(roof, px + sx * 1.22, H + 1.65, pz, (sx * Math.PI) / 2, '#ff3a2a', 0.09);
  }
  // La porte : un grand crâne, des toiles, des citrouilles, des tombes et des fenêtres malades.
  d.skull(still, x1 + 0.25, 3.1, c.z, 2.6, '#8dff6a').rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) {
    d.cobweb(still, x1 + 0.19, 2.2, c.z + s * 0.75, Math.PI / 2, 0.9).rotation.z = s > 0 ? -Math.PI / 2 : Math.PI;
    d.pumpkin(still, x1 + 0.9, 0, c.z + s * 1.9, 1.15).rotation.y = Math.PI / 2;
  }
  for (const dz of [-5, -2.9, 2.9, 5]) {
    put(still, box(0.1, 1.2, 0.9), glow('#8dff9a', 0.4, 2), [x1 + 0.17, 1.7, c.z + dz]);
    put(still, box(0.14, 0.1, 1.1), trim, [x1 + 0.19, 2.36, c.z + dz]);
    for (const k of [-1, 1]) put(still, box(0.08, 1.3, 0.16), wood(), [x1 + 0.22, 1.7, c.z + dz + k * 0.32], [k * 0.35, 0, 0]);
  }
  // Les trois autres côtés ont aussi leurs fenêtres, leurs volets de travers et leurs tombes.
  for (const [nx, nz] of [[-1, 0], [0, -1], [0, 1]]) {
    const at = (along, out, y) => [c.x + nx * (7.6 + out) - nz * along, y, c.z + nz * (7.6 + out) + nx * along];
    const ry = Math.atan2(nx, nz);
    for (const along of [-4.6, 0, 4.6]) {
      put(still, box(0.9, 1.2, 0.1, 0.04), glow(along ? '#8dff9a' : '#ff9a3a', 0.45, 2), at(along, 0.17, 1.75), [0, ry, 0]);
      put(still, box(1.1, 0.1, 0.16), trim, at(along, 0.2, 2.41), [0, ry, 0]);
      for (const k of [-1, 1]) put(still, box(0.34, 1.25, 0.08), wood(), at(along + k * 0.66, 0.2, 1.72), [0, ry, k * 0.09]);
    }
    for (const along of [-2.3, 2.3]) {
      const [tx, , tz] = at(along, 1.1, 0);
      d.tombstone(still, tx, tz, ry + along * 0.08, 0.65);
    }
  }
  for (const [dx, dz] of [[1.5, -5.8], [2.6, -4.4], [1.7, -3.1], [2.4, 4], [1.4, 5.4], [3, 6.2]]) d.tombstone(still, x1 + dx, c.z + dz, Math.PI / 2 + Math.sin(dz) * 0.3, 0.75);
  banner(ctx.root, still, x1 + 3.6, c.z - 7.6, 'La Maison Hantée', '#7c4fc0', Math.PI / 2, 4.6);
  for (const s of [-1.8, 1.8]) {
    put(still, cyl(0.08, 0.1, 1.6, 8), dark(), [x1 + 1, 0.8, c.z + s]);
    put(still, ball(0.24), glow('#ff9a3a', 1.2, 2.6), [x1 + 1, 1.75, c.z + s]);
  }
  // ----- La bibliothèque : des livres, des crânes, un chaudron et l'armure -----
  for (let i = 0; i < 3; i++) {
    const x = x0 + 1.3 + i * 2.2;
    put(still, box(1.9, 2.5, 0.5), wood(), [x, 1.25, z0 + 0.45]);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) if ((k * 5 + r * 3 + i) % 11) put(still, box(0.17, 0.34 + ((k * 3 + r) % 3) * 0.04, 0.36, 0.02), paint(['#5a1a22', '#1f3a2a', '#2a2450', '#6a4a18', '#3a1c3a', '#22303a'][(k + r * 2 + i) % 6], { rough: 0.9 }), [x - 0.75 + k * 0.215, 0.42 + r * 0.56, z0 + 0.56]);
    d.skull(still, x + (i - 1) * 0.5, 2.68, z0 + 0.5, 0.9, i === 1 ? '#8dff6a' : '#ff4a3a');
  }
  ctx.solids.push({ x: c.x - 4.4, z: z0 + 0.45, hw: 3.3, hd: 0.35 });
  put(still, ball(0.55, 18, 14), dark(), [c.x - 1.3, 0.5, c.z - 2.2], null, [1, 0.85, 1]);
  put(still, ring(0.45, 0.06, 24), dark(), [c.x - 1.3, 0.95, c.z - 2.2]);
  put(still, cyl(0.42, 0.42, 0.04, 20), glow('#7dff5a', 1.4, 2.4), [c.x - 1.3, 0.93, c.z - 2.2]);
  ctx.solids.push({ x: c.x - 1.3, z: c.z - 2.2, r: 0.6 });
  // ----- La salle à manger : un repas abandonné depuis cent ans -----
  const tx = c.x + 4, tz = c.z - 4.2;
  put(still, box(3.4, 0.12, 1.4), wood(), [tx, 0.95, tz]);
  for (const sx of [-1.5, 1.5]) for (const sz of [-0.55, 0.55]) beam(still, [tx + sx, 0, tz + sz], [tx + sx, 0.9, tz + sz], 0.07, wood(), 7);
  for (let i = 0; i < 4; i++) put(still, cyl(0.22, 0.2, 0.04, 14), white(), [tx - 1.2 + i * 0.8, 1.03, tz]);
  d.skull(still, tx - 0.35, 1.22, tz + 0.1, 0.85);
  d.pumpkin(still, tx + 0.45, 1.02, tz - 0.1, 0.75);
  for (const sx of [-0.9, 0, 1.1]) d.candle(still, tx + sx, 1.02, tz - 0.3, 0.3 + sx * 0.05);
  d.chain(still, tx + 1.9, H, tz + 0.8, 1.5);
  ctx.solids.push({ x: tx, z: tz, hw: 1.8, hd: 0.8 });
  // ----- Le salon de musique -----
  const px = c.x + 5.6, pz = c.z + 5.4;
  put(still, box(2, 1.1, 1, 0.12), dark(), [px, 0.8, pz]);
  put(still, box(1.9, 0.08, 0.34), white(), [px, 0.98, pz - 0.62]);
  const keys = Array.from({ length: 14 }, (_, i) => put(live, box(0.1, 0.05, 0.26, 0.01), white(), [px - 0.85 + i * 0.13, 1.03, pz - 0.66]));
  d.candle(still, px - 0.8, 1.35, pz, 0.34);
  d.candle(still, px + 0.8, 1.35, pz, 0.26);
  ctx.solids.push({ x: px, z: pz - 0.1, hw: 1.05, hd: 0.75 });
  // ----- La chambre -----
  put(still, box(2.2, 0.5, 3), paint('#4a1420', { rough: 0.9 }), [x0 + 1.6, 0.35, c.z + 5.2]);
  put(still, box(1.9, 0.24, 0.8, 0.1), paint('#b9b4a8', { rough: 1 }), [x0 + 1.6, 0.68, c.z + 6.3]);
  put(still, box(2.4, 1.7, 0.24), wood(), [x0 + 1.6, 0.85, c.z + 6.9]);
  for (const s of [-1.15, 1.15]) (beam(still, [x0 + 1.6 + s, 0, c.z + 3.75], [x0 + 1.6 + s, 2.4, c.z + 3.75], 0.07, wood(), 7), d.skull(still, x0 + 1.6 + s, 2.55, c.z + 3.75, 0.7));
  ctx.solids.push({ x: x0 + 1.6, z: c.z + 5.3, hw: 1.2, hd: 1.7 });
  // Les toiles d'araignée dans les coins, la brume au ras du sol, les bougies posées.
  for (const [x, z, ry] of [[x0 + 0.8, z0 + 0.8, Math.PI / 4], [x1 - 0.8, z0 + 0.8, -Math.PI / 4], [x0 + 0.8, z1 - 0.8, (3 * Math.PI) / 4], [x1 - 0.8, z1 - 0.8, (-3 * Math.PI) / 4], [c.x - 0.8, c.z - 0.8, (-3 * Math.PI) / 4], [c.x + 0.8, c.z + 0.8, Math.PI / 4]]) d.cobweb(still, x, H - 0.8, z, ry, 1.5).rotation.z = Math.PI;
  const mists = [[-3.8, -3.8], [3.8, 3.4], [-3.4, 3.6], [1.6, -1.2]].map(([dx, dz]) => d.mist(live, c.x + dx, 0.22, c.z + dz, 5));
  for (const [x, z] of [[x0 + 0.5, c.z - 0.6], [c.x - 0.5, z1 - 0.6], [x1 - 0.6, z0 + 0.6], [c.x + 0.6, c.z - 1.9], [x1 - 0.5, c.z - 1.7], [x1 - 0.5, c.z + 1.7]]) {
    d.candle(still, x, 0.06, z, 0.5);
    d.candle(still, x + 0.14, 0.06, z + 0.08, 0.28);
  }
  // Les fenêtres sur la lune, que l'orage allume.
  const moon = selfLit(moonTexture(), 0.7);
  for (const [x, z, ry] of [[c.x + 1.4, z0 + 0.16, 0], [x0 + 0.16, c.z - 5.4, Math.PI / 2], [c.x - 3.4, z1 - 0.16, Math.PI], [x1 - 0.16, c.z - 4.2, -Math.PI / 2], [x1 - 0.16, c.z + 3.6, -Math.PI / 2]]) lining(inner, moon, x - Math.cos(ry) * 0.6, z + Math.sin(ry) * 0.6, x + Math.cos(ry) * 0.6, z - Math.sin(ry) * 0.6, 1.5, ry, 1.2, 0.95);
  // La chaise qui glisse toute seule.
  const chair = group(live, c.x - 4, 0, c.z + 3);
  put(chair, box(0.7, 0.12, 0.7), wood(), [0, 0.55, 0]);
  put(chair, box(0.7, 0.9, 0.1), wood(), [0, 1.05, -0.3]);
  for (const sx of [-0.28, 0.28]) for (const sz of [-0.28, 0.28]) beam(chair, [sx, 0, sz], [sx, 0.5, sz], 0.045, wood(), 6);
  // Le lustre qui se balance.
  const chandelier = group(live, c.x + 2, 3.1, c.z);
  beam(chandelier, [0, 0, 0], [0, -0.5, 0], 0.03, dark(), 5);
  put(chandelier, ring(0.6, 0.04, 20), gold(), [0, -0.55, 0]);
  const flames = [0, 1, 2, 3, 4, 5].map((i) => put(chandelier, ball(0.07), glow('#ffc45a', 2.2, 3), [Math.cos(i) * 0.6, -0.45, Math.sin(i) * 0.6]));
  // Des portraits dont les yeux suivent… et qui deviennent des crânes quand on s'approche.
  const portraits = [[x0 + 0.17, c.z - 3.6, Math.PI / 2], [x0 + 0.17, c.z + 2.4, Math.PI / 2], [c.x + 3.4, z1 - 0.17, Math.PI], [c.x + 6, z0 + 0.17, 0]].map(([x, z, ry], i) => {
    const make = (skull) => {
      const m = put(live, new THREE.PlaneGeometry(1.1, 1.4), selfLit(portraitTexture(skull, i + 1), 0.8), [x, 1.85, z], [0, ry, 0]);
      m.castShadow = false;
      return m;
    };
    const calm = make(false), dead = make(true);
    dead.visible = false;
    return { x, z, calm, dead };
  });
  // Le fantôme qui traverse les murs.
  const ghost = creature(live, 'fantome', d);
  // ----- Ceux qui attendent qu'on approche -----
  const scares = [];
  const scare = (kind, x, z, r, o = {}) => {
    const it = creature(live, kind, d);
    it.g.position.set(x, o.y ?? 0, z);
    it.g.rotation.y = o.ry ?? 0;
    it.g.scale.setScalar(o.scale ?? 1);
    scares.push({ ...o, it, x, z, r, age: 9, armed: true, away: 0 });
    return it;
  };
  const shout = (low, high) => () => {
    sound.tone(low, 0.8, { type: 'sawtooth', gain: 0.16, to: high });
    sound.hiss(0.6, { freq: 900, q: 1.2, gain: 0.35, to: 2600 });
  };
  // Le cercueil du hall : le vampire en jaillit.
  const coffin = d.coffin(live, c.x + 0.55, 0.06, c.z + 1.1, Math.PI / 2);
  ctx.solids.push({ x: c.x + 0.55, z: c.z + 1.1, r: 0.5 });
  scare('vampire', c.x + 0.7, c.z + 1.1, 3, { ry: Math.PI / 2, lunge: 1.1, hide: true, cry: shout(240, 1400), lid: coffin.lid, say: 'Le cercueil s’ouvre !' });
  scare('armure', x0 + 0.8, c.z - 2.2, 2.7, { ry: Math.PI / 2, lunge: 0.3, cry: () => (sound.tone(90, 1.1, { type: 'square', gain: 0.14, to: 60 }), sound.hiss(0.3, { freq: 3200, q: 4, gain: 0.3 })), say: 'L’armure n’était pas vide…' });
  scare('araignee', tx, tz + 1.3, 2.8, { lunge: 0.3, hide: true, cry: shout(150, 900), say: 'Au-dessus de la table !' });
  scare('fantome', x0 + 1.6, c.z + 5.2, 3.2, { y: -0.1, ry: Math.PI, lunge: 1.3, hide: true, cry: shout(420, 1100), say: 'Quelque chose se dresse dans le lit.' });
  scare('mains', c.x + 3, c.z + 3.4, 2.5, { hide: true, cry: shout(110, 420), say: 'Le plancher craque sous vos pieds !' });
  scare('sorciere', x1 - 1.1, z1 - 2.6, 2.9, { ry: -2.3, lunge: 1.2, hide: true, cry: () => [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => sound.tone(620 - i * 40, 0.14, { type: 'square', gain: 0.1, to: 900 - i * 50 }), i * 150)), say: 'Un ricanement, juste derrière vous.' });
  // Un convive qui n'a jamais quitté la table, et qui tourne la tête.
  const guestAt = creature(live, 'squelette', d);
  guestAt.g.position.set(tx + 1.4, -0.45, tz - 1);
  // Le miroir de la chambre.
  const mirror = group(live, x0 + 0.17, 1.6, c.z + 1.3, Math.PI / 2);
  put(mirror, box(1.1, 1.7, 0.06), gold(), [0, 0, -0.04]);
  put(mirror, box(0.92, 1.52, 0.03), paint('#1a2a3a', { rough: 0.05, metal: 0.9 }), [0, 0, 0]);
  const phantomPair = selfLit(phantomTexture(), 1, { transparent: true, opacity: 0 });
  const phantom = put(mirror, new THREE.PlaneGeometry(0.9, 1.4), phantomPair, [0, 0, 0.03]);
  phantom.castShadow = false;
  const flock = bats(live, 16);
  flock.g.position.set(c.x + 2.4, 0.2, c.z);
  flock.g.rotation.y = Math.PI / 2;
  // Trois clés à trouver, puis le coffre du hall.
  const keysAt = [[x0 + 2.2, c.z - 3], [c.x + 6.2, c.z - 1.6], [c.x - 1.4, c.z + 6.4]].map(([x, z]) => {
    const g = group(live, x, 1, z);
    put(g, ring(0.14, 0.045, 14).rotateX(Math.PI / 2), glow('#ffd23f', 1.6, 2.6), [0, 0.22, 0]);
    put(g, box(0.07, 0.36, 0.07), glow('#ffd23f', 1.6, 2.6), [0, -0.05, 0]);
    put(g, box(0.16, 0.07, 0.07), glow('#ffd23f', 1.6, 2.6), [0.08, -0.2, 0]);
    return { g, x, z, found: false };
  });
  const chest = group(live, c.x + 1.3, 0, c.z - 1.1);
  put(chest, box(1.1, 0.6, 0.7, 0.08), wood(), [0, 0.3, 0]);
  const lid = group(chest, 0, 0.6, -0.35);
  put(lid, box(1.14, 0.2, 0.74, 0.08), wood(), [0, 0.1, 0.35]);
  put(lid, box(0.18, 0.24, 0.1), gold(), [0, 0.04, 0.73]);
  ctx.solids.push({ x: c.x + 1.3, z: c.z - 1.1, r: 0.6 });
  bake(inner);
  // La lanterne que l'on tient.
  const lantern = new THREE.PointLight('#ffb070', 0, 9, 1.4);
  ctx.root.add(lantern);

  // ----- L'ambiance, la frayeur, la lampe et la cachette -----
  let theme = 0, level = 2, lamp = false, hidden = 0, calm = false, hunting = false;
  const LAMPS = ['#ffb070', '#7fd6ff', '#ff6a6a', '#c8ffd8', '#b6ff7a'];
  const themes = [null, null, null, null, null], tops = [null, null, null, null, null];
  const dress = (i) => {
    const g = group(ctx.root), t = group(ctx.root);
    if (i === 1) {
      // Le vaisseau fantôme : barre à roue, tonneaux, hublots, voiles en lambeaux et mât.
      const wheel = group(g, c.x - 0.16, 1.8, c.z, -Math.PI / 2);
      put(wheel, ring(0.75, 0.07, 28).rotateX(Math.PI / 2), wood(), [0, 0, 0]);
      for (let k = 0; k < 8; k++) put(wheel, box(0.08, 1.8, 0.06, 0.02), wood(), [0, 0, 0], [0, 0, (k * Math.PI) / 8]);
      for (const [x, z] of [[x0 + 0.55, c.z - 1], [x0 + 1.2, c.z - 0.6], [x1 - 0.6, c.z + 6.4], [x1 - 0.6, c.z + 0.8], [c.x + 0.6, c.z - 6.9]]) {
        put(g, cyl(0.38, 0.34, 0.9, 14), wood(), [x, 0.5, z]);
        for (const y of [0.2, 0.8]) put(g, ring(0.38, 0.035, 18), dark(), [x, y, z]);
      }
      for (const [x, z, ry] of [[x0 + 0.2, c.z - 1.6, Math.PI / 2], [c.x + 4.6, c.z - 7.4, 0], [c.x - 1.6, c.z + 7.4, Math.PI], [x1 - 0.2, c.z + 5.6, -Math.PI / 2]]) {
        const hole = group(g, x, 1.9, z, ry);
        put(hole, ball(0.42, 18, 12), glow('#3fd8ff', 0.9, 2), [0, 0, 0], null, [1, 1, 0.12]);
        put(hole, ring(0.46, 0.09, 24).rotateX(Math.PI / 2), gold(), [0, 0, 0.05]);
      }
      for (const [dx, dz, ry] of [[-3.8, -3.8, 0.4], [3.8, 3.4, -0.6], [-3.6, 3.4, 1.2]]) {
        const sail = group(g, c.x + dx, 3, c.z + dz, ry);
        put(sail, box(2.4, 0.06, 0.08), wood(), [0, 0, 0]);
        for (let k = 0; k < 6; k++) put(sail, box(0.38, 0.5 + ((k * 7) % 5) * 0.14, 0.02, 0.005), paint('#c9d2cf', { rough: 1 }), [-1 + k * 0.4, -0.3 - ((k * 7) % 5) * 0.07, 0]);
      }
      put(t, cyl(0.18, 0.22, 6, 10), wood(), [c.x, H + 5.6, c.z]);
      put(t, box(0.1, 0.1, 5), wood(), [c.x, H + 7, c.z]);
      put(t, box(0.04, 2.2, 4.4, 0.01), paint('#22222c', { rough: 1 }), [c.x, H + 5.8, c.z]);
      d.skull(t, c.x + 0.12, H + 5.8, c.z, 3, '#8fe8ff').rotation.y = Math.PI / 2;
    } else if (i === 3) {
      // L'hôpital abandonné : lits de fer, perfusions, fauteuil roulant et croix rouges.
      const iron = paint('#8f9c9a', { rough: 0.35, metal: 0.7 }), sheet = paint('#dfe8e2', { rough: 1 }), red = paint('#c0202c', { rough: 0.8 });
      for (const [x, z, ry] of [[x0 + 1.3, c.z - 1.2, Math.PI / 2], [x0 + 1.3, c.z + 3.4, Math.PI / 2], [x1 - 1.3, c.z + 3, -Math.PI / 2], [c.x + 3.6, c.z - 6.6, 0]]) {
        const bed = group(g, x, 0, z, ry);
        put(bed, box(0.9, 0.08, 1.9), iron, [0, 0.45, 0]);
        put(bed, box(0.82, 0.16, 1.75, 0.06), sheet, [0, 0.57, 0]);
        put(bed, box(0.6, 0.12, 0.34, 0.05), sheet, [0, 0.69, -0.68]);
        for (const d of [-0.95, 0.95]) put(bed, box(0.94, d < 0 ? 0.8 : 0.5, 0.05), iron, [0, d < 0 ? 0.55 : 0.4, d]);
        beam(bed, [0.62, 0, -0.7], [0.62, 1.7, -0.7], 0.025, iron);
        put(bed, box(0.16, 0.24, 0.08, 0.03), glow('#9dffb0', 0.5, 1.4), [0.62, 1.55, -0.7]);
      }
      const chairAt = group(g, c.x - 2.6, 0, c.z + 5.8, 0.7);
      for (const s of [-0.36, 0.36]) put(chairAt, ring(0.34, 0.035, 20).rotateZ(Math.PI / 2), iron, [s, 0.36, 0]);
      put(chairAt, box(0.62, 0.08, 0.55), dark(), [0, 0.55, 0]);
      put(chairAt, box(0.62, 0.62, 0.07), dark(), [0, 0.9, -0.3]);
      for (const [x, z, ry] of [[x0 + 0.2, c.z + 1.1, Math.PI / 2], [c.x + 1.2, c.z - 7.4, 0], [c.x - 3.4, c.z + 7.4, Math.PI], [x1 - 0.2, c.z - 3.4, -Math.PI / 2]]) {
        const sign = group(g, x, 2.2, z, ry);
        put(sign, box(0.8, 0.8, 0.04), sheet, [0, 0, 0.02]);
        put(sign, box(0.56, 0.18, 0.05), red, [0, 0, 0.04]);
        put(sign, box(0.18, 0.56, 0.05), red, [0, 0, 0.04]);
      }
      put(t, cyl(0.16, 0.2, 3.4, 10), iron, [c.x, H + 4.4, c.z]);
      put(t, box(2.6, 2.6, 0.2), sheet, [c.x, H + 7.2, c.z]);
      put(t, box(1.9, 0.6, 0.3), glow('#ff3a3a', 1.1, 2.6), [c.x, H + 7.2, c.z]);
      put(t, box(0.6, 1.9, 0.3), glow('#ff3a3a', 1.1, 2.6), [c.x, H + 7.2, c.z]);
    } else if (i === 4) {
      // La forêt hantée : arbres morts, champignons luisants, citrouilles et yeux dans le noir.
      const bark = paint('#3b2a20', { rough: 1 });
      const tree = (to, x, z, tall, turn) => {
        put(to, cyl(0.12, 0.26, tall, 8), bark, [x, tall / 2, z]);
        for (let k = 0; k < 5; k++) {
          const a = turn + k * 2.4, y = tall * (0.45 + k * 0.12);
          beam(to, [x, y, z], [x + Math.cos(a) * 0.95, y + 0.55, z + Math.sin(a) * 0.95], 0.05, bark);
        }
      };
      for (const [x, z, k] of [[x0 + 0.7, c.z - 1.3, 0], [x0 + 0.8, c.z + 3.5, 1], [x1 - 0.7, c.z + 4.6, 2], [c.x + 4.4, c.z - 6.8, 3], [c.x - 1.4, c.z + 6.8, 4], [x1 - 0.8, c.z - 5.2, 5]]) {
        tree(g, x, z, 2.7, k);
        for (let n = 0; n < 3; n++) {
          const mx = x + Math.cos(k + n * 2) * 0.5, mz = z + Math.sin(k + n * 2) * 0.5;
          put(g, cyl(0.04, 0.06, 0.24 + n * 0.09, 6), sheetWhite(), [mx, 0.12 + n * 0.045, mz]);
          put(g, ball(0.13 + n * 0.035, 10, 8), glow(['#7ff0ff', '#9dff8a', '#c3a0ff'][n], 1, 2.4), [mx, 0.26 + n * 0.09, mz], null, [1, 0.55, 1]);
        }
        for (const s of [-0.11, 0.11]) put(g, ball(0.04, 6, 5), glow('#ffd23a', 2.2, 3), [x + s, 1.5, z + 0.24]);
      }
      for (const [x, z] of [[c.x - 0.8, c.z + 4.2], [c.x + 2.6, c.z - 0.4], [x0 + 0.6, c.z + 1.2]]) {
        put(g, ball(0.34, 16, 12), paint('#ff8a1f', { rough: 0.6 }), [x, 0.3, z], null, [1.15, 0.85, 1.15]);
        put(g, cyl(0.04, 0.07, 0.18, 8), paint('#3f7a3a', { rough: 1 }), [x, 0.62, z]);
        for (const s of [-0.13, 0.13]) put(g, cone(0.07, 0.12, 3), glow('#ffd23f', 1.6, 3), [x + s, 0.38, z + 0.36]);
      }
      for (let k = 0; k < 8; k++) {
        const a = k * 0.79;
        tree(t, c.x + Math.cos(a) * (2 + (k % 3) * 1.6), c.z + Math.sin(a) * (2 + (k % 3) * 1.6), H + 3.5 + (k % 4), k);
      }
    } else {
      // Le château du vampire : tapis rouge, étendards, chandeliers et tour aux chauves-souris.
      put(g, box(14.6, 0.02, 1.1, 0.005), paint('#8a1024', { rough: 1 }), [c.x, 0.085, c.z + 3.2]);
      put(g, box(1.1, 0.02, 7, 0.005), paint('#8a1024', { rough: 1 }), [c.x + 3.4, 0.085, c.z - 0.6]);
      for (const [x, z, ry] of [[x0 + 0.2, c.z - 1.4, Math.PI / 2], [x0 + 0.2, c.z + 3.6, Math.PI / 2], [c.x + 1.2, c.z - 7.4, 0], [c.x + 5.6, c.z - 7.4, 0], [c.x - 5.4, c.z + 7.4, Math.PI], [x1 - 0.2, c.z - 6, -Math.PI / 2], [x1 - 0.2, c.z + 2.2, -Math.PI / 2]]) {
        const flagAt = group(g, x, 2.1, z, ry);
        put(flagAt, box(0.9, 0.07, 0.07), gold(), [0, 0.68, 0.02]);
        put(flagAt, box(0.74, 1.3, 0.04, 0.01), paint('#a3142a', { rough: 1 }), [0, 0, 0.02]);
        put(flagAt, cone(0.37, 0.4, 3), paint('#a3142a', { rough: 1 }), [0, -0.82, 0.02], [Math.PI, 0, 0], [1, 1, 0.08]);
        d.skull(flagAt, 0, 0.1, 0.08, 0.6, '#ff3a2a');
      }
      for (const [x, z] of [[c.x - 0.7, c.z + 4], [c.x + 0.7, c.z + 4], [c.x + 2.4, c.z - 0.2], [x1 - 0.6, c.z + 2.4]]) {
        put(g, cyl(0.05, 0.16, 1.5, 8), gold(), [x, 0.75, z]);
        put(g, ring(0.24, 0.025, 14), gold(), [x, 1.45, z]);
        for (let k = 0; k < 3; k++) put(g, ball(0.06, 8, 6), glow('#ff8a5a', 2, 3), [x + Math.cos(k * 2.1) * 0.24, 1.6, z + Math.sin(k * 2.1) * 0.24]);
      }
      put(t, cyl(1.5, 1.7, 4.4, 12), paint('#5a2233', { rough: 0.95 }), [c.x, H + 4.6, c.z]);
      put(t, cone(2.1, 3.4, 12), paint('#1a0d18', { rough: 0.9 }), [c.x, H + 8.5, c.z]);
      put(t, box(0.6, 0.9, 0.12), glow('#ff3a2a', 1.2, 2.6), [c.x + 1.6, H + 5.2, c.z], [0, Math.PI / 2, 0]);
      for (let k = 0; k < 9; k++) {
        const a = k * 1.4, at = [c.x + Math.cos(a) * (3 + (k % 3)), H + 7 + (k % 4) * 0.8, c.z + Math.sin(a) * (3 + (k % 3))];
        for (const side of [-1, 1]) put(t, box(0.6, 0.04, 0.28, 0.01), dark(), [at[0] + side * 0.3, at[1], at[2]], [0, -a, side * 0.35]);
        put(t, ball(0.12, 6, 5), dark(), at);
      }
    }
    bake(g);
    bake(t);
    applyStyle(g);
    applyStyle(t);
    themes[i] = g;
    tops[i] = t;
  };
  const sheetWhite = () => paint('#e8e2d0', { rough: 1 });
  const setTheme = (i) => {
    theme = i;
    if (i && !themes[i]) dress(i);
    themes.forEach((g, k) => g && (g.visible = k === i));
  };

  // ----- Les défis de la maison -----
  const enter = (run, x, z, facing) => {
    const walk = run.p.walk;
    walk.stance = null;
    walk.pos.set(x, 0, z);
    walk.vel.set(0, 0, 0);
    walk.speed = walk.vy = 0;
    walk.facing = facing;
    walk.camYaw = facing + Math.PI;
    walk.camPitch = 0.7;
    calm = true;
  };
  const SPOTS = [[-5.6, -4.6], [-1.6, -5.6], [1.2, -6.2], [6.4, -1.4], [5.8, 2.2], [2.2, 6.4], [-2.6, 5.6], [-6.2, 1.4], [-4.4, 1.6], [-3.6, -1.6], [6.5, -6.3], [2.6, 2]];
  const defis = [
    {
      id: 'soleil', name: 'Un, deux, trois, soleil', kind: 'monde', verb: 'Sauter', low: true,
      rule: 'Avancez vers l’armure quand elle tourne le dos, et figez-vous quand elle regarde. Touchez-la, en trois vies.',
      result: (run) => `Temps : ${seconds(run.score)}`,
      start(run) {
        run.from = { x: c.x + 6.4, z: c.z + 3 };
        enter(run, run.from.x, run.from.z, -Math.PI / 2);
        run.lives = 3;
        run.clock = 0;
        run.phase = 'dos';
        run.wait = 2.2;
        run.last = { ...run.from };
        const statue = creature(new THREE.Group(), 'armure', d);
        statue.g.position.set(x0 + 1.1, 0, c.z + 3);
        statue.g.rotation.y = -Math.PI / 2;
        statue.g.scale.setScalar(1.15);
        applyStyle(statue.g);
        run.add(statue.g);
        run.statue = statue;
        run.cue = document.createElement('p');
        run.cue.className = 'consigne';
        run.cue.textContent = 'Elle tourne le dos : avancez';
        run.stage.append(run.cue);
      },
      action(run) { run.p.padJump = true; },
      update(run, dt) {
        const walk = run.p.walk, at = walk.pos, s = run.statue;
        run.clock += dt;
        // On avance à pas de loup : la vitesse est bridée.
        const moved = Math.hypot(at.x - run.last.x, at.z - run.last.z), most = 1.7 * dt;
        if (moved > most && moved < 3) {
          at.x = run.last.x + ((at.x - run.last.x) * most) / moved;
          at.z = run.last.z + ((at.z - run.last.z) * most) / moved;
        }
        if ((run.wait -= dt) <= 0) {
          if (run.phase === 'dos') (run.phase = 'tourne'), (run.wait = 0.75), (run.cue.textContent = 'Attention…'), sound.tone(130, 0.7, { type: 'square', gain: 0.1, to: 70 });
          else if (run.phase === 'tourne') (run.phase = 'regarde'), (run.wait = 1.4 + Math.random() * 1.3), (run.cue.textContent = 'Elle regarde : figez-vous !');
          else (run.phase = 'dos'), (run.wait = 1.6 + Math.random() * 1.8), (run.cue.textContent = 'Elle tourne le dos : avancez');
        }
        const want = run.phase === 'dos' ? -Math.PI / 2 : Math.PI / 2;
        s.g.rotation.y += (want - s.g.rotation.y) * Math.min(1, dt * (run.phase === 'dos' ? 4 : 5));
        s.pose(run.phase === 'regarde' ? 0.35 : 0, run.clock);
        if (run.phase === 'regarde' && moved > 0.35 * dt + 0.001) {
          run.lives--;
          run.flash();
          flash();
          sound.tone(90, 0.8, { type: 'sawtooth', gain: 0.14, to: 50 });
          enter(run, run.from.x, run.from.z, -Math.PI / 2);
          (run.phase = 'dos'), (run.wait = 1.8), (run.cue.textContent = 'Vu ! Retour au départ');
          if (run.lives <= 0) return run.end(false, 'L’armure vous a vu trois fois');
        }
        run.last.x = at.x;
        run.last.z = at.z;
        run.status(`${Math.max(0, Math.round(at.x - x0 - 2.3))} m`, seconds(run.clock));
        if (Math.hypot(at.x - x0 - 1.1, at.z - c.z - 3) < 1.3) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(true, 'Touchée ! Elle n’a rien vu venir');
        }
      },
      stop(run) { if (run.alone) calm = false; },
    },
    {
      // « team » : à deux, on rallume les mêmes bougies ensemble.
      id: 'bougies', name: 'Les bougies du fantôme', kind: 'monde', verb: 'Sauter', low: true, team: true,
      rule: 'Rallumez les huit bougies en passant près d’elles. Le fantôme les souffle : allumez-les toutes en même temps.',
      result: (run) => `Temps : ${seconds(run.score)}`,
      start(run) {
        enter(run, x1 - 1.6, c.z, -Math.PI / 2);
        hunting = true;
        run.clock = 0;
        run.pause = 5;
        ghost.g.position.set(c.x, 0.1, c.z);
        run.candles = SPOTS.slice(0, 8).map(([dx, dz]) => {
          const g = new THREE.Group();
          bit(g, new THREE.CylinderGeometry(0.09, 0.1, 0.62, 10), '#efe6d2', 0, 0.31, 0, 0.3);
          bit(g, new THREE.TorusGeometry(0.34, 0.03, 6, 24).rotateX(Math.PI / 2), '#8dff9a', 0, 0.07, 0, 0.5);
          const flame = bit(g, new THREE.ConeGeometry(0.09, 0.26, 8), '#ffb43a', 0, 0.78, 0, 1.8);
          flame.visible = false;
          g.position.set(c.x + dx, 0.05, c.z + dz);
          run.add(g);
          return { flame, x: c.x + dx, z: c.z + dz, lit: false };
        });
      },
      action(run) { run.p.padJump = true; },
      update(run, dt) {
        const here = run.walkers.map((w) => w.pos);
        const nearest = (k) => Math.min(...here.map((at) => Math.hypot(at.x - k.x, at.z - k.z)));
        run.clock += dt;
        for (const k of run.candles) {
          if (!k.lit && nearest(k) < 0.95) {
            k.lit = true;
            sound.note(7 + run.candles.filter((o) => o.lit).length, 0.16);
          }
          k.flame.visible = k.lit;
          k.flame.scale.y = 1 + Math.sin(run.clock * 14 + k.x) * 0.18;
        }
        // Le fantôme va souffler la bougie allumée la plus proche de lui, loin de vous.
        run.pause -= dt;
        const prey = run.candles.filter((k) => k.lit && nearest(k) > 2).sort((a, b) => Math.hypot(a.x - ghost.g.position.x, a.z - ghost.g.position.z) - Math.hypot(b.x - ghost.g.position.x, b.z - ghost.g.position.z))[0];
        if (prey && run.pause <= 0) {
          const dx = prey.x - ghost.g.position.x, dz = prey.z - ghost.g.position.z, far = Math.hypot(dx, dz);
          if (far < 0.4) {
            prey.lit = false;
            run.pause = 3.2;
            sound.hiss(0.5, { freq: 1400, q: 0.8, gain: 0.3, to: 300 });
          } else {
            ghost.g.position.x += (dx / far) * 1.5 * dt;
            ghost.g.position.z += (dz / far) * 1.5 * dt;
            ghost.g.rotation.y = Math.atan2(dx, dz);
          }
        }
        ghost.pose(0.7, run.clock);
        const lit = run.candles.filter((k) => k.lit).length;
        run.status(`${lit} / 8 allumées`, `${Math.max(0, Math.ceil(100 - run.clock))} s`);
        if (lit === 8) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(true, 'La maison est illuminée !');
        } else if (run.clock >= 100) run.end(false, 'Le fantôme a le dernier mot');
      },
      stop() { calm = hunting = false; },
    },
    collect({
      id: 'maudits', name: 'Les cinq objets maudits', time: 75, reach: 0.95, what: 'Objets maudits',
      rule: 'Cinq objets maudits sont invisibles de loin. Fouillez la maison : ils n’apparaissent que tout près.',
      start: (run) => enter(run, x1 - 1.6, c.z, -Math.PI / 2),
      spots: () => [...SPOTS].sort(() => Math.random() - 0.5).slice(0, 5).map(([dx, dz]) => ({ x: c.x + dx, y: 0.75, z: c.z + dz })),
      make: (i) => beacon('#b06aff', (g) => {
        if (i === 0) bit(g, new THREE.SphereGeometry(0.22, 12, 10), '#e8e0d0', 0, 0, 0, 0.6);
        else if (i === 1) bit(g, new THREE.TorusGeometry(0.19, 0.06, 8, 22), '#ff4a6a', 0, 0, 0, 1);
        else if (i === 2) bit(g, new THREE.OctahedronGeometry(0.24, 0), '#b06aff', 0, 0, 0, 1.3);
        else if (i === 3) bit(g, new THREE.BoxGeometry(0.34, 0.42, 0.09), '#4aff9a', 0, 0, 0, 0.7);
        else bit(g, new THREE.ConeGeometry(0.17, 0.42, 6), '#ffb43a', 0, 0, 0, 1);
      }, false),
      update: (run) => {
        const at = run.p.walk.pos;
        for (const t of run.things) t.mesh.visible = Math.hypot(t.mesh.position.x - at.x, t.mesh.position.z - at.z) < 2.6;
      },
      stop: (run) => { if (run.alone) calm = false; },
    }),
  ];
  const settings = () => [
    { id: 'ambiance', title: 'Ambiance', names: ['manoir', 'vaisseau fantôme', 'château du vampire', 'hôpital abandonné', 'forêt hantée'], at: theme, set: (i) => setTheme(i) },
    { id: 'frayeur', title: 'Frayeur', names: ['très douce', 'douce', 'normale', 'forte', 'terrifiante'], at: level, set: (i) => { level = i; } },
  ];
  const gestes = {
    up: { label: 'Lampe', run: () => { lamp = !lamp; sound.click(1); } },
    down: {
      label: 'Se cacher',
      run: (p) => {
        squat(p.walk, 3.5);
        hidden = 3.5;
        sound.hiss(0.3, { freq: 500, gain: 0.12 });
      },
    },
  };
  ctx.zones.push((p) => {
    const at = p.walk.pos;
    if (!onFoot(p) || at.x < x0 - 0.5 || at.x > x1 + 4.5 || at.z < z0 - 0.5 || at.z > z1 + 0.5) return null;
    return { place: { id: 'manoir', name: 'La maison hantée', settings: settings(), defis, gestes } };
  });

  let flicker = 0, creak = 0, note = 0, open = 0, room = '', inside = false, bolt = 5, beat = 0;
  const inBox = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  ctx.dark.push((guest) => (guest && !guest.riding && inBox(guest.walk.pos) ? (lamp ? 0.74 : 0.94) : 0));
  const thunder = () => {
    ctx.storm.k = 1;
    sound.hiss(2.2, { freq: 160, q: 0.4, gain: 0.55, to: 40 });
  };
  ctx.updaters.push((dt, time) => {
    const walkers = ctx.walkers();
    const here = walkers.filter((w) => inBox(w.walk.pos));
    const who = here[0];
    const p = who?.walk.pos;
    for (const w of walkers) if (inBox(w.walk.pos)) w.walk.indoor = { pitch: 0.68, dist: 5.2, by: 'manoir' };
    else if (w.walk.indoor?.by === 'manoir') w.walk.indoor = null;
    roof.visible = !here.length;
    if (Boolean(here.length) !== inside) {
      inside = Boolean(here.length);
      if (inside) {
        ctx.events.say(who, 'La porte grince… Trouvez les trois clés dorées. Ne vous retournez pas.');
        sound.tone(110, 1.4, { type: 'sawtooth', gain: 0.12, to: 62 });
        flock.burst();
        flash();
        thunder();
        bolt = 6;
      }
    }
    hidden = Math.max(0, hidden - dt);
    lantern.color.set(LAMPS[theme]);
    lantern.distance = lamp ? 18 : 9;
    lantern.intensity = p ? (lamp ? 17 : 6) + Math.sin(time * 11) * 0.7 + Math.random() * 0.5 : 0;
    if (tops[theme]) tops[theme].visible = !here.length;
    if (p) lantern.position.set(p.x + 0.9, 2.6, p.z + 0.7);
    flock.update(dt, time);
    chandelier.rotation.z = Math.sin(time * 1.3) * 0.12;
    flicker -= dt;
    if (flicker < 0) flicker = 0.08 + Math.random() * 0.3;
    flames.forEach((f, i) => (f.visible = !inside || flicker > 0.12 || i % 2 === 0));
    mists.forEach((m, i) => (m.rotation.y = time * 0.08 * (i % 2 ? 1 : -1)));
    chair.position.x = c.x - 4 + THREE.MathUtils.smoothstep(Math.sin(time * 0.5), 0.6, 0.95) * 1.4;
    // Le fantôme fait sa ronde d'une pièce à l'autre.
    if (!hunting) {
      ghost.g.position.set(c.x + Math.sin(time * 0.33) * 5.4, 0.1, c.z + Math.sin(time * 0.66) * 4.6);
      ghost.g.rotation.y = Math.atan2(Math.cos(time * 0.33), Math.cos(time * 0.66) * 1.6);
      ghost.pose(0.5, time);
    }
    // Il approche : le cœur cogne.
    beat -= dt;
    if (p && beat < 0 && Math.hypot(p.x - ghost.g.position.x, p.z - ghost.g.position.z) < 4) {
      beat = 0.9;
      sound.tone(62, 0.13, { type: 'sine', gain: 0.3, to: 40 });
      setTimeout(() => sound.tone(55, 0.13, { type: 'sine', gain: 0.22, to: 36 }), 170);
    }
    // L'orage.
    if (p && level >= 2 && (bolt -= dt) < 0) {
      bolt = [0, 0, 7, 3.5, 1.5][level] + Math.random() * (level === 4 ? 4 : 8);
      thunder();
    }
    moon.toon.emissiveIntensity = moon.real.emissiveIntensity = 0.7 + ctx.storm.k * 2.4;
    for (const sc of scares) {
      sc.age += dt;
      const near = p && !calm && !(hidden > 0) && Math.hypot(p.x - sc.x, p.z - sc.z) < sc.r;
      if (near && sc.armed) {
        sc.armed = false;
        sc.age = 0;
        ctx.events.say(who, sc.say);
        if (level === 0) sound.note(4, 0.12);
        else {
          sc.cry();
          if (level >= 2) {
            flash();
            if (level >= 3) thunder();
            for (const w of here) ctx.events.fright(w.guest);
          }
        }
      }
      // Elle se remet en embuscade quand on s'est éloigné.
      if (!sc.armed) {
        sc.away = near ? 0 : sc.away + dt;
        if (sc.away > 7) sc.armed = true;
      }
      const t = sc.age;
      const k = t < 0.16 ? t / 0.16 : t < 2.3 ? 1 : Math.max(0, 1 - (t - 2.3) / 0.6);
      sc.it.g.visible = !sc.hide || k > 0.01;
      if (sc.lid) sc.lid.rotation.y = -1.9 * k;
      if (k > 0.01 && p && sc.hide && sc.lunge) sc.it.g.rotation.y = Math.atan2(p.x - sc.x, p.z - sc.z);
      const forward = (sc.lunge ?? 0) * k * [0.15, 0.4, 1, 1.6, 2.1][level];
      sc.it.g.scale.setScalar((sc.scale ?? 1) * (level >= 3 ? 1 + (level - 2) * 0.22 * k : 1));
      sc.it.g.position.x = sc.x + Math.sin(sc.it.g.rotation.y) * forward;
      sc.it.g.position.z = sc.z + Math.cos(sc.it.g.rotation.y) * forward;
      sc.it.pose(k, time);
    }
    if (p) guestAt.g.rotation.y = Math.atan2(p.x - guestAt.g.position.x, p.z - guestAt.g.position.z);
    // La femme du miroir.
    const atMirror = p && Math.hypot(p.x - x0 - 1.2, p.z - (c.z + 1.3)) < 2.6;
    for (const m of [phantomPair.toon, phantomPair.real]) m.opacity += ((atMirror ? 1 : 0) - m.opacity) * Math.min(1, dt * (atMirror ? 1.6 : 5));
    for (const portrait of portraits) {
      const dead = Boolean(p) && Math.hypot(p.x - portrait.x, p.z - portrait.z) < 2.6;
      if (dead && !portrait.dead.visible) sound.tone(300, 0.5, { type: 'triangle', gain: 0.08, to: 120 });
      portrait.dead.visible = dead;
      portrait.calm.visible = !dead;
    }
    // Le piano joue seul quand on s'approche.
    const byPiano = p && Math.hypot(p.x - px, p.z - pz) < 3.4;
    note -= dt;
    if (byPiano && note < 0) {
      note = 0.32;
      const k = Math.floor(Math.random() * keys.length);
      keys[k].position.y = 0.99;
      sound.note([0, 1, 6, 7, 12, 13][k % 6], 0.14);
    }
    for (const k of keys) k.position.y += (1.03 - k.position.y) * Math.min(1, dt * 10);
    // Les portes entre les pièces craquent au passage.
    if (p) {
      const now = `${p.x > c.x}${p.z > c.z}`;
      creak -= dt;
      if (room && now !== room && creak < 0) (creak = 1), sound.tone(180, 0.6, { type: 'sawtooth', gain: 0.08, to: 340 });
      room = now;
    }
    for (const key of keysAt) {
      key.g.rotation.y = time * 2.4;
      key.g.position.y = 1 + Math.sin(time * 3 + key.x) * 0.08;
      if (key.found) continue;
      const taker = here.find((w) => Math.hypot(w.walk.pos.x - key.x, w.walk.pos.z - key.z) < 1);
      if (!taker) continue;
      key.found = true;
      key.g.visible = false;
      const n = keysAt.filter((k) => k.found).length;
      sound.note(9 + n * 3, 0.2);
      ctx.events.say(taker, n < 3 ? `Clé trouvée : ${n} sur 3.` : 'Les trois clés ! Le coffre du hall s’ouvre.');
      if (n === 3) {
        open = 1;
        setTimeout(() => sound.star(), 400);
        taker.walk.score += 500;
        flock.burst();
        ctx.effects.confetti.burst(tmp.set(c.x + 1.3, 1.4, c.z - 1.1), 160, 5, 0.4, '#ffd23f', 3);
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
