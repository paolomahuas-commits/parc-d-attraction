// Ce qui accompagne le train : ampoules et arches sur les rails, et traînée propre à chaque univers.
import { THREE, mergeGeometries, mat, settings } from '../core.js';
import { sample, frame } from '../track.js';

// Des ampoules tout au long des deux rails, aux couleurs du voyage.
export function beads(world, colors, { every = 3.2, radius = 0.085, offset = 0.82 } = {}) {
  const t = world.track;
  const pairs = colors.map((color) => mat(color, { glow: [0.75, 2.4] }));
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const f = frame(), side = new THREE.Vector3(), p = new THREE.Vector3(), dummy = new THREE.Object3D();
  const CHUNK = 150;
  for (let from = 0; from < t.length; from += CHUNK) {
    const n = Math.floor((Math.min(t.length, from + CHUNK) - from) / every);
    const sets = pairs.map(() => []);
    for (let i = 0; i < n; i++) {
      sample(t, from + i * every, f);
      side.crossVectors(f.u, f.t).normalize();
      for (const s of [-1, 1]) sets[(i + (s > 0 ? 1 : 0)) % pairs.length].push(p.copy(f.p).addScaledVector(side, s * offset).addScaledVector(f.u, -0.02).clone());
    }
    sets.forEach((list, k) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, pairs[k][settings.style], list.length);
      im.userData.pair = pairs[k];
      list.forEach((q, i) => {
        dummy.position.copy(q);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      im.computeBoundingSphere();
      world.scene.add(im);
    });
  }
}

// ---------- Arches au-dessus de la voie ----------
const R = 3.5, CY = 1.1;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const weld = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const blob = (r, x, y, z = 0) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z);
const arc = (radius, thick, from = 0, angle = Math.PI, seg = 36) => new THREE.TorusGeometry(radius, thick, 7, seg, angle).rotateZ(from).translate(0, CY, 0);
const around = (a, radius = R) => [Math.cos(a) * radius, CY + Math.sin(a) * radius];
const post = (x, from, to, thick) => new THREE.CylinderGeometry(thick, thick, to - from, 8).translate(x, (from + to) / 2, 0);
const list = (n, make) => Array.from({ length: n }, (_, i) => make(i));

