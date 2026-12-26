// Stands, manèges et décor : vapeur et sucre filé (18), carrousel à miroirs et dorures (34),
// étincelles des autos (39), reflets des chromes (41) et grand écran central (45).
import { THREE, U, rng, puffTexture, glowTexture, patch } from './common.js';
import { applyStyle } from '../core.js';
import { paint, glow, gleam, box, cyl, ball, cone, ring, put, group, beam, bake, board } from '../park/kit.js';
import { Particles } from '../effects.js';
import { CAROUSEL, nearCycle } from '../layout.js';
import { CubePhoto, photograph, snapshotTexture } from './photo.js';
import { sound } from '../audio.js';

// ---------- La vapeur des crêpes et le sucre qui vole ----------
function vapour(parent, sources, { color, count, rise, spread, size, opacity, speed }) {
  const n = sources.length * count;
  const base = new Float32Array(n * 3), seed = new Float32Array(n);
  const r = rng(n + 5);
  sources.forEach((p, k) => {
    for (let i = 0; i < count; i++) {
      base.set([p.x + (r() - 0.5) * spread, p.y, p.z + (r() - 0.5) * spread], (k * count + i) * 3);
      seed[k * count + i] = r();
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: U.time, uWind: U.wind, map: { value: puffTexture() }, tint: { value: new THREE.Color(color) }, scale: { value: 600 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float seed;
      uniform float uTime, uWind, scale;
      varying float vA;
      void main() {
        float life = fract(uTime * ${speed.toFixed(3)} + seed);
        vec3 p = position;
        p.y += life * ${rise.toFixed(2)};
        p.x += sin(uTime * 2.0 + seed * 30.0 + life * 4.0) * 0.12 * life + uWind * life * life * 0.7;
        p.z += cos(uTime * 1.6 + seed * 20.0 + life * 3.0) * 0.12 * life;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(90.0, ${size.toFixed(3)} * (0.4 + life) * scale / -mv.z);
        vA = smoothstep(0.0, 0.15, life) * (1.0 - life) * ${opacity.toFixed(2)};
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 tint;
      varying float vA;
      void main() {
        float a = texture2D(map, gl_PointCoord).a * vA * 1.9;
        if (a < 0.01) discard;
        gl_FragColor = vec4(tint, a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  parent.add(points);
  return { points, uniforms };
}

// Du repère d'une charrette à celui du parc.
const onCart = (cx, cz, ry, lx, y, lz) => new THREE.Vector3(cx + lx * Math.cos(ry) + lz * Math.sin(ry), y, cz - lx * Math.sin(ry) + lz * Math.cos(ry));

function floss(parent, at) {
  const g = group(parent, at.x, at.y, at.z);
  const sugar = paint('#ffc6e4', { glow: [0.18, 0.5], rough: 1 });
  const threads = [];
  for (let i = 0; i < 7; i++) {
    const m = put(g, new THREE.TorusGeometry(0.14 + i * 0.038, 0.006, 4, 26, Math.PI * (0.8 + (i % 3) * 0.35)), sugar, [0, i * 0.022, 0], [Math.PI / 2 + (i % 2 ? 0.14 : -0.1), 0, i]);
    m.castShadow = false;
    threads.push(m);
  }
  // Le bâton qui ramasse le sucre.
  const stick = group(g, 0.25, 0.1, 0);
  put(stick, cyl(0.012, 0.012, 0.5, 5), paint('#fff7ef'), [0, 0.1, 0]);
  put(stick, ball(0.14, 10, 8), sugar, [0, 0.38, 0], null, [1, 1.25, 1]);
  return (dt, time) => {
    threads.forEach((m, i) => (m.rotation.z += dt * (5 + i)));
    stick.position.set(Math.cos(time * 2.2) * 0.3, 0.1, Math.sin(time * 2.2) * 0.3);
    stick.rotation.y = time * 6;
  };
}

// ---------- Le carrousel ----------
function carousel(parent, mirrorPair) {
  const g = group(parent);
  const gold = paint('#ffc531', { rough: 0.22, metal: 0.8 });
  const still = group(g);
  // Huit grands miroirs encadrés d'or autour du fût.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const face = group(still, Math.sin(a) * 1.21, 0, Math.cos(a) * 1.21, a);
    const glass = put(face, new THREE.CircleGeometry(0.36, 28), mirrorPair, [0, 3.9, 0.05], null, [1, 2.5, 1]);
    glass.userData.keep = true;
    put(face, new THREE.TorusGeometry(0.37, 0.055, 8, 36), gold, [0, 3.9, 0.06], null, [1, 2.5, 1]);
    put(face, ball(0.11), gold, [0, 4.95, 0.08]);
    for (const s of [-1, 1]) put(face, new THREE.TorusGeometry(0.13, 0.03, 6, 16, Math.PI * 1.4), gold, [s * 0.15, 4.93, 0.07], [0, 0, s > 0 ? -0.6 : 2.2]);
    put(face, cyl(0.05, 0.05, 6.2, 8), gold, [0.44, 4, -0.02]);
  }
  for (const [y, r] of [[1.1, 1.3], [2.5, 1.27], [5.6, 1.27], [6.75, 1.34]]) put(still, ring(r, 0.07, 48), gold, [0, y, 0]);
  put(still, ring(8.42, 0.1, 96), gold, [0, 0.82, 0]);
  put(still, ring(9.24, 0.09, 96), gold, [0, 7.38, 0]);
  put(still, ring(9.24, 0.09, 96), gold, [0, 6.66, 0]);
  // Sur le bandeau : médaillons, petits miroirs et feuilles d'or ; en haut, une couronne.
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const face = group(still, Math.sin(a) * 9.24, 0, Math.cos(a) * 9.24, a);
    const oval = put(face, new THREE.CircleGeometry(0.2, 20), mirrorPair, [0, 7.02, 0.03], null, [1.35, 1, 1]);
    oval.userData.keep = true;
    put(face, new THREE.TorusGeometry(0.21, 0.04, 6, 24), gold, [0, 7.02, 0.04], null, [1.35, 1, 1]);
    for (const s of [-1, 1]) put(face, ball(1, 8, 6), gold, [s * 0.55, 7.02, 0.02], [0, 0, s * 0.5], [0.22, 0.07, 0.04]);
    put(face, cone(0.16, 0.55, 8), gold, [0, 7.65, -0.02]);
    put(face, ball(0.09), paint(i % 2 ? '#ff4f8b' : '#12b5a5', { rough: 0.1, metal: 0.4 }), [0, 7.98, -0.02]);
    put(face, new THREE.CircleGeometry(0.34, 16, Math.PI, Math.PI), paint(i % 2 ? '#ff4f8b' : '#fff7ef', { side: THREE.DoubleSide }), [Math.PI * 9.24 / 20, 6.64, -0.05]);
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.157;
    beam(still, [Math.sin(a) * 9.15, 7.42, Math.cos(a) * 9.15], [Math.sin(a) * 0.55, 10.82, Math.cos(a) * 0.55], 0.055, gold, 6);
  }
  // Les miroirs gardent leur matière ; le reste est soudé.
  const glass = [];
  still.traverse((m) => { if (m.userData.keep) glass.push(m); });
  for (const m of glass) {
    m.updateWorldMatrix(true, false);
    const flat = m.geometry.clone().applyMatrix4(m.matrixWorld.clone().premultiply(parent.matrixWorld.clone().invert()));
    // La matière des chromes lit sa couleur sur les sommets : ici, de l'argent bleuté.
    const silver = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < silver.length; i += 3) silver.set([0.74, 0.83, 0.95], i);
    flat.setAttribute('color', new THREE.BufferAttribute(silver, 3));
    m.removeFromParent();
    const one = new THREE.Mesh(flat, m.material);
    one.userData.pair = mirrorPair;
    g.add(one);
  }
  bake(still);
  return g;
}

// ---------- Le grand écran ----------
function bigScreen(parent, walk) {
  const spots = [[24, -19], [-25, -18], [24, 15], [-25, 17], [30, -12], [-31, -8]];
  const blocked = (x, z) => nearCycle(x, z, 1) || walk.solids.some((s) => !s.ghost && (s.hw ? Math.abs(x - s.x) < s.hw + 3 && Math.abs(z - s.z) < s.hd + 3 : Math.hypot(x - s.x, z - s.z) < s.r + 3));
  const [x, z] = spots.find(([x, z]) => !blocked(x, z)) ?? spots[0];
  const ry = Math.atan2(-x, -z);
  const g = group(parent, x, 0, z, ry);
  const frame = paint('#2b2450', { rough: 0.35, metal: 0.6 });
  const still = group(g);
  for (const s of [-1, 1]) {
    put(still, cyl(0.22, 0.28, 3.6, 12), frame, [s * 3.6, 1.8, -0.15]);
    walk.solids.push({ x: x + Math.cos(ry) * s * 3.6, z: z - Math.sin(ry) * s * 3.6, r: 0.4 });
  }
  put(still, box(9.6, 5.7, 0.4, 0.12), frame, [0, 6.05, -0.22]);
  for (let i = 0; i <= 20; i++) for (const y of [3.34, 8.76]) put(still, ball(0.09, 8, 6), glow(i % 2 ? '#ffc531' : '#ff5d97', 0.5, 2.4), [-4.6 + i * 0.46, y, 0.02]);
  bake(still);
  const title = board('Parc Tourbillon en direct', '#e2475f', 7, 1.05);
  title.position.set(0, 9.55, -0.1);
  g.add(title);
  // La retransmission est recopiée de la toile : elle est déjà en couleurs d'écran.
  const live = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.06), new THREE.ShaderMaterial({
    uniforms: { film: { value: null }, on: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D film; uniform float on; varying vec2 vUv;
      void main() {
        gl_FragColor = vec4(mix(vec3(0.02, 0.015, 0.05), pow(texture2D(film, vUv).rgb, vec3(2.2)), on), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  live.position.set(0, 6.05, 0.01);
  g.add(live);
  const sheet = (w, h, ph) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(9, ph), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false }));
    g.add(mesh);
    return { c, map, mesh };
  };
  const band = sheet(1024, 96, 0.84);
  band.mesh.position.set(0, 3.98, 0.03);
  const card = sheet(1024, 576, 5.06);
  card.mesh.position.set(0, 6.05, 0.04);
  card.mesh.visible = false;
  return { x, z, g, film: null, live, band, card, camera: new THREE.PerspectiveCamera(48, 16 / 9, 0.5, 900), centre: new THREE.Vector3(x, 6, z) };
}

function scores(c, stats) {
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 576);
  grad.addColorStop(0, '#2a1b52');
  grad.addColorStop(1, '#6a2a6a');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 576);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffd23f';
  g.font = '400 76px "Shrikhand", "Figtree", system-ui, sans-serif';
  g.fillText(`Les exploits de ${stats.name}`, 512, 80, 960);
  const rows = [['Mètres parcourus', Math.round(stats.metres)], ['Tours de manège', stats.rides], ['Figures réussies ou tentées', stats.tricks], ['Feux d’artifice tirés', stats.shows]];
  rows.forEach(([label, value], i) => {
    const y = 195 + i * 92;
    g.fillStyle = i % 2 ? '#ffffff14' : '#ffffff24';
    g.beginPath();
    g.roundRect(90, y - 38, 844, 76, 18);
    g.fill();
    g.fillStyle = '#fff8f0';
    g.textAlign = 'left';
    g.font = '700 42px "Figtree", system-ui, sans-serif';
    g.fillText(label, 130, y + 2);
    g.textAlign = 'right';
    g.fillStyle = '#8fffe8';
    g.font = '400 52px "Shrikhand", "Figtree", system-ui, sans-serif';
    g.fillText(String(value), 900, y + 4);
  });
}

export class Fair {
  constructor({ scene, world, park, walk, fireworks, renderer }) {
    Object.assign(this, { scene, world, park, walk, fireworks, renderer });
    this.group = new THREE.Group();
    scene.add(this.group);

    const crepes = [-0.5, 0.5].map((lx) => onCart(-6.2, -91, Math.PI * 0.2, lx, 1.62, 0));
    this.steam = vapour(this.group, crepes, { color: '#f4f2ee', count: 26, rise: 1.5, spread: 0.45, size: 0.42, opacity: 0.5, speed: 0.42 });
    const bowl = onCart(-13, -35, Math.PI * 0.35, -0.5, 1.8, 0);
    this.sugar = vapour(this.group, [bowl], { color: '#ffb6dc', count: 40, rise: 0.9, spread: 0.6, size: 0.3, opacity: 0.7, speed: 0.55 });
    this.floss = floss(this.group, bowl);

    // Les chromes et les miroirs reflètent vraiment le parc.
    const mirror = gleam();
    this.mirror = mirror;
    const spin = world.spin;
    spin.updateWorldMatrix(true, true);
    this.gilding = carousel(spin, mirror);
    // En dessin animé, un éclat qui passe tient lieu de reflet : sur le carrousel, puis sur les chromes
    // et les dorures de tous les manèges (en réaliste, ils reflètent déjà le ciel).
    const shine = (shader) => {
      shader.uniforms.uTime = U.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vShine;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 shineAt = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            shineAt = instanceMatrix * shineAt;
          #endif
          vShine = (modelMatrix * shineAt).xyz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vShine;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb += vec3(0.45) * smoothstep(0.9, 1.0, sin((vShine.x + vShine.y * 1.6 + vShine.z) * 2.2 + uTime * 1.7));');
    };
    patch(mirror.toon, 'eclat', shine);
    for (const root of [world.group, park.group]) {
      root.traverse((o) => {
        const real = o.userData.pair?.real;
        if (real && real.metalness >= 0.6 && real.roughness >= 0.15 && real.roughness <= 0.35) patch(o.userData.pair.toon, 'eclat', shine);
      });
    }
    this.cube = null;
    this.side = null; // la face à photographier
    this.waited = 0;

    this.sparks = new Particles(scene, { capacity: 500, size: 0.22, additive: true, gravity: 7, drag: 0.6, floor: 0 });
    this.autos = park.allRides.find((r) => r.id === 'autos');
    this.zap = new THREE.PointLight('#9fe4ff', 0, 12, 1.6);
    scene.add(this.zap);
    this.tmp = new THREE.Vector3();
    this.v = new THREE.Vector3();
    this.seen = new WeakMap();

    this.screen = bigScreen(this.group, walk);
    this.stats = { name: 'PARC', metres: 0, rides: 0, tricks: 0, shows: 0 };
    this.frame = 0;
    this.clock = 0;
    this.slot = 0;
    this.frustum = new THREE.Frustum();
    this.matrix = new THREE.Matrix4();
    this.sphere = new THREE.Sphere(this.screen.centre, 7);
    this.fireTime = 0;
    applyStyle(this.group);
    applyStyle(this.gilding);
  }

  // Les reflets : une photographie des alentours du carrousel, posée sur tout ce qui brille.
  // 251. Une face par image, une fois le parc affiché : le démarrage ne les attend plus.
  capture() {
    this.cube ??= new CubePhoto(this.renderer, 128, new THREE.Vector3(CAROUSEL.x, 3.2, CAROUSEL.z), { near: 0.5 });
    this.world.spin.visible = false;
    this.cube.take(this.renderer, this.scene, this.side);
    this.world.spin.visible = true;
    if (++this.side < 6) return;
    this.side = null;
    const real = this.mirror.real;
    if (real.envMap) return;
    real.envMap = this.cube.texture;
    real.envMapIntensity = 1.5;
    real.roughness = 0.07;
    real.metalness = 0.92;
    real.needsUpdate = true;
  }

  count(dt, walkers) {
    for (const walk of walkers) {
      let s = this.seen.get(walk);
      if (!s) this.seen.set(walk, (s = { x: walk.pos.x, z: walk.pos.z, act: null }));
      const d = Math.hypot(walk.pos.x - s.x, walk.pos.z - s.z);
      if (d < 4) this.stats.metres += d;
      s.x = walk.pos.x;
      s.z = walk.pos.z;
      if (walk.hero.act && walk.hero.act !== s.act) this.stats.tricks++;
      s.act = walk.hero.act;
    }
    for (const guest of this.park.guests) {
      if (guest.riding && this.seen.get(guest) !== guest.riding) this.stats.rides++;
      this.seen.set(guest, guest.riding ?? null);
    }
    if (this.fireworks.timeLeft > this.fireTime + 3) this.stats.shows++;
    this.fireTime = this.fireworks.timeLeft;
  }

  bumpers(dt, near) {
    const cars = this.autos?.cars;
    this.zap.intensity *= Math.max(0, 1 - dt * 14);
    if (cars && near) {
      for (const car of cars) {
        car.g.updateWorldMatrix(true, false);
        const e = car.g.matrixWorld.elements;
        const moved = car.last ? Math.hypot(e[12] - car.last.x, e[14] - car.last.y) : 0;
        car.last = (car.last ?? new THREE.Vector2()).set(e[12], e[14]);
        if (moved / Math.max(dt, 1e-3) < 1.1 || Math.random() > dt * 4.5) continue;
        this.tmp.set(0, 4.45, -0.92).applyMatrix4(car.g.matrixWorld);
        for (let i = 0; i < 9; i++) this.sparks.emit(this.tmp, this.v.set((Math.random() - 0.5) * 3.6, -Math.random() * 2.4 + 0.4, (Math.random() - 0.5) * 3.6), i % 3 ? '#bfefff' : '#ffffff', 0.18 + Math.random() * 0.3, 1.8);
        this.zap.position.copy(this.tmp);
        this.zap.intensity = 40;
      }
    }
    this.sparks.update(dt);
  }

  update(dt, { time, walkers, name }) {
    const who = this.park.guests[0].who;
    this.clock += dt;
    this.floss(dt, time);
    this.count(dt, walkers);
    this.stats.name = name;
    const autos = this.autos?.spot;
    this.bumpers(dt, autos && Math.hypot(who.x - autos.x, who.z - autos.z) < 70);
    // Toutes les neuf secondes, l'écran change de sujet.
    const slot = Math.floor(this.clock / 9);
    if (slot !== this.slot || !this.written) {
      this.slot = slot;
      this.written = true;
      const scoreboard = slot % 4 === 3;
      this.screen.card.mesh.visible = scoreboard;
      if (scoreboard) {
        scores(this.screen.card.c, this.stats);
        this.screen.card.map.needsUpdate = true;
      }
      const rides = this.park.allRides.filter((r) => r.centre || r.spot);
      this.filmed = rides[(slot * 5) % rides.length];
      const g = this.screen.band.c.getContext('2d');
      g.clearRect(0, 0, 1024, 96);
      g.fillStyle = 'rgba(20,14,44,0.82)';
      g.beginPath();
      g.roundRect(24, 8, 976, 80, 22);
      g.fill();
      g.fillStyle = '#fff8f0';
      g.font = '700 40px "Figtree", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(scoreboard ? `${this.stats.name}, à vous de jouer !` : `En direct : ${this.filmed?.name ?? 'le parc'}`, 512, 50, 940);
      this.screen.band.map.needsUpdate = true;
    }
  }

  before(camera, height, live) {
    this.steam.uniforms.scale.value = this.sugar.uniforms.scale.value = height;
    // Les reflets : une fois, puis quand la lumière a changé.
    const nearShiny = camera.position.distanceToSquared(this.screen.centre) < 140 * 140;
    if (live && nearShiny && this.side === null && (!this.cube || Math.abs(U.dusk.value - this.litAt) > 0.4)) {
      this.litAt = U.dusk.value;
      this.side = 0;
    }
    if (live && this.side !== null && ++this.waited > 12) this.capture();
    // La retransmission : seulement si l'écran est en vue, et pas à chaque image.
    if (!live || !this.filmed || this.screen.card.mesh.visible || ++this.frame % 8) return;
    if (camera.position.distanceTo(this.screen.centre) > 75) return;
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (!this.frustum.intersectsSphere(this.sphere)) return;
    const ride = this.filmed, c = ride.centre ?? ride.spot;
    const tall = ride.id === 'nuages' || ride.id === 'titan';
    const reach = tall ? 70 : ride.id === 'roue' ? 34 : 17;
    const a = this.clock * 0.16 + this.slot * 2;
    const cam = this.screen.camera;
    cam.position.set(c.x + Math.sin(a) * reach, tall ? 30 : ride.id === 'roue' ? 18 : 8, c.z + Math.cos(a) * reach);
    cam.lookAt(c.x, tall ? 28 : ride.id === 'roue' ? 16 : 3, c.z);
    const renderer = this.renderer;
    this.screen.g.visible = false;
    if (!this.screen.film) {
      // La pellicule tient dans la toile, au format de l'écran géant.
      const canvas = renderer.getDrawingBufferSize(new THREE.Vector2());
      const width = Math.floor(Math.min(640, canvas.x, (canvas.y * 16) / 9));
      this.screen.film = snapshotTexture(width, Math.floor((width * 9) / 16));
      this.screen.live.material.uniforms.film.value = this.screen.film;
      this.screen.live.material.uniforms.on.value = 1;
    }
    photograph(renderer, this.scene, cam, this.screen.film);
    this.screen.g.visible = true;
  }
}
