// Le saut à ski : on prend son élan, on appuie sur A tout au bout du tremplin, on garde l'équilibre
// en vol avec le stick et on se pose en télémark. La distance est mesurée en mètres.
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { paint, box, cyl, put, group, board } from '../park/kit.js';
import { O, clamp, COLOURS, activity, cue, mount } from './commun.js';

const X = 66, TOPZ = -34, LIPZ = -12, TOPY = 18, LIPY = 6.6;
const HILLS = [['Petit (K40)', 40], ['Moyen (K60)', 60], ['Grand (K90)', 90], ['Très grand (K120)', 120], ['Vol à ski (K180)', 180]];
const WINDS = [['Pas de vent', { k: 0, gust: 0.35 }], ['Brise de face', { k: 0.03, gust: 0.5 }], ['Vent de face', { k: 0.07, gust: 0.75 }], ['Vent de dos', { k: -0.05, gust: 0.55 }], ['Rafales', { k: 0, gust: 1.05 }]];
const TRIES = [['1 saut', 1], ['2 sauts', 2], ['3 sauts', 3], ['4 sauts', 4], ['5 sauts', 5]];
const RIVALS = [['Débutant', 0.6], ['Sauteur du club', 0.7], ['Champion régional', 0.8], ['Équipe nationale', 0.9], ['Champion du monde', 0.98]];
const profile = (z) => LIPY + (TOPY - LIPY) * clamp((LIPZ - z) / (LIPZ - TOPZ), 0, 1) ** 1.6;

