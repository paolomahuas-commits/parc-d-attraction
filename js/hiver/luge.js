// La luge : on choisit sa piste, son engin, ses adversaires ; on se penche pour prendre les virages,
// on ramasse les étoiles, on évite les tas de neige et l'on saute les bosses.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, ball, cone, put, group, board } from '../park/kit.js';
import { HILL } from './lieu.js';
import { O, clamp, chrono, COLOURS, PACES, activity, cue, mount } from './commun.js';

const HALF = 1.6; // la demi-largeur de la piste
const HX = HILL.x - O.x, HZ = HILL.z - O.z;
const END = [HX - 7, HZ + 25.4]; // là où l'on attend son tour
const spiral = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * 0.55, r = i * 1.6;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
// Les pistes : des points autour du sommet de la colline, et les bosses (en part du parcours).
const TRACKS = [
  ['Le grand virage', { points: [[0, 0], [5, 3], [8, 9], [5, 14], [-2, 15.5], [-8, 14], [-10, 19], [-7, 23]], bumps: [] }],
  ['La descente droite', { points: [[0, 0], [0.5, 4], [-0.5, 9], [0.5, 14], [0, 19], [0, 24]], bumps: [0.45] }],
  ['Le serpentin', { points: [[0, 0], [5.5, 2.5], [0, 6], [-6, 9], [0, 12], [6.5, 14.5], [1, 18], [-5, 20], [-3, 24]], bumps: [] }],
  ['Le tour de la colline', { points: spiral, bumps: [] }],
  ['Les trois bosses', { points: [[0, 0], [-4, 4], [-5, 10], [0, 14], [5, 17], [4, 23]], bumps: [0.3, 0.52, 0.74] }],
];
const SLEDS = [['Luge en bois', { kind: 'bois', speed: 1, slide: 1 }], ['Bolide rouge', { kind: 'bolide', speed: 1.18, slide: 1.25 }], ['Bouée des neiges', { kind: 'bouee', speed: 0.95, slide: 1.55, spin: 1.2 }], ['Soucoupe', { kind: 'soucoupe', speed: 1.05, slide: 1.8, spin: 2.6 }], ['Traîneau de Noël', { kind: 'noel', speed: 0.92, slide: 0.7 }]];
const RIVALS = [['Seul', 0], ['1 adversaire', 1], ['2 adversaires', 2], ['3 adversaires', 3], ['5 adversaires', 5]];
const PILES = [['Aucun tas', 0], ['Quelques tas', 3], ['Des tas', 6], ['Beaucoup de tas', 10], ['Tempête', 15]];
const BIBS = ['#e2475f', '#2fbf6a', '#ffc531', '#7c5cd6', '#ff7a2e'];

