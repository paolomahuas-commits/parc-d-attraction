// Le ski alpin et le surf des neiges : on descend la montagne, le stick à gauche ou à droite pour
// tourner, vers le haut pour se mettre en boule, vers le bas pour freiner.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, box, cyl, cone, ball, put, group, board } from '../park/kit.js';
import { Passenger } from '../boats/passenger.js';
import { O, clamp, lerp, chrono, COLOURS, PACES, activity, cue, mount } from './commun.js';

const TOP = -96, END = -36; // le départ et l'arrivée, en z
// Les neiges : ce qu'elles font à la vitesse, à la prise et au dérapage (plus « drift » est petit, plus on glisse).
const SNOWS = [['Neige damée', { speed: 1, grip: 2.2, drift: 9 }], ['Poudreuse', { speed: 0.85, grip: 1.6, drift: 6 }], ['Neige glacée', { speed: 1.18, grip: 1.7, drift: 2.2 }], ['Neige molle', { speed: 0.78, grip: 2.5, drift: 10 }], ['Neige de printemps', { speed: 0.95, grip: 2, drift: 5 }]];
// Les pistes : largeur des portes et écart d'une porte à l'autre.
const RUNS = [['Piste verte', { gap: 5, swing: 2.5, speed: 0.85 }], ['Piste bleue', { gap: 4.2, swing: 3.5, speed: 1 }], ['Piste rouge', { gap: 3.5, swing: 4.5, speed: 1.1 }], ['Piste noire', { gap: 2.9, swing: 5.5, speed: 1.22 }], ['Hors-piste', { gap: 3.2, swing: 6.5, speed: 1.12, wild: true }]];
const GATES = [['6 portes', 6], ['8 portes', 8], ['10 portes', 10], ['12 portes', 12], ['15 portes', 15]];
const KICKERS = [['2 tremplins', 2], ['3 tremplins', 3], ['4 tremplins', 4], ['5 tremplins', 5], ['6 tremplins', 6]];
const AIRS = [['Petit envol', 6.2], ['Envol moyen', 7.6], ['Grand envol', 9], ['Très grand envol', 10.4], ['Envol géant', 12]];
// Les figures : leur durée et ce qu'elles rapportent.
const TRICKS = { a: ['Vrille', 0.6, 2], x: ['Grab', 0.4, 1], y: ['Salto', 0.75, 3] };

