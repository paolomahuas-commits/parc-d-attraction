// Le volley de plage. Sans jouer, quatre vacanciers s'échangent la balle. Quand on joue, un rond sur
// le sable montre où elle va retomber : on court dedans, et quand il devient vert on choisit son geste.
// A : une passe haute à son coéquipier (la manchette). X : on envoie en face. Y : on smashe.
// Le stick tenu à gauche ou à droite au moment de frapper vise ce côté.
// Seul, un vacancier fait équipe avec vous ; à deux, les deux joueurs font équipe.
import { THREE } from '../core.js';
import { FETE } from '../layout.js';
import { everyone } from '../park/crowd.js';
import { actor, spot, paint, box, cyl, ball, ring, put, group, white } from './outils.js';
import { sound } from '../audio.js';

export const COURT = { x: FETE.plage.x - 7, z: FETE.plage.z + 36.5, half: 3.6, deep: 4.4 };

const POINTS = [3, 5, 7, 11, 15];
const SPEEDS = [['Très lent', 2.7], ['Lent', 2.25], ['Normal', 1.85], ['Rapide', 1.5], ['Très rapide', 1.2]];
// Chance que les adversaires renvoient la balle.
const LEVELS = [['Tout doux', 0.45], ['Débutants', 0.6], ['Normaux', 0.73], ['Forts', 0.85], ['Champions', 0.93]];
const BALLS = [['Ballon de plage', ['#e2475f', '#fff7ef', '#3f7fd8']], ['Ballon de volley', ['#ffd23f', '#2b5fc4', '#ffd23f']], ['Ballon doré', ['#ffc531', '#ffe58a', '#ffc531']], ['Pastèque', ['#2f9a4a', '#8fd06a', '#2f9a4a']], ['Ballon de foot', ['#fff7ef', '#2a2740', '#fff7ef']]];
// Jusqu'où l'on peut être du point de chute et renvoyer quand même.
const HELPS = [['Très grand rond', 2.1], ['Grand rond', 1.7], ['Rond moyen', 1.35], ['Petit rond', 1.05], ['Minuscule', 0.8]];
// Ce que fait le coéquipier vacancier quand on lui passe la balle.
const MATES = [['Il frappe en face', 'frappe'], ['Il smashe', 'smash'], ['Il vous la remet', 'remise'], ['Il amortit', 'amorti'], ['Il décide', 'libre']];
const CHEERS = ['Belle balle !', 'Bien joué !', 'Quel renvoi !', 'Superbe !'];

