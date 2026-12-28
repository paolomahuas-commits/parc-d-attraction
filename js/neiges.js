// 285. Le Parc des neiges : un second parc, relié par le téléphérique. Il n'est construit qu'à la première
// visite (251) : patinoire, piste de luge, chalets, sapins illuminés et bonhomme de neige à bâtir.
import { THREE, applyStyle, mat, settings, rng, noise3 } from './core.js';
import { sound } from './audio.js';
import { SolidGrid } from './park/physics.js';
import { grain } from './effects.js';
import { snowFace } from './saisons.js';
import { compose } from './fete/comptoir.js';
import { paint, glow, box, cyl, ball, cone, put, group, board, bake, lamps, swag } from './park/kit.js';
import { NEIGES, RADIUS, HILL, floor, SNOW_ACTIVITIES } from './hiver/lieu.js';
import { activities } from './hiver/index.js';
import { SNOWMOBILE } from './hiver/circuit.js';

export { NEIGES };
const O = NEIGES;
const RINK = { x: O.x - 21, z: O.z - 3, rx: 15, rz: 11 };
const smooth = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b);

export const onRink = (x, z) => ((x - RINK.x) / RINK.rx) ** 2 + ((z - RINK.z) / RINK.rz) ** 2 < 1;

export function buildNeiges(park, walk, { say, confetti, leave }) {
  const root = group(park.group);
  const still = group(root), moving = group(root);
  const solids = [];
  const rand = rng(1931);
  const snow = paint('#f4f9ff', { rough: 0.95 }), wood = paint('#8a5a3b', { rough: 0.85 }), dark = paint('#5a3a26', { rough: 0.9 }), white = paint('#fff7ef');
  const area = {
    id: 'neiges', name: 'Le Parc des neiges', music: 'flocons', solids,
    spawn: { x: O.x, z: O.z + 24, facing: Math.PI },
    story: 'Le Parc des neiges : douze activités. Suivez les ronds dorés !',
    floor, ceiling: () => Infinity, lip: () => null,
    keepInside(p) {
      const dx = p.x - O.x, dz = p.z - O.z, d = Math.hypot(dx, dz);
      if (d > RADIUS) {
        p.x = O.x + (dx * RADIUS) / d;
        p.z = O.z + (dz * RADIUS) / d;
      }
    },
    place: (pos) => {
      const near = SNOW_ACTIVITIES.find(([, verb]) => spots.some((s) => s.label === verb && Math.hypot(pos.x - s.x, pos.z - s.z) < 7));
      return { name: near?.[0] ?? (onRink(pos.x, pos.z) ? 'La patinoire' : Math.hypot(pos.x - HILL.x, pos.z - HILL.z) < HILL.r ? 'La colline de luge' : 'Le Parc des neiges'), music: 'flocons' };
    },
  };
  // Les tours et les rampes des activités : elles s'ajoutent au relief pour les promeneurs.
  const decks = [];
  area.floor = (x, z) => decks.reduce((h, d) => Math.max(h, d(x, z)), floor(x, z));
  const spots = [];
  const spot = (x, z, label, verb, run, r = 1.6, y) => {
    const s = { kind: 'use', x, z, r, label, verb, use: (guest) => run(guest), ...(y === undefined ? {} : { y }) };
    s.mark = put(root, new THREE.TorusGeometry(r * 0.78, 0.07, 6, 40).rotateX(Math.PI / 2), mat('#ffc531', { glow: [0.9, 2] }), [x, (y ?? 0) + 0.1, z]);
    spots.push(s);
    park.spots.push(s);
    return s;
  };

  // ---------- Le sol, la colline et les montagnes ----------
  {
    const g = new THREE.PlaneGeometry(430, 430, 215, 215).rotateX(-Math.PI / 2);
    const p = g.attributes.position, colors = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + O.x, z = p.getZ(i) + O.z;
      p.setXYZ(i, x, floor(x, z), z);
      c.set('#eef5fd').multiplyScalar(0.94 + noise3(x * 0.13, 2, z * 0.13) * 0.11).toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const pair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95 });
    const ground = new THREE.Mesh(g, pair[settings.style]);
    ground.userData.pair = pair;
    ground.receiveShadow = true;
    root.add(ground);
    for (let i = 0; i < 18; i++) {
      // Les sommets restent au-delà des pistes : leur pied ne doit jamais empiéter sur le parc.
      const a = (i / 18) * Math.PI * 2 + rand() * 0.2, h = 40 + rand() * 40, r = h * 0.62, d = 132 + r + rand() * 12;
      put(still, cone(r, h, 7), paint('#8fa6c8', { rough: 1 }), [O.x + Math.sin(a) * d, h / 2 - 3, O.z + Math.cos(a) * d]);
      put(still, cone(r * 0.425, h * 0.42, 7), snow, [O.x + Math.sin(a) * d, h * 0.79 - 3 + 0.3, O.z + Math.cos(a) * d]);
    }
  }

  // ---------- Les sapins ----------
  const fir = (x, z, size, lit = false) => {
    const y = floor(x, z);
    put(still, cyl(0.16 * size, 0.2 * size, 0.8 * size, 8), dark, [x, y + 0.4 * size, z]);
    for (let k = 0; k < 3; k++) {
      put(still, cone((1.45 - k * 0.33) * size, 1.5 * size, 10), paint('#2a6a4a', { rough: 0.9 }), [x, y + (1.3 + k * 0.85) * size, z]);
      put(still, cone((0.78 - k * 0.18) * size, 0.45 * size, 10), snow, [x, y + (1.87 + k * 0.85) * size, z]);
    }
    if (lit) {
      for (let k = 0; k < 14; k++) {
        const a = k * 2.4, h = 0.85 + k * 0.17, r = (1.25 - k * 0.075) * size;
        put(still, ball(0.09 * size), glow(['#ff5d97', '#8fe0ff', '#ffd23f', '#9fff9a'][k % 4], 0.8, 2.6), [x + Math.sin(a) * r, y + h * size, z + Math.cos(a) * r]);
      }
    }
    solids.push({ x, z, r: 0.75 * size });
  };
  // La forêt ferme le parc ; la piste des motoneiges la traverse.
  const nearTrail = (x, z) => SNOWMOBILE.some(([ax, az], i) => {
    const [bx, bz] = SNOWMOBILE[(i + 1) % SNOWMOBILE.length];
    const k = THREE.MathUtils.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
    return Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k) < 7;
  });
  for (let i = 0; i < 190; i++) {
    const a = rand() * Math.PI * 2, d = 96 + rand() * 32, x = O.x + Math.sin(a) * d, z = O.z + Math.cos(a) * d;
    if (z < O.z - 60 && Math.abs(x - O.x) < 52) continue; // la montagne reste dégagée
    if (nearTrail(x - O.x, z - O.z)) continue;
    fir(x, z, 1 + rand() * 1.1, i % 6 === 0);
  }
  fir(O.x, O.z - 4, 2.4, true);
  put(still, ball(0.45), glow('#ffd23f', 1.4, 3), [O.x, 9.4, O.z - 4]);

  // ---------- La patinoire ----------
  {
    const ice = new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2).scale(RINK.rx, 1, RINK.rz);
    put(still, ice, paint('#a8dcf5', { rough: 0.08, metal: 0.25 }), [RINK.x, 0.03, RINK.z]);
    // Une vraie patinoire publique : bordure fermée à deux entrées, main courante, panneaux,
    // vitres aux deux bouts, tapis tout autour, projecteurs et portique.
    const rx = RINK.rx + 0.6, rz = RINK.rz + 0.6, round = (a) => [RINK.x + Math.cos(a) * rx, RINK.z + Math.sin(a) * rz];
    const ADS = ['#2f6fb8', '#e2475f', '#2f9a6a', '#ffb52e'], glass = new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false });
    for (let i = 0; i < 96; i++) {
      const [x0, z0] = round((i / 96) * Math.PI * 2), [x1, z1] = round(((i + 1) / 96) * Math.PI * 2);
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0), turn = [0, Math.atan2(-(z1 - z0), x1 - x0), 0];
      if ((z > RINK.z && Math.abs(x - RINK.x) < 1.9) || (x > RINK.x && Math.abs(z - RINK.z) < 1.9)) continue; // les deux entrées
      put(still, box(len + 0.04, 0.98, 0.16, 0.02), white, [x, 0.5, z], turn);
      put(still, box(len + 0.06, 0.1, 0.24, 0.02), paint('#e2475f'), [x, 1.04, z], turn);
      put(still, box(len + 0.05, 0.16, 0.19, 0.02), paint('#ffc531'), [x, 0.09, z], turn);
      if (i % 4 < 2) put(still, box(len + 0.02, 0.42, 0.18, 0.02), paint(ADS[Math.floor(i / 4) % ADS.length]), [x, 0.58, z], turn);
      if (Math.abs(Math.cos((i / 96) * Math.PI * 2)) > 0.8) {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(len, 0.8, 0.04), glass);
        pane.position.set(x, 1.5, z);
        pane.rotation.y = turn[1];
        root.add(pane);
        put(still, box(0.06, 0.85, 0.06), paint('#8fa0b8', { metal: 0.6, rough: 0.3 }), [x0, 1.5, z0]);
      }
      solids.push({ x, z, r: 0.45, h: 1.1 });
    }
    put(still, new THREE.RingGeometry(1.01, 1.13, 96).rotateX(-Math.PI / 2).scale(rx, 1, rz), paint('#3b4256', { rough: 1 }), [RINK.x, 0.025, RINK.z]);
    for (const [r0, r1, color] of [[2.1, 2.3, '#e2475f'], [0.3, 0.55, '#3f7fd8']]) put(still, new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), paint(color), [RINK.x, 0.045, RINK.z]);
    for (const s of [-1, 1]) put(still, box(0.16, 0.012, RINK.rz * 1.7, 0.004), paint('#3f7fd8'), [RINK.x + s * 6, 0.04, RINK.z]);
    // Les quatre mâts à projecteurs, reliés par des guirlandes.
    const masts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [RINK.x + sx * (rx * 0.82 + 1.4), RINK.z + sz * (rz * 0.82 + 1.4)]);
    masts.forEach(([x, z], i) => {
      put(still, cyl(0.12, 0.17, 6.4, 10), dark, [x, 3.2, z]);
      put(still, box(1.1, 0.42, 0.3, 0.08), glow('#fff4cf', 1.6, 3.2), [x, 6.5, z], [0, Math.atan2(RINK.x - x, RINK.z - z), 0]);
      solids.push({ x, z, r: 0.25 });
      const [nx, nz] = masts[(i + 1) % 4];
      // Pas de guirlande côté entrée : elle passerait devant la caméra.
      if (i !== 2) lamps(still, swag([x, 6, z], [nx, 6, nz], 26, 0.9));
    });
    // Le portique d'entrée et la cabane de location des patins.
    const gate = [RINK.x, RINK.z + rz + 0.5];
    for (const s of [-1, 1]) {
      put(still, cyl(0.14, 0.16, 3.6, 10), paint('#2f6fb8'), [gate[0] + s * 2.2, 1.8, gate[1]]);
      put(still, ball(0.2), glow('#ffd23f', 1.2, 2.8), [gate[0] + s * 2.2, 3.75, gate[1]]);
      solids.push({ x: gate[0] + s * 2.2, z: gate[1], r: 0.25 });
    }
    const title = board('Patinoire municipale', '#2f6fb8', 4.6, 0.8);
    title.position.set(gate[0], 3.3, gate[1] + 0.02);
    still.add(title);
    const hut = group(still, RINK.x + 8, 0, RINK.z + rz + 3, Math.PI);
    put(hut, box(3.4, 2.3, 2.2, 0.08), paint('#c0405a', { rough: 0.6 }), [0, 1.15, 0]);
    put(hut, box(3.9, 0.22, 2.8, 0.08), snow, [0, 2.42, 0]);
    put(hut, box(2.4, 0.9, 0.1), glow('#ffd59a', 0.5, 1.8), [0, 1.35, 1.08]);
    put(hut, box(2.7, 0.14, 0.5, 0.04), dark, [0, 0.86, 1.25]);
    for (let i = 0; i < 6; i++) {
      put(hut, box(0.16, 0.22, 0.34, 0.06), paint(ADS[i % 4]), [-1 + i * 0.4, 1.06, 1.28]);
      put(hut, box(0.02, 0.05, 0.4), paint('#cfd6e2', { metal: 0.9, rough: 0.2 }), [-1 + i * 0.4, 0.94, 1.28]);
    }
    const rent = board('Location de patins', '#c0405a', 3.1, 0.56);
    rent.position.set(0, 2.02, 1.14);
    hut.add(rent);
    for (const dx of [-1.1, 1.1]) solids.push({ x: RINK.x + 8 + dx, z: RINK.z + rz + 3, r: 1.3, tall: 3 });
    // Les gradins, côté montagne.
    const stand = RINK.z - rz - 1.7;
    for (let row = 0; row < 3; row++) {
      put(still, box(19, 0.4 + row * 0.42, 0.9, 0.04), paint(row % 2 ? '#8a5a3b' : '#9a6b45'), [RINK.x, (0.4 + row * 0.42) / 2, stand - row * 0.92]);
      put(still, box(19, 0.06, 0.3, 0.02), snow, [RINK.x, 0.42 + row * 0.42, stand - row * 0.92 - 0.3]);
    }
    for (let x = -9; x <= 9; x += 1.8) solids.push({ x: RINK.x + x, z: stand - 0.9, r: 1.2, h: 1.6 });
  }

  // ---------- Les chalets ----------
  const chalet = (x, z, ry, name, color) => {
    const g = group(still, x, 0, z, ry);
    put(g, box(5, 2.8, 4, 0.08), wood, [0, 1.4, 0]);
    for (let k = 0; k < 6; k++) put(g, box(5.06, 0.06, 4.06, 0.02), dark, [0, 0.35 + k * 0.45, 0]);
    for (const s of [-1, 1]) {
      const roof = put(g, box(3.3, 0.2, 4.8, 0.06), paint(color, { rough: 0.7 }), [s * 1.35, 3.55, 0]);
      roof.rotation.z = -s * 0.56;
      const cap = put(g, box(2.9, 0.16, 4.7, 0.06), snow, [s * 1.3, 3.76, 0]);
      cap.rotation.z = -s * 0.56;
    }
    put(g, box(2.4, 1.2, 0.12), glow('#ffd59a', 0.55, 1.9), [0, 1.6, 2.02]);
    put(g, box(2.7, 0.16, 0.6, 0.04), dark, [0, 0.95, 2.25]);
    const sign = board(name, color, 3.4, 0.62);
    sign.position.set(0, 2.62, 2.12);
    g.add(sign);
    lamps(g, swag([-2.5, 3, 2.3], [2.5, 3, 2.3], 13, 0.25));
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const dx of [-1.5, 0, 1.5]) solids.push({ x: x + c * dx, z: z - s * dx, r: 2, tall: 4 });
  };
  chalet(O.x - 8, O.z - 28, 0.15, 'Chocolat chaud', '#c0405a');
  chalet(O.x + 8, O.z - 29, -0.15, 'Crêpes du refuge', '#2f6fb8');
  chalet(O.x - 36, O.z + 18, 1.9, 'Le refuge', '#2f7a4a');
  spot(O.x - 7.6, O.z - 24.4, 'Boire un chocolat chaud', 'Déguster', (g) => compose(g.park, g, 'chocolat'));
  spot(O.x + 7.6, O.z - 25.4, 'Goûter une crêpe du refuge', 'Déguster', (g) => compose(g.park, g, 'crepes'));

  // ---------- Le bonhomme de neige ----------
  const man = group(moving, O.x + 2, 0, O.z + 8);
  const parts = [
    put(man, ball(0.7, 20, 16), snow, [0, 0.6, 0]),
    put(man, ball(0.5, 18, 14), snow, [0, 1.55, 0]),
  ];
  const head = group(man, 0, 2.2, 0);
  put(head, ball(0.34, 16, 12), snow, [0, 0, 0]);
  put(head, cone(0.07, 0.34, 8).rotateX(Math.PI / 2), paint('#ff7a2e'), [0, 0, 0.46]);
  put(head, cyl(0.4, 0.4, 0.07, 16), paint('#2b2b33'), [0, 0.3, 0]);
  put(head, cyl(0.25, 0.25, 0.4, 16), paint('#2b2b33'), [0, 0.52, 0]);
  put(head, new THREE.TorusGeometry(0.28, 0.07, 8, 20).rotateX(Math.PI / 2), paint('#e2475f'), [0, -0.22, 0]);
  put(head, box(0.15, 0.45, 0.07, 0.02), paint('#e2475f'), [0.16, -0.46, 0.46], [-0.3, 0, 0.14]);
  // La tête reçoit les yeux, la bouche, les boutons et les bras, dans le repère du bonhomme.
  const face = group(head, 0, -2.2, 0);
  snowFace(face, 2.2, 0.34, 1.55, 0.5);
  parts.push(head);
  let stage = 0;
  const showMan = () => parts.forEach((p, i) => (p.visible = i < stage));
  showMan();
  solids.push({ x: man.position.x, z: man.position.z, r: 0.75, h: 1.4 });
  spot(man.position.x, man.position.z + 1.9, 'Bâtir le bonhomme de neige', 'Rouler une boule', () => {
    stage = stage >= 3 ? 0 : stage + 1;
    showMan();
    sound.note(4 + stage * 3, 0.16);
    if (stage === 3) {
      confetti.burst(new THREE.Vector3(man.position.x, 3, man.position.z), 120, 4, 0.5);
      say('Le bonhomme de neige est terminé !');
    } else say(stage ? `Boule ${stage} sur 3.` : 'On recommence.');
  }, 1.3);

  // ---------- La luge ----------
  const run = new THREE.CatmullRomCurve3([[0, 0], [5, 3], [8, 9], [5, 14], [-2, 15.5], [-8, 14], [-10, 19], [-7, 23]]
    .map(([dx, dz]) => new THREE.Vector3(HILL.x + dx, floor(HILL.x + dx, HILL.z + dz) + 0.05, HILL.z + dz)));
  for (let i = 0; i <= 60; i++) {
    const p = run.getPointAt(i / 60), t = run.getTangentAt(i / 60);
    for (const s of [-1, 1]) put(still, ball(0.16), i % 2 ? paint('#3f9bd8') : white, [p.x - t.z * s * 1.1, p.y + 0.08, p.z + t.x * s * 1.1]);
  }
  const sled = group(moving);
  put(sled, box(0.72, 0.09, 1.6, 0.04), paint('#e2475f', { rough: 0.35 }), [0, 0.19, 0.05]);
  put(sled, box(0.5, 0.24, 0.42, 0.08), paint('#ffc531'), [0, 0.34, -0.36]);
  for (const s of [-1, 1]) put(sled, box(0.07, 0.07, 1.8, 0.02), wood, [s * 0.3, 0.07, 0.1]);
  const seat = new THREE.Group();
  seat.position.set(0, 0.1, -0.36);
  sled.add(seat);
  const state = { u: 0, wait: 0 };
  const place = () => {
    const p = run.getPointAt(state.u), t = run.getTangentAt(state.u);
    sled.position.copy(p);
    sled.rotation.set(Math.atan2(-t.y, Math.hypot(t.x, t.z)), Math.atan2(t.x, t.z), 0, 'YXZ');
    luge.yaw = sled.rotation.y;
  };
  const end = run.getPointAt(1);
  const luge = {
    id: 'luge', name: 'La luge', pose: 'car', seat, distance: 7, eyeHeight: 1.35, places: 1, follow: true, yaw: 0, done: false, options: [], actName: 'Crier de joie',
    spot: { x: end.x, z: end.z + 2.4 },
    board() {
      state.u = 0;
      state.wait = 1.2;
      luge.done = false;
      place();
      return 0;
    },
    second() { return { seat, board() {}, leave() {} }; },
    leave() {},
    act(rider) { rider.cheer(); sound.voice('wouhou'); },
  };
  place();
  park.allRides.push(luge);
  const lugeSpot = spot(luge.spot.x, luge.spot.z, 'Faire de la luge', 'Glisser', () => {});
  lugeSpot.kind = 'ride';
  lugeSpot.ride = luge;

  // ---------- Les allées damées, les réverbères et les congères ----------
  {
    const path = paint('#d5e2f1', { rough: 0.95 });
    const strip = (x0, z0, x1, z1, w = 2.6) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      put(still, box(w, 0.04, len, 0.01), path, [O.x + (x0 + x1) / 2, 0.01, O.z + (z0 + z1) / 2], [0, Math.atan2(x1 - x0, z1 - z0), 0]);
    };
    strip(0, 32, 0, 2, 3.6);
    strip(0, 2, -7.6, -22);
    strip(0, 2, 7.6, -23);
    strip(0, 6, -5.4, -3);
    strip(0, 12, -21, 10);
    strip(0, 2, 14, -10);
    for (const [x, z] of [[-3, 27], [3, 19], [-3, 11], [4, 2], [-6, -13], [6, -14], [-13, 12], [13, -5], [-16, -24], [16, -26]]) {
      put(still, cyl(0.07, 0.1, 3, 8), dark, [O.x + x, 1.5, O.z + z]);
      put(still, box(0.34, 0.42, 0.34, 0.08), glow('#ffdf9a', 0.8, 2.4), [O.x + x, 3.15, O.z + z]);
      put(still, cone(0.34, 0.26, 4).rotateY(Math.PI / 4), snow, [O.x + x, 3.5, O.z + z]);
      solids.push({ x: O.x + x, z: O.z + z, r: 0.16 });
    }
    for (const [x, z, k] of [[-8, 27, 1.3], [8, 26, 1.1], [11, 15, 1.6], [-11, 22, 0.9], [14, 24, 1.2], [-4, -36, 1.8], [30, 8, 1.7], [-38, -12, 2], [6, 16, 0.7], [-9, 17, 0.6]]) {
      put(still, ball(1, 18, 10).scale(k * 1.5, k * 0.5, k), snow, [O.x + x, 0, O.z + z]);
      solids.push({ x: O.x + x, z: O.z + z, r: k * 0.9, h: k * 0.45 });
    }
    // Des bancs rouges, des skis plantés et une pile de cadeaux au pied du grand sapin.
    for (const [x, z, ry] of [[-4.2, 14, Math.PI / 2], [4.2, 9, -Math.PI / 2], [-7.5, -19, 0.6]]) {
      const g = group(still, O.x + x, 0, O.z + z, ry);
      put(g, box(1.9, 0.14, 0.6, 0.04), paint('#e2475f'), [0, 0.5, 0]);
      put(g, box(1.9, 0.55, 0.12, 0.04), paint('#e2475f'), [0, 0.9, -0.3]);
      for (const s of [-0.75, 0.75]) put(g, box(0.12, 0.5, 0.55, 0.02), dark, [s, 0.25, 0]);
      solids.push({ x: O.x + x, z: O.z + z, r: 0.7, h: 0.7 });
    }
    for (let i = 0; i < 6; i++) put(still, box(0.12, 2, 0.04, 0.02), paint(['#e2475f', '#3f9bd8', '#ffb52e'][i % 3]), [O.x + 11.4 + i * 0.34, 0.95, O.z - 22.5], [-0.12, 0, (i % 2 ? 1 : -1) * 0.04]);
    for (const [x, z, k, color] of [[-1.6, -2.2, 0.8, '#e2475f'], [1.7, -2.4, 0.6, '#3f9bd8'], [0.6, -1.6, 0.45, '#ffc531'], [-0.8, -1.5, 0.4, '#7c5cd6']]) {
      put(still, box(k, k, k, 0.04), paint(color, { rough: 0.4 }), [O.x + x, k / 2, O.z - 4 + z + 4.4]);
      put(still, box(k + 0.02, k + 0.02, k * 0.18, 0.02), paint('#fff7ef'), [O.x + x, k / 2, O.z - 4 + z + 4.4]);
    }
  }

  // ---------- Le retour ----------
  {
    const x = O.x, z = O.z + 33;
    for (const s of [-1, 1]) {
      put(still, cyl(0.2, 0.24, 4.4, 10), wood, [x + s * 3, 2.2, z]);
      solids.push({ x: x + s * 3, z, r: 0.3 });
    }
    for (const turn of [0, Math.PI]) {
      const sign = board('Téléphérique : retour au parc', '#2f6fb8', 5.6, 0.8);
      sign.position.set(x, 4.3, z + (turn ? -0.1 : 0.1));
      sign.rotation.y = turn;
      root.add(sign);
    }
    lamps(still, swag([x - 3, 4, z], [x + 3, 4, z], 15, 0.4));
    spot(x, z - 1.6, 'Reprendre le téléphérique', 'Rentrer', () => leave(), 1.5);
  }

  const hiver = activities({ park, root, still, moving, solids, spot, floor, say, confetti, rand, fir, dirty: () => area.grid?.dirty(), deck: (d) => decks.push(d) });

  bake(still);
  applyStyle(root);
  area.grid = new SolidGrid(solids);
  area.group = root;
  root.visible = false;

  // ---------- La neige qui tombe ----------
  const N = 900;
  const flakes = Array.from({ length: N }, () => ({ x: (rand() - 0.5) * 50, y: rand() * 16, z: (rand() - 0.5) * 50, p: rand() * 7 }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const fall = new THREE.Points(geo, grain({ color: '#ffffff', size: 0.14, opacity: 0.9 }));
  fall.frustumCulled = false;
  root.add(fall);

  const glide = new WeakMap();
  area.update = (dt, time, walkers) => {
    root.visible = walkers.length > 0;
    if (!walkers.length) return;
    hiver.update(dt, time, walkers);
    const focus = walkers[0].pos, p = geo.attributes.position;
    flakes.forEach((f, i) => {
      f.y -= dt * 0.9;
      if (f.y < 0) f.y += 16;
      p.setXYZ(i, focus.x + ((((f.x + Math.sin(time * 0.5 + f.p) - focus.x) % 50) + 75) % 50) - 25, f.y, focus.z + ((((f.z - focus.z) % 50) + 75) % 50) - 25);
    });
    p.needsUpdate = true;
    // Sur la glace, on continue sur son élan : le corps suit la volonté avec retard.
    for (const w of walkers) {
      let v = glide.get(w);
      if (!v) glide.set(w, (v = new THREE.Vector2()));
      if (!onRink(w.pos.x, w.pos.z) || w.pos.y > 0.3) {
        v.set(w.vel.x, w.vel.z);
        continue;
      }
      const keep = Math.exp(-1.1 * dt);
      v.set(w.vel.x + (v.x - w.vel.x) * keep, w.vel.z + (v.y - w.vel.z) * keep);
      w.pos.x += (v.x - w.vel.x) * dt;
      w.pos.z += (v.y - w.vel.z) * dt;
      area.grid.resolve(w.pos, w.hero.travel.radius, w.pos.y);
    }
    // La luge dévale tant que quelqu'un est dessus.
    if (park.guests.some((g) => g.base === luge && g.riding)) {
      if (state.wait > 0) state.wait -= dt;
      else if (state.u < 1) {
        state.u = Math.min(1, state.u + (dt * (6 + 9 * smooth(0, 0.3, state.u) * (1 - smooth(0.8, 1, state.u))) * (luge.rate ?? 1)) / run.getLength());
        if (state.u === 1) luge.done = true;
      }
      place();
    } else if (state.u) {
      state.u = 0;
      place();
    }
    for (const s of spots) s.mark.scale.setScalar(1 + Math.sin(time * 2 + s.x) * 0.04);
  };
  return area;
}
