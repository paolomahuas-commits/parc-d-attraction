// La luge : on choisit sa piste, son engin, ses adversaires ; on se penche pour prendre les virages,
// on ramasse les étoiles, on évite les tas de neige et l'on saute les bosses.
import { THREE, applyStyle, rng } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, ball, cone, put, group, board } from '../park/kit.js';
import { HILL } from './lieu.js';
import { makePiste, apercu, allureDe, TRACES, DUREES, PENTES } from './piste.js';
import { O, clamp, chrono, COLOURS, PACES, activity, cue, mount } from './commun.js';

const HALF = 1.7; // la demi-largeur de la piste
const HX = HILL.x - O.x, HZ = HILL.z - O.z;
const END = [HX - 7, HZ + 25.4]; // là où l'on attend son tour
const SPEED = 12.5; // l'allure moyenne, en mètres par seconde
const SLEDS = [['Luge en bois', { kind: 'bois', speed: 1, slide: 1 }], ['Bolide rouge', { kind: 'bolide', speed: 1.18, slide: 1.25 }], ['Bouée des neiges', { kind: 'bouee', speed: 0.95, slide: 1.55, spin: 1.2 }], ['Soucoupe', { kind: 'soucoupe', speed: 1.05, slide: 1.8, spin: 2.6 }], ['Traîneau de Noël', { kind: 'noel', speed: 0.92, slide: 0.7 }], ['Bobsleigh', { kind: 'bob', speed: 1.28, slide: 1.1 }], ['Fusée', { kind: 'fusee', speed: 1.36, slide: 1.5 }], ['Canard géant', { kind: 'canard', speed: 0.97, slide: 1.4, spin: 0.8 }]];
const RIVALS = [['Seul', 0], ['1 adversaire', 1], ['2 adversaires', 2], ['3 adversaires', 3], ['5 adversaires', 5]];
const PILES = [['Aucun tas', 0], ['Quelques tas', 3], ['Des tas', 6], ['Beaucoup de tas', 10], ['Tempête', 15]];
const BUMPS = [['Celles de la piste', 1], ['Aucune bosse', 0], ['Quelques-unes en plus', 4], ['Beaucoup', 9], ['Partout', 16]];
const TURBOS = [['Ceux de la piste', 1], ['Aucun turbo', 0], ['Quelques-uns en plus', 3], ['Beaucoup', 7], ['Partout', 12]];
const STARS = [['5 étoiles', 5], ['10 étoiles', 10], ['15 étoiles', 15], ['25 étoiles', 25], ['40 étoiles', 40]];
const BIBS = ['#e2475f', '#2fbf6a', '#ffc531', '#7c5cd6', '#ff7a2e'];

