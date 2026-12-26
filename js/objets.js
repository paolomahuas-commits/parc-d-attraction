// 258 et 259. Les chaises, les quilles, les ballons et les poubelles se bousculent, roulent, puis reviennent à leur place.
import * as CANNON from 'cannon-es';
import { THREE, mergeGeometries, mat, instanced } from './core.js';
import { freeSpot } from './transport.js';
import { sound } from './audio.js';
import { group, put, paint, cyl, box, board } from './park/kit.js';

const tint = (geometry, color) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, c = new THREE.Color(color);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
};

// Couche les brins d'herbe qui poussent dans le rectangle donné.
export function mow(scene, x, z, hw, hd) {
  const M = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  scene.traverse((o) => {
    if (!o.isInstancedMesh || !o.userData.tufts) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, M);
      if (Math.abs(M.elements[12] - x) < hw && Math.abs(M.elements[14] - z) < hd) o.setMatrixAt(i, none);
    }
    o.instanceMatrix.needsUpdate = true;
  });
}

// Chaque forme est centrée sur son milieu : c'est là que la physique la fait tourner.
function chair() {
  const parts = [tint(box(0.46, 0.07, 0.46, 0.02), '#e2475f'), tint(box(0.46, 0.44, 0.06, 0.02).translate(0, 0.23, -0.2), '#e2475f')];
  for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) parts.push(tint(box(0.05, 0.45, 0.05, 0.01).translate(x, -0.225, z), '#2b2f55'));
  return mergeGeometries(parts);
}
function skittle() {
  const profile = [[0, -0.45], [0.1, -0.45], [0.16, -0.18], [0.1, 0.06], [0.065, 0.2], [0.105, 0.34], [0.07, 0.43], [0, 0.45]];
  return mergeGeometries([
    tint(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 14), '#fff8ee'),
    tint(cyl(0.077, 0.082, 0.07, 14).translate(0, 0.2, 0), '#e2475f'),
  ]);
}
function bin() {
  return mergeGeometries([
    tint(cyl(0.32, 0.27, 0.78, 16).translate(0, -0.04, 0), '#22876a'),
    tint(new THREE.TorusGeometry(0.32, 0.035, 6, 20).rotateX(Math.PI / 2).translate(0, 0.35, 0), '#ffc531'),
    tint(cyl(0.2, 0.33, 0.1, 16).translate(0, 0.4, 0), '#1d2150'),
  ]);
}
function balloon() {
  const colors = ['#e2475f', '#fff8ee', '#3f7fd8', '#ffc531', '#22b39a', '#fff8ee'];
  return mergeGeometries(colors.map((c, i) => tint(new THREE.SphereGeometry(0.42, 5, 12, (i * Math.PI) / 3, Math.PI / 3), c)));
}

// « r » : encombrement au sol ; « lift » : hauteur du coup, qui fait basculer ; « hold » : part du choc rendue au promeneur.
const KINDS = {
  chaise: { mass: 3, r: 0.3, y: 0.45, lift: 0.3, hold: 0.1, sound: 'bois', make: chair, shape: () => new CANNON.Box(new CANNON.Vec3(0.23, 0.45, 0.23)) },
  quille: { mass: 1.2, r: 0.15, y: 0.45, lift: 0.26, hold: 0, sound: 'bois', make: skittle, shape: () => new CANNON.Box(new CANNON.Vec3(0.1, 0.45, 0.1)) },
  poubelle: { mass: 7, r: 0.34, y: 0.43, lift: 0.3, hold: 0.3, sound: 'boite', make: bin, shape: () => new CANNON.Cylinder(0.32, 0.27, 0.86, 10) },
  ballon: { mass: 1.6, r: 0.42, y: 0.42, lift: 0, hold: 0, sound: 'bois', make: balloon, shape: () => new CANNON.Sphere(0.42) },
};

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), UP = new CANNON.Vec3(0, 1, 0);
const probe = { x: 0, z: 0 };

