// Effets satisfaisants : confettis, gerbes d'eau, feux d'artifice, pétales.
import { THREE } from './core.js';

const rand = (a, b) => a + Math.random() * (b - a);
export const PARTY = ['#ff4f8b', '#ffc531', '#12d0bc', '#4aa8ff', '#9b7bff', '#ff7a45', '#ffffff'];

const dummy = new THREE.Object3D();

export class Confetti {
  constructor(scene, capacity = 1400) {
    this.capacity = capacity;
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.13), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), capacity);
    this.mesh.frustumCulled = false;
    this.items = Array.from({ length: capacity }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 1 }));
    this.next = 0;
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    for (let i = 0; i < capacity; i++) {
      this.mesh.setMatrixAt(i, dummy.matrix);
      this.mesh.setColorAt(i, new THREE.Color(PARTY[i % PARTY.length]));
    }
    scene.add(this.mesh);
  }
  burst(pos, count = 60, speed = 7, size = 1, color = null, lift = 0) {
    const c = new THREE.Color();
    for (let k = 0; k < count; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.capacity;
      const it = this.items[i];
      it.life = rand(1.6, 3.2);
      it.p.copy(pos);
      it.v.set(rand(-1, 1), rand(-0.4, 1.3), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.35, 1));
      it.v.y += lift * rand(0.7, 1.2);
      it.r.set(rand(0, 6), rand(0, 6), rand(0, 6));
      it.w.set(rand(-9, 9), rand(-9, 9), rand(-9, 9));
      it.s = size * rand(0.7, 1.4);
      it.landed = false;
      this.mesh.setColorAt(i, c.set(color && Math.random() < 0.7 ? color : PARTY[Math.floor(Math.random() * PARTY.length)]));
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt) {
    let dirty = false;
    for (let i = 0; i < this.capacity; i++) {
      const it = this.items[i];
      if (it.life <= 0) continue;
      dirty = true;
      it.life -= dt;
      it.v.y -= 6 * dt;
      it.v.multiplyScalar(1 - 1.8 * dt);
      it.p.addScaledVector(it.v, dt);
      if (it.p.y < 0.08) {
        it.p.y = 0.08;
        // Au sol, il reste là.
        if (!it.landed && this.onLand) {
          it.landed = true;
          this.mesh.getColorAt(i, (this.tint ??= new THREE.Color()));
          this.onLand(it.p, this.tint, it.s);
          it.life = Math.min(it.life, 0.05);
        }
        it.v.set(0, 0, 0);
        it.w.multiplyScalar(0.85);
      }
      it.r.addScaledVector(it.w, dt);
      dummy.position.copy(it.p);
      dummy.rotation.set(it.r.x, it.r.y, it.r.z);
      dummy.scale.setScalar(it.life > 0 ? it.s * Math.min(1, it.life * 2) : 0);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(i, dummy.matrix);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// Un grain rond, qui ne devient jamais une grosse tache quand il passe au ras de la caméra.
export function grain(options) {
  const material = new THREE.PointsMaterial({ map: dotTexture(), transparent: true, depthWrite: false, ...options });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize = min(gl_PointSize, scale * 0.04);\n#include <logdepthbuf_vertex>');
  };
  material.customProgramCacheKey = () => 'grain';
  return material;
}

export function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Particules rondes (eau, étincelles, lucioles). « additive » pour tout ce qui brille.
export class Particles {
  constructor(scene, { capacity = 2000, size = 0.5, additive = false, opacity = 1, gravity = 9, drag = 0.4, floor = -5 }) {
    this.capacity = capacity;
    this.gravity = gravity;
    this.drag = drag;
    this.floor = floor;
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.items = Array.from({ length: capacity }, () => ({ life: 0, max: 1, v: new THREE.Vector3(), c: new THREE.Color() }));
    this.next = 0;
    this.alive = 0;
    this.additive = additive;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.pos.fill(-1000);
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotTexture(), vertexColors: true, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !additive }));
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  emit(p, v, color, life, boost = 1) {
    const i = this.next;
    this.next = (this.next + 1) % this.capacity;
    const it = this.items[i];
    it.life = it.max = life;
    it.v.copy(v);
    it.c.set(color).multiplyScalar(boost);
    this.pos.set([p.x, p.y, p.z], i * 3);
    this.col.set([it.c.r, it.c.g, it.c.b], i * 3);
    this.alive = Math.max(this.alive, 1);
  }
  update(dt) {
    if (!this.alive) return;
    let alive = 0;
    const damp = Math.max(0, 1 - this.drag * dt);
    for (let i = 0; i < this.capacity; i++) {
      const it = this.items[i];
      if (it.life <= 0) continue;
      it.life -= dt;
      const k = i * 3;
      it.v.y -= this.gravity * dt;
      it.v.multiplyScalar(damp);
      this.pos[k] += it.v.x * dt;
      this.pos[k + 1] += it.v.y * dt;
      this.pos[k + 2] += it.v.z * dt;
      if (it.life <= 0 || this.pos[k + 1] < this.floor) {
        it.life = 0;
        this.pos[k + 1] = -1000;
        continue;
      }
      alive++;
      if (this.additive) {
        const f = Math.min(1, (it.life / it.max) * 1.6);
        this.col[k] = it.c.r * f;
        this.col[k + 1] = it.c.g * f;
        this.col[k + 2] = it.c.b * f;
      }
    }
    this.alive = alive;
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}

