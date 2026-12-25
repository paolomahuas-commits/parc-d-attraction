// Wagons et passagers réalistes : géométries fabriquées avec Blender, assemblées et colorées ici.
import { THREE, mergeGeometries, glowMaterials } from './core.js';
import { MODELS, SCALE } from './models-data.js';

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

function decode(part) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(part.p)), (v) => v / SCALE), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(bytes(part.n)), (v) => v / 127), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(part.i)), 1));
  return g;
}

const cache = new Map();
function geometry(model, part) {
  const key = `${model}.${part}`;
  if (!cache.has(key)) cache.set(key, decode(MODELS[model][part]));
  return cache.get(key);
}

const color = new THREE.Color();
function tinted(geo, hex) {
  const g = geo.clone();
  color.set(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) color.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

const paintMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.07 });
const matteMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12 });
const chromeMat = new THREE.MeshStandardMaterial({ color: '#d5d8de', metalness: 1, roughness: 0.2 });
const clothMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 });
const mouthMat = new THREE.MeshStandardMaterial({ color: '#4a1318', roughness: 0.45 });
const lampMat = new THREE.MeshStandardMaterial({ color: '#fff6da', emissive: '#ffe6a8', emissiveIntensity: 0.15, roughness: 0.08 });
lampMat.userData.glow = [0.15, 2.4];
glowMaterials.push(lampMat);

function add(parent, geo, material) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function realCar(lead, paint, accent) {
  const name = lead ? 'lead' : 'car';
  const g = new THREE.Group();
  const geo = (part) => geometry(name, part);
  add(g, mergeGeometries([tinted(geo('paint'), paint), tinted(geo('accent'), accent)]), paintMat);
  add(g, mergeGeometries([tinted(geo('black'), '#16161a'), tinted(geo('dark'), '#34363d'), tinted(geo('seat'), '#1e2026')]), matteMat);
  add(g, geo('chrome'), chromeMat);
  if (lead) add(g, geo('lamp'), lampMat);
  return g;
}

const SKINS = ['#e3b08c', '#c28560', '#8c5a3b', '#f0c3a0', '#70472f', '#d9a074'];
const SHIRTS = ['#2f6fb0', '#6a4fa8', '#c85a28', '#157d73', '#b8325e', '#5c8f2c', '#e6e1d6', '#262b39', '#d9a321'];
const PANTS = ['#2b3d5e', '#1f2126', '#6b5a43', '#47566f'];
const HAIRS = ['#2e1c10', '#12100e', '#a9771f', '#722f14', '#4f321c', '#c29a5e'];
const SHOES = ['#1d1d20', '#d9d6ce', '#7a2e28'];

export function realRider(r) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const skin = pick(SKINS), shirt = pick(SHIRTS), hair = pick(HAIRS);
  const geo = (part) => geometry('rider', part);
  const group = new THREE.Group();
  const body = add(group, mergeGeometries([
    tinted(geo('shirt'), shirt), tinted(geo('skin'), skin), tinted(geo('white'), '#e9e6e0'), tinted(geo('dark'), '#241812'),
    tinted(geo('brow'), hair), tinted(geo('pants'), pick(PANTS)), tinted(geo('shoes'), pick(SHOES)),
    tinted(geo(pick(['hairA', 'hairB', 'hairC'])), hair),
  ]), clothMat);
  const mouth = add(group, new THREE.SphereGeometry(1, 12, 8).scale(0.028, 0.008, 0.008), mouthMat);
  mouth.position.set(0, 1.281, -0.041);
  const armGeo = mergeGeometries([tinted(geo('sleeve'), shirt), tinted(geo('arm'), skin)]);
  const arms = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.215, 1.065, -0.17);
    pivot.rotation.set(-1.1, 0, side * 0.1);
    group.add(pivot);
    add(pivot, armGeo, clothMat);
    return pivot;
  });
  return { group, body, mouth, arms };
}
