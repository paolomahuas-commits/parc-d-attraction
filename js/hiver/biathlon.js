// Le biathlon : on pousse sur les bâtons avec A, au bon rythme, puis on s'arrête au pas de tir. La
// mire tremble : le stick la corrige, A tire. Chaque cible manquée coûte du temps.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, box, cyl, ball, put, group, board } from '../park/kit.js';
import { Passenger } from '../boats/passenger.js';
import { O, clamp, chrono, COLOURS, activity, cue, mount } from './commun.js';

// Les adversaires : leur nombre, puis leur allure, leur temps par balle et leur part de tirs manqués.
const RIVALS = [['Seul contre le chrono', 0], ['1 adversaire', 1], ['3 adversaires', 3], ['5 adversaires', 5], ['7 adversaires', 7]];
const FORCE = [['Débutants', { pace: 6, aim: 2, miss: 0.4 }], ['Moyens', { pace: 7.2, aim: 1.6, miss: 0.28 }], ['Bons', { pace: 8.3, aim: 1.3, miss: 0.18 }], ['Très bons', { pace: 9.3, aim: 1.1, miss: 0.11 }], ['Champions', { pace: 10.3, aim: 0.9, miss: 0.05 }]];
const BIBS = ['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a', '#7c5cd6', '#ff7a2e', '#12b5a5'];
const LOOP = [[-48, 44], [-39, 50], [-41, 62], [-54, 69], [-70, 58], [-76, 38], [-69, 26], [-58, 33]];
const RANGE = { x: -48, z: 44, board: 33 };
const LAPS = [['1 tour, 1 tir', 1], ['2 tours, 2 tirs', 2], ['3 tours, 3 tirs', 3], ['4 tours, 4 tirs', 4], ['5 tours, 5 tirs', 5]];
const TARGETS = [['3 cibles', 3], ['4 cibles', 4], ['5 cibles', 5], ['6 cibles', 6], ['8 cibles', 8]];
const WINDS = [['Pas de vent', 0], ['Petite brise', 0.25], ['Vent', 0.5], ['Vent fort', 0.8], ['Tempête', 1.2]];
const STANCES = [['Couché', { sway: 0.1, pose: 'tuck' }], ['Assis', { sway: 0.16, pose: 'tuck' }], ['À genoux', { sway: 0.23, pose: 'ski' }], ['Debout', { sway: 0.34, pose: 'idle' }], ['Debout sur un pied', { sway: 0.5, pose: 'idle' }]];

