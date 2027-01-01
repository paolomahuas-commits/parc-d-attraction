// Le patinage : on glisse sur la patinoire, on passe sur les étoiles et on enchaîne neuf figures
// (A pirouettes, X sauts, Y équilibres). À deux, la même figure côte à côte vaut bien davantage.
// Cinq défis, et une glace ouverte au public : voir patineurs.js.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, put, group } from '../park/kit.js';
import { O, chrono, COLOURS, activity, cue, mount } from './commun.js';
import { Patineurs, lace, FIGURES, AFFLUENCE, dance } from './patineurs.js';

const R = { x: -21, z: -3, rx: 15, rz: 11 };
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120]];
const STARS = [['3 étoiles', 3], ['5 étoiles', 5], ['8 étoiles', 8], ['12 étoiles', 12], ['16 étoiles', 16]];
const ICE = [['Glace lisse', { speed: 8, grip: 2 }], ['Glace rapide', { speed: 11, grip: 1.2 }], ['Glace miroir', { speed: 9, grip: 0.8 }], ['Glace givrée', { speed: 7, grip: 3.2 }], ['Glace tranquille', { speed: 5.5, grip: 2.6 }]];
const CROWDS = [['Personne', 0], ['Quelques curieux', 4], ['Un petit public', 8], ['Une foule', 14], ['Tout le parc', 22]];
// Chaque bouton a sa famille de figures : on passe de l'une à l'autre à chaque appui.
const FAMILIES = { a: ['pirouette', 'etoile', 'assise'], x: ['saut', 'double', 'ecart'], y: ['arabesque', 'aigle', 'fusee'] };
const KEYS = [{ key: 'a', label: 'Pirouettes' }, { key: 'x', label: 'Sauts' }, { key: 'y', label: 'Équilibres' }];
const FAMILY = { a: 'Pirouette', x: 'Saut', y: 'Équilibre' };

