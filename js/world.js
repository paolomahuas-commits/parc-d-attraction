// Décor : sol, allées, lagon, arbres, collines, grande roue, carrousel, chapiteaux, guirlandes.
import { chasing, rippling } from './fx/common.js';
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, mesh, instanced, setInstance, rng, rocky, canvasTexture } from './core.js';
import { PLAZA_RADIUS, LAGOON, FERRIS, CAROUSEL, ICE_CREAM, WHEELS, WORLD_RADIUS, occupied, inBeach, MER, onBridge, PORTAIL, CHATEAU, BAIE, CHEZ } from './layout.js';
import { realTrees, grassTufts } from './nature.js';
import { buildHorizon } from './horizon.js';
import { noise3 } from './core.js';

import { dressWater } from './fx/onde.js';

// ---------- Eau ----------
export const waterUniforms = { time: { value: 0 }, dusk: { value: 0 } };

function makeWaterNormals() {
  const size = 256;
  const r = rng(17);
  const waves = Array.from({ length: 46 }, () => {
    const k = 2 + Math.pow(r(), 1.5) * 20, d = r() * Math.PI * 2;
    return [Math.round(Math.cos(d) * k), Math.round(Math.sin(d) * k), 2.1 / Math.pow(k, 1.45), r() * 6.3];
  });
  const height = (x, y) => waves.reduce((h, [a, b, w, p]) => h + w * Math.sin((2 * Math.PI * (a * x + b * y)) / size + p), 0);
  const t = canvasTexture(size, size, (g) => {
    const img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (height(x - 1, y) - height(x + 1, y)) * 2.2;
        const ny = (height(x, y - 1) - height(x, y + 1)) * 2.2;
        const l = Math.hypot(nx, ny, 1);
        const i = (y * size + x) * 4;
        img.data[i] = 127 + (nx / l) * 127;
        img.data[i + 1] = 127 + (ny / l) * 127;
        img.data[i + 2] = 127 + (1 / l) * 127;
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, [1, 1]);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

let waterPair = null;
export function water() {
  if (waterPair) return waterPair;
  const toon = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 mvPosition = viewMatrix * vec4(vWorld, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float time, dusk;
      varying vec3 vWorld;
      void main() {
        vec2 p = vWorld.xz;
        float a = sin(p.x * 0.55 + time * 0.9 + sin(p.y * 0.37 + time * 0.6) * 1.8);
        float b = sin(p.y * 0.61 - time * 0.7 + sin(p.x * 0.29 - time * 0.4) * 1.6);
        vec3 col = mix(vec3(0.02, 0.45, 0.62), vec3(0.05, 0.62, 0.72), smoothstep(-0.2, 0.3, a * b));
        col = mix(col, vec3(0.75, 0.96, 1.0), smoothstep(0.82, 0.86, a * b));
        col = mix(col, col * vec3(0.3, 0.2, 0.5) + vec3(0.02, 0.0, 0.05), dusk);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  toon.uniforms.time = waterUniforms.time;
  toon.uniforms.dusk = waterUniforms.dusk;
  const normals = makeWaterNormals();
  const real = new THREE.MeshStandardMaterial({ color: '#23505a', roughness: 0.07, metalness: 0.55, normalMap: normals, normalScale: new THREE.Vector2(0.17, 0.17) });
  dressWater(real, waterUniforms);
  waterPair = { toon, real, normals };
  return waterPair;
}

// UV en coordonnées du monde pour que les vagues aient la même taille partout.
export function worldUV(geo, scale) {
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / scale;
    uv[i * 2 + 1] = p.getZ(i) / scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// Bande plane le long d'une courbe (allées, rivière, berges).
export function ribbon(curve, segments, from, to, y, uvScale = 6) {
  const pos = [], idx = [];
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    curve.getPointAt(u, p);
    curve.getTangentAt(u, t);
    const lx = t.z, lz = -t.x;
    const l = Math.hypot(lx, lz);
    pos.push(p.x + (lx / l) * from, y, p.z + (lz / l) * from);
    pos.push(p.x + (lx / l) * to, y, p.z + (lz / l) * to);
    if (i < segments) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    idx.reverse();
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return worldUV(g, uvScale);
}

function groundTextures() {
  const r = rng(5);
  const speckle = (g, w, h, colors, n, rx, ry) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colors[Math.floor(r() * colors.length)];
      const x = r() * w, y = r() * h, a = rx * (0.4 + r()), b = ry * (0.4 + r());
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        g.beginPath();
        g.ellipse(x + dx, y + dy, a, b, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  };
  const tex = (base, colors, n, rx, ry, repeat) => canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, colors, n, rx, ry);
  }, repeat);
  const paving = (base, stones, gap, repeat) => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = gap;
    g.fillRect(0, 0, w, h);
    const s = w / 6;
    for (let j = 0; j < 6; j++) {
      for (let i = -1; i < 6; i++) {
        g.fillStyle = r() < 0.5 ? base : stones[Math.floor(r() * stones.length)];
        g.beginPath();
        g.roundRect(i * s + (j % 2) * s * 0.5 + 2, j * s + 2, s - 4, s - 4, 9);
        g.fill();
      }
    }
  }, repeat);
  return {
    grassToon: tex('#77cf62', ['#84da6c', '#6cc459', '#80d666'], 90, 30, 26, [44, 44]),
    grassReal: tex('#4e682a', ['#5e7d30', '#3f5724', '#6e8438', '#496127', '#647034'], 9000, 2.2, 5, [90, 90]),
    paveToon: paving('#f6dfae', ['#f1d39a', '#fbe7bd'], '#dcb981', [1, 1]),
    paveReal: paving('#a89a86', ['#948773', '#b5a895', '#877b69'], '#6e6455', [1, 1]),
  };
}

