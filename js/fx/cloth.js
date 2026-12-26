// Matières du promeneur (10) : jean, laine, coton et cuir ; et ce qui flotte au vent (9).
import { THREE, U, patchPair } from './common.js';
import { mat } from '../core.js';

export const DENIM = 1, WOOL = 2, COTTON = 3, LEATHER = 4;

// Note sur chaque sommet la matière dont il est fait.
export function woven(geo, kind) {
  geo.setAttribute('fabric', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(kind), 1));
  return geo;
}

function fabric(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float fabric;\nvarying float vFabric;\nvarying vec3 vCloth;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFabric = fabric;\nvCloth = position;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vFabric;\nvarying vec3 vCloth;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      if (vFabric > 0.5) {
        vec2 q = vec2(vCloth.x + vCloth.z, vCloth.y);
        float fine = 1.0 - smoothstep(0.0025, 0.012, length(fwidth(vCloth)));
        float speck = fract(sin(dot(floor(vCloth * 300.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453) - 0.5;
        float k = 1.0;
        if (vFabric < 1.5) {
          // jean : sergé en diagonale, points clairs et zones délavées
          float twill = sin((q.x + q.y) * 620.0);
          k += (twill * 0.15 + speck * 0.42) * fine;
          k += 0.2 * smoothstep(0.35, 0.95, sin(vCloth.y * 19.0 + 1.0) * sin(vCloth.x * 33.0 + 0.6)) * step(0.0, vCloth.z);
        } else if (vFabric < 2.5) {
          // laine : mailles en chevrons
          float rib = abs(fract(q.x * 62.0) - 0.5);
          k += (sin(q.y * 430.0 + rib * 11.0) * 0.2 + (rib - 0.25) * 0.34) * fine + speck * 0.12 * fine;
        } else if (vFabric < 3.5) {
          // coton : fil à fil serré
          k += (sin(q.x * 900.0) * sin(q.y * 900.0) * 0.16 + speck * 0.13) * fine;
        } else {
          // cuir : grain et reflets irréguliers
          k += speck * 0.26 * fine + 0.1 * sin(vCloth.x * 140.0) * sin(vCloth.z * 120.0 + vCloth.y * 90.0);
        }
        diffuseColor.rgb *= k;
      }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if (vFabric > 3.5) roughnessFactor = 0.34;
      else if (vFabric > 1.5 && vFabric < 2.5) roughnessFactor = 0.95;`);
}

const plain = () => mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.72 });
let common = null;
// Pour les bras, les jambes et le bassin : une seule matière pour tout le monde.
export const softPair = () => (common ??= patchPair(plain(), 'matieres', fabric));
// La même trame pour la foule : chaque sommet sans matière reste uni.
export const clothe = (pair) => patchPair(pair, 'matieres', fabric);

// Le bas de la chemise bat au vent. « flow » : force du courant d'air sur ce personnage.
export const shirtPair = (flow) => patchPair(patchPair(plain(), 'matieres', fabric), 'chemise', (shader) => {
  shader.uniforms.uFlow = flow;
  shader.uniforms.uTime = U.time;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uFlow, uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        float hem = smoothstep(0.24, 0.02, transformed.y);
        float ripple = sin(uTime * 17.0 + transformed.x * 26.0) * sin(uTime * 11.0 + transformed.y * 31.0);
        transformed.z += (ripple * 0.022 - 0.022) * hem * uFlow;
        transformed.x *= 1.0 + hem * uFlow * 0.08 * (1.0 + ripple);
      }`);
});

// Les cheveux : les pointes filent vers l'arrière et ondulent.
export const manePair = (flow) => patchPair(mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.55 }), 'chevelure', (shader) => {
  shader.uniforms.uFlow = flow;
  shader.uniforms.uTime = U.time;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uFlow, uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        // Plus une mèche est basse et en arrière, plus elle est libre.
        float loose = smoothstep(0.27, 0.0, transformed.y) * smoothstep(0.06, -0.08, transformed.z);
        float wave = sin(uTime * 13.0 + transformed.y * 34.0 + transformed.x * 21.0);
        transformed.z -= loose * uFlow * (0.13 + wave * 0.035);
        transformed.y += loose * uFlow * (0.07 + wave * 0.02);
        transformed.x += loose * sin(uTime * 2.1 + transformed.y * 12.0) * 0.02 * (0.3 + uFlow);
      }`);
});
