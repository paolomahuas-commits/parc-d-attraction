// Les gens : ombres de contact (7), visages animés (8), tenues selon la météo (42),
// foule au loin (43) et files d'attente où l'on patiente et photographie (44).
import { THREE, U, rng, glowTexture, canvasMap, patch, patchPair, vertexPatch, place, toward } from './common.js';
import { mat, mergeGeometries, settings, applyStyle } from '../core.js';
import { paint, box, cyl, ball, put, group, beam, bake } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { nearCycle, PLAZA_RADIUS } from '../layout.js';

const HUES = ['#e2475f', '#3f9bd8', '#f2b42c', '#22b39a', '#7c5cd6', '#ff7a45', '#ff7ab8', '#f4f1ea', '#3f7a4a', '#2f4fbf'];
const hash = (n) => {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453;
  return v - Math.floor(v);
};

// ---------- Des visages qui vivent ----------
// Les scènes de la foule : une forme « visage » répétée ; on joue sur la hauteur des sommets.
const folkFace = (shader) => {
  shader.uniforms.uTime = U.time;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        float seed = float(gl_InstanceID) * 1.37;
        float y = transformed.y;
        if (y > 0.17 && y < 0.275) {
          float t = mod(uTime + seed, 3.1 + fract(seed) * 1.8);
          float open = t < 0.18 ? max(0.08, abs(t - 0.09) / 0.09) : 1.0;
          transformed.y = 0.224 + (y - 0.224) * open;
        } else if (y >= 0.275) {
          transformed.y += max(0.0, sin(uTime * 0.9 + seed * 2.0) - 0.55) * 0.045;
        } else if (y < 0.15) {
          float talk = max(0.0, sin(uTime * 0.8 + seed * 3.0)) * abs(sin(uTime * 9.0 + seed));
          transformed.y = 0.13 + (y - 0.13) * (1.0 + talk * 1.5);
        }
      }`);
};
// Les visiteurs : tout le buste est d'un bloc ; yeux et bouche se reconnaissent à leur place et leur couleur.
const visitorFace = (shader) => {
  shader.uniforms.uTime = U.time;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        float seed = length(modelMatrix[0].xyz) * 137.0;
        vec3 q = transformed;
        float white = step(0.85, min(color.r, min(color.g, color.b))), dark = step(max(color.r, max(color.g, color.b)), 0.12);
        if (q.z > 0.168 && abs(q.x) > 0.028 && abs(q.x) < 0.125 && q.y > 1.53 && q.y < 1.637 && max(white, dark) > 0.5) {
          float t = mod(uTime + seed, 3.2 + fract(seed) * 1.6);
          float open = t < 0.18 ? max(0.08, abs(t - 0.09) / 0.09) : 1.0;
          transformed.y = 1.584 + (q.y - 1.584) * open;
        } else if (q.z > 0.182 && abs(q.x) < 0.07 && q.y > 1.42 && q.y < 1.502 && color.r > color.g * 2.2) {
          float talk = max(0.0, sin(uTime * 0.7 + seed * 3.0)) * abs(sin(uTime * 9.0 + seed));
          transformed.y = 1.49 + (q.y - 1.49) * (1.0 + talk * 1.4);
        }
      }`);
};

