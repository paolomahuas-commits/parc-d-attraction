// Le volley de plage. Sans jouer, des vacanciers s'échangent la balle. Quand on joue, un rond sur
// le sable montre où elle va retomber : on court dedans, et quand il devient vert on choisit son geste.
// A : une passe haute (la manchette). X : on envoie en face. B : on saute et on smashe.
// Le stick tenu à gauche ou à droite au moment de frapper vise ce côté.
// Le terrain, le filet et les équipes se règlent ; à deux, les deux joueurs font équipe.
import { THREE, applyStyle } from '../core.js';
import { FETE } from '../layout.js';
import { everyone } from '../park/crowd.js';
import { actor, spot, paint, box, cyl, put, white } from './outils.js';
import { sound } from '../audio.js';

export const COURT = { x: FETE.plage.x - 7, z: FETE.plage.z + 36.5, half: 3.6, deep: 4.4 };

const POINTS = [3, 5, 7, 11, 15];
const SPEEDS = [['Très lent', 2.7], ['Lent', 2.25], ['Normal', 1.85], ['Rapide', 1.5], ['Très rapide', 1.2]];
// Chance que les adversaires renvoient la balle.
const LEVELS = [['Tout doux', 0.45], ['Débutants', 0.6], ['Normaux', 0.73], ['Forts', 0.85], ['Champions', 0.93]];
const BALLS = [['Ballon de plage', ['#e2475f', '#fff7ef', '#3f7fd8']], ['Ballon de volley', ['#ffd23f', '#2b5fc4', '#ffd23f']], ['Ballon doré', ['#ffc531', '#ffe58a', '#ffc531']], ['Pastèque', ['#2f9a4a', '#8fd06a', '#2f9a4a']], ['Ballon de foot', ['#fff7ef', '#2a2740', '#fff7ef']]];
// Jusqu'où l'on peut être du point de chute et renvoyer quand même.
const HELPS = [['Très grand rond', 2.1], ['Grand rond', 1.7], ['Rond moyen', 1.35], ['Petit rond', 1.05], ['Minuscule', 0.8]];
// Ce que fait le coéquipier vacancier quand il a la balle.
const MATES = [['Il frappe en face', 'frappe'], ['Il smashe', 'smash'], ['Il vous la remet', 'remise'], ['Il amortit', 'amorti'], ['Il décide', 'libre']];
// Son niveau : la chance de maîtriser la balle, et la force qu'il y met.
const MATE_LEVELS = [['Débutant', 0.6, 0], ['Moyen', 0.76, 0.05], ['Bon', 0.87, 0.11], ['Très bon', 0.94, 0.17], ['Champion', 0.995, 0.25]];
const COURTS = [['Mini', 2.8, 3.5], ['Petit', 3.2, 4], ['Moyen', 3.6, 4.4], ['Grand', 4.4, 5.2], ['Géant', 5.3, 6.1]];
const TEAMS = [['1 contre 1', 1], ['2 contre 2', 2], ['3 contre 3', 3], ['4 contre 4', 4], ['6 contre 6', 6]];
const NETS = [['Très bas', 1.25], ['Bas', 1.5], ['Normal', 1.75], ['Haut', 2.05], ['Très haut', 2.35]];
// Les places de chacun dans son camp, en parts de la demi-largeur et de la profondeur.
const FORMATION = {
  1: [[0, 0.55]],
  2: [[-0.45, 0.55], [0.45, 0.6]],
  3: [[-0.5, 0.65], [0.5, 0.65], [0, 0.25]],
  4: [[-0.5, 0.3], [0.5, 0.3], [-0.5, 0.75], [0.5, 0.75]],
  6: [[-0.62, 0.28], [0, 0.28], [0.62, 0.28], [-0.62, 0.72], [0, 0.72], [0.62, 0.72]],
};
const CHEERS = ['Belle balle !', 'Bien joué !', 'Quel renvoi !', 'Superbe !'];

