// Les attractions où l'on monte : grande roue, carrousel, chaises volantes, tasses, bateau pirate,
// toboggan géant et autos tamponneuses.
import { chasing } from '../fx/common.js';
import { THREE, settings, mat, canvasTexture, applyStyle } from '../core.js';
import { ATTRACTIONS, CAROUSEL, WHEELS } from '../layout.js';
import { Horse } from '../horse.js';
import { addHull } from '../boats/hull.js';
import { sound } from '../audio.js';
import { paint, glow, cloth, box, cyl, ball, cone, ring, put, group, beam, bake, board, lamps, swag, bakeByArea } from './kit.js';
import { Visitor } from './crowd.js';
import { lifter, sized } from './lift.js';
import { THINGS, furnish } from './etages.js';

const COLORS = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#8b4fc4', '#ff7ab8'];
const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 });
const white = () => paint('#fff7ef', { rough: 0.45 });
const dark = () => paint('#33294a', { rough: 0.6 });
const rubber = () => paint('#1c1a22', { rough: 0.9 });
const chrome = () => paint('#d5dae4', { rough: 0.2, metal: 0.85 });
const red = () => paint('#e2475f', { rough: 0.4 });
const ease = (from, to, dt, rate) => from + (to - from) * Math.min(1, dt * rate);
const rand = (a, b) => a + Math.random() * (b - a);

// Un visiteur assis : les jambes vers l'avant, les bras parfois en l'air.
export function seated(parent, x, seatY, z, ry = 0, arms = -0.7) {
  const v = new Visitor(parent, { scale: 1 });
  v.group.position.set(x, seatY - 0.76, z);
  v.group.rotation.y = ry;
  v.legs.forEach((leg) => (leg.rotation.x = -1.45));
  v.arms.forEach((arm, i) => arm.rotation.set(arms, 0, (i ? 1 : -1) * 0.12));
  return v;
}

// Une clôture basse tout autour, ouverte d'un côté.
export function fence(parent, x, z, radius, gap, color) {
  const posts = Math.round(radius * 4);
  let last = null;
  for (let i = 0; i <= posts; i++) {
    const a = (i / posts) * Math.PI * 2;
    const open = Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.32;
    const p = [x + Math.cos(a) * radius, 0, z + Math.sin(a) * radius];
    if (!open) {
      put(parent, cyl(0.06, 0.07, 0.95, 8), white(), [p[0], 0.47, p[2]]);
      put(parent, ball(0.1, 8, 6), paint(color), [p[0], 0.98, p[2]]);
      if (last) beam(parent, [last[0], 0.82, last[2]], [p[0], 0.82, p[2]], 0.04, paint(color), 6);
    }
    last = open ? null : p;
  }
}

// L'enseigne d'une attraction : mât, panneau à sa lettre et arceau de néon aux ampoules courantes.
export function signpost(root, still, x, z, name, color, facing) {
  put(still, cyl(0.1, 0.12, 3.2, 8), dark(), [x, 1.6, z]);
  const plate = board(name, color, 4.2, 1.18);
  plate.position.set(x, 3.72, z);
  plate.rotation.y = facing;
  const back = plate.clone();
  back.rotation.set(0, facing + Math.PI, 0);
  plate.translateZ(0.03);
  back.translateZ(0.03);
  root.add(plate, back);
  put(still, new THREE.TorusGeometry(2.25, 0.065, 8, 48, Math.PI), glow(color, 0.3, 2.6), [x, 4.3, z], [0, facing, 0]);
  for (const s of [-1, 1]) put(still, ball(0.16), glow('#fff1a8', 0.5, 2.2), [x + Math.cos(facing) * s * 2.25, 4.3, z - Math.sin(facing) * s * 2.25]);
  const points = [];
  for (let i = 1; i < 16; i++) {
    const a = (i / 16) * Math.PI, u = Math.cos(a) * 2.5;
    points.push([x + Math.cos(facing) * u, 4.3 + Math.sin(a) * 2.5, z - Math.sin(facing) * u]);
  }
  lamps(root, points, ['#fff1a8', '#ff8ab8', '#8fe0ff'], 0.075);
}

// L'essaim de la roue des lucioles : un nuage de points qui ondule autour des nacelles.
const FIREFLIES = [['vertes', '#d8ff5a'], ['dorées', '#ffc531'], ['bleues', '#5fd0ff'], ['roses', '#ff7ad8'], ['multicolores', null]];
function fireflies(root, spec, ride, updaters) {
  const N = 260, home = new Float32Array(N * 3), now = new Float32Array(N * 3), tint = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * (spec.R + 5);
    home.set([spec.x + Math.cos(a) * r, 1 + Math.random() * (spec.R * 2 + 6), spec.z + (Math.random() - 0.5) * 14], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(now, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  const dot = canvasTexture(32, 32, (c) => {
    const glow = c.createRadialGradient(16, 16, 1, 16, 16, 15);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(0.4, 'rgba(255,255,255,0.8)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 32, 32);
  });
  const swarm = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.55, map: dot, vertexColors: true, transparent: true, depthWrite: false }));
  swarm.frustumCulled = false;
  root.add(swarm);
  const paintSwarm = (i) => {
    const c = new THREE.Color();
    for (let n = 0; n < N; n++) c.set(FIREFLIES[i][1] ?? FIREFLIES[n % 4][1]).toArray(tint, n * 3);
    geo.attributes.color.needsUpdate = true;
  };
  paintSwarm(0);
  (ride.options ??= []).push({ id: 'teinte', title: 'Lucioles', names: FIREFLIES.map((f) => f[0]), at: 0, usual: 0, set: paintSwarm });
  updaters.push((dt, t) => {
    for (let i = 0; i < N; i++) {
      now[i * 3] = home[i * 3] + Math.sin(t * 0.7 + i) * 1.3;
      now[i * 3 + 1] = home[i * 3 + 1] + Math.sin(t * 1.1 + i * 2.3) * 0.9 + ride.lift.y;
      now[i * 3 + 2] = home[i * 3 + 2] + Math.cos(t * 0.6 + i * 1.7) * 1.3;
    }
    geo.attributes.position.needsUpdate = true;
  });
}

