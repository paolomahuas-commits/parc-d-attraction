// La caméra et l'image : champ élargi dans les descentes (26), arrière-plan adouci (27), mouvements
// de cinéma aux manèges (28), style aquarelle (36), effet maquette (37).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Une seule retouche d'image, à trois visages : aquarelle, flou de profondeur, maquette.
export class Retouch extends Pass {
  constructor() {
    super();
    this.uniforms = {
      tDiffuse: { value: null }, tBlur: { value: null }, tDepth: { value: null }, texel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
      paint: { value: 0 }, dof: { value: 0 }, focus: { value: 5 }, tilt: { value: 0 }, near: { value: 0.3 }, far: { value: 2000 }, ratio: { value: 1 },
    };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse, tBlur, tDepth;
        uniform vec2 texel;
        uniform float paint, dof, focus, tilt, near, far, ratio;
        varying vec2 vUv;

        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5453);
          float c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5453);
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float distanceAt(vec2 uv) {
          float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
          return 2.0 * near * far / (far + near - z * (far - near));
        }
        // Aplats de peinture : on garde le carré voisin le plus uni.
        vec3 kuwahara(vec2 uv) {
          vec3 best = vec3(0.0);
          float least = 1e9;
          for (int k = 0; k < 4; k++) {
            vec2 dir = vec2(k == 0 || k == 2 ? -1.0 : 1.0, k < 2 ? -1.0 : 1.0);
            vec3 sum = vec3(0.0), squares = vec3(0.0);
            for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
              vec3 c = texture2D(tDiffuse, uv + vec2(float(i), float(j)) * dir * texel * 0.95 * ratio).rgb;
              sum += c;
              squares += c * c;
            }
            vec3 mean = sum / 16.0, spread = abs(squares / 16.0 - mean * mean);
            float v = spread.r + spread.g + spread.b;
            if (v < least) { least = v; best = mean; }
          }
          return best;
        }
        void main() {
          vec4 base = texture2D(tDiffuse, vUv);
          vec3 color = base.rgb;
          if (paint > 0.5) {
            // Le papier boit la couleur : contours tremblés, aplats, bords plus foncés, grain.
            vec2 wobble = (vec2(noise(vUv / texel * 0.02), noise(vUv / texel * 0.02 + 9.0)) - 0.5) * texel * 4.5;
            color = kuwahara(vUv + wobble);
            vec3 around = texture2D(tDiffuse, vUv + wobble + texel * 2.0).rgb - texture2D(tDiffuse, vUv + wobble - texel * 2.0).rgb;
            float edge = clamp(dot(abs(around), vec3(0.6)), 0.0, 1.0);
            float grey = dot(color, vec3(0.299, 0.587, 0.114));
            color = mix(vec3(grey), color, 1.12) * (1.0 - edge * 0.34);
            vec2 px = vUv / texel;
            float paper = noise(px * 0.55) * 0.55 + noise(px * 0.11) * 0.45;
            float bloom_ = noise(px * 0.013);
            color = mix(color, vec3(1.0, 0.97, 0.9), 0.1 + smoothstep(0.55, 0.9, bloom_) * 0.12);
            color *= 0.93 + paper * 0.14;
          }
          if (dof > 0.01) {
            float d = distanceAt(vUv);
            float blur = clamp((d - focus * 1.35) / (focus * 2.2), 0.0, 1.0) + clamp((focus * 0.45 - d) / focus, 0.0, 0.7);
            if (blur > 0.02) color = mix(color, texture2D(tBlur, vUv).rgb, min(1.0, blur * 1.6) * dof);
          }
          if (tilt > 0.01) {
            float away = smoothstep(0.08, 0.42, abs(vUv.y - 0.47));
            if (away > 0.01) color = mix(color, texture2D(tBlur, vUv).rgb, min(1.0, away * 1.5) * tilt);
            float grey = dot(color, vec3(0.299, 0.587, 0.114));
            color = mix(vec3(grey), color, 1.0 + 0.32 * tilt);
          }
          gl_FragColor = vec4(color, 1.0);
        }`,
    }));
    this.enabled = false;
    // Le flou : une copie à demi-taille, lissée en long puis en large, deux fois.
    const small = () => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
    this.halves = [small(), small()];
    this.smoother = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tSource: { value: null }, step: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tSource;
        uniform vec2 step;
        varying vec2 vUv;
        void main() {
          vec3 sum = texture2D(tSource, vUv).rgb * 0.227027;
          sum += (texture2D(tSource, vUv + step * 1.384615).rgb + texture2D(tSource, vUv - step * 1.384615).rgb) * 0.316216;
          sum += (texture2D(tSource, vUv + step * 3.230769).rgb + texture2D(tSource, vUv - step * 3.230769).rgb) * 0.070270;
          gl_FragColor = vec4(sum, 1.0);
        }`,
    }));
    // Une petite passe retient la profondeur de l'image qui vient d'être dessinée.
    const depth = new Pass();
    depth.needsSwap = false;
    depth.render = (renderer, writeBuffer, readBuffer) => (this.uniforms.tDepth.value = readBuffer.depthTexture);
    this.depthReader = depth;
  }

  setSize(w, h) {
    this.uniforms.texel.value.set(1 / w, 1 / h);
    this.uniforms.ratio.value = Math.max(0.6, h / 900);
    for (const t of this.halves) t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
  }

  soften(renderer, source) {
    const [a, b] = this.halves, u = this.smoother.material.uniforms, spread = this.uniforms.ratio.value;
    let from = source;
    for (const reach of [1, 1.8]) {
      for (const [to, x, y] of [[a, 1, 0], [b, 0, 1]]) {
        u.tSource.value = from;
        u.step.value.set((x * reach * spread) / a.width, (y * reach * spread) / a.height);
        renderer.setRenderTarget(to);
        this.smoother.render(renderer);
        from = to.texture;
      }
    }
    return from;
  }

  // « want » : { paint, dof, focus, tilt } ; rien du tout et la passe dort.
  set(want, camera) {
    const u = this.uniforms;
    u.paint.value = want.paint ? 1 : 0;
    u.dof.value = want.dof ?? 0;
    u.focus.value = want.focus ?? 5;
    u.tilt.value = want.tilt ?? 0;
    u.near.value = camera.near;
    u.far.value = camera.far;
    this.enabled = u.paint.value > 0 || u.dof.value > 0.01 || u.tilt.value > 0.01;
  }

  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    if (this.uniforms.dof.value > 0.01 || this.uniforms.tilt.value > 0.01) this.uniforms.tBlur.value = this.soften(renderer, readBuffer.texture);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
}

