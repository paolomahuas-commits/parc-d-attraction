// La plage habitée : des baigneurs, des joueurs, des bâtisseurs et des vacanciers ; des transats et
// des serviettes où s'allonger, et les objets de plage que l'on pose soi-même.
import { THREE, applyStyle, mat } from '../core.js';
import { MER } from '../layout.js';
import { everyone } from '../park/crowd.js';
import { actor, poses, spot, paint, box, cyl, ball, cone, ring, put, group, white, wood, dark, COLORS } from './outils.js';
import { sound } from '../audio.js';

// ---------- Les objets de plage ----------
export const OBJETS = ['un château de sable', 'un parasol', 'un transat', 'une serviette', 'un paravent', 'une glacière', 'une planche de surf', 'une bouée géante', 'un fanion'];
export const TEINTES = [['corail', '#e2475f'], ['océan', '#2b7fd6'], ['soleil', '#ffb52e'], ['menthe', '#2fbf8a'], ['violet', '#8b4fc4'], ['rose', '#ff6fae']];
export const MOTIFS = ['rayé', 'uni', 'à pois', 'deux tons', 'arc-en-ciel'];
const RAINBOW = ['#e2475f', '#ff8a3d', '#ffd23f', '#2fbf6a', '#3f7fd8', '#8b4fc4'];
const PARTNER = ['#ffb52e', '#12b5a5', '#e2475f', '#ffd23f', '#ff6fae', '#7c5cd6'];
const CREAM = '#fff7ef';

// La couleur de la « n »-ième bande d'une toile de « total » bandes.
const band = (motif, teinte, n, total) => [
  n % 2 ? CREAM : TEINTES[teinte][1],
  TEINTES[teinte][1],
  TEINTES[teinte][1],
  n < total / 2 ? TEINTES[teinte][1] : PARTNER[teinte],
  RAINBOW[n % 6],
][motif];
// Une toile faite de bandes, avec ses pois quand on en veut.
function cloth(parent, width, length, motif, teinte, { pos = [0, 0, 0], rx = 0, parts = 8 } = {}) {
  const g = group(parent, ...pos);
  g.rotation.x = rx;
  for (let i = 0; i < parts; i++) put(g, box(width / parts, 0.035, length), paint(band(motif, teinte, i, parts)), [-width / 2 + (width / parts) * (i + 0.5), 0, 0]);
  if (motif === 2) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) put(g, cyl(0.045, 0.045, 0.006, 10), paint(CREAM), [-width / 2 + (width / 4) * (i + 0.5) + (j % 2 ? 0.08 : -0.04), 0.021, -length / 2 + (length / 7) * (j + 0.5)]);
  }
  return g;
}

