// La croix selon l'endroit. Sur un manège : un défi à gauche (les ballons), une chasse en bas (la
// mascotte cachée) et la photo à droite. Près d'un animal : de quoi s'occuper de lui. Ailleurs, la
// croix garde ses usages habituels.
import { THREE } from '../core.js';
import { sound } from '../audio.js';

const DUREE = 30;
const COULEURS = ['#ff4f6a', '#3ee8ff', '#5aff9a', '#b07cff', '#ff8a3c', '#ff6ad5'];
const eye = new THREE.Vector3(), at = new THREE.Vector3(), dir = new THREE.Vector3(), turned = new THREE.Quaternion(), screen = new THREE.Vector3();
const rand = (a, b) => a + Math.random() * (b - a);

// ---------- Les objets à viser ----------
const sphere = new THREE.SphereGeometry(1, 18, 14);
const tip = new THREE.ConeGeometry(0.14, 0.2, 8);
const thread = new THREE.CylinderGeometry(0.012, 0.012, 1.1, 5);
const paints = new Map();
function mesh(parent, geometry, color, x, y, z, sx = 1, sy = sx, sz = sx) {
  if (!paints.has(color)) paints.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0.3 }));
  const m = new THREE.Mesh(geometry, paints.get(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}
function balloon(color) {
  const g = new THREE.Group();
  g.name = 'ballon-defi';
  mesh(g, sphere, color, 0, 0, 0, 0.5, 0.62, 0.5);
  mesh(g, tip, color, 0, -0.66, 0);
  mesh(g, thread, '#f4f1ea', 0, -1.3, 0, 1, 1, 1);
  return g;
}
// La mascotte : un canard doré suspendu à un petit ballon rouge.
function mascot() {
  const g = new THREE.Group();
  g.name = 'canard-dore';
  mesh(g, sphere, '#ffcf2e', 0, 0, 0, 0.42, 0.34, 0.52);
  mesh(g, sphere, '#ffcf2e', 0, 0.42, 0.3, 0.25);
  mesh(g, tip, '#ff7a1c', 0, 0.38, 0.58, 1.1).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) mesh(g, sphere, '#1d2150', s * 0.11, 0.49, 0.5, 0.045);
  mesh(g, thread, '#f4f1ea', 0, 1, 0, 1, 1, 1);
  mesh(g, sphere, '#e2475f', 0, 1.95, 0, 0.42, 0.52, 0.42);
  return g;
}

export class Croix {
  constructor({ scene, toast, store, recall, rectOf, zone }) {
    Object.assign(this, { scene, toast, store, recall, rectOf, zone });
    this.runs = new Map(); // joueur → l'épreuve en cours
  }

  // Ce que font les quatre flèches pour ce joueur ; « null » : leurs usages habituels.
  actions(p) {
    const g = p.guest;
    if (!g.riding) return this.zone(p);
    if (g.riding.rest) return null;
    const run = this.runs.get(p)?.kind;
    return {
      left: { label: run === 'ballons' ? 'Arrêter' : 'Défi', run: () => this.toggle(p, 'ballons') },
      down: { label: run === 'mascotte' ? 'Arrêter' : 'Trouver', run: () => this.toggle(p, 'mascotte') },
      right: { label: 'Photo', run: () => g.photo() },
    };
  }

  press(p, way) {
    const action = this.actions(p)?.[way];
    action?.run();
    return Boolean(action);
  }

  // ---------- Les épreuves à bord ----------
  toggle(p, kind) {
    const current = this.runs.get(p);
    if (current) this.stop(p, false);
    if (current?.kind === kind) return;
    const g = p.guest;
    const hud = document.createElement('div');
    hud.className = 'defi';
    hud.innerHTML = '<p></p><i class="viseur"></i><b class="vers" hidden></b>';
    document.body.append(hud);
    const run = { kind, hud, time: 0, score: 0, held: 0, ride: g.base, view: g.view, things: [], wait: 0 };
    this.runs.set(p, run);
    // On vise mieux depuis son siège.
    if (g.view !== 'bord') g.nextView();
    if (kind === 'mascotte') {
      const ride = g.riding, centre = ride.centre ?? at.set(ride.spot.x, 0, ride.spot.z);
      const a = rand(0, Math.PI * 2), r = rand(7, 7 + Math.min(14, ride.distance ?? 9));
      const thing = mascot();
      thing.position.set(centre.x + Math.sin(a) * r, rand(2.5, 9), centre.z + Math.cos(a) * r);
      this.scene.add(thing);
      run.things.push({ mesh: thing });
      this.toast('Un canard doré est caché autour du manège. Cherchez-le avec le stick droit.');
    } else this.toast(`Défi : en ${DUREE} secondes, regardez les ballons pour les éclater.`);
    sound.star();
  }

