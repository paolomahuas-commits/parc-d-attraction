// Dominos : plan de pose, chute (chaque domino s'appuie sur le suivant) et rendu instancié.
import { THREE, RoundedBoxGeometry, gradientMap, settings } from './core.js';

const W = 0.5; // largeur et épaisseur, pour une hauteur de 1
const T = 0.17;
const HALF = Math.PI / 2;
const clamp = THREE.MathUtils.clamp;

// Chute libre d'un domino de 1 m (pendule inversé), calculée une fois pour toutes.
const STEP = 1 / 600;
const CURVE = (() => {
  const a = [0];
  let angle = 0.02, speed = 1.1;
  while (angle < HALF) {
    speed += 14.7 * Math.sin(angle) * STEP;
    angle += speed * STEP;
    a.push(Math.min(angle, HALF));
  }
  return a;
})();

function angleAt(t) {
  if (t <= 0) return 0;
  const i = t / STEP, k = Math.floor(i);
  return k >= CURVE.length - 1 ? HALF : CURVE[k] + (CURVE[k + 1] - CURVE[k]) * (i - k);
}

function timeFor(angle) {
  let low = 0, high = CURVE.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (CURVE[mid] < angle) low = mid + 1;
    else high = mid;
  }
  return low * STEP;
}

// ---------- Plan de pose ----------
export class Layout {
  constructor() {
    this.d = [];
    this.starts = [];
    this.fields = [];
  }

  add(x, z, yaw, h, color, full = 1, slow = 1) {
    this.d.push({ x, z, yaw, h, color, full, slow, next: [] });
    return this.d.length - 1;
  }

  // Le premier « next » est le domino sur lequel on s'appuie ; les suivants sont des embranchements.
  link(a, b) {
    if (a != null && b != null) this.d[a].next.push(b);
  }

  // Dominos le long d'une courbe. h : nombre ou fonction (0 à 1) ; color : texte ou fonction.
  path(points, { h = 1, gap = 0.55, count = 0, color = '#ff4f8b', from = null, full = 1 } = {}) {
    const vectors = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = vectors.length > 2 ? new THREE.CatmullRomCurve3(vectors, false, 'centripetal') : new THREE.LineCurve3(vectors[0], vectors[1]);
    curve.arcLengthDivisions = Math.max(200, points.length * 40);
    const length = curve.getLength();
    const size = typeof h === 'function' ? h : () => h;
    // À taille constante, on ajuste l'espacement pour finir exactement au bout : les raccords restent sûrs.
    if (!count && typeof h !== 'function') count = Math.max(2, Math.ceil(length / (gap * h) - 0.05) + 1);
    let first = null, last = from, at = 0, n = 0;
    while (count ? n < count : at <= length + 1e-6) {
      const u = count ? n / (count - 1) : Math.min(1, at / length);
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const height = size(u, n);
      const i = this.add(p.x, p.z, Math.atan2(t.x, t.z), height, typeof color === 'function' ? color(u, n) : color, full);
      this.link(last, i);
      first ??= i;
      last = i;
      at += gap * height;
      n++;
    }
    return { first, last };
  }

  // Tableau de dominos : une ligne de départ, puis des colonnes. Le dessin est peint sur la face cachée
  // et apparaît quand les dominos sont couchés. Le spectateur se place du côté +z et regarde vers -z.
  // (x0, z0) : premier domino de la première colonne ; l'entrée est à gauche, la sortie en bas à droite.
  field(pixels, { x0 = 0, z0 = 0, h = 0.62, pitch = 0.36, step = 0.36, slow = 1.8, from = null, lead = '#ffc531' } = {}) {
    const rows = pixels.length, cols = pixels[0].length;
    const begin = this.d.length;
    let previous = from, first = null, exit = null;
    for (let c = 0; c < cols; c++) {
      const px = x0 + c * pitch;
      const starter = this.add(px, z0 - step, Math.atan2(1, 0.6), h, lead, 1, slow);
      this.link(previous, starter);
      first ??= starter;
      let below = null;
      for (let k = 0; k < rows; k++) {
        const i = this.add(px, z0 + k * step, 0, h, pixels[k][c], 0, slow);
        if (below == null) this.d[starter].branch = i;
        else this.link(below, i);
        below = i;
      }
      previous = starter;
      exit = below;
    }
    // Les embranchements sont ajoutés après la ligne de départ, qui reste l'appui principal.
    for (let i = begin; i < this.d.length; i++) if (this.d[i].branch != null) this.link(i, this.d[i].branch);
    const w = cols * pitch, depth = rows * step;
    this.fields.push({ begin, end: this.d.length, x: x0 + (w - pitch) / 2, z: z0 + (depth - step) / 2, w, depth });
    return { first, last: exit, x: x0 + (cols - 1) * pitch, z: z0 + (rows - 1) * step };
  }

