// Le château des Tourbillon : un vrai lieu où l'on entre à pied par un portail. Construit à la première
// visite. Une cour vivante, un jeu d'évasion et quatre attractions, chacune avec ses réglages et ses défis.
import { THREE, applyStyle, mat, settings, rng, noise3, canvasTexture } from '../core.js';
import { SolidGrid } from '../park/physics.js';
import { Particles } from '../effects.js';
import { broadleaf, canopy, foliage, bark, tinted } from '../arbres.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, beam, board, bake, bakeByArea, lamps, swag, cloth, sheet } from '../park/kit.js';
import { waterUniforms } from '../world.js';
import { abri } from '../fx/weather.js';
import { C, WALL, KEEP, WATER, clamp, moat, keepInside, pierre, pave, tuile, bloc, fut, toit, tour, creneaux, waveFlags, flags } from './lieu.js';
import { porte } from './portail.js';
import { evasion } from './evasion.js';
import { train } from './train.js';
import { toboggan } from './toboggan.js';
import { catapulte } from './catapulte.js';
import { dragon } from './dragon.js';
import { blason as atelierBlason } from './blason.js';
import { joutes, LICE } from './joutes.js';
import { siege } from './siege.js';
import { dragonnet } from './dragonnet.js';
import { costumes } from './costumes.js';
import { passage } from './passage.js';
import { grandeSalle } from './salle.js';

const MAIL = '#b9c0cc', DARK = '#2b2440', GOLD = '#ffc531';
const gold = () => paint(GOLD, { rough: 0.3, metal: 0.6 }), steel = () => paint(MAIL, { rough: 0.28, metal: 0.8 }), wood = () => paint('#8a5a34', { rough: 0.9 }), dark = () => paint(DARK, { rough: 0.8 });
// Le blason des Tourbillon, peint sur les bannières.
const blason = (a, b) => canvasTexture(128, 256, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  g.fillStyle = b; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
  g.lineWidth = 9; g.strokeStyle = b; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i < 60; i++) { const k = i / 59, r = 6 + k * 34, t = k * 13; g[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(t) * r, 96 + Math.sin(t) * r); }
  g.stroke();
  g.fillStyle = b;
  for (const [x, y] of [[36, 178], [64, 196], [92, 178]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 6 : 14; g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } g.fill(); }
});

