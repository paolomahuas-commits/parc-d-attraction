// 287. Chaque activité est essayée avant chaque mise à jour : on y entre, on la fait tourner quelques
// secondes, on en sort. Un essai échoue si la page signale une erreur, si l'activité n'a pas démarré
// ou si la caméra perd le nord.
//   cd tests && npm install && npm test            tous les essais
//   npm test -- manèges stands                     seulement les familles demandées
//   NOM='défilés|transats' npm test -- parc        seulement les essais dont le nom correspond
const { open } = require('./banc.js');
const hunt = require('./chasse.js');

const only = process.argv.slice(2);
const results = [];

(async () => {
  // Deux manettes factices, pour le jeu à deux.
  const { browser, page, errors, ready } = await open({
    init: () => {
      // La scène d'arrivée en montgolfière tient le promeneur : on la déclare déjà vue.
      try { localStorage.setItem('parc.arrivee2', '1'); } catch { /* sans mémoire */ }
      const pad = (i) => ({ index: i, id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
      const pads = [null, null, null, null];
      window.__plug = () => { pads[0] = pad(0); pads[1] = pad(1); };
      navigator.getGamepads = () => pads;
    },
  });
  console.log(`Jeu prêt en ${(ready / 1000).toFixed(1)} s`);
  const run = (fn, arg) => page.evaluate(fn, arg);
  // Une caméra ou un promeneur à « NaN » : la panne la plus sournoise.
  const sane = () => run(() => {
    const p = window.__parc;
    return [p.camera.position, p.walk.pos].every((v) => [v.x, v.y, v.z].every(Number.isFinite));
  });
  async function test(family, name, body) {
    if (only.length && !only.includes(family)) return;
    if (process.env.NOM && !new RegExp(process.env.NOM).test(name)) return;
    const before = errors.length;
    let failure = null;
    try {
      const verdict = await body();
      if (typeof verdict === 'string') failure = verdict;
      else if (!(await sane())) failure = 'position invalide';
    } catch (e) { failure = e.message.split('\n')[0]; }
    if (!failure && errors.length > before) failure = errors[before].split('\n')[0];
    results.push({ family, name, failure });
    console.log(`${failure ? 'ÉCHEC' : 'ok   '}  ${family} : ${name}${failure ? ` — ${failure}` : ''}`);
  }
  const walkMode = () => run(() => { const p = window.__parc; if (p.app.mode !== 'walk') p.setMode('walk'); p.advance(0.5); });

  await test('parc', 'marcher', async () => {
    await run(() => { window.__parc.ensemble.goPlace(0, 7, 'Entrée'); window.__parc.advance(1); });
    const from = await run(() => window.__parc.walk.pos.toArray());
    await page.keyboard.down('KeyW');
    await run(() => window.__parc.advance(2));
    await page.keyboard.up('KeyW');
    const to = await run(() => window.__parc.walk.pos.toArray());
    if (Math.hypot(to[0] - from[0], to[2] - from[2]) < 1) return 'le promeneur n’avance pas';
  });
  await test('parc', 'ni blocage ni cercle inaccessible', async () => {
    const out = await page.evaluate(`(${hunt.toString()})()`);
    if (out.inaccessibles.length) return `inaccessibles : ${out.inaccessibles.map((s) => s.quoi).join(', ')}`;
  });

  // Les défilés de chars : trois trajets dégagés, des piétons à l'abri, et toujours un défilé après l'autre.
  await test('parc', 'défilés : trajets libres, passants qui s’écartent, un autre ensuite', async () => {
    await walkMode();
    return run(() => {
      const p = window.__parc, d = p.fete.vie.defiles, w = p.walk, names = [];
      for (const [n, path] of d.paths.entries()) for (let s = 0; s <= path.total; s += 1) {
        const a = path.at(s), stuck = w.solids.find((o) => !o.ghost && !(o.low > 3) && (o.hw ? Math.hypot(Math.max(0, Math.abs(a.x - o.x) - o.hw), Math.max(0, Math.abs(a.z - o.z) - o.hd)) : Math.hypot(a.x - o.x, a.z - o.z) - o.r) < 1.1);
        if (stuck) return `trajet ${n} gêné à ${s} m par (${stuck.x.toFixed(1)}, ${stuck.z.toFixed(1)})`;
      }
      const started = d.onStart;
      d.onStart = (name, n) => names.push([name, n]);
      w.pos.set(14, 0, 38);
      for (let i = 0; i < 9000; i++) {
        d.update(0.05, i / 20);
        if (i % 3) continue;
        for (const f of d.floats) {
          const g = f.body?.g;
          if (!g?.visible || g.scale.x < 0.99) continue;
          for (const v of window.__parc.everyone) {
            const q = v.group, at = q.parent?.matrixWorld.elements;
            if (!(at?.[5] > 0.999) || !q.visible || d.pool.includes(v) || q.position.y > 0.6) continue;
            const dx = at[0] * q.position.x + at[8] * q.position.z + at[12] - g.position.x, dz = at[2] * q.position.x + at[10] * q.position.z + at[14] - g.position.z, sin = Math.sin(g.rotation.y), cos = Math.cos(g.rotation.y);
            if (Math.abs(dx * sin + dz * cos) < 3.7 && Math.abs(dx * cos - dz * sin) < 1.5) return `un passant est dans un char (${q.position.x.toFixed(1)}, ${q.position.z.toFixed(1)}), parent ${[at[0], at[8], at[12], at[14]].map((n) => n.toFixed(2))}, écart ${JSON.stringify(d.shifted.get(v) ?? null)}, tour ${i}, char ${[g.position.x, g.position.z, g.rotation.y].map((n) => n.toFixed(2))}`;
          }
        }
      }
      d.onStart = started;
      if (names.length < 2) return 'aucun défilé ne suit le premier';
      if (names.some(([, n]) => n < 2 || n > 10)) return `nombre de chars : ${names.map((e) => e[1])}`;
      return true;
    });
  });

  await test('parc', 'transats : s’allonger, changer de position, bronzer et se relever', async () => {
    await walkMode();
    return run(() => {
      const P = window.__parc, p = P.players[0], w = P.walk, c = P.park.croix, step = (s) => P.advance(s, 0.05);
      p.guest.leave?.();
      const seat = P.park.spots.find((s) => /transat/.test(s.label ?? ''));
      w.pos.set(seat.x + 1, 0, seat.z);
      step(0.3);
      seat.use(p.guest);
      step(1.2);
      if (w.stance?.kind !== 'transat') return `posture : ${w.stance?.kind}`;
      const here = c.here(p);
      if (!here?.gestes?.up || !here.gestes.down) return 'pas de geste allongé';
      for (const s of here.settings) for (let i = 0; i < s.names.length; i++) (s.set(i, p), step(0.2));
      if (here.defis.length < 3) return 'défis manquants';
      for (const d of here.defis) {
        c.defis.play(p, c.placeHost(p, c.here(p)), d);
        step(3);
        if (!c.defis.runs.get(p)) return `${d.id} ne démarre pas`;
        c.defis.close(p);
        step(0.3);
      }
      w.stance.out = true;
      step(1.2);
      return !w.stance || 'on reste allongé';
    });
  });

  // La forêt des cimes : chaque parcours se bâtit, on avance, on tombe, on revient à l'accueil.
  await test('parc', 'les parcours de la forêt des cimes', async () => {
    await walkMode();
    return run(() => {
      const P = window.__parc, c = P.park.croix, p = P.players[0], w = p.walk, sp = P.park.spots.find((q) => q.label === 'Choisir le parcours');
      const home = () => { w.pos.set(sp.x, 0, sp.z); P.advance(0.3, 0.05); return c.here(p); };
      let h = home();
      if (h?.id !== 'cimes') return `à l'accueil, on est « ${h?.id} »`;
      const set = (id, i) => { const o = c.here(p).settings.find((q) => q.id === id); o.set(i, p); };
      const seen = new Set();
      for (let i = 0; i < 12; i++) {
        set('parcours', i);
        set('vies', 2);
        h = home();
        c.defis.play(p, c.placeHost(p, h), h.defis[i % 3]);
        const run = c.defis.runs.get(p), s = run.s;
        if (!s) return `parcours ${i} : rien ne démarre`;
        s.ride.steer = () => ({ x: 0, y: 1 });
        P.advance(6, 0.05);
        if (s.m < 8) return `parcours ${i} : on n'avance pas (${s.m.toFixed(1)} m)`;
        seen.add(s.course.spans.map((q) => q.kind).join());
        if (i === 0) {
          const lives = s.lives;
          s.help = 99; s.lat = 6; s.on = null;
          P.advance(3, 0.05);
          if (s.lives !== lives - 1) return 'tomber ne coûte rien';
        }
        c.defis.close(p);
        P.advance(0.1, 0.05);
        if (w.away || Math.hypot(w.pos.x - sp.x, w.pos.z - sp.z) > 6) return `parcours ${i} : on ne revient pas à l'accueil`;
      }
      if (seen.size < 11) return 'des parcours se ressemblent';
    });
  });

  // La colline aux constellations : on trouve chaque figure, on y monte, on allume toutes ses étoiles.
  await test('parc', 'le voyage dans les étoiles', async () => {
    await walkMode();
    return run(() => {
      const P = window.__parc, c = P.park.croix, p = P.players[0], w = p.walk, E = P.park.fete.etoiles;
      const begin = (i, o) => { c.defis.close(p); w.pos.set(E.home.x, 0, E.home.z); P.advance(0.3, 0.05); const h = c.here(p); if (h?.id !== 'etoiles') return null; for (const k in o) h.settings.find((q) => q.id === k).set(o[k], p); c.defis.play(p, c.placeHost(p, h), h.defis[i]); return c.defis.runs.get(p); };
      for (const figure of [1, 6, 14]) {
        const r = begin(0, { figure, taille: 0 }), s = r?.s;
        if (!s) return `figure ${figure} : rien ne démarre`;
        P.advance(1.2, 0.05);
        s.az = Math.atan2(s.goal.dir.x, s.goal.dir.z);
        s.el = Math.asin(s.goal.dir.y);
        P.advance(5.6, 0.05);
        if (s.phase !== 'marche') return `figure ${figure} : elle n'est pas trouvée`;
        // D'étoile en étoile, par les passerelles.
        for (const q of E.edges) for (const n of [q.a, q.b]) { s.x = E.nodes[n].x; s.z = E.nodes[n].z; P.advance(0.1, 0.05); }
        P.advance(6, 0.05);
        if (!r.over?.win) return `figure ${figure} : ses étoiles allumées, la partie continue`;
      }
      const r = begin(2, { figure: 1, taille: 1 });
      r.s.ride.steer = () => ({ x: 0, y: 1 });
      P.advance(3, 0.05);
      if (!r.score) return 'aucune poussière ramassée';
      c.defis.close(p);
      P.advance(0.1, 0.05);
      if (w.vitrine || Math.hypot(w.pos.x - E.home.x, w.pos.z - E.home.z) > 3) return "on ne revient pas à l'observatoire";
    });
  });

  // La Glisse : tous les plans se bâtissent, le dessin et le sol se suivent, on s'élance et les défis partent.
  await test('parc', 'le skatepark : huit plans, et cinq défis', async () => {
    await walkMode();
    return run(() => {
      const P = window.__parc, c = P.park.croix, p = P.players[0], w = p.walk, G = P.park.fete.glisse;
      const home = () => { w.pos.set(-14, 0, 96.5); w.vel.set(0, 0, 0); P.advance(0.2, 0.05); return c.here(p); };
      const set = (o) => { for (const k in o) c.here(p).settings.find((q) => q.id === k).set(o[k], p); };
      if (home()?.id !== 'glisse') return 'le skatepark n’est pas un lieu';
      for (let plan = 0; plan < 8; plan++) for (const [taille, hauteur] of [[0, 4], [3, 2], [4, 0]]) {
        set({ plan, taille, hauteur });
        if (!G.relief.modules.length || !G.relief.lips.some((l) => l.quarter)) return `plan ${plan} : rien où rouler`;
        home().gestes.down.run(p);
        const top = w.pos.y;
        P.advance(2, 0.05);
        if (top < 0.5 || w.pos.y > top + 4 || !Number.isFinite(w.pos.x)) return `plan ${plan}, taille ${taille} : on ne descend pas de la rampe`;
        home();
      }
      set({ plan: 0, taille: 3, hauteur: 2, engin: 0 });
      for (let i = 0; i < 5; i++) {
        const h = home();
        c.defis.play(p, c.placeHost(p, h), h.defis[i]);
        P.advance(2, 0.05);
        const r = c.defis.runs.get(p);
        if (!r || r.over || w.hero.id !== 'skate') return `défi ${i + 1} : il ne démarre pas`;
        c.confirm(p);
        P.advance(0.2, 0.05);
        if (w.pos.y < 0.3) return `défi ${i + 1} : on ne saute pas`;
        c.defis.close(p);
        P.advance(0.1, 0.05);
      }
      w.wear('walk');
    });
  });

  // La plage : chacun répond selon son caractère, puis reprend sa place ; les jurés ont des goûts.
  await test('parc', 'la plage : les gens répondent, et les jurés ont des goûts', async () => {
    await walkMode();
    return run(() => {
      const P = window.__parc, c = P.park.croix, p = P.players[0], w = p.walk, R = P.park.fete.rencontres, B = P.park.fete.bathers;
      w.wear('walk');
      for (const sort of ['eau', 'debout', 'assis', 'allonge']) for (let mood = 1; mood < 7; mood++) {
        R.setting().set(mood, p);
        const b = B.find((q) => q.sort === sort).v;
        const go = () => { w.stance = null; w.pos.set(b.group.position.x - 1, 0, b.group.position.z); w.vel.set(0, 0, 0); P.advance(0.1, 0.05); };
        go();
        const was = b.group.position.clone();
        for (const way of ['up', 'down']) {
          go();
          const a = c.actions(p)?.[way];
          if (!/Parler|bras/.test(a?.label ?? '')) return `${sort} : pas de geste (${a?.label})`;
          a.run();
          P.advance(0.6, 0.05);
          if (![...R.scenes].length) return `${sort} : aucune réponse`;
          w.pos.x -= 6;
          P.advance(9, 0.05);
          if (b.acting) return `${sort} : ne reprend pas ses occupations`;
        }
        if (sort !== 'debout' && Math.hypot(b.group.position.x - was.x, b.group.position.z - was.z) > 0.1) return `${sort} : n'est pas revenu à sa place`;
      }
      const home = () => { w.stance = null; w.pos.set(167, 0, 87); w.vel.set(0, 0, 0); P.advance(0.3, 0.05); return c.here(p); };
      for (let taste = 0; taste < 6; taste++) for (const forme of [0, 2, 4]) {
        for (const [id, v] of [['gouts', taste], ['forme', forme], ['etages', 0]]) home().settings.find((s) => s.id === id).set(v, p);
        const h = home();
        c.defis.play(p, c.placeHost(p, h), h.defis[0]);
        const r = c.defis.runs.get(p);
        for (let t = 0; t < 40 && !r.over; t += 0.5) { c.press(p, t % 1 ? 'right' : 'down'); P.advance(0.5, 0.05); c.confirm(p); }
        if (!r.over || !(r.score >= 3 && r.score <= 30)) return `concours, goûts ${taste} : note ${r.score}`;
        c.defis.close(p);
        P.advance(0.1, 0.05);
      }
    });
  });

  // L'accrobranche s'est un jour fermée à ses propres grimpeurs : on refait le chemin jusqu'au sommet.
  await test('parc', 'monter à l’accrobranche', async () => {
    await walkMode();
    const at = await run(async () => (await import(new URL('js/layout.js', location.href))).FETE.branches);
    await run(([x, z]) => {
      const w = window.__parc.walk;
      w.pos.set(x, 0, z);
      w.vel.set(0, 0, 0);
    }, [at.x - 19, at.z - 4]);
    await page.keyboard.down('ArrowUp');
    const top = await run(([x, z]) => {
      const p = window.__parc;
      let top = 0;
      for (let i = 0; i < 90; i++) {
        p.walk.camYaw = Math.atan2(p.walk.pos.x - x, p.walk.pos.z - z);
        p.walk.yawGoal = null;
        p.advance(0.06);
        top = Math.max(top, p.walk.pos.y);
      }
      return top;
    }, [at.x - 12, at.z - 4]);
    await page.keyboard.up('ArrowUp');
    if (top < 2.4) return `on reste à ${top.toFixed(1)} m de haut`;
  });

  const rides = await run(() => window.__parc.park.allRides.map((r) => ({ id: r.id, name: r.name })));
  for (const { id, name } of rides) {
    await test('manèges', name, async () => {
      const state = await run((id) => {
        const p = window.__parc;
        if (p.app.mode !== 'walk') p.setMode('walk');
        const guest = p.players[0].guest;
        guest.leave();
        p.ensemble.goRide(p.park.allRides.find((r) => r.id === id));
        p.advance(5);
        const on = !!guest.riding;
        guest.leave();
        p.advance(1);
        return { on };
      }, id);
      if (!state.on) return 'on n’est pas monté';
    });
  }

  // Les nouveaux manèges : chaque réglage est essayé pendant le trajet, sans place perdue ni erreur.
  for (const id of ['surprise', 'double', 'plongeon', 'cinema']) {
    await test('manèges', `tous les réglages : ${id}`, () => run((id) => {
      const p = window.__parc, guest = p.players[0].guest;
      if (p.app.mode !== 'walk') p.setMode('walk');
      guest.leave();
      p.advance(1);
      const ride = p.park.allRides.find((r) => r.id === id);
      p.ensemble.goRide(ride);
      if (guest.base !== ride) return 'on ne monte pas';
      for (let i = 0; i < 120 && ride.waiting; i++) p.advance(0.25, 0.05);
      const bad = () => ride.seat.matrixWorld.elements.some((v) => !Number.isFinite(v));
      for (const o of ride.options) {
        if (['attente', 'photo'].includes(o.id)) continue;
        for (let i = o.names.length - 1; i >= 0; i--) {
          o.at = i;
          o.set?.(i, guest);
          p.advance(0.4, 0.1);
          if (bad()) return `${o.title} : ${o.names[i]} déplace le siège hors du monde`;
        }
      }
      for (let i = 0; i < 4; i++) guest.act(), p.advance(1.2, 0.1);
      if (guest.base !== ride) return 'le passager a perdu sa place';
      const y = ride.seat.matrixWorld.elements[13];
      guest.leave();
      p.advance(1);
      return !bad() && Math.abs(p.walk.pos.x - ride.spot.x) < 6 || `mauvaise descente (${y})`;
    }, id));
  }
  await test('manèges', 'grand huit dessiné à main levée', () => run(() => {
    const p = window.__parc, guest = p.players[0].guest, w = p.park.plus.workshop, $ = (d) => document.querySelector(`#atelier [data-do="${d}"]`);
    guest.leave();
    p.advance(1);
    for (let k = 0; k < 5; k++) {
      w.open(guest);
      $('sketch').click();
      if (!w.drawing) return 'la feuille ne s’ouvre pas';
      $('relief').click();
      $('figures').click();
      if (k) $('random').click();
      else {
        $('clear').click();
        for (let i = 0; i < 260; i++) w.steer(Math.cos(i / 45), Math.sin(i / 45), 0.033);
        w.steer(0, 0, 0.03);
      }
      $('ride').click();
      const ride = guest.base;
      if (ride?.id !== 'atelier') return 'on ne monte pas';
      for (let i = 0; i < 120 && ride.waiting; i++) p.advance(0.25, 0.05);
      const from = ride.laps;
      let t = 0;
      for (; t < 150 && ride.laps === from; t += 0.5) p.advance(0.5, 0.1);
      if (t >= 150) return `tracé ${k} : le train ne revient pas (${Math.round(ride.length)} m)`;
      guest.leave();
      p.advance(0.5);
    }
    return true;
  }));

  // Le turbo : bouton affiché partout où il sert, et un trajet nettement plus long quand on l'emploie.
  for (const id of ['carrousel', 'toboggan', 'tyrolienne', 'elastique', 'catapulte', 'chenille', 'etoiles']) {
    await test('manèges', `turbo : ${id}`, async () => {
      const travel = [];
      for (const fast of [false, true]) {
        await run((id) => {
          const p = window.__parc, guest = p.players[0].guest;
          if (p.app.mode !== 'walk') p.setMode('walk');
          guest.leave();
          p.advance(1);
          p.ensemble.goRide(p.park.allRides.find((r) => r.id === id));
          p.advance(0.5);
        }, id);
        if (await run(() => document.querySelector('#run').hidden)) return 'le bouton Turbo manque';
        if (fast) await page.keyboard.down('ShiftLeft');
        travel.push(await run((id) => {
          const p = window.__parc, seat = p.players[0].guest.base.seat;
          const ride = p.players[0].guest.base;
          for (let i = 0; i < 90 && (i < 4 || ride.waiting); i++) p.advance(0.25, 0.05);
          if (['elastique', 'catapulte'].includes(id)) ride.act?.();
          let far = 0, was = null;
          for (let i = 0; i < 60; i++) {
            p.advance(0.1, 0.05);
            const e = seat.matrixWorld.elements, now = [e[12], e[13], e[14]];
            if (was) far += Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]);
            was = now;
          }
          return far;
        }, id));
        await page.keyboard.up('ShiftLeft');
      }
      await run(() => { window.__parc.players[0].guest.leave(); window.__parc.advance(0.5); });
      if (!(travel[1] > travel[0] * 1.12)) return `${travel.map((v) => v.toFixed(1)).join(' m puis ')} m avec le turbo`;
      if (process.env.MESURES) console.log(`    ${id} : ${travel.map((v) => v.toFixed(1)).join(' m, puis ')} m`);
    });
  }

  const stands = await run(async () => (await import(new URL('js/stands/index.js', location.href))).GAMES.map((g) => g.id));
  for (const [i, id] of stands.entries()) {
    await test('stands', id, async () => {
      await run((i) => { window.__parc.ensemble.goStand(i); window.__parc.advance(1); }, i);
      await page.keyboard.down('Space');
      await run(() => window.__parc.advance(0.8));
      await page.keyboard.up('Space');
      const now = await run(() => { window.__parc.advance(2); return window.__parc.stands.current.game.id; });
      if (now !== id) return `le stand ouvert est « ${now} »`;
    });
  }

  const shows = await run(async () => (await import(new URL('js/shows.js', location.href))).SHOWS.map((s) => s.id));
  for (const [i, id] of shows.entries()) {
    await test('dominos', id, async () => {
      const state = await run((i) => {
        const p = window.__parc;
        if (p.app.mode !== 'domino') p.setMode('domino');
        p.arena.choose(i);
        p.advance(2);
        if (p.arena.state === 'ready') p.arena.act();
        p.advance(3);
        return p.arena.state;
      }, i);
      if (state === 'ready') return 'rien ne tombe';
    });
  }

  const voyages = await run(async () => (await import(new URL('js/rides/index.js', location.href))).RIDES.map((r) => r.name));
  for (const [i, name] of voyages.entries()) {
    await test('voyages', name, async () => {
      await run((i) => { const p = window.__parc; p.immediate = true; if (p.app.mode !== 'coaster') p.setMode('coaster'); p.setRide(i); p.advance(6); }, i);
      if (!(await run(() => !!window.__parc.voyages.world))) return 'le décor ne s’est pas construit';
    });
  }

  await test('voyages', 'les portes de la gare', async () => {
    const missed = [];
    for (let i = 0; i < voyages.length; i++) {
      await walkMode();
      // On se place devant la porte, puis dedans : le voyage annoncé doit partir.
      const got = await run((i) => {
        const p = window.__parc, hub = p.hub, walk = p.walk, portal = hub.portals[i];
        const before = hub.landing(i);
        walk.pos.set(before.x, 0, before.z);
        p.advance(0.3);
        walk.pos.set(portal.x, 0, portal.z);
        p.advance(0.3);
        return p.app.mode === 'coaster' ? p.app.ride : p.app.mode;
      }, i);
      if (got !== i) missed.push(`${voyages[i]} : ${got}`);
    }
    if (missed.length) return missed.join(', ');
  });

  const rivers = await run(async () => (await import(new URL('js/boats/index.js', location.href))).RIVERS.map((r) => r.name));
  for (const [i, name] of rivers.entries()) {
    await test('barques', name, async () => {
      await run((i) => { const p = window.__parc; p.immediate = true; if (p.app.mode !== 'balade') p.setMode('balade'); p.openRiver(i); p.advance(6); }, i);
    });
  }

  await test('pistes', 'aller, rouler, revenir', async () => {
    await walkMode();
    await run(() => window.__parc.travelTo(true));
    await page.keyboard.down('KeyW');
    const there = await run(() => { window.__parc.advance(4); return window.__parc.walk.course === window.__parc.courses; });
    await page.keyboard.up('KeyW');
    await run(() => { window.__parc.travelTo(false); window.__parc.advance(1); });
    if (!there) return 'on n’est pas arrivé';
  });
  await test('pistes', 'la piste dessinée', async () => {
    // Le temps n'avance qu'à la demande : on le fait avancer pour que l'entrée dans la piste se fasse.
    const there = await run(() => { window.__parc.ensemble.creations.drive(); window.__parc.advance(3); return window.__parc.walk.course?.id === 'perso'; });
    await run(() => { window.__parc.ensemble.backToPark(0, 7); window.__parc.advance(1); });
    if (!there) return 'on n’est pas sur la piste';
  });
  await test('neiges', 'traîneau : le stick à droite mène à droite, la trace dorée évite tout, arrivée', async () => walkMode().then(() => run(async () => {
    const P = window.__parc, p = P.players[0], c = P.park.croix, w = p.walk;
    P.ensemble.close();
    await P.ensemble.goSnow();
    P.advance(1, 0.05);
    P.fete.cine?.stop?.();
    w.pos.set(23.5, 0, -1956);
    P.advance(0.5, 0.05);
    if (c.here(p)?.id !== 'hiver-traineau') return `on est à : ${c.here(p)?.id}`;
    for (const o of c.here(p).settings) if (o.names.length < 5) return `réglage trop court : ${o.title}`;
    const set = (id, i) => { const o = c.here(p).settings.find((q) => q.id === id); o.at = i; o.set(i, p); };
    set('longueur', 0);
    set('obstacles', 2);
    c.prepare(p, c.here(p).defis[0]);
    for (const [id, n] of [['chiens', 7], ['race', 10], ['formation', 5], ['traineau', 6], ['charge', 6], ['tenue', 7]]) for (let i = 0; i < n; i++) (set(id, i), c.preps.get(p).apercu.changed(id, p), P.advance(0.1, 0.05));
    c.unprepare(p);
    // Même course, même instant : stick à gauche, puis à droite. Où sont les chiens de tête à l'écran ?
    const ahead = (x) => {
      const host = c.here(p);
      c.defis.play(p, c.placeHost(p, host), host.defis[0]);
      const s = c.defis.runs.get(p).s;
      P.advance(3.5, 0.05);
      s.ride.steer = () => ({ x, y: 0 });
      P.advance(1, 0.05);
      const a = s.ride.thing.position, far = (o) => Math.hypot(o.position.x - a.x, o.position.z - a.z), d = s.pack.dogs.reduce((m, o) => (far(o) > far(m) ? o : m)).position;
      const at = { x: d.x, z: d.z, h: w.camYaw + Math.PI };
      c.defis.close(p);
      w.pos.set(23.5, 0, -1956);
      P.advance(0.5, 0.05);
      return at;
    };
    const left = ahead(-1), right = ahead(1), off = (left.x - right.x) * Math.cos(left.h) + (right.z - left.z) * Math.sin(left.h);
    if (off < 2) return `le stick à droite ne mène pas à droite (écart ${off.toFixed(2)} m)`;
    for (const k of [0, 1]) {
      const host = c.here(p);
      c.defis.play(p, c.placeHost(p, host), host.defis[k]);
      const game = c.defis.runs.get(p), s = game.s;
      P.advance(3.5, 0.05);
      let hits = 0;
      game.flash = () => hits++;
      s.ride.steer = () => ({ x: Math.max(-1, Math.min(1, (s.path(s.m + s.pack.long + 2) - s.lead) * 1.6)), y: 0 });
      for (let i = 0; i < 300 && !game.over; i++) P.advance(0.25, 0.05);
      if (!game.over) return `${host.defis[k].id} ne finit pas`;
      if (hits > 2) return `${hits} chocs en suivant la trace`;
      c.defis.close(p);
      w.pos.set(23.5, 0, -1956);
      P.advance(0.5, 0.05);
    }
  })));
  await test('stands', 'gourmandises : trois questions au plus, quatre choix au plus', async () => run(async () => {
    const { CARTES, compose } = await import('../js/fete/comptoir.js');
    const P = window.__parc, guest = P.players[0].guest;
    for (const kind of Object.keys(CARTES)) for (let turn = 0; turn < 8; turn++) {
      let asked = null, served = false, count = 0, bad = null;
      const park = { fete: { open: (name, who, menu) => { asked = menu; } } };
      compose(park, guest, kind, () => { served = true; });
      while (asked && !bad) {
        const menu = asked;
        asked = null;
        if (++count > 4) bad = `${kind} : trop de questions`;
        else if (menu.items.length > 4) bad = `${kind} : ${menu.items.length} choix à « ${menu.text} »`;
        else if (/personne/.test(menu.text)) bad = `${kind} demande encore pour combien de personnes`;
        else menu.items[(turn + count) % menu.items.length].run();
      }
      if (bad) return bad;
      if (!served) return `${kind} : rien n'est servi`;
      P.advance(0.1, 0.05);
    }
  }));
  await test('parc', 'mer de balles : équipements, grand tour, plongeons et grandes profondeurs', async () => walkMode().then(() => run(() => {
    const P = window.__parc, p = P.players[0], c = P.park.croix, w = p.walk, step = (s, dt = 0.05) => P.advance(s, dt);
    P.ensemble.close();
    P.fete.cine?.stop?.();
    if (w.course) P.ensemble.passToPark();
    p.guest.leave?.();
    const home = () => (w.stance = null, w.pos.set(119.5, 0, 146), w.vel.set(0, 0, 0), (w.vy = 0), step(0.3));
    const set = (id, i) => { const o = c.here(p).settings.find((q) => q.id === id); o.at = i; o.set(i, p); step(0.2); };
    home();
    if (c.here(p)?.id !== 'balles') return 'on n’est pas dans la mer de balles';
    for (const s of c.here(p).settings) if (s.names.length < 5) return `réglage trop court : ${s.title}`;
    for (let i = 0; i < 12; i++) (set('etage', 4), set('chateau', i % 6), set('plan', i), home());
    const play = (id, each) => {
      const host = c.here(p), d = host.defis.find((o) => o.id === id);
      c.defis.play(p, c.placeHost(p, host), d);
      const game = c.defis.runs.get(p);
      step(4);
      for (let i = 0; i < 12 && !game.over; i++) each(game, d);
      const over = game.over;
      c.defis.close(p);
      home();
      return over ? true : `${id} ne finit pas (${game.score})`;
    };
    // On se pose en haut de chaque équipement, puis l'on retombe au milieu des balles.
    const visit = (game, d) => {
      for (const j of c.here(p).jeux()) {
        if (game.over) return;
        w.stance = null;
        const [tx, tz, ty] = j.perch ?? [...j.out(119.5, 151), 3]; // le canon n'a pas de point haut : on y vole
        w.pos.set(tx, ty + 0.1, tz);
        w.vy = 0;
        step(0.1);
        w.stance = null;
        w.pos.set(121.4, 2.2, 149.9); // à l'écart du pont de singe, qui traverse le milieu
        step(0.25);
        d.action?.(game);
        step(1, 0.1);
      }
    };
    set('etage', 3);
    set('chateau', 0);
    for (const id of ['tour', 'plongeons']) { const r = play(id, visit); if (r !== true) return r; }
    // Une mer profonde : on reste à la surface, et l'on rentre.
    set('fond', 4);
    const high = w.pos.y;
    set('fond', 1);
    set('taille', 0);
    const back = [w.pos.x, w.pos.z];
    if (high < 10) return `surface à ${high} m`;
    return Math.hypot(back[0] - 119.5, back[1] - 148) < 20 ? true : `retour manqué : ${back}`;
  })));
  // Le joueur marche vraiment (touche avancer) : il monte sans sauter, et le flanc l'arrête.
  await test('parc', 'mer de balles : monter à pied, être arrêté par le flanc, trois tailles', async () => walkMode().then(() => run(() => {
    const P = window.__parc, p = P.players[0], c = P.park.croix, w = p.walk;
    P.ensemble.close();
    P.fete.cine?.stop?.();
    if (w.course) P.ensemble.passToPark();
    p.guest.leave?.();
    const go = (x, y, z) => { w.stance = null; w.pos.set(x, y, z); w.vel.set(0, 0, 0); w.vy = 0; P.advance(0.2, 0.05); };
    const set = (id, i) => { const o = c.here(p).settings.find((q) => q.id === id); o.at = i; o.set(i, p); P.advance(0.1, 0.05); };
    const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyW', key: 'KeyW', bubbles: true }));
    const walk = (points, seconds) => {
      key('keydown');
      let t = 0;
      for (const [x, z] of points) while (t++ < seconds * 20 && !w.stance) {
        const dx = x - w.pos.x, dz = z - w.pos.z;
        if (Math.hypot(dx, dz) < 0.35) break;
        w.camYaw = Math.atan2(-dx, -dz);
        P.advance(0.05, 0.05);
      }
      key('keyup');
      w.vel.set(0, 0, 0);
    };
    go(119.5, 0, 146);
    P.advance(4, 0.05);
    const wrong = [];
    set('etage', 1);
    for (const [first, grand] of [[2, 1], [4, 1], [5, 1], [7, 1], [9, 1], [10, 1], [4, 3], [10, 4]]) {
      set('ampleur', grand);
      set('premier', first);
      const j = c.here(p).jeux()[0], name = `${j.kind} ×${j.G}`, [a, b, top] = j.ramp, A = j.out(...a), B = j.out(...b), ux = B[0] - A[0], uz = B[1] - A[1], L = Math.hypot(ux, uz);
      go(A[0] - (ux / L) * 0.6, 0, A[1] - (uz / L) * 0.6);
      const ground = w.pos.y;
      walk([B], 16);
      if (w.pos.y - ground < top * j.G * 0.85) wrong.push(`${name} : monté à ${(w.pos.y - ground).toFixed(1)} sur ${top * j.G}`);
      // De côté, au quart de la volée : on ne doit pas passer au travers.
      const mx = A[0] + ux * 0.28, mz = A[1] + uz * 0.28, sx = -uz / L, sz = ux / L, W = 2 * j.G;
      go(mx + sx * W, 0, mz + sz * W);
      walk([[mx - sx * W, mz - sz * W]], 3);
      const side = (w.pos.x - mx) * sx + (w.pos.z - mz) * sz;
      if (top * j.G * 0.28 < 1.9 && side < 0) wrong.push(`${name} : traversé (${side.toFixed(1)})`);
      if (j.chute) {
        const way = [];
        for (let k = 1; k >= 0; k -= 0.02) { const q = j.chute(k); way.push(j.out(q[0], q[2])); }
        const q = j.chute(1.06), [x, z] = j.out(q[0], q[2]);
        go(x, 0, z);
        walk(way, 40);
        if (w.pos.y < top * j.G - 0.6) wrong.push(`${name} : spirale remontée à ${w.pos.y.toFixed(1)}`);
      }
    }
    set('ampleur', 1);
    set('taille', 1);
    go(119.5, 0, 146);
    P.advance(4, 0.05);
    return wrong.length ? wrong.join(', ') : true;
  })));
  await test('parc', 'autos tamponneuses : rampes à double sens et six défis', async () => walkMode().then(() => run(() => {
    const P = window.__parc, p = P.players[0], c = P.park.croix, step = (s, dt = 0.05) => P.advance(s, dt);
    if (p.walk.course) P.ensemble.passToPark();
    P.fete.cine?.stop?.(); // l'arrivée met les défis en pause
    const ride = P.park.allRides.find((r) => r.id === 'autos');
    p.guest.board(ride);
    step(1);
    const set = (id, i) => { const o = ride.options.find((q) => q.id === id); o.at = i; o.set(i); step(0.2); };
    for (const o of ride.options) if (o.names.length < 5) return `réglage trop court : ${o.title}`;
    for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) (set('etages', i), set('descente', k), set('palier', (i + k) % 5));
    set('etages', 3);
    set('descente', 0);
    set('palier', 2);
    // Jusqu'au troisième étage, puis retour par le même chemin.
    const me = ride.mine, M = 4.8, way = [[-9.5, M], [5.7, M], [5.7, 0], [5.7, -M], [-5.7, -M], [-5.7, 0], [-5.7, M], [5.7, M], [5.7, 0]], high = [];
    for (const o of ride.cars) if (o !== me) (o.out = true);
    me.g.position.set(-52, 0.12, -84 + M);
    me.h = 0;
    for (const [gx, gz] of [...way, ...[...way].reverse()]) {
      for (let n = 0; n < 300; n++) {
        const dx = gx - 42 - me.g.position.x, dz = gz - 84 - me.g.position.z, d = Math.hypot(dx, dz);
        if (d < 0.7) break;
        me.v.set((dx / d) * 4, (dz / d) * 4);
        step(0.05);
      }
      high.push(Math.round(me.h));
    }
    if (high[8] !== 9 || high[17] !== 0) return `hauteurs : ${high}`;
    for (const d of ride.defis) {
      c.defis.play(p, c.host(p), d);
      const game = c.defis.runs.get(p);
      // La difficulté ralentit parfois l’horloge du défi : 150 s peuvent en durer 200.
      for (let i = 0; i < 260 && !game.over; i++) step(1, 0.1);
      const over = Boolean(game.over);
      c.defis.close(p);
      step(0.3);
      if (!over) return `${d.id} ne finit pas (${Math.round(game.time)} s au compteur, allure ${game.tempo})`;
    }
    p.guest.leave();
    step(1);
    return ride.defis.length >= 6 ? true : 'moins de six défis';
  })));
  await test('parc', 'montagnes russes : tailles, figures en plus et tours à la suite', async () => run(() => {
    const P = window.__parc, p = P.players[0];
    if (p.walk.course) P.ensemble.passToPark();
    for (const id of ['grand', 'faucon']) {
      const ride = P.park.allRides.find((r) => r.id === id);
      p.guest.board(ride);
      P.advance(0.5, 0.05);
      const set = (key, i) => { const o = ride.options.find((q) => q.id === key); if (o.names.length < 5) throw new Error(`${key} trop court`); o.at = i; o.set(i, p.guest); };
      const short = ride.track.length;
      for (let i = 0; i < 5; i++) {
        set('figures', i);
        set('parcours', 4);
        const t = ride.track, ends = t.P[0].distanceTo(t.P[t.N - 1]);
        if (t.length < short * 1.5) return `${id} : ${Math.round(t.length)} m seulement`;
        if (ends > 2) return `${id} : le circuit ne se referme pas (${ends.toFixed(1)} m)`;
      }
      set('figures', 0);
      set('tours', 1);
      P.advance(1, 0.05);
      let n = 0;
      for (; n < 4000; n++) {
        P.advance(0.1, 0.05);
        if (n > 100 && ride.resting > 0 && ride.speed < 0.1) break;
      }
      const laps = ride.laps;
      p.guest.leave();
      P.advance(0.3, 0.05);
      if (laps !== 2) return `${id} : ${laps} tours au lieu de 2`;
    }
    return true;
  }));
  await test('parc', 'Grand Prix : tracés sains, courses qui se terminent, zone que l’on traverse à pied', async () => run(async () => {
    const P = window.__parc, p = P.players[0];
    if (p.walk.course) P.ensemble.passToPark();
    const { course, clash, SHAPES } = await import(new URL('js/plus/karts.js', location.href));
    for (let shape = 0; shape < SHAPES.length; shape++) for (const [size, floors] of [[0, 0], [0, 1], [1, 2], [1, 5], [3, 3]]) {
      const line = course({ shape, size, floors }), name = `${SHAPES[shape].name}, taille ${size}, relief ${floors}`;
      if (clash(line, line.width)) return `${name} : deux tronçons se touchent`;
      if (line.some((q) => Math.abs(q.bend) < 3.5)) return `${name} : virage trop serré`;
      if (line.some((q) => Math.abs(q.slope) > 0.5)) return `${name} : pente trop raide`;
    }
    const ride = P.park.allRides.find((r) => r.id === 'karts'), k = ride.karts;
    p.guest.board(ride);
    P.advance(0.3, 0.05);
    const set = (id, i) => { const o = ride.options.find((q) => q.id === id); o.at = i; o.set(i, p.guest); };
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'z' }));
    let bad = null;
    for (const [shape, size, floors, level] of [[0, 0, 0, 2], [5, 0, 1, 4], [2, 1, 2, 3]]) {
      set('conduite', 4);
      set('tours', 0);
      set('circuit', shape);
      set('parcours', size);
      set('etages', floors);
      set('objets', 5);
      set('niveau', level);
      ride.waiting = false;
      let still = 0;
      for (let n = 0; n < 2400 && k.phase !== 'finished'; n++) {
        P.advance(0.05, 0.05);
        if (k.phase !== 'race') continue;
        for (const q of k.field) if (q.g.visible && Math.abs(q.lane) > k.line.width / 2) bad = 'un kart sort de la piste';
        still = Math.abs(k.field[0].v) < 1 ? still + 1 : 0;
        if (still > 80) bad = 'kart coincé';
      }
      if (k.phase !== 'finished') bad ??= `course ${shape} jamais finie`;
      if (!bad) ride.act();
    }
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'z' }));
    p.guest.leave();
    P.advance(0.3, 0.05);
    if (k.set.size) bad ??= 'le circuit n’est pas revenu dans le parc';
    for (const id of ['circuit', 'objets', 'etages']) set(id, 0);
    if (bad) return bad;
    // La zone n'est plus une boîte fermée : on la traverse.
    const blocked = p.walk.solids.find((s) => s.hw > 10 && Math.abs(s.x - ride.spot.x - 8) < 20 && Math.abs(s.z - ride.spot.z - 21) < 14);
    return !blocked || 'le circuit est encore fermé aux promeneurs';
  }));
  await test('parc', 'escalade : les bandes lisses se franchissent en sautant, de trois façons', async () => run(async () => {
    const P = window.__parc, p = P.players[0], c = P.park.croix;
    if (p.walk.course) P.ensemble.passToPark();
    const wall = (await import(new URL('js/layout.js', location.href))).FETE.escalade;
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
    const near = () => { p.walk.stance = null; p.walk.pos.set(wall.x, 0.3, wall.z - 1.1); P.advance(0.3, 0.05); };
    near();
    const list = c.here(p)?.settings ?? [];
    if (list.length < 6 || list.some((s) => s.names.length < 5)) return 'moins de six réglages à cinq choix';
    const set = (id, i) => c.here(p).settings.find((s) => s.id === id).set(i, p);
    for (const mode of [0, 1, 2]) {
      near();
      set('rochers', 0);
      set('sauts', mode);
      p.guest.spot.use(p.guest);
      P.advance(0.8, 0.05);
      if (!p.walk.stance) return 'on ne monte pas';
      key('keydown', 'KeyW');
      for (let n = 0; n < 900 && !p.walk.stance?.top; n++) {
        const s = p.walk.stance;
        if (!s) return `mode ${mode} : tombé`;
        if (mode === 1 && n % 12 === 0 && !s.goal) { key('keydown', 'Space'); P.advance(0.05, 0.05); key('keyup', 'Space'); }
        if (mode === 2 && !s.goal) {
          if (n % 4 === 0 && s.charge === null && s.cool <= 0) key('keydown', 'Space');
          else if (s.charge > 0.05 && Math.abs(s.force() - 1) < 0.08) key('keyup', 'Space');
        }
        P.advance(0.05, 0.05);
      }
      key('keyup', 'KeyW');
      key('keyup', 'Space');
      if (!p.walk.stance?.top) return `mode ${mode} : sommet jamais atteint`;
    }
    near();
    set('sauts', 0);
    return true;
  }));
  await test('neiges', 'patinoire et luge', async () => {
    await run(async () => { await window.__parc.ensemble.goSnow(true); window.__parc.advance(5); });
    const there = await run(() => window.__parc.walk.course?.id === 'neiges');
    await run(() => { window.__parc.players[0].guest.leave(); window.__parc.ensemble.leaveSnow(); window.__parc.advance(3); });
    if (!there) return 'on n’est pas au Parc des neiges';
  });
  await test('neiges', 'le portail se traverse à pied, aller et retour', async () => run(async () => {
    const p = window.__parc, w = p.walk, e = p.ensemble;
    // L'essai précédent finit dans la cabine : on en descend d'abord.
    p.advance(12);
    p.players[0].guest.leave();
    e.passToPark();
    p.advance(0.5);
    const pass = async (g) => {
      const a = g.at(1.5), from = w.course;
      w.pos.set(a.x, 0, a.z);
      w.vel.set(0, 0, 0);
      p.advance(0.1);
      for (let i = 0; i < 16 && w.course === from && !e.passing; i++) {
        w.pos.x -= Math.sin(g.facing) * 0.25;
        w.pos.z -= Math.cos(g.facing) * 0.25;
        p.advance(0.05);
      }
      p.advance(0.3);
      for (let i = 0; i < 300 && e.passing; i++) await new Promise((r) => setTimeout(r, 100));
      p.fete.cine.stop();
      p.advance(0.3);
      return w.course?.id ?? 'parc';
    };
    const there = await pass(e.gate);
    if (there !== 'neiges') return `à l’aller : ${there}`;
    const back = await pass(e.neiges.gate);
    return back === 'parc' ? true : `au retour : ${back}`;
  }));
  await test('neiges', 'la glace vit : gestes, chutes, main tendue et cinq défis', async () => run(async () => {
    const P = window.__parc, p = P.players[0], c = P.park.croix, step = (s, dt = 0.05) => P.advance(s, dt);
    await P.ensemble.goSnow();
    step(0.5);
    const go = (x, z) => (P.walk.pos.set(x, 0, z - 2000), step(0.3));
    go(-21, 1.5);
    const host = c.here(p);
    if (host?.defis?.length !== 5) return `défis : ${host?.defis?.length}`;
    for (const d of host.settings) if (d.names.length < 5) return `réglage trop court : ${d.title}`;
    // Un patineur tombé tout près remplace la figure par une main tendue : on attend qu'il se relève.
    for (let i = 0; i < 20 && c.actions(p).up?.label !== 'Figure'; i++) step(0.5);
    const before = c.actions(p);
    if (!before.up || !before.down) return 'les deux gestes manquent';
    if (!P.walk.skating) return 'on ne patine pas à pied';
    before.up.run();
    step(0.5);
    if (!P.walk.hero.act) return 'la figure ne part pas';
    step(2.5);
    for (const d of host.defis) {
      c.defis.play(p, c.placeHost(p, c.here(p)), d);
      const game = c.defis.runs.get(p);
      step(4);
      if (!game?.s?.skaters?.length) return `${d.id} ne démarre pas`;
      const people = game.s.people, me = game.s.skaters[0];
      if (d.id === 'patin-debout') {
        const k = people.all.find((o) => o.kind !== 'chenille' && !o.fall);
        people.tumble(k);
        step(0.2);
        Object.assign(me, { x: k.x + 1, z: k.z });
        game.def.action(game, null, p);
        if (game.score !== 1) return 'la main tendue ne relève personne';
      }
      for (let i = 0; i < 12 && !game.over; i++) (i % 3 ? game.def.button(game, 'xy'[i % 2], p) : game.def.action(game, null, p), step(0.8, 0.1));
      c.defis.close(p);
      step(0.3);
    }
    go(-21, 16);
    return P.walk.skating ? 'les patins restent aux pieds' : true;
  }));
  await test('neiges', 'luge, ski et surf : aperçu, descente et retour', async () => run(async () => {
    const p = window.__parc, me = p.players[0], croix = p.park.croix;
    await p.ensemble.goSnow();
    p.advance(0.5);
    for (const label of ['Faire de la luge', 'Descendre à ski', 'Descendre en surf']) {
      const spot = p.park.spots.find((s) => s.label === label);
      me.walk.pos.set(spot.x, 0, spot.z);
      p.advance(0.3);
      croix.prepare(me, croix.here(me).defis[0]);
      const choose = (title, i) => { const item = croix.items(me).find((o) => o.title === title); while (item.at() !== i) item.step(1); };
      choose('Durée', 0);
      choose('Piste', 13);
      p.advance(1);
      if (!me.walk.vitrine || me.walk.vitrine.pos.x < 1000) return `${label} : pas d’aperçu`;
      croix.confirm(me);
      const play = croix.defis.runs.get(me);
      for (let i = 0; i < 400 && !play.over; i++) p.advance(0.1);
      if (!play.over) return `${label} : la descente ne finit pas`;
      if (play.s.t > 30) return `${label} : ${play.s.t} s pour une piste de dix secondes`;
      croix.defis.close(me);
      p.advance(0.5);
      if (me.walk.away || Math.hypot(me.walk.pos.x - spot.x, me.walk.pos.z - spot.z) > 6) return `${label} : on ne revient pas au départ`;
    }
    p.ensemble.passToPark();
    p.advance(0.5);
  }));
  await test('neiges', 'avalanche : aperçu, trois défis, rattrapé, refuge, à deux', async () => run(async () => {
    const p = window.__parc, me = p.players[0], c = p.park.croix;
    await p.ensemble.goSnow();
    p.advance(0.5);
    const spot = p.park.spots.find((s) => s.label === 'Fuir devant l’avalanche'), here = () => { me.walk.pos.set(spot.x, 0, spot.z); p.advance(0.2); return c.here(me); };
    if (here()?.id !== 'hiver-avalanche') return `on est à : ${c.here(me)?.id}`;
    if (c.here(me).settings.some((s) => s.names.length < 5)) return 'un réglage a moins de cinq choix';
    c.prepare(me, c.here(me).defis[0]);
    p.advance(1);
    if (!me.walk.vitrine) return 'pas d’aperçu';
    c.confirm(me);
    for (const i of [0, 1, 2]) {
      if (i) { const place = here(); c.defis.play(me, c.placeHost(me, place), place.defis[i]); }
      const play = c.defis.runs.get(me);
      p.advance(4, 0.1);
      if (i === 2) play.shared.av.m = play.s.z - 1;
      else play.s.z = play.s.end - 3;
      for (let k = 0; k < 60 && !play.over; k++) p.advance(0.1, 0.1);
      if (!play.over) return `le défi ${i + 1} ne finit pas`;
      if (!i && !play.over.win) return 'le refuge ne fait pas gagner';
      if (i === 2 && play.over.win) return 'rattrapé, mais gagnant';
      c.defis.close(me);
      p.advance(0.3, 0.1);
      if (me.walk.vitrine || me.walk.away || Math.hypot(me.walk.pos.x - spot.x, me.walk.pos.z - spot.z) > 6) return `défi ${i + 1} : on ne revient pas au départ`;
    }
    p.joinSecond();
    p.advance(0.3);
    const place = here();
    p.players[1].walk.pos.set(spot.x + 1.5, 0, spot.z);
    p.advance(0.2);
    c.defis.play(me, c.placeHost(me, place), place.defis[0]);
    const [a, b] = p.players.map((o) => c.defis.runs.get(o)), one = a?.shared.av && a.shared.av === b?.shared.av;
    c.defis.close(me);
    c.defis.close(p.players[1]);
    p.leaveSecond();
    p.ensemble.passToPark();
    p.advance(0.5);
    return one ? undefined : 'les deux joueurs n’ont pas la même avalanche';
  }));
  await test('créations', 'feu d’artifice', async () => {
    await walkMode();
    await run(() => { window.__parc.ensemble.creations.launch(); window.__parc.advance(6); });
  });
  await test('créations', 'mon stand', async () => {
    await walkMode();
    await run(() => { window.__parc.ensemble.creations.play(); window.__parc.advance(3); });
    if (!(await run(() => window.__parc.app.mode === 'stands'))) return 'le stand ne s’ouvre pas';
  });
  await test('menus', 'les écrans de « Ma partie »', async () => {
    await walkMode();
    await run(() => {
      const c = window.__parc.ensemble.compte;
      for (const screen of ['home', 'backup', 'feedback', 'report', 'buttons', 'news', 'seasons', 'privacy', 'parents', 'diagnostic', 'reset']) c[screen]();
      window.__parc.ensemble.close();
      window.__parc.advance(0.5);
    });
  });
  await test('menus', 'qualité d’image et saisons', async () => {
    await walkMode();
    await run(() => {
      const p = window.__parc;
      for (const s of ['aucune', ...p.ensemble.saisons.calendar().map((s) => s.id), 'auto']) { p.ensemble.saisons.set(s); p.advance(0.2); }
      for (const q of ['legere', 'moyenne', 'haute', 'auto']) { p.confort.set('quality', q); p.advance(0.2); }
    });
  });
  await test('menus', 'défis : le panneau, la difficulté, puis la fin en deux temps', async () => {
    await walkMode();
    return run(() => {
      const P = window.__parc, p = P.players[0], c = P.park.croix, d = c.defis, open = () => d.open(p, c.placeHost(p, c.here(p)));
      if (P.walk.course) P.ensemble.passToPark();
      p.guest.leave?.();
      P.ensemble.close();
      P.fete.cine?.stop?.();
      P.walk.pos.set(119.5, 0, 146);
      P.advance(0.5, 0.05);
      open();
      const first = d.menus.get(p), names = first.root.querySelectorAll('.carte strong');
      if ([...names].some((n) => !n.textContent)) return 'un défi sans nom';
      d.press(p, 'down');
      if (first.at !== 1) return 'la liste ne descend pas';
      for (let i = 0; i < 6; i++) d.press(p, 'right');
      if (first.root.querySelector('.niveau strong').textContent !== 'Champion') return 'la difficulté ne monte pas';
      d.confirm(p);
      const game = d.runs.get(p);
      if (!(game?.tempo > 1.3)) return `allure : ${game?.tempo}`;
      P.advance(0.5, 0.05);
      game.score = 3;
      d.end(p, true, 'Gagné !');
      P.advance(0.3, 0.05);
      d.confirm(p);
      if (game.choices) return 'un appui en trop saute le résultat';
      if (!/Vous avez gagné/.test(game.root.querySelector('.fin h3').textContent)) return 'la victoire ne se dit pas';
      P.advance(1, 0.05);
      d.confirm(p);
      if (game.choices?.length < 3) return 'les choix ne viennent pas ensuite';
      P.advance(0.6, 0.05);
      if (!d.button(p, 'y') || !d.menus.has(p)) return `Y ne rouvre pas le panneau : ${[d.state(p), c.here(p)?.id, P.walk.pos.toArray().map((n) => n.toFixed(1)), game.time.toFixed(2), game.over.since?.toFixed(2)]}`;
      d.press(p, 'down');
      for (let i = 0; i < 6; i++) d.press(p, 'left');
      for (let i = 0; i < 2; i++) d.press(p, 'right');
      d.back(p);
      return d.state(p) === null || 'le panneau reste ouvert';
    });
  });
  await test('son', 'toutes les musiques', async () => {
    await run(() => {
      const { music, sound } = window.__parc;
      sound.unlock();
      music.attach(sound.ctx, sound.master, sound.noise);
      music.intensity = 1;
      for (const name of music.names) { music.play(name); music.schedule(sound.ctx.currentTime + 6); }
    });
  });

  for (const [label, enter] of [['du Parc des neiges', 'snow'], ['de la piste dessinée', 'track']]) {
    await test('retours', `« Promenade » ramène à la fête au retour ${label}`, async () => {
      await walkMode();
      const back = await run(async (enter) => {
        const p = window.__parc;
        if (enter === 'snow') await p.ensemble.goSnow();
        else p.ensemble.creations.drive();
        p.advance(2);
        const there = !!p.walk.course;
        document.querySelector('#hud .top > [data-go="menu"]').click();
        p.advance(1);
        document.querySelector('.ticket[data-go="walk"]').click();
        p.advance(1);
        return { there, still: !!p.walk.course };
      }, enter);
      if (!back.there) return 'on n’y est pas allé';
      if (back.still) return 'on y est resté';
    });
  }
  await test('à deux', 'rejoindre, regarder, repartir', async () => {
    await walkMode();
    const out = await run(() => {
      const p = window.__parc;
      window.__plug();
      p.joinSecond();
      p.advance(1);
      const joined = p.players.length;
      p.ensemble.spectate(p.players[0]);
      p.advance(1);
      p.ensemble.stopWatching();
      p.advance(1);
      p.leaveSecond();
      p.advance(1);
      return { joined, left: p.players.length };
    });
    if (out.joined !== 2) return 'le second joueur n’est pas arrivé';
    if (out.left !== 1) return 'le second joueur n’est pas reparti';
  });

  // 151 à 200 : les aventures, les ateliers, les pistes chronométrées, le zoom et la mémoire.
  const envie = (fn, arg) => page.evaluate(fn, arg);
  const until = (done) => envie((src) => {
    const p = window.__parc, ok = (0, eval)(src);
    for (let i = 0; i < 80 && !ok(p); i++) p.advance(2);
    return ok(p);
  }, done.toString());
  await test('envie', 'tous les écrans des aventures', async () => {
    await walkMode();
    const empty = await envie(() => {
      const p = window.__parc, e = p.envie, out = [];
      const screens = {
        accueil: () => e.home(), missions: () => e.missions(), histoire: () => e.story_(), trophées: () => e.trophies(), bilan: () => e.summary(),
        quêtes: () => e.quetes.home(), pistes: () => e.pistes.home(), défis: () => e.defis.home(), boutique: () => e.boutique.home(),
        tenues: () => e.boutique.outfits(), véhicules: () => e.boutique.vehicles(), effets: () => e.boutique.effects(), parcelle: () => e.boutique.parcels(),
        compagnons: () => e.compagnons.home(), chambre: () => e.monde.room(), carte: () => e.monde.map(), album: () => e.escales.album(),
        aquarium: () => e.escales.aquarium(), ateliers: () => e.ateliers.home(), créateur: () => e.ateliers.creator(),
        énigmes: () => e.ateliers.puzzles(), machine: () => e.ateliers.machineHome(),
      };
      for (const [name, open] of Object.entries(screens)) {
        open();
        p.advance(0.3);
        if (!p.fete.screen.isOpen || !document.querySelector('#fete-screen h2').textContent) out.push(name);
        p.fete.screen.close();
        p.advance(0.1);
      }
      return out;
    });
    if (empty.length) return `écrans muets : ${empty.join(', ')}`;
  });
  await test('envie', 'tenir son stand : ouvrir, préparer, fermer', async () => {
    await walkMode();
    const seen = await envie(() => {
      const p = window.__parc, shop = p.envie.quetes.shop;
      shop.open();
      p.advance(1);
      const out = [p.walk.stance?.kind, Boolean(shop.shift), document.body.classList.contains('vendeur')];
      shop.close();
      p.advance(0.3);
      return [...out, p.walk.stance, document.body.classList.contains('vendeur')];
    });
    if (JSON.stringify(seen) !== JSON.stringify(['vendor', true, true, null, false])) return JSON.stringify(seen);
  });
  await test('envie', 'les énigmes de dominos ont leur solution', async () => {
    await walkMode();
    const count = await envie(async () => (await import(new URL('js/envie/catalogue.js', location.href))).PUZZLES.length);
    for (let i = 0; i < count; i++) {
      await envie(async (i) => {
        const { PUZZLES } = await import(new URL('js/envie/catalogue.js', location.href));
        const a = window.__parc.envie.ateliers;
        a.launch(a.puzzleShow(PUZZLES[i], 0));
      }, i);
      if (!(await until((p) => p.arena.state === 'done' && p.arena.fallen === p.arena.total))) return `énigme ${i + 1} : la chaîne s’arrête`;
    }
  });
  await test('envie', 'un parcours dessiné et la machine tombent en entier', async () => {
    await envie(() => {
      const a = window.__parc.envie.ateliers;
      a.creator();
      a.draft.points = [[-8, -4], [0, -5], [7, 1], [-1, 5]];
      a.playDraft();
    });
    if (!(await until((p) => p.arena.state === 'done' && p.arena.fallen === p.arena.total))) return 'le parcours s’arrête';
    await envie(() => {
      window.__parc.envie.ateliers.machineHome();
      [...document.querySelectorAll('#fete-screen .grid button')].find((b) => b.textContent.startsWith('Lancer')).click();
    });
    if (!(await until((p) => p.arena.state === 'done' && p.arena.fallen === p.arena.total))) return 'la machine s’arrête';
  });
  await test('envie', 'les sept chapitres rallument la fête', async () => {
    await walkMode();
    const chapter = await envie(async () => {
      const { CHAPTERS } = await import(new URL('js/envie/catalogue.js', location.href));
      const p = window.__parc, e = p.envie;
      for (const c of CHAPTERS) {
        for (const task of c.tasks) e.add(task.key, task.goal);
        p.advance(2);
      }
      return e.data.chapter;
    });
    if (chapter !== 8) return `histoire arrêtée au chapitre ${chapter}`;
  });
  await test('envie', 'le tapis volant s’achète et s’envole', async () => {
    await walkMode();
    await envie(() => {
      const p = window.__parc;
      p.ensemble.goPlace(0, 7, 'Entrée');
      p.fete.jetons = 5000;
      p.envie.boutique.vehicles();
      [...document.querySelectorAll('#fete-screen .grid button')].find((b) => b.textContent.startsWith('Tapis volant')).click();
      p.fete.screen.close();
      p.advance(0.5);
    });
    await page.keyboard.down('Space');
    const height = await envie(() => { window.__parc.advance(3); return window.__parc.walk.pos.y; });
    await page.keyboard.up('Space');
    await envie(() => { window.__parc.advance(6); window.__parc.setTravel('walk'); window.__parc.advance(0.5); });
    if (!(height > 3)) return `il reste à ${height.toFixed(1)} m`;
  });
  await test('envie', 'le zoom rapproche la caméra', async () => {
    await walkMode();
    const distance = () => envie(() => window.__parc.camera.position.distanceTo(window.__parc.walk.pos));
    // Après un feu d'artifice, le regard reste levé : on le remet droit avant de mesurer.
    await envie(() => {
      const p = window.__parc;
      p.ensemble.goPlace(0, 7, 'Entrée');
      p.walk.watch = p.walk.pitchGoal = null;
      p.walk.recentre();
      p.advance(2);
    });
    const far = await distance();
    await page.keyboard.press('KeyK');
    await page.keyboard.press('KeyK');
    await envie(() => window.__parc.advance(2));
    const near = await distance();
    await page.keyboard.press('KeyK');
    await envie(() => window.__parc.advance(1));
    if (!(near < far * 0.6)) return `de ${far.toFixed(1)} à ${near.toFixed(1)} m`;
  });
  await test('envie', 'étoiles, ballons et points retrouvés après rechargement', async () => {
    await walkMode();
    await envie(() => {
      const p = window.__parc, star = p.walk.starList[3];
      p.walk.popped = 7;
      p.walk.score = 340;
      p.walk.pos.set(star.m.position.x, Math.max(0, star.y - 1.4), star.m.position.z);
      p.advance(1.5);
      p.envie.save();
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__parc && document.getElementById('loading').hidden, null, { timeout: 180000 });
    const back = await envie(() => { window.__parc.setMode('walk'); window.__parc.advance(1); const w = window.__parc.walk; return [w.popped, w.score, w.starList[3].got]; });
    if (back[0] !== 7 || back[1] !== 340 || !back[2]) return `retrouvé : ${back.join(', ')}`;
  });

  await test('envie', 'la sauvegarde garde les aventures, même avec photos et fantômes', async () => {
    await walkMode();
    const bad = await envie(async () => {
      const p = window.__parc, e = p.envie;
      const image = `data:image/jpeg;base64,${'A'.repeat(14000)}`;
      for (let i = 0; i < 8; i++) e.escales.keep(`Essai ${i}`, { id: 'ocean', name: 'Océan' }, image);
      const path = Array.from({ length: 900 * 4 }, (_, i) => (i % 97) + 0.25);
      for (const track of e.pistes.tracks) e.pistes.finished(p.players[0], { track, t: 40, path });
      e.save();
      let blob = null;
      const compte = p.ensemble.compte, keep = compte.api.download;
      compte.api.download = async (name, ext, b) => { blob = b; return ''; };
      compte.toFile();
      compte.api.download = keep;
      const saved = JSON.parse(await blob.text()).cles;
      const size = JSON.stringify(saved).length;
      if (!saved['.envie']) return 'la progression manque dans la sauvegarde';
      if (!JSON.parse(saved['.envie']).creatures['Essai 7']) return 'les sujets photographiés manquent';
      if (saved['.envie-photos']) return 'les photos devraient rester sur l’appareil';
      if (e.pistes.tracks.some((t) => !saved[`.envie-fantome-${t.def.id}`])) return 'un fantôme manque';
      if (size > 200000) return `sauvegarde trop lourde : ${size} caractères`;
    });
    return bad ?? undefined;
  });

  await test('envie', 'le zoom suit la touche choisie, s’efface avec l’interface et sert au spectateur', async () => {
    await walkMode();
    await envie(async () => {
      const { comfort } = await import('./js/confort.js');
      comfort.keys.KeyK = { code: 'KeyN', label: 'N' };
      window.__parc.advance(0.2);
    });
    const cap = await page.textContent('#envie-zoom .key');
    const level = () => envie(() => window.__parc.envie.zoom.level.slice());
    const before = await level();
    await page.keyboard.press('KeyN');
    const after = await level();
    await envie(async () => { const { comfort } = await import('./js/confort.js'); delete comfort.keys.KeyK; });
    if (cap !== 'N') return `libellé « ${cap} » au lieu de « N »`;
    if (after[0] === before[0]) return 'la touche choisie ne change pas le cadrage';
    await envie(() => window.__parc.advance(12, 1 / 10));
    await page.waitForTimeout(800);
    const faded = await page.$eval('#envie-zoom', (b) => getComputedStyle(b).opacity);
    await page.keyboard.press('ShiftLeft');
    await envie(() => window.__parc.advance(0.2));
    if (Number(faded) > 0.05) return `le bouton reste visible (opacité ${faded}) quand l’interface s’efface`;
    await envie(() => { window.__parc.joinSecond(); window.__parc.advance(1); window.__parc.ensemble.spectate(); });
    const duo = await level();
    await page.keyboard.press('KeyK');
    await envie(() => window.__parc.advance(0.2));
    const seen = await level(), text = await page.textContent('#envie-zoom');
    await envie(() => { const p = window.__parc; p.ensemble.stopWatching(); p.envie.zoom.level = [0, 0]; p.leaveSecond(); p.advance(1); });
    if (seen[1] === duo[1]) return 'le spectateur ne règle pas l’image qu’il regarde';
    if (!/proche|plan/i.test(text) && seen[1] !== 0) return `le bouton dit « ${text} »`;
  });

  await test('chateau', 'les jeux du château démarrent, l’évasion se résout et le portail ramène au parc', async () => {
    await walkMode();
    await envie(async () => { window.__parc.immediate = true; await window.__parc.ensemble.goCastle(); });
    const bad = await envie(() => {
      const p = window.__parc, one = p.players[0], c = p.park.croix;
      p.advance(0.5, 0.05);
      p.fete.cine?.stop?.();
      if (one.walk.course?.id !== 'chateau') return 'on n’arrive pas au château';
      const jeux = { 'Tenter l’évasion': 3, 'Monter dans le train fantôme': 4, 'Dévaler le toboggan': 4, 'S’installer dans la catapulte': 5, 'Monter sur le dragon': 5, 'Composer votre blason': 2, 'Entrer en lice': 3, 'Monter aux remparts': 3, 'S’occuper de l’œuf': 2, 'Essayer un costume': 2, 'Lire le parchemin': 1, 'S’asseoir au banquet': 2, 'Ouvrir le bal': 3 };
      const go = (label) => { const s = p.park.spots.find((o) => o.label === label); c.defis.close(one); one.walk.pos.set(s.x, 0, s.z); p.advance(0.3, 0.05); return c.here(one); };
      for (const [label, n] of Object.entries(jeux)) {
        const place = go(label);
        if (!place?.id.startsWith('chateau-')) return `« ${label} » : aucun lieu reconnu`;
        if (place.defis.length !== n) return `« ${label} » : ${place.defis.length} défis au lieu de ${n}`;
        const court = place.settings.find((s) => s.values && s.id !== 'duo' && s.values.length < 5);
        if (court) return `« ${label} », réglage ${court.id} : moins de cinq choix`;
        for (let i = 0; i < n; i++) {
          const q = go(label), stood = one.walk.pos.clone();
          c.defis.play(one, c.placeHost(one, q), q.defis[i]);
          const run = c.defis.runs.get(one);
          if (!run) return `${q.defis[i].name} ne démarre pas`;
          p.advance(3, 0.05);
          c.defis.close(one);
          p.advance(0.2, 0.05);
          if (one.walk.vitrine) return `${q.defis[i].name} : la vue reste bloquée`;
          if (Math.hypot(one.walk.pos.x - stood.x, one.walk.pos.z - stood.z) > 12) return `${q.defis[i].name} : on n’est pas rendu au lieu`;
        }
      }
      const q = go('Tenter l’évasion');
      q.settings.find((s) => s.id === 'salles').set(5, one);
      c.defis.play(one, c.placeHost(one, q), q.defis[0]);
      const run = c.defis.runs.get(one);
      if (run.s.rooms.length !== 20 || new Set(run.s.rooms.map((r) => r.puzzle.name)).size !== 20) return 'les vingt énigmes ne sont pas toutes là';
      run.s.rooms.forEach((room, k) => { if (!room.puzzle.hint()) return; room.puzzle.solve(); p.advance(1.6, 0.05); const next = run.s.rooms[k + 1]; if (next) { one.walk.pos.set(next.wx, 0, next.wz + 3); p.advance(0.4, 0.05); } });
      p.advance(3, 0.05);
      if (!run.over?.win) return `l’évasion n’est pas gagnée (${run.s.solved} salles)`;
      c.defis.close(one);
      p.advance(0.3, 0.05);
    });
    if (bad) return bad;
    const back = await envie(async () => {
      const p = window.__parc, castle = p.ensemble.chateau, w = p.players[0].walk;
      for (let i = 0; i < 80 && w.course; i++) { const b = castle.gate.at(4 - i * 0.12); w.pos.set(b.x + castle.center.x, 0, b.z + castle.center.z); p.advance(0.05, 0.05); await new Promise((r) => setTimeout(r, 15)); }
      return w.course ? 'le portail ne ramène pas au parc' : undefined;
    });
    return back;
  });

  await test('chateau', 'joutes et blasons : bagues, chevaliers, bannières repeintes', async () => {
    await walkMode();
    await envie(async () => { window.__parc.immediate = true; await window.__parc.ensemble.goCastle('Entrer en lice'); });
    return envie(() => {
      const p = window.__parc, one = p.players[0], c = p.park.croix;
      p.advance(0.5, 0.05); p.fete.cine?.stop?.();
      const go = (label) => { const s = p.park.spots.find((o) => o.label === label); c.defis.close(one); one.walk.pos.set(s.x, 0, s.z); p.advance(0.3, 0.05); return c.here(one); };
      const play = (label, i) => { const q = go(label); c.defis.play(one, c.placeHost(one, q), q.defis[i]); return c.defis.runs.get(one); };
      let run = play('Entrer en lice', 1);
      for (let i = 0; i < 900 && !run.over; i++) { const r = run.s.rings.find((o) => !o.done); if (r) (run.s.ax = r.ax, run.s.ay = r.ay); if (run.s.phase === 'pret') run.def.action(run); p.advance(0.05, 0.05); }
      if (!run.over?.win || run.score !== 16) return `bagues : ${run.score} sur 16`;
      run = play('Entrer en lice', 2);
      for (let i = 0; i < 4200 && !run.over; i++) { run.s.ax = 0; run.s.ay = 0.68; if (run.s.phase === 'pret' || run.s.v < 0.9) run.def.action(run); p.advance(0.05, 0.05); }
      if (!run.over?.win) return `chevaliers battus : ${run.score} sur 6`;
      run = play('Composer votre blason', 1);
      for (let i = 0; i < 400 && !run.over; i++) { run.s.goal.forEach((v, k) => (run.s.mine[k] = v)); if (!(run.s.done > 0)) run.def.action(run); p.advance(0.05, 0.05); }
      if (!run.over?.win) return 'le peintre pressé ne se termine pas';
      const q = go('Composer votre blason'), before = JSON.parse(localStorage.getItem('parc.blason') ?? 'null')?.animal;
      q.settings.find((s) => s.id === 'animal').set((before ?? 0) + 1, one);
      if (JSON.parse(localStorage.getItem('parc.blason')).animal !== (before ?? 0) + 1) return 'le blason n’est pas gardé';
    });
  });

  await test('chateau', 'remparts et couveuse : siège gagné et perdu, œuf éclos, dragon habillé', async () => {
    await walkMode();
    await envie(async () => { window.__parc.immediate = true; await window.__parc.ensemble.goCastle('Monter aux remparts'); });
    return envie(() => {
      const p = window.__parc, one = p.players[0], c = p.park.croix;
      p.advance(0.5, 0.05); p.fete.cine?.stop?.();
      const go = (label) => { const s = p.park.spots.find((o) => o.label === label); c.defis.close(one); one.walk.pos.set(s.x, 0, s.z); p.advance(0.3, 0.05); return c.here(one); };
      const play = (label, i) => { const q = go(label); c.defis.play(one, c.placeHost(one, q), q.defis[i]); return c.defis.runs.get(one); };
      let run = play('Monter aux remparts', 0);
      for (let i = 0; i < 6000 && !run.over; i++) { const f = run.s.foes.filter((o) => !o.out).sort((a, b) => a.x - b.x)[0], k = run.s.crews[0]; if (f) { k.x = Math.max(53, f.x - f.speed * (0.5 + (f.x - 34) / 105)); k.gz = f.z; run.def.action(run, null, one); } p.advance(0.05, 0.05); }
      if (!run.over?.win) return `siège : ${run.score} points, vague ${run.s.wave}`;
      run = play('Monter aux remparts', 2);
      for (let i = 0; i < 4000 && !run.over; i++) p.advance(0.05, 0.05);
      if (run.over?.win !== false) return 'sans tirer, la porte devrait céder';
      const before = JSON.parse(localStorage.getItem('parc.dragonnets') ?? '[]').length;
      run = play('S’occuper de l’œuf', 0);
      for (let i = 0; i < 1500 && !run.over; i++) { const k = ['a', 'x', 'y'][run.s.need]; if (k === 'a') run.def.action(run); else if (k) run.def.button(run, k); p.advance(0.05, 0.05); }
      if (!run.over?.win || JSON.parse(localStorage.getItem('parc.dragonnets')).length !== before + 1) return 'le dragonnet n’est pas né';
      run = play('S’occuper de l’œuf', 1);
      for (let i = 0; i < 2400 && !run.over; i++) { if (run.s.phase === 'choix') { run.s.at = run.s.eggs[run.s.hide].x; run.def.action(run); } p.advance(0.05, 0.05); }
      if (!run.over?.win) return `mélanges : ${run.score}`;
      const q = go('Monter sur le dragon');
      for (const id of ['cornes', 'ailes', 'motif', 'nom']) q.settings.find((s) => s.id === id).set(2, one);
      if (JSON.parse(localStorage.getItem('parc.dragon')).nom !== 2) return 'le dragon n’est pas gardé';
    });
  });

  await test('baie', 'la baie du Phare : réglages, épreuves et portail dans les deux sens', async () => {
    await walkMode();
    await envie(async () => { window.__parc.immediate = true; await window.__parc.ensemble.goBaie(); });
    const bad = await envie(() => {
      const p = window.__parc, one = p.players[0], c = p.park.croix, O = { x: -3000, z: 3000 };
      p.advance(0.5, 0.05);
      p.fete.cine?.stop?.();
      if (one.walk.course?.id !== 'baie') return 'on n’arrive pas à la baie';
      const jeux2 = ['Composer un feu d’artifice', 'Monter sur scène', 'Piloter les drones', 'Regarder un film', 'Composer un défilé', 'Entrer dans la mousse', 'Préparer la fête'];
      const jeux = ['Mettre le tuba', 'Prendre une planche', 'Monter à bord', 'Ramasser un galet', 'Allumer le barbecue', 'Sauter sur les boudins', 'Prendre un seau', 'Monter au phare', ...jeux2];
      const go = (label) => { const s = p.park.spots.find((o) => o.label === label); c.defis.close(one); one.walk.pos.set(s.x, s.y, s.z); p.advance(0.2, 0.05); return c.here(one); };
      for (const label of jeux) {
        const q = go(label);
        if (!q?.id.startsWith('baie-')) return `« ${label} » : aucun lieu reconnu`;
        const court = q.settings.find((s) => s.names.length < 5);
        if (court) return `« ${label} », réglage ${court.id} : moins de cinq choix`;
        q.apercu.open(one);
        for (const s of q.settings) for (let i = s.names.length - 1; i >= 0; i--) { s.set(i, one); q.apercu.changed(s.id, one); p.advance(0.05, 0.05); }
        q.apercu.close(one);
        for (let i = 0; i < q.defis.length; i++) {
          const h = go(label), stood = one.walk.pos.clone();
          c.defis.play(one, c.placeHost(one, h), h.defis[i]);
          if (!c.defis.runs.get(one)) return `${h.defis[i].name} ne démarre pas`;
          p.advance(2, 0.05);
          c.defis.close(one);
          p.advance(0.2, 0.05);
          if (one.walk.vitrine || one.walk.away) return `${h.defis[i].name} : le joueur n’est pas rendu`;
          if (Math.hypot(one.walk.pos.x - stood.x, one.walk.pos.z - stood.z) > 8) return `${h.defis[i].name} : on n’est pas rendu au lieu`;
        }
      }
      if (p.park.ciel) return 'le ciel de la baie reste forcé';
      // Chaque épreuve peut se gagner : un joueur calculé la joue jusqu'au bout.
      let st = { x: 0, y: 0 };
      Object.defineProperty(one, 'steer', { configurable: true, get: () => st, set() {} });
      const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), vers = (s, x, z) => { const a = wrap(Math.atan2(x - s.x, z - s.z) - s.yaw); st = { x: -Math.max(-1, Math.min(1, a * 2.5)), y: 0 }; };
      const nage = (s, t) => { const a = wrap(Math.atan2(t.x - s.p.x, t.z - s.p.z) - s.yaw), d = Math.hypot(t.x - s.p.x, t.z - s.p.z), up = s.air < s.full * 0.35 ? 1 : Math.max(-1, Math.min(1, (t.y - s.p.y) / Math.max(1, d * 0.6))); st = { x: -Math.max(-1, Math.min(1, a * 2)), y: up }; };
      const CROIX = ['left', 'up', 'right', 'down'], suivre = (s, r) => { const n = s.b.notes.find((o) => !o.done && Math.abs(o.t - s.b.t) < 0.03); if (n) r.def.dir(r, n.w); };
      let tient = false;
      const tenir = one.holds;
      one.holds = (k) => (k === 'a' && tient) || tenir.call(one, k);
      const pos = (x, z) => one.walk.pos.set(O.x + x, one.walk.pos.y, O.z + z);
      const regler = { 'Mettre le tuba': { air: 0 }, 'Prendre une planche': { hauteur: 2, temps: 0, note: 0 }, 'Monter à bord': { long: 0, mer: 0, equipier: 0, temps: 0 }, 'Ramasser un galet': { mer: 0, vent: 0, rival: 0, lancers: 1 }, 'Allumer le barbecue': { niveau: 1 }, 'Sauter sur les boudins': { long: 0, glisse: 0, houle: 0, taille: 0, saut: 1 }, 'Prendre un seau': { maree: 0, abondance: 3 }, 'Monter au phare': { largeur: 0, mer: 0, bateaux: 0 }, 'Entrer dans la mousse': { intensite: 0 }, 'Monter sur scène': { niveau: 1 } };
      const bot = {
        'tuba-noms': (s, r) => { const f = p.ensemble.baie.tuba.vie.filter((o) => o.k === s.goal).sort((a, b) => a.g.position.distanceTo(s.p) - b.g.position.distanceTo(s.p))[0]; nage(s, f.g.position); if (f.g.position.distanceTo(s.p) < 3.6) r.def.action(r); },
        'tuba-tresor': (s) => nage(s, s.things[0] ?? { x: 4.2, y: -12, z: 9.4 }),
        'tuba-perles': (s) => nage(s, [...s.things].sort((a, b) => a.i - b.i)[0]),
        'surf-libre': (s, r) => { if (s.u > 0.75) s.monte = true; if (s.u < 0.1 || s.air > 0) s.monte = false; st = { x: 0, y: s.air > 0 ? 0 : s.monte ? 1 : -1 }; if (s.air > 0.05 && !s.trick) r.def.dir(r, ['up', 'down', 'left', 'right'][Math.floor(s.t) % 4]); },
        'surf-ecume': (s) => (st = { x: 1, y: Math.sin(s.t * 2.2) * 0.5 - 0.1 }),
        'surf-bouees': (s) => { const q = s.gates[0]; st = { x: 1, y: q ? Math.max(-1, Math.min(1, (s.u - q.u) * 9 + s.vu * 0.5)) : 0 }; if (s.u < 0.1 && st.y > 0) st.y = 0; },
        'pedalo-course': (s, r) => { const q = s.gates[0]; if (q) vers(s, q.x, q.z); if (Math.abs(s.clock) < 0.06) r.def.action(r, null, one); },
        'pedalo-canards': (s, r) => { const q = [...s.ducks].sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; vers(s, q.x, q.z); if (Math.abs(s.clock) < 0.06 && s.v < 4) r.def.action(r, null, one); },
        'pedalo-rythme': (s, r) => { if (Math.abs(s.clock) < 0.06) r.def.action(r, null, one); },
        ricochets: (s, r) => { if (s.phase === 'vise') { const q = s.targets[0]; if (q) s.yaw = Math.atan2(q.x - 30.4, q.z - 16); r.def.action(r); } else if (s.phase === 'force' && Math.abs(s.force - 0.78) < 0.1) r.def.action(r); else if (s.phase === 'vol' && s.v.y < 0 && s.p.y < 0.1) r.def.action(r); },
        'barbecue-gril': (s, r) => { const o = s.slots.filter(Boolean).find((q) => q.k > 0.8); if (o) { s.at = o.i; r.def.action(r); } },
        'barbecue-danse': (s, r) => { const n = s.b.notes.find((o) => !o.done && Math.abs(o.t - s.b.t) < 0.03); if (n) r.def.dir(r, n.w); },
        'barbecue-piques': (s, r) => { if (!(s.wait > 0) && s.order[s.pic.length]) r.def.dir(r, s.order[s.pic.length]); },
        'gonflable-parcours': (s, r) => { const t = s.list[s.safe.n + 1]; if (!t) return; const dx = t.x - s.p.x, dz = t.z - s.p.z, d = Math.hypot(dx, dz) || 1; st = { x: dx / d, y: -dz / d }; if (s.on && s.p.z < s.on.z - s.on.hz + 0.5) r.def.action(r); if (!s.on && d < 0.8) st = { x: 0, y: 0 }; },
        'gonflable-etoiles': (s, r) => { const t = [...s.stars].sort((a, b) => Math.hypot(a.q.x - s.p.x, a.q.z - s.p.z) - Math.hypot(b.q.x - s.p.x, b.q.z - s.p.z))[0].q, d = Math.hypot(t.x - s.p.x, t.z - s.p.z); st = d < 0.5 ? { x: 0, y: 0 } : { x: (t.x - s.p.x) / d, y: -(t.z - s.p.z) / d }; if (s.on && (d < 0.8 || Math.abs(s.p.x - s.on.x) > s.on.hx - 0.5 || Math.abs(s.p.z - s.on.z) > s.on.hz - 0.5)) r.def.action(r); },
        'gonflable-dalles': (s, r) => { const free = s.list.filter((q) => !q.hit && q !== s.on).sort((a, b) => Math.hypot(a.x - s.p.x, a.z - s.p.z) - Math.hypot(b.x - s.p.x, b.z - s.p.z)); if (s.on || !s.cible || s.cible.hit) s.cible = free[0]; const t = s.cible; if (!t) return; const d = Math.hypot(t.x - s.p.x, t.z - s.p.z) || 1; st = d < 0.25 ? { x: 0, y: 0 } : { x: (t.x - s.p.x) / d, y: -(t.z - s.p.z) / d }; if (s.on && s.on.dip > 0.35) r.def.action(r); },
        'peche-panier': (s, r) => { if (s.bag.length >= 4) pos(-49.9, 11); else pos(s.things[0].x, s.things[0].z - 0.5); r.def.action(r); },
        'peche-crabes': (s, r) => { pos(s.things[0].x, s.things[0].z); r.def.action(r); },
        'peche-commande': (s, r) => { const t = s.things.find((o) => s.order.includes(o.k)); const near = (o) => s.things.every((q) => q === o || Math.hypot(q.x - o.x, q.z - o.z) > 0.01); if (t && near(t)) { pos(t.x, t.z); r.def.action(r); } },
        'phare-guide': (s) => { const b = [...s.boats].sort((m, n) => m.z - n.z)[0]; if (b) { s.yaw = Math.atan2(b.x - 55, b.z - 16); s.far = Math.hypot(b.x - 55, b.z - 16); } },
        'phare-secours': (s) => { const b = s.boats[0]; if (b) { s.yaw = Math.atan2(b.x - 55, b.z - 16); s.far = Math.hypot(b.x - 55, b.z - 16); } },
        'phare-code': (s, r) => { if (s.phase === 'choix') r.def.dir(r, s.seq[s.step]); },
        'artifices-composer': (s, r) => { if (s.phase === 'table' && !s.melange) { s.melange = true; r.def.button(r, 'y'); r.def.button(r, 'x'); } },
        'artifices-rythme': (s, r) => suivre(s, r),
        'artifices-memoire': (s, r) => { if (s.phase === 'choix') r.def.dir(r, s.seq[s.step]); },
        'concert-concert': (s, r) => suivre(s, r),
        'concert-impro': (s, r) => { const u = (s.t / s.beat) * 2, n = Math.round(u); if (n !== s.bat && Math.abs(u - n) < 0.15) { s.bat = n; r.def.dir(r, ['left', 'down', 'up', 'right'][n % 4]); } },
        'concert-echo': (s, r) => { if (s.phase === 'choix') r.def.dir(r, s.seq[s.step]); },
        'drones-dessin': (s, r) => { if (s.phase !== 'ciel') r.def.button(r, 'y'); },
        'drones-copie': (s, r) => { const q = s.trous.find((o) => !o[3]); if (q) { [s.cx, s.cy, s.ton] = q; r.def.action(r); } },
        'drones-mystere': (s, r) => { if (s.phase === 'choix') r.def.dir(r, ['left', 'down', 'up', 'right'][s.choix.indexOf(s.bon)]); },
        'cinema-seance': (s, r) => { const e = s.bulle.textContent; if (e) r.def.dir(r, { '😂': 'left', '😱': 'right', '👏': 'up', '😢': 'down' }[e]); },
        'cinema-quiz': (s, r) => { if (s.choix) r.def.dir(r, CROIX[s.choix.indexOf(s.bon)]); },
        'cinema-bobine': (s, r) => { st = { x: Math.max(-1, Math.min(1, (s.cible - s.aim) * 12)), y: 0 }; if (s.coupe > 0) r.def.action(r); },
        'parade-tete': (s, r) => suivre(s, r),
        'parade-bonbons': (s, r) => { const q = s.proche?.(); st = { x: q ? Math.max(-1, Math.min(1, (s.vise - q.x) * s.cote * 2)) : 0, y: 0 }; if (q && Math.abs(q.x - s.vise) < 0.6) r.def.action(r); },
        'parade-ordre': (s, r) => { if (s.choix) r.def.dir(r, CROIX[s.choix.indexOf(s.liste[s.i])]); },
        'mousse-danse': (s, r) => suivre(s, r),
        'mousse-jouets': (s, r) => { const d = (o) => Math.hypot(o.x - s.trou.x, o.z - s.trou.z), q = s.liste.filter((o) => !o.pris).sort((a, b) => d(a) - d(b))[0]; if (!q) return; st = { x: (q.x - s.trou.x) / d(q), y: -(q.z - s.trou.z) / d(q) }; if (d(q) < 0.6) r.def.action(r); },
        'mousse-bataille': (s, r) => { const q = s.cibles.find((o) => !o.touche); st = { x: q ? Math.max(-1, Math.min(1, (q.x - s.aim) * 2)) : 0, y: 0 }; if (q && Math.abs(q.x - s.aim) < 0.3) r.def.action(r); },
        'anniversaire-surprise': (s) => { tient = s.dos && !s.alerte; },
        'anniversaire-gouts': (s, r) => { if (s.choix) r.def.dir(r, CROIX[s.choix.indexOf(s.bon)]); },
        'anniversaire-bougies': (s) => { tient = s.air < s.zone - 0.02 && !(s.relache && s.air > 0.02); s.relache = !tient; },
      };
      const perdus = [];
      for (const label of jeux) {
        for (const [k, i] of Object.entries(regler[label] ?? {})) go(label).settings.find((s) => s.id === k).set(i, one);
        for (let i = 0; i < 3; i++) {
          let run = null;
          // Le hasard peut jouer un mauvais tour au joueur calculé : trois parties au plus.
          for (let n = 0; n < 3 && !run?.over?.win; n++) {
            const h = go(label); st = { x: 0, y: 0 }; tient = false; c.defis.play(one, c.placeHost(one, h), h.defis[i]); run = c.defis.runs.get(one);
            const play = bot[run.def.id] ?? bot[run.def.id.split('-')[0]];
            for (let t = 0; t < 4200 && !run.over; t++) { play(run.s, run); p.advance(0.04, 0.04); }
          }
          if (!run.over?.win) perdus.push(`${run.def.id} (${run.score})`);
        }
      }
      c.defis.close(one);
      delete one.steer; one.steer = { x: 0, y: 0 };
      one.holds = tenir;
      p.advance(0.3, 0.05);
      if (perdus.length) return `jamais gagnés : ${perdus.join(', ')}`;
      if (!JSON.parse(localStorage.getItem('parc.coquillages') ?? '[]').length) return 'la collection de coquillages n’est pas gardée';
    });
    if (bad) return bad;
    return envie(async () => {
      const p = window.__parc, w = p.players[0].walk, passe = async (gate, c, arrive) => { for (let i = 0; i < 80 && !arrive(); i++) { const b = gate.at(4 - i * 0.12); w.pos.set(b.x + c.x, 0, b.z + c.z); p.advance(0.05, 0.05); await new Promise((r) => setTimeout(r, 15)); } return arrive(); };
      if (!(await passe(p.ensemble.baie.gate, p.ensemble.baie.center, () => !w.course))) return 'le portail ne ramène pas au parc';
      p.advance(0.5, 0.05);
      if (!(await passe(p.ensemble.baieGate, { x: 0, z: 0 }, () => w.course?.id === 'baie'))) return 'le portail du parc ne mène pas à la baie';
      p.fete.cine?.stop?.();
    });
  });
  await test('maison', '« Chez vous » : réglages, épreuves, journal, favoris et portail', async () => {
    await walkMode();
    await envie(async () => { window.__parc.immediate = true; await window.__parc.ensemble.goMaison(); });
    const bad = await envie(() => {
      const p = window.__parc, one = p.players[0], c = p.park.croix, M = { x: 3000, z: -3000 };
      p.advance(0.5, 0.05); p.fete.cine?.stop?.();
      if (one.walk.course?.id !== 'maison') return 'on n’arrive pas chez soi';
      const jeux = ['Aménager la maison', 'Retrouver mon animal', 'Ouvrir le dressing', 'Inventer une danse', 'Ouvrir mon journal', 'Créer un parcours'];
      const go = (label) => { const s = p.park.spots.find((o) => o.label === label); c.defis.close(one); one.walk.pos.set(s.x, s.y ?? 0, s.z); p.advance(0.2, 0.05); return c.here(one); };
      for (const label of jeux) {
        const q = go(label);
        if (!q?.id.startsWith('maison-')) return `« ${label} » : aucun lieu reconnu`;
        const court = q.settings.find((s) => s.names.length < 5); if (court) return `« ${label} », réglage ${court.id} : moins de cinq choix`;
        q.apercu?.open(one);
        for (const s of q.settings) for (let i = s.names.length - 1; i >= 0; i--) { s.set(i, one); q.apercu?.changed(s.id, one); p.advance(0.05, 0.05); }
        q.apercu?.close(one);
        for (const way of ['up', 'down']) { const g = q.gestes?.[way]; if (g && !/Partager|Lire|Feuilleter/.test(g.label)) { g.run(one, c); p.advance(0.3, 0.05); } }
        for (let i = 0; i < 3; i++) {
          const h = go(label), stood = one.walk.pos.clone(); c.defis.play(one, c.placeHost(one, h), h.defis[i]);
          if (!c.defis.runs.get(one)) return `${h.defis[i].name} ne démarre pas`;
          p.advance(1, 0.05); c.defis.close(one); p.advance(0.2, 0.05);
          if (one.walk.vitrine || one.walk.away) return `${h.defis[i].name} : le joueur n’est pas rendu`;
          if (Math.hypot(one.walk.pos.x - stood.x, one.walk.pos.z - stood.z) > 8) return `${h.defis[i].name} : on n’est pas rendu au lieu`;
        }
      }
      if (p.park.ciel) return 'le ciel de la maison reste forcé';
      // 50. Une combinaison gardée revient telle quelle.
      go('Aménager la maison'); c.personalise(one); const items = () => c.items(one), avant = items().map((it) => it.at());
      c.button(one, 'y'); items()[0].step(1); items()[1].step(2); c.button(one, 'x');
      if (items().some((it, i) => it.at() !== avant[i])) return 'la combinaison préférée n’est pas reprise';
      c.shut(one);
      // Chaque épreuve peut se gagner.
      let st = { x: 0, y: 0 }, tient = false; const tenir = one.holds, CROIX = ['left', 'up', 'right', 'down'];
      Object.defineProperty(one, 'steer', { configurable: true, get: () => st, set() {} }); one.holds = (k) => (k === 'a' && tient) || tenir.call(one, k);
      const suivre = (b, r) => { const n = b.notes.find((o) => !o.done && Math.abs(o.t - b.t) < 0.04); if (n) r.def.dir(r, n.w); };
      const aller = (s, x, z) => { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); st = d < 0.5 ? { x: 0, y: 0 } : { x: -dx / d, y: dz / d }; return d; };
      const danse = (s, r) => { if (s.attend && !s.saisie.length) { const code = s.code ??= {}; if (code.pour !== s.attend) { code.pour = s.attend; const txt = s.codes.children[s.attend.id].firstChild.textContent, F = { '←': 'left', '↑': 'up', '→': 'right', '↓': 'down' }; for (const f of txt.split(' ')) r.def.dir(r, F[f]); } } };
      const bot = {
        'maison-demenage': (s, r) => { if (s.plan > 0) return; const k = s.porte, [x, z] = k ? [s.places[k][0], s.fond + s.places[k][1]] : [0, 6.2]; if (aller(s, x, z) < 1.3) r.def.action(r); },
        'maison-absent': (s, r) => { if (s.choix) r.def.dir(r, CROIX[s.choix.indexOf(s.bon)]); },
        'maison-arrose': (s, r) => { if (!s.eau) { if (aller(s, 0, -11.5) < 2) r.def.action(r); return; } const q = s.pots.filter((o) => !o.mort).sort((a, b) => b.soif - a.soif)[0]; if (q && aller(s, q.x, q.z) < 1 && q.soif > 0.3) r.def.action(r); },
        'animal-agilite': (s, r) => { const o = s.liste.find((q) => !q.fait); if (o && o.a - s.a < 0.3) r.def.dir(r, o.way); },
        'animal-disque': (s, r) => { const X = -18, Z = -4; if (s.phase === 'viser') { const a = Math.atan2(s.cx - X, Z - s.cz), d = Math.hypot(s.cx - X, s.cz - Z), f = Math.min(0.97, Math.max(0.03, (d - 5) / 18)), e = a - s.vise; st = { x: Math.abs(e) > 0.02 ? Math.sign(e) * Math.min(1, Math.abs(e) * 6) : 0, y: 0 }; tient = Math.abs(e) < 0.04 && !(s.tenu && s.force >= f); } else if (s.phase === 'vol') tient = s.u > 0.8 && s.u < 0.92; else tient = false; },
        'animal-dressage': (s, r) => { if (s.phase === 'redire') r.def.dir(r, s.seq[s.k]); },
        'dressing-defile': (s, r) => suivre(s.bande, r),
        'dressing-retenir': (s, r) => { if (s.choix) r.def.dir(r, CROIX[s.choix.indexOf(s.goal[s.ordre[s.n % 3][0]])]); },
        'dressing-minute': (s, r) => { if (s.fini > 0) return; const faux = s.demande.findIndex(([k]) => s.mine[k] !== s.goal[k]); if (faux < 0) r.def.action(r); else r.def.dir(r, s.line !== faux ? 'down' : 'right'); },
        'danse-public': (s, r) => suivre(s.bande, r), 'danse-apprendre': danse, 'danse-duel': danse,
        'journal-flou': (s, r) => { if (s.choix) r.def.dir(r, CROIX[s.choix.indexOf(s.nom)]); },
        'journal-ordre': (s, r) => { if (s.attend) r.def.dir(r, CROIX[s.attend.indexOf(s.suite[s.k])]); },
        'journal-morceaux': (s, r) => { if (s.fini > 0) return; const faux = s.ordre.findIndex((v, i) => v !== i); if (faux < 0) return; const but = s.tenu === null ? faux : s.ordre[s.tenu]; const cx = s.cur % s.W, cy = Math.floor(s.cur / s.W), bx = but % s.W, by = Math.floor(but / s.W); if (cx !== bx) r.def.dir(r, bx > cx ? 'right' : 'left'); else if (cy !== by) r.def.dir(r, by > cy ? 'down' : 'up'); else r.def.action(r); },
        parcours: (s, r) => {
          const [rangs, h] = s.obstacles(), q = s.c, T = [0.1, 0.18, 0.26]; let x = 0, go2 = 1;
          const but = r.shared.etoiles?.filter((o) => o.g.visible && o.m > q.m + 0.2).sort((a, b) => a.m - b.m)[0]; if (but) x = but.x - q.x;
          for (const g of rangs) { const d = q.m - g.m; if (d < -3 || d > 2.6) continue; const touche = (c2, v) => T.some((t) => g.def.touche?.({ ...q, ...c2 }, d + v * t, h + t)); if (g.def.id === 'pont') x = -q.x * 2; if (q.y > 0.1 || q.glisse > 0) continue; const v = Math.max(3, q.v); if (!touche({ y: 0, glisse: 0 }, v)) continue; if (!touche({ y: 1.1, glisse: 0 }, v)) { r.def.action(r); continue; } if (!touche({ y: 0, glisse: 1 }, v)) { r.def.button(r, 'x'); continue; } go2 = 0; let best = null; for (let k = -3; k <= 3; k += 0.3) if (!touche({ x: k, y: 0, glisse: 0 }, 5) && (best === null || Math.abs(k - q.x) < Math.abs(best - q.x))) best = k; if (best !== null) x = best - q.x; }
          st = { x: Math.max(-1, Math.min(1, x * 2)), y: go2 };
        },
      };
      const perdus = [], facile = (label, k, i) => go(label).settings.find((s) => s.id === k)?.set(i, one);
      for (let i = 1; i <= 10; i++) facile('Créer un parcours', `r${i}`, 1 + (i % 2));
      for (const label of jeux) for (let i = 0; i < 3; i++) {
        let run = null;
        for (let n = 0; n < 4 && !run?.over?.win; n++) {
          const h = go(label); st = { x: 0, y: 0 }; tient = false; c.defis.play(one, c.placeHost(one, h), h.defis[i]); run = c.defis.runs.get(one); const play = bot[run.def.id] ?? bot[run.def.id.split('-')[0]];
          for (let t = 0; t < 4500 && !run.over; t++) { play(run.s, run); p.advance(0.04, 0.04); }
        }
        if (!run.over?.win) perdus.push(`${run.def.id} (${run.score})`);
      }
      c.defis.close(one); delete one.steer; one.steer = { x: 0, y: 0 }; one.holds = tenir; p.advance(0.3, 0.05);
      if (perdus.length) return `jamais gagnés : ${perdus.join(', ')}`;
      if (!(p.ensemble.journal?.pages.length > 5)) return 'le journal ne se remplit pas';
      p.ensemble.journal.ouvrir(); if (!document.querySelector('#journal .livre canvas')) return 'le journal ne s’ouvre pas'; p.ensemble.journal.carnet.close();
    });
    if (bad) return bad;
    return envie(async () => {
      const p = window.__parc, w = p.players[0].walk, passe = async (gate, c, arrive) => { for (let i = 0; i < 80 && !arrive(); i++) { const b = gate.at(4 - i * 0.12); w.pos.set(b.x + c.x, 0, b.z + c.z); p.advance(0.05, 0.05); await new Promise((ok) => setTimeout(ok, 5)); } return arrive(); };
      if (!(await passe(p.ensemble.maison.gate, p.ensemble.maison.center, () => !w.course))) return 'le portail ne ramène pas au parc';
      p.advance(0.5, 0.05);
      if (!(await passe(p.ensemble.maisonGate, { x: 0, z: 0 }, () => w.course?.id === 'maison'))) return 'le portail du parc ne mène pas chez soi';
      p.fete.cine?.stop?.();
      // 41. Un ami invité garde le souvenir de ce que l'on a fait ensemble.
      const a = p.ensemble.amis.tous[0]; p.ensemble.amis.inviter(a, p.players[0].guest); p.ensemble.amis.vecu('gagne', 'Essai'); p.ensemble.amis.inviter(a, p.players[0].guest);
      if (!p.ensemble.amis.fiche(a).nous.some((x) => x.n === 'Essai')) return 'l’ami ne se souvient de rien';
    });
  });
  await test('autrement', 'Jouer autrement : hasard, défi du jour, tournoi, cache-cache, trésor, handicaps, visite', async () => {
    await walkMode();
    await envie(async () => { window.__parc.immediate = true; await window.__parc.ensemble.jouerAutrement(); });
    return envie(async () => {
      const p = window.__parc, E = p.ensemble, A = E.autrement, D = p.park.croix.defis, one = p.players[0], attendre = async (ok, n = 500) => { for (let i = 0; i < n && !ok(); i++) { p.advance(0.1, 0.05); p.fete.cine?.stop?.(); await new Promise((r) => setTimeout(r, 4)); } return ok(); };
      const ecran = (titre) => document.querySelector('#fete-screen:not([hidden]) h2')?.textContent === titre, clic = (label) => { const b = [...document.querySelectorAll('#fete-screen .grid button')].find((x) => x.querySelector('strong').textContent === label); if (!b) return false; b.click(); return true; };
      if (!ecran('Jouer autrement')) return 'le menu ne s’ouvre pas';
      const gagner = (win = true) => { for (const r of [...D.runs.values()]) if (!r.over && !r.lead) { r.score = 5; r.end(win, 'Essai'); } };
      // 42. Trois tirages de suite : un défi démarre à chaque fois, avec ses réglages.
      for (let i = 0; i < 3; i++) { A.hasard(); if (!(await attendre(() => D.runs.has(one)))) return `tirage ${i + 1} : rien ne démarre (${A.recents.at(-1).name})`; gagner(); p.advance(0.5, 0.05); D.next(D.runs.get(one)); if (!ecran('Tout au hasard')) return 'le tirage suivant n’est pas proposé'; }
      // 43. Le même défi et les mêmes réglages, deux fois de suite.
      const empreinte = () => { const r = D.runs.get(one), pl = one.guest.riding ? one.guest.base.options : p.park.croix.here(one).settings; return `${r.def.id}|${(pl ?? []).map((s) => s.at)}|${r.random()}`; }, vus = [];
      for (let i = 0; i < 2; i++) { A.joueJour(); if (!(await attendre(() => D.runs.has(one)))) return 'le défi du jour ne démarre pas'; vus.push(empreinte()); gagner(); p.advance(0.3, 0.05); }
      if (vus[0] !== vus[1]) return `le défi du jour change d’une partie à l’autre : ${vus.join(' / ')}`;
      if (!JSON.parse(localStorage.getItem('parc.jour')).scores[1].win) return 'le défi du jour n’est pas noté';
      // 44. Cinq épreuves, puis la coupe.
      A.ouvrirTournoi();
      for (let i = 0; i < 5; i++) { if (!clic(i ? 'Épreuve suivante' : 'Première épreuve')) return `tournoi, épreuve ${i + 1} : pas de bouton`; if (!(await attendre(() => D.runs.has(one)))) return `tournoi : l’épreuve ${i + 1} ne démarre pas (${A.partie?.liste[i]?.name})`; gagner(i !== 2); p.advance(0.3, 0.05); await attendre(() => ecran('Le tournoi'), 200); }
      if (!clic('La remise de la coupe') || !A.ceremonie) return 'pas de coupe à la fin du tournoi';
      p.advance(1, 0.05);
      // 45. Seul : Milo se cache ; on le retrouve en s'approchant.
      A.cache.regles.manches = 0; A.cache.ouvrir(); p.advance(0.5, 0.05);
      if (!A.cache.jeu?.milo) return 'Milo ne se cache pas'; const m = A.cache.jeu.milo.position; one.walk.pos.set(m.x + 1, 0, m.z); p.advance(0.3, 0.05); if (A.cache.jeu.trouves !== 1) return 'Milo n’est pas trouvé'; p.advance(4, 0.05); if (!ecran('Cache-cache')) return 'pas de bilan à cache-cache';
      // À deux : rideau, déguisement, puis recherche.
      p.joinSecond(); p.advance(0.5, 0.05); const two = p.players[1]; A.cache.ouvrir(); p.advance(0.3, 0.05); const J = A.cache.jeu;
      if (J.cache !== one || !document.querySelector('.cache-rideau') || !one.walk.deguise) return 'à deux, le cache-cache ne commence pas bien';
      if (!E.autrement.fige(two) || E.autrement.fige(one)) return 'celui qui cherche peut tricher'; p.park.croix.press(one, 'right'); one.walk.pos.x += 12; p.park.croix.press(one, 'up'); p.advance(0.3, 0.05); if (J.phase !== 'chercher') return 'la recherche ne commence pas';
      two.walk.pos.copy(one.walk.pos); p.advance(0.2, 0.05); if (J.phase !== 'attente') return 'le joueur caché n’est pas trouvé'; p.advance(3.6, 0.05); if (A.cache.jeu?.cache !== two) return 'les rôles ne s’échangent pas'; A.cache.finir(true); p.leaveSecond(); p.advance(0.3, 0.05);
      if (one.walk.deguise || p.app.cachette) return 'le déguisement reste en place';
      // 46. Chaque coffre s'ouvre, puis le trésor.
      for (let c = 0; c < 7; c++) { A.tresor.regles.code = c; A.tresor.ouvrir(); if (!document.querySelector('#fete-screen .parchemin')) return 'la carte ne se montre pas'; }
      const T = A.tresor; while (T.chasse && T.chasse.i < T.chasse.liste.length) { const q = T.chasse.liste[T.chasse.i], i = T.chasse.i; await ({ neige: () => E.goSnow(false, q.spot), chateau: () => E.goCastle(q.spot), baie: () => E.goBaie(q.spot), maison: () => E.goMaison(q.spot) })[q.genre](); if (!(await attendre(() => T.coffre))) return `pas de coffre : ${q.spot}`; one.walk.pos.x = T.coffre.g.position.x; one.walk.pos.z = T.coffre.g.position.z; p.advance(0.3, 0.05); if (T.chasse.i !== i + 1) return `le coffre ne s’ouvre pas : ${q.spot}`; p.advance(3, 0.05); }
      E.goPlace(0, 20, 'La Place'); if (!(await attendre(() => T.coffre?.final))) return 'le trésor n’apparaît pas'; one.walk.pos.x = T.coffre.g.position.x; one.walk.pos.z = T.coffre.g.position.z; p.advance(6, 0.05); if (T.chasse || !ecran('Le trésor est à vous !')) return 'le trésor ne s’ouvre pas';
      // 48. Les handicaps changent vraiment la commande ou la taille.
      E.close(); const H = E.handicaps, commande = (i, mx, my) => { H.mettre(one, i); const c = { mx, my, run: false, jump: false }; H.stick(one, c, 0.05); return c; };
      if (commande(4, 1, 0).mx !== -1) return 'le handicap à l’envers ne change rien'; if (!(Math.abs(commande(1, 1, 0).mx) < 0.5)) return 'les pieds ne glissent pas'; H.mettre(one, 2); p.advance(3, 0.05); if (!(one.walk.hero.group.scale.x > 2)) return 'le géant n’est pas grand'; H.mettre(one, 3); p.advance(3, 0.05); if (!(one.walk.hero.group.scale.x < 0.6)) return 'le minuscule n’est pas petit'; H.mettre(one, 0); p.advance(4, 0.05); if (Math.abs(one.walk.taille - 1) > 0.01) return 'on ne reprend pas sa taille';
      // 49. Les sept étapes s'enchaînent toutes seules.
      A.visite(); for (let i = 0; i < 7; i++) { if (!(await attendre(() => A.partie?.i === i && D.runs.has(one)))) return `visite : l’étape ${i + 1} ne démarre pas`; A.partie.reste = 0.1; p.advance(0.3, 0.05); }
      if (!(await attendre(() => ecran('La visite est terminée'), 100))) return 'la visite ne se termine pas'; E.close(); p.advance(0.3, 0.05); if (document.querySelector('.visite')) return 'la barre de visite reste affichée';
    });
  });
  await test('chateau', 'grande salle, costumes et passage secret', async () => {
    await walkMode();
    await envie(async () => { window.__parc.immediate = true; await window.__parc.ensemble.goCastle('Essayer un costume'); });
    return envie(() => {
      const p = window.__parc, one = p.players[0], c = p.park.croix, spot = (label) => p.park.spots.find((o) => o.label === label);
      p.advance(0.5, 0.05); p.fete.cine?.stop?.();
      const go = (label) => { const s = spot(label); c.defis.close(one); one.walk.pos.set(s.x, 0, s.z); p.advance(0.3, 0.05); return c.here(one); };
      const play = (label, i) => { const q = go(label); c.defis.play(one, c.placeHost(one, q), q.defis[i]); return c.defis.runs.get(one); };
      const until = (run, max, step) => { for (let i = 0; i < max && !run.over; i++) { step(run.s, run); p.advance(0.05, 0.05); } return run.over?.win; };
      const neck = one.walk.hero.rider.neck, bare = neck.children.length;
      go('Essayer un costume').settings.find((s) => s.id === 'costume').set(2, one);
      if (neck.children.length <= bare) return 'le costume ne se voit pas';
      for (const i of [0, 1]) if (!until(play('Essayer un costume', i), 900, (s, r) => { if (!(s.done > 0) && !(s.look > 0)) { s.mine = [...s.goal]; r.def.action(r); } })) return `costumes, défi ${i}`;
      if (!until(play('Lire le parchemin', 0), 2400, (s, r) => { one.walk.pos.set(3200 + s.x, 0, 500 + s.z); r.def.action(r); })) return 'chaud ou froid';
      for (const s of p.park.spots.filter((o) => o.verb === 'Examiner')) {
        one.walk.pos.set(s.x, 0, s.z); p.advance(0.2, 0.05);
        if (Math.hypot(one.walk.pos.x - s.x, one.walk.pos.z - s.z) > 1) return `${s.label} : cachette hors d’atteinte`;
      }
      for (const s of p.park.spots.filter((o) => o.verb === 'Examiner')) { s.use(one.guest); if (one.walk.pos.z < 0) break; }
      if (one.walk.pos.z > 0 || !JSON.parse(localStorage.getItem('parc.tresors') ?? '[]').length) return 'le passage ne s’ouvre pas';
      p.advance(0.5, 0.05);
      spot('Remonter dans la cour').use(one.guest); p.advance(0.3, 0.05);
      if (one.walk.pos.z < 400) return 'on ne remonte pas de la grotte';
      spot('Entrer dans la grande salle').use(one.guest); p.advance(0.3, 0.05);
      if (!until(play('S’asseoir au banquet', 0), 3000, (s, r) => { if (s.phase === 'choix') { s.at = s.menu.indexOf(s.order[s.step]); r.def.action(r); } })) return 'plaire au roi';
      if (!until(play('S’asseoir au banquet', 1), 2400, (s, r) => { if (s.ask) { s.at = s.menu.indexOf(s.ask.k); r.def.action(r); } })) return 'le coup de feu';
      if (!until(play('Ouvrir le bal', 0), 1400, (s, r) => { const n = s.notes.find((o) => !o.done && Math.abs(o.t - s.t) < 0.03); if (n) r.def.dir(r, n.w); })) return 'la danse du bal';
      if (!until(play('Ouvrir le bal', 1), 3000, (s, r) => { if (s.phase === 'choix') r.def.dir(r, s.seq[s.step]); })) return 'répétez après moi';
      if (!until(play('Ouvrir le bal', 2), 3000, (s, r) => { if (s.phase === 'choix') { s.pick = s.crowd.find((o) => o.k === s.goal && o.t === s.tint); r.def.action(r); } })) return 'qui est sous le masque';
      c.defis.close(one);
      spot('Retourner dans la cour').use(one.guest); p.advance(0.3, 0.05);
      if (one.walk.pos.z < 400 || one.walk.away) return 'on ne revient pas dans la cour';
    });
  });

  const failed = results.filter((r) => r.failure);
  console.log(`\n${results.length - failed.length} essai(s) réussi(s) sur ${results.length}.`);
  await browser.close();
  process.exit(failed.length ? 1 : 0);
})();