export function volleyball(ctx) {
  const { x: cx, z: cz, half, deep } = COURT;
  const chosen = { points: 1, speed: 1, level: 1, ball: 0, help: 1, mate: 0 };
  const still = ctx.still;

  // Les lignes, les poteaux et le filet.
  const line = (w, d, x, z) => put(still, box(w, 0.02, d), white(), [x, 0.075, z]);
  for (const s of [-1, 1]) {
    line(half * 2, 0.1, cx, cz + s * deep);
    line(0.1, deep * 2, cx + s * half, cz);
    put(still, cyl(0.07, 0.09, 2.45, 10), white(), [cx + s * (half + 0.25), 1.22, cz]);
    ctx.solids.push({ x: cx + s * (half + 0.25), z: cz, r: 0.2 });
  }
  const net = half * 2 + 0.5;
  for (let i = 0; i < 6; i++) put(still, box(net, i === 5 ? 0.09 : 0.016, 0.016), i === 5 ? paint('#e2475f') : white(), [cx, 1.5 + i * 0.14, cz]);
  for (let i = 0; i <= 30; i++) put(still, box(0.016, 0.72, 0.016), white(), [cx - net / 2 + (i * net) / 30, 1.86, cz]);

  // La balle, en trois tranches que l'on repeint selon le choix.
  const flying = group(ctx.moving, cx, 2, cz);
  const skins = [0, 1, 2].map((k) => new THREE.MeshStandardMaterial({ roughness: 0.4 }));
  for (let i = 0; i < 6; i++) flying.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 10, (i / 6) * Math.PI * 2, Math.PI / 3), skins[i % 3]));
  const paintBall = () => BALLS[chosen.ball][1].forEach((c, k) => skins[k].color.set(c));
  paintBall();

  // Le rond qui annonce la chute, et l'ombre qui suit la balle.
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.95, depthWrite: false }));
  const shade = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3a2a1a', transparent: true, opacity: 0.35, depthWrite: false }));
  mark.visible = false;
  ctx.moving.add(mark, shade);

  // Quatre joueurs : deux de chaque côté. Ceux du côté du sable laissent la place à qui veut jouer.
  const players = [[-1.7, -2.4], [1.7, -2.6], [-1.7, 2.4], [1.7, 2.6]].map(([dx, dz]) => {
    const v = actor(ctx.moving, cx + dx, cz + dz, dz < 0 ? 0 : Math.PI, 1);
    const i = everyone.indexOf(v);
    if (i >= 0) everyone.splice(i, 1);
    return { v, home: { x: cx + dx, z: cz + dz }, at: { x: cx + dx, z: cz + dz }, side: dz < 0 ? -1 : 1, hit: 0 };
  });

  let match = null; // la partie en cours ; sinon, les vacanciers jouent entre eux
  const rally = { from: { x: players[0].home.x, z: players[0].home.z }, to: { x: players[2].home.x, z: players[2].home.z }, k: 0, dur: 1.3, high: 1.7, catcher: players[2] };

  // « end » : la hauteur à laquelle la balle arrive (les bras d'en face, ou presque le sable pour nous).
  const fly = (from, to, dur, high, end = 2) => Object.assign(rally, { from: { ...from }, to: { ...to }, k: 0, dur, high, end });
  const spotIn = (side, spread = 1) => ({ x: cx + (Math.random() - 0.5) * (half * 2 - 1.4) * spread, z: cz + side * (1.2 + Math.random() * (deep - 1.9) * spread) });
  const nearest = (side, at) => players.filter((p) => p.side === side && p.v.group.visible).sort((a, b) => Math.hypot(a.home.x - at.x, a.home.z - at.z) - Math.hypot(b.home.x - at.x, b.home.z - at.z))[0];

  const pace = () => SPEEDS[chosen.speed][1];
  const clampX = (x) => THREE.MathUtils.clamp(x, cx - half + 0.6, cx + half - 0.6);
  const clampZ = (z) => THREE.MathUtils.clamp(z, cz - deep + 0.5, cz - 0.9);

  // La balle part des adversaires vers le camp de ceux qui jouent.
  const serve = (from) => {
    const walkers = match.run.walkers;
    // Près d'un des joueurs, pour qu'il ait toujours le temps d'y courir.
    const who = walkers[match.turn++ % walkers.length].pos;
    const to = spotIn(-1);
    to.x = clampX(who.x + (to.x - cx) * 0.8);
    fly(from, to, pace(), 2.3, 0.9);
    Object.assign(match, { incoming: true, toMate: false, fault: false, touch: 0 });
    rally.catcher = null;
  };

  const point = (ours, text) => {
    const m = match;
    m.score[ours ? 0 : 1]++;
    Object.assign(m, { incoming: false, toMate: false, fault: false, touch: 0, pause: 1.4, message: text, until: 1.6 });
    if (ours) sound.star();
    else sound.tone(170, 0.3, { type: 'sawtooth', gain: 0.07, to: 100 });
  };

  const say = (text, seconds = 1) => {
    match.message = text;
    match.until = seconds;
  };

  // Vers chez eux. « power » : ce qui rend la balle plus dure à renvoyer ; « steer » : le côté visé.
  const attack = (from, kind, power, steer = 0) => {
    const to = spotIn(1);
    if (steer) to.x = cx + steer * (half - 0.7) + (Math.random() - 0.5) * 0.5;
    if (kind === 'amorti') to.z = cz + 0.9 + Math.random() * 0.5;
    const [time, high] = { frappe: [0.92, 2.2], smash: [0.6, 1.0], amorti: [1.05, 1.9] }[kind];
    fly(from, to, pace() * time, high);
    Object.assign(match, { incoming: false, toMate: false, smash: kind === 'smash', power });
    rally.catcher = nearest(1, to);
    ctx.effects.confetti.burst(new THREE.Vector3(from.x, 2.3, from.z), kind === 'smash' ? 40 : 14, 3, 0.4);
    sound.tone(kind === 'smash' ? 620 : 440, 0.12, { type: 'square', gain: 0.08, to: kind === 'smash' ? 900 : 520 });
  };

  // Un smash mal préparé : la balle meurt dans le filet.
  const intoNet = (from) => {
    fly(from, { x: from.x, z: cz - 0.2 }, 0.45, 0.6, 0.5);
    Object.assign(match, { incoming: false, toMate: false, fault: true });
    rally.catcher = null;
    sound.tone(200, 0.2, { type: 'triangle', gain: 0.08, to: 120 });
  };

  // Le coéquipier vacancier a reçu la passe.
  const mateTurn = () => {
    const m = match, from = rally.to;
    m.mate.hit = 0.35;
    const way = MATES[chosen.mate][1] === 'libre' ? ['frappe', 'remise', 'remise', 'smash', 'amorti'][Math.floor(Math.random() * 5)] : MATES[chosen.mate][1];
    if (way === 'remise' && m.touch < 2) {
      const who = m.run.walkers[0].pos;
      fly(from, { x: clampX(who.x + (Math.random() - 0.5) * 1.6), z: cz - 1.6 }, pace() * 1.3, 3, 0.9);
      Object.assign(m, { incoming: true, toMate: false, touch: m.touch + 1 });
      rally.catcher = null;
      sound.tone(360, 0.1, { type: 'square', gain: 0.06, to: 430 });
      say('Il vous la remet : Y pour smasher !', 1.1);
    } else if (way === 'smash') {
      say('Votre coéquipier smashe !');
      if (Math.random() < 0.1) intoNet(from);
      else attack(from, 'smash', 0.3);
    } else if (way === 'amorti') {
      say('Votre coéquipier amortit !');
      attack(from, 'amorti', 0.22);
    } else {
      say('Votre coéquipier frappe !');
      attack(from, 'frappe', 0.14);
    }
  };

  // Un geste du joueur : « a » passe, « x » envoie en face, « y » smashe.
  const hit = (run, key, p) => {
    if (!match?.incoming) return;
    const m = match, left = (1 - rally.k) * rally.dur, reach = HELPS[chosen.help][1];
    // À deux, c'est le plus proche du point de chute qui touche la balle.
    const away = (w) => Math.hypot(w.pos.x - rally.to.x, w.pos.z - rally.to.z);
    const close = [...run.walkers].sort((a, b) => away(a) - away(b)).find((w) => away(w) <= reach);
    if (left > 0.55) return say('Trop tôt : attendez le vert', 0.8);
    if (!close) return say('Trop loin : courez dans le rond', 0.9);
    close.hero.hail();
    m.exchanges++;
    const from = { x: close.pos.x, z: close.pos.z };
    // Le stick (ou la course) au moment du geste donne le côté visé ; à l'écran, la droite est vers -x.
    const stick = p?.pad?.lx ?? 0;
    const steer = Math.abs(stick) > 0.35 ? -Math.sign(stick) : Math.abs(close.vel.x) > 1.2 ? Math.sign(close.vel.x) : 0;
    const set = m.touch > 0, sharp = left < 0.22 ? 0.08 : 0;
    if (key === 'a' && m.touch < 2) {
      const other = run.walkers.find((w) => w !== close);
      const to = other
        ? { x: clampX(other.pos.x + (Math.random() - 0.5)), z: clampZ(other.pos.z + 0.3) }
        : { x: clampX(m.mate.home.x + (Math.random() - 0.5) * 1.4), z: cz - 1.4 };
      fly(from, to, pace() * 1.3, 3, other ? 0.9 : 1.2);
      Object.assign(m, { incoming: Boolean(other), toMate: !other, touch: m.touch + 1 });
      rally.catcher = other ? null : m.mate;
      sound.tone(300, 0.1, { type: 'square', gain: 0.07, to: 360 });
      say(other ? 'Belle passe : à votre partenaire !' : 'Belle passe !', 0.9);
    } else if (key === 'y') {
      // Sans passe avant, le smash est risqué.
      if (!set && Math.random() < 0.3) {
        intoNet(from);
        say('Trop juste ! Faites d’abord une passe', 1.2);
      } else {
        attack(from, 'smash', 0.2 + (set ? 0.18 : 0) + sharp, steer);
        say('SMASH !');
      }
    } else {
      attack(from, 'frappe', (set ? 0.1 : 0) + sharp, steer);
      say(key === 'a' ? 'Troisième touche : la balle passe en face' : CHEERS[Math.floor(Math.random() * CHEERS.length)]);
    }
  };

  const defi = {
    id: 'match', name: 'Le match de volley', kind: 'monde', verb: 'Manchette', team: true,
    buttons: [{ key: 'a', label: 'Manchette' }, { key: 'x', label: 'En face' }, { key: 'y', label: 'Smash' }],
    rule: 'Rond vert : passe, envoi en face ou smash. Le stick vise.',
    result: (run) => `Score : ${run.ours ?? 0} à ${run.theirs ?? 0}`,
    start(run) {
      match = { run, score: [0, 0], turn: 0, pause: 0, incoming: true, toMate: false, fault: false, touch: 0, power: 0, exchanges: 0, message: 'Prêts ? Courez dans le rond', until: 1.6, saved: [] };
      // Les vacanciers de ce côté laissent leur place ; seul, l'un d'eux reste comme coéquipier.
      players.forEach((p) => p.side < 0 && (p.v.group.visible = false));
      if (run.walkers.length < 2) {
        match.mate = players[1];
        match.mate.home = { x: cx + 1.6, z: cz - 1.5 };
        Object.assign(match.mate.at, match.mate.home);
        match.mate.v.group.visible = true;
      }
      run.walkers.forEach((w, i) => {
        match.saved.push({ w, indoor: w.indoor });
        w.stance = null;
        w.wear?.('walk');
        w.pos.set(cx + (run.walkers.length > 1 ? (i ? 1.4 : -1.4) : -1.2), 0, cz - 2.8);
        w.vel.set(0, 0, 0);
        w.facing = 0;
        w.camYaw = Math.PI;
        w.indoor = { pitch: 0.62, dist: 9.5, by: 'volley' };
      });
      fly(players[2].home, spotIn(-1, 0.6), pace() * 1.3, 2.4, 0.9);
      run.stage.innerHTML = '<p class="consigne"></p>';
    },
    action: (run, cam, p) => hit(run, 'a', p),
    button: hit,
    stop() {
      for (const { w, indoor } of match?.saved ?? []) if (w.indoor?.by === 'volley') w.indoor = indoor ?? null;
      if (match?.mate) match.mate.home = { x: cx + 1.7, z: cz - 2.6 };
      match = null;
      players.forEach((p) => (p.v.group.visible = true));
      mark.visible = false;
      fly(players[0].home, players[2].home, 1.3, 1.7);
      rally.catcher = players[2];
    },
    update(run, dt) {
      const m = match;
      if (!m) return;
      // On reste dans son camp.
      for (const w of run.walkers) {
        w.pos.x = THREE.MathUtils.clamp(w.pos.x, cx - half - 0.6, cx + half + 0.6);
        w.pos.z = THREE.MathUtils.clamp(w.pos.z, cz - deep - 0.6, cz - 0.45);
      }
      const goal = POINTS[chosen.points];
      if (m.pause > 0) {
        if ((m.pause -= dt) <= 0) serve(players[2 + (m.score[0] + m.score[1]) % 2].home);
      } else {
        rally.k += dt / rally.dur;
        if (rally.k >= 1) {
          rally.k = 1;
          if (m.incoming) point(false, 'Raté ! Point pour eux');
          else if (m.fault) point(false, 'Dans le filet ! Point pour eux');
          else if (m.toMate) mateTurn();
          else if (rally.catcher && Math.random() < LEVELS[chosen.level][1] - m.power) {
            rally.catcher.hit = 0.35;
            sound.tone(330, 0.1, { type: 'square', gain: 0.06, to: 390 });
            serve(rally.to);
          } else point(true, m.smash ? 'Smash gagnant ! Point pour vous' : 'Ils la manquent ! Point pour vous');
        }
      }
      run.ours = m.score[0];
      run.theirs = m.score[1];
      // Le score compte les points marqués.
      run.score = m.score[0];
      const left = (1 - rally.k) * rally.dur, reach = HELPS[chosen.help][1];
      const ready = m.incoming && left <= 0.55;
      const inside = run.walkers.some((w) => Math.hypot(w.pos.x - rally.to.x, w.pos.z - rally.to.z) <= reach);
      mark.visible = m.incoming;
      mark.position.set(rally.to.x, 0.11, rally.to.z);
      mark.scale.setScalar(reach * (ready ? 1 : 1 + left * 0.25));
      mark.material.color.set(ready ? '#2fdc6a' : inside ? '#ffffff' : '#ffd23f');
      m.until -= dt;
      const go = m.touch ? 'Y pour smasher, X pour envoyer !' : 'A passe · X en face · Y smash';
      const cue = m.until > 0 ? m.message : m.toMate ? 'Votre coéquipier la prend…' : !m.incoming ? 'La balle est chez eux…' : ready ? (inside ? go : 'Vite, dans le rond !') : inside ? 'Restez là, attendez le vert' : 'Courez dans le rond';
      const p = run.stage.querySelector('.consigne');
      if (p && p.textContent !== cue) p.textContent = cue;
      run.status(`Vous ${m.score[0]} — ${m.score[1]} Eux`, `Premier à ${goal} points`);
      if (m.pause > 0 && Math.max(...m.score) >= goal) {
        const win = m.score[0] > m.score[1];
        run.end(win, win ? 'Victoire !' : 'Ils l’emportent');
      }
    },
  };

  // Le ballon et les vacanciers, à chaque image.
  ctx.updaters.push((dt, time) => {
    const walkers = [...ctx.walkers()];
    const near = walkers.some(({ walk }) => Math.hypot(walk.pos.x - cx, walk.pos.z - cz) < 60);
    flying.visible = shade.visible = near;
    for (const p of players) if (!match || p.side > 0 || p === match.mate) p.v.group.visible = near;
    if (!near) return;
    if (!match) {
      rally.k += dt / rally.dur;
      if (rally.k >= 1) {
        const side = -rally.catcher.side, next = players.filter((p) => p.side === side)[Math.floor(Math.random() * 2)];
        rally.catcher.hit = 0.3;
        fly(rally.to, next.home, 1.25, 1.7);
        rally.catcher = next;
      }
    }
    const k = Math.min(1, rally.k), x = rally.from.x + (rally.to.x - rally.from.x) * k, z = rally.from.z + (rally.to.z - rally.from.z) * k;
    // La balle descend jusqu'aux mains, ou jusqu'au sable quand elle est pour un joueur.
    flying.position.set(x, 2 + ((rally.end ?? 2) - 2) * k * k + Math.sin(k * Math.PI) * rally.high, z);
    flying.rotation.x = time * 5;
    flying.rotation.z = time * 3;
    shade.position.set(x, 0.1, z);
    for (const p of players) {
      if (!p.v.group.visible) continue;
      // Celui qui doit la recevoir court vers elle ; les autres reviennent à leur place.
      const goal = rally.catcher === p && !match?.incoming && !(match?.pause > 0) ? rally.to : p.home;
      p.at.x += THREE.MathUtils.clamp(goal.x - p.at.x, -3.2 * dt, 3.2 * dt);
      p.at.z += THREE.MathUtils.clamp(goal.z - p.at.z, -3.2 * dt, 3.2 * dt);
      p.hit = Math.max(0, p.hit - dt);
      const up = p.hit > 0 || (rally.catcher === p && rally.k > 0.75);
      p.v.group.position.set(p.at.x, up ? 0.22 : 0, p.at.z);
      p.v.arms.forEach((arm, i) => arm.rotation.set(up ? -2.7 : -0.9, 0, (i ? 1 : -1) * (up ? 0.25 : 0.35)));
      p.v.legs.forEach((leg, i) => (leg.rotation.x = up ? 0 : (i ? 1 : -1) * Math.sin(time * 3 + p.home.x) * 0.12));
    }
  });

  const pick = (key, list, text) => (i, p) => {
    chosen[key] = i;
    if (key === 'ball') paintBall();
    ctx.open('toast', p.guest, text(list[i]));
  };
  const settings = () => [
    { id: 'points', title: 'Points', names: POINTS.map((n) => `${n} points`), at: chosen.points, set: pick('points', POINTS, (n) => `Le premier à ${n} points gagne.`) },
    { id: 'vitesse', title: 'Balle', names: SPEEDS.map((s) => s[0]), at: chosen.speed, set: pick('speed', SPEEDS, (s) => `Balle : ${s[0].toLowerCase()}.`) },
    { id: 'niveau', title: 'Adversaires', names: LEVELS.map((s) => s[0]), at: chosen.level, set: pick('level', LEVELS, (s) => `Adversaires : ${s[0].toLowerCase()}.`) },
    { id: 'ballon', title: 'Ballon', names: BALLS.map((s) => s[0]), at: chosen.ball, set: pick('ball', BALLS, (s) => `${s[0]} en jeu.`) },
    { id: 'rond', title: 'Rond d’aide', names: HELPS.map((s) => s[0]), at: chosen.help, set: pick('help', HELPS, (s) => `${s[0]}.`) },
    { id: 'equipier', title: 'Coéquipier', names: MATES.map((s) => s[0]), at: chosen.mate, set: pick('mate', MATES, (s) => `Sur votre passe : ${s[0].toLowerCase()}.`) },
  ];
  const place = () => ({ id: 'volley', name: 'Le volley de plage', settings: settings(), defis: [defi] });
  ctx.zones.unshift((p) => (!p.guest.riding && Math.abs(p.walk.pos.x - cx) < half + 2.2 && Math.abs(p.walk.pos.z - cz) < deep + 2 ? { place: place() } : null));
  // Un rond doré au bord du terrain : A, et la partie commence.
  spot(ctx, cx, cz - deep - 0.9, 'Jouer au volley', 'Jouer', (guest) => ctx.playPlace?.(guest), 1.5);
}