export function volleyball(ctx) {
  const { x: cx, z: cz } = COURT;
  const chosen = { points: 1, speed: 1, level: 1, ball: 0, help: 1, mate: 2, mateLevel: 2, court: 2, team: 1, net: 2 };
  const netTop = () => NETS[chosen.net][1];

  // Les lignes, les poteaux et le filet : reconstruits quand on change de terrain ou de hauteur.
  const court = new THREE.Group();
  ctx.moving.add(court);
  let built = false;
  const posts = [-1, 1].map((s) => ({ x: cx + s * (COURT.half + 0.25), z: cz, r: 0.2 }));
  ctx.solids.push(...posts);
  const build = () => {
    court.clear();
    const { half, deep } = COURT, top = netTop();
    const line = (w, d, x, z) => put(court, box(w, 0.02, d), white(), [x, 0.075, z]);
    for (const s of [-1, 1]) {
      line(half * 2, 0.1, cx, cz + s * deep);
      line(0.1, deep * 2, cx + s * half, cz);
      put(court, cyl(0.07, 0.09, top + 0.2, 10), white(), [cx + s * (half + 0.25), (top + 0.2) / 2, cz]);
    }
    const net = half * 2 + 0.5;
    for (let i = 0; i < 6; i++) put(court, box(net, i === 5 ? 0.09 : 0.016, 0.016), i === 5 ? paint('#e2475f') : white(), [cx, top - 0.7 + i * 0.14, cz]);
    const n = Math.round(net * 4);
    for (let i = 0; i <= n; i++) put(court, box(0.016, 0.72, 0.016), white(), [cx - net / 2 + (i * net) / n, top - 0.35, cz]);
    applyStyle(court);
    posts.forEach((s, i) => (s.x = cx + (i ? 1 : -1) * (half + 0.25)));
    // Pendant la construction du parc, il n’y a pas encore de promeneur.
    if (built) for (const { walk } of ctx.walkers()) walk.grid?.dirty();
  };

  // La balle, en trois tranches que l'on repeint selon le choix.
  const flying = new THREE.Group();
  flying.position.set(cx, 2, cz);
  ctx.moving.add(flying);
  const skins = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ roughness: 0.4 }));
  for (let i = 0; i < 6; i++) flying.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 10, (i / 6) * Math.PI * 2, Math.PI / 3), skins[i % 3]));
  const paintBall = () => BALLS[chosen.ball][1].forEach((c, k) => skins[k].color.set(c));
  paintBall();
  // La traînée de feu d'un smash.
  const trail = Array.from({ length: 8 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.27 - i * 0.024, 10, 8), new THREE.MeshBasicMaterial({ color: i < 3 ? '#ffd23f' : '#ff6a3a', transparent: true, opacity: 0.6 - i * 0.07, depthWrite: false }));
    m.visible = false;
    ctx.moving.add(m);
    return m;
  });
  const past = [];

  // Le rond qui annonce la chute, et l'ombre qui suit la balle.
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.95, depthWrite: false }));
  const shade = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3a2a1a', transparent: true, opacity: 0.35, depthWrite: false }));
  mark.visible = false;
  ctx.moving.add(mark, shade);

  // Six vacanciers possibles de chaque côté ; on n'en montre que le nombre choisi.
  const players = [-1, 1].flatMap((side) => Array.from({ length: 6 }, (_, i) => {
    const v = actor(ctx.moving, cx, cz + side * 2, side < 0 ? 0 : Math.PI, 1);
    const at = everyone.indexOf(v);
    if (at >= 0) everyone.splice(at, 1);
    return { v, side, i, home: { x: cx, z: cz + side * 2 }, at: { x: cx, z: cz + side * 2 }, hit: 0, jump: 0, active: false };
  }));
  const active = (side) => players.filter((p) => p.side === side && p.active);

  let match = null; // la partie en cours ; sinon, les vacanciers jouent entre eux
  const rally = { from: { x: cx, z: cz - 2 }, to: { x: cx, z: cz + 2 }, k: 0, dur: 1.3, high: 1.7, end: 2, start: 2, catcher: null };

  const slot = (n, i, side) => ({ x: cx + FORMATION[n][i][0] * COURT.half, z: cz + side * FORMATION[n][i][1] * COURT.deep });
  // Qui joue, et où : les joueurs prennent les premières places de leur camp.
  const lineUp = () => {
    const humans = match?.run.walkers.length ?? 0, size = TEAMS[chosen.team][1];
    for (const p of players) p.active = false;
    for (const side of [-1, 1]) {
      const n = side < 0 ? Math.max(size, humans) : Math.max(size, match ? humans : 1);
      const taken = side < 0 ? humans : 0;
      for (let i = taken; i < n; i++) {
        const p = players.find((q) => q.side === side && !q.active);
        p.active = true;
        p.home = slot(n, i, side);
        Object.assign(p.at, p.home);
      }
    }
    if (!match) rally.catcher = active(1)[0] ?? null;
  };

  // « end » : la hauteur à laquelle la balle arrive ; « start » : celle d'où elle part.
  const fly = (from, to, dur, high, end = 2, start = 2) => Object.assign(rally, { from: { ...from }, to: { ...to }, k: 0, dur, high, end, start, smash: false });
  const spotIn = (side) => ({ x: cx + (Math.random() - 0.5) * (COURT.half * 2 - 1.4), z: cz + side * (1.2 + Math.random() * (COURT.deep - 1.9)) });
  const nearest = (list, at) => [...list].sort((a, b) => Math.hypot(a.home.x - at.x, a.home.z - at.z) - Math.hypot(b.home.x - at.x, b.home.z - at.z))[0] ?? null;

  const pace = () => SPEEDS[chosen.speed][1];
  const clampX = (x) => THREE.MathUtils.clamp(x, cx - COURT.half + 0.6, cx + COURT.half - 0.6);
  const clampZ = (z) => THREE.MathUtils.clamp(z, cz - COURT.deep + 0.5, cz - 0.9);

  const say = (text, seconds = 1) => {
    match.message = text;
    match.until = seconds;
  };

  // La balle part des adversaires vers le camp de ceux qui jouent.
  const serve = (from, height = 2) => {
    const m = match, walkers = m.run.walkers, mates = active(-1);
    Object.assign(m, { fault: false, touch: 0, spike: null, mate: null });
    // Le plus souvent pour un joueur ; parfois pour un coéquipier.
    if (mates.length && Math.random() > Math.max(0.6, walkers.length / (walkers.length + mates.length))) {
      const mate = mates[Math.floor(Math.random() * mates.length)];
      fly(from, mate.home, pace(), 2.3, 1.2, height);
      Object.assign(m, { incoming: false, toMate: true, mate });
      rally.catcher = mate;
      return;
    }
    // Près d'un des joueurs, pour qu'il ait toujours le temps d'y courir.
    const who = walkers[m.turn++ % walkers.length].pos;
    const to = spotIn(-1);
    to.x = clampX(who.x + (to.x - cx) * 0.6);
    to.z = clampZ(who.z + (to.z - who.z) * 0.6);
    fly(from, to, pace(), 2.3, 0.9, height);
    Object.assign(m, { incoming: true, toMate: false });
    rally.catcher = null;
  };

  const point = (ours, text) => {
    const m = match;
    m.score[ours ? 0 : 1]++;
    Object.assign(m, { incoming: false, toMate: false, fault: false, touch: 0, pause: 1.5, message: text, until: 1.7 });
    if (ours) sound.star();
    else sound.tone(170, 0.3, { type: 'sawtooth', gain: 0.07, to: 100 });
  };

  // Vers chez eux. « power » : ce qui rend la balle plus dure à renvoyer ; « steer » : le côté visé.
  const attack = (from, kind, power, steer = 0, height = 2) => {
    const to = spotIn(1);
    if (steer) to.x = cx + steer * (COURT.half - 0.7) + (Math.random() - 0.5) * 0.5;
    if (kind === 'amorti') to.z = cz + 0.9 + Math.random() * 0.5;
    let [time, high, end] = { frappe: [0.92, 2.2, 2], smash: [0.34, 0.12, 0.25], amorti: [1.05, 1.9, 2] }[kind];
    high += Math.max(0, netTop() - 1.75);
    if (kind === 'smash') {
      // Juste assez d'arc pour passer au-dessus du filet, d'où que l'on frappe.
      const kn = THREE.MathUtils.clamp((cz - from.z) / (to.z - from.z), 0.08, 0.92);
      high = Math.max(0.12, (netTop() + 0.3 - (height + (end - height) * kn)) / Math.sin(kn * Math.PI));
    }
    fly(from, to, pace() * time, high, end, height);
    rally.smash = kind === 'smash';
    past.length = 0;
    Object.assign(match, { incoming: false, toMate: false, smash: kind === 'smash', power });
    rally.catcher = nearest(active(1), to);
    ctx.effects.confetti.burst(new THREE.Vector3(from.x, height + 0.2, from.z), kind === 'smash' ? 60 : 14, kind === 'smash' ? 5 : 3, 0.5);
    if (kind === 'smash') {
      sound.tone(760, 0.18, { type: 'square', gain: 0.12, to: 130 });
      sound.hiss(0.3, { freq: 1100, q: 0.8, gain: 0.45, to: 300 });
    } else sound.tone(440, 0.12, { type: 'square', gain: 0.08, to: 520 });
  };

  // Un coup mal préparé : la balle meurt dans le filet.
  const intoNet = (from, height = 2) => {
    fly(from, { x: from.x, z: cz - 0.2 }, 0.45, 0.6, 0.5, height);
    Object.assign(match, { incoming: false, toMate: false, fault: true });
    rally.catcher = null;
    sound.tone(200, 0.2, { type: 'triangle', gain: 0.08, to: 120 });
  };

  // Le smash : la balle monte au-dessus de celui qui saute, puis elle fuse.
  const spike = (from, power, steer, jumper) => {
    const m = match;
    m.spike = { t: 0, dur: 0.34, from: flying.position.clone(), top: new THREE.Vector3(from.x, netTop() + 1.3, Math.min(from.z, cz - 0.7)), power, steer };
    if (jumper.hero) {
      jumper.vy = 8.6;
      jumper.hero.hail();
    } else jumper.jump = 0.66;
    Object.assign(m, { incoming: false, toMate: false });
    rally.catcher = null;
    sound.tone(280, 0.3, { type: 'sine', gain: 0.1, to: 980 });
  };

  // Le coéquipier vacancier a la balle.
  const mateTurn = () => {
    const m = match, from = rally.to, mate = m.mate ?? active(-1)[0];
    const [, sure, power] = MATE_LEVELS[chosen.mateLevel];
    if (mate) mate.hit = 0.35;
    if (Math.random() > sure) {
      say('Votre coéquipier la manque…', 1.2);
      return intoNet(from);
    }
    const way = MATES[chosen.mate][1] === 'libre' ? ['frappe', 'remise', 'remise', 'smash', 'amorti'][Math.floor(Math.random() * 5)] : MATES[chosen.mate][1];
    if (way === 'remise' && m.touch < 2) {
      const who = m.run.walkers[Math.floor(Math.random() * m.run.walkers.length)].pos;
      // Un meilleur coéquipier la remet plus haut : on a plus le temps de se placer.
      fly(from, { x: clampX(who.x + (Math.random() - 0.5) * 1.4), z: clampZ(who.z + (Math.random() - 0.5)) }, pace() * (1.15 + chosen.mateLevel * 0.08), 3.1, 0.9);
      Object.assign(m, { incoming: true, toMate: false, touch: m.touch + 1 });
      rally.catcher = null;
      sound.tone(360, 0.1, { type: 'square', gain: 0.06, to: 430 });
      say('Il vous la remet : B pour smasher !', 1.2);
    } else if (way === 'smash' && mate) {
      say('Votre coéquipier smashe !');
      spike(from, 0.22 + power, 0, mate);
    } else if (way === 'amorti') {
      say('Votre coéquipier amortit !');
      attack(from, 'amorti', 0.18 + power);
    } else {
      say('Votre coéquipier frappe !');
      attack(from, 'frappe', 0.1 + power);
    }
  };

  // Un geste du joueur : « a » passe, « x » envoie en face, « b » smashe.
  const hit = (run, key, p) => {
    if (!match?.incoming) return;
    const m = match, left = (1 - rally.k) * rally.dur, reach = HELPS[chosen.help][1];
    // À deux, c'est le plus proche du point de chute qui touche la balle.
    const away = (w) => Math.hypot(w.pos.x - rally.to.x, w.pos.z - rally.to.z);
    const close = [...run.walkers].sort((a, b) => away(a) - away(b)).find((w) => away(w) <= reach);
    if (left > 0.55) return say('Trop tôt : attendez le vert', 0.8);
    if (!close) return say('Trop loin : courez dans le rond', 0.9);
    m.exchanges++;
    const from = { x: close.pos.x, z: close.pos.z };
    // Le stick (ou la course) au moment du geste donne le côté visé ; à l'écran, la droite est vers -x.
    const stick = p?.pad?.lx ?? 0;
    const steer = Math.abs(stick) > 0.35 ? -Math.sign(stick) : Math.abs(close.vel.x) > 1.2 ? Math.sign(close.vel.x) : 0;
    const set = m.touch > 0, sharp = left < 0.22 ? 0.08 : 0;
    if (key !== 'b') close.hero.hail();
    if (key === 'a' && m.touch < 2) {
      const other = run.walkers.find((w) => w !== close), mates = active(-1);
      sound.tone(300, 0.1, { type: 'square', gain: 0.07, to: 360 });
      if (other || !mates.length) {
        // À son partenaire, ou à soi-même quand on est seul dans son camp.
        const who = (other ?? close).pos;
        fly(from, { x: clampX(who.x + (Math.random() - 0.5) * 1.2), z: clampZ(who.z + 0.3 + (Math.random() - 0.5) * 0.6) }, pace() * 1.3, 3, 0.9);
        Object.assign(m, { incoming: true, toMate: false, touch: m.touch + 1 });
        rally.catcher = null;
        say(other ? 'Belle passe : à votre partenaire !' : 'Belle manchette : smashez-la (B) !', 1.1);
      } else {
        const mate = nearest(mates, from);
        fly(from, mate.home, pace() * 1.3, 3, 1.2);
        Object.assign(m, { incoming: false, toMate: true, mate, touch: m.touch + 1 });
        rally.catcher = mate;
        say('Belle passe !', 0.9);
      }
    } else if (key === 'b') {
      // Sans passe avant, le smash est risqué, surtout avec un filet haut.
      if (!set && Math.random() < 0.2 + (netTop() - 1.75) * 0.25) {
        close.vy = 8.6;
        intoNet(from, 2.6);
        say('Trop juste ! Faites d’abord une passe', 1.2);
      } else {
        spike(from, 0.2 + (set ? 0.18 : 0) + sharp, steer, close);
        say('SMASH !', 1.2);
      }
    } else {
      attack(from, 'frappe', (set ? 0.1 : 0) + sharp, steer);
      say(key === 'a' ? 'Troisième touche : la balle passe en face' : CHEERS[Math.floor(Math.random() * CHEERS.length)]);
    }
  };

  const defi = {
    id: 'match', name: 'Le match de volley', kind: 'monde', verb: 'Manchette', team: true,
    buttons: [{ key: 'a', label: 'Manchette' }, { key: 'x', label: 'En face' }, { key: 'b', label: 'Smash sauté' }],
    rule: 'Rond vert : A passe, X en face, B smash. Le stick vise.',
    result: (run) => `Score : ${run.ours ?? 0} à ${run.theirs ?? 0}`,
    start(run) {
      match = { run, score: [0, 0], turn: 0, pause: 0, incoming: true, toMate: false, fault: false, touch: 0, power: 0, exchanges: 0, spike: null, message: 'Prêts ? Courez dans le rond', until: 1.6, saved: [] };
      lineUp();
      const n = Math.max(TEAMS[chosen.team][1], run.walkers.length);
      run.walkers.forEach((w, i) => {
        match.saved.push({ w, indoor: w.indoor });
        w.stance = null;
        w.wear?.('walk');
        const at = slot(n, i, -1);
        w.pos.set(at.x, 0, Math.min(at.z, cz - 1.6));
        w.vel.set(0, 0, 0);
        w.facing = 0;
        w.camYaw = Math.PI;
        w.indoor = { pitch: 0.62, dist: 9.5 * Math.max(1, COURT.deep / 4.4), by: 'volley' };
      });
      fly(slot(1, 0, 1), spotIn(-1), pace() * 1.4, 2.4, 0.9);
      run.stage.innerHTML = '<p class="consigne"></p>';
    },
    action: (run, cam, p) => hit(run, 'a', p),
    button: hit,
    stop() {
      for (const { w, indoor } of match?.saved ?? []) if (w.indoor?.by === 'volley') w.indoor = indoor ?? null;
      match = null;
      mark.visible = false;
      lineUp();
      fly(slot(1, 0, -1), rally.catcher?.home ?? slot(1, 0, 1), 1.3, 1.7);
    },
    update(run, dt) {
      const m = match;
      if (!m) return;
      // On reste dans son camp.
      for (const w of run.walkers) {
        w.pos.x = THREE.MathUtils.clamp(w.pos.x, cx - COURT.half - 0.6, cx + COURT.half + 0.6);
        w.pos.z = THREE.MathUtils.clamp(w.pos.z, cz - COURT.deep - 0.6, cz - 0.45);
      }
      const goal = POINTS[chosen.points];
      if (m.pause > 0) {
        if ((m.pause -= dt) <= 0) {
          const far = active(1);
          serve((far[(m.score[0] + m.score[1]) % far.length] ?? { home: slot(1, 0, 1) }).home);
        }
      } else if (m.spike) {
        if ((m.spike.t += dt) >= m.spike.dur) {
          const s = m.spike;
          m.spike = null;
          attack({ x: s.top.x, z: s.top.z }, 'smash', s.power, s.steer, s.top.y);
        }
      } else {
        rally.k += dt / rally.dur;
        if (rally.k >= 1) {
          rally.k = 1;
          // Un smash soulève le sable en arrivant.
          if (rally.smash) ctx.effects.confetti.burst(new THREE.Vector3(rally.to.x, 0.2, rally.to.z), 40, 4, 0.6, '#e8cd93');
          // Plus on est nombreux, mieux on couvre ; plus le terrain est grand, plus c'est difficile.
          const cover = (TEAMS[chosen.team][1] - 2) * 0.035 - (chosen.court - 2) * 0.04;
          if (m.incoming) point(false, 'Raté ! Point pour eux');
          else if (m.fault) point(false, 'Dans le filet ! Point pour eux');
          else if (m.toMate) mateTurn();
          else if (rally.catcher && Math.random() < THREE.MathUtils.clamp(LEVELS[chosen.level][1] + cover - m.power, 0.1, 0.97)) {
            rally.catcher.hit = 0.35;
            sound.tone(330, 0.1, { type: 'square', gain: 0.06, to: 390 });
            serve(rally.to, rally.end);
          } else point(true, m.smash ? 'SMASH GAGNANT ! Point pour vous' : 'Ils la manquent ! Point pour vous');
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
      const go = m.touch ? 'B pour smasher, X pour envoyer !' : 'A passe · X en face · B smash';
      const cue = m.until > 0 ? m.message : m.toMate ? 'Votre coéquipier la prend…' : !m.incoming ? 'La balle est chez eux…' : ready ? (inside ? go : 'Vite, dans le rond !') : inside ? 'Restez là, attendez le vert' : 'Courez dans le rond';
      const p = run.stage.querySelector('.consigne');
      if (p) {
        if (p.textContent !== cue) p.textContent = cue;
        p.classList.toggle('fort', m.until > 0 && m.message.startsWith('SMASH'));
      }
      run.status(`Vous ${m.score[0]} — ${m.score[1]} Eux`, `Premier à ${goal} points`);
      if (m.pause > 0 && Math.max(...m.score) >= goal) {
        const win = m.score[0] > m.score[1];
        run.end(win, win ? 'Victoire !' : 'Ils l’emportent');
      }
    },
  };

  build();
  built = true;
  lineUp();
  fly(slot(1, 0, -1), rally.catcher.home, 1.3, 1.7);

  // Le ballon et les vacanciers, à chaque image.
  ctx.updaters.push((dt, time) => {
    const walkers = [...ctx.walkers()];
    const near = walkers.some(({ walk }) => Math.hypot(walk.pos.x - cx, walk.pos.z - cz) < 60);
    flying.visible = shade.visible = near;
    for (const p of players) p.v.group.visible = near && p.active;
    if (!near) return trail.forEach((t) => (t.visible = false));
    if (!match) {
      rally.k += dt / rally.dur;
      if (rally.k >= 1) {
        const side = rally.catcher ? -rally.catcher.side : 1, list = active(side);
        const next = list[Math.floor(Math.random() * list.length)];
        if (rally.catcher) rally.catcher.hit = 0.3;
        fly(rally.to, next.home, 1.25, 1.7);
        rally.catcher = next;
      }
    }
    const s = match?.spike;
    if (s) {
      // La montée du smash : vite, puis la balle reste un instant en l'air.
      const k = 1 - (1 - Math.min(1, s.t / s.dur)) ** 2;
      flying.position.lerpVectors(s.from, s.top, k);
    } else {
      const k = Math.min(1, rally.k), x = rally.from.x + (rally.to.x - rally.from.x) * k, z = rally.from.z + (rally.to.z - rally.from.z) * k;
      // La balle descend jusqu'aux mains, ou jusqu'au sable quand elle est pour un joueur.
      const fall = rally.smash ? k : k * k;
      flying.position.set(x, rally.start + (rally.end - rally.start) * fall + Math.sin(k * Math.PI) * rally.high, z);
    }
    flying.rotation.x = time * 5;
    flying.rotation.z = time * 3;
    flying.scale.setScalar(rally.smash && !s && rally.k < 1 ? 1.25 : 1);
    shade.position.set(flying.position.x, 0.1, flying.position.z);
    const hot = Boolean(match) && rally.smash && !s && rally.k < 1;
    if (hot) past.unshift(flying.position.clone());
    else past.length = 0;
    past.length = Math.min(past.length, 24);
    trail.forEach((t, i) => {
      const at = past[(i + 1) * 2];
      t.visible = Boolean(at);
      if (at) t.position.copy(at);
    });
    for (const p of players) {
      if (!p.v.group.visible) continue;
      // Celui qui doit la recevoir court vers elle ; les autres reviennent à leur place.
      const goal = rally.catcher === p && !match?.incoming && !(match?.pause > 0) ? rally.to : p.home;
      p.at.x += THREE.MathUtils.clamp(goal.x - p.at.x, -3.4 * dt, 3.4 * dt);
      p.at.z += THREE.MathUtils.clamp(goal.z - p.at.z, -3.4 * dt, 3.4 * dt);
      p.hit = Math.max(0, p.hit - dt);
      p.jump = Math.max(0, p.jump - dt);
      const up = p.jump > 0 || p.hit > 0 || (rally.catcher === p && rally.k > 0.75);
      p.v.group.position.set(p.at.x, p.jump > 0 ? Math.sin((p.jump / 0.66) * Math.PI) * 1.25 : up ? 0.22 : 0, p.at.z);
      p.v.arms.forEach((arm, i) => arm.rotation.set(up ? -2.7 : -0.9, 0, (i ? 1 : -1) * (up ? 0.25 : 0.35)));
      p.v.legs.forEach((leg, i) => (leg.rotation.x = up ? 0 : (i ? 1 : -1) * Math.sin(time * 3 + p.home.x) * 0.12));
    }
  });

  const pick = (key, list, text) => (i, p) => {
    chosen[key] = i;
    if (key === 'ball') paintBall();
    if (key === 'court') Object.assign(COURT, { half: COURTS[i][1], deep: COURTS[i][2] });
    if (key === 'court' || key === 'net') build();
    if ((key === 'court' || key === 'team') && !match) {
      lineUp();
      fly(slot(1, 0, -1), rally.catcher.home, 1.3, 1.7);
    }
    ctx.open('toast', p.guest, text(list[i]));
  };
  const rows = [
    ['points', 'Points', POINTS.map((n) => `${n} points`), 'points', POINTS, (n) => `Le premier à ${n} points gagne.`],
    ['joueurs', 'Joueurs par équipe', TEAMS.map((s) => s[0]), 'team', TEAMS, (s) => `${s[0]}.`],
    ['terrain', 'Taille du terrain', COURTS.map((s) => s[0]), 'court', COURTS, (s) => `Terrain : ${s[0].toLowerCase()}.`],
    ['filet', 'Filet', NETS.map((s) => s[0]), 'net', NETS, (s) => `Filet : ${s[0].toLowerCase()}.`],
    ['niveau', 'Adversaires', LEVELS.map((s) => s[0]), 'level', LEVELS, (s) => `Adversaires : ${s[0].toLowerCase()}.`],
    ['niveau-equipier', 'Niveau des coéquipiers', MATE_LEVELS.map((s) => s[0]), 'mateLevel', MATE_LEVELS, (s) => `Coéquipiers : ${s[0].toLowerCase()}.`],
    ['equipier', 'Jeu des coéquipiers', MATES.map((s) => s[0]), 'mate', MATES, (s) => `Sur votre passe : ${s[0].toLowerCase()}.`],
    ['vitesse', 'Balle', SPEEDS.map((s) => s[0]), 'speed', SPEEDS, (s) => `Balle : ${s[0].toLowerCase()}.`],
    ['ballon', 'Ballon', BALLS.map((s) => s[0]), 'ball', BALLS, (s) => `${s[0]} en jeu.`],
    ['rond', 'Rond d’aide', HELPS.map((s) => s[0]), 'help', HELPS, (s) => `${s[0]}.`],
  ];
  const settings = () => rows.map(([id, title, names, key, list, text]) => ({ id, title, names, at: chosen[key], set: pick(key, list, text) }));
  const place = () => ({ id: 'volley', name: 'Le volley de plage', settings: settings(), defis: [defi] });
  ctx.zones.unshift((p) => (!p.guest.riding && Math.abs(p.walk.pos.x - cx) < COURT.half + 2.2 && Math.abs(p.walk.pos.z - cz) < COURT.deep + 2 ? { place: place() } : null));
  // Un rond doré au bord du terrain : A, et la partie commence.
  spot(ctx, cx, cz - 5.3, 'Jouer au volley', 'Jouer', (guest) => ctx.playPlace?.(guest), 1.5);
}
