// Ce que les défis des lieux à pied ont en commun : des objets à ramasser, des figures à refaire,
// des repères bien visibles, et le geste de s'accroupir.
import { THREE } from '../core.js';
import { sound } from '../audio.js';

export const seconds = (t) => `${t.toFixed(1).replace('.', ',')} s`;
export const onFoot = (p) => p.walk.hero.id === 'walk' && !p.guest.riding;

const skins = new Map();
export function lit(color, k = 0.8) {
  const key = `${color}${k}`;
  if (!skins.has(key)) skins.set(key, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.4 }));
  return skins.get(key);
}
export const bit = (parent, geo, color, x = 0, y = 0, z = 0, k = 0.8) => {
  const m = new THREE.Mesh(geo, lit(color, k));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};
// Une chose à trouver, avec au besoin un rayon de lumière au-dessus.
export function beacon(color, shape, ray = true) {
  const g = new THREE.Group();
  shape(g);
  if (ray) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false }));
    m.position.y = 1;
    g.add(m);
  }
  return g;
}

// Des objets à ramasser avant la fin du temps. « spots(run) » donne leurs places.
export function collect({ id, name, rule, time = 60, spots, make, reach = 1, tall = 1.7, share = 0.6, verb = 'Sauter', what = 'Ramassés', start, action, update, stop, take }) {
  return {
    id, name, rule, kind: 'monde', verb,
    result: (run) => `${what} : ${run.score} / ${run.total}`,
    start(run) {
      run.left = time;
      start?.(run);
      const list = spots(run);
      run.total = list.length;
      list.forEach((at, i) => {
        const mesh = make(i, run);
        mesh.position.set(at.x, at.y, at.z);
        run.add(mesh, { at, seed: i });
      });
    },
    action(run) {
      if (action) action(run);
      else run.p.padJump = true;
    },
    update(run, dt) {
      run.left -= dt;
      update?.(run, dt);
      if (run.over) return;
      const p = run.p.walk.pos;
      for (const t of [...run.things]) {
        if (!t.at) continue;
        t.mesh.rotation.y += dt * 2;
        t.mesh.position.y = t.at.y + Math.sin(run.time * 3 + t.seed) * 0.07;
        const dy = t.mesh.position.y - p.y;
        if (Math.hypot(t.mesh.position.x - p.x, t.mesh.position.z - p.z) > reach || dy < -0.7 || dy > tall) continue;
        run.drop(t);
        run.score++;
        sound.pop();
        sound.note(6 + (run.score % 9), 0.12);
        take?.(run, t);
      }
      run.status(`${run.score} / ${run.total}`, `${Math.ceil(run.left)} s`);
      if (run.score >= run.total) run.end(true, 'Tout est ramassé !');
      else if (run.left <= 0) run.end(run.score >= Math.ceil(run.total * share), 'Temps écoulé');
    },
    stop,
  };
}

// Une figure s'affiche : la flèche correspondante la refait, avant qu'elle ne disparaisse.
export function copy({ id, name, rule, moves, rounds = 8, window = 2.4, start, hit, update, stop }) {
  return {
    id, name, rule, kind: 'monde', verb: 'Figure',
    result: (run) => `Figures réussies : ${run.score} / ${rounds}`,
    start(run) {
      run.lives = 3;
      run.n = 0;
      run.wait = 1.6;
      run.want = null;
      run.cue = document.createElement('p');
      run.cue.className = 'consigne';
      run.cue.hidden = true;
      run.stage.append(run.cue);
      start?.(run);
    },
    dir(run, way) {
      if (!run.want) return;
      const want = run.want;
      run.want = null;
      run.cue.hidden = true;
      run.wait = 0.9;
      if (way === want.way) {
        run.score++;
        sound.note(7 + (run.score % 8), 0.14);
        hit?.(run, want);
      } else {
        run.lives--;
        run.flash();
        sound.boing();
      }
      if (run.lives <= 0) return run.end(false, 'Trois erreurs');
      if (++run.n >= rounds) run.end(true, 'Toutes les figures y sont passées !');
    },
    update(run, dt) {
      update?.(run, dt);
      run.status(`${run.score} / ${rounds}`, 'Flèches');
      if (run.want) {
        run.left -= dt;
        if (run.left <= 0) this.dir(run, '');
      } else if ((run.wait -= dt) <= 0) {
        run.want = moves[Math.floor(Math.random() * moves.length)];
        run.left = Math.max(1.2, window - run.n * 0.1);
        run.cue.textContent = run.want.label;
        run.cue.hidden = false;
        sound.tone(620, 0.12, { type: 'square', gain: 0.06 });
      }
    },
    stop,
  };
}

// S'accroupir : le personnage se tasse un instant.
const low = new Map();
export function squat(walk, time = 1.6) { low.set(walk, time); }
export const squatting = (walk) => low.has(walk);
export function stepSquats(dt) {
  for (const [walk, left] of low) {
    const t = left - dt;
    walk.hero.group.scale.y = t > 0 ? 0.62 : 1;
    if (t > 0) low.set(walk, t);
    else low.delete(walk);
  }
}
