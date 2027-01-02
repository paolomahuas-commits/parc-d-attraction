// La surface de l'eau, nette de près comme de loin : trois trains de rides, la lumière qui danse au
// fond, des éclats de soleil, et sur le lagon les ronds et les couleurs des fontaines.
import { THREE } from '../core.js';
import { LAGOON } from '../layout.js';

export const RINGS = [5, 11, 18]; // les couronnes de jets du lagon
export const ONDE = `
  uniform float uOnde, uSoir;
  varying vec3 vOnde;
  float ondeH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ondeN(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(ondeH(i), ondeH(i + vec2(1, 0)), f.x), mix(ondeH(i + vec2(0, 1)), ondeH(i + vec2(1, 1)), f.x), f.y);
  }
  // Les filets de lumière au fond de l'eau : deux réseaux de mailles qui se croisent.
  float ondeWeb(vec2 p, float t) {
    float w = 0.0;
    for (int k = 0; k < 2; k++) {
      vec2 q = p + vec2(ondeN(p * 0.9 + t * 0.35 + float(k) * 7.0), ondeN(p * 0.9 - t * 0.3 + 5.0 + float(k) * 3.0)) * 1.5;
      vec2 i = floor(q), f = fract(q);
      float a = 9.0, b = 9.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y)), c = i + g;
        float h = ondeH(c);
        vec2 d = g + 0.5 + 0.38 * vec2(sin(t * 1.1 + h * 6.3), cos(t * 0.9 + h * 17.0)) - f;
        float l = dot(d, d);
        if (l < a) { b = a; a = l; } else if (l < b) b = l;
      }
      w += 1.0 - smoothstep(0.0, 0.16, sqrt(b) - sqrt(a));
      p = p * 1.37 + 4.1;
    }
    return w * 0.5;
  }
  vec3 ondeHue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
  // Des étincelles : une case sur dix en porte une, qui s'allume et s'éteint.
  float ondeGlint(vec2 p, float t) {
    vec2 i = floor(p), f = fract(p) - 0.5;
    float h = ondeH(i), on = pow(max(0.0, sin(t * (1.2 + h * 2.0) + h * 50.0)), 18.0) * step(0.86, ondeH(i + 9.0));
    vec2 d = abs(f - (vec2(ondeH(i + 3.0), ondeH(i + 5.0)) - 0.5) * 0.6);
    return on * max(smoothstep(0.05, 0.0, d.x) * smoothstep(0.34, 0.0, d.y), smoothstep(0.05, 0.0, d.y) * smoothstep(0.34, 0.0, d.x));
  }`;

// « calm » : la force des rides. « lagoon » : les fontaines y laissent ronds et lumières.
export function dressWater(material, uniforms, { calm = 0.34, lagoon = false, deep = '#0b6c8c', clear = '#35c3c9' } = {}) {
  material.color.set('#ffffff');
  material.metalness = 0;
  material.roughness = 0.09;
  const own = { uDeep: { value: new THREE.Color(deep) }, uClear: { value: new THREE.Color(clear) } };
  material.userData.onde = own;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, { uOnde: uniforms.time, uSoir: uniforms.dusk });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOnde;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOnde = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${ONDE}\nuniform vec3 uDeep, uClear;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float far = distance(cameraPosition, vOnde), close = 1.0 - smoothstep(18.0, 75.0, far);
        float depth = ondeN(vOnde.xz * 0.045 + 3.0) * 0.65 + ondeN(vOnde.xz * 0.16) * 0.35;
        ${lagoon ? `float mid = length(vOnde.xz - vec2(${LAGOON.x.toFixed(1)}, ${LAGOON.z.toFixed(1)}));\n        depth = mix(depth * 0.55, 1.0, smoothstep(${(LAGOON.r - 12).toFixed(1)}, ${LAGOON.r.toFixed(1)}, mid));` : ''}
        vec3 eau = mix(uDeep, uClear, smoothstep(0.2, 0.95, depth));
        float web = close > 0.01 ? ondeWeb(vOnde.xz * 0.42, uOnde * 0.8) * close : 0.0;
        eau += uClear * web * 0.42;
        float froth = 0.0;
        ${lagoon ? `
        // Sous chaque couronne de jets : des ronds serrés et un peu d'écume.
        float falls = exp(-pow((mid - 4.0) / 1.6, 2.0)) + exp(-pow((mid - 9.0) / 2.0, 2.0)) + exp(-pow((mid - 20.6) / 1.8, 2.0)) + exp(-mid * 0.9);
        froth = falls * smoothstep(0.52, 0.78, ondeN(vOnde.xz * 2.6 + vec2(0.0, uOnde * 0.7)) * 0.6 + ondeN(vOnde.xz * 6.0 - uOnde) * 0.4);` : ''}
        diffuseColor.rgb *= mix(eau * (1.0 - uSoir * 0.72), vec3(0.96, 0.99, 1.0) * (1.0 - uSoir * 0.45), clamp(froth, 0.0, 0.9));`)
      .replace('#include <normal_fragment_maps>', `
        vec2 pente = (texture2D(normalMap, vOnde.xz * 0.043 + uOnde * vec2(0.011, 0.017)).xy * 2.0 - 1.0) * 0.8
          + (texture2D(normalMap, vOnde.xz * 0.117 - uOnde * vec2(0.027, 0.015)).xy * 2.0 - 1.0) * 0.7
          + (texture2D(normalMap, vOnde.xz * 0.37 + uOnde * vec2(-0.05, 0.06)).xy * 2.0 - 1.0) * 0.55 * close;
        pente *= ${calm.toFixed(3)} / (1.0 + far * 0.011);
        ${lagoon ? `pente += normalize(vOnde.xz - vec2(${LAGOON.x.toFixed(1)}, ${LAGOON.z.toFixed(1)}) + 0.001) * sin(mid * 3.4 - uOnde * 4.6) * 0.13 * exp(-max(0.0, mid - 19.0) * 0.16) * close;` : ''}
        vec3 droit = inverseTransformDirection(normal, viewMatrix);
        normal = normalize((viewMatrix * vec4(normalize(droit + vec3(pente.x, 0.0, pente.y)), 0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uDeep * 0.1 * (1.0 - uSoir);
        float eclat = ondeGlint(vOnde.xz * 1.5, uOnde) * (1.0 - smoothstep(30.0, 110.0, far)) + ondeGlint(vOnde.xz * 0.55 + 20.0, uOnde * 0.8) * smoothstep(25.0, 60.0, far) * (1.0 - smoothstep(150.0, 260.0, far));
        totalEmissiveRadiance += vec3(1.0, 0.98, 0.9) * eclat * (1.5 - uSoir * 0.9);
        ${lagoon ? `
        float nuit = smoothstep(0.25, 0.8, uSoir), tour = atan(vOnde.z - ${LAGOON.z.toFixed(1)}, vOnde.x - ${LAGOON.x.toFixed(1)});
        for (int k = 0; k < 3; k++) {
          float r = k == 0 ? 5.0 : k == 1 ? 11.0 : 18.0;
          float lueur = exp(-abs(mid - r) * 0.42) * (0.72 + 0.5 * web + 0.28 * sin(mid * 3.4 - uOnde * 4.6));
          totalEmissiveRadiance += ondeHue(fract(uOnde * 0.045 + float(k + 1) * 0.17 + tour * 0.08)) * lueur * nuit * 0.6;
        }` : ''}`);
  };
  material.customProgramCacheKey = () => `onde${lagoon ? 1 : 0}${calm}`;
  material.needsUpdate = true;
  return material;
}
