// Le vrai sable : des grains, un pied mouillé plus sombre, et un ouvrage qui s'affaisse pour de bon
// quand l'eau le ronge (d'abord du côté de la mer), jusqu'à ne laisser qu'un tas.
import { THREE, mat, applyStyle } from '../core.js';
import { bake, paint } from '../park/kit.js';

// La matière commune à tout ce qui est en sable : la couleur vient des sommets, le grain du calcul.
let grainy = null;
const sandPair = () => {
  if (grainy) return grainy;
  grainy = mat('#ffffff', { vertexColors: true, realColor: '#dcdcdc', rough: 0.96 });
  for (const m of [grainy.toon, grainy.real]) {
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float grain;\nvarying vec4 vSable;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSable = vec4(position, grain);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec4 vSable;
float gr(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float gros(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gr(i), gr(i + vec3(1,0,0)), f.x), mix(gr(i + vec3(0,1,0)), gr(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(gr(i + vec3(0,0,1)), gr(i + vec3(1,0,1)), f.x), mix(gr(i + vec3(0,1,1)), gr(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{
  float loin = clamp(1.4 - length(vViewPosition) / 16.0, 0.0, 1.0);
  float taches = gros(vSable.xyz * 5.0), fin = gr(floor(vSable.xyz * 62.0));
  float pied = 1.0 - smoothstep(0.05, 0.42, vSable.y + (taches - 0.5) * 0.22);
  float teinte = (0.9 + 0.2 * taches) * (1.0 + (fin - 0.5) * 0.34 * loin) * mix(1.0, 0.7, pied);
  diffuseColor.rgb *= mix(1.0, teinte, vSable.w);
}`);
    };
    m.customProgramCacheKey = () => 'sable-vrai';
  }
  return grainy;
};

// Soude un ouvrage en retenant, pour chaque pièce, si c'est du sable et où elle repose.
export function bakeSand(g) {
  const box3 = new THREE.Box3(), at = new THREE.Vector3(), back = new THREE.Matrix4();
  g.updateMatrixWorld(true);
  back.copy(g.matrixWorld).invert();
  g.traverse((m) => {
    if (!m.isMesh || !m.userData.pair) return;
    const geo = m.geometry, n = geo.attributes.position.count, sandy = (m.userData.pair.plain?.rough ?? 0) >= 0.99;
    box3.setFromObject(m).applyMatrix4(back).getCenter(at);
    const foot = new Float32Array(n * 3), grain = new Float32Array(n).fill(sandy ? 1 : 0);
    for (let i = 0; i < n; i++) foot.set([at.x, box3.min.y, at.z], i * 3);
    geo.setAttribute('foot', new THREE.BufferAttribute(foot, 3));
    geo.setAttribute('grain', new THREE.BufferAttribute(grain, 1));
  });
  bake(g);
  for (const m of g.children) {
    const pair = m.userData.pair;
    if (m.geometry?.attributes.grain && pair?.real.vertexColors && pair.real.roughness > 0.5 && !pair.real.metalness) m.userData.pair = sandPair();
  }
  applyStyle(g);
  return g;
}

const noise = (x, z) => 0.5 + 0.5 * Math.sin(x * 7.3 + Math.sin(z * 5.1) * 2) * Math.cos(z * 6.1 + x * 2.7);
// Le tas qui s'étale au pied à mesure que l'ouvrage fond.
function heap(half, thick, color) {
  const geo = new THREE.SphereGeometry(1, 44, 18, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (noise(x * 1.3, z * 1.3) - 0.5) * 0.34;
    p.setXYZ(i, x * k, y * (0.5 + 0.55 * noise(x * 0.9 + 4, z * 0.9) + 0.35 * noise(x * 2.3, z * 2.1 + 3)), z * k);
  }
  geo.computeVertexNormals();
  const { r, g, b } = paint(color, { rough: 1 }).toon.color, tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) tint.set([r, g, b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  geo.setAttribute('grain', new THREE.BufferAttribute(new Float32Array(p.count).fill(1), 1));
  const m = new THREE.Mesh(geo);
  m.userData.pair = sandPair();
  m.scale.set(half, 0.001, thick);
  m.receiveShadow = m.castShadow = true;
  m.visible = false;
  return m;
}

// Un ouvrage que l'eau peut ronger. « half » et « thick » : son étendue au sol ; « color » : son sable.
// Il faut l'avoir tourné (rotation.y) avant : la mer est vers les x croissants.
export function erodible(g, { half, thick, color, melts = true }) {
  const parts = g.children.filter((m) => m.isMesh && m.geometry.attributes.foot).map((m) => ({ m, p: m.geometry.attributes.position, base: m.geometry.attributes.position.array.slice(), foot: m.geometry.attributes.foot.array, grain: m.geometry.attributes.grain.array }));
  const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y), R = Math.max(half, thick, 0.3);
  const mound = melts ? heap(half * 1.12 + 0.08, thick * 1.15 + 0.16, color) : null;
  let high = 0;
  for (const { base } of parts) for (let i = 1; i < base.length; i += 3) high = Math.max(high, base[i]);
  if (mound) {
    g.add(mound);
    applyStyle(mound);
  }
  let now = 0;
  const shape = (e) => {
    now = e;
    for (const { p, base, foot, grain } of parts) {
      const a = p.array;
      for (let i = 0; i < a.length; i += 3) {
        const x = base[i], y = base[i + 1], z = base[i + 2], sandy = grain[i / 3] > 0.5;
        const fx = sandy ? x : foot[i], fy = sandy ? y : foot[i + 1], fz = sandy ? z : foot[i + 2];
        // Le côté de la mer part le premier, et le sable fond par plaques.
        const sea = (fx * cos + fz * sin) / R, left = 1 - e;
        const k = THREE.MathUtils.clamp(e * 1.55 - 0.3 * (1 - sea) * left - 0.35 * noise(fx, fz) * left, 0, 1);
        const over = y - fy, slide = k * (sandy ? y * 0.3 : fy * 0.3 + over * 0.7);
        a[i] = x + cos * slide;
        a[i + 2] = z + sin * slide;
        a[i + 1] = fy * (1 - 0.9 * k) + over * (1 - 0.35 * k);
      }
      p.needsUpdate = true;
    }
    if (mound) {
      mound.visible = e > 0.04;
      mound.scale.y = Math.max(0.001, Math.min(0.46, high * 0.24) * Math.min(1, e * 1.25));
    }
  };
  return {
    g, high, want: 0, get now() { return now; },
    // Suit en douceur l'usure demandée ; rend « true » s'il a fallu redessiner.
    follow(dt, speed = 0.7) {
      if (Math.abs(this.want - now) < 0.004) return false;
      const d = this.want - now, next = Math.abs(d) < 0.02 ? this.want : now + Math.sign(d) * Math.min(Math.abs(d), speed * dt);
      shape(next);
      return true;
    },
  };
}