// Chaque arche est une liste de pièces ; « every / phase » alterne les couleurs d'une arche à l'autre.
const ARCHES = {
  arcenciel: () => ['#ff4f5a', '#ff9a2a', '#ffe04d', '#5ad96a', '#4aa8ff', '#9b6bff']
    .map((color, i) => ({ geo: arc(R + 1 - i * 0.2, 0.1), color, o: { glow: [0.3, 1.3] } }))
    .concat({ geo: weld([-1, 1].flatMap((s) => [[0, 0, 0.72], [0.7, 0.05, 0.5], [-0.68, 0, 0.52], [0.12, 0.5, 0.48]].map(([x, y, r]) => blob(r, s * (R + 0.5) + x, CY + y)))), color: '#ffffff', o: { rough: 0.95, glow: [0.15, 0.6] } }),
  bulles: () => [
    { geo: weld(list(34, (i) => blob(0.09 + ((i * 7) % 5) * 0.035, ...around((i / 34) * Math.PI * 2), ((i % 3) - 1) * 0.2))), color: '#bff6ff', o: { glow: [0.55, 1.6], rough: 0.1 }, opacity: 0.6 },
  ],
  anneaux: () => ['#4ad9ff', '#c46cff']
    .map((color, phase) => ({ geo: arc(R + 0.1, 0.13, 0, Math.PI * 2, 64), color, o: { glow: [1.1, 2.6] }, every: 2, phase }))
    .concat({ geo: weld(list(16, (i) => blob(0.11, ...around((i / 16) * Math.PI * 2, R + 0.62)))), color: '#ffffff', o: { glow: [1, 2.4] } }),
  os: () => [
    {
      geo: weld([-1, 1].flatMap((s) => [
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 3.2, -0.8), V(s * 3.85, 1.6), V(s * 2.7, 3.8), V(s * 0.5, 4.5)]), 20, 0.22, 8),
        new THREE.ConeGeometry(0.22, 0.75, 8).rotateZ((s * Math.PI) / 2).translate(s * 0.14, 4.52, 0),
      ])), color: '#efe4c4', o: { rough: 0.55 },
    },
    { geo: weld([-1, 1].map((s) => new THREE.ConeGeometry(0.24, 0.8, 8).translate(s * 3.55, 3.1, 0))), color: '#ff9a2a', o: { glow: [1.4, 2.8] } },
    { geo: weld([-1, 1].map((s) => new THREE.CylinderGeometry(0.28, 0.16, 0.4, 8).translate(s * 3.55, 2.55, 0))), color: '#6a3a1c', o: {} },
  ],
  sucre: () => ['#e8303c', '#ffffff']
    .map((color, odd) => ({
      geo: weld([
        ...list(6, (i) => arc(R, 0.18, ((i * 2 + odd) * Math.PI) / 12, Math.PI / 12, 4)),
        ...[-1, 1].flatMap((s) => list(3, (j) => j).filter((j) => j % 2 === odd).map((j) => post(s * R, CY - 0.6 * (j + 1), CY - 0.6 * j, 0.18))),
      ]), color, o: { rough: 0.3 },
    }))
    .concat({ geo: weld(list(13, (i) => blob(0.13, ...around((i / 12) * Math.PI, R + 0.36)))), color: '#ffd23a', o: { glow: [1, 2.6] } }),
  mine: () => [
    {
      geo: weld([-1, 1].flatMap((s) => [
        new THREE.BoxGeometry(0.36, 5.6, 0.36).translate(s * 3.25, 1.6, 0),
        new THREE.BoxGeometry(1.7, 0.24, 0.26).rotateZ(-s * 0.78).translate(s * 2.66, 3.75, 0),
      ]).concat(new THREE.BoxGeometry(7.4, 0.44, 0.46).translate(0, 4.4, 0))), color: '#8a5a30', o: { rough: 0.9 },
    },
    { geo: weld([-1, 1].map((s) => blob(0.26, s * 1.9, 3.75))), color: '#ffb040', o: { glow: [1.2, 2.8] } },
    { geo: weld([-1, 1].flatMap((s) => [post(s * 1.9, 3.95, 4.2, 0.03), new THREE.ConeGeometry(0.3, 0.2, 8).translate(s * 1.9, 4.04, 0)])), color: '#2c2a30', o: { metal: 0.6 } },
  ],
  neon: () => ['#ff3ea5', '#3ee8ff']
    .map((color, phase) => ({ geo: new THREE.TorusGeometry(R + 0.35, 0.11, 6, 6).translate(0, CY, 0), color, o: { glow: [1.5, 2.8] }, every: 2, phase }))
    .concat({ geo: new THREE.TorusGeometry(R + 0.75, 0.035, 5, 6).translate(0, CY, 0), color: '#ffe04d', o: { glow: [1.2, 2.4] } }),
  fleurs: () => [
    { geo: weld([arc(R, 0.24), ...[-1, 1].map((s) => post(s * R, -0.8, CY, 0.24)), ...list(20, (i) => blob(0.22, ...around(((i + 0.5) / 20) * Math.PI, R + (i % 2 ? 0.2 : -0.2)), ((i % 3) - 1) * 0.2).scale(1, 1, 0.6))]), color: '#57a84a', o: { rough: 0.8, glow: [0.1, 0.55] } },
    ...['#ff6ab0', '#ffd23a', '#b77cff'].map((color, k) => ({
      geo: weld(list(6, (i) => blob(0.24 + (i % 2) * 0.07, ...around(((i * 3 + k + 0.5) / 18) * Math.PI, R + (k - 1) * 0.12), (k - 1) * 0.22))), color, o: { glow: [0.45, 1.8] },
    })),
  ],
};
// Les anneaux de bulles restent sous la surface.
const WHERE = { bulles: (p) => p.y < -5 };

// Trois passages d'arches rapprochées le long du parcours.
export function arches(world, kind, { at = [0.16, 0.46, 0.74], count = 7, gap = 6 } = {}) {
  const t = world.track;
  const f = frame(), side = new THREE.Vector3(), spots = [];
  for (const share of at) {
    for (let i = 0; i < count; i++) {
      const s = t.length * share + i * gap;
      if (s < 40 || s > t.length - 40 || world.inside(s)) continue;
      sample(t, s, f);
      if (WHERE[kind] && !WHERE[kind](f.p)) continue;
      side.crossVectors(f.u, f.t).normalize();
      spots.push(new THREE.Matrix4().makeBasis(side, f.u, f.t).setPosition(f.p));
    }
  }
  for (const part of ARCHES[kind]()) {
    const mine = spots.filter((_, i) => !part.every || i % part.every === part.phase);
    if (!mine.length) continue;
    const pair = mat(part.color, part.o);
    if (part.opacity) for (const m of [pair.toon, pair.real]) Object.assign(m, { transparent: true, opacity: part.opacity, depthWrite: false });
    const im = new THREE.InstancedMesh(part.geo, pair[settings.style], mine.length);
    im.userData.pair = pair;
    mine.forEach((matrix, i) => im.setMatrixAt(i, matrix));
    im.computeBoundingSphere();
    im.castShadow = true;
    world.scene.add(im);
  }
  return spots.length;
}

