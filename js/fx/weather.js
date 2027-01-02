// Le temps qui passe (1) et le temps qu'il fait (4) : heures, pluie, brume, neige,
// nuages que l'on traverse tout là-haut (30) et avions à banderole (31).
import { THREE, U, rng, smooth, toward } from './common.js';
import { paint, box, cyl, ball, cone, put, group, bake } from '../park/kit.js';
import { WHEELS, ATTRACTIONS, TOWER } from '../layout.js';

export const abri = { on: false }; // vrai quand tout le monde est dans une salle couverte
export const DAY = 480; // secondes pour un jour et une nuit complets

// Repères du cycle : [instant, soir, nuit, doré, hauteur du soleil (°), azimut (°)].
const KEYS = [
  [0.0, 0.45, 0.0, 0.95, 11, 82],
  [0.08, 0.0, 0.0, 0.3, 24, 70],
  [0.15, 0.0, 0.0, 0.0, 38, 60],
  [0.3, 0.0, 0.0, 0.0, 58, 30],
  [0.46, 0.0, 0.0, 0.0, 40, -18],
  [0.56, 0.0, 0.0, 1.0, 15, -48],
  [0.64, 0.7, 0.0, 0.55, 8, -62],
  [0.72, 1.0, 0.95, 0.0, 30, -40],
  [0.9, 1.0, 0.95, 0.0, 36, 40],
  [0.96, 0.8, 0.2, 0.65, 10, 84],
  [1.0, 0.45, 0.0, 0.95, 11, 82],
];
export function hourOf(phase) {
  let i = 0;
  while (i < KEYS.length - 2 && phase >= KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = smooth((phase - a[0]) / (b[0] - a[0]));
  const mix = (n) => a[n] + (b[n] - a[n]) * k;
  return { dusk: mix(1), night: mix(2), gold: mix(3), elevation: mix(4), azimuth: mix(5) };
}
export const HOUR_NAMES = (p) => (p < 0.08 ? 'Aube' : p < 0.15 ? 'Matin' : p < 0.5 ? 'Plein jour' : p < 0.61 ? 'Heure dorée' : p < 0.71 ? 'Crépuscule' : p < 0.92 ? 'Nuit' : 'Aube');

const WEATHERS = {
  soleil: { name: 'Grand soleil', cover: 0, fog: 1, rain: 0, snow: 0 },
  nuages: { name: 'Nuageux', cover: 0.62, fog: 0.9, rain: 0, snow: 0 },
  pluie: { name: 'Pluie fine', cover: 0.92, fog: 0.72, rain: 1, snow: 0 },
  brume: { name: 'Brume du matin', cover: 0.4, fog: 0.42, rain: 0, snow: 0 },
  neige: { name: 'Neige', cover: 0.78, fog: 0.66, rain: 0, snow: 1 },
};
export const WEATHER_CHOICES = ['auto', 'soleil', 'pluie', 'brume', 'neige'];
export const WEATHER_LABELS = { auto: 'Variable', soleil: 'Grand soleil', pluie: 'Pluie fine', brume: 'Brume', neige: 'Neige' };
// La météo « variable » : une suite tranquille, où le soleil domine.
const RUN = [['soleil', 150], ['nuages', 30], ['pluie', 55], ['soleil', 100], ['brume', 40], ['soleil', 130], ['nuages', 25], ['neige', 60], ['soleil', 80]];

function fall(count, snow) {
  const r = rng(snow ? 41 : 40);
  const per = snow ? 1 : 2;
  const pos = new Float32Array(count * per * 3), end = new Float32Array(count * per);
  for (let i = 0; i < count; i++) {
    const x = r() * 60, y = r() * 32, z = r() * 60;
    for (let k = 0; k < per; k++) {
      pos.set([x, y, z], (i * per + k) * 3);
      end[i * per + k] = k;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const uniforms = { time: U.time, wind: U.wind, center: { value: new THREE.Vector3() }, amount: { value: 0 }, scale: { value: 600 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float end;
      uniform float time, wind, scale;
      uniform vec3 center;
      varying float vFade;
      void main() {
        vec3 p = position;
        float speed = ${snow ? '1.9 + fract(position.x * 7.3) * 1.2' : '21.0 + fract(position.x * 7.3) * 6.0'};
        p.y = mod(position.y - time * speed, 32.0);
        p.x = mod(position.x + time * wind * ${snow ? '1.4' : '3.0'} - center.x + 30.0, 60.0) - 30.0;
        p.z = mod(position.z - center.z + 30.0, 60.0) - 30.0;
        ${snow ? 'p.x += sin(time * 1.3 + position.z) * 0.5; p.z += cos(time * 1.1 + position.x) * 0.5;' : 'p.x -= end * wind * 0.14;'}
        p.xz += center.xz;
        p.y += center.y - 14.0${snow ? '' : ' + end * 0.7'};
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        ${snow ? 'gl_PointSize = min(9.0, (0.11 + fract(position.y * 3.1) * 0.07) * scale / -mv.z);' : ''}
        vFade = smoothstep(1.2, 4.0, -mv.z) * (1.0 - end * 0.7);
      }`,
    fragmentShader: snow
      ? `uniform float amount; varying float vFade;
         void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.97, 0.98, 1.0, amount * vFade * smoothstep(0.5, 0.2, d)); }`
      : `uniform float amount; varying float vFade;
         void main() { gl_FragColor = vec4(0.78, 0.85, 0.96, amount * 0.46 * vFade); }`,
  });
  const object = snow ? new THREE.Points(geo, material) : new THREE.LineSegments(geo, material);
  object.frustumCulled = false;
  object.visible = false;
  return { object, uniforms };
}

// Une mer de nuages que les manèges les plus hauts percent.
// Un cumulus : un dessous presque plat, des bosses bien découpées sur le dessus.
function cumulus() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d');
  const r = rng(83);
  const blob = (x, y, radius, alpha, tone = 255) => {
    const grad = g.createRadialGradient(x, y - radius * 0.2, radius * 0.15, x, y, radius);
    grad.addColorStop(0, `rgba(${tone},${tone},${tone},${alpha})`);
    grad.addColorStop(0.72, `rgba(${tone},${tone},${tone},${alpha * 0.82})`);
    grad.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
  };
  for (let i = 0; i < 16; i++) blob(46 + i * 11, 112 + r() * 8, 18 + r() * 8, 0.55, 224);
  for (let i = 0; i < 44; i++) {
    const t = r(), x = 34 + t * 188, lift = Math.sin(t * Math.PI);
    blob(x, 108 - r() * lift * 56, 10 + r() * 20 * (0.4 + lift), 0.62, 236 + Math.floor(r() * 19));
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function cloudLayer() {
  const r = rng(303);
  const list = [];
  const add = (x, y, z, size) => list.push({ x, y, z, size, phase: r() * 6 });
  // Au-dessus de chaque manège qui monte très haut : on est sûr de les traverser.
  const tall = [ATTRACTIONS.chaises, TOWER, { x: 31, z: -78 }, { x: -42, z: -84 }, { x: 72, z: 122 }, ...WHEELS];
  for (const t of tall) for (let i = 0; i < 4; i++) add(t.x + (r() - 0.5) * 46, 104 + r() * 44, t.z + (r() - 0.5) * 46, 16 + r() * 16);
  for (let i = 0; i < 90; i++) add((r() - 0.5) * 460, 110 + r() * 55, (r() - 0.5) * 460, 24 + r() * 26);
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(2, 1.25);
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  geo.setAttribute('uv', quad.attributes.uv);
  geo.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((c) => [c.x, c.y, c.z, c.size])), 4));
  geo.instanceCount = list.length;
  const uniforms = { time: U.time, map: { value: cumulus() }, tint: { value: new THREE.Color('#ffffff') }, opacity: { value: 0.8 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 at;
      uniform float time;
      varying vec2 vUv;
      varying float vNear;
      void main() {
        vUv = uv;
        vec3 c = at.xyz + vec3(sin(time * 0.02 + at.x) * 12.0, sin(time * 0.11 + at.z) * 1.5, 0.0);
        vec4 mv = viewMatrix * vec4(c, 1.0);
        mv.xy += position.xy * at.w;
        vNear = smoothstep(2.0, at.w * 0.8, length(c - cameraPosition));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 tint;
      uniform float opacity;
      varying vec2 vUv;
      varying float vNear;
      void main() {
        vec4 t = texture2D(map, vUv);
        float a = t.a * opacity * (0.25 + 0.75 * vNear);
        if (a < 0.012) discard;
        gl_FragColor = vec4(tint * t.rgb * (0.8 + vUv.y * 0.3), a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  // Combien la caméra est-elle plongée dans un nuage ? De 0 à 1.
  const inside = (p) => {
    let k = 0;
    if (p.y < 80) return 0;
    for (const c of list) {
      const x = c.x + Math.sin(U.time.value * 0.02 + c.x) * 12;
      const d = Math.hypot(p.x - x, (p.y - c.y) * 1.7, p.z - c.z) / c.size;
      if (d < 1) k = Math.max(k, smooth((1 - d) * 1.6));
    }
    return k;
  };
  return { mesh, uniforms, inside };
}

function banner(text, color) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const g = c.getContext('2d');
  const draw = (words) => {
    g.fillStyle = color;
    g.fillRect(0, 0, 1024, 128);
    g.fillStyle = '#fff8f0';
    g.fillRect(8, 8, 1008, 112);
    g.fillStyle = '#1d2150';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 82;
    do g.font = `400 ${size--}px "Shrikhand", "Figtree", system-ui, sans-serif`;
    while (g.measureText(words).width > 960);
    g.fillText(words, 512, 68);
  };
  draw(text);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(26, 3.25, 40, 1).translate(-19, 0, 0);
  const material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = U.time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float time;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float tail = clamp((-position.x - 6.0) / 26.0, 0.0, 1.0);
        transformed.z += sin(position.x * 0.45 + time * 7.0) * 0.9 * tail;
        transformed.y += sin(position.x * 0.3 + time * 5.0) * 0.25 * tail;`);
    // Vue de dos, la toile se lit aussi à l'endroit.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2(1.0 - vMapUv.x, vMapUv.y));`);
  };
  material.customProgramCacheKey = () => 'banderole';
  let shown = text;
  return {
    mesh: new THREE.Mesh(geo, material),
    write(words) {
      if (words === shown) return;
      shown = words;
      draw(words);
      map.needsUpdate = true;
    },
  };
}

function plane(parent, color, words) {
  const root = group(parent);
  const body = group(root);
  put(body, cyl(0.75, 0.45, 5.4, 12).rotateZ(-Math.PI / 2), paint(color, { rough: 0.35, metal: 0.3 }), [0, 0, 0]);
  put(body, ball(0.75, 14, 10), paint(color, { rough: 0.35, metal: 0.3 }), [2.7, 0, 0]);
  put(body, box(1.5, 0.18, 9), paint('#fff7ef'), [0.6, 0.1, 0]);
  put(body, box(0.9, 0.14, 3.2), paint('#fff7ef'), [-2.4, 0.15, 0]);
  put(body, box(1, 1.3, 0.14), paint('#ffc531'), [-2.5, 0.8, 0]);
  put(body, ball(0.5, 10, 8), paint('#9fdcff', { rough: 0.05, metal: 0.5 }), [0.9, 0.65, 0], null, [1.4, 0.8, 0.8]);
  for (const s of [-1, 1]) {
    put(body, cyl(0.06, 0.06, 1.1, 5), paint('#33294a'), [1.1, -0.9, s * 0.8]);
    put(body, cyl(0.3, 0.3, 0.22, 12).rotateX(Math.PI / 2), paint('#1c1a22'), [1.1, -1.45, s * 0.8]);
  }
  bake(body, { cast: false });
  const prop = put(root, box(0.1, 2.4, 0.22), paint('#33294a'), [3.45, 0, 0]);
  const flag = banner(words, color);
  root.add(flag.mesh);
  put(root, cyl(0.03, 0.03, 3.4, 4).rotateZ(Math.PI / 2), paint('#33294a'), [-4.3, 0, 0]);
  return { root, prop, flag };
}

export class Weather {
  constructor(scene, { store, recall }) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.store = store;
    this.cycling = recall('cycle') !== 'off';
    this.choice = WEATHER_CHOICES.includes(recall('weather')) ? recall('weather') : 'auto';
    this.phase = 0.17;
    this.force = null; // une heure imposée le temps d'un spectacle
    this.kind = this.choice === 'auto' ? 'soleil' : this.choice;
    this.step = 0;
    this.left = RUN[0][1];
    this.air = { cover: 0, fog: 1, rain: 0, snow: 0, gold: 0, dir: new THREE.Vector3(0.6, 0.6, 0.4) };
    this.hour = hourOf(this.phase);
    this.rain = fall(2600, false);
    this.flakes = fall(3200, true);
    this.clouds = cloudLayer();
    this.group.add(this.rain.object, this.flakes.object, this.clouds.mesh);
    this.planes = [plane(this.group, '#e2475f', 'Bienvenue au Parc Tourbillon'), plane(this.group, '#3f7fd8', 'Parc des pistes : par ici la glisse')];
    this.mist = document.createElement('div');
    this.mist.id = 'cloud-veil';
    this.mist.setAttribute('aria-hidden', 'true');
    document.body.append(this.mist);
    this.veil = 0;
  }

  setCycle(on) {
    this.cycling = on;
    this.store('cycle', on ? 'on' : 'off');
    if (!on) this.phase = 0.2;
  }

  setWeather(choice) {
    this.choice = choice;
    this.store('weather', choice);
    if (choice !== 'auto') this.kind = choice;
    else (this.kind = 'soleil'), (this.step = 0), (this.left = 45);
  }

  get name() { return WEATHERS[this.kind].name; }

  // Fait avancer l'heure et le temps ; « evening » : la soirée demandée par le bouton.
  update(dt, evening) {
    if (this.cycling && !evening) this.phase = (this.phase + dt / DAY) % 1;
    if (this.choice === 'auto') {
      this.left -= dt;
      if (this.left <= 0) {
        this.step = (this.step + 1) % RUN.length;
        [this.kind, this.left] = RUN[this.step];
      }
    }
    const goal = WEATHERS[this.kind], air = this.air;
    air.cover = toward(air.cover, goal.cover, dt * 0.22);
    air.fog = toward(air.fog, goal.fog, dt * 0.2);
    air.rain = toward(air.rain, goal.rain, dt * 0.3);
    air.snow = toward(air.snow, goal.snow, dt * 0.3);
    // Le sol se mouille vite, sèche lentement ; la neige tient un moment.
    U.wet.value = toward(U.wet.value, air.rain > 0.5 ? 1 : 0, dt * (air.rain > 0.5 ? 0.11 : 0.018));
    U.snow.value = toward(U.snow.value, air.snow > 0.5 ? 1 : 0, dt * (air.snow > 0.5 ? 0.07 : 0.025));
    U.wind.value = 0.28 + air.rain * 0.3 + air.cover * 0.15 + Math.sin(U.time.value * 0.13) * 0.14;
    // Sans cycle, on reste en plein jour (ou en soirée, sur demande).
    this.hour = this.force !== null ? hourOf(this.force)
      : this.cycling && !evening ? hourOf(this.phase) : { dusk: evening ? 1 : 0, night: 0, gold: 0, elevation: null, azimuth: null };
    air.gold = this.hour.gold;
    if (this.hour.elevation === null) air.path = null;
    else {
      const e = (this.hour.elevation * Math.PI) / 180, a = (this.hour.azimuth * Math.PI) / 180;
      air.dir.set(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
      air.path = air.dir;
    }
  }

  // La nuit et le soir tels que le reste du jeu doit les voir.
  get dusk() { return this.hour.dusk; }
  get night() { return this.hour.night; }
  get sky() { return { gold: this.air.gold, cover: this.air.cover, fog: this.air.fog, dir: this.air.path, moon: this.hour.night }; }

  // « words » : ce que la seconde banderole annonce.
  animate(dt, time, words) {
    this.planes.forEach((p, i) => {
      const lap = time * (i ? -0.052 : 0.063) + i * 2.6, radius = i ? 150 : 105;
      p.root.position.set(Math.sin(lap) * radius, (i ? 66 : 52) + Math.sin(time * 0.4 + i) * 2, Math.cos(lap) * radius - 20);
      p.root.rotation.set(0, lap + (i ? Math.PI : 0), Math.sin(time * 0.7 + i) * 0.04);
      p.prop.rotation.x = time * 40;
    });
    if (words) this.planes[1].flag.write(words);
  }

  // Avant de dessiner une image : la pluie accompagne la caméra qui regarde.
  before(camera, height) {
    for (const [fx, amount] of [[this.rain, this.air.rain], [this.flakes, this.air.snow]]) {
      fx.object.visible = amount > 0.01 && !abri.on;
      fx.uniforms.amount.value = amount;
      fx.uniforms.center.value.copy(camera.position);
      fx.uniforms.scale.value = height;
    }
    const tint = this.clouds.uniforms.tint.value;
    tint.set('#ffffff').lerp(new THREE.Color('#ffc99a'), this.air.gold * 0.6).lerp(new THREE.Color('#3b3f6e'), this.hour.dusk * 0.82).lerp(new THREE.Color('#aab3c2'), this.air.cover * 0.55);
    tint.lerp(new THREE.Color('#20264f'), this.hour.night * 0.75);
    this.clouds.uniforms.opacity.value = (0.62 + this.air.cover * 0.3) * (1 - this.hour.night * 0.55);
    // Pris dans un nuage : tout blanchit.
    const k = this.clouds.inside(camera.position);
    if (Math.abs(k - this.veil) > 0.01) {
      this.veil = k;
      this.mist.style.opacity = (k * 0.82).toFixed(2);
      this.mist.style.backgroundColor = `#${tint.getHexString()}`;
    }
  }

  // Hors de la promenade, plus de voile.
  clear() {
    if (this.veil) (this.veil = 0), (this.mist.style.opacity = '0');
  }
}
