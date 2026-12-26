// Les sols : mouillés par la pluie (5), flaques qui éclaboussent (6), eau avec écume et sillages (16),
// revêtements enrichis (19), traces qui s'effacent (20) et un décor de sol propre à chaque quartier (46).
import { THREE, U, patch, rng, canvasMap, glowTexture, place, puffTexture } from './common.js';
import { mat, mesh, applyStyle } from '../core.js';
import { paint, glow, box, cyl, ball, cone, put, group, bake, board } from '../park/kit.js';
import { water, worldUV } from '../world.js';
import { PLAZA_RADIUS, LAGOON, MEDALLIONS, nearCycle } from '../layout.js';
import { CubePhoto } from './photo.js';
import { sound } from '../audio.js';

// ---------- La pluie mouille, la neige blanchit : toutes les surfaces tournées vers le ciel ----------
function weathered(shader) {
  Object.assign(shader.uniforms, { uWet: U.wet, uSnow: U.snow });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWeaPos;\nvarying float vWeaUp;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      {
        vec4 weaP = vec4(transformed, 1.0);
        vec3 weaN = objectNormal;
        #ifdef USE_INSTANCING
          weaP = instanceMatrix * weaP;
          weaN = mat3(instanceMatrix) * weaN;
        #endif
        vWeaPos = (modelMatrix * weaP).xyz;
        vWeaUp = normalize(mat3(modelMatrix) * weaN).y;
      }`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform float uWet, uSnow;
      varying vec3 vWeaPos;
      varying float vWeaUp;
      float weaNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float weaFlat = smoothstep(0.55, 0.92, vWeaUp);
      if (weaFlat > 0.0) {
        float weaLow = 1.0 - smoothstep(0.22, 0.6, vWeaPos.y); // le sol proprement dit
        diffuseColor.rgb *= 1.0 - uWet * (0.2 + 0.3 * weaLow) * weaFlat * (1.0 - uSnow);
        if (uSnow > 0.001) {
          float patchy = weaNoise(vWeaPos.xz * 0.9) * 0.55 + weaNoise(vWeaPos.xz * 3.7) * 0.25;
          float cover = smoothstep(patchy, patchy + 0.3, uSnow * 1.25) * weaFlat;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.89, 0.98), cover * 0.85);
        }
      }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.2, uWet * smoothstep(0.8, 0.97, vWeaUp) * (1.0 - smoothstep(0.22, 0.6, vWeaPos.y)) * (1.0 - uSnow));`);
}
export function weatherSurfaces(roots, except) {
  const seen = new Set();
  for (const root of roots) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      const pair = o.userData.pair;
      if (pair && except.has(pair)) return;
      for (const m of pair ? [pair.toon, pair.real] : [o.material]) {
        if (!m || seen.has(m) || !(m.isMeshStandardMaterial || m.isMeshToonMaterial)) continue;
        seen.add(m);
        patch(m, 'meteo', weathered);
      }
    });
  }
}
// L'usure des pavés : des nuances, des joints sombres et quelques fissures.
function worn(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    {
      vec2 w = vWeaPos.xz;
      float grime = weaNoise(w * 0.23) * 0.6 + weaNoise(w * 1.1) * 0.4;
      diffuseColor.rgb *= 0.8 + grime * 0.38;
      float crack = abs(weaNoise(w * 0.8 + weaNoise(w * 2.3)) - 0.5);
      diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.004, 0.016, crack)) * 0.28 * step(0.56, weaNoise(w * 0.17));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.98, 0.6), smoothstep(0.72, 0.9, weaNoise(w * 0.55 + 7.0)) * 0.55);
    }`);
}

// Un dessin posé au sol.
function decal(parent, map, w, d, x, z, ry = 0, y = 0.085, opacity = 1) {
  const material = new THREE.MeshStandardMaterial({ map, transparent: true, opacity, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  patch(material, 'meteo', weathered);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), material);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const drawn = (size, draw) => {
  const t = canvasMap(size, draw);
  t.anisotropy = 4;
  return t;
};

// ---------- Flaques ----------
function puddles(parent, world) {
  const r = rng(57);
  const list = [];
  const add = (x, z, size) => {
    if (list.some((p) => Math.hypot(p.x - x, p.z - z) < p.size + size)) return;
    list.push({ x, z, size, squash: 0.55 + r() * 0.45, turn: r() * 6 });
  };
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2, d = 3 + Math.sqrt(r()) * (PLAZA_RADIUS - 5);
    add(Math.sin(a) * d, Math.cos(a) * d, 0.5 + r() * 1.1);
  }
  for (const p of world.pathSamples) if (r() < 0.32) add(p.x + (r() - 0.5) * 3, p.z + (r() - 0.5) * 3, 0.45 + r() * 0.75);
  for (let i = 0; i < 26; i++) add((r() - 0.5) * 13, -34 - r() * 54, 0.45 + r() * 0.8);
  // Un contour irrégulier.
  const shape = new THREE.Shape();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2, d = 1 + Math.sin(a * 3 + 1) * 0.14 + Math.sin(a * 5) * 0.09;
    if (i) shape.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    else shape.moveTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  const material = new THREE.MeshStandardMaterial({ color: '#27384f', roughness: 0.015, metalness: 0.92, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const m = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), material, list.length);
  list.forEach((p, i) => place(m, i, p.x, 0.1, p.z, p.size, 1, p.size * p.squash, 0, p.turn));
  m.computeBoundingSphere();
  m.visible = false;
  parent.add(m);
  return { mesh: m, material, list };
}

// ---------- Reflets des lampes dans le sol mouillé ----------
function streaks(parent, spots) {
  const material = new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#ffd58a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const m = new THREE.InstancedMesh(geo, material, spots.length);
  m.frustumCulled = false;
  m.visible = false;
  parent.add(m);
  return {
    mesh: m,
    material,
    // La traînée s'allonge toujours vers celui qui regarde.
    face(camera) {
      spots.forEach(([x, z], i) => {
        const dx = camera.position.x - x, dz = camera.position.z - z, d = Math.hypot(dx, dz);
        place(m, i, x, 0.11, z, d > 90 ? 0 : 1.1, 1, Math.min(5.5, 1.2 + d * 0.16), 0, Math.atan2(dx, dz));
      });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------- Traces de roues, de sabots et de pas ----------
function tracks(parent) {
  const N = 1400;
  const born = new Float32Array(N).fill(-1e4), kind = new Float32Array(N);
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  geo.setAttribute('born', new THREE.InstancedBufferAttribute(born, 1));
  geo.setAttribute('kind', new THREE.InstancedBufferAttribute(kind, 1));
  const uniforms = { time: U.time, strength: { value: 0.35 }, tone: { value: new THREE.Color('#2b2018') } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
    vertexShader: `
      attribute float born, kind;
      varying vec2 vUv;
      varying float vAge, vKind;
      uniform float time;
      void main() {
        vUv = uv;
        vKind = kind;
        vAge = time - born;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float strength;
      uniform vec3 tone;
      varying vec2 vUv;
      varying float vAge, vKind;
      void main() {
        float fade = 1.0 - smoothstep(8.0, 22.0, vAge);
        vec2 p = vUv * 2.0 - 1.0;
        float a;
        if (vKind < 0.5) a = (1.0 - smoothstep(0.5, 1.0, abs(p.x))) * (0.72 + 0.28 * step(0.0, sin(vUv.y * 19.0))); // pneu
        else if (vKind < 1.5) { float d = length(p); a = smoothstep(0.42, 0.55, d) * (1.0 - smoothstep(0.85, 1.0, d)) * step(-0.55, -p.y); } // sabot
        else a = 1.0 - smoothstep(0.7, 1.0, length(p * vec2(1.0, 0.92))); // semelle
        if (a * fade < 0.02) discard;
        gl_FragColor = vec4(tone, a * fade * strength);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.InstancedMesh(geo, material, N);
  m.frustumCulled = false;
  for (let i = 0; i < N; i++) place(m, i, 0, -10, 0, 0);
  parent.add(m);
  let next = 0;
  const stamp = (x, y, z, w, d, ry, k) => {
    place(m, next, x, y + 0.105, z, w, 1, d, 0, ry);
    born[next] = U.time.value;
    kind[next] = k;
    next = (next + 1) % N;
    m.instanceMatrix.needsUpdate = true;
    geo.attributes.born.needsUpdate = true;
    geo.attributes.kind.needsUpdate = true;
  };
  const trails = new WeakMap();
  return {
    uniforms,
    follow(walk) {
      let t = trails.get(walk);
      if (!t) trails.set(walk, (t = { x: walk.pos.x, z: walk.pos.z, side: 1 }));
      const dx = walk.pos.x - t.x, dz = walk.pos.z - t.z, d = Math.hypot(dx, dz);
      const id = walk.hero.id;
      const step = id === 'walk' ? 0.62 : id === 'cheval' ? 0.66 : 0.36;
      if (d < step) return;
      const ry = Math.atan2(dx, dz), sx = Math.cos(ry), sz = -Math.sin(ry);
      const x = walk.pos.x, y = walk.pos.y, z = walk.pos.z;
      Object.assign(t, { x, z, side: -t.side });
      // Un grand bond (manège, téléportation) ou un saut en l'air : pas de trace.
      if (d > 3 || walk.onGround === false || y > 0.95 || walk.vy > 0.1) return;
      if (id === 'auto') for (const s of [-0.5, 0.5]) stamp(x + sx * s, y, z + sz * s, 0.2, d + 0.04, ry, 0);
      else if (id === 'velo' || id === 'trott' || id === 'scooter') stamp(x, y, z, id === 'scooter' ? 0.15 : 0.08, d + 0.04, ry, 0);
      else if (id === 'skate' || id === 'rollers') for (const s of [-0.13, 0.13]) stamp(x + sx * s, y, z + sz * s, 0.05, d + 0.04, ry, 0);
      else if (id === 'cheval') for (const s of [-0.19, 0.19]) stamp(x + sx * s + Math.sin(ry) * s, y, z + sz * s + Math.cos(ry) * s, 0.21, 0.23, ry, 1);
      else if (U.wet.value > 0.3 || U.snow.value > 0.3) stamp(x + sx * 0.11 * t.side, y, z + sz * 0.11 * t.side, 0.14, 0.31, ry, 2);
    },
  };
}

// ---------- Les quartiers ----------
function medallion(colors, motif) {
  return drawn(512, (g, s) => {
    const c = s / 2;
    g.translate(c, c);
    const disc = (radius, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(0, 0, radius, 0, Math.PI * 2);
      g.fill();
    };
    disc(c - 2, colors[0]);
    disc(c - 26, colors[1]);
    disc(c - 40, colors[2]);
    g.fillStyle = colors[1];
    for (let i = 0; i < 28; i++) {
      g.save();
      g.rotate((i / 28) * Math.PI * 2);
      g.fillRect(-4, c - 24, 8, 12);
      g.restore();
    }
    motif(g, c - 56, colors);
  });
}
const star = (g, R, color, points = 5, inner = 0.45) => {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? R * inner : R;
    g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
};
const medal = (key) => { const [x, z, r] = MEDALLIONS[key]; return { x, z, r }; };
const DISTRICTS = [
  { name: 'Les grandes roues', ...medal('roues'), colors: ['#1d3b72', '#ffd23f', '#3f7fd8'], post: '#2b4a8c', light: '#9fd4ff', head: 'anneau',
    motif: (g, R) => { g.strokeStyle = '#fff7ef'; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, R * 0.8, 0, 7); g.stroke(); g.lineWidth = 7; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8); g.stroke(); } star(g, R * 0.2, '#ffd23f'); } },
  { name: 'Le lagon', ...medal('lagon'), colors: ['#0c6f7a', '#f6e3b0', '#17a5a0'], post: '#0c8f84', light: '#8fffe8', head: 'coquille',
    motif: (g, R) => { g.strokeStyle = '#e9fffb'; g.lineWidth = 16; g.lineCap = 'round'; for (let k = -2; k <= 2; k++) { g.beginPath(); for (let x = -R; x <= R; x += 8) { const y = k * R * 0.3 + Math.sin(x * 0.045 + k) * 18; if (Math.hypot(x, y) > R) continue; g.lineTo(x, y); } g.stroke(); } } },
  { name: 'La mine', ...medal('mine'), colors: ['#4a2f1b', '#e8b45a', '#9a6434'], post: '#6a4526', light: '#ffb45e', head: 'lanterne',
    motif: (g, R) => { g.strokeStyle = '#5a3a1e'; g.lineWidth = 6; for (let x = -R; x <= R; x += 34) { const h = Math.sqrt(R * R - x * x); g.beginPath(); g.moveTo(x, -h); g.lineTo(x, h); g.stroke(); } star(g, R * 0.55, '#ffc531', 8, 0.6); } },
  { name: 'La glisse', ...medal('glisse'), colors: ['#2b2b33', '#ff7a45', '#8d929c'], post: '#4a4e5a', light: '#ffd2a0', head: 'projecteur',
    motif: (g, R) => { const r2 = rng(8); for (let i = 0; i < 16; i++) { g.save(); g.translate((r2() - 0.5) * R * 1.4, (r2() - 0.5) * R * 1.4); g.rotate(r2() * 6); star(g, 14 + r2() * 30, ['#ff4f8b', '#12d0bc', '#ffc531', '#7c5cd6'][i % 4], 3 + (i % 4), 0.5); g.restore(); } } },
  { name: 'Les sensations', ...medal('sensations'), colors: ['#3b1d66', '#12d0bc', '#7c5cd6'], post: '#5a3a9a', light: '#d0a8ff', head: 'etoile',
    motif: (g, R) => { g.strokeStyle = '#e9d8ff'; g.lineWidth = 12; g.beginPath(); for (let i = 0; i < 260; i++) { const a = i * 0.07, d = (i / 260) * R; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.stroke(); star(g, R * 0.28, '#ffd23f'); } },
  { name: 'Le carrousel', ...medal('carrousel'), colors: ['#a3284f', '#ffd23f', '#ff7ab8'], post: '#d8476a', light: '#ffe2a8', head: 'couronne',
    motif: (g, R) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#fff7ef' : '#ff4f8b'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, (i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2); g.fill(); } star(g, R * 0.34, '#ffc531'); } },
];

function districtPost(parent, d, x, z) {
  put(parent, cyl(0.075, 0.12, 3.9, 8), paint(d.post, { rough: 0.45, metal: 0.4 }), [x, 1.95, z]);
  const light = glow(d.light, 0.45, 2.4);
  const metal = paint(d.post, { rough: 0.35, metal: 0.6 });
  if (d.head === 'anneau') {
    put(parent, new THREE.TorusGeometry(0.34, 0.05, 8, 22), metal, [x, 4.25, z]);
    put(parent, ball(0.2), light, [x, 4.25, z]);
  } else if (d.head === 'coquille') {
    put(parent, ball(0.34, 14, 10), light, [x, 4.15, z], null, [1, 0.75, 0.5]);
    for (let i = -2; i <= 2; i++) put(parent, box(0.035, 0.42, 0.05), metal, [x + i * 0.12, 4.24 - Math.abs(i) * 0.04, z], [0, 0, -i * 0.3]);
  } else if (d.head === 'lanterne') {
    put(parent, box(0.36, 0.46, 0.36, 0.02), light, [x, 4.18, z]);
    put(parent, cone(0.36, 0.24, 4), metal, [x, 4.53, z], [0, Math.PI / 4, 0]);
    put(parent, box(0.46, 0.06, 0.46), metal, [x, 3.93, z]);
  } else if (d.head === 'projecteur') {
    put(parent, box(0.9, 0.08, 0.08), metal, [x, 3.95, z]);
    for (const s of [-1, 1]) {
      put(parent, cyl(0.2, 0.14, 0.22, 12), metal, [x + s * 0.42, 4.05, z]);
      put(parent, ball(0.14), light, [x + s * 0.42, 3.93, z]);
    }
  } else if (d.head === 'etoile') {
    put(parent, new THREE.OctahedronGeometry(0.34), light, [x, 4.25, z]);
    put(parent, new THREE.OctahedronGeometry(0.34), light, [x, 4.25, z], [0, Math.PI / 4, Math.PI / 4]);
  } else {
    put(parent, ball(0.26), light, [x, 4.12, z]);
    put(parent, new THREE.CylinderGeometry(0.34, 0.26, 0.2, 10, 1, true), paint('#ffc531', { rough: 0.3, metal: 0.6, side: THREE.DoubleSide }), [x, 4.4, z]);
    for (let i = 0; i < 6; i++) put(parent, cone(0.07, 0.2, 6), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [x + Math.cos(i * 1.05) * 0.3, 4.58, z + Math.sin(i * 1.05) * 0.3]);
  }
}

function districts(parent, world, walk, lampSpots) {
  const still = group(parent);
  const solid = (x, z, r) => walk.solids.some((s) => !s.ghost && (s.hw ? Math.abs(x - s.x) < s.hw + r && Math.abs(z - s.z) < s.hd + r : Math.hypot(x - s.x, z - s.z) < s.r + r));
  for (const d of DISTRICTS) {
    decal(parent, medallion(d.colors, d.motif), d.r * 2, d.r * 2, d.x, d.z, Math.atan2(-d.x, -d.z), 0.08);
    let placed = 0;
    for (let i = 0; i < 16 && placed < 6; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2, x = d.x + Math.sin(a) * (d.r + 0.9), z = d.z + Math.cos(a) * (d.r + 0.9);
      if (nearCycle(x, z, 0.5) || solid(x, z, 0.8) || world.pathSamples.some((p) => Math.hypot(p.x - x, p.z - z) < 2.8)) continue;
      districtPost(still, d, x, z);
      walk.solids.push({ x, z, r: 0.24 });
      lampSpots.push([x, z]);
      placed++;
      i++;
    }
  }
  bake(still);
}

// Des repères peints : flèches sur la place, planches autour du lagon, semis d'étoiles dans l'allée.
function markings(parent) {
  const arrow = (words, color) => drawn(512, (g, s) => {
    g.translate(s / 2, s / 2);
    g.fillStyle = color;
    g.strokeStyle = '#fff8f0';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(0, -240);
    g.lineTo(120, -110);
    g.lineTo(52, -110);
    g.lineTo(52, 30);
    g.lineTo(-52, 30);
    g.lineTo(-52, -110);
    g.lineTo(-120, -110);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#fff8f0';
    g.beginPath();
    g.roundRect(-246, 80, 492, 112, 26);
    g.fill();
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 66;
    do g.font = `700 ${size--}px "Figtree", system-ui, sans-serif`;
    while (g.measureText(words).width > 458);
    g.fillText(words, 0, 138);
  });
  for (const [words, color, x, z] of [
    ['Grandes roues', '#3f7fd8', -80, 40], ['Lagon', '#0c8f84', 95, -14], ['Fête foraine', '#e2475f', 0, -60], ['Carrousel', '#d8476a', 27, 63], ['Glisse', '#ff7a45', -14, 112],
  ]) {
    const d = Math.hypot(x, z), at = PLAZA_RADIUS - 6.5;
    const px = (x / d) * at, pz = (z / d) * at;
    // La pointe (haut du dessin) vise le quartier.
    decal(parent, arrow(words, color), 3.4, 3.4, px, pz, Math.atan2(-x, -z), 0.088, 0.92);
  }
  const stars = drawn(512, (g, s) => {
    const r = rng(33);
    for (let i = 0; i < 46; i++) {
      g.save();
      g.translate(20 + r() * (s - 40), 20 + r() * (s - 40));
      g.rotate(r() * 6);
      star(g, 7 + r() * 13, ['#ffd23f', '#ff4f8b', '#12d0bc', '#ffffff', '#7c5cd6'][i % 5]);
      g.restore();
    }
  });
  for (let i = 0; i < 6; i++) decal(parent, stars, 9, 9, (i % 2 ? 1.6 : -1.6), -38 - i * 9.2, i * 1.3, 0.079, 0.75);
  // La promenade en planches, côté place, au bord du lagon.
  const wood = drawn(512, (g, s) => {
    const r = rng(14);
    g.fillStyle = '#6e4a2c';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = `hsl(${26 + r() * 8}, ${38 + r() * 12}%, ${38 + r() * 14}%)`;
      g.fillRect((i * s) / 12 + 2, 0, s / 12 - 4, s);
      g.fillStyle = 'rgba(40,22,10,0.55)';
      const cut = r() * s;
      g.fillRect((i * s) / 12, cut, s / 12, 3);
      for (const x of [10, s / 12 - 10]) for (const y of [cut - 9, cut + 12]) g.fillRect((i * s) / 12 + x, y, 4, 4);
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const ring = new THREE.RingGeometry(LAGOON.r + 3, LAGOON.r + 6.4, 90, 1, Math.PI * 0.62, Math.PI * 0.76).rotateX(-Math.PI / 2);
  worldUV(ring, 4.2);
  mesh(ring, mat('#ffffff', { map: wood, realColor: '#cfc0b0', rough: 0.85 }), { parent, pos: [LAGOON.x, 0.06, LAGOON.z], cast: false });
}

// ---------- L'eau : écume au bord, sillages, reflets ----------
function foam(parent) {
  const uniforms = { time: U.time, dusk: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float time, dusk;
      varying vec2 vP;
      float n(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      void main() {
        float d = ${LAGOON.r.toFixed(1)} - length(vP); // distance à la berge
        float wave = n(vP * 0.7 + time * 0.35);
        float band = smoothstep(0.35, 0.0, abs(d - 0.45 - wave * 0.5)) + smoothstep(0.22, 0.0, abs(d - 2.0 - sin(time * 0.9) * 0.5 - wave * 0.8)) * 0.6;
        float a = band * smoothstep(0.32, 0.72, n(vP * 2.6 - time * 0.6));
        if (a < 0.02) discard;
        gl_FragColor = vec4(mix(vec3(0.95, 0.98, 1.0), vec3(0.35, 0.4, 0.62), dusk), a * 0.9);
      }`,
  });
  const m = new THREE.Mesh(new THREE.RingGeometry(LAGOON.r - 3.4, LAGOON.r - 0.4, 128, 3).rotateX(-Math.PI / 2), material);
  m.position.set(LAGOON.x, 0.085, LAGOON.z);
  parent.add(m);
  return uniforms;
}
// Le sillage en V derrière un bateau.
export function wake(boat, width = 1.3, length = 9) {
  const material = new THREE.ShaderMaterial({
    uniforms: { time: U.time, map: { value: puffTexture() } },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float time;
      uniform sampler2D map;
      varying vec2 vUv;
      void main() {
        float along = 1.0 - vUv.y; // 0 à la proue, 1 au bout du sillage
        float side = abs(vUv.x - 0.5) * 2.0;
        float ripple = 0.035 * sin(along * 31.0 - time * 5.0) + 0.02 * sin(along * 73.0 - time * 9.0);
        float arm = smoothstep(0.11, 0.0, abs(side - 0.2 - along * 0.7 - ripple));
        float churn = smoothstep(0.26 - along * 0.16, 0.0, side + ripple) * 0.6;
        float puff = texture2D(map, fract(vec2(vUv.x * 5.0, along * 6.0 - time * 1.2))).a;
        float other = texture2D(map, fract(vec2(vUv.x * 3.0 + 0.37, along * 4.3 - time * 0.8))).a;
        float froth = smoothstep(0.08, 0.6, puff + other * 0.8);
        float a = (arm + churn) * (0.3 + 0.9 * froth) * (1.0 - smoothstep(0.2, 0.9, along)) * smoothstep(0.0, 0.08, along) * 0.55;
        if (a < 0.02) discard;
        gl_FragColor = vec4(0.95, 0.98, 1.0, a);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width * 3.2, length, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -length / 2 - 0.6), material);
  m.position.y = 0.09;
  m.renderOrder = 2;
  boat.add(m);
  return m;
}

export class Ground {
  constructor({ renderer, scene, world, park, walk, spray, balade }) {
    Object.assign(this, { renderer, scene, world, park, walk, spray });
    this.group = new THREE.Group();
    scene.add(this.group);
    this.lampSpots = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      this.lampSpots.push([Math.cos(a) * (PLAZA_RADIUS - 0.8), Math.sin(a) * (PLAZA_RADIUS - 0.8)]);
    }
    for (const z of [-35.5, -45.2, -66.2, -76.7, -87.5]) this.lampSpots.push([-7.9, z], [7.9, z]);
    districts(this.group, world, walk, this.lampSpots);
    markings(this.group);
    this.foam = foam(this.group);
    this.puddles = puddles(this.group, world);
    this.streaks = streaks(this.group, this.lampSpots);
    this.tracks = tracks(this.group);
    wake(balade.boat, 1.5, 11);
    weatherSurfaces([world.group, park.group, this.group, balade.group], new Set([water()]));
    for (const pair of [world.paving]) for (const m of [pair.toon, pair.real]) patch(m, 'usure', worn);
    this.drops = new THREE.Vector3();
    this.push = new THREE.Vector3();
    this.splashed = new WeakMap();
    applyStyle(this.group);
    // Le lagon reçoit sa propre eau : elle reflétera le parc.
    this.lagoon = null;
    for (const o of world.group.children) {
      if (o.isMesh && o.userData.pair === water()) this.lagoon = o;
    }
    this.mirror = null;
    this.seenDusk = -9;
    this.wait = 2;
  }

  // Une photographie du parc autour du lagon, plaquée sur l'eau.
  reflect(dusk, style) {
    if (!this.lagoon) return;
    if (!this.mirror) {
      this.mirror = new CubePhoto(this.renderer, 256, new THREE.Vector3(LAGOON.x, 2.4, LAGOON.z), { far: 1200 });
      const real = water().real.clone();
      real.normalMap = water().normals;
      real.envMap = this.mirror.texture;
      real.envMapIntensity = 1.15;
      real.color.set('#3a6a74');
      real.roughness = 0.05;
      real.metalness = 0.75;
      this.lagoon.userData.pair = { toon: water().toon, real };
      if (style === 'real') this.lagoon.material = real;
    }
    this.lagoon.visible = false;
    this.foamVisible = false;
    this.mirror.take(this.renderer, this.scene);
    this.lagoon.visible = true;
    this.seenDusk = dusk;
  }

  splash(walk) {
    if (U.wet.value < 0.4 || walk.course || walk.pos.y > 0.3) return;
    const moving = Math.hypot(walk.vel.x, walk.vel.z);
    if (moving < 1) return;
    const inside = this.puddles.list.some((p) => (walk.pos.x - p.x) ** 2 + (walk.pos.z - p.z) ** 2 < (p.size * 0.85) ** 2);
    if (!inside) return;
    const now = U.time.value;
    const count = Math.min(9, 2 + Math.round(moving * 0.7));
    for (let i = 0; i < count; i++) {
      this.drops.set(walk.pos.x + (Math.random() - 0.5) * 0.7, 0.15, walk.pos.z + (Math.random() - 0.5) * 0.7);
      this.push.set((Math.random() - 0.5) * 3 - walk.vel.x * 0.15, 1.2 + Math.random() * (1.4 + moving * 0.22), (Math.random() - 0.5) * 3 - walk.vel.z * 0.15);
      this.spray.emit(this.drops, this.push, '#cfe8ff', 0.35 + Math.random() * 0.25);
    }
    if (now - (this.splashed.get(walk) ?? 0) > 0.28) {
      this.splashed.set(walk, now);
      sound.hiss?.(0.12, { freq: 900, q: 0.8, gain: 0.14 });
    }
  }

  update(dt, { walkers, dusk, style, live, camera }) {
    for (const walk of walkers) {
      this.tracks.follow(walk);
      this.splash(walk);
    }
    const wet = U.wet.value, snow = U.snow.value;
    this.tracks.uniforms.strength.value = 0.24 + wet * 0.2 + snow * 0.4;
    this.tracks.uniforms.tone.value.set(snow > 0.4 ? '#4a5a80' : '#2b2018');
    this.foam.dusk.value = dusk;
    this.puddles.mesh.visible = wet * (1 - snow) > 0.05;
    // Sans ciel à refléter (dessin animé), une flaque est un aplat bleu clair, pas un miroir.
    const mirrorLike = style === 'real', pool = this.puddles.material;
    pool.metalness = mirrorLike ? 0.92 : 0;
    pool.roughness = mirrorLike ? 0.015 : 0.6;
    pool.color.set(mirrorLike ? '#8ea6c6' : '#8fc4ee').multiplyScalar(1 - dusk * (mirrorLike ? 0 : 0.6));
    pool.opacity = Math.min(1, wet * 1.1) * (mirrorLike ? 0.82 : 0.5) * (1 - snow);
    this.streaks.mesh.visible = wet > 0.1 && snow < 0.5;
    this.streaks.material.opacity = wet * (0.18 + dusk * 0.6);
    // Les reflets : une première fois, puis quand la lumière a nettement changé et qu'on est au bord de l'eau.
    this.wait -= dt;
    if (live && this.wait <= 0 && style === 'real' && Math.hypot(camera.position.x - LAGOON.x, camera.position.z - LAGOON.z) < 130 && Math.abs(dusk - this.seenDusk) > 0.45) {
      this.reflect(dusk, style);
      this.wait = 12;
    }
  }

  before(camera) {
    if (this.streaks.mesh.visible) this.streaks.face(camera);
  }
}
