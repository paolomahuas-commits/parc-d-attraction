// Le ski alpin et le surf des neiges : on descend la montagne, le stick à gauche ou à droite pour
// tourner, vers le haut pour se mettre en boule, vers le bas pour freiner.
import { THREE, applyStyle, rng } from '../core.js';
import { sound } from '../audio.js';
import { paint, box, cyl, cone, ball, put, group, board } from '../park/kit.js';
import { Passenger } from '../boats/passenger.js';
import { makePiste, apercu, allureDe, TRACES, DUREES, PENTES } from './piste.js';
import { O, clamp, lerp, chrono, COLOURS, PACES, activity, cue, mount } from './commun.js';

const TOP = -96, END = -36; // les repères plantés sur la montagne du parc, en z
const HALF = 9, SPEED = 12.5; // demi-largeur des grandes pistes, allure moyenne en mètres par seconde
// Les neiges : ce qu'elles font à la vitesse, à la prise et au dérapage (plus « drift » est petit, plus on glisse).
const SNOWS = [['Neige damée', { speed: 1, grip: 2.2, drift: 9 }], ['Poudreuse', { speed: 0.85, grip: 1.6, drift: 6 }], ['Neige glacée', { speed: 1.18, grip: 1.7, drift: 2.2 }], ['Neige molle', { speed: 0.78, grip: 2.5, drift: 10 }], ['Neige de printemps', { speed: 0.95, grip: 2, drift: 5 }]];
// Les pistes : largeur des portes et écart d'une porte à l'autre.
const RUNS = [['Piste verte', { gap: 5, swing: 2.5, speed: 0.85 }], ['Piste bleue', { gap: 4.2, swing: 3.5, speed: 1 }], ['Piste rouge', { gap: 3.5, swing: 4.5, speed: 1.1 }], ['Piste noire', { gap: 2.9, swing: 5.5, speed: 1.22 }], ['Hors-piste', { gap: 3.2, swing: 6.5, speed: 1.12, wild: true }]];
const GATES = [['Très espacées', 34], ['Espacées', 26], ['Normales', 20], ['Rapprochées', 15], ['Très rapprochées', 11]];
const KICKERS = [['Très peu de tremplins', 90], ['Quelques tremplins', 62], ['Des tremplins', 44], ['Beaucoup de tremplins', 32], ['Tremplins partout', 23]];
const RAILS = [['Aucune barre', 0], ['Quelques barres', 95], ['Des barres', 62], ['Beaucoup de barres', 42], ['Barres partout', 29]];
const AIRS = [['Petit envol', 6.2], ['Envol moyen', 7.6], ['Grand envol', 9], ['Très grand envol', 10.4], ['Envol géant', 12]];
// Les figures : leur durée et ce qu'elles rapportent.
const TRICKS = { a: ['Vrille', 0.6, 2], x: ['Grab', 0.4, 1], y: ['Salto', 0.75, 3] };

const colours = COLOURS.map(([name, c]) => [name, c]);
// Les courses : ce que chacune change à la largeur des portes, à leur écart, à la vitesse et à leur nombre.
const RACES = [['Slalom', { gap: 1, swing: 1, speed: 1, gates: 1 }], ['Slalom géant', { gap: 1.15, swing: 1.5, speed: 1.18, gates: 0.7 }], ['Descente', { gap: 1.5, swing: 0.45, speed: 1.55, gates: 0.55 }], ['Slalom serré', { gap: 0.85, swing: 0.7, speed: 0.92, gates: 1.45 }], ['Bosses', { gap: 1.1, swing: 0.8, speed: 1, gates: 0.8, bumps: true }], ['Poursuite', { gap: 1.2, swing: 1, speed: 1.05, gates: 0.8, chase: true }]];
const FIELD = [['Seul contre le chrono', 0], ['1 concurrent', 1], ['3 concurrents', 3], ['5 concurrents', 5], ['7 concurrents', 7]];
const LEVELS = [['Débutants', { pace: 0.78, miss: 0.2 }], ['Moyens', { pace: 0.88, miss: 0.11 }], ['Bons', { pace: 0.98, miss: 0.06 }], ['Très bons', { pace: 1.07, miss: 0.03 }], ['Champions', { pace: 1.16, miss: 0 }]];
const BIBS = ['#e2475f', '#2fbf6a', '#ffc531', '#7c5cd6', '#ff7a2e', '#12b5a5', '#ff5d97'];