export function biathlon(ctx) {
  const path = new THREE.CatmullRomCurve3(LOOP.map(([x, z]) => new THREE.Vector3(O.x + x, 0, O.z + z)), true);
  const length = path.getLength();
  const wood = paint('#8a5a3b', { rough: 0.85 }), snow = paint('#d5e2f1', { rough: 0.95 });
  // La trace et ses fanions.
  for (let i = 0; i < 90; i++) {
    const p = path.getPointAt(i / 90), t = path.getTangentAt(i / 90);
    put(ctx.still, box(2.6, 0.04, length / 90 + 0.5, 0.01), snow, [p.x, 0.025, p.z], [0, Math.atan2(t.x, t.z), 0]);
    if (i % 5 === 0) for (const s of [-1, 1]) put(ctx.still, cyl(0.05, 0.05, 1, 6), paint(s > 0 ? '#e2475f' : '#3f7fd8'), [p.x - t.z * s * 1.8, 0.5, p.z + t.x * s * 1.8]);
  }
  // Le pas de tir : le panneau des cibles et l'auvent.
  // Derrière les cibles, un talus de neige : pas de mur.
  for (let i = -4; i <= 4; i++) put(ctx.still, ball(0.75, 12, 9), snow, [O.x + RANGE.x + i * 1.15, 0.1 + (i % 2 ? 0 : 0.12), O.z + RANGE.board - 0.9], null, [1.25, 0.9, 0.8]);
  for (const s of [-1, 1]) {
    put(ctx.still, cyl(0.16, 0.18, 3.4, 8), wood, [O.x + RANGE.x + s * 4.9, 1.7, O.z + RANGE.board]);
    ctx.solids.push({ x: O.x + RANGE.x + s * 4.9, z: O.z + RANGE.board, r: 0.3 });
  }
  for (const dx of [-3.5, -1.2, 1.2, 3.5]) ctx.solids.push({ x: O.x + RANGE.x + dx, z: O.z + RANGE.board - 0.2, r: 1.2 });
  const sign = board('Biathlon', '#2f7a4a', 4, 0.8);
  sign.position.set(O.x + RANGE.x, 3.6, O.z + RANGE.board);
  ctx.still.add(sign);

  const gear = (color) => {
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';
    for (const s of [-1, 1]) {
      put(g, box(0.1, 0.04, 2.1, 0.01), paint(color, { rough: 0.3 }), [s * 0.16, 0.03, 0.1]);
      put(g, cyl(0.018, 0.018, 1.1, 5), paint('#4a4f5e', { metal: 0.8, rough: 0.3 }), [s * 0.4, 0.55, 0.2], [0.55, 0, 0]);
    }
    return g;
  };

  // Une cible noire, qui blanchit quand on la touche.
  const target = (parent, x, y, r) => {
    const g = group(parent, x, y, O.z + RANGE.board);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: '#20242e' }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r * 1.25, 24), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    g.add(disc, ring);
    return { x, y, r, disc, hit: false };
  };

  // Au repos, cinq cibles attendent sur leurs piquets ; pendant le tir, celles de la partie les remplacent.
  const post = (parent, x) => {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.35, 6), new THREE.MeshLambertMaterial({ color: '#8a5a3a' }));
    stick.position.set(x, 0.7, O.z + RANGE.board - 0.05);
    parent.add(stick);
  };
  const idle = new THREE.Group();
  ctx.moving.add(idle);
  for (let i = -2; i <= 2; i++) (target(idle, O.x + RANGE.x + i * 1.5, 1.6, 0.34), post(idle, O.x + RANGE.x + i * 1.5));

  const set = {};
  // Les adversaires : la vraie course. Chacun skie, s'arrête au pas de tir, tire et repart.
  const field = (run) => {
    const root = new THREE.Group(), force = set.opt('force'), laps = set.opt('tours'), shots = set.opt('cibles');
    ctx.moving.add(root);
    const list = Array.from({ length: set.opt('adversaires') }, (_, i) => {
      const color = BIBS[i % BIBS.length], g = gear(color);
      root.add(g);
      const rider = new Passenger();
      rider.sitOn(g, { shirt: color, pants: '#23304e', cap: true, capColor: color }, 'ski');
      rider.group.position.y = 0.06;
      return { g, rider, d: 0, lap: 0, wait: 0, done: null, pace: force.pace * run.rand(0.92, 1.08), lane: (i % 2 ? 1 : -1) * (0.9 + Math.floor(i / 2) * 0.55), spot: (i % 2 ? 1 : -1) * (1.7 + Math.floor(i / 2) * 1.1) };
    });
    applyStyle(root);
    return { root, list, force, laps, shots, total: length * laps + length * 0.25 };
  };
  const race_ = (run, dt) => {
    const f = run.shared.field, t = run.s.t;
    if (!f) return;
    for (const r of f.list) {
      let x, z, heading, pose = 'ski';
      if (r.wait > 0) {
        r.wait -= dt;
        x = O.x + RANGE.x + r.spot;
        z = O.z + RANGE.z + 0.6 + (Math.abs(r.spot) > 3 ? 1.2 : 0);
        heading = Math.PI;
        pose = 'tuck';
        if (r.wait <= 0) r.d += 0.01;
      } else {
        if (r.done === null && run.s.wait <= 0) r.d += r.pace * Math.min(1, t / 3) * dt;
        const lap = Math.floor(r.d / length);
        // Au bout de chaque tour, on tire : plus on manque, plus on reste.
        if (lap > r.lap && r.lap < f.laps) {
          r.lap = lap;
          let missed = 0;
          for (let i = 0; i < f.shots; i++) if (run.random() < f.force.miss) missed++;
          r.wait = f.shots * f.force.aim + missed * 5;
        }
        if (r.done === null && r.d >= f.total) r.done = t;
        const u = ((Math.min(r.d, f.total) / length) % 1 + 1) % 1, p = path.getPointAt(u), tan = path.getTangentAt(u);
        x = p.x - tan.z * r.lane;
        z = p.z + tan.x * r.lane;
        heading = Math.atan2(tan.x, tan.z);
        if (r.done !== null) (pose = 'idle'), (x += tan.x * 2 + r.lane), (z += tan.z * 2);
      }
      r.g.position.set(x, 0, z);
      r.g.rotation.y = heading;
      r.rider.pose = pose;
      r.rider.update(t * 1.6 + r.spot);
    }
  };
  // La place au classement : ceux qui ont fini plus tôt, ou qui sont plus loin sur la piste.
  const place = (run) => {
    const s = run.s, f = run.shared.field;
    if (!f?.list.length) return 0;
    const mine = s.lap * length + (s.phase === 'ski' || s.phase === 'retour' ? Math.min(s.u, length) : length * 0.999) - s.penalty * 7;
    return 1 + f.list.filter((r) => (r.done !== null ? r.done < s.t + s.penalty : r.d > mine)).length;
  };
  const aimAt = (run) => {
    const s = run.s;
    s.phase = 'tir';
    s.shots = set.opt('cibles');
    s.root = new THREE.Group();
    ctx.moving.add(s.root);
    const n = s.shots, gap = Math.min(1.5, 7.8 / n);
    idle.visible = false;
    s.targets = Array.from({ length: n }, (_, i) => {
      const x = O.x + RANGE.x + (i - (n - 1) / 2) * gap;
      post(s.root, x);
      return target(s.root, x, 1.6, 0.34);
    });
    const make = (geo) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ff2d55', depthTest: false, transparent: true }));
    s.sight = new THREE.Group();
    s.sight.add(make(new THREE.TorusGeometry(0.2, 0.035, 8, 28)), make(new THREE.BoxGeometry(0.62, 0.025, 0.01)), make(new THREE.BoxGeometry(0.025, 0.62, 0.01)));
    s.sight.children.forEach((m) => (m.renderOrder = 5));
    s.sight.position.set(O.x + RANGE.x, 1.6, O.z + RANGE.board + 0.1);
    s.root.add(s.sight);
    s.cursor = { x: 0, y: 0 };
    s.ride.view(5.2, 0.2);
  };
  const leave = (s) => {
    idle.visible = true;
    s.root?.removeFromParent();
    s.root = null;
  };
  const skiOff = (run) => {
    const s = run.s;
    leave(s);
    s.ride.view(7.5, 0.36);
    s.lap++;
    s.phase = s.lap < s.laps ? 'ski' : 'retour';
    s.u = 0;
  };

  const race = {
    id: 'biathlon', name: 'La course au pas de tir', kind: 'monde', verb: 'Pousser / Tirer', low: true, freeze: true,
    rule: 'A au rythme pour skier. Au tir : stick pour viser, A pour tirer.',
    result: (run) => `Temps : ${chrono(run.score)}`,
    start(run) {
      const ride = mount(ctx, run, gear(set.opt('couleur')), { pose: 'ski', seat: [0, 0.06, 0], cam: [7.5, 0.36] });
      run.s = { ride, laps: set.opt('tours'), lap: 0, u: 0, v: 0, t: 0, wait: 2.2, phase: 'ski', since: 9, penalty: 0, hits: 0, fired: 0, stance: set.opt('position'), wind: set.opt('vent'), off: run.match ? (run.p.n === 1 ? -0.7 : 0.7) : 0 };
      const p = path.getPointAt(0), t = path.getTangentAt(0);
      ride.place(p.x, 0, p.z, Math.atan2(t.x, t.z), 0);
      // À deux, les adversaires sont les mêmes pour les deux.
      run.shared.field ??= field(run);
    },
    action(run) {
      const s = run.s;
      if (s.wait > 0) return;
      if (s.phase !== 'tir') {
        // Le bon rythme : ni trop vite, ni trop lent.
        const good = s.since > 0.45 && s.since < 1.1;
        s.v = Math.min(12, s.v + (good ? 2.6 : s.since > 0.25 ? 1.3 : 0.25));
        s.since = 0;
        sound.tone(good ? 420 : 240, 0.07, { type: 'triangle', gain: 0.05 });
        return;
      }
      if (s.shots <= 0 || s.cool > 0) return;
      s.cool = 0.6;
      s.shots--;
      s.fired++;
      const sx = s.sight.position.x, sy = s.sight.position.y;
      const hit = s.targets.find((q) => !q.hit && Math.hypot(sx - q.x, sy - q.y) < q.r + 0.04);
      sound.tone(150, 0.12, { type: 'sawtooth', gain: 0.12, to: 60 });
      if (hit) {
        hit.hit = true;
        hit.disc.material.color.set('#ffffff');
        s.hits++;
        sound.note(12, 0.12);
      } else {
        s.penalty += 5;
        run.flash();
      }
    },
    update(run, dt) {
      const s = run.s;
      if (s.wait > 0) {
        s.wait -= dt;
        cue(run, s.wait > 0.7 ? 'Prêt ?' : 'Partez !');
        const p = path.getPointAt(0), t = path.getTangentAt(0);
        return s.ride.place(p.x - t.z * s.off, 0, p.z + t.x * s.off, Math.atan2(t.x, t.z), run.time);
      }
      s.t += dt;
      s.since += dt;
      if (run.drives) race_(run, dt);
      const total = () => Math.round((s.t + s.penalty) * 10) / 10;
      const rank = place(run);
      run.status(`Tour ${Math.min(s.lap + 1, s.laps)} / ${s.laps} · ${rank ? `${rank}${rank === 1 ? 'er' : 'e'} · ` : ''}Cibles ${s.hits} / ${s.fired}`, chrono(s.t + s.penalty));
      run.score = total();
      if (s.phase === 'tir') {
        s.cool = (s.cool ?? 0) - dt;
        const steer = s.ride.steer();
        s.cursor.x = clamp(s.cursor.x + steer.x * 2.4 * dt, -4.2, 4.2);
        s.cursor.y = clamp(s.cursor.y + steer.y * 1.6 * dt, -0.7, 0.7);
        const w = s.stance.sway, k = run.time;
        s.sight.position.x = O.x + RANGE.x + s.cursor.x + (Math.sin(k * 2.1) + Math.sin(k * 3.7) * 0.5) * w + Math.sin(k * 0.9) * s.wind * 0.45;
        s.sight.position.y = 1.6 + s.cursor.y + (Math.cos(k * 2.7) + Math.sin(k * 4.3) * 0.4) * w * 0.7;
        s.ride.rider.pose = s.stance.pose;
        s.ride.place(O.x + RANGE.x + s.off, 0, O.z + RANGE.z, Math.PI, run.time);
        cue(run, s.shots ? `Visez et tirez : ${s.shots} balle${s.shots > 1 ? 's' : ''}` : 'On repart !');
        if (!s.shots || s.targets.every((q) => q.hit)) {
          s.leaving = (s.leaving ?? 1) - dt;
          if (s.leaving <= 0) {
            s.leaving = undefined;
            skiOff(run);
          }
        }
        return;
      }
      s.v = Math.max(1.5, s.v - (1.2 + s.v * 0.16) * dt);
      s.u += s.v * dt;
      const goal = s.phase === 'retour' ? length * 0.25 : length;
      const u = (Math.min(s.u, goal) / length) % 1, p = path.getPointAt(u), t = path.getTangentAt(u);
      s.ride.rider.pose = s.since < 0.25 ? 'tuck' : 'ski';
      s.ride.place(p.x - t.z * s.off, 0, p.z + t.x * s.off, Math.atan2(t.x, t.z), run.time);
      cue(run, s.phase === 'retour' ? 'Dernière ligne droite !' : s.u < length * 0.5 ? 'A, A, A… en rythme' : 'Le pas de tir approche');
      if (s.u >= goal) {
        if (s.phase === 'retour') {
          ctx.confetti.burst(new THREE.Vector3(p.x, 3, p.z), 70, 5, 0.6);
          const last = place(run);
          if (!last) run.end(true, s.penalty ? 'Arrivée !' : 'Tir parfait !');
          else run.end(last === 1, last === 1 ? 'Vous gagnez la course !' : `Arrivée en ${last}e position`);
        } else aimAt(run);
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      leave(s);
      if (run.alone) (run.shared.field?.root.removeFromParent(), (run.shared.field = null));
      s.ride.release([RANGE.x, RANGE.z + 4]);
    },
  };
  Object.assign(set, activity(ctx, {
    id: 'biathlon', name: 'Le biathlon',
    inside: (x, z) => x > -80 && x < -32 && z > 24 && z < 74,
    spot: [RANGE.x + 6, RANGE.z + 1, 'Faire un biathlon', 'Partir'],
    settings: [['adversaires', 'Adversaires', RIVALS, 2], ['force', 'Leur niveau', FORCE, 1], ['tours', 'Distance', LAPS, 1], ['cibles', 'Cibles', TARGETS, 2], ['position', 'Position de tir', STANCES], ['vent', 'Vent', WINDS, 1], ['couleur', 'Skis', COLOURS, 3]],
    defis: [race],
  }));
}
