// 283. Un petit train qui fait visiter le parc par la piste cyclable.
// 284. Un téléphérique au-dessus des allées, jusqu'à la gare du Parc des neiges.
import { THREE, applyStyle, mat, settings, canvasTexture } from './core.js';
import { sound } from './audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, beam, board, bake, lamps } from './park/kit.js';
import { cycleCurve, nearCycle, quartierAt } from './layout.js';

const UP = new THREE.Vector3(0, 1, 0);

// La place libre la plus proche de celle que l'on souhaite.
export function freeSpot(park, walk, x, z, r, extra = () => true) {
  const clear = (px, pz) => !nearCycle(px, pz, r)
    && !park.spots.some((s) => Math.hypot(px - s.x, pz - s.z) < s.r + r)
    && !walk.solids.some((s) => !s.ghost && (s.hw ? Math.abs(px - s.x) < s.hw + r && Math.abs(pz - s.z) < s.hd + r : Math.hypot(px - s.x, pz - s.z) < s.r + r))
    && extra(px, pz);
  if (clear(x, z)) return { x, z };
  for (let d = 1; d < 30; d += 1) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if (clear(px, pz)) return { x: px, z: pz };
    }
  }
  return { x, z };
}

// Un manège de transport, avec ses deux places.
function addRide(park, ride, spot, label) {
  park.allRides.push(ride);
  const s = { kind: 'ride', ride, x: spot.x, z: spot.z, r: 1.7, label };
  s.mark = put(park.group, new THREE.TorusGeometry(1.33, 0.07, 6, 40).rotateX(Math.PI / 2), mat('#ffc531', { glow: [0.9, 2] }), [s.x, 0.1, s.z]);
  park.spots.push(s);
  return s;
}
const secondSeat = (seat) => () => ({ seat, board() {}, leave() {} });

// ---------- Le petit train ----------
const WAGONS = 3, GAP = 2.7;