  // Calcule quand chaque domino part et à quel angle il se repose.
  solve() {
    const d = this.d, n = d.length;
    const at = new Float64Array(n).fill(Infinity);
    const queue = [...this.starts];
    for (const s of queue) at[s] = 0;
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head];
      for (const j of d[i].next) {
        const gap = Math.hypot(d[j].x - d[i].x, d[j].z - d[i].z);
        const touch = Math.asin(clamp((gap - T * d[j].h) / d[i].h, 0.02, 0.98));
        // « delay » : le temps qu'une bille ou une bascule prend le relais.
        const when = at[i] + timeFor(touch) * Math.sqrt(d[i].h) * d[i].slow + (d[i].delay ?? 0);
        if (when < at[j] - 1e-9) {
          at[j] = when;
          queue.push(j);
        }
      }
    }
    this.at = at;
    this.gap = Float32Array.from(d, (a, i) => (a.next.length ? Math.hypot(d[a.next[0]].x - a.x, d[a.next[0]].z - a.z) : 0));
    this.rest = new Float32Array(n).fill(-1);
    const stack = [];
    for (let i = 0; i < n; i++) {
      let k = i;
      while (k != null && this.rest[k] < 0) {
        this.rest[k] = HALF; // marque provisoire, évite de boucler
        stack.push(k);
        k = d[k].next[0];
      }
      while (stack.length) {
        const a = stack.pop();
        const b = d[a].next[0];
        this.rest[a] = b == null ? HALF : this.lean(a, this.rest[b]);
      }
    }
    this.order = [...at.keys()].filter((i) => at[i] < Infinity).sort((a, b) => at[a] - at[b]);
    this.duration = this.order.length ? at[this.order[this.order.length - 1]] + 1 : 0;
    for (const f of this.fields) {
      f.from = Infinity;
      f.to = 0;
      for (let i = f.begin; i < f.end; i++) {
        f.from = Math.min(f.from, at[i]);
        if (at[i] < Infinity) f.to = Math.max(f.to, at[i]);
      }
    }
    return this;
  }

  // Angle maximal du domino a quand celui qui le suit est à l'angle donné.
  lean(a, angle) {
    const d = this.d, b = d[a].next[0];
    return Math.min(HALF, angle + Math.asin(clamp((this.gap[a] * Math.cos(angle) - T * d[b].h) / d[a].h, -1, 1)));
  }
}

// ---------- Couleurs ----------
// Chaque palette repeint les dominos en gardant les contrastes, pour que les dessins restent lisibles.
export const PALETTES = [['origine', 'D’origine'], ['pastel', 'Pastel'], ['neon', 'Néon'], ['ocean', 'Océan'], ['feu', 'Feu'], ['foret', 'Forêt'], ['or', 'Noir et or']];
export const MATTERS = [['laque', 'Laqués'], ['porcelaine', 'Porcelaine'], ['metal', 'Métal'], ['mat', 'Mats'], ['chrome', 'Chrome']];
const FINISH = { laque: [0.42, 0], porcelaine: [0.12, 0.05], metal: [0.27, 0.88], mat: [0.95, 0], chrome: [0.04, 1] };
const RAMPS = {
  ocean: ['#0b3d91', '#1f7ae0', '#18c0d8', '#4fe0c8', '#b4f6ff', '#5a6cff'],
  feu: ['#8a0f1e', '#d8203a', '#ff5a1f', '#ff9a1f', '#ffd23f', '#ff3b6b'],
  foret: ['#1f5f2e', '#3fae4a', '#9ad03a', '#ffd93a', '#c9782a', '#7a4a2a'],
  or: ['#141118', '#3a2a12', '#8a661a', '#d0a028', '#ffd45a', '#fff2cc'],
};
const stops = Object.fromEntries(Object.entries(RAMPS).map(([k, list]) => [k, list.map((c) => new THREE.Color(c))]));
const hsl = {};

