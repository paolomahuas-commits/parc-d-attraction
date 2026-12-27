// La baignade : palmes, masque et bouée, un grand plongeon, la nage sous l'eau et trois défis.
import { THREE } from '../core.js';
import { waterAt, MER } from '../layout.js';
import { waveSettings } from './vagues.js';
import { Visitor } from '../park/crowd.js';
import { paint, box, cyl, ball, ring, put, group } from './outils.js';
import { sound } from '../audio.js';

const FINS = ['sans', 'avec'];
const MASK = ['sans', 'avec'];
const BUOYS = ['aucune', 'ronde rouge', 'canard', 'licorne'];
const SHIN = 0.466;

const wet = (x, z) => waterAt(x, z, -0.4);

// La plus longue ligne droite d'eau à partir de l'endroit où l'on nage.
function lane(p, most) {
  let best = { a: 0, len: 0 };
  for (let k = 0; k < 32; k++) {
    const a = (k / 32) * Math.PI * 2;
    let len = 0;
    while (len < most && wet(p.x + Math.sin(a) * (len + 1), p.z + Math.cos(a) * (len + 1))) len++;
    if (len > best.len) best = { a, len };
  }
  return best;
}
// Un point d'eau entre deux distances du nageur.
function around(p, from, to) {
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * Math.PI * 2, d = from + Math.random() * (to - from);
    const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
    if (wet(x, z)) return { x, z };
  }
  return { x: p.x, z: p.z };
}

// ---------- L'équipement, porté par le personnage lui-même ----------
function gearFor(rider) {
  const fins = rider.legs.map((leg) => {
    const fin = group(leg.lower);
    put(fin, box(0.16, 0.05, 0.42, 0.02), paint('#1fb5c9', { rough: 0.4 }), [0, -SHIN + 0.02, 0.2]);
    put(fin, box(0.24, 0.035, 0.16, 0.02), paint('#1fb5c9', { rough: 0.4 }), [0, -SHIN + 0.02, 0.46]);
    put(fin, box(0.13, 0.09, 0.14, 0.03), paint('#14323c'), [0, -SHIN + 0.04, 0.03]);
    return fin;
  });
  const mask = group(rider.neck);
  put(mask, box(0.19, 0.085, 0.05, 0.025), paint('#14323c', { rough: 0.3 }), [0, 0.195, 0.115]);
  put(mask, box(0.16, 0.06, 0.03, 0.015), paint('#8fe6ff', { rough: 0.05, metal: 0.4 }), [0, 0.195, 0.138]);
  put(mask, cyl(0.016, 0.016, 0.24, 8), paint('#ff5d97'), [0.125, 0.27, 0.05]);
  put(mask, ball(0.024, 8, 6), paint('#ffd23f'), [0.125, 0.4, 0.05]);
  const buoys = [null, ['#e2475f', '#fff7ef'], ['#ffd23f', '#ff8a2a'], ['#fff7ef', '#ff7ab8']].map((tints, kind) => {
    if (!tints) return null;
    const float = group(rider.hips);
    put(float, ring(0.34, 0.11, 24), paint(tints[0], { rough: 0.35 }), [0, 0.16, 0]);
    if (kind === 1) for (let k = 0; k < 4; k++) put(float, box(0.14, 0.24, 0.13, 0.05), paint(tints[1]), [Math.sin(k * 1.57) * 0.34, 0.16, Math.cos(k * 1.57) * 0.34], [0, k * 1.57, 0]);
    else {
      // Une tête à l'avant : bec de canard ou corne de licorne.
      put(float, cyl(0.07, 0.09, 0.3, 10), paint(tints[0]), [0, 0.32, 0.38], [0.25, 0, 0]);
      put(float, ball(0.14, 14, 10), paint(tints[0]), [0, 0.5, 0.42]);
      for (const s of [-1, 1]) put(float, ball(0.025, 8, 6), paint('#22303f'), [s * 0.07, 0.54, 0.53]);
      if (kind === 2) put(float, box(0.12, 0.05, 0.13, 0.02), paint(tints[1]), [0, 0.46, 0.58]);
      else put(float, cyl(0.004, 0.04, 0.24, 8), paint('#ffc531', { metal: 0.6, rough: 0.3 }), [0, 0.71, 0.44], [0.3, 0, 0]);
    }
    return float;
  });
  return { fins, mask, buoys };
}