function buildTrain(park, walk, events) {
  const curve = cycleCurve();
  curve.arcLengthDivisions = 1500;
  const length = curve.getLength();
  const root = group(park.group);
  const cars = [];
  const floors = [], tops = []; // ce que les réglages changent : planchers et toitures des wagons
  const red = paint('#e2475f', { rough: 0.4 }), cream = paint('#fff3df'), dark = paint('#2b2b33', { rough: 0.6 }), gold = paint('#ffc531', { rough: 0.35, metal: 0.5 });
  const wheels = (g, half) => { for (const x of [-0.72, 0.72]) for (const z of [-half, half]) put(g, cyl(0.26, 0.26, 0.14, 14).rotateZ(Math.PI / 2), dark, [x, 0.26, z]); };
  for (let i = 0; i <= WAGONS; i++) {
    const g = group(root);
    if (i === 0) {
      put(g, box(1.3, 0.5, 2.3, 0.1), red, [0, 0.62, 0]);
      put(g, cyl(0.46, 0.46, 1.25, 20).rotateX(Math.PI / 2), red, [0, 1.22, 0.45]);
      put(g, cyl(0.14, 0.2, 0.55, 12), dark, [0, 1.85, 0.75]);
      put(g, ball(0.16), glow('#ffd23f', 0.8, 2.8), [0, 1.22, 1.12]);
      put(g, box(1.3, 0.45, 0.85, 0.08), cream, [0, 1.08, -0.72]);
      for (const x of [-0.58, 0.58]) for (const z of [-1.06, -0.38]) put(g, cyl(0.05, 0.05, 1.0, 8), cream, [x, 1.78, z]);
      put(g, box(1.5, 0.12, 1.05, 0.05), gold, [0, 2.32, -0.72]);
      wheels(g, 0.75);
    } else {
      for (const z of [-0.55, 0.55]) {
        put(g, box(1.3, 0.14, 0.45, 0.05), cream, [0, 0.98, z]);
        put(g, box(1.3, 0.55, 0.1, 0.04), cream, [0, 1.3, z - 0.26]);
      }
      wheels(g, 0.72);
    }
    bake(g);
    if (i) dressCar(g, i);
    applyStyle(g);
    cars.push(g);
  }
  // Un damier noir et blanc pour l'un des planchers.
  const checks = canvasTexture(96, 128, (g) => { for (let a = 0; a < 6; a++) for (let b = 0; b < 8; b++) { g.fillStyle = (a + b) % 2 ? '#f7f2ea' : '#26222e'; g.fillRect(a * 16, b * 16, 16, 16); } });
  // Un wagon : cinq planchers et cinq toitures au choix.
  function dressCar(g, i) {
    const wood = put(g, box(1.5, 0.28, 2.25, 0.08), i % 2 ? red : paint('#3f7fd8', { rough: 0.4 }), [0, 0.56, 0]);
    const glass = group(g);
    const pane = new THREE.Mesh(box(1.4, 0.06, 2.15), new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.28, roughness: 0.08, depthWrite: false }));
    pane.position.y = 0.66;
    glass.add(pane);
    for (const x of [-0.72, 0.72]) put(glass, box(0.08, 0.16, 2.25), gold, [x, 0.66, 0]);
    for (const z of [-1.1, 0, 1.1]) put(glass, box(1.5, 0.16, 0.08), gold, [0, 0.66, z]);
    glass.visible = false;
    floors.push({ wood, glass, own: wood.userData.pair ?? (i % 2 ? red : paint('#3f7fd8', { rough: 0.4 })) });
    tops.push(['classique', 'fete', 'neige', 'decouvert', 'pirate'].map((kind) => {
      const top = group(g);
      top.visible = kind === 'classique';
      if (kind === 'decouvert') return top;
      for (const x of [-0.68, 0.68]) for (const z of [-1, 1]) put(top, cyl(0.04, 0.04, 1.75, 8), gold, [x, 1.55, z]);
      if (kind === 'classique') put(top, box(1.7, 0.12, 2.4, 0.06), i % 2 ? paint('#ffc531') : cream, [0, 2.48, 0]);
      if (kind === 'pirate') {
        const black = paint('#22222c', { rough: 0.9 });
        put(top, box(1.75, 0.14, 2.45, 0.05), paint('#6a4426', { rough: 0.8 }), [0, 2.48, 0]);
        put(top, cyl(0.035, 0.035, 1.2, 8), gold, [0, 3.1, -0.9]);
        put(top, box(0.06, 0.6, 0.95, 0.02), black, [0, 3.4, -0.42]);
        for (const x of [-0.05, 0.05]) {
          put(top, ball(0.14, 10, 8), cream, [x, 3.45, -0.42]);
          for (const tilt of [-0.6, 0.6]) put(top, box(0.03, 0.06, 0.6, 0.02), cream, [x, 3.23, -0.42], [tilt, 0, 0]);
        }
        for (const x of [-0.86, 0.86]) for (let k = -2; k <= 2; k++) put(top, ball(0.09, 8, 6), black, [x, 2.42, k * 0.5]);
      }
      if (kind === 'fete') {
        for (let k = 0; k < 6; k++) put(top, box(1.72, 0.14, 0.4, 0.04), k % 2 ? cream : red, [0, 2.48, -1 + k * 0.4]);
        for (const x of [-0.8, 0.8]) for (const z of [-1.1, 1.1]) put(top, ball(0.22), paint(['#ff6ad5', '#3ee8ff', '#ffd23f', '#5aff9a'][(x > 0) * 2 + (z > 0)], { rough: 0.2 }), [x, 3, z]);
        for (let k = 0; k < 9; k++) for (const x of [-0.87, 0.87]) put(top, ball(0.05, 8, 6), glow('#ffe9a8', 1.4, 2.8), [x, 2.36, -1.15 + k * 0.29]);
      }
      if (kind === 'neige') {
        put(top, box(1.75, 0.2, 2.45, 0.1), paint('#ffffff', { rough: 1 }), [0, 2.52, 0]);
        for (let k = 0; k < 11; k++) for (const x of [-0.84, 0.84]) put(top, cone(0.045, 0.14 + (k % 3) * 0.08, 6).rotateX(Math.PI), paint('#cfe8ff', { rough: 0.2 }), [x, 2.34 - (k % 3) * 0.04, -1.15 + k * 0.23]);
      }
      return top;
    }));
    applyStyle(g);
  }

  const seatIn = (car, x) => { const s = new THREE.Group(); s.position.set(x, 0.55, 0.55); cars[car].add(s); return s; };
  const seat = seatIn(1, -0.32), other = seatIn(1, 0.32);

  // Deux gares : près de l'entrée et au bout de la fête foraine.
  const near = (x, z) => {
    let best = 0, gap = Infinity;
    for (let i = 0; i < 600; i++) {
      const p = curve.getPointAt(i / 600), d = Math.hypot(p.x - x, p.z - z);
      if (d < gap) (gap = d), (best = (i / 600) * length);
    }
    return best;
  };
  const stations = [['Gare de l’Entrée', 0, 86], ['Gare de la Fête', -20, -101]].map(([name, x, z]) => {
    const s = near(x, z), p = curve.getPointAt(s / length);
    const inward = new THREE.Vector2(-p.x, -p.z).normalize();
    const at = freeSpot(park, walk, p.x + inward.x * 4.2, p.z + inward.y * 4.2, 1.4);
    const sign = group(park.group, at.x + inward.x * 1.8, 0, at.z + inward.y * 1.8, Math.atan2(-inward.x, -inward.y));
    for (const dx of [-1.25, 1.25]) put(sign, cyl(0.08, 0.1, 2.4, 8), paint('#fff3df'), [dx, 1.2, 0]);
    const panel = board(name, '#e2475f', 2.7, 0.6);
    panel.position.set(0, 2.45, 0);
    sign.add(panel);
    applyStyle(sign);
    walk.solids.push(...[-1.25, 1.25].map((dx) => ({ x: sign.position.x + Math.cos(sign.rotation.y) * dx, z: sign.position.z - Math.sin(sign.rotation.y) * dx, r: 0.14 })));
    return { name, s, at };
  });

  const state = { s: stations[1].s, speed: 4, wait: 0, goal: null, last: '' };
  const ride = {
    id: 'petit-train', name: 'Le petit train', pose: 'sit', seat, distance: 7, eyeHeight: 1.32, places: 2, follow: true, yaw: 0, pitch0: 0.07, done: false,
    spot: stations[0].at, actName: 'Siffler',
    station: stations[0],
    options: [
      {
        id: 'wagons', title: 'Wagons', names: ['classiques', 'de fête', 'de neige', 'découverts', 'de pirates'], at: 0, usual: 0,
        set: (i) => { for (const top of tops) top.forEach((g, k) => (g.visible = k === i)); },
      },
      {
        id: 'plancher', title: 'Plancher', names: ['de bois', 'vitré', 'métal', 'damier', 'tapis rouge'], at: 0, usual: 0,
        set: (i) => {
          for (const f of floors) {
            f.wood.visible = i !== 1;
            f.glass.visible = i === 1;
            const pair = i === 2 ? paint('#aab6c8', { rough: 0.2, metal: 0.85 }) : i === 3 ? paint('#ffffff', { map: checks, rough: 0.6 }) : i === 4 ? paint('#a8142c', { rough: 1 }) : f.own;
            f.wood.userData.pair = pair;
            f.wood.material = pair[settings.style];
          }
        },
      },
    ],
    board() {
      // On part de la gare où l'on monte.
      const g = park.guests.find((q) => q.riding === ride);
      if (!g) return 0;
      const gap = (st) => Math.hypot(st.at.x - g.walk.pos.x, st.at.z - g.walk.pos.z);
      start(stations.reduce((best, st) => (gap(st) < gap(best) ? st : best)));
      return 0;
    },
    second: secondSeat(other),
    leave() {},
    act(rider) { sound.whistle(); rider.wave(); park.folk.react('salut', cars[0].position.x, cars[0].position.z); },
  };
  const start = (station) => {
    ride.station = station;
    ride.spot = ride.exit = station.at;
    ride.done = false;
    state.s = station.s;
    state.wait = 3;
    state.goal = length; // la distance qu'il reste à parcourir
    state.last = '';
  };
  stations.forEach((station) => addRide(park, ride, station.at, 'Monter : Le petit train'));
  park.allRides.splice(park.allRides.lastIndexOf(ride), 1); // inscrit une seule fois
  place(0);

  function place(dt) {
    cars.forEach((car, i) => {
      const u = (((state.s - i * GAP) % length) + length) % length / length;
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      car.position.set(p.x, 0.04, p.z);
      car.rotation.y = Math.atan2(t.x, t.z);
      // De trois quarts côté, on voit les passagers sous la toiture du wagon.
      if (i === 1) ride.yaw = car.rotation.y + 1.15;
    });
  }

  return {
    ride, stations, cars,
    update(dt, time) {
      const aboard = park.guests.filter((g) => g.riding && g.base === ride);
      let speed = 4;
      if (aboard.length) {
        speed = 8 * (ride.rate ?? 1);
        if (state.wait > 0) {
          state.wait -= dt;
          speed = 0;
          if (state.wait <= 0) sound.at(cars[0].position.x, cars[0].position.z, () => sound.whistle());
        } else if (state.goal !== null) {
          // On ralentit en approchant de la gare.
          speed = Math.min(speed, 1.2 + state.goal * 0.35);
          state.goal -= speed * dt;
          if (state.goal <= 0) {
            state.goal = null;
            ride.done = true;
            events.say(`${ride.station.name}. Terminus du petit train.`);
          }
        } else speed = 0;
        const p = cars[1].position, here = quartierAt(p.x, p.z)?.name;
        if (here && here !== state.last) {
          state.last = here;
          events.say(`Petit train : voici ${here}.`);
        }
      }
      state.speed = speed;
      state.s = (state.s + speed * dt) % length;
      place(dt);
      // Le train pousse doucement ceux qui sont sur la voie.
      for (const g of park.guests) {
        if (g.riding) continue;
        const w = g.walk;
        if (w.course || w.pos.y > 1.5) continue;
        for (const car of cars) {
          const dx = w.pos.x - car.position.x, dz = w.pos.z - car.position.z, d = Math.hypot(dx, dz);
          if (d < 1.5 && d > 0.001) {
            w.pos.x += (dx / d) * (1.5 - d);
            w.pos.z += (dz / d) * (1.5 - d);
            w.speed *= 0.6;
          }
        }
      }
    },
  };
}

