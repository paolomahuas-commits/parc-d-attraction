// Les lumières du soir : spectacle de drones (22), projecteurs (23), lampions (24), lumières des
// manèges sur le sol et les visages (25), lucioles (40) et ballons en forme d'animaux (48).
import { THREE, U, rng, glowTexture, patchPair, vertexPatch, place, smooth } from './common.js';
import { mat, applyStyle } from '../core.js';
import { paint, box, cyl, ball, cone, put, group, beam, bake } from '../park/kit.js';
import { PLAZA_RADIUS, LAGOON, nearCycle, occupied } from '../layout.js';

const blocked = (solids, x, z, r) => solids.some((s) => !s.ghost && (s.hw ? Math.abs(x - s.x) < s.hw + r && Math.abs(z - s.z) < s.hd + r : Math.hypot(x - s.x, z - s.z) < s.r + r));

// ---------- Lampions ----------
function lanterns(parent, world, walk) {
  const anchors = [];
  const still = group(parent);
  const wire = paint('#33294a', { rough: 0.8 });
  const string = (a, b, count, sag) => {
    let last = a;
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      const next = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t];
      beam(still, last, next, 0.015, wire, 4);
      last = next;
    }
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      anchors.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t]);
    }
  };
  // D'un réverbère de la place au suivant.
  const lamp = (i) => {
    const a = (i / 18) * Math.PI * 2;
    return [Math.cos(a) * (PLAZA_RADIUS - 0.8), 4.95, Math.sin(a) * (PLAZA_RADIUS - 0.8)];
  };
  for (let i = 0; i < 18; i++) string(lamp(i), lamp(i + 1), 3, 0.55);
  // Des arches au-dessus des allées.
  const done = [];
  for (const route of world.routes) {
    const curve = new THREE.CatmullRomCurve3(route.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const length = curve.getLength();
    for (let at = 9; at < length - 4; at += 13) {
      const u = at / length;
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const d = Math.hypot(p.x, p.z);
      if (d < PLAZA_RADIUS + 3 || d > 92 || (Math.abs(p.x) < 14 && p.z < -28)) continue;
      if (done.some((q) => q.distanceTo(p) < 9)) continue;
      const side = (s) => [p.x - t.z * s * 3.1, p.z + t.x * s * 3.1];
      const feet = [side(-1), side(1)];
      if (feet.some(([x, z]) => nearCycle(x, z, 0.6) || blocked(walk.solids, x, z, 0.5))) continue;
      for (const [x, z] of feet) {
        put(still, cyl(0.05, 0.08, 4.7, 7), paint('#5a4a86', { rough: 0.5, metal: 0.4 }), [x, 2.35, z]);
        put(still, ball(0.11), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [x, 4.76, z]);
        walk.solids.push({ x, z, r: 0.18 });
      }
      string([feet[0][0], 4.65, feet[0][1]], [feet[1][0], 4.65, feet[1][1]], 3, 0.4);
      done.push(p.clone());
    }
  }
  bake(still);

  const sway = vertexPatch('uniform float uTime, uWind;', `
    {
      float ph = float(gl_InstanceID) * 1.7;
      float a = sin(uTime * 1.6 + ph) * (0.1 + uWind * 0.4);
      float b = cos(uTime * 1.15 + ph * 0.7) * uWind * 0.3;
      transformed.x += -transformed.y * a;
      transformed.z += -transformed.y * b;
    }`, { uTime: U.time, uWind: U.wind });
  const body = patchPair(mat('#ffffff', { realColor: '#e8e0da', glow: [0.16, 1.5], rough: 0.85 }), 'lampion', (shader) => {
    sway(shader);
    // La lueur prend la couleur de chaque lampion.
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance *= vColor.rgb;\n#endif');
  });
  const trim = patchPair(mat('#5a2a3a', { rough: 0.6 }), 'balance', sway);
  const shell = new THREE.SphereGeometry(0.27, 14, 10).scale(1, 1.12, 1).translate(0, -0.46, 0);
  const caps = new THREE.BufferGeometry();
  {
    const parts = [new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10).translate(0, -0.16, 0), new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10).translate(0, -0.76, 0), new THREE.CylinderGeometry(0.008, 0.008, 0.14, 4).translate(0, -0.08, 0), new THREE.ConeGeometry(0.05, 0.2, 8).translate(0, -0.89, 0)];
    const flat = parts.map((g) => g.toNonIndexed());
    for (const name of ['position', 'normal', 'uv']) {
      const size = flat[0].attributes[name].itemSize;
      const data = new Float32Array(flat.reduce((n, g) => n + g.attributes[name].array.length, 0));
      let o = 0;
      for (const g of flat) data.set(g.attributes[name].array, o), (o += g.attributes[name].array.length);
      caps.setAttribute(name, new THREE.BufferAttribute(data, size));
    }
  }
  const colors = ['#ff5d6c', '#ffc531', '#ff8ab8', '#4ad6c4', '#ff8f45', '#b48bff'];
  const c = new THREE.Color();
  const bodies = new THREE.InstancedMesh(shell, body.toon, anchors.length), ends = new THREE.InstancedMesh(caps, trim.toon, anchors.length);
  bodies.userData.pair = body;
  ends.userData.pair = trim;
  anchors.forEach(([x, y, z], i) => {
    place(bodies, i, x, y, z);
    place(ends, i, x, y, z);
    bodies.setColorAt(i, c.set(colors[(i * 7) % colors.length]));
  });
  bodies.computeBoundingSphere();
  ends.computeBoundingSphere();
  parent.add(bodies, ends);
  return anchors.length;
}

