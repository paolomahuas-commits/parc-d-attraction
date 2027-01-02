// La nature et les bêtes : arbres et herbes sous le vent (12), feuilles et pétales soulevés (13),
// oiseaux qui s'envolent (14), chiens, chats et pigeons (15), fontaines qui dansent (17).
import { THREE, U, rng, patch, patchPair, vertexPatch, place, toward, smooth } from './common.js';
import { mat, mergeGeometries, settings, applyStyle } from '../core.js';
import { paint, box, cyl, ball, cone, put, group, bake } from '../park/kit.js';
import { PLAZA_RADIUS, LAGOON, nearCycle } from '../layout.js';
import { sound } from '../audio.js';

// ---------- Le vent ----------
const bend = (amount, from, to) => vertexPatch('uniform float uTime, uWind;', `
  {
    #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17;
    #else
      float ph = 0.0;
    #endif
    float free = smoothstep(${from.toFixed(2)}, ${to.toFixed(2)}, transformed.y);
    float gust = 0.55 + 0.45 * sin(uTime * 0.43 + ph * 0.3);
    float push = (sin(uTime * 1.5 + ph) + sin(uTime * 3.7 + ph * 2.1 + transformed.x * 2.0) * 0.35) * uWind * gust;
    transformed.x += (push + uWind * 0.6) * free * ${amount.toFixed(3)};
    transformed.z += cos(uTime * 1.2 + ph + transformed.z) * uWind * free * ${(amount * 0.7).toFixed(3)};
  }`, { uTime: U.time, uWind: U.wind });

function sway(world) {
  for (const { mesh: m } of world.treeMeshes) {
    const pair = m.userData.pair;
    const list = pair ? [pair.toon, pair.real] : [m.material];
    const crown = !pair ? m.material.alphaTest > 0 : m.geometry.parameters?.radiusTop === undefined;
    // Les couronnes dansent, les troncs restent plantés.
    if (crown) for (const material of list) patch(material, 'vent', bend(0.34, 1.4, 5.2));
  }
  for (const o of world.group.children) {
    if (o.isInstancedMesh && o.userData.detail && o.userData.realOnly) patch(o.material, 'vent', bend(0.22, 0.0, 0.42));
  }
}

