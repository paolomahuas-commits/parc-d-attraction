// La balade en barque : cerisiers, grotte de cristal, lac aux lanternes, jardin des lucioles.
import { THREE, RoundedBoxGeometry, mergeGeometries, mat, mesh, instanced, setInstance, rng, rocky, noise3, canvasTexture, settings } from './core.js';
import { RIVER_POINTS, RIVER_ZONES, nearCycle } from './layout.js';
import { ribbon, water, worldUV, waterUniforms } from './world.js';
import { BOATS } from './boats/boats.js';
import { grain } from './effects.js';
import { canopy, foliage, bark } from './arbres.js';

const UP = new THREE.Vector3(0, 1, 0);

export function riverCurve() {
  const c = new THREE.CatmullRomCurve3(RIVER_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
  c.arcLengthDivisions = 800;
  return c;
}

export class Balade {
  constructor(scene, curve) {
    this.curve = curve;
    this.length = curve.getLength();
    this.u = 0.05;
    this.speed = 1; // allure de la barque, réglable
    this.group = new THREE.Group();
    scene.add(this.group);
    this.tmpP = new THREE.Vector3();
    this.tmpT = new THREE.Vector3();
    this.solids = [];
    this.buildRiver();
    this.buildBoat();
    this.buildCherries();
    this.buildCave();
    this.buildLanterns();
    this.buildGarden();
  }

  // Point sur la rivière, décalé de « off » mètres vers la gauche.
  side(u, off, y = 0, out = new THREE.Vector3()) {
    const uu = ((u % 1) + 1) % 1;
    this.curve.getPointAt(uu, out);
    this.curve.getTangentAt(uu, this.tmpT);
    const t = this.tmpT;
    const l = Math.hypot(t.x, t.z);
    out.x += (t.z / l) * off;
    out.z -= (t.x / l) * off;
    out.y = y;
    return out;
  }

  buildRiver() {
    mesh(ribbon(this.curve, 420, -5, 5, 0.075, 14), water(), { parent: this.group, cast: false });
    const bank = mat('#f2d9ff', { realColor: '#8a8378', rough: 0.9 });
    mesh(ribbon(this.curve, 420, -6.3, -4.9, 0.11, 6), bank, { parent: this.group, cast: false });
    mesh(ribbon(this.curve, 420, 4.9, 6.3, 0.11, 6), bank, { parent: this.group, cast: false });
    const r = rng(41);
    const n = 320;
    const stones = instanced(rocky(new THREE.IcosahedronGeometry(1, 2), 0.5, 1.7), mat('#c5b6ea', { realColor: '#77716a', rough: 0.95 }), n, { parent: this.group });
    const p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      this.side(i / n, (i % 2 ? 1 : -1) * (5.5 + r() * 0.9), 0, p);
      const s = 0.25 + r() * r() * 0.8;
      setInstance(stones, i, p.x, s * 0.3, p.z, s, s * 0.7, s, 0, r() * 6, 0);
    }
    const lake = this.curve.getPointAt(0.695);
    this.lake = lake;
    const disc = new THREE.CircleGeometry(19, 72).rotateX(-Math.PI / 2).translate(lake.x, 0.085, lake.z);
    mesh(worldUV(disc, 14), water(), { parent: this.group, cast: false });
    mesh(new THREE.TorusGeometry(19, 0.7, 8, 90).rotateX(Math.PI / 2).scale(1, 0.35, 1), bank, { parent: this.group, pos: [lake.x, 0.02, lake.z], cast: false });

    const dock = new THREE.Group();
    this.side(0.035, 7.6, 0, dock.position);
    this.curve.getTangentAt(0.035, this.tmpT);
    dock.rotation.y = Math.atan2(this.tmpT.x, this.tmpT.z);
    this.group.add(dock);
    const wood = mat('#e8a866', { realColor: '#6f5238', rough: 0.9 });
    for (let i = 0; i < 14; i++) mesh(new RoundedBoxGeometry(3.6, 0.22, 0.62, 2, 0.08), wood, { parent: dock, pos: [0, 0.32, (i - 6.5) * 0.7] });
    for (const z of [-4.6, 4.6]) mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 8), wood, { parent: dock, pos: [-1.6, 0.8, z] });
  }

  buildBoat() {
    this.rig = BOATS.barque();
    this.group.add(this.rig.group);
    this.boat = this.rig.group;
    this.lantern = this.rig.lantern;
  }

  buildCherries() {
    const r = rng(52);
    const spots = [];
    for (let i = 0; i < 22; i++) {
      const u = 0.075 + (i / 22) * 0.235;
      for (const s of [-1, 1]) spots.push({ u: u + (s > 0 ? 0.004 : 0), s, d: 7.6 + r() * 1.2, k: 0.85 + r() * 0.4 });
    }
    const trunkGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.28, 0.44, 3.2, 8).translate(0, 1.6, 0),
      new THREE.CylinderGeometry(0.15, 0.24, 3.0, 7).rotateZ(-0.7).translate(0.85, 4.0, 0),
      new THREE.CylinderGeometry(0.12, 0.2, 2.2, 7).rotateZ(0.6).translate(-0.5, 3.6, 0.2),
    ]);
    const bloom = canopy([[2.0, 5.3, 0, 1.75], [3.55, 4.85, 0.6, 1.2], [0.3, 5.6, -0.6, 1.45], [-1.15, 4.7, 0.6, 1.15], [1.6, 6.5, 0.3, 1.2]], 52, { density: 22, card: 1.05 });
    const trunks = instanced(trunkGeo, mat('#8a5570', { realColor: '#3e2c24', rough: 1 }), spots.length, { parent: this.group });
    const hearts = instanced(bloom.crown, bark(), spots.length, { parent: this.group });
    const crowns = instanced(bloom.leaves, foliage('fleur'), spots.length, { parent: this.group });
    const c = new THREE.Color(), p = new THREE.Vector3(), mid = new THREE.Vector3();
    const tones = ['#ffa8d0', '#ffc4de', '#ff90c2', '#ffd9ea'];
    spots.forEach((o, i) => {
      this.side(o.u, o.s * o.d, 0, p);
      this.side(o.u, 0, 0, mid);
      const yaw = Math.atan2(-(mid.z - p.z), mid.x - p.x);
      setInstance(trunks, i, p.x, 0, p.z, o.k, o.k, o.k, 0, yaw, 0);
      this.solids.push({ x: p.x, z: p.z, r: 0.4 * o.k });
      setInstance(crowns, i, p.x, 0, p.z, o.k, o.k, o.k, 0, yaw, 0);
      setInstance(hearts, i, p.x, 0, p.z, o.k, o.k, o.k, 0, yaw, 0);
      c.set(tones[Math.floor(r() * tones.length)]);
      hearts.setColorAt(i, c);
      crowns.setColorAt(i, c);
    });
  }

  buildCave() {
    const from = 0.345, to = 0.555, segs = 90, ribs = 30;
    const p = new THREE.Vector3(), q = new THREE.Vector3();
    const point = (i, j, outer) => {
      const u = from + ((to - from) * i) / segs;
      const a = (Math.PI * j) / ribs;
      const bulge = Math.sin((Math.PI * i) / segs) ** 0.4;
      this.side(u, 0, 0, p);
      this.side(u, 1, 0, q).sub(p);
      const n = noise3(i * 0.19 + (outer ? 20 : 0), j * 0.33, 3) - 0.5;
      const w = outer ? 8.6 + bulge * 4.5 + n * 6 : 7.0 + n * 2.2;
      const h = outer ? 8.2 + bulge * 5.5 + n * 7 : 6.4 + n * 2.0;
      return p.clone().addScaledVector(q, Math.cos(a) * w).addScaledVector(UP, Math.sin(a) * h - 0.25);
    };
    const shade = rng(64);
    const sheet = (rows, cols, fn) => {
      const pos = [], idx = [];
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) pos.push(...fn(i, j).toArray());
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          const a = i * (cols + 1) + j, b = a + cols + 1;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      const flat = g.toNonIndexed();
      flat.computeVertexNormals();
      const count = flat.attributes.position.count;
      const col = new Float32Array(count * 3);
      for (let v = 0; v < count; v += 3) col.fill(0.55 + shade() * 0.75, v * 3, v * 3 + 9);
      flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return flat;
    };
    const outer = mat('#8d78c4', { realColor: '#57504a', rough: 1, side: THREE.DoubleSide, vertexColors: true });
    const inner = mat('#54429a', { realColor: '#3a3440', rough: 0.85, side: THREE.DoubleSide, vertexColors: true });
    mesh(sheet(segs, ribs, (i, j) => point(i, j, true)), outer, { parent: this.group });
    mesh(sheet(segs, ribs, (i, j) => point(i, j, false)), inner, { parent: this.group });
    for (const i of [0, segs]) mesh(sheet(ribs, 1, (j, k) => point(i, j, k === 1)), outer, { parent: this.group });

    const r = rng(63);
    const crystal = new THREE.OctahedronGeometry(0.2, 0).scale(1, 3.2, 1).translate(0, 0.4, 0);
    const n = 340;
    const glow = new THREE.InstancedMesh(crystal, new THREE.MeshBasicMaterial(), n);
    this.group.add(glow);
    const colors = ['#2ff3ff', '#ff4fd8', '#9b7bff', '#4dffa6', '#ffd257'];
    const dummy = new THREE.Object3D(), c = new THREE.Color();
    let cluster = null;
    for (let k = 0; k < n; k++) {
      if (k % 5 === 0) {
        const j = 1 + Math.floor(r() * (ribs - 2));
        cluster = { i: 2 + Math.floor(r() * (segs - 4)), j, color: colors[Math.floor(r() * colors.length)] };
      }
      const i = cluster.i, j = cluster.j;
      const wall = point(i, j, false);
      const u = from + ((to - from) * i) / segs;
      const center = this.side(u, 0, 2.2);
      const inward = center.sub(wall).normalize();
      dummy.position.copy(wall).addScaledVector(inward, 0.1).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5));
      dummy.quaternion.setFromUnitVectors(UP, inward.add(new THREE.Vector3((r() - 0.5) * 1.3, (r() - 0.5) * 1.3, (r() - 0.5) * 1.3)).normalize());
      dummy.scale.setScalar(0.45 + r() * 0.85);
      dummy.updateMatrix();
      glow.setMatrixAt(k, dummy.matrix);
      glow.setColorAt(k, c.set(cluster.color).multiplyScalar(0.55 + r() * 0.8));
    }
    const spikes = 150;
    const drip = instanced(new THREE.ConeGeometry(0.42, 2.2, 6).rotateX(Math.PI).translate(0, -1.0, 0), mat('#6a56b0', { realColor: '#4a434e', rough: 0.9 }), spikes, { parent: this.group, cast: false });
    for (let k = 0; k < spikes; k++) {
      const i = 1 + Math.floor(r() * (segs - 2));
      const j = Math.floor(ribs * (0.27 + r() * 0.46));
      const roof = point(i, j, false);
      const s = 0.35 + r() * r() * 1.3;
      setInstance(drip, k, roof.x, roof.y + 0.15, roof.z, s, s * (0.7 + r()), s, 0, r() * 6, 0);
    }
    this.caveLights = [['#38e8ff', 0.385], ['#ff55d0', 0.45], ['#8c6cff', 0.515]].map(([color, u]) => {
      const light = new THREE.PointLight(color, 120, 30, 2);
      light.position.copy(this.side(u, 2.5, 4));
      this.group.add(light);
      return light;
    });
  }

  buildLanterns() {
    const r = rng(74);
    const geo = new THREE.CylinderGeometry(0.3, 0.22, 0.48, 10);
    const make = (count) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), count);
      const c = new THREE.Color();
      const tones = ['#ff9a3c', '#ffc65c', '#ff6f70', '#ffb27a'];
      for (let i = 0; i < count; i++) m.setColorAt(i, c.set(tones[i % tones.length]).multiplyScalar(1.45));
      m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    const around = (min, max) => {
      const a = r() * Math.PI * 2, d = min + Math.sqrt(r()) * (max - min);
      return { x: this.lake.x + Math.cos(a) * d, z: this.lake.z + Math.sin(a) * d, ph: r() * 6, k: 0.7 + r() * 0.7, y: r() };
    };
    this.floating = Array.from({ length: 70 }, () => around(4.5, 18));
    this.rising = Array.from({ length: 90 }, () => around(2, 34));
    this.floatMesh = make(this.floating.length);
    this.skyMesh = make(this.rising.length);
    this.updateLanterns(0);
  }

  updateLanterns(time) {
    this.floating.forEach((l, i) => {
      setInstance(this.floatMesh, i, l.x + Math.sin(time * 0.2 + l.ph) * 0.7, 0.34 + Math.sin(time * 1.4 + l.ph) * 0.07, l.z + Math.cos(time * 0.17 + l.ph) * 0.7, l.k);
    });
    this.rising.forEach((l, i) => {
      const y = 2 + ((l.y * 40 + time * (0.55 + l.k * 0.4)) % 40);
      const s = l.k * Math.min(1, (y - 1.5) / 3) * Math.min(1, (42 - y) / 6);
      setInstance(this.skyMesh, i, l.x + Math.sin(time * 0.35 + l.ph) * 1.2, y, l.z + Math.cos(time * 0.3 + l.ph) * 1.2, s);
    });
    this.floatMesh.instanceMatrix.needsUpdate = true;
    this.skyMesh.instanceMatrix.needsUpdate = true;
  }

  buildGarden() {
    const r = rng(85);
    const n = 90;
    const stem = new THREE.CylinderGeometry(0.14, 0.22, 1, 8).translate(0, 0.5, 0);
    const cap = new THREE.SphereGeometry(0.7, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 0.85, 0);
    const stems = instanced(stem, mat('#f4ecff', { realColor: '#b7ad9c', rough: 0.8 }), n, { parent: this.group });
    const capColors = ['#ff5da8', '#35e0ff', '#a47bff', '#5dff9e', '#ffb03a'];
    const caps = capColors.map((color) => instanced(cap, mat(color, { glow: [0.1, 0.65], rough: 0.4 }), Math.ceil(n / capColors.length), { parent: this.group }));
    const p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const u = 0.815 + r() * 0.16;
      const off = (i % 2 ? 1 : -1) * (6.8 + r() * r() * 7);
      this.side(u, off, 0, p);
      const s = 0.4 + r() * r() * 2.2;
      // Aucun champignon sur la piste cyclable : il pousse alors sur l'autre rive.
      if (nearCycle(p.x, p.z, 0.7 * s + 0.6)) this.side(u, -off, 0, p);
      setInstance(stems, i, p.x, 0, p.z, s);
      setInstance(caps[i % capColors.length], Math.floor(i / capColors.length), p.x, 0, p.z, s);
      // 257. Les grands champignons ne se traversent pas à pied.
      if (s >= 0.6) this.solids.push({ x: p.x, z: p.z, r: 0.2 * s + 0.05 });
    }

    // Cascade sur la rive extérieure.
    const fall = new THREE.Group();
    this.side(0.885, 12.5, 0, fall.position); // rive intérieure : l'autre côté longe la piste cyclable
    const look = this.side(0.885, 0, 0);
    fall.rotation.y = Math.atan2(look.x - fall.position.x, look.z - fall.position.z);
    this.group.add(fall);
    const cliff = mat('#9a86cf', { realColor: '#59534b', rough: 1 });
    for (const [x, y, z, sx, sy, sz] of [[0, 4, -2.6, 5, 6.5, 3], [-5, 2.5, -1.5, 3.4, 4.2, 3], [5, 2.8, -1.8, 3.6, 4.8, 3], [-7.8, 1, 0, 2, 2, 2], [7.6, 1, 0.4, 2.2, 1.8, 2]]) {
      mesh(rocky(new THREE.IcosahedronGeometry(1, 3), 0.55, 1.9, x + 9), cliff, { parent: fall, pos: [x, y, z], scale: [sx, sy, sz] });
    }
    this.fallMat = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { time: waterUniforms.time },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float time; varying vec2 vUv;
        void main() {
          float s = sin(vUv.x * 41.0 + sin(vUv.x * 13.0) * 4.0) * sin(vUv.y * 15.0 + time * 9.0 + sin(vUv.x * 27.0) * 5.0);
          float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          vec3 col = mix(vec3(0.25, 0.65, 0.95), vec3(0.95, 0.99, 1.0), smoothstep(0.2, 0.9, s));
          gl_FragColor = vec4(col, edge * (0.72 + 0.28 * s));
          #include <colorspace_fragment>
        }`,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 10.4, 1, 1), this.fallMat);
    sheet.position.set(0, 5, 1.1);
    sheet.rotation.x = -0.1;
    fall.add(sheet);
    this.fallBase = fall.localToWorld(new THREE.Vector3(0, 0.3, 2));
    const pool = worldUV(new THREE.CircleGeometry(6, 32).rotateX(-Math.PI / 2).translate(this.fallBase.x, 0.09, this.fallBase.z), 14);
    mesh(pool, water(), { parent: this.group, cast: false });

    const count = 260;
    const pos = new Float32Array(count * 3);
    this.flies = Array.from({ length: count }, () => {
      const base = this.side(0.80 + r() * 0.19, (r() - 0.5) * 20, 0);
      return { x: base.x, y: 0.6 + r() * 4, z: base.z, ph: r() * 20 };
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.fliesPoints = new THREE.Points(geo, grain({ color: new THREE.Color('#e9ff7a').multiplyScalar(1.5), size: 0.15, blending: THREE.AdditiveBlending }));
    this.fliesPoints.frustumCulled = false;
    this.group.add(this.fliesPoints);
  }

  start() { this.u = 0.052; }

  get zone() { return RIVER_ZONES.find((z) => this.u >= z.from && this.u < z.to)?.name ?? ''; }
  get inCave() { return this.u > 0.33 && this.u < 0.565; }
  get nearCherries() { return this.u > 0.02 && this.u < 0.34; }

  update(dt, time, spray, dusk) {
    this.u = (this.u + (dt * 4.6 * this.speed * (this.mult ?? 1)) / this.length) % 1;
    const p = this.side(this.u, this.off ?? 0, 0, this.tmpP);
    this.boat.position.set(p.x, 0.04 + Math.sin(time * 1.5) * 0.05, p.z);
    this.curve.getTangentAt(this.u, this.tmpT);
    this.boat.rotation.set(Math.sin(time * 1.1) * 0.012, Math.atan2(this.tmpT.x, this.tmpT.z) + (this.helm ?? 0) * 0.22, Math.sin(time * 1.3) * 0.02 + (this.helm ?? 0) * 0.05);
    this.rig.animate?.(dt, time);
    this.updateLanterns(time);
    const pos = this.fliesPoints.geometry.attributes.position;
    this.flies.forEach((f, i) => {
      pos.setXYZ(i, f.x + Math.sin(time * 0.5 + f.ph) * 1.2, f.y + Math.sin(time * 0.9 + f.ph * 2) * 0.5, f.z + Math.cos(time * 0.4 + f.ph) * 1.2);
    });
    pos.needsUpdate = true;
    this.fliesPoints.material.opacity = 0.15 + dusk * 0.85;
    this.lantern.intensity = 2 + dusk * 9;
    for (const light of this.caveLights) light.intensity = (settings.style === 'real' ? 90 : 130) * (0.45 + dusk * 0.55);
    if (dt > 0 && Math.random() < 0.6) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 2.5, (Math.random() - 0.5) * 3);
      spray.emit(this.fallBase.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0, 0)), v, '#d8f0ff', 0.9);
    }
  }

  cameraPose(view, out, look) {
    const b = this.boat.position;
    const fwd = this.curve.getTangentAt(this.u, this.tmpT).clone().setY(0).normalize();
    const yaw = Math.atan2(fwd.x, fwd.z) + look.yaw;
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(yaw) * Math.cos(look.pitch));
    out.up.copy(UP);
    if (view === 'barque') {
      out.pos.copy(b).addScaledVector(fwd, -1.5).add(new THREE.Vector3(0, 2.55, 0));
      out.target.copy(out.pos).addScaledVector(dir, 10).add(new THREE.Vector3(0, -0.6, 0));
      out.fov = 70;
      out.stiff = 6;
    } else if (view === 'proue') {
      out.pos.copy(b).addScaledVector(fwd, 3.4).add(new THREE.Vector3(0, 1.4, 0));
      out.target.copy(out.pos).addScaledVector(dir, 10).add(new THREE.Vector3(0, -0.4, 0));
      out.fov = 70;
      out.stiff = 7;
    } else if (view === 'ciel') {
      const roof = this.inCave || (this.u > 0.3 && this.u < 0.6);
      this.side(this.u - 20 / this.length, roof ? 1 : 8, roof ? 4.5 : 22, out.pos);
      this.side(this.u + 8 / this.length, 0, 0, out.target);
      out.fov = 58;
      out.stiff = 2;
    } else {
      const tight = this.inCave || (this.u > 0.3 && this.u < 0.6);
      if (tight) {
        this.side(this.u - 9 / this.length, 2.2, 3.6, out.pos);
        out.fov = 66;
      } else if (this.nearCherries) {
        // Sous les cerisiers, on reste au ras de l'allée pour ne pas entrer dans les branches.
        this.side(this.u - 10 / this.length, Math.sin(this.u * Math.PI * 14) * 1.2, 3.1, out.pos);
        out.fov = 60;
      } else {
        const sway = Math.sin(this.u * Math.PI * 14);
        this.side(this.u - 11 / this.length, 4.5 + sway * 2.5, 4.6 + sway, out.pos);
        out.fov = 55;
      }
      this.side(this.u + 6 / this.length, 0, 1.6 + Math.max(0, look.pitch) * 14, out.target);
      out.stiff = 1.8;
    }
    // La caméra suit d'autant plus près que la barque va vite.
    out.stiff *= Math.max(1, this.speed);
    return out;
  }
}