// ---------- Projecteurs ----------
// La place libre la plus proche du point voulu, en cherchant de proche en proche.
function freeSpot(solids, x, z) {
  const ok = (px, pz) => Math.hypot(px - LAGOON.x, pz - LAGOON.z) > LAGOON.r + 9.5 && !nearCycle(px, pz, 1.6) && !occupied(px, pz, 1.4) && !blocked(solids, px, pz, 1.6);
  for (let ring = 0; ring <= 24; ring++) {
    for (let k = 0; k < Math.max(1, ring * 4); k++) {
      const a = (k / Math.max(1, ring * 4)) * Math.PI * 2, px = x + Math.cos(a) * ring * 1.5, pz = z + Math.sin(a) * ring * 1.5;
      if (ok(px, pz)) return { x: px, z: pz };
    }
  }
  return { x, z };
}
function searchlights(parent, walk) {
  const geo = new THREE.CylinderGeometry(7.5, 0.4, 130, 24, 1, true).translate(0, 65, 0);
  const list = [['#9fc4ff', -44, 46], ['#ffb3d9', 46, 44], ['#ffe9a8', -60, -36], ['#a8ffe4', 60, -40]].map(([color, x, z], i) => {
    const uniforms = { tint: { value: new THREE.Color(color) }, strength: { value: 0 } };
    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying float vUp, vFace;
        void main() {
          vUp = uv.y;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * vec3(normal.x, 0.0, normal.z));
          vFace = abs(dot(n, normalize(-mv.xyz)));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 tint;
        uniform float strength;
        varying float vUp, vFace;
        void main() {
          float a = strength * pow(vFace, 2.2) * pow(1.0 - vUp, 1.4) * smoothstep(0.0, 0.03, vUp);
          if (a < 0.004) discard;
          gl_FragColor = vec4(tint, a * 0.34);
        }`,
    });
    // Un coin libre : ni dans l'eau, ni sur la piste, ni dans un manège.
    const at = freeSpot(walk.solids, x, z);
    const root = group(parent, at.x, 0, at.z);
    const shell = paint('#4a4668', { rough: 0.35, metal: 0.6 });
    put(root, box(1.5, 0.5, 1.5, 0.08), shell, [0, 0.25, 0]);
    put(root, cyl(0.45, 0.55, 0.4, 14), paint('#2b2450', { rough: 0.4, metal: 0.6 }), [0, 0.68, 0]);
    walk.solids.push({ x: at.x, z: at.z, r: 1.05 });
    // La fourche tourne ; le tambour, lui, bascule entre ses deux bras.
    const yoke = group(root, 0, 0.9, 0);
    for (const side of [-1, 1]) put(yoke, box(0.14, 0.95, 0.34, 0.05), shell, [0, 0.42, side * 0.74]);
    const head = group(root, 0, 1.6, 0);
    put(head, new THREE.CylinderGeometry(0.66, 0.5, 1.05, 18, 1, true), paint('#5a547e', { rough: 0.3, metal: 0.7, side: THREE.DoubleSide }), [0, 0.1, 0]);
    put(head, new THREE.CylinderGeometry(0.5, 0.42, 0.16, 18), shell, [0, -0.46, 0]);
    put(head, new THREE.TorusGeometry(0.66, 0.06, 8, 26).rotateX(Math.PI / 2), paint('#ffc531', { rough: 0.3, metal: 0.7 }), [0, 0.62, 0]);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.62, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: color, toneMapped: false }));
    lens.position.y = 0.55;
    head.add(lens);
    const cone3 = new THREE.Mesh(geo, material);
    cone3.position.y = 0.6;
    cone3.frustumCulled = false;
    head.add(cone3);
    for (const part of [yoke, head]) part.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    return { root, head, yoke, cone: cone3, uniforms, phase: i * 1.7, x: at.x, z: at.z };
  });
  return list;
}

// ---------- Spectacle de drones ----------
const DRONES = 320;
// Des points également répartis le long d'une ligne brisée.
function along(lines, count) {
  const parts = [];
  let total = 0;
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const len = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    parts.push([line[i - 1], line[i], total, len]);
    total += len;
  }
  return Array.from({ length: count }, (_, k) => {
    const d = ((k + 0.5) / count) * total;
    const [a, b, from, len] = parts.find((p) => d <= p[2] + p[3]) ?? parts.at(-1);
    const t = len ? (d - from) / len : 0;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });
}
const loop = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * Math.PI * 2, i / n));
function shapes(glyph) {
  const heart = (k) => loop(80, (a) => [16 * Math.sin(a) ** 3 * k, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k]);
  const star = (R) => loop(10, (a, t) => {
    const d = Math.round(t * 10) % 2 ? R * 0.42 : R;
    return [Math.sin(a) * d, Math.cos(a) * d];
  });
  const circle = (R) => loop(48, (a) => [Math.cos(a) * R, Math.sin(a) * R]);
  const spokes = Array.from({ length: 10 }, (_, i) => [[0, 0], [Math.cos(i * 0.628) * 17, Math.sin(i * 0.628) * 17]]);
  const word = Array.from({ length: DRONES }, (_, i) => {
    const p = glyph[Math.floor((i * glyph.length) / DRONES)] ?? [0, 0];
    return [p[0] * 34, p[1] * 34];
  });
  const paint2 = (points, color) => ({ points, color });
  return [
    paint2(along([heart(1.15), heart(0.75)], DRONES), () => '#ff4f8b'),
    paint2(along([star(20), star(11)], DRONES), (i) => (i % 3 ? '#ffd23f' : '#fff6c8')),
    paint2(along([circle(17), circle(4), ...spokes, [[-10, -24], [0, 0], [10, -24]]], DRONES), (i) => ['#4aa8ff', '#12d0bc', '#ffffff'][i % 3]),
    paint2(word, (i, p) => `hsl(${Math.round((p[0] + 34) * 4.5)}, 92%, 68%)`),
    paint2(Array.from({ length: DRONES }, (_, i) => {
      const a = i * 0.21, d = Math.sqrt(i / DRONES) * 20;
      return [Math.cos(a) * d, Math.sin(a) * d * 0.8];
    }), (i) => `hsl(${(i * 3) % 360}, 90%, 66%)`),
  ];
}

function drones(parent) {
  const pos = new Float32Array(DRONES * 3), col = new Float32Array(DRONES * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // Des pastilles franches, pour ressortir aussi sur un ciel orangé.
  const material = new THREE.PointsMaterial({ size: 2.3, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false });
  const points = new THREE.Points(geo, material);
  points.position.set(0, 60, -112);
  points.frustumCulled = false;
  points.visible = false;
  parent.add(points);
  const r = rng(404);
  const own = Array.from({ length: DRONES }, (_, i) => ({ phase: r() * 6, lag: 0.7 + r() * 1.1, i }));
  const home = (i) => [((i % 32) - 15.5) * 1.3, -56 + Math.floor(i / 32) * 0.25, (Math.floor(i / 32) - 5) * 1.3];
  let list = [], shape = 0, timer = 0, flying = false;
  const goal = new THREE.Color();
  return {
    points,
    write(glyph) {
      list = shapes(glyph);
    },
    update(dt, time, show) {
      if (show && !flying) {
        flying = true;
        shape = 0;
        timer = 0;
        own.forEach((d, i) => pos.set(home(i), i * 3));
        col.fill(0);
      }
      if (!show) {
        flying = false;
        points.visible = false;
        return;
      }
      points.visible = true;
      timer += dt;
      if (timer > 11) (timer = 0), (shape = (shape + 1) % list.length);
      const s = list[shape];
      for (let i = 0; i < DRONES; i++) {
        const d = own[i], p = s.points[i], k = i * 3;
        const ease = 1 - Math.exp(-dt * d.lag);
        pos[k] += (p[0] + Math.sin(time * 0.9 + d.phase) * 0.35 - pos[k]) * ease;
        pos[k + 1] += (p[1] + Math.cos(time * 0.7 + d.phase) * 0.35 - pos[k + 1]) * ease;
        pos[k + 2] += (Math.sin(time * 0.5 + d.phase) * 0.8 - pos[k + 2]) * ease;
        goal.set(s.color(i, p));
        const twinkle = 0.86 + Math.sin(time * 5 + d.phase * 3) * 0.14;
        col[k] += (goal.r * twinkle * 1.3 - col[k]) * ease * 2;
        col[k + 1] += (goal.g * twinkle * 1.3 - col[k + 1]) * ease * 2;
        col[k + 2] += (goal.b * twinkle * 1.3 - col[k + 2]) * ease * 2;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

// ---------- Lucioles ----------
export function fireflies(spots) {
  const pos = new Float32Array(spots.length * 3), phase = new Float32Array(spots.length);
  spots.forEach(([x, y, z], i) => {
    pos.set([x, y, z], i * 3);
    phase[i] = (i * 2.399) % 6.283;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('phase', new THREE.BufferAttribute(phase, 1));
  const uniforms = { time: U.time, strength: { value: 0 }, scale: { value: 500 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float phase;
      uniform float time, scale;
      varying float vGlow;
      void main() {
        vec3 p = position + vec3(sin(time * 0.6 + phase) * 0.8, sin(time * 0.9 + phase * 2.0) * 0.35, cos(time * 0.5 + phase * 3.0) * 0.8);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(14.0, 0.2 * scale / -mv.z);
        vGlow = smoothstep(-0.2, 0.9, sin(time * 2.2 + phase * 5.0));
      }`,
    fragmentShader: `
      uniform float strength;
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.1, 1.0, d)) * (0.25 + vGlow * 0.75) * strength;
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.86, 1.0, 0.45, a);
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.visible = false;
  return { points, uniforms };
}
const around = (count, seed, f) => {
  const r = rng(seed);
  return Array.from({ length: count }, () => f(r));
};

// ---------- Ballons en forme d'animaux ----------
const KINDS = ['chien', 'lapin', 'poisson', 'licorne', 'ours'];
function animal(kind, color) {
  const g = new THREE.Group();
  const skin = paint(color, { glow: [0.07, 1.05], rough: 0.16 });
  const eye = paint('#1c1a22', { rough: 0.2 });
  const white = paint('#ffffff', { glow: [0.15, 0.9], rough: 0.2 });
  const blob = (x, y, z, sx, sy = sx, sz = sx, rz = 0, rx = 0) => put(g, ball(1, 14, 10), skin, [x, y, z], [rx, 0, rz], [sx, sy, sz]);
  const eyes = (y, z, gap) => {
    for (const s of [-1, 1]) {
      put(g, ball(1, 8, 6), white, [s * gap, y, z], null, [0.075, 0.09, 0.05]);
      put(g, ball(1, 8, 6), eye, [s * gap, y, z + 0.045], null, [0.04, 0.05, 0.03]);
    }
  };
  if (kind === 'chien') {
    blob(0, 0, -0.1, 0.3, 0.28, 0.55);
    for (const s of [-1, 1]) for (const z of [-0.45, 0.22]) blob(s * 0.19, -0.33, z, 0.11, 0.24, 0.11);
    blob(0, 0.3, 0.36, 0.16, 0.26, 0.16);
    blob(0, 0.6, 0.46, 0.27);
    blob(0, 0.53, 0.72, 0.13, 0.12, 0.2);
    for (const s of [-1, 1]) blob(s * 0.27, 0.68, 0.38, 0.09, 0.27, 0.12, s * 0.5);
    blob(0, 0.28, -0.68, 0.08, 0.26, 0.08, 0, -0.6);
    put(g, ball(0.07), eye, [0, 0.55, 0.92]);
    eyes(0.7, 0.69, 0.11);
  } else if (kind === 'lapin') {
    blob(0, 0, 0, 0.36, 0.42, 0.34);
    blob(0, 0.62, 0.05, 0.3);
    for (const s of [-1, 1]) {
      blob(s * 0.13, 1.13, 0, 0.09, 0.38, 0.07, -s * 0.16);
      blob(s * 0.2, -0.38, 0.16, 0.14, 0.11, 0.26);
    }
    put(g, ball(0.06), paint('#ff8ab8'), [0, 0.59, 0.36]);
    eyes(0.72, 0.3, 0.12);
  } else if (kind === 'poisson') {
    blob(0, 0.1, 0, 0.26, 0.42, 0.6);
    for (const s of [-1, 1]) blob(0, 0.1 + s * 0.19, -0.7, 0.06, 0.26, 0.14, 0, s * 0.9);
    blob(0, 0.52, -0.05, 0.05, 0.18, 0.3);
    for (const s of [-1, 1]) {
      put(g, ball(1, 8, 6), white, [s * 0.22, 0.2, 0.34], null, [0.07, 0.1, 0.1]);
      put(g, ball(1, 8, 6), eye, [s * 0.27, 0.2, 0.36], null, [0.035, 0.055, 0.055]);
    }
  } else if (kind === 'licorne') {
    blob(0, 0, -0.1, 0.28, 0.3, 0.5);
    for (const s of [-1, 1]) for (const z of [-0.42, 0.2]) blob(s * 0.17, -0.42, z, 0.09, 0.32, 0.09);
    blob(0, 0.42, 0.32, 0.15, 0.4, 0.17, 0, 0.5);
    blob(0, 0.76, 0.56, 0.17, 0.18, 0.28, 0, 0.3);
    put(g, cone(0.06, 0.36, 8), paint('#ffd23f', { glow: [0.3, 1.6], rough: 0.2 }), [0, 1.03, 0.55], [0.25, 0, 0]);
    for (let i = 0; i < 6; i++) put(g, ball(0.11), paint(['#ff4f8b', '#ffc531', '#12d0bc', '#4aa8ff', '#9b7bff', '#ff7a45'][i], { glow: [0.15, 1.3] }), [0, 0.86 - i * 0.13, 0.33 - i * 0.07]);
    eyes(0.82, 0.78, 0.1);
  } else {
    blob(0, 0, 0, 0.38, 0.44, 0.34);
    blob(0, 0.66, 0.03, 0.32);
    for (const s of [-1, 1]) {
      blob(s * 0.23, 0.95, 0, 0.12);
      blob(s * 0.4, 0.08, 0.1, 0.11, 0.28, 0.11, s * 0.7);
      blob(s * 0.2, -0.42, 0.14, 0.14, 0.14, 0.24);
    }
    put(g, ball(1, 12, 8), white, [0, 0.59, 0.29], null, [0.15, 0.11, 0.1]);
    put(g, ball(0.05), eye, [0, 0.63, 0.39]);
    eyes(0.76, 0.3, 0.12);
  }
  return bake(g, { cast: false });
}

function balloonAnimals(parent, walk) {
  const list = [];
  const colors = ['#ff4f8b', '#ffc531', '#4aa8ff', '#9b7bff', '#12d0bc', '#ff7a45'];
  const string = paint('#f4f1ea', { rough: 0.9 });
  let n = 0;
  const bunch = (x, z, count) => {
    if (nearCycle(x, z, 0.5) || blocked(walk.solids, x, z, 0.4)) return;
    const root = group(parent, x, 0, z);
    const still = group(root);
    put(still, box(0.42, 0.3, 0.42, 0.06), paint('#e2475f'), [0, 0.15, 0]);
    walk.solids.push({ x, z, r: 0.3 });
    const items = [];
    for (let i = 0; i < count; i++, n++) {
      const a = (i / count) * Math.PI * 2 + n;
      const at = [Math.cos(a) * 0.75, 3.1 + (i % 3) * 0.75, Math.sin(a) * 0.75];
      beam(still, [0, 0.3, 0], [at[0], at[1] - 0.35, at[2]], 0.008, string, 3);
      const b = animal(KINDS[n % KINDS.length], colors[(n * 5) % colors.length]);
      b.position.set(...at);
      b.scale.setScalar(0.78);
      root.add(b);
      items.push({ b, y: at[1], phase: n * 1.3 });
    }
    bake(still);
    list.push({ root, items, phase: n });
  };
  for (const [x, z, count] of [[-13, 24, 4], [13, 23, 4], [21, -18, 3], [-22, -16, 3], [9.6, -33, 3], [-9.6, -33, 3], [9.5, -92, 4], [-58, 46, 3], [50, 34, 3]]) bunch(x, z, count);
  // Deux géants amarrés très haut.
  for (const [x, z, kind, color] of [[-52, 30, 'licorne', '#ff8ab8'], [48, -34, 'chien', '#ffc531']]) {
    const root = group(parent, x, 0, z);
    beam(root, [0, 0, 0], [0, 19, 0], 0.03, string, 4);
    const b = animal(kind, color);
    b.scale.setScalar(5.2);
    b.position.set(0, 23, 0);
    root.add(b);
    list.push({ root, items: [{ b, y: 23, phase: x }], phase: x, giant: true });
  }
  return (dt, time) => {
    for (const bunch of list) {
      const w = U.wind.value;
      bunch.root.rotation.z = Math.sin(time * 0.8 + bunch.phase) * (bunch.giant ? 0.025 : 0.05) * (0.5 + w * 2);
      bunch.root.rotation.x = Math.cos(time * 0.63 + bunch.phase) * (bunch.giant ? 0.02 : 0.04) * (0.5 + w * 2);
      for (const it of bunch.items) {
        it.b.position.y = it.y + Math.sin(time * 1.4 + it.phase) * (bunch.giant ? 0.5 : 0.09);
        it.b.rotation.y = Math.sin(time * 0.3 + it.phase) * 1.2;
      }
    }
  };
}

export class Night {
  constructor({ scene, world, park, walk, fireworks, balade }) {
    Object.assign(this, { scene, park, walk, fireworks });
    this.group = new THREE.Group();
    scene.add(this.group);
    lanterns(this.group, world, walk);
    this.searchlights = searchlights(this.group, walk);
    this.drones = drones(this.group);
    this.balloons = balloonAnimals(this.group, walk);

    // Des flaques de couleur sous chaque manège, et une vraie lumière pour le plus proche.
    const colors = ['#ff5d97', '#4aa8ff', '#ffc531', '#9b7bff', '#12d0bc', '#ff7a45'];
    this.pools = park.allRides.filter((r) => r.centre || r.spot).map((ride, i) => {
      const at = ride.centre ?? ride.spot;
      const material = new THREE.MeshBasicMaterial({ map: glowTexture(), color: colors[i % colors.length], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 22).rotateX(-Math.PI / 2), material);
      m.position.set(at.x, 0.13, at.z);
      m.visible = false;
      this.group.add(m);
      return { mesh: m, material, x: at.x, z: at.z, base: i };
    });
    this.colors = colors.map((c) => new THREE.Color(c));
    this.light = new THREE.PointLight('#ff8ab8', 0, 30, 1.5);
    this.light.position.set(0, 4, -60);
    scene.add(this.light);

    // Lucioles : au bord du lagon et le long de la balade en barque.
    this.lagoonFlies = fireflies(around(240, 71, (r) => {
      const a = r() * Math.PI * 2, d = LAGOON.r - 6 + r() * 12;
      return [LAGOON.x + Math.cos(a) * d, 0.4 + r() * 2.2, LAGOON.z + Math.sin(a) * d];
    }));
    this.group.add(this.lagoonFlies.points);
    const p = new THREE.Vector3(), t = new THREE.Vector3();
    this.rideFlies = fireflies(around(420, 72, (r) => {
      const u = r();
      balade.curve.getPointAt(u, p);
      balade.curve.getTangentAt(u, t);
      const side = (r() < 0.5 ? -1 : 1) * (2 + r() * 9);
      return [p.x - t.z * side, 0.4 + r() * 2.6, p.z + t.x * side];
    }));
    balade.group.add(this.rideFlies.points);
    this.boatFlies = fireflies(around(150, 73, (r) => [(r() - 0.5) * 30, 0.6 + r() * 5, (r() - 0.5) * 30]));
    this.boatFlies.points.visible = true;
    this.glyphWord = '';
    this.setName('PARC');
    applyStyle(this.group);
    this.dusk = 0;
  }

  // Le prénom écrit par les feux et les drones.
  setName(name) {
    const word = (name || 'PARC').trim().slice(0, 12) || 'PARC';
    if (word === this.glyphWord) return;
    this.glyphWord = word;
    this.fireworks.word = word;
    this.drones.write(this.fireworks.glyph(word));
  }

  update(dt, { time, dusk, river }) {
    this.dusk = dusk;
    this.balloons(dt, time);
    this.drones.update(dt, time, dusk > 0.72);
    const beamOn = smooth((dusk - 0.45) / 0.45);
    for (const s of this.searchlights) {
      s.cone.visible = beamOn > 0.01;
      s.uniforms.strength.value = beamOn;
      s.head.rotation.y = s.yoke.rotation.y = time * (0.22 + s.phase * 0.02) + s.phase;
      s.head.rotation.z = 0.42 + Math.sin(time * 0.41 + s.phase) * 0.3;
    }
    const pulse = 0.8 + 0.2 * Math.max(0, 1 - ((U.step.value / 2) % 1) * 3);
    for (const pool of this.pools) {
      pool.mesh.visible = dusk > 0.25;
      pool.material.opacity = smooth((dusk - 0.25) / 0.6) * 0.34 * pulse;
      pool.material.color.copy(this.colors[(pool.base + Math.floor(U.step.value / 8)) % this.colors.length]);
    }
    for (const f of [this.lagoonFlies, this.rideFlies]) {
      f.uniforms.strength.value = smooth((dusk - 0.4) / 0.5);
      f.points.visible = dusk > 0.4;
    }
    if (river?.scene && river.boat?.group) {
      if (this.boatFlies.points.parent !== river.scene) river.scene.add(this.boatFlies.points);
      this.boatFlies.points.position.copy(river.boat.group.position);
      this.boatFlies.uniforms.strength.value = 0.3 + dusk * 0.6;
    }
  }

  before(camera, height) {
    for (const f of [this.lagoonFlies, this.rideFlies, this.boatFlies]) f.uniforms.scale.value = height;
    this.drones.points.rotation.y = Math.atan2(camera.position.x - this.drones.points.position.x, camera.position.z - this.drones.points.position.z);
    this.fireworks.viewer.copy(camera.position);
    let best = null, near = 60;
    for (const p of this.pools) {
      const d = Math.hypot(camera.position.x - p.x, camera.position.z - p.z);
      if (d < near) (near = d), (best = p);
    }
    this.light.intensity = best ? smooth((this.dusk - 0.3) / 0.6) * 55 * (1 - near / 75) : 0;
    if (best) {
      this.light.position.set(best.x, 4.2, best.z);
      this.light.color.copy(best.material.color);
    }
  }
}