// ---------- Feuilles et pétales au sol ----------
function leaves(parent, world) {
  const N = 1300;
  const r = rng(808);
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.11);
  shape.quadraticCurveTo(0.085, -0.02, 0, 0.11);
  shape.quadraticCurveTo(-0.085, -0.02, 0, -0.11);
  const geo = new THREE.ShapeGeometry(shape, 5).rotateX(-Math.PI / 2);
  const pair = mat('#ffffff', { realColor: '#e8e0d8', rough: 0.9, side: THREE.DoubleSide });
  const m = new THREE.InstancedMesh(geo, pair[settings.style], N);
  m.userData.pair = pair;
  m.frustumCulled = false;
  const colors = ['#d9822b', '#c4542c', '#e3b23c', '#8aa83a', '#ffc2dd', '#ff9ac4', '#b5651d'];
  const c = new THREE.Color();
  const items = [];
  const samples = world.pathSamples;
  for (let i = 0; i < N; i++) {
    let x, z;
    if (i % 2 && world.treeSpots.length) {
      const t = world.treeSpots[Math.floor(r() * world.treeSpots.length)];
      x = t.x + (r() - 0.5) * 5;
      z = t.z + (r() - 0.5) * 5;
    } else if (i % 7 === 0) {
      const a = r() * Math.PI * 2, d = 4 + Math.sqrt(r()) * (PLAZA_RADIUS - 4);
      x = Math.sin(a) * d;
      z = Math.cos(a) * d;
    } else {
      const p = samples[Math.floor(r() * samples.length)];
      x = p.x + (r() - 0.5) * 5.4;
      z = p.z + (r() - 0.5) * 5.4;
    }
    const it = { x, y: 0.1, z, ry: r() * 6.3, rx: 0, rz: 0, s: 0.7 + r() * 0.7, vx: 0, vy: 0, vz: 0, up: false };
    items.push(it);
    place(m, i, x, it.y, z, it.s, it.s, it.s, 0, it.ry);
    m.setColorAt(i, c.set(colors[Math.floor(r() * colors.length)]));
  }
  // Une grille pour ne regarder que les feuilles voisines.
  const CELL = 3, grid = new Map();
  const key = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const filed = (i) => {
    const k = key(items[i].x, items[i].z);
    if (!grid.has(k)) grid.set(k, new Set());
    grid.get(k).add(i);
    items[i].cell = k;
  };
  items.forEach((_, i) => filed(i));
  const flying = new Set();
  parent.add(m);
  return (dt, time, walkers) => {
    for (const walk of walkers) {
      const speed = Math.hypot(walk.vel.x, walk.vel.z);
      if (speed < 1.2) continue;
      const reach = walk.hero.id === 'walk' ? 0.9 : 1.6;
      for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
        for (const i of grid.get(key(walk.pos.x + ix * CELL, walk.pos.z + iz * CELL)) ?? []) {
          const it = items[i];
          if (it.up || (it.x - walk.pos.x) ** 2 + (it.z - walk.pos.z) ** 2 > reach * reach) continue;
          it.up = true;
          const k = Math.min(1, speed / 9);
          it.vx = walk.vel.x * (0.25 + Math.random() * 0.45) + (Math.random() - 0.5) * 2.6;
          it.vz = walk.vel.z * (0.25 + Math.random() * 0.45) + (Math.random() - 0.5) * 2.6;
          it.vy = 1 + Math.random() * 2 + k * 2.2;
          flying.add(i);
        }
      }
    }
    if (!flying.size) return;
    for (const i of flying) {
      const it = items[i];
      it.vy -= 3.6 * dt;
      const damp = Math.max(0, 1 - 1.6 * dt);
      it.vx = it.vx * damp + Math.sin(time * 5 + i) * dt * 1.8 + U.wind.value * dt * 1.4;
      it.vz = it.vz * damp + Math.cos(time * 4 + i) * dt * 1.8;
      it.vy = Math.max(it.vy, -1.1);
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.z += it.vz * dt;
      it.rx += dt * 7;
      it.rz += dt * 5;
      it.ry += dt * 3;
      if (it.y <= 0.1) {
        it.y = 0.1;
        it.rx = it.rz = 0;
        it.up = false;
        flying.delete(i);
        grid.get(it.cell)?.delete(i);
        filed(i);
      }
      place(m, i, it.x, it.y, it.z, it.s, it.s, it.s, it.rx, it.ry, it.rz);
    }
    m.instanceMatrix.needsUpdate = true;
  };
}

