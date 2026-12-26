// Un monde de balade en barque : une rivière en boucle, son eau, ses berges, son ciel et son bateau.
import { THREE, mat, mesh, rng, applyStyle, glowMaterials } from '../core.js';
import { RideWorld } from '../rides/kit.js';
import { frame } from '../track.js';
import { BOATS } from './boats.js';

const UP = new THREE.Vector3(0, 1, 0);
const smooth = THREE.MathUtils.smoothstep;
export const RIVER_SPEED = 4.6;

const vertex = `
  attribute float edge;
  varying vec3 vWorld;
  varying float vEdge;
  #include <fog_pars_vertex>
  void main() {
    vEdge = edge;
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    vec4 mvPosition = viewMatrix * vec4(vWorld, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const fragment = `
  uniform float time, waves, glow, sparkle, toon, night;
  uniform vec3 deep, shallow, sky, sunColor, sunDir, foam, glowColor, boat;
  varying vec3 vWorld;
  varying float vEdge;
  #include <fog_pars_fragment>
  void main() {
    vec2 p = vWorld.xz;
    vec3 n = vec3(0.0, 1.0, 0.0);
    n.x += (cos(p.x * 0.9 + time * 1.3 + sin(p.y * 0.5) * 2.0) * 0.07 + cos((p.x + p.y) * 2.3 - time * 1.9) * 0.035) * waves;
    n.z += (cos(p.y * 1.1 + time * 1.1 + sin(p.x * 0.4) * 2.0) * 0.07 + sin((p.x - p.y) * 2.9 + time * 2.3) * 0.03) * waves;
    n = normalize(n);
    vec3 v = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 col = mix(deep, shallow, smoothstep(0.45, 1.0, vEdge));
    col = mix(col, sky, clamp(fres * 0.48 + 0.03, 0.0, 1.0));
    vec3 r = reflect(-v, n);
    col += sunColor * pow(max(dot(r, sunDir), 0.0), 140.0) * 1.8;
    float s = sin(p.x * 7.0 + time * 2.0 + sin(p.y * 2.0)) * sin(p.y * 6.0 - time * 2.6);
    col += sparkle * smoothstep(0.955, 1.0, s) * sunColor * 0.55;
    float shore = vEdge + sin(p.x * 2.0 + time * 1.5) * 0.025 + sin(p.y * 2.7 - time) * 0.025;
    float froth = smoothstep(0.9, 1.0, shore);
    // Le sillage du bateau : deux ronds d'écume qui s'élargissent.
    float d = distance(p, boat.xz);
    froth = max(froth, smoothstep(0.55, 1.0, sin(d * 5.0 - time * 5.0)) * smoothstep(5.0, 1.6, d) * 0.3);
    if (toon > 0.5) {
      col = mix(deep, shallow, step(0.55, 0.5 + 0.5 * sin(p.x * 0.5 + time + sin(p.y * 0.4) * 2.0)) * 0.45 + smoothstep(0.55, 1.0, vEdge) * 0.55);
      col = mix(col, sky, step(0.6, fres) * 0.55);
      froth = step(0.45, froth);
    }
    col = mix(col, foam, froth * 0.72);
    col += glowColor * glow * (0.45 + 0.55 * sin(p.x * 0.7 + p.y * 0.5 + time * 1.2)) * (0.2 + smoothstep(0.55, 1.0, vEdge));
    col *= 1.0 - night * 0.55;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

// Ruban d'eau : « edge » vaut 0 au milieu de la rivière et 1 sur les bords.
function waterRibbon(curve, segments, width, y) {
  const across = 8;
  const pos = [], edge = [], idx = [];
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = (i % segments) / segments;
    curve.getPointAt(u, p);
    curve.getTangentAt(u, t);
    const l = Math.hypot(t.x, t.z);
    for (let j = 0; j <= across; j++) {
      const k = (j / across) * 2 - 1;
      pos.push(p.x + (t.z / l) * k * width * 0.5, y, p.z - (t.x / l) * k * width * 0.5);
      edge.push(Math.abs(k));
      if (i < segments && j < across) {
        const a = i * (across + 1) + j, b = a + across + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

export class RiverWorld {
  constructor(def, renderer, makeEffects) {
    this.def = def;
    this.scene = new THREE.Scene();
    this.effects = makeEffects(this.scene);
    this.confetti = this.effects.confetti;
    this.random = rng(def.seed * 131);
    this.updaters = [];
    this.triggers = [];
    this.tmp = frame();
    this.dusk = 0;
    this.u = 0.01;
    this.speed = 1;
    this.width = def.width ?? 10;

    const curve = new THREE.CatmullRomCurve3(def.course.map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
    curve.arcLengthDivisions = 1200;
    this.curve = curve;
    this.length = curve.getLength();
    const N = Math.ceil(this.length / 1.5);
    // « track » : ce que le terrain et les outils de décor des voyages attendent.
    this.track = { P: curve.getSpacedPoints(N), N, length: this.length, marks: {} };
    this.grid = new Map();
    this.track.P.forEach((p) => {
      const key = `${Math.floor(p.x / 12)},${Math.floor(p.z / 12)}`;
      if (!this.grid.has(key)) this.grid.set(key, []);
      this.grid.get(key).push(p);
    });

    const firstGlow = glowMaterials.length;
    this.buildSky(renderer);
    this.buildWater();
    if (def.land) this.buildLand();
    this.boat = BOATS[def.boat](this);
    this.scene.add(this.boat.group);
    def.build(this);
    this.glows = glowMaterials.splice(firstGlow);
    this.applyGlow();
    applyStyle(this.scene);
  }

  buildWater() {
    const W = this.def.water, L = this.def.look;
    const c = (hex) => ({ value: new THREE.Color(hex) });
    this.water = new THREE.ShaderMaterial({
      fog: true,
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        time: { value: 0 }, waves: { value: W.waves ?? 1 }, glow: { value: W.glow ?? 0 }, sparkle: { value: W.sparkle ?? 0.5 }, toon: { value: 0 }, night: { value: 0 },
        deep: c(W.deep), shallow: c(W.shallow), sky: c(W.sky ?? L.hor), sunColor: c(L.sun), sunDir: { value: this.sunDir.clone() },
        foam: c(W.foam ?? '#eafaff'), glowColor: c(W.glowColor ?? '#40ffe0'), boat: { value: new THREE.Vector3() },
      },
    });
    const surface = new THREE.Mesh(waterRibbon(this.curve, Math.ceil(this.length / 2), this.width + 1.6, 0.08), this.water);
    this.scene.add(surface);
  }

  // Distance à l'axe de la rivière (au-delà de 60 m, on ne précise plus).
  distance(x, z) {
    let best = 3600;
    const gx = Math.floor(x / 12), gz = Math.floor(z / 12);
    for (let ring = 0; ring <= 5; ring++) {
      if (best < ((ring - 1) * 12) ** 2) break;
      for (let dx = -ring; dx <= ring; dx++) {
        for (let dz = -ring; dz <= ring; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
          for (const p of this.grid.get(`${gx + dx},${gz + dz}`) ?? []) {
            const d = (p.x - x) ** 2 + (p.z - z) ** 2;
            if (d < best) best = d;
          }
        }
      }
    }
    return Math.sqrt(best);
  }

  // Le terrain : lit de la rivière, berge douce, puis le relief propre au monde.
  buildLand() {
    const { land, color, cell = 4.5, margin = 110 } = this.def;
    const half = this.width / 2;
    this.terrain({
      carve: false, cell, margin, color,
      height: (x, z) => {
        const d = this.distance(x, z) - half;
        if (d < -0.4) return -1.3;
        const shore = land(d, x, z);
        return d < 1.1 ? THREE.MathUtils.lerp(-1.3, shore, smooth(d, -0.4, 1.1)) : shore;
      },
    });
  }

  // Point sur la rivière au paramètre « u », décalé de « off » mètres vers la gauche.
  side(u, off = 0, y = 0, out = new THREE.Vector3()) {
    const uu = ((u % 1) + 1) % 1;
    this.curve.getPointAt(uu, out);
    const t = this.curve.getTangentAt(uu, this.sideTangent ??= new THREE.Vector3());
    const l = Math.hypot(t.x, t.z);
    out.x += (t.z / l) * off;
    out.z -= (t.x / l) * off;
    out.y = y;
    return out;
  }

  heading(u) {
    const t = this.curve.getTangentAt(((u % 1) + 1) % 1, this.headingTangent ??= new THREE.Vector3());
    return Math.atan2(t.x, t.z);
  }

  // Des emplacements sur les berges : « near » et « far » comptés depuis le bord de l'eau.
  banks(count, { from = 0, to = 1, near = 1.5, far = 30, gap = near, ground = true, side = 0, bias = 1.4, scale = [0.8, 1.3], face = false } = {}) {
    const out = [];
    const half = this.width / 2;
    for (let i = 0; i < count * 3 && out.length < count; i++) {
      const u = this.rand(from, to);
      const s = side || (this.random() < 0.5 ? -1 : 1);
      const off = s * (half + near + Math.pow(this.random(), bias) * (far - near));
      const p = this.side(u, off);
      if (this.distance(p.x, p.z) - half < gap - 0.1) continue;
      p.y = ground && this.ground ? this.ground(p.x, p.z) : 0;
      p.s = this.rand(...scale);
      // « face » : tourné vers la rivière.
      p.ry = face ? this.heading(u) + (s > 0 ? -Math.PI / 2 : Math.PI / 2) : this.random() * Math.PI * 2;
      p.u = u;
      out.push(p);
    }
    return out;
  }

  // Pose un groupe au bord de l'eau, tourné vers elle.
  place(object, u, off, y = null, turn = 0) {
    this.side(u, off, 0, object.position);
    object.position.y = y ?? (this.ground ? this.ground(object.position.x, object.position.z) : 0);
    object.rotation.y = this.heading(u) + (off > 0 ? -Math.PI / 2 : Math.PI / 2) + turn;
    this.scene.add(object);
    return object;
  }

  get zone() {
    let name = '';
    for (const z of this.def.zones) if (this.u >= z.from) name = z.name;
    return name;
  }

  reset() { this.u = 0.01; }

  update(dt, time, toon = false) {
    this.u = (this.u + (dt * RIVER_SPEED * this.speed * (this.mult ?? 1)) / this.length) % 1;
    const boat = this.boat.group;
    this.side(this.u, this.off ?? 0, 0, boat.position);
    boat.position.y = 0.06 + Math.sin(time * 1.5) * 0.05;
    boat.rotation.set(Math.sin(time * 1.1) * 0.014, this.heading(this.u) + (this.helm ?? 0) * 0.22, Math.sin(time * 1.3) * 0.022 + (this.helm ?? 0) * 0.05);
    this.boat.animate?.(dt, time);
    this.water.uniforms.time.value = time;
    this.water.uniforms.toon.value = toon ? 1 : 0;
    this.water.uniforms.night.value = this.dusk;
    this.water.uniforms.boat.value.copy(boat.position);
    this.sky.uniforms.time.value = time;
    this.sun.target.position.copy(boat.position);
    this.sun.position.copy(boat.position).addScaledVector(this.sunDir, 150);
    for (const fn of this.updaters) fn(dt, time, this);
  }

  cameraPose(view, out, look) {
    const b = this.boat.group.position;
    const fwd = (this.fwd ??= new THREE.Vector3()).set(Math.sin(this.heading(this.u)), 0, Math.cos(this.heading(this.u)));
    out.up.copy(UP);
    if (view === 'barque') {
      const yaw = Math.atan2(fwd.x, fwd.z) + look.yaw;
      const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(yaw) * Math.cos(look.pitch));
      out.pos.copy(b).addScaledVector(fwd, -(this.boat.back ?? 1.5));
      out.pos.y += this.boat.eye ?? 2.4;
      out.target.copy(out.pos).addScaledVector(dir, 10);
      out.target.y -= 0.8;
      out.fov = 72;
      out.stiff = 7;
    } else if (view === 'proue') {
      // À la proue, au ras de l'eau, rien ne gêne le regard.
      const yaw = Math.atan2(fwd.x, fwd.z) + look.yaw;
      out.pos.copy(b).addScaledVector(fwd, 3.4);
      out.pos.y += 1.35;
      out.target.set(out.pos.x + Math.sin(yaw) * Math.cos(look.pitch) * 10, out.pos.y + Math.sin(look.pitch) * 10 - 0.4, out.pos.z + Math.cos(yaw) * Math.cos(look.pitch) * 10);
      out.fov = 70;
      out.stiff = 7;
    } else if (view === 'ciel') {
      // Sous une voûte, la vue d'ensemble reste à mi-hauteur.
      if (this.def.ceiling) this.side(this.u - 15 / this.length, 3, this.def.ceiling * 0.74, out.pos);
      else this.side(this.u - 20 / this.length, 8, 24, out.pos);
      this.side(this.u + 8 / this.length, 0, 0, out.target);
      out.fov = 55 * (1 + look.pitch * -0.2);
      out.stiff = 2;
    } else {
      const sway = Math.sin(this.u * Math.PI * 18);
      const near = this.def.tight ?? false;
      this.side(this.u - 11 / this.length, near ? 2.2 : 3.6 + sway * 2.2, near ? 3.4 : 4.2 + sway * 0.9, out.pos);
      this.side(this.u + 6 / this.length, 0, 1.5 + Math.max(0, look.pitch) * 14, out.target);
      out.fov = near ? 64 : 56;
      out.stiff = 1.9;
    }
    out.stiff *= Math.max(1, this.speed);
    return out;
  }
}

// Les outils de décor des voyages servent aussi ici.
for (const name of ['buildSky', 'setDusk', 'applyGlow', 'terrain', 'scatter', 'billboards', 'particles', 'mesh', 'add', 'rand', 'pick', 'animate', 'follow', 'dispose']) {
  RiverWorld.prototype[name] = RideWorld.prototype[name];
}
