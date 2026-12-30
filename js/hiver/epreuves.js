// Les épreuves de la course d'hiver : le matériel de chacun et la façon d'avancer. Chaque épreuve se
// joue autrement, mais toutes suivent la même piste.
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { paint, box, cyl, put, group } from '../park/kit.js';

// « ref » : l'allure moyenne d'un bon joueur, en mètres par seconde. Les adversaires en sont une part.
export const EVENTS = {
  ski: { name: 'Ski de fond', short: 'Ski', ref: 9.8, pose: 'ski', cue: 'A en rythme, quand la marque est dans la zone' },
  course: { name: 'Course à pied', short: 'Course', ref: 7.4, pose: 'course', cue: 'Martelez A !' },
  raquettes: { name: 'Raquettes', short: 'Raquettes', ref: 6.6, pose: 'raquettes', cue: 'A, puis X, un pied après l’autre' },
  velo: { name: 'Vélo des neiges', short: 'Vélo', ref: 10.6, pose: 'velo', cue: 'Gardez A enfoncé, relâchez avant le rouge' },
};

// Tout le matériel, sur un même support : on ne montre que celui de l'épreuve en cours.
export function kit(color) {
  const g = new THREE.Group(), metal = paint('#4a4f5e', { metal: 0.8, rough: 0.3 }), tint = paint(color, { rough: 0.3 }), black = paint('#20242e', { rough: 0.8 });
  g.rotation.order = 'YXZ';
  const sets = { ski: group(g), course: group(g), raquettes: group(g), velo: group(g) };
  for (const s of [-1, 1]) {
    put(sets.ski, box(0.1, 0.04, 2.1, 0.01), tint, [s * 0.16, 0.03, 0.1]);
    put(sets.ski, cyl(0.018, 0.018, 1.1, 5), metal, [s * 0.4, 0.55, 0.2], [0.55, 0, 0]);
  }
  // Les raquettes suivent les pieds, tout près du sol.
  const shoes = [-1, 1].map((s) => {
    const shoe = group(sets.raquettes, s * 0.17, 0.03, 0);
    put(shoe, new THREE.TorusGeometry(0.17, 0.025, 6, 20).rotateX(Math.PI / 2).scale(0.75, 1, 1.7), tint);
    for (const z of [-0.12, 0, 0.12]) put(shoe, box(0.24, 0.015, 0.03), black, [0, 0, z]);
    return shoe;
  });
  // Le vélo à gros pneus : un seul bloc, dans l'axe de la piste.
  const bar = (a, b, r, paintwork) => {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), m = put(sets.velo, cyl(r, r, from.distanceTo(to), 8), paintwork, from.clone().add(to).multiplyScalar(0.5).toArray());
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  };
  const B = [0, 0.38, -0.05], S = [0, 0.86, -0.22], H = [0, 0.9, 0.36], R = [0, 0.36, -0.58], F = [0, 0.36, 0.6];
  for (const [a, b] of [[B, S], [S, H], [H, B], [B, R], [S, R], [H, F]]) bar(a, b, 0.028, tint);
  bar(H, [0, 1.06, 0.34], 0.02, metal);
  bar([-0.28, 1.06, 0.34], [0.28, 1.06, 0.34], 0.018, metal);
  put(sets.velo, box(0.12, 0.06, 0.28, 0.02), black, [0, 0.92, -0.24]);
  const wheels = [R, F].map((at) => {
    const w = group(sets.velo, ...at);
    put(w, new THREE.TorusGeometry(0.28, 0.075, 10, 26).rotateY(Math.PI / 2), black);
    for (let i = 0; i < 5; i++) put(w, box(0.012, 0.54, 0.012), metal, [0, 0, 0], [(i * Math.PI) / 5, 0, 0]);
    return w;
  });
  const show = (kind) => Object.entries(sets).forEach(([k, set]) => (set.visible = k === kind));
  // La roue tourne, les pieds suivent le pédalier, les raquettes suivent les pieds.
  const move = (rider, kind, speed, time, dt) => {
    rider.speed = speed;
    if (kind === 'velo') {
      rider.crank = (rider.crank ?? 0) + speed * dt * 1.1;
      wheels.forEach((w) => (w.rotation.x += (speed * dt) / 0.355));
    }
    rider.update(time);
    if (kind === 'raquettes') shoes.forEach((shoe, i) => {
      const a = (rider.gait ?? 0) + (i ? Math.PI : 0);
      shoe.position.set(shoe.position.x, 0.04 + Math.max(0, Math.cos(a)) * 0.13, Math.sin(a) * 0.3);
    });
  };
  show('ski');
  return { g, show, move };
}

// ---------- La façon d'avancer ----------
// Un appui sur A ou X. Rend « good » quand le geste est bien fait.
export function push(s, kind, key) {
  const since = s.since;
  let good = false;
  if (kind === 'ski') {
    // Le bon rythme paie ; marteler avance aussi, mais moins : chaque appui trop tôt compte au prorata.
    good = since > 0.42 && since < 1.05;
    s.v += good ? 2.7 : since >= 1.05 ? 1.7 : Math.min(1, since * 2.4);
    s.v = Math.min(12, s.v);
  } else if (kind === 'course') {
    good = since < 0.3;
    s.v = Math.min(9.6, s.v + Math.min(0.62, since * 4.6));
  } else if (kind === 'raquettes') {
    good = key !== s.foot;
    s.v = Math.min(8.6, s.v + (good ? Math.min(0.95, since * 4.4) : 0.1));
    s.foot = key;
  } else return false;
  if (kind !== 'raquettes' || good) s.since = 0;
  sound.tone(good ? 420 : 240, 0.06, { type: 'triangle', gain: 0.045 });
  return good;
}

// Ce qui se passe entre deux appuis : le ralentissement, et l'effort sur le vélo.
export function roll(s, kind, dt, held) {
  s.since += dt;
  if (kind === 'velo') {
    if (s.puff > 0) s.puff -= dt;
    const pedal = held && !(s.puff > 0);
    s.effort = Math.max(0, (s.effort ?? 0) + (pedal ? dt / 2.6 : -dt / 1.5));
    if (s.effort >= 1) (s.puff = 1.8), (s.effort = 0.99), sound.boing();
    s.v += (pedal ? 7.6 - s.v * 0.52 : -0.4 - s.v * (s.puff > 0 ? 0.55 : 0.13)) * dt;
  } else if (kind === 'ski') s.v -= (1.2 + s.v * 0.16) * dt;
  else s.v -= (0.9 + s.v * 0.3) * dt;
  s.v = Math.max(1.5, s.v);
}

// La jauge à l'écran : la zone verte, puis la marque. Rien pour les épreuves qui se martèlent.
export const gauge = (s, kind) => (kind === 'ski' ? { at: s.since / 1.4, from: 0.3, to: 0.75 } : kind === 'velo' ? { at: s.effort ?? 0, from: 0, to: 0.82 } : null);
