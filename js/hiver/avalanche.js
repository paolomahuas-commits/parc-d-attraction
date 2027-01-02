// La fuite devant l'avalanche : elle gronde derrière, on descend en zigzag, on saute les crevasses, on
// tente les raccourcis tirés au hasard. Ce qui dévale change : poudreuse, glace, bonshommes, cadeaux…
import { THREE, applyStyle, mat, rng, rocky, canvasTexture, mergeGeometries, reducedMotion } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, board } from '../park/kit.js';
import { Passenger } from '../boats/passenger.js';
import { makePiste, apercu, allureDe, TRACES, DUREES, PENTES } from './piste.js';
import { sled, gear } from './engins.js';
import { O, clamp, lerp, COLOURS, PACES, activity, cue, mount } from './commun.js';

const HALF = 9, SPEED = 13.5, AT = { x: 34, z: -41 }, START = 8;
const MOUNTS = [
  ['Skis', { kind: 'ski', speed: 1, grip: 2.3, jump: 1 }], ['Surf des neiges', { kind: 'surf', speed: 1.02, grip: 2, jump: 1.15 }], ['Luge en bois', { kind: 'bois', speed: 1.05, grip: 1.8, jump: 0.85 }],
  ['Bouée des neiges', { kind: 'bouee', speed: 0.98, grip: 1.5, jump: 1.35, spin: 1.1 }], ['Bobsleigh', { kind: 'bob', speed: 1.16, grip: 1.45, jump: 0.75 }], ['Fusée', { kind: 'fusee', speed: 1.22, grip: 1.3, jump: 0.95 }], ['Canard géant', { kind: 'canard', speed: 1, grip: 1.7, jump: 1.2 }],
];
const FORCES = [['Paresseuse', { speed: 0.88, tall: 3.6 }], ['Calme', { speed: 0.97, tall: 4.8 }], ['Sérieuse', { speed: 1.04, tall: 6 }], ['Furieuse', { speed: 1.1, tall: 7.8 }], ['Monstrueuse', { speed: 1.17, tall: 10 }]];
const LEADS = [['Confortable : 46 mètres', 46], ['Bonne : 36 mètres', 36], ['Juste : 27 mètres', 27], ['Courte : 19 mètres', 19], ['Sur vos talons : 13 mètres', 13]];
const STUFFS = [['Neige poudreuse', 'poudre'], ['Blocs de glace', 'glace'], ['Boules géantes', 'boules'], ['Bonshommes de neige', 'bonshommes'], ['Cadeaux de Noël', 'cadeaux'], ['Sapins arrachés', 'sapins']];
const OBSTACLES = [['Aucun obstacle', 0], ['Quelques obstacles', 46], ['Des obstacles', 30], ['Beaucoup d’obstacles', 20], ['Obstacles partout', 13]];
const CUTS = [['Aucun raccourci', 0], ['Quelques raccourcis', 150], ['Des raccourcis', 100], ['Beaucoup de raccourcis', 70], ['Raccourcis partout', 48]];
const BOLTS = [['Aucun turbo', 0], ['Quelques turbos', 90], ['Des turbos', 60], ['Beaucoup de turbos', 38], ['Turbos partout', 22]];
// Les raccourcis : leur enseigne, leur couleur, et ce qu'on y gagne.
const LANES = {
  glace: { name: 'Glace', color: '#2f9be0', said: 'Couloir de glace : vous filez !' },
  grotte: { name: 'Grotte', color: '#7c5cd6', said: 'La grotte retient l’avalanche !' },
  tremplin: { name: 'Tremplin', color: '#ff7a2e', said: 'Quel envol !' },
  mystere: { name: '?', color: '#f2b42c', said: '' },
};

// ---------- L'avalanche ----------
const COUNT = 300, DEEP = 17, WIDE = HALF + 15;
const GIFTS = ['#e2475f', '#3f7fd8', '#2fbf6a', '#7c5cd6', '#ff7a2e', '#12b5a5'], SHADES = ['#ffffff', '#e9f1fb', '#f7fbff', '#d3e2f4', '#ffffff'];
const lumps = {
  poudre: () => [[rocky(new THREE.SphereGeometry(0.95, 12, 9), 0.5, 1.6, 4), '#ffffff', { rough: 1, tint: SHADES }]],
  glace: () => [[new THREE.BoxGeometry(1.5, 1.2, 1.3), '#ffffff', { rough: 0.12, tint: ['#a8defa', '#8cccf2', '#c9ecff', '#7ab9e6'] }]],
  boules: () => [[new THREE.SphereGeometry(1.25, 16, 12), '#ffffff', { rough: 0.9, tint: SHADES }]],
  bonshommes: () => [
    [merge([new THREE.SphereGeometry(0.8, 14, 10).translate(0, -0.6, 0), new THREE.SphereGeometry(0.58, 14, 10).translate(0, 0.45, 0), new THREE.SphereGeometry(0.4, 12, 9).translate(0, 1.25, 0)]), '#ffffff', { rough: 0.9 }],
    [merge([new THREE.ConeGeometry(0.08, 0.5, 7).rotateX(Math.PI / 2).translate(0, 1.25, 0.6), new THREE.TorusGeometry(0.4, 0.11, 6, 14).rotateX(Math.PI / 2).translate(0, 0.94, 0)]), '#ff6a3a', {}],
    [merge([new THREE.CylinderGeometry(0.28, 0.3, 0.42, 12).translate(0, 1.78, 0), new THREE.CylinderGeometry(0.48, 0.48, 0.06, 14).translate(0, 1.58, 0), ...[-1, 1].map((q) => new THREE.SphereGeometry(0.07, 6, 5).translate(q * 0.16, 1.36, 0.36))]), '#20242e', {}],
  ],
  cadeaux: () => [[new THREE.BoxGeometry(1.4, 1.2, 1.4), '#ffffff', { rough: 0.5, tint: GIFTS }], [merge([new THREE.BoxGeometry(1.44, 1.24, 0.26), new THREE.BoxGeometry(0.26, 1.24, 1.44), new THREE.TorusGeometry(0.25, 0.08, 6, 12).translate(-0.25, 0.8, 0), new THREE.TorusGeometry(0.25, 0.08, 6, 12).translate(0.25, 0.8, 0)]), '#ffd84a', {}]],
  sapins: () => [[merge([0, 1, 2].map((i) => new THREE.ConeGeometry(1.05 - i * 0.24, 1.3, 9).translate(0, i * 0.8 - 0.4, 0))), '#2f7a4a', { rough: 0.9 }], [new THREE.CylinderGeometry(0.16, 0.2, 0.9, 7).translate(0, -1.4, 0), '#6a4a30', {}]],
};
const merge = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => (g.deleteAttribute('uv'), g)));

