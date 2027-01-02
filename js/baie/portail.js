// Le portail de la baie : deux planches de surf et un arc de bambou. Au travers, on voit le phare.
import { THREE, applyStyle } from '../core.js';
import { paint, glow, box, cyl, ball, cone, put, group, board, bake, lamps } from '../park/kit.js';

const HALF = 2.4, HIGH = 2.8;
const VIEW = `
varying vec2 vAt; varying vec3 vEye; uniform float time; uniform float baie;
void main() {
  vec2 p = vAt - vEye.xy / max(0.6, abs(vEye.z)) * 1.5;
  p += 0.04 * vec2(sin(vAt.y * 5.0 + time * 1.7), cos(vAt.x * 4.0 + time * 1.3));
  vec3 c = mix(vec3(1.0, 0.84, 0.62), vec3(0.3, 0.66, 0.97), smoothstep(1.2, 5.0, p.y));
  float cl = sin(p.x * 1.4 + time * 0.1) * sin(p.x * 3.1 - time * 0.06 + p.y * 2.0);
  c = mix(c, vec3(1.0), smoothstep(0.4, 0.9, cl) * smoothstep(2.8, 3.6, p.y) * 0.7);
  if (baie > 0.5) {
    vec2 s = p - vec2(-0.9, 2.6); c = mix(c, vec3(1.0, 0.93, 0.6), smoothstep(0.5, 0.42, length(s)) + 0.35 * exp(-length(s) * 1.6));
    float eau = 1.9; vec3 m = mix(vec3(0.1, 0.62, 0.7), vec3(0.05, 0.4, 0.62), smoothstep(0.8, 1.9, p.y));
    m += 0.25 * smoothstep(0.75, 1.0, sin(p.x * 9.0 + sin(p.y * 20.0 - time * 2.0) * 1.5) * sin(p.y * 26.0 + time * 1.6));
    c = mix(c, m, smoothstep(0.02, -0.02, p.y - eau));
    vec2 t = p - vec2(1.05, 1.7); float w = 0.2 - t.y * 0.04, on = step(abs(t.x), w) * step(0.0, t.y) * step(t.y, 2.0);
    c = mix(c, mix(vec3(0.97), vec3(0.88, 0.25, 0.3), step(0.5, fract(t.y * 1.25))), on);
    c = mix(c, vec3(1.0, 0.85, 0.35), step(abs(t.x), 0.13) * step(2.0, t.y) * step(t.y, 2.3)); c = mix(c, vec3(0.75, 0.18, 0.25), step(2.3, t.y) * step(abs(t.x), 0.22 - (t.y - 2.3) * 0.6));
    c = mix(c, vec3(0.95, 0.82, 0.55), smoothstep(0.03, -0.03, p.y - 0.85 - 0.15 * sin(p.x * 1.4 + time * 0.3)));
  } else {
    vec2 w = p - vec2(0.2, 2.7); float r = length(w), a = atan(w.y, w.x) + time * 0.25;
    float roue = smoothstep(0.07, 0.03, abs(r - 1.25)) + step(r, 1.25) * smoothstep(0.1, 0.04, abs(fract(a * 1.2732) - 0.5) * r);
    c = mix(c, vec3(1.0, 0.45, 0.62), clamp(roue, 0.0, 1.0)); c = mix(c, vec3(0.42, 0.68, 0.34), smoothstep(0.02, -0.02, p.y - 1.15));
  }
  float haut = vAt.y > ${HIGH.toFixed(1)} ? length(vec2(vAt.x / ${HALF.toFixed(1)}, (vAt.y - ${HIGH.toFixed(1)}) / 1.7)) : abs(vAt.x) / ${HALF.toFixed(1)};
  c = mix(c, vec3(0.8, 1.0, 0.95), smoothstep(0.74 + 0.05 * sin(time * 2.0 + vAt.y * 3.0), 1.0, haut) * 0.85);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export function portique(parent, { x, z, ry, title, color, baie }) {
  const g = group(parent, x, 0, z, ry), fixed = group(g), bamboo = paint('#d9b45a', { rough: 0.6 }), knot = paint('#a87f34', { rough: 0.8 }), leaf = paint('#3f9a4a', { rough: 0.9 });
  const shape = new THREE.Shape();
  shape.moveTo(-HALF, 0); shape.lineTo(-HALF, HIGH); shape.absellipse(0, HIGH, HALF, 1.7, Math.PI, 0, true); shape.lineTo(HALF, 0);
  const veil = new THREE.Mesh(new THREE.ShapeGeometry(shape, 40), new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, baie: { value: baie ? 1 : 0 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vAt; varying vec3 vEye; void main() { vAt = position.xy; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: VIEW,
  }));
  g.add(veil);
  const cos = Math.cos(ry), sin = Math.sin(ry), solids = [];
  for (let k = -1; k <= 1; k++) { const r = new THREE.TorusGeometry(HALF + 0.2, 0.11, 9, 34, Math.PI); put(fixed, r, bamboo, [0, HIGH, k * 0.24], null, [1, 1.9 / (HALF + 0.2) * 1.02, 1]); }
  for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; put(fixed, box(0.3, 0.1, 0.76, 0.03), knot, [Math.cos(a) * (HALF + 0.2), HIGH + Math.sin(a) * 1.92, 0], [0, 0, a + Math.PI / 2]); }
  for (const s of [-1, 1]) {
    for (let k = -1; k <= 1; k++) { put(fixed, cyl(0.12, 0.14, HIGH, 10), bamboo, [s * (HALF + 0.2), HIGH / 2, k * 0.24]); for (const y of [0.5, 1.3, 2.1]) put(fixed, cyl(0.15, 0.15, 0.07, 10), knot, [s * (HALF + 0.2), y, k * 0.24]); }
    // Une grande planche de surf plantée dans le sable, rayée aux couleurs du lieu.
    const planche = group(fixed, s * (HALF + 1.25), 1.9, 0.1); planche.rotation.z = -s * 0.1;
    put(planche, ball(1, 26, 18), paint(s > 0 ? '#ff7a45' : '#1fb5c9', { rough: 0.25 }), [0, 0, 0], null, [0.52, 2.15, 0.1]);
    put(planche, ball(1, 22, 14), paint('#fff7ef', { rough: 0.25 }), [0, 0, 0.012], null, [0.16, 2.1, 0.1]);
    put(planche, ball(1, 22, 14), paint('#ffc531', { rough: 0.25 }), [0, 0.9, 0.02], null, [0.42, 0.24, 0.1]);
    put(fixed, ball(1, 16, 9), paint('#ecd39a', { rough: 1 }), [s * (HALF + 1.1), 0, 0], null, [1.5, 0.32, 1.1]);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; put(fixed, cone(0.16, 1.1, 5), leaf, [s * (HALF + 2.1) + Math.sin(a) * 0.3, 0.45, Math.cos(a) * 0.3], [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6], [1, 1, 0.3]); }
    put(fixed, cone(0.12, 0.36, 9), glow('#ffb13a', 1.2, 3.2), [s * (HALF + 0.2), HIGH + 0.3, 0.5]);
    solids.push({ x: x + s * (HALF + 0.3) * cos, z: z - s * (HALF + 0.3) * sin, r: 0.55, tall: 4 }, { x: x + s * (HALF + 1.4) * cos, z: z - s * (HALF + 1.4) * sin, r: 0.7, tall: 4 });
  }
  bake(fixed);
  lamps(g, Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * Math.PI; return [Math.cos(a) * (HALF + 0.05), HIGH + Math.sin(a) * 1.76, 0.5]; }), ['#fff1a8', '#8fe0ff', '#ff9ac0'], 0.07);
  for (const turn of [0, Math.PI]) { const sign = board(title, color, 4.4, 1.05); sign.position.set(0, HIGH + 2.75, turn ? -0.16 : 0.16); sign.rotation.y = turn; g.add(sign); }
  applyStyle(g);
  const last = new WeakMap();
  return {
    g, solids, facing: ry,
    at: (d, side = 0) => ({ x: x + sin * d + cos * side, z: z + cos * d - sin * side }),
    update(time) { veil.material.uniforms.time.value = time % 600; },
    crossed(walk, who = walk) {
      const dx = walk.pos.x - x, dz = walk.pos.z - z, side = dx * cos - dz * sin, deep = dx * sin + dz * cos, before = last.get(who);
      last.set(who, deep);
      return before !== undefined && Math.abs(before - deep) < 2.5 && Math.sign(before) !== Math.sign(deep) && Math.abs(side) < HALF + 0.2 && walk.pos.y < 3;
    },
  };
}