export function swimming(ctx) {
  const scene = group(ctx.moving);
  const gearOf = new WeakMap();
  const look = (walk) => (walk.gear ??= { fins: 0, mask: 0, buoy: 0 });

  // Deux nageurs pour la course, rangés le reste du temps.
  const racers = ['Léa', 'Noé'].map((name) => {
    const v = new Visitor(scene, { scale: 1.1 });
    v.group.rotation.order = 'YXZ';
    v.group.visible = false;
    return { name, v, x: 0, z: 0, d: 0, speed: 0, done: null };
  });
  const paddle = (r, heading, time) => {
    r.v.group.position.set(r.x - Math.sin(heading) * 0.95, -0.14 + Math.sin(time * 4 + r.speed * 9) * 0.03, r.z - Math.cos(heading) * 0.95);
    r.v.group.rotation.set(1.36, heading, 0);
    r.v.arms.forEach((arm, i) => arm.rotation.set(-time * 6 - i * Math.PI, 0, (i ? 1 : -1) * 0.18));
    r.v.legs.forEach((leg, i) => leg.rotation.set(Math.sin(time * 10 + i * Math.PI) * 0.3, 0, 0));
  };

  const settings = (walk) => [
    // À la mer, on règle d'abord la houle ; le lagon, lui, reste calme.
    ...(walk.pos.x > MER.x0 - 0.5 ? waveSettings(ctx, walk) : []),
    { id: 'palmes', title: 'Palmes', names: FINS, at: look(walk).fins, set: (i, p) => { look(p.walk).fins = i; ctx.open('toast', p.guest, i ? 'Palmes aux pieds : vous filez.' : 'Sans palmes.'); } },
    { id: 'masque', title: 'Masque', names: MASK, at: look(walk).mask, set: (i, p) => { look(p.walk).mask = i; ctx.open('toast', p.guest, i ? 'Masque et tuba enfilés.' : 'Masque retiré.'); } },
    { id: 'bouee', title: 'Bouée', names: BUOYS, at: look(walk).buoy, set: (i, p) => { look(p.walk).buoy = i; ctx.open('toast', p.guest, i ? 'Bouée enfilée : vous flottez tranquillement.' : 'Sans bouée.'); } },
  ];

  const gestes = {
    up: { label: 'Grand plongeon', run: (p) => p.walk.leap() },
    down: { label: 'Sous l’eau', run: (p) => p.walk.goUnder() },
  };

  const hidden = (walk) => walk.stance?.kind === 'swim' && (walk.stance.under > 0 || (walk.stance.dive > 0.1 && walk.stance.dive < 0.9) || (walk.stance.leap > 0.75));

  const defis = [
    {
      id: 'course', name: 'La course des nageurs', kind: 'monde', verb: 'Coup de reins', low: true,
      rule: 'Touchez la bouée puis revenez au départ avant Léa et Noé. Appuyez pour donner un coup de reins.',
      result: (run) => `Temps : ${run.score.toFixed(1).replace('.', ',')} s`,
      start(run) {
        const p = run.p.walk.pos, { a, len } = lane(p, 18), length = Math.max(4, len);
        run.from = { x: p.x, z: p.z };
        run.to = { x: p.x + Math.sin(a) * length, z: p.z + Math.cos(a) * length };
        run.length = length;
        run.heading = a;
        // On se tourne vers la bouée : la course se voit de dos.
        run.p.walk.facing = a;
        run.p.walk.camYaw = a + Math.PI;
        run.wait = 2.5;
        run.clock = 0;
        run.turned = false;
        const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), new THREE.MeshStandardMaterial({ color: '#ff5a2a', emissive: '#ff5a2a', emissiveIntensity: 0.55, roughness: 0.3 }));
        buoy.position.set(run.to.x, 0.35, run.to.z);
        run.add(buoy);
        const flag = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 4), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffd23f', emissiveIntensity: 0.6 }));
        flag.position.set(run.to.x, 1.4, run.to.z);
        run.add(flag);
        racers.forEach((r, i) => {
          r.side = i ? 1.5 : -1.5;
          r.d = 0;
          r.back = false;
          r.done = null;
          // Deux allures différentes : l'un se rattrape, l'autre pas sans coups de reins.
          r.speed = i ? 2.75 : 2.3;
          r.x = run.from.x + Math.cos(a) * r.side;
          r.z = run.from.z - Math.sin(a) * r.side;
          r.v.group.visible = true;
          paddle(r, a, 0);
        });
      },
      action(run) {
        const s = run.p.walk.stance;
        if (run.wait > 0 || !s) return;
        s.sprint = Math.min(1.3, (s.sprint ?? 0) + 0.45);
        sound.hiss(0.18, { freq: 1100, q: 1, gain: 0.2, to: 500 });
      },
      update(run, dt) {
        const p = run.p.walk.pos;
        if (run.wait > 0) {
          run.wait -= dt;
          run.status(run.wait > 0.8 ? 'Prêts…' : 'Partez !', `${Math.round(run.length)} m aller`);
          if (run.wait > 0) return;
          sound.star();
        }
        run.clock += dt;
        // Les rivaux n'avancent qu'une fois par image, même quand deux joueurs nagent.
        for (const r of run.drives ? racers : []) {
          if (r.done !== null) continue;
          r.d += r.speed * (0.9 + Math.sin(run.clock * 1.7 + r.side * 2) * 0.1) * dt;
          if (!r.back && r.d >= run.length) (r.back = true), (r.d = 0);
          else if (r.back && r.d >= run.length) r.done = run.clock;
          const u = Math.min(run.length, r.d), along = r.back ? run.length - u : u, heading = run.heading + (r.back ? Math.PI : 0);
          r.x = run.from.x + Math.sin(run.heading) * along + Math.cos(run.heading) * r.side;
          r.z = run.from.z + Math.cos(run.heading) * along - Math.sin(run.heading) * r.side;
          paddle(r, heading, run.clock);
        }
        if (!run.turned && Math.hypot(p.x - run.to.x, p.z - run.to.z) < 1.8) {
          run.turned = true;
          sound.note(12, 0.2);
        }
        const rank = 1 + racers.filter((r) => r.done !== null).length;
        run.status(run.turned ? 'Revenez au départ' : 'Filez vers la bouée', `${run.clock.toFixed(1).replace('.', ',')} s`);
        if (run.turned && Math.hypot(p.x - run.from.x, p.z - run.from.z) < 1.8) {
          run.score = Math.round(run.clock * 10) / 10;
          run.end(rank === 1, rank === 1 ? 'Vous gagnez la course !' : `Arrivée en ${rank}e position`);
        } else if (rank === 3) run.end(false, 'Léa et Noé sont arrivés avant vous');
      },
      stop(run) {
        if (run.alone) racers.forEach((r) => (r.v.group.visible = false));
      },
    },
    {
      id: 'anneaux', name: 'Les anneaux au fond', kind: 'monde', verb: 'Plonger',
      rule: 'Six anneaux ont coulé. Plongez au-dessus de chacun pour le remonter, en moins d’une minute.',
      result: (run) => `Anneaux remontés : ${run.score} / 6`,
      start(run) {
        run.left = 60;
        const p = run.p.walk.pos;
        for (let i = 0; i < 6; i++) {
          const at = around(p, 2.5, 11);
          const tint = ['#ff2f7a', '#ffd23f', '#2fbf6a', '#8b4fc4', '#ff8a2a', '#19c8ff'][i];
          const hoop = new THREE.Group();
          const torus = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.11, 10, 28), new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.9 }));
          torus.rotation.x = Math.PI / 2;
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.45, depthWrite: false }));
          beam.position.y = 1;
          hoop.add(torus, beam);
          hoop.position.set(at.x, 0.12, at.z);
          run.add(hoop, { seed: i });
        }
      },
      action(run) {
        run.p.walk.dive();
      },
      update(run, dt) {
        const walk = run.p.walk, p = walk.pos;
        for (const thing of [...run.things]) {
          thing.mesh.position.y = 0.1 + Math.sin(run.time * 2.2 + thing.seed) * 0.05;
          thing.mesh.rotation.y += dt;
          if (!hidden(walk) || Math.hypot(thing.mesh.position.x - p.x, thing.mesh.position.z - p.z) > 1.3) continue;
          run.drop(thing);
          run.score++;
          sound.star();
          ctx.effects.confetti.burst(thing.mesh.position, 34, 2.6, 0.22, '#9ff0ff', 1.3);
        }
        run.left -= dt;
        run.status(`Anneaux : ${run.score}/6`, `${Math.max(0, Math.ceil(run.left))} s`);
        if (run.score >= 6) run.end(true, 'Tous les anneaux sont remontés !');
        else if (run.left <= 0) run.end(false, 'Temps écoulé');
      },
    },
    {
      id: 'requin', name: 'Le requin gonflable', kind: 'monde', verb: 'Plonger',
      rule: 'Le requin gonflable fonce sur vous. Nagez ou plongez : touché trois fois, vous êtes éliminé.',
      result: (run) => `Attaques évitées : ${run.score}`,
      start(run) {
        run.lives = 3;
        run.left = 40;
        run.rest = 2.5;
        run.aim = null;
        const shark = new THREE.Group();
        const skin = new THREE.MeshStandardMaterial({ color: '#7d93a8', roughness: 0.25 });
        const belly = new THREE.MeshStandardMaterial({ color: '#f4f7fa', roughness: 0.3 });
        const add = (geo, m, x, y, z, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
          const part = new THREE.Mesh(geo, m);
          part.position.set(x, y, z);
          part.rotation.set(rx, 0, rz);
          part.scale.set(sx, sy, sz);
          shark.add(part);
          return part;
        };
        add(new THREE.SphereGeometry(0.55, 20, 14), skin, 0, 0.18, 0, 0, 0, 0.85, 0.75, 2.2);
        add(new THREE.SphereGeometry(0.5, 16, 12), belly, 0, 0.04, 0.1, 0, 0, 0.8, 0.6, 2);
        add(new THREE.ConeGeometry(0.34, 0.8, 4), skin, 0, 0.85, -0.05, -0.35, 0, 0.35, 1, 1);
        add(new THREE.ConeGeometry(0.3, 0.75, 4), skin, 0, 0.45, -1.4, -0.75, 0, 0.3, 1, 1);
        for (const s of [-1, 1]) {
          add(new THREE.ConeGeometry(0.2, 0.6, 4), skin, s * 0.55, 0.12, 0.2, 0, s * -1.7, 0.4, 1, 1);
          add(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: '#14202c' }), s * 0.3, 0.38, 0.85);
        }
        add(new THREE.TorusGeometry(0.24, 0.035, 8, 20, Math.PI), belly, 0, 0.14, 1.13, Math.PI);
        const at = around(run.p.walk.pos, 7, 10);
        shark.position.set(at.x, 0, at.z);
        run.add(shark, { shark: true });
      },
      action(run) {
        run.p.walk.dive();
      },
      update(run, dt) {
        const walk = run.p.walk, p = walk.pos, shark = run.things.find((t) => t.shark)?.mesh;
        if (!shark) return;
        const at = shark.position;
        run.left -= dt;
        let goal, speed;
        if (run.aim) {
          // La charge : droit sur l'endroit visé, de plus en plus vite au fil du défi.
          goal = run.aim;
          speed = 4.2 + (40 - run.left) * 0.05;
          if (Math.hypot(goal.x - at.x, goal.z - at.z) < 0.5) {
            run.aim = null;
            run.rest = Math.max(1.1, 2.6 - (40 - run.left) * 0.04);
            if (!run.hit) run.score++;
            run.hit = false;
          } else if (!run.hit && !hidden(walk) && Math.hypot(p.x - at.x, p.z - at.z) < 1.05) {
            run.hit = true;
            run.lives--;
            run.flash();
            sound.boing();
            walk.splash(1.5);
          }
        } else {
          // Il rôde en rond, puis vise et dépasse un peu sa cible.
          const a = Math.atan2(at.x - p.x, at.z - p.z) + 0.9;
          goal = { x: p.x + Math.sin(a) * 6.5, z: p.z + Math.cos(a) * 6.5 };
          speed = 3;
          if ((run.rest -= dt) <= 0) {
            const dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz) || 1;
            run.aim = { x: p.x + (dx / d) * 2.5, z: p.z + (dz / d) * 2.5 };
            sound.note(3, 0.3);
          }
        }
        const dx = goal.x - at.x, dz = goal.z - at.z, d = Math.hypot(dx, dz) || 1;
        const step = Math.min(d, speed * dt), nx = at.x + (dx / d) * step, nz = at.z + (dz / d) * step;
        if (waterAt(nx, nz, 0.3)) at.set(nx, Math.sin(run.time * 3) * 0.06, nz);
        else run.aim = null;
        shark.rotation.y = Math.atan2(dx, dz) + Math.sin(run.time * 9) * 0.08;
        run.status(run.aim ? 'Il charge !' : 'Il rôde…', `${Math.max(0, Math.ceil(run.left))} s`);
        if (run.lives <= 0) run.end(false, 'Éliminé : touché trois fois');
        else if (run.left <= 0) run.end(true, 'Le requin se dégonfle : vous avez gagné !');
      },
    },
  ];

  // En tête de liste : dans l'eau, c'est la baignade qui répond avant les autres lieux.
  ctx.zones.unshift((p) => {
    if (p.walk.stance?.kind !== 'swim' || p.guest.riding) return null;
    return { place: { id: 'baignade', name: 'La baignade', settings: settings(p.walk), defis, gestes } };
  });

  // Sous la surface, des ronds dans l'eau disent où l'on est.
  const ripples = new WeakMap();
  const rippleFor = (walk) => {
    let ripple = ripples.get(walk);
    if (!ripple) {
      ripple = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 6, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, depthWrite: false }));
      scene.add(ripple);
      ripples.set(walk, ripple);
    }
    return ripple;
  };

  ctx.updaters.push((dt, time) => {
    for (const { walk } of ctx.walkers()) {
      const sunk = walk.stance?.kind === 'swim' && walk.stance.under > 0;
      if (sunk || ripples.has(walk)) {
        const ripple = rippleFor(walk), pulse = (time * 0.9) % 1;
        ripple.visible = sunk;
        ripple.position.set(walk.pos.x, 0.13 + (walk.stance?.wave ?? 0), walk.pos.z);
        ripple.scale.setScalar(0.6 + pulse);
        ripple.material.opacity = 0.85 * (1 - pulse);
      }
      const rider = walk.hero?.rider, swim = walk.stance?.kind === 'swim';
      if (!rider || (!swim && !gearOf.has(rider))) continue;
      let gear = gearOf.get(rider);
      if (!gear) gearOf.set(rider, (gear = gearFor(rider)));
      const mine = look(walk);
      const under = swim && (walk.stance.dive !== undefined || walk.stance.under > 0 || walk.stance.leap !== undefined);
      if (swim) walk.stance.buoy = Boolean(mine.buoy) && !under;
      gear.fins.forEach((fin) => (fin.visible = swim && Boolean(mine.fins)));
      gear.mask.visible = swim && Boolean(mine.mask);
      gear.buoys.forEach((float, i) => float && (float.visible = swim && !under && mine.buoy === i));
    }
  });
}