export function saut(ctx) {
  const snow = paint('#ffffff', { rough: 0.9 }), wood = paint('#8a5a3b', { rough: 0.85 }), red = paint('#e2475f'), blue = paint('#3f7fd8');
  // Le tremplin : la piste d'élan, ses rambardes et ses piliers.
  for (let z = TOPZ; z < LIPZ; z += 1) {
    const a = profile(z), b = profile(z + 1), tilt = Math.atan2(a - b, 1), len = Math.hypot(1, a - b);
    put(ctx.still, box(5.6, 0.3, len + 0.04, 0.02), snow, [O.x + X, (a + b) / 2 - 0.15, O.z + z + 0.5], [tilt, 0, 0]);
    for (const s of [-1, 1]) put(ctx.still, box(0.18, 0.5, len + 0.04, 0.02), z % 2 ? red : blue, [O.x + X + s * 2.9, (a + b) / 2 + 0.1, O.z + z + 0.5], [tilt, 0, 0]);
  }
  for (const z of [TOPZ, TOPZ + 6, TOPZ + 12, TOPZ + 18]) for (const s of [-1, 1]) {
    const h = profile(z) - 0.3;
    put(ctx.still, cyl(0.22, 0.28, h, 8), wood, [O.x + X + s * 2.4, h / 2, O.z + z]);
    ctx.solids.push({ x: O.x + X + s * 2.4, z: O.z + z, r: 0.35 });
  }
  put(ctx.still, box(6.4, 0.3, 3, 0.05), wood, [O.x + X, TOPY - 0.2, O.z + TOPZ - 1.5]);
  const sign = board('Saut à ski', '#2f6fb8', 5, 0.9);
  sign.position.set(O.x + X, TOPY + 2.2, O.z + TOPZ - 1.5);
  ctx.still.add(sign);
  // La zone de réception : des lignes tous les six pas et des fanions.
  for (let k = 1; k <= 8; k++) {
    const z = LIPZ + k * 6;
    put(ctx.still, box(8, 0.04, 0.22, 0.01), k === 6 ? red : blue, [O.x + X, 0.05, O.z + z]);
    for (const s of [-1, 1]) {
      put(ctx.still, cyl(0.05, 0.05, 1.2, 6), wood, [O.x + X + s * 4.4, 0.6, O.z + z]);
      put(ctx.still, box(0.5, 0.32, 0.04), k === 6 ? red : blue, [O.x + X + s * 4.4 - s * 0.26, 1.05, O.z + z]);
    }
  }

  const gear = (color) => {
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';
    const paintIt = paint(color, { rough: 0.3 });
    g.userData.skis = [-1, 1].map((s) => {
      const ski = group(g, s * 0.17, 0.04, 0);
      put(ski, box(0.14, 0.05, 2.3, 0.02), paintIt, [0, 0, 0.3]);
      put(ski, box(0.14, 0.05, 0.3, 0.02), paintIt, [0, 0.07, 1.56], [-0.5, 0, 0]);
      return ski;
    });
    return g;
  };

  const set = {};
  const ready = (run) => {
    const s = run.s;
    Object.assign(s, { phase: 'wait', wait: 1.3, z: TOPZ, y: profile(TOPZ), v: 0, q: null, tele: false, pop: 0 });
    s.bar.style.visibility = 'hidden';
  };
  const show = (run, pose, tilt) => {
    const s = run.s;
    s.ride.rider.pose = pose;
    s.ride.thing.rotation.x = tilt;
    const open = pose === 'vol' ? 0.28 : 0;
    s.ride.thing.userData.skis.forEach((ski, i) => (ski.rotation.y = (i ? 1 : -1) * open));
    s.ride.place(O.x + s.x, s.y + s.pop, O.z + s.z, 0, run.time);
  };
  const jump = {
    id: 'saut', name: 'Le grand saut', kind: 'monde', verb: 'Sauter', freeze: true,
    rule: 'A au bout du tremplin, stick pour l’équilibre, A pour atterrir.',
    result: (run) => `Meilleur saut : ${run.score} m`,
    start(run) {
      const color = set.opt('couleur');
      const x = X + (run.match ? (run.p.n === 1 ? -1.4 : 1.4) : 0);
      const ride = mount(ctx, run, gear(color), { pose: 'tuck', seat: [0, 0.07, 0], cam: [13, 0.34], swing: 1.15 });
      const K = set.opt('tremplin');
      run.s = { x, ride, K, wind: set.opt('vent'), tries: set.opt('essais'), i: 0, best: 0, rival: Math.round(K * set.opt('rival') * (0.96 + run.random() * 0.08)) };
      run.stage.append((run.s.bar = document.createElement('div')));
      run.s.bar.className = 'jauge';
      run.s.bar.innerHTML = '<i></i><u></u>';
      ready(run);
      show(run, 'tuck', 0.45);
    },
    action(run) {
      const s = run.s;
      if (s.phase === 'elan' && s.q === null) {
        s.q = clamp(1 - (LIPZ - s.z) / 4.5, 0, 1);
        sound.tone(500, 0.12, { type: 'triangle', gain: 0.08, to: 900 });
      } else if (s.phase === 'vol' && s.k > 0.7 && s.k < 0.99 && !s.tele) {
        s.tele = true;
        sound.note(10, 0.12);
      }
    },
    update(run, dt) {
      const s = run.s, steer = s.ride.steer(), bar = s.bar, zone = bar.firstElementChild, mark = bar.lastElementChild;
      const gauge = (at, from, to) => {
        bar.style.visibility = 'visible';
        zone.style.left = `${from * 100}%`;
        zone.style.width = `${(to - from) * 100}%`;
        mark.style.left = `${clamp(at, 0, 1) * 100}%`;
      };
      run.status(`Saut ${Math.min(s.i + 1, s.tries)} / ${s.tries}`, `Vous : ${s.best} m · Rival : ${s.rival} m`);
      if (s.phase === 'wait') {
        cue(run, 'Prêt ?');
        if ((s.wait -= dt) <= 0) s.phase = 'elan';
        return show(run, 'tuck', 0.45);
      }
      if (s.phase === 'elan') {
        s.v = Math.min(18, s.v + 9 * dt);
        s.z += s.v * dt;
        s.y = profile(s.z);
        cue(run, s.q === null ? 'Appuyez sur A tout au bout !' : 'Envol !');
        gauge((s.z - TOPZ) / (LIPZ - TOPZ), 0.82, 1);
        if (s.z >= LIPZ) {
          Object.assign(s, { phase: 'vol', q: s.q ?? 0.1, k: 0, tilt: 0.5, gust: 0, next: 0, good: 0.25, total: 0.5 });
          sound.hiss?.(1.6, { freq: 900, gain: 0.16 });
        }
        return show(run, 'tuck', Math.atan2(profile(s.z - 0.5) - profile(s.z + 0.5), 1));
      }
      if (s.phase === 'vol') {
        if ((s.next -= dt) <= 0) {
          s.next = 0.45;
          s.gust = (run.random() - 0.5) * 2 * s.wind.gust;
        }
        s.tilt = clamp(s.tilt + (s.gust + steer.x * 1.3) * dt, 0, 1);
        const level = Math.abs(s.tilt - 0.5) < 0.2;
        s.total += dt;
        if (level) s.good += dt;
        const b = s.good / s.total;
        s.k = Math.min(1, s.k + dt / 2.5);
        s.z = LIPZ + 42 * (0.45 + 0.3 * s.q + 0.3 * b) * s.k;
        s.y = LIPY * (1 - s.k * s.k) + (1 + 2.6 * s.q) * Math.sin(Math.PI * s.k);
        cue(run, s.tele ? 'Télémark prêt !' : s.k > 0.7 ? 'A : réception en télémark !' : 'Gardez le repère dans le vert');
        gauge(s.tilt, 0.3, 0.7);
        if (s.k >= 1) {
          const fall = s.tilt < 0.1 || s.tilt > 0.9;
          let d = s.K * (0.45 + 0.3 * s.q + 0.3 * b + s.wind.k + (s.tele ? 0.03 : 0)) * (fall ? 0.7 : 1);
          d = Math.round(d);
          s.best = Math.max(s.best, d);
          s.said = `${d} m ${fall ? ': chute à la réception' : s.tele ? ': télémark !' : ''}`;
          s.phase = 'pose';
          s.wait = 2.2;
          s.fall = fall;
          s.y = 0;
          s.v = 11;
          bar.style.visibility = 'hidden';
          if (fall) sound.boing();
          else {
            sound.star();
            sound.cheer?.();
            ctx.confetti.burst(new THREE.Vector3(O.x + s.x, 3, O.z + s.z), 70, 5, 0.6);
          }
        }
        return show(run, 'vol', (s.tilt - 0.5) * 0.9 - 0.1);
      }
      cue(run, s.said);
      s.v = Math.max(0, s.v - 6 * dt);
      s.z += s.v * dt;
      show(run, s.fall ? 'tuck' : 'ski', s.fall ? 1.2 : 0);
      if ((s.wait -= dt) <= 0) {
        s.i++;
        run.score = s.best;
        if (s.i < s.tries) return ready(run);
        const win = s.best >= s.rival;
        run.end(win, win ? 'Vous battez votre rival !' : `Le rival reste devant : ${s.rival} m`);
      }
    },
    stop(run) {
      run.s?.ride.release([X - 5, 26]);
    },
  };
  Object.assign(set, activity(ctx, {
    id: 'saut', name: 'Le saut à ski',
    inside: (x, z) => x > 57 && x < 76 && z > -40 && z < 40,
    spot: [X - 6, -30, 'Sauter à ski', 'S’élancer'],
    settings: [['tremplin', 'Tremplin', HILLS, 1], ['vent', 'Vent', WINDS], ['essais', 'Essais', TRIES, 2], ['rival', 'Rival', RIVALS, 1], ['couleur', 'Skis', COLOURS, 1]],
    defis: [jump],
  }));
}