export class Fireworks {
  constructor(scene, onBoom, onLaunch, capacity = 5000) {
    this.sparks = new Particles(scene, { capacity, size: 0.75, additive: true, gravity: 3.2, drag: 0.9, floor: 0 });
    this.aim = new THREE.Vector3(); // là où éclatent les bouquets, pour y tourner le regard
    this.clock = 0;
    this.lastBoom = this.lastLaunch = -1;
    this.rockets = [];
    this.queue = [];
    this.timeLeft = 0;
    this.onBoom = onBoom;
    this.onLaunch = onLaunch;
    this.word = 'PARC'; // ce que certaines fusées écrivent dans le ciel
    this.viewer = new THREE.Vector3(0, 2, 30); // les formes se tournent vers celui qui regarde
    this.glyphs = new Map();
  }
  // Les points qui dessinent un mot.
  glyph(word) {
    if (!this.glyphs.has(word)) {
      const c = document.createElement('canvas');
      c.width = 360;
      c.height = 90;
      const g = c.getContext('2d');
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      let size = 76;
      do g.font = `700 ${size--}px "Figtree", system-ui, sans-serif`;
      while (g.measureText(word).width > 340);
      g.fillStyle = '#ffffff';
      g.fillText(word, 180, 47);
      const data = g.getImageData(0, 0, 360, 90).data;
      const points = [];
      const step = word.length > 7 ? 5 : 4;
      for (let y = 2; y < 90; y += step) for (let x = 2; x < 360; x += step) if (data[(y * 360 + x) * 4 + 3] > 140) points.push([(x - 180) / 180, (45 - y) / 180]);
      this.glyphs.set(word, points);
    }
    return this.glyphs.get(word);
  }
  get active() { return this.timeLeft > 0; }
  show(center) {
    if (this.timeLeft > 2) return;
    this.timeLeft = 10;
    this.aim.set(center.x, 0, center.z - 14);
    for (let i = 0; i < 16; i++) {
      // Au milieu du spectacle : un cœur, une étoile, puis le prénom.
      this.queue.push({ delay: i < 12 ? i * 0.42 : 5.6 + (i - 12) * 0.12, center, shape: { 3: 2, 6: 4, 9: 5 }[i] });
    }
  }
  // Un paquet de fusées tirées presque ensemble, en plus de ce qui est déjà en l'air.
  volley(center, count) {
    this.timeLeft = Math.max(this.timeLeft, 5);
    this.aim.set(center.x, 0, center.z);
    for (let i = 0; i < count; i++) this.queue.push({ delay: i * 0.07, center, close: true });
  }
  // Une fusée tirée d'un point précis jusqu'à la hauteur voulue : boule, cœur ou étoile.
  shell(from, to, color, shape = 'sphere') {
    this.timeLeft = Math.max(this.timeLeft, 4);
    this.aim.set(to.x, 0, to.z);
    this.rockets.push({ p: from.clone().setY(from.y + 0.5), target: to.y, color, shape: { heart: 2, star: 4 }[shape] ?? 0, close: false });
    if (this.clock - this.lastLaunch > 0.1) {
      this.lastLaunch = this.clock;
      this.onLaunch?.();
    }
  }
  launch(center, close = false, shape, color, height) {
    const a = rand(0, Math.PI * 2), d = close ? rand(2, 24) : rand(4, 24);
    const p = new THREE.Vector3(center.x + Math.cos(a) * d, 0.5, center.z + Math.sin(a) * d * (close ? 1 : 0.5) - (close ? 0 : 14));
    // Le prénom s'écrit bien au milieu, assez haut.
    if (shape === 5) p.set(center.x, 0.5, center.z - 14);
    this.rockets.push({ p, target: height ?? (shape === 5 ? 34 : close ? rand(16, 38) : rand(18, 32)), color: color ?? PARTY[Math.floor(rand(0, 6))], shape: shape ?? Math.floor(rand(0, 4)), close });
    // Un sifflement à la fois suffit, même pour vingt fusées.
    if (this.clock - this.lastLaunch > 0.1) {
      this.lastLaunch = this.clock;
      this.onLaunch?.();
    }
  }
  explode(r) {
    const v = new THREE.Vector3();
    const n = r.close ? 150 : 230; // en paquet, des bouquets plus légers restent lisibles
    const second = PARTY[Math.floor(rand(0, 6))];
    const speed = rand(11, 16);
    // La droite de l'écran, vue depuis le public.
    const dx = this.viewer.x - r.p.x, dz = this.viewer.z - r.p.z, d = Math.hypot(dx, dz) || 1;
    const rx = dz / d, rz = -dx / d;
    const flat = (x, y) => v.set(rx * x, y, rz * x);
    if (r.shape === 5) {
      for (const [x, y] of this.glyph(this.word)) this.sparks.emit(r.p, flat(x * 19, y * 19), r.color === '#ffffff' ? '#ffc531' : r.color, rand(2.5, 2.9), 1.5);
      this.boom();
      return;
    }
    for (let i = 0; i < n; i++) {
      const t = i / n;
      if (r.shape === 1) {
        // anneau double
        const a = t * Math.PI * 4;
        const k = i < n / 2 ? 1 : 0.55;
        v.set(Math.cos(a) * k, Math.sin(a) * k, rand(-0.04, 0.04)).multiplyScalar(speed);
      } else if (r.shape === 2) {
        // cœur, face à la place
        const a = t * Math.PI * 2;
        flat(16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)).multiplyScalar(speed / 17);
      } else if (r.shape === 4) {
        // étoile à cinq branches
        const a = t * Math.PI * 2, k = (t * 10) % 2, reach = 0.45 + 0.55 * Math.abs(1 - k);
        flat(Math.sin(a) * reach, Math.cos(a) * reach).multiplyScalar(speed);
      } else {
        v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(speed * (r.shape === 3 ? rand(0.2, 1) : rand(0.93, 1)));
      }
      this.sparks.emit(r.p, v, i % 3 === 0 ? second : r.color, rand(1.3, 2.3), r.close ? 1 : 1.3);
    }
    this.boom();
  }
  boom() {
    if (this.clock - this.lastBoom > 0.14) {
      this.lastBoom = this.clock;
      this.onBoom?.();
    }
  }
  update(dt) {
    this.clock += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    for (const q of this.queue) q.delay -= dt;
    this.queue.filter((q) => q.delay <= 0).forEach((q) => this.launch(q.center, q.close, q.shape, q.color, q.target));
    this.queue = this.queue.filter((q) => q.delay > 0);
    const zero = new THREE.Vector3();
    this.rockets = this.rockets.filter((r) => {
      r.p.y += 30 * dt;
      this.sparks.emit(r.p, zero.set(rand(-0.6, 0.6), rand(-2, 0), rand(-0.6, 0.6)), '#ffd9a0', 0.45, 1.4);
      if (r.p.y < r.target) return true;
      this.explode(r);
      return false;
    });
    this.sparks.update(dt);
  }
}