export function glisse(ctx) {
  const snow = paint('#ffffff', { rough: 0.95 });
  // Les deux pistes, balisées, et le portique de départ et d'arrivée de chacune.
  const lanes = { ski: -19, surf: 6 };
  for (const [kind, x] of Object.entries(lanes)) {
    const color = kind === 'ski' ? '#3f7fd8' : '#ff7a2e';
    for (let z = TOP; z <= END; z += 6) for (const s of [-1, 1]) {
      const px = O.x + x + s * 11.5, pz = O.z + z;
      put(ctx.still, cyl(0.07, 0.07, 1.4, 6), paint(color), [px, ctx.floor(px, pz) + 0.7, pz]);
    }
    for (const [z, text] of [[TOP + 1, kind === 'ski' ? 'Départ ski' : 'Départ surf'], [END, 'Arrivée']]) {
      const y = ctx.floor(O.x + x, O.z + z);
      for (const s of [-1, 1]) put(ctx.still, cyl(0.12, 0.14, 3.6, 8), paint('#8a5a3b'), [O.x + x + s * 11.8, ctx.floor(O.x + x + s * 11.8, O.z + z) + 1.8, O.z + z]);
      const sign = board(text, color, 4, 0.8);
      sign.position.set(O.x + x, y + 3.9, O.z + z);
      ctx.still.add(sign);
    }
  }
  // Le téléski qui remonte, à l'ouest.
  for (let z = -46; z >= -94; z -= 12) {
    const x = O.x - 36, y = ctx.floor(x, O.z + z);
    put(ctx.still, cyl(0.14, 0.18, 5, 8), paint('#7a7f8a', { metal: 0.7, rough: 0.35 }), [x, y + 2.5, O.z + z]);
    put(ctx.still, box(1.6, 0.16, 0.16), paint('#7a7f8a', { metal: 0.7, rough: 0.35 }), [x, y + 5, O.z + z]);
    ctx.solids.push({ x, z: O.z + z, r: 0.3 });
  }

  // Les deux grandes vallées : une piste pour le ski, une pour le surf, refaites selon les réglages.
  const valley = (x, set, keys, pace) => {
    const piste = makePiste(ctx, { x, z: -2400, half: HALF, ice: false });
    let built = '', live = 0;
    const own = {
      piste, seed: 1,
      // Jamais refaite sous quelqu'un qui descend, ni pour un réglage qui ne la change pas.
      ready(fresh = false) {
        if (live) return;
        const track = set.opt('piste');
        if (fresh) own.seed++;
        const key = keys.map((k) => set.chosen[k]).join() + (track.random ? own.seed : '');
        if (key === built) return;
        built = key;
        piste.build(track, { seconds: set.opt('duree'), speed: SPEED * pace(), steep: set.opt('pente'), seed: own.seed });
      },
      enter(run) {
        own.ready(!run.match || run.p.n === run.match.players[0].n);
        live++;
        piste.root.visible = true;
        run.p.guest.cut = true;
        ctx.park.rideau?.();
      },
      exit(run) {
        live = Math.max(0, live - 1);
        piste.leave();
        run.p.guest.cut = true;
      },
    };
    piste.leave = () => (piste.root.visible = live > 0);
    ctx.deck(piste.floor);
    return own;
  };
  const skiSet = {}, surfSet = {};
  const vallees = { ski: valley(2300, skiSet, ['piste', 'duree', 'pente', 'course'], () => skiSet.opt('course').speed), surf: valley(3100, surfSet, ['piste', 'duree', 'pente'], () => 1) };
  // Celui qu'on voit au départ pendant les réglages.
  const stand = (parent, kind, m, left, color) => {
    const at = vallees[kind].piste.at(m, -left), g = group(parent, at.x, at.y, at.z), rider = new Passenger();
    g.rotation.set(at.slope, at.heading, 0, 'YXZ');
    g.add(gear(kind, color));
    rider.sitOn(g, { shirt: color, pants: '#23304e', cap: true, capColor: color }, kind);
    rider.group.position.y = 0.08;
    if (kind === 'surf') rider.group.rotation.y = -Math.PI / 2;
    rider.update(m + left);
  };

  const gear = (kind, color) => {
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';
    const paintIt = paint(color, { rough: 0.3 });
    if (kind === 'ski') {
      for (const s of [-1, 1]) {
        put(g, box(0.13, 0.05, 1.75, 0.02), paintIt, [s * 0.17, 0.04, 0.05]);
        put(g, box(0.13, 0.05, 0.28, 0.02), paintIt, [s * 0.17, 0.11, 0.99], [-0.55, 0, 0]);
        put(g, cyl(0.018, 0.018, 1.05, 5), paint('#4a4f5e', { metal: 0.8, rough: 0.3 }), [s * 0.4, 0.55, 0.2], [0.55, 0, 0]);
      }
    } else {
      // La planche est en long : le surfeur se tient de côté dessus.
      put(g, box(0.42, 0.06, 1.55, 0.03), paintIt, [0, 0.05, 0]);
      for (const s of [-1, 1]) put(g, cyl(0.21, 0.21, 0.06, 16), paintIt, [0, 0.05, s * 0.77]);
      put(g, box(0.1, 0.02, 1.5), paint('#fff7ef'), [0, 0.09, 0]);
    }
    return g;
  };

  // La descente, commune aux deux : départ au compte à rebours, direction et vitesse.
  const begin = (run, kind, set) => {
    const own = vallees[kind];
    own.enter(run);
    const x = run.match ? (run.p.n === 1 ? 1.2 : -1.2) : 0, color = set.opt('couleur');
    // La vue plonge assez pour voir la pente devant soi.
    const ride = mount(ctx, run, gear(kind, color), { cam: [7.4, 0.42], ...(kind === 'ski' ? { pose: 'ski', seat: [0, 0.08, 0] } : { pose: 'surf', seat: [0, 0.09, 0], turn: -Math.PI / 2 }) });
    // « z » : les mètres parcourus sur la piste ; « x » : l'écart vers la gauche.
    run.s = { kind, own, piste: own.piste, end: own.piste.length, x, z: 2, h: 0, glide: 0, v: 0, wait: 2.4, t: 0, y: 0, vy: 0, air: false, turbo: 0, nextBump: 0, nextTurbo: 0, ride, snow: set.opt('neige'), pace: set.opt('allure') };
    show(run);
  };
  const drive = (run, dt, factor) => {
    const s = run.s, { x: sx, y: sy } = s.ride.steer(), snowy = s.snow;
    if (s.wait > 0) {
      s.wait -= dt;
      show(run);
      cue(run, s.wait > 0.8 ? 'Prêt ?' : 'Partez !');
      return false;
    }
    s.t += dt;
    s.turbo -= dt;
    const here = s.piste.at(s.z);
    // « h » est l'angle avec la piste : la droite de l'écran est du côté négatif.
    if (!s.air) s.h = clamp(s.h - sx * snowy.grip * dt - (Math.abs(sx) < 0.2 ? s.h * 0.6 * dt : 0), -1.15, 1.15);
    s.glide += (s.h - s.glide) * Math.min(1, snowy.drift * dt);
    const tuck = sy > 0.5, brake = sy < -0.5;
    const target = SPEED * allureDe(here.fall) * s.pace * snowy.speed * factor * (s.turbo > 0 ? 1.5 : 1) * (tuck ? 1.3 : brake ? 0.45 : 1) * (1 - 0.3 * Math.abs(s.h));
    s.v += (target - s.v) * Math.min(1, (brake ? 2.5 : 1.1) * dt);
    // Dans les virages, on est poussé vers l'extérieur.
    s.x = clamp(s.x + (Math.sin(s.glide) * s.v - clamp(here.turn * s.v * s.v * 0.35, -2.6, 2.6)) * dt, 0.6 - HALF, HALF - 0.6);
    s.z += Math.cos(s.glide) * s.v * dt;
    s.tuck = tuck;
    // Les bosses et les turbos de la piste.
    if (s.z >= s.piste.turbos[s.nextTurbo]) {
      s.nextTurbo++;
      if (Math.abs(s.x) < 2.6) {
        s.turbo = 1.5;
        s.v += 4;
        s.said = ['Turbo !', 0.9];
        sound.tone(300, 0.35, { type: 'sawtooth', gain: 0.05, to: 900 });
      }
    }
    if (s.z >= s.piste.bumps[s.nextBump]) {
      s.nextBump++;
      if (!s.air) leap(s, 2.4 + Math.min(20, s.v) * 0.2);
    }
    return true;
  };
  const leap = (s, up) => {
    s.air = true;
    s.vy = up;
    s.done = [];
    s.trick = null;
    sound.tone(520, 0.1, { type: 'sine', gain: 0.07, to: 760 });
  };
  const show = (run, lean = 0) => {
    const s = run.s, at = s.piste.at(s.z, -s.x);
    s.ride.rider.pose = s.kind === 'surf' ? 'surf' : s.tuck ? 'tuck' : 'ski';
    s.ride.thing.rotation.x = s.air ? at.slope * 0.4 : at.slope * Math.cos(s.h);
    s.ride.thing.rotation.z = lean;
    s.ride.place(at.x, at.y + s.y, at.z, at.heading + s.h, run.time);
  };
  const party = (run) => {
    const s = run.s, at = s.piste.at(s.z, -s.x);
    ctx.confetti.burst(new THREE.Vector3(at.x, at.y + 2.5, at.z), 60, 5, 0.6);
  };
  const stop = (run) => {
    const s = run.s;
    if (!s) return;
    s.ride.release([lanes[s.kind] + (run.p.n === 1 ? 0 : 1.4), END + 4.6]);
    s.own.exit(run);
  };

  // ---------- Le ski alpin : les courses ----------
  // Les concurrents : ils suivent les portes, chacun à son allure, et l'on se bouscule.
  const field = (run) => {
    const s = run.s, level = skiSet.opt('niveau'), root = new THREE.Group();
    ctx.moving.add(root);
    const list = Array.from({ length: skiSet.opt('concurrents') }, (_, i) => {
      const color = BIBS[i % BIBS.length], g = gear('ski', color);
      root.add(g);
      const rider = new Passenger();
      rider.sitOn(g, { shirt: color, pants: '#23304e', cap: true, capColor: color }, 'ski');
      rider.group.position.y = 0.08;
      const side = (i % 2 ? 1 : -1) * (1.4 + Math.floor(i / 2) * 1.5);
      return { g, rider, side, x: side, z: 2 + (s.race.chase ? 6 + i * 4.5 : 0), v: 0, pace: level.pace * run.rand(0.93, 1.07), missed: 0, next: 0, done: null, miss: level.miss };
    });
    applyStyle(root);
    return { root, list };
  };
  // Où passer à la hauteur « z » : entre la porte précédente et la suivante.
  const line = (s, z) => {
    let prev = { x: 0, z: 0 };
    for (const g of s.gates) {
      if (g.z >= z) return lerp(prev.x, g.x, clamp((z - prev.z) / Math.max(0.1, g.z - prev.z), 0, 1));
      prev = g;
    }
    return lerp(prev.x, 0, clamp((z - prev.z) / 8, 0, 1));
  };
  const others = (run, dt) => {
    const s = run.s, f = run.shared.field;
    if (!f) return;
    for (const r of f.list) {
      const running = s.wait <= 0 && r.done === null;
      const target = running ? SPEED * allureDe(s.piste.at(r.z).fall) * s.pace * s.snow.speed * s.way.speed * s.race.speed * r.pace * (s.race.chase ? 0.86 : 1) : 0;
      r.v += (target - r.v) * Math.min(1, 1.1 * dt);
      // Après l'arrivée, on freine et on se range.
      if (r.done !== null) r.v = Math.max(0, r.v - 6 * dt);
      r.z = Math.min(r.z + r.v * dt, s.end + 9);
      const want = clamp(line(s, r.z + 2) + r.side * 0.35, 1 - HALF, HALF - 1), dx = clamp(want - r.x, -7 * dt, 7 * dt);
      r.x += dx;
      const g = s.gates[r.next];
      if (g && r.z >= g.z) {
        if (run.random() < r.miss) r.missed++;
        r.next++;
      }
      if (r.done === null && r.z >= s.end) r.done = s.t + r.missed * 3;
      // On ne se passe pas au travers.
      if (running && !s.air && Math.abs(r.z - s.z) < 1.3 && Math.abs(r.x - s.x) < 0.9) {
        const way = Math.sign(r.x - s.x) || 1;
        r.x += way * 3 * dt;
        s.x -= way * 3 * dt;
        if (s.z < r.z) s.v = Math.min(s.v, r.v * 0.95);
        if (!s.knock) (s.knock = 0.6), sound.boing();
      }
      const at = s.piste.at(r.z, -r.x);
      r.g.position.set(at.x, at.y, at.z);
      r.g.rotation.set(at.slope, at.heading + (dt ? Math.atan2(dx / dt, Math.max(3, r.v)) : 0), 0, 'YXZ');
      r.rider.pose = r.done !== null ? 'idle' : s.race.speed > 1.3 ? 'tuck' : 'ski';
      r.rider.update(run.time + r.side);
    }
  };
  // La place : en poursuite, qui est devant sur la piste ; sinon, au temps (pénalités comprises).
  const place = (run) => {
    const s = run.s, f = run.shared.field;
    if (!f?.list.length) return 0;
    if (s.race.chase) return 1 + f.list.filter((r) => r.z > s.z).length;
    const mine = s.t + s.missed * 3;
    return 1 + f.list.filter((r) => (r.done !== null ? r.done < mine : r.z - (r.missed - s.missed) * 3 * r.v > s.z)).length;
  };
  // Les portes et les bosses de la course : les mêmes dans l'aperçu et pour les deux joueurs.
  const course = (parent, rand) => {
    const { piste } = vallees.ski, end = piste.length, race = skiSet.opt('course'), way = skiSet.opt('difficulte'), gap = way.gap * race.gap;
    const n = Math.max(3, Math.round((end - 34) / (skiSet.opt('portes') / race.gates)));
    const gates = Array.from({ length: n }, (_, i) => {
      const z = 20 + (i * (end - 34)) / Math.max(1, n - 1), x = clamp((i % 2 ? 1 : -1) * way.swing * race.swing * (way.wild ? 0.3 + rand() * 0.9 : 0.8 + rand() * 0.25), 2 - HALF, HALF - 2);
      const at = piste.at(z, -x), gate = group(parent, at.x, at.y, at.z, at.heading), color = i % 2 ? '#3f7fd8' : '#e2475f';
      for (const side of [-1, 1]) {
        const px = side * gap / 2;
        put(gate, cyl(0.06, 0.06, 1.7, 6), paint(color), [px, 0.85, 0]);
        put(gate, box(0.6, 0.4, 0.03), paint(color), [px - side * 0.3, 1.45, 0]);
      }
      return { x, z, gate };
    });
    const bumps = !race.bumps ? [] : Array.from({ length: Math.floor((end - 50) / 11) }, (_, i) => {
      const z = 26 + i * 11, x = line({ gates }, z) + (rand() - 0.5) * 2.5, at = piste.at(z, -x), g = group(parent, at.x, at.y, at.z, at.heading);
      put(g, ball(1, 14, 10).scale(1.5, 0.42, 1), snow);
      put(g, box(2.4, 0.04, 0.16), paint('#7fb8ff'), [0, 0.4, 0]);
      return { x, z };
    });
    return { gates, bumps, gap };
  };
  const slalom = {
    id: 'slalom', name: 'La course à ski', kind: 'monde', verb: 'Pousser', low: true, freeze: true,
    rule: 'Passez entre les fanions. Haut : en boule ; bas : freiner.',
    result: (run) => `Temps : ${chrono(run.score)}`,
    start(run) {
      begin(run, 'ski', skiSet);
      const s = run.s, things = new THREE.Group();
      s.race = skiSet.opt('course');
      s.way = skiSet.opt('difficulte');
      s.missed = 0;
      s.push = 0;
      s.y = 0;
      Object.assign(s, course(things, run.random));
      run.add(things);
      s.next = 0;
      run.shared.field ??= field(run);
    },
    action(run) {
      const s = run.s;
      if (s.wait <= 0 && s.push <= 0) {
        s.v += 2;
        s.push = 0.8;
        sound.tone(360, 0.08, { type: 'triangle', gain: 0.06, to: 480 });
      }
    },
    update(run, dt) {
      const s = run.s;
      s.push = Math.max(0, s.push - dt);
      s.knock = Math.max(0, (s.knock ?? 0) - dt);
      if (run.drives) others(run, dt);
      if (!drive(run, dt, s.way.speed * s.race.speed)) return run.status(`0 / ${s.gates.length} portes`, chrono(0));
      // Une bosse prise avec de la vitesse fait décoller.
      const bump = s.bumps.find((b) => !b.used && s.z >= b.z - 0.4 && s.z < b.z + 1.2 && Math.abs(s.x - b.x) < 1.6);
      if (bump && !s.air) {
        bump.used = true;
        leap(s, 2.5 + s.v * 0.16);
      }
      if (s.air) {
        s.vy -= 14 * dt;
        s.y = Math.max(0, s.y + s.vy * dt);
        if (s.y <= 0 && s.vy < 0) s.air = false;
      }
      const g = s.gates[s.next];
      if (g && s.z >= g.z) {
        const ok = Math.abs(s.x - g.x) <= s.gap / 2 + 0.25;
        if (ok) sound.note(8 + (s.next % 8), 0.1);
        else {
          s.missed++;
          sound.tone(170, 0.25, { type: 'sawtooth', gain: 0.06, to: 110 });
        }
        s.said = [ok ? 'Porte passée !' : 'Porte manquée : 3 secondes de plus', 0.9];
        s.next++;
      }
      if (s.said && (s.said[1] -= dt) > 0) cue(run, s.said[0]);
      else cue(run, s.gates[s.next] ? 'Visez la porte suivante' : 'Filez vers l’arrivée !');
      show(run, -s.ride.steer().x * 0.22);
      const total = s.t + s.missed * 3, rank = place(run);
      run.status(`${rank ? `${rank}${rank === 1 ? 'er' : 'e'} · ` : ''}${s.next - s.missed} / ${s.gates.length} portes`, chrono(total));
      run.score = Math.round(total * 10) / 10;
      if (s.z >= s.end) {
        party(run);
        const last = place(run);
        if (last) run.end(last === 1, last === 1 ? 'Vous gagnez la course !' : `Arrivée en ${last}e position`);
        else run.end(true, s.missed ? 'Arrivée !' : 'Sans faute !');
      }
    },
    stop(run) {
      if (run.alone) (run.shared.field?.root.removeFromParent(), (run.shared.field = null));
      stop(run);
    },
  };
  Object.assign(skiSet, activity(ctx, {
    id: 'ski', name: 'Le ski alpin',
    apercu: apercu(ctx, vallees.ski.piste, {
      ready: () => vallees.ski.ready(), front: ['concurrents', 'niveau', 'couleur', 'neige'],
      dress: (g) => {
        stand(g, 'ski', 2.4, 0, skiSet.opt('couleur'));
        for (let i = 0; i < skiSet.opt('concurrents'); i++) stand(g, 'ski', 1 - (i >> 2) * 2, (i % 2 ? 1 : -1) * (1.5 + Math.floor((i % 4) / 2) * 1.6), BIBS[i % BIBS.length]);
      },
      lay: (g) => course(g, rng(vallees.ski.seed * 31 + 7)),
    }),
    inside: (x, z) => x > -31 && x < -7 && z < -30,
    spot: [lanes.ski, END + 3, 'Descendre à ski', 'Skier'],
settings: [['piste', 'Piste', TRACES], ['duree', 'Durée', DUREES, 2], ['pente', 'Pente', PENTES, 2], ['course', 'Type de course', RACES], ['difficulte', 'Difficulté', RUNS, 1], ['portes', 'Portes', GATES, 2], ['concurrents', 'Concurrents', FIELD, 2], ['niveau', 'Leur niveau', LEVELS, 1], ['neige', 'Neige', SNOWS], ['allure', 'Allure', PACES, 2], ['couleur', 'Skis', colours]],
    defis: [slalom],
  }));

  // ---------- Le surf des neiges : les figures ----------
  // Les tremplins et les barres de glisse.
  const park = (parent, rand) => {
    const { piste } = vallees.surf, end = piste.length, kickers = [], rails = [], steel = paint('#c9d2de', { metal: 0.9, rough: 0.2 });
    const far = (z, x) => [...kickers, ...rails].every((q) => Math.abs(q.z - z) > 12 || Math.abs(q.x - x) > 4.5);
    for (let z = 24, step = surfSet.opt('tremplins'); z < end - 20; z += step * (0.8 + rand() * 0.4)) {
      const x = kickers.length ? (rand() - 0.5) * 11 : 0, at = piste.at(z, -x), g = group(parent, at.x, at.y, at.z);
      g.rotation.set(at.slope, at.heading, 0, 'YXZ');
      put(g, box(3.8, 0.2, 2.6, 0.06), snow, [0, 0.42, -0.1], [-0.42, 0, 0]);
      put(g, box(3.8, 0.7, 0.3, 0.06), paint('#9fd4f2', { rough: 0.3 }), [0, 0.42, 0.95]);
      put(g, box(3.8, 0.12, 0.16), paint('#ff7a2e'), [0, 0.94, 1.05]);
      for (const side of [-1, 1]) (put(g, cyl(0.05, 0.05, 2, 6), paint('#ff7a2e'), [side * 2.05, 1, 0.9]), put(g, box(0.5, 0.34, 0.03), paint('#ffc531'), [side * 2.3, 1.8, 0.9]));
      kickers.push({ x, z });
    }
    const gap = surfSet.opt('barres');
    for (let z = 40; gap && z < end - 26; z += gap * (0.8 + rand() * 0.4)) {
      const x = (rand() - 0.5) * 11, long = 9;
      if (!far(z + long / 2, x)) continue;
      const a = piste.at(z, -x), b = piste.at(z + long, -x), flat = Math.hypot(b.x - a.x, b.z - a.z), g = group(parent, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      g.rotation.set(Math.atan2(a.y - b.y, flat), Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ');
      put(g, cyl(0.09, 0.09, long, 10).rotateX(Math.PI / 2), steel, [0, 0.62, 0]);
      for (const k of [-0.42, 0, 0.42]) put(g, box(0.12, 0.66, 0.12, 0.03), paint('#7c5cd6'), [0, 0.3, k * long]);
      put(g, box(1.5, 0.14, 1.5, 0.05), snow, [0, 0.3, -long / 2 - 0.6], [-0.4, 0, 0]);
      rails.push({ x, z, long });
    }
    return { kickers, rails };
  };
  const freestyle = {
    id: 'figures', name: 'La descente en figures', kind: 'monde', verb: 'Vrille', freeze: true,
    buttons: [{ key: 'a', label: 'Vrille' }, { key: 'x', label: 'Grab' }, { key: 'y', label: 'Salto' }],
    rule: 'Visez les tremplins et les barres, faites vos figures en l’air et retombez d’aplomb.',
    result: (run) => `Style : ${run.score} points`,
    start(run) {
      begin(run, 'surf', surfSet);
      const s = run.s, things = new THREE.Group();
      s.boost = surfSet.opt('envol');
      s.points = 0;
      s.rail = null;
      Object.assign(s, park(things, run.random));
      run.add(things);
    },
    action: (run) => trick(run, 'a'),
    button: (run, key) => trick(run, key),
    update(run, dt) {
      const s = run.s;
      if (!drive(run, dt, 1)) return run.status('Style : 0', '');
      if (s.rail) {
        // Sur la barre : on glisse tout droit, chaque instant rapporte ; le stick fait descendre.
        const r = s.rail;
        s.x += (r.x - s.x) * Math.min(1, 10 * dt);
        s.h *= 1 - Math.min(1, 8 * dt);
        s.y = 0.64;
        s.slid = (s.slid ?? 0) + dt;
        if (s.z > r.z + r.long || (s.slid > 0.3 && Math.abs(s.ride.steer().x) > 0.75)) {
          const gain = Math.max(1, Math.round(s.slid * 5));
          s.points += gain;
          s.said = [`Barre : ${gain} points !`, 1.2];
          s.rail = null;
          leap(s, 4);
          sound.star();
        }
      } else if (!s.air) {
        const k = s.kickers.find((q) => !q.used && s.z >= q.z && s.z < q.z + 2.5), r = s.rails.find((q) => !q.used && s.z >= q.z - 1 && s.z < q.z + 2);
        if (r && Math.abs(s.x - r.x) < 1.1) {
          r.used = true;
          s.rail = r;
          s.slid = 0;
          s.said = ['Sur la barre !', 0.8];
          sound.hiss?.(0.6, { freq: 2600, gain: 0.14 });
        } else if (k) {
          k.used = true;
          if (Math.abs(s.x - k.x) < 2.3) {
            leap(s, s.boost);
            sound.hiss?.(0.5, { freq: 1600, gain: 0.2 });
          }
        }
      } else {
        s.vy -= 13 * dt;
        // La hauteur se compte au-dessus de la pente, qui s'éloigne sous la planche.
        s.y += s.vy * dt;
        if (s.trick) {
          s.trick.k += dt / s.trick.time;
          const k = Math.min(1, s.trick.k), r = s.ride.rider.group;
          if (s.trick.key === 'a') r.rotation.y = -Math.PI / 2 + k * Math.PI * 2;
          else if (s.trick.key === 'y') r.rotation.x = k * Math.PI * 2;
          else s.ride.thing.rotation.z = Math.sin(k * Math.PI) * 0.8;
          if (s.trick.k >= 1) {
            s.done.push(s.trick.key);
            s.trick = null;
            r.rotation.set(0, -Math.PI / 2, 0);
          }
        }
        if (s.y <= 0) {
          s.y = 0;
          s.air = false;
          if (s.trick) {
            s.ride.rider.group.rotation.set(0, -Math.PI / 2, 0);
            s.trick = null;
            s.v *= 0.3;
            s.said = ['Chute ! Finissez la figure avant de toucher', 1.4];
            sound.tone(150, 0.3, { type: 'sawtooth', gain: 0.07, to: 90 });
          } else if (s.done.length) {
            // Des figures différentes dans le même saut valent davantage.
            const gain = s.done.reduce((sum, k) => sum + TRICKS[k][2], 0) + Math.max(0, new Set(s.done).size - 1) * 2;
            s.points += gain;
            s.said = [`${s.done.map((k) => TRICKS[k][0]).join(' + ')} : ${gain} points !`, 1.4];
            sound.star();
          }
        }
      }
      if (s.said && (s.said[1] -= dt) > 0) cue(run, s.said[0]);
      else cue(run, s.rail ? 'Tenez la barre !' : s.air ? 'Vrille, grab ou salto !' : 'Visez un tremplin ou une barre');
      show(run, s.air ? 0 : -s.ride.steer().x * 0.25);
      run.score = s.points;
      run.status(`Style : ${s.points}`, '');
      if (s.z >= s.end && !s.air) (party(run), run.end(true, s.points ? 'Belle descente !' : 'Arrivée !'));
    },
    stop,
  };
  function trick(run, key) {
    const s = run.s;
    if (!s.air || s.trick) return;
    s.trick = { key, k: 0, time: TRICKS[key][1] };
    sound.tone(key === 'y' ? 700 : key === 'a' ? 560 : 460, 0.12, { type: 'square', gain: 0.06, to: 800 });
  }
  Object.assign(surfSet, activity(ctx, {
    id: 'surf', name: 'Le surf des neiges',
    apercu: apercu(ctx, vallees.surf.piste, {
      ready: () => vallees.surf.ready(), front: ['couleur', 'neige'],
      dress: (g) => stand(g, 'surf', 2.4, 0, surfSet.opt('couleur')),
      lay: (g) => park(g, rng(vallees.surf.seed * 31 + 7)),
    }),
    inside: (x, z) => x > -6 && x < 18 && z < -30,
    spot: [lanes.surf, END + 3, 'Descendre en surf', 'Surfer'],
    settings: [['piste', 'Piste', TRACES], ['duree', 'Durée', DUREES, 2], ['pente', 'Pente', PENTES, 2], ['tremplins', 'Tremplins', KICKERS, 2], ['envol', 'Envol', AIRS, 1], ['barres', 'Barres de glisse', RAILS, 2], ['neige', 'Neige', SNOWS], ['allure', 'Allure', PACES, 2], ['couleur', 'Planche', colours, 2]],
    defis: [freestyle],
  }));
}