export function luge(ctx) {
  const wood = paint('#8a5a3b'), white = paint('#ffffff'), steel = paint('#8a909e', { metal: 0.8, rough: 0.3 });
  // La colline du parc annonce les pistes ; on glisse dans leur vallée, derrière les montagnes.
  {
    const ring = new THREE.CatmullRomCurve3([[0, 0], [5, 3], [8, 9], [5, 14], [-2, 15.5], [-8, 14], [-10, 19], [-7, 23]].map(([dx, dz]) => new THREE.Vector3(HILL.x + dx, 0, HILL.z + dz)));
    for (let i = 0; i <= 40; i++) {
      const p = ring.getPointAt(i / 40), t = ring.getTangentAt(i / 40);
      for (const s of [-1, 1]) {
        const x = p.x - t.z * s * 1.95, z = p.z + t.x * s * 1.95;
        put(ctx.still, ball(0.24, 10, 8), i % 2 ? paint('#3f9bd8') : white, [x, ctx.floor(x, z) + 0.12, z]);
      }
    }
    const g = group(ctx.still, HILL.x, ctx.floor(HILL.x, HILL.z), HILL.z);
    for (const s of [-1, 1]) put(g, cyl(0.1, 0.12, 3.4, 8), wood, [s * 2.3, 1.7, 0]);
    for (const turn of [0, Math.PI]) {
      const sign = board('Les pistes de luge', '#2f6fb8', 4.4, 0.8);
      sign.position.set(0, 3.3, turn ? -0.06 : 0.06);
      sign.rotation.y = turn;
      g.add(sign);
    }
  }
  const piste = makePiste(ctx, { x: 1500, z: -2400, half: HALF, ice: true });
  let built = '', live = 0, seed = 1, bumps = [], turbos = [], length = 1;
  // La piste n'est refaite que si un réglage qui la concerne a changé, et jamais sous une luge.
  const ready = (fresh = false) => {
    if (live) return;
    const track = set.opt('piste');
    if (fresh && track.random) seed++;
    const key = ['piste', 'duree', 'pente', 'bosses', 'turbos'].map((k) => set.chosen[k]).join() + (track.random ? seed : '');
    if (key === built) return;
    built = key;
    piste.build(track, { seconds: set.opt('duree'), speed: SPEED, steep: set.opt('pente'), seed, extra: { b: set.opt('bosses'), x: set.opt('turbos') } });
    ({ bumps, turbos, length } = piste);
  };
  piste.leave = () => (piste.root.visible = live > 0);
  ctx.deck(piste.floor);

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
    } else if (kind === 'bob') {
      put(g, box(0.86, 0.5, 2.1, 0.22), c, [0, 0.36, 0]);
      put(g, ball(0.43, 18, 12).scale(1, 0.58, 1.5), c, [0, 0.36, 1.05]);
      put(g, box(0.6, 0.1, 1.3, 0.04), paint('#23304e'), [0, 0.6, -0.15]);
      put(g, box(0.9, 0.09, 2.2, 0.03), white, [0, 0.36, 0]);
      for (const s of [-1, 1]) (put(g, box(0.06, 0.08, 2, 0.02), steel, [s * 0.36, 0.05, 0]), put(g, box(0.05, 0.3, 0.5, 0.02), c, [s * 0.3, 0.72, -0.95]));
    } else if (kind === 'fusee') {
      put(g, cyl(0.34, 0.34, 1.5, 18).rotateX(Math.PI / 2), c, [0, 0.38, -0.05]);
      put(g, cone(0.34, 0.75, 18).rotateX(Math.PI / 2), white, [0, 0.38, 1.07]);
      put(g, cone(0.22, 0.6, 12).rotateX(-Math.PI / 2), paint('#ffb52e', { glow: [1.2, 2.6] }), [0, 0.38, -1.05]);
      for (const a of [0.5, 2.64, -Math.PI / 2]) put(g, box(0.5, 0.06, 0.42, 0.02), white, [Math.cos(a) * 0.45, 0.38 + Math.sin(a) * (a < 0 ? -0.5 : 0.3), -0.65], [0, 0, a]);
      for (const s of [-1, 1]) put(g, box(0.06, 0.07, 1.7, 0.02), steel, [s * 0.3, 0.05, 0]);
    } else if (kind === 'canard') {
      put(g, ball(0.62, 20, 14).scale(1, 0.62, 1.3), c, [0, 0.36, 0]);
      put(g, ball(0.34, 18, 12), c, [0, 0.98, 0.78]);
      put(g, cone(0.17, 0.34, 10).rotateX(Math.PI / 2).scale(1.3, 0.5, 1), paint('#ff8a2e'), [0, 0.94, 1.2]);
      for (const s of [-1, 1]) (put(g, ball(0.055, 8, 6), paint('#20242e'), [s * 0.17, 1.08, 1.05]), put(g, ball(0.3, 12, 8).scale(0.4, 0.6, 1.2), c, [s * 0.6, 0.48, -0.1]));
      put(g, cone(0.2, 0.4, 8).rotateX(-0.9), c, [0, 0.66, -0.85]);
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
  const spot = (u, side) => piste.at(clamp(u, 0, 1) * length, side);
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
  const speedAt = (u) => SPEED * allureDe(piste.at(u * length).fall) * (0.5 + 0.5 * THREE.MathUtils.smoothstep(u * length, 0, 22)) * (1 - 0.5 * THREE.MathUtils.smoothstep(u * length, length - 14, length));
  // Les étoiles à prendre et les tas à éviter : les mêmes pour les deux joueurs, et dans l'aperçu.
  const scatter = (things, rand) => {
    const n = set.opt('etoiles'), heap = Math.round(set.opt('tas') * Math.max(1, length / 220)), from = 14 / length;
    const stars = Array.from({ length: n }, (_, i) => {
      const u = from + ((i + 0.5) / n) * (0.97 - from), side = (rand() - 0.5) * 2 * (HALF - 0.4), at = spot(u, side);
      const mesh = put(things, new THREE.OctahedronGeometry(0.3), paint('#ffd23f', { glow: [0.7, 1.6] }), [at.x, at.y + 0.6, at.z]);
      return { u, side, mesh, gone: false };
    });
    const piles = Array.from({ length: heap }, (_, i) => {
      const u = from * 1.3 + ((i + rand() * 0.5) / Math.max(1, heap)) * (0.95 - from * 1.3), side = (rand() - 0.5) * 2 * (HALF - 0.35), at = spot(u, side);
      const mesh = group(things, at.x, at.y, at.z);
      put(mesh, ball(0.42, 10, 8).scale(1, 0.7, 1), white, [0, 0.16, 0]);
      put(mesh, ball(0.26, 8, 6), paint('#a9cdf0'), [0.2, 0.36, 0.05]);
      return { u, side, mesh, gone: false };
    });
    return { stars, piles };
  };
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
      ready(!run.match || run.p.n === run.match.players[0].n);
      live++;
      piste.root.visible = true;
      run.p.guest.cut = true;
      ctx.park.rideau?.();
      const thing = new THREE.Group(), kind = set.opt('engin');
      thing.add(sled(kind.kind, set.opt('couleur')));
      const ride = mount(ctx, run, thing, { pose: 'car', seat: [0, 0.1, -0.3], cam: [7.4, 0.42] });
      const things = new THREE.Group();
      ctx.moving.add(things);
      const { stars, piles } = scatter(things, run.random);
      applyStyle(things);
      const start = run.match ? (run.p.n === 1 ? -0.7 : 0.7) : 0;
      run.s = { ride, things, stars: 0, list: stars, piles, sled: kind, pace: set.opt('allure'), u: 0, side: start, vs: 0, v: 3, t: 0, turbo: 0, nextTurbo: 0, wait: 2, push: 0, brake: 0, air: 0, vy: 0, next: 0, spin: 0, said: null };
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
      s.turbo -= dt;
      const want = speedAt(s.u) * s.pace * s.sled.speed * (s.push > 0 ? 1.22 : 1) * (s.turbo > 0 ? 1.55 : 1) * (s.brake > 0 || steer.y < -0.5 ? 0.45 : 1);
      s.v += (want - s.v) * Math.min(1, 1.4 * dt);
      // Dans les virages, on est poussé vers l'extérieur.
      const turn = piste.at(s.u * length).turn;
      s.vs += (steer.x * 7 + clamp(turn * s.v * s.v * 0.3, -3.6, 3.6) * s.sled.slide - s.vs) * Math.min(1, (5 / s.sled.slide) * dt);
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
      if (turbos[s.nextTurbo] !== undefined && s.u * length >= turbos[s.nextTurbo]) {
        s.nextTurbo++;
        s.turbo = 1.5;
        s.v += 4;
        s.said = ['Turbo !', 0.9];
        sound.tone(300, 0.35, { type: 'sawtooth', gain: 0.05, to: 900 });
      }
      if (bumps[s.next] !== undefined && s.u * length >= bumps[s.next]) {
        s.next++;
        s.vy = 2 + Math.min(18, s.v) * 0.26;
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
      cue(run, s.said?.[0] ?? (s.t < 4 ? 'Stick : se pencher · A : pousser' : ''));
      run.stage.querySelector('.consigne').hidden = !s.said && s.t >= 4;
      const rank = place(run);
      run.status(`${rank ? `${rank}${rank === 1 ? 'er' : 'e'} · ` : ''}Étoiles : ${s.stars} / ${s.list.length}`, chrono(s.t));
      run.score = s.stars * 10 + Math.max(0, Math.round(set.opt('duree') * 1.6 - s.t));
      if (s.u >= 1) {
        const p = s.ride.thing.position;
        ctx.confetti.burst(new THREE.Vector3(p.x, p.y + 2.4, p.z), 60, 5, 0.6);
        if (rank) run.end(rank === 1, rank === 1 ? 'Vous gagnez la course !' : `Arrivée en ${rank}e position`);
        else run.end(s.stars >= s.list.length / 2, s.stars >= s.list.length ? 'Toutes les étoiles !' : 'Belle glissade !');
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      if (run.alone) (run.shared.rivals?.root.removeFromParent(), (run.shared.rivals = null));
      s.things.removeFromParent();
      live = Math.max(0, live - 1);
      piste.leave();
      run.p.guest.cut = true;
      s.ride.release([END[0] + (run.p.n === 1 ? 1.4 : 0), END[1]]);
    },
  };
  const vue = apercu(ctx, piste, {
    ready, front: ['engin', 'couleur', 'rivaux'],
    dress: (g) => {
      const n = set.opt('rivaux'), kind = set.opt('engin').kind;
      for (let i = 0; i <= n; i++) {
        const color = i ? BIBS[(i - 1) % BIBS.length] : set.opt('couleur'), at = piste.at(i ? 1 - Math.ceil(i / 2) * 2.2 : 1.6, i ? (i % 2 ? 0.8 : -0.8) : 0);
        const q = group(g, at.x, at.y, at.z);
        q.rotation.set(at.slope, at.heading, 0, 'YXZ');
        q.add(sled(kind, color));
        const rider = new Passenger();
        rider.sitOn(q, { shirt: color, pants: '#23304e', cap: true, capColor: color }, 'car');
        rider.group.position.set(0, 0.1, -0.3);
        rider.update(i);
      }
    },
    lay: (g) => scatter(g, rng(seed * 31 + 7)),
  });
  Object.assign(set, activity(ctx, {
    id: 'luge', name: 'La luge', apercu: vue,
    inside: (x, z) => Math.hypot(x - HX, z - HZ) < 19 || Math.hypot(x - END[0], z - END[1]) < 5,
    spot: [END[0], END[1], 'Faire de la luge', 'Glisser'],
    settings: [['piste', 'Piste', TRACES], ['duree', 'Durée', DUREES, 2], ['pente', 'Pente', PENTES, 2], ['engin', 'Engin', SLEDS], ['couleur', 'Couleur', COLOURS], ['rivaux', 'Adversaires', RIVALS, 2], ['bosses', 'Bosses', BUMPS], ['turbos', 'Turbos', TURBOS], ['etoiles', 'Étoiles', STARS, 1], ['tas', 'Tas de neige', PILES, 1], ['allure', 'Allure', PACES, 2]],
    defis: [descent],
  }));
}
