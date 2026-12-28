// Le patinage : on glisse sur la patinoire, on passe sur les étoiles et on enchaîne les figures
// (A pirouette, X saut, Y arabesque). À deux, la même figure côte à côte vaut bien davantage.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, put, group } from '../park/kit.js';
import { O, clamp, COLOURS, activity, cue, mount } from './commun.js';

const R = { x: -21, z: -3, rx: 15, rz: 11 };
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120]];
const STARS = [['3 étoiles', 3], ['5 étoiles', 5], ['8 étoiles', 8], ['12 étoiles', 12], ['16 étoiles', 16]];
const ICE = [['Glace lisse', { speed: 8, grip: 2 }], ['Glace rapide', { speed: 11, grip: 1.2 }], ['Glace miroir', { speed: 9, grip: 0.8 }], ['Glace givrée', { speed: 7, grip: 3.2 }], ['Glace tranquille', { speed: 5.5, grip: 2.6 }]];
const CROWDS = [['Personne', 0], ['Quelques curieux', 4], ['Un petit public', 8], ['Une foule', 14], ['Tout le parc', 22]];
const MOVES = { a: ['Pirouette', 0.8, 2], x: ['Saut', 0.7, 3], y: ['Arabesque', 1.1, 2] };

const SHIRTS = ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffc531', '#7c5cd6'];