// ---------- Le téléphérique ----------
const HIGH = 19;

function buildCable(park, walk, events) {
  // Départ à l'ouest du chapiteau et de la grande enseigne : la ligne passe entre les obstacles.
  const a = freeSpot(park, walk, -37, 48, 3), b = freeSpot(park, walk, 22, -106, 3);
  const dir = new THREE.Vector2(b.x - a.x, b.z - a.z), span = dir.length();
  dir.normalize();
  const side = new THREE.Vector2(-dir.y, dir.x);
  const point = (u, offset = 0) => new THREE.Vector3(a.x + dir.x * span * u + side.x * offset, 0, a.z + dir.y * span * u + side.y * offset);
  // La hauteur du câble : il monte depuis les gares et pend un peu entre les pylônes.
  const height = (u) => {
    const edge = 0.14;
    if (u < edge) return 3.4 + (HIGH - 3.4) * THREE.MathUtils.smoothstep(u, 0, edge);
    if (u > 1 - edge) return 3.4 + (HIGH - 3.4) * THREE.MathUtils.smoothstep(1 - u, 0, edge);
    // À mi-parcours, le câble plonge sous le grand huit pour ne pas lui couper la route.
    return HIGH - Math.sin(((u - edge) / (1 - 2 * edge)) * Math.PI * 2) ** 2 * 1.2 - 2.3 * Math.exp(-(((u - 0.545) / 0.075) ** 2));
  };

  const still = group(park.group);
  const steel = paint('#3b2a6e', { rough: 0.5, metal: 0.4 }), cable = paint('#2b2b33', { rough: 0.5 });
  for (const off of [-1.7, 1.7]) {
    for (let i = 0; i < 60; i++) {
      const u0 = i / 60, u1 = (i + 1) / 60, p = point(u0, off), q = point(u1, off);
      beam(still, [p.x, height(u0), p.z], [q.x, height(u1), q.z], 0.045, cable, 5);
    }
  }
  // Les pylônes : deux jambes à l'écart du passage des cabines (qui s'étendent jusqu'à 2,7 m de l'axe),
  // une traverse au-dessus des câbles. On glisse le long de la ligne pour trouver où poser les pieds.
  const LEG = 3.7;
  const bare = (q) => !walk.solids.some((s) => !s.ghost && (s.hw ? Math.abs(q.x - s.x) < s.hw + 0.5 && Math.abs(q.z - s.z) < s.hd + 0.5 : Math.hypot(q.x - s.x, q.z - s.z) < s.r + 0.5));
  for (const want of [0.14, 0.5, 0.86]) {
    const u = [0, 2, -2, 4, -4, 6, -6, 9, -9, 12, -12].map((d) => want + d / span).find((v) => [-LEG, LEG].every((off) => bare(point(v, off)))) ?? want;
    const p = point(u), top = height(u) + 0.55;
    const over = (off) => [p.x + side.x * off, top, p.z + side.y * off];
    for (const off of [-LEG, LEG]) {
      const foot = point(u, off);
      beam(still, [foot.x, 0, foot.z], over(off * 0.92), 0.22, steel, 8);
      walk.solids.push({ x: foot.x, z: foot.z, r: 0.45 });
    }
    beam(still, over(-LEG * 0.95), over(LEG * 0.95), 0.18, steel, 8);
    // Les galets qui portent les câbles : au-dessus d'eux, jamais sur le chemin des cabines.
    for (const off of [-1.7, 1.7]) beam(still, over(off), [p.x + side.x * off, height(u) + 0.05, p.z + side.y * off], 0.07, steel, 6);
  }
  // Les deux gares : un toit sur quatre poteaux.
  const facing = Math.atan2(dir.x, dir.y);
  [[a, 'Téléphérique', 0], [b, 'Terminus : les neiges', 1]].forEach(([at, name, end]) => {
    const g = group(park.group, at.x, 0, at.z, facing);
    for (const x of [-2.9, 2.9]) for (const z of [-2.4, 2.4]) {
      put(g, cyl(0.14, 0.16, 5.5, 10), paint('#fff3df'), [x, 2.75, z]);
      walk.solids.push({ x: at.x + Math.cos(facing) * x + Math.sin(facing) * z, z: at.z - Math.sin(facing) * x + Math.cos(facing) * z, r: 0.22 });
    }
    // Le toit est assez haut pour que le câble, qui monte, passe dessous.
    put(g, cone(4.6, 1.6, 4).rotateY(Math.PI / 4), paint(end ? '#2f6fb8' : '#e2475f', { rough: 0.6 }), [0, 6.3, 0]);
    lamps(g, [[-2.9, 4.2, -2.4], [2.9, 4.2, -2.4], [-2.9, 4.2, 2.4], [2.9, 4.2, 2.4]]);
    for (const at_ of [-1, 1]) {
      const sign = board(name, end ? '#2f6fb8' : '#e2475f', 3.6, 0.7);
      sign.position.set(at_ * 3.12, 3.75, 0);
      sign.rotation.y = at_ * Math.PI / 2;
      g.add(sign);
    }
    applyStyle(g);
  });
  bake(still);
  applyStyle(still);

  const cabin = (color) => {
    const g = group(park.group);
    put(g, cyl(0.04, 0.04, 1.1, 6), cable, [0, -0.5, 0]);
    put(g, box(1.9, 0.16, 1.7, 0.06), paint(color, { rough: 0.35 }), [0, -1.02, 0]);
    put(g, box(1.9, 0.7, 1.7, 0.16), paint(color, { rough: 0.35 }), [0, -2.65, 0]);
    for (const x of [-0.88, 0.88]) for (const z of [-0.78, 0.78]) put(g, cyl(0.04, 0.04, 1.26, 6), paint('#fff3df'), [x, -1.68, z]);
    put(g, box(1.55, 0.14, 0.5, 0.05), paint('#fff3df'), [0, -2.36, -0.45]);
    bake(g);
    applyStyle(g);
    return g;
  };
  const own = cabin('#ffc531');
  const others = ['#e2475f', '#3f7fd8', '#22b39a', '#7c5cd6'].map(cabin);
  const hang = (g, u, off) => {
    const p = point(u, off);
    g.position.set(p.x, height(u), p.z);
    g.rotation.y = facing;
  };
  // « v » : la place sur la boucle, de 0 à 2 ; l'aller jusqu'à 1, puis le retour sur l'autre câble.
  const onLoop = (g, v) => {
    const w = ((v % 2) + 2) % 2;
    hang(g, w < 1 ? w : 2 - w, w < 1 ? 1.7 : -1.7);
  };
  const seatAt = (x) => { const s = new THREE.Group(); s.position.set(x, -2.72, -0.45); own.add(s); return s; };
  const seat = seatAt(-0.4), other = seatAt(0.4);

  const state = { u: 0, back: false, wait: 0, loop: 0 };
  const exits = [freeSpot(park, walk, a.x + side.x * 4.6, a.z + side.y * 4.6, 0.8), freeSpot(park, walk, b.x + side.x * 4.6, b.z + side.y * 4.6, 0.8)];
  const ride = {
    id: 'telepherique', name: 'Le téléphérique', pose: 'sit', seat, distance: 9, eyeHeight: 1.3, places: 2, follow: true, yaw: facing + 1.05, pitch0: 0.12, done: false,
    spot: { x: a.x, z: a.z }, actName: 'Faire signe', options: [], returning: false,
    board() {
      start(ride.returning);
      ride.returning = false;
      return 0;
    },
    second: secondSeat(other),
    leave() {},
    act(rider) { rider.wave(); park.folk.react('salut', own.position.x, own.position.z); sound.note(9, 0.14); },
  };
  const start = (back) => {
    state.back = back;
    state.u = 0;
    state.wait = 2.5;
    state.loop = back ? 1 : 0;
    ride.done = false;
    ride.spot = back ? { x: b.x, z: b.z } : { x: a.x, z: a.z };
    ride.exit = exits[back ? 0 : 1];
    ride.yaw = facing + (back ? Math.PI : 0) + 1.05;
    hang(own, back ? 1 : 0, 1.7 * (back ? -1 : 1));
  };
  addRide(park, ride, a, 'Monter : Le téléphérique vers les neiges');
  // À l'arrivée, la même cabine ramène au parc.
  const down = { kind: 'use', x: b.x, z: b.z, r: 1.7, label: 'Redescendre en téléphérique', verb: 'Monter', use: (guest) => {
    if (park.guests.some((g) => g.riding && g.base === ride)) return events.say('La cabine est en route : un instant.');
    ride.returning = true;
    guest.board(ride, events.time());
  } };
  down.mark = put(park.group, new THREE.TorusGeometry(1.33, 0.07, 6, 40).rotateX(Math.PI / 2), mat('#ffc531', { glow: [0.9, 2] }), [b.x, 0.1, b.z]);
  park.spots.push(down);
  hang(own, 0, 1.7);

  return {
    ride, a, b, exits, cabins: [own, ...others],
    update(dt, time) {
      const aboard = park.guests.filter((g) => g.riding && g.base === ride);
      if (!aboard.length) {
        own.visible = true;
        hang(own, 0, 1.7);
        state.loop = (state.loop + (dt * 6) / span) % 2;
      } else state.loop = (state.back ? 1 : 0) + state.u;
      // Cinq places sur la boucle, à 0,4 l'une de l'autre : aucune n'en traverse une autre.
      others.forEach((g, i) => {
        onLoop(g, state.loop + (i + 1) * 0.4);
        g.visible = Boolean(aboard.length) || g.position.distanceTo(own.position) > 4;
      });
      if (!aboard.length) return;
      if (state.wait > 0) state.wait -= dt;
      else if (state.u < 1) {
        state.u = Math.min(1, state.u + (dt * 6 * (ride.rate ?? 1)) / span);
        if (state.u === 1) {
          ride.done = true;
          events.arrived(state.back, aboard);
        }
      }
      hang(own, state.back ? 1 - state.u : state.u, 1.7 * (state.back ? -1 : 1));
    },
  };
}

// « events » : { say(texte), arrived(retour, passagers) }
export function buildTransports(park, walk, events) {
  const train = buildTrain(park, walk, events), cable = buildCable(park, walk, events);
  if (walk.grid) walk.grid.seen = -1;
  return {
    train, cable,
    update(dt, time) {
      train.update(dt, time);
      cable.update(dt, time);
    },
    // Ce que l'on quitte de vue quand on est parti loin.
    show(on) { for (const car of train.cars) car.visible = on; },
  };
}