// ---------- Les oiseaux et les pigeons ----------
function birds(parent, walk) {
  const tint = (g, color) => {
    const flat = g.index ? g.toNonIndexed() : g;
    const c = new THREE.Color(color), a = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    flat.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return flat;
  };
  const body = mergeGeometries([
    tint(new THREE.SphereGeometry(0.11, 10, 8).scale(1, 0.92, 1.45), '#9aa3b4'),
    tint(new THREE.SphereGeometry(0.068, 9, 7).translate(0, 0.11, 0.14), '#6f7890'),
    tint(new THREE.ConeGeometry(0.022, 0.07, 6).rotateX(Math.PI / 2).translate(0, 0.1, 0.23), '#f0a030'),
    tint(new THREE.ConeGeometry(0.07, 0.2, 5).rotateX(-Math.PI / 2).scale(1, 0.35, 1).translate(0, 0.02, -0.23), '#5a6278'),
    tint(new THREE.SphereGeometry(0.012, 5, 4).translate(0.048, 0.13, 0.17), '#1c1a22'),
    tint(new THREE.SphereGeometry(0.012, 5, 4).translate(-0.048, 0.13, 0.17), '#1c1a22'),
    tint(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 4).translate(0.04, -0.12, 0), '#e0705a'),
    tint(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 4).translate(-0.04, -0.12, 0), '#e0705a'),
  ]);
  const wing = tint(new THREE.SphereGeometry(0.1, 8, 6).scale(1.5, 0.14, 0.75).translate(0.13, 0, 0), '#77809a');
  const pair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.75 });
  const flocks = [[8, 8], [-9, 6], [3, -17], [17, 12], [-20, -4], [5, -44], [-4, -79], [-44, 26], [38, 30], [62, 8], [-60, -30], [30, -52]];
  const r = rng(909);
  const list = [];
  flocks.forEach(([x, z], f) => {
    for (let i = 0; i < 6; i++) list.push({ flock: f, hx: x + (r() - 0.5) * 3.4, hz: z + (r() - 0.5) * 3.4, x: 0, y: 0.165, z: 0, ry: r() * 6.3, t: r() * 9, state: 'sol' });
  });
  for (const b of list) (b.x = b.hx), (b.z = b.hz);
  const make = (geo) => {
    const m = new THREE.InstancedMesh(geo, pair[settings.style], list.length);
    m.userData.pair = pair;
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };
  const bodies = make(body), left = make(wing), right = make(wing.clone().applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)));
  // Le miroir retourne les faces : on remet les triangles dans le bon sens.
  for (const name of ['position', 'normal', 'color']) {
    const a = right.geometry.attributes[name];
    for (let t = 0; t < a.count; t += 3) {
      for (let k = 0; k < 3; k++) {
        const u = a.array[(t + 1) * 3 + k];
        a.array[(t + 1) * 3 + k] = a.array[(t + 2) * 3 + k];
        a.array[(t + 2) * 3 + k] = u;
      }
    }
  }
  const timers = new Array(flocks.length).fill(0);
  const write = (i, b, flap, fold) => {
    place(bodies, i, b.x, b.y, b.z, 1, 1, 1, b.state === 'sol' ? b.peck : -0.12, b.ry);
    const sx = Math.cos(b.ry), sz = -Math.sin(b.ry);
    for (const [m, s] of [[left, 1], [right, -1]]) {
      place(m, i, b.x + sx * s * 0.07, b.y + 0.03, b.z + sz * s * 0.07, fold, 1, 1, 0, b.ry, s * flap);
    }
  };
  return (dt, time, walkers) => {
    flocks.forEach(([x, z], f) => {
      timers[f] -= dt;
      for (const walk of walkers) {
        const speed = Math.hypot(walk.vel.x, walk.vel.z);
        if (timers[f] > 0 || speed < 0.8 || (walk.pos.x - x) ** 2 + (walk.pos.z - z) ** 2 > 30) continue;
        // L'envol !
        timers[f] = 9 + Math.random() * 6;
        sound.hiss?.(0.35, { freq: 1400, q: 0.6, gain: 0.12 });
        for (const b of list) {
          if (b.flock !== f) continue;
          const a = Math.atan2(b.x - walk.pos.x, b.z - walk.pos.z) + (Math.random() - 0.5) * 1.1;
          b.state = 'vol';
          b.vx = Math.sin(a) * (3 + Math.random() * 3);
          b.vz = Math.cos(a) * (3 + Math.random() * 3);
          b.vy = 2.6 + Math.random() * 1.8;
          b.turn = (Math.random() - 0.5) * 1.4;
        }
      }
    });
    list.forEach((b, i) => {
      b.t += dt;
      if (b.state === 'sol') {
        // Il picore et fait quelques pas.
        b.peck = Math.max(0, Math.sin(b.t * 2.3)) ** 6 * 0.9;
        if (Math.sin(b.t * 0.55) > 0.5) {
          const nx = b.x + Math.sin(b.ry) * dt * 0.32, nz = b.z + Math.cos(b.ry) * dt * 0.32;
          if (Math.hypot(nx - b.hx, nz - b.hz) < 2.2) (b.x = nx), (b.z = nz);
          else b.ry += Math.PI * dt * 1.5;
        } else b.ry += Math.sin(b.t * 1.7) * dt * 0.7;
        write(i, b, -0.14, 0.4);
        return;
      }
      if (b.state === 'vol') {
        // Il monte et tourne ; le moment venu, il redescend vers son coin.
        const a = b.turn * dt, c = Math.cos(a), s = Math.sin(a);
        [b.vx, b.vz] = [b.vx * c + b.vz * s, -b.vx * s + b.vz * c];
        b.vy = toward(b.vy, b.y > 9 ? 0 : b.vy, dt * 2.4);
        if (timers[b.flock] < 4.5) b.state = 'retour';
      }
      if (b.state === 'retour') {
        const dx = b.hx - b.x, dy = 0.165 - b.y, dz = b.hz - b.z, d = Math.hypot(dx, dy, dz);
        if (d < 0.25) {
          Object.assign(b, { state: 'sol', x: b.hx, y: 0.165, z: b.hz });
          write(i, b, -0.14, 0.4);
          return;
        }
        const pace = Math.min(8, 1.2 + d);
        b.vx = toward(b.vx, (dx / d) * pace, dt * 9);
        b.vy = toward(b.vy, (dy / d) * pace, dt * 9);
        b.vz = toward(b.vz, (dz / d) * pace, dt * 9);
      }
      b.x += b.vx * dt;
      b.y = Math.max(0.165, b.y + b.vy * dt);
      b.z += b.vz * dt;
      b.ry = Math.atan2(b.vx, b.vz);
      write(i, b, Math.sin(b.t * 24 + i) * 0.95, 1.15);
    });
    for (const m of [bodies, left, right]) m.instanceMatrix.needsUpdate = true;
  };
}

