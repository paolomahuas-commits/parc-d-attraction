// La pêche sous la glace : on perce son trou, on lance la ligne, on attend que le bouchon plonge, puis
// on remonte le poisson sans casser le fil.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, box, cyl, ball, cone, put, group, board } from '../park/kit.js';
import { O, clamp, COLOURS, activity, cue, stage } from './commun.js';

const P = { x: -55, z: 16, r: 9 };
const TIMES = [['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120], ['3 minutes', 180]];
const BAITS = [['Ver de vase', { wait: 3, size: 1, window: 1 }], ['Mie de pain', { wait: 2, size: 0.65, window: 1.15 }], ['Grain de maïs', { wait: 2.6, size: 0.85, window: 1.05 }], ['Cuillère brillante', { wait: 4.5, size: 1.7, window: 0.8 }], ['Mouche dorée', { wait: 6, size: 2.3, window: 0.7 }]];
const DEPTHS = [['2 mètres', 0.8], ['5 mètres', 1], ['10 mètres', 1.25], ['20 mètres', 1.6], ['40 mètres', 2.1]];
const LAKES = [['Étang du refuge', [['Une perche', '#8fae4a'], ['Un gardon', '#b9c4d2'], ['Une carpe', '#c9a04e']]], ['Torrent gelé', [['Une truite', '#c98f7a'], ['Un omble', '#d9685a'], ['Un vairon', '#a8b87a']]], ['Baie polaire', [['Un cabillaud', '#8d9a7a'], ['Un flétan', '#7a6a55'], ['Un saumon', '#f08a6a']]], ['Grand lac', [['Un brochet', '#5f8a4a'], ['Un sandre', '#9aa07a'], ['Un silure', '#4a4f55']]], ['Lac enchanté', [['Un poisson rouge géant', '#ff7a2e'], ['Un poisson arc-en-ciel', '#7c5cd6'], ['Un poisson d’or', '#ffd23f']]]];
const kilos = (v) => `${v.toFixed(1).replace('.', ',')} kg`;

export function peche(ctx) {
  const X = O.x + P.x, Z = O.z + P.z, wood = paint('#8a5a3b'), ice = paint('#c4e7f7', { rough: 0.1, metal: 0.2 });
  put(ctx.still, cyl(P.r, P.r, 0.05, 48), ice, [X, 0, Z]);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    if (Math.cos(a) > 0.92) continue; // l'accès, côté village
    put(ctx.still, ball(0.45, 8, 6).scale(1.3, 0.6, 1), paint('#ffffff'), [X + Math.cos(a) * (P.r + 0.2), 0.1, Z + Math.sin(a) * (P.r + 0.2)]);
  }
  const sign = board('Pêche sous la glace', '#2f7a4a', 5, 0.8);
  sign.position.set(X, 2.6, Z - P.r - 0.6);
  ctx.still.add(sign);
  for (const s of [-2.6, 2.6]) {
    put(ctx.still, cyl(0.1, 0.1, 2.6, 8), wood, [X + s, 1.3, Z - P.r - 0.65]);
    ctx.solids.push({ x: X + s, z: Z - P.r - 0.65, r: 0.2 });
  }
  // La cabane de pêche.
  put(ctx.still, box(2.4, 1.9, 2, 0.06), paint('#c0405a'), [X - 6, 0.95, Z - 3]);
  put(ctx.still, cone(2, 1.1, 4).rotateY(Math.PI / 4), paint('#ffffff'), [X - 6, 2.45, Z - 3]);
  put(ctx.still, box(0.8, 1.3, 0.06), wood, [X - 6, 0.65, Z - 1.98]);
  ctx.solids.push({ x: X - 6, z: Z - 3, r: 1.5, h: 2.6 });

  const fish = (color, k) => {
    const g = new THREE.Group(), skin = paint(color, { rough: 0.3, metal: 0.25 });
    put(g, ball(0.22, 16, 12).scale(1, 0.9, 2), skin, [0, 0, 0]);
    put(g, cone(0.22, 0.36, 4).rotateX(Math.PI / 2).scale(0.25, 1, 1), skin, [0, 0, -0.56]);
    put(g, cone(0.12, 0.2, 4).scale(0.25, 1, 1), skin, [0, 0.24, 0]);
    for (const s of [-1, 1]) put(g, ball(0.04), paint('#17171c'), [s * 0.16, 0.05, 0.28]);
    g.scale.setScalar(k);
    return g;
  };
  const set = {};
  const caught = group(ctx.moving);

  const fishing = {
    id: 'peche', name: 'La pêche', kind: 'monde', verb: 'Percer / Ferrer', freeze: true,
    rule: 'Percez, lancez, et appuyez quand le bouchon plonge !',
    result: (run) => `Pêche du jour : ${kilos(run.score)}`,
    start(run) {
      const dx = run.match ? (run.p.n === 1 ? -2.2 : 2.2) : 0;
      const restore = stage(ctx, run, { x: P.x + dx, z: P.z + 2.2, facing: Math.PI, dist: 5.4, pitch: 0.62 });
      const root = new THREE.Group();
      ctx.moving.add(root);
      const hx = X + dx, hz = Z + 0.4;
      const hole = put(root, cyl(0.62, 0.62, 0.03, 28), paint('#1d5f86', { rough: 0.15 }), [hx, 0.045, hz]);
      hole.scale.setScalar(0.05);
      const rim = put(root, new THREE.TorusGeometry(0.66, 0.11, 8, 28).rotateX(Math.PI / 2), paint('#ffffff'), [hx, 0.07, hz]);
      rim.visible = false;
      const drill = group(root, hx, 0, hz);
      put(drill, cyl(0.04, 0.04, 1.2, 8), paint('#8a909e', { metal: 0.8, rough: 0.3 }), [0, 0.7, 0]);
      put(drill, cone(0.2, 0.4, 8).rotateX(Math.PI), paint('#8a909e', { metal: 0.8, rough: 0.3 }), [0, 0.25, 0]);
      put(drill, box(0.62, 0.07, 0.07, 0.02), paint('#e2475f'), [0, 1.3, 0]);
      const float = group(root, hx, 0.08, hz);
      put(float, ball(0.13), paint(set.opt('couleur')), [0, 0.06, 0]);
      put(float, ball(0.09), paint('#fff7ef'), [0, 0.19, 0]);
      float.visible = false;
      const rod = group(root, hx, 0, hz + 1.3);
      put(rod, cyl(0.025, 0.04, 1.7, 6), wood, [0, 1.15, -0.55], [-0.95, 0, 0]);
      put(rod, box(0.55, 0.45, 0.55, 0.08), paint(set.opt('couleur')), [0.75, 0.23, 0.5]);
      rod.visible = false;
      const line = put(root, cyl(0.008, 0.008, 1, 4), paint('#3a3f4d'), [hx, 0.8, hz]);
      line.visible = false;
      const bar = document.createElement('div');
      bar.className = 'jauge';
      bar.innerHTML = '<i></i><u></u>';
      bar.style.visibility = 'hidden';
      run.stage.append(bar);
      applyStyle(root);
      caught.clear();
      run.s = { restore, root, hole, rim, drill, float, rod, line, bar, hx, hz, phase: 'percer', drilled: 0, wait: 0, left: set.opt('duree'), bait: set.opt('appat'), depth: set.opt('profondeur'), lake: set.opt('lieu'), count: 0, total: 0, tension: 0, reel: 0 };
    },
    action(run) {
      const s = run.s;
      if (s.phase === 'percer') {
        s.drilled++;
        s.drill.rotation.y += 1.4;
        s.hole.scale.setScalar(Math.max(0.05, s.drilled / 6));
        sound.hiss?.(0.2, { freq: 1100 + s.drilled * 200, gain: 0.14 });
        ctx.confetti.burst(new THREE.Vector3(s.hx, 0.3, s.hz), 14, 2, 0.3, '#ffffff');
        if (s.drilled >= 6) {
          s.phase = 'lancer';
          s.drill.visible = false;
          s.rim.visible = true;
          s.rod.visible = true;
        }
      } else if (s.phase === 'lancer') {
        s.phase = 'attente';
        s.wait = s.bait.wait * (0.5 + run.random()) * (0.7 + s.depth * 0.3);
        s.float.visible = s.line.visible = true;
        sound.tone(300, 0.2, { type: 'sine', gain: 0.12, to: 110 });
      } else if (s.phase === 'mord') {
        const [name, color] = run.pick(s.lake);
        s.fish = { name, color, weight: Math.round((0.3 + run.random() * 1.7) * s.bait.size * s.depth * 10) / 10 };
        s.phase = 'remonte';
        s.tension = 0.3;
        s.reel = 0;
        sound.note(10, 0.1);
      } else if (s.phase === 'remonte') {
        s.reel += 0.11 / Math.sqrt(s.depth * s.fish.weight ** 0.4);
        s.tension += 0.17;
        sound.tone(500 + s.reel * 500, 0.05, { type: 'square', gain: 0.04 });
      }
    },
    update(run, dt) {
      const s = run.s;
      s.left -= dt;
      for (const w of run.walkers) w.vel.set(0, 0, 0);
      run.status(`Poissons : ${s.count} · ${kilos(s.total)}`, `${Math.max(0, Math.ceil(s.left))} s`);
      let hint = '', bob = Math.sin(run.time * 2.4) * 0.025;
      s.bar.style.visibility = 'hidden';
      if (s.phase === 'percer') hint = `Percez la glace : A (${s.drilled} / 6)`;
      else if (s.phase === 'lancer') hint = 'A pour lancer la ligne';
      else if (s.phase === 'attente') {
        hint = 'Patience…';
        if ((s.wait -= dt) <= 0) {
          s.phase = 'mord';
          s.wait = s.bait.window;
          sound.tone(880, 0.15, { type: 'square', gain: 0.1 });
        }
      } else if (s.phase === 'mord') {
        hint = 'Ça mord ! A !';
        bob = -0.16 + Math.sin(run.time * 28) * 0.07;
        if ((s.wait -= dt) <= 0) {
          s.phase = 'lancer';
          s.float.visible = s.line.visible = false;
          s.said = ['Trop tard, il s’est sauvé', 1.2];
        }
      } else if (s.phase === 'remonte') {
        hint = 'Moulinez avec A, sans laisser le fil se tendre trop';
        s.tension = Math.max(0, s.tension - 0.34 * dt + (Math.random() < dt * 0.8 ? 0.14 : 0));
        s.reel = Math.max(0, s.reel - 0.03 * dt);
        bob = -0.1 + Math.sin(run.time * 14) * 0.08;
        s.bar.style.visibility = 'visible';
        s.bar.firstElementChild.style.left = '0%';
        s.bar.firstElementChild.style.width = '70%';
        s.bar.lastElementChild.style.left = `${clamp(s.tension, 0, 1) * 100}%`;
        hint = `${hint} (${Math.min(100, Math.round(s.reel * 100))} %)`;
        if (s.tension >= 1) {
          s.phase = 'lancer';
          s.float.visible = s.line.visible = false;
          s.said = ['Le fil a cassé !', 1.3];
          sound.boing();
        } else if (s.reel >= 1) {
          s.count++;
          s.total = Math.round((s.total + s.fish.weight) * 10) / 10;
          const f = fish(s.fish.color, clamp(0.7 + s.fish.weight * 0.16, 0.7, 2.2));
          s.root.add(f);
          applyStyle(f);
          s.jump = { f, t: 0 };
          s.said = [`${s.fish.name} de ${kilos(s.fish.weight)} !`, 1.8];
          s.phase = 'lancer';
          s.float.visible = s.line.visible = false;
          sound.star();
          // Les prises s'alignent sur la glace, à côté du trou.
          const kept = fish(s.fish.color, 0.8);
          kept.position.set(s.hx - 1.7, 0.2, s.hz + 1.6 - (s.count % 8) * 0.42);
          kept.rotation.set(0, Math.PI / 2, Math.PI / 2);
          caught.add(kept);
          applyStyle(kept);
        }
      }
      if (s.jump) {
        s.jump.t += dt / 1.4;
        const t = s.jump.t;
        s.jump.f.position.set(s.hx, Math.sin(Math.PI * Math.min(1, t)) * 2.1, s.hz);
        s.jump.f.rotation.set(t * 7, Math.PI / 2, 0);
        if (t >= 1) {
          s.jump.f.removeFromParent();
          s.jump = null;
        }
      }
      s.float.position.y = 0.08 + bob;
      s.line.position.set(s.hx, 0.95, s.hz + 0.05);
      s.line.scale.y = 1.75;
      if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
      cue(run, s.said?.[0] ?? hint);
      run.score = s.total;
      if (s.left <= 0) run.end(s.count > 0, s.count ? 'Belle pêche !' : 'Rien aujourd’hui');
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      s.restore();
      s.root.removeFromParent();
    },
  };
  Object.assign(set, activity(ctx, {
    id: 'peche', name: 'La pêche sous la glace',
    inside: (x, z) => Math.hypot(x - P.x, z - P.z) < P.r + 2,
    spot: [P.x + P.r - 1.4, P.z, 'Pêcher sous la glace', 'Pêcher'],
    settings: [['duree', 'Durée', TIMES, 1], ['appat', 'Appât', BAITS], ['profondeur', 'Profondeur', DEPTHS, 1], ['lieu', 'Lieu', LAKES], ['couleur', 'Tabouret', COLOURS, 0]],
    defis: [fishing],
  }));
}