const smooth = (t) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

export class Director {
  constructor({ reducedMotion }) {
    this.calm = reducedMotion;
    this.views = new WeakMap(); // ce que l'on retient de chaque image
    this.cine = null;
    this.shot = 0; // un instant photo : flou doux
    this.blur = 0;
    this.model = false;
    this.turn = 0.6;
    this.reach = 1;
    this.bars = document.createElement('div');
    this.bars.id = 'bars';
    this.bars.setAttribute('aria-hidden', 'true');
    document.body.append(this.bars);
    this.aim = new THREE.Vector3();
    this.from = new THREE.Vector3();
    this.look = new THREE.Vector3();
  }

  // Un mouvement d'appareil qui tourne autour de la scène avant de se poser. « who » : le joueur concerné.
  start(who, way = 'in') {
    if (this.calm) return;
    this.cine = { who, t: 0, time: way === 'in' ? 2.8 : 2.2, side: Math.random() < 0.5 ? -1 : 1, way };
    this.bars.classList.add('on');
  }
  photo(seconds = 2.6) { this.shot = seconds; }

  update(dt, wardrobe = false) {
    const soft = wardrobe || this.shot > 0 || (this.cine && this.cine.way === 'in' && this.cine.t < 1.8);
    this.blur += ((soft ? 1 : 0) - this.blur) * Math.min(1, dt * 4);
    this.shot = Math.max(0, this.shot - dt);
    if (this.cine && (this.cine.t += dt) >= this.cine.time) {
      this.cine = null;
      this.bars.classList.remove('on');
    }
    if (this.model) this.turn += dt * 0.07;
  }

  stop() {
    this.cine = null;
    this.bars.classList.remove('on');
  }

  // Retouche la caméra une fois posée par le jeu. « state » : son réglage lissé ; « who » : à qui est l'image.
  frame(view, dt, { camera, state, who, mode }) {
    // La mémoire suit la caméra : les vues, elles, sont redécoupées à chaque image.
    const height = state.pos?.y ?? camera.position.y;
    let memory = this.views.get(camera);
    if (!memory) this.views.set(camera, (memory = { y: height, kick: 0, applied: 0 }));
    if (this.model && mode === 'walk') {
      // La maquette : tout le parc, de haut, en tournant lentement.
      const a = this.turn, r = 205 * this.reach;
      camera.position.set(Math.sin(a) * r, 150 * this.reach, Math.cos(a) * r - 10);
      camera.up.set(0, 1, 0);
      camera.lookAt(0, -6, -10);
      if (camera.fov !== 34) (camera.fov = 34), camera.updateProjectionMatrix();
      return;
    }
    // Plus on tombe vite, plus le champ s'ouvre.
    const fall = dt > 0 ? (memory.y - height) / dt : 0;
    memory.y = height;
    const riding = mode === 'coaster' || mode === 'walk' || mode === 'balade';
    const wanted = this.calm || Math.abs(fall) > 90 || !riding ? 0 : Math.max(0, Math.min(18, (fall - 2) * 1.35));
    memory.kick += (wanted - memory.kick) * Math.min(1, dt * (wanted > memory.kick ? 5 : 2.4));
    if (memory.kick > 0.05) {
      camera.fov = Math.min(100, camera.fov + memory.kick);
      camera.updateProjectionMatrix();
    }
    const cine = this.cine;
    if (!cine || (who && cine.who && who !== cine.who)) return;
    const k = smooth(cine.t / cine.time), rest = 1 - k;
    // On part de côté et un peu plus haut, puis on revient à la place prévue.
    this.from.copy(camera.position).sub(state.target);
    const reach = Math.max(4.5, this.from.length());
    this.from.setLength(reach * (1 + rest * (cine.way === 'in' ? 1.5 : 0.9)));
    this.from.applyAxisAngle(camera.up, cine.side * rest * (cine.way === 'in' ? 2.3 : 1.4));
    this.from.y += rest * rest * (cine.way === 'in' ? 4.5 : 3);
    camera.position.copy(state.target).add(this.from);
    camera.position.y = Math.max(camera.position.y, 0.6);
    camera.lookAt(state.target);
  }

  // Ce que l'image demande comme retouche.
  wants({ paint, focusDistance, mode }) {
    return { paint, dof: this.blur > 0.02 ? this.blur : 0, focus: Math.max(1.5, focusDistance), tilt: this.model && mode === 'walk' ? 1 : 0 };
  }
}