const colours = COLOURS.map(([name, c]) => [name, c]);
// Les courses : ce que chacune change à la largeur des portes, à leur écart, à la vitesse et à leur nombre.
const RACES = [['Slalom', { gap: 1, swing: 1, speed: 1, gates: 1 }], ['Slalom géant', { gap: 1.15, swing: 1.5, speed: 1.18, gates: 0.7 }], ['Descente', { gap: 1.5, swing: 0.45, speed: 1.55, gates: 0.55 }], ['Slalom serré', { gap: 0.85, swing: 0.7, speed: 0.92, gates: 1.45 }], ['Bosses', { gap: 1.1, swing: 0.8, speed: 1, gates: 0.8, bumps: true }], ['Poursuite', { gap: 1.2, swing: 1, speed: 1.05, gates: 0.8, chase: true }]];
const LENGTHS = [['Sprint', -68], ['Courte', -82], ['Normale', -96], ['Longue', -112], ['Très longue', -126]];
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
  const begin = (run, kind, set, top = TOP) => {
    const x = lanes[kind] + (run.match ? (run.p.n === 1 ? 1.2 : -1.2) : 0);
    const color = set.opt('couleur');
    // La vue plonge assez pour voir la pente devant soi.
    const ride = mount(ctx, run, gear(kind, color), { cam: [7.6, 0.66], ...(kind === 'ski' ? { pose: 'ski', seat: [0, 0.08, 0] } : { pose: 'surf', seat: [0, 0.09, 0], turn: -Math.PI / 2 }) });
    run.s = { kind, x, z: top, h: 0, glide: 0, v: 0, wait: 2.4, t: 0, y: 0, vy: 0, air: false, ride, snow: set.opt('neige'), pace: set.opt('allure'), lane: lanes[kind] };
    ride.place(O.x + x, ctx.floor(O.x + x, O.z + top), O.z + top, 0, 0);
  };
  const drive = (run, dt, factor) => {
    const s = run.s, { x: sx, y: sy } = s.ride.steer(), snowy = s.snow;
    if (s.wait > 0) {
      s.wait -= dt;
      s.ride.place(O.x + s.x, ctx.floor(O.x + s.x, O.z + s.z), O.z + s.z, 0, run.time);
      cue(run, s.wait > 0.8 ? 'Prêt ?' : 'Partez !');
      return false;
    }
    s.t += dt;
    // À l'écran, la droite est vers -x quand on regarde en bas de la pente.
    if (!s.air) s.h = clamp(s.h - sx * snowy.grip * dt - (Math.abs(sx) < 0.2 ? s.h * 0.6 * dt : 0), -1.15, 1.15);
    s.glide += (s.h - s.glide) * Math.min(1, snowy.drift * dt);
    const tuck = sy > 0.5, brake = sy < -0.5;
    const target = 9 * s.pace * snowy.speed * factor * (tuck ? 1.35 : brake ? 0.45 : 1) * (1 - 0.3 * Math.abs(s.h));
    s.v += (target - s.v) * Math.min(1, (brake ? 2.5 : 1.1) * dt);
    s.x = clamp(s.x + Math.sin(s.glide) * s.v * dt, s.lane - 10.5, s.lane + 10.5);
    s.z += Math.cos(s.glide) * s.v * dt;
    s.tuck = tuck;
    return true;
  };
  const show = (run, lean = 0) => {
    const s = run.s, x = O.x + s.x, z = O.z + s.z, ground = ctx.floor(x, z);
    s.ride.rider.pose = s.kind === 'surf' ? 'surf' : s.tuck ? 'tuck' : 'ski';
    s.ride.thing.rotation.x = s.air ? 0 : -Math.atan((ctx.floor(x, z + 0.8) - ground) / 0.8);
    s.ride.thing.rotation.z = lean;
    s.ride.place(x, ground + s.y, z, s.h, run.time);
  };
  const stop = (run) => {
    const s = run.s;
    s?.ride.release([s.x, Math.min(s.z + 1, END + 2)]);
  };

  // ---------- Le ski alpin : les courses ----------
  const skiSet = {};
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
      return { g, rider, side, x: s.lane + side, z: s.from + (s.race.chase ? 6 + i * 4.5 : 0), v: 0, pace: level.pace * run.rand(0.93, 1.07), missed: 0, next: 0, done: null, miss: level.miss };
    });
    applyStyle(root);
    return { root, list };
  };
  // Où passer à la hauteur « z » : entre la porte précédente et la suivante.
  const line = (s, z) => {
    let prev = { x: s.lane, z: s.from };
    for (const g of s.gates) {
      if (g.z >= z) return lerp(prev.x, g.x, clamp((z - prev.z) / Math.max(0.1, g.z - prev.z), 0, 1));
      prev = g;
    }
    return lerp(prev.x, s.lane, clamp((z - prev.z) / 8, 0, 1));
  };
  const others = (run, dt) => {
    const s = run.s, f = run.shared.field;
    if (!f) return;
    for (const r of f.list) {
      const running = s.wait <= 0 && r.done === null;
      const target = running ? 9 * s.pace * s.snow.speed * s.way.speed * s.race.speed * r.pace * (s.race.chase ? 0.86 : 1) : 0;
      r.v += (target - r.v) * Math.min(1, 1.1 * dt);
      // Après l'arrivée, on freine et on se range.
      if (r.done !== null) r.v = Math.max(0, r.v - 6 * dt);
      r.z = Math.min(r.z + r.v * dt, END + 5);
      const want = clamp(line(s, r.z + 2) + r.side * 0.35, s.lane - 10.5, s.lane + 10.5), dx = clamp(want - r.x, -7 * dt, 7 * dt);
      r.x += dx;
      const g = s.gates[r.next];
      if (g && r.z >= g.z) {
        if (run.random() < r.miss) r.missed++;
        r.next++;
      }
      if (r.done === null && r.z >= END) r.done = s.t + r.missed * 3;
      // On ne se passe pas au travers.
      if (running && !s.air && Math.abs(r.z - s.z) < 1.3 && Math.abs(r.x - s.x) < 0.9) {
        const way = Math.sign(r.x - s.x) || 1;
        r.x += way * 3 * dt;
        s.x -= way * 3 * dt;
        if (s.z < r.z) s.v = Math.min(s.v, r.v * 0.95);
        if (!s.knock) (s.knock = 0.6), sound.boing();
      }
      const y = ctx.floor(O.x + r.x, O.z + r.z);
      r.g.position.set(O.x + r.x, y, O.z + r.z);
      r.g.rotation.set(-Math.atan((ctx.floor(O.x + r.x, O.z + r.z + 0.8) - y) / 0.8), dt ? Math.atan2(dx / dt, Math.max(3, r.v)) : 0, 0);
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
  const slalom = {
    id: 'slalom', name: 'La course à ski', kind: 'monde', verb: 'Pousser', low: true, freeze: true,
    rule: 'Passez entre les fanions. Haut : en boule ; bas : freiner.',
    result: (run) => `Temps : ${chrono(run.score)}`,
    start(run) {
      const from = skiSet.opt('longueur'), race = skiSet.opt('course');
      begin(run, 'ski', skiSet, from);
      const s = run.s, way = skiSet.opt('piste');
      const n = Math.max(4, Math.round(skiSet.opt('portes') * race.gates * ((END - from) / 60) * 0.8));
      s.from = from;
      s.race = race;
      s.way = way;
      s.gap = way.gap * race.gap;
      s.missed = 0;
      s.push = 0;
      s.y = 0;
      s.gates = Array.from({ length: n }, (_, i) => {
        const z = from + 9 + (i * (END - from - 15)) / Math.max(1, n - 1);
        const x = clamp(s.lane + (i % 2 ? 1 : -1) * way.swing * race.swing * (way.wild ? 0.3 + run.random() * 0.9 : 0.8 + run.random() * 0.25), s.lane - 9, s.lane + 9);
        const gate = new THREE.Group(), color = i % 2 ? '#3f7fd8' : '#e2475f';
        for (const side of [-1, 1]) {
          const px = side * s.gap / 2, y = ctx.floor(O.x + x + px, O.z + z) - ctx.floor(O.x + x, O.z + z);
          put(gate, cyl(0.06, 0.06, 1.7, 6), paint(color), [px, y + 0.85, 0]);
          put(gate, box(0.6, 0.4, 0.03), paint(color), [px - side * 0.3, y + 1.45, 0]);
        }
        gate.position.set(O.x + x, ctx.floor(O.x + x, O.z + z), O.z + z);
        run.add(gate);
        return { x, z, gate };
      });
      // Les bosses : un petit tas de neige entre deux portes, qui fait décoller.
      s.bumps = !race.bumps ? [] : Array.from({ length: Math.floor((END - from - 14) / 7) }, (_, i) => {
        const z = from + 12 + i * 7, x = 0;
        const bx = line(s, z) + (run.random() - 0.5) * 2.5;
        const g = new THREE.Group();
        put(g, ball(1, 14, 10).scale(1.5, 0.42, 1), snow, [0, 0, 0]);
        put(g, box(2.4, 0.04, 0.16), paint('#7fb8ff'), [0, 0.4, 0]);
        g.position.set(O.x + bx, ctx.floor(O.x + bx, O.z + z), O.z + z);
        run.add(g);
        return { x: bx, z: z + x };
      });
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
        s.air = true;
        s.vy = 2.5 + s.v * 0.22;
        sound.tone(520, 0.1, { type: 'sine', gain: 0.07, to: 760 });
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
      if (s.z >= END) {
        ctx.confetti.burst(new THREE.Vector3(O.x + s.x, ctx.floor(O.x + s.x, O.z + s.z) + 2.5, O.z + s.z), 60, 5, 0.6);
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
    inside: (x, z) => x > -31 && x < -7 && z < -30,
    spot: [lanes.ski, END + 3, 'Descendre à ski', 'Skier'],
    settings: [['course', 'Type de course', RACES], ['concurrents', 'Concurrents', FIELD, 2], ['niveau', 'Leur niveau', LEVELS, 1], ['longueur', 'Longueur', LENGTHS, 3], ['piste', 'Piste', RUNS, 1], ['portes', 'Portes', GATES, 2], ['neige', 'Neige', SNOWS], ['allure', 'Allure', PACES, 2], ['couleur', 'Skis', colours]],
    defis: [slalom],
  }));

  // ---------- Le surf des neiges : les figures ----------
  const surfSet = {};
  const freestyle = {
    id: 'figures', name: 'La descente en figures', kind: 'monde', verb: 'Vrille', freeze: true,
    buttons: [{ key: 'a', label: 'Vrille' }, { key: 'x', label: 'Grab' }, { key: 'y', label: 'Salto' }],
    rule: 'Visez les tremplins, faites vos figures en l’air et retombez d’aplomb.',
    result: (run) => `Style : ${run.score} points`,
    start(run) {
      begin(run, 'surf', surfSet);
      const s = run.s, n = surfSet.opt('tremplins');
      s.boost = surfSet.opt('envol');
      s.points = 0;
      s.kickers = Array.from({ length: n }, (_, i) => {
        const z = TOP + 10 + (i * (END - TOP - 18)) / n, x = s.lane + (i ? (run.random() - 0.5) * 9 : 0);
        const g = new THREE.Group();
        put(g, box(3.6, 0.18, 2, 0.05), snow, [0, 0.3, 0], [-0.34, 0, 0]);
        put(g, box(3.6, 0.1, 0.14), paint('#ff7a2e'), [0, 0.66, 0.95]);
        for (const side of [-1, 1]) put(g, cone(0.16, 0.6, 6), paint('#ff7a2e'), [side * 1.95, 0.5, 0.9]);
        g.position.set(O.x + x, ctx.floor(O.x + x, O.z + z), O.z + z);
        run.add(g);
        return { x, z };
      });
    },
    action: (run) => trick(run, 'a'),
    button: (run, key) => trick(run, key),
    update(run, dt) {
      const s = run.s;
      if (!drive(run, dt, 1)) return run.status('Style : 0', '');
      if (!s.air) {
        const k = s.kickers.find((q) => !q.used && s.z >= q.z && s.z < q.z + 2.5);
        if (k) {
          k.used = true;
          if (Math.abs(s.x - k.x) < 2.3) {
            s.air = true;
            s.vy = s.boost;
            s.done = [];
            s.trick = null;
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
      else cue(run, s.air ? 'Vrille, grab ou salto !' : 'Visez un tremplin');
      show(run, s.air ? 0 : -s.ride.steer().x * 0.25);
      run.score = s.points;
      run.status(`Style : ${s.points}`, '');
      if (s.z >= END && !s.air) run.end(true, s.points ? 'Belle descente !' : 'Arrivée !');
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
    inside: (x, z) => x > -6 && x < 18 && z < -30,
    spot: [lanes.surf, END + 3, 'Descendre en surf', 'Surfer'],
    settings: [['tremplins', 'Tremplins', KICKERS, 2], ['envol', 'Envol', AIRS, 1], ['neige', 'Neige', SNOWS], ['allure', 'Allure', PACES, 2], ['couleur', 'Planche', colours, 2]],
    defis: [freestyle],
  }));
}
