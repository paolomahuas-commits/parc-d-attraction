// « La Glisse » : le skatepark devient un vrai lieu. On y choisit le plan, la hauteur des modules, la
// taille, l'engin et le style ; tout se rebâtit sous les roues. Cinq défis s'y courent, seul ou à deux.
import { THREE, applyStyle, canvasTexture } from '../core.js';
import { SKATE } from '../layout.js';
import { GLISSE, PLANS, STYLES, skateFloor } from '../park/skate.js';
import { glow, ring, put, group } from '../park/kit.js';
import { apercu } from '../hiver/piste.js';
import { cue, chrono, clamp } from '../hiver/commun.js';
import { sound } from '../audio.js';
import { spot } from './outils.js';

const TAILLES = [['Mini', [12.5, 8.5]], ['Petite', [16, 10]], ['Moyenne', [19.5, 11.5]], ['Grande', [24, 13]], ['Immense', [24.2, 14.8]]];
const HAUTEURS = [['Tout bas', 0.5], ['Bas', 0.75], ['Normaux', 1], ['Hauts', 1.6], ['Géants', 2.3]];
const ENGINS = [['Skateboard', 'skate'], ['Rollers', 'rollers'], ['Trottinette', 'trott'], ['Vélo', 'velo'], ['Scooter', 'scooter'], ['Cheval', 'cheval']];
const VITESSES = [['Tranquille', 0.75], ['Normale', 1], ['Rapide', 1.25], ['Très rapide', 1.5], ['Fusée', 1.9]];
const PESANTEURS = [['Lourde', 1.35], ['Normale', 1], ['Légère', 0.72], ['Aérienne', 0.5], ['Lunaire', 0.3]];
const DUREES = [['30 secondes', 30], ['1 minute', 60], ['1 minute 30', 90], ['2 minutes', 120], ['3 minutes', 180]];
const PATINEURS = [['Personne', 0], ['Trois', 3], ['Six', 6], ['Neuf', 9], ['La foule : quatorze', 14]];
const SAY = { figures: 'Enchaînez les figures : chaque figure réussie de suite vaut plus cher.', lettres: 'Attrapez en sautant les cinq lettres du mot SKATE, au-dessus des modules.', portes: 'Passez toutes les portes dans l’ordre, le plus vite possible.', saut: 'Trois essais pour le saut le plus haut : prenez de l’élan et visez le bord.', copie: 'Le juge annonce une figure : faites-la avant la fin du temps. Cinq ratés et c’est fini.' };
const meters = (m) => `${m.toFixed(1).replace('.', ',')} m`;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function glide(ctx) {
  const clock = { seed: 1 };
  const SETTINGS = [
    ['plan', 'Plan du skatepark', PLANS.map((name, i) => [name, i])], ['hauteur', 'Hauteur des modules', HAUTEURS, 2], ['taille', 'Taille', TAILLES, 3],
    ['engin', 'Engin', ENGINS], ['style', 'Style', STYLES.map(([name], i) => [name, i])], ['vitesse', 'Vitesse', VITESSES, 1], ['pesanteur', 'Pesanteur', PESANTEURS, 1],
    ['duree', 'Durée des défis', DUREES, 1], ['patineurs', 'Autres patineurs', PATINEURS, 1],
  ];
  const chosen = Object.fromEntries(SETTINGS.map(([key, , , start = 0]) => [key, start])), lists = Object.fromEntries(SETTINGS.map(([key, , list]) => [key, list]));
  const opt = (key) => lists[key][chosen[key]][1];
  const inside = (w, more = 0) => !w.course && Math.abs(w.pos.x - SKATE.x) < SKATE.w / 2 + 1 + more && Math.abs(w.pos.z - SKATE.z) < SKATE.d / 2 + 2 + more;
  const floor = (u, v) => skateFloor(SKATE.x + u, SKATE.z + v);

  const rebuild = () => {
    ctx.park.skate.rebuild({ kind: opt('plan'), size: opt('taille'), high: opt('hauteur'), style: opt('style'), seed: clock.seed });
    ctx.park.skate.crew(opt('patineurs'));
    // Qui se trouvait là est posé sur le nouveau relief.
    for (const { walk } of ctx.walkers()) if (inside(walk)) walk.pos.y = Math.max(walk.pos.y, skateFloor(walk.pos.x, walk.pos.z, walk.pos.y));
  };
  const wear = (walk) => { if (walk.hero.id !== opt('engin')) walk.wear(opt('engin')); };

  // Un endroit plat et dégagé, le plus près possible de (u, v).
  const flat = (u, v) => {
    let best = [u, v], near = Infinity;
    for (let x = -GLISSE.U + 2; x <= GLISSE.U - 2; x += 0.8) for (let y = -GLISSE.V; y <= GLISSE.V; y += 0.8) {
      const d = Math.hypot(x - u, y - v);
      if (d < near && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => floor(x + a, y + b) < 0.02)) (near = d, best = [x, y]);
    }
    return best;
  };
  const put3 = (walk, u, v, heading, speed = 0) => {
    Object.assign(walk, { stance: null, speed, vy: 0, facing: heading, camYaw: heading + Math.PI, flight: false });
    walk.pos.set(SKATE.x + u, floor(u, v), SKATE.z + v);
    walk.vel.set(Math.sin(heading) * speed, 0, Math.cos(heading) * speed);
  };
  // Les plus hauts bords : on s'y pose, face à la pente.
  const drop = (walk) => {
    const tops = GLISSE.lips.filter((l) => l.quarter);
    const l = tops[Math.floor(Math.random() * tops.length)];
    if (!l) return;
    wear(walk);
    if (l.round) { const a = Math.random() * 6.28, d = l.at + 0.5; put3(walk, l.u + Math.cos(a) * d, l.v + Math.sin(a) * d * l.ratio, Math.atan2(-Math.cos(a), -Math.sin(a) * l.ratio), 3.5); } else {
      const along = clamp((l.axis === 'u' ? walk.pos.z - SKATE.z : walk.pos.x - SKATE.x), l.from + 1, l.to - 1), a = l.at + l.dir * 0.6;
      put3(walk, l.axis === 'u' ? a : along, l.axis === 'u' ? along : a, l.axis === 'u' ? -l.dir * (Math.PI / 2) : l.dir > 0 ? Math.PI : 0, 3.5);
    }
    sound.clack();
  };
  const gestes = {
    up: { label: 'Changer d’engin', run: (p) => { const at = ENGINS.findIndex((e) => e[1] === p.walk.hero.id), next = at === ENGINS.length - 1 ? ['À pied', 'walk'] : ENGINS[at + 1]; p.walk.wear(next[1]); sound.clack(); ctx.open('toast', p.guest, `${next[0]}.`); } },
    down: { label: 'S’élancer d’en haut', run: (p) => drop(p.walk) },
  };

  // ---------- Les défis ----------
  // Une flèche au centre de l'écran montre où aller.
  const point = (run, to) => {
    const s = run.s, w = run.p.walk, far = to ? Math.hypot(to[0] - w.pos.x, to[2] - w.pos.z) : 0;
    s.arrow.hidden = !to || far < 5;
    if (s.arrow.hidden) return;
    const a = Math.atan2(to[0] - w.pos.x, to[2] - w.pos.z) - (w.camYaw + Math.PI);
    s.arrow.style.transform = `translate(-50%, -50%) rotate(${(-a - Math.PI / 2).toFixed(3)}rad) translateX(${Math.min(170, innerHeight * 0.24)}px)`;
  };
  const say = (run, text) => { cue(run, text); run.stage.querySelector('.consigne').hidden = !text; };
  const letter = (c, color) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(128, 128, (g) => { g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); g.fillStyle = '#ffffff'; g.font = '900 84px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 64, 70); }), transparent: true, fog: false })); m.scale.setScalar(1.3); return m; };
  const setup = {
    figures(run, s) { s.goal = Math.round((opt('duree') * 50 * run.tempo) / 100) * 100; s.hook = (name, won) => { run.score += won; }; },
    lettres(run, s) {
      // Au-dessus des bords, là où l'on décolle ; jamais deux au même endroit.
      const places = [];
      for (const l of GLISSE.lips) for (let k = 0; k < 4; k++) {
        const t = 0.15 + (k / 3) * 0.7, a = (k / 4) * 6.28 + 0.4, c = l.round ? 0 : l.from + (l.to - l.from) * t, d = l.at + (l.quarter ? -0.5 : 0.7) * l.dir;
        const [u, v] = l.round ? [l.u + Math.cos(a) * d, l.v + Math.sin(a) * d * l.ratio] : l.axis === 'u' ? [d, c] : [c, d];
        places.push([u, v, Math.max(floor(u, v), l.high ?? 0) + 1.5 + Math.min(1, GLISSE.high * 0.25)]);
      }
      s.letters = [...'SKATE'].map((c, i) => {
        let best = null;
        for (let k = 0; k < 24; k++) { const q = places[Math.floor(run.random() * places.length)]; const d = Math.min(99, ...(s.letters ?? []).concat(s.tmp ?? []).map((o) => Math.hypot(o[0] - q[0], o[1] - q[1]))); if (!best || d > best.d) best = { q, d }; }
        (s.tmp ??= []).push(best.q);
        const m = letter(c, ['#e2475f', '#ffb020', '#2fbf6a', '#3f7fd8', '#8b4fc4'][i]);
        m.position.set(SKATE.x + best.q[0], best.q[2], SKATE.z + best.q[1]);
        s.own.add(m);
        return { m, c, at: [m.position.x, m.position.y, m.position.z] };
      });
      s.tmp = null;
    },
    portes(run, s) {
      s.gates = [];
      let u = 0, v = -GLISSE.V + 2;
      for (let i = 0; i < 10; i++) {
        let best = null;
        for (let k = 0; k < 30; k++) { const a = (run.random() * 2 - 1) * (GLISSE.U - 3), b = (run.random() * 2 - 1) * (GLISSE.V - 2), d = Math.abs(Math.hypot(a - u, b - v) - GLISSE.U * 0.75); if (!best || d < best.d) best = { a, b, d }; }
        const g = group(s.own, SKATE.x + best.a, floor(best.a, best.b) + 1.35, SKATE.z + best.b, Math.atan2(best.a - u, best.b - v));
        put(g, ring(1.45, 0.1, 30), glow(i % 2 ? '#3df0ff' : '#ffd23a', 1.1, 2.6), [0, 0, 0], [Math.PI / 2, 0, 0]);
        s.gates.push({ g, at: [g.position.x, g.position.y, g.position.z] });
        [u, v] = [best.a, best.b];
      }
      s.next = 0;
    },
    saut(run, s) { s.tries = 3; s.best = 0; s.peak = 0; },
    copie(run, s) { s.lives = 5; s.done = 0; s.hook = (name) => { if (s.asked === name) { s.asked = null; s.done++; run.score = s.done; s.pause = 1.3; say(run, 'Validée !'); sound.star(); } }; s.pause = 2; },
  };
  const play = {
    figures(run, s) {
      run.status(`${run.score} points`, `Objectif ${s.goal} · ${Math.ceil(Math.max(0, s.left))} s`);
      if (s.left <= 0) run.end(run.score >= s.goal, run.score >= s.goal ? 'Le public est debout !' : `Il fallait ${s.goal} points`);
    },
    lettres(run, s, dt, w) {
      let near = null, far = Infinity;
      for (const q of s.letters) {
        if (q.got) continue;
        q.m.position.y = q.at[1] + Math.sin(run.time * 2.4 + q.at[0]) * 0.12;
        const d = Math.hypot(q.at[0] - w.pos.x, q.at[2] - w.pos.z), dy = q.at[1] - (w.pos.y + 1.2);
        if (d < far) (far = d, near = q);
        if (d < 1.35 && Math.abs(dy) < 1.45) { q.got = true; q.m.visible = false; sound.star(); ctx.effects.confetti.burst(q.m.position, 50, 5, 0.4); }
      }
      const got = s.letters.filter((q) => q.got);
      run.status(s.letters.map((q) => (q.got ? q.c : '·')).join(' '), `${chrono(s.t)} · reste ${Math.ceil(Math.max(0, s.left))} s`);
      point(run, near?.at);
      if (got.length === 5) { run.score = Math.round(s.t * 10) / 10; run.end(true, 'SKATE, tout est là !'); } else if (s.left <= 0) { run.score = 999; run.end(false, `${got.length} lettres sur 5`); }
    },
    portes(run, s, dt, w) {
      s.gates.forEach((q, i) => { q.g.visible = i >= s.next && i < s.next + 3; q.g.scale.setScalar(i === s.next ? 1 + Math.sin(run.time * 5) * 0.05 : 0.7); });
      const q = s.gates[s.next];
      if (Math.hypot(q.at[0] - w.pos.x, q.at[2] - w.pos.z) < 1.9 && w.pos.y + 1 - q.at[1] < 2.6) { s.next++; sound.note(5 + s.next, 0.2); q.g.visible = false; }
      run.status(`Porte ${Math.min(10, s.next + 1)} / 10`, chrono(s.t));
      if (s.next >= 10) { run.score = Math.round(s.t * 10) / 10; return void run.end(true, 'Toutes les portes franchies !'); }
      point(run, s.gates[s.next].at);
    },
    saut(run, s, dt, w) {
      const ground = skateFloor(w.pos.x, w.pos.z);
      if (!w.onGround && w.airTime > 0.1) { s.from ??= w.pos.y - ground; s.peak = Math.max(s.peak, w.pos.y); } else if (s.peak > 0) {
        // On compte depuis le sol de la dalle ; les petits bonds ne coûtent pas d'essai.
        if (s.peak > 1.4) { s.tries--; const h = s.peak; if (h > s.best) { s.best = h; sound.star(); } say(run, `${meters(h)}${h >= s.best ? ', votre meilleur !' : ''}`); s.said = 2; }
        s.peak = 0;
        s.from = null;
      }
      if ((s.said = (s.said ?? 0) - dt) < 0) say(run, '');
      const goal = (GLISSE.high + 1.6) * (0.8 + run.tempo * 0.2);
      run.score = Math.round(s.best * 10) / 10;
      run.status(`${w.onGround ? 'Élancez-vous' : meters(w.pos.y)} · essais ${s.tries}`, `Meilleur ${meters(s.best)} · à battre ${meters(goal)}`);
      if (!s.tries) run.end(s.best >= goal, s.best >= goal ? 'Vous touchez les nuages !' : 'Un peu plus d’élan…');
      else if (s.left <= 0) run.end(s.best >= goal, 'Le temps est écoulé');
    },
    copie(run, s, dt, w) {
      if (s.pause > 0) { if ((s.pause -= dt) <= 0) {
        // Ce que l'engin sait faire, et la barre s'il y en a une.
        const can = [...w.hero.actions.filter((a) => a.points).map((a) => a.name), 'Grand saut', ...(GLISSE.rails.length ? ['Glissade sur la barre'] : [])].filter((n) => n !== s.was);
        s.asked = s.was = can[Math.floor(run.random() * can.length)];
        s.time = s.all = (14 - Math.min(5, s.done * 0.6)) / run.tempo;
        say(run, `Faites : ${s.asked}`);
        sound.click(1);
      } } else if (s.asked && (s.time -= dt) <= 0) { s.asked = null; s.lives--; run.flash(); s.pause = 1.4; say(run, 'Trop tard !'); if (s.lives <= 0) return void run.end(false, `${s.done} figures copiées`); }
      run.lives = s.lives;
      run.status(s.asked ? `${s.asked} · ${Math.ceil(s.time)} s` : 'Écoutez le juge', `Copiées ${s.done} / 8`);
      if (s.done >= 8) run.end(true, 'Le juge s’incline !');
    },
  };
  const defi = (mode, name) => ({
    id: `glisse-${mode}`, name, kind: 'monde', verb: 'Sauter', low: mode === 'lettres' || mode === 'portes', free: true, rule: SAY[mode],
    // Les figures ont déjà rapporté leurs points : la fin du concours n'ajoute qu'une prime.
    ...(mode === 'figures' ? { gain: (win) => (win ? 300 : 50) } : {}),
    buttons: [{ key: 'a', label: 'Sauter, deux fois : figure' }, { key: 'x', label: 'Figure' }, { key: 'y', label: 'Équilibre' }],
    result: (run) => (mode === 'saut' ? `Plus haut saut : ${meters(run.score)}` : mode === 'copie' ? `Figures copiées : ${run.score}` : mode === 'figures' ? `${run.score} points` : `Temps : ${run.score >= 999 ? 'non terminé' : chrono(run.score)}`),
    start(run) {
      const w = run.p.walk, side = run.match ? (run.p.n === 1 ? -1.3 : 1.3) : 0, [u, v] = flat(-5 + side, -GLISSE.V + 4.5 + Math.abs(side));
      wear(w);
      put3(w, u, v, Math.PI / 2);
      run.p.guest.cut = true;
      const arrow = document.createElement('i');
      arrow.className = 'vers';
      arrow.hidden = true;
      run.stage.append(arrow);
      const s = (run.s = { arrow, own: group(ctx.moving), t: 0, left: mode === 'copie' || mode === 'portes' ? Infinity : opt('duree') });
      setup[mode](run, s);
      applyStyle(s.own);
      w.onReward = (name, won) => { if (!run.over) s.hook?.(name, won); };
    },
    action(run) { if (!run.p.walk.land()) run.p.padJump = true; },
    button(run, key) { if (key === 'x') run.p.queuedAct = 0; if (key === 'y') run.p.queuedAct = 1; },
    update(run, dt) {
      const s = run.s, w = run.p.walk;
      s.t += dt;
      s.left -= dt;
      // Sorti du parc par-dessus la clôture : on revient à l'entrée.
      if (!inside(w, 1)) { const [u, v] = flat(-5, -GLISSE.V + 4.5); put3(w, u, v, Math.PI / 2); run.p.guest.cut = true; }
      play[mode](run, s, dt, w);
    },
    stop(run) { if (!run.s) return; run.s.own.removeFromParent(); run.p.walk.onReward = null; },
  });
  const defis = [defi('figures', 'Le concours de figures'), defi('lettres', 'Le mot en l’air'), defi('portes', 'La course aux portes'), defi('saut', 'Le saut le plus haut'), defi('copie', 'Le juge demande')];

  // ---------- L'aperçu ----------
  let last = 'plan', since = 0;
  const orbit = (view, far, up) => { const a = 2.6 + since * 0.16; view.pos.set(SKATE.x + Math.sin(a) * far, up, SKATE.z + Math.cos(a) * far * 0.85); view.target.set(SKATE.x, 0.5, SKATE.z); };
  const vue = apercu(ctx, { root: { visible: true }, half: 4, length: 200, floor: () => 0, at: (m) => ({ x: SKATE.x, y: 0, z: SKATE.z, heading: m }) }, {
    ready: () => {}, first: true, front: SETTINGS.map((q) => q[0]), tick: (dt) => { since += dt; },
    near: (spin, view) => {
      if (last === 'engin' && vue.who) { const w = vue.who.walk, a = 0.2 + Math.sin(since * 0.6) * 0.7; view.pos.set(w.pos.x + Math.sin(a) * 4.4, w.pos.y + 1.9, w.pos.z + Math.cos(a) * 4.4); view.target.set(w.pos.x, w.pos.y + 1, w.pos.z); return; }
      orbit(view, last === 'hauteur' ? GLISSE.U * 0.9 + 8 : GLISSE.U + 14, last === 'hauteur' ? 5.5 + GLISSE.high : 17);
    },
  });
  const { changed, open } = vue;
  vue.open = (p) => { vue.who = p; last = 'plan'; since = 0; open(p); wear(p.walk); };
  vue.changed = (key, p) => { if (p) vue.who = p; last = key; if (key === 'engin') since = 0; changed(key, p); };

  const place = (p) => ({
    id: 'glisse', name: 'La Glisse', defis, apercu: vue, gestes,
    settings: SETTINGS.map(([key, title, list]) => ({ id: key, title, names: list.map((v) => v[0]), at: chosen[key], set: (i, who) => {
      chosen[key] = i;
      if (['plan', 'hauteur', 'taille', 'style'].includes(key)) { if (key === 'plan' && i === PLANS.length - 1) clock.seed++; rebuild(); }
      if (key === 'patineurs') ctx.park.skate.crew(opt(key));
      if (key === 'engin' && inside(who.walk)) who.walk.wear(opt(key));
      ctx.open('toast', who.guest, `${list[i][0]}.`);
    } })),
  });
  // Un saut par-dessus la clôture n'arrête pas la partie en cours.
  const playing = (p) => { const run = ctx.park.croix?.defis.runs.get(p); return Boolean(run && run.host.id === 'glisse' && !run.over); };
  ctx.zones.push((p) => (p.guest.riding || !(playing(p) || inside(p.walk)) ? null : { place: place(p) }));
  spot(ctx, SKATE.x, SKATE.z - SKATE.d / 2 + 0.6, 'Préparer La Glisse', 'Rouler', (guest) => ctx.park.fete.playPlace(guest), 1.5);
  // La vitesse et la pesanteur choisies ne valent qu'ici.
  ctx.updaters.push(() => { for (const { walk } of ctx.walkers()) { const on = inside(walk); walk.zest = on ? opt('vitesse') : 1; walk.airy = on ? opt('pesanteur') : 1; } });
  // À deux, chacun ne voit que ses portes et ses lettres.
  ctx.views.push((viewer) => { for (const run of ctx.park.croix?.defis.runs.values() ?? []) if (run.match && run.host.id === 'glisse' && run.s?.own) run.s.own.visible = run.p.guest === viewer; });
  ctx.glisse = { chosen, rebuild, flat, get relief() { return GLISSE; } };
}
