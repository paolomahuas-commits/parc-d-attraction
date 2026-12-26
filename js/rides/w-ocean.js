// Vingt Mille Lieues : jetée, plongeon, récif, forêt d'algues, tunnel de verre, baleines, abysses et épave.
import { THREE, mat, mesh, mergeGeometries, rocky, noise3, canvasTexture } from '../core.js';
import { geometry, painted, moving, motionTime } from '../creatures.js';
import { Particles } from '../effects.js';
import { boulder, palm, plantPalms, paint, strata } from './props.js';
import { ocean } from './tracks.js';

const UP = new THREE.Vector3(0, 1, 0);

// ---------- Formes marines ----------
function branchCoral(r) {
  const parts = [];
  const grow = (from, dir, len, radius, depth) => {
    const to = from.clone().addScaledVector(dir, len);
    const g = new THREE.CylinderGeometry(radius * 0.72, radius, len, 5, 1, true).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir)).translate(from.x, from.y, from.z);
    parts.push(g);
    if (depth <= 0) {
      parts.push(new THREE.SphereGeometry(radius * 0.85, 5, 4).translate(to.x, to.y, to.z));
      return;
    }
    for (let i = 0; i < 2; i++) {
      const d = dir.clone().add(new THREE.Vector3(r(-0.8, 0.8), r(0.1, 0.7), r(-0.8, 0.8))).normalize();
      grow(to, d, len * r(0.65, 0.9), radius * 0.72, depth - 1);
    }
  };
  for (let i = 0; i < 3; i++) grow(new THREE.Vector3(), new THREE.Vector3(r(-0.6, 0.6), 1, r(-0.6, 0.6)).normalize(), r(0.45, 0.7), 0.13, 2);
  return mergeGeometries(parts);
}

function fanTexture(r) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.strokeStyle = '#ffffff';
    g.lineCap = 'round';
    const grow = (x, y, a, len, width, depth) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      if (depth <= 0) return;
      grow(x2, y2, a - r(0.2, 0.6), len * r(0.7, 0.88), width * 0.75, depth - 1);
      grow(x2, y2, a + r(0.2, 0.6), len * r(0.7, 0.88), width * 0.75, depth - 1);
    };
    for (const a of [-2.1, -1.57, -1.0]) grow(w / 2, h - 4, a, 52, 10, 4);
  });
}

function anemone(r) {
  const parts = [new THREE.CylinderGeometry(0.34, 0.42, 0.34, 10).translate(0, 0.17, 0)];
  for (let i = 0; i < 46; i++) {
    const a = r(0, 6.3), d = Math.sqrt(r(0, 1)) * 0.32, len = r(0.35, 0.75);
    const g = new THREE.CylinderGeometry(0.018, 0.04, len, 4, 3, true).translate(0, len / 2, 0);
    g.rotateZ(-Math.cos(a) * d * 2.2).rotateX(Math.sin(a) * d * 2.2).translate(Math.cos(a) * d, 0.3, Math.sin(a) * d);
    parts.push(g);
  }
  return mergeGeometries(parts);
}

function sponge(r) {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const h = r(0.5, 1.7), x = r(-0.45, 0.45), z = r(-0.45, 0.45);
    parts.push(new THREE.CylinderGeometry(0.2, 0.13, h, 9, 1, true).translate(0, h / 2, 0).rotateZ(-x * 0.5).rotateX(z * 0.5).translate(x, 0, z));
  }
  return mergeGeometries(parts);
}

// Algue géante : un long ruban à feuilles.
function kelp() {
  const parts = [];
  const stem = new THREE.CylinderGeometry(0.06, 0.1, 14, 5, 14, true).translate(0, 7, 0);
  parts.push(paint(stem, '#6f7d26'));
  for (let i = 0; i < 26; i++) {
    const y = 0.8 + i * 0.5, side = i % 2 ? 1 : -1;
    const leaf = new THREE.PlaneGeometry(1.7, 0.42, 6, 1);
    const p = leaf.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = p.getX(k) / 1.7 + 0.5;
      p.setXYZ(k, t * 1.7, p.getY(k) * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)) + t * t * 0.8, Math.sin(t * 7) * 0.08);
    }
    leaf.rotateY(i * 2.4).scale(side, 1, side).translate(0, y, 0);
    leaf.computeVertexNormals();
    parts.push(paint(leaf, i % 3 ? '#8a9a2e' : '#a8a838'));
  }
  return mergeGeometries(parts);
}

function fishGeometry() {
  const body = new THREE.SphereGeometry(0.5, 12, 8).scale(0.34, 0.62, 1.1);
  const tail = new THREE.BufferGeometry();
  tail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.46, 0, 0.36, -0.86, 0, 0, -0.72, 0, 0, -0.46, 0, 0, -0.72, 0, -0.36, -0.86], 3));
  tail.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
  tail.computeVertexNormals();
  const fin = new THREE.BufferGeometry();
  fin.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.28, 0.14, 0, 0.55, -0.22, 0, 0.26, -0.26], 3));
  fin.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(6).fill(0), 2));
  fin.computeVertexNormals();
  const parts = [body.toNonIndexed(), tail, fin].map((g) => {
    const c = new Float32Array(g.attributes.position.count * 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), y = p.getY(i);
      const stripe = Math.abs(((z * 3.4 + 10) % 1) - 0.5) < 0.17 && z > -0.4 ? 0.45 : 1;
      const eye = Math.hypot(y - 0.06, z - 0.36) < 0.1 ? 0.05 : 1;
      c.fill((y < -0.1 ? 1.25 : 1) * stripe * eye, i * 3, i * 3 + 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  });
  return mergeGeometries(parts);
}