const KINDS = {
  // vie (s), taille (m), grossissement, montée (m/s), agitation, couleurs, forme, additif
  plumes: { life: 2.6, size: 0.55, grow: 1.6, rise: 0.25, jitter: 0.9, colors: ['#ffffff', '#ffe6a0', '#cfe8ff'], shape: 0, add: false, alpha: 0.75 },
  bulles: { life: 3.2, size: 0.34, grow: 0.5, rise: 1.5, jitter: 1.1, colors: ['#d8ffff', '#a8f0ff'], shape: 1, add: false, alpha: 0.9 },
  etoiles: { life: 1.9, size: 0.5, grow: -0.6, rise: 0, jitter: 1.7, colors: ['#ffd84d', '#4ad9ff', '#c46cff', '#ffffff'], shape: 2, add: true, alpha: 1 },
  poussiere: { life: 1.8, size: 0.8, grow: 2.2, rise: 0.35, jitter: 0.8, colors: ['#d8b880', '#c09a68'], shape: 0, add: false, alpha: 0.5 },
  flocons: { life: 2.4, size: 0.3, grow: 0, rise: -0.9, jitter: 1.6, colors: ['#ffffff', '#bfe4ff', '#ffd84d'], shape: 2, add: true, alpha: 0.95 },
  vapeur: { life: 2.8, size: 0.75, grow: 2.8, rise: 1.3, jitter: 0.6, colors: ['#f4f0ea', '#cfc6bc'], shape: 0, add: false, alpha: 0.6 },
  neon: { life: 1.1, size: 0.42, grow: -0.7, rise: 0, jitter: 0.15, colors: ['#ff3ea5', '#3ee8ff'], shape: 0, add: true, alpha: 0.9 },
  lucioles: { life: 3, size: 0.26, grow: 0, rise: 0.4, jitter: 2, colors: ['#e8ff70', '#8affc0', '#ffb0f0'], shape: 2, add: true, alpha: 1 },
};

const vertex = `
  attribute float aSize, aAlpha;
  attribute vec3 aColor;
  uniform float scale;
  varying vec3 vColor;
  varying float vAlpha;
  #include <fog_pars_vertex>
  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    // Une particule trop proche de l'œil se fait discrète au lieu de boucher la vue.
    vAlpha *= smoothstep(1.2, 4.0, -mvPosition.z);
    gl_PointSize = min(160.0, aSize * scale / -mvPosition.z);
    #include <fog_vertex>
  }`;
const fragment = `
  uniform float shape;
  varying vec3 vColor;
  varying float vAlpha;
  #include <fog_pars_fragment>
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    float a = shape < 0.5 ? smoothstep(1.0, 0.25, r)
      : shape < 1.5 ? smoothstep(1.0, 0.86, r) * (0.18 + smoothstep(0.55, 0.86, r)) + smoothstep(0.32, 0.0, length(p - vec2(-0.32, -0.34)))
      : smoothstep(1.0, 0.0, r) * 0.45 + max(0.0, 1.0 - 9.0 * abs(p.x * p.y)) * smoothstep(1.0, 0.1, r);
    gl_FragColor = vec4(vColor, a * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

export class Trail {
  constructor(scene, kind, count = 420) {
    this.def = KINDS[kind];
    this.count = count;
    this.next = 0;
    this.due = 0;
    const g = new THREE.BufferGeometry();
    const attribute = (name, size) => {
      const a = new THREE.BufferAttribute(new Float32Array(count * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.pos = attribute('position', 3);
    this.col = attribute('aColor', 3);
    this.size = attribute('aSize', 1);
    this.alpha = attribute('aAlpha', 1);
    this.items = Array.from({ length: count }, () => ({ age: 99, v: new THREE.Vector3(), k: 1 }));
    this.colors = this.def.colors.map((c) => new THREE.Color(c));
    this.material = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, fog: !this.def.add,
      blending: this.def.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), scale: { value: 600 }, shape: { value: this.def.shape } },
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  clear() {
    this.items.forEach((it, i) => {
      it.age = 99;
      this.alpha.array[i] = 0;
    });
    this.alpha.needsUpdate = true;
  }

  // « from » est le point d'où sortent les particules ; « rate » leur nombre par seconde.
  update(dt, from, rate) {
    const D = this.def;
    this.due = Math.min(12, this.due + rate * dt);
    while (this.due >= 1 && dt > 0) {
      this.due -= 1;
      const i = this.next;
      this.next = (this.next + 1) % this.count;
      const it = this.items[i];
      it.age = 0;
      it.k = 0.7 + Math.random() * 0.6;
      it.v.set(Math.random() - 0.5, Math.random() - 0.5 + D.rise / Math.max(0.1, D.jitter), Math.random() - 0.5).multiplyScalar(D.jitter);
      this.pos.setXYZ(i, from.x + (Math.random() - 0.5) * 0.7, from.y + (Math.random() - 0.5) * 0.3, from.z + (Math.random() - 0.5) * 0.7);
      const c = this.colors[Math.floor(Math.random() * this.colors.length)];
      this.col.setXYZ(i, c.r, c.g, c.b);
    }
    this.items.forEach((it, i) => {
      it.age += dt;
      const t = it.age / D.life;
      if (t >= 1) {
        this.alpha.array[i] = 0;
        return;
      }
      this.pos.array[i * 3] += it.v.x * dt;
      this.pos.array[i * 3 + 1] += it.v.y * dt;
      this.pos.array[i * 3 + 2] += it.v.z * dt;
      this.size.array[i] = D.size * it.k * Math.max(0.1, 1 + D.grow * t);
      this.alpha.array[i] = D.alpha * Math.min(1, t * 8) * (1 - t);
    });
    for (const a of [this.pos, this.col, this.size, this.alpha]) a.needsUpdate = true;
  }

  resize(height, fov) {
    this.material.uniforms.scale.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  }
}
