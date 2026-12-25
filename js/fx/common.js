// Briques partagées des effets visuels : réglages communs aux shaders, retouches de matériaux, textures douces.
import { THREE, rng } from '../core.js';

export { THREE, rng };

// Ce que tous les effets ont en commun, lu par les shaders retouchés.
export const U = {
  time: { value: 0 },
  wind: { value: 0.35 }, // force du vent, de 0 à 1
  beat: { value: 0 }, // battement de la musique : 0 au temps, 1 juste avant le suivant
  wet: { value: 0 },
  snow: { value: 0 },
  night: { value: 0 },
  dusk: { value: 0 },
  step: { value: 0 }, // nombre de demi-temps écoulés, pour les ampoules qui courent
};

const patched = new WeakMap();
// Ajoute une retouche à un matériau sans défaire les précédentes. « edit(shader) » modifie le code.
export function patch(material, key, edit) {
  let list = patched.get(material);
  if (!list) {
    patched.set(material, (list = []));
    const before = material.onBeforeCompile;
    const own = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey') ? material.customProgramCacheKey.bind(material) : () => '';
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      for (const p of list) p.edit(shader);
    };
    material.customProgramCacheKey = () => `${own()}|${list.map((p) => p.key).join('|')}`;
  }
  if (list.some((p) => p.key === key)) return material;
  list.push({ key, edit });
  material.needsUpdate = true;
  return material;
}
// La même retouche pour les deux styles d'une paire.
export const patchPair = (pair, key, edit) => {
  patch(pair.toon, key, edit);
  patch(pair.real, key, edit);
  return pair;
};

// Des ampoules qui courent les unes après les autres, au rythme de la musique (2).
export const chasing = (pair) => patchPair(pair, 'chenillard', (shader) => {
  shader.uniforms.uStep = U.step;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vChase;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvChase = float(gl_InstanceID);');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uStep;\nvarying float vChase;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        float chase = mod(vChase - floor(uStep), 4.0) < 1.5 ? 1.75 : 0.34;
        totalEmissiveRadiance *= chase;
        diffuseColor.rgb *= 0.55 + chase * 0.3;
      }`);
});

// Des toiles qui ondulent : une houle qui court le long du tissu.
export const rippling = (pair) => patchPair(pair, 'toile', vertexPatch('uniform float uTime, uWind;', `
  {
    float ph = transformed.x * 2.3 + transformed.z * 1.9 + transformed.y * 1.4;
    float wave = (sin(uTime * 3.4 - ph) + sin(uTime * 5.7 + ph * 1.8) * 0.4) * (0.02 + uWind * 0.075);
    transformed += normalize(normal) * wave * smoothstep(0.15, 1.2, position.y + 1.8);
  }`, { uTime: U.time, uWind: U.wind }));

// Déplace les sommets : « code » agit sur « transformed » ; « decl » déclare ce qu'il lui faut.
export const vertexPatch = (decl, code, uniforms = {}) => (shader) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${decl}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${code}`);
};

function canvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let dot = null, puff = null;
// Un point lumineux aux bords fondus.
export const glowTexture = () => (dot ??= canvas(64, (g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
}));
// Une bouffée de vapeur ou de nuage.
export const puffTexture = () => (puff ??= canvas(128, (g, s) => {
  const r = rng(61);
  for (let i = 0; i < 38; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * s * 0.26;
    const x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d * 0.7, k = s * (0.1 + r() * 0.14);
    const grad = g.createRadialGradient(x, y, 0, x, y, k);
    grad.addColorStop(0, 'rgba(255,255,255,0.34)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(x - k, y - k, k * 2, k * 2);
  }
}));
export const canvasMap = canvas;

const dummy = new THREE.Object3D();
export function place(mesh, i, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  dummy.position.set(x, y, z);
  dummy.scale.set(sx, sy, sz);
  dummy.rotation.set(rx, ry, rz);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}
export const smooth = (t) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
export const toward = (value, goal, step) => value + Math.sign(goal - value) * Math.min(Math.abs(goal - value), step);
