// Le lieu que l'on explore à pied : la maison hantée (55). Le palais des glaces est dans fete/dedales.js.
import { THREE, mat } from '../core.js';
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

  let flicker = 0, creak = 0, note = 0, open = 0, room = '', inside = false, bolt = 5, beat = 0;
  const inBox = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  ctx.dark.push((guest) => (guest && !guest.riding && inBox(guest.walk.pos) ? 0.94 : 0));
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
    lantern.intensity = p ? 6 + Math.sin(time * 11) * 0.7 + Math.random() * 0.5 : 0;
    if (p) lantern.position.set(p.x + 0.9, 2.6, p.z + 0.7);
    flock.update(dt, time);
    chandelier.rotation.z = Math.sin(time * 1.3) * 0.12;
    flicker -= dt;
    if (flicker < 0) flicker = 0.08 + Math.random() * 0.3;
    flames.forEach((f, i) => (f.visible = !inside || flicker > 0.12 || i % 2 === 0));
    mists.forEach((m, i) => (m.rotation.y = time * 0.08 * (i % 2 ? 1 : -1)));
    chair.position.x = c.x - 4 + THREE.MathUtils.smoothstep(Math.sin(time * 0.5), 0.6, 0.95) * 1.4;
    // Le fantôme fait sa ronde d'une pièce à l'autre.
    ghost.g.position.set(c.x + Math.sin(time * 0.33) * 5.4, 0.1, c.z + Math.sin(time * 0.66) * 4.6);
    ghost.g.rotation.y = Math.atan2(Math.cos(time * 0.33), Math.cos(time * 0.66) * 1.6);
    ghost.pose(0.5, time);
    // Il approche : le cœur cogne.
    beat -= dt;
    if (p && beat < 0 && Math.hypot(p.x - ghost.g.position.x, p.z - ghost.g.position.z) < 4) {
      beat = 0.9;
      sound.tone(62, 0.13, { type: 'sine', gain: 0.3, to: 40 });
      setTimeout(() => sound.tone(55, 0.13, { type: 'sine', gain: 0.22, to: 36 }), 170);
    }
    // L'orage.
    if (p && (bolt -= dt) < 0) {
      bolt = 7 + Math.random() * 8;
      thunder();
    }
    moon.toon.emissiveIntensity = moon.real.emissiveIntensity = 0.7 + ctx.storm.k * 2.4;
    for (const sc of scares) {
      sc.age += dt;
      const near = p && Math.hypot(p.x - sc.x, p.z - sc.z) < sc.r;
      if (near && sc.armed) {
        sc.armed = false;
        sc.age = 0;
        sc.cry();
        flash();
        ctx.events.say(who, sc.say);
        for (const w of here) ctx.events.fright(w.guest);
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
      const forward = (sc.lunge ?? 0) * k;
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