const pick = (list) => list[Math.floor(Math.random() * list.length)];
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
  const inside = (x, z, m = 0.9) => ((x - R.x) / (R.rx - m)) ** 2 + ((z - R.z) / (R.rz - m)) ** 2;
  const place = (run, k) => {
    const x = R.x + (run.rand(-0.75, 0.75)) * R.rx, z = R.z + run.rand(-0.65, 0.65) * R.rz;
    k.position.set(O.x + x, 0.8, O.z + z);
  };

  const people = new Patineurs(ctx, R);

  // ---------- Ce que tous les défis partagent : chausser, glisser, faire des figures ----------
  function begin(run, { crowded = false } = {}) {
    const players = run.match?.players ?? [run.p], root = new THREE.Group();
    ctx.moving.add(root);
    run.s = { root, ice: set.opt('glace'), left: set.opt('duree'), said: null, stars: [], crowded, people, seen: new Set() };
    run.s.skaters = players.map((player, i) => {
      const ride = mount(ctx, run, new THREE.Group(), { player, pose: 'patin', seat: [0, 0.07, 0], cam: [12, 0.62], fixed: 0 });
      lace(ride.rider.body, set.opt('couleur'));
      const x = R.x + (players.length > 1 ? (i ? 2 : -2) : 0), z = R.z + 2;
      ride.place(O.x + x, 0, O.z + z, Math.PI, 0);
      return { ride, x, z, vx: 0, vz: 0, heading: Math.PI, move: null, n: { a: 0, x: 0, y: 0 }, last: null };
    });
  }
  const stars = (run, n) => {
    run.s.stars = Array.from({ length: n }, () => {
      const k = star();
      place(run, k);
      run.s.root.add(k);
      return k;
    });
  };
  const tell = (run, text, time = 1.1) => { run.s.said = [text, time]; };
  function glide(run, dt, { took } = {}) {
    const s = run.s;
    for (const k of s.skaters) {
      const steer = k.ride.steer(), rider = k.ride.rider, keep = Math.exp(-s.ice.grip * dt), stop = k.stun > 0 ? 0 : 1;
      k.stun = Math.max(0, (k.stun ?? 0) - dt);
      k.vx = steer.x * s.ice.speed * stop + (k.vx - steer.x * s.ice.speed * stop) * keep;
      k.vz = -steer.y * s.ice.speed * stop + (k.vz + steer.y * s.ice.speed * stop) * keep;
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
      rider.pose = 'patin';
      rider.speed = speed;
      k.ride.place(O.x + k.x, 0, O.z + k.z, k.heading, run.time);
      if (k.move) {
        k.move.t += dt;
        const f = dance(rider.body, k.move.id, k.move.t);
        k.ride.thing.position.y = f.lift;
        k.ride.thing.rotation.y = k.heading + f.turn;
        if (f.over) k.move = null;
      }
      for (const st of s.stars) {
        if (!st.visible || Math.hypot(st.position.x - O.x - k.x, st.position.z - O.z - k.z) > 1) continue;
        run.score++;
        sound.note(10 + (run.score % 8), 0.1);
        ctx.confetti.burst(st.position.clone(), 18, 2.5, 0.35);
        place(run, st);
        took?.();
      }
    }
    s.stars.forEach((st, i) => {
      st.rotation.y = run.time * 2 + i;
      st.position.y = 0.8 + Math.sin(run.time * 3 + i) * 0.12;
    });
    if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
    cue(run, s.said?.[0] ?? s.order ?? '');
    run.stage.querySelector('.consigne').hidden = !(s.said || s.order);
  }
  // Le public des gradins fait la vague.
  const ola = () => fans.forEach((f, i) => (f.wait = Math.floor(i / 3) * 0.12 + 0.01));
  const finish = (run, won, text) => {
    for (const k of run.s.skaters) k.ride.rider.armsUp = run.time + 2;
    if (won) (sound.cheer?.(), people.applaud(run.s.skaters[0].x, run.s.skaters[0].z, 30), ola());
    run.end(won, text);
  };
  const leave = (run) => {
    const s = run.s;
    if (!s) return;
    for (const [i, k] of s.skaters.entries()) {
      k.ride.rider.group.rotation.set(0, 0, 0);
      k.ride.release([R.x + (s.skaters.length > 1 ? (i ? 1.5 : -1.5) : 0), R.z + R.rz + 1.5]);
    }
    s.master?.g.removeFromParent();
    s.root.removeFromParent();
    if (people.all.length !== set.opt('affluence')) people.fill(set.opt('affluence'));
  };
  const skaterOf = (run, p) => run.s.skaters.find((k) => k.ride.player === p) ?? run.s.skaters[0];
  // Lance la figure suivante de la famille ; rend son nom court, ou rien si l'on est déjà occupé.
  const perform = (run, p, key) => {
    const me = skaterOf(run, p);
    if (me.move || me.stun > 0) return null;
    const id = FAMILIES[key][me.n[key]++ % 3];
    me.move = { id, t: 0, key };
    sound.note(key === 'x' ? 14 : key === 'a' ? 11 : 8, 0.14);
    return id;
  };
  const common = { kind: 'monde', team: true, freeze: true, buttons: KEYS, verb: 'Pirouettes', stop: leave };

  function figure(run, p, key) {
    const s = run.s, me = skaterOf(run, p), id = perform(run, p, key);
    if (!id) return;
    const { name, points } = FIGURES[id];
    // La même famille que la précédente rapporte moins ; une figure jamais faite, davantage.
    let gain = me.last === key ? 1 : points, text = name;
    if (!s.seen.has(id)) (s.seen.add(id), gain += 2);
    const other = s.skaters.find((k) => k !== me);
    if (other?.move?.key === key && Math.hypot(other.x - me.x, other.z - me.z) < 3.5) {
      gain += 5;
      text = `${name} à deux`;
    }
    me.last = key;
    run.score += gain;
    tell(run, `${text} : +${gain}`);
    if (points > 3 || gain > 5) (people.applaud(me.x, me.z), ola());
  }
  const program = {
    ...common, id: 'patinage', name: 'Le programme libre',
    rule: 'Attrapez les étoiles et enchaînez les neuf figures sans répéter la même famille !',
    result: (run) => `Note : ${run.score} points`,
    start(run) { begin(run); stars(run, set.opt('etoiles')); },
    action: (run, cam, p) => figure(run, p, 'a'),
    button: (run, key, p) => figure(run, p, key),
    update(run, dt) {
      run.s.left -= dt;
      glide(run, dt);
      run.status(`Note : ${run.score}`, `${Math.max(0, Math.ceil(run.s.left))} s`);
      if (run.s.left <= 0) finish(run, true, `Bravo, quel programme ! ${run.s.seen.size} figure${run.s.seen.size > 1 ? 's' : ''} sur 9.`);
    },
  };

  // Un maître patine au milieu : il montre une figure, vous la refaites.
  const answer = (run, p, key) => {
    const s = run.s, id = perform(run, p, key);
    if (!id || !s.want) return;
    const right = key === s.want;
    s.want = s.order = null;
    s.wait = 1.5;
    s.round++;
    if (right) (run.score++, tell(run, 'Parfait !', 0.9), people.applaud(R.x, R.z, 30));
    else (run.flash?.(), sound.boing?.(), tell(run, 'Ce n’était pas celle-là.', 0.9));
  };
  const master = {
    ...common, id: 'patin-maitre', name: 'Suivez le maître',
    rule: 'Le maître montre une figure : refaites la même famille avant la fin du temps. Dix figures, de plus en plus vite.',
    result: (run) => `Figures réussies : ${run.score} sur 10`,
    start(run) {
      begin(run);
      const g = new THREE.Group(), rider = new Passenger();
      ctx.moving.add(g);
      rider.sitOn(g, { age: 'adulte', shirt: '#22243a', pants: '#22243a', cap: false }, 'patin');
      rider.group.position.y = 0.07;
      lace(rider.body, '#ffc531');
      applyStyle(g);
      Object.assign(run.s, { master: { g, rider, fig: null }, wait: 1.5, round: 0 });
    },
    action: (run, cam, p) => answer(run, p, 'a'),
    button: (run, key, p) => answer(run, p, key),
    update(run, dt) {
      const s = run.s, m = s.master;
      glide(run, dt);
      m.rider.pose = 'patin';
      m.rider.speed = 1.5;
      m.rider.upright(run.time);
      let turn = 0, lift = 0;
      if (m.fig) {
        m.fig.t += dt;
        const f = dance(m.rider.body, m.fig.id, m.fig.t);
        turn = f.turn;
        lift = f.lift;
        if (f.over) m.fig = null;
      }
      m.g.position.set(O.x + R.x + Math.sin(run.time * 0.5) * 2.4, 0.04 + lift, O.z + R.z - 3 + Math.sin(run.time) * 0.9);
      m.g.rotation.y = turn;
      if (s.want) {
        if ((s.time -= dt) <= 0) {
          s.want = s.order = null;
          s.round++;
          s.wait = 1.3;
          tell(run, 'Trop tard !', 0.9);
        }
      } else if ((s.wait -= dt) <= 0) {
        if (s.round >= 10) return finish(run, run.score >= 6, run.score >= 6 ? 'Le maître vous salue !' : 'Le maître vous attend pour une autre leçon.');
        s.want = pick(Object.keys(FAMILIES));
        m.fig = { id: pick(FAMILIES[s.want]), t: 0 };
        s.time = 3.4 - s.round * 0.17;
        s.order = `${FAMILY[s.want]} !`;
        sound.tone(620, 0.12, { type: 'square', gain: 0.06 });
      }
      run.status(`${run.score} / 10`, `Figure ${Math.min(10, s.round + 1)}`);
    },
  };

  // Les débutants tombent : on va vite les relever.
  const rescue = {
    ...common, id: 'patin-debout', name: 'Tous debout !', verb: 'Tendre la main',
    buttons: [{ key: 'a', label: 'Tendre la main' }, { key: 'x', label: 'Sauts' }, { key: 'y', label: 'Équilibres' }],
    rule: 'Les patineurs tombent comme des quilles. Approchez-vous et tendez la main (A) pour les relever.',
    result: (run) => `Patineurs relevés : ${run.score}`,
    start(run) {
      if (people.all.length < 14) people.fill(14);
      begin(run, { crowded: true });
      Object.assign(run.s, { next: 1, goal: Math.round(run.s.left / 6) });
    },
    action(run, cam, p) {
      const me = skaterOf(run, p), k = people.fallen(me.x, me.z);
      if (!k) return tell(run, 'Personne à relever ici.', 0.7);
      people.help(k);
      run.score++;
      sound.note(9 + (run.score % 8), 0.14);
      ctx.confetti.burst(new THREE.Vector3(O.x + k.x, 1.2, O.z + k.z), 14, 2.4, 0.3);
    },
    button: (run, key, p) => key !== 'a' && perform(run, p, key),
    update(run, dt) {
      const s = run.s;
      s.left -= dt;
      if ((s.next -= dt) <= 0) {
        s.next = Math.max(1.1, 2.6 - run.score * 0.08);
        const k = pick(people.all.filter((o) => !o.fall && o.kind !== 'chenille'));
        if (k) (people.tumble(k), k.fall = 9);
      }
      glide(run, dt);
      run.status(`${run.score} / ${s.goal}`, `${Math.max(0, Math.ceil(s.left))} s`);
      if (s.left <= 0) finish(run, run.score >= s.goal, run.score >= s.goal ? 'Tout le monde est debout, merci !' : 'Il en restait à relever.');
    },
  };

  // Les étoiles sur une glace bondée : trois contacts, et c'est fini.
  const weave = {
    ...common, id: 'patin-faufile', name: 'Sans toucher personne',
    rule: 'Attrapez dix étoiles au milieu de la foule. Trois contacts et la partie s’arrête.',
    result: (run) => `Étoiles : ${run.score}`,
    start(run) {
      if (people.all.length < 22) people.fill(22);
      begin(run, { crowded: true });
      stars(run, 4);
      Object.assign(run.s, { lives: 3, from: people.bumps ?? 0 });
    },
    action: (run, cam, p) => perform(run, p, 'a'),
    button: (run, key, p) => perform(run, p, key),
    update(run, dt) {
      const s = run.s;
      glide(run, dt);
      const hits = (people.bumps ?? 0) - s.from;
      if (hits > 3 - s.lives) {
        s.lives = Math.max(0, 3 - hits);
        run.flash?.();
        tell(run, s.lives ? `Contact ! Encore ${s.lives} chance${s.lives > 1 ? 's' : ''}.` : 'Contact !');
      }
      run.status(`${run.score} / 10`, `Chances : ${s.lives}`);
      if (run.score >= 10) finish(run, true, `Dix étoiles en ${chrono(run.time)}, quelle adresse !`);
      else if (s.lives <= 0) finish(run, false, 'Trois contacts : la glace était bondée !');
    },
  };

  // Trois tours de piste contre la montre, autour du cercle bleu.
  const laps = {
    ...common, id: 'patin-tours', name: 'Trois tours de piste',
    rule: 'Faites trois fois le tour de la patinoire, le plus vite possible, sans couper par le milieu.',
    result: (run) => `Temps : ${chrono(run.best ?? run.time)}`,
    start(run) {
      begin(run, { crowded: true });
      for (const k of run.s.skaters) (k.a = Math.atan2(k.z - R.z, k.x - R.x), k.total = 0);
    },
    action: (run, cam, p) => perform(run, p, 'a'),
    button: (run, key, p) => perform(run, p, key),
    update(run, dt) {
      const s = run.s;
      glide(run, dt);
      for (const k of s.skaters) {
        const a = Math.atan2(k.z - R.z, k.x - R.x), wide = ((k.x - R.x) / R.rx) ** 2 + ((k.z - R.z) / R.rz) ** 2 > 0.2;
        if (wide) k.total += Math.atan2(Math.sin(a - k.a), Math.cos(a - k.a));
        k.a = a;
      }
      const done = Math.max(...s.skaters.map((k) => Math.abs(k.total))) / (Math.PI * 2);
      run.status(`Tour ${Math.min(3, Math.floor(done) + 1)} / 3`, chrono(run.time));
      if (done >= 3) {
        run.best = run.time;
        finish(run, true, `Trois tours en ${chrono(run.time)} !`);
      } else if (run.time > 120) finish(run, false, 'La patinoire va fermer !');
    },
  };

  gather(CROWDS[3][1]);

  // ---------- La glace ouverte au public ----------
  people.fill(AFFLUENCE[2][1]);
  const runs = () => [...(ctx.park.croix?.defis.runs.values() ?? [])].filter((run) => run.host.id === 'hiver-patin' && !run.over);
  ctx.updaters.push((dt, time, walkers) => {
    const run = runs()[0];
    people.update(dt, time, walkers, { busy: Boolean(run), crowded: run?.s?.crowded });
    for (const f of fans) {
      if (f.wait > 0 && (f.wait -= dt) <= 0) f.armsUp = time + 0.7;
      if (walkers.some((w) => Math.hypot(w.pos.x - O.x - R.x, w.pos.z - O.z - R.z) < 45)) f.update(time);
    }
    // À pied sur la glace, on patine pour de bon : une jambe après l'autre, les bras ouverts.
    for (const w of walkers) {
      const on = !w.away && w.pos.y < 0.3 && inside(w.pos.x - O.x, w.pos.z - O.z, -0.2) < 1;
      if (on && !w.hero.extraPose) {
        w.skating = (h) => {
          if (w.hero.act || w.hero.fall) return;
          const v = Math.min(8, w.speed ?? 0), t = (w.glideStep = (w.glideStep ?? 0) + v * 0.02), k = Math.sin(t * 2.4) * Math.min(1, v / 2);
          h.posture(0.84, 0, 0.14, 0, k * 0.1);
          for (let i = 0; i < 2; i++) {
            const side = i ? 1 : -1, out = Math.max(0, k * side);
            h.foot(i, side * (0.13 + out * 0.3), 0.03 + out * 0.08, -out * 0.3, 0.1 + out * 0.5);
            h.hand(i, side * (0.5 + out * 0.15), 1.02, 0.1 - k * side * 0.2);
          }
          if (people.partners.has(w)) h.hand(1, 0.42, 0.92, 0.04);
        };
        w.hero.extraPose = w.skating;
        w.unlace = lace(w.hero.rider, set.opt('couleur'));
      } else if (!on && w.skating) {
        if (w.hero.extraPose === w.skating) w.hero.extraPose = null;
        w.skating = null;
        w.unlace?.();
      }
    }
  });

  // Les deux gestes du lieu : une figure (ou une main tendue), et patiner avec quelqu'un.
  let turnOf = 0;
  const gestes = (p) => {
    const w = p.walk, x = w.pos.x - O.x, z = w.pos.z - O.z, fallen = people.fallen(x, z), held = people.partners.has(w);
    return {
      up: fallen ? { label: 'Tendre la main', run: () => people.help(fallen) } : { label: 'Figure', run: () => {
        const id = Object.keys(FIGURES)[turnOf++ % 9], f = FIGURES[id];
        if (w.hero.act || w.hero.fall) return;
        w.hero.emote({ id: 'glace', name: f.name, time: f.time, points: 0, duo: { pose: (h, s, a) => {
          const m = dance(h, id, a.t);
          s.move.ry = m.turn;
          s.move.dy = m.lift;
        } } });
        const k = people.partners.get(w);
        if (k) k.fig = { id, t: 0 };
        ctx.toast(p.guest, `${f.name}.`);
        people.applaud(x, z);
      } },
      down: { label: held ? 'Lâcher la main' : 'Patiner à deux', run: () => {
        if (!people.invite(w) && !held) ctx.toast(p.guest, 'Approchez-vous d’un patineur.');
      } },
    };
  };
  Object.assign(set, activity(ctx, {
    id: 'patin', name: 'Le patinage',
    inside: (x, z) => inside(x, z, -1.6) < 1,
    spot: [R.x, R.z + R.rz + 1.4, 'Chausser les patins', 'Patiner'],
    settings: [['affluence', 'Monde sur la glace', AFFLUENCE, 2], ['duree', 'Durée', TIMES, 1], ['etoiles', 'Étoiles', STARS, 2], ['glace', 'Glace', ICE], ['public', 'Gradins', CROWDS, 3], ['couleur', 'Patins', COLOURS, 4]],
    gestes,
    onSet: (key, value) => {
      if (key === 'public') gather(value);
      if (key === 'affluence') people.fill(value);
    },
    defis: [program, master, rescue, weave, laps],
  }));
}
