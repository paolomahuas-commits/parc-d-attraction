// Pièces du promeneur et du cheval, modelées avec Blender : décodage et peinture point par point.
import { THREE, noise3 } from './core.js';
import { MODELS, SCALE } from './character-data.js';

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const cache = new Map();

export function part(model, name) {
  const key = `${model}.${name}`;
  if (!cache.has(key)) {
    const d = MODELS[model]?.[name];
    if (!d) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(d.p)), (v) => v / SCALE), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(bytes(d.n)), (v) => v / 127), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i)), 1));
    cache.set(key, g);
  }
  return cache.get(key);
}

const color = new THREE.Color();
const point = new THREE.Vector3(), normal = new THREE.Vector3();

// Copie colorée d'une pièce. « shade » ajuste chaque point : (couleur, position, normale).
export function paint(geo, hex, shade = null) {
  const g = geo.index ? geo.clone() : geo.toNonIndexed();
  g.deleteAttribute('uv');
  const p = g.attributes.position, n = g.attributes.normal;
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    color.set(hex);
    if (shade) shade(color, point.fromBufferAttribute(p, i), normal.fromBufferAttribute(n, i));
    color.toArray(out, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

// Reflets en mèches, pour les cheveux, la crinière et la queue.
export const strands = (amount = 0.35, freq = 70) => (c, p) => c.multiplyScalar(1 - amount / 2 + amount * noise3(p.x * freq, p.y * freq * 0.22, p.z * freq));

// Grain léger : évite l'aspect d'un plastique uni.
export const grain = (amount = 0.1, freq = 26) => (c, p) => c.multiplyScalar(1 - amount / 2 + amount * noise3(p.x * freq, p.y * freq, p.z * freq));

// Profondeur de la surface vue depuis une direction : sert à poser yeux, bouche et naseaux.
export function probe(geo) {
  const target = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
  const ray = new THREE.Raycaster();
  return (origin, direction) => {
    ray.set(origin, direction);
    return ray.intersectObject(target)[0]?.point ?? null;
  };
}
