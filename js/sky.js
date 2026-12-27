// Ciel, lumières et ambiance : jour ou soir, dessin animé ou réaliste.
import { THREE, rng, mat, mesh, glowMaterials, isTouch } from './core.js';

const LOOKS = {
  toon: {
    day: { top: '#2a8cf5', hor: '#bdeeff', bot: '#a8dc8c', sun: '#fff2c2', sunI: 2.1, hs: '#e6f6ff', hg: '#86b872', hi: 1.55, fog: '#bdeeff', near: 190, far: 680, exp: 1, dir: [0.45, 0.78, 0.42] },
    dusk: { top: '#1b1a58', hor: '#ff8f92', bot: '#3c2f60', sun: '#ffad80', sunI: 1.0, hs: '#9b94ee', hg: '#55446e', hi: 1.35, fog: '#8c5a8c', near: 110, far: 560, exp: 1, dir: [-0.55, 0.22, -0.6] },
  },
  real: {
    day: { top: '#2f66b4', hor: '#d9e0e4', bot: '#8d8a6c', sun: '#ffdcae', sunI: 3.6, hs: '#bcd0ee', hg: '#6d5c3e', hi: 0.55, fog: '#b7c7d8', near: 130, far: 760, exp: 0.9, dir: [0.68, 0.44, 0.4] },
    dusk: { top: '#101736', hor: '#d67f57', bot: '#292336', sun: '#ff9560', sunI: 1.3, hs: '#6270b4', hg: '#3b2c38', hi: 0.85, fog: '#56424f', near: 70, far: 500, exp: 1.05, dir: [-0.55, 0.16, -0.62] },
  },
};