export class Objets {
  constructor(scene, park, walk, routes) {
    this.walk = walk;
    this.clock = 0;
    this.fallen = 0; // pour les statistiques
    this.heard = 0;
    this.items = [];
    this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
    this.world.allowSleep = true;
    this.world.defaultContactMaterial.friction = 0.45;
    this.world.defaultContactMaterial.restitution = 0.2;
    const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(ground);
    this.layout(scene, park, walk, routes);
    this.meshes = {};
    const pair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.65 });
    for (const [name, kind] of Object.entries(KINDS)) {
      const own = this.items.filter((it) => it.name === name);
      const m = instanced(kind.make(), pair, own.length);
      m.castShadow = true;
      m.frustumCulled = false;
      own.forEach((it, i) => (it.index = i));
      scene.add(m);
      this.meshes[name] = m;
    }
    for (const it of this.items) this.draw(it);
  }

  add(name, x, z, ry = 0) {
    const kind = KINDS[name];
    // La physique fait mal rouler un ballon contre des boîtes : ses chocs avec les objets sont calculés à part.
    const body = new CANNON.Body({ collisionFilterGroup: name === 'ballon' ? 4 : 2, collisionFilterMask: name === 'ballon' ? 1 | 4 : 1 | 2, mass: kind.mass, shape: kind.shape(), position: new CANNON.Vec3(x, kind.y, z), linearDamping: name === 'ballon' ? 0.35 : 0.12, angularDamping: name === 'ballon' ? 0.35 : 0.15, sleepSpeedLimit: 0.14, sleepTimeLimit: 0.5 });
    body.quaternion.setFromAxisAngle(UP, ry);
    // Le choc s'entend de l'endroit où il a lieu, d'autant plus fort qu'il est violent.
    body.addEventListener('collide', (e) => {
      const speed = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (speed < 0.8 || this.clock - this.heard < 0.06) return;
      this.heard = this.clock;
      const gain = Math.min(0.35, speed * 0.055);
      sound.at(body.position.x, body.position.z, () => {
        if (kind.sound === 'boite') sound.tone(520 + Math.random() * 700, 0.16, { type: 'triangle', gain: gain * 0.5 });
        sound.hiss(0.05, { freq: kind.sound === 'boite' ? 2400 : 900, q: 4, gain });
      });
    });
    this.world.addBody(body);
    body.sleep();
    this.items.push({ name, kind, body, home: body.position.clone(), turn: body.quaternion.clone(), idle: 0, hitAt: -1, back: null, down: false });
  }

  // Où les poser : des terrasses près des gourmandises, deux jeux de quilles, des poubelles le long des allées.
  layout(scene, park, walk, routes) {
    const things = group(scene);
    const solid = (x, z, r, h) => walk.solids.push({ x, z, r, h });
    const table = (x, z) => {
      put(things, cyl(0.46, 0.46, 0.05, 24), paint('#fff8ee'), [x, 0.76, z]);
      put(things, cyl(0.05, 0.08, 0.74, 10), paint('#2b2f55'), [x, 0.38, z]);
      put(things, cyl(0.28, 0.3, 0.04, 16), paint('#2b2f55'), [x, 0.03, z]);
      put(things, cyl(0.06, 0.045, 0.14, 10), paint('#ff8ab8'), [x + 0.14, 0.86, z - 0.08]);
      solid(x, z, 0.46, 0.8);
    };
    const snacks = park.spots.filter((s) => s.kind === 'snack' && s.snack !== 'ballons').slice(0, 4);
    for (const snack of snacks) {
      const at = freeSpot(park, walk, snack.x + 3.6, snack.z + 2.4, 1.5, (x, z) => park.room(x, z, 1.5));
      table(at.x, at.z);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + snack.x;
        this.add('chaise', at.x + Math.sin(a) * 0.82, at.z + Math.cos(a) * 0.82, a + Math.PI);
      }
    }
    for (const [wx, wz] of [[18, -40], [-18, 58]]) {
      // Toute la piste (panneau compris) doit être libre : aucune voie ne la traverse.
      const at = freeSpot(park, walk, wx, wz, 3.2, (x, z) => park.room(x, z, 2.6) && park.room(x, z + 1.4, 2));
      // Une piste de bois, débarrassée des herbes pour qu'on voie les quilles.
      mow(scene, at.x, at.z + 0.4, 1.5, 3);
      put(things, new THREE.PlaneGeometry(2.6, 5.6).rotateX(-Math.PI / 2), paint('#c98b4a'), [at.x, 0.06, at.z + 0.4]);
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i <= row; i++) this.add('quille', at.x + (i - row / 2) * 0.42, at.z - row * 0.37 + 0.4);
      }
      this.add('ballon', at.x, at.z + 2);
      const sign = board('Quilles géantes', '#e2475f', 2.6, 0.6);
      sign.position.set(at.x, 2, at.z - 1.9);
      things.add(sign);
      for (const s of [-1.1, 1.1]) put(things, cyl(0.05, 0.05, 1.9, 8), paint('#2b2f55'), [at.x + s, 0.95, at.z - 1.9]);
      for (const s of [-1.1, 1.1]) solid(at.x + s, at.z - 1.9, 0.1, 2);
    }
    for (const i of [0, 2, 8, 9, 12, 13, 15, 18, 24, 25]) {
      const route = routes[i];
      if (!route) continue;
      const [[ax, az], [bx, bz]] = route, d = Math.hypot(bx - ax, bz - az);
      const at = freeSpot(park, walk, ax + (bx - ax) * 0.55 - ((bz - az) / d) * 3, az + (bz - az) * 0.55 + ((bx - ax) / d) * 3, 0.7, (x, z) => park.room(x, z, 0.4));
      this.add('poubelle', at.x, at.z);
    }
    this.scenery = things;
  }

  draw(it) {
    const { position: p, quaternion: q } = it.body;
    const m = this.meshes[it.name];
    m.setMatrixAt(it.index, M.compose(P.set(p.x, p.y, p.z), Q.set(q.x, q.y, q.z, q.w), ONE));
    m.instanceMatrix.needsUpdate = true;
  }

  // « players » : les promeneurs, { x, y, z, vx, vz, radius, pos } ; y vaut 99 quand on est à bord.
  update(dt, players) {
    this.clock += dt;
    let awake = false;
    for (const it of this.items) {
      const body = it.body;
      if (it.back) {
        this.rise(it, dt);
        continue;
      }
      for (const who of players) {
        if (who.y > 1.1 || body.position.y > 1.5) continue;
        const dx = body.position.x - who.x, dz = body.position.z - who.z, d = Math.hypot(dx, dz), min = who.radius + it.kind.r;
        if (d >= min) continue;
        const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, closing = who.vx * nx + who.vz * nz;
        body.wakeUp();
        const over = min - d;
        body.position.x += nx * over * (1 - it.kind.hold);
        body.position.z += nz * over * (1 - it.kind.hold);
        who.pos.x -= nx * over * it.kind.hold;
        who.pos.z -= nz * over * it.kind.hold;
        if (closing > 0.3 && this.clock - it.hitAt > 0.25) {
          const force = it.kind.mass * (closing * 0.7 + 0.4);
          body.applyImpulse(new CANNON.Vec3(nx * force, force * 0.12, nz * force), new CANNON.Vec3(-nx * 0.05, it.kind.lift, -nz * 0.05));
          it.hitAt = this.clock;
        }
      }
      if (body.sleepState !== CANNON.Body.SLEEPING) awake = true;
    }
    for (const ball of this.items) {
      if (ball.name === 'ballon' && !ball.back && ball.body.velocity.lengthSquared() > 0.3) this.strike(ball);
    }
    if (awake) this.world.step(1 / 60, dt, 4);
    for (const it of this.items) {
      if (it.back) continue;
      const body = it.body, moving = body.sleepState !== CANNON.Body.SLEEPING;
      if (moving) {
        // Ni bancs, ni stands, ni fontaine ne se traversent.
        probe.x = body.position.x;
        probe.z = body.position.z;
        if (this.walk.grid.resolve(probe, it.kind.r * 0.8)) {
          body.position.x = probe.x;
          body.position.z = probe.z;
          body.velocity.x *= -0.3;
          body.velocity.z *= -0.3;
        }
        this.draw(it);
      }
      const away = Math.hypot(body.position.x - it.home.x, body.position.z - it.home.z);
      const tilted = it.name !== 'ballon' && this.upright(body) < 0.94;
      if (tilted && !it.down) this.fallen++;
      it.down = tilted;
      if (body.position.y < -2 || away > 25) {
        this.reset(it);
        continue;
      }
      if (away < 0.12 && !tilted) {
        it.idle = 0;
        continue;
      }
      // Déplacée, la chose attend que l'on soit parti et qu'elle soit au repos.
      it.idle = body.velocity.length() < 0.5 ? it.idle + dt : 0;
      if (it.idle < 6) continue;
      const near = players.some((w) => w.y < 1.1 && (Math.hypot(w.x - it.home.x, w.z - it.home.z) < 2.6 || Math.hypot(w.x - body.position.x, w.z - body.position.z) < 2.6));
      if (near) continue;
      body.sleep();
      it.back = { t: 0, from: body.position.clone(), turn: body.quaternion.clone() };
    }
  }

  // Le ballon qui roule emporte ce qu'il touche, et y laisse un peu de son élan.
  strike(ball) {
    const from = ball.body;
    for (const it of this.items) {
      if (it === ball || it.name === 'ballon' || it.back || this.clock - it.hitAt < 0.3) continue;
      const body = it.body, dx = body.position.x - from.position.x, dz = body.position.z - from.position.z, d = Math.hypot(dx, dz);
      if (d >= ball.kind.r + it.kind.r || d < 1e-3 || body.position.y > 0.85) continue;
      const nx = dx / d, nz = dz / d, closing = from.velocity.x * nx + from.velocity.z * nz;
      if (closing < 0.5) continue;
      it.hitAt = this.clock;
      body.wakeUp();
      const force = Math.min(it.kind.mass, 2.5) * closing;
      body.applyImpulse(new CANNON.Vec3(nx * force, force * 0.15, nz * force), new CANNON.Vec3(-nx * 0.05, it.kind.lift, -nz * 0.05));
      from.velocity.x *= 0.9;
      from.velocity.z *= 0.9;
      sound.at(body.position.x, body.position.z, () => sound.hiss(0.06, { freq: 900, q: 4, gain: Math.min(0.35, closing * 0.07) }));
    }
  }

  // Le cosinus de l'angle avec la verticale.
  upright(body) {
    const q = body.quaternion;
    return 1 - 2 * (q.x * q.x + q.z * q.z);
  }

  rise(it, dt) {
    const b = it.back, body = it.body;
    b.t = Math.min(1, b.t + dt / 0.9);
    const k = b.t * b.t * (3 - 2 * b.t);
    b.from.lerp(it.home, k, body.position);
    body.position.y += Math.sin(Math.PI * k) * 0.7;
    b.turn.slerp(it.turn, k, body.quaternion);
    if (b.t >= 1) this.reset(it);
    else this.draw(it);
  }

  reset(it) {
    const body = it.body;
    body.position.copy(it.home);
    body.quaternion.copy(it.turn);
    body.velocity.setZero();
    body.angularVelocity.setZero();
    body.sleep();
    it.back = null;
    it.idle = 0;
    it.down = false;
    this.draw(it);
  }
}