// Pétales de cerisier qui tombent autour d'un point.
export class Petals {
  constructor(scene, count = 500) {
    this.count = count;
    this.mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.11, 6).scale(1, 0.65, 1), new THREE.MeshBasicMaterial({ color: '#ffc2dd', side: THREE.DoubleSide }), count);
    this.mesh.frustumCulled = false;
    this.center = new THREE.Vector3(0, -100, 0);
    this.items = Array.from({ length: count }, () => ({ x: rand(-22, 22), y: rand(0, 9), z: rand(-22, 22), ph: rand(0, 6), s: rand(0.6, 1.3) }));
    scene.add(this.mesh);
  }
  update(dt, time, focus) {
    this.mesh.visible = Boolean(focus);
    if (!focus) return;
    this.items.forEach((it, i) => {
      it.y -= dt * (0.5 + it.s * 0.35);
      it.x += dt * (0.5 + Math.sin(time + it.ph) * 0.6);
      if (it.y < 0.1) it.y += 9;
      // Les pétales restent autour de la caméra, sans « sauter » quand elle avance.
      const wx = focus.x + ((((it.x - focus.x) % 44) + 66) % 44) - 22;
      const wz = focus.z + ((((it.z - focus.z) % 44) + 66) % 44) - 22;
      dummy.position.set(wx, it.y, wz);
      dummy.rotation.set(time * 1.7 + it.ph, time * 1.1 + it.ph * 2, it.ph);
      dummy.scale.setScalar(it.s);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(i, dummy.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
