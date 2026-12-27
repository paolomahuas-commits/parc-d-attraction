// Les deux aventures en hauteur : l'accrobranche (trois difficultés, choisies à l'entrée) et le mur
// d'escalade (trois voies, de vraies prises, des rochers à esquiver).
import { THREE, applyStyle, rng, canvasTexture, mat } from '../core.js';
import { FETE } from '../layout.js';
import { bakeByArea } from '../park/kit.js';
import { paint, box, cyl, ball, cone, put, group, beam, glow, gold, white, dark, wood, board, banner, spot, patch } from './outils.js';
import { addSurface, removeSurface } from './sols.js';
import { swapSolids } from './dedales.js';
import { sound } from '../audio.js';

const tmp = new THREE.Vector3();
const HALF = 1.3; // demi-côté d'une plateforme

export const COURSES = [
  {
    name: 'Facile', sub: 'À 2 mètres : des ponts larges et de petits sauts', h: 2, color: '#2fae5f', air: 3, prize: 15,
    spans: [['pont'], ['rondins', 0.7, 1.5], ['filet'], ['poutre', 1.2], ['pont'], ['rondins', 0.8, 1.5], ['filet']],
  },
  {
    name: 'Moyen', sub: 'À 3,5 mètres : des trous, des rondins, une plateforme qui bouge', h: 3.6, color: '#3f7fd8', air: 3.4, prize: 25,
    spans: [['trous', 1.2], ['rondins', 1.2, 1.4], ['poutre', 0.85], ['filet'], ['mobile', 0.9, 0.5], ['rondins', 1.3, 1.4], ['poutre', 0.8]],
  },
  {
    name: 'Difficile', sub: 'À 5,5 mètres : grands sauts, poutres étroites, plateformes mobiles', h: 5.4, color: '#e2475f', air: 4, prize: 40,
    spans: [['rondins', 1.7, 1.35], ['trous', 1.9], ['poutre', 0.6], ['mobile', 1.2, 0.8], ['mobile', 1.3, 0.9], ['rondins', 1.8, 1.35], ['poutre', 0.55]],
  },
];