export function luge(ctx) {
  const wood = paint('#8a5a3b'), white = paint('#ffffff'), steel = paint('#8a909e', { metal: 0.8, rough: 0.3 });
  const tracks = group(ctx.moving);
  let curve = null, length = 0, bumps = [];
  const build = (track) => {
    tracks.clear();
    curve = new THREE.CatmullRomCurve3(track.points.map(([dx, dz]) => new THREE.Vector3(HILL.x + dx, ctx.floor(HILL.x + dx, HILL.z + dz) + 0.06, HILL.z + dz)));
    length = curve.getLength();
    bumps = track.bumps;
    const n = Math.round(length / 1.1);
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), flat = Math.hypot(t.x, t.z) || 1;
      for (const s of [-1, 1]) {
        const x = p.x - (t.z / flat) * s * (HALF + 0.35), z = p.z + (t.x / flat) * s * (HALF + 0.35);
        put(tracks, ball(0.24, 10, 8), i % 2 ? paint('#3f9bd8') : white, [x, ctx.floor(x, z) + 0.12, z]);
      }
    }
    for (const u of bumps) {
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      put(tracks, ball(1, 16, 10).scale(HALF, 0.3, 0.8), paint('#e4f1ff'), [p.x, p.y - 0.02, p.z], [0, Math.atan2(t.x, t.z), 0]);
    }
    for (const [u, text, color] of [[0, 'Départ', '#2f6fb8'], [0.985, 'Arrivée', '#c0405a']]) {
      const p = curve.getPointAt(u), t = curve.getTangentAt(u), yaw = Math.atan2(t.x, t.z);
      const g = group(tracks, p.x, p.y, p.z);
      g.rotation.y = yaw;
      for (const s of [-1, 1]) put(g, cyl(0.08, 0.08, 3, 8), wood, [s * (HALF + 0.55), 1.5, 0]);
      const sign = board(text, color, 3.4, 0.6);
      sign.position.set(0, 3, 0);
      sign.rotation.y = Math.PI;
      g.add(sign);
    }
    applyStyle(tracks);
  };
  build(TRACKS[0][1]);

  // Les engins : chacun sa forme.
  const sled = (kind, color) => {
    const g = new THREE.Group(), c = paint(color, { rough: 0.35 });
    if (kind === 'bouee') {
      put(g, new THREE.TorusGeometry(0.52, 0.22, 12, 24).rotateX(Math.PI / 2), c, [0, 0.24, 0]);
      put(g, cyl(0.45, 0.45, 0.08, 20), paint('#23304e'), [0, 0.2, 0]);
      for (let i = 0; i < 4; i++) put(g, box(0.18, 0.04, 0.12), white, [Math.cos((i * Math.PI) / 2) * 0.52, 0.45, Math.sin((i * Math.PI) / 2) * 0.52]);
    } else if (kind === 'soucoupe') {
      put(g, cyl(0.72, 0.42, 0.18, 26), c, [0, 0.15, 0]);
      put(g, new THREE.TorusGeometry(0.7, 0.05, 8, 26).rotateX(Math.PI / 2), white, [0, 0.25, 0]);
      for (const s of [-1, 1]) put(g, new THREE.TorusGeometry(0.11, 0.03, 6, 12), steel, [s * 0.58, 0.32, 0.1], [0, Math.PI / 2, 0]);
    } else if (kind === 'noel') {
      put(g, box(0.85, 0.34, 1.5, 0.16), c, [0, 0.38, 0]);
      put(g, box(0.85, 0.5, 0.18, 0.09), c, [0, 0.68, -0.72]);
      for (const s of [-1, 1]) {
        put(g, box(0.07, 0.07, 1.9, 0.02), paint('#ffd23f', { metal: 0.6, rough: 0.3 }), [s * 0.42, 0.06, 0.1]);
        put(g, new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI * 1.3), paint('#ffd23f', { metal: 0.6, rough: 0.3 }), [s * 0.42, 0.28, 1.02], [0, Math.PI / 2, 0]);
        put(g, box(0.05, 0.2, 0.05), paint('#ffd23f'), [s * 0.42, 0.16, -0.35]);
      }
      put(g, ball(0.2), paint('#2f7a4a'), [0, 0.7, -0.95]);
    } else if (kind === 'bolide') {
      put(g, box(0.76, 0.16, 1.55, 0.07), c, [0, 0.2, 0.02]);
      put(g, cone(0.36, 0.55, 4).rotateX(Math.PI / 2).scale(1, 0.4, 1), c, [0, 0.22, 1]);
      put(g, box(0.56, 0.22, 0.3, 0.08), paint('#23304e'), [0, 0.36, -0.62]);
      for (const s of [-1, 1]) put(g, cyl(0.04, 0.04, 1.8, 8).rotateX(Math.PI / 2), steel, [s * 0.4, 0.06, 0.05]);
    } else {
      for (let i = -2; i <= 2; i++) put(g, box(0.12, 0.05, 1.45, 0.02), i % 2 ? wood : paint('#a8713f'), [i * 0.15, 0.24, 0]);
      for (const s of [-1, 1]) {
        put(g, box(0.07, 0.07, 1.75, 0.02), c, [s * 0.34, 0.06, 0.08]);
        put(g, new THREE.TorusGeometry(0.14, 0.03, 6, 14, Math.PI), c, [s * 0.34, 0.2, 0.95], [0, Math.PI / 2, 0]);
        for (const z of [-0.45, 0.45]) put(g, box(0.05, 0.18, 0.05), wood, [s * 0.34, 0.14, z]);
      }
    }
    return g;
  };

  // La place, sur la piste, d'un point (part du parcours, écart sur le côté).
  const spot = (u, side) => {
    const p = curve.getPointAt(clamp(u, 0, 1)), t = curve.getTangentAt(clamp(u, 0, 1)), flat = Math.hypot(t.x, t.z) || 1;
    // À l'écran, la droite est (-tz, tx) quand on regarde dans le sens de la marche.
    const x = p.x - (t.z / flat) * side, z = p.z + (t.x / flat) * side;
    return { x, y: ctx.floor(x, z) + 0.06, z, heading: Math.atan2(t.x, t.z), slope: Math.atan2(-t.y, flat) };
  };
  const set = {};
  const rivals = (run) => {
    const root = new THREE.Group();
    ctx.moving.add(root);
    const list = Array.from({ length: set.opt('rivaux') }, (_, i) => {
      const color = BIBS[i % BIBS.length], g = group(root);
      g.add(sled(set.opt('engin').kind, color));
      const rider = new Passenger();
      rider.sitOn(g, { shirt: color, pants: '#23304e', cap: true, capColor: color }, 'car');
      rider.group.position.set(0, 0.1, -0.3);
      return { g, rider, u: -((i + 1) % 3 === 0 ? 0.01 : 0), side: (i % 2 ? 1 : -1) * (0.55 + (i > 2 ? 0.5 : 0)), pace: run.rand(0.86, 1.04), done: null, turn: run.random() * 6 };
    });
    applyStyle(root);
    return { root, list };
  };
  const speedAt = (u) => 4.5 + 8 * THREE.MathUtils.smoothstep(u, 0, 0.3) * (1 - 0.6 * THREE.MathUtils.smoothstep(u, 0.86, 1));
  const place = (run) => {
    const s = run.s, list = run.shared.rivals?.list ?? [];
    return list.length ? 1 + list.filter((r) => (r.done !== null ? r.done < s.t : r.u > s.u)).length : 0;
  };

  const descent = {
    id: 'luge', name: 'La descente en luge', kind: 'monde', verb: 'Pousser', low: true, freeze: true,
    buttons: [{ key: 'a', label: 'Pousser' }, { key: 'x', label: 'Freiner' }, { key: 'y', label: 'Crier de joie' }],
    rule: 'Penchez-vous avec le stick, prenez les étoiles !',
    result: (run) => `Étoiles : ${run.s?.stars ?? 0} · Temps : ${chrono(run.s?.t ?? 0)}`,
    start(run) {
      const thing = new THREE.Group(), kind = set.opt('engin');
      thing.add(sled(kind.kind, set.opt('couleur')));
      const ride = mount(ctx, run, thing, { pose: 'car', seat: [0, 0.1, -0.3], cam: [8.5, 0.68] });
      const things = new THREE.Group();
      ctx.moving.add(things);
      // Les étoiles à prendre et les tas à éviter, aux mêmes places pour les deux joueurs.
      const stars = Array.from({ length: 10 }, (_, i) => {
        const u = 0.1 + i * 0.083, side = run.rand(-HALF + 0.4, HALF - 0.4), at = spot(u, side);
        const mesh = put(things, new THREE.OctahedronGeometry(0.28), paint('#ffd23f', { glow: [0.7, 1.6] }), [at.x, at.y + 0.55, at.z]);
        return { u, side, mesh, gone: false };
      });
      const piles = Array.from({ length: set.opt('tas') }, (_, i) => {
        const u = 0.16 + ((i + run.random() * 0.5) / Math.max(1, set.opt('tas'))) * 0.74, side = run.rand(-HALF + 0.35, HALF - 0.35), at = spot(u, side);
        const mesh = group(things, at.x, at.y, at.z);
        put(mesh, ball(0.36, 10, 8).scale(1, 0.6, 1), white, [0, 0.14, 0]);
        put(mesh, ball(0.22, 8, 6), paint('#dcebfb'), [0.2, 0.3, 0.05]);
        return { u, side, mesh, gone: false };
      });
      applyStyle(things);
      const start = run.match ? (run.p.n === 1 ? -0.7 : 0.7) : 0;
      run.s = { ride, things, stars: 0, list: stars, piles, sled: kind, pace: set.opt('allure'), u: 0, side: start, vs: 0, v: 3, t: 0, wait: 2, push: 0, brake: 0, air: 0, vy: 0, next: 0, spin: 0, said: null };
      run.shared.rivals ??= rivals(run);
      const at = spot(0, start);
      ride.place(at.x, at.y, at.z, at.heading, 0);
    },
    action(run) {
      const s = run.s;
      if (s.wait <= 0 && s.push <= -0.4) {
        s.push = 0.9;
        s.v += 1.6;
        sound.hiss?.(0.3, { freq: 900, gain: 0.12 });
      }
    },
    button(run, key) {
      const s = run.s;
      if (key === 'x') s.brake = 1;
      if (key === 'y') {
        s.ride.rider.cheer();
        sound.voice('wouhou');
        const p = s.ride.thing.position;
        ctx.confetti.burst(new THREE.Vector3(p.x, p.y + 1.6, p.z), 30, 3, 0.4);
      }
    },
    update(run, dt) {
      const s = run.s, steer = s.ride.steer();
      const at0 = spot(s.u, s.side);
      if (s.wait > 0) {
        s.wait -= dt;
        s.ride.place(at0.x, at0.y, at0.z, at0.heading, run.time);
        cue(run, s.wait > 0.8 ? 'Prêt ?' : 'Partez !');
        return run.status(`Étoiles : 0 / ${s.list.length}`, chrono(0));
      }
      s.t += dt;
      s.push -= dt;
      s.brake -= dt;
      const want = speedAt(s.u) * s.pace * s.sled.speed * (s.push > 0 ? 1.28 : 1) * (s.brake > 0 || steer.y < -0.5 ? 0.45 : 1);
      s.v += (want - s.v) * Math.min(1, 1.4 * dt);
      // Dans les virages, on est poussé vers l'extérieur.
      const h0 = spot(s.u, 0).heading, h1 = spot(s.u + 0.6 / length, 0).heading;
      const turn = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) / 0.6;
      s.vs += (steer.x * 7 + turn * s.v * s.v * 0.16 * s.sled.slide - s.vs) * Math.min(1, (5 / s.sled.slide) * dt);
      if (!s.air) s.side += s.vs * dt;
      else s.side += s.vs * 0.3 * dt;
      if (Math.abs(s.side) > HALF) {
        if (Math.abs(s.vs) > 1.6) sound.boing();
        s.side = Math.sign(s.side) * HALF;
        s.vs *= -0.3;
        s.v *= 0.86;
      }
      const before = s.u;
      s.u = Math.min(1, s.u + (s.v * dt) / length);
      // Les bosses : on décolle.
      if (bumps[s.next] !== undefined && s.u >= bumps[s.next]) {
        s.next++;
        s.vy = 2 + s.v * 0.28;
        s.air = 0.001;
        sound.tone(520, 0.12, { type: 'sine', gain: 0.07, to: 800 });
      }
      if (s.air || s.vy > 0) {
        s.vy -= 13 * dt;
        s.air = Math.max(0, s.air + s.vy * dt);
        if (!s.air) (s.vy = 0), ctx.confetti.burst(s.ride.thing.position.clone(), 16, 2, 0.3, '#ffffff');
      }
      for (const star of s.list) {
        star.mesh.rotation.y += dt * 3;
        if (star.gone || star.u < before - 0.5 / length || star.u > s.u + 0.5 / length || Math.abs(star.side - s.side) > 0.75) continue;
        star.gone = true;
        star.mesh.visible = false;
        s.stars++;
        sound.note(8 + (s.stars % 8), 0.12);
      }
      for (const pile of s.piles) {
        if (pile.gone || s.air > 0.45 || Math.abs(pile.u - s.u) * length > 0.6 || Math.abs(pile.side - s.side) > 0.7) continue;
        pile.gone = true;
        pile.mesh.visible = false;
        s.v *= 0.55;
        s.said = ['Un tas de neige !', 0.9];
        ctx.confetti.burst(pile.mesh.position.clone().setY(pile.mesh.position.y + 0.5), 30, 3, 0.4, '#ffffff');
        sound.boing();
      }
      if (run.drives) {
        for (const r of run.shared.rivals.list) {
          if (r.done === null) r.u = Math.min(1, r.u + (speedAt(r.u) * s.pace * s.sled.speed * r.pace * dt) / length);
          if (r.u >= 1 && r.done === null) r.done = s.t;
          let side = clamp(r.side + Math.sin(run.time * 0.9 + r.turn) * 0.35, -HALF, HALF);
          // On se bouscule, sans se traverser.
          if (r.done === null && Math.abs(r.u - s.u) * length < 1.2 && Math.abs(side - s.side) < 0.85 && !s.air) {
            const way = Math.sign(s.side - side) || 1;
            s.vs += way * 9 * dt;
            r.side -= way * 1.4 * dt;
          }
          const a = spot(Math.max(0, r.u), side);
          r.g.position.set(a.x, a.y, a.z);
          r.g.rotation.set(a.slope, a.heading, 0, 'YXZ');
          r.rider.update(run.time + r.turn);
        }
      }
      const at = spot(s.u, s.side);
      s.ride.place(at.x, at.y + s.air, at.z, at.heading, run.time);
      s.spin += (s.sled.spin ?? 0) * dt;
      s.ride.thing.rotation.set(at.slope - s.vy * 0.04, at.heading + (s.sled.spin ? Math.sin(s.spin) * 0.7 : 0), -s.vs * 0.035, 'YXZ');
      if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
      cue(run, s.said?.[0] ?? (s.u < 0.12 ? 'Stick : se pencher · A : pousser' : ''));
      run.stage.querySelector('.consigne').hidden = !s.said && s.u >= 0.12;
      const rank = place(run);
      run.status(`${rank ? `${rank}${rank === 1 ? 'er' : 'e'} · ` : ''}Étoiles : ${s.stars} / ${s.list.length}`, chrono(s.t));
      run.score = s.stars * 10 + Math.max(0, Math.round(60 - s.t));
      if (s.u >= 1) {
        const p = s.ride.thing.position;
        ctx.confetti.burst(new THREE.Vector3(p.x, p.y + 2.4, p.z), 60, 5, 0.6);
        if (rank) run.end(rank === 1, rank === 1 ? 'Vous gagnez la course !' : `Arrivée en ${rank}e position`);
        else run.end(s.stars >= 5, s.stars >= s.list.length ? 'Toutes les étoiles !' : 'Belle glissade !');
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      if (run.alone) (run.shared.rivals?.root.removeFromParent(), (run.shared.rivals = null));
      s.things.removeFromParent();
      s.ride.release([END[0] + (run.p.n === 1 ? 1.4 : 0), END[1]]);
    },
  };
  Object.assign(set, activity(ctx, {
    id: 'luge', name: 'La luge',
    inside: (x, z) => Math.hypot(x - HX, z - HZ) < 19 || Math.hypot(x - END[0], z - END[1]) < 5,
    spot: [END[0], END[1], 'Faire de la luge', 'Glisser'],
    settings: [['piste', 'Piste', TRACKS], ['engin', 'Engin', SLEDS], ['rivaux', 'Adversaires', RIVALS, 2], ['tas', 'Tas de neige', PILES, 2], ['allure', 'Allure', PACES, 2], ['couleur', 'Couleur', COLOURS]],
    onSet: (key, value) => key === 'piste' && build(value),
    defis: [descent],
  }));
}
