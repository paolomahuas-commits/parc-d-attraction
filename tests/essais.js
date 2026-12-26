// 287. Chaque activité est essayée avant chaque mise à jour : on y entre, on la fait tourner quelques
// secondes, on en sort. Un essai échoue si la page signale une erreur, si l'activité n'a pas démarré
// ou si la caméra perd le nord.
//   cd tests && npm install && npm test            tous les essais
//   npm test -- manèges stands                     seulement les familles demandées
const { open } = require('./banc.js');
const hunt = require('./chasse.js');

const only = process.argv.slice(2);
const results = [];

(async () => {
  // Deux manettes factices, pour le jeu à deux.
  const { browser, page, errors, ready } = await open({
    init: () => {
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
  await test('neiges', 'patinoire et luge', async () => {
    await run(async () => { await window.__parc.ensemble.goSnow(true); window.__parc.advance(5); });
    const there = await run(() => window.__parc.walk.course?.id === 'neiges');
    await run(() => { window.__parc.players[0].guest.leave(); window.__parc.ensemble.leaveSnow(); window.__parc.advance(3); });
    if (!there) return 'on n’est pas au Parc des neiges';
  });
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

  const failed = results.filter((r) => r.failure);
  console.log(`\n${results.length - failed.length} essai(s) réussi(s) sur ${results.length}.`);
  await browser.close();
  process.exit(failed.length ? 1 : 0);
})();
