// 285. Le Parc des neiges : un second parc, relié par le téléphérique. Il n'est construit qu'à la première
// visite (251) : patinoire, colline de luge, chalets, sapins illuminés et bonhomme de neige à bâtir.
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
    floor, ceiling: () => Infinity, lip: () => null, center: O,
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
    const p = g.attributes.position, colors = new Float32Array(p.count * 3), c = new THREE.Color(), shade = new THREE.Color('#d3e3f8');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + O.x, z = p.getZ(i) + O.z;
      p.setXYZ(i, x, floor(x, z), z);
      // De grandes nappes bleutées dans les creux, et un grain fin : la neige n'est jamais unie.
      const wide = noise3(x * 0.035, 1, z * 0.035), fine = noise3(x * 0.21, 2, z * 0.21);
      c.set('#f6faff').lerp(shade, THREE.MathUtils.clamp((0.55 - wide) * 1.5, 0, 0.8)).multiplyScalar(0.96 + fine * 0.08).toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const pair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.95 });
    const ground = new THREE.Mesh(g, pair[settings.style]);
    ground.userData.pair = pair;
    ground.receiveShadow = true;
    root.add(ground);

    // La neige qui scintille au soleil.
    const glints = new Float32Array(2400 * 3);
    for (let i = 0; i < 2400; i++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 90, x = O.x + Math.sin(a) * d, z = O.z + Math.cos(a) * d;
      glints.set([x, floor(x, z) + 0.05, z], i * 3);
    }
    const spark = new THREE.BufferGeometry();
    spark.setAttribute('position', new THREE.BufferAttribute(glints, 3));
    root.add(new THREE.Points(spark, grain({ color: '#ffffff', size: 0.09, opacity: 0.85 })));

    // Les sommets : des arêtes irrégulières, la roche en bas, la neige en haut. Et devant eux, des
    // collines rondes qui donnent de la profondeur. Leur pied n'empiète jamais sur le parc.
    const spots3 = [], tints = [];
    const rock = new THREE.Color('#6d83a8'), dusk = new THREE.Color('#93a9cc'), cap = new THREE.Color('#ffffff');
    const mountain = (cx, cz, r, h, seed, soft = false) => {
      const RINGS = 14, SIDES = 28;
      const point = (i, j) => {
        const t = i / RINGS, a = (j % SIDES) / SIDES * Math.PI * 2;
        const ridge = soft ? 1 + noise3(Math.cos(a) * 1.4 + seed, t * 2, Math.sin(a) * 1.4) * 0.3 : 0.72 + noise3(Math.cos(a) * 2.6 + seed, t * 3.5, Math.sin(a) * 2.6) * 0.62;
        const rr = r * Math.pow(1 - t, soft ? 0.55 : 1.05) * (i === RINGS ? 0 : ridge);
        const bump = soft || i === 0 || i === RINGS ? 0 : (noise3(j * 1.7 + seed, i * 1.3, 4) - 0.5) * h * 0.09;
        return [cx + Math.sin(a) * rr, -3 + h * t + bump, cz + Math.cos(a) * rr];
      };
      const colour = (i, j) => {
        const t = i / RINGS;
        if (soft) return c.set('#e6f0fc').lerp(dusk, noise3(i * 0.7, j * 0.4, seed) * 0.35);
        const line = 0.5 + (noise3((j % SIDES) * 0.85 + seed, 0, 1) - 0.5) * 0.42;
        return t > line ? c.copy(cap).lerp(dusk, noise3((j % SIDES) * 1.3, i * 1.1, seed) * 0.28) : c.copy(rock).lerp(dusk, noise3((j % SIDES) * 0.9 + 3, i * 0.8, seed) * 0.9);
      };
      for (let i = 0; i < RINGS; i++) {
        for (let j = 0; j < SIDES; j++) {
          const q = [[i, j], [i + 1, j + 1], [i + 1, j], [i, j], [i, j + 1], [i + 1, j + 1]];
          // Une couleur par facette : des arêtes nettes, comme sur une vraie montagne.
          for (let k = 0; k < 6; k++) {
            const [ri, rj] = q[k], mid = k < 3 ? [i, j] : [i, j + 1];
            spots3.push(...point(ri, rj));
            const tone = colour(mid[0], mid[1]);
            tints.push(tone.r, tone.g, tone.b);
          }
        }
      }
    };
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + rand() * 0.2, h = 40 + rand() * 40, r = h * 0.62, d = 132 + r * 1.35 + rand() * 12;
      mountain(O.x + Math.sin(a) * d, O.z + Math.cos(a) * d, r, h, i * 7.3);
      // Un sommet plus petit, accolé.
      const b = a + 0.17;
      mountain(O.x + Math.sin(b) * (d - 4), O.z + Math.cos(b) * (d - 4), r * 0.6, h * 0.55, i * 3.1 + 40);
    }
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + rand() * 0.15, r = 13 + rand() * 9, d = 140 + rand() * 14;
      mountain(O.x + Math.sin(a) * d, O.z + Math.cos(a) * d, r, 6 + rand() * 9, i * 5.7 + 80, true);
    }
    const range = new THREE.BufferGeometry();
    range.setAttribute('position', new THREE.Float32BufferAttribute(spots3, 3));
    range.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
    range.computeVertexNormals();
    const peaks = new THREE.Mesh(range, pair[settings.style]);
    peaks.userData.pair = pair;
    root.add(peaks);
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

  // La fumée des cheminées : des volutes qui montent et recommencent.
  const smokes = [];
  {
    const veil = new THREE.MeshBasicMaterial({ color: '#dfe6f2', transparent: true, opacity: 0.5, depthWrite: false });
    const puff = new THREE.SphereGeometry(0.3, 10, 8);
    for (const [x, z, ry] of [[-8, -28, 0.15], [8, -29, -0.15], [-36, 18, 1.9]]) {
      const cx = O.x + x + Math.cos(ry) * 1.5 - Math.sin(ry) * 0.9, cz = O.z + z - Math.sin(ry) * 1.5 - Math.cos(ry) * 0.9;
      put(still, box(0.55, 1.5, 0.55, 0.05), paint('#8a8f9c', { rough: 1 }), [cx, 3.9, cz]);
      put(still, box(0.72, 0.16, 0.72, 0.05), snow, [cx, 4.7, cz]);
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(puff, veil.clone());
        root.add(m);
        smokes.push({ m, x: cx, z: cz, at: i / 5 });
      }
    }
  }

  // Le marché d'hiver, les bonshommes de neige et les sculptures de glace.
  {
    const stall = (x, z, ry, name, color, goods) => {
      const g = group(still, O.x + x, 0, O.z + z, ry);
      put(g, box(2.6, 0.95, 1.1, 0.06), wood, [0, 0.48, 0]);
      put(g, box(2.75, 0.1, 1.25, 0.03), dark, [0, 0.99, 0]);
      for (const sx of [-1.25, 1.25]) for (const sz of [-0.5, 0.5]) put(g, cyl(0.05, 0.05, 2.5, 8), dark, [sx, 1.25, sz]);
      for (let i = 0; i < 6; i++) put(g, box(0.48, 0.09, 1.5, 0.02), paint(i % 2 ? '#fff7ef' : color), [-1.2 + i * 0.48, 2.55, 0.12], [0.2, 0, 0]);
      put(g, box(2.9, 0.12, 0.5, 0.05), snow, [0, 2.72, -0.42], [0.2, 0, 0]);
      lamps(g, swag([-1.3, 2.34, 0.82], [1.3, 2.34, 0.82], 9, 0.18));
      const sign = board(name, color, 2.4, 0.46);
      sign.position.set(0, 2.08, 0.62);
      g.add(sign);
      for (let i = 0; i < 7; i++) {
        const at = [-1.05 + i * 0.35, 1.14, 0.3];
        if (goods === 'tasses') {
          put(g, cyl(0.1, 0.085, 0.2, 10), paint(i % 2 ? '#e2475f' : '#fff7ef'), at);
          put(g, ball(0.07, 8, 6), paint('#8a5236'), [at[0], 1.25, at[2]]);
        } else if (goods === 'bonnets') {
          put(g, cone(0.13, 0.26, 10), paint(['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a'][i % 4]), [at[0], 1.18, at[2]]);
          put(g, ball(0.05, 8, 6), snow, [at[0], 1.33, at[2]]);
        } else {
          put(g, box(0.22, 0.22, 0.22, 0.03), paint(['#7c5cd6', '#ff5d97', '#12b5a5'][i % 3]), [at[0], 1.16, at[2]]);
          put(g, box(0.05, 0.24, 0.24, 0.01), paint('#ffd23f'), [at[0], 1.16, at[2]]);
        }
      }
      solids.push({ x: O.x + x, z: O.z + z, r: 1.4, tall: 3 });
    };
    stall(-7.4, 22, Math.PI / 2, 'Marrons chauds', '#b0502f', 'tasses');
    stall(7.6, 20, -Math.PI / 2, 'Bonnets et gants', '#2f6fb8', 'bonnets');
    stall(7.6, 8.5, -Math.PI / 2, 'Souvenirs', '#7c5cd6', 'cadeaux');
    const snowman = (x, z, ry, color) => {
      const g = group(still, O.x + x, floor(O.x + x, O.z + z), O.z + z, ry);
      put(g, ball(0.55, 16, 12), snow, [0, 0.45, 0]);
      put(g, ball(0.4, 16, 12), snow, [0, 1.17, 0]);
      put(g, ball(0.29, 16, 12), snow, [0, 1.72, 0]);
      put(g, cone(0.06, 0.28, 8).rotateX(Math.PI / 2), paint('#ff8a1f'), [0, 1.72, 0.4]);
      for (const s of [-1, 1]) {
        put(g, ball(0.045, 8, 6), paint('#20242e'), [s * 0.11, 1.82, 0.26]);
        put(g, cyl(0.025, 0.03, 0.75, 6), dark, [s * 0.62, 1.25, 0], [0, 0, s * 1.05]);
      }
      put(g, new THREE.TorusGeometry(0.29, 0.07, 8, 20).rotateX(Math.PI / 2), paint(color), [0, 1.46, 0]);
      put(g, box(0.14, 0.45, 0.06, 0.02), paint(color), [0.18, 1.25, 0.34], [-0.2, 0, 0.12]);
      put(g, cyl(0.25, 0.25, 0.06, 16), paint('#20242e'), [0, 1.98, 0]);
      put(g, cyl(0.17, 0.17, 0.3, 16), paint('#20242e'), [0, 2.14, 0]);
      solids.push({ x: O.x + x, z: O.z + z, r: 0.65, h: 2.2 });
    };
    snowman(-10, 4, 0.9, '#e2475f');
    snowman(12, 29, -2.4, '#2fbf6a');
    snowman(-24, 26, 1.2, '#3f7fd8');
    // Les sculptures de glace, sur leur socle : un cygne, un ours et une étoile.
    const frost = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.15 });
    const sculpture = (x, z, make) => {
      put(still, cyl(0.9, 1, 0.45, 20), snow, [O.x + x, 0.22, O.z + z]);
      const g = new THREE.Group();
      g.position.set(O.x + x, 0.45, O.z + z);
      const add = (geo, pos, rot) => {
        const m = new THREE.Mesh(geo, frost);
        m.position.set(...pos);
        if (rot) m.rotation.set(...rot);
        g.add(m);
      };
      make(add);
      root.add(g);
      solids.push({ x: O.x + x, z: O.z + z, r: 1, h: 2.2 });
    };
    sculpture(-4.8, 17.5, (add) => {
      add(new THREE.SphereGeometry(0.5, 18, 14).scale(1, 0.75, 1.4), [0, 0.42, 0]);
      add(new THREE.TorusGeometry(0.34, 0.11, 10, 20, Math.PI * 1.2), [0, 1, 0.55], [0, -Math.PI / 2, 0.2]);
      add(new THREE.SphereGeometry(0.17, 14, 10), [0, 1.28, 0.82]);
      add(new THREE.ConeGeometry(0.07, 0.26, 8), [0, 1.24, 1.05], [Math.PI / 2 + 0.3, 0, 0]);
      for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.42, 14, 10).scale(0.18, 0.75, 1.25), [s * 0.5, 0.7, -0.15], [-0.35, 0, s * 0.3]);
    });
    sculpture(4.8, 15.5, (add) => {
      add(new THREE.SphereGeometry(0.52, 18, 14).scale(1, 1.15, 0.95), [0, 0.55, 0]);
      add(new THREE.SphereGeometry(0.34, 16, 12), [0, 1.42, 0.05]);
      add(new THREE.SphereGeometry(0.15, 12, 10), [0, 1.36, 0.34]);
      for (const s of [-1, 1]) {
        add(new THREE.SphereGeometry(0.12, 12, 10), [s * 0.24, 1.72, 0]);
        add(new THREE.CapsuleGeometry(0.13, 0.42, 6, 12), [s * 0.5, 0.75, 0.2], [0.5, 0, s * 0.5]);
        add(new THREE.CapsuleGeometry(0.17, 0.2, 6, 12), [s * 0.3, 0.2, 0.3], [Math.PI / 2, 0, 0]);
      }
    });
    sculpture(-4.6, 24.5, (add) => {
      for (let i = 0; i < 6; i++) add(new THREE.OctahedronGeometry(0.34).scale(0.45, 2, 0.45), [Math.sin((i / 6) * Math.PI * 2) * 0.55, 1.15 + Math.cos((i / 6) * Math.PI * 2) * 0.55, 0], [0, 0, -(i / 6) * Math.PI * 2]);
      add(new THREE.OctahedronGeometry(0.34), [0, 1.15, 0]);
      add(new THREE.CylinderGeometry(0.1, 0.14, 0.6, 10), [0, 0.3, 0]);
    });
  }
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

  // ---------- Les allées damées, les réverbères et les congères ----------
  {
    const planks = ['#b9875a', '#a9764b', '#c49668'].map((c) => paint(c, { rough: 0.9 })), edge = paint('#ffffff', { rough: 0.95 });
    // Des caillebotis de bois, bordés de petits talus de neige : on sait où aller.
    const strip = (x0, z0, x1, z1, w = 2.6) => {
      const len = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
      const n = Math.floor(len / 0.46);
      for (let i = 0; i <= n; i++) {
        const d = (i * len) / Math.max(1, n), x = O.x + x0 + ux * d, z = O.z + z0 + uz * d;
        put(still, box(w * (0.96 + rand() * 0.06), 0.05, 0.4, 0.012), planks[Math.floor(rand() * 3)], [x, 0.02 + rand() * 0.008, z], [0, turn, 0]);
        if (i % 3 || [[0, 2], [0, 6], [0, 12]].some(([jx, jz]) => Math.hypot(x - O.x - jx, z - O.z - jz) < 3.4)) continue;
        for (const s of [-1, 1]) {
          const k = 0.22 + rand() * 0.16;
          put(still, ball(1, 9, 6).scale(k * 1.1, k * 0.6, k * 2.6), edge, [x - uz * s * (w / 2 + 0.18), 0, z + ux * s * (w / 2 + 0.18)], [0, turn, 0]);
        }
      }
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
      for (const [dx, dz, f] of [[0, 0, 1], [0.95, 0.25, 0.68], [-0.85, -0.2, 0.74], [0.15, -0.55, 0.5]]) {
        put(still, ball(1, 16, 10).scale(k * 0.95 * f, k * 0.62 * f, k * 0.8 * f), snow, [O.x + x + dx * k, -0.08 * f, O.z + z + dz * k]);
      }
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
    for (const k of smokes) {
      const t = (time * 0.16 + k.at) % 1;
      k.m.position.set(k.x + Math.sin(t * 3 + k.at * 6) * 0.35 + t * 1.1, 4.9 + t * 3.4, k.z);
      k.m.scale.setScalar(0.5 + t * 1.6);
      k.m.material.opacity = 0.55 * (1 - t);
    }
    for (const s of spots) s.mark.scale.setScalar(1 + Math.sin(time * 2 + s.x) * 0.04);
  };
  return area;
}
