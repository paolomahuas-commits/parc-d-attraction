// Les portails entre le parc et le Parc des neiges : une grande porte de glace que l'on traverse à
// pied, avec l'autre monde visible au travers. Un seul nom, court et clair, au fronton.
import { THREE, applyStyle } from '../core.js';
import { paint, glow, box, cyl, ball, cone, put, group, board, lamps, bake } from '../park/kit.js';

const HALF = 2.5, HIGH = 3.1; // demi-largeur du passage, et hauteur des montants sous l'arc

// Ce que l'on voit au travers : un paysage dessiné par le calcul, qui glisse avec le regard.
const VIEW = `
varying vec2 vAt; varying vec3 vEye; uniform float time; uniform float snowy;
float h1(float n) { return fract(sin(n * 91.7) * 4371.3); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float crete(float x, float k) { float i = floor(x), f = fract(x); return mix(h1(i + k), h1(i + 1.0 + k), f); }
float flocons(vec2 p, float n) {
  vec2 q = p * n + vec2(sin(time * 0.7 + p.y * 2.0) * 0.3, time * (1.1 + n * 0.05)), c = floor(q), f = fract(q) - 0.5;
  float r = h2(c); vec2 o = vec2(h2(c + 7.0), h2(c + 3.0)) * 0.6 - 0.3;
  return step(0.72, r) * smoothstep(0.16, 0.02, length(f - o));
}
void main() {
  vec2 p = vAt - vEye.xy / max(0.6, abs(vEye.z)) * 1.6;
  float bord = max(abs(vAt.x) / ${HALF.toFixed(1)}, 0.0);
  p += 0.04 * vec2(sin(vAt.y * 5.0 + time * 1.7), cos(vAt.x * 4.0 + time * 1.3));
  vec3 ciel = mix(mix(vec3(1.0, 0.93, 0.8), vec3(0.72, 0.9, 1.0), snowy), mix(vec3(0.32, 0.68, 0.98), vec3(0.3, 0.55, 0.88), snowy), smoothstep(1.2, 5.6, p.y));
  vec3 c = ciel;
  float loin = 2.1 + crete(p.x * 0.9 + 20.0, 3.0) * 1.9;
  vec3 mont = mix(mix(vec3(0.62, 0.74, 0.8), vec3(0.5, 0.72, 0.58), 0.6), mix(vec3(0.55, 0.67, 0.86), vec3(1.0), smoothstep(-0.75, -0.15, p.y - loin)), snowy);
  c = mix(c, mont, smoothstep(0.03, -0.03, p.y - loin));
  // Au parc : la grande roue ; aux neiges : des sapins.
  if (snowy < 0.5) {
    vec2 w = p - vec2(0.3, 2.6); float r = length(w), a = atan(w.y, w.x) + time * 0.25;
    float roue = smoothstep(0.07, 0.03, abs(r - 1.25)) + step(r, 1.25) * smoothstep(0.1, 0.04, abs(fract(a * 1.2732) - 0.5) * r);
    c = mix(c, vec3(1.0, 0.45, 0.62), clamp(roue, 0.0, 1.0));
    float an = fract(a * 1.2732) - 0.5; float nac = smoothstep(0.2, 0.14, length(vec2(an * 0.9, r - 1.25)));
    c = mix(c, vec3(1.0, 0.8, 0.25), nac);
  }
  float pres = 1.2 + 0.35 * sin(p.x * 0.7 + 1.0);
  float fi = floor(p.x * 1.15), fx = fract(p.x * 1.15) - 0.5, tall = 1.3 + h1(fi) * 1.1, fy = p.y - pres + 0.15;
  float etage = fract(fy * 2.3), large = (1.0 - fy / tall) * 0.42 * (0.55 + 0.45 * (1.0 - etage));
  float sapin = step(0.0, fy) * step(fy, tall) * smoothstep(0.03, -0.03, abs(fx) - large) * step(0.3, h1(fi + 9.0));
  c = mix(c, mix(vec3(0.2, 0.5, 0.28), mix(vec3(0.12, 0.34, 0.33), vec3(0.95), smoothstep(0.45, 0.1, etage) * 0.85), snowy), sapin);
  vec3 sol = mix(vec3(0.42, 0.68, 0.32), mix(vec3(0.8, 0.88, 0.98), vec3(1.0), smoothstep(0.0, 1.2, p.y)), snowy);
  c = mix(c, sol, smoothstep(0.02, -0.02, p.y - pres));
  float chemin = smoothstep(0.1, 0.0, abs(p.x) - 0.25 - (pres - p.y) * 0.5) * step(p.y, pres);
  c = mix(c, vec3(0.74, 0.56, 0.4), chemin * 0.85);
  float neige = flocons(vAt + vEye.xy * 0.1, 2.2) + flocons(vAt * 1.1 + 4.0, 3.6) * 0.8 + flocons(vAt + 9.0, 5.5) * 0.6;
  c = mix(c, vec3(1.0), clamp(neige, 0.0, 1.0) * mix(0.25, 0.95, snowy));
  // Le bord de la porte luit et ondule.
  float haut = vAt.y > ${HIGH.toFixed(1)} ? length(vec2(vAt.x / ${HALF.toFixed(1)}, (vAt.y - ${HIGH.toFixed(1)}) / 2.0)) : bord;
  float lueur = smoothstep(0.72 + 0.05 * sin(time * 2.0 + vAt.y * 3.0), 1.0, haut);
  c = mix(c, mix(vec3(1.0, 0.9, 0.55), vec3(0.72, 0.95, 1.0), snowy), lueur * 0.85);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

// « ry » : la direction d'où l'on arrive (on entre en marchant à l'opposé).
export function buildPortal(parent, { x, z, ry, title, color, snowy }) {
  const g = group(parent, x, 0, z, ry), fixed = group(g);
  const ice = paint('#9fdcf5', { rough: 0.16 }), pale = paint('#dff4ff', { rough: 0.2 }), snow = paint('#ffffff', { rough: 0.95 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 });
  const shape = new THREE.Shape();
  shape.moveTo(-HALF, 0);
  shape.lineTo(-HALF, HIGH);
  shape.absellipse(0, HIGH, HALF, 2, Math.PI, 0, true);
  shape.lineTo(HALF, 0);
  const veil = new THREE.Mesh(new THREE.ShapeGeometry(shape, 40), new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, snowy: { value: snowy ? 1 : 0 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vAt; varying vec3 vEye; void main() { vAt = position.xy; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: VIEW,
  }));
  g.add(veil);
  const solids = [], cos = Math.cos(ry), sin = Math.sin(ry);
  const block = (lx, lz, r, tall = 4) => solids.push({ x: x + lx * cos + lz * sin, z: z + lz * cos - lx * sin, r, tall });
  for (const s of [-1, 1]) {
    // Les montants : des blocs de glace empilés, une lanterne, la neige à leur pied.
    for (let i = 0; i < 4; i++) put(fixed, box(1.02 - (i % 2) * 0.12, 0.82, 1.1 - (i % 2) * 0.12, 0.09), i % 2 ? pale : ice, [s * (HALF + 0.5), 0.41 + i * 0.8, 0], [0, (i - 1.5) * 0.05 * s, 0]);
    put(fixed, box(1.2, 0.2, 1.26, 0.08), snow, [s * (HALF + 0.5), HIGH + 0.18, 0]);
    put(fixed, ball(1, 16, 10).scale(1.25, 0.5, 1.2), snow, [s * (HALF + 0.75), 0, 0.1]);
    put(fixed, ball(1, 14, 9).scale(0.8, 0.34, 0.7), snow, [s * (HALF + 1.6), 0, 0.8]);
    put(fixed, cyl(0.02, 0.02, 0.5, 6), gold, [s * (HALF + 0.5), 2.5, 0.72]);
    put(fixed, box(0.3, 0.42, 0.3, 0.05), glow('#ffd98a', 0.9, 2.4), [s * (HALF + 0.5), 2.1, 0.75]);
    put(fixed, cone(0.26, 0.2, 4), gold, [s * (HALF + 0.5), 2.42, 0.75], [0, Math.PI / 4, 0]);
    block(s * (HALF + 0.55), 0, 0.72);
    // Des cristaux de glace et deux sapins enneigés.
    for (const [cx, cz, h, r, tilt] of [[1.45, -0.5, 2.1, 0.26, 0.2], [1.85, 0.05, 1.4, 0.2, 0.38], [1.2, 0.65, 0.9, 0.15, 0.3]]) put(fixed, cone(r, h, 5), cz > 0.5 ? pale : ice, [s * (HALF + cx), h * 0.42, cz], [0, cx, -s * tilt]);
    const fx = s * (HALF + 3.1), fz = -0.3, tree = group(fixed, fx, 0, fz);
    put(tree, cyl(0.14, 0.2, 0.7, 8), paint('#6a4a30', { rough: 0.9 }), [0, 0.35, 0]);
    for (let i = 0; i < 4; i++) {
      put(tree, cone(1.15 - i * 0.24, 1.1, 12), paint(i % 2 ? '#2f7a58' : '#276a4c', { rough: 0.9 }), [0, 1 + i * 0.68, 0]);
      put(tree, cone(0.94 - i * 0.24, 0.62, 12), snow, [0, 1.3 + i * 0.68, 0]);
    }
    put(tree, ball(0.14), glow('#ffd23f', 1, 2.4), [0, 3.72, 0]);
    block(fx, fz, 0.8, 3.5);
  }
  // L'arc de glace, sa neige et ses stalactites.
  const N = 11;
  for (let i = 0; i < N; i++) {
    const a = Math.PI * ((i + 0.5) / N), px = Math.cos(a) * (HALF + 0.42), py = HIGH + Math.sin(a) * 2.42;
    put(fixed, box(0.98, 0.86, 1.02, 0.1), i % 2 ? pale : ice, [px, py, 0], [0, 0, a + Math.PI / 2]);
    if (i > 1 && i < N - 2) put(fixed, ball(1, 12, 8).scale(0.56, 0.24, 0.6), snow, [Math.cos(a) * (HALF + 0.95), HIGH + Math.sin(a) * 2.9, 0], [0, 0, a - Math.PI / 2]);
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.16 + (i / 8) * 0.68), h = 0.28 + ((i * 37) % 5) * 0.09;
    put(fixed, cone(0.07, h, 6), pale, [Math.cos(a) * (HALF - 0.05), HIGH + Math.sin(a) * 1.94 - h / 2, 0.42], [Math.PI, 0, 0]);
  }
  lamps(g, Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [Math.cos(a) * (HALF + 0.2), HIGH + Math.sin(a) * 2.16, 0.6]; }), ['#fff1a8', '#8fe0ff', '#ffffff'], 0.075);
  for (const turn of [0, Math.PI]) {
    const sign = board(title, color, 4.6, 1.15);
    sign.position.set(0, HIGH + 3.55, turn ? -0.2 : 0.2);
    sign.rotation.y = turn;
    g.add(sign);
  }
  // Le grand flocon (ou l'étoile du parc), qui tourne au-dessus du fronton.
  const top = group(g, 0, HIGH + 4.95, 0), star = snowy ? glow('#bdf0ff', 0.7, 2) : glow('#ffd23f', 0.8, 2);
  for (let i = 0; i < 3; i++) {
    const arm = group(top);
    arm.rotation.z = (i * Math.PI) / 3;
    put(arm, box(1.5, 0.1, 0.1, 0.03), star);
    for (const e of [-1, 1]) for (const b of [-1, 1]) put(arm, box(0.34, 0.07, 0.08, 0.02), star, [e * 0.5, b * 0.12, 0], [0, 0, e * b * 0.75]);
  }
  bake(fixed);
  applyStyle(g);
  const last = new WeakMap();
  return {
    g, solids,
    at: (d, side = 0) => ({ x: x + sin * d + cos * side, z: z + cos * d - sin * side }),
    facing: ry,
    update(time) {
      veil.material.uniforms.time.value = time % 600;
      top.rotation.y = time * 0.6;
      top.position.y = HIGH + 4.95 + Math.sin(time * 1.4) * 0.08;
    },
    // Vrai à l'instant où ce promeneur passe sous l'arc, d'un côté ou de l'autre.
    crossed(walk) {
      const dx = walk.pos.x - x, dz = walk.pos.z - z, side = dx * cos - dz * sin, deep = dx * sin + dz * cos;
      const before = last.get(walk);
      last.set(walk, deep);
      // Un grand bond (on vient d'être déposé devant) n'est pas une traversée.
      return before !== undefined && Math.abs(before - deep) < 2.5 && Math.sign(before) !== Math.sign(deep) && Math.abs(side) < HALF + 0.2 && walk.pos.y < 3;
    },
  };
}
