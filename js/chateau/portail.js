// Le portail du château : une porte de ville entre deux petites tours. Au travers, on voit le château.
import { THREE, applyStyle } from '../core.js';
import { paint, glow, box, cyl, put, group, board, bake } from '../park/kit.js';
import { pierre, tour, bloc, creneaux } from './lieu.js';

const HALF = 2.3, HIGH = 2.9;
const VIEW = `
varying vec2 vAt; varying vec3 vEye; uniform float time; uniform float castle;
float tower(vec2 p, float x, float w, float h) { return step(abs(p.x - x), w) * step(p.y, h); }
float roof(vec2 p, float x, float w, float h, float t) { return step(h, p.y) * step(abs(p.x - x), w * (1.0 - (p.y - h) / t)); }
void main() {
  vec2 p = vAt - vEye.xy / max(0.6, abs(vEye.z)) * 1.5;
  p += 0.035 * vec2(sin(vAt.y * 5.0 + time * 1.7), cos(vAt.x * 4.0 + time * 1.3));
  vec3 c = mix(vec3(1.0, 0.86, 0.66), vec3(0.34, 0.62, 0.95), smoothstep(1.0, 5.4, p.y));
  float cl = sin(p.x * 1.3 + time * 0.12) * sin(p.x * 2.9 - time * 0.07 + p.y * 2.0);
  c = mix(c, vec3(1.0), smoothstep(0.35, 0.9, cl) * smoothstep(2.6, 3.6, p.y) * 0.7);
  float hill = 1.5 + 0.5 * cos(p.x * 0.8);
  c = mix(c, vec3(0.45, 0.66, 0.5), step(p.y, hill + 0.5 + 0.25 * sin(p.x * 2.0 + 1.0)));
  if (castle > 0.5) {
    vec3 mur = vec3(0.86, 0.8, 0.72), bleu = vec3(0.25, 0.37, 0.7);
    float ombre = 0.82 + 0.18 * step(0.0, sin(p.x * 22.0));
    float b = max(tower(p, 0.0, 0.62, 3.5), max(tower(p, -1.05, 0.26, 3.0), tower(p, 1.05, 0.26, 3.0)));
    b = max(b, max(tower(p, 0.0, 1.5, 2.35), max(tower(p, -0.62, 0.2, 4.1), tower(p, 0.62, 0.2, 4.1))));
    c = mix(c, mur * ombre, b);
    float t = max(roof(p, 0.0, 0.7, 3.5, 1.1), max(roof(p, -1.05, 0.34, 3.0, 0.8), roof(p, 1.05, 0.34, 3.0, 0.8)));
    t = max(t, max(roof(p, -0.62, 0.27, 4.1, 0.8), roof(p, 0.62, 0.27, 4.1, 0.8)));
    c = mix(c, bleu, t);
    vec2 w = vec2(fract(p.x * 2.4) - 0.5, fract(p.y * 1.9) - 0.5);
    c = mix(c, vec3(1.0, 0.82, 0.4), b * step(abs(w.x), 0.13) * step(abs(w.y), 0.2));
    vec2 d = p - vec2(sin(time * 0.4) * 1.9, 4.2 + sin(time * 0.9) * 0.25); float wing = abs(d.x) * (0.55 + 0.45 * sin(time * 7.0));
    c = mix(c, vec3(0.62, 0.16, 0.24), step(abs(d.y - wing * 0.6), 0.055 * (1.0 - abs(d.x) * 1.8)) * step(abs(d.x), 0.5));
  } else {
    vec2 w = p - vec2(0.2, 2.7); float r = length(w), a = atan(w.y, w.x) + time * 0.25;
    float roue = smoothstep(0.07, 0.03, abs(r - 1.25)) + step(r, 1.25) * smoothstep(0.1, 0.04, abs(fract(a * 1.2732) - 0.5) * r);
    c = mix(c, vec3(1.0, 0.45, 0.62), clamp(roue, 0.0, 1.0));
  }
  float pres = 1.15 + 0.2 * sin(p.x * 0.9);
  c = mix(c, vec3(0.42, 0.68, 0.34), smoothstep(0.02, -0.02, p.y - pres));
  c = mix(c, vec3(0.86, 0.76, 0.6), smoothstep(0.08, 0.0, abs(p.x) - 0.25 - (pres - p.y) * 0.5) * step(p.y, pres));
  float haut = vAt.y > ${HIGH.toFixed(1)} ? length(vec2(vAt.x / ${HALF.toFixed(1)}, (vAt.y - ${HIGH.toFixed(1)}) / 1.8)) : abs(vAt.x) / ${HALF.toFixed(1)};
  c = mix(c, vec3(1.0, 0.86, 0.5), smoothstep(0.74 + 0.05 * sin(time * 2.0 + vAt.y * 3.0), 1.0, haut) * 0.85);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export function porte(parent, { x, z, ry, title, color, castle }) {
  const g = group(parent, x, 0, z, ry), fixed = group(g), live = group(g), stone = pierre();
  const shape = new THREE.Shape();
  shape.moveTo(-HALF, 0);
  shape.lineTo(-HALF, HIGH);
  shape.absellipse(0, HIGH, HALF, 1.8, Math.PI, 0, true);
  shape.lineTo(HALF, 0);
  const veil = new THREE.Mesh(new THREE.ShapeGeometry(shape, 40), new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, castle: { value: castle ? 1 : 0 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vAt; varying vec3 vEye; void main() { vAt = position.xy; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: VIEW,
  }));
  g.add(veil);
  // Le mur percé d'une arche, puis les deux tours qui l'encadrent.
  const wall = new THREE.Shape();
  wall.moveTo(-3.4, 0); wall.lineTo(-3.4, 6); wall.lineTo(3.4, 6); wall.lineTo(3.4, 0); wall.lineTo(HALF, 0); wall.lineTo(HALF, HIGH);
  wall.absellipse(0, HIGH, HALF, 1.8, 0, Math.PI, false);
  wall.lineTo(-HALF, 0);
  const body = new THREE.ExtrudeGeometry(wall, { depth: 1.5, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -0.75), uv = body.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  put(fixed, body, stone, [0, 0, 0]);
  creneaux(fixed, [-3.2, 0.5], [3.2, 0.5], 6, stone, { w: 0.8, h: 0.8, d: 0.5, gap: 1.5 });
  creneaux(fixed, [-3.2, -0.5], [3.2, -0.5], 6, stone, { w: 0.8, h: 0.8, d: 0.5, gap: 1.5 });
  const solids = [], cos = Math.cos(ry), sin = Math.sin(ry);
  for (const s of [-1, 1]) {
    tour(fixed, live, s * 4.5, 0, 1.55, 6.6, { roof: '#3d5aa8', flag: color, windows: 2 });
    solids.push({ x: x + s * 4.5 * cos, z: z - s * 4.5 * sin, r: 2, tall: 9 }, { x: x + s * 2.95 * cos, z: z - s * 2.95 * sin, r: 0.72, tall: 6 });
    for (const t of [-1, 1]) {
      put(fixed, cyl(0.06, 0.08, 0.9, 7), paint('#2b2440'), [s * 2.85, 2.3, t * 0.95], [t * 0.35, 0, 0]);
      put(fixed, cyl(0.16, 0.06, 0.45, 8), glow('#ffb52e', 1.1, 3), [s * 2.85, 2.9, t * 1.12]);
    }
  }
  put(fixed, bloc(5.4, 0.16, 5), pierre('#b7a98f'), [0, 0.02, 0]);
  // La herse levée.
  for (let i = -4; i <= 4; i++) put(fixed, box(0.09, 0.9, 0.09, 0.01), paint('#3a3550', { metal: 0.6, rough: 0.4 }), [i * 0.45, HIGH + 1.9 - Math.abs(i) * 0.13, 0.86]);
  bake(fixed);
  for (const turn of [0, Math.PI]) {
    const sign = board(title, color, 4.4, 1.05);
    sign.position.set(0, 5.35, turn ? -0.86 : 0.86);
    sign.rotation.y = turn;
    g.add(sign);
  }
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