export function buildChateau(park, { say, confetti, leave }) {
  const root = group(park.group), site = group(root, C.x, 0, C.z), still = group(site), live = group(site), moving = group(root);
  const solids = [], spots = [], updaters = [], names = [], rand = rng(1204), stone = pierre(), pale = pierre('#e2d7c4', '#b8a995');
  const solid = (x, z, o) => solids.push({ x: C.x + x, z: C.z + z, ...o });
  const area = {
    id: 'chateau', name: 'Le château des Tourbillon', music: 'feerie', solids, spots, far: 1000, center: C,
    spawn: { x: C.x, z: C.z + 47, facing: Math.PI },
    story: 'Le château des Tourbillon : une évasion et quatre attractions. Suivez les ronds dorés !',
    floor: () => 0, ceiling: () => Infinity, lip: () => null, keepInside,
    place: (pos) => ({ name: names.find(([x, z, r]) => Math.hypot(pos.x - C.x - x, pos.z - C.z - z) < r)?.[3] ?? (pos.z - C.z > WALL.south + 2 ? 'Le pont-levis' : 'La cour du château'), music: 'feerie' }),
  };
  const sparks = new Particles(root, { capacity: 900, size: 0.9, additive: true, gravity: -1.5, drag: 1.2, floor: -60 }), spray = new Particles(root, { capacity: 700, size: 0.55, gravity: 9, drag: 0.6, floor: -3 });
  const ctx = {
    park, root, still, live, moving, solids, solid, spots, updaters, names, area, confetti, sparks, spray, rand, dark: park.fete.dark,
    floor: () => 0, toast: (guest, text) => say(text), say,
    zone: (fn) => park.plus.ctx.zones.unshift(fn),
    duo: () => (park.joueurs?.() ?? 1) > 1, play: (guest) => park.fete.playPlace(guest), rideau: () => park.rideau?.(),
    spot(x, z, label, verb, run, r = 1.6) {
      const s = { kind: 'use', x: C.x + x, z: C.z + z, r, label, verb, use: (guest) => run(guest) };
      s.mark = put(live, new THREE.TorusGeometry(r * 0.78, 0.07, 6, 40).rotateX(Math.PI / 2), mat(GOLD, { glow: [0.9, 2] }), [x, 0.16, z]);
      spots.push(s);
      park.spots.push(s);
      return s;
    },
  };

  // ---------- Les prés, les douves et les collines ----------
  {
    // À l'est, le champ de tir de la catapulte reste presque plat.
    const calm = (x, z) => THREE.MathUtils.smoothstep(Math.max(Math.abs(x - LICE[0]) - 58, Math.abs(z - LICE[1]) - 20), 0, 34) * (1 - 0.9 * THREE.MathUtils.smoothstep(x, 0, 60) * (1 - THREE.MathUtils.smoothstep(Math.abs(z - 7), 48, 130)) * (1 - THREE.MathUtils.smoothstep(x, 215, 300)));
    const g = new THREE.PlaneGeometry(720, 720, 240, 240).rotateX(-Math.PI / 2), p = g.attributes.position, colors = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i);
      // Le maillage se resserre vers le château, pour des berges nettes.
      const k = (v) => Math.sign(v) * (Math.abs(v) < 180 ? Math.abs(v) * 0.42 : 75.6 + (Math.abs(v) - 180) * 1.58);
      x = k(x); z = k(z);
      const d = Math.hypot(x, z), m = moat(x, z), pit = clamp((1.15 - m) * 2.4, 0, 1);
      const roll = THREE.MathUtils.smoothstep(d, 90, 300) * (noise3(x * 0.011, 4, z * 0.011) * 46 - 8) * calm(x, z);
      p.setXYZ(i, x, roll - pit * 2.6 - 0.03, z);
      const wide = noise3(x * 0.04, 1, z * 0.04), fine = noise3(x * 0.3, 2, z * 0.3);
      c.set('#6fa64a').lerp(new THREE.Color('#9abf58'), clamp(wide * 1.5 - 0.3, 0, 1)).lerp(new THREE.Color('#8f7a54'), pit).lerp(new THREE.Color('#7fae9a'), THREE.MathUtils.smoothstep(d, 170, 330) * 0.45).multiplyScalar(0.9 + fine * 0.22).toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const pair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 }), ground = new THREE.Mesh(g, pair[settings.style]);
    ground.userData.pair = pair;
    ground.receiveShadow = true;
    site.add(ground);
    // L'eau des douves : des rides qui courent, des reflets, et l'écume le long des murs.
    const shape = new THREE.PlaneGeometry(108, 106).rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      transparent: true, uniforms: { time: { value: 0 }, night: { value: 0 } },
      vertexShader: 'varying vec3 vP; varying vec3 vW; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vP; varying vec3 vW; uniform float time; uniform float night;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec2 q = vP.xz; float a = n(q * 0.7 + time * 0.35) + 0.5 * n(q * 1.9 - time * 0.5) + 0.25 * n(q * 4.3 + time * 0.8);
          vec3 eye = normalize(cameraPosition - vW); float fres = pow(1.0 - max(0.0, eye.y), 3.0);
          vec3 c = mix(vec3(0.05, 0.3, 0.36), vec3(0.16, 0.56, 0.58), smoothstep(0.5, 1.3, a));
          c = mix(c, vec3(0.62, 0.82, 0.95), fres * 0.65);
          c += vec3(1.0, 0.97, 0.85) * smoothstep(1.28, 1.42, a) * 0.5;
          vec2 e = vec2(max(-${WALL.x}.0 - vP.x, max(0.0, vP.x - ${WALL.x}.0)), max(${WALL.north}.0 - vP.z, max(0.0, vP.z - ${WALL.south}.0) )); float d = length(e);
          c = mix(c, vec3(0.95, 1.0, 1.0), smoothstep(0.55, 0.0, abs(d - 4.6 - 0.25 * a)) * 0.55 + smoothstep(0.5, 0.0, abs(d - 13.4 + 0.3 * a)) * 0.45);
          gl_FragColor = vec4(c * (1.0 - night * 0.7), 0.9);
          #include <colorspace_fragment>
        }`,
    }));
    water.position.set(0, WATER, -3);
    live.add(water);
    updaters.push((dt, time) => { const u = water.material.uniforms; u.time.value = time % 900; u.night.value = waterUniforms.dusk.value; });
    // Deux cygnes et des nénuphars.
    const swans = [0, 1].map((i) => {
      const s = group(live), w = paint('#ffffff', { rough: 0.6 });
      put(s, ball(0.5, 16, 12), w, [0, 0.22, 0], null, [0.75, 0.62, 1.25]);
      for (const k of [-1, 1]) put(s, ball(0.4, 12, 9), w, [k * 0.26, 0.36, -0.1], [0.2, 0, k * 0.2], [0.3, 0.55, 1.1]);
      put(s, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.3, 0.5], [0, 0.72, 0.72], [0, 1.1, 0.5], [0, 1.22, 0.72]].map((q) => new THREE.Vector3(...q))), 16, 0.085, 8), w);
      put(s, ball(0.13, 12, 9), w, [0, 1.22, 0.76]);
      put(s, cone(0.05, 0.22, 7), paint('#ff8a2a'), [0, 1.18, 0.95], [Math.PI / 2, 0, 0]);
      return { s, p: i * 9 };
    });
    updaters.push((dt, time) => { for (const { s, p } of swans) { const t = time * 0.35 + p, x = Math.sin(t * 0.3) * 20 - 14 * Math.sign(p - 1) - 2; s.position.set(x + (p ? -4 : 4), WATER + Math.sin(time * 2 + p) * 0.03, 38.6 + Math.sin(t) * 1.6); s.rotation.y = Math.cos(t * 0.3) > 0 ? Math.PI / 2 : -Math.PI / 2; } });
    for (let i = 0; i < 46; i++) { const s = i % 4, u = (rand() - 0.5) * 80, off = 39.5 + rand() * 6.5, [x, z] = s < 2 ? [s ? off : -off, u - 3] : [u, s === 2 ? 30 + 5.2 + rand() * 6.5 : -41 - rand() * 6.5]; if (Math.abs(x) < 5 && z > 0) continue; put(still, cyl(0.45, 0.45, 0.04, 14, 1, false, 0.3, 5.7), paint(i % 3 ? '#4f9a4c' : '#62b058'), [x, WATER + 0.05, z], [0, i, 0], [0.7 + rand() * 0.6, 1, 0.7 + rand() * 0.6]); if (i % 5 === 0) put(still, cone(0.18, 0.22, 7), paint('#ffb6d4'), [x, WATER + 0.18, z], [Math.PI, 0, 0]); }
    // Des arbres en bosquets, et des buissons au bord de l'eau.
    const kinds = ['chene', 'tilleul', 'bouleau', 'pommier'];
    for (let i = 0, n = 0; n < 95 && i < 900; i++) {
      const a = rand() * 6.28, d = 64 + rand() ** 0.7 * 150, x = Math.sin(a) * d, z = Math.cos(a) * d;
      if ((x > 40 && Math.abs(z - 10) < 34) || (Math.abs(x - LICE[0]) < 62 && Math.abs(z - LICE[1]) < 20) || Math.abs(x) < 20 && z > 0 && z < 84 || noise3(x * 0.03, 7, z * 0.03) < 0.42) continue;
      n++;
      const t = broadleaf(n % 7, kinds[n % 4]), s = 1.1 + rand() * 0.9, y = THREE.MathUtils.smoothstep(d, 90, 300) * (noise3(x * 0.011, 4, z * 0.011) * 46 - 8) * calm(x, z);
      const green = ['#6fb23c', '#55993a', '#8cbd3e', '#438c4a', '#e8a8c8', '#c9a83a'][Math.floor(rand() * 5.6)], at = [x, y - 0.2, z], ry = [0, rand() * 6, 0], k = [s, s, s];
      put(still, t.trunk, bark(), at, ry, k); put(still, tinted(t.crown, green), bark(), at, ry, k);
      if (d < 130) put(still, tinted(t.leaves, green), foliage(), at, ry, k);
    }
    for (const [x, z, s] of [[-14, 46, 0.8], [14, 46, 0.9], [-18, 58, 1], [18, 60, 0.9], [-9, 72, 0.9], [10, 73, 0.9]]) {
      const b = canopy([[0, 0.6, 0, 1], [0.9, 0.5, 0.2, 0.75], [-0.8, 0.45, -0.1, 0.8]], Math.round(x + 40));
      for (const [geo, pair] of [[b.crown, bark()], [b.leaves, foliage()]]) put(still, tinted(geo, '#5f9f3e'), pair, [x, 0, z], null, [s, s, s]);
      solid(x, z, { r: 1.5 * s });
    }
  }

  // ---------- Les remparts, le pont-levis et la porte ----------
  {
    const { x: W, north: N, south: S, h } = WALL, parts = [[[-W, N], [W, N]], [[-W, N], [-W, S]], [[W, N], [W, S]], [[-W, S], [-6.2, S]], [[6.2, S], [W, S]]];
    for (const [a, b] of parts) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], flat = a[1] === b[1], w = flat ? len : 2.2, d = flat ? 2.2 : len;
      put(still, bloc(w, h + 3, d), stone, [mid[0], h / 2 - 1.5, mid[1]]);
      put(still, bloc(w + (flat ? 0 : 0.5), 0.5, d + (flat ? 0.5 : 0)), pale, [mid[0], h + 0.1, mid[1]]);
      for (const s of [-1, 1]) creneaux(still, flat ? [a[0], a[1] + s * 1.05] : [a[0] + s * 1.05, a[1]], flat ? [b[0], b[1] + s * 1.05] : [b[0] + s * 1.05, b[1]], h + 0.35, stone, { w: 1.05, h: 1.05, d: 0.45 });
      solid(mid[0], mid[1], { hw: w / 2, hd: d / 2, tall: h });
      // Contreforts, meurtrières et lierre.
      for (let i = 1; i * 8 < len; i++) {
        const k = (i * 8) / len, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, n = flat ? [0, Math.sign(-3 - z)] : [Math.sign(-x), 0];
        put(still, bloc(flat ? 1.1 : 0.7, h * 0.82, flat ? 0.7 : 1.1), stone, [x + n[0] * 1.3, h * 0.41, z + n[1] * 1.3]);
        put(still, box(flat ? 0.24 : 0.1, 1.5, flat ? 0.1 : 0.24, 0.02), dark(), [x + n[0] * 1.13 + (flat ? 4 : 0), 4.4, z + n[1] * 1.13 + (flat ? 0 : 4)]);
      }
    }
    for (const [x, z, face, roof, flag] of [[-W, N, 0.8, '#3d5aa8', '#e2475f'], [W, N, -0.8, '#3d5aa8', '#ffb52e'], [-W, S, 2.4, '#3d5aa8', '#2fbf6a'], [W, S, -2.4, '#3d5aa8', '#8b4fc4']]) { tour(still, live, x, z, 4.4, 13.5, { roof, flag, face, windows: 4 }); solid(x, z, { r: 4.8, tall: 24 }); }
    for (const s of [-1, 1]) {
      tour(still, live, s * 5.2, S, 2.5, 11, { roof: '#a8354a', flag: GOLD, face: s > 0 ? 0 : 0 });
      solid(s * 5.2, S, { r: 2.9, tall: 18 });
      // Les chaînes du pont.
      beam(still, [s * 2.45, 6.4, S + 1.5], [s * 2.4, 0.1, S + 10], 0.07, steel());
    }
    put(still, bloc(6, 3.4, 2.6), stone, [0, 8.2, S]);
    creneaux(still, [-3, S + 1.2], [3, S + 1.2], 9.9, stone, { w: 0.9, d: 0.5, gap: 1.5 });
    put(still, new THREE.TorusGeometry(2.7, 0.34, 8, 26, Math.PI), pale, [0, 4.3, S + 1.25]);
    for (let i = -5; i <= 5; i++) put(still, box(0.11, 1.9, 0.11, 0.01), dark(), [i * 0.46, 6.1 - Math.abs(i) * 0.06, S + 0.9]);
    put(still, box(4.9, 0.28, 18.4, 0.04), wood(), [0, -0.1, S + 9.4]);
    for (let i = 0; i < 30; i++) put(still, box(4.9, 0.05, 0.5, 0.02), paint(i % 3 ? '#9a683e' : '#86552f', { rough: 0.95 }), [0, 0.045, S + 0.6 + i * 0.6]);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) put(still, bloc(1, 3, 1.4), stone, [s * 1.8, -1.7, S + 7 + i * 5]);
    const title = board('Château des Tourbillon', '#a8354a', 7.4, 1.35);
    title.position.set(0, 8.3, S + 1.42);
    site.add(title);
  }

  // ---------- L'esplanade et le portail du retour ----------
  put(still, habillage(34, 24), pave('#d3c3a4', '#a39373'), [0, 0.015, WALL.south + 28]);
  area.gate = porte(site, { x: 0, z: WALL.south + 35.5, ry: Math.PI, title: 'Le Parc', color: '#c0405a', castle: false });
  // Le portail raisonne dans le repère du monde : ses obstacles et ses passages aussi.
  for (const s of area.gate.solids) solid(s.x, s.z, { r: s.r, tall: s.tall });
  { const crossed = area.gate.crossed; area.gate.crossed = (w) => crossed(shift(w), w); }
  ctx.spot(11, WALL.south + 24, 'Reprendre le petit train', 'Rentrer', () => leave(), 1.5);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = WALL.south + 17 + i * 5.2, x = s * 5.4;
    put(still, cyl(0.08, 0.12, 4.4, 8), dark(), [x, 2.2, z]);
    const flag = put(live, new THREE.PlaneGeometry(1.15, 2.5, 4, 8), null2(i % 2), [x + s * 0.72, 3, z]);
    flag.userData.sway = i + s;
    put(still, beamBox(1.5), gold(), [x + s * 0.6, 4.28, z]);
    solid(x, z, { r: 0.25 });
  }

  // ---------- La cour ----------
  put(still, habillage(WALL.x * 2 - 2, WALL.south - WALL.north - 2), pave('#c9b694', '#98876a'), [0, 0, -3]);
  put(still, box(5, 0.05, 34, 0.02), paint('#b23a52', { rough: 1 }), [0, 0.045, 12]);
  for (const s of [-1, 1]) put(still, box(0.28, 0.06, 34, 0.02), gold(), [s * 2.35, 0.05, 12]);
  {
    // La fontaine au dragon.
    const fx = 0, fz = 3, w = glow('#7fdcff', 0.25, 1.2);
    put(still, fut(3.7, 3.9, 0.8, 32), pale, [fx, 0.4, fz]);
    put(still, cyl(3.3, 3.3, 0.06, 32), w, [fx, 0.84, fz]);
    put(still, ring(3.6, 0.24), pale, [fx, 0.9, fz]);
    put(still, fut(0.4, 0.6, 1.9, 14), pale, [fx, 1.5, fz]);
    put(still, fut(1.7, 0.5, 0.5, 24), pale, [fx, 2.5, fz]);
    put(still, cyl(1.5, 1.5, 0.05, 24), w, [fx, 2.77, fz]);
    put(still, fut(0.24, 0.3, 1.1, 12), pale, [fx, 3.2, fz]);
    put(still, ball(0.34), gold(), [fx, 3.95, fz]);
    solid(fx, fz, { r: 4.05 });
    const at = new THREE.Vector3(), v = new THREE.Vector3();
    let wait = 0;
    updaters.push((dt) => { if ((wait -= dt) > 0) return; wait = 0.05; for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; spray.emit(at.set(C.x + fx, 4.2, C.z + fz), v.set(Math.cos(a) * 1.5, 3 + Math.random(), Math.sin(a) * 1.5), '#d8f6ff', 1.1); } });
  }
  // Les étals : rayures, étoffes, pains, armes.
  const stalls = [[-11, 22, 0.25, '#e2475f', 'Pains et tourtes', '#d9963f'], [-19, 20, 0.5, '#3f7fd8', 'Étoffes', '#8b4fc4'], [12, 22, -0.25, '#2fbf6a', 'Épices', '#ffb52e'], [20, 20.5, -0.5, '#ffb52e', 'Blasons', '#e2475f']];
  for (const [x, z, ry, color, name, goods] of stalls) {
    const g = group(still, x, 0, z, ry + Math.PI);
    put(g, box(4, 1, 1.2), wood(), [0, 0.5, 0.6]);
    put(g, box(4.1, 0.5, 0.06), paint(color), [0, 0.72, 1.24]);
    for (const a of [-1.9, 1.9]) for (const b of [-1, 1.2]) put(g, cyl(0.07, 0.08, 2.9, 8), wood(), [a, 1.45, b]);
    put(g, sheet(4.6, 3), cloth(color, '#fff7ef', 12), [0, 3, 0.15], [-Math.PI / 2 + 0.22, 0, 0]);
    for (let i = 0; i < 15; i++) put(g, ball(0.17, 10, 8), paint(i % 3 ? goods : color), [-1.6 + (i % 8) * 0.45, 1.12 + (i > 7 ? 0.14 : 0), 0.4 + Math.floor(i / 8) * 0.4]);
    const plate = board(name, color, 3, 0.62);
    plate.position.set(x - Math.sin(ry) * 1.5, 3.35, z - Math.cos(ry) * 1.5);
    plate.rotation.y = ry + Math.PI;
    live.add(plate);
    solid(x, z, { r: 2 });
  }
  // Le trône, sur son estrade.
  {
    const x = -25, z = 12, g = group(still, x, 0, z, Math.PI / 2 - 0.1);
    for (let i = 0; i < 3; i++) put(g, bloc(6 - i * 1.1, 0.24, 5 - i * 1.1), pale, [0, 0.12 + i * 0.24, 0]);
    put(g, box(1.7, 0.4, 1.4), paint('#a8354a'), [0, 1.2, -0.3]);
    put(g, box(1.8, 3, 0.3), gold(), [0, 2.2, -1]);
    put(g, box(1.4, 1.9, 0.34), paint('#a8354a'), [0, 2.2, -0.97]);
    for (const s of [-1, 1]) { put(g, box(0.28, 0.8, 1.4), gold(), [s * 0.95, 1.4, -0.3]); put(g, ball(0.2), gold(), [s * 0.9, 3.85, -1]); put(g, ball(0.17), gold(), [s * 0.95, 1.9, 0.35]); }
    put(g, cone(0.5, 0.8, 5), gold(), [0, 4, -1]);
    for (const s of [-1, 1]) { put(g, cyl(0.1, 0.13, 5.4, 8), dark(), [s * 2.7, 2.7, -1.8]); put(g, cloth2(1.3, 3.2), null2(s > 0 ? 0 : 1), [s * 2.7, 3.6, -1.68]); }
    solid(x, z, { r: 2.5 });
    ctx.spot(x + 4.1, z, 'S’asseoir sur le trône', 'Régner', (guest) => park.fete.open('throne', guest), 1.3);
    names.push([x, z, 6, 'Le trône']);
  }
  // Tonneaux, charrette, puits et bottes de foin.
  for (const [x, z] of [[-30, -6], [-29, -7.4], [-30.4, -8.2], [29.5, -4], [30.4, -5.2], [14, 26.4], [-13, 26.6]]) { put(still, cyl(0.52, 0.52, 1.2, 14), wood(), [x, 0.6, z]); for (const y of [0.25, 0.95]) put(still, ring(0.54, 0.04, 18), dark(), [x, y, z]); put(still, cyl(0.6, 0.6, 0.7, 14), paint('#a06c3e'), [x, 0.6, z]); solid(x, z, { r: 0.6 }); }
  for (const [x, z, r] of [[29, 24, 0.2], [30, 25.8, 1], [28, 26, 0.5]]) { put(still, cyl(0.85, 0.85, 1.5, 18), paint('#e3c264', { rough: 1 }), [x, 0.85, z], [Math.PI / 2, 0, r]); solid(x, z, { r: 0.95 }); }
  {
    const x = -14, z = 9;
    put(still, fut(1.15, 1.2, 1, 20, 2), stone, [x, 0.5, z]);
    put(still, cyl(0.95, 0.95, 0.05, 18), dark(), [x, 0.98, z]);
    for (const s of [-1, 1]) put(still, box(0.16, 2.5, 0.16), wood(), [x + s * 1.1, 1.9, z]);
    put(still, toit(1.7, 1.1, 4), tuile('#a8354a'), [x, 3.5, z], [0, Math.PI / 4, 0]);
    put(still, cyl(0.1, 0.1, 2.1, 8), wood(), [x, 2.5, z], [0, 0, Math.PI / 2]);
    solid(x, z, { r: 1.35 });
  }
  // Les massifs de roses, les arbres taillés et les torches.
  for (const s of [-1, 1]) for (const z of [-2, 6, 14]) {
    const x = s * 7.6;
    put(still, bloc(1.7, 0.5, 4, 2), pale, [x, 0.25, z]);
    put(still, box(1.4, 0.3, 3.7), paint('#4a3324', { rough: 1 }), [x, 0.42, z]);
    for (let i = 0; i < 16; i++) { const a = x + (rand() - 0.5) * 1.2, b = z + (rand() - 0.5) * 3.4, h = 0.62 + rand() * 0.25; put(still, ball(0.24, 8, 6), paint('#3f8a4a', { rough: 1 }), [a, h, b]); put(still, ball(0.12, 8, 6), paint(['#ff5d8f', '#ffffff', '#ffd23f'][i % 3]), [a, h + 0.2, b]); }
    solid(x, z, { hw: 0.95, hd: 2.1 });
  }
  const torches = [];
  for (const [x, z] of [[-3.6, 27], [3.6, 27], [-5, 18], [5, 18], [-5, -3], [5, -3], [-5.8, -11.4], [5.8, -11.4], [-27, -13], [27, -13], [-22, 27], [23, 27]]) {
    put(still, cyl(0.07, 0.11, 2.1, 8), dark(), [x, 1.05, z]);
    put(still, cyl(0.3, 0.14, 0.4, 10), steel(), [x, 2.25, z]);
    torches.push(put(live, cone(0.22, 0.75, 9), glow('#ffae3a', 1.3, 3.4), [x, 2.75, z]));
    solid(x, z, { r: 0.25 });
  }
  updaters.push((dt, time) => torches.forEach((t, i) => t.scale.set(1 + Math.sin(time * 11 + i) * 0.12, 1 + Math.sin(time * 14 + i * 2) * 0.22, 1)));
  // Des guirlandes de fanions d'une tour à l'autre.
  for (const [a, b] of [[[-31, 9, 27], [-5, 9, 29]], [[31, 9, 27], [5, 9, 29]], [[-31, 9, 24], [-9, 12, -13]], [[31, 9, 24], [9, 12, -13]]]) swag(a, b, 26, 1.6).forEach((p, i) => i % 1 === 0 && put(still, new THREE.ConeGeometry(0.3, 0.7, 3), paint(['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#ff7ab8'][i % 5]), [p[0], p[1] - 0.3, p[2]], [Math.PI, 0, 0], [1, 1, 0.2]));

  // ---------- Le donjon ----------
  {
    const { z, w, d, h } = KEEP, front = z + d / 2;
    put(still, bloc(w + 1.6, 3, d + 1.6), stone, [0, 1, z]);
    put(still, bloc(w, h, d), stone, [0, h / 2, z]);
    for (const y of [9.5, 18.5]) put(still, box(w + 0.7, 0.45, d + 0.7, 0.08), pale, [0, y, z]);
    put(still, bloc(w + 1.5, 1.4, d + 1.5), pale, [0, h + 0.3, z]);
    for (const s of [-1, 1]) { creneaux(still, [-w / 2, z + s * (d / 2 + 0.5)], [w / 2, z + s * (d / 2 + 0.5)], h + 1, stone); creneaux(still, [s * (w / 2 + 0.5), z - d / 2], [s * (w / 2 + 0.5), z + d / 2], h + 1, stone); }
    const roof = toit(9.4, 9, 4);
    put(still, roof, tuile('#3d5aa8'), [0, h + 5.4, z], [0, Math.PI / 4, 0], [0.98, 1, 0.78]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const g = tour(still, live, sx * (w / 2), z + sz * (d / 2), 1.9, 7.5, { roof: '#a8354a', flag: sx > 0 ? '#ffb52e' : '#3f7fd8', windows: 1, face: sz > 0 ? 0 : Math.PI });
      g.position.y = h - 4;
      put(g, new THREE.ConeGeometry(1.95, 3.4, 20), pale, [0, -2.1, 0], [Math.PI, 0, 0]);
      flags.at(-1).f.position.y += h - 4;
    }
    solid(0, z, { hw: w / 2 + 0.7, hd: d / 2 + 0.7, tall: h });
    // La grande porte et ses marches, les vitraux, la rosace et le balcon.
    for (let i = 0; i < 3; i++) put(still, bloc(7 - i * 0.8, 0.14, 2.4 - i * 0.6), pale, [0, 0.07 + i * 0.05, front + 1.1]);
    put(still, box(4.4, 3.6, 0.5), wood(), [0, 2.1, front + 0.75]);
    put(still, cyl(2.2, 2.2, 0.5, 26, 1, false, 0, Math.PI), wood(), [0, 3.9, front + 0.75], [Math.PI / 2, Math.PI / 2, 0]);
    put(still, new THREE.TorusGeometry(2.45, 0.34, 10, 30, Math.PI), pale, [0, 3.9, front + 0.95]);
    for (const s of [-1, 1]) { put(still, bloc(0.62, 3.9, 0.8), pale, [s * 2.45, 1.95, front + 0.95]); put(still, ball(0.15), gold(), [s * 0.35, 2, front + 1.05]); for (const y of [1.1, 3.2]) put(still, box(1.7, 0.16, 0.1), dark(), [s * 1.2, y, front + 1.02]); }
    put(still, box(0.07, 5.6, 0.1), dark(), [0, 3, front + 1.02]);
    const vitrail = canvasTexture(256, 512, (g, a, b) => { const r = rng(4); for (let y = 0; y < 12; y++) for (let x = 0; x < 6; x++) { g.fillStyle = ['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a', '#8b4fc4', '#ff7ab8', '#5fd8ff'][Math.floor(r() * 7)]; g.fillRect((x * a) / 6, (y * b) / 12, a / 6, b / 12); } g.strokeStyle = '#221a33'; g.lineWidth = 5; for (let y = 0; y <= 12; y++) { g.beginPath(); g.moveTo(0, (y * b) / 12); g.lineTo(a, ((y + (y % 2)) * b) / 12); g.stroke(); } for (let x = 0; x <= 6; x++) { g.beginPath(); g.moveTo((x * a) / 6, 0); g.lineTo((x * a) / 6, b); g.stroke(); } });
    const light = mat('#ffffff', { map: vitrail, realColor: '#ffffff', rough: 0.3, glow: [0.16, 1], emissive: '#ffffff' });
    for (const m of [light.toon, light.real]) m.emissiveMap = vitrail;
    for (const x of [-6.2, 6.2]) { put(still, box(2.2, 5.4, 0.3, 0.05), pale, [x, 5.2, front + 0.1]); put(still, new THREE.PlaneGeometry(1.6, 4.6), light, [x, 5.2, front + 0.28]); put(still, cone(1.3, 1.2, 4), pale, [x, 8.3, front + 0.1], [0, Math.PI / 4, 0], [1, 1, 0.3]); }
    for (const x of [-5, 0, 5]) for (const y of [13.6, 22.4]) { if (!x && y < 20) continue; put(still, box(1.7, 3.2, 0.3, 0.05), pale, [x, y, front + 0.05]); put(still, new THREE.PlaneGeometry(1.15, 2.6), light, [x, y, front + 0.22]); }
    put(still, new THREE.CircleGeometry(1.9, 30), light, [0, 13.6, front + 0.24]);
    put(still, new THREE.TorusGeometry(2, 0.28, 8, 36), pale, [0, 13.6, front + 0.24]);
    for (let i = 0; i < 8; i++) put(still, box(0.1, 3.8, 0.1), pale, [0, 13.6, front + 0.3], [0, 0, (i * Math.PI) / 8]);
    for (const x of [-3.1, 3.1]) { const b = put(live, cloth2(1.7, 6), null2(x > 0 ? 1 : 0), [x * 2.9 - Math.sign(x) * 0.4, 14, front + 0.5]); b.userData.sway = x; }
    // Le lierre.
    for (let i = 0; i < 90; i++) { const s = rand() < 0.5 ? -1 : 1, y = rand() ** 1.6 * 13; put(still, ball(0.34, 7, 5), paint(i % 3 ? '#3f7d43' : '#5a9a4a', { rough: 1 }), [s * (w / 2 - rand() * (3.4 - y * 0.2)), y + 1.5, front + 0.12], [0, 0, rand() * 3], [1.2, 0.9, 0.35]); }
  }

  // ---------- Les gens du château ----------
  const people = [];
  const person = (x, z, ry, pose, o = {}) => { const v = new Visitor(live, { scale: o.scale ?? 1.05 + rand() * 0.1, wear: o.wear }); v.group.position.set(x, 0, z); v.group.rotation.y = ry; people.push({ v, pose, x, z, ry, ...o }); return v; };
  const guard = (x, z, ry) => {
    const v = person(x, z, ry, 'guard', { wear: { top: MAIL, pants: '#7d8596', cap: MAIL }, scale: 1.14, guard: true });
    const a = v.arms[1], g = group(a, 0.02, -0.52, 0.06);
    put(g, cyl(0.03, 0.03, 2.7, 7), wood(), [0, 0.3, 0]); put(g, cone(0.09, 0.4, 6), steel(), [0, 1.84, 0]); put(g, box(0.34, 0.22, 0.03, 0.01), steel(), [0.1, 1.5, 0]);
    const s = group(v.arms[0], -0.08, -0.42, 0.1, -0.3);
    put(s, cyl(0.34, 0.34, 0.06, 18), paint('#a8354a'), [0, 0, 0], [Math.PI / 2, 0, 0]); put(s, ball(0.1), gold(), [0, 0, 0.05]);
    put(v.body, cone(0.07, 0.42, 6), paint('#e2475f'), [0, 2.02, -0.04]);
    solid(x, z, { r: 0.45 });
  };
  for (const [x, z, ry] of [[-3, 33.5, 0], [3, 33.5, 0], [-4.2, 25.5, 1.57], [4.2, 25.5, -1.57], [-4.4, -11.6, 0], [4.4, -11.6, 0], [-23, 16.4, 2], [-23, 7.4, 1.2]]) guard(x, z, ry);
  stalls.forEach(([x, z, ry]) => person(x + Math.sin(ry) * 1.1, z + Math.cos(ry) * 1.1, ry + Math.PI, 'clap'));
  for (const [x, z, ry, pose] of [[-6.5, 20, 0.6, 'stand'], [-5.6, 20.9, -2.4, 'wave'], [6, 2.5, -1.4, 'cheer'], [-5.6, 1, 1.2, 'wave'], [15, 4, 2.2, 'dance'], [16.4, 5.2, -1, 'dance'], [13.8, 6, 1.4, 'clap'], [10, -6, 2, 'stand'], [9, 50, -2, 'wave'], [-9, 52, 1.5, 'stand'], [-10, 53.2, 0.4, 'clap']]) person(x, z, ry, pose);
  // Le bouffon jongle, et deux musiciens l'accompagnent.
  const jester = person(13.5, 11.5, Math.PI - 0.4, 'hold', { wear: { top: '#e2475f', pants: '#ffb52e', cap: '#8b4fc4' } }), balls = [0, 1, 2, 3].map((i) => put(live, ball(0.13), paint(['#ffd23f', '#3f7fd8', '#2fbf6a', '#ff7ab8'][i]), [0, 0, 0]));
  for (const s of [-1, 1]) { put(jester.body, cone(0.1, 0.42, 7), paint(s > 0 ? '#ffd23f' : '#2fbf6a'), [s * 0.17, 1.86, 0], [0, 0, -s * 0.9]); put(jester.body, ball(0.06), gold(), [s * 0.36, 1.74, 0]); }
  updaters.push((dt, time) => balls.forEach((b, i) => { const t = (time * 0.85 + i / 4) % 1, a = jester.group.rotation.y, side = (t - 0.5) * 0.7 * (Math.floor(time * 0.85 + i / 4) % 2 ? 1 : -1); b.position.set(13.5 + Math.cos(a) * side + Math.sin(a) * 0.45, 1.25 + 4 * t * (1 - t) * 1.5, 11.5 - Math.sin(a) * side + Math.cos(a) * 0.45); }));
  // Ceux qui flânent : ils font le tour de la cour.
  const walkers0 = [0, 1, 2, 3, 4].map((i) => ({ v: person(0, 0, 0, 'march'), r: 11 + i * 2.1, a: i * 1.3, s: (i % 2 ? 1 : -1) * 0.09 }));
  for (const w of walkers0) people.find((q) => q.v === w.v).walk = w;
  let bow = 0;
  const tick = (dt, time, guests) => {
    bow = Math.max(0, bow - dt);
    for (const q of people) {
      const { v } = q;
      if (q.walk) {
        const w = q.walk;
        w.a += w.s * dt;
        v.group.position.set(Math.sin(w.a) * w.r * 1.1, 0, 4 + Math.cos(w.a) * w.r * 0.55);
        v.group.rotation.y = w.a + (w.s > 0 ? Math.PI / 2 : -Math.PI / 2);
        poses.march(v, time * 0.75);
        continue;
      }
      if (q.guard) { poses.stand(v); v.arms[1].rotation.x = bow > 0 ? -1.3 : -0.35; v.body.rotation.x = bow > 0 ? 0.3 * Math.sin(Math.min(1, (3 - bow) * 2) * Math.PI / 2) : 0; continue; }
      (bow > 0 && q.pose !== 'hold' ? poses.cheer : poses[q.pose])(v, time);
    }
  };
  const gestes = {
    up: { label: 'Saluer la cour', run: (p) => { bow = 3; sound.cheer?.(); sound.tone(392, 0.35, { type: 'triangle', gain: 0.1 }); setTimeout(() => sound.tone(523, 0.5, { type: 'triangle', gain: 0.1 }), 220); p.walk.emote?.('coucou'); } },
    down: { label: 'Faire la révérence', run: (p) => { bow = 2.4; p.walk.hero.emote?.({ id: 'reverence', name: 'Révérence', time: 1.8, points: 5, duo: { pose: (h, s) => { const k = Math.sin(clamp(s / 1.8, 0, 1) * Math.PI); h.posture?.(0.86 - 0.12 * k, 0.55 * k, 0, 0); } } }); } },
  };
  ctx.cour = gestes;

  for (const build of [evasion, train, toboggan, catapulte, dragon, atelierBlason, joutes, siege, dragonnet, costumes, passage, grandeSalle]) build(ctx);
  // La cour elle-même, quand on n'est devant aucune attraction.
  park.plus.ctx.zones.push((p) => (!p.guest.riding && p.walk.course === area && p.walk.pos.z > C.z - 60 && !park.croix?.defis.runs.get(p) ? { up: gestes.up, down: gestes.down } : null));

  lamps(still, swag([-2.6, 4.4, 27], [2.6, 4.4, 27], 13, 0.5));
  bakeByArea(still, 46);
  applyStyle(root);
  area.grid = new SolidGrid(solids);
  area.group = root;
  root.visible = false;
  let gone = true;
  area.update = (dt, time, guests) => {
    const on = guests.length > 0;
    root.visible = on;
    if (!on) { if (!gone) { gone = true; abri.on = false; ctx.passageNeuf?.(); } return; }
    gone = false;
    const outside = guests.some((w) => w.pos.z > C.z - 250 && w.pos.x > C.x - 300);
    site.visible = outside;
    abri.on = !outside;
    if (outside) { tick(dt, time, guests); waveFlags(time); for (const o of live.children) if (o.userData.sway !== undefined) o.rotation.y = Math.sin(time * 1.4 + o.userData.sway) * 0.12; }
    for (const u of updaters) u(dt, time, guests);
    sparks.update(dt);
    spray.update(dt);
    for (const s of spots) s.mark?.scale.setScalar(1 + Math.sin(time * 2 + s.x) * 0.04);
  };
  return area;

  // ---------- Petites aides ----------
  function habillage(w, d) { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 6, (uv.getY(i) * d) / 6); return g; }
  function cloth2(w, h) { return new THREE.PlaneGeometry(w, h, 4, 8); }
  function null2(i) { ctx.blasons ??= [['#a8354a', '#ffd98a'], ['#2f4f9c', '#ffe9b0']].map(([a, b]) => mat('#ffffff', { map: keepMap(blason(a, b)), realColor: '#ffffff', rough: 0.95, side: THREE.DoubleSide })); return ctx.blasons[i]; }
  function keepMap(m) { (ctx.blasonMaps ??= []).push(m); return m; }
  function beamBox(w) { return box(w, 0.09, 0.09, 0.02); }
  function shift(w) { return { pos: { x: w.pos.x - C.x, y: w.pos.y, z: w.pos.z - C.z } }; }
}