function parasol(g, motif, teinte) {
  put(g, cyl(0.05, 0.05, 2.5, 8), white(), [0, 1.25, 0]);
  for (let i = 0; i < 12; i++) {
    put(g, new THREE.ConeGeometry(1.5, 0.66, 2, 1, true, (i / 12) * Math.PI * 2, Math.PI / 6), paint(band(motif, teinte, i, 12), { rough: 0.8 }), [0, 2.55, 0]);
    if (motif === 2 && i % 2) {
      const a = ((i + 0.5) / 12) * Math.PI * 2;
      put(g, ball(0.09, 8, 6), paint(CREAM), [Math.sin(a) * 0.85, 2.6, Math.cos(a) * 0.85]);
    }
  }
  put(g, ball(0.09, 10, 8), paint('#ffd23f'), [0, 2.95, 0]);
}
// Le transat regarde vers « +z » : les pieds devant, le dossier relevé derrière.
function transat(g, motif, teinte) {
  cloth(g, 0.74, 1.05, motif, teinte, { pos: [0, 0.4, 0.42] });
  cloth(g, 0.74, 0.95, motif, teinte, { pos: [0, 0.73, -0.46], rx: 0.82 });
  for (const s of [-0.4, 0.4]) {
    put(g, box(0.06, 0.06, 1.95), wood(), [s, 0.37, 0.02]);
    for (const z of [-0.45, 0.85]) put(g, box(0.06, 0.38, 0.06), wood(), [s, 0.19, z]);
    put(g, box(0.06, 0.06, 1.02), wood(), [s, 0.72, -0.46], [0.82, 0, 0]);
  }
}
function serviette(g, motif, teinte) {
  cloth(g, 1.05, 2, motif, teinte, { pos: [0, 0.05, 0], parts: 7 });
  put(g, box(0.6, 0.12, 0.3, 0.06), white(), [0, 0.12, -0.78]);
}
function paravent(g, motif, teinte) {
  for (let i = 0; i <= 4; i++) put(g, cyl(0.035, 0.035, 1.35, 7), wood(), [-1.6 + i * 0.8, 0.67, Math.abs(i - 2) * 0.16]);
  for (let i = 0; i < 4; i++) {
    const x = -1.2 + i * 0.8, z = (Math.abs(i - 2) + Math.abs(i - 1)) * 0.08;
    put(g, box(0.82, 0.8, 0.03), paint(band(motif, teinte, i, 4)), [x, 0.72, z], [0, [0.2, 0.2, -0.2, -0.2][i], 0]);
    if (motif === 2) for (let k = 0; k < 3; k++) put(g, ball(0.06, 8, 6), paint(CREAM), [x - 0.2 + k * 0.2, 0.55 + (k % 2) * 0.3, z + 0.03], null, [1, 1, 0.3]);
  }
}
function glaciere(g, motif, teinte) {
  put(g, box(0.82, 0.48, 0.52, 0.08), paint(band(motif, teinte, 0, 2)), [0, 0.27, 0]);
  put(g, box(0.86, 0.12, 0.56, 0.05), white(), [0, 0.57, 0]);
  put(g, box(0.5, 0.05, 0.07, 0.02), dark(), [0, 0.68, 0]);
  if (motif !== 1) for (let i = 0; i < 3; i++) put(g, box(0.1, 0.44, 0.02), paint(band(motif, teinte, i + 1, 4)), [-0.22 + i * 0.22, 0.27, 0.27]);
  for (let i = 0; i < 2; i++) {
    put(g, cyl(0.06, 0.07, 0.3, 10), paint(['#ff8a3d', '#2fbf6a'][i]), [0.56 + i * 0.16, 0.18, 0.1]);
    put(g, cyl(0.025, 0.035, 0.1, 8), white(), [0.56 + i * 0.16, 0.37, 0.1]);
  }
}
function surf(g, motif, teinte) {
  const b = group(g, 0, 1.05, 0);
  b.rotation.set(-0.12, 0, 0.05);
  put(b, ball(1, 24, 18), paint(band(motif, teinte, 0, 2), { rough: 0.3 }), [0, 0, 0], null, [0.34, 1.2, 0.07]);
  const lines = motif === 1 ? [0] : motif === 4 ? [-0.55, -0.33, -0.11, 0.11, 0.33, 0.55] : [-0.35, 0, 0.35];
  lines.forEach((y, i) => put(b, box(0.5 * Math.sqrt(1 - (y / 1.2) ** 2), motif === 2 ? 0.14 : 0.09, 0.16, 0.03), paint(motif === 1 ? CREAM : band(motif, teinte, i + 1, lines.length + 1)), [0, y, 0]));
}
function bouee(g, motif, teinte) {
  for (let i = 0; i < 12; i++) put(g, new THREE.TorusGeometry(0.78, 0.27, 10, 6, Math.PI / 6 + 0.02).rotateX(Math.PI / 2).rotateY((i / 12) * Math.PI * 2), paint(band(motif, teinte, i, 12), { rough: 0.3 }), [0, 0.28, 0]);
  if (motif === 2) for (let i = 0; i < 8; i++) put(g, ball(0.08, 8, 6), paint(CREAM), [Math.sin(i * 0.785) * 0.78, 0.54, Math.cos(i * 0.785) * 0.78], null, [1, 0.3, 1]);
  put(g, cyl(0.11, 0.16, 0.8, 10), paint(TEINTES[teinte][1]), [0, 0.85, 0.72], [0.18, 0, 0]);
  put(g, ball(0.22, 14, 12), paint(TEINTES[teinte][1]), [0, 1.3, 0.82]);
  put(g, cone(0.09, 0.26, 10), paint('#ffd23f'), [0, 1.26, 1.1], [Math.PI / 2, 0, 0]);
  for (const s of [-0.09, 0.09]) put(g, ball(0.035, 8, 6), dark(), [s, 1.37, 1.01]);
}
function fanion(g, motif, teinte) {
  put(g, cyl(0.04, 0.05, 2.6, 8), white(), [0, 1.3, 0]);
  for (let i = 0; i < 5; i++) {
    const h = 0.6 * (1 - i / 5.6);
    put(g, box(0.19, h, 0.025), paint(band(motif, teinte, i, 5)), [0.13 + i * 0.19, 2.25, 0]);
    if (motif === 2 && i % 2 === 0) put(g, ball(0.05, 8, 6), paint(CREAM), [0.13 + i * 0.19, 2.25, 0.02], null, [1, 1, 0.3]);
  }
  put(g, ball(0.08, 10, 8), paint('#ffd23f'), [0, 2.65, 0]);
}