function tint(color, id) {
  if (id === 'origine') return color;
  const srgb = THREE.SRGBColorSpace;
  color.getHSL(hsl, srgb);
  const { h, s, l } = hsl;
  if (id === 'pastel') return color.setHSL(h, s * 0.8, 0.52 + l * 0.4, srgb);
  if (id === 'neon') return s < 0.3 ? color.setHSL(h, s, l < 0.35 ? l * 0.45 : l, srgb) : color.setHSL(h, 1, clamp(l, 0.46, 0.6), srgb);
  const list = stops[id], n = list.length;
  if (id === 'or') {
    const c = color.clone().convertLinearToSRGB();
    let t = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    if (s > 0.35) t = 0.28 + t * 0.75;
    const at = clamp(t, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(at));
    return color.copy(list[i]).lerp(list[i + 1], at - i);
  }
  if (s < 0.22) return color.setHSL(id === 'ocean' ? 0.55 : id === 'feu' ? 0.1 : 0.22, s, l, srgb);
  const at = h * n, i = Math.floor(at) % n;
  color.copy(list[i]).lerp(list[(i + 1) % n], at - Math.floor(at)).getHSL(hsl, srgb);
  return color.setHSL(hsl.h, hsl.s, clamp(hsl.l * (0.35 + l * 1.15), 0.06, 0.92), srgb);
}