export function patin(ctx) {
  const set = {};
  // Le public, assis sur les gradins côté montagne.
  const audience = group(ctx.moving);
  let fans = [];
  const gather = (n) => {
    audience.clear();
    fans = Array.from({ length: n }, (_, i) => {
      const row = i % 3, col = Math.floor(i / 3);
      // On remplit à partir du milieu.
      const x = R.x + (col % 2 ? -1 : 1) * Math.ceil(col / 2) * 2.2 + (row - 1) * 0.35;
      const g = group(audience, O.x + x, 0.44 + row * 0.42, O.z + R.z - R.rz - 2.3 - row * 0.92);
      const rider = new Passenger();
      rider.sitOn(g, { age: i % 3 ? 'adulte' : 'enfant', shirt: SHIRTS[i % 5], pants: '#31456b', cap: i % 2 === 0, capColor: SHIRTS[(i + 2) % 5] }, 'car');
      return rider;
    });
    applyStyle(audience);
    fans.forEach((f) => f.update(0));
  };

  const star = () => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.22 : 0.5;
      shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
    }
    return new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: '#ffc531' }));
  };
  const skates = (color) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      put(g, box(0.16, 0.12, 0.34, 0.04), paint(color, { rough: 0.35 }), [s * 0.14, 0.1, 0.04]);
      put(g, box(0.02, 0.05, 0.4), paint('#cfd6e2', { metal: 0.9, rough: 0.2 }), [s * 0.14, 0.02, 0.04]);
    }
    return g;
  };
  const inside = (x, z, m = 0.9) => ((x - R.x) / (R.rx - m)) ** 2 + ((z - R.z) / (R.rz - m)) ** 2;
  const place = (run, k) => {
    const x = R.x + (run.rand(-0.75, 0.75)) * R.rx, z = R.z + run.rand(-0.65, 0.65) * R.rz;
    k.position.set(O.x + x, 0.8, O.z + z);
  };

  const program = {
    id: 'patinage', name: 'Le programme libre', kind: 'monde', verb: 'Pirouette', team: true, freeze: true,
    buttons: [{ key: 'a', label: 'Pirouette' }, { key: 'x', label: 'Saut' }, { key: 'y', label: 'Arabesque' }],
    rule: 'Attrapez les étoiles et variez les figures !',
    result: (run) => `Note : ${run.score} points`,
    start(run) {
      const players = run.match?.players ?? [run.p];
      const ice = set.opt('glace'), color = set.opt('couleur');
      const root = new THREE.Group();
      ctx.moving.add(root);
      run.s = { root, ice, left: set.opt('duree'), last: null, said: null };
      run.s.skaters = players.map((player, i) => {
        const ride = mount(ctx, run, skates(color), { player, pose: 'patin', seat: [0, 0.16, 0], cam: [12, 0.62], fixed: 0 });
        const x = R.x + (players.length > 1 ? (i ? 2 : -2) : 0), z = R.z + 6;
        ride.place(O.x + x, 0, O.z + z, Math.PI, 0);
        return { ride, x, z, vx: 0, vz: 0, heading: Math.PI, move: null };
      });
      run.s.stars = Array.from({ length: set.opt('etoiles') }, () => {
        const k = star();
        place(run, k);
        root.add(k);
        return k;
      });
    },
    action: (run, cam, p) => figure(run, p, 'a'),
    button: (run, key, p) => figure(run, p, key),
    update(run, dt) {
      const s = run.s;
      s.left -= dt;
      for (const k of s.skaters) {
        const steer = k.ride.steer(), rider = k.ride.rider;
        const keep = Math.exp(-s.ice.grip * dt);
        k.vx = steer.x * s.ice.speed + (k.vx - steer.x * s.ice.speed) * keep;
        k.vz = -steer.y * s.ice.speed + (k.vz + steer.y * s.ice.speed) * keep;
        k.x += k.vx * dt;
        k.z += k.vz * dt;
        // La bordure renvoie doucement vers le milieu.
        const d = inside(k.x, k.z);
        if (d > 1) {
          const f = 1 / Math.sqrt(d);
          k.x = R.x + (k.x - R.x) * f;
          k.z = R.z + (k.z - R.z) * f;
          k.vx *= -0.4;
          k.vz *= -0.4;
        }
        const speed = Math.hypot(k.vx, k.vz);
        if (speed > 0.6) k.heading = Math.atan2(k.vx, k.vz);
        let turn = 0, lift = 0, lean = 0;
        if (k.move) {
          k.move.t += dt / MOVES[k.move.key][1];
          const t = Math.min(1, k.move.t);
          if (k.move.key === 'a') turn = t * Math.PI * 6;
          else if (k.move.key === 'x') {
            lift = Math.sin(Math.PI * t) * 1.3;
            turn = t * Math.PI * 2;
          } else lean = Math.sin(Math.PI * t) * 0.55;
          if (k.move.t >= 1) k.move = null;
        }
        rider.pose = k.move?.key === 'x' ? 'tuck' : k.move?.key === 'y' ? 'vol' : 'patin';
        rider.speed = speed;
        rider.group.rotation.set(lean, 0, 0);
        k.ride.thing.rotation.z = 0;
        k.ride.place(O.x + k.x, lift, O.z + k.z, k.heading + turn, run.time);
        for (const st of s.stars) {
          if (Math.hypot(st.position.x - O.x - k.x, st.position.z - O.z - k.z) > 1) continue;
          run.score++;
          sound.note(10 + (run.score % 8), 0.1);
          ctx.confetti.burst(st.position.clone(), 18, 2.5, 0.35);
          place(run, st);
        }
      }
      s.stars.forEach((st, i) => {
        st.rotation.y = run.time * 2 + i;
        st.position.y = 0.8 + Math.sin(run.time * 3 + i) * 0.12;
      });
      for (const [i, f] of fans.entries()) {
        if (s.said && i % 2 === 0) f.armsUp = run.time + 0.2;
        f.update(run.time);
      }
      if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
      cue(run, s.said?.[0] ?? '');
      run.stage.querySelector('.consigne').hidden = !s.said;
      run.status(`Note : ${run.score}`, `${Math.max(0, Math.ceil(s.left))} s`);
      if (s.left <= 0) {
        for (const k of s.skaters) k.ride.rider.armsUp = run.time + 2;
        sound.cheer?.();
        run.end(true, 'Bravo, quel programme !');
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      for (const [i, k] of s.skaters.entries()) {
        k.ride.rider.group.rotation.set(0, 0, 0);
        k.ride.release([R.x + (s.skaters.length > 1 ? (i ? 1.5 : -1.5) : 0), R.z + R.rz + 1.5]);
      }
      s.root.removeFromParent();
    },
  };
  function figure(run, p, key) {
    const s = run.s, i = Math.max(0, s.skaters.findIndex((k) => k.ride.player === p)), me = s.skaters[i];
    if (me.move) return;
    me.move = { key, t: 0 };
    const [name, , value] = MOVES[key];
    // La même figure que la précédente rapporte moins.
    let gain = me.last === key ? 1 : value, text = `${name} : +${gain}`;
    const other = s.skaters.find((k) => k !== me);
    if (other?.move?.key === key && Math.hypot(other.x - me.x, other.z - me.z) < 3.5) {
      gain += 5;
      text = `${name} à deux : +${gain} !`;
    }
    me.last = key;
    run.score += gain;
    s.said = [text, 1];
    sound.note(key === 'x' ? 14 : key === 'a' ? 11 : 8, 0.14);
  }
  gather(CROWDS[2][1]);

  // La patinoire est ouverte au public : des patineurs tournent, chacun à son allure. Pendant un
  // programme, ils se rangent le long de la bordure ; ils s'écartent aussi de qui marche sur la glace.
  const public_ = Array.from({ length: 12 }, (_, i) => {
    const g = skates(SHIRTS[i % 5]);
    ctx.moving.add(g);
    const rider = new Passenger();
    rider.sitOn(g, { age: i % 4 === 3 ? 'enfant' : 'adulte', shirt: SHIRTS[(i * 2) % 5], pants: ['#31456b', '#23304e', '#4a3b5c'][i % 3], cap: i % 3 !== 0, capColor: SHIRTS[(i + 1) % 5] }, 'patin');
    rider.group.position.y = 0.16;
    applyStyle(g);
    return { g, rider, a: (i / 12) * Math.PI * 2 + (i % 3) * 0.2, lane: 0.42 + (i % 5) * 0.11, r: 0.42 + (i % 5) * 0.11, speed: 2 + (i % 5) * 0.5, hop: 0 };
  });
  ctx.updaters.push((dt, time, walkers) => {
    const near = walkers.some((w) => Math.hypot(w.pos.x - O.x - R.x, w.pos.z - O.z - R.z) < 80);
    const busy = [...(ctx.park.croix?.defis.runs.values() ?? [])].some((run) => run.host.id === 'hiver-patin' && !run.over);
    for (const [i, k] of public_.entries()) {
      k.g.visible = near;
      if (!near) continue;
      let want = busy ? 0.95 : k.lane + Math.sin(time * 0.35 + i * 2.1) * 0.06;
      const px = R.x + Math.cos(k.a) * R.rx * k.r, pz = R.z + Math.sin(k.a) * R.rz * k.r;
      const other = walkers.find((w) => !w.away && Math.hypot(w.pos.x - O.x - px, w.pos.z - O.z - pz) < 2);
      if (other) want = k.lane > 0.62 ? k.lane - 0.3 : k.lane + 0.3;
      k.r += clamp(want - k.r, -0.35 * dt, 0.35 * dt);
      const radius = Math.hypot(Math.sin(k.a) * R.rx, Math.cos(k.a) * R.rz) * k.r;
      k.a += (k.speed * (busy ? 0.5 : 1) * dt) / Math.max(3, radius);
      const x = R.x + Math.cos(k.a) * R.rx * k.r, z = R.z + Math.sin(k.a) * R.rz * k.r;
      k.g.position.set(O.x + x, 0.04, O.z + z);
      k.g.rotation.y = Math.atan2(-Math.sin(k.a) * R.rx, Math.cos(k.a) * R.rz);
      // Les plus à l'aise tentent une petite pirouette de temps en temps.
      k.hop -= dt;
      if (k.hop < -9 - i && i % 4 === 1 && !busy) k.hop = 1;
      if (k.hop > 0) k.g.rotation.y += (1 - k.hop) * Math.PI * 2;
      k.rider.speed = k.speed;
      k.rider.pose = busy ? 'idle' : 'patin';
      k.rider.update(time + i);
    }
  });
  Object.assign(set, activity(ctx, {
    id: 'patin', name: 'Le patinage',
    inside: (x, z) => inside(x, z, -1.6) < 1,
    spot: [R.x, R.z + R.rz + 1.4, 'Chausser les patins', 'Patiner'],
    settings: [['duree', 'Durée', TIMES, 1], ['etoiles', 'Étoiles', STARS, 2], ['glace', 'Glace', ICE], ['public', 'Public', CROWDS, 2], ['couleur', 'Patins', COLOURS, 4]],
    onSet: (key, value) => key === 'public' && gather(value),
    defis: [program],
  }));
}