// Forme, encombrement et obstacles de chaque objet (dans son repère).
const GEAR = [
  null,
  { make: parasol, r: 0.7, solids: [[0, 0, 0.2]] },
  { make: transat, r: 1, solids: [[0, -0.4, 0.45], [0, 0.45, 0.45]], lie: 'transat' },
  { make: serviette, r: 1, solids: [], lie: 'serviette' },
  { make: paravent, r: 1.6, solids: [[-1.2, 0.2, 0.45], [0, 0, 0.45], [1.2, 0.2, 0.45]] },
  { make: glaciere, r: 0.6, solids: [[0, 0, 0.45]] },
  { make: surf, r: 0.5, solids: [[0, 0, 0.3]] },
  { make: bouee, r: 1.1, solids: [[0, 0, 0.9]] },
  { make: fanion, r: 0.4, solids: [[0, 0, 0.12]] },
];

// ---------- S'allonger ----------
function lie(walk, seat) {
  walk.wear?.('walk');
  walk.stance = {
    kind: 'transat', flat: seat.flat, seat: seat.flat ? 0.05 : 0.42,
    drive(dt, input, w) {
      this.t = (this.t ?? 0) + dt;
      // Allongé à plat, le corps part des pieds : on les pose vers le bas de la serviette.
      const down = seat.flat ? 0.85 : 0;
      w.pos.set(seat.x + Math.sin(seat.ry) * down, 0, seat.z + Math.cos(seat.ry) * down);
      w.facing = seat.ry;
      if (this.t > 0.5 && (input.jump || this.out || Math.hypot(input.mx, input.my) > 0.6)) {
        w.stance = null;
        w.pos.set(seat.x + Math.cos(seat.ry) * 1.05, 0, seat.z - Math.sin(seat.ry) * 1.05);
      }
    },
  };
}
function seatSpot(seat) {
  return {
    kind: 'use', x: seat.x, z: seat.z, r: 1.5, fete: true,
    label: seat.flat ? 'S’allonger sur la serviette' : 'S’allonger sur le transat', verb: 'S’allonger',
    use: (guest) => {
      const walk = guest.walk;
      if (walk.stance?.kind === 'transat') return void (walk.stance.out = true);
      lie(walk, seat);
      sound.click(1);
    },
  };
}

// La place qu'il faut à chaque objet.
export const reach = (what) => GEAR[what].r;

// Pose un objet (« what » : son rang dans OBJETS) dans la scène ; renvoie de quoi le retirer.
export function gear(ctx, root, what, x, z, ry, teinte, motif, { live = false } = {}) {
  const def = GEAR[what];
  const g = group(root, x, 0.03, z, ry);
  def.make(g, motif, teinte);
  applyStyle(g);
  const cos = Math.cos(ry), sin = Math.sin(ry);
  const at = (u, v) => [x + u * cos + v * sin, z - u * sin + v * cos];
  const solids = def.solids.map(([u, v, r]) => {
    const [sx, sz] = at(u, v);
    return { x: sx, z: sz, r, h: 0.8 };
  });
  let s = null;
  if (def.lie) {
    const seat = { x, z, ry, flat: def.lie === 'serviette' };
    s = seatSpot(seat);
    if (live) {
      // Le parc est déjà bâti : on ajoute nous-mêmes le cercle doré au sol.
      ctx.park.spots.push(s);
      s.mark = put(ctx.park.group, ring(s.r * 0.78, 0.07, 40), mat('#ffc531', { glow: [0.9, 2] }), [s.x, 0.1, s.z]);
    } else ctx.spots.push(s);
  }
  return { g, r: def.r, solids, spot: s };
}

