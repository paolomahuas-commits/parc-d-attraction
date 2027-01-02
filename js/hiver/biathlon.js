// La course d'hiver : un biathlon, un triathlon, ou les épreuves de votre choix. Ski de fond, course à
// pied, raquettes ou vélo des neiges, puis le pas de tir : la mire tremble, le stick la corrige, A
// tire, et chaque cible manquée coûte du temps.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, box, cyl, ball, put, group, board } from '../park/kit.js';
import { Passenger, AIM } from '../boats/passenger.js';
import { O, clamp, chrono, COLOURS, NIVEAUX, activity, cue, mount } from './commun.js';
import { EVENTS, kit, push, roll, gauge } from './epreuves.js';

// Les adversaires : leur nombre, puis leur allure (une part de celle d'un bon joueur), leur temps par
// balle et leur part de tirs manqués. « À votre mesure » règle leur allure sur la vôtre.
const RIVALS = [['Seul contre le chrono', 0], ['1 adversaire', 1], ['3 adversaires', 3], ['5 adversaires', 5], ['7 adversaires', 7]];
const FORCE = [['À votre mesure', { pace: 0.74, aim: 1.4, miss: 0.22, follow: true }], ...[{ pace: 0.54, aim: 2.1, miss: 0.4 }, { pace: 0.65, aim: 1.7, miss: 0.3 }, { pace: 0.76, aim: 1.4, miss: 0.2 }, { pace: 0.87, aim: 1.15, miss: 0.12 }, { pace: 0.97, aim: 0.95, miss: 0.06 }].map((v, i) => [NIVEAUX[i], v])];
// Les épreuves : une formule toute faite remplit les quatre lignes, que l'on peut ensuite changer.
const KINDS = ['ski', 'course', 'raquettes', 'velo'];
const PICK = [...KINDS.map((k) => [EVENTS[k].name, k]), ['Au hasard', 'hasard']], NEXT = [['Aucune', null], ...PICK];
const SHOOT = [['Après chaque épreuve', 'toutes'], ['À la fin de chaque tour', 'tour'], ['Une seule fois, à la fin', 'fin'], ['Une fois sur deux, au hasard', 'hasard'], ['Pas de tir', null]];
const FORMULAS = [
  ['À ma façon', null], ['Biathlon', [0, 0, 0, 1]], ['Triathlon des neiges', [1, 4, 1, 4]], ['Triathlon et tir', [1, 4, 1, 0]], ['Quadrathlon', [2, 4, 1, 0]],
  ['Vélo et tir', [3, 0, 0, 1]], ['Course et tir', [1, 0, 0, 1]], ['Raquettes et tir', [2, 0, 0, 1]], ['Ski seul', [0, 0, 0, 4]], ['Tout au hasard', [4, 5, 5, 3]],
];
const MOUNDS = [['Aucune', 0], ['Quelques-unes', 3], ['Plusieurs', 6], ['Beaucoup', 9], ['Partout', 13]];
const CHANGE = 1.6;
const BIBS = ['#e2475f', '#3f7fd8', '#ffc531', '#2fbf6a', '#7c5cd6', '#ff7a2e', '#12b5a5'];
export const LOOP = [[-48, 44], [-39, 50], [-41, 62], [-54, 69], [-70, 58], [-76, 38], [-69, 26], [-58, 33]];
const RANGE = { x: -48, z: 44, board: 33 };
const LAPS = [['1 tour', 1], ['2 tours', 2], ['3 tours', 3], ['4 tours', 4], ['5 tours', 5]];
const TARGETS = [['3 cibles', 3], ['4 cibles', 4], ['5 cibles', 5], ['6 cibles', 6], ['8 cibles', 8]];
const WINDS = [['Pas de vent', 0], ['Petite brise', 0.25], ['Vent', 0.5], ['Vent fort', 0.8], ['Tempête', 1.2]];
const STANCES = [['Couché', { sway: 0.1, pose: 'tir-couche' }], ['Assis', { sway: 0.16, pose: 'tir-assis' }], ['À genoux', { sway: 0.23, pose: 'tir-genou' }], ['Debout', { sway: 0.34, pose: 'tir-debout' }], ['Debout sur un pied', { sway: 0.5, pose: 'tir-pied' }]];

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
  const sign = board('Biathlon et triathlon', '#2f7a4a', 5.4, 0.8);
  sign.position.set(O.x + RANGE.x, 3.6, O.z + RANGE.board);
  ctx.still.add(sign);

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
  // Le programme de la course, le même pour tous : chaque épreuve fait un tour de piste.
  const programme = (run) => {
    const draw = (v) => (v === 'hasard' ? KINDS[Math.floor(run.random() * 4)] : v), steps = [], when = set.opt('tir'), laps = set.opt('tours');
    for (let lap = 0; lap < laps; lap++) {
      const list = ['epreuve1', 'epreuve2', 'epreuve3'].map((k) => draw(set.opt(k))).filter(Boolean);
      list.forEach((kind, i) => {
        const end = i === list.length - 1;
        steps.push({ kind, lap });
        if (when === 'toutes' || (when === 'tour' && end) || (when === 'fin' && end && lap === laps - 1) || (when === 'hasard' && run.random() < 0.5)) steps.push({ kind: 'tir', lap });
      });
    }
    // Après le dernier tir, une dernière ligne droite.
    const last = steps.at(-1).kind === 'tir' ? steps.at(-2).kind : null;
    if (last) steps.push({ kind: last, lap: laps - 1, short: true });
    let from = 0;
    for (const step of steps) (step.from = from), (step.length = step.kind === 'tir' ? 0 : length * (step.short ? 0.25 : 1)), (from += step.length);
    // Les bosses de neige à contourner, les mêmes à chaque tour.
    const bumps = Array.from({ length: set.opt('bosses') }, (_, i, n = set.opt('bosses')) => ({ d: length * (0.1 + (0.82 * (i + run.random() * 0.6)) / n), lane: [-0.75, 0, 0.75][Math.floor(run.random() * 3)] }));
    return { steps, bumps, laps, total: from };
  };
  // La vraie course : chacun suit le programme, s'arrête au pas de tir et repart.
  const field = (run) => {
    const root = new THREE.Group(), force = set.opt('force'), shots = set.opt('cibles'), plan = programme(run);
    ctx.moving.add(root);
    for (const b of plan.bumps) {
      const p = path.getPointAt(b.d / length), t = path.getTangentAt(b.d / length);
      put(root, ball(0.42, 12, 9), snow, [p.x - t.z * b.lane, 0.04, p.z + t.x * b.lane], [0, Math.atan2(t.x, t.z), 0], [1.1, 0.75, 0.9]);
      put(root, box(0.05, 0.5, 0.05), paint('#e2475f'), [p.x - t.z * b.lane, 0.5, p.z + t.x * b.lane]);
    }
    const n = set.opt('adversaires');
    const list = Array.from({ length: n }, (_, i) => {
      const color = BIBS[i % BIBS.length], gear = kit(color);
      root.add(gear.g);
      const rider = new Passenger();
      rider.sitOn(gear.g, { shirt: color, pants: '#23304e', cap: true, capColor: color }, 'ski');
      rider.group.position.y = 0.06;
      // Du plus lent au plus rapide : on a toujours quelqu'un à rattraper.
      return { gear, rider, step: 0, u: 0, v: 0, wait: 0, done: null, form: n > 1 ? 0.88 + (i / (n - 1)) * 0.17 : 0.97, lane: 0, home: (i % 2 ? 1 : -1) * (0.4 + (i % 3) * 0.35), spot: (i % 2 ? 1 : -1) * (1.7 + Math.floor(i / 2) * 1.1) };
    });
    applyStyle(root);
    return { root, list, force, shots, plan, mine: force.pace };
  };
  const race_ = (run, dt) => {
    const f = run.shared.field, t = run.s.t, { steps, bumps } = f.plan;
    if (!f.list.length) return;
    // L'allure du joueur, lissée, pour les adversaires « à votre mesure ».
    if (f.force.follow && t > 3 && run.s.kind !== 'tir') f.mine += (clamp(run.s.v / EVENTS[run.s.kind].ref, 0.45, 1.05) - f.mine) * Math.min(1, dt / 6);
    for (const r of f.list) {
      const step = steps[r.step];
      let x, z, heading, pose, v = 0;
      if (r.done !== null || step.kind !== 'tir') {
        const now = step ?? steps.at(-1), event = EVENTS[now.kind];
        if (r.done === null && r.wait > 0) r.wait -= dt;
        else if (r.done === null && run.s.wait <= 0) {
          r.v += (event.ref * (f.force.follow ? f.mine : f.force.pace) * r.form * (0.96 + Math.sin(t * 0.35 + r.spot * 3) * 0.06) - r.v) * Math.min(1, dt / 1.2);
          r.u += r.v * dt;
          v = r.v;
          if (r.u >= now.length) next(run, r);
        }
        const d = r.done !== null ? now.length : Math.min(r.u, now.length), u = (d / length) % 1, p = path.getPointAt(u), tan = path.getTangentAt(u);
        const bump = bumps.find((b) => b.d > d && b.d - d < 5 && Math.abs(b.lane - r.home) < 0.8);
        r.lane += ((bump ? bump.lane + (bump.lane > 0.3 ? -1.1 : bump.lane < -0.3 ? 1.1 : Math.sign(r.home) * 1.1) : r.home) - r.lane) * Math.min(1, 3 * dt);
        x = p.x - tan.z * r.lane;
        z = p.z + tan.x * r.lane;
        heading = Math.atan2(tan.x, tan.z);
        pose = event.pose;
        r.gear.show(r.done !== null ? 'course' : now.kind);
        if (r.done !== null) (pose = 'idle'), (x += tan.x * 2 + r.spot * 0.5), (z += tan.z * 2);
      }
      if (r.done === null && steps[r.step]?.kind === 'tir') {
        r.wait -= dt;
        x = O.x + RANGE.x + r.spot;
        z = O.z + RANGE.z + 0.6 + (Math.abs(r.spot) > 3 ? 1.2 : 0);
        heading = Math.PI;
        pose = 'tir-couche';
        if (r.wait <= 0) next(run, r);
      }
      r.gear.g.position.set(x, 0, z);
      r.gear.g.rotation.y = heading;
      r.rider.pose = pose;
      if (pose === 'tir-couche') r.gear.show('course');
      r.gear.move(r.rider, steps[r.step]?.kind, v, t + r.spot, dt);
    }
  };
  // Un adversaire passe à l'étape suivante : au tir, plus il manque, plus il reste.
  const next = (run, r) => {
    const f = run.shared.field, steps = f.plan.steps, before = steps[r.step];
    r.step++;
    r.u = 0;
    if (r.step >= steps.length) return void (r.done = run.s.t);
    if (steps[r.step].kind === 'tir') {
      let missed = 0;
      for (let i = 0; i < f.shots; i++) if (run.random() < f.force.miss) missed++;
      r.wait = f.shots * f.force.aim + missed * 5;
      r.v = 0;
    } else if (steps[r.step].kind !== before.kind && before.kind !== 'tir') r.wait = CHANGE;
  };
  // Ce qu'il reste à faire, en secondes : la piste, l'arrêt en cours et les tirs à venir.
  const ahead = (plan, r, pace, shots) => {
    let left = r.wait > 0 ? r.wait : 0;
    for (let i = r.step; i < plan.steps.length; i++) {
      const q = plan.steps[i];
      if (q.kind !== 'tir') left += Math.max(0, q.length - (i === r.step ? r.u : 0)) / pace;
      else if (i > r.step) left += shots * 1.6;
    }
    return left;
  };
  // La place au classement : on compare les temps d'arrivée prévus, pénalités comprises.
  const place = (run) => {
    const s = run.s, f = run.shared.field;
    if (!f?.list.length) return 0;
    const over = s.u >= s.steps[s.step].length && s.step === s.steps.length - 1;
    const mine = s.penalty + (over ? 0 : ahead(f.plan, { step: s.step, u: s.u, wait: s.kind === 'tir' ? s.shots * 1.2 : s.change }, 7, f.shots));
    return 1 + f.list.filter((r) => (r.done !== null ? r.done < s.t + mine : ahead(f.plan, r, over ? Math.max(4, r.v) : 7, f.shots) < mine)).length;
  };
  const aimAt = (run) => {
    const s = run.s;
    s.v = 0;
    s.leaving = undefined;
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
    // On pose le matériel, on épaule la carabine.
    s.gear.show('course');
    const rifle = group(s.root, O.x + RANGE.x + s.off - 0.08, AIM[s.stance.pose], O.z + RANGE.z - 0.75);
    rifle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 8).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3b4256' })));
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.45), new THREE.MeshLambertMaterial({ color: '#8a5a3a' }));
    stock.position.set(0, -0.05, 0.4);
    rifle.add(stock);
    s.ride.view(5.2, 0.2);
  };
  const leave = (s) => {
    idle.visible = true;
    s.root?.removeFromParent();
    s.root = null;
  };
  // L'étape suivante du programme : on change de matériel, ou l'on s'installe pour tirer.
  const enter = (run) => {
    const s = run.s, step = s.steps[s.step], before = s.kind;
    leave(s);
    s.kind = step.kind;
    s.u = 0;
    if (step.kind === 'tir') return aimAt(run);
    s.ride.view(7.5, 0.36);
    s.gear.show(step.kind);
    if (before && before !== 'tir' && before !== step.kind) {
      s.change = CHANGE;
      s.v = 1.5;
      sound.note(7, 0.14);
    }
    Object.assign(s, { effort: 0, puff: 0, since: 9, foot: null });
  };

  const race = {
    id: 'biathlon', name: 'La course d’hiver', kind: 'monde', verb: 'Avancer / Tirer', low: true, freeze: true,
    buttons: [{ key: 'a', label: 'Avancer / Tirer' }, { key: 'x', label: 'Autre pied' }],
    rule: 'Chaque épreuve a son geste, annoncé en haut. Le stick évite les bosses et vise au tir.',
    result: (run) => `Temps : ${chrono(run.score)}`,
    start(run) {
      // À deux, le programme, les bosses et les adversaires sont les mêmes pour les deux.
      run.shared.field ??= field(run);
      const gear = kit(set.opt('couleur')), ride = mount(ctx, run, gear.g, { pose: 'ski', seat: [0, 0.06, 0], cam: [7.5, 0.36] });
      const off = run.match ? (run.p.n === 1 ? -0.7 : 0.7) : 0;
      run.s = { ride, gear, steps: run.shared.field.plan.steps, step: 0, u: 0, v: 0, t: 0, wait: 2.6, change: 0, since: 9, penalty: 0, hits: 0, fired: 0, stance: set.opt('position'), wind: set.opt('vent'), off, lane: off };
      run.stage.append((run.s.bar = document.createElement('div')));
      run.s.bar.className = 'jauge';
      Object.assign(run.s.bar.style, { top: 'auto', bottom: '19%' });
      run.s.bar.innerHTML = '<i></i><u></u>';
      const p = path.getPointAt(0), t = path.getTangentAt(0);
      ride.place(p.x, 0, p.z, Math.atan2(t.x, t.z), 0);
      enter(run);
    },
    action: (run) => press(run, 'a'),
    button: (run, key) => press(run, key),
    update(run, dt) {
      const s = run.s, step = s.steps[s.step], event = EVENTS[s.kind], plan = run.shared.field.plan;
      // Le corps suit l'épreuve : la foulée, les pédales ou les bâtons.
      const pose = (name, v) => ((s.ride.rider.pose = name), s.gear.move(s.ride.rider, s.kind, v, run.time, dt));
      const put_ = (d) => {
        const u = (d / length) % 1, p = path.getPointAt(u), t = path.getTangentAt(u);
        s.ride.place(p.x - t.z * s.lane, 0, p.z + t.x * s.lane, Math.atan2(t.x, t.z), run.time);
        return p;
      };
      s.bar.style.visibility = 'hidden';
      if (s.wait > 0) {
        s.wait -= dt;
        cue(run, s.wait > 0.6 ? `${event.name} : ${event.cue}` : 'Partez !');
        put_(0);
        pose(event.pose, 0);
        return;
      }
      s.t += dt;
      if (run.drives) race_(run, dt);
      const rank = place(run), count = s.steps.filter((q) => !q.short).length;
      run.status(`${step.short ? 'Dernière ligne droite' : `Épreuve ${s.step + 1} / ${count}`}${rank ? ` · ${rank}${rank === 1 ? 'er' : 'e'}` : ''}${s.fired ? ` · Cibles ${s.hits} / ${s.fired}` : ''}`, chrono(s.t + s.penalty));
      run.score = Math.round((s.t + s.penalty) * 10) / 10;
      if (s.kind === 'tir') {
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
          if (s.leaving <= 0) advance(run);
        }
        return;
      }
      if (s.change > 0) {
        s.change -= dt;
        cue(run, `${event.name} ! ${event.cue}`);
        put_(0);
        pose(event.pose, 0);
        return;
      }
      roll(s, s.kind, dt, s.ride.player.holds('a'));
      const from = s.u;
      s.u += s.v * dt;
      s.lane = clamp(s.lane + s.ride.steer().x * 3 * dt, -1.25, 1.25);
      // Une bosse prise de face : on trébuche.
      if (plan.bumps.some((b) => b.d > from && b.d <= s.u && Math.abs(b.lane - s.lane) < 0.62)) {
        s.v *= 0.35;
        run.flash();
        sound.boing();
      }
      const p = put_(Math.min(s.u, step.length)), push_ = s.kind === 'ski' && s.since < 0.25;
      pose(push_ ? 'tuck' : event.pose, s.v);
      const g = gauge(s, s.kind);
      if (g) {
        s.bar.style.visibility = 'visible';
        s.bar.firstElementChild.style.left = `${g.from * 100}%`;
        s.bar.firstElementChild.style.width = `${(g.to - g.from) * 100}%`;
        s.bar.lastElementChild.style.left = `${clamp(g.at, 0, 1) * 100}%`;
      }
      const after = s.steps[s.step + 1];
      cue(run, s.puff > 0 ? 'Trop d’effort : soufflez !' : s.u < step.length * 0.6 || !after ? event.cue : after.kind === 'tir' ? 'Le pas de tir approche' : `Ensuite : ${EVENTS[after.kind].name}`);
      if (s.u < step.length) return;
      if (after) return advance(run);
      ctx.confetti.burst(new THREE.Vector3(p.x, 3, p.z), 70, 5, 0.6);
      const last = place(run);
      if (!last) run.end(true, s.penalty || !s.fired ? 'Arrivée !' : 'Tir parfait !');
      else run.end(last === 1, last === 1 ? 'Vous gagnez la course !' : `Arrivée en ${last}e position`);
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      leave(s);
      s.bar.remove();
      if (run.alone) (run.shared.field?.root.removeFromParent(), (run.shared.field = null));
      s.ride.release([RANGE.x, RANGE.z + 4]);
    },
  };
  function advance(run) {
    run.s.step++;
    enter(run);
  }
  function press(run, key) {
    const s = run.s;
    if (s.wait > 0 || s.change > 0) return;
    if (s.kind !== 'tir') return void push(s, s.kind, key);
    if (key !== 'a' || s.shots <= 0 || s.cool > 0) return;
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
  }
  Object.assign(set, activity(ctx, {
    id: 'biathlon', name: 'Le biathlon et le triathlon',
    inside: (x, z) => x > -80 && x < -32 && z > 24 && z < 74,
    spot: [RANGE.x + 6, RANGE.z + 1, 'Faire un biathlon', 'Partir'],
    settings: [
      ['formule', 'Formule', FORMULAS, 2], ['epreuve1', 'Épreuve 1', PICK, 1], ['epreuve2', 'Épreuve 2', NEXT, 4], ['epreuve3', 'Épreuve 3', NEXT, 1], ['tir', 'Tir à la carabine', SHOOT, 0],
      ['tours', 'Tours', LAPS], ['adversaires', 'Adversaires', RIVALS, 2], ['force', 'Leur niveau', FORCE], ['bosses', 'Bosses à éviter', MOUNDS, 1],
      ['cibles', 'Cibles', TARGETS, 1], ['position', 'Position de tir', STANCES], ['vent', 'Vent', WINDS, 1], ['couleur', 'Matériel', COLOURS, 3],
    ],
    onSet: (key, value, chosen) => {
      const rows = ['epreuve1', 'epreuve2', 'epreuve3', 'tir'];
      if (key === 'formule' && value) rows.forEach((row, i) => (chosen[row] = value[i]));
      else if (rows.includes(key)) chosen.formule = 0;
    },
    defis: [race],
  }));
}
