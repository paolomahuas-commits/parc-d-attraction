// Ciel des voyages : un seul dégradé paramétré (soleil, nuages, étoiles, nébuleuses, aurores, reflets sous l'eau).
import { THREE } from '../core.js';

const vertex = `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const fragment = `
  uniform vec3 top, hor, bot, sunColor, sunDir, cloudColor, auroraColor, nebulaA, nebulaB;
  uniform float clouds, stars, aurora, nebula, rays, time, sunSize, night;
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return v;
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = h > 0.0 ? mix(hor, top, pow(h, 0.55)) : mix(hor, bot, min(1.0, -h * 3.0));
    float s = max(dot(d, sunDir), 0.0);
    if (nebula > 0.0) {
      float a = fbm(d * 2.1 + 1.3), b = fbm(d * 3.3 - 4.1);
      float dust = fbm(d * 7.0);
      col += nebulaA * smoothstep(0.48, 0.86, a) * nebula * (0.5 + dust);
      col += nebulaB * smoothstep(0.52, 0.9, b) * nebula * (0.5 + dust);
      float band = exp(-pow(dot(d, normalize(vec3(0.3, 0.8, 0.4))), 2.0) * 16.0);
      col += vec3(0.32, 0.36, 0.55) * band * fbm(d * 12.0) * nebula;
    }
    col += sunColor * (smoothstep(1.0 - sunSize, 1.0 - sunSize * 0.55, s) * 2.6 + pow(s, 16.0) * 0.3);
    if (stars > 0.0 && (h > 0.0 || nebula > 0.0)) {
      for (int k = 0; k < 2; k++) {
        float scale = k == 0 ? 190.0 : 85.0;
        vec3 cell = floor(d * scale);
        float r = hash(cell);
        if (r > 0.996) {
          float tw = 0.65 + 0.35 * sin(time * 1.6 + r * 900.0);
          vec3 tint = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.86, 0.7), fract(r * 731.0));
          col += tint * tw * stars * (k == 0 ? 1.0 : 1.8) * smoothstep(0.5, 0.1, length(fract(d * scale) - 0.5));
        }
      }
    }
    if (aurora > 0.0 && h > 0.03) {
      vec2 p = d.xz / (h + 0.32);
      for (int i = 0; i < 3; i++) {
        float k = float(i);
        float warp = fbm(vec3(p * 0.8, time * 0.03 + k * 5.0)) * 5.0;
        float curtain = pow(max(0.0, sin(p.x * 1.7 + p.y * 0.6 + warp + time * 0.09 + k * 2.1)), 7.0);
        float streak = 0.55 + 0.45 * noise(vec3(p.x * 26.0 + warp * 3.0, p.y * 3.0, time * 0.25));
        vec3 tint = mix(auroraColor, vec3(0.55, 0.22, 0.85), smoothstep(0.22, 0.72, h + k * 0.05));
        col += tint * curtain * streak * smoothstep(0.03, 0.2, h) * (1.0 - smoothstep(0.5, 0.9, h)) * aurora * 0.8;
      }
    }
    if (clouds > 0.0 && h > 0.01) {
      vec3 p = vec3(d.x, d.y * 2.6, d.z) * 2.2 / (0.55 + h) + vec3(time * 0.006, 0.0, time * 0.002);
      float n = fbm(p);
      float c = smoothstep(0.5, 0.76, n) * smoothstep(0.01, 0.14, h) * clouds;
      float lit = clamp((n - fbm(p + sunDir * 0.18)) * 4.0 + 0.55, 0.0, 1.0);
      vec3 shade = mix(hor, top, 0.35) * 0.82;
      vec3 bright = mix(hor, cloudColor, 0.75) + sunColor * (0.06 + pow(s, 5.0) * 0.4);
      col = mix(col, mix(shade, bright, lit), c * 0.94);
    }
    if (rays > 0.0) {
      float angle = atan(d.x, d.z);
      float w = sin(angle * 23.0 + time * 0.7 + fbm(d * 4.0 + time * 0.05) * 7.0) * sin(angle * 11.0 - time * 0.4);
      col += vec3(0.16, 0.42, 0.45) * smoothstep(0.05, 1.0, h) * max(0.0, w) * rays;
      col += vec3(0.65, 0.95, 1.0) * pow(max(0.0, h), 14.0) * rays * 0.8;
    }
    col *= mix(vec3(1.0), vec3(0.16, 0.2, 0.4), night);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function makeSky(look) {
  const c = (hex) => ({ value: new THREE.Color(hex ?? '#000000') });
  const uniforms = {
    top: c(look.top), hor: c(look.hor), bot: c(look.bot), sunColor: c(look.sun), sunDir: { value: new THREE.Vector3(...look.dir).normalize() },
    cloudColor: c(look.cloudColor ?? '#ffffff'), auroraColor: c(look.auroraColor ?? '#2dffa0'), nebulaA: c(look.nebulaA), nebulaB: c(look.nebulaB),
    clouds: { value: look.clouds ?? 0 }, stars: { value: look.stars ?? 0 }, aurora: { value: look.aurora ?? 0 }, nebula: { value: look.nebula ?? 0 },
    rays: { value: look.rays ?? 0 }, time: { value: 0 }, sunSize: { value: look.sunSize ?? 0.001 }, night: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 40, 28), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms, material };
}

// Image d'ambiance tirée du ciel : elle donne les reflets sur les métaux et l'eau.
export function environmentOf(renderer, look) {
  const sky = makeSky({ ...look, stars: 0 });
  sky.mesh.scale.setScalar(0.03);
  const scene = new THREE.Scene();
  scene.add(sky.mesh);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.03).texture;
  pmrem.dispose();
  sky.mesh.geometry.dispose();
  sky.material.dispose();
  return texture;
}