// ---------- Les vacanciers ----------
const quiet = (v) => {
  const i = everyone.indexOf(v);
  if (i >= 0) everyone.splice(i, 1);
  return v;
};

// Penche le buste sans le décrocher des hanches.
const bend = (v, a) => {
  v.body.rotation.x = a;
  v.body.position.set(0, 0.81 * (1 - Math.cos(a)), -0.81 * Math.sin(a));
};

export function beachLife(ctx, c) {
  const root = group(ctx.moving);
  const people = []; // { v, run(dt, t), far }
  const add = (x, z, ry, run, { scale = null, still = true } = {}) => {
    const v = actor(root, x, z, ry, scale ?? 0.95 + Math.random() * 0.2);
    if (still) quiet(v);
    people.push({ v, run });
    return v;
  };
  const sea = MER.x0;
  const balls = (color) => {
    const b = group(root);
    for (let k = 0; k < 6; k++) put(b, new THREE.SphereGeometry(0.24, 5, 8, (k / 6) * Math.PI * 2, Math.PI / 3), paint(k % 2 ? color : CREAM), [0, 0, 0]);
    return b;
  };

  // --- Dans l'eau ---
  // Au bord : de l'eau à la taille, on s'éclabousse.
  [[1.4, -24], [2.6, -22.6], [1.8, -8], [3.6, 9], [2.4, 10.4], [1.6, 24], [3, -38], [2, 46], [3.4, 62], [1.6, 83], [2.8, 91], [2.2, 101]].forEach(([dx, dz], i) => {
    const s = i % 3 === 1 ? 0.8 : 1.05, x = sea + dx, z = c.z + dz;
    ctx.solids.push({ x, z, r: 0.3 });
    add(x, z, -Math.PI / 2 + (i % 2 ? 1.4 : -1.2), (v, t) => {
      v.group.position.y = -0.82 * s + Math.sin(t * 2.4 + i) * 0.04;
      const splash = Math.sin(t * 0.6 + i * 2) > 0.3;
      v.arms.forEach((arm, k) => arm.rotation.set(splash ? -1 + Math.sin(t * 9 + k * 2 + i) * 0.7 : -0.25, 0, (k ? 1 : -1) * (splash ? 0.4 : 0.7)));
    }, { scale: s });
  });
  // Une ronde qui se renvoie un ballon.
  for (const [cx, cz, color] of [[sea + 6, c.z - 17, '#e2475f'], [sea + 9.5, c.z + 1, '#2b7fd6']]) {
    const spots = [0, 1, 2, 3].map((i) => [cx + Math.cos(i * 1.57) * 2.1, cz + Math.sin(i * 1.57) * 2.1]);
    const state = { from: 0, to: 2, k: 0 };
    spots.forEach(([x, z], i) => add(x, z, Math.atan2(cx - x, cz - z), (v, t) => {
      v.group.position.y = -0.86 + Math.sin(t * 2.2 + i) * 0.05;
      const up = state.to === i && state.k > 0.55, throwing = state.from === i && state.k < 0.3;
      v.arms.forEach((arm, k) => arm.rotation.set(up || throwing ? -2.5 : -0.35, 0, (k ? 1 : -1) * (up ? 0.35 : 0.5)));
    }, { scale: 1 }));
    const ballon = balls(color);
    people.push({ run: (dt, t) => {
      state.k += dt / 1.15;
      if (state.k >= 1) {
        state.k = 0;
        state.from = state.to;
        state.to = (state.from + 1 + Math.floor(Math.random() * 3)) % 4;
      }
      const a = spots[state.from], b = spots[state.to], k = state.k;
      ballon.position.set(a[0] + (b[0] - a[0]) * k, 0.95 + Math.sin(k * Math.PI) * 1.5, a[1] + (b[1] - a[1]) * k);
      ballon.rotation.x = t * 4;
    } });
  }
  // Allongés sur leur bouée, à la dérive.
  [[8, -29, 1], [12, -6, 4], [10, 14, 2], [13, -35, 0], [9, 64, 3], [12, 90, 1]].forEach(([dx, dz, color], i) => {
    const x = sea + dx, z = c.z + dz;
    const float = group(root, x, 0.12, z);
    put(float, new THREE.TorusGeometry(0.62, 0.22, 10, 24).rotateX(Math.PI / 2), paint(COLORS[color], { rough: 0.3 }), [0, 0, 0]);
    const v = add(x, z, i * 1.7, (w, t) => {
      const bob = Math.sin(t * 1.6 + i) * 0.07, drift = Math.sin(t * 0.13 + i) * 1.4;
      float.position.set(x + drift, 0.12 + bob, z);
      w.group.position.set(x + drift, -0.4 + bob, z);
      bend(w, -0.35);
      w.legs.forEach((leg) => (leg.rotation.x = -1.25));
      w.arms.forEach((arm, k) => arm.rotation.set(-0.3, 0, (k ? 1 : -1) * 1.15));
    }, { scale: 0.95 });
    v.group.rotation.y = i * 1.7;
  });
  // Des nageurs qui font leurs longueurs.
  [[13.5, -20, 34, 1.3], [5, -36, 14, 0.8], [14, -4, 30, 1.1], [11, -40, 26, 0.9], [12, 46, 40, 1.1], [7, 68, 28, 0.9]].forEach(([dx, z0, len, speed], i) => {
    const x = sea + dx;
    let at = i * 7;
    const v = add(x, c.z + z0, 0, (w, t, dt) => {
      at += dt * speed;
      const go = at % (len * 2), back = go > len;
      w.group.position.set(x, -0.3 + Math.sin(t * 3 + i) * 0.05, c.z + z0 + (back ? len * 2 - go : go));
      w.group.rotation.set(1.3, back ? Math.PI : 0, 0, 'YXZ');
      w.arms.forEach((arm, k) => arm.rotation.set(-t * 4 * speed + k * Math.PI, 0, (k ? 1 : -1) * 0.2));
      w.legs.forEach((leg, k) => (leg.rotation.x = Math.sin(t * 9 + k * Math.PI) * 0.4));
    });
    v.group.rotation.order = 'YXZ';
  });
  // Deux équipes au water-polo.
  [[5.2, 20, 0], [8.8, 23, 0], [5.6, 33, 1], [8.4, 30, 1]].forEach(([dx, dz, team], i) => {
    const x = sea + dx, z = c.z + dz;
    const v = add(x, z, team ? Math.PI : 0, (w, t) => {
      w.group.position.set(x + Math.sin(t * 0.9 + i * 2) * 1.1, -0.84 + Math.sin(t * 2.6 + i) * 0.06, z + Math.cos(t * 0.7 + i) * 0.9);
      const up = Math.sin(t * 1.7 + i * 2.1) > 0.5;
      w.arms.forEach((arm, k) => arm.rotation.set(up ? -2.7 : -0.9 + Math.sin(t * 6 + k * 3) * 0.4, 0, (k ? 1 : -1) * 0.4));
    }, { scale: 1.05 });
    put(v.body, ball(0.15, 12, 8), paint(team ? '#e2475f' : '#2b6fd6'), [0, 1.64, -0.02], null, [1.05, 0.7, 1.05]);
  });

  // --- Les bâtisseurs de châteaux ---
  [[-10, -28], [-9, 6], [4, 22]].forEach(([dx, dz], site) => {
    const x = c.x + dx, z = c.z + dz;
    // Le château monte morceau par morceau, puis on recommence.
    const castle = group(root, x, 0.05, z, site);
    const tan = () => paint(['#e8cf94', '#dcbd7a', '#f0dcaa'][site], { rough: 1 });
    const parts = [];
    const part = (geo, pair, pos) => parts.push(put(castle, geo, pair, pos));
    part(cyl(0.72, 0.85, 0.16, 16), tan(), [0, 0.08, 0]);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.78;
      part(cyl(0.16, 0.2, 0.44, 10), tan(), [Math.cos(a) * 0.5, 0.38, Math.sin(a) * 0.5]);
      part(cone(0.19, 0.26, 10), tan(), [Math.cos(a) * 0.5, 0.73, Math.sin(a) * 0.5]);
    }
    part(cyl(0.24, 0.3, 0.6, 12), tan(), [0, 0.46, 0]);
    part(cone(0.28, 0.36, 12), tan(), [0, 0.94, 0]);
    part(cyl(0.012, 0.012, 0.4, 5), white(), [0, 1.3, 0]);
    part(box(0.22, 0.13, 0.012), paint(COLORS[site * 2]), [0.11, 1.42, 0]);
    put(root, cyl(0.17, 0.13, 0.26, 12), paint(COLORS[site + 1]), [x + 1.15, 0.16, z + 0.3]); // le seau
    put(root, box(0.1, 0.04, 0.5), paint(COLORS[site + 3]), [x - 1.1, 0.07, z - 0.4], [0, 0.7, 0]); // la pelle
    ctx.solids.push({ x, z, r: 0.85 });
    const work = { at: 3 + site * 4, helping: 0 };
    people.push({ run: (dt) => {
      work.helping = Math.max(0, work.helping - dt);
      work.at = (work.at + dt * (work.helping > 0 ? 1.6 : 0.45)) % (parts.length + 7);
      parts.forEach((p, i) => (p.visible = i < work.at));
    } });
    for (let n = 0; n < 2; n++) {
      const a = site * 2 + n * 2.3 + 0.6, px = x + Math.sin(a) * 1.55, pz = z + Math.cos(a) * 1.55, child = n === 1;
      const s = child ? 0.78 : 1.05;
      ctx.solids.push({ x: px, z: pz, r: 0.3 });
      add(px, pz, Math.atan2(x - px, z - pz), (v, t) => {
        // Assis dans le sable, penché sur l'ouvrage, les mains qui tapotent.
        v.group.position.y = -0.66 * s;
        v.legs.forEach((leg) => (leg.rotation.x = -1.5));
        bend(v, 0.32 + Math.sin(t * 1.3 + n) * 0.08);
        v.arms.forEach((arm, k) => arm.rotation.set(-1.05 + Math.sin(t * 7 + k * 3.1 + n) * 0.28, 0, (k ? 1 : -1) * 0.12));
      }, { scale: s });
    }
    // On peut s'asseoir avec eux et les aider.
    spot(ctx, x - Math.sin(site * 2) * 1.4, z - Math.cos(site * 2) * 1.4, 'Bâtir avec eux', 'Les aider', (guest) => {
      const walk = guest.walk;
      walk.wear?.('walk');
      walk.facing = Math.atan2(x - walk.pos.x, z - walk.pos.z);
      walk.stance = { kind: 'sit', seat: 0 };
      work.helping = 12;
      work.at = Math.min(work.at, parts.length - 4);
      sound.note(9, 0.2);
      ctx.open('toast', guest, 'Vous bâtissez avec eux : le château monte !');
    }, 1.4);
  });

  // --- Les serviettes et les bains de soleil ---
  [[4.6, -29, 0, 3], [4.8, -12, 4, 0], [4.4, 2, 3, 4], [4.6, 15, 5, 2], [-7, -12, 1, 1]].forEach(([dx, dz, teinte, motif], i) => {
    const x = c.x + dx, z = c.z + dz, ry = Math.PI / 2 + (i % 3 - 1) * 0.25;
    const towel = group(root, x, 0.03, z, ry);
    serviette(towel, motif, teinte);
    const v = add(x, z, ry, (w, t) => {
      w.arms[0].rotation.set(-2.7, 0, -0.5);
      w.arms[1].rotation.set(-0.1 - Math.max(0, Math.sin(t * 0.4 + i)) * 0.5, 0, 0.2);
      w.legs[0].rotation.x = Math.max(0, Math.sin(t * 0.33 + i * 2)) * -0.35;
    }, { scale: 1 });
    // Sur le dos, la tête à l'arrière, les pieds vers la mer.
    v.group.position.set(x + Math.sin(ry) * 0.75, 0.2, z + Math.cos(ry) * 0.75);
    v.group.rotation.set(-Math.PI / 2, ry, 0, 'YXZ');
    ctx.solids.push({ x, z, r: 0.45, h: 0.4 });
  });
  // Les serviettes libres, pour vous.
  for (const [dx, dz, teinte, motif] of [[4.5, -22, 2, 0], [4.7, 8.5, 3, 4], [4.5, 27, 0, 2]]) gear(ctx, root, 3, c.x + dx, c.z + dz, Math.PI / 2, teinte, motif);

  // --- Le volley ---
  const court = { x: c.x - 7, z: c.z + 36.5 };
  for (const s of [-2.6, 2.6]) {
    put(root, cyl(0.06, 0.08, 2.3, 8), white(), [court.x + s, 1.15, court.z]);
    ctx.solids.push({ x: court.x + s, z: court.z, r: 0.2 });
  }
  for (let i = 0; i < 6; i++) put(root, box(5.2, 0.015, 0.015), white(), [court.x, 1.55 + i * 0.13, court.z]);
  for (let i = 0; i <= 20; i++) put(root, box(0.015, 0.68, 0.015), white(), [court.x - 2.6 + i * 0.26, 1.87, court.z]);
  const players = [[-1.3, -2.1], [1.3, -2.3], [-1.3, 2.1], [1.3, 2.3]];
  const rally = { from: 0, to: 2, k: 0 };
  players.forEach(([dx, dz], i) => add(court.x + dx, court.z + dz, dz < 0 ? 0 : Math.PI, (v, t) => {
    const hit = (rally.to === i && rally.k > 0.75) || (rally.from === i && rally.k < 0.2);
    v.group.position.y = hit ? 0.22 : 0;
    v.arms.forEach((arm, k) => arm.rotation.set(hit ? -2.7 : -0.9, 0, (k ? 1 : -1) * (hit ? 0.25 : 0.35)));
    v.legs.forEach((leg, k) => (leg.rotation.x = hit ? 0 : (k ? 1 : -1) * Math.sin(t * 3 + i) * 0.12));
  }));
  const volley = balls('#ffc531');
  people.push({ run: (dt, t) => {
    rally.k += dt / 1.2;
    if (rally.k >= 1) {
      rally.k = 0;
      rally.from = rally.to;
      rally.to = (rally.from < 2 ? 2 : 0) + Math.floor(Math.random() * 2);
    }
    const a = players[rally.from], b = players[rally.to], k = rally.k;
    volley.position.set(court.x + a[0] + (b[0] - a[0]) * k, 2 + Math.sin(k * Math.PI) * 1.5, court.z + a[1] + (b[1] - a[1]) * k);
    volley.rotation.x = t * 5;
  } });

  // --- Les promeneurs du bord de l'eau, et deux enfants qui se poursuivent ---
  [[6.5, -38, -6, 1.1], [6.8, -24, 14, 0.9], [6.4, -2, 32, 1], [6.9, 18, 40, 1.25], [-13, -18, 24, 0.95]].forEach(([dx, a, b, speed], i) => {
    const x = c.x + dx, len = b - a;
    let at = i * 9;
    add(x, c.z + a, 0, (v, t, dt) => {
      at += dt * speed;
      const go = at % (len * 2), back = go > len;
      v.group.position.set(x, 0, c.z + a + (back ? len * 2 - go : go));
      v.group.rotation.y = back ? Math.PI : 0;
      poses.march(v, t * 0.85);
    }, { still: false });
  });
  for (let n = 0; n < 2; n++) {
    let at = n * 1.1;
    add(c.x + 5, c.z + 37, 0, (v, t, dt) => {
      at += dt * 0.8;
      const x = c.x + 5.4 + Math.cos(at) * 2.6, z = c.z + 37 + Math.sin(at) * 3;
      v.group.position.set(x, x > MER.x0 ? -0.25 : 0, z);
      v.group.rotation.y = Math.atan2(-Math.sin(at) * 2.6, Math.cos(at) * 3);
      poses.march(v, t * 1.7);
    }, { scale: 0.75 });
  }

  // On ne bouge que ce que l'on peut voir.
  ctx.updaters.push((dt, time) => {
    const walkers = [...ctx.walkers()];
    const seen = walkers.some((w) => Math.hypot(w.walk.pos.x - c.x - 14, w.walk.pos.z - c.z - 30) < 135);
    root.visible = seen;
    if (!seen) return;
    for (const p of people) {
      if (p.v) p.v.group.visible = walkers.some((w) => Math.hypot(w.walk.pos.x - p.v.group.position.x, w.walk.pos.z - p.v.group.position.z) < 62);
      if (!p.v) p.run(dt, time, dt);
      else if (p.v.group.visible) p.run(p.v, time + p.v.phase, dt);
    }
  });
  return root;
}
