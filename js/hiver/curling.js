// Le curling : on vise avec le stick, on règle la force avec A, puis on balaie (A, A, A) pour que la
// pierre aille plus loin et plus droit. La pierre la plus proche du centre l'emporte.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, box, cyl, put, group, board } from '../park/kit.js';
import { O, clamp, COLOURS, activity, cue, mount } from './commun.js';

const L = { x: 54, z0: 14, house: 42, z1: 47, w: 3.4 };
const STONES = [['2 pierres', 2], ['3 pierres', 3], ['4 pierres', 4], ['6 pierres', 6], ['8 pierres', 8]];
const RIVALS = [['Débutant', 3.4], ['Club', 2.4], ['Confirmé', 1.6], ['Expert', 1], ['Olympique', 0.55]];
const ICE = [['Glace normale', 1], ['Glace rapide', 0.78], ['Glace lente', 1.3], ['Glace très rapide', 0.62], ['Glace rugueuse', 1.55]];
const SPINS = [['Effet fort à gauche', 0.55], ['Effet léger à gauche', 0.25], ['Sans effet', 0], ['Effet léger à droite', -0.25], ['Effet fort à droite', -0.55]];
const R = 0.42, DRAG = 2.2;

export function curling(ctx) {
  const X = O.x + L.x, ice = paint('#d9f1fb', { rough: 0.06, metal: 0.2 }), wood = paint('#8a5a3b');
  const mid = (L.z0 + L.z1) / 2;
  put(ctx.still, box(L.w * 2, 0.05, L.z1 - L.z0 + 2, 0.02), ice, [X, 0, O.z + mid]);
  for (const s of [-1, 1]) put(ctx.still, box(0.25, 0.3, L.z1 - L.z0 + 2, 0.04), paint('#3f7fd8'), [X + s * (L.w + 0.12), 0.12, O.z + mid]);
  put(ctx.still, box(L.w * 2 + 0.5, 0.3, 0.25, 0.04), paint('#3f7fd8'), [X, 0.12, O.z + L.z1 + 1]);
  // La maison : quatre cercles.
  [[2.9, '#3f7fd8'], [2.1, '#fff7ef'], [1.3, '#e2475f'], [0.45, '#fff7ef']].forEach(([r, c], i) => {
    put(ctx.still, cyl(r, r, 0.02, 40), paint(c), [X, 0.035 + i * 0.006, O.z + L.house]);
  });
  put(ctx.still, box(L.w * 2, 0.01, 0.1), paint('#e2475f'), [X, 0.03, O.z + L.z0 + 2]);
  const sign = board('Curling', '#2f6fb8', 3.6, 0.8);
  sign.position.set(X, 2.9, O.z + L.z0 - 2);
  sign.rotation.y = Math.PI;
  ctx.still.add(sign);
  for (const s of [-1.9, 1.9]) {
    put(ctx.still, cyl(0.1, 0.1, 3, 8), wood, [X + s, 1.5, O.z + L.z0 - 2]);
    ctx.solids.push({ x: X + s, z: O.z + L.z0 - 2, r: 0.2 });
  }

  const stoneMesh = (color) => {
    const g = new THREE.Group();
    put(g, cyl(R * 0.9, R * 0.9, 0.12, 24), paint('#9aa1b0', { rough: 0.4 }), [0, 0.08, 0]);
    put(g, cyl(R, R, 0.14, 24), paint('#7d8494', { rough: 0.35 }), [0, 0.2, 0]);
    put(g, cyl(R * 0.75, R * 0.75, 0.08, 24), paint(color, { rough: 0.3 }), [0, 0.3, 0]);
    put(g, box(0.1, 0.1, 0.42, 0.03), paint(color), [0, 0.42, 0.05]);
    return g;
  };
  const broom = () => {
    const g = new THREE.Group();
    put(g, cyl(0.03, 0.03, 1.3, 6), paint('#8a5a3b'), [0.24, 0.62, 0.45], [0.72, 0, 0]);
    put(g, box(0.5, 0.1, 0.18, 0.03), paint('#ffc531'), [0.24, 0.08, 0.95]);
    return g;
  };
  const set = {};
  const distance = (s) => Math.hypot(s.x, s.z - L.house);
  const tally = (stones) => {
    const live = stones.filter((s) => !s.out).sort((a, b) => distance(a) - distance(b));
    if (!live.length || distance(live[0]) > 2.9 + R) return [0, 0];
    const side = live[0].side;
    let n = 0;
    for (const s of live) {
      if (s.side !== side || distance(s) > 2.9 + R) break;
      n++;
    }
    return side ? [0, n] : [n, 0];
  };
  const prepare = (run) => {
    const s = run.s;
    s.side = s.turn % 2;
    s.phase = s.side && !s.duo ? 'rival' : 'vise';
    s.wait = s.phase === 'rival' ? 1 : 0;
    s.angle = 0;
    s.sweep = 0;
    s.stone = { x: 0, z: L.z0, vx: 0, vz: 0, side: s.side, out: false, mesh: stoneMesh(s.colors[s.side]), spin: s.spin };
    s.root.add(s.stone.mesh);
    applyStyle(s.stone.mesh);
    s.aim.visible = s.phase === 'vise';
    s.bar.style.visibility = 'hidden';
  };
  const launch = (s, speed, angle, spin) => {
    const k = s.stone;
    k.vx = Math.sin(angle) * speed;
    k.vz = Math.cos(angle) * speed;
    k.spin = spin;
    s.stones.push(k);
    s.phase = 'glisse';
    s.aim.visible = false;
    s.bar.style.visibility = 'hidden';
    sound.hiss?.(1.2, { freq: 500, gain: 0.14 });
  };
  // La vitesse qu'il faut pour s'arrêter à la distance voulue.
  const speedFor = (s, d) => Math.sqrt(2 * DRAG * s.ice * d);

  const game = {
    id: 'curling', name: 'La manche de curling', kind: 'monde', verb: 'Viser / Balayer', team: true, freeze: true,
    rule: 'Stick pour viser, A pour la force, puis A pour balayer.',
    result: (run) => (run.s?.duo ? `Joueur 1 : ${run.score} · Joueur 2 : ${run.s.theirs}` : `Points : ${run.score} · Adversaire : ${run.s?.theirs ?? 0}`),
    start(run) {
      const root = new THREE.Group();
      ctx.moving.add(root);
      const color = set.opt('couleur');
      const rides = (run.match?.players ?? [run.p]).map((player) => mount(ctx, run, broom(), { player, pose: 'idle', seat: [0, 0.05, 0], cam: [7.5, 0.5], fixed: Math.PI }));
      const aim = group(root);
      for (let i = 1; i <= 12; i++) put(aim, box(0.12, 0.03, 0.55, 0.01), paint('#ff5d97'), [0, 0.07, i * 1.4]);
      aim.position.set(X, 0, O.z + L.z0);
      const bar = document.createElement('div');
      bar.className = 'jauge';
      bar.innerHTML = '<i></i><u></u>';
      run.stage.append(bar);
      run.s = { root, rides, aim, bar, stones: [], turn: 0, total: set.opt('pierres') * 2, skill: set.opt('rival'), ice: set.opt('glace'), spin: set.opt('effet'), colors: [color, color === '#ffc531' ? '#e2475f' : '#ffc531'], duo: Boolean(run.match), power: 0, way: 1, theirs: 0 };
      applyStyle(root);
      prepare(run);
    },
    action(run, cam, p) {
      const s = run.s;
      // À deux, chacun lance sa pierre ; les deux peuvent balayer.
      if (s.duo && (s.phase === 'vise' || s.phase === 'force') && s.rides[s.side].player !== p) return;
      if (s.phase === 'vise') {
        s.phase = 'force';
        s.power = 0;
        s.way = 1;
        sound.note(6, 0.1);
      } else if (s.phase === 'force') {
        // Au milieu du vert, la pierre s'arrête au centre de la maison.
        const d = (L.house - L.z0) * (0.55 + s.power * 0.75);
        launch(s, speedFor(s, d), s.angle, s.spin);
      } else if (s.phase === 'glisse') {
        s.sweep = 0.35;
        sound.hiss?.(0.18, { freq: 3000, gain: 0.1 });
      }
    },
    update(run, dt) {
      const s = run.s, k = s.stone, steer = s.rides[s.duo ? s.side : 0].steer();
      const mine = tally(s.stones);
      run.score = mine[0];
      s.theirs = mine[1];
      const left = Math.ceil((s.total - s.turn) / 2);
      run.status(s.duo ? `Joueur 1 : ${mine[0]} · Joueur 2 : ${mine[1]}` : `Vous : ${mine[0]} · Eux : ${mine[1]}`, `${left} tour${left > 1 ? 's' : ''}`);
      let hint = '';
      if (s.phase === 'vise') {
        s.angle = clamp(s.angle - steer.x * 0.2 * dt, -0.12, 0.12);
        s.aim.rotation.y = s.angle;
        hint = 'Visez avec le stick, puis A';
      } else if (s.phase === 'force') {
        s.power += s.way * dt * 0.75;
        if (s.power > 1 || s.power < 0) {
          s.way *= -1;
          s.power = clamp(s.power, 0, 1);
        }
        s.bar.style.visibility = 'visible';
        s.bar.firstElementChild.style.left = '50%';
        s.bar.firstElementChild.style.width = '20%';
        s.bar.lastElementChild.style.left = `${s.power * 100}%`;
        hint = 'A dans le vert pour viser le centre';
      } else if (s.phase === 'rival') {
        hint = 'À l’adversaire de jouer';
        if ((s.wait -= dt) <= 0) {
          const err = () => (run.random() - 0.5) * s.skill;
          const d = L.house - L.z0 + err() * 2.2;
          launch(s, speedFor(s, d), Math.atan2(err(), L.house - L.z0), 0);
        }
      } else {
        hint = s.sweep > 0 ? 'On balaie !' : 'A, A, A pour balayer';
        s.sweep -= dt;
        let moving = false;
        for (const a of s.stones) {
          const v = Math.hypot(a.vx, a.vz);
          if (v <= 0.02 || a.out) {
            a.vx = a.vz = 0;
            continue;
          }
          moving = true;
          const swept = a === k && s.sweep > 0;
          const next = Math.max(0, v - DRAG * s.ice * (swept ? 0.72 : 1) * dt);
          a.vx *= next / v;
          a.vz *= next / v;
          // L'effet fait tourner la trajectoire, surtout quand la pierre ralentit.
          a.vx += a.spin * (swept ? 0.35 : 1) * dt * Math.min(1, next / 3) * 0.9;
          a.x += a.vx * dt;
          a.z += a.vz * dt;
          if (Math.abs(a.x) > L.w - R || a.z > L.z1) {
            a.out = true;
            a.mesh.visible = false;
            sound.tone(200, 0.1, { type: 'square', gain: 0.05 });
          }
        }
        // Les chocs : les pierres se poussent.
        for (let i = 0; i < s.stones.length; i++) for (let j = i + 1; j < s.stones.length; j++) {
          const a = s.stones[i], b = s.stones[j];
          if (a.out || b.out) continue;
          const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
          if (d >= R * 2 || !d) continue;
          const nx = dx / d, nz = dz / d, rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
          a.x -= nx * (R - d / 2);
          a.z -= nz * (R - d / 2);
          b.x += nx * (R - d / 2);
          b.z += nz * (R - d / 2);
          if (rel <= 0) continue;
          a.vx -= nx * rel * 0.95;
          a.vz -= nz * rel * 0.95;
          b.vx += nx * rel * 0.95;
          b.vz += nz * rel * 0.95;
          b.spin = 0;
          moving = true;
          sound.tone(520, 0.07, { type: 'square', gain: 0.1, to: 220 });
        }
        if (!moving) {
          s.turn++;
          if (s.turn < s.total) prepare(run);
          else {
            const [a, b] = tally(s.stones);
            run.score = a;
            s.theirs = b;
            const title = s.duo ? (a === b ? 'Égalité !' : `Le joueur ${a > b ? 1 : 2} gagne !`) : a > b ? 'Manche gagnée !' : b > a ? 'L’adversaire marque' : 'Manche nulle';
            return run.end(s.duo || a > b, title);
          }
        }
      }
      for (const a of s.stones) a.mesh.position.set(X + a.x, 0.02, O.z + a.z);
      const cur = s.stone;
      cur.mesh.position.set(X + cur.x, 0.02, O.z + cur.z);
      cur.mesh.rotation.y += Math.hypot(cur.vx, cur.vz) * cur.spin * dt;
      // Le balayeur suit la pierre, un peu en retrait, et la caméra avec lui.
      const z = clamp(cur.z - 1.1, L.z0 - 1.4, L.house - 1);
      s.rides.forEach((ride, i) => {
        ride.rider.pose = s.sweep > 0 ? 'ski' : 'idle';
        ride.thing.children[0].position.x = 0.24 + (s.sweep > 0 ? Math.sin(run.time * 30 + i) * 0.18 : 0);
        ride.thing.children[1].position.x = 0.24 + (s.sweep > 0 ? Math.sin(run.time * 30 + i) * 0.3 : 0);
        ride.place(X + cur.x + (i ? 0.6 : -0.85), 0.02, O.z + z - i * 0.5, 0, run.time);
      });
      cue(run, s.duo && (s.phase === 'vise' || s.phase === 'force') ? `Joueur ${s.side + 1} : ${s.phase === 'vise' ? 'visez' : 'dosez la force'}` : hint);
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      s.rides.forEach((ride, i) => ride.release([L.x - 5.5 - i, L.z0]));
      // Les pierres restent en place pour le dernier coup d'œil, jusqu'à la partie suivante.
      this.last?.removeFromParent();
      this.last = s.root;
      s.aim.visible = false;
    },
  };
  Object.assign(set, activity(ctx, {
    id: 'curling', name: 'Le curling',
    inside: (x, z) => Math.abs(x - L.x) < L.w + 3 && z > L.z0 - 4 && z < L.z1 + 3,
    spot: [L.x - 4.6, L.z0 + 1, 'Jouer au curling', 'Lancer'],
    settings: [['pierres', 'Pierres chacun', STONES, 2], ['rival', 'Adversaire', RIVALS, 1], ['glace', 'Glace', ICE], ['effet', 'Effet', SPINS, 2], ['couleur', 'Vos pierres', COLOURS, 0]],
    defis: [game],
  }));
}