export class World {
  constructor(scene, tracks, river) {
    this.scene = scene;
    this.tracks = tracks;
    this.river = river;
    this.riverSamples = river.getSpacedPoints(200);
    this.group = new THREE.Group();
    scene.add(this.group);
    const tex = groundTextures();
    this.grass = mat('#ffffff', { map: tex.grassToon, realMap: tex.grassReal, realColor: '#ffffff', rough: 0.95 });
    this.paving = mat('#ffffff', { map: tex.paveToon, realMap: tex.paveReal, realColor: '#ffffff', rough: 0.85 });
    this.pathSamples = [];
    this.solids = []; // troncs, mâts et pieds de roue : on ne les traverse pas
    this.buildGround();
    this.buildPaths();
    this.buildLagoon();
    this.buildTrees();
    this.horizon = buildHorizon(this.group);
    this.wheels = WHEELS.map((spec) => this.buildFerris(spec));
    this.buildCarousel();
    this.buildTents();
    this.buildLamps();
    this.buildFlowers();
    this.buildNature();
  }

  buildNature() {
    const tents = [[-24, 37], [-7, 43], [33, 36], [-33, -34], [31, -34]];
    const free = (x, z) => {
      const d = (p) => Math.hypot(x - p.x, z - p.z);
      if (Math.hypot(x, z) < PLAZA_RADIUS + 0.8 || d(LAGOON) < LAGOON.r + 3.4 || occupied(x, z, 1)) return false;
      if (x > MER.x0 - 4 && Math.abs(z - MER.z) < MER.half + 2) return false; // la mer
      if (d(FERRIS) < 12 || d(CAROUSEL) < 10 || d(ICE_CREAM) < 4.6) return false;
      if (tents.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 4.6)) return false;
      if (Math.abs(x) - 45 < 5 && Math.abs(x) - 45 > -5 && z > 10 && z < 36) return false; // gares
      if (this.riverSamples.some((p) => d(p) < 8)) return false;
      if (d(PORTAIL) < 7 || PORTAIL.allee.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.6)) return false;
      if (d(CHATEAU) < 7.5 || (x > 150 && x < 168 && (Math.abs(z - BAIE.z) < 4.6 || Math.abs(z - CHEZ.z) < 4.6))) return false;
      return !this.pathSamples.some((p) => d(p) < 3.2);
    };
    this.group.add(grassTufts(free));
  }

  buildGround() {
    const g = new THREE.PlaneGeometry(1500, 1500, 240, 240).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const tint = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const a = noise3(x * 0.021, 0, z * 0.021) - 0.5, b = noise3(x * 0.09, 5, z * 0.09) - 0.5;
      const k = 1.06 + a * 0.55 + b * 0.28;
      tint.set([k * (1 + Math.max(0, -a) * 0.4), k, k * (1 - Math.max(0, -a) * 0.2)], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    this.grass.real.vertexColors = true;
    mesh(g, this.grass, { parent: this.group, cast: false });
    const plaza = worldUV(new THREE.CircleGeometry(PLAZA_RADIUS, 72).rotateX(-Math.PI / 2), 7);
    mesh(plaza, this.paving, { parent: this.group, pos: [0, 0.045, 0], cast: false });
    const curb = mat('#ff7aa8', { rough: 0.6, realColor: '#8d7f6d' });
    mesh(new THREE.TorusGeometry(PLAZA_RADIUS, 0.28, 8, 120).rotateX(Math.PI / 2), curb, { parent: this.group, pos: [0, 0.02, 0], scale: [1, 0.5, 1] });
  }

  buildPaths() {
    const routes = [
      [[-28, 10], [-36, 18], [-41, 22]],
      [[27, 13], [35, 22], [41, 26]],
      [[0, -30], [0, -55], [0, -90], [0, -106]],
      [[-6, -55.7], [-14, -56], [-23, -56]],
      [[6, -55.7], [14, -54], [23, -51]],
      [[-7, -87.5], [-15, -84], [-24, -82]],
      [[7, -76.5], [13, -77], [22, -78]],
      [[-29, -18], [-33, -25], [-37, -30]],
      [[-18, 24], [-36, 48], [-60, 52], [-76, 56]],
      [[14, 27], [18, 42], [24, 52]],
      [[14, -56], [20, -63], [29, -65], [40, -62]], // vers la roue des fleurs
      [[-14, -56], [-19, -65], [-30, -68], [-45, -57]], // vers la petite roue
      [[0, 29], [0, 46], [-5, 62], [-12, 78], [-14, 93]], // vers le skatepark
      [[41, 26], [52, 42], [62, 55], [68, 62]], // vers la tour de chute
      [[62, 55], [82, 52], [99, 50]], // vers la pieuvre
      [[62, 55], [58, 74], [60, 92], [58, 104]], // vers le petit grand huit
      [[-60, 52], [-68, 36], [-84, 22], [-108, 12], [-118, -12]], // vers les trois géantes
      [[-108, 12], [-112, 34]],
      [[-108, 12], [-112, -30], [-118, -56]],
      // Vers les nouveaux quartiers.
      [[-29, -4], [-37, 5], [-52, 6], [-64, 3], [-66, -10], [-70, -20], [-73, -34], [-79, -47.5]], // le Village des Frissons
      [[-118, -56], [-112, -76], [-112, -96]], // l'Envol
      [[22, -78], [44, -86], [66, -97], [82, -108], [94, -104], [130, -100]], // les Eaux vives
      [[-14, 93], [-46, 100], [-52, 126], [-46, 152], [-28, 156], [-6, 157], [22, 152]], // les Hauteurs
      [[-76, 56], [-82, 74], [-94, 92], [-102, 102]], // le Circuit
      [[99, 50], [120, 66], [134, 84], [142, 90]], // le Far West, côté cibles
    ];
    // L'allée qui contourne la galerie des merveilles, pour les défilés du sud.
    routes.push([[17.6, 39], [16.6, 43], [12.5, 46], [4, 50.5], [-3.4, 58]]);
    this.routes = routes;
    for (const route of routes) {
      const curve = new THREE.CatmullRomCurve3(route.map(([x, z]) => new THREE.Vector3(x, 0, z)));
      mesh(ribbon(curve, 60, -2.2, 2.2, 0.035, 7), this.paving, { parent: this.group, cast: false });
      this.pathSamples.push(...curve.getSpacedPoints(30));
    }
  }

  buildLagoon() {
    const sand = mat('#ffe3a3', { realColor: '#b49a72', rough: 0.95 });
    const rim = new THREE.RingGeometry(LAGOON.r - 0.5, LAGOON.r + 3, 96).rotateX(-Math.PI / 2);
    mesh(rim, sand, { parent: this.group, pos: [LAGOON.x, 0.05, LAGOON.z], cast: false });
    const disc = new THREE.CircleGeometry(LAGOON.r, 96).rotateX(-Math.PI / 2).translate(LAGOON.x, 0.065, LAGOON.z);
    mesh(worldUV(disc, 23), water(), { parent: this.group, cast: false });
    const stone = mat('#c9c2e8', { realColor: '#7d776c', rough: 0.9 });
    const rocks = instanced(rocky(new THREE.IcosahedronGeometry(1, 2), 0.5, 1.8), stone, 150, { parent: this.group });
    const r = rng(21);
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2;
      const d = LAGOON.r + 0.4 + r() * 1.6;
      // Pas de rochers sur la plage.
      const s = (0.35 + r() * r() * 1.3) * (inBeach(a) ? 0 : 1);
      const x = LAGOON.x + Math.cos(a) * d, z = LAGOON.z + Math.sin(a) * d;
      setInstance(rocks, i, x, s * 0.25, z, s, s * 0.7, s, 0, r() * 6, 0);
      // On ne les traverse pas : on marche dessus, et l'on passe ainsi à l'eau de partout.
      const top = s * 0.9;
      if (s && !onBridge(x, z)) this.solids.push({ x, z, r: s * 0.86, top, wet: true });
    }
  }

  blocked(x, z, margin = 0) {
    const d = (p) => Math.hypot(x - p.x, z - p.z);
    // La mer, devant la plage : rien n'y pousse.
    if (x > MER.x0 - 3 && Math.abs(z - MER.z) < MER.half + 4) return true;
    if (Math.hypot(x, z) < PLAZA_RADIUS + 6) return true;
    if (d(LAGOON) < LAGOON.r + 6 || occupied(x, z, 3)) return true;
    if (d(FERRIS) < 24 || d(CAROUSEL) < 14 || d(ICE_CREAM) < 14) return true;
    if (this.riverSamples.some((p) => d(p) < 10 + margin)) return true;
    if (z < -118 && z > -190 && x > -70 && x < 58) return d({ x: 0, z: -155 }) < 14;
    if (this.pathSamples.some((p) => d(p) < 4.5)) return true;
    return this.tracks.some((t) => t.P.some((p, i) => i % 6 === 0 && p.y < 16 && d(p) < 6.5));
  }

  buildTrees() {
    const r = rng(77);
    const spots = [];
    for (let tries = 0; spots.length < 520 && tries < 4200; tries++) {
      const a = r() * Math.PI * 2;
      const d = 36 + Math.sqrt(r()) * 205;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (!this.blocked(x, z)) spots.push({ x, z, s: 0.75 + r() * 0.85, ry: r() * 6, c: r() });
    }
    // Rien devant le portail des neiges ni sur son allée (retiré après coup : le reste du parc ne bouge pas).
    for (let i = spots.length - 1; i >= 0; i--) if (Math.hypot(spots[i].x - PORTAIL.x, spots[i].z - PORTAIL.z) < 8 || PORTAIL.allee.some(([x, z]) => Math.hypot(spots[i].x - x, spots[i].z - z) < 3.6) || Math.hypot(spots[i].x - CHATEAU.x, spots[i].z - CHATEAU.z + 2) < 10.5) spots.splice(i, 1);
    spots.forEach((p, i) => { if (Math.hypot(p.x, p.z) < WORLD_RADIUS + 2) this.solids.push({ x: p.x, z: p.z, r: 0.34 * p.s + 0.14, tree: i }); });
    // On ne marche pas sur la rivière de la balade.
    for (const p of this.river.getSpacedPoints(Math.ceil(this.river.getLength() / 3))) this.solids.push({ x: p.x, z: p.z, r: 6 });
    this.treeSpots = spots;
    this.treeMeshes = realTrees(this.group, spots);
  }

  // Retire les arbres qui boucheraient la vue d'une caméra.
  clearAround(points, radius) {
    this.cleared = points; // rien ne s'installe devant les portails
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    const hidden = this.treeSpots.map((t) => points.some((p) => Math.hypot(t.x - p.x, t.z - p.z) < radius));
    this.solids = this.solids.filter((s) => s.tree === undefined || !hidden[s.tree]);
    for (const { mesh: m, spots } of this.treeMeshes) {
      spots.forEach((i, k) => { if (hidden[i]) m.setMatrixAt(k, none); });
      m.instanceMatrix.needsUpdate = true;
    }
  }

  // Un lieu s'installe après coup : les arbres qui le cacheraient s'effacent, et n'arrêtent plus personne.
  fell(x, z, radius) {
    const none = new THREE.Matrix4().makeScale(0, 0, 0), gone = this.treeSpots.map((t) => Math.hypot(t.x - x, t.z - z) < radius);
    for (const s of this.solids) if (s.tree !== undefined && gone[s.tree]) s.ghost = true;
    for (const { mesh: m, spots } of this.treeMeshes) {
      spots.forEach((i, k) => { if (gone[i]) m.setMatrixAt(k, none); });
      m.instanceMatrix.needsUpdate = true;
    }
  }

  // Une grande roue tournée vers la place : de vraies nacelles ouvertes, avec deux bancs face à face.
  buildFerris({ x, z, R, cabins, color }) {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    root.rotation.y = Math.atan2(-x, -z);
    this.group.add(root);
    const white = mat('#fff6fb', { realColor: '#d9d6d0', rough: 0.4, metal: 0.3 });
    const pink = mat(color, { rough: 0.45, metal: 0.2 });
    const bulb = chasing(mat('#fff1a8', { glow: [0.25, 2.4] }));
    const H = R + 4, k = R / 19;
    const foot = 2 + 9 * k, spread = 1.9 + 1.7 * k; // écartement des pieds : en largeur et en profondeur
    const wheel = new THREE.Group();
    wheel.position.y = H;
    root.add(wheel);
    const front = new THREE.Group();
    root.add(front);
    // Sur les géantes, les deux cercles s'écartent pour ne pas boucher la vue depuis la nacelle.
    const half = 1.4 + 0.4 * Math.max(0, k - 1);
    for (const side of [-half, half]) {
      mesh(new THREE.TorusGeometry(R, 0.14 + 0.07 * k, 8, Math.round(36 + 54 * k)), pink, { parent: wheel, pos: [0, 0, side] });
      mesh(new THREE.TorusGeometry(R * 0.62, 0.16, 8, 48), white, { parent: wheel, pos: [0, 0, side] });
      for (let i = 0; i < cabins; i++) {
        mesh(new THREE.CylinderGeometry(0.07 + 0.06 * k, 0.07 + 0.06 * k, R, 6).translate(0, R / 2, 0), white, { parent: wheel, pos: [0, 0, side], rot: [0, 0, (i / cabins) * Math.PI * 2] });
      }
      for (const s of [-1, 1]) {
        // Les pieds de devant sont à part : on les efface quand on regarde sa nacelle.
        const leg = mesh(new THREE.CylinderGeometry(0.2 + 0.25 * k, 0.3 + 0.3 * k, Math.hypot(H, foot), 10), white, { parent: side > 0 ? front : root, pos: [s * foot / 2, H / 2, Math.sign(side) * spread] });
        leg.rotation.z = s * Math.atan2(foot, H);
      }
    }
    mesh(new THREE.CylinderGeometry(0.6 + 0.7 * k, 0.6 + 0.7 * k, spread * 2 + 0.6, 20).rotateX(Math.PI / 2), pink, { parent: root, pos: [0, H, 0], outline: 0.08 });
    const count = Math.round(20 + 28 * k);
    const bulbs = instanced(new THREE.SphereGeometry(0.16 + 0.12 * k, 8, 6), bulb, count, { parent: wheel, cast: false });
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      setInstance(bulbs, i, Math.cos(a) * (R + 0.4), Math.sin(a) * (R + 0.4), 1.5);
    }
    const colors = ['#ffc531', '#12b5a5', '#7c6cf0', '#ff7a45', '#4aa8ff', '#ff4f8b'];
    const list = [];
    const floor = new RoundedBoxGeometry(2.5, 0.16, 2.1, 2, 0.07);
    const wall = new RoundedBoxGeometry(2.5, 0.5, 0.1, 2, 0.04), flank = new RoundedBoxGeometry(0.1, 0.5, 2.1, 2, 0.04);
    const bench = new RoundedBoxGeometry(2.2, 0.1, 0.55, 2, 0.04), support = new THREE.BoxGeometry(2.1, 0.32, 0.12);
    const back = new RoundedBoxGeometry(2.2, 0.62, 0.09, 2, 0.04);
    const strut = new THREE.CylinderGeometry(0.05, 0.05, 2.45, 6);
    const roof = new THREE.ConeGeometry(1.85, 0.75, 16);
    const wood = mat('#c98a50', { rough: 0.7 });
    for (let i = 0; i < cabins; i++) {
      const cab = new THREE.Group();
      const paint = mat(colors[i % colors.length], { rough: 0.35 });
      mesh(floor, paint, { parent: cab, pos: [0, -3.28, 0], outline: 0.06 });
      for (const s of [-1, 1]) {
        mesh(wall, paint, { parent: cab, pos: [0, -2.95, s * 1.0], outline: 0.04 });
        mesh(flank, paint, { parent: cab, pos: [s * 1.2, -2.95, 0] });
        // Un banc de chaque côté, face à face : assise, pied et dossier.
        mesh(bench, wood, { parent: cab, pos: [0, -2.84, s * 0.66] });
        mesh(support, white, { parent: cab, pos: [0, -3.04, s * 0.62] });
        mesh(back, wood, { parent: cab, pos: [0, -2.45, s * 0.94] });
        for (const t of [-1, 1]) mesh(strut, white, { parent: cab, pos: [s * 1.17, -1.98, t * 0.97] });
      }
      mesh(roof, paint, { parent: cab, pos: [0, -0.42, 0], outline: 0.06 });
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 6), white, { parent: cab, pos: [0, 0.02, 0] });
      root.add(cab);
      list.push({ cab, a: (i / cabins) * Math.PI * 2 });
    }
    // Les quatre pieds posés au sol.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const p = new THREE.Vector3(sx * foot, 0, sz * spread).applyEuler(root.rotation).add(root.position);
        this.solids.push({ x: p.x, z: p.z, r: 0.45 + 0.4 * k });
      }
    }
    return { root, wheel, front, bulbs, cabins: list, R, H, angle: 0, rate: 1 };
  }

  buildCarousel() {
    const root = new THREE.Group();
    root.position.set(CAROUSEL.x, 0, CAROUSEL.z);
    this.group.add(root);
    const stripes = (a, b) => canvasTexture(512, 64, (g, w, h) => {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 ? a : b;
        g.fillRect((i * w) / 16, 0, w / 16 + 1, h);
      }
    });
    this.stripes = stripes;
    const gold = mat('#ffc531', { rough: 0.3, metal: 0.6, realColor: '#b8913c' });
    const roofTex = stripes('#ff4f8b', '#fff7ef');
    const roof = mat('#ffffff', { map: roofTex, realColor: '#cfc6c0', rough: 0.6 });
    const floor = mat('#7c6cf0', { rough: 0.5 });
    mesh(new THREE.CylinderGeometry(8.4, 8.8, 0.8, 48), floor, { parent: root, pos: [0, 0.4, 0], outline: 0.1 });
    const spin = new THREE.Group();
    root.add(spin);
    mesh(new THREE.CylinderGeometry(1.2, 1.2, 6.4, 24), mat('#ffffff', { map: stripes('#12b5a5', '#fff7ef'), realColor: '#cfc6c0' }), { parent: spin, pos: [0, 4, 0] });
    const cap = mesh(new THREE.ConeGeometry(9.2, 3.6, 48, 1, true), roof, { parent: spin, pos: [0, 9, 0] });
    const frieze = mesh(new THREE.CylinderGeometry(9.2, 9.2, 0.7, 48, 1, true), mat('#ffc531', { side: THREE.DoubleSide, glow: [0.05, 0.7] }), { parent: spin, pos: [0, 7, 0] });
    const knob = mesh(new THREE.SphereGeometry(0.7, 16, 12), gold, { parent: spin, pos: [0, 11.3, 0], outline: 0.07 });
    const lights = instanced(new THREE.SphereGeometry(0.17, 8, 6), mat('#fff1a8', { glow: [0.3, 2.6] }), 40, { parent: spin, cast: false });
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      setInstance(lights, i, Math.cos(a) * 9.25, 6.6, Math.sin(a) * 9.25);
    }
    const colors = ['#ffffff', '#ffb8d2', '#a9e8ff', '#ffe08a', '#c9bcff'];
    const bodyGeo = new THREE.CapsuleGeometry(0.55, 1.0, 6, 14).rotateX(Math.PI / 2);
    const neckGeo = new THREE.CapsuleGeometry(0.28, 0.75, 4, 10).rotateX(0.55).translate(0, 0.6, 0.85);
    const headGeo = new THREE.CapsuleGeometry(0.27, 0.4, 4, 10).rotateX(Math.PI / 2 + 0.3).translate(0, 1.1, 1.3);
    const legGeo = mergeGeometries([[-0.3, 0.55], [0.3, 0.55], [-0.3, -0.55], [0.3, -0.55]].map(([x, z]) => new THREE.CylinderGeometry(0.13, 0.11, 1.0, 8).translate(x, -0.8, z)));
    const horseGeo = mergeGeometries([bodyGeo, neckGeo, headGeo]);
    this.horses = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const holder = new THREE.Group();
      holder.position.set(Math.cos(a) * 6, 0, Math.sin(a) * 6);
      holder.rotation.y = -a;
      spin.add(holder);
      mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.4, 8), gold, { parent: holder, pos: [0, 4, 0] });
      const horse = new THREE.Group();
      holder.add(horse);
      const paint = mat(colors[i % colors.length], { rough: 0.35 });
      mesh(horseGeo, paint, { parent: horse, outline: 0.07 });
      mesh(legGeo, paint, { parent: horse });
      mesh(new RoundedBoxGeometry(0.95, 0.3, 0.75, 2, 0.12), mat(i % 2 ? '#ff4f8b' : '#12b5a5'), { parent: horse, pos: [0, 0.55, -0.1] });
      this.horses.push({ horse, phase: i * 1.9 });
    }
    this.spin = spin;
    this.turned = this.hopped = 0; // angle du manège et cadence des chevaux
    this.carouselRate = 1;

    // L'étage, caché tant qu'on ne le demande pas : plancher vitré, balustrade, escalier en
    // colimaçon et huit chevaux de plus.
    const upper = new THREE.Group();
    upper.visible = false;
    spin.add(upper);
    const glass = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.34, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
    const pane = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 0.16, 48), glass);
    pane.position.y = 7.45;
    upper.add(pane);
    const rim = (radius, y, tube) => mesh(new THREE.TorusGeometry(radius, tube, 8, 64).rotateX(Math.PI / 2), gold, { parent: upper, pos: [0, y, 0] });
    rim(8.6, 7.45, 0.18);
    rim(8.45, 8.45, 0.09);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), gold, { parent: upper, pos: [Math.cos(a) * 8.45, 7.95, Math.sin(a) * 8.45] });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mesh(new THREE.BoxGeometry(8.4, 0.12, 0.16), gold, { parent: upper, pos: [Math.cos(a) * 4.2, 7.36, Math.sin(a) * 4.2] }).rotation.y = -a;
    }
    mesh(new THREE.CylinderGeometry(1.05, 1.05, 6.6, 24), mat('#ffffff', { map: stripes('#ff4f8b', '#fff7ef'), realColor: '#cfc6c0' }), { parent: upper, pos: [0, 10.6, 0] });
    for (let i = 0; i < 22; i++) {
      const a = i * 0.42;
      mesh(new THREE.BoxGeometry(1.5, 0.14, 0.62), mat(i % 2 ? '#ffc531' : '#fff7ef', { rough: 0.5 }), { parent: upper, pos: [Math.cos(a) * 2, 0.95 + i * 0.3, Math.sin(a) * 2] }).rotation.y = -a;
      if (i % 2 === 0) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), gold, { parent: upper, pos: [Math.cos(a) * 2.7, 1.45 + i * 0.3, Math.sin(a) * 2.7] });
    }
    this.upperHorses = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const holder = new THREE.Group();
      holder.position.set(Math.cos(a) * 6, 0, Math.sin(a) * 6);
      holder.rotation.y = -a;
      upper.add(holder);
      mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.8, 8), gold, { parent: holder, pos: [0, 10.4, 0] });
      const horse = new THREE.Group();
      horse.position.y = 10;
      holder.add(horse);
      horse.userData.stackPhase = i * 2.3;
      this.upperHorses.push({ horse, phase: i * 2.3 });
    }
    const roofs = [[cap, 9], [frieze, 7], [knob, 11.3], [lights, 0]];
    this.carouselDeck = upper;
    // Au-delà de deux, des copies s’empilent dessous : le plus haut reste l’étage où l’on monte.
    const STOREY = 6.4;
    const stack = new THREE.Group();
    spin.add(stack);
    this.stackHorses = [];
    this.carouselFloors = (n) => {
      upper.visible = n >= 2;
      upper.position.y = STOREY * Math.max(0, n - 2);
      stack.clear();
      this.stackHorses = [];
      for (let k = 0; k < n - 2; k++) {
        const copy = upper.clone();
        copy.position.y = STOREY * k;
        const seats = [];
        copy.traverse((o) => {
          if (o.userData.seat) seats.push(o);
          if (o.userData.stackPhase !== undefined) this.stackHorses.push({ horse: o, phase: o.userData.stackPhase + k });
        });
        for (const seat of seats) seat.removeFromParent();
        stack.add(copy);
      }
      for (const [part, y] of roofs) part.position.y = y + STOREY * Math.max(0, n - 1);
    };
  }

  buildTents() {
    const spots = [[-24, 37, '#ff4f8b'], [-7, 43, '#12b5a5'], [33, 36, '#7c6cf0'], [-33, -34, '#ffa62b'], [31, -34, '#4aa8ff']];
    for (const [x, z, color] of spots) {
      const tex = this.stripes(color, '#fff7ef');
      const cloth = rippling(mat('#ffffff', { map: tex, realColor: '#c4bbb2', rough: 0.85 }));
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      this.group.add(g);
      mesh(new THREE.CylinderGeometry(3.4, 3.4, 3, 64, 8, true), cloth, { parent: g, pos: [0, 1.5, 0] });
      mesh(new THREE.ConeGeometry(4.2, 2.8, 64, 8), cloth, { parent: g, pos: [0, 4.4, 0], outline: 0.09 });
      mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 6), mat('#ffc531'), { parent: g, pos: [0, 6.3, 0] });
      mesh(new THREE.ConeGeometry(0.4, 1.1, 3).rotateZ(-Math.PI / 2), mat(color), { parent: g, pos: [0.55, 6.7, 0] });
    }
  }

  buildLamps() {
    const pole = mat('#4b3f7a', { realColor: '#2c2a2c', rough: 0.5, metal: 0.5 });
    const globe = mat('#ffe9a8', { glow: [0.15, 1.25] });
    const lamps = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2; // aucun mât devant l'entrée de la fête
      lamps.push(new THREE.Vector3(Math.cos(a) * (PLAZA_RADIUS - 0.8), 0, Math.sin(a) * (PLAZA_RADIUS - 0.8)));
    }
    const poles = instanced(new THREE.CylinderGeometry(0.11, 0.16, 4.4, 8), pole, lamps.length, { parent: this.group });
    const globes = instanced(new THREE.SphereGeometry(0.42, 14, 10), globe, lamps.length, { parent: this.group, cast: false });
    lamps.forEach((p, i) => {
      setInstance(poles, i, p.x, 2.2, p.z);
      this.solids.push({ x: p.x, z: p.z, r: 0.28 });
      setInstance(globes, i, p.x, 4.6, p.z);
    });
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.3, 0, 0, 0.3, 0, 0, 0, -0.62, 0], 3));
    tri.computeVertexNormals();
    const per = 11;
    const flags = instanced(tri, mat('#ffffff', { realColor: '#d8d0c8', side: THREE.DoubleSide }), lamps.length * per, { parent: this.group, cast: false });
    const palette = ['#ff4f8b', '#ffc531', '#12b5a5', '#4aa8ff', '#7c6cf0'];
    const c = new THREE.Color();
    lamps.forEach((a, i) => {
      const b = lamps[(i + 1) % lamps.length];
      const yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
      for (let k = 0; k < per; k++) {
        const t = (k + 0.5) / per;
        const j = i * per + k;
        setInstance(flags, j, a.x + (b.x - a.x) * t, 4.3 - Math.sin(Math.PI * t) * 0.9, a.z + (b.z - a.z) * t, 1, 1, 1, 0, yaw, 0);
        flags.setColorAt(j, c.set(palette[j % palette.length]));
      }
    });
    this.flags = flags;
  }

  buildFlowers() {
    const r = rng(9);
    const n = 700;
    const geo = new THREE.IcosahedronGeometry(0.2, 1).scale(1, 0.6, 1);
    const flowers = instanced(geo, mat('#ffffff', { realColor: '#bdb6b0' }), n, { parent: this.group, cast: false });
    const palette = ['#ff6fa5', '#ffd23f', '#ffffff', '#b99bff', '#ff8a4c'];
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const bed = Math.floor(r() * 26);
      const a = (bed / 26) * Math.PI * 2 + (r() - 0.5) * 0.12;
      const d = PLAZA_RADIUS + 1 + r() * 2.6;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      setInstance(flowers, i, x, 0.12 + r() * 0.15, z, z < 0 && Math.abs(x) < 9 ? 0 : 0.7 + r() * 0.7);
      flowers.setColorAt(i, c.set(palette[bed % palette.length]));
    }
  }

  update(dt, time, dusk = 0) {
    this.horizon.update(dt, time, dusk);
    waterUniforms.time.value = time;
    water().normals.offset.set(time * 0.012, time * 0.02);
    for (const w of this.wheels) {
      w.angle += dt * (2.3 / w.R) * w.rate;
      w.wheel.rotation.z = w.angle;
      for (const { cab, a } of w.cabins) {
        const ang = a + w.angle;
        cab.position.set(Math.cos(ang) * w.R, w.H + Math.sin(ang) * w.R, 0);
        cab.rotation.z = Math.sin(time * 1.3 + a) * 0.04;
      }
    }
    this.turned += dt * 0.45 * this.carouselRate;
    this.hopped += dt * 2.4 * (0.4 + 0.6 * this.carouselRate);
    this.spin.rotation.y = -this.turned;
    for (const { horse, phase } of this.horses) horse.position.y = 2.7 + Math.sin(this.hopped + phase) * 0.55;
    for (const list of [this.upperHorses, this.stackHorses]) for (const { horse, phase } of list) horse.position.y = 10 + Math.sin(this.hopped + phase) * 0.55;
  }
}
