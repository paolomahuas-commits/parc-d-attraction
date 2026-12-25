// Les confettis qui restent au sol et sur les épaules (38), et les transitions illustrées (50).
import { THREE, rng } from './common.js';
import { PARTY } from '../effects.js';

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
const ART = {
  walk: ['La promenade', '#ff4f8b'], coaster: ['Les grands voyages', '#7c5cd6'], balade: ['La balade enchantée', '#0c8f84'],
  stands: ['Les stands', '#e2475f'], domino: ['Les dominos', '#3f7fd8'], menu: ['L’entrée du parc', '#ffb52e'],
  tracks: ['Le parc des pistes', '#12b5a5'], park: ['Retour à la fête', '#ff4f8b'],
};
const wheel = () => {
  const spokes = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2, x = 100 + Math.cos(a) * 70, y = 92 + Math.sin(a) * 70;
    return `<line x1="100" y1="92" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#fff8f0" stroke-width="4"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="${PARTY[i % 6]}" stroke="#1d2150" stroke-width="3"/>`;
  }).join('');
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 92 L56 190 M100 92 L144 190" stroke="#fff8f0" stroke-width="9" fill="none"/><g class="turning"><circle cx="100" cy="92" r="70" fill="none" stroke="#ffc531" stroke-width="7"/>${spokes}<circle cx="100" cy="92" r="13" fill="#ffc531" stroke="#1d2150" stroke-width="4"/></g><path d="M20 190 H180" stroke="#fff8f0" stroke-width="7" stroke-linecap="round"/></svg>`;
};

export class Curtain {
  constructor({ reducedMotion }) {
    this.calm = reducedMotion;
    const el = document.createElement('div');
    el.id = 'wipe';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="flap left"></div><div class="flap right"></div><div class="badge">${wheel()}<strong></strong></div>`;
    document.body.append(el);
    this.el = el;
  }

  // Les deux pans de toile se ferment sur l'ancien lieu et s'ouvrent sur le nouveau.
  show(place) {
    const art = ART[place];
    // Les essais automatiques mesurent l'écran lui-même : pas de rideau, sauf s'ils le demandent.
    if (!art || (navigator.webdriver && !window.__parcCurtain)) return;
    const el = this.el;
    el.querySelector('strong').textContent = art[0];
    el.style.setProperty('--flap', art[1]);
    el.classList.remove('run', 'calm');
    void el.offsetWidth; // relance l'animation
    el.classList.add(this.calm ? 'calm' : 'run');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => el.classList.remove('run', 'calm'), 1500);
  }
}