// Coque d'épave : couples demi-elliptiques alignés.
function hull(length = 30, beam = 4.2, depth = 4.5) {
  const N = 26, M = 16, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, z = (t - 0.5) * length;
    const w = beam * Math.pow(Math.max(0, Math.sin(Math.PI * (t * 0.86 + 0.1))), 0.7);
    const top = depth * (1 + Math.pow(Math.abs(t - 0.45), 2) * 1.3);
    for (let j = 0; j <= M; j++) {
      const a = Math.PI + (j / M) * Math.PI;
      pos.push(Math.cos(a) * w, top + Math.sin(a) * top, z);
      uv.push((i / N) * 6, (j / M) * 2);
      if (i < N && j < M) {
        const p = i * (M + 1) + j, q = p + M + 1;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function plankTexture(r) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#5a4632';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = `rgb(${70 + r(0, 40)},${52 + r(0, 30)},${36 + r(0, 20)})`;
      g.fillRect(0, y, w, 30);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(${r(0, 1) < 0.5 ? '40,110,90' : '20,12,8'},${r(0.1, 0.45)})`;
        g.fillRect(r(0, w), y + r(0, 28), r(2, 22), r(1, 4));
      }
    }
  }, [1, 1]);
}

export default {
  id: 'ocean',
  name: 'Vingt Mille Lieues',
  about: 'Récif de corail, forêt d’algues, baleines, abysses lumineux et épave.',
  track: ocean,
  theme: {
    seed: 23, rail: '#ffd23f', spine: '#12b5a5', realRail: '#d9a62a', realSpine: '#155e63', accent: '#0f7f7a',
    arch: 'bulles', train: 'sousmarin', trail: 'bulles', beads: ['#3ee8ff', '#ffd84d', '#5dffc8'],
    cars: ['#ffc531', '#12b5a5', '#ff7a45', '#ffc531', '#12b5a5'], real: { paint: '#d8a21c', accent: '#0f5f66' },
  },
  look: {
    top: '#2a72c0', hor: '#bfe2f4', bot: '#1a6f8c', sun: '#fff0cc', dir: [0.35, 0.62, 0.55], sunI: 2.9,
    hs: '#cfeaff', hg: '#8a8a70', hi: 1.0, fog: '#bfe2f4', near: 180, far: 900, env: 0.7, exposure: 0.95, bloom: 0.45, clouds: 0.6,
  },
  zones: [
    { mark: 'pier', name: 'La jetée' }, { mark: 'splash', name: 'Le grand plouf' }, { mark: 'reef', name: 'Le récif de corail' },
    { mark: 'kelp', name: 'La forêt d’algues' }, { mark: 'tunnel', name: 'Le tunnel de verre' }, { mark: 'whales', name: 'Le chant des baleines' },
    { mark: 'abyss', name: 'Les abysses lumineux' }, { mark: 'wreck', name: 'L’épave du galion' }, { mark: 'surface', name: 'Retour à la surface' },
  ],
  ambience: { water: 0.12, birds: false },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const end = w.track.length;

    // ---------- Fond marin ----------
    const ground = w.terrain({
      cell: 6, margin: 120, clearance: 3.6, flat: 5.5, slope: 0.75,
      height: (x, z) => w.contour(x, z, 11, -58, 34) + (noise3(x * 0.028, 0, z * 0.028) - 0.5) * 11 + (noise3(x * 0.1, 3, z * 0.1) - 0.5) * 2.6,
      color: (c, x, y, z, ny) => {
        const n = noise3(x * 0.09, 5, z * 0.09), m = noise3(x * 0.02, 9, z * 0.02);
        c.set('#d9c79a').lerp(new THREE.Color('#8c8a66'), THREE.MathUtils.smoothstep(n, 0.45, 0.7));
        c.lerp(new THREE.Color('#4f6b52'), THREE.MathUtils.smoothstep(m, 0.55, 0.75));
        if (ny < 0.8) c.lerp(new THREE.Color('#57584f'), (0.8 - ny) * 3);
        c.lerp(new THREE.Color('#243447'), THREE.MathUtils.smoothstep(-y, 30, 58));
      },
    });
    // Les reflets ondulants de la surface, projetés sur le fond.
    for (const m of [w.terrainPair.toon, w.terrainPair.real]) {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = motionTime;
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSea;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = position;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
            uniform float uTime;
            varying vec3 vSea;
            float caustic(vec2 p) {
              float a = sin(p.x * 0.9 + sin(p.y * 0.7 + uTime * 0.9) * 1.8 + uTime * 0.6);
              float b = sin(p.y * 1.1 + sin(p.x * 0.6 - uTime * 0.7) * 1.8 - uTime * 0.5);
              return pow(max(0.0, 1.0 - abs(a + b)), 5.0);
            }`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            float depthFade = smoothstep(-48.0, -6.0, vSea.y) * step(vSea.y, -0.5);
            totalEmissiveRadiance += vec3(0.35, 0.75, 0.7) * caustic(vSea.xz * 0.55) * depthFade * 0.55;`);
      };
    }

    // ---------- Surface de la mer ----------
    const seaUniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, dusk: { value: 0 } }]);
    const seaMat = new THREE.ShaderMaterial({
      uniforms: seaUniforms, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: true,
      vertexShader: `
        varying vec3 vWorld;
        #include <fog_pars_vertex>
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          vec4 mvPosition = viewMatrix * world;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform float time, dusk;
        varying vec3 vWorld;
        #include <fog_pars_fragment>
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float wave(vec2 p) {
          mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
          return 1.9 * noise(p * 0.12 + time * vec2(0.14, 0.09)) + 1.1 * noise(turn * p * 0.29 - time * vec2(0.19, 0.11))
            + 0.55 * noise(turn * turn * p * 0.71 + time * vec2(0.33, -0.24)) + 0.25 * noise(p * 1.7 - time * 0.5);
        }
        void main() {
          vec2 p = vWorld.xz;
          float h = wave(p);
          vec3 n = normalize(vec3(h - wave(p + vec2(0.6, 0.0)), 2.6, h - wave(p + vec2(0.0, 0.6))));
          vec3 view = normalize(cameraPosition - vWorld);
          vec3 col;
          float alpha;
          if (cameraPosition.y > 0.0) {
            float fresnel = pow(1.0 - max(dot(view, n), 0.0), 3.0);
            col = mix(vec3(0.015, 0.2, 0.32), vec3(0.34, 0.62, 0.84), fresnel * 0.85);
            col += vec3(1.0, 0.92, 0.7) * pow(max(dot(reflect(-view, n), normalize(vec3(0.35, 0.62, 0.55))), 0.0), 80.0) * 2.0;
            alpha = 0.72 + fresnel * 0.28;
          } else {
            float window = pow(max(dot(-view, n), 0.0), 2.0);
            col = mix(vec3(0.015, 0.2, 0.3), vec3(0.45, 0.88, 0.92), window);
            col += vec3(0.6, 0.95, 1.0) * pow(max(0.0, h - 1.7), 3.0) * window * 0.5;
            alpha = 0.6;
          }
          col *= mix(vec3(1.0), vec3(0.25, 0.3, 0.55), dusk);
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200).rotateX(-Math.PI / 2), seaMat);
    sea.position.set(-500, 0, 600);
    sea.renderOrder = 2;
    w.add(sea);

    // ---------- Jetée, îlot et phare ----------
    const wood = mat('#c98f52', { realColor: '#6e5138', rough: 0.9 });
    for (const [a, b] of [[0, w.mark('splash', -34)], [end - 90, end]]) {
      for (let s = a; s <= b; s += 5) {
        for (const side of [-3.6, 3.6]) {
          const p = w.beside(Math.min(end - 0.5, s), side, 0);
          const floor = ground(p.x, p.z);
          mesh(new THREE.CylinderGeometry(0.22, 0.28, p.y - floor, 7), wood, { parent: w.scene, pos: [p.x, (p.y + floor) / 2 - 0.4, p.z] });
        }
      }
    }
    const island = (x, z, r) => {
      mesh(rocky(new THREE.SphereGeometry(r, 24, 14), 0.18, 0.25, 4).scale(1, 0.28, 1), mat('#f2dfae', { realColor: '#c9b587', rough: 1 }), { parent: w.scene, pos: [x, -0.6, z] });
      const trees = [];
      for (let i = 0; i < r * 0.7; i++) {
        const a = rr(0, 6.3), d = rr(0.15, 0.7) * r;
        trees.push({ x: x + Math.cos(a) * d, y: 0.6, z: z + Math.sin(a) * d, ry: rr(0, 6), s: rr(0.8, 1.3) });
      }
      plantPalms(w, palm(), trees);
    };
    island(-46, 10, 18);
    island(64, 66, 13);
    const last = w.at(end - 9).p.clone();
    island(last.x + 42, last.z + 18, 16);
    const lighthouse = (x, z) => {
      for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(1.9 - (i + 1) * 0.17, 1.9 - i * 0.17, 2.4, 20), mat(i % 2 ? '#e8403c' : '#fff7ef'), { parent: w.scene, pos: [x, 3.2 + i * 2.4, z] });
      mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 16), mat('#ffe9a6', { glow: [0.6, 2.4] }), { parent: w.scene, pos: [x, 18.2, z] });
      mesh(new THREE.ConeGeometry(1.2, 1.3, 16), mat('#2b3050'), { parent: w.scene, pos: [x, 19.4, z] });
    };
    lighthouse(-50, 4);
    w.supports({ color: '#c98f52', real: '#6e5138', every: 7, from: 18, to: w.mark('splash', 20) });
    w.supports({ color: '#c98f52', real: '#6e5138', every: 7, from: w.mark('surface', -40), to: end - 90 });
    // Voiliers au large.
    const boats = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      const body = mesh(hull(8, 1.3, 1.1), mat(w.pick(['#e8403c', '#2f6fc0', '#fff7ef']), { side: THREE.DoubleSide }), { parent: g, pos: [0, -0.5, 0] });
      body.castShadow = false;
      mesh(new THREE.CylinderGeometry(0.08, 0.1, 9, 6), wood, { parent: g, pos: [0, 4.8, 0] });
      const sail = new THREE.BufferGeometry();
      sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.8, 0.15, 0, 9, 0.15, 0, 1.8, 3.6, 0, 2, -0.2, 0, 8, -0.2, 0, 2, -3], 3));
      sail.computeVertexNormals();
      mesh(sail, mat('#fffaf0', { side: THREE.DoubleSide }), { parent: g, cast: false });
      const p = w.along(1, { from: 0, to: 200, near: 55, far: 190, onGround: false })[0];
      if (!p) continue;
      g.position.set(p.x, 0, p.z);
      g.rotation.y = rr(0, 6);
      w.add(g);
      boats.push({ g, ph: rr(0, 6) });
    }
    w.animate((dt, time) => {
      for (const b of boats) {
        b.g.position.y = Math.sin(time * 1.1 + b.ph) * 0.18;
        b.g.rotation.z = Math.sin(time * 0.8 + b.ph) * 0.05;
      }
    });

    // ---------- Récif ----------
    const vivid = ['#ff5d73', '#ff9a3c', '#ffd23f', '#b45cff', '#ff6fb5', '#2fd4c4', '#5b8cff', '#f2f2f2'];
    const r = (a, b) => w.rand(a, b);
    const reefFrom = w.mark('splash', 40), reefTo = w.mark('kelp', 60);
    const bed = (count, from, to, far, lift, scale) => w.along(count, { from, to, near: 4.2, far, gap: 3.4, up: [lift, lift] }).map((p) => ({ x: p.x, y: p.y, z: p.z, ry: rr(0, 6.3), s: rr(...scale), c: w.pick(vivid) }));
    const tintable = (rough = 0.6, extra = {}) => mat('#ffffff', { realColor: '#ffffff', rough, ...extra });
    for (let k = 0; k < 2; k++) w.scatter(branchCoral(r), tintable(), bed(210, reefFrom, reefTo, 34, 0, [0.9, 2.4]), { cast: false });
    w.scatter(rocky(new THREE.IcosahedronGeometry(1, 4), 0.5, 4.2, 9).scale(1, 0.72, 1), tintable(0.9), bed(160, reefFrom, reefTo, 36, 0.1, [0.5, 1.9]), { cast: false });
    w.scatter(sponge(r), tintable(0.8, { side: THREE.DoubleSide }), bed(170, reefFrom, reefTo, 30, -0.1, [0.8, 1.9]), { cast: false });
    w.scatter(new THREE.PlaneGeometry(2, 2).translate(0, 0.98, 0), mat('#ffffff', { realColor: '#ffffff', map: fanTexture(r), side: THREE.DoubleSide }), bed(190, reefFrom, reefTo, 28, -0.1, [0.9, 2.4]), { cast: false });
    for (const m of w.scene.children) if (m.isInstancedMesh && m.material.map && m.geometry.type === 'PlaneGeometry') for (const x of [m.userData.pair.toon, m.userData.pair.real]) x.alphaTest = 0.4;
    const swayPair = (color, amp, speed) => {
      const p = mat(color, { realColor: color, rough: 0.6 });
      return { toon: moving(p.toon, 'sway', { amp, speed }), real: moving(p.real, 'sway', { amp, speed }) };
    };
    w.scatter(anemone(r), swayPair('#ffffff', 0.16, 1.7), bed(150, reefFrom, reefTo, 22, 0, [0.9, 1.9]), { cast: false });
    const rockPair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 });
    w.scatter(strata(boulder(3, 3).clone(), ['#5d6256', '#71705c', '#4f5a50'], 2), rockPair, w.along(240, { near: 8, far: 55, gap: 7, up: [-0.4, 0.2] }).map((p) => ({ x: p.x, y: p.y, z: p.z, ry: rr(0, 6), s: rr(0.8, 4.2) })), { cast: false });

    // ---------- Herbiers et forêt d'algues ----------
    const weed = new THREE.PlaneGeometry(0.14, 1.6, 1, 5).translate(0, 0.8, 0);
    w.scatter(weed, (() => {
      const p = mat('#ffffff', { realColor: '#ffffff', side: THREE.DoubleSide, rough: 0.8 });
      return { toon: moving(p.toon, 'sway', { amp: 0.2, speed: 1.4 }), real: moving(p.real, 'sway', { amp: 0.2, speed: 1.4 }) };
    })(), w.along(2600, { from: w.mark('splash', 10), to: w.mark('abyss', -30), near: 3.5, far: 30, gap: 2.4 }).map((p) => ({ x: p.x, y: p.y - 0.1, z: p.z, ry: rr(0, 6), s: rr(0.5, 1.5), c: w.pick(['#4f9a4a', '#79a83c', '#2f7f6a', '#a8a838']) })), { cast: false, sector: 110 });
    const kp = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', side: THREE.DoubleSide, rough: 0.7 });
    const kelpPair = { toon: moving(kp.toon, 'sway', { amp: 0.055, speed: 0.9 }), real: moving(kp.real, 'sway', { amp: 0.055, speed: 0.9 }) };
    w.scatter(kelp(), kelpPair, w.along(520, { from: w.mark('kelp', -10), to: w.mark('tunnel', 20), near: 4, far: 34, gap: 3.6 }).map((p) => ({ x: p.x, y: p.y - 0.3, z: p.z, ry: rr(0, 6), s: rr(0.6, 1.35) })), { cast: false, sector: 110 });

    // ---------- Bancs de poissons ----------
    const fishGeo = fishGeometry();
    const schools = [];
    const fishColors = ['#ffb028', '#ff6a3c', '#3fb8ff', '#f7e14a', '#b06cff', '#ff7fb0', '#c8d8e8', '#32d6a8'];
    const school = (center, count, radius, size, color, speed) => schools.push({ center, count, radius, size, color, speed, ph: rr(0, 6.3) });
    w.along(30, { from: w.mark('reef', -40), to: w.mark('tunnel', 30), near: 6, far: 20, gap: 6.5, onGround: false, up: [-2, 5] }).forEach((p) => school(p, 34, rr(3, 7), rr(0.45, 0.9), w.pick(fishColors), rr(0.35, 0.8)));
    w.along(26, { from: w.mark('tunnel'), to: w.mark('abyss'), near: 9, far: 26, gap: 9, onGround: false, up: [-4, 8] }).forEach((p) => school(p, 50, rr(4, 9), rr(0.5, 1), w.pick(fishColors), rr(0.25, 0.55)));
    w.along(10, { from: w.mark('wreck', -60), to: w.mark('wreck', 120), near: 6, far: 20, gap: 6, onGround: false, up: [-1, 6] }).forEach((p) => school(p, 30, rr(3, 6), rr(0.4, 0.8), w.pick(fishColors), rr(0.4, 0.8)));
    const fp = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.35, metal: 0.25, side: THREE.DoubleSide });
    const fishPair = { toon: moving(fp.toon, 'tail', { amp: 0.55, speed: 9, from: 0.05 }), real: moving(fp.real, 'tail', { amp: 0.55, speed: 9, from: 0.05 }) };
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (const sc of schools) {
      sc.mesh = new THREE.InstancedMesh(fishGeo, fishPair.real, sc.count);
      sc.mesh.userData.pair = fishPair;
      sc.items = Array.from({ length: sc.count }, () => ({ a: rr(-0.9, 0.9), r: rr(0.75, 1.3), y: rr(-1.4, 1.4), s: sc.size * rr(0.7, 1.2), ph: rr(0, 6) }));
      sc.items.forEach((_, i) => sc.mesh.setColorAt(i, tint.set(sc.color).multiplyScalar(rr(0.8, 1.15))));
      sc.mesh.boundingSphere = new THREE.Sphere(sc.center.clone(), sc.radius * 1.6 + 3);
      w.add(sc.mesh);
    }
    w.animate((dt, time, world) => {
      const here = world.at(world.s, world.tmp2).p;
      for (const sc of schools) {
        if (sc.center.distanceToSquared(here) > 130 * 130) continue;
        sc.items.forEach((f, i) => {
          const a = time * sc.speed + sc.ph + f.a;
          dummy.position.set(sc.center.x + Math.cos(a) * sc.radius * f.r, sc.center.y + f.y + Math.sin(time * 1.3 + f.ph) * 0.35, sc.center.z + Math.sin(a) * sc.radius * f.r);
          dummy.rotation.set(0, -a, 0);
          dummy.scale.setScalar(f.s);
          dummy.updateMatrix();
          sc.mesh.setMatrixAt(i, dummy.matrix);
        });
        sc.mesh.instanceMatrix.needsUpdate = true;
      }
    });

    // ---------- Méduses ----------
    const jellies = [];
    const bell = new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.58).scale(1, 0.95, 1);
    const heart = new THREE.SphereGeometry(0.42, 12, 8).scale(1, 0.7, 1).translate(0, 0.25, 0);
    const tentacle = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      tentacle.push(new THREE.CylinderGeometry(0.012, 0.035, 3, 3, 8, true).translate(Math.cos(a) * 0.62, -1.6, Math.sin(a) * 0.62));
    }
    for (let i = 0; i < 4; i++) tentacle.push(new THREE.CylinderGeometry(0.03, 0.13, 1.6, 4, 6, true).translate(Math.cos(i * 1.57) * 0.18, -0.8, Math.sin(i * 1.57) * 0.18));
    const trail = mergeGeometries(tentacle);
    const jellyMats = ['#ff8ad8', '#8fd8ff', '#c49bff', '#7dffd0', '#ffb36b'].map((c) => {
      const skin = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, transparent: true, opacity: 0.5, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false });
      const arms = moving(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, transparent: true, opacity: 0.6, roughness: 0.3, depthWrite: false }), 'dangle', { amp: 0.13, speed: 2.4 });
      return { skin, arms };
    });
    const jelly = (p, s) => {
      const m = w.pick(jellyMats);
      const g = new THREE.Group();
      const top = new THREE.Mesh(bell, m.skin);
      top.add(new THREE.Mesh(heart, m.skin));
      g.add(top, new THREE.Mesh(trail, m.arms));
      g.position.copy(p);
      g.scale.setScalar(s);
      w.add(g);
      jellies.push({ g, top, y: p.y, ph: rr(0, 6) });
      g.userData.sight = 'Méduse';
    };
    w.along(30, { from: w.mark('tunnel', -60), to: w.mark('whales', 40), near: 6, far: 20, gap: 6, onGround: false, up: [-2, 9] }).forEach((p) => jelly(p, rr(0.5, 1.5)));
    w.along(60, { from: w.mark('abyss'), to: w.mark('wreck', -30), near: 5, far: 24, gap: 5, onGround: false, up: [-3, 10] }).forEach((p) => jelly(p, rr(0.4, 2)));
    w.animate((dt, time) => {
      for (const j of jellies) {
        const beat = Math.sin(time * 1.8 + j.ph);
        j.g.position.y = j.y + Math.sin(time * 0.45 + j.ph) * 1.6;
        j.top.scale.set(1 - beat * 0.12, 1 + beat * 0.2, 1 - beat * 0.12);
      }
    });

    // ---------- Tunnel de verre ----------
    const t0 = w.mark('tunnel', 6), t1 = w.mark('whales', -14);
    const glass = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      vertexShader: `
        varying vec3 vNormal, vView;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }`,
      fragmentShader: `
        varying vec3 vNormal, vView;
        varying vec2 vUv;
        void main() {
          float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);
          float streak = pow(max(0.0, sin(vUv.x * 9.0 + 0.7)), 40.0) * 0.22;
          float seam = step(0.985, fract(vUv.y)) * 0.3 + step(0.985, fract(vUv.x * 4.0)) * 0.12;
          gl_FragColor = vec4(mix(vec3(0.55, 0.9, 1.0), vec3(1.0), streak * 3.0), 0.07 + rim * 0.5 + streak + seam);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    w.tunnel(t0, t1, { toon: glass, real: glass }, { radius: 4.6, bumps: 0, sides: 32, floor: -4, enclosed: false });
    const rib = mat('#ffd23f', { realColor: '#8f9aa4', rough: 0.3, metal: 0.8 });
    const lamp = mat('#aef6ff', { glow: [1.4, 2.4] });
    for (let s = t0; s <= t1; s += 9) {
      const f = w.at(s);
      const ring = mesh(new THREE.TorusGeometry(4.65, 0.17, 8, 48), rib, { parent: w.scene, cast: false });
      ring.position.copy(f.p).addScaledVector(f.u, 1.3);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.t);
      for (const side of [-1, 1]) {
        const p = w.beside(s, side * 4.3, 2.4);
        mesh(new THREE.SphereGeometry(0.17, 8, 6), lamp, { parent: w.scene, pos: [p.x, p.y, p.z], cast: false });
      }
    }

    // ---------- Grandes créatures ----------
    const skinOf = (geo, back, belly, spots, extra = {}) => new THREE.Mesh(painted(geo, { back, belly, spots, level: -0.05, ...extra }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
    const whaleParts = (() => {
      const body = painted(geometry('whale', 'skin'), { back: '#2e4a66', belly: '#c9d6dc', spots: '#4c6a86', level: -0.25, soft: 0.3 });
      const fins = painted(geometry('whale', 'fin'), { back: '#2e4a66', belly: '#9fb4c2', level: -0.6 });
      const m = moving(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), 'fluke', { amp: 0.18, speed: 0.9, from: 0.8 });
      return { body, fins, m, eye: new THREE.MeshStandardMaterial({ color: '#05080c', roughness: 0.2 }) };
    })();
    const swimmers = [];
    const whale = (s, side, up, size, drift) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(whaleParts.body, whaleParts.m), new THREE.Mesh(whaleParts.fins, whaleParts.m), new THREE.Mesh(geometry('whale', 'dark'), whaleParts.eye));
      g.scale.setScalar(size);
      w.add(g);
      swimmers.push({ g, base: w.beside(s, side, up), yaw: w.heading(s), drift, range: 22, ph: rr(0, 6), roll: 0.06 });
      g.userData.sight = 'Baleine';
    };
    whale(w.mark('whales', 70), 21, 2, 4.4, 0.09);
    whale(w.mark('whales', 90), 27, 8, 2, 0.11);
    whale(w.mark('whales', 210), -24, -1, 4.8, -0.08);
    whale(w.mark('whales', 320), 32, 7, 3.6, 0.07);
    whale(w.mark('reef', 150), -55, 6, 3, 0.06);
    const flapper = (model, parts, size, amp, speed, from) => {
      const g = new THREE.Group();
      for (const [part, color, move] of parts) {
        const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
        g.add(new THREE.Mesh(painted(geometry(model, part), color), move ? moving(m, 'flap', { amp, speed, from }) : m));
      }
      g.scale.setScalar(size);
      w.add(g);
      return g;
    };
    const mantaLook = { back: '#1c2a38', belly: '#e6eef2', level: -0.02, soft: 0.1 };
    w.along(9, { from: w.mark('tunnel', -20), to: w.mark('abyss'), near: 7, far: 18, gap: 7, onGround: false, up: [1, 8] }).forEach((p) => {
      const g = flapper('manta', [['skin', mantaLook, true], ['wing', mantaLook, true]], rr(1.1, 2.2), 0.3, 1.6, 0.4);
      g.userData.sight = 'Raie manta';
      swimmers.push({ g, base: p, yaw: rr(0, 6.3), drift: rr(0.1, 0.22), range: 16, ph: rr(0, 6), roll: 0.12 });
    });
    w.along(12, { from: w.mark('reef'), to: w.mark('tunnel', 40), near: 5, far: 14, gap: 5, onGround: false, up: [0, 5] }).forEach((p) => {
      const g = flapper('turtle', [['accent', { back: '#5b6b2a', belly: '#b7a45a', spots: '#32401a', level: 0.05, soft: 0.1, freq: 6 }, false], ['skin', { back: '#7d8f52', belly: '#d8cf9a', level: 0 }, false], ['wing', { back: '#6c7f46', belly: '#c9c08a', spots: '#3d4a24', level: -0.1, freq: 7 }, true]], rr(0.8, 1.7), 0.34, 2, 0.45);
      g.userData.sight = 'Tortue de mer';
      swimmers.push({ g, base: p, yaw: rr(0, 6.3), drift: rr(0.12, 0.3), range: 9, ph: rr(0, 6), roll: 0.1 });
    });
    w.animate((dt, time) => {
      for (const c of swimmers) {
        const a = time * c.drift + c.ph;
        const k = Math.sin(a) * c.range;
        c.g.position.set(c.base.x + Math.sin(c.yaw) * k, c.base.y + Math.sin(time * 0.3 + c.ph) * 1.2, c.base.z + Math.cos(c.yaw) * k);
        // Le demi-tour se fait en douceur aux extrémités de la nage.
        const turn = THREE.MathUtils.smoothstep(Math.cos(a) * Math.sign(c.drift), -0.35, 0.35);
        c.g.rotation.set(Math.sin(time * 0.4 + c.ph) * c.roll, c.yaw + Math.PI * (1 - turn), 0);
      }
    });

    // ---------- Abysses : jardins lumineux et sous-marin ----------
    const glowColors = ['#37f0ff', '#ff4fd8', '#8dff6a', '#ffd23f', '#9b7bff'];
    const stalk = new THREE.CylinderGeometry(0.03, 0.09, 2.2, 5, 6, true).translate(0, 1.1, 0);
    glowColors.forEach((c, k) => {
      const tipPair = (() => {
        const p = mat(c, { glow: [2.2, 3], realColor: c });
        return { toon: moving(p.toon, 'sway', { amp: 0.11, speed: 1.1 }), real: moving(p.real, 'sway', { amp: 0.11, speed: 1.1 }) };
      })();
      const spots = w.along(130, { from: w.mark('abyss', 20), to: w.mark('wreck', 0), near: 3.8, far: 30, gap: 3.4 }).map((p) => ({ x: p.x, y: p.y - 0.2, z: p.z, ry: rr(0, 6), s: rr(0.6, 2.2) }));
      w.scatter(mergeGeometries([stalk, new THREE.SphereGeometry(0.19, 8, 6).translate(0, 2.25, 0)]), tipPair, spots, { cast: false, sector: 100 });
      const halo = spots.filter((_, i) => i % 2 === k % 2).map((p) => ({ x: p.x, y: p.y + 2.3 * p.s, z: p.z, w: 2.4 * p.s, h: 2.4 * p.s }));
      w.billboards(halo, { color: c, shade: c, opacity: 0.32, additive: true, fog: false });
    });
    const crystal = new THREE.ConeGeometry(0.4, 2.6, 6).translate(0, 1.3, 0);
    w.scatter(mergeGeometries([crystal, crystal.clone().rotateZ(0.55).scale(0.7, 0.7, 0.7), crystal.clone().rotateZ(-0.5).rotateY(1.9).scale(0.6, 0.6, 0.6)]), mat('#ffffff', { glow: [0.9, 1.6], emissive: '#2c5a8a', realColor: '#bfe0ff', rough: 0.2, metal: 0.4 }), w.along(150, { from: w.mark('abyss'), to: w.mark('wreck'), near: 4.5, far: 26, gap: 4 }).map((p) => ({ x: p.x, y: p.y - 0.2, z: p.z, ry: rr(0, 6), rz: rr(-0.4, 0.4), s: rr(0.5, 2.1), c: w.pick(glowColors) })), { cast: false });
    w.hoops([10, 30, 50].map((o) => w.mark('abyss', o)), ['#37f0ff', '#ff4fd8', '#8dff6a'], { radius: 3.6, confetti: false, glow: [1.6, 2.4] });

    const sub = new THREE.Group();
    const hullMat = mat('#ffc531', { rough: 0.35, metal: 0.5 });
    mesh(new THREE.CapsuleGeometry(2.2, 7, 8, 24).rotateX(Math.PI / 2), hullMat, { parent: sub });
    mesh(new THREE.CylinderGeometry(1.05, 1.25, 2, 20), hullMat, { parent: sub, pos: [0, 2.6, 0.6] });
    mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8), mat('#7a828c', { metal: 0.8 }), { parent: sub, pos: [0, 4.2, 0.9] });
    for (const x of [-1, 1]) for (const z of [-2.4, 0, 2.4]) mesh(new THREE.CircleGeometry(0.55, 20), mat('#fff1b8', { glow: [1.6, 2.6] }), { parent: sub, pos: [x * 2.23, 0.2, z], rot: [0, (x * Math.PI) / 2, 0], cast: false });
    const screw = new THREE.Group();
    for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.4, 1.7, 0.08).translate(0, 0.85, 0), mat('#c9872c', { metal: 0.7 }), { parent: screw, rot: [0, 0.4, (i * Math.PI) / 2] });
    screw.position.set(0, 0, -6);
    sub.add(screw);
    w.add(sub);
    sub.userData.sight = 'Sous-marin';
    const subBase = w.beside(w.mark('abyss', 130), 24, 4);
    const subYaw = w.heading(w.mark('abyss', 130));
    w.animate((dt, time) => {
      const k = Math.sin(time * 0.07) * 26;
      sub.position.set(subBase.x + Math.sin(subYaw) * k, subBase.y + Math.sin(time * 0.5) * 0.8, subBase.z + Math.cos(subYaw) * k);
      sub.rotation.y = subYaw;
      screw.rotation.z = time * 7;
    });

    // ---------- L'épave ----------
    const planks = plankTexture(r);
    const woodWreck = mat('#ffffff', { map: planks, realColor: '#b8a890', side: THREE.DoubleSide, rough: 0.95 });
    const wreck = new THREE.Group();
    mesh(hull(34, 5.2, 4.6), woodWreck, { parent: wreck });
    mesh(new THREE.BoxGeometry(7, 0.3, 17), woodWreck, { parent: wreck, pos: [0, 4.4, -3] });
    mesh(new THREE.BoxGeometry(8, 3, 6), woodWreck, { parent: wreck, pos: [0, 7, -13] });
    for (const x of [-2.6, 0, 2.6]) mesh(new THREE.BoxGeometry(1.1, 1.2, 0.1), mat('#d8ffb0', { glow: [0.9, 1.8] }), { parent: wreck, pos: [x, 7.2, -9.96], cast: false });
    for (const [z, h, tilt] of [[7, 17, 0.12], [-3, 22, -0.08], [-12, 12, 0.3]]) {
      const mast = new THREE.Group();
      mesh(new THREE.CylinderGeometry(0.22, 0.4, h, 8), woodWreck, { parent: mast, pos: [0, h / 2, 0] });
      for (const y of [h * 0.55, h * 0.82]) mesh(new THREE.CylinderGeometry(0.13, 0.13, 8, 6), woodWreck, { parent: mast, pos: [0, y, 0], rot: [0, 0, Math.PI / 2] });
      const sail = new THREE.PlaneGeometry(7, h * 0.24, 8, 4);
      const p = sail.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) - (p.getY(i) < -0.1 ? noise3(p.getX(i) * 1.7, z, 1) * 2.6 : 0), Math.sin(p.getX(i) * 0.9) * 0.5);
      sail.computeVertexNormals();
      mesh(sail, mat('#d9d2bc', { side: THREE.DoubleSide, rough: 1 }), { parent: mast, pos: [0, h * 0.69, 0.25], cast: false });
      mast.position.set(0, 4.3, z);
      mast.rotation.set(tilt * 0.5, 0, tilt);
      wreck.add(mast);
    }
    const spot = w.beside(w.mark('wreck', 70), -19, 0);
    wreck.position.set(spot.x, ground(spot.x, spot.z) - 0.6, spot.z);
    wreck.rotation.set(0.06, w.heading(w.mark('wreck', 70)) + 0.35, 0.22);
    w.add(wreck);
    wreck.userData.sight = 'Épave';
    for (let s = w.mark('wreck', -20); s < w.mark('wreck', 200); s += 16) {
      const side = Math.floor(s / 16) % 2 ? -5.5 : 5.5;
      const p = w.beside(s, side, 0);
      p.y = ground(p.x, p.z);
      mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6), woodWreck, { parent: w.scene, pos: [p.x, p.y + 1.3, p.z] });
      mesh(new THREE.SphereGeometry(0.34, 10, 8), mat('#7dffe0', { glow: [2.2, 3] }), { parent: w.scene, pos: [p.x, p.y + 2.8, p.z], cast: false });
      w.billboards([{ x: p.x, y: p.y + 2.8, z: p.z, w: 6, h: 6 }], { color: '#5affd8', shade: '#2fd8b8', opacity: 0.4, additive: true, fog: false });
    }
    w.billboards([{ x: spot.x, y: wreck.position.y + 12, z: spot.z, w: 60, h: 44 }], { color: '#2f8fb0', shade: '#1a5a80', opacity: 0.35, additive: true, fog: false });
    // Trésor : coffres ouverts et pièces d'or.
    const gold = mat('#ffcf3a', { glow: [0.55, 1.2], rough: 0.25, metal: 0.9, realColor: '#f0c040' });
    const coins = [];
    for (const s of [w.mark('wreck', 40), w.mark('wreck', 95), w.mark('wreck', 120)]) {
      const p = w.beside(s, 7.5, 0);
      p.y = ground(p.x, p.z);
      mesh(new THREE.BoxGeometry(2.2, 1.1, 1.4), woodWreck, { parent: w.scene, pos: [p.x, p.y + 0.55, p.z] });
      mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), woodWreck, { parent: w.scene, pos: [p.x, p.y + 1.35, p.z - 0.85], rot: [-1.2, 0, 0] });
      mesh(rocky(new THREE.SphereGeometry(0.95, 14, 8), 0.2, 5, 2).scale(1, 0.4, 0.62), gold, { parent: w.scene, pos: [p.x, p.y + 1.1, p.z] });
      for (let i = 0; i < 150; i++) {
        const a = rr(0, 6.3), d = Math.sqrt(w.random()) * 3.4;
        const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        coins.push({ x, y: ground(x, z) + 0.1, z, rx: rr(-0.4, 0.4), rz: rr(-0.4, 0.4), s: rr(0.7, 1.1) });
      }
      w.billboards([{ x: p.x, y: p.y + 1.8, z: p.z, w: 7, h: 6 }], { color: '#ffd96a', shade: '#ffb52a', opacity: 0.45, additive: true, fog: false });
      w.on(s - 12, () => w.confetti.burst(new THREE.Vector3(p.x, p.y + 1.6, p.z), 70, 6, 1.2, '#ffcf3a'));
    }
    w.scatter(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10), gold, coins, { cast: false });
    w.scatter(strata(boulder(6, 3).clone(), ['#4c5560', '#3f4a52'], 2), rockPair, w.along(60, { from: w.mark('wreck', -30), to: w.mark('wreck', 170), near: 14, far: 44, gap: 9 }).map((p) => ({ x: p.x, y: p.y, z: p.z, ry: rr(0, 6), s: rr(2, 7), sy: rr(2, 9) })), { cast: false });

    // ---------- Bulles, plancton et éclaboussures ----------
    const bubbles = w.particles({ count: 380, box: 34, color: '#dff8ff', size: 0.2, fall: -1.5, sway: 0.45, opacity: 0.6 });
    const plankton = w.particles({ count: 700, box: 40, color: '#9fe8ff', size: 0.09, fall: 0.05, sway: 0.9, opacity: 0.7, additive: true });
    const splash = new Particles(w.scene, { capacity: 1800, size: 0.75, opacity: 0.85, gravity: 13, drag: 0.6, floor: -0.6 });
    const v = new THREE.Vector3();
    let wasAbove = true;
    w.animate((dt, time, world) => {
      const f = world.at(world.s, world.tmp2);
      const above = f.p.y > 0;
      if (above !== wasAbove && world.v > 4) {
        const at = f.p.clone().setY(0.2);
        for (let i = 0; i < 900; i++) {
          const a = Math.random() * 6.3, k = Math.random();
          v.set(Math.cos(a) * (2 + k * 9), 4 + Math.random() * 13 * (1 - k * 0.5), Math.sin(a) * (2 + k * 9));
          splash.emit(at, v, i % 3 ? '#eafaff' : '#9fdcef', 0.8 + Math.random() * 1.3);
        }
        if (world.audible) world.onSplash?.();
      }
      wasAbove = above;
      splash.update(dt);
    });

    // ---------- Ambiance selon la profondeur ----------
    const u = w.sky.uniforms;
    const air = { top: new THREE.Color('#2a72c0'), hor: new THREE.Color('#bfe2f4'), bot: new THREE.Color('#1a6f8c'), fog: new THREE.Color('#bfe2f4') };
    const shallow = { top: new THREE.Color('#4cc3d6'), hor: new THREE.Color('#127a9c'), bot: new THREE.Color('#063448'), fog: new THREE.Color('#127a9c') };
    const deep = { top: new THREE.Color('#14537c'), hor: new THREE.Color('#0b2e4e'), bot: new THREE.Color('#041424'), fog: new THREE.Color('#0b2e4e') };
    const mix = new THREE.Color(), night = new THREE.Color();
    w.onCamera = (cam, dt, time) => {
      const under = cam.y < 0;
      const d = THREE.MathUtils.smoothstep(-cam.y, 14, 48);
      const dusk = w.dusk;
      night.setRGB(1 - 0.75 * dusk, 1 - 0.7 * dusk, 1 - 0.45 * dusk);
      for (const key of ['top', 'hor', 'bot']) u[key].value.copy(under ? mix.copy(shallow[key]).lerp(deep[key], d) : air[key]);
      w.scene.fog.color.copy(under ? mix.copy(shallow.fog).lerp(deep.fog, d) : air.fog).multiply(night);
      w.scene.fog.near = under ? 4 : 180;
      w.scene.fog.far = under ? THREE.MathUtils.lerp(135, 125, d) : 900;
      u.rays.value = under ? 1 - d : 0;
      u.clouds.value = under ? 0 : 0.6;
      u.sunSize.value = under ? 0.0001 : 0.001;
      u.stars.value = under ? 0 : dusk;
      w.sun.intensity = (under ? THREE.MathUtils.lerp(2.5, 1.7, d) : 2.9) * (1 - 0.65 * dusk);
      w.sun.color.set(under ? '#bff4ff' : '#fff0cc');
      w.hemi.intensity = (under ? THREE.MathUtils.lerp(1.25, 1.55, d) : 1) * (1 - 0.45 * dusk);
      w.hemi.color.set(under ? '#8fdcff' : '#cfeaff');
      w.hemi.groundColor.set(under ? '#3a5a5a' : '#8a8a70');
      w.scene.environmentIntensity = (under ? 0.3 : 0.7) * (1 - 0.6 * dusk);
      bubbles.visible = plankton.visible = under;
      seaUniforms.time.value = time;
      seaUniforms.dusk.value = dusk;
    };
  },
};
