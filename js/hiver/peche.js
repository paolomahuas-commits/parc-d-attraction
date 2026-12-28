// La pêche sous la glace : on repère les ombres, on perce où l'on veut, on règle la profondeur au
// sondeur, on attire le poisson, on le ferre, puis on le fatigue sans casser le fil.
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
  const shadow = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);

  // Un poisson sous la glace : sa place dans l'étang, sa profondeur (0 en surface, 1 au fond).
  const swimmer = (run, root, lake) => {
    const [name, color] = run.pick(lake), k = run.rand(0.25, 1), a = run.random() * Math.PI * 2, r = Math.sqrt(run.random()) * (P.r - 1.2);
    const mesh = new THREE.Mesh(shadow, new THREE.MeshBasicMaterial({ color: '#0f3a55', transparent: true, opacity: 0.4, depthWrite: false }));
    mesh.scale.set(0.16 + k * 0.2, 1, 0.42 + k * 0.55);
    root.add(mesh);
    return { name, color, k, mesh, x: Math.cos(a) * r, z: Math.sin(a) * r, depth: run.rand(0.12, 0.92), turn: run.random() * Math.PI * 2, flee: 0 };
  };
  const swim = (run, dt) => {
    const s = run.s, fishing = s.phase === 'attente' || s.phase === 'tate' || s.phase === 'mord';
    s.lured = null;
    let best = Infinity;
    for (const f of s.school) {
      if (f === s.hooked) continue;
      f.flee -= dt;
      const dx = s.lx - f.x, dz = s.lz - f.z, far = Math.hypot(dx, dz);
      // L'appât attire ceux qui nagent à sa profondeur, et pas trop loin.
      const gap = Math.abs(f.depth - s.lure), reach = 0.13 + (s.shake > 0 ? 0.14 : 0);
      const tempted = fishing && f.flee <= 0 && gap < reach && far < 4.5 + (s.shake > 0 ? 2 : 0) && (s.bait.size < 1.5 || f.k > 0.5);
      if (tempted && far < best) (best = far), (s.lured = f);
      if (tempted && f === s.first) {
        const v = Math.min(far, (0.45 + 1.8 / s.bait.wait) * dt);
        f.x += (dx / (far || 1)) * v;
        f.z += (dz / (far || 1)) * v;
        f.depth += clamp(s.lure - f.depth, -0.12 * dt, 0.12 * dt);
        f.turn = Math.atan2(dx, dz);
      } else {
        f.turn += (run.random() - 0.5) * 2.4 * dt;
        const v = (f.flee > 0 ? 3 : 0.55) * dt;
        f.x += Math.sin(f.turn) * v;
        f.z += Math.cos(f.turn) * v;
        if (Math.hypot(f.x, f.z) > P.r - 0.9) f.turn = Math.atan2(-f.x, -f.z) + (run.random() - 0.5);
      }
      f.mesh.position.set(X + f.x, 0.062, Z + f.z);
      f.mesh.rotation.y = f.turn;
      f.mesh.material.opacity = 0.55 - f.depth * 0.3;
    }
    s.first = s.lured;
  };
  // Le sondeur : la tranche d'eau sous le trou, avec les poissons et votre appât.
  const sonar = (run) => {
    const s = run.s, c = s.sonar, g = c.getContext('2d'), W = c.width, H = c.height;
    const water = g.createLinearGradient(0, 0, 0, H);
    water.addColorStop(0, '#2f86b5');
    water.addColorStop(1, '#08243d');
    g.fillStyle = water;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#dff2ff';
    g.fillRect(0, 0, W, 14);
    g.font = 'bold 20px sans-serif';
    g.textAlign = 'left';
    for (let i = 1; i <= 4; i++) {
      const y = 14 + ((H - 34) * i) / 4;
      g.fillStyle = '#ffffff33';
      g.fillRect(0, y, W, 2);
      g.fillStyle = '#ffffffaa';
      g.fillText(`${Math.round((s.meters * i) / 4 * 10) / 10} m`, 6, y - 5);
    }
    const yOf = (d) => 14 + (H - 34) * d;
    const draw = (x, y, k, color, way) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(x, y, 13 + k * 20, 6 + k * 8, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(x - way * (11 + k * 20), y);
      g.lineTo(x - way * (24 + k * 26), y - 8 - k * 7);
      g.lineTo(x - way * (24 + k * 26), y + 8 + k * 7);
      g.fill();
    };
    for (const f of s.school) {
      const dx = f.x - s.lx;
      if (f === s.hooked || Math.hypot(dx, f.z - s.lz) > 5) continue;
      draw(W / 2 + (dx / 5) * (W / 2), yOf(f.depth), f.k, f === s.lured ? '#ffd23f' : '#cfe8f5cc', Math.sin(f.turn) >= 0 ? 1 : -1);
    }
    const deep = s.hooked ? s.hooked.depth * (1 - s.reel) : s.lure;
    g.strokeStyle = '#ffffffcc';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(W / 2, 12);
    g.lineTo(W / 2, yOf(deep));
    g.stroke();
    if (s.hooked) draw(W / 2 + Math.sin(run.time * 9) * 14 + (s.rush?.way ?? 0) * 36, yOf(deep), s.hooked.k, s.hooked.color, s.rush?.way ?? 1);
    else {
      g.fillStyle = '#ffd23f';
      g.beginPath();
      g.arc(W / 2, yOf(s.lure), s.shake > 0 ? 11 : 8, 0, Math.PI * 2);
      g.fill();
    }
  };
  const move = (run, x, z, dist, pitch) => {
    for (const w of run.walkers) {
      w.pos.set(x, ctx.floor(x, z), z);
      w.vel.set(0, 0, 0);
      w.facing = Math.PI;
      w.camYaw = Math.PI * 2;
      if (w.indoor?.by === 'hiver') Object.assign(w.indoor, { dist, pitch });
    }
  };
  // On revient au choix de l'endroit.
  const choose = (run) => {
    const s = run.s;
    s.phase = 'choisir';
    s.drilled = 0;
    s.hooked = null;
    s.aim.visible = true;
    s.drill.visible = s.float.visible = s.line.visible = s.rod.visible = false;
    s.sonar.hidden = true;
    move(run, X + s.dx, Z + 6.2, 9, 0.85);
  };
  const hole = (run) => {
    const s = run.s;
    const g = group(s.root, X + s.lx, 0, Z + s.lz);
    s.water = put(g, cyl(0.62, 0.62, 0.03, 28), paint('#1d5f86', { rough: 0.15 }), [0, 0.07, 0]);
    s.water.scale.setScalar(0.05);
    put(g, new THREE.TorusGeometry(0.66, 0.11, 8, 28).rotateX(Math.PI / 2), paint('#ffffff'), [0, 0.09, 0]);
    applyStyle(g);
  };
  const lost = (s, text) => {
    s.said = [text, 1.4];
    s.phase = 'attente';
    if (s.hooked) {
      s.hooked.flee = 3;
      s.hooked = null;
    }
  };

  const fishing = {
    id: 'peche', name: 'La pêche', kind: 'monde', verb: 'Agir', freeze: true,
    buttons: [{ key: 'a', label: 'Percer / Ferrer / Mouliner' }, { key: 'x', label: 'Autre trou' }],
    rule: 'Percez où nagent les ombres, puis visez leur profondeur.',
    result: (run) => `Pêche du jour : ${kilos(run.score)}`,
    start(run) {
      const dx = run.match ? (run.p.n === 1 ? -2.6 : 2.6) : 0;
      const restore = stage(ctx, run, { x: P.x + dx, z: P.z + 6.2, facing: Math.PI, dist: 9, pitch: 0.85 });
      const root = new THREE.Group();
      ctx.moving.add(root);
      const aim = put(root, new THREE.TorusGeometry(0.66, 0.07, 8, 32).rotateX(Math.PI / 2), paint('#ffc531', { glow: [0.9, 2] }), [X + dx, 0.1, Z]);
      const drill = group(root, X, 0, Z);
      put(drill, cyl(0.04, 0.04, 1.2, 8), paint('#8a909e', { metal: 0.8, rough: 0.3 }), [0, 0.7, 0]);
      put(drill, cone(0.2, 0.4, 8).rotateX(Math.PI), paint('#8a909e', { metal: 0.8, rough: 0.3 }), [0, 0.25, 0]);
      put(drill, box(0.62, 0.07, 0.07, 0.02), paint('#e2475f'), [0, 1.3, 0]);
      const float = group(root, X, 0.1, Z);
      put(float, ball(0.13), paint(set.opt('couleur')), [0, 0.06, 0]);
      put(float, ball(0.09), paint('#fff7ef'), [0, 0.19, 0]);
      const rod = group(root, X, 0, Z);
      put(rod, cyl(0.025, 0.04, 1.7, 6), wood, [0, 1.15, -0.55], [-0.95, 0, 0]);
      put(rod, box(0.55, 0.45, 0.55, 0.08), paint(set.opt('couleur')), [0.75, 0.23, 0.5]);
      const line = put(root, cyl(0.008, 0.008, 1, 4), paint('#3a3f4d'), [X, 0.95, Z]);
      line.scale.y = 1.75;
      const bar = document.createElement('div');
      bar.className = 'jauge';
      bar.innerHTML = '<i></i><u></u>';
      bar.style.visibility = 'hidden';
      const screen = document.createElement('canvas');
      screen.className = 'sondeur';
      screen.width = 260;
      screen.height = 520;
      run.stage.append(bar, screen);
      applyStyle(root);
      caught.clear();
      const lake = set.opt('lieu'), depth = set.opt('profondeur');
      run.s = { restore, root, aim, drill, float, rod, line, bar, sonar: screen, dx, lx: dx, lz: 0, lake, depth, meters: parseInt(DEPTHS.find((d) => d[1] === depth)[0], 10), bait: set.opt('appat'), lure: 0.4, shake: 0, left: set.opt('duree'), count: 0, total: 0, tension: 0, reel: 0, slack: 0 };
      run.s.school = Array.from({ length: 11 }, () => swimmer(run, root, lake));
      choose(run);
    },
    action(run) {
      const s = run.s;
      if (s.phase === 'choisir') {
        s.phase = 'percer';
        s.aim.visible = false;
        s.drill.position.set(X + s.lx, 0, Z + s.lz);
        s.drill.visible = true;
        hole(run);
        move(run, X + s.lx, Z + s.lz + 1.5, 6.4, 0.66);
      }
      if (s.phase === 'percer') {
        s.drilled++;
        s.drill.rotation.y += 1.4;
        s.water.scale.setScalar(Math.max(0.05, s.drilled / 5));
        sound.hiss?.(0.2, { freq: 1100 + s.drilled * 200, gain: 0.14 });
        ctx.confetti.burst(new THREE.Vector3(X + s.lx, 0.3, Z + s.lz), 14, 2, 0.3, '#ffffff');
        if (s.drilled >= 5) {
          s.phase = 'attente';
          s.drill.visible = false;
          s.float.position.set(X + s.lx, 0.1, Z + s.lz);
          s.line.position.set(X + s.lx, 0.95, Z + s.lz + 0.05);
          s.rod.position.set(X + s.lx, 0, Z + s.lz + 1.3);
          s.float.visible = s.line.visible = s.rod.visible = true;
          s.sonar.hidden = false;
          sound.tone(300, 0.2, { type: 'sine', gain: 0.12, to: 110 });
        }
      } else if (s.phase === 'attente') {
        // Un coup de poignet fait danser l'appât ; trop nerveux, on fait fuir.
        s.shakes = s.shake > 0.9 ? (s.shakes ?? 0) + 1 : 1;
        s.shake = 1.6;
        sound.tone(420, 0.07, { type: 'sine', gain: 0.06, to: 560 });
        if (s.shakes >= 4 && s.lured) {
          s.lured.flee = 3;
          s.shakes = 0;
          s.said = ['Trop de secousses : il a pris peur', 1.4];
        }
      } else if (s.phase === 'tate') {
        s.hooked = s.biter;
        lost(s, 'Trop tôt ! Attendez que le bouchon plonge');
      } else if (s.phase === 'mord') {
        const f = s.biter;
        s.hooked = f;
        s.fish = { name: f.name, color: f.color, weight: Math.round((0.2 + f.k * 1.8) * s.bait.size * s.depth * 10) / 10 };
        s.phase = 'combat';
        s.tension = 0.3;
        s.reel = 0;
        s.slack = 0;
        s.rush = null;
        s.calm = 1.6;
        sound.note(10, 0.1);
      } else if (s.phase === 'combat') {
        s.reel += 0.12 / Math.sqrt(s.depth * s.fish.weight ** 0.4);
        s.tension += s.rush ? 0.28 : 0.15;
        sound.tone(500 + s.reel * 500, 0.05, { type: 'square', gain: 0.04 });
      }
    },
    button(run, key) {
      const s = run.s;
      if (key === 'x' && (s.phase === 'attente' || s.phase === 'percer')) choose(run);
    },
    update(run, dt) {
      const s = run.s, steer = run.p.steer ?? { x: 0, y: 0 };
      s.left -= dt;
      s.shake -= dt;
      for (const w of run.walkers) w.vel.set(0, 0, 0);
      run.status(`Poissons : ${s.count} · ${kilos(s.total)}`, `${Math.max(0, Math.ceil(s.left))} s`);
      let hint = '', bob = Math.sin(run.time * 2.4) * 0.025;
      s.bar.style.visibility = 'hidden';
      swim(run, dt);
      if (s.phase === 'choisir') {
        s.lx += steer.x * 4 * dt;
        s.lz -= steer.y * 4 * dt;
        const r = Math.hypot(s.lx, s.lz), max = P.r - 1.3;
        if (r > max) (s.lx *= max / r), (s.lz *= max / r);
        s.aim.position.set(X + s.lx, 0.1, Z + s.lz);
        hint = 'Stick : placez le trou près des ombres. A : percer';
      } else if (s.phase === 'percer') hint = `Percez la glace : A (${s.drilled} / 5)`;
      else if (s.phase === 'attente') {
        s.lure = clamp(s.lure - steer.y * 0.45 * dt, 0.06, 0.95);
        hint = s.lured ? 'Un poisson approche… ne bougez plus trop' : 'Haut et bas : profondeur. A : agiter l’appât';
        const f = s.lured;
        if (f && Math.hypot(f.x - s.lx, f.z - s.lz) < 0.3 && Math.abs(f.depth - s.lure) < 0.09) {
          s.phase = 'tate';
          s.biter = f;
          s.wait = run.rand(0.6, 2.2);
        }
      } else if (s.phase === 'tate') {
        hint = 'Il tâte l’appât… attendez';
        bob = -0.03 + Math.sin(run.time * 17) * 0.035;
        if ((s.wait -= dt) <= 0) {
          s.phase = 'mord';
          s.wait = s.bait.window;
          sound.tone(880, 0.15, { type: 'square', gain: 0.1 });
        }
      } else if (s.phase === 'mord') {
        hint = 'Ça mord ! A !';
        bob = -0.18 + Math.sin(run.time * 28) * 0.07;
        if ((s.wait -= dt) <= 0) {
          s.hooked = s.biter;
          lost(s, 'Trop tard, il s’est sauvé');
        }
      } else if (s.phase === 'combat') {
        // Le poisson se débat par à-coups : on contre du côté opposé.
        if (s.rush) {
          const held = steer.x * s.rush.way < -0.35;
          s.tension += (held ? -0.12 : 0.34) * dt;
          if (!held) s.reel = Math.max(0, s.reel - 0.09 * dt);
          hint = held ? 'Bien contré ! Tenez bon' : s.rush.way < 0 ? 'Il file à gauche ! Stick à droite' : 'Il file à droite ! Stick à gauche';
          if ((s.rush.t -= dt) <= 0) (s.rush = null), (s.calm = run.rand(1.4, 2.8));
        } else {
          hint = `Moulinez avec A, sans trop tendre le fil (${Math.min(100, Math.round(s.reel * 100))} %)`;
          if ((s.calm -= dt) <= 0) s.rush = { way: run.random() < 0.5 ? -1 : 1, t: run.rand(0.9, 1.5 + s.hooked.k) };
        }
        s.tension = Math.max(0, s.tension - 0.34 * dt);
        s.reel = Math.max(0, s.reel - 0.02 * dt);
        s.slack = s.tension < 0.04 ? s.slack + dt : 0;
        bob = -0.1 + Math.sin(run.time * 14) * 0.08;
        s.bar.style.visibility = 'visible';
        s.bar.firstElementChild.style.left = '0%';
        s.bar.firstElementChild.style.width = '70%';
        s.bar.lastElementChild.style.left = `${clamp(s.tension, 0, 1) * 100}%`;
        if (s.tension >= 1) {
          sound.boing();
          lost(s, 'Le fil a cassé !');
        } else if (s.slack > 3.5) lost(s, 'Fil trop lâche : il s’est décroché');
        else if (s.reel >= 1) {
          s.count++;
          s.total = Math.round((s.total + s.fish.weight) * 10) / 10;
          const f = fish(s.fish.color, clamp(0.7 + s.fish.weight * 0.16, 0.7, 2.2));
          s.root.add(f);
          applyStyle(f);
          s.jump = { f, t: 0, x: X + s.lx, z: Z + s.lz };
          s.said = [`${s.fish.name} de ${kilos(s.fish.weight)} !`, 1.8];
          sound.star();
          // Les prises s'alignent sur la glace, à côté du trou ; un autre poisson arrive au loin.
          const kept = fish(s.fish.color, 0.8);
          kept.position.set(X + s.lx - 1.7, 0.2, Z + s.lz + 1.6 - (s.count % 8) * 0.42);
          kept.rotation.set(0, Math.PI / 2, Math.PI / 2);
          caught.add(kept);
          applyStyle(kept);
          s.hooked.mesh.removeFromParent();
          s.school.splice(s.school.indexOf(s.hooked), 1, swimmer(run, s.root, s.lake));
          s.hooked = null;
          s.phase = 'attente';
        }
      }
      if (s.jump) {
        s.jump.t += dt / 1.4;
        const t = s.jump.t;
        s.jump.f.position.set(s.jump.x, Math.sin(Math.PI * Math.min(1, t)) * 2.1, s.jump.z);
        s.jump.f.rotation.set(t * 7, Math.PI / 2, 0);
        if (t >= 1) {
          s.jump.f.removeFromParent();
          s.jump = null;
        }
      }
      if (s.float.visible) s.float.position.y = 0.1 + bob;
      if (!s.sonar.hidden) sonar(run);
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