export function buildAttractions(parent, world, effects) {
  const root = group(parent);
  const still = group(root), moving = group(root);
  const rides = [], solids = [], bulbs = [], updaters = [];
  const look = new THREE.Vector3(), tmp = new THREE.Vector3();
  const seatIn = (object, x = 0, y = 0, z = 0, ry = 0) => group(object, x, y, z, ry);
  // Un repère avant de bâtir un manège ; « raise » fait ensuite monter tout ce qui a été bâti depuis.
  const mark = () => ({ still: still.children.length, moving: moving.children.length, root: root.children.length, bulbs: bulbs.length });
  const raise = (ride, from, shape, more = []) => {
    const fixed = still.children.slice(from.still), others = [...moving.children.slice(from.moving), ...root.children.slice(from.root)];
    const deck = group(root), built = group(deck);
    for (const part of fixed) built.add(part);
    for (const part of others) deck.add(part);
    if (bulbs.length > from.bulbs) lamps(built, bulbs.splice(from.bulbs));
    bake(built);
    ride.lift = lifter(root, shape, [deck, ...more]);
    sized(ride, root);
  };

  // ---------- Les trois grandes roues ----------
  WHEELS.forEach((spec, n) => {
    const wheel = world.wheels[n];
    // Des passagers sur le banc d'en face ; celui du fond reste libre pour le promeneur.
    const riders = wheel.cabins.map(({ cab }, i) => {
      bake(cab);
      const g = group(cab);
      if (i % 3) seated(g, 0.5, -2.79, 0.66, Math.PI, i % 2 ? -0.8 : -2.4);
      if (i % 3 === 2) seated(g, -0.5, -2.79, 0.66, Math.PI, -0.7);
      bake(g);
      return g;
    });
    const seat = new THREE.Group();
    seat.position.set(-0.5, -3.2, -0.66);
    const away = new THREE.Vector2(-spec.x, -spec.z).normalize();
    // Devant une géante, on reste au pied de la nacelle : pas à des dizaines de mètres.
    const reach = Math.min(spec.R * 0.42 + 1.8, 7 + spec.R * 0.08);
    const spot = { x: spec.x + away.x * (reach + 1.7), z: spec.z + away.y * (reach + 1.7) };
    const ride = {
      id: spec.id, name: spec.name, pose: 'sit', seat, distance: 6 + Math.max(spec.R * 0.1, spec.R * 0.3 - 6), eyeHeight: 1.62, eyeAhead: 0.4, swing: 0.5, front: wheel.front, spot,
      places: wheel.cabins.length, placeName: 'Nacelle',
      // On monte dans la nacelle la plus proche du sol.
      board() {
        let best = 0, low = Infinity;
        wheel.cabins.forEach(({ a }, i) => {
          const h = Math.sin(a + wheel.angle);
          if (h < low) (low = h), (best = i);
        });
        this.place(best);
        return best;
      },
      // La nacelle choisie est pour le promeneur seul : rien ne lui bouche le paysage.
      place(i) {
        this.mine = i;
        riders.forEach((g, n) => { g.visible = n !== i; });
        wheel.cabins[i].cab.add(seat);
      },
      leave() { for (const g of riders) g.visible = true; },
      rehide() { riders[this.mine].visible = false; },
      second() {
        const seat2 = new THREE.Group();
        seat2.position.copy(seat.position);
        const base = this;
        let at = 0;
        return {
          seat: seat2,
          board() {
            // La nacelle la plus basse, en dehors de celle de l'autre joueur.
            let low = Infinity;
            wheel.cabins.forEach(({ a }, i) => {
              const h = Math.sin(a + wheel.angle);
              if (i !== base.mine && h < low) (low = h), (at = i);
            });
            riders[at].visible = false;
            wheel.cabins[at].cab.add(seat2);
          },
          leave() { riders[at].visible = true; },
          rehide() { riders[at].visible = false; },
        };
      },
      actName: 'Photo souvenir',
      act(rider, park) { rider.wave(); park.photo(); },
      size: {
        title: 'Lumières', names: ['dorées', 'roses', 'bleues', 'vertes', 'violettes'], at: 0,
        set(i) {
          const pair = chasing(paint(['#fff1a8', '#ff6fb0', '#5fd0ff', '#7dff9a', '#c89bff'][i], { glow: [0.25 + (i ? 0.5 : 0), 2.4], chase: 1 }));
          wheel.bulbs.userData.pair = pair;
          wheel.bulbs.material = pair[settings.style];
        },
      },
    };
    rides.push(ride);
    const k = spec.R / 19, foot = 2 + 9 * k, spread = 1.9 + 1.7 * k;
    ride.lift = lifter(root, { x: spec.x, z: spec.z, ry: wheel.root.rotation.y, w: foot * 2 + 5, d: spread * 2 + 5, color: spec.color, legs: [[-foot * 0.6, 0], [foot * 0.6, 0]], keep: true, span: spec.R * 2 }, [wheel.root]);
    sized(ride, root);
    if (spec.id === 'lucioles') fireflies(root, spec, ride, updaters);
    // Sous la roue, on passe : seuls les pieds et l'estrade d'embarquement sont solides.
    const face = wheel.root.rotation.y, cos = Math.cos(face), sin = Math.sin(face);
    const at = (lx, lz) => ({ x: spec.x + lx * cos + lz * sin, z: spec.z - lx * sin + lz * cos });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) solids.push({ ...at(sx * foot, sz * spread), r: 0.35 + 0.3 * k });
    const wide = 4.6 + 3 * k, deep = 4.2 + 1.4 * k;
    // L'estrade : un pavage de ronds, dont on atteint le dessus par les marches ou d'un saut.
    const nx = Math.ceil((wide - 0.7) / 0.7), nz = Math.ceil((deep - 0.7) / 0.7);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) solids.push({ ...at(-wide / 2 + 0.42 + (i / nx) * (wide - 0.84), -deep / 2 + 0.42 + (j / nz) * (deep - 0.84)), r: 0.42, top: 0.5, step: 0.2 });
    for (let i = 0; i < 3; i++) for (const lx of [-0.9, -0.3, 0.3, 0.9]) solids.push({ ...at(lx, 2.3 + 0.7 * k + i * 0.36), r: 0.3, top: 0.5 - i * 0.14, step: 0.45 });
    // Les roues géantes reçoivent la même estrade que les trois premières.
    if (n > 2) {
      const stand = group(still, spec.x, 0, spec.z, face);
      put(stand, box(wide, 0.5, deep), paint('#9a6434', { rough: 0.85 }), [0, 0.25, 0]);
      for (let i = 0; i < 3; i++) put(stand, box(2.4, 0.16, 0.4), paint('#9a6434', { rough: 0.85 }), [0, 0.42 - i * 0.14, 2.3 + 0.7 * k + i * 0.36]);
    }
    updaters.push((dt, t, on) => { wheel.rate = on.has(ride) ? ride.rate : 1; });
  });

  // ---------- Le carrousel, avec de vrais chevaux de bois ----------
  {
    const from = mark();
    const coats = ['#f7f2ea', '#c98a50', '#f7f2ea', '#6a4a3a', '#f1d9b0'];
    const manes = ['#ff4f8b', '#2a1a10', '#12b5a5', '#e8b54a', '#7c5cd6'];
    const models = coats.map((coat, i) => {
      const h = new Horse({ coat, mane: manes[i], tack: true, blanket: COLORS[i], unicorn: i === 2 });
      h.gait(1.1 + i * 0.4, 1, 0);
      return bake(h.group);
    });
    const seat = new THREE.Group();
    const dress = (horse, look) => {
      horse.clear();
      for (const part of models[look].children) {
        if (!part.isMesh) continue;
        const copy = new THREE.Mesh(part.geometry, part.userData.pair[settings.style]);
        copy.userData.pair = part.userData.pair;
        copy.castShadow = true;
        copy.position.set(0, -1.28, -0.2);
        horse.add(copy);
      }
    };
    world.horses.forEach(({ horse }, i) => dress(horse, i % models.length));
    world.upperHorses.forEach(({ horse }, i) => dress(horse, (i + 2) % models.length));
    let mine = 0, floors = 1;
    let follow = null; // remet le second joueur sur un cheval de l'étage choisi
    const herd = () => (floors > 1 ? world.upperHorses : world.horses);
    seat.userData.seat = true;
    seat.position.set(0, -0.12, -0.2);
    const away = new THREE.Vector2(-CAROUSEL.x, -CAROUSEL.z).normalize();
    const at = new THREE.Vector3();
    const spot = { x: CAROUSEL.x + away.x * 11.2, z: CAROUSEL.z + away.y * 11.2 };
    const carousel = {
      id: 'carrousel', name: 'Carrousel', pose: 'straddle', seat, distance: 7.5, boost: true, spot,
      places: world.horses.length, placeName: 'Cheval',
      place(i) { mine = i % herd().length; herd()[mine].horse.add(seat); },
      leave() { dress(herd()[mine].horse, mine % models.length); },
      // Le cheval d'à côté, sans descendre.
      swap() {
        dress(herd()[mine].horse, mine % models.length);
        this.place(mine + 1);
        dress(herd()[mine].horse, this.size.at);
        herd()[mine].horse.add(seat);
      },
      second() {
        const seat2 = new THREE.Group();
        seat2.position.copy(seat.position);
        seat2.userData.seat = true;
        let at = 0;
        const put2 = (look) => { dress(herd()[at].horse, look); herd()[at].horse.add(seat2); };
        const size = {
          title: 'Monture', names: carousel.size.names, at: 0,
          set(i) { put2(i); },
        };
        return {
          seat: seat2, size,
          board() {
            at = (mine + 1) % herd().length; // le cheval d'à côté
            size.at = at % models.length;
            put2(size.at);
            follow = () => {
              at = (mine + 1) % herd().length;
              put2(size.at);
            };
          },
          swap() {
            dress(herd()[at].horse, at % models.length);
            at = (at + 2) % herd().length;
            put2(size.at);
          },
          leave() { follow = null; seat2.removeFromParent(); dress(herd()[at].horse, at % models.length); },
        };
      },
      actName: 'Sonner la cloche',
      act(rider) { rider.wave(); [12, 9, 12].forEach((n, k) => sound.marimba(n, 0.16, k * 0.14)); },
      size: {
        title: 'Monture', names: ['blanche', 'caramel', 'licorne', 'brune', 'crème'], at: 0,
        set(i) { dress(herd()[mine].horse, i); herd()[mine].horse.add(seat); },
      },
      gestes: {
        up: { label: 'Se mettre debout', run: (g) => { g.rider.move('debout'); sound.voice('youpi'); } },
        down: { label: 'Changer de cheval', run: (g) => { g.riding.swap(); sound.note(7, 0.14); } },
      },
      // La caméra extérieure reste du côté du bord : le mât ne la gêne jamais.
      centre: new THREE.Vector3(CAROUSEL.x, 0, CAROUSEL.z),
      board() {
        let best = 0, near = Infinity;
        herd().forEach((h, i) => {
          h.horse.getWorldPosition(at);
          const d = Math.hypot(at.x - spot.x, at.z - spot.z);
          if (d < near) (near = d), (best = i);
        });
        this.place(best);
        this.size.at = best % models.length;
        return best;
      },
    };
    carousel.options = [{
      id: 'etages', title: 'Étages', names: ['un étage', 'deux étages', 'trois étages', 'quatre étages', 'cinq étages'], at: 0, usual: 0,
      set(i) {
        if (floors === i + 1) return;
        dress(herd()[mine % herd().length].horse, mine % models.length);
        floors = i + 1;
        world.carouselFloors(floors);
        carousel.place(mine);
        dress(herd()[mine].horse, carousel.size.at);
        herd()[mine].horse.add(seat);
        follow?.(); // le second joueur suit à l'étage
      },
    }];
    // Sur l'étage : des objets entre les chevaux et la balustrade.
    const stuff = group(world.carouselDeck);
    const places = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + 0.3 + Math.PI / 8;
      return [Math.cos(a) * 7.55, 7.53, Math.sin(a) * 7.55, Math.PI / 2 - a];
    });
    carousel.options.push({
      id: 'objets', title: 'Sur l’étage', names: THINGS, at: 0, usual: 0,
      set(i) {
        stuff.clear();
        furnish(stuff, i, places);
        if (floors > 2) world.carouselFloors(floors); // les étages copiés reçoivent les mêmes objets
        // Pour les voir, on ouvre l'étage.
        const storeys = carousel.options.find((o) => o.id === 'etages');
        if (i && storeys.at === 0) storeys.set((storeys.at = 1));
      },
    });
    rides.push(carousel);
    updaters.push((dt, t, on) => {
      const rate = on.has(carousel) ? carousel.rate * (on.get(carousel).boost ? 2.6 : 1) : 1;
      world.carouselRate += (rate - world.carouselRate) * Math.min(1, 2.5 * dt);
      // Sans passager, le manège reprend sa forme ordinaire.
      if (!on.has(carousel) && floors > 1) {
        floors = 1;
        world.carouselFloors(1);
        const option = carousel.options.find((o) => o.id === 'etages');
        option.at = 0;
      }
    });
    raise(carousel, from, { x: CAROUSEL.x, z: CAROUSEL.z, r: 9.6, color: '#ff4f8b' }, [world.spin.parent]);
  }

  // ---------- Les chaises volantes ----------
  {
    const { x, z } = ATTRACTIONS.chaises;
    const HEIGHTS = [5, 7, 20, 50, 100, 150, 220];
    put(still, cyl(2.4, 2.8, 0.5, 32), paint('#7c5cd6'), [x, 0.25, z]);
    // Le mât s'allonge avec la hauteur choisie.
    const mast = group(moving, x, 0.4, z);
    put(mast, cyl(0.5, 0.65, 1, 18).translate(0, 0.5, 0), white(), [0, 0, 0]);
    const bands = Array.from({ length: 24 }, () => put(moving, ring(0.66, 0.08, 32), gold(), [x, 1, z]));
    const top = group(moving, x, 0, z);
    put(top, cyl(4.7, 4.7, 0.45, 32), gold(), [0, 6.8, 0]);
    put(top, new THREE.ConeGeometry(5.4, 2.2, 32, 1, true), cloth('#e2475f', '#fff4e4', 20), [0, 8.15, 0]);
    put(top, ball(0.45), gold(), [0, 9.45, 0]);
    const rim = [];
    for (let i = 0; i < 36; i++) rim.push([Math.cos((i / 36) * Math.PI * 2) * 4.85, 6.8, Math.sin((i / 36) * Math.PI * 2) * 4.85]);
    lamps(top, rim);
    bake(top); // avant d'accrocher les chaises, pour qu'elles gardent leur balancement
    const seat = new THREE.Group();
    seat.position.set(0, -4.72, -0.05);
    const riders = [];
    const chairs = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const holder = group(top, Math.cos(a) * 4.4, 6.6, Math.sin(a) * 4.4, -a);
      const swing = group(holder);
      const color = paint(COLORS[i % 6]);
      for (const s of [-0.34, 0.34]) beam(swing, [s, 0, 0], [s, -4.25, 0], 0.018, chrome(), 5);
      put(swing, box(0.82, 0.09, 0.6), color, [0, -4.3, 0]);
      put(swing, box(0.82, 0.55, 0.09), color, [0, -4.0, -0.28]);
      bake(swing);
      const rider = group(swing);
      seated(rider, 0, -4.2, 0, 0, i % 3 ? -0.8 : -2.6);
      riders.push(bake(rider));
      return swing;
    });
    fence(still, x, z, 8.4, 0, '#7c5cd6');
    let speed = 0.3, mine = 0, mate = -1, height = 7, big = 1, calm = 7;
    const spins = chairs.map(() => 0), kicks = chairs.map(() => 0); // tourniquets et poussées en cours
    // Ce que le stick fait à la chaise d'un joueur : s'écarter, se balancer, vriller.
    const hands = [0, 1].map(() => ({ lean: 0, push: 0, twist: 0, sway: 0, swing: 0 }));
    const wind = { left: 0, dir: 1, force: 0 };
    const ride = {
      id: 'chaises', name: 'Chaises volantes', pose: 'sit', seat, distance: 9, boost: true, spot: { x: x + 9.9, z }, centre: new THREE.Vector3(x, 0, z), roll: 0.3, turn: -0.4,
      places: 12, placeName: 'Chaise',
      wind, chairs,
      out: 0.3, // l'écartement des chaises laissées à elles-mêmes
      get top() { return top; },
      board() { this.place(0); return 0; },
      place(i) {
        riders[mine].visible = true;
        mine = i;
        riders[i].visible = false;
        chairs[i].add(seat);
      },
      leave() { riders[mine].visible = true; },
      rehide() { riders[mine].visible = false; },
      second() {
        const seat2 = new THREE.Group();
        seat2.position.copy(seat.position);
        let at = 1;
        return {
          seat: seat2,
          board() { at = (mine + 1) % chairs.length; mate = at; riders[at].visible = false; chairs[at].add(seat2); },
          leave() { seat2.removeFromParent(); riders[at].visible = true; mate = -1; },
          rehide() { riders[at].visible = false; },
        };
      },
      actName: 'Lever les bras',
      act(rider) { rider.cheer(); sound.voice('wouhou'); },
      gestes: {
        up: {
          label: 'Tournoyer',
          run: (g) => {
            spins[g.riding === ride ? mine : mate] = 1;
            sound.voice('wouhou');
          },
        },
        down: {
          label: 'Pousser le voisin',
          run: (g) => {
            const own = g.riding === ride ? mine : mate;
            g.rider.move('pousse');
            kicks[(own + 1) % chairs.length] = 1;
            kicks[own] = -0.45;
            sound.boing();
          },
        },
      },
      size: { title: 'Hauteur', names: HEIGHTS.map((h) => `${h} m`), at: 1 },
      resize(k) { big = k; top.scale.setScalar(k); },
    };
    // La croix vers le haut passe à la hauteur suivante.
    ride.lift = {
      climb: 0,
      get name() { return ride.size.names[ride.size.at]; },
      next() { ride.size.at = (ride.size.at + 1) % HEIGHTS.length; },
    };
    rides.push(ride);
    solids.push({ x, z, r: 8.6 });
    updaters.push((dt, t, on) => {
      const own = on.has(ride);
      speed = ease(speed, own ? (on.get(ride).boost ? 1.9 : 1.25) * Math.min(2.2, ride.rate) : 0.35, dt, 0.5);
      // La couronne monte ou descend doucement jusqu'à la hauteur choisie.
      const goal = HEIGHTS[own ? ride.size.at : 1];
      const climb = Math.min(28, Math.max(4, Math.abs(goal - height) * 0.7)) * dt, before = height;
      height += THREE.MathUtils.clamp(goal - height, -climb, climb);
      ride.lift.climb = height - before;
      top.position.y = height - 6.8 * big;
      // Plus on monte, plus le mât s'épaissit et plus il porte d'anneaux.
      const thick = 1 + height / 80, count = THREE.MathUtils.clamp(Math.round(height / 6), 8, bands.length);
      mast.scale.set(thick, height, thick);
      bands.forEach((band, i) => {
        band.visible = i < count;
        band.position.y = 0.6 + (height - 1.4) * (i / count);
        band.scale.set(thick, 1, thick);
      });
      top.rotation.y -= speed * dt;
      const out = Math.min(1.15, speed * speed * 0.42 + 0.08);
      ride.out = out;
      // De temps en temps, un coup de vent bouscule toutes les chaises.
      if (own) {
        if (wind.left > 0) wind.left -= dt;
        else if ((calm -= dt) <= 0) (calm = 9 + Math.random() * 6), (wind.left = 3), (wind.dir = Math.random() < 0.5 ? -1 : 1);
      } else wind.left = 0;
      wind.force = wind.left > 0 ? Math.sin((wind.left / 3) * Math.PI) : 0;
      chairs.forEach((c, i) => {
        const who = own && (i === mine ? 0 : i === mate ? 1 : -1);
        const gust = wind.force * wind.dir;
        c.rotation.order = 'ZXY';
        if (who === 0 || who === 1) {
          const ctl = who ? on.get(ride).duo : on.get(ride).main, h = hands[who];
          h.lean = ease(h.lean, (ctl?.y ?? 0) * 0.45, dt, 3);
          // La chaise se balance comme une vraie : le stick la lance, elle revient d'elle-même.
          h.swing += ((ctl?.x ?? 0) * 3.2 + gust * 2.2 - h.sway * 6 - h.swing * 0.9) * dt;
          h.sway += h.swing * dt;
          h.twist = ease(h.twist, -(ctl?.x ?? 0) * 0.9, dt, 3);
          c.rotation.set(h.sway * 0.55, h.twist, out + h.lean + gust * 0.22 + Math.sin(t * 1.7 + i) * 0.02);
        } else {
          c.rotation.set(Math.sin(t * 6 + i * 2) * 0.16 * wind.force, 0, out + gust * 0.2 + Math.sin(t * 1.7 + i) * 0.03);
        }
        // Un tour complet sur soi-même, ou la poussée d'un voisin qui s'amortit.
        if (spins[i] > 0) {
          spins[i] = Math.max(0, spins[i] - dt / 1.6);
          c.rotation.y += (1 - spins[i]) ** 2 * (3 - 2 * (1 - spins[i])) * Math.PI * 4;
        }
        if (kicks[i]) {
          c.rotation.x += Math.sin((1 - Math.abs(kicks[i])) * 13) * kicks[i] * 0.55;
          kicks[i] = Math.sign(kicks[i]) * Math.max(0, Math.abs(kicks[i]) - dt * 0.45);
        }
      });
    });
    signpost(root, still, x + 9.2, z + 3, 'Chaises volantes', '#7c5cd6', Math.PI / 2);
  }

  // ---------- Les tasses tournantes ----------
  {
    const from = mark();
    const { x, z } = ATTRACTIONS.tasses;
    const disc = group(moving, x, 0, z);
    put(still, cyl(6.5, 6.8, 0.3, 40), paint('#ff7ab8'), [x, 0.15, z]);
    put(disc, cyl(6, 6, 0.12, 40), cloth('#ffd9ec', '#fff7ef', 2), [0, 0.36, 0]);
    put(disc, ring(6, 0.14, 64), gold(), [0, 0.44, 0]);
    // La grosse théière du milieu.
    put(disc, ball(1.15, 24, 18), paint('#7fdcff', { rough: 0.2 }), [0, 1.35, 0], null, [1, 0.9, 1]);
    put(disc, cyl(0.6, 0.8, 0.3, 24), paint('#7fdcff', { rough: 0.2 }), [0, 2.35, 0]);
    put(disc, ball(0.24), gold(), [0, 2.65, 0]);
    beam(disc, [0.8, 1.2, 0], [1.9, 2.0, 0], 0.2, paint('#7fdcff', { rough: 0.2 }), 10);
    put(disc, new THREE.TorusGeometry(0.55, 0.14, 10, 24), gold(), [-1.2, 1.45, 0]);
    const profile = [[0.001, 0.02], [0.92, 0.02], [1.18, 0.22], [1.36, 0.98], [1.43, 1.05], [1.33, 1.09], [1.24, 1.0], [1.05, 0.3], [0.88, 0.2], [0.001, 0.2]].map(([px, py]) => new THREE.Vector2(px, py));
    const cup = new THREE.LatheGeometry(profile, 32);
    const seat = new THREE.Group();
    seat.position.set(0, 0.12, -0.68);
    const riders = [];
    const cups = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2;
      const c = group(disc, Math.cos(a) * 3.9, 0.42, Math.sin(a) * 3.9);
      const color = paint(COLORS[i], { rough: 0.2, side: THREE.DoubleSide });
      put(c, cup.clone(), color, [0, 0, 0]);
      put(c, ring(1.38, 0.06, 40), white(), [0, 1.07, 0]);
      put(c, new THREE.TorusGeometry(0.34, 0.09, 10, 24), color, [1.55, 0.62, 0]);
      put(c, cyl(0.07, 0.07, 0.75, 8), chrome(), [0, 0.55, 0]);
      put(c, ring(0.3, 0.045, 24), gold(), [0, 0.95, 0]);
      put(c, ring(0.82, 0.16, 32), white(), [0, 0.45, 0]);
      bake(c);
      const rider = group(c);
      seated(rider, 0, 0.6, -0.68, 0, i % 2 ? -0.9 : -2.5);
      riders.push(bake(rider));
      return c;
    });
    fence(still, x, z, 7.3, Math.PI, '#ff7ab8');
    let speed = 0.2, spin = 0.4, mine = 0, extra = 0, wheel = 0;
    const SIZES = [0.6, 0.82, 1, 1.45, 1.9];
    const ride = {
      id: 'tasses', name: 'Tasses tournantes', pose: 'sit', seat, distance: 6.5, eyeHeight: 1.6, boost: true, spot: { x: x - 8.8, z }, centre: new THREE.Vector3(x, 0, z),
      places: 5, placeName: 'Tasse',
      board() { this.place(0); return 0; },
      place(i) {
        riders[mine].visible = true;
        mine = i;
        riders[i].visible = false;
        cups[i].add(seat);
      },
      leave() { riders[mine].visible = true; },
      rehide() { riders[mine].visible = false; },
      second() {
        // Dans la même tasse, sur le banc d'en face.
        const seat2 = new THREE.Group();
        seat2.position.set(0, 0.12, 0.68);
        seat2.rotation.y = Math.PI;
        return {
          seat: seat2,
          board() { riders[mine].visible = false; cups[mine].add(seat2); },
          leave() { seat2.removeFromParent(); riders[mine].visible = true; },
          rehide() { riders[mine].visible = false; cups[mine].add(seat2); },
        };
      },
      actName: 'Tourbillon',
      act(rider) { extra = 9; rider.cheer(); sound.voice('youpi'); },
      tip: 'Manche à gauche ou à droite : vous faites tourner votre tasse.',
      size: { title: 'Ma tasse', names: ['mini', 'petite', 'normale', 'géante', 'colossale'], at: 2 },
      gestes: {
        up: { label: 'Accélérer', run: (g) => { extra = Math.min(14, extra + 5); g.rider.move('penche-right'); sound.note(10, 0.14); } },
        down: { label: 'Freiner', run: (g) => { extra = 0; spin *= 0.25; g.rider.move('freine'); sound.hiss(0.8, { freq: 1600, q: 1, gain: 0.2, to: 500 }); } },
      },
    };
    // Le motif de sa propre tasse, posé autour d'elle.
    const trim = new THREE.Group();
    const WALL = 1.3;
    const motifs = [
      () => {},
      () => { for (let i = 0; i < 24; i++) { const a = (i / 12) * Math.PI * 2 + (i >= 12 ? 0.26 : 0), y = i >= 12 ? 0.8 : 0.45; put(trim, ball(i >= 12 ? 0.1 : 0.13), white(), [Math.cos(a) * (i >= 12 ? 1.33 : 1.24), y, Math.sin(a) * (i >= 12 ? 1.33 : 1.24)]); } },
      () => { for (const [y, r, c] of [[0.38, 1.22, '#fff7ef'], [0.62, 1.28, '#1d2150'], [0.86, 1.34, '#fff7ef']]) put(trim, ring(r, 0.055, 48), paint(c), [0, y, 0]); },
      () => { for (const [y, r, t] of [[0.3, 1.2, 0.07], [0.98, 1.38, 0.1]]) put(trim, ring(r, t, 56), gold(), [0, y, 0]); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; put(trim, ball(0.09), glow('#ffd23f', 0.8, 2.2), [Math.cos(a) * WALL, 0.64, Math.sin(a) * WALL]); } },
      () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const cx = Math.cos(a) * 1.31, cz = Math.sin(a) * 1.31; put(trim, ball(0.08), gold(), [cx, 0.68, cz]); for (let k = 0; k < 5; k++) { const b = (k / 5) * Math.PI * 2; put(trim, ball(0.085), paint(i % 2 ? '#fff7ef' : '#ff8fc8'), [cx - Math.sin(a) * Math.cos(b) * 0.15, 0.68 + Math.sin(b) * 0.15, cz + Math.cos(a) * Math.cos(b) * 0.15]); } } },
    ];
    ride.options = [{
      id: 'motif', title: 'Motif de ma tasse', names: ['unie', 'à pois', 'à rayures', 'dorée', 'fleurie'], at: 0, usual: 0,
      set(i) {
        trim.clear();
        motifs[i]();
        applyStyle(trim);
        cups[mine].add(trim);
      },
    }];
    const wear = ride.place;
    ride.place = function (i) {
      wear.call(this, i);
      cups[mine].add(trim);
    };
    rides.push(ride);
    solids.push({ x, z, r: 7.4 });
    updaters.push((dt, t, on) => {
      const own = on.has(ride);
      speed = ease(speed, own ? 0.7 * ride.rate : 0.2, dt, 0.6);
      extra *= Math.exp(-0.5 * dt);
      const hand = own ? (on.get(ride).main?.x ?? 0) + (on.get(ride).duo?.x ?? 0) : 0;
      wheel = ease(wheel, hand * 6.5, dt, 1.4);
      spin = ease(spin, own ? (on.get(ride).boost ? 4.6 : 1.5) * Math.min(3, ride.rate) + extra : 0.4, dt, 1.1);
      disc.rotation.y += speed * dt;
      cups.forEach((c, i) => {
        c.rotation.y -= (own && i === mine ? spin + wheel : (0.5 + i * 0.12) * speed * 3) * dt;
        c.scale.setScalar(ease(c.scale.x, own && i === mine ? SIZES[ride.size.at] : 1, dt, 4));
      });
    });
    raise(ride, from, { x, z, r: 7.7, color: '#ff7ab8' });
    signpost(root, still, x - 8.2, z + 3, 'Tasses', '#ff7ab8', -Math.PI / 2);
  }

  // ---------- Le bateau pirate ----------
  {
    const from = mark();
    const { x, z } = ATTRACTIONS.pirate;
    const H = 9.2;
    for (const s of [-2.7, 2.7]) {
      for (const d of [-4.6, 4.6]) beam(still, [x + s * 1.18, 0, z + d], [x + s, H, z], 0.22, paint('#3f7fd8'), 10);
      beam(still, [x + s * 1.1, 4.2, z - 2.55], [x + s * 1.1, 4.2, z + 2.55], 0.12, white(), 8);
      put(still, ball(0.45), gold(), [x + s, H, z]);
    }
    beam(still, [x - 2.7, H, z], [x + 2.7, H, z], 0.24, chrome(), 12);
    const pivot = group(moving, x, H, z);
    const boat = group(pivot, 0, -8, 0);
    addHull(boat, { length: 12, width: 3.6, depth: 1.5, bow: 2.1, stern: 2.1, pointBow: 1.6, pointStern: 1.6, sternWidth: 0.14 }, { paint: '#8a2432', trim: '#ffc531' });
    for (const s of [-1.55, 1.55]) for (const d of [-3, 3]) beam(pivot, [s, 0, 0], [s, -6.6, d], 0.1, chrome(), 8);
    const seat = new THREE.Group();
    const places = [];
    [-4.3, -2.9, 2.9, 4.3].forEach((bz) => {
      put(boat, box(2.3, 0.2, 0.6), gold(), [0, 1.62, bz]);
      put(boat, box(2.3, 1.5, 0.14), dark(), [0, 0.95, bz]);
      for (const sx of [-0.55, 0.55]) places.push({ x: sx, z: bz, ry: bz < 0 ? 0 : Math.PI });
    });
    // Mât, voile à tête de mort et figure de proue.
    beam(boat, [0, 0.3, 0], [0, 5.2, 0], 0.11, paint('#7a4a28'), 10);
    const flag = canvasTexture(256, 176, (g, w, h) => {
      g.fillStyle = '#1d1a26';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f7f2ea';
      g.beginPath();
      g.arc(128, 70, 40, 0, Math.PI * 2);
      g.fill();
      g.fillRect(105, 92, 46, 34);
      g.fillStyle = '#1d1a26';
      for (const cx of [112, 144]) { g.beginPath(); g.arc(cx, 74, 11, 0, Math.PI * 2); g.fill(); }
      for (let i = 0; i < 3; i++) g.fillRect(113 + i * 12, 108, 5, 18);
      g.strokeStyle = '#f7f2ea';
      g.lineWidth = 12;
      g.lineCap = 'round';
      for (const [a, b] of [[58, 198], [198, 58]]) { g.beginPath(); g.moveTo(a, 135); g.lineTo(b, 160); g.stroke(); }
    });
    put(boat, new THREE.PlaneGeometry(2.3, 1.6), mat('#ffffff', { map: flag, rough: 0.9, side: THREE.DoubleSide }), [0, 4.3, 0], [0, Math.PI / 2, 0]);
    for (const s of [-1, 1]) {
      put(boat, ball(0.34), gold(), [0, 3.75, s * 6]);
      put(boat, cone(0.22, 0.8, 10), gold(), [0, 4.2, s * 6]);
    }
    bake(boat);
    bake(pivot);
    // Les passagers viennent après la soudure : on pourra les faire descendre un à un.
    const riders = places.map((p, i) => {
      const rider = group(boat);
      seated(rider, p.x, 1.72, p.z, p.ry, i % 3 ? -2.7 : -0.8);
      return bake(rider);
    });
    let amp = 0.3, phase = 0, theta = 0, omega = 0, looping = false;
    // Le voisin de banc descend aussi, pour que la vue reste dégagée.
    const show = (mine, seen) => [mine, mine ^ 1].forEach((i) => (riders[i].visible = seen));
    const ride = {
      id: 'pirate', name: 'Bateau pirate', pose: 'sit', seat, distance: 17, boost: true, spot: { x: x - 9.2, z },
      places: places.length, placeName: 'Place', mine: 0,
      board() { this.place(0); return 0; },
      place(i) {
        show(this.mine, true);
        this.mine = i;
        show(i, false);
        const p = places[i];
        seat.position.set(p.x, 1.22, p.z);
        seat.rotation.y = p.ry;
        boat.add(seat);
      },
      leave() { show(this.mine, true); },
      rehide() { show(this.mine, false); },
      second() {
        const seat2 = new THREE.Group();
        const base = this;
        let at = 1;
        return {
          seat: seat2,
          board() {
            at = base.mine ^ 1;
            riders[at].visible = false;
            const p = places[at];
            seat2.position.set(p.x, 1.22, p.z);
            seat2.rotation.y = p.ry;
            boat.add(seat2);
          },
          leave() { seat2.removeFromParent(); riders[at].visible = true; },
          rehide() { riders[at].visible = false; },
        };
      },
      actName: 'Tirer au canon',
      act(rider) {
        rider.cheer();
        sound.boom();
        boat.getWorldPosition(tmp);
        effects.confetti.burst(tmp.setY(tmp.y + 2.4), 140, 9, 1.1);
      },
      size: { title: 'Balancement', names: ['très doux', 'doux', 'fort', 'extrême', 'tour complet'], at: 2 },
    };
    rides.push(ride);
    solids.push({ x, z, hw: 3.6, hd: 6.6 });
    updaters.push((dt, t, on) => {
      const own = on.has(ride);
      const full = own && ride.size.at === 4;
      const force = own ? [0.3, 0.6, 1, 1.5, 1.5][ride.size.at] : 1;
      amp = ease(amp, own ? Math.min(2.2, force * (on.get(ride).boost ? 1.3 : 1.0) * (0.45 + 0.55 * Math.min(2.6, ride.rate))) : 0.32, dt, 0.28);
      if (full && !looping) (looping = true), (theta = pivot.rotation.x), (omega = 0.6);
      if (looping) {
        // Un vrai pendule : on le pousse à chaque passage, jusqu'à ce qu'il passe par-dessus.
        const K = 1.9, energy = omega * omega / 2 + K * (1 - Math.cos(theta));
        for (let i = 0, h = dt / 4; i < 4; i++) {
          const push = full ? (energy < K * 2.5 ? 0.55 : energy > K * 3.1 ? -0.3 : 0) : -0.55;
          omega += (-K * Math.sin(theta) + push * Math.sign(omega || 1)) * h;
          theta += omega * h;
        }
        pivot.rotation.x = theta;
        if (!full && energy < 1.2) {
          looping = false;
          const at = Math.atan2(Math.sin(theta), Math.cos(theta));
          amp = Math.max(0.3, Math.abs(at));
          phase = Math.asin(THREE.MathUtils.clamp(at / amp, -1, 1));
        }
        if (own && Math.abs(theta % (Math.PI * 2)) < Math.abs(omega) * dt) sound.tone(150, 0.6, { type: 'sine', gain: 0.07, to: 70 });
        ride.swingAngle = theta;
        return;
      }
      const before = Math.cos(phase);
      phase += dt * 1.12 * (own ? 0.85 + 0.15 * ride.rate : 1);
      pivot.rotation.x = Math.sin(phase) * amp;
      ride.swingAngle = pivot.rotation.x;
      if (own && before * Math.cos(phase) < 0) sound.tone(180 + amp * 90, 0.5, { type: 'sine', gain: 0.05, to: 90 });
    });
    raise(ride, from, { x, z, w: 12, d: 24, color: '#3f7fd8' });
    signpost(root, still, x - 8.6, z + 3.4, 'Bateau pirate', '#3f7fd8', -Math.PI / 2);
  }

  // ---------- Le toboggan géant ----------
  {
    const { x, z } = ATTRACTIONS.toboggan;
    const R = 3.3, SLIDES = [8.2, 20, 40, 70, 120]; // les hauteurs de départ
    const tower = group(root);
    const p = new THREE.Vector3(), t = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const profile = [[-0.82, 0.55], [-0.66, 0.12], [-0.35, 0.0], [0.35, 0.0], [0.66, 0.12], [0.82, 0.55]];
    let curve, length, top;
    let times = 1, bends = 0; // la longueur du parcours et la forme des virages
    const highOf = (H) => Math.min(220, 1.2 + (H - 1.2) * times);
    // La glissière et sa tour, reconstruites à la hauteur voulue.
    const build = (H) => {
      const TOP = highOf(H), wide = bends === 2 ? 1.75 : 1;
      top = TOP;
      tower.traverse((m) => m.geometry?.dispose());
      tower.clear();
      const turns = Math.min(bends === 4 ? 26 : 16, (2.25 + (H - 8.2) / 9) * times * (bends === 4 ? 1.7 : 1)), count = Math.round(turns * (bends === 1 || bends === 3 ? 40 : 24));
      // La forme : un facteur sur le rayon, qui vaut 1 à la sortie.
      const shape = (k) => {
        if (bends === 1) return 1 + 0.42 * Math.sin(k * Math.PI * 2 * Math.round(turns * 2.5));
        if (bends === 3) { const f = (k * Math.round(turns * 3)) % 1; return 1 + 0.5 * (1 - Math.abs(2 * f - 1)); } // en dents de scie
        if (bends === 4) return 0.68 + 0.32 * k ** 8; // serré comme un tire-bouchon
        return 1;
      };
      const points = [];
      for (let i = 0; i <= count; i++) {
        const k = i / count, a = -Math.PI / 2 - (1 - k) * turns * Math.PI * 2;
        // « serpentin » : le rayon ondule ; il revient à sa mesure au départ et à la sortie.
        const r = R * wide * shape(k);
        points.push(new THREE.Vector3(x + Math.cos(a) * r, TOP - k * (TOP - 1.2), z + Math.sin(a) * r));
      }
      // La sortie file tout droit et s'aplatit.
      points.push(new THREE.Vector3(x + 2.2, 0.66, z - R * wide), new THREE.Vector3(x + 4.6 * wide, 0.42, z - R * wide));
      curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
      curve.arcLengthDivisions = count * 6;
      length = curve.getLength();
      // Une glissière en auge, rayée de deux couleurs.
      const STEPS = Math.round(length * 3), parts = [[[], []], [[], []]];
      let last = null;
      for (let i = 0; i <= STEPS; i++) {
        curve.getPointAt(i / STEPS, p);
        curve.getTangentAt(i / STEPS, t);
        side.crossVectors(up, t).normalize();
        const ringPoints = profile.map(([sx, sy]) => [p.x + side.x * sx, p.y + sy - 0.06, p.z + side.z * sx]);
        if (last) {
          const [pos, index] = parts[Math.floor(i / 6) % 2];
          const base = pos.length / 3;
          pos.push(...last.flat(), ...ringPoints.flat());
          for (let j = 0; j < profile.length - 1; j++) index.push(base + j, base + profile.length + j, base + j + 1, base + j + 1, base + profile.length + j, base + profile.length + j + 1);
        }
        last = ringPoints;
        if (i % 12 === 0 && p.y > 1.4) beam(tower, [x + (p.x - x) * 0.4, p.y - 0.25, z + (p.z - z) * 0.4], [p.x, p.y - 0.1, p.z], 0.07, chrome(), 6);
      }
      parts.forEach(([pos, index], i) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
        g.setIndex(index);
        g.computeVertexNormals();
        put(tower, g, paint(i ? '#ffd23f' : '#ff5d97', { rough: 0.15, side: THREE.DoubleSide }), [0, 0, 0]);
      });
      const rings = Math.round((TOP + 1.3) / 0.95), tall = (TOP + 1.3) / rings;
      for (let i = 0; i < rings; i++) put(tower, cyl(1.3, 1.3, tall, 24), i % 2 ? white() : paint('#3f7fd8'), [x, tall / 2 + i * tall, z]);
      put(tower, cyl(2.0, 2.0, 0.22, 24), gold(), [x, TOP + 1.45, z]);
      put(tower, cone(2.6, 2.4, 24), cloth('#ff5d97', '#fff4e4', 16), [x, TOP + 4.0, z]);
      for (let i = 0; i < 6; i++) beam(tower, [x + Math.cos(i) * 1.8, TOP + 1.5, z + Math.sin(i) * 1.8], [x + Math.cos(i) * 1.9, TOP + 2.8, z + Math.sin(i) * 1.9], 0.05, gold(), 6);
      put(tower, ball(0.28), gold(), [x, TOP + 5.35, z]);
      bake(tower);
    };
    build(SLIDES[0]);

    const basis = new THREE.Matrix4();
    const TINTS = ['#2fbf6a', '#3f7fd8', '#ff7ab8', '#ffc531', '#8b4fc4', 'arc'];
    const rainbow = canvasTexture(96, 96, (g) => ['#e2475f', '#ff8a2a', '#ffd23a', '#2fbf6a', '#3f7fd8', '#8b4fc4'].forEach((c, i) => ((g.fillStyle = c), g.fillRect(0, i * 16, 96, 16))));
    const matting = (i) => (TINTS[i] === 'arc' ? paint('#ffffff', { map: rainbow, rough: 0.95 }) : paint(TINTS[i], { rough: 0.95 }));
    // Un tapis et sa glissade : il y en a un par joueur, chacun part quand il veut.
    // « lane » écarte le second tapis au départ ; il part un peu après et s'arrête un peu avant.
    const sled = (tint, lane = 0, delay = 0, short = 0) => {
      const seat = new THREE.Group();
      moving.add(seat);
      const mattress = put(seat, box(0.9, 0.09, 1.25), matting(tint), [0, 0.06, 0.2]);
      mattress.visible = false;
      const run = { seat, s: 0, v: 0, hold: 0, done: false, used: false };
      const place = () => {
        const k = Math.min(1, run.s / length);
        curve.getPointAt(k, p);
        curve.getTangentAt(k, t);
        side.crossVectors(up, t).normalize();
        seat.position.copy(p).y -= 0.34;
        seat.position.addScaledVector(side, lane * Math.max(0, 1 - run.s / 3));
        seat.quaternion.setFromRotationMatrix(basis.makeBasis(side, tmp.crossVectors(t, side).normalize(), t));
      };
      run.board = () => {
        run.s = run.v = 0;
        run.hold = 1.1 + delay;
        run.done = false;
        run.used = mattress.visible = true;
        place();
      };
      run.leave = () => { run.used = mattress.visible = false; };
      run.size = {
        title: 'Tapis', names: ['vert', 'bleu', 'rose', 'doré', 'violet', 'arc-en-ciel'], at: tint,
        set(i) {
          const pair = matting(i);
          mattress.userData.pair = pair;
          mattress.material = pair[settings.style];
        },
      };
      run.step = (dt, rate, waiting, boost) => {
        if (run.done) return;
        if (run.hold > 0) {
          if (waiting) return;
          run.hold -= dt;
          if (run.hold <= 0) sound.tone(420, 0.9, { type: 'triangle', gain: 0.08, to: 900 });
          return;
        }
        curve.getTangentAt(Math.min(1, run.s / length), t);
        run.v = THREE.MathUtils.clamp(run.v + (-t.y * 16 - run.v * 0.14 + (boost ? 9 : 1.4)) * dt, 1.5, (boost ? 17 : 11) + top / 10);
        run.s += run.v * dt * (0.4 + 0.6 * rate);
        place();
        if (run.s >= length - short) {
          run.done = true;
          effects.confetti.burst(tmp.copy(seat.position).setY(1.4), 90, 7, 1);
          sound.cheer();
        }
      };
      return run;
    };
    const first = sled(0), other = sled(1, 1.05, 1.2, 1.8);
    // Changer de hauteur : on repart du sommet, chacun sur son tapis.
    const rise = (i) => {
      build(SLIDES[i]);
      for (const run of [first, other]) if (run.used) run.board();
    };
    const ride = {
      id: 'toboggan', name: 'Toboggan géant', pose: 'slide', seat: first.seat, distance: 9, boost: true, spot: { x: x + 6.2, z: z - R }, starts: true, centre: new THREE.Vector3(x, 0, z),
      get done() { return first.done; },
      board: first.board,
      leave: first.leave,
      second: () => ({ seat: other.seat, size: other.size, board: other.board, leave: other.leave, get done() { return other.done; } }),
      actName: 'Youhou !',
      act(rider, park) { park.tell('Youhou !'); sound.voice('youhou'); },
      size: first.size,
    };
    ride.lift = {
      level: 0, climb: 0,
      get name() { return `${Math.round(highOf(SLIDES[this.level]))} m`; },
      next() { rise((this.level = (this.level + 1) % SLIDES.length)); },
      names: SLIDES.map((s) => `${Math.round(highOf(s))} m`),
      set(i) { rise((this.level = i)); },
    };
    ride.courses = ['petite glissade', 'grande glissade', 'très longue', 'immense', 'interminable'];
    ride.lengthen = (n) => { times = n; rise(ride.lift.level); };
    // Plusieurs descentes à la suite : on remonte tout seul.
    ride.roundTitle = 'Nombre de descentes';
    ride.roundWord = 'descente';
    ride.rounds = (n) => (ride.wanted = n);
    ride.options = [{ id: 'virages', title: 'Virages', names: ['spirale', 'serpentin', 'grand large', 'zigzag', 'tire-bouchon'], at: 0, usual: 0, set: (i) => { bends = i; rise(ride.lift.level); } }];
    rides.push(ride);
    solids.push({ x, z, r: 4.5 });
    updaters.push((dt, time, on) => {
      const who = on.get(ride);
      // Personne dessus : la tour reprend sa taille.
      if (!who && ride.lift.level) build(SLIDES[(ride.lift.level = 0)]);
      if (!who) return;
      if (who.main) first.step(dt, ride.rate, ride.waiting, who.main.boost);
      if (who.duo) other.step(dt, ride.rate, ride.waiting, who.duo.boost);
    });
    signpost(root, still, x + 6.4, z + 0.4, 'Toboggan', '#ff5d97', Math.PI / 2);
  }

  // ---------- Les autos tamponneuses ----------
  {
    const from = mark();
    const { x, z, w, d } = ATTRACTIONS.autos;
    const HW = w / 2 - 1.2, HD = d / 2 - 1.2;
    // La face intérieure de la bordure, à partir du centre de la piste.
    const RIM_X = w / 2 - 0.98, RIM_Z = d / 2 - 0.98;
    put(still, box(w - 1.4, 0.12, d - 1.4), paint('#5a6078', { rough: 0.2, metal: 0.7 }), [x, 0.06, z]);
    for (const s of [-1, 1]) {
      put(still, box(w - 1.2, 0.75, 0.45), rubber(), [x, 0.42, z + s * (d / 2 - 0.75)]);
      put(still, box(0.45, 0.75, d - 1.2), rubber(), [x + s * (w / 2 - 0.75), 0.42, z]);
      put(still, box(w - 1.2, 0.16, 0.36), red(), [x, 0.86, z + s * (d / 2 - 0.75)]);
      put(still, box(0.36, 0.16, d - 1.2), red(), [x + s * (w / 2 - 0.75), 0.86, z]);
      put(still, box(w, 0.7, 0.3), paint('#8b4fc4'), [x, 4.6, z + s * (d / 2 - 0.3)]);
      put(still, box(0.3, 0.7, d), paint('#8b4fc4'), [x + s * (w / 2 - 0.3), 4.6, z]);
      for (const k of [-1, 1]) {
        put(still, cyl(0.16, 0.2, 4.6, 10), gold(), [x + s * (w / 2 - 0.35), 2.3, z + k * (d / 2 - 0.35)]);
        put(still, ball(0.3), glow('#fff1a8', 0.6, 2.2), [x + s * (w / 2 - 0.35), 5.2, z + k * (d / 2 - 0.35)]);
      }
      for (const p of swag([x - w / 2 + 0.3, 4.2, z + s * (d / 2 - 0.3)], [x + w / 2 - 0.3, 4.2, z + s * (d / 2 - 0.3)], 34, 0.2)) bulbs.push(p);
      for (const p of swag([x + s * (w / 2 - 0.3), 4.2, z - d / 2 + 0.3], [x + s * (w / 2 - 0.3), 4.2, z + d / 2 - 0.3], 28, 0.2)) bulbs.push(p);
    }
    for (let i = 1; i < 6; i++) beam(still, [x - w / 2 + 0.3, 4.5, z - d / 2 + (i * d) / 6], [x + w / 2 - 0.3, 4.5, z - d / 2 + (i * d) / 6], 0.03, chrome(), 4);
    for (const s of [-1, 1]) {
      const title = board('Autos tamponneuses', '#8b4fc4', 7.5, 1.35);
      title.position.set(x + s * (w / 2 - 0.05), 5.65, z);
      title.rotation.y = (s * Math.PI) / 2;
      root.add(title);
    }

    const seat = new THREE.Group();
    // Tout ce qui roule sur la piste vit dans « stage » : il monte et grandit avec elle.
    const stage = group(moving);
    const PAINTS = ['#ffc531', '#e2475f', '#3f7fd8', '#2fbf6a', '#ff7ab8', '#8b4fc4', '#ff7a45', '#12b5a5', '#c8324a', '#2f66c8'];
    // Le nombre d'autos, et la taille de piste qui va avec.
    const FIELDS = [[10, 1], [20, 1.3], [35, 1.6], [50, 1.85], [3, 0.8], [6, 0.9]];
    const cars = [];
    const makeCar = (i) => {
      const color = PAINTS[i % PAINTS.length];
      const g = group(stage, x + ((i % 8) - 3.5) * 3.4, 0.12, z + [-4, 4, 0, -8, 8, -2, 6][Math.floor(i / 8) % 7]);
      const body = paint(color, { rough: 0.18, metal: 0.4 });
      put(g, ring(0.88, 0.2, 32), rubber(), [0, 0.3, 0], null, [1, 1, 1.22]);
      put(g, box(1.45, 0.34, 1.95, 0.16), body, [0, 0.3, 0]);
      for (const s of [-1, 1]) put(g, box(0.26, 0.4, 1.25, 0.12), body, [s * 0.64, 0.6, -0.12]);
      put(g, box(1.25, 0.42, 0.6, 0.2), body, [0, 0.6, 0.62]);
      put(g, box(1.25, 0.72, 0.22, 0.1), body, [0, 0.78, -0.82]);
      put(g, box(0.9, 0.14, 0.5), dark(), [0, 0.52, -0.42]);
      put(g, new THREE.TorusGeometry(0.19, 0.035, 8, 24), dark(), [0, 0.98, 0.34], [-0.55, 0, 0]);
      beam(g, [0, 0.55, 0.5], [0, 0.98, 0.34], 0.03, chrome(), 6);
      for (const s of [-0.4, 0.4]) put(g, ball(0.09, 8, 6), glow('#fff6c0', 0.8, 2), [s, 0.55, 0.95]);
      bake(g);
      // La perche garde sa hauteur quelle que soit la taille de l'auto.
      const pole = group(g);
      beam(pole, [0, 0.9, -0.92], [0, 4.3, -0.92], 0.035, chrome(), 6);
      put(pole, ball(0.11, 8, 6), glow('#8fe8ff', 1.2, 2.6), [0, 4.38, -0.92]);
      bake(pole);
      const rider = group(g);
      seated(rider, 0, 0.62, -0.42, 0, -1.25);
      bake(rider);
      applyStyle(g);
      const car = { g, rider, pole, v: new THREE.Vector2(), yaw: rand(0, 6.28), goal: new THREE.Vector2(), wait: 0, bumped: 0, size: 1 };
      cars.push(car);
      return car;
    };
    for (let i = 0; i < 10; i++) makeCar(i);
    seat.position.set(0, 0.12, -0.42);
    let hits = 0, mateHits = 0, quiet = 0, own = 0, honk = 0, mate = -1, mateSize = 2;
    let count = 10, wide = 1;
    const SIZES = [0.55, 0.75, 1, 1.4, 1.95];
    const WIDTHS = [0.8, 0.9, 1, 1.3, 1.6, 1.85];
    const world = new THREE.Vector3();
    const ride = {
      id: 'autos', name: 'Autos tamponneuses', pose: 'car', seat, distance: 9, boost: true, drives: true, spot: { x: x + w / 2 + 1.6, z },
      places: 10, placeName: 'Auto',
      cars, stage, // pour les étincelles au bout des perches et les jeux sur la piste
      // Le relief de la piste, posé par les étages : hauteur du sol sous un point, et ce qui barre.
      floor: () => 0,
      contain: null, // écarte une auto des rambardes et du flanc des rampes
      clash: null,
      get count() { return count; },
      get wide() { return wide; },
      // La position d'un point de la piste, dans le parc.
      toWorld(px, py, pz) { return stage.localToWorld(world.set(px, py, pz)); },
      actName: 'Klaxonner',
      act() { honk = 2.5; sound.horn('poire'); },
      size: { title: 'Mon auto', names: ['mini', 'petite', 'normale', 'grande', 'géante'], at: 2 },
      options: [{
        id: 'pilotes', title: 'Autos en piste', names: FIELDS.map((f) => `${f[0]} autos`), at: 0, usual: 0,
        set(i) {
          const [many, k] = FIELDS[i];
          while (cars.length < many) makeCar(cars.length);
          count = many;
          cars.forEach((c, n) => (c.g.visible = n < count));
          // La piste suit le nombre d'autos, et se règle ensuite à part.
          const track = ride.options.find((o) => o.id === 'piste');
          track.at = WIDTHS.indexOf(k);
          track.set(track.at);
          if (own >= count) ride.place(0);
          if (mate >= count) mate = -1;
        },
      }, {
        id: 'piste', title: 'Taille de la piste', names: ['petite', 'moyenne-petite', 'normale', 'grande', 'immense', 'géante'], at: 2, usual: 2,
        set(i) {
          wide = WIDTHS[i];
          ride.lift.resize(wide);
          // Une piste plus grande a besoin de place : elle s'envole au-dessus du parc.
          if (wide > 1 && !ride.lift.level) ride.lift.level = 1;
          if (wide <= 1 && ride.lift.level === 1) ride.lift.level = 0;
        },
      }],
      board() {
        hits = 0;
        this.place(0);
        const me = cars[0];
        me.v.set(0, 0);
        me.yaw = -Math.PI / 2;
        me.g.rotation.y = me.yaw;
        return 0;
      },
      place(i) {
        cars[own].rider.visible = true;
        own = i;
        cars[i].rider.visible = false;
        cars[i].g.add(seat);
      },
      leave() { cars[own].rider.visible = true; },
      get yaw() { return cars[own].yaw; },
      get mine() { return cars[own]; },
      get theirs() { return mate >= 0 ? cars[mate] : null; },
      rehide() { cars[own].rider.visible = false; },
      second() {
        const seat2 = new THREE.Group();
        seat2.position.copy(seat.position);
        const size = { title: 'Mon auto', names: ride.size.names, at: 2, set(i) { mateSize = i; } };
        return {
          seat: seat2, size,
          board() {
            mate = own === 1 ? 2 : 1;
            mateSize = size.at;
            mateHits = 0;
            cars[mate].rider.visible = false;
            cars[mate].g.add(seat2);
          },
          leave() { if (mate >= 0) cars[mate].rider.visible = true; seat2.removeFromParent(); mate = -1; },
          rehide() { if (mate >= 0) cars[mate].rider.visible = false; },
          get yaw() { return cars[mate < 0 ? 1 : mate].yaw; },
        };
      },
    };
    rides.push(ride);
    solids.push({ x, z, hw: w / 2, hd: d / 2 });
    const spark = (px, py, pz) => {
      const at = ride.toWorld(px, py + 0.7, pz);
      for (let i = 0; i < 14; i++) effects.spray.emit(tmp.copy(at), look.set(rand(-3, 3), rand(2, 6), rand(-3, 3)), i % 2 ? '#fff1a8' : '#8fe8ff', rand(0.2, 0.45), 2);
    };
    // Jusqu'où le centre d'une auto peut aller : plus elle est grosse, plus tôt son pare-chocs
    // (un ovale) touche la bordure.
    const room = (c) => {
      const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw);
      return [RIM_X - c.size * Math.hypot(1.08 * cos, 1.32 * sin), RIM_Z - c.size * Math.hypot(1.08 * sin, 1.32 * cos)];
    };
    updaters.push((dt, time, on) => {
      quiet -= dt;
      honk -= dt;
      const who = on.get(ride), mine = Boolean(who);
      const live = cars.slice(0, count).filter((c) => !c.out);
      for (const c of live) {
        const i = cars.indexOf(c);
        // Les commandes du joueur qui conduit cette auto, s'il y en a un.
        const ctl = i === own ? who?.main : i === mate ? who?.duo : null;
        // Sur une grande piste, les autos gardent leur taille.
        c.size = ease(c.size, (ctl ? SIZES[i === own ? ride.size.at : mateSize] : 1) / wide, dt, 5);
        c.g.scale.setScalar(c.size);
        c.pole.scale.y = 1 / c.size / wide;
        const px = c.g.position.x - x, pz = c.g.position.z - z;
        let steer, gas, top;
        if (ctl) {
          steer = -ctl.x;
          gas = ctl.y > 0.15 || ctl.boost ? 1 : ctl.y < -0.15 ? -0.5 : 0;
          top = ((ctl.boost ? 9.5 : 6.5) * (0.5 + 0.5 * Math.min(2.6, ride.rate))) / wide;
        } else {
          c.wait -= dt;
          if (c.wait <= 0 || Math.hypot(c.goal.x - px, c.goal.y - pz) < 1.5) {
            c.wait = rand(2, 5);
            // Pendant qu'on joue, les autres visent souvent notre auto.
            if (mine && Math.random() < 0.3) c.goal.set(cars[own].g.position.x - x, cars[own].g.position.z - z);
            else c.goal.set(rand(-HW, HW), rand(-HD, HD));
          }
          // Un coup de klaxon : on s'écarte.
          if (mine && honk > 0) c.goal.set(Math.sign(px - (cars[own].g.position.x - x)) * HW, Math.sign(pz - (cars[own].g.position.z - z)) * HD);
          const turn = Math.atan2(c.goal.x - px, c.goal.y - pz) - c.yaw;
          steer = THREE.MathUtils.clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1, 1);
          // Coincée contre une autre ou contre un bord : on recule, puis l'on part ailleurs.
          c.idle = c.drive < 0.7 / wide ? (c.idle ?? 0) + dt : 0;
          if (c.idle > 0.9) (c.idle = 0), (c.back = 0.8), c.goal.set(rand(-HW, HW), rand(-HD, HD)), (c.wait = 2);
          c.back = Math.max(0, (c.back ?? 0) - dt);
          gas = c.back > 0 ? -0.9 : 1;
          top = ((mine ? 4.2 : 2.6) * (ride.fervour ?? 1)) / wide;
        }
        c.drive = Math.hypot(c.v.x, c.v.y);
        c.yaw += (steer * 2.7 + (c.spin > 0 ? 9 : 0)) * dt;
        c.spin = Math.max(0, (c.spin ?? 0) - dt);
        c.v.x = ease(c.v.x, Math.sin(c.yaw) * gas * top, dt, 1.9);
        c.v.y = ease(c.v.y, Math.cos(c.yaw) * gas * top, dt, 1.9);
        c.g.position.x += c.v.x * dt;
        c.g.position.z += c.v.y * dt;
        const [edgeX, edgeZ] = room(c);
        for (const [axis, limit, centre, key] of [['x', edgeX, x, 'x'], ['z', edgeZ, z, 'y']]) {
          const off = c.g.position[axis] - centre;
          if (Math.abs(off) > limit) {
            c.g.position[axis] = centre + Math.sign(off) * limit;
            if (ctl && Math.abs(c.v[key]) > 3 && quiet <= 0) (quiet = 0.25), sound.boing(), spark(c.g.position.x, c.g.position.y, c.g.position.z);
            c.v[key] *= -0.65;
          }
        }
        // Une rambarde ou le flanc d'une rampe : on glisse le long, ou l'on rebondit.
        const h = c.h ?? 0;
        ride.contain?.(c);
        // Le relief : l'auto suit la pente, qui la freine à la montée et la lance à la descente.
        const gx = c.g.position.x - x, gz = c.g.position.z - z;
        const here = ride.floor(gx, gz, h);
        c.h = here < h ? Math.max(here, h - 9 * dt) : here;
        const lean = (a, b) => THREE.MathUtils.clamp(a - b, -0.9, 0.9);
        const slopeX = lean(ride.floor(gx + 0.5, gz, h), ride.floor(gx - 0.5, gz, h)), slopeZ = lean(ride.floor(gx, gz + 0.5, h), ride.floor(gx, gz - 0.5, h));
        c.v.x -= slopeX * 5 * dt;
        c.v.y -= slopeZ * 5 * dt;
        c.g.position.y = 0.12 + c.h;
        const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw);
        c.g.rotation.order = 'YXZ';
        c.g.rotation.x = -Math.atan(slopeX * sin + slopeZ * cos);
        c.g.rotation.y = c.yaw;
        // La secousse du choc.
        c.bumped = Math.max(0, c.bumped - dt * 3);
        c.g.rotation.z = Math.atan(slopeX * cos - slopeZ * sin) + Math.sin(time * 40) * 0.05 * c.bumped;
      }
      // Les chocs entre autos : elles échangent leur élan.
      for (let n = 0; n < live.length; n++) {
        for (let m = n + 1; m < live.length; m++) {
          const a = live[n], b = live[m];
          let nx = b.g.position.x - a.g.position.x, nz = b.g.position.z - a.g.position.z;
          const dist = Math.hypot(nx, nz);
          const reach = a.size + b.size;
          if (dist >= reach || dist < 0.001 || Math.abs(a.g.position.y - b.g.position.y) > 0.8) continue;
          nx /= dist;
          nz /= dist;
          // La plus grosse des deux bouge moins que l'autre.
          // Un bouclier : on ne bouge plus, c'est l'autre qui encaisse.
          const push = reach - dist, share = a.shield ? 0 : b.shield ? 1 : b.size ** 2 / (a.size ** 2 + b.size ** 2);
          a.g.position.x -= nx * push * share;
          a.g.position.z -= nz * push * share;
          b.g.position.x += nx * push * (1 - share);
          b.g.position.z += nz * push * (1 - share);
          const closing = (a.v.x - b.v.x) * nx + (a.v.y - b.v.y) * nz;
          if (closing <= 0) continue;
          const give = closing * 1.05 + 0.8;
          a.v.x -= nx * give * share * 2;
          a.v.y -= nz * give * share * 2;
          b.v.x += nx * give * (1 - share) * 2;
          b.v.y += nz * give * (1 - share) * 2;
          if (closing < 1.6 / wide) continue;
          a.bumped = b.bumped = 1;
          if (mine) {
            spark((a.g.position.x + b.g.position.x) / 2, a.g.position.y, (a.g.position.z + b.g.position.z) / 2);
            // La plus rapide des deux est celle qui tamponne.
            ride.clash?.(a.drive >= b.drive ? a : b, a.drive >= b.drive ? b : a, closing * wide);
            // Chaque conducteur marque ses propres tamponnages.
            for (const [car, driven, duo] of [[cars[own], who.main, false], [cars[mate], who.duo, true]]) {
              const me = a === car ? a : b === car ? b : null;
              if (!driven || !me || quiet > 0 || me.drive <= 2.5 / wide) continue;
              quiet = 0.45;
              const hit = duo ? ++mateHits : ++hits;
              sound.boing();
              ride.onBump?.(hit, Math.round(closing * wide) * 5, duo);
            }
          }
        }
      }
      // Un choc ne doit pas pousser une auto par-dessus la bordure.
      for (const c of live) {
        const [edgeX, edgeZ] = room(c);
        c.g.position.x = THREE.MathUtils.clamp(c.g.position.x, x - edgeX, x + edgeX);
        c.g.position.z = THREE.MathUtils.clamp(c.g.position.z, z - edgeZ, z + edgeZ);
        ride.contain?.(c);
      }
    });
    raise(ride, from, { x, z, w: w + 2, d: d + 2, color: '#8b4fc4' });
    // La piste ne se règle pas par la taille générale, mais par le nombre d'autos.
    ride.resize = null;
  }

  WHEELS.forEach((spec, n) => {
    const ride = rides[n], sideways = new THREE.Vector2(spec.z, -spec.x).normalize();
    signpost(root, still, ride.spot.x + sideways.x * 2.6, ride.spot.z + sideways.y * 2.6, spec.name, spec.color, Math.atan2(-spec.x, -spec.z));
  });

  lamps(still, bulbs);
  // Les grandes surfaces fixes sont soudées : ampoules et panneaux restent à part.
  bakeByArea(still);

  return {
    rides,
    solids,
    // « on » : pour chaque manège occupé, les commandes de ceux qui y sont.
    update(dt, time, on) {
      for (const ride of rides) ride.lift?.update?.(dt, on.has(ride));
      for (const run of updaters) run(dt, time, on);
    },
  };
}