export function ropeCourse(ctx) {
  const c = FETE.branches;
  const P = [[-12, -4], [-4, -4], [4, -4], [12.5, -4], [12.5, 4.5], [4, 4.5], [-4, 4.5], [-12, 4.5]].map(([x, z]) => [c.x + x, c.z + z]);
  const FOOT = c.x - 19.5; // le pied de l'escalier et l'arrivée de la tyrolienne
  patch(ctx, c.x - 1, c.z, 37, 18, paint('#9a7148', { rough: 1 }), 0.02);
  const all = group(ctx.root);
  let now = null, solids = [], floors = [], level = 1;
  const bark = () => paint('#6e4a2c', { rough: 1 }), rope = () => paint('#d2ad66', { rough: 1 }), plank = (i) => paint(['#b07a45', '#a06c3a', '#bd8a55'][i % 3], { rough: 0.9 });

  const build = (walk) => {
    const L = COURSES[level], H = L.h;
    floors.forEach(removeSurface);
    floors = [];
    all.clear();
    const still = group(all), movers = [], next = [];
    const flag = () => paint(L.color, { rough: 0.7 });
    const floor = (x0, z0, x1, z1) => {
      const s = addSurface(x0, z0, x1, z1, H);
      floors.push(s);
      return s;
    };
    // Un garde-fou que rien ne traverse : un bloc plein, une rangée de poteaux et deux cordes tendues.
    const rail = (ax, az, bx, bz, y0 = H, y1 = H) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 1.3));
      const along = Math.abs(bx - ax) >= Math.abs(bz - az);
      next.push({ x: (ax + bx) / 2, z: (az + bz) / 2, hw: along ? len / 2 : 0.07, hd: along ? 0.07 : len / 2, from: Math.min(y0, y1) - 0.5, h: Math.max(y0, y1) + 2.4 });
      for (let i = 0; i <= n; i++) {
        const k = i / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, y = y0 + (y1 - y0) * k;
        put(still, cyl(0.06, 0.07, 1.15, 8), bark(), [x, y + 0.55, z]);
        put(still, ball(0.09, 8, 6), flag(), [x, y + 1.17, z]);
      }
      for (const up of [1.02, 0.52]) {
        const points = [new THREE.Vector3(ax, y0 + up, az), new THREE.Vector3((ax + bx) / 2, (y0 + y1) / 2 + up - 0.1, (az + bz) / 2), new THREE.Vector3(bx, y1 + up, bz)];
        put(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 12, 0.035, 5), rope(), [0, 0, 0]);
      }
    };

    // Les arbres : un tronc à côté de chaque plateforme, des branches et une couronne bien au-dessus.
    const r = rng(77);
    P.forEach(([x, z], i) => {
      const out = z < c.z ? -1 : 1, tz = z + out * 2, top = H + 6.2;
      put(still, cyl(0.28, 0.55, top, 10), bark(), [x, top / 2, tz]);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + i;
        put(still, cyl(0.06, 0.2, 1.2, 6), bark(), [x + Math.cos(a) * 0.55, 0.15, tz + Math.sin(a) * 0.55], [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25]);
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + i * 0.7, d = k ? 1.3 : 0;
        put(still, ball(1.15 + r() * 0.55, 12, 10), paint(['#2f7a3c', '#3f9447', '#54a04e', '#6db35a'][Math.floor(r() * 4)], { rough: 1 }), [x + Math.cos(a) * d, top + r() * 1.1 - 0.2, tz + Math.sin(a) * d]);
      }
      next.push({ x, z: tz, r: 0.5 });
      // La plateforme : des planches, une ceinture et deux jambes de force contre le tronc.
      for (let k = 0; k < 6; k++) put(still, box(HALF * 2, 0.14, 0.4, 0.02), plank(k + i), [x, H - 0.07, z - HALF + 0.22 + k * 0.432]);
      for (const s of [-HALF, HALF]) {
        put(still, box(HALF * 2 + 0.16, 0.2, 0.16), bark(), [x, H - 0.2, z + s]);
        put(still, box(0.16, 0.2, HALF * 2), bark(), [x + s, H - 0.2, z]);
        beam(still, [x + s * 0.85, H - 0.25, z + out * 1], [x, Math.max(0.4, H - 1.7), tz], 0.08, bark(), 7);
      }
      floor(x - HALF, z - HALF, x + HALF, z + HALF);
      // Des garde-fous du côté du vide, là où ne part aucun passage.
      rail(x - HALF, z + out * HALF, x + HALF, z + out * HALF);
      if (i === 3) rail(x + HALF, z - HALF, x + HALF, z + HALF);
      if (i === 4) rail(x + HALF, z - HALF, x + HALF, z + HALF);
      // Un fanion par plateforme, numéroté par sa couleur de difficulté.
      put(still, cyl(0.03, 0.03, 1.3, 6), gold(), [x + HALF - 0.15, H + 1.8, z + out * (HALF - 0.15)]);
      put(still, box(0.62, 0.36, 0.04, 0.01), flag(), [x + HALF - 0.47, H + 2.25, z + out * (HALF - 0.15)]);
    });

    // Les passages, d'une plateforme à la suivante.
    L.spans.forEach(([kind, a, b], i) => {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      const along = Math.abs(bx - ax) > Math.abs(bz - az);
      const dir = Math.sign(along ? bx - ax : bz - az);
      const len = Math.abs(along ? bx - ax : bz - az) - HALF * 2;
      const at = (d, off = 0) => (along ? [ax + dir * (HALF + d), az + off] : [ax + off, az + dir * (HALF + d)]);
      const piece = (d0, d1, width, off = 0) => {
        const [x0, z0] = at(d0, off - width / 2), [x1, z1] = at(d1, off + width / 2);
        return floor(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1));
      };
      const slab = (parent, d, y, along0, across, height, material, off = 0) => {
        const [x, z] = at(d, off);
        return put(parent, box(along ? along0 : across, height, along ? across : along0, 0.02), material, [x, y, z]);
      };
      const guard = (width) => {
        for (const s of [-1, 1]) {
          const [x0, z0] = at(0, s * (width / 2 + 0.08)), [x1, z1] = at(len, s * (width / 2 + 0.08));
          rail(x0, z0, x1, z1);
        }
      };
      const planks = (d0, d1, width) => {
        const n = Math.max(1, Math.round((d1 - d0) / 0.42));
        for (let k = 0; k < n; k++) slab(still, d0 + ((k + 0.5) * (d1 - d0)) / n, H - 0.07, (d1 - d0) / n - 0.06, width, 0.12, plank(k + i));
      };
      // Une corde haute au-dessus du passage, d'un arbre à l'autre : l'assurance des grimpeurs.
      const [s0x, s0z] = at(0), [s1x, s1z] = at(len);
      beam(still, [s0x, H + 2.9, s0z], [s1x, H + 2.9, s1z], 0.03, dark(), 5);

      if (kind === 'pont' || kind === 'filet') {
        const width = kind === 'pont' ? 1.4 : 1.8;
        piece(-0.05, len + 0.05, width);
        if (kind === 'pont') planks(0, len, width);
        else {
          for (let k = 0; k <= Math.round(len / 0.35); k++) slab(still, Math.min(len, k * 0.35), H - 0.05, 0.05, width, 0.05, rope());
          for (let k = -3; k <= 3; k++) slab(still, len / 2, H - 0.05, len, 0.05, 0.05, rope(), k * 0.29);
        }
        guard(width);
      } else if (kind === 'trous') {
        const n = Math.max(1, Math.floor((len - a) / (0.95 + a))), size = (len - (n + 1) * a) / n;
        for (let k = 0; k < n; k++) {
          const d0 = a + k * (size + a);
          piece(d0, d0 + size, 1.3);
          planks(d0, d0 + size, 1.3);
        }
        guard(1.3);
      } else if (kind === 'rondins') {
        const n = Math.max(1, Math.round((len - a) / (b + a))), size = b, gap = (len - n * size) / (n + 1);
        for (let k = 0; k < n; k++) {
          const d0 = gap + k * (size + gap), off = n > 1 ? (k % 2 ? 0.3 : -0.3) : 0;
          piece(d0, d0 + size, 1.2, off);
          // Deux rondins côte à côte, pendus à la corde d'assurance.
          for (const s of [-0.3, 0.3]) {
            const [x0, z0] = at(d0, off + s), [x1, z1] = at(d0 + size, off + s);
            beam(still, [x0, H - 0.24, z0], [x1, H - 0.24, z1], 0.26, bark(), 10);
          }
          for (const d of [d0 + 0.1, d0 + size - 0.1]) for (const s of [-0.55, 0.55]) {
            const [x0, z0] = at(d, off + s), [x1, z1] = at(d, 0);
            beam(still, [x0, H - 0.1, z0], [x1, H + 2.9, z1], 0.022, rope(), 5);
          }
        }
      } else if (kind === 'poutre') {
        piece(-0.05, len + 0.05, a);
        const [x0, z0] = at(0), [x1, z1] = at(len);
        beam(still, [x0, H - a / 2, z0], [x1, H - a / 2, z1], a / 2, bark(), 12);
        for (let k = 1; k < 6; k++) slab(still, (len * k) / 6, H - 0.01, 0.06, a * 0.7, 0.04, flag());
      } else if (kind === 'mobile') {
        // a : l'écart entre les plateformes ; b : l'ampleur du balancement.
        const size = 1.5, n = Math.max(1, Math.floor((len - a) / (size + a))), gap = (len - n * size) / (n + 1);
        for (let k = 0; k < n; k++) {
          const d0 = gap + k * (size + gap), surface = piece(d0, d0 + size, 1.4), holder = group(all);
          for (let p = 0; p < 4; p++) slab(holder, d0 + (p + 0.5) * (size / 4), H - 0.07, size / 4 - 0.04, 1.4, 0.12, plank(p + k));
          for (const d of [d0 + 0.08, d0 + size - 0.08]) for (const s of [-0.66, 0.66]) {
            const [x0, z0] = at(d, s), [x1, z1] = at(d, 0);
            beam(holder, [x0, H - 0.05, z0], [x1, H + 2.9, z1], 0.025, rope(), 5);
          }
          slab(holder, d0 + size / 2, H - 0.16, size, 0.1, 0.08, flag());
          movers.push({ surface, holder, along, amp: b, phase: i * 1.7 + k * 2.1, x0: surface.x0, x1: surface.x1, z0: surface.z0, z1: surface.z1, off: 0 });
        }
      }
    });

    // L'escalier d'accès, ses marches et ses deux rampes.
    const [px, pz] = P[0], head = px - HALF, run = head - FOOT;
    floors.push(addSurface(FOOT, pz - 0.75, head, pz + 0.75, (x) => ((x - FOOT) / run) * H));
    const steps = Math.ceil(H / 0.24);
    for (let k = 0; k < steps; k++) {
      const u = (k + 0.5) / steps;
      put(still, box(run / steps + 0.08, 0.12, 1.5, 0.02), plank(k), [FOOT + run * u, H * u - 0.04, pz]);
    }
    for (const s of [-0.75, 0.75]) {
      beam(still, [FOOT, 0, pz + s], [head, H - 0.15, pz + s], 0.1, bark(), 8);
      for (let u = 0.34; u < 1; u += 0.33) beam(still, [FOOT + run * u, 0, pz + s], [FOOT + run * u, H * u - 0.1, pz + s], 0.09, bark(), 8);
      // Les garde-fous suivent la pente, par tronçons.
      for (let k = 0; k < 6; k++) rail(FOOT + (run * k) / 6, pz + s * 1.13, FOOT + (run * (k + 1)) / 6, pz + s * 1.13, (H * k) / 6, (H * (k + 1)) / 6);
    }
    // La cloche du dernier arbre, puis la tyrolienne du retour.
    const [lx, lz] = P[7];
    put(still, cyl(0.05, 0.05, 1.4, 6), gold(), [lx + 0.9, H + 1.6, lz + HALF - 0.2]);
    put(still, cone(0.3, 0.45, 14), gold(), [lx + 0.9, H + 2.5, lz + HALF - 0.2]);
    const start = new THREE.Vector3(lx - HALF + 0.3, H, lz), end = new THREE.Vector3(FOOT, 0, lz);
    beam(still, [lx - 0.2, H + 2.35, lz], [FOOT - 0.5, 2.3, lz], 0.035, dark(), 6);
    for (const s of [-0.8, 0.8]) beam(still, [FOOT - 0.5, 0, lz + s], [FOOT - 0.5, 2.3, lz], 0.11, bark(), 8);
    put(still, box(1.6, 0.16, 2, 0.04), paint('#3f7fd8', { rough: 0.9 }), [FOOT, 0.08, lz]);
    put(still, box(0.1, 0.5, 0.9), glow(L.color, 0.8, 2.2), [lx - HALF + 0.05, H + 2.3, lz]);

    bakeByArea(still, 60);
    applyStyle(all);
    now = { H, L, movers, start, end };
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
  };
  build(null);

  banner(ctx, FOOT - 0.5, c.z + 0.4, 'L’Accrobranche', '#2fae5f', -Math.PI / 2, 4.6);
  const desk = { x: FOOT - 0.6, z: c.z - 1.7 };
  put(ctx.still, cyl(0.42, 0.52, 1.1, 12), wood(), [desk.x, 0.55, desk.z]);
  put(ctx.still, box(0.8, 0.08, 1), paint('#fff0d8'), [desk.x, 1.16, desk.z], [0, 0, 0.25]);
  ctx.solids.push({ x: desk.x, z: desk.z, r: 0.55 });
  const runs = new Map();
  ctx.spots.push({
    kind: 'use', x: desk.x - 1.1, z: desk.z, r: 1.4, label: 'Choisir le parcours', verb: 'Choisir', fete: true,
    use: (guest) => ctx.open('menu', guest, {
      title: 'L’Accrobranche', text: 'Montez par l’escalier, suivez les plateformes et sonnez la cloche. A : sauter.',
      items: COURSES.map((course, i) => ({ label: course.name, sub: course.sub, run: () => { level = i; runs.clear(); build(guest.walk); ctx.open('toast', guest, 'Le parcours est prêt. Montez par l’escalier.'); } })),
    }),
  });
  ctx.points.branches = { x: FOOT - 1.5, z: P[0][1] };

  ctx.updaters.push((dt, time) => {
    const { H, L, movers, start, end } = now;
    const walkers = ctx.walkers();
    // Les plateformes qui se balancent, avec ceux qui sont dessus.
    for (const m of movers) {
      const off = Math.sin(time * 1.5 + m.phase) * m.amp, delta = off - m.off;
      const riders = walkers.filter(({ walk }) => Math.abs(walk.pos.y - H) < 0.12 && walk.pos.x >= m.surface.x0 && walk.pos.x <= m.surface.x1 && walk.pos.z >= m.surface.z0 && walk.pos.z <= m.surface.z1);
      m.off = off;
      if (m.along) {
        m.surface.z0 = m.z0 + off;
        m.surface.z1 = m.z1 + off;
        m.holder.position.z = off;
        for (const { walk } of riders) walk.pos.z += delta;
      } else {
        m.surface.x0 = m.x0 + off;
        m.surface.x1 = m.x1 + off;
        m.holder.position.x = off;
        for (const { walk } of riders) walk.pos.x += delta;
      }
    }
    for (const { walk, guest } of walkers) {
      const p = walk.pos;
      // En tyrolienne, le parcours est fini.
      if (walk.stance || p.x < FOOT - 4 || p.x > c.x + 18 || Math.abs(p.z - c.z) > 11) { runs.delete(walk); continue; }
      const deck = Math.abs(p.y - H) < 0.2 ? P.findIndex(([x, z]) => Math.abs(p.x - x) < HALF && Math.abs(p.z - z) < HALF) : -1;
      let run = runs.get(walk);
      if (!run && deck >= 0) runs.set(walk, (run = { last: deck, from: deck, time: 0, fallen: 0, rung: false }));
      if (!run) continue;
      run.time += dt;
      if (deck >= 0 && deck !== run.last) {
        run.last = deck;
        if (deck > 0 && deck < 7) sound.note(deck * 2, 0.16);
      }
      // En l'air, on saute à la bonne portée : ni trop court, ni trop loin.
      if (!walk.onGround && p.y > H - 0.4) {
        const speed = Math.hypot(walk.vel.x, walk.vel.z);
        if (speed > L.air) walk.vel.multiplyScalar(L.air / speed);
      }
      const stairs = p.x < P[0][0] - HALF + 0.05 && Math.abs(p.z - P[0][1]) < 0.9;
      if (stairs && p.y < 0.4) { runs.delete(walk); continue; }
      // Une chute : on reprend à la dernière plateforme atteinte.
      if (walk.onGround && !stairs && p.y < H - 1.2) {
        run.fallen += dt;
        if (run.fallen > 0.7) {
          const [x, z] = P[run.last];
          p.set(x, H, z);
          walk.vel.set(0, 0, 0);
          walk.speed = walk.vy = 0;
          run.fallen = 0;
          sound.note(1, 0.3);
          ctx.open('toast', guest, 'Raté ! On reprend à la dernière plateforme.');
        }
      } else run.fallen = 0;
      if (deck === 7 && !run.rung && run.from === 0) {
        run.rung = true;
        sound.ding?.();
        ctx.open('climbed', guest, { n: L.prize, name: L.name, time: Math.round(run.time * 10) / 10 });
        ctx.effects.confetti.burst(tmp.set(p.x, H + 2.4, p.z), 120, 5, 0.6);
      }
      // Au bout de la dernière plateforme, on attrape la tyrolienne.
      if (deck === 7 && p.x < P[7][0] - 0.75) {
        const from = start.clone(), to = end.clone();
        let t = 0;
        walk.stance = {
          kind: 'zip',
          drive(step, input, w) {
            t = Math.min(1, t + step / 2.4);
            const k = t * t * (3 - 2 * t);
            w.pos.lerpVectors(from, to, k);
            w.pos.y = Math.max(0, w.pos.y - Math.sin(Math.PI * k) * 0.3);
            w.facing = -Math.PI / 2;
            if (t >= 1) { w.stance = null; w.pos.y = 0; }
          },
        };
        sound.hiss(2.2, { freq: 1400, q: 0.8, gain: 0.16, to: 500 });
        sound.voice('youhou');
        runs.delete(walk);
      }
    }
  });
}