// ---------- Rendu ----------
function paintShader(material, light) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aBack;\nattribute float aFull;\nattribute float aAt;\nvarying vec4 vDomino;\nvarying float vAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvDomino = vec4(position.x / ${W.toFixed(3)}, position.y, abs(normal.z), aFull);\nvDomino.w = max(aFull, aBack * 0.5);\nvAt = aAt;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTau, uGlow, uRest;\nvarying vec4 vDomino;\nvarying float vAt;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // Traînée de lumière : un éclair au moment de la chute, puis une lueur qui reste.
        float since = uTau - vAt;
        if (since > 0.0) totalEmissiveRadiance += diffuseColor.rgb * (uGlow * exp(-since * 1.6) + uRest);
      `)
      .replace('#include <color_fragment>', `
        float painted = step(0.25, vDomino.w);
        float whole = step(0.75, vDomino.w) * step(0.9, vDomino.z);
        vec3 tone = mix(vec3(0.74, 0.69, 0.58), vColor, painted);
        // Trait central et points blancs des dominos entièrement peints.
        float line = (1.0 - smoothstep(0.008, 0.014, abs(vDomino.y - 0.5))) * step(abs(vDomino.x), 0.36);
        vec2 q = vec2(vDomino.x * ${W.toFixed(3)}, vDomino.y);
        float dots = 1.0 - smoothstep(0.038, 0.046, min(min(distance(q, vec2(-0.11, 0.82)), distance(q, vec2(0.11, 0.68))), distance(q, vec2(0.0, 0.25))));
        diffuseColor.rgb = mix(tone, vec3(0.92), whole * max(line, dots));
      `);
  };
  material.customProgramCacheKey = () => 'domino';
  return material;
}

const shapes = new Map();
function shape(rounded) {
  if (!shapes.has(rounded)) {
    const g = (rounded ? new RoundedBoxGeometry(W, 1, T, 2, 0.028) : new THREE.BoxGeometry(W, 1, T)).translate(0, 0.5, 0);
    const n = g.attributes.normal;
    g.setAttribute('aBack', new THREE.BufferAttribute(Float32Array.from({ length: n.count }, (_, i) => (n.getZ(i) < -0.9 ? 1 : 0)), 1));
    shapes.set(rounded, g);
  }
  return shapes.get(rounded);
}

// ---------- Une chaîne prête à tomber ----------
export class Dominoes {
  constructor(layout) {
    this.layout = layout.solve();
    const n = layout.d.length;
    const geo = shape(n <= 1500).clone();
    geo.setAttribute('aFull', new THREE.InstancedBufferAttribute(Float32Array.from(layout.d, (d) => d.full), 1));
    geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(Float32Array.from(layout.at, (t) => Math.min(t, 1e9)), 1));
    this.light = { uTau: { value: 0 }, uGlow: { value: 0 }, uRest: { value: 0 } };
    this.materials = {
      toon: paintShader(new THREE.MeshToonMaterial({ gradientMap }), this.light),
      real: paintShader(new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 }), this.light),
    };
    this.mesh = new THREE.InstancedMesh(geo, this.materials[settings.style], n);
    this.mesh.userData.pair = this.materials;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.paint('origine');
    this.angle = new Float32Array(n);
    this.recent = [];
    this.reset();
  }

  paint(palette) {
    const c = new THREE.Color();
    this.layout.d.forEach((d, i) => this.mesh.setColorAt(i, tint(c.set(d.color), palette)));
    this.mesh.instanceColor.needsUpdate = true;
  }

  finish(matter) {
    const [roughness, metalness] = FINISH[matter] ?? FINISH.laque;
    Object.assign(this.materials.real, { roughness, metalness });
  }

  // Traînées lumineuses : 0 aucune, 1 douces, 2 vives, 3 éblouissantes, 4 persistantes. « fade » les éteint quand on relève.
  shine(level, tau, fade = 1) {
    this.light.uTau.value = tau;
    this.light.uGlow.value = [0, 1.1, 2.8, 4.8, 1.4][level] * fade;
    this.light.uRest.value = [0, 0.06, 0.3, 0.55, 1.1][level] * fade;
  }

  get count() { return this.layout.d.length; }
  get done() { return this.next >= this.layout.order.length && !this.moving.length; }

  reset() {
    this.from = null;
    this.tau = 0;
    this.next = 0;
    this.moving = [];
    this.recent.length = 0;
    this.angle.fill(0);
    for (let i = 0; i < this.count; i++) this.pose(i);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  // Matrice écrite à la main : des milliers de dominos bougent à chaque image.
  pose(i) {
    const { x, z, yaw, h } = this.layout.d[i];
    const th = this.angle[i];
    const c = Math.cos(th), s = Math.sin(th), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const edge = (T / 2) * h; // l'arête avant, au sol, sert de pivot
    const m = this.mesh.instanceMatrix.array, o = i * 16;
    m[o] = cy * h; m[o + 1] = 0; m[o + 2] = -sy * h; m[o + 3] = 0;
    m[o + 4] = sy * s * h; m[o + 5] = c * h; m[o + 6] = cy * s * h; m[o + 7] = 0;
    m[o + 8] = sy * c * h; m[o + 9] = -s * h; m[o + 10] = cy * c * h; m[o + 11] = 0;
    m[o + 12] = x + sy * edge * (1 - c);
    m[o + 13] = edge * s;
    m[o + 14] = z + cy * edge * (1 - c);
    m[o + 15] = 1;
  }

  // Avance la chute ; renvoie les dominos partis pendant ce pas.
  step(dt) {
    const L = this.layout;
    this.tau += dt;
    const started = [];
    while (this.next < L.order.length && L.at[L.order[this.next]] <= this.tau) {
      const i = L.order[this.next++];
      started.push(i);
      this.moving.push(i);
      this.recent.push(i);
    }
    while (this.recent.length > 1 && this.tau - L.at[this.recent[0]] > 0.6) this.recent.shift();
    if (!this.moving.length) return started;
    // Des derniers partis vers les premiers : chacun se cale sur celui qui le précède dans la chute.
    for (let k = this.moving.length - 1; k >= 0; k--) {
      const i = this.moving[k], d = L.d[i];
      let th = angleAt((this.tau - L.at[i]) / (Math.sqrt(d.h) * d.slow));
      const j = d.next[0];
      if (j != null) th = Math.min(th, L.lean(i, this.angle[j]));
      if (th >= L.rest[i] - 1e-3) {
        th = L.rest[i];
        this.moving.splice(k, 1);
      }
      this.angle[i] = th;
      this.pose(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    return started;
  }

  // Relève les dominos (k de 0 à 1), à partir de là où ils en sont : on peut arrêter en pleine chute.
  rise(k) {
    const smooth = THREE.MathUtils.smoothstep;
    this.from ??= this.angle.slice();
    for (let i = 0; i < this.count; i++) {
      this.angle[i] = this.from[i] * (1 - smooth(k * 1.6 - (i / this.count) * 0.6, 0, 1));
      this.pose(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  // Où en est la vague de chute : position, taille et sens. Quand la chaîne se divise,
  // on reste sur la branche la plus proche de « near » au lieu de viser le vide entre les deux.
  front(out, near = null) {
    const L = this.layout;
    out.pos.set(0, 0, 0);
    out.h = 0;
    let n = 0, dx = 0, dz = 0, anchor = null, best = Infinity;
    if (near) for (const i of this.recent) {
      const gap = Math.hypot(L.d[i].x - near.x, L.d[i].z - near.z);
      if (gap < best) (best = gap), (anchor = L.d[i]);
    }
    for (const i of this.recent) {
      const d = L.d[i];
      if (anchor && Math.hypot(d.x - anchor.x, d.z - anchor.z) > anchor.h * 2.6 + 0.5) continue;
      out.pos.x += d.x;
      out.pos.z += d.z;
      out.h = Math.max(out.h, d.h);
      dx += Math.sin(d.yaw);
      dz += Math.cos(d.yaw);
      n++;
    }
    if (n) out.pos.divideScalar(n);
    if (Math.hypot(dx, dz) > 0.2) out.dir.set(dx, 0, dz).normalize();
    return out;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.materials.toon.dispose();
    this.materials.real.dispose();
  }
}
