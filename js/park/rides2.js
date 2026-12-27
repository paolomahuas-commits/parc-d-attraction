// Les nouveaux manèges : la tour de chute, la pieuvre et le petit grand huit de la mine.
// Chacun se règle depuis son siège : la taille ou l'allure de la monture (LB / RB) et un geste (A).
import { THREE, applyStyle } from '../core.js';
import { TOWER, OCTOPUS, COASTER } from '../layout.js';
import { sound } from '../audio.js';
import { paint, glow, cloth, box, cyl, ball, cone, ring, put, group, beam, bake, board, lamps, swag, bakeByArea } from './kit.js';
import { seated, signpost, fence } from './attractions.js';
import { lifter, sized } from './lift.js';

const COLORS = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#8b4fc4', '#ff7ab8'];
const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 });
const white = () => paint('#fff7ef', { rough: 0.45 });
const dark = () => paint('#33294a', { rough: 0.6 });
const chrome = () => paint('#d5dae4', { rough: 0.2, metal: 0.85 });
const ease = (from, to, dt, rate) => from + (to - from) * Math.min(1, dt * rate);

export function buildRides2(parent, effects) {
  const root = group(parent);
  const still = group(root), moving = group(root);
  const rides = [], solids = [], updaters = [], bulbs = [];
  const tmp = new THREE.Vector3();
  // Un repère avant de bâtir un manège ; « raise » fait ensuite monter tout ce qui a été bâti depuis.
  const mark = () => ({ still: still.children.length, moving: moving.children.length, root: root.children.length, bulbs: bulbs.length });
  const raise = (ride, from, shape) => {
    const fixed = still.children.slice(from.still), others = [...moving.children.slice(from.moving), ...root.children.slice(from.root)];
    const deck = group(root), built = group(deck);
    for (const part of fixed) built.add(part);
    for (const part of others) deck.add(part);
    if (bulbs.length > from.bulbs) lamps(built, bulbs.splice(from.bulbs));
    bake(built);
    ride.lift = lifter(root, shape, [deck]);
    sized(ride, root);
  };

  // ---------- La tour de chute libre ----------
  {
    const { x, z } = TOWER;
    const HEIGHTS = [5, 10, 30, 60, 100, 150, 220];
    // La tour est faite de tronçons qui apparaissent à mesure qu'elle grandit.
    const STEP = 9.6, PARTS = Math.ceil((HEIGHTS[HEIGHTS.length - 1] + 6) / STEP);
    const sizeFor = (h) => Math.ceil((h + 6) / STEP) * STEP;
    const steel = paint('#e2475f', { rough: 0.35, metal: 0.5 });
    put(still, cyl(5.2, 5.6, 0.5, 40), paint('#3b2a6e'), [x, 0.25, z]);
    put(still, ring(5.2, 0.14, 48), gold(), [x, 0.52, z]);
    const half = (y) => 1.15 - (0.4 * Math.min(y, 66)) / 66;
    const parts = Array.from({ length: PARTS }, (_, n) => {
      const part = group(root), lit = [];
      const y0 = n * STEP, y1 = y0 + STEP;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(part, [x + sx * half(y0), y0, z + sz * half(y0)], [x + sx * half(y1), y1, z + sz * half(y1)], 0.17, steel, 8);
      for (let y = y0 + (n ? 0 : 2); y < y1 - 0.1; y += 3.2) {
        const a = half(y), b = half(y + 3.2);
        for (const s of [-1, 1]) {
          beam(part, [x - a, y, z + s * a], [x + b, y + 3.2, z + s * b], 0.045, white(), 5);
          beam(part, [x + s * a, y, z + a], [x + s * b, y + 3.2, z - b], 0.045, white(), 5);
          beam(part, [x - a, y, z + s * a], [x + a, y, z + s * a], 0.055, white(), 5);
          beam(part, [x + s * a, y, z - a], [x + s * a, y, z + a], 0.055, white(), 5);
        }
      }
      for (let y = y0 + 1.5; y < y1; y += 1.6) for (const s of [-1, 1]) lit.push([x + s * (half(y) + 0.05), y, z + half(y) + 0.05]);
      bake(part);
      lamps(part, lit, [['#fff1a8', '#ff8ab8', '#8fe0ff'][n % 3]]);
      return part;
    });
    // Le chapeau de la tour, posé tout en haut.
    const crown = group(root);
    put(crown, cyl(1.9, 1.9, 0.4, 24), gold(), [x, 0, z]);
    put(crown, cone(2.2, 3.2, 24), cloth('#3f7fd8', '#fff4e4', 16), [x, 1.8, z]);
    put(crown, ball(0.35), glow('#ff6a5a', 1.4, 2.8), [x, 3.7, z]);
    // Des repères de hauteur, pour savoir jusqu'où l'on monte.
    const marks = HEIGHTS.map((h) => {
      const plate = board(`${h} m`, '#3f7fd8', 2.4, 0.7);
      plate.position.set(x, h + 2.6, z + 1.5);
      root.add(plate);
      return plate;
    });
    let tall = sizeFor(HEIGHTS[2]);
    const solid = { x, z, r: 5.4, tall };
    const grow = () => {
      parts.forEach((part, n) => (part.visible = n * STEP < tall - 0.1));
      crown.position.y = tall;
      marks.forEach((plate, i) => (plate.visible = HEIGHTS[i] + 4 < tall));
      solid.tall = tall;
    };
    grow();
    // La nacelle : huit sièges tournés vers l'extérieur.
    const car = group(moving, x, 1.4, z);
    put(car, ring(2.2, 0.28, 40), gold(), [0, 0, 0]);
    put(car, ring(2.2, 0.14, 40), steel, [0, 1.5, 0]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      beam(car, [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], [Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2], 0.12, chrome(), 8);
    }
    const front = Math.atan2(-z, -x); // le siège du promeneur regarde vers le parc
    const places = Array.from({ length: 8 }, (_, i) => {
      const a = front + (i / 8) * Math.PI * 2;
      const ry = Math.atan2(Math.cos(a), Math.sin(a));
      const chair = group(car, Math.cos(a) * 2.75, 0, Math.sin(a) * 2.75, ry);
      put(chair, box(0.85, 0.14, 0.65), paint(COLORS[i % 6]), [0, 0.1, 0]);
      put(chair, box(0.85, 1.25, 0.14), paint(COLORS[i % 6]), [0, 0.75, -0.36]);
      for (const s of [-0.34, 0.34]) beam(chair, [s, 1.3, -0.28], [s, 0.6, 0.22], 0.04, chrome(), 6);
      bake(chair);
      return { chair, ry };
    });
    bake(car);
    const riders = places.map(({ chair }, i) => {
      const g = group(chair);
      if (i) seated(g, 0, 0.22, 0, 0, i % 2 ? -2.7 : -0.8);
      return bake(g);
    });
    const seat = new THREE.Group();
    seat.position.set(0, -0.28, 0.02);
    places[0].chair.add(seat);
    let y = 1.4, v = 0, phase = 'wait', clock = 3, notch = 0, hops = 0;
    const ride = {
      id: 'chute', name: 'Tour de chute', pose: 'sit', seat, distance: 12, eyeHeight: 1.5, boost: true,
      spot: { x: x - (x / Math.hypot(x, z)) * 7.6, z: z - (z / Math.hypot(x, z)) * 7.6 }, centre: new THREE.Vector3(x, 0, z),
      places: 1, placeName: 'Siège', actName: 'Lever les bras',
      size: { title: 'Hauteur', names: HEIGHTS.map((h) => `${h} m`), at: 2 },
      starts: true,
      board() { y = 1.4; v = 0; phase = 'wait'; clock = 2.5; riders[0].visible = false; return 0; },
      place() {},
      leave() { riders[0].visible = true; },
      rehide() { riders[0].visible = false; },
      second() {
        const seat2 = new THREE.Group();
        seat2.position.copy(seat.position);
        return {
          seat: seat2,
          board() { riders[1].visible = false; places[1].chair.add(seat2); },
          leave() { seat2.removeFromParent(); riders[1].visible = true; },
          rehide() { riders[1].visible = false; },
        };
      },
      act(rider) { rider.cheer(); sound.voice('ouais'); },
    };
    ride.lift = {
      climb: 0,
      get name() { return ride.size.names[ride.size.at]; },
      next() { ride.size.at = (ride.size.at + 1) % HEIGHTS.length; },
    };
    rides.push(ride);
    solids.push(solid);
    updaters.push((dt, time, on) => {
      const mine = on.has(ride);
      const rate = mine ? ride.rate : 0.8;
      const top = HEIGHTS[mine ? ride.size.at : 2];
      // La tour grandit (ou rétrécit) jusqu'à la taille voulue, sans passer sous la nacelle.
      const want = Math.max(sizeFor(top), sizeFor(y - 2));
      if (tall !== want) {
        const stretch = Math.max(12, Math.abs(want - tall) * 1.2) * dt;
        tall += THREE.MathUtils.clamp(want - tall, -stretch, stretch);
        grow();
      }
      const before = y;
      if (phase === 'wait') {
        if (!(mine && ride.waiting)) clock -= dt;
        if (clock <= 0) phase = 'up';
      } else if (phase === 'up') {
        // Plus c'est haut, plus le treuil va vite ; et l'on n'arrive jamais avant la tour.
        y = Math.max(y, Math.min(top, tall - 4, y + Math.max(2.8 * Math.max(0.6, rate), top / 14) * dt));
        if (y > top + 0.5) { phase = 'drop'; v = 0; }
        else if (y >= top - 0.01) { phase = 'top'; clock = mine && ride.surprise ? 1 + Math.random() * 7 : 2.6; }
      } else if (phase === 'hold') {
        // Un palier : on reste suspendu une seconde avant de repartir.
        if ((clock -= dt) <= 0) (phase = 'drop'), (v = 0), mine && sound.hiss(0.6, { freq: 1800, to: 300, q: 0.8, gain: 0.25 });
      } else if (phase === 'bounce') {
        v -= 16 * dt;
        y = Math.max(1.4, y + v * dt);
        if (v < 0) phase = 'drop';
      } else if (phase === 'top') {
        if (top > y + 0.5) phase = 'up';
        const before = Math.ceil(clock);
        clock -= dt;
        if (mine && !ride.surprise && Math.ceil(clock) < before && clock > 0) sound.tone(660, 0.12, { gain: 0.12 });
        if (clock <= 0) {
          phase = 'drop';
          v = 0;
          notch = y - Math.max(5, top / 4);
          hops = 2;
          if (mine) (sound.hiss(1.4, { freq: 1800, to: 250, q: 0.8, gain: 0.3 }), sound.thrill(-1, 30, true));
        }
      } else {
        // Chute libre, puis les freins sur le dernier quart.
        const brakeAt = Math.max(9, top * 0.28), style = mine ? ride.fall ?? 0 : 0;
        if (style === 4) v = Math.max(y > 6 ? -5 : -1.5, v - 9 * dt); // au ralenti : on plane
        else if (y > brakeAt) v = Math.max(-30 - Math.max(0, top - 60) / 8, v - 22 * dt);
        else v = Math.min(-1.2, v + ((v * v) / (2 * Math.max(0.6, y - 1.4))) * dt);
        y += v * dt;
        if (style === 2 && y <= notch && y > 6) {
          phase = 'hold';
          clock = 1.1;
          notch = y - Math.max(5, top / 4);
          v = 0;
          if (mine) sound.clack();
        } else if (y <= 1.45 && style === 3 && hops > 0) {
          // On remonte d'un coup, deux fois de suite, de moins en moins haut.
          y = 1.45;
          v = Math.sqrt(2 * 16 * Math.max(6, top * (hops === 2 ? 0.42 : 0.18)));
          hops--;
          phase = 'bounce';
          if (mine) (sound.boing(), sound.voice('youhou'));
        } else if (y <= 1.45) {
          y = 1.4;
          v = 0;
          phase = 'wait';
          clock = 3.5;
          if (mine) sound.boing();
        }
      }
      car.position.y = y;
      ride.lift.climb = y - before;
    });
    signpost(root, still, ride.spot.x + 3, ride.spot.z + 1, 'Tour de chute', '#e2475f', Math.atan2(-x, -z));
  }

  // ---------- La pieuvre ----------
  {
    const from = mark();
    const { x, z } = OCTOPUS;
    const skin = paint('#8b4fc4', { rough: 0.35 });
    const REACH = [5.5, 6.5, 8.5, 10.5, 12.5];
    put(still, cyl(3.4, 3.8, 0.8, 40), paint('#12b5a5'), [x, 0.4, z]);
    put(still, cyl(1.3, 1.6, 2.6, 24), skin, [x, 2.1, z]);
    const spinner = group(moving, x, 0, z);
    const head = group(spinner, 0, 0, 0);
    put(head, ball(2.3, 28, 20), skin, [0, 5.1, 0], null, [1, 1.15, 1]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const face = group(head, 0, 0, 0, a);
      for (const s of [-0.62, 0.62]) {
        put(face, ball(0.46, 16, 12), white(), [s, 5.45, 2.02]);
        put(face, ball(0.22, 12, 10), dark(), [s, 5.4, 2.44]);
        put(face, ball(0.07, 8, 6), white(), [s + 0.07, 5.5, 2.64]);
      }
      put(face, new THREE.TorusGeometry(0.55, 0.11, 8, 20, Math.PI), paint('#ff7ab8'), [0, 4.55, 2.16], [0, 0, Math.PI]);
    }
    put(head, cone(0.7, 1, 20), gold(), [0, 8.1, 0]);
    bake(head);
    const seat = new THREE.Group();
    const arms = [], pods = [], riders = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const turn = group(spinner, 0, 3.2, 0, a);
      const lever = group(turn);
      const limb = group(lever);
      // Un bras d'une unité de long, étiré ensuite à la taille voulue, avec ses ventouses.
      put(limb, cyl(0.26, 0.42, 1, 12).rotateZ(-Math.PI / 2), skin, [0.5, 0, 0]);
      for (let k = 1; k < 8; k++) put(limb, ball(0.5, 8, 6), paint('#ffb7e0'), [k / 8, -0.28 + k * 0.012, 0], null, [0.035, 0.3, 0.3]);
      bake(limb);
      arms.push({ lever, limb, a });
      const pod = group(spinner);
      const color = paint(COLORS[i], { rough: 0.25, side: THREE.DoubleSide });
      const shell = [[0.01, -0.5], [0.75, -0.42], [1.12, 0.05], [1.18, 0.45], [1.05, 0.48], [0.95, 0.08], [0.01, -0.3]].map(([px, py]) => new THREE.Vector2(px, py));
      put(pod, new THREE.LatheGeometry(shell, 28), color, [0, 0, 0]);
      put(pod, ring(1.12, 0.07, 32), white(), [0, 0.47, 0]);
      put(pod, box(1.5, 0.12, 0.55), dark(), [0, -0.05, -0.45]);
      put(pod, cyl(0.09, 0.09, 0.5, 8), chrome(), [0, -0.66, 0]);
      bake(pod);
      const rider = group(pod);
      seated(rider, 0, 0.02, -0.4, 0, i % 2 ? -0.9 : -2.6);
      riders.push(bake(rider));
      pods.push(pod);
    }
    pods[0].add(seat);
    seat.position.set(0, -0.45, -0.4);
    let speed = 0.25, spin = 0, turned = 0, extra = 0, reach = REACH[1], swell = 0, hand = 0;
    const away = new THREE.Vector2(-x, -z).normalize();
    const ride = {
      id: 'pieuvre', name: 'La pieuvre', pose: 'sit', seat, distance: 9, boost: true, eyeHeight: 1.5,
      spot: { x: x + away.x * 14.6, z: z + away.y * 14.6 }, centre: new THREE.Vector3(x, 0, z),
      places: 1, placeName: 'Nacelle', actName: 'Faire tourner la nacelle',
      size: { title: 'Taille', names: ['mini', 'petite', 'moyenne', 'géante', 'colossale'], at: 2 },
      board() { riders[0].visible = false; return 0; },
      place() {},
      leave() { riders[0].visible = true; },
      rehide() { riders[0].visible = false; },
      second() {
        const seat2 = new THREE.Group();
        seat2.position.copy(seat.position);
        return {
          seat: seat2,
          board() { riders[1].visible = false; pods[1].add(seat2); },
          leave() { seat2.removeFromParent(); riders[1].visible = true; },
          rehide() { riders[1].visible = false; },
        };
      },
      act() { extra = 7; sound.boing(); },
    };
    rides.push(ride);
    solids.push({ x, z, r: 12.6 });
    updaters.push((dt, time, on) => {
      const mine = on.has(ride);
      speed = ease(speed, mine ? (on.get(ride).boost ? 1.35 : 0.8) * ride.rate : 0.25, dt, 0.5);
      reach = ease(reach, REACH[mine ? ride.size.at : 2], dt, 1.2);
      swell = ease(swell, mine ? [0.14, 0.2, 0.28, 0.36, 0.44][ride.size.at] : 0.12, dt, 0.5);
      extra *= Math.exp(-0.45 * dt);
      spin = ease(spin, speed * 0.8 + extra, dt, 2);
      const stick = mine && ride.manual ? on.get(ride).main : null;
      hand = ease(hand, stick ? stick.y * 0.55 : 0, dt, 2.2);
      turned += (spin + (stick ? stick.x * 5 : 0)) * dt;
      spinner.rotation.y += speed * 0.55 * dt;
      arms.forEach(({ lever, limb, a }, i) => {
        const dance = mine ? ride.dance ?? 0 : 0;
        const wave = dance === 3 ? 1.5 * Math.sin(time * 1.9 + (i * Math.PI * 2) / arms.length) // la vague court d'un bras à l'autre
          : dance === 4 ? 1.8 * Math.sin(time * 0.75) // tous les bras montent et descendent ensemble
          : Math.sin(time * (0.7 + speed * 0.6) + i * 2.1);
        const lift = !i && mine && ride.manual ? 0.04 + hand : 0.04 + swell * wave;
        lever.rotation.z = lift;
        limb.scale.x = reach;
        pods[i].position.set(Math.cos(a) * Math.cos(lift) * reach, 3.2 + Math.sin(lift) * reach + 0.55, -Math.sin(a) * Math.cos(lift) * reach);
        pods[i].rotation.y = i ? time * (0.3 + speed) + i : turned + (dance === 2 ? time * 4.5 : 0);
      });
    });
    fence(still, x, z, 13.2, Math.atan2(away.y, away.x), '#12b5a5');
    raise(ride, from, { x, z, r: 13.6, color: '#12b5a5' });
    signpost(root, still, ride.spot.x - away.y * 3, ride.spot.z + away.x * 3, 'La pieuvre', '#8b4fc4', Math.atan2(away.x, away.y));
  }

  // ---------- Le petit grand huit de la mine ----------
  {
    const from = mark();
    const { x, z } = COASTER;
    // La piste, vue du dessus puis en hauteur : [écart en x, hauteur, écart en z].
    const POINTS = [
      [-20, 1.5, -13], [-4, 1.5, -14], [12, 1.5, -14], [25, 3, -13.5], [33, 8, -9], [35, 14, -1], [33, 15.5, 6],
      [27, 9, 12], [18, 2.5, 14.5], [8, 7, 10], [-1, 9.5, 2], [-9, 4, 6], [-17, 2.5, 13], [-27, 8, 13], [-34, 4, 6], [-35, 7, -4], [-30, 3, -11],
    ].map(([px, py, pz]) => new THREE.Vector3(x + px, py, z + pz));
    const curve = new THREE.CatmullRomCurve3(POINTS, true, 'centripetal');
    curve.arcLengthDivisions = 1200;
    const length = curve.getLength();
    const SAMPLES = 420, up = new THREE.Vector3(0, 1, 0);
    const TOP = 15.5;
    const speedAt = (y) => Math.sqrt(12 + 2 * 9.8 * Math.max(0, TOP - y) * 0.62);
    // Le repère de la voie en chaque point, incliné dans les virages.
    const frames = Array.from({ length: SAMPLES }, (_, i) => {
      const u = i / SAMPLES;
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const heading = (k) => { const d = curve.getTangentAt((k + 1) % 1); return Math.atan2(d.x, d.z); };
      const bend = Math.atan2(Math.sin(heading(u + 0.01) - heading(u - 0.01)), Math.cos(heading(u + 0.01) - heading(u - 0.01))) / (0.02 * length);
      const roll = THREE.MathUtils.clamp(-bend * speedAt(p.y) ** 2 / 9.8 * 0.55, -0.6, 0.6);
      const side = new THREE.Vector3().crossVectors(up, t).normalize();
      const normal = new THREE.Vector3().crossVectors(t, side).normalize();
      side.applyAxisAngle(t, roll);
      normal.applyAxisAngle(t, roll);
      return { p, t, side, normal };
    });
    const rail = paint('#e2475f', { rough: 0.25, metal: 0.6 }), wood = paint('#8a5a30', { rough: 0.9 });
    for (const s of [-0.55, 0.55]) {
      const line = new THREE.CatmullRomCurve3(frames.map((f) => f.p.clone().addScaledVector(f.side, s)), true);
      put(still, new THREE.TubeGeometry(line, 520, 0.085, 6, true), rail, [0, 0, 0]);
    }
    const spine = new THREE.CatmullRomCurve3(frames.map((f) => f.p.clone().addScaledVector(f.normal, -0.32)), true);
    put(still, new THREE.TubeGeometry(spine, 420, 0.17, 7, true), paint('#5a3a22', { rough: 0.8 }), [0, 0, 0]);
    const basis = new THREE.Matrix4();
    for (let i = 0; i < SAMPLES; i += 3) {
      const f = frames[i];
      const plank = put(still, box(1.45, 0.08, 0.28), wood, f.p.clone().addScaledVector(f.normal, -0.14).toArray());
      plank.quaternion.setFromRotationMatrix(basis.makeBasis(f.side, f.normal, f.t));
    }
    // Les chevalets de bois qui portent la voie.
    for (let i = 0; i < SAMPLES; i += 13) {
      const f = frames[i];
      if (f.p.y < 2.2) continue;
      for (const s of [-1, 1]) {
        const top = f.p.clone().addScaledVector(f.side, s * 0.5);
        beam(still, [top.x + f.side.x * s * f.p.y * 0.09, 0, top.z + f.side.z * s * f.p.y * 0.09], [top.x, top.y - 0.3, top.z], 0.12, wood, 7);
      }
      for (let h = 3; h < f.p.y - 1; h += 3.4) {
        beam(still, [f.p.x - f.side.x * (0.6 + (f.p.y - h) * 0.08), h, f.p.z - f.side.z * (0.6 + (f.p.y - h) * 0.08)], [f.p.x + f.side.x * (0.6 + (f.p.y - h) * 0.08), h, f.p.z + f.side.z * (0.6 + (f.p.y - h) * 0.08)], 0.08, wood, 6);
      }
    }
    // Le quai.
    put(still, box(24, 0.9, 2.6), paint('#c98a50', { rough: 0.8 }), [x - 6, 0.45, z - 16.4]);
    for (let i = 0; i <= 6; i++) beam(still, [x - 17 + i * 3.7, 0.9, z - 17.4], [x - 17 + i * 3.7, 4.2, z - 17.4], 0.09, wood, 7);
    put(still, box(24.6, 0.25, 3.4), cloth('#e2a13f', '#fff4e4', 24), [x - 6, 4.35, z - 16.6]);
    const title = board('La mine d’or', '#8a5a30', 8, 1.8);
    title.position.set(x - 6, 5.6, z - 17.9);
    title.rotation.y = Math.PI;
    root.add(title);
    for (const p of swag([x - 18, 4.1, z - 18.2], [x + 6, 4.1, z - 18.2], 30, 0.25)) bulbs.push(p);

    // Le train : trois wagons, trois décors au choix.
    const LOOKS = [
      { name: 'wagons de mine', body: '#8a5a30', trim: '#4a4650', nose: null },
      { name: 'dragon', body: '#2fbf6a', trim: '#ffc531', nose: 'dragon' },
      { name: 'fusée', body: '#e2e6f0', trim: '#e2475f', nose: 'rocket' },
      { name: 'requin', body: '#5b86a8', trim: '#dfe8ee', nose: 'shark' },
      { name: 'citrouille', body: '#ff8a1f', trim: '#3f8a3a', nose: 'pumpkin' },
    ];
    const train = [0, 1, 2].map((n) => {
      const g = group(moving);
      const looks = LOOKS.map((look, i) => {
        const shape = group(g);
        const body = paint(look.body, { rough: 0.3, metal: 0.3 }), trim = paint(look.trim, { rough: 0.3, metal: 0.5 });
        put(shape, box(1.35, 0.55, 1.75, 0.18), body, [0, 0.45, 0]);
        put(shape, box(1.45, 0.14, 1.85, 0.06), trim, [0, 0.76, 0]);
        put(shape, box(1.2, 0.6, 0.18, 0.08), body, [0, 0.95, -0.72]);
        for (const s of [-0.6, 0.6]) for (const d of [-0.62, 0.62]) put(shape, cyl(0.2, 0.2, 0.14, 14).rotateZ(Math.PI / 2), dark(), [s, 0.16, d]);
        if (!n && look.nose === 'dragon') {
          put(shape, ball(0.5, 18, 14), body, [0, 0.95, 1.2], null, [0.85, 0.8, 1.1]);
          for (const s of [-0.24, 0.24]) {
            put(shape, ball(0.13, 10, 8), white(), [s, 1.25, 1.45]);
            put(shape, ball(0.06, 8, 6), dark(), [s, 1.25, 1.57]);
            put(shape, cone(0.1, 0.45, 8), trim, [s, 1.45, 0.98], [-0.5, 0, 0]);
          }
        } else if (!n && look.nose === 'rocket') {
          put(shape, cone(0.62, 1.1, 20), trim, [0, 0.6, 1.4], [Math.PI / 2, 0, 0]);
          put(shape, ball(0.14, 10, 8), glow('#8fe0ff', 1, 2.4), [0, 1, 0.9]);
        } else if (!n && look.nose === 'shark') {
          put(shape, ball(0.55, 18, 14), body, [0, 0.85, 1.05], null, [0.9, 0.75, 1.3]);
          put(shape, cone(0.22, 0.8, 4), body, [0, 1.5, 0.55], [-0.5, 0, 0]);
          put(shape, box(0.8, 0.16, 0.5, 0.06), white(), [0, 0.58, 1.32]);
          for (let t = -3; t <= 3; t++) put(shape, cone(0.055, 0.15, 6), white(), [t * 0.11, 0.73, 1.56], [Math.PI, 0, 0]);
          for (const s of [-0.3, 0.3]) put(shape, ball(0.08, 8, 6), dark(), [s, 1.05, 1.52]);
        } else if (!n && look.nose === 'pumpkin') {
          put(shape, ball(0.55, 20, 16), body, [0, 0.95, 1.15], null, [1.1, 0.9, 1]);
          put(shape, cyl(0.07, 0.11, 0.3, 8), trim, [0, 1.55, 1.15]);
          for (const s of [-0.22, 0.22]) put(shape, cone(0.12, 0.2, 3), glow('#ffd23f', 1.4, 2.8), [s, 1.1, 1.64]);
          put(shape, box(0.42, 0.09, 0.06), glow('#ffd23f', 1.4, 2.8), [0, 0.78, 1.66]);
        } else if (!n) {
          put(shape, ball(0.2, 12, 10), glow('#ffe9a8', 1, 2.4), [0, 0.75, 0.98]);
        }
        bake(shape);
        shape.visible = i === 0;
        return shape;
      });
      const riders = group(g);
      for (const s of [-0.32, 0.32]) if (n || s > 0) seated(riders, s, 0.82, -0.3, 0, n % 2 ? -2.7 : -0.9);
      bake(riders);
      return { g, looks, riders };
    });
    const seat = new THREE.Group();
    seat.position.set(-0.32, 0.36, -0.3);
    train[0].g.add(seat);

    // Une seconde branche : elle s'écarte, plonge vers une grotte aux cristaux puis rejoint la voie.
    const FROM = 0.47, TO = 0.8;
    const centre = new THREE.Vector3(x, 0, z);
    const branch = frames.map((f, i) => {
      const u = i / SAMPLES;
      if (u <= FROM || u >= TO) return f;
      const k = Math.sin((Math.PI * (u - FROM)) / (TO - FROM)) ** 2;
      const out = centre.clone().sub(f.p).setY(0).normalize();
      const p = f.p.clone().addScaledVector(out, 6.5 * k);
      p.y = Math.max(1.4, p.y + 4.5 * k * Math.sin((u - FROM) * 34));
      return { p, t: f.t, side: f.side, normal: f.normal };
    });
    {
      const first = Math.floor(FROM * SAMPLES), last = Math.ceil(TO * SAMPLES);
      const part = branch.slice(first, last + 1);
      for (const s of [-0.55, 0.55]) put(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(part.map((f) => f.p.clone().addScaledVector(f.side, s))), part.length * 2, 0.085, 6), paint('#3fbf8f', { rough: 0.25, metal: 0.6 }), [0, 0, 0]);
      for (let i = 4; i < part.length - 3; i += 8) {
        const p = part[i].p;
        if (p.y > 2.4) beam(still, [p.x, 0, p.z], [p.x, p.y - 0.35, p.z], 0.13, wood, 7);
      }
      const cave = part[Math.floor(part.length / 2)], yaw = Math.atan2(cave.t.x, cave.t.z);
      const rock = paint('#6a5a52', { rough: 1 });
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        put(still, new THREE.DodecahedronGeometry(1.15), rock, [cave.p.x + Math.cos(yaw) * Math.cos(a) * 2.7, cave.p.y - 0.4 + Math.sin(a) * 3, cave.p.z - Math.sin(yaw) * Math.cos(a) * 2.7], [a, a * 2, 0]);
        if (i % 2) put(still, cone(0.18, 0.8, 5), glow(i % 4 === 1 ? '#7ff0ff' : '#ff8ae0', 1.3, 2.8), [cave.p.x + Math.cos(yaw) * Math.cos(a) * 1.9, cave.p.y - 0.4 + Math.sin(a) * 2.2, cave.p.z - Math.sin(yaw) * Math.cos(a) * 1.9], [Math.PI, 0, Math.cos(a)]);
      }
    }
    let way = 0;

    // Le décor au bord de la voie, au choix : des filons d'or, des cristaux ou des coulées de lave.
    const DECORS = ['or', 'cristaux', 'lave', 'glace', 'champignons'].map((kind, k) => {
      const g = group(moving);
      g.visible = k === 0;
      const rock = paint(kind === 'lave' ? '#2b2024' : kind === 'glace' ? '#dbefff' : kind === 'champignons' ? '#3d5a3a' : '#6a5a52', { rough: 1 });
      for (let i = 6; i < SAMPLES; i += 13) {
        const u = i / SAMPLES;
        if (u < 0.13) continue; // la gare reste dégagée
        const { p, side } = frames[i];
        const s = i % 2 ? 1 : -1;
        const q = new THREE.Vector3(p.x + side.x * s * 2.4, 0, p.z + side.z * s * 2.4);
        if (frames.some((f) => (f.p.x - q.x) ** 2 + (f.p.z - q.z) ** 2 < 2.6 && f.p.y < 2.5)) continue;
        put(g, new THREE.DodecahedronGeometry(0.9), rock, [q.x, 0.35, q.z], [i, i * 2, 0]);
        if (kind === 'or') {
          for (let n = 0; n < 6; n++) put(g, new THREE.DodecahedronGeometry(0.22 + (n % 3) * 0.07), glow('#ffc531', 0.9, 2.2), [q.x + Math.cos(n * 2.1) * 0.7, 0.3 + (n % 3) * 0.45, q.z + Math.sin(n * 2.1) * 0.7], [n, i, 0]);
        } else if (kind === 'cristaux') {
          const hue = ['#7ff0ff', '#ff8ae0', '#9dff8a', '#c3a0ff'][i % 4];
          for (let n = 0; n < 5; n++) put(g, cone(0.24, 1.2 + (n % 3) * 0.6, 5), glow(hue, 1.2, 2.6), [q.x + Math.cos(n * 1.3) * 0.55, 0.9 + (n % 3) * 0.3, q.z + Math.sin(n * 1.3) * 0.55], [Math.sin(n) * 0.45, 0, Math.cos(n) * 0.45]);
        } else if (kind === 'glace') {
          for (let n = 0; n < 7; n++) put(g, cone(0.2 + (n % 3) * 0.06, 0.9 + (n % 4) * 0.55, 6), glow(n % 3 ? '#bfe8ff' : '#ffffff', 0.55, 1.8), [q.x + Math.cos(n * 0.9) * 0.75, 0.75 + (n % 4) * 0.27, q.z + Math.sin(n * 0.9) * 0.75]);
          put(g, ball(0.5, 12, 10), glow('#eaf8ff', 0.4, 1.2), [q.x, 0.9, q.z], null, [1.3, 0.6, 1.3]);
        } else if (kind === 'champignons') {
          const cap = ['#ff5a7a', '#ffb02a', '#b07cff', '#5fd0ff'][i % 4];
          for (let n = 0; n < 3; n++) {
            const x0 = q.x + Math.cos(n * 2.3) * 0.75, z0 = q.z + Math.sin(n * 2.3) * 0.75, tall = 0.9 + n * 0.75;
            put(g, cyl(0.13, 0.2, tall, 8), glow('#fff2d8', 0.25, 0.9), [x0, 0.35 + tall / 2, z0]);
            put(g, ball(0.42 + n * 0.14, 14, 10), glow(cap, 0.8, 2.2), [x0, 0.4 + tall, z0], null, [1, 0.55, 1]);
          }
        } else {
          put(g, cyl(1.35, 1.35, 0.1, 18), glow('#ff5a1f', 1.3, 2.6), [q.x, 0.14, q.z]);
          put(g, cyl(0.7, 0.7, 0.12, 14), glow('#ffd23f', 1.4, 2.8), [q.x + 0.2, 0.16, q.z - 0.1]);
          for (let n = 0; n < 4; n++) put(g, ball(0.14 + (n % 2) * 0.08, 8, 6), glow('#ff8a1f', 1.6, 3), [q.x + Math.cos(n * 1.7) * 0.8, 0.9 + n * 0.35, q.z + Math.sin(n * 1.7) * 0.8]);
        }
      }
      return g;
    });

    const STATION = 0.052; // position du quai le long de la piste
    let s = STATION * length, pause = 2;
    const place = (n) => {
      const d = (((s - n * 2.15) % length) + length) % length;
      const k = (d / length) * SAMPLES, i = Math.floor(k) % SAMPLES, j = (i + 1) % SAMPLES, m = k - Math.floor(k);
      const lane = way ? branch : frames;
      const a = lane[i], b = lane[j];
      const g = train[n].g;
      g.position.lerpVectors(a.p, b.p, m);
      g.quaternion.setFromRotationMatrix(basis.makeBasis(
        tmp.copy(a.side).lerp(b.side, m).normalize().clone(), a.normal.clone().lerp(b.normal, m).normalize(), a.t.clone().lerp(b.t, m).normalize(),
      ));
    };
    const ride = {
      tip: 'Avant la grotte, poussez le manche à droite pour prendre l’autre voie.',
      id: 'mine', name: 'Grand huit de la mine', pose: 'sit', seat, distance: 9, boost: true, eyeHeight: 1.45, eyeAhead: 0.3, roll: 1,
      spot: { x: x - 6, z: z - 19.8 },
      places: 1, placeName: 'Wagon', actName: 'Lever les bras',
      size: { title: 'Train', names: LOOKS.map((l) => l.name), at: 0, set: (i) => train.forEach((car) => car.looks.forEach((shape, k) => { shape.visible = k === i; })) },
      starts: true,
      board() { s = STATION * length; pause = 1.6; return 0; },
      place() {},
      leave() {},
      // Le voisin de banquette cède sa place au second joueur.
      second() {
        const seat2 = new THREE.Group();
        seat2.position.set(0.32, 0.36, -0.3);
        return {
          seat: seat2,
          board() { train[0].riders.visible = false; train[0].g.add(seat2); },
          leave() { seat2.removeFromParent(); train[0].riders.visible = true; },
          rehide() { train[0].riders.visible = false; },
        };
      },
      act(rider) { rider.cheer(); sound.voice('youhou'); },
    };
    ride.options = [{
      id: 'decor', title: 'Décor', names: ['filons d’or', 'cristaux', 'lave', 'grotte de glace', 'champignons géants'], at: 0, usual: 0,
      set: (i) => { DECORS.forEach((g, k) => (g.visible = k === i)); applyStyle(DECORS[i]); },
    }];
    rides.push(ride);
    solids.push({ x, z: z + 1, hw: 37.5, hd: 17 }, { x: x - 6, z: z - 16.4, hw: 12.4, hd: 1.5 });
    updaters.push((dt, time, on) => {
      const mine = on.has(ride);
      const u = s / length;
      const at = frames[Math.floor(u * SAMPLES) % SAMPLES].p;
      // Au quai, on roule au pas ; dans la grande montée, la chaîne tire ; ensuite, la pente décide.
      const station = u > 0.005 && u < 0.11, lift = u > 0.14 && u < 0.34;
      const speed = (station ? 3.2 : lift ? 4.6 : speedAt(at.y)) * (mine ? 0.45 + 0.55 * ride.rate : 0.8);
      if (pause > 0) {
        if (!(mine && ride.waiting)) pause -= dt;
      } else {
        const before = u;
        s = (s + speed * dt) % length;
        if (before < STATION && s / length >= STATION) pause = mine ? 0.8 : 3;
        if (mine && before < 0.35 && s / length >= 0.35) sound.tone(200, 1.2, { type: 'sine', gain: 0.07, to: 520 });
        // À l'aiguillage, le manche décide ; sinon les trains alternent.
        if (before < FROM - 0.005 && s / length >= FROM - 0.005) {
          const hand = mine ? on.get(ride).main?.x ?? 0 : 0;
          way = hand > 0.4 ? 1 : hand < -0.4 ? 0 : mine ? ride.way ?? 0 : (way + 1) % 2;
          ride.way = null;
          if (mine) sound.clack();
        }
      }
      for (let n = 0; n < train.length; n++) place(n);
      // La pente, deux mètres devant : dans les grandes descentes, on crie.
      if (mine && pause <= 0) sound.thrill((frames[Math.floor((((s + 2) % length) / length) * SAMPLES) % SAMPLES].p.y - at.y) / 2, speed);
    });
    raise(ride, from, { x, z: z - 1, w: 78, d: 40, color: '#8a5a30' });
    signpost(root, still, x - 0.5, z - 20.6, 'La mine d’or', '#8a5a30', Math.PI);
  }

  lamps(still, bulbs);
  bakeByArea(still);
  return {
    rides,
    solids,
    update(dt, time, on) {
      for (const ride of rides) ride.lift?.update?.(dt, on.has(ride));
      for (const run of updaters) run(dt, time, on);
    },
  };
}