// ---------- Chiens et chats ----------
function animal(parent, kind, coat, patchColor) {
  const root = group(parent);
  const body = group(root);
  const fur = paint(coat, { rough: 0.95 }), spot = paint(patchColor, { rough: 0.95 }), dark = paint('#1c1a22', { rough: 0.3 });
  const blob = (g, pair, x, y, z, sx, sy = sx, sz = sx, rx = 0, rz = 0) => put(g, ball(1, 12, 9), pair, [x, y, z], [rx, 0, rz], [sx, sy, sz]);
  const dog = kind === 'chien';
  const h = dog ? 0.36 : 0.22;
  blob(body, fur, 0, h + 0.12, -0.02, dog ? 0.16 : 0.105, dog ? 0.16 : 0.105, dog ? 0.3 : 0.21);
  blob(body, spot, 0, h + 0.1, 0.17, dog ? 0.13 : 0.085, dog ? 0.14 : 0.095, dog ? 0.13 : 0.09);
  const head = group(root, 0, h + (dog ? 0.33 : 0.27), dog ? 0.3 : 0.2);
  const hs = dog ? 1 : 0.72;
  blob(head, fur, 0, 0, 0, 0.125 * hs);
  blob(head, spot, 0, -0.04 * hs, 0.11 * hs, 0.065 * hs, 0.055 * hs, (dog ? 0.09 : 0.045) * hs);
  put(head, ball(0.025 * hs), dark, [0, -0.012 * hs, (dog ? 0.2 : 0.155) * hs]);
  for (const s of [-1, 1]) {
    put(head, ball(0.019 * hs), dark, [s * 0.055 * hs, 0.035 * hs, 0.108 * hs]);
    if (dog) blob(head, spot, s * 0.12, -0.01, -0.01, 0.04, 0.11, 0.065, 0, s * 0.45);
    else put(head, cone(0.04, 0.09, 4), fur, [s * 0.058, 0.098, -0.005], [0, 0, -s * 0.2]);
  }
  bake(head, { cast: false });
  bake(body);
  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const pivot = group(root, x * (dog ? 0.095 : 0.062), h + 0.06, z * (dog ? 0.19 : 0.13));
    put(pivot, cyl(dog ? 0.042 : 0.026, dog ? 0.034 : 0.022, h + 0.06, 7), fur, [0, -(h + 0.06) / 2, 0]);
    blob(pivot, spot, 0, -h - 0.045, 0.02, dog ? 0.048 : 0.031, 0.026, dog ? 0.062 : 0.04);
    legs.push(pivot);
  }
  const tail = group(root, 0, h + (dog ? 0.2 : 0.15), dog ? -0.29 : -0.2);
  if (dog) put(tail, cyl(0.022, 0.042, 0.28, 7), fur, [0, 0.1, -0.07], [-0.65, 0, 0]);
  else {
    put(tail, cyl(0.022, 0.028, 0.2, 7), fur, [0, 0.07, -0.07], [-0.85, 0, 0]);
    put(tail, cyl(0.016, 0.022, 0.2, 7), spot, [0, 0.23, -0.13], [-0.12, 0, 0]);
  }
  for (const part of [...legs, tail]) bake(part, { cast: false });
  return { root, head, legs, tail, dog };
}

