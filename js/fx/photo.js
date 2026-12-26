// Photographier la scène (reflets, grand écran) sans faire préparer à la carte une seconde série de
// programmes : on dessine sur la toile, comme l'image du jeu qui la recouvre aussitôt, puis on recopie.
import { THREE } from './common.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const viewport = new THREE.Vector4(), scissor = new THREE.Vector4();

export function photograph(renderer, scene, camera, texture) {
  const ratio = renderer.getPixelRatio(), { width, height } = texture.image;
  renderer.getViewport(viewport);
  renderer.getScissor(scissor);
  const test = renderer.getScissorTest(), shadows = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(null);
  renderer.setViewport(0, 0, width / ratio, height / ratio);
  renderer.setScissor(0, 0, width / ratio, height / ratio);
  renderer.setScissorTest(true);
  renderer.render(scene, camera);
  renderer.copyFramebufferToTexture(texture);
  renderer.setViewport(viewport);
  renderer.setScissor(scissor);
  renderer.setScissorTest(test);
  renderer.shadowMap.autoUpdate = shadows;
}

// Une image recopiée de la toile, prête à être relue.
export function snapshotTexture(width, height) {
  const t = new THREE.FramebufferTexture(width, height);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  return t;
}

// Six photos autour d'un point, rangées dans un cube que les miroirs et l'eau reflètent.
export class CubePhoto {
  constructor(renderer, size, position, { near = 1, far = 900 } = {}) {
    const canvas = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.size = Math.max(32, Math.min(size, canvas.x, canvas.y));
    this.target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.rig = new THREE.CubeCamera(near, far, this.target);
    this.rig.position.copy(position);
    this.face = snapshotTexture(this.size, this.size);
    this.copy = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { face: { value: this.face } },
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      // La toile est déjà en couleurs d'écran : on revient à la lumière avant de la ranger.
      fragmentShader: `uniform sampler2D face; varying vec2 vUv; void main() { gl_FragColor = vec4(pow(texture2D(face, vUv).rgb, vec3(2.2)), 1.0); }`,
    }));
  }

  get texture() { return this.target.texture; }

  // « only » : une seule face, pour étaler la dépense sur plusieurs images.
  take(renderer, scene, only = null) {
    const rig = this.rig;
    if (rig.coordinateSystem !== renderer.coordinateSystem) {
      rig.coordinateSystem = renderer.coordinateSystem;
      rig.updateCoordinateSystem();
    }
    rig.updateMatrixWorld(true);
    rig.children.forEach((camera, i) => {
      if (only !== null && i !== only) return;
      photograph(renderer, scene, camera, this.face);
      renderer.setRenderTarget(this.target, i);
      this.copy.render(renderer);
    });
    renderer.setRenderTarget(null);
    if (only === null || only === 5) this.target.texture.needsPMREMUpdate = true;
  }
}
