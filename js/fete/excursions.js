// Les excursions (132) : le château, le phare et le village de l'horizon, que l'on visite à pied.
// Chaque lieu est un petit monde à part, avec son sol, ses obstacles et sa musique.
import { THREE, applyStyle, rng } from '../core.js';
import { SolidGrid } from '../park/physics.js';
import { FAR, hill } from '../horizon.js';
import { bakeByArea } from '../park/kit.js';
import { paint, box, cyl, ball, cone, put, group, beam, board, gold, white, dark, wood, stone, leaf, glow, COLORS, actor, poses, spot } from './outils.js';

function area(ctx, { id, name, music, floor, inside, spawn, story }) {
  const solids = [];
  return {
    id, name, music, spawn, story, solids,
    grid: new SolidGrid(solids),
    floor: (x, z) => floor(x, z),
    ceiling: () => Infinity,
    lip: () => null,
    keepInside: (p) => inside(p),
    place: () => ({ name, music }),
  };
}
const inRect = (x0, z0, x1, z1) => (p) => {
  p.x = THREE.MathUtils.clamp(p.x, x0, x1);
  p.z = THREE.MathUtils.clamp(p.z, z0, z1);
};

export function buildExcursions(ctx, park) {
  const root = group(park.group);
  const still = group(root), moving = group(root);
  const areas = {};
  const villagers = [];
  const person = (x, y, z, ry) => {
    const v = actor(moving, x, z, ry);
    v.group.position.y = y;
    villagers.push({ v, y });
    return v;
  };
  // Le retour, présent dans chaque lieu.
  const back = (a, x, z, y) => {
    put(still, cyl(0.1, 0.12, 2.6, 8), dark(), [x, y + 1.3, z]);
    const plate = board('Retour à la gare', '#2fae5f', 2.6, 0.62);
    plate.position.set(x, y + 2.9, z);
    root.add(plate);
    Object.assign(spot(ctx, x, z + 1.1, 'Reprendre le petit train', 'Rentrer', (guest) => ctx.open('home', guest), 1.3), { area: a.id, y: y + 0.16 });
    put(still, new THREE.TorusGeometry(1, 0.07, 8, 30).rotateX(Math.PI / 2), gold(), [x, y + 0.08, z + 1.1]);
  };

  // ---------- Le château ----------
  {
    const { x, z, y } = FAR.chateau;
    const a = area(ctx, {
      id: 'chateau', name: 'La cour du château', music: 'feerie',
      floor: () => y,
      inside: inRect(x - 31, z + 3.8, x + 31, z + 21.6),
      spawn: { x, z: z + 14, facing: Math.PI },
      story: 'Le château des Tourbillon veille sur la vallée. Augustine Tourbillon y dessina son premier manège, sur une nappe.',
    });
    // Les murs et les tours arrêtent aussi la caméra : elle ne passe jamais derrière eux.
    for (const sx of [-9, 9]) a.solids.push({ x: x + sx, z: z + 24, r: 4.2, tall: y + 24 });
    for (const sx of [-34, 34]) a.solids.push({ x: x + sx, z: z + 24, r: 6.6, tall: y + 30 });
    a.solids.push({ x, z: z + 24, hw: 34, hd: 1.6, tall: y + 7 });
    a.solids.push({ x, z: z - 8, hw: 15, hd: 11, tall: y + 24 });
    // La grande porte du donjon, ses vitraux et ses torches.
    const face = z + 3.15;
    put(still, box(4.6, 4, 0.3), wood(), [x, y + 2, face]);
    put(still, new THREE.CircleGeometry(2.3, 24, 0, Math.PI), wood(), [x, y + 4, face + 0.16]);
    put(still, new THREE.TorusGeometry(2.45, 0.2, 8, 30, Math.PI), stone(), [x, y + 4, face + 0.1]);
    for (let i = -2; i <= 2; i++) put(still, box(0.08, 4.2, 0.08), dark(), [x + i * 0.9, y + 2.1, face + 0.2]);
    for (const sx of [-1, 1]) {
      put(still, ball(0.16), gold(), [x + sx * 0.45, y + 2.1, face + 0.28]);
      put(still, cyl(0.07, 0.09, 0.8, 8), dark(), [x + sx * 3.2, y + 2.6, face + 0.25]);
      put(still, cone(0.22, 0.6, 8), glow('#ffb52e', 1.2, 3), [x + sx * 3.2, y + 3.25, face + 0.25]);
    }
    [-24, -18, -12, -6.4, 6.4, 12, 18, 24].forEach((sx, i) => {
      if (Math.abs(sx) > 14) return;
      const tone = glow(COLORS[i % 6], 0.35, 2);
      put(still, box(1.4, 2.4, 0.16), tone, [x + sx, y + 3.3, face]);
      put(still, new THREE.CircleGeometry(0.7, 16, 0, Math.PI), tone, [x + sx, y + 4.5, face + 0.09]);
      put(still, box(0.1, 3, 0.12), stone(), [x + sx, y + 3.6, face + 0.14]);
      put(still, box(1.7, 0.18, 0.3), stone(), [x + sx, y + 2, face + 0.1]);
    });
    put(still, box(62, 0.12, 19), paint('#c9bba8', { rough: 1 }), [x, y + 0.04, z + 12.8]);
    put(still, box(5, 0.14, 19), paint('#a83f55', { rough: 1 }), [x, y + 0.07, z + 12.8]);
    // La fontaine.
    put(still, cyl(2.6, 2.8, 0.7, 24), stone(), [x - 13, y + 0.35, z + 12]);
    put(still, cyl(2.3, 2.3, 0.1, 24), paint('#38b6e8', { rough: 0.1 }), [x - 13, y + 0.72, z + 12]);
    put(still, cyl(0.3, 0.4, 2, 10), stone(), [x - 13, y + 1.4, z + 12]);
    put(still, ball(0.45), gold(), [x - 13, y + 2.6, z + 12]);
    a.solids.push({ x: x - 13, z: z + 12, r: 2.8 });
    // Les armures et les bannières.
    for (let i = 0; i < 6; i++) {
      const px = x - 25 + i * 10, pz = z + 4.6;
      if (Math.abs(px - x) < 4) continue;
      put(still, cyl(0.35, 0.45, 1.3, 10), paint('#b9c0cc', { metal: 0.8, rough: 0.3 }), [px, y + 0.75, pz]);
      put(still, ball(0.34), paint('#b9c0cc', { metal: 0.8, rough: 0.3 }), [px, y + 1.7, pz]);
      put(still, cone(0.14, 0.45, 8), paint(COLORS[i % 6]), [px, y + 2.15, pz]);
      // Les bannières du haut, au-dessus des vitraux.
      put(still, box(1.3, 2.4, 0.08), paint(COLORS[i % 6]), [px + 2.4, y + 7.4, z + 3.2]);
      put(still, ball(0.3), gold(), [px + 2.4, y + 7.6, z + 3.3], null, [1, 1, 0.25]);
      a.solids.push({ x: px, z: pz, r: 0.5 });
    }
    // Le trône.
    const tx = x + 15, tz = z + 8;
    put(still, box(3.4, 0.35, 3), stone(), [tx, y + 0.17, tz]);
    put(still, box(1.5, 0.3, 1.3), paint('#a83f55'), [tx, y + 0.85, tz]);
    put(still, box(1.6, 2.4, 0.3), gold(), [tx, y + 1.8, tz - 0.65]);
    for (const sx of [-0.8, 0.8]) put(still, box(0.22, 0.9, 1.3), gold(), [tx + sx, y + 1.1, tz]);
    a.solids.push({ x: tx, z: tz, r: 1.4 });
    Object.assign(spot(ctx, tx, tz + 2.6, 'S’asseoir sur le trône', 'Régner', (guest) => ctx.open('throne', guest), 1.3), { area: a.id, y: y + 0.16 });
    person(x + 4, y, z + 9, 0.6);
    person(x - 5, y, z + 15, -1.2);
    back(a, x + 6, z + 18.5, y);
    areas.chateau = a;
  }

  // ---------- Le phare ----------
  {
    const { x, z, y } = FAR.phare;
    const a = area(ctx, {
      id: 'phare', name: 'La terrasse du phare', music: 'marins',
      floor: () => y,
      inside: (p) => {
        const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1;
        const k = THREE.MathUtils.clamp(d, 5.6, 8.4) / d;
        p.x = x + dx * k;
        p.z = z + dz * k;
      },
      spawn: { x: x - 6.8, z, facing: -Math.PI / 2 },
      story: 'Le phare de la Pointe : on dit que son gardien allume la lampe quand le dernier visiteur est rentré.',
    });
    for (let i = 0; i < 30; i++) {
      const an = (i / 30) * Math.PI * 2, px = x + Math.cos(an) * 8.8, pz = z + Math.sin(an) * 8.8;
      put(still, cyl(0.07, 0.07, 1.05, 6), white(), [px, y + 0.52, pz]);
      const nx = x + Math.cos(an + 0.21) * 8.8, nz = z + Math.sin(an + 0.21) * 8.8;
      beam(still, [px, y + 1.05, pz], [nx, y + 1.05, nz], 0.055, paint('#e2475f'), 5);
    }
    for (const an of [0.9, 2.6, 4.4]) {
      const px = x + Math.cos(an) * 8, pz = z + Math.sin(an) * 8;
      put(still, cyl(0.16, 0.2, 1.1, 8), dark(), [px, y + 0.55, pz]);
      put(still, cyl(0.14, 0.14, 0.8, 10), gold(), [px, y + 1.25, pz], [0, -an, Math.PI / 2]);
      a.solids.push({ x: px, z: pz, r: 0.3 });
    }
    a.solids.push({ x, z, r: 4.8, tall: y + 40 }); // la tour, au centre de la terrasse
    Object.assign(spot(ctx, x + 6.8, z, 'Regarder à la longue-vue', 'Observer', (guest) => ctx.open('telescope', guest), 1.2), { area: a.id, y: y + 0.1 });
    person(x + Math.cos(1.9) * 7.4, y, z + Math.sin(1.9) * 7.4, -0.4);
    back(a, x, z - 7.4, y);
    areas.phare = a;
  }

  // ---------- Le village ----------
  {
    const v = FAR.village, { x, z } = v;
    const ground = (px, pz) => hill(px, pz);
    const a = area(ctx, {
      id: 'village', name: 'Le village des Girouettes', music: 'musette',
      floor: ground,
      inside: inRect(x - 36, z - 28, x + 36, z + 28),
      spawn: { x: x - 14, z: z + 2, facing: Math.PI / 2 },
      story: 'Le village des Girouettes fournit le parc en farine, en lampions et en bonnes histoires.',
    });
    a.solids.push({ x, z, hw: 3.4, hd: 3.4, tall: ground(x, z) + 18 });
    for (const h of v.houses) a.solids.push({ x: h.x, z: h.z, r: h.r, tall: ground(h.x, h.z) + 10 });
    const free = (px, pz, r) => !a.solids.some((s) => (s.hw ? Math.abs(px - s.x) < s.hw + r && Math.abs(pz - s.z) < s.hd + r : Math.hypot(px - s.x, pz - s.z) < s.r + r));
    const at = (dx, dz) => ({ x: x + dx, z: z + dz, y: ground(x + dx, z + dz) });
    // La place : des pavés, des étals et un puits, là où il reste de la place.
    for (let i = -18; i <= 18; i += 2.2) {
      for (let j = -6; j <= 6; j += 2.2) {
        const p = at(i, j);
        if (free(p.x, p.z, 0.6)) put(still, cyl(1.05, 1.05, 0.08, 10), paint((Math.round(i + j) & 1) ? '#b9aa92' : '#a89a86', { rough: 1 }), [p.x, p.y + 0.03, p.z]);
      }
    }
    const r = rng(404);
    let placed = 0;
    for (let k = 0; k < 200 && placed < 6; k++) {
      const p = at(-26 + r() * 52, -18 + r() * 36);
      if (!free(p.x, p.z, 2.4) || Math.hypot(p.x - a.spawn.x, p.z - a.spawn.z) < 4) continue;
      const color = COLORS[placed % 6];
      put(still, box(2.4, 1, 1.2), wood(), [p.x, p.y + 0.5, p.z]);
      put(still, cone(1.9, 0.8, 4), paint(color), [p.x, p.y + 2.5, p.z], [0, Math.PI / 4, 0]);
      for (const sx of [-1.1, 1.1]) put(still, cyl(0.06, 0.06, 2.2, 6), white(), [p.x + sx, p.y + 1.1, p.z]);
      for (let n = 0; n < 5; n++) put(still, ball(0.17), paint(COLORS[(placed + n) % 6]), [p.x - 0.8 + n * 0.4, p.y + 1.15, p.z]);
      a.solids.push({ x: p.x, z: p.z, r: 1.4 });
      person(p.x, ground(p.x, p.z + 1.6), p.z - 1.3, 0);
      placed++;
    }
    for (let k = 0, n = 0; k < 300 && n < 14; k++) {
      const p = at(-32 + r() * 64, -24 + r() * 48);
      if (!free(p.x, p.z, 1.2)) continue;
      put(still, cyl(0.2, 0.3, 2, 8), wood(), [p.x, p.y + 1, p.z]);
      put(still, ball(1.3, 10, 8), leaf(), [p.x, p.y + 2.8, p.z]);
      a.solids.push({ x: p.x, z: p.z, r: 0.45 });
      n++;
    }
    Object.assign(spot(ctx, x - 5.6, z, 'Sonner la cloche de l’église', 'Sonner', (guest) => ctx.open('bell', guest), 1.3), { area: a.id, y: ground(x - 5.6, z) + 0.12 });
    back(a, x - 18, z, ground(x - 18, z));
    areas.village = a;
  }

  bakeByArea(still);
  applyStyle(root);
  root.visible = false;
  return {
    areas,
    root,
    update(dt, time, here) {
      root.visible = here;
      if (here) villagers.forEach(({ v, y }, i) => { poses.wave(v, i % 2 ? time : 0); v.group.position.y = y; });
    },
  };
}