// ---------- 140. Le mur d'escalade ----------
export const ROUTES = [
  { name: 'Facile', h: 9, color: '#2fae5f', rock: '#b9a98a', every: 2.4, fall: 4.5, prize: 10 },
  { name: 'Moyen', h: 14, color: '#3f7fd8', rock: '#9a9db0', every: 1.6, fall: 6, prize: 20 },
  { name: 'Difficile', h: 20, color: '#e2475f', rock: '#a57a6a', every: 1.1, fall: 7.5, prize: 35 },
];
const rockFace = (base) => mat('#ffffff', {
  rough: 1,
  map: canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const r = rng(908);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.11)' : 'rgba(255,255,255,0.11)';
      g.beginPath();
      const x = r() * w, y = r() * h, s = 6 + r() * 26;
      g.moveTo(x, y);
      for (let k = 1; k < 5; k++) g.lineTo(x + Math.cos(k * 1.4) * s * (0.5 + r()), y + Math.sin(k * 1.4) * s * (0.5 + r()));
      g.fill();
    }
  }),
});

export function climbingWalls(ctx) {
  const c = FETE.escalade, front = c.z + 0.9;
  const still = group(ctx.still);
  const star = new THREE.OctahedronGeometry(0.24);
  const towers = ROUTES.map((route, i) => {
    // Vus de face, de gauche à droite : facile, moyen, difficile.
    const x = c.x + (1 - i) * 3.5, H = route.h, r = rng(4040 + i);
    put(still, box(3.3, H, 0.8, 0.12), paint('#6d6470', { rough: 1 }), [x, H / 2, front + 0.4]);
    put(still, box(3.1, H - 0.2, 0.1, 0.02), rockFace(route.rock), [x, H / 2, front - 0.02]);
    for (let k = 0; k < H * 2; k++) put(still, new THREE.DodecahedronGeometry(0.24 + r() * 0.26, 0), paint(route.rock, { rough: 1, flat: true }), [x - 1.4 + r() * 2.8, 0.5 + r() * (H - 1.2), front], [r() * 3, r() * 3, r() * 3], [1, 0.7, 0.35]);
    for (let k = 0; k < H * 5; k++) {
      const mine = k % 3 !== 0;
      put(still, ball(0.09 + r() * 0.07, 8, 6), paint(mine ? route.color : '#ffd23a', { rough: 0.5 }), [x - 1.3 + r() * 2.6, 0.4 + (k / (H * 5)) * (H - 0.8), front - 0.12], null, [1.4, 0.8, 0.9]);
    }
    for (const s of [-1.66, 1.66]) put(still, box(0.16, H + 0.4, 0.95), paint(route.color), [x + s, (H + 0.4) / 2, front + 0.4]);
    put(still, box(3.6, 0.3, 1.5, 0.04), wood(), [x, H + 0.15, front + 0.2]);
    put(still, cyl(0.05, 0.05, 1.8, 6), gold(), [x + 1.2, H + 1.2, front + 0.3]);
    put(still, box(1, 0.6, 0.05, 0.01), paint(route.color), [x + 0.68, H + 1.8, front + 0.3]);
    put(still, cone(0.28, 0.4, 14), gold(), [x - 0.7, H + 0.75, front]);
    // La corde d'assurance et le tapis de réception.
    beam(still, [x - 0.7, H, front - 0.3], [x - 0.9, 0.3, front - 1], 0.025, paint('#f4e3b0'), 5);
    put(still, box(3.3, 0.3, 2.4, 0.1), paint(route.color, { rough: 0.9 }), [x, 0.15, front - 1.2]);
    addSurface(x - 1.65, front - 2.4, x + 1.65, front, 0.3);
    const plate = board(`${route.name} · ${H} m`, route.color, 2.6, 0.66);
    plate.position.set(x, 2.5, front - 2.9);
    plate.rotation.y = Math.PI;
    for (const s of [-1.35, 1.35]) put(still, cyl(0.06, 0.07, 2.9, 8), dark(), [x + s, 1.45, front - 2.88]);
    ctx.root.add(plate);
    // Les rochers qui tombent, leur signal d'alarme et les étoiles à cueillir.
    const moving = group(ctx.moving);
    const rocks = Array.from({ length: 7 }, () => {
      const m = put(moving, new THREE.DodecahedronGeometry(0.36, 0), paint('#5a5058', { rough: 1, flat: true }), [0, 0, 0]);
      m.visible = false;
      const warn = put(moving, cone(0.3, 0.6, 3), glow('#ff3a2a', 1.3, 3), [0, H + 0.9, front - 0.3], [Math.PI, 0, 0]);
      warn.visible = false;
      return { m, warn, t: -1, x: 0, y: 0 };
    });
    const stars = Array.from({ length: 4 }, (_, k) => {
      const m = put(moving, star, glow('#ffd23a', 1.2, 2.8), [x - 1.1 + r() * 2.2, ((k + 1) / 5) * (H - 1) + 1.2, front - 0.35]);
      return m;
    });
    return { route, x, H, rocks, stars, wait: 1, who: null };
  });
  ctx.solids.push({ x: c.x, z: front + 0.45, hw: 5.2, hd: 0.45, tall: 20 });
  banner(ctx, c.x + 7.2, c.z - 0.6, 'Escalade', '#ff7a45', -Math.PI / 2, 3.6);
  ctx.points.escalade = { x: c.x, z: front - 4.2 };

  const leave = (walk) => {
    walk.stance = null;
    walk.camDist = 9.5;
  };
  for (const tower of towers) {
    const { route, x, H } = tower;
    spot(ctx, x, front - 2, `Grimper : ${route.name.toLowerCase()} (${H} m)`, 'Grimper', (guest) => {
      const walk = guest.walk;
      if (walk.stance || tower.who) return;
      tower.stars.forEach((s) => (s.visible = true));
      tower.wait = 1.4;
      walk.wear?.('walk');
      const climb = {
        kind: 'climb', y: 0, x, time: 0, down: 0, got: 0, shake: 0,
        drive(dt, input, w) {
          this.time += dt;
          this.shake = Math.max(0, this.shake - dt * 3);
          if (input.jump && !this.down) this.down = 0.01;
          if (this.down) {
            this.down += dt;
            // En haut, on savoure un instant avant de redescendre en rappel.
            if (this.down > (this.top ? 1.6 : 0)) this.y = Math.max(0, this.y - 8 * dt);
          } else {
            const up = Math.max(-1, Math.min(1, input.my)), side = Math.max(-1, Math.min(1, input.mx));
            const before = this.y;
            this.y = Math.max(0, this.y + up * (up > 0 ? 2.4 : 3) * dt);
            this.x = Math.max(x - 1.2, Math.min(x + 1.2, this.x - side * 2.6 * dt));
            if (Math.floor(before * 2) !== Math.floor(this.y * 2)) sound.click(0.45);
            if (this.y >= H - 1.7) {
              this.y = H - 1.7;
              this.down = 0.01;
              this.top = true;
              sound.voice('youpi');
              ctx.effects.confetti.burst(tmp.set(this.x, H + 0.8, front - 0.6), 130, 5, 0.6);
              ctx.open('wall', guest, { time: Math.round(this.time * 10) / 10, route: route.name, n: route.prize + this.got * 3, stars: this.got, hard: route === ROUTES[2] });
            }
          }
          w.pos.set(this.x + Math.sin(this.shake * 30) * 0.08 * this.shake, this.y, front - 0.45);
          w.facing = 0;
          // La vue reste face au mur, un peu en retrait, pour voir venir les rochers.
          if (w.dragged <= 0) {
            w.camYaw += Math.atan2(Math.sin(Math.PI - w.camYaw), Math.cos(Math.PI - w.camYaw)) * Math.min(1, dt * 4);
            w.camPitch += (0.04 - w.camPitch) * Math.min(1, dt * 2);
          }
          w.camDist = 9;
          if (this.down && this.y <= 0) leave(w);
        },
      };
      walk.stance = climb;
      tower.who = walk;
      sound.click(1);
      ctx.open('toast', guest, 'Haut : grimper. Gauche et droite : éviter les rochers. A : redescendre.');
    }, 1.2);
  }

  ctx.updaters.push((dt, time) => {
    for (const tower of towers) {
      const climb = tower.who?.stance?.kind === 'climb' ? tower.who.stance : null;
      if (!climb) tower.who = null;
      const { route, x, H, rocks, stars } = tower;
      for (const s of stars) {
        s.rotation.y = time * 2;
        if (climb && s.visible && Math.abs(s.position.x - climb.x) < 0.7 && Math.abs(s.position.y - (climb.y + 1.2)) < 0.8) {
          s.visible = false;
          climb.got++;
          sound.star();
        }
      }
      if (climb && !climb.down) {
        tower.wait -= dt;
        const free = tower.wait <= 0 && rocks.find((k) => k.t < 0);
        if (free) {
          tower.wait = route.every * (0.75 + Math.random() * 0.5);
          free.t = 0;
          // Le plus souvent, le rocher vise le grimpeur : il faut bouger.
          free.x = Math.random() < 0.65 ? climb.x + (Math.random() - 0.5) * 0.4 : x - 1.2 + Math.random() * 2.4;
          free.y = H + 0.3;
          sound.note(2, 0.14);
        }
      }
      for (const k of rocks) {
        if (k.t < 0) continue;
        k.t += dt;
        const falling = k.t > 0.8;
        k.warn.visible = !falling && Math.floor(k.t * 8) % 2 === 0;
        k.warn.position.x = k.x;
        k.m.visible = falling;
        if (!falling) continue;
        k.y -= route.fall * dt;
        k.m.position.set(k.x, k.y, front - 0.45);
        k.m.rotation.set(k.t * 5, k.t * 3, 0);
        if (climb && !climb.down && Math.abs(k.x - climb.x) < 0.55 && Math.abs(k.y - (climb.y + 1.3)) < 0.6) {
          climb.y = Math.max(0, climb.y - 2.2);
          climb.shake = 1;
          sound.voice('aie');
          k.t = -1;
          k.m.visible = false;
        } else if (k.y < 0.3) {
          k.t = -1;
          k.m.visible = false;
        }
      }
    }
  });
}
