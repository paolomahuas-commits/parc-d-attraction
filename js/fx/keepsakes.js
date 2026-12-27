// Les confettis qui restent au sol et sur les épaules (38), et les transitions illustrées (50).
import { THREE, rng } from './common.js';
import { PARTY } from '../effects.js';
import { LIEUX, vue, dessin, precharge } from '../passage.js';

// ---------- Confettis ----------
export function litter(scene, confetti) {
  const N = 3600;
  const geo = new THREE.PlaneGeometry(0.19, 0.125).rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), N);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  const color = new THREE.Color(), none = new THREE.Matrix4().makeScale(0, 0, 0), dummy = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    mesh.setMatrixAt(i, none);
    mesh.setColorAt(i, color.set(PARTY[i % PARTY.length]));
  }
  scene.add(mesh);
  let next = 0;
  confetti.onLand = (p, c, size) => {
    dummy.position.set(p.x, p.y + 0.035 + (next % 7) * 0.0012, p.z);
    dummy.rotation.set(0, Math.random() * 6.3, 0);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    mesh.setMatrixAt(next, dummy.matrix);
    mesh.setColorAt(next, c);
    next = (next + 1) % N;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  };
}

// Sur le promeneur : quelques confettis accrochés aux épaules et aux cheveux, qui finissent par tomber.
export class Shoulders {
  constructor() {
    this.worn = new WeakMap();
    this.r = rng(12);
  }

  // Une pluie vient de tomber sur lui.
  shower(hero, amount) {
    const rider = hero.rider;
    let w = this.worn.get(rider);
    if (!w) {
      const make = (bone, count, place) => {
        const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.035, 0.024), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count);
        const dummy = new THREE.Object3D(), c = new THREE.Color();
        for (let i = 0; i < count; i++) {
          place(dummy);
          dummy.updateMatrix();
          m.setMatrixAt(i, dummy.matrix);
          m.setColorAt(i, c.set(PARTY[Math.floor(this.r() * PARTY.length)]));
        }
        m.count = 0;
        m.frustumCulled = false;
        bone.add(m);
        return m;
      };
      const r = this.r;
      w = {
        left: 0,
        parts: [
          make(rider.spine, 40, (d) => {
            const s = r() < 0.5 ? -1 : 1;
            d.position.set(s * (0.07 + r() * 0.15), 0.462 + r() * 0.012 - Math.abs(r() - 0.5) * 0.03, (r() - 0.5) * 0.15);
            d.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.7, r() * 6.3);
          }),
          make(rider.neck, 18, (d) => {
            const a = r() * Math.PI * 2, b = r() * 0.8;
            d.position.set(Math.sin(a) * Math.sin(b) * 0.137, 0.214 + Math.cos(b) * 0.147, Math.cos(a) * Math.sin(b) * 0.14 - 0.012);
            d.lookAt(d.position.x * 3, 0.214 + (d.position.y - 0.214) * 3, d.position.z * 3);
          }),
        ],
      };
      this.worn.set(rider, w);
    }
    w.left = Math.min(58, w.left + amount);
    this.current = this.current ?? new Set();
    this.current.add(w);
  }

  update(dt, moving) {
    for (const w of this.current ?? []) {
      // Ils glissent un à un, plus vite quand on court.
      w.left = Math.max(0, w.left - dt * (0.45 + moving * 0.12));
      w.parts[0].count = Math.min(40, Math.round(w.left * 0.7));
      w.parts[1].count = Math.min(18, Math.round(w.left * 0.3));
      if (!w.left) this.current.delete(w);
    }
  }
}

// ---------- Transitions illustrées ----------
export class Curtain {
  constructor({ reducedMotion }) {
    this.calm = reducedMotion;
    const el = document.createElement('div');
    el.id = 'wipe';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="vue"></div><div class="cartel"><div class="trajet"></div><strong></strong></div>';
    document.body.append(el);
    this.el = el;
    // Le jeu y précise le voyage ou la balade choisis.
    this.detail = null;
  }

  // La vue du lieu d'arrivée couvre l'ancien, puis s'efface sur le nouveau.
  show(place) {
    const art = this.detail?.(place) ?? LIEUX[place];
    // Les essais automatiques mesurent l'écran lui-même : pas de rideau, sauf s'ils le demandent.
    if (!art || (navigator.webdriver && !window.__parcCurtain)) return;
    const [key, name, kind] = art;
    const el = this.el;
    precharge(key);
    el.querySelector('strong').textContent = name;
    el.querySelector('.trajet').innerHTML = dessin(kind);
    el.querySelector('.vue').style.backgroundImage = `url("${vue(key)}")`;
    el.classList.remove('run', 'calm');
    void el.offsetWidth; // relance l'animation
    el.classList.add(this.calm ? 'calm' : 'run');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => el.classList.remove('run', 'calm'), 1800);
  }
}