const vertex = `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const fragment = `
  uniform vec3 top, hor, bot, haze, sunColor, sunDir;
  uniform float clouds, stars, time, high, cover;
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(vec3(i, 0.0)), hash(vec3(i + vec2(1, 0), 0.0)), f.x),
               mix(hash(vec3(i + vec2(0, 1), 0.0)), hash(vec3(i + vec2(1, 1), 0.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 6; i++) {
      v += a * noise(p);
      p = mat2(1.62, 1.18, -1.18, 1.62) * p;
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = h > 0.0 ? mix(hor, top, pow(h, 0.55)) : mix(hor, bot, min(1.0, -h * 3.0));
    // Vu de très haut, le bas du ciel prend la teinte de la brume : le bord du monde disparaît.
    col = mix(col, haze, high * (1.0 - smoothstep(-0.02, 0.07, h)));
    float s = max(dot(d, sunDir), 0.0);
    col += sunColor * (smoothstep(0.9990, 0.9994, s) * 2.5 + pow(s, 14.0) * 0.28);
    if (clouds > 0.0 && h > 0.02) {
      vec2 p = d.xz / (h + 0.16) * 1.25 + vec2(time * 0.004, time * 0.001);
      float n = fbm(p);
      float c = smoothstep(0.50 - cover * 0.3, 0.74 - cover * 0.24, n) * smoothstep(0.02, 0.16, h) * clouds;
      // Plus clair du côté du soleil, plus sombre au cœur du nuage.
      float lit = clamp((n - fbm(p + sunDir.xz * 0.16)) * 4.0 + 0.55, 0.0, 1.0);
      vec3 shadowed = mix(hor, top, 0.35) * 0.82;
      vec3 bright = mix(hor, vec3(1.08), 0.75) + sunColor * (0.08 + pow(s, 5.0) * 0.45);
      col = mix(col, mix(shadowed, bright, lit), c * 0.94);
    }
    if (stars > 0.0 && h > 0.0) {
      vec3 cell = floor(d * 190.0);
      float r = hash(cell);
      if (r > 0.9965) {
        float tw = 0.6 + 0.4 * sin(time * 2.0 + r * 900.0);
        col += vec3(tw) * stars * smoothstep(0.02, 0.3, h) * smoothstep(0.5, 0.15, length(fract(d * 190.0) - 0.5));
      }
    }
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const NIGHT_SKY = new THREE.Color('#6a58b0'), NIGHT_GROUND = new THREE.Color('#1a0f24'), NIGHT_FOG = new THREE.Color('#06030e');

export class Atmosphere {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;
    this.uniforms = {
      top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() },
      sunColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
      clouds: { value: 0 }, stars: { value: 0 }, time: { value: 0 },
      haze: { value: new THREE.Color() }, high: { value: 0 }, cover: { value: 0 },
    };
    const skyMat = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vertex, fragmentShader: fragment, side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), skyMat);
    this.sky.frustumCulled = false;
    scene.add(this.sky);

    this.hemi = new THREE.HemisphereLight();
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    const size = isTouch ? 1024 : 4096;
    this.sun.shadow.mapSize.set(size, size);
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -62;
    c.right = c.top = 62;
    c.near = 10;
    c.far = 320;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.05;
    scene.add(this.hemi, this.sun, this.sun.target);
    scene.fog = new THREE.Fog('#ffffff', 200, 700);

    this.clouds = this.makePuffyClouds();
    scene.add(this.clouds);
    this.envCache = {};
    this.key = '';
  }

  makePuffyClouds() {
    const group = new THREE.Group();
    const r = rng(11);
    const white = mat('#ffffff', { glow: [0.35, 0.08], emissive: '#bfdcff' });
    const geo = new THREE.SphereGeometry(1, 14, 10);
    for (let i = 0; i < 16; i++) {
      const cloud = new THREE.Group();
      const a = (i / 16) * Math.PI * 2 + r() * 0.3;
      const d = 270 + r() * 140;
      cloud.position.set(Math.cos(a) * d, 70 + r() * 70, Math.sin(a) * d);
      for (let k = 0; k < 6; k++) {
        const s = 8 + r() * 12;
        mesh(geo, white, { parent: cloud, pos: [(k - 2.5) * 11 + r() * 6, r() * 5 + (k > 1 && k < 4 ? 6 : 0), r() * 8], scale: [s, s * 0.72, s * 0.8], cast: false, receive: false });
      }
      cloud.lookAt(0, cloud.position.y, 0);
      group.add(cloud);
    }
    group.userData.toonOnly = true;
    return group;
  }

  environment(dusk) {
    const k = dusk > 0.5 ? 'dusk' : 'day';
    if (!this.envCache[k]) {
      const L = LOOKS.real[k];
      const u = {};
      for (const [name, v] of Object.entries(this.uniforms)) u[name] = { value: v.value?.clone ? v.value.clone() : v.value };
      u.top.value.set(L.top); u.hor.value.set(L.hor); u.bot.value.set(L.bot);
      u.sunColor.value.set(L.sun); u.sunDir.value.set(...L.dir).normalize();
      u.clouds.value = 1; u.stars.value = 0;
      const scene = new THREE.Scene();
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({ uniforms: u, vertexShader: vertex, fragmentShader: fragment, side: THREE.BackSide })));
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envCache[k] = pmrem.fromScene(scene, 0.02).texture;
      pmrem.dispose();
    }
    return this.envCache[k];
  }

  // « factor » s'applique à la taille d'origine des ombres.
  shadows(factor) {
    this.shadowBase ??= this.sun.shadow.mapSize.x;
    const size = Math.round(this.shadowBase * factor);
    if (this.sun.shadow.mapSize.x === size) return;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  // Le noir des maisons qui font peur : posé le temps d'une image, puis défait par la fonction rendue.
  darken(k) {
    const u = this.uniforms, scene = this.scene, fog = scene.fog, sun = this.sun, hemi = this.hemi, renderer = this.renderer;
    const colors = [hemi.color, hemi.groundColor, fog.color, u.top.value, u.hor.value, u.bot.value, u.sunColor.value, u.haze.value];
    const kept = colors.map((c) => c.clone());
    const numbers = [sun.intensity, hemi.intensity, fog.near, fog.far, scene.environmentIntensity, u.clouds.value, u.stars.value];
    sun.intensity *= 1 - 0.95 * k;
    hemi.intensity *= 1 - 0.7 * k;
    hemi.color.lerp(NIGHT_SKY, k);
    hemi.groundColor.lerp(NIGHT_GROUND, k);
    fog.color.lerp(NIGHT_FOG, k);
    u.haze.value.copy(fog.color);
    fog.near += (7 - fog.near) * k;
    fog.far += (48 - fog.far) * k;
    scene.environmentIntensity *= 1 - 0.92 * k;
    for (const c of [u.top.value, u.hor.value, u.bot.value]) c.lerp(NIGHT_FOG, k);
    u.sunColor.value.multiplyScalar(1 - k);
    u.clouds.value *= 1 - k;
    u.stars.value = Math.max(u.stars.value, k * 0.5);
    return () => {
      colors.forEach((c, i) => c.copy(kept[i]));
      [sun.intensity, hemi.intensity, fog.near, fog.far, scene.environmentIntensity, u.clouds.value, u.stars.value] = numbers;
    };
  }

  // « night » : le ciel s'assombrit pour un feu d'artifice, sans plonger le parc dans le noir.
  // « air » (facultatif) : heure dorée, ciel couvert, brume et course du soleil.
  update(style, dusk, focus, time, camera, night = 0, air = null) {
    this.uniforms.time.value = time;
    this.sky.position.copy(camera.position);
    const gold = air?.gold ?? 0, cover = air?.cover ?? 0, haze = air?.fog ?? 1, path = air?.dir ?? null, moon = air?.moon ?? 0;
    const key = `${style}:${dusk.toFixed(3)}:${night.toFixed(3)}:${moon.toFixed(2)}:${gold.toFixed(2)}:${cover.toFixed(2)}:${haze.toFixed(2)}:${path ? `${path.x.toFixed(2)},${path.y.toFixed(2)},${path.z.toFixed(2)}` : ''}`;
    if (key !== this.key) {
      this.key = key;
      const a = LOOKS[style].day, b = LOOKS[style].dusk;
      const mix = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), dusk);
      const num = (x, y) => THREE.MathUtils.lerp(x, y, dusk);
      const u = this.uniforms;
      u.top.value.copy(mix(a.top, b.top));
      u.hor.value.copy(mix(a.hor, b.hor));
      u.bot.value.copy(mix(a.bot, b.bot));
      u.sunColor.value.copy(mix(a.sun, b.sun));
      this.dir = new THREE.Vector3(...a.dir).lerp(new THREE.Vector3(...b.dir), dusk).normalize();
      u.sunDir.value.copy(this.dir);
      if (path) {
        this.dir.copy(path);
        u.sunDir.value.copy(path);
      }
      u.clouds.value = style === 'real' ? 1 : Math.min(1, cover * 1.6);
      u.cover.value = cover;
      u.stars.value = Math.max(0, (dusk - 0.35) / 0.65) * (1 - cover * 0.85);
      this.sun.color.copy(u.sunColor.value);
      this.sun.intensity = num(a.sunI, b.sunI);
      this.hemi.color.copy(mix(a.hs, b.hs));
      this.hemi.groundColor.copy(mix(a.hg, b.hg));
      this.hemi.intensity = num(a.hi, b.hi);
      this.scene.fog.color.copy(mix(a.fog, b.fog));
      this.scene.fog.near = num(a.near, b.near);
      this.scene.fog.far = num(a.far, b.far);
      this.renderer.toneMapping = style === 'real' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
      this.renderer.toneMappingExposure = num(a.exp, b.exp);
      this.scene.environment = style === 'real' ? this.environment(dusk) : null;
      this.scene.environmentIntensity = 0.85;
      for (const m of glowMaterials) m.emissiveIntensity = num(...m.userData.glow);
      if (gold > 0) {
        // L'heure dorée (ou l'aube) : horizon orangé, soleil chaud.
        const warm = gold * (1 - dusk * 0.6);
        u.top.value.lerp(new THREE.Color('#4f66ad'), warm * 0.45);
        u.hor.value.lerp(new THREE.Color('#ffb266'), warm * 0.7);
        u.sunColor.value.lerp(new THREE.Color('#ff8f33'), warm * 0.75);
        this.sun.color.copy(u.sunColor.value);
        this.hemi.color.lerp(new THREE.Color('#ffd0a0'), warm * 0.4);
        this.scene.fog.color.lerp(new THREE.Color('#e9a878'), warm * 0.5);
      }
      if (cover > 0) {
        // Ciel couvert : le bleu s'efface, le soleil s'adoucit.
        const grey = (hex) => new THREE.Color(hex).multiplyScalar(1 - dusk * 0.72);
        u.top.value.lerp(grey('#76849a'), cover * 0.82);
        u.hor.value.lerp(grey('#bcc4cf'), cover * 0.8);
        u.sunColor.value.multiplyScalar(1 - cover * 0.8);
        this.sun.intensity *= 1 - cover * 0.62;
        this.hemi.intensity *= 1 + cover * 0.22;
        this.scene.fog.color.lerp(grey('#aeb7c4'), cover * 0.75);
      }
      this.scene.fog.near *= haze * haze;
      this.scene.fog.far *= Math.max(0.24, haze);
      if (night > 0) {
        u.top.value.lerp(new THREE.Color('#040720'), night * 0.92);
        u.hor.value.lerp(new THREE.Color('#2b2356'), night * 0.88);
        u.bot.value.lerp(new THREE.Color('#141028'), night * 0.7);
        u.sunColor.value.multiplyScalar(1 - 0.9 * night);
        u.clouds.value *= 1 - 0.92 * night;
        u.stars.value = Math.max(u.stars.value, night * 0.7);
        this.scene.fog.color.lerp(new THREE.Color('#2b2356'), night * 0.7);
      }
      if (moon > 0) {
        // La vraie nuit du cycle : la lune remplace le soleil, les lumières de la fête ressortent.
        this.sun.color.lerp(new THREE.Color('#9db4ff'), moon * 0.75);
        this.sun.intensity *= 1 - moon * 0.3;
        this.hemi.color.lerp(new THREE.Color('#6377c4'), moon * 0.6);
        this.hemi.groundColor.lerp(new THREE.Color('#1d1b34'), moon * 0.5);
        this.scene.environmentIntensity *= 1 - moon * 0.5;
      }
    }
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.dir, 140);
    this.uniforms.haze.value.copy(this.scene.fog.color);
    this.uniforms.high.value = THREE.MathUtils.clamp((camera.position.y - 25) / 45, 0, 1);
  }
}
