// Créatures et personnage modelés avec Blender : décodage, couleurs et mouvements.
import { THREE, mergeGeometries, noise3 } from './core.js';
import { MODELS, SCALE } from './creatures-data.js';

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const cache = new Map();

export function geometry(model, part) {
  const key = `${model}.${part}`;
  if (!cache.has(key)) {
    const d = MODELS[model][part];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(d.p)), (v) => v / SCALE), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(bytes(d.n)), (v) => v / 127), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i)), 1));
    cache.set(key, g);
  }
  return cache.get(key);
}

// Peau peinte point par point : dos, ventre et taches, pour éviter l'aspect plastique.
export function painted(geo, { back, belly = back, spots = null, level = 0, soft = 0.35, grain = 0.22, freq = 3 }) {
  const g = geo.clone();
  const p = g.attributes.position, n = g.attributes.normal;
  const colors = new Float32Array(p.count * 3);
  const top = new THREE.Color(back), under = new THREE.Color(belly), mark = spots ? new THREE.Color(spots) : null, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = THREE.MathUtils.smoothstep((y - level) / soft + n.getY(i) * 0.6, -0.7, 0.7);
    c.copy(under).lerp(top, k);
    if (mark) c.lerp(mark, THREE.MathUtils.smoothstep(noise3(x * freq, y * freq, z * freq), 0.56, 0.68) * k);
    c.multiplyScalar(1 - grain / 2 + noise3(x * 11, y * 11, z * 11) * grain);
    c.toArray(colors, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export function tinted(geo, hex) {
  const g = geo.clone();
  const c = new THREE.Color(hex);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

export const merged = mergeGeometries;

// Mouvement calculé par la carte graphique : une ondulation qui grandit le long du corps.
//   tail : la queue bat de gauche à droite (ou de haut en bas pour la baleine)
//   neck : le cou et la tête montent et descendent
//   flap : les ailes battent
//   sway : balancement depuis la base (algues, herbes)
const MOTIONS = {
  dangle: 'float m = max(0.0, -transformed.y); transformed.x += sin(uTime * uSpeed + phase - m * 1.7) * m * uAmp; transformed.z += cos(uTime * uSpeed * 0.9 + phase - m * 1.4) * m * uAmp;',
  sway: 'float m = max(0.0, transformed.y - uFrom); transformed.x += sin(uTime * uSpeed + phase + m * 0.55) * m * uAmp; transformed.z += cos(uTime * uSpeed * 0.8 + phase + m * 0.4) * m * uAmp * 0.6;',
  tail: 'float m = max(0.0, -transformed.z - uFrom); transformed.x += sin(uTime * uSpeed + phase - m * 1.4) * m * m * uAmp;',
  fluke: 'float m = max(0.0, -transformed.z - uFrom); transformed.y += sin(uTime * uSpeed + phase - m * 0.9) * m * uAmp;',
  neck: 'float m = max(0.0, transformed.z - uFrom); transformed.y += sin(uTime * uSpeed + phase) * m * uAmp; transformed.x += sin(uTime * uSpeed * 0.63 + phase * 2.0) * m * uAmp * 0.8; float t = max(0.0, -transformed.z - 1.0); transformed.x += sin(uTime * uSpeed * 1.3 + phase - t) * t * uAmp * 0.6;',
  flap: 'float m = max(0.0, abs(transformed.x) - uFrom); transformed.y += sin(uTime * uSpeed + phase - m * 0.7) * m * uAmp;',
};

export const motionTime = { value: 0 };

export function moving(material, kind, { amp = 0.1, speed = 2, from = 0 } = {}) {
  const m = material.clone();
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: motionTime, uAmp: { value: amp }, uSpeed: { value: speed }, uFrom: { value: from } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime, uAmp, uSpeed, uFrom;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float phase = instanceMatrix[3][0] * 0.71 + instanceMatrix[3][2] * 0.37;
        #else
          float phase = modelMatrix[3][0] * 0.13;
        #endif
        { ${MOTIONS[kind]} }`);
  };
  m.customProgramCacheKey = () => `motion-${kind}-${amp}-${speed}-${from}`;
  return m;
}