function pets(parent, world, walk) {
  const coats = [['chien', '#c9904e', '#f6e6c8'], ['chien', '#3a3038', '#f4f1ea'], ['chien', '#f4efe4', '#c9772e'], ['chien', '#7a4c32', '#e8c090'],
    ['chat', '#e8913c', '#fff0d8'], ['chat', '#35303c', '#f4f1ea'], ['chat', '#9a9aa6', '#e8e8ee'], ['chat', '#f4efe8', '#d8a060']];
  const lanes = [[0, 1, 2], [8], [12], [13], [3], [4], [14, 15], [1]];
  const list = coats.map(([kind, coat, patchColor], i) => {
    const a = animal(parent, kind, coat, patchColor);
    const route = world.routes[lanes[i][0] % world.routes.length];
    const curve = new THREE.CatmullRomCurve3(route.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    a.root.scale.setScalar(kind === 'chien' ? 1.12 : 1);
    return { ...a, curve, length: curve.getLength(), u: (i * 0.37) % 1, way: i % 2 ? 1 : -1, t: i * 2.1, offset: i % 2 ? 1.3 : -1.3, ox: 0, oz: 0, gait: 0, rest: 0, barked: 0 };
  });
  const p = new THREE.Vector3(), tangent = new THREE.Vector3();
  return (dt, time, walkers, who) => {
    for (const a of list) {
      a.t += dt;
      a.curve.getPointAt(a.u, p);
      a.curve.getTangentAt(a.u, tangent);
      let x = p.x - tangent.z * a.offset + a.ox, z = p.z + tangent.x * a.offset + a.oz;
      const far = Math.hypot(x - who.x, z - who.z) > 45;
      a.root.visible = !far;
      // Les chats s'arrêtent souvent ; les chiens trottent.
      const resting = !a.dog && Math.sin(a.t * 0.21) > 0.15;
      let near = null, nd = 2.3;
      for (const w of walkers) {
        const d = Math.hypot(w.pos.x - x, w.pos.z - z);
        if (d < nd) (nd = d), (near = w);
      }
      let speed = resting ? 0 : a.dog ? 1.15 : 0.6;
      if (near) {
        // Ils s'écartent : on ne leur marche jamais dessus.
        const ax = x - near.pos.x, az = z - near.pos.z, d = Math.hypot(ax, az) || 1;
        a.ox += (ax / d) * (2.3 - nd) * dt * 4;
        a.oz += (az / d) * (2.3 - nd) * dt * 4;
        speed = a.dog ? 0 : 2.4;
        if (a.dog && a.t - a.barked > 5) {
          a.barked = a.t;
          sound.tone?.(520, 0.07, { type: 'square', gain: 0.04 });
          sound.tone?.(430, 0.09, { type: 'square', gain: 0.04, delay: 0.14 });
        }
      } else {
        a.ox *= Math.max(0, 1 - dt * 0.35);
        a.oz *= Math.max(0, 1 - dt * 0.35);
      }
      a.u += (a.way * speed * dt) / a.length;
      if (a.u > 1 || a.u < 0) (a.way = -a.way), (a.u = Math.max(0, Math.min(1, a.u)));
      if (far) continue;
      a.gait += dt * speed * (a.dog ? 7.5 : 9);
      const sit = resting && !near;
      a.root.position.set(x, sit ? -0.03 : Math.abs(Math.sin(a.gait)) * 0.02, z);
      const goal = near && a.dog ? Math.atan2(near.pos.x - x, near.pos.z - z) : Math.atan2(tangent.x * a.way, tangent.z * a.way);
      const turn = goal - a.root.rotation.y;
      a.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6);
      a.legs.forEach((leg, i) => {
        const swing = speed ? Math.sin(a.gait + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 : 0;
        leg.rotation.x = sit && i > 1 ? -1.35 : swing;
      });
      a.head.rotation.x = near ? -0.25 : Math.sin(a.t * 0.8) * 0.12;
      a.head.rotation.y = sit ? Math.sin(a.t * 0.5) * 0.7 : 0;
      a.tail.rotation.z = Math.sin(a.t * (a.dog ? (near ? 18 : 9) : 1.7)) * (a.dog ? 0.55 : 0.3);
    }
  };
}

// ---------- Les fontaines qui dansent ----------
function waterShow(parent, jets, perJet, size) {
  const n = jets.length * perJet;
  const base = new Float32Array(n * 3), shoot = new Float32Array(n * 4), info = new Float32Array(n * 3);
  const r = rng(n);
  jets.forEach((j, a) => {
    for (let i = 0; i < perJet; i++) {
      const k = a * perJet + i;
      base.set([j.x, j.y, j.z], k * 3);
      shoot.set([j.dx + (r() - 0.5) * j.spread, j.dz + (r() - 0.5) * j.spread, j.h * (0.93 + r() * 0.1), (i + r()) / perJet], k * 4);
      info.set([j.ring, j.angle, a % 2], k * 3);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base, 3));
  geo.setAttribute('shoot', new THREE.BufferAttribute(shoot, 4));
  geo.setAttribute('info', new THREE.BufferAttribute(info, 3));
  const uniforms = { uTime: U.time, uStep: U.step, uDusk: U.dusk, scale: { value: 600 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 shoot;
      attribute vec3 info;
      uniform float uTime, uStep, uDusk, scale;
      varying vec3 vColor;
      varying vec3 vForm; // direction de la goutte à l'écran, et sa nature (1 : brume)
      varying float vAlpha;
      vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
      // Huit tableaux qui s'enchaînent : la hauteur des jets, et de combien ils se penchent.
      vec2 dance(float show, float ring, float angle, float odd) {
        float t = uTime;
        if (show < 0.5) return vec2(0.6 + 0.4 * sin(t * 2.0 - angle * 2.0 - ring), 1.0);
        if (show < 1.5) return vec2(0.18 + 0.82 * smoothstep(-0.3, 0.3, sin(t * 2.4 + odd * 3.14159)), 1.0);
        if (show < 2.5) return vec2(0.3 + 0.7 * pow(abs(sin(t * 1.25 + ring * 1.1)), 2.0), 1.0);
        if (show < 3.5) return vec2(0.35 + 0.65 * (1.0 - fract(uStep / 4.0)), 1.0);
        if (show < 4.5) return vec2(0.25 + 0.75 * pow(0.5 + 0.5 * sin(angle * 3.0 + ring * 1.4 - t * 2.2), 2.0), 1.5);
        if (show < 5.5) return vec2(0.8, 2.4 * sin(t * 1.5 + ring * 0.8));
        if (show < 6.5) return vec2(0.45 + 0.55 * smoothstep(0.1, 0.9, fract(t * 0.35 - ring * 0.25)), -0.6);
        return vec2(0.85 + 0.35 * step(0.55, fract(t * 1.9 + odd * 0.5 + ring * 0.25)), 1.3);
      }
      void main() {
        float ring = info.x, angle = info.y, odd = info.z;
        float beat = uTime / 11.0, show = mod(floor(beat), 8.0);
        vec2 m = mix(dance(mod(show + 7.0, 8.0), ring, angle, odd), dance(show, ring, angle, odd), smoothstep(0.0, 0.12, fract(beat)));
        float h = shoot.z * m.x, pace = 0.95 / sqrt(max(1.0, shoot.z * 0.35));
        float life = fract(uTime * pace + shoot.w), mist = step(0.9, fract(shoot.w * 91.7));
        vec3 p = position;
        p.xz += shoot.xy * life * m.y * (1.0 + mist * 0.6);
        p.y += 4.0 * h * life * (1.0 - life * 0.93);
        vec3 q = p + vec3(shoot.x * m.y, 4.0 * h * (1.0 - life * 1.86), shoot.y * m.y) * 0.02;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vec4 ahead = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
        vec2 way = ahead.xy / ahead.w - gl_Position.xy / gl_Position.w;
        vForm = vec3(normalize(way + vec2(0.0, 0.00001)), mist);
        gl_PointSize = clamp(${size.toFixed(3)} * mix(0.75 + life * 0.5, 3.6, mist) * scale / -mv.z, 1.6, mix(46.0, 120.0, mist));
        vec3 night = hue(fract(uTime * 0.045 + ring * 0.17 + angle * 0.08 + odd * 0.04));
        float lit = smoothstep(0.25, 0.8, uDusk);
        vColor = mix(mix(vec3(0.97, 0.995, 1.0), vec3(0.74, 0.92, 1.0), life * 0.7), night * 1.7 + 0.16, lit * (1.0 - life * 0.3));
        vAlpha = mist > 0.5 ? 0.07 * (1.0 - life) * smoothstep(0.0, 0.15, life) : (1.0 - life * 0.45) * (0.82 + lit * 0.15);
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying vec3 vForm;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        c.y = -c.y;
        // Une goutte étirée dans le sens de sa course, au bord net ; la brume reste ronde et douce.
        float along = dot(c, vForm.xy), over = dot(c, vec2(-vForm.y, vForm.x));
        float d = vForm.z > 0.5 ? length(c) : length(vec2(along * 1.02, over * (2.7 + along * 0.9)));
        float a = (1.0 - smoothstep(vForm.z > 0.5 ? 0.0 : 0.68, 1.0, d)) * vAlpha;
        if (a < 0.01) discard;
        float shine = vForm.z > 0.5 ? 0.0 : smoothstep(0.5, 0.0, length(vec2(along - 0.2, over * 3.4)));
        gl_FragColor = vec4(vColor + shine * 0.25, a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  parent.add(points);
  return { points, uniforms };
}

function fountains(parent) {
  const lagoon = [{ x: LAGOON.x, y: 0.2, z: LAGOON.z, dx: 0, dz: 0, h: 21, spread: 1.2, ring: 0, angle: 0 }];
  // Trois couronnes, et de grandes arches qui se rejoignent vers le milieu.
  [[5, 10, 13, -0.8], [11, 20, 8.5, -2.4], [18, 36, 5, 3.2], [18.6, 12, 9.5, -10]].forEach(([radius, count, h, lean], ring) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      lagoon.push({ x: LAGOON.x + Math.cos(a) * radius, y: 0.2, z: LAGOON.z + Math.sin(a) * radius, dx: Math.cos(a) * lean, dz: Math.sin(a) * lean, h, spread: 0.45, ring: ring + 1, angle: a });
    }
  });
  const midway = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return { x: Math.cos(a) * 2.45, y: 0.72, z: -55.75 + Math.sin(a) * 2.45, dx: -Math.cos(a) * 1.7, dz: -Math.sin(a) * 1.7, h: 2.3, spread: 0.12, ring: 1, angle: a };
  });
  return [waterShow(parent, lagoon, 230, 0.36), waterShow(parent, midway, 90, 0.1)];
}

export class Life {
  constructor({ scene, world, walk }) {
    this.group = new THREE.Group();
    scene.add(this.group);
    sway(world);
    this.leaves = leaves(this.group, world);
    this.birds = birds(this.group, walk);
    this.pets = pets(this.group, world, walk);
    this.shows = fountains(this.group);
    applyStyle(this.group);
  }

  update(dt, { time, walkers }) {
    this.leaves(dt, time, walkers);
    this.birds(dt, time, walkers);
    if (walkers.length) this.pets(dt, time, walkers, walkers[0].pos);
  }

  before(camera, height) {
    for (const s of this.shows) s.uniforms.scale.value = height;
    // La grande fontaine du lagon ne se dessine que d'assez près.
    this.shows[0].points.visible = Math.hypot(camera.position.x - LAGOON.x, camera.position.z - LAGOON.z) < 260;
    this.shows[1].points.visible = Math.hypot(camera.position.x, camera.position.z + 55) < 90;
  }
}