function makeAvalanche(parent, piste, stuff, force) {
  const root = group(parent), r = rng(417), dummy = new THREE.Object3D(), tint = new THREE.Color();
  const tall = force.tall;
  // Chaque morceau dévale en boucle : du haut de la vague jusqu'à son pied, puis il remonte derrière.
  const bits = Array.from({ length: COUNT }, () => ({ side: (r() * 2 - 1) * WIDE, q: r(), speed: 0.34 + r() * 0.3, size: 0.28 + r() ** 1.7 * 0.95, spin: 2 + r() * 5, a: r() * 6.3, b: r() * 6.3 }));
  const meshes = lumps[stuff]().map(([geo, color, o]) => {
    const m = new THREE.InstancedMesh(geo, paint(color, o).real, COUNT);
    m.userData.pair = paint(color, o);
    m.frustumCulled = false;
    m.castShadow = true;
    if (o.tint) bits.forEach((_, i) => m.setColorAt(i, tint.set(o.tint[i % o.tint.length])));
    root.add(m);
    return m;
  });
  // La masse de neige, dessous : une nappe bombée qui suit la pente.
  const NX = 22, NZ = 9, sheet = new THREE.PlaneGeometry(1, 1, NX, NZ), pos = sheet.attributes.position;
  const body = new THREE.Mesh(sheet, mat('#bfd3ec', { rough: 1, side: THREE.DoubleSide }).real);
  body.userData.pair = mat('#bfd3ec', { rough: 1, side: THREE.DoubleSide });
  body.frustumCulled = false;
  root.add(body);
  // Le nuage de poudre qui roule devant et au-dessus.
  const puff = canvasTexture(64, 64, (g) => {
    const f = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    f.addColorStop(0, 'rgba(255,255,255,0.95)');
    f.addColorStop(0.5, 'rgba(240,247,255,0.5)');
    f.addColorStop(1, 'rgba(235,244,255,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, 64, 64);
  });
  const N = 130, dust = Array.from({ length: N }, () => ({ side: (r() * 2 - 1) * WIDE, q: r(), up: r(), speed: 0.25 + r() * 0.5 }));
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const fog = new THREE.Points(cloud, new THREE.PointsMaterial({ map: puff, size: 5.5, transparent: true, opacity: 0.6, depthWrite: false, color: '#ffffff' }));
  fog.frustumCulled = false;
  root.add(fog);
  applyStyle(root);
  // La hauteur de la vague « d » mètres derrière son pied : elle se cabre, puis s'étale.
  const wave = (d) => tall * (d < 0 ? 0 : d < 5 ? Math.sin((d / 5) * (Math.PI / 2)) : 1 - 0.55 * ((d - 5) / (DEEP - 5)));
  const edge = (side) => 1 - 0.5 * Math.min(1, Math.abs(side) / WIDE) ** 2;
  const ground = (m, side) => {
    const p = piste.at(m, side);
    return [p.x, Math.abs(side) > HALF - 0.5 ? Math.max(p.y, piste.ground(p.x, p.z)) : p.y, p.z];
  };
  return {
    root, tall,
    // « reach » : de combien ses flancs débordent vers l'avant, de part et d'autre de la piste.
    set(m, dt, time, reach = 0) {
      // Le pied de la vague ondule : par endroits, elle avance en langues.
      const foot = (side) => m + Math.sin(side * 0.42 + time * 1.3) * 1.3 + Math.sin(side * 0.9 - time * 2.1) * 0.6 - (Math.abs(side) / WIDE) ** 2 * 4 + reach * THREE.MathUtils.smoothstep(Math.abs(side), HALF - 2.5, HALF + 2.5);
      bits.forEach((b, i) => {
        b.q = (b.q + b.speed * dt) % 1;
        b.a += b.spin * dt;
        const d = (1 - b.q) * DEEP * 0.72, g = ground(foot(b.side) - d, b.side), hop = Math.abs(Math.sin(b.a * 0.9 + b.b)) * 0.9;
        dummy.position.set(g[0], g[1] + wave(d) * edge(b.side) + hop, g[2]);
        dummy.rotation.set(b.a, b.b, b.a * 0.4);
        dummy.scale.setScalar(b.size * (0.75 + tall * 0.06) * Math.min(1, b.q * 7));
        dummy.updateMatrix();
        for (const mesh of meshes) mesh.setMatrixAt(i, dummy.matrix);
      });
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
      for (let j = 0, k = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++, k++) {
        const side = (i / NX - 0.5) * 2 * WIDE, d = (j / NZ) ** 1.3 * DEEP * 1.5, g = ground(foot(side) - d, side);
        const rough = Math.sin(i * 2.3 + time * 3) * 0.35 + Math.sin(j * 1.9 - time * 4 + i) * 0.3;
        pos.setXYZ(k, g[0], g[1] - 0.2 + Math.max(0, (wave(Math.min(d, DEEP)) * 0.86 + rough * Math.min(1, d)) * edge(side)), g[2]);
      }
      pos.needsUpdate = true;
      sheet.computeVertexNormals();
      const c = cloud.attributes.position;
      dust.forEach((p, i) => {
        p.q = (p.q + p.speed * dt) % 1;
        const d = 9 - p.q * 11, g = ground(foot(p.side) - d, p.side);
        c.setXYZ(i, g[0], g[1] + wave(Math.max(0, d)) + 0.6 + p.up * 4.5 * (1 - p.q * 0.6), g[2]);
      });
      c.needsUpdate = true;
    },
    clear() {
      root.removeFromParent();
      root.traverse((o) => o.geometry?.dispose());
    },
  };
}

// ---------- Le lieu ----------
export function avalanche(ctx) {
  const wood = paint('#8a5a3b'), white = paint('#ffffff', { rough: 0.95 }), rock = paint('#6f7888', { rough: 1 }), ice = paint('#8fd0f0', { rough: 0.15 });
  {
    // Au pied de la montagne : le poste de secours, sa cloche d'alarme et son grand panneau.
    const x = O.x + AT.x + 5.5, z = O.z + AT.z - 1.5, g = group(ctx.still, x, ctx.floor(x, z), z, -0.5);
    put(g, box(4.2, 2.6, 3.2, 0.06), paint('#c0405a', { rough: 0.8 }), [0, 1.3, 0]);
    for (const s of [-1, 1]) put(g, box(2.9, 0.34, 4, 0.12), white, [s * 1.2, 3.1, 0], [0, 0, -s * 0.66]);
    put(g, box(1, 1.9, 0.1), wood, [0, 0.95, 1.62]);
    for (const s of [-1, 1]) put(g, box(0.75, 0.75, 0.08), glow('#ffd98a', 0.9, 2.4), [s * 1.35, 1.6, 1.62]);
    for (const [w, h] of [[0.9, 0.28], [0.28, 0.9]]) put(g, box(w, h, 0.06), white, [0, 2.45, 1.66]);
    ctx.solids.push({ x, z, r: 2.5, h: 3.4 });
    const px = O.x + AT.x - 3.4, pz = O.z + AT.z - 1.2, py = ctx.floor(px, pz);
    for (const s of [-1.9, 1.9]) put(ctx.still, cyl(0.1, 0.13, 3.6, 8), wood, [px + s, py + 1.8, pz]);
    for (const turn of [0, Math.PI]) {
      const sign = board('Fuite devant l’avalanche', '#c0405a', 4.6, 0.9);
      sign.position.set(px, py + 3.5, pz + (turn ? -0.07 : 0.07));
      sign.rotation.y = turn;
      ctx.still.add(sign);
    }
    const bell = ball(0.34, 14, 10).scale(1, 1.15, 1);
    put(ctx.still, bell, paint('#ffc531', { metal: 0.7, rough: 0.3 }), [px, py + 2.5, pz]);
    // La corniche fendue, tout en haut : c'est de là qu'elle part.
    for (let i = 0; i < 9; i++) {
      const cx = O.x + 24 + i * 2.6, cz = O.z - 90 + (i % 3) * 1.3;
      put(ctx.still, box(2.4, 1.8 + (i % 4) * 0.5, 2, 0.2), i % 2 ? white : paint('#dbeaf8', { rough: 0.8 }), [cx, ctx.floor(cx, cz) + 0.9, cz], [0.16, i * 0.7, (i % 2 ? 1 : -1) * 0.14]);
    }
  }
  const piste = makePiste(ctx, { x: 4300, z: -2400, half: HALF, ice: false });
  let built = '', live = 0, seed = 1;
  const set = {};
  const ready = (fresh = false) => {
    if (live) return;
    if (fresh) seed++;
    const track = set.opt('piste'), key = ['piste', 'duree', 'pente'].map((k) => set.chosen[k]).join() + (track.random ? seed : '');
    if (key === built) return;
    built = key;
    piste.build(track, { seconds: set.opt('duree'), speed: SPEED, steep: set.opt('pente'), seed, extra: { x: 0 } });
    refuge();
  };
  piste.leave = () => (piste.root.visible = live > 0);
  ctx.deck(piste.floor);

  // Le refuge, au bout : un fort de pierre dont la porte reste ouverte.
  let fort = null;
  const refuge = () => {
    fort?.removeFromParent();
    const p = piste.at(piste.length + 17), g = (fort = group(piste.root, p.x, p.y - 0.3, p.z, p.heading + Math.PI)), stone = paint('#a59a8c', { rough: 0.95 });
    for (const s of [-1, 1]) {
      put(g, box(7.6, 7, 3, 0.2), stone, [s * 6.4, 3.5, 0]);
      put(g, cyl(2, 2.3, 10, 16), stone, [s * 10.6, 5, 0]);
      put(g, cone(2.7, 3.4, 16), paint('#c0405a'), [s * 10.6, 11.6, 0]);
      for (let i = 0; i < 3; i++) put(g, box(0.9, 1.2, 0.1), glow('#ffd98a', 1, 2.6), [s * (4.3 + i * 2), 4.6, 1.55]);
    }
    put(g, box(5.4, 2, 3, 0.2), stone, [0, 6, 0]);
    put(g, box(5.2, 5, 0.3), glow('#ffb95a', 0.9, 2.2), [0, 2.5, -1.1]);
    put(g, box(21, 0.5, 3.6, 0.2), white, [0, 7.2, 0]);
    const sign = board('Refuge', '#2fae5f', 5, 1.1);
    sign.position.set(0, 6.1, 1.6);
    g.add(sign);
    applyStyle(g);
  };

  const rideOf = (kind, color) => (kind === 'ski' || kind === 'surf' ? gear(kind, color) : sled(kind, color));
  const seatOf = (kind) => (kind === 'ski' ? { pose: 'ski', seat: [0, 0.08, 0] } : kind === 'surf' ? { pose: 'surf', seat: [0, 0.09, 0], turn: -Math.PI / 2 } : { pose: 'car', seat: [0, 0.1, -0.3] });

  // ---------- Ce qu'on rencontre : obstacles, raccourcis, turbos, manchots ----------
  const lay = (parent, rand, rescue) => {
    const end = piste.length, lanes = [], rocks = [], bolts = [], birds = [];
    const on = (z, x, up = 0) => { const p = piste.at(z, -x); return [p.x, p.y + up, p.z]; };
    const spot = (z, x) => { const p = piste.at(z, -x), g = group(parent, p.x, p.y, p.z); g.rotation.set(p.slope, p.heading, 0, 'YXZ'); return g; };
    const every = (gap, from, put2) => { if (gap) for (let z = from + rand() * gap * 0.4; z < end - 18; z += gap * (0.75 + rand() * 0.5)) put2(z); };
    every(set.opt('raccourcis'), 44, (z) => {
      const long = 30 + rand() * 14, side = rand() < 0.5 ? -1 : 1, x = side * (HALF - 2.3);
      if (z + long > end - 16 || lanes.some((l) => z < l.z + l.long + 6)) return;
      const kind = ['glace', 'grotte', 'tremplin', 'mystere', 'mystere'][Math.floor(rand() * 5)], look = LANES[kind];
      // Ce que cache un raccourci mystère ne se sait qu'en le prenant.
      const real = kind === 'mystere' ? ['glace', 'grotte', 'tremplin', 'congere'][Math.floor(rand() * 4)] : kind;
      const g = spot(z, x), tone = paint(look.color);
      for (const s of [-1, 1]) put(g, cyl(0.12, 0.15, 3.6, 8), tone, [s * 2, 1.8, 0]);
      const sign = board(look.name, look.color, kind === 'mystere' ? 1.6 : 3.6, 0.95);
      sign.position.set(0, 3.7, -0.08);
      sign.rotation.y = Math.PI;
      g.add(sign);
      for (let k = 0; k < (kind === 'tremplin' ? 8 : long); k += 2) {
        const p = piste.at(z + k + 1, -x);
        put(parent, box(3.3, 0.07, 2.1), kind === 'mystere' ? paint(k % 4 ? '#ffe9ad' : '#f2b42c') : kind === 'grotte' ? paint('#d9cff5', { rough: 0.4 }) : ice, [p.x, p.y + 0.1, p.z], [p.slope, p.heading, 0]);
        if (kind === 'grotte') put(parent, new THREE.TorusGeometry(3.3, 0.34, 6, 18, Math.PI), k % 4 ? white : paint('#b9a8ee'), [p.x, p.y, p.z], [0, p.heading, 0]);
        else if (kind !== 'tremplin') for (const s of [-1, 1]) put(parent, ball(0.28, 8, 6), tone, on(z + k, x + s * 1.9, 0.25));
      }
      if (kind === 'tremplin') {
        const q = spot(z + 8, x);
        put(q, box(3.6, 0.24, 4, 0.06), white, [0, 0.72, -0.3], [-0.4, 0, 0]);
        put(q, box(3.6, 0.16, 0.18), tone, [0, 1.52, 1.5]);
      }
      lanes.push({ z, x, long, kind, real });
    });
    const free = (z, x, room) => !lanes.some((l) => z > l.z - 12 && z < l.z + l.long + 8 && Math.abs(x - l.x) < 2.4 + room);
    every(set.opt('obstacles'), 30, (z) => {
      const sort = ['rocher', 'rocher', 'tronc', 'crevasse', 'rocher'][Math.floor(rand() * 5)];
      const wide = sort === 'rocher' ? 0.9 + rand() * 0.9 : sort === 'tronc' ? 2.6 + rand() * 1.4 : 3.2 + rand() * 2;
      const x = (rand() * 2 - 1) * (HALF - wide * 0.7);
      if (!free(z, x, wide)) return;
      const g = spot(z, x);
      if (sort === 'rocher') {
        put(g, new THREE.DodecahedronGeometry(wide, 0).scale(1, 0.85, 0.9), rock, [0, wide * 0.35, 0], [rand(), rand() * 6, 0]);
        put(g, ball(wide * 0.75, 10, 7).scale(1, 0.35, 1), white, [0, wide * 1.02, 0]);
      } else if (sort === 'tronc') {
        put(g, cyl(0.38, 0.46, wide * 2, 10).rotateZ(Math.PI / 2), paint('#6a4a30', { rough: 1 }), [0, 0.42, 0]);
        put(g, box(wide * 1.7, 0.16, 0.5, 0.06), white, [0, 0.84, 0]);
        for (const s of [-1, 1]) put(g, cone(0.7, 1.5, 8), paint('#2f7a4a'), [s * wide, 0.8, 0.1], [0, 0, -s * 1.2]);
      } else {
        put(g, box(wide * 2, 0.06, 1.9), paint('#12355c', { rough: 0.4 }), [0, 0.1, 0]);
        put(g, box(wide * 1.7, 0.07, 1.1), paint('#0a2340'), [0, 0.12, 0]);
        for (const s of [-1, 1]) {
          put(g, box(wide * 2.1, 0.22, 0.3, 0.1), ice, [0, 0.14, s * 1.05]);
          put(g, cyl(0.05, 0.05, 1.5, 6), paint('#ff7a2e'), [s * wide, 0.75, -1]);
          put(g, box(0.5, 0.34, 0.03), paint('#ffc531'), [s * wide, 1.4, -1]);
        }
      }
      rocks.push({ z, x, wide, sort, deep: sort === 'crevasse' ? 1.2 : 0.8, tall: sort === 'rocher' ? wide * 1.05 : sort === 'tronc' ? 0.7 : 0.25 });
    });
    const clear = (z, x) => free(z, x, 0) && !rocks.some((q) => Math.abs(q.z - z) < 4 && Math.abs(q.x - x) < q.wide + 1);
    every(set.opt('turbos'), 26, (z) => {
      const x = (rand() * 2 - 1) * (HALF - 2);
      if (!clear(z, x)) return;
      const g = spot(z, x), bolt = new THREE.Shape([[0.1, 0.9], [-0.42, -0.1], [-0.05, -0.1], [-0.15, -0.9], [0.42, 0.14], [0.06, 0.14]].map(([a, b]) => new THREE.Vector2(a, b)));
      const mesh = put(g, new THREE.ExtrudeGeometry(bolt, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.08), glow('#ffd23f', 1.2, 2.6), [0, 1.2, 0]);
      bolts.push({ z, x, mesh });
    });
    if (rescue) every(Math.max(14, (end - 50) / 12), 28, (z) => {
      const x = (rand() * 2 - 1) * (HALF - 2);
      if (!clear(z, x)) return;
      const g = spot(z, x);
      bird(g, birds.length);
      birds.push({ z, x, g });
    });
    return { lanes, rocks, bolts, birds };
  };
  const bird = (g, i) => {
    put(g, ball(0.34, 14, 10).scale(1, 1.35, 0.9), paint('#2c3550'), [0, 0.5, 0]);
    put(g, ball(0.27, 12, 9).scale(1, 1.3, 0.8), paint('#ffffff'), [0, 0.46, 0.12]);
    put(g, cone(0.07, 0.2, 7), paint('#ff9a2e'), [0, 0.74, 0.36], [Math.PI / 2, 0, 0]);
    put(g, new THREE.SphereGeometry(0.27, 14, 8, 0, 6.3, 0, 1.3), paint(COLOURS[i % COLOURS.length][1]), [0, 0.76, 0]);
    for (const s of [-1, 1]) (put(g, ball(0.045, 6, 5), paint('#ffffff'), [s * 0.11, 0.82, 0.25]), put(g, ball(0.1, 7, 5).scale(1, 0.4, 1.5), paint('#ff9a2e'), [s * 0.14, 0.06, 0.12]), put(g, ball(0.16, 8, 6).scale(0.35, 1.3, 0.8), paint('#2c3550'), [s * 0.34, 0.55, 0], [0, 0, s * 0.5]));
  };

  // ---------- La course ----------
  const say = (run, text, long = 1.3) => (run.s.said = [text, long]);
  const game = (mode, o) => ({
    kind: 'monde', verb: 'Sauter', low: false, freeze: true,
    buttons: [{ key: 'a', label: 'Sauter' }, { key: 'x', label: 'Regarder derrière' }, { key: 'y', label: 'Turbo' }],
    ...o,
    start(run) {
      ready(!run.match || run.p.n === run.match.players[0].n);
      live++;
      piste.root.visible = true;
      run.p.guest.cut = true;
      ctx.park.rideau?.();
      const how = set.opt('monture'), side = run.match ? (run.p.n === 1 ? 1.6 : -1.6) : 0;
      const ride = mount(ctx, run, rideOf(how.kind, set.opt('couleur')), { ...seatOf(how.kind), cam: [7.4, 0.42] }), things = new THREE.Group();
      const met = lay(things, run.random, mode === 'sauvetage');
      run.add(things);
      const gap = set.opt('avance'), sh = run.shared;
      sh.av ??= { front: makeAvalanche(ctx.moving, piste, set.opt('matiere'), set.opt('force')), m: START - gap, gap, runs: [], roar: 0, reach: 0 };
      sh.av.runs.push(run);
      run.s = { ride, how, met, mode, x: side, z: START, h: 0, v: 3, y: 0, vy: 0, t: 0, wait: 3.2, turbo: 0, charges: 1, back: 0, lane: null, stun: 0, saved: 0, spin: 0, best: 0, end: piste.length, eye: null, cut: true, shake: 0 };
      run.p.walk.vitrine = { own: true, pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 60, stiff: 60, cut: true };
      sh.av.front.set(sh.av.m, 0, 0);
      draw(run, 0);
    },
    action(run) {
      const s = run.s;
      if (s.wait > 0 || s.y > 0 || s.vy > 0 || s.caught || s.stun > 0) return;
      s.vy = 6.4 * s.how.jump;
      sound.tone(420, 0.14, { type: 'sine', gain: 0.07, to: 760 });
    },
    button(run, key) {
      const s = run.s;
      if (s.wait > 0 || s.caught) return;
      if (key === 'x') s.back = 1.2;
      if (key === 'y') {
        if (!s.charges) return void say(run, 'Plus de turbo : ramassez des éclairs');
        s.charges--;
        s.turbo = 1.7;
        sound.tone(300, 0.4, { type: 'sawtooth', gain: 0.05, to: 950 });
      }
    },
    update(run, dt) {
      const s = run.s, av = run.shared.av;
      if (run.drives) push(run, dt);
      const gap = Math.max(0, s.z - av.m);
      s.shake = clamp(1 - (gap - 4) / 24, 0, 1);
      if (s.wait > 0) {
        s.wait -= dt;
        cue(run, s.wait > 1.9 ? 'Un grondement…' : s.wait > 0.7 ? 'L’avalanche se détache !' : 'Partez !');
        if (s.wait <= 0) s.cut = true;
        draw(run, dt);
        return run.status(`Avalanche à ${Math.round(gap)} m`, '');
      }
      s.t += dt;
      if (s.caught) return swallowed(run, dt);
      ski(run, dt);
      meet(run, dt);
      draw(run, dt);
      if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
      cue(run, s.said?.[0] ?? (gap < 9 ? 'Elle est sur vous !' : s.t < 5 ? 'Stick : se diriger · A : sauter · Y : turbo' : ''));
      run.stage.querySelector('.consigne').hidden = !s.said && gap >= 9 && s.t >= 5;
      const more = mode === 'sauvetage' ? `Manchots : ${s.saved} / ${s.met.birds.length}` : mode === 'folle' ? `${Math.round(s.z - START)} m` : `Refuge : ${Math.max(0, Math.round(s.end - s.z))} m`;
      run.status(`Avalanche à ${Math.round(gap)} m · Turbos : ${s.charges}`, more);
      run.score = o.score(s, gap);
      if (gap < 1.2) {
        s.caught = 2.4;
        s.cut = true;
        sound.hiss(1.6, { freq: 300, q: 0.5, gain: 0.35, to: 90 });
        cue(run, 'Rattrapé !');
      } else if (s.z >= s.end) {
        const p = s.ride.thing.position;
        ctx.confetti.burst(new THREE.Vector3(p.x, p.y + 2.6, p.z), 70, 5, 0.6);
        sound.voice('youhou');
        o.home(run, s, gap);
      }
    },
    stop(run) {
      const s = run.s, av = run.shared.av;
      if (!s) return;
      if (run.alone && av) (av.front.clear(), (run.shared.av = null));
      run.p.walk.vitrine = null;
      live = Math.max(0, live - 1);
      piste.leave();
      run.p.guest.cut = true;
      s.ride.release([AT.x + (run.p.n === 1 ? 0 : 1.4), AT.z + 3]);
    },
  });
  // L'avalanche avance à son allure, presse le pas si on la distance et souffle un peu quand elle touche au but.
  const push = (run, dt) => {
    const av = run.shared.av, alive = av.runs.filter((r) => r.s && !r.over && !r.s.caught), s = run.s;
    const near = alive.length ? Math.min(...alive.map((r) => r.s.z)) : av.m + 30, gap = near - av.m;
    const nominal = SPEED * allureDe(piste.at(near).fall) * set.opt('allure');
    let speed = nominal * set.opt('force').speed * (gap > av.gap * 1.5 ? 1.25 : gap > av.gap * 1.15 ? 1.08 : gap < 6 ? 0.92 : 1);
    if (s.mode === 'folle') speed *= 1 + s.t * 0.011;
    if (alive.length && alive.every((r) => r.s.lane?.real === 'grotte')) speed *= 0.4;
    if (s.wait > 0) speed = s.wait < 2 ? 4 : 0.6;
    // Dans les premières secondes, le temps de prendre son élan.
    else if (s.t < 2) speed *= 0.45 + s.t * 0.27;
    av.m = Math.min(av.m + speed * dt, s.end + 4);
    // Elle déborde sur les côtés quand elle est proche : on la voit arriver de part et d'autre.
    const close = alive.length ? clamp(1 - (near - av.m - 3) / 20, 0, 1) : 0;
    av.reach += (close * (near - av.m + 5) - av.reach) * Math.min(1, 2.5 * dt);
    if (!alive.length && s.caught) av.m = Math.min(av.m, s.z - 1.5);
    av.front.set(av.m, dt, run.time, av.reach);
    av.roar -= dt;
    if (av.roar <= 0) {
      const k = clamp(1 - gap / 55, 0.12, 1);
      av.roar = 0.42;
      sound.hiss(0.85, { freq: 95 + Math.random() * 60, type: 'lowpass', q: 0.4, gain: 0.5 * k, to: 60 });
      if (k > 0.55) sound.hiss(0.5, { freq: 900, q: 0.4, gain: 0.07 * k, to: 400 });
    }
  };
  const ski = (run, dt) => {
    const s = run.s, { x: sx, y: sy } = s.ride.steer(), here = piste.at(s.z), low = s.y <= 0;
    s.turbo -= dt;
    s.stun -= dt;
    s.back -= dt;
    const grip = s.how.grip * (low ? 1 : 0.35);
    if (s.lane) s.h += (clamp((s.lane.x - s.x) * 0.5, -0.5, 0.5) - s.h) * Math.min(1, 8 * dt);
    else s.h = clamp(s.h - sx * grip * dt - (Math.abs(sx) < 0.2 ? s.h * 1.4 * dt : 0), -1, 1);
    const lane = s.lane?.real === 'glace' ? 1.6 : s.lane?.real === 'grotte' ? 1.12 : s.lane?.real === 'tremplin' ? 1.4 : s.lane?.real === 'congere' ? 0.62 : 1;
    const want = SPEED * allureDe(here.fall) * set.opt('allure') * s.how.speed * lane * (s.turbo > 0 ? 1.6 : 1) * (s.stun > 0 ? 0.35 : 1) * (sy > 0.5 ? 1.1 : sy < -0.5 ? 0.5 : 1) * (1 - 0.28 * Math.abs(s.h));
    s.v += (want - s.v) * Math.min(1, (want > s.v ? 1.7 : 2.4) * dt);
    s.x = clamp(s.x + (Math.sin(s.h) * s.v - (s.lane ? 0 : clamp(here.turn * s.v * s.v * 0.3, -2.4, 2.4))) * dt, 0.7 - HALF, HALF - 0.7);
    s.z += Math.cos(s.h) * s.v * dt;
    if (s.y > 0 || s.vy > 0) {
      s.vy -= 14.5 * dt;
      s.y = Math.max(0, s.y + s.vy * dt);
      if (!s.y) {
        s.vy = 0;
        ctx.confetti.burst(s.ride.thing.position.clone(), 14, 2, 0.3, '#ffffff');
      }
    }
  };
  const meet = (run, dt) => {
    const s = run.s, { lanes, rocks, bolts, birds } = s.met;
    if (s.lane && s.z > s.lane.z + s.lane.long) s.lane = null;
    for (const l of lanes) if (!l.seen && s.z >= l.z) {
      l.seen = true;
      if (Math.abs(s.x - l.x) > 2.1 || s.y > 2) continue;
      s.lane = l;
      say(run, l.real === 'congere' ? 'Raté, une congère !' : LANES[l.real].said, 1.6);
      if (l.real === 'congere') sound.boing();
      else sound.star();
      if (l.real === 'tremplin') (s.vy = 10.5), (s.y = 0.01);
    }
    for (const q of rocks) {
      if (q.hit || Math.abs(q.z - s.z) > q.deep || Math.abs(q.x - s.x) > q.wide + 0.35 || s.y > q.tall) continue;
      q.hit = true;
      if (s.lane) continue;
      s.v *= q.sort === 'crevasse' ? 0.25 : 0.4;
      s.stun = q.sort === 'crevasse' ? 0.9 : 0.6;
      say(run, { rocher: 'Un rocher !', tronc: 'Un tronc !', crevasse: 'Une crevasse !' }[q.sort], 1);
      ctx.confetti.burst(s.ride.thing.position.clone().setY(s.ride.thing.position.y + 0.6), 26, 3, 0.4, '#ffffff');
      sound.boing();
    }
    for (const b of bolts) {
      if (b.gone) continue;
      b.mesh.rotation.y += dt * 3;
      if (Math.abs(b.z - s.z) > 1.1 || Math.abs(b.x - s.x) > 1.5) continue;
      b.gone = true;
      b.mesh.visible = false;
      s.charges = Math.min(5, s.charges + 1);
      sound.note(9 + s.charges, 0.13);
    }
    for (const b of birds) {
      if (b.gone || Math.abs(b.z - s.z) > 1.2 || Math.abs(b.x - s.x) > 1.6 || s.y > 2) continue;
      // Le manchot sauvé s'accroche derrière, en file.
      b.gone = true;
      s.saved++;
      s.ride.thing.add(b.g);
      b.g.position.set(((s.saved - 1) % 3 - 1) * 0.55, 0.05, -1.35 - Math.floor((s.saved - 1) / 3) * 0.7);
      b.g.rotation.set(0, 0, 0);
      say(run, 'Un manchot de sauvé !', 1);
      sound.note(8 + (s.saved % 8), 0.12);
    }
  };
  // Rattrapé : on roule dans une boule de neige qui grossit, la tête dépasse un tour sur deux.
  const swallowed = (run, dt) => {
    const s = run.s;
    s.ball ??= put(s.ride.thing, ball(1, 22, 16), white, [0, 0.9, 0]);
    s.caught -= dt;
    s.v = lerp(s.v, 7, Math.min(1, 2 * dt));
    s.z = Math.min(s.z + s.v * dt, s.end + 2);
    s.y = 0;
    const k = clamp(1 - s.caught / 2.4, 0, 1);
    s.ball.scale.setScalar(0.5 + k * 0.75);
    draw(run, dt);
    s.spin += dt * 6;
    s.ride.thing.rotation.x += s.spin;
    s.ride.thing.position.y += k * 0.5;
    run.status('Avalanche à 0 m', '');
    if (s.caught <= 0) run.end(s.mode === 'folle' && s.z - START >= s.end * 0.5, s.mode === 'folle' ? `Vous avez tenu ${Math.round(s.z - START)} mètres` : 'L’avalanche a fait de vous une boule de neige !');
  };
  const eye = new THREE.Vector3(), aim = new THREE.Vector3();
  const draw = (run, dt) => {
    const s = run.s, at = piste.at(s.z, -s.x), v = run.p.walk.vitrine, { x: sx } = s.ride.steer();
    s.ride.rider.pose = s.how.kind === 'surf' ? 'surf' : s.how.kind === 'ski' ? (s.turbo > 0 ? 'tuck' : 'ski') : 'car';
    s.turn = (s.turn ?? 0) + (s.how.spin && s.y > 0 ? 7 * dt : -(s.turn ?? 0) * Math.min(1, 6 * dt));
    s.ride.place(at.x, at.y + s.y, at.z, at.heading + s.h, run.time);
    s.ride.thing.rotation.set(at.slope * (s.y > 0 ? 0.4 : 1) - (s.y > 0 ? s.vy * 0.03 : 0), at.heading + s.h + s.turn, s.wait > 0 ? 0 : -sx * 0.2 + (s.stun > 0 ? Math.sin(run.time * 30) * 0.16 : 0), 'YXZ');
    // La vue : devant, tournée vers l'amont, au départ, quand on se retourne et quand elle nous prend ;
    // sinon derrière, de plus en plus haute à mesure qu'elle approche, pour qu'elle entre dans le cadre.
    const behind = s.wait > 0 || s.back > 0 || s.caught, near = s.shake;
    if (behind !== s.behind) (s.behind = behind), (s.cut = true);
    s.under = lerp(s.under ?? 0, s.lane?.real === 'grotte' && !behind ? 1 : 0, Math.min(1, 5 * dt));
    const p = piste.at(s.z + (s.caught ? 15 : behind ? 8.5 : -lerp(lerp(7.4, 6.2, near), 5, s.under)), -s.x * (behind ? 0.7 : lerp(0.82, 1, s.under))), up = s.caught ? 5.5 : behind ? 2.6 : lerp(lerp(3.7, 7.6, near), 2, s.under);
    eye.set(p.x, Math.max(p.y, piste.floor(p.x, p.z)) + up + s.y * 0.5, p.z);
    const q = piste.at(s.z + (s.caught ? -1 : behind ? -9 : lerp(9, 3, near)), -s.x * 0.85);
    aim.set(q.x, q.y + (behind ? 2.4 : 1 + s.y * 0.6), q.z);
    const jolt = (s.wait > 0 ? 0.05 : 0.02 + near * 0.13) * (reducedMotion ? 0 : 1);
    eye.x += Math.sin(run.time * 41) * jolt;
    eye.y += Math.sin(run.time * 53) * jolt;
    if (s.cut) (v.pos.copy(eye), v.target.copy(aim), (v.cut = true), (s.cut = false));
    else (v.pos.lerp(eye, 1 - Math.exp(-9 * dt)), v.target.lerp(aim, 1 - Math.exp(-11 * dt)));
    v.fov = 60 + clamp((s.v - 14) * 0.9, 0, 14);
  };

  const escape = game('refuge', {
    id: 'refuge', name: 'Atteindre le refuge',
    rule: 'Filez jusqu’au refuge. Sautez les obstacles, tentez les raccourcis, gardez vos turbos.',
    result: (run) => `Avance : ${run.score} m`,
    score: (s, gap) => Math.round(gap),
    home: (run, s, gap) => run.end(true, gap > 25 ? 'À l’abri, et de loin !' : 'À l’abri, de justesse !'),
  });
  const rescue = game('sauvetage', {
    id: 'manchots', name: 'Sauver les manchots',
    rule: 'Passez sur les manchots : ils s’accrochent derrière vous. Ramenez-en la moitié au refuge.',
    result: (run) => `Manchots sauvés : ${run.score}`,
    score: (s) => s.saved,
    home: (run, s) => run.end(s.saved >= s.met.birds.length / 2, s.saved >= s.met.birds.length ? 'Tous les manchots sont sauvés !' : `${s.saved} manchots à l’abri`),
  });
  const mad = game('folle', {
    id: 'folle', name: 'L’avalanche folle',
    rule: 'Elle accélère sans arrêt. Tenez le plus loin possible !',
    result: (run) => `Distance : ${run.score} m`,
    score: (s) => Math.round(s.z - START),
    home: (run) => run.end(true, 'Incroyable : vous l’avez semée !'),
  });

  // ---------- L'aperçu : le départ, avec ce qui dévale derrière ----------
  let show = null;
  const vue = apercu(ctx, piste, {
    ready, front: ['monture', 'couleur', 'matiere', 'force', 'avance'], first: true,
    dress: (g) => {
      const how = set.opt('monture'), at = piste.at(1.6), q = group(g, at.x, at.y, at.z), rider = new Passenger(), color = set.opt('couleur'), o = seatOf(how.kind);
      q.rotation.set(at.slope, at.heading, 0, 'YXZ');
      q.add(rideOf(how.kind, color));
      rider.sitOn(q, { shirt: color, pants: '#23304e', cap: true, capColor: color }, o.pose);
      rider.group.position.set(...o.seat);
      rider.group.rotation.y = o.turn ?? 0;
      rider.update(1);
      show = { front: makeAvalanche(g, piste, set.opt('matiere'), set.opt('force')), m: 1.6 - set.opt('avance') * 0.55 };
    },
    lay: (g) => lay(g, rng(seed * 31 + 7), false),
    near: (spin, view) => {
      const p = piste.at(11.5, 2.4 + Math.sin(spin * 0.5)), q = piste.at(-8);
      view.pos.set(p.x, p.y + 2.5, p.z);
      view.target.set(q.x, q.y + 2.2, q.z);
    },
    tick: (dt, time) => show?.front.root.parent && show.front.set(show.m + Math.sin(time * 0.7) * 1.2, dt, time),
  });
  Object.assign(set, activity(ctx, {
    id: 'avalanche', name: 'La fuite devant l’avalanche', apercu: vue,
    inside: (x, z) => x > 21 && x < 50 && z < -35.5,
    spot: [AT.x, AT.z + 3, 'Fuir devant l’avalanche', 'Fuir'],
    settings: [['monture', 'Monture', MOUNTS], ['couleur', 'Couleur', COLOURS], ['matiere', 'Ce qui dévale', STUFFS], ['force', 'Avalanche', FORCES, 2], ['avance', 'Votre avance', LEADS, 2], ['piste', 'Piste', TRACES], ['duree', 'Durée', DUREES, 2], ['pente', 'Pente', PENTES, 2], ['raccourcis', 'Raccourcis', CUTS, 2], ['obstacles', 'Obstacles', OBSTACLES, 2], ['turbos', 'Turbos', BOLTS, 2], ['allure', 'Allure', PACES, 2]],
    defis: [escape, rescue, mad],
  }));
}