// ---------- Ombres de contact ----------
function shadows(parent) {
  const map = canvasMap(64, (g, s) => {
    const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, 'rgba(0,0,0,0.72)');
    grad.addColorStop(0.45, 'rgba(0,0,0,0.42)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material, 800);
  m.frustumCulled = false;
  m.renderOrder = 1;
  parent.add(m);
  let n = 0;
  return {
    mesh: m,
    begin() { n = 0; },
    add(x, y, z, w, d = w, ry = 0) {
      if (n < 800) place(m, n++, x, y + 0.105, z, w, 1, d, 0, ry);
    },
    end() {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------- Parapluies, bonnets et casquettes ----------
function outfits(parent) {
  const white = new THREE.Color(1, 1, 1);
  const pool = (geo, pair, capacity) => {
    const m = new THREE.InstancedMesh(geo, pair[settings.style], capacity);
    m.userData.pair = pair;
    m.frustumCulled = false;
    for (let i = 0; i < capacity; i++) m.setColorAt(i, white);
    m.count = 0;
    parent.add(m);
    return m;
  };
  const cloth = mat('#ffffff', { realColor: '#ffffff', rough: 0.6, side: THREE.DoubleSide });
  const metal = mat('#8d93a6', { rough: 0.3, metal: 0.7 });
  const canopy = new THREE.ConeGeometry(0.62, 0.25, 10, 1, true);
  const rod = new THREE.CylinderGeometry(0.013, 0.013, 1, 5).translate(0, -0.5, 0);
  const dome = (r, open) => new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI * open);
  const merged = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
  const beanie = merged([dome(0.236, 0.47).translate(0, 0.035, -0.008), new THREE.SphereGeometry(0.07, 8, 6).translate(0, 0.31, -0.01), new THREE.TorusGeometry(0.228, 0.026, 5, 16).rotateX(Math.PI / 2).translate(0, 0.055, -0.008)]);
  const cap = merged([dome(0.232, 0.4).translate(0, 0.045, 0), new THREE.BoxGeometry(0.2, 0.028, 0.17).translate(0, 0.145, 0.24)]);
  const pools = { canopy: pool(canopy, cloth, 420), rod: pool(rod, metal, 420), beanie: pool(beanie, cloth, 420), cap: pool(cap, cloth, 420) };
  const color = new THREE.Color();
  const add = (m, hue, x, y, z, sx, sy, sz, ry = 0, rz = 0) => {
    if (m.count >= m.instanceMatrix.count) return;
    place(m, m.count, x, y, z, sx, sy, sz, 0, ry, rz);
    m.setColorAt(m.count, color.set(hue));
    m.count++;
  };
  return {
    begin() { for (const m of Object.values(pools)) m.count = 0; },
    // Une tête en (x, y, z), de grosseur (kx, ky), tournée vers ry.
    dress(id, x, y, z, kx, ky, ry, weather) {
      const luck = hash(id), hue = HUES[Math.floor(hash(id + 7) * HUES.length)];
      if (weather.rain > 0.3 && luck < 0.62) {
        const open = Math.min(1, (weather.rain - 0.3) * 2);
        const sx = Math.cos(ry), sz = -Math.sin(ry);
        const ux = x + sx * 0.17 * kx, uz = z + sz * 0.17 * kx, top = y + 0.5 * ky;
        add(pools.canopy, hue, ux, top, uz, open * kx, ky, open * kx, ry);
        add(pools.rod, '#ffffff', ux, top + 0.14 * ky, uz, 1, 0.8 * ky, 1, ry);
      } else if (weather.snow > 0.4 && luck < 0.82) add(pools.beanie, hue, x, y, z, kx, ky, kx, ry);
      else if (weather.sunny && luck > 0.66) add(pools.cap, hue, x, y, z, kx, ky, kx, ry);
    },
    end() {
      for (const m of Object.values(pools)) {
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
      }
    },
  };
}

// ---------- La foule au loin ----------
function farCrowd(parent, world) {
  const parts = [
    new THREE.CapsuleGeometry(0.2, 0.5, 2, 7).translate(0, 1.05, 0),
    new THREE.SphereGeometry(0.17, 8, 6).translate(0, 1.6, 0),
    new THREE.CylinderGeometry(0.08, 0.07, 0.72, 5).translate(-0.1, 0.36, 0),
    new THREE.CylinderGeometry(0.08, 0.07, 0.72, 5).translate(0.1, 0.36, 0),
  ];
  const geo = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  const N = 620;
  const r = rng(505);
  const path = new Float32Array(N * 4);
  const spots = [];
  const samples = world.pathSamples;
  for (let i = 0; i < N; i++) {
    let x, z, a;
    if (i % 3) {
      const k = Math.floor(r() * (samples.length - 1));
      const p = samples[k], q = samples[k + 1];
      a = Math.atan2(q.x - p.x, q.z - p.z);
      if (p.distanceTo(q) > 6) a = r() * Math.PI * 2;
      x = p.x + (r() - 0.5) * 6;
      z = p.z + (r() - 0.5) * 6;
    } else {
      const t = r() * Math.PI * 2, d = PLAZA_RADIUS + 4 + r() * 108;
      x = Math.sin(t) * d;
      z = Math.cos(t) * d;
      a = r() * Math.PI * 2;
    }
    path.set([Math.sin(a), Math.cos(a), 1.5 + r() * 5, r() * 60], i * 4);
    spots.push([x, z, a, 0.86 + r() * 0.28]);
  }
  geo.setAttribute('path', new THREE.InstancedBufferAttribute(path, 4));
  const pair = patchPair(mat('#ffffff', { realColor: '#ffffff', rough: 0.85 }), 'lointain', vertexPatch('uniform float uTime;\nattribute vec4 path;', `
    {
      vec3 base = instanceMatrix[3].xyz;
      float L = path.z, size = length(instanceMatrix[0].xyz);
      float t = mod(uTime * 0.75 + path.w, L * 4.0);
      bool back = t > L * 2.0;
      float s = back ? L * 3.0 - t : t - L;
      vec3 here = vec3(base.x + path.x * s, 1.0, base.z + path.y * s);
      // Tout près, ils s'effacent : la place est aux vrais visiteurs.
      transformed *= smoothstep(46.0, 58.0, distance(here, cameraPosition));
      if (back) transformed.xz *= -1.0;
      transformed.y += abs(sin(uTime * 5.0 + path.w * 3.0)) * 0.045;
      transformed.z += s / size;
    }`, { uTime: U.time }));
  const m = new THREE.InstancedMesh(geo, pair[settings.style], N);
  m.userData.pair = pair;
  m.frustumCulled = false;
  const c = new THREE.Color();
  spots.forEach(([x, z, a, size], i) => {
    place(m, i, x, 0, z, size, size, size, 0, a);
    m.setColorAt(i, c.set(HUES[i % HUES.length]).multiplyScalar(0.62 + hash(i) * 0.4));
  });
  parent.add(m);
  return m;
}

// ---------- Les files d'attente ----------
function queues(parent, park, walk) {
  const list = [], solids = walk.solids;
  const still = group(parent), live = group(parent);
  const r = rng(606);
  const blocked = (x, z, k) => nearCycle(x, z, 0.4) || solids.some((s) => !s.ghost && (s.hw ? Math.abs(x - s.x) < s.hw + k && Math.abs(z - s.z) < s.hd + k : Math.hypot(x - s.x, z - s.z) < s.r + k));
  const flashMap = glowTexture();
  for (const ride of park.allRides) {
    if (!ride.spot || !ride.centre && !ride.id) continue;
    const from = ride.centre ?? new THREE.Vector3(0, 0, 0);
    const dx = ride.spot.x - from.x, dz = ride.spot.z - from.z, d = Math.hypot(dx, dz) || 1;
    const away = { x: dx / d, z: dz / d };
    let line = null;
    for (const side of [2.7, -2.7, 4, -4]) {
      const places = [];
      for (let i = 0; i < 5; i++) {
        const x = ride.spot.x + away.z * side + away.x * i * 0.95, z = ride.spot.z - away.x * side + away.z * i * 0.95;
        if (blocked(x, z, 0.35)) break;
        places.push({ x, z });
      }
      if (places.length >= 3) {
        line = { places, side };
        break;
      }
    }
    if (!line) continue;
    const ry = Math.atan2(-away.x, -away.z);
    const people = line.places.map((p, i) => new Visitor(live).stand(p.x + (r() - 0.5) * 0.2, p.z + (r() - 0.5) * 0.2, ry + (r() - 0.5) * (i % 2 ? 1.6 : 0.3), 'watch'));
    // Des potelets et un cordon le long de la file.
    const edge = Math.sign(line.side) * 0.75;
    let last = null;
    for (let i = 0; i < line.places.length; i += 2) {
      const x = line.places[i].x + away.z * edge, z = line.places[i].z - away.x * edge;
      if (blocked(x, z, 0.05)) { last = null; continue; }
      put(still, cyl(0.035, 0.05, 0.95, 8), paint('#c9a24a', { rough: 0.25, metal: 0.8 }), [x, 0.48, z]);
      put(still, ball(0.07), paint('#c9a24a', { rough: 0.25, metal: 0.8 }), [x, 0.98, z]);
      solids.push({ x, z, r: 0.1, h: 1 });
      if (last) beam(still, [last[0], 0.86, last[1]], [x, 0.86, z], 0.028, paint('#a3284f', { rough: 0.8 }), 5);
      last = [x, z];
    }
    // La photographe de la file.
    const photographer = people[people.length - 1];
    const camera = new THREE.Group();
    photographer.group.add(camera);
    camera.position.set(0, 1.47, 0.34);
    put(camera, box(0.2, 0.13, 0.08, 0.02), paint('#1c1a22', { rough: 0.4 }), [0, 0, 0]);
    put(camera, cyl(0.04, 0.045, 0.06, 10).rotateX(Math.PI / 2), paint('#9fdcff', { rough: 0.05, metal: 0.6 }), [0, 0, 0.06]);
    bake(camera, { cast: false });
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashMap, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    flash.position.set(0.07, 0.07, 0.1);
    flash.visible = false;
    camera.add(flash);
    list.push({ people, photographer, flash, next: 2 + r() * 6, x: ride.spot.x, z: ride.spot.z });
  }
  bake(still);
  return list;
}

export class People {
  constructor({ scene, world, park, walk, everyone }) {
    Object.assign(this, { park, walk, everyone });
    this.group = new THREE.Group();
    scene.add(this.group);
    this.shadows = shadows(this.group);
    this.outfits = outfits(this.group);
    this.queues = queues(this.group, park, walk);
    this.far = farCrowd(this.group, world);
    const vendor = everyone.find((v) => v.body.children[0]?.userData.pair);
    if (vendor) patchPair(vendor.body.children[0].userData.pair, 'visage', visitorFace);
    const face = park.folk?.parts?.face?.userData.pair;
    if (face) patchPair(face, 'visage-scene', folkFace);
    applyStyle(this.group);
  }

  // Un courant d'air sur les personnages : celui de la course, plus le vent du moment.
  breeze(dt, walkers) {
    for (const walk of walkers) {
      const hero = walk.hero?.rider;
      if (hero?.flow) hero.flow.value = toward(hero.flow.value, Math.min(1.25, walk.speed / 7.5) + U.wind.value * 0.22, dt * 2.5);
    }
    for (const guest of this.park.guests) {
      const body = guest.rider?.body;
      if (body?.flow) body.flow.value = guest.riding ? 0.42 + U.wind.value * 0.5 : 0;
    }
  }

  update(dt, { time, walkers, weather, night }) {
    this.breeze(dt, walkers);
    const park = this.park, who = park.guests[0].who;
    const state = { rain: weather.rain, snow: weather.snow, sunny: weather.cover < 0.3 && night < 0.3 };
    for (const q of this.queues) {
      const far = Math.hypot(q.x - who.x, q.z - who.z) > 75;
      for (const v of q.people) v.update(dt, time, who, park.crowd);
      if (far) continue;
      // Elle tient l'appareil devant son visage.
      q.photographer.arms.forEach((arm, i) => arm.rotation.set(-1.75, 0, (i ? -1 : 1) * 0.3));
      q.next -= dt;
      q.flash.visible = q.next < 0;
      if (q.next < 0) q.flash.scale.setScalar(1.8 * Math.max(0, 1 + q.next / 0.16));
      if (q.next < -0.16) q.next = 3.5 + Math.random() * 6;
    }

    const shade = this.shadows, outfit = this.outfits;
    shade.begin();
    outfit.begin();
    let id = 0;
    for (const s of park.folk?.scenes ?? []) {
      if (!s.visible) { id += s.people.length; continue; }
      for (const p of s.people) {
        id++;
        shade.add(p.at.x, 0, p.at.z, 0.78 * p.h * p.w);
        const ky = p.head * p.h, kx = ky * Math.sqrt(p.w);
        outfit.dress(id, p.at.x, p.at.y + (1.36 + 0.2 * p.head) * p.h, p.at.z, kx, ky, p.ry, state);
      }
    }
    for (const v of this.everyone) {
      id++;
      const g = v.group;
      if (!g.visible) continue;
      const e = g.matrixWorld.elements;
      const x = e[12], y = e[13], z = e[14];
      const size = Math.hypot(e[0], e[1], e[2]);
      if (y > 0.75) continue; // sur un manège ou une estrade
      if (Math.hypot(x - who.x, z - who.z) > 80) continue;
      shade.add(x, Math.max(0, y), z, 0.82 * size);
      outfit.dress(id, x, y + 1.56 * size, z, size, size, Math.atan2(e[8], e[10]), state);
    }
    for (const walk of walkers) {
      if (!walk.hero.group.visible || walk.onGround === false || walk.pos.y > 0.9) continue;
      const k = walk.hero.id;
      const [w, d] = k === 'cheval' ? [1.2, 2.5] : k === 'auto' ? [1.7, 2.5] : k === 'velo' || k === 'scooter' ? [0.8, 1.9] : k === 'trott' || k === 'skate' ? [0.7, 1.3] : [0.85, 0.85];
      shade.add(walk.pos.x, walk.pos.y, walk.pos.z, w, d, walk.facing);
    }
    shade.end();
    outfit.end();
  }
}
