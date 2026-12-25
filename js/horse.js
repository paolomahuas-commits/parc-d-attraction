// Cheval articulé (modelé avec Blender) : au pas, au trot ou au galop, qui hoche, hennit et se cabre.
import { THREE, mat, mesh, mergeGeometries, noise3 } from './core.js';
import { part, paint, strands, probe } from './charparts.js';

// Décalage de chaque jambe dans le cycle : arrière gauche, arrière droite, avant gauche, avant droite.
const WALK = [0, 0.5, 0.25, 0.75];
const GALLOP = [0, 0.13, 0.46, 0.6];
const NECK = new THREE.Vector3(0, 1.36, 0.56);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const step = THREE.MathUtils.smoothstep;

let MATTE = null, GLOSS = null, surface = null;

export class Horse {
  constructor({ coat = '#8a5a32', mane = '#2a1a10', sock = null, unicorn = false, tack = false, blanket = '#c0303a' } = {}) {
    MATTE ??= mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.68 });
    GLOSS ??= mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.12 });
    const base = new THREE.Color(coat), pale = unicorn || base.getHSL({}).l > 0.7;
    const points = pale ? base.clone().multiplyScalar(0.82) : base.clone().multiplyScalar(0.4);
    const muzzle = pale ? new THREE.Color('#c9a3a0') : base.clone().multiplyScalar(0.32);
    const belly = base.clone().lerp(new THREE.Color('#e8c9a0'), pale ? 0.1 : 0.22);
    const white = new THREE.Color('#f4eee2'), muzzleAt = V(0, 1.6, 1.43);
    const speckle = (c, p) => c.multiplyScalar(0.9 + 0.2 * noise3(p.x * 9, p.y * 9, p.z * 9));
    const body = (c, p, n) => {
      c.lerp(belly, step(-n.y, 0.35, 0.95));
      speckle(c, p);
    };
    const face = (c, p, n) => {
      speckle(c, p);
      c.lerp(muzzle, 1 - step(p.distanceTo(muzzleAt), 0.075, 0.15));
      // Liste blanche sur le chanfrein.
      const width = 0.022 + 0.014 * noise3(p.y * 26, 3, 7) + (p.y > 1.93 ? 0.012 : 0);
      if (p.z > 1.14 && p.y > 1.64 && p.y < 2.0 && Math.abs(p.x) < width && n.z + n.y > 0.55) c.copy(white);
    };
    const thigh = (c, p) => {
      c.lerp(points, step(-p.y, 0.3, 0.56));
      speckle(c, p);
    };
    const cannon = (c, p) => {
      if (sock && p.y < -0.22 - 0.03 * noise3(p.x * 50, 2, p.z * 50)) c.set(sock);
      else c.copy(points);
      speckle(c, p);
    };

    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.group.add(this.body);
    const add = (parent, geometries, { pair = MATTE, offset = null, outline = 0 } = {}) => {
      const g = mergeGeometries(geometries);
      geometries.forEach((one) => one.dispose());
      const m = mesh(g, pair, { parent, outline });
      if (offset) m.position.copy(offset).negate();
      return m;
    };
    const bit = (name, hex, shade) => paint(part('horse', name), hex, shade);

    add(this.body, [bit('trunk', coat, body)], { outline: 0.014 });

    this.neck = new THREE.Group();
    this.neck.position.copy(NECK);
    this.body.add(this.neck);
    add(this.neck, [bit('neck', coat, face), bit('ears', coat, speckle), bit('earIn', '#7a4a44'), bit('mane', mane, strands(0.55, 46))], { offset: NECK, outline: 0.012 });

    // Grands yeux brillants, cils et naseaux, posés sur la tête.
    surface ??= probe(part('horse', 'neck'));
    const ball = (p, rx, ry, rz, hex) => paint(new THREE.SphereGeometry(1, 16, 12).scale(rx, ry, rz).translate(p.x, p.y, p.z), hex);
    const eyes = [], lines = [];
    for (const s of [-1, 1]) {
      const hit = surface(V(s, 1.925, 1.165), V(-s, 0, 0)) ?? V(s * 0.09, 1.925, 1.165);
      const at = V(hit.x - s * 0.012, hit.y, hit.z);
      eyes.push(ball(at, 0.024, 0.034, 0.034, '#1c0f09'));
      eyes.push(ball(at.clone().add(V(s * 0.022, 0.012, 0.011)), 0.005, 0.009, 0.009, '#ffffff'));
      lines.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(at.x + s * 0.01, at.y + 0.026, at.z - 0.036), V(at.x + s * 0.024, at.y + 0.036, at.z - 0.004), V(at.x + s * 0.018, at.y + 0.022, at.z + 0.038)]), 10, 0.0045, 6), '#2a1710'));
      const nose = surface(V(s * 0.038, 1.625, 2), V(0, 0, -1)) ?? V(s * 0.038, 1.625, 1.47);
      lines.push(ball(V(nose.x, nose.y, nose.z - 0.006), 0.015, 0.022, 0.012, '#1a0c08'));
    }
    add(this.neck, lines, { offset: NECK });
    add(this.neck, eyes, { pair: GLOSS, offset: NECK });

    if (tack) {
      const leather = '#5a2d17', gold = '#e8b54a';
      const trimBlanket = (c, p) => { if (Math.abs(p.x) > 0.255 || p.z > 0.26 || p.z < -0.31) c.set(gold); };
      add(this.body, [bit('blanket', blanket, trimBlanket), bit('saddle', leather, strands(0.2, 30)), bit('girth', '#3a1c0e')], { outline: 0.01 });
      add(this.neck, [bit('bridle', leather), bit('bit', '#d9dee6')], { offset: NECK });
      // Étriers.
      const metal = mat('#c9ccd6', { rough: 0.22, metal: 0.9 }), strap = mat(leather, { rough: 0.6 });
      for (const s of [-1, 1]) {
        const top = V(s * 0.27, 1.5, 0.02), bottom = V(s * 0.37, 1.14, 0.13);
        const d = bottom.clone().sub(top);
        const rod = mesh(new THREE.CylinderGeometry(0.014, 0.014, d.length(), 8), strap, { parent: this.body });
        rod.position.copy(top).addScaledVector(d, 0.5);
        rod.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
        mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 18), metal, { parent: this.body, pos: [s * 0.37, 1.09, 0.14] });
      }
      this.reinMeshes = [-1, 1].map(() => mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), mat(leather, { rough: 0.6 }), { parent: this.body }));
      this.reinMeshes.forEach((m) => (m.visible = false)); // tant que personne ne les tient
    }

    this.tail = new THREE.Group();
    this.tail.position.set(0, 1.45, -0.76);
    this.body.add(this.tail);
    add(this.tail, [bit('tail', mane, strands(0.55, 40))], { offset: V(0, 1.45, -0.76), outline: 0.012 });

    const upperGeo = bit('upper', coat, thigh), lowerGeo = bit('lower', coat, cannon), hoofGeo = bit('hoof', sock ? '#8a735c' : '#2b211a');
    this.legs = [[-0.165, -0.5], [0.165, -0.5], [-0.155, 0.47], [0.155, 0.47]].map(([x, z]) => {
      const upper = new THREE.Group();
      upper.position.set(x, 1.05, z);
      mesh(upperGeo, MATTE, { parent: upper, outline: 0.01 });
      const lower = new THREE.Group();
      lower.position.y = -0.52;
      mesh(lowerGeo, MATTE, { parent: lower, outline: 0.009 });
      mesh(hoofGeo, MATTE, { parent: lower });
      upper.add(lower);
      this.body.add(upper);
      return { upper, lower, front: z > 0 };
    });
    if (unicorn) {
      this.horn = mesh(new THREE.ConeGeometry(0.045, 0.5, 10, 8).translate(0, 0.25, 0), mat('#ffe7a0', { glow: [1.6, 2.4] }), { parent: this.neck, pos: [0, 0.69, 0.55], rot: [0.7, 0, 0], cast: false });
    }
    this.gait(0, 0);
  }

  // Les rênes, de la bouche jusqu'aux mains du cavalier.
  reins(hands) {
    if (!this.reinMeshes) return;
    this.reinMeshes.forEach((m, i) => {
      const s = i ? 1 : -1;
      const bit = V(s * 0.085, 1.635, 1.37).sub(NECK).applyEuler(this.neck.rotation).add(NECK);
      const d = hands[i].clone().sub(bit);
      m.visible = true;
      m.position.copy(bit).addScaledVector(d, 0.5);
      m.scale.y = d.length();
      m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    });
  }

  // « phase » avance avec la distance parcourue ; « k » : 0 à l'arrêt, 1 au grand galop.
  // « rear » (0 à 1) : les antérieurs se replient quand le cheval se cabre.
  gait(phase, k, time = 0, { rear = 0, neigh = 0, angle = 0 } = {}) {
    const run = step(k, 0.4, 0.85);
    const move = Math.min(1, k * 4);
    const cycle = phase / (Math.PI * 2);
    this.legs.forEach((leg, i) => {
      const off = WALK[i] * (1 - run) + GALLOP[i] * run;
      const a = (cycle + off) * Math.PI * 2;
      const swing = Math.sin(a) * (0.34 + run * 0.42) * move;
      const lift = Math.max(0, Math.cos(a)) * (0.7 + run * 0.9) * move;
      leg.upper.rotation.x = -swing + (leg.front ? -lift * 0.25 : lift * 0.1);
      leg.lower.rotation.x = leg.front ? lift * 1.1 : lift * 0.8;
      if (rear > 0) {
        const paw = Math.sin(time * 9 + i * 2) * 0.22;
        leg.upper.rotation.x = leg.front ? -rear * (0.75 + paw) : angle - rear * 0.12;
        leg.lower.rotation.x = leg.front ? rear * (1.7 - paw) : rear * 0.2;
      }
    });
    const beat = Math.sin(cycle * Math.PI * 2 * (run > 0.5 ? 1 : 2));
    this.body.position.y = beat * (0.025 + run * 0.09) * move + Math.sin(time * 1.6) * 0.004;
    this.body.rotation.x = Math.sin(cycle * Math.PI * 2 + 1) * 0.07 * run;
    // La tête hoche au pas, se tend au galop, se lève pour hennir.
    const idle = (1 - move) * Math.max(0, Math.sin(time * 0.45)) ** 8 * 0.5;
    this.neck.rotation.x = beat * 0.07 * move * (1 - run) + run * 0.18 + idle - neigh * 0.34;
    this.neck.rotation.y = Math.sin(time * 0.7) * 0.05 * (1 - move) + Math.sin(time * 26) * 0.05 * neigh;
    this.tail.rotation.x = -0.1 - run * 0.85 + Math.sin(time * 2.3 + phase) * 0.06;
    this.tail.rotation.z = Math.sin(time * 1.4) * 0.09 * (1 - run) + Math.sin(time * 7) * 0.2 * rear;
  }
}