  stop(p, done = true) {
    const run = this.runs.get(p);
    if (!run) return;
    this.runs.delete(p);
    run.hud.remove();
    for (const t of run.things) t.mesh.removeFromParent();
    const g = p.guest;
    if (g.riding && g.base === run.ride && g.view !== run.view) g.nextView();
    if (!done) return;
    const key = `${run.kind === 'ballons' ? 'defi' : 'canard'}-${run.ride.id}`, best = Number(this.recall(key)) || 0;
    sound.star();
    if (run.kind === 'ballons') {
      const record = run.score > best;
      if (record) this.store(key, String(run.score));
      p.walk.score += run.score * 20;
      this.toast(`Défi terminé : ${run.score} points de ballons. ${record ? 'C’est votre record !' : `Votre record : ${best}.`}`);
    } else {
      const seconds = Math.max(1, Math.round(run.time)), record = !best || seconds < best;
      if (record) this.store(key, String(seconds));
      p.walk.score += 150;
      this.toast(`Canard trouvé en ${seconds} secondes ! ${record ? 'C’est votre record !' : `Votre record : ${best} s.`}`);
    }
  }

  // Un ballon apparaît devant le siège, à droite ou à gauche : il faut tourner la tête pour le voir.
  spawn(run, seat) {
    const gold = Math.random() < 0.18;
    const thing = balloon(gold ? '#ffcf2e' : COULEURS[Math.floor(Math.random() * COULEURS.length)]);
    this.scene.add(thing);
    run.things.push({ mesh: thing, gold, az: rand(-1.2, 1.2), el: rand(-0.06, 0.5), far: rand(7, 11), age: 0, held: 0 });
  }

  update(dt, camera, players, shown) {
    for (const [p, run] of this.runs) {
      const g = p.guest, ride = g.riding;
      if (!ride || g.base !== run.ride) {
        this.stop(p, false);
        continue;
      }
      run.hud.hidden = !shown;
      if (!shown) continue;
      run.time += dt;
      const cam = p.camera ?? camera, rect = this.rectOf(p);
      cam.updateMatrixWorld();
      cam.getWorldDirection(dir);
      Object.assign(run.hud.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
      const text = run.hud.querySelector('p'), arrow = run.hud.querySelector('.vers'), sight = run.hud.querySelector('.viseur');
      let aimed = 0, guide = null;
      if (run.kind === 'ballons') {
        const left = DUREE - run.time;
        if (left <= 0) {
          this.stop(p);
          continue;
        }
        run.wait -= dt;
        if (run.things.length < 3 && run.wait <= 0) {
          this.spawn(run, ride.seat);
          run.wait = 0.55;
        }
        ride.seat.updateWorldMatrix(true, false);
        ride.seat.getWorldQuaternion(turned);
        eye.set(0, ride.eyeHeight ?? 1.38, ride.eyeAhead ?? 0.16).applyMatrix4(ride.seat.matrixWorld);
        for (let i = run.things.length - 1; i >= 0; i--) {
          const t = run.things[i];
          t.age += dt;
          const az = t.az + (ride.turn ?? 0);
          at.set(Math.sin(az) * Math.cos(t.el), Math.sin(t.el), Math.cos(az) * Math.cos(t.el)).applyQuaternion(turned);
          t.mesh.position.copy(eye).addScaledVector(at, t.far);
          t.mesh.position.y += t.age * 0.16;
          t.mesh.scale.setScalar(Math.min(1, t.age * 4));
          screen.copy(t.mesh.position).project(cam);
          const front = at.copy(t.mesh.position).sub(cam.position).dot(dir) > 0;
          const off = Math.hypot(screen.x * cam.aspect, screen.y);
          t.held = front && off < 0.2 ? t.held + dt : 0;
          aimed = Math.max(aimed, t.held / 0.18);
          if (!guide || t.age > guide.age) guide = { age: t.age, front, x: screen.x, y: screen.y };
          const popped = t.held >= 0.18;
          if (popped || t.age > 8) {
            t.mesh.removeFromParent();
            run.things.splice(i, 1);
            if (popped) {
              run.score += t.gold ? 3 : 1;
              sound.pop();
              sound.note(t.gold ? 14 : 9, 0.1);
            }
          }
        }
        text.textContent = `Ballons : ${run.score} points. Encore ${Math.ceil(left)} s.`;
      } else {
        const t = run.things[0];
        t.mesh.rotation.y += dt * 0.8;
        screen.copy(t.mesh.position).project(cam);
        at.copy(t.mesh.position).sub(cam.position);
        const angle = at.angleTo(dir);
        run.held = angle < 0.11 && at.length() < 90 ? run.held + dt : 0;
        aimed = run.held / 0.6;
        if (run.held >= 0.6) {
          this.stop(p);
          continue;
        }
        // Au bout d'un moment, une flèche vient en aide.
        if (run.time > 25) guide = { front: angle < 1.4, x: screen.x, y: screen.y };
        text.textContent = `Canard doré : ${angle < 0.35 ? 'vous brûlez' : angle < 1 ? 'c’est tiède' : 'c’est froid'}.`;
      }
      sight.classList.toggle('sur', aimed > 0);
      sight.style.setProperty('--plein', String(Math.min(1, aimed)));
      // La flèche, au bord, vers ce qui est hors de l'écran.
      const out = guide && (!guide.front || Math.abs(guide.x) > 1 || Math.abs(guide.y) > 1);
      arrow.hidden = !out;
      if (out) {
        const sign = guide.front ? 1 : -1, a = Math.atan2(guide.y * sign, guide.x * sign * cam.aspect);
        arrow.style.transform = `translate(-50%, -50%) rotate(${(-a).toFixed(3)}rad) translateX(${Math.round(Math.min(rect.w, rect.h) * 0.36)}px)`;
      }
    }
  }
}
