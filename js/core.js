// Outils communs : matériaux à double style (dessin animé / réaliste), maillages, aléatoire.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE, RoundedBoxGeometry, mergeGeometries, mergeVertices };

export const isTouch = matchMedia('(pointer: coarse)').matches;
const systemCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export let reducedMotion = systemCalm;
export const setCalm = (on) => (reducedMotion = on || systemCalm);
export const settings = { style: 'real' };

// 235. Image calme : le roulis des virages penchés est gommé. La tête ne se retourne qu'avec les vraies
// inversions, qu'on ne peut pas redresser sans un à-coup plus désagréable encore.
const zenith = new THREE.Vector3(0, 1, 0), level = new THREE.Vector3();
export function steady(up, forward) {
  const t = Math.max(0, Math.min(1, up.y / 0.5)), weight = t * t * (3 - 2 * t) * 0.92;
  if (weight <= 0) return up;
  level.copy(zenith).addScaledVector(forward, -forward.y).normalize();
  return up.lerp(level, weight).normalize();
}

const gradData = new Uint8Array([120, 185, 240, 255]);
export const gradientMap = new THREE.DataTexture(gradData, 4, 1, THREE.RedFormat);
gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
gradientMap.needsUpdate = true;

// Matériaux qui s'illuminent davantage le soir : [intensité de jour, intensité du soir].
export const glowMaterials = [];

function muted(hex) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl, THREE.SRGBColorSpace);
  return c.setHSL(hsl.h, hsl.s * 0.66, hsl.l * 0.86, THREE.SRGBColorSpace);
}

export function mat(color, o = {}) {
  const common = {};
  if (o.side !== undefined) common.side = o.side;
  if (o.vertexColors) common.vertexColors = true;
  const toon = new THREE.MeshToonMaterial({ color, gradientMap, ...common });
  const real = new THREE.MeshStandardMaterial({
    color: o.realColor ?? muted(color),
    roughness: o.rough ?? 0.72,
    metalness: o.metal ?? 0,
    ...common,
  });
  if (o.map) toon.map = o.map;
  if (o.realMap ?? o.map) real.map = o.realMap ?? o.map;
  if (o.glow) {
    for (const m of [toon, real]) {
      m.emissive = new THREE.Color(o.emissive ?? color);
      m.emissiveIntensity = o.glow[0];
      m.userData.glow = o.glow;
      glowMaterials.push(m);
    }
  }
  return { toon, real };
}

const outlines = new Map();
export function outlineMat(t) {
  if (!outlines.has(t)) {
    const m = new THREE.MeshBasicMaterial({ color: 0x2a2148, side: THREE.BackSide });
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n transformed += normalize(normal) * ${t.toFixed(4)};`,
      );
    };
    m.customProgramCacheKey = () => `outline${t}`;
    outlines.set(t, m);
  }
  return outlines.get(t);
}

function place(obj, o) {
  if (o.pos) obj.position.set(...o.pos);
  if (o.rot) obj.rotation.set(...o.rot);
  if (o.scale) obj.scale.set(...o.scale);
  obj.castShadow = o.cast ?? true;
  obj.receiveShadow = o.receive ?? true;
  if (o.parent) o.parent.add(obj);
  return obj;
}

export function mesh(geo, pair, o = {}) {
  const m = new THREE.Mesh(geo, pair[settings.style]);
  m.userData.pair = pair;
  if (o.outline) {
    const line = new THREE.Mesh(geo, outlineMat(o.outline));
    line.userData.toonOnly = true;
    line.visible = settings.style === 'toon';
    m.add(line);
  }
  return place(m, o);
}

export function instanced(geo, pair, count, o = {}) {
  const m = new THREE.InstancedMesh(geo, pair[settings.style], count);
  m.userData.pair = pair;
  return place(m, o);
}

export function applyStyle(scene) {
  scene.traverse((obj) => {
    const u = obj.userData;
    if (u.pair) obj.material = u.pair[settings.style];
    if (u.toonOnly) obj.visible = settings.style === 'toon';
    if (u.realOnly) obj.visible = settings.style === 'real';
  });
}

const dummy = new THREE.Object3D();
export function setInstance(im, i, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  dummy.position.set(x, y, z);
  dummy.scale.set(sx, sy, sz);
  dummy.rotation.set(rx, ry, rz);
  dummy.updateMatrix();
  im.setMatrixAt(i, dummy.matrix);
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const lerp = THREE.MathUtils.lerp;
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const xf = s(x - xi), yf = s(y - yi), zf = s(z - zi);
  const n = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(n(0, 0, 0), n(1, 0, 0), xf), lerp(n(0, 1, 0), n(1, 1, 0), xf), yf),
    lerp(lerp(n(0, 0, 1), n(1, 0, 1), xf), lerp(n(0, 1, 1), n(1, 1, 1), xf), yf),
    zf,
  );
}

// Forme bosselée (rochers, feuillages) à partir d'une géométrie lisse.
export function rocky(geo, amp, freq, seed = 0) {
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  const g = mergeVertices(geo);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise3(v.x * freq + seed, v.y * freq, v.z * freq);
    v.multiplyScalar(1 + (n - 0.5) * amp);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// Panneau peint : texte sur fond clair, liseré de couleur.
export function signTexture(text, bg = '#fff7ef', ink = '#1d2150', edge = '#ff4f8b') {
  return canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = edge;
    g.beginPath();
    g.roundRect(0, 0, w, h, 40);
    g.fill();
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(10, 10, w - 20, h - 20, 32);
    g.fill();
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 62;
    do {
      g.font = `700 ${size}px "Figtree", system-ui, sans-serif`;
      size -= 2;
    } while (g.measureText(text).width > w - 56);
    g.fillText(text, w / 2, h / 2 + 3);
  });
}
