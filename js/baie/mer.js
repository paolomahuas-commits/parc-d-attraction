// La mer de la baie : une nappe claire au bord, profonde au large, avec son écume ; et la vague du surfeur.
import { THREE } from '../core.js';
import { waterUniforms } from '../world.js';
import { SEA } from './lieu.js';

const NOISE = `
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float rides(vec2 q, float t) { return n(q * 0.5 + t * vec2(0.22, 0.3)) + 0.5 * n(q * 1.3 - t * vec2(0.3, 0.42)) + 0.25 * n(q * 3.4 + t * vec2(0.5, -0.7)); }`;
const TINT = `
  uniform float time; uniform float night; uniform vec3 deep; uniform vec3 clear;`;
export const TEINTES_MER = { lagon: ['#0b7f9e', '#4fdccf'], ocean: ['#123f8a', '#3f9ae8'], emeraude: ['#0c6b4c', '#5fe0a0'], couchant: ['#8a3f78', '#ffab8f'], nuit: ['#16245c', '#4f7ad8'] };

export function mer(ctx) {
  const uniforms = { time: { value: 0 }, night: waterUniforms.dusk, deep: { value: new THREE.Color('#0b6f95') }, clear: { value: new THREE.Color('#4fdccf') }, tide: { value: 0 }, noir: { value: 0 } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1500, 60, 60).rotateX(-Math.PI / 2).translate(0, 0, 700), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms,
    vertexShader: 'varying vec3 vP; varying vec3 vW; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec3 vW; ${TINT} uniform float tide; uniform float noir; ${NOISE}
      void main() {
        vec2 q = vP.xz; float a = rides(q, time), far = distance(cameraPosition, vW);
        float d = q.y - 46.0 * smoothstep(58.0, 150.0, abs(q.x)), depth = d < 30.0 ? (d - 14.0) * 0.05 : 0.8 + (d - 30.0) * 0.085;
        depth += tide;
        vec3 eye = normalize(cameraPosition - vW); float fres = pow(1.0 - abs(eye.y), 3.0);
        vec3 c = mix(clear, deep, smoothstep(0.1, 4.5, depth + a * 0.5));
        c += clear * smoothstep(1.05, 1.3, a) * 0.3 * exp(-far * 0.02);
        c = mix(c, vec3(0.66, 0.86, 0.97), fres * 0.6);
        c += vec3(1.0, 0.97, 0.85) * smoothstep(1.3, 1.45, a) * 0.55 * exp(-far * 0.008);
        // Trois rouleaux d'écume montent vers le sable et s'y perdent.
        float foam = 0.0;
        for (int k = 0; k < 3; k++) { float u = fract(time * 0.055 + float(k) / 3.0), at = mix(2.3, 0.02, u) + (n(vec2(q.x * 0.12, float(k) * 7.0 + floor(time * 0.055 + float(k) / 3.0))) - 0.5) * 0.3; foam += smoothstep(0.09, 0.0, abs(depth - at)) * sin(u * 3.14159) * smoothstep(0.35, 0.8, a); }
        foam += smoothstep(0.1, 0.0, depth) * smoothstep(0.3, 0.9, a);
        c = mix(c, vec3(0.97, 1.0, 1.0), clamp(foam, 0.0, 1.0) * 0.85);
        vec3 loin = mix(vec3(0.72, 0.88, 0.96), vec3(0.2, 0.16, 0.36), night);
        c *= 1.0 - night * 0.62; c = mix(c, loin, smoothstep(260.0, 900.0, far) * 0.75); c = mix(c, c * vec3(0.3, 0.36, 0.55), noir);
        gl_FragColor = vec4(c, clamp(0.5 + depth * 0.16 + foam * 0.4 + fres * 0.3, 0.0, 0.97));
        #include <colorspace_fragment>
      }`,
  }));
  sea.position.y = SEA;
  sea.renderOrder = 1;
  ctx.live.add(sea);
  ctx.updaters.push((dt, time) => { uniforms.time.value = time % 900; });
  return { sea, uniforms };
}

// La vague du surf : une lame qui avance, creusée devant, déjà brisée derrière le surfeur.
// « x » : la position le long de la crête ; « u » : en travers, du large (-1) à la plage (+1).
export const profil = (u) => (u < 0 ? Math.exp(-((u / 0.62) ** 2)) : Math.exp(-((u / 0.36) ** 2)));
export function lame(high, [deep, clear]) {
  const g = new THREE.PlaneGeometry(260, 2, 130, 48).rotateX(-Math.PI / 2), uniforms = { time: { value: 0 }, night: waterUniforms.dusk, high: { value: high }, foam: { value: -60 }, deep: { value: new THREE.Color(deep) }, clear: { value: new THREE.Color(clear) }, slide: { value: 0 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, uniforms,
    vertexShader: `varying vec2 vQ; varying float vH; varying vec3 vW; uniform float high; uniform float foam; uniform float time; uniform float slide;
      void main() {
        float u = -position.z, k = u < 0.0 ? exp(-pow(u / 0.62, 2.0)) : exp(-pow(u / 0.36, 2.0));
        float side = smoothstep(130.0, 70.0, abs(position.x)), broken = smoothstep(6.0, -6.0, position.x - foam);
        float lift = high * k * side * (1.0 - broken * 0.42) + sin((position.x + slide) * 0.35 + time) * 0.1 * k;
        vQ = vec2(position.x, u); vH = k * side;
        vec3 p = vec3(position.x, lift, -u * high * 3.1 - k * k * high * 0.45 * (1.0 - broken));
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `varying vec2 vQ; varying float vH; varying vec3 vW; ${TINT} uniform float high; uniform float foam; uniform float slide; ${NOISE}
      void main() {
        vec2 q = vec2(vQ.x + slide, vQ.y * high * 3.0); float a = n(vec2(q.x * 0.5, q.y * 0.8 + time * 2.2)) + 0.5 * n(vec2(q.x * 1.6, q.y * 1.5 + time * 3.6)) + 0.25 * n(q * 4.0 + time);
        vec3 c = mix(deep, clear, smoothstep(0.15, 1.0, vH) * 0.85 + smoothstep(0.9, 1.4, a) * 0.2);
        c += vec3(0.8, 1.0, 0.95) * smoothstep(0.72, 0.98, vH) * step(0.0, vQ.y) * 0.25;
        float strie = smoothstep(0.62, 0.9, n(vec2(q.x * 1.1, q.y * 0.25 + time * 1.4))) * step(0.0, vQ.y) * vH; c = mix(c, vec3(0.9, 1.0, 1.0), strie * 0.35);
        float broken = smoothstep(7.0, -3.0, vQ.x - foam + (a - 0.8) * 7.0), lip = smoothstep(0.93, 1.0, vH) * smoothstep(0.5, 1.0, a);
        float white = clamp(broken * smoothstep(0.1, 0.55, vH + a * 0.2) + lip, 0.0, 1.0);
        c = mix(c, vec3(0.97, 1.0, 1.0) * (0.86 + a * 0.12), white * 0.95);
        c *= 1.0 - night * 0.6;
        gl_FragColor = vec4(c, smoothstep(0.0, 0.14, vH));
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, uniforms };
}
// Sous l'eau : trois voiles bleus de plus en plus denses remplacent la brume.
export function abysse(parent, color = '#1aa0bd') {
  const g = new THREE.Group();
  for (const [r, a] of [[9, 0.16], [18, 0.34], [30, 0.5], [46, 1]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.ShaderMaterial({
      transparent: a < 1, depthWrite: a === 1, side: THREE.BackSide, uniforms: { tone: { value: new THREE.Color(color) }, a: { value: a }, night: waterUniforms.dusk },
      vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vP; uniform vec3 tone; uniform float a; uniform float night; void main() { vec3 c = mix(tone * 0.32, mix(tone, vec3(0.75, 1.0, 0.97), 0.55), smoothstep(-0.7, 0.9, vP.y)); gl_FragColor = vec4(c * (1.0 - night * 0.4), a); \n#include <colorspace_fragment>\n }',
    }));
    m.renderOrder = 10 - r / 10;
    m.frustumCulled = false;
    g.add(m);
  }
  parent.add(g);
  return g;
}
