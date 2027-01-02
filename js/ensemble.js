// 251 à 300 : ce qui relie les nouveautés au reste du jeu (transports, saisons, second parc,
// créations, « Ma partie », accès directs, interface discrète et spectateur).
import { SNOW_ACTIVITIES } from './hiver/lieu.js';
import { THREE, applyStyle, mesh, rng } from './core.js';
import { Saisons } from './saisons.js';
import { buildTransports, freeSpot } from './transport.js';
import { Compte } from './compte.js';
import { Creations } from './creations.js';
import { Objets } from './objets.js';
import { Habitants } from './habitants.js';
import { Ambiance } from './ambiance.js';
import { sound } from './audio.js';
import { music } from './music.js';
import { comfort } from './confort.js';
import { VERSION } from './version.js';
import { RIDES } from './rides/index.js';
import { RIVERS } from './boats/index.js';
import { GAMES } from './stands/index.js';
import { QUARTIERS, PORTAIL, CHATEAU, BAIE, CHEZ } from './layout.js';
import { ribbon } from './world.js';
import { paint, ball, put, group, bake } from './park/kit.js';
import { buildPortal } from './hiver/portail.js';
import { porte } from './chateau/portail.js';
import { CHATEAU_JEUX } from './chateau/lieu.js';
import { portique } from './baie/portail.js';
import { BAIE_JEUX } from './baie/lieu.js';
import { CHEZ_VOUS } from './maison/lieu.js';
import { Suiveurs } from './maison/suivre.js';
import { Journal } from './journal.js';
import { Amis } from './amis.js';
import { Handicaps } from './handicaps.js';
import { parler } from './voix.js';

const $ = (id) => document.getElementById(id);
const el = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
};
// Les quartiers que la vue aérienne nomme (271).
const LANDMARKS = ['fete', 'roues', 'lagon', 'frissons', 'farwest', 'hauteurs', 'glisse', 'envol'];
const at = new THREE.Vector3();

export class Ensemble {
  // « game » : renderer, scene, camera, park, walk, players, app, show, courses, stands, fireworks,
  // confetti, padScreen, store, recall, toast, setMode, putAt, travelTo, openVoyage, openRiver, snap,
  // time(), fete(), carnet(), souvenirs(), settingsOpen(), closeSettings().
  constructor(game) {
    this.game = game;
    const { park, walk, scene, store, recall, toast } = game;
    this.timers = [];
    this.locked = false;
    this.spectator = null;
    this.neiges = null;
    this.chateau = null;
    this.baie = null;
    this.maison = null; // « Chez vous »
    this.suiveurs = new Suiveurs(game);
    this.journal = null; // le journal de bord, dès que le carnet existe
    this.idle = 0;
    this.shareWait = 30;
    this.saisons = new Saisons(scene, park, walk, { store, recall });
    park.saisons = this.saisons; // les défilés suivent la saison choisie
    this.buildGate();
    park.versChateau = () => this.goCastle();
    park.versBaie = (label) => this.goBaie(label);
    park.versMaison = (label) => this.goMaison(label);
    this.transports = buildTransports(park, walk, { say: toast, time: () => this.game.time(), arrived: (back) => this.arrived(back) });
    this.compte = new Compte({
      show: (options) => game.fete().show(options), close: () => game.fete().screen.close(), toast,
      renderer: game.renderer, journal: () => game.carnet()?.data, download: (name, ext, data) => game.souvenirs().download(name, ext, data),
      padScreen: game.padScreen, saisons: this.saisons, store, recall, app: game.app, players: game.players,
      lock: (on) => { this.locked = on; },
    });
    this.creations = new Creations({
      show: (options) => game.fete().show(options), close: () => game.fete().screen.close(), toast, store, recall,
      scene, walk, players: game.players, fireworks: game.fireworks, stands: game.stands, app: game.app, setMode: game.setMode,
      goArea: (get, message) => this.goArea(get, message),
    });
    this.objets = new Objets(scene, park, walk, game.routes);
    this.habitants = new Habitants(scene, park, game.routes);
    game.journal = () => this.journal;
    this.amis = new Amis(game, this.habitants); // 41. Ceux qui vous reconnaissent
    this.handicaps = new Handicaps(game); // 48
    this.ambiance = new Ambiance(park);
    this.buildMenu();
    this.buildBanner();
    this.watchActivity();
  }

  later(seconds, run) { this.timers.push({ left: seconds, run }); }

  // ---------- Le menu : accès direct (270), créations, « Ma partie », repères (271, 298) ----------
  buildMenu() {
    const menu = $('menu');
    const row = el('<div class="row" id="menu-plus"></div>');
    const chip = (id, label, run) => {
      const b = el(`<button type="button" class="chip" id="${id}">${label}</button>`);
      b.addEventListener('click', () => { b.blur(); run(); });
      row.append(b);
      return b;
    };
    chip('open-direct', 'Tout le parc en un clic', () => this.direct());
    chip('open-autrement', 'Jouer autrement', () => this.jouerAutrement());
    chip('open-creations', 'Mes créations', () => this.creations.home());
    chip('open-compte', 'Ma partie', () => this.compte.home());
    menu.querySelector('.marquee').append(row);
    $('version').textContent = `Version ${VERSION}`;

    this.landmarks = el('<div class="reperes"></div>');
    const points = QUARTIERS.filter((q) => LANDMARKS.includes(q.id)).map((q) => ({ name: q.name, x: q.x, z: q.z, run: () => this.goPlace(q.x, q.z, q.name) }));
    points.push({ name: 'Parc des neiges', x: PORTAIL.x, z: PORTAIL.z, y: 9, run: () => this.goSnow() });
    points.push({ name: 'La baie du Phare', x: BAIE.x, z: BAIE.z, y: 9, run: () => this.goBaie() });
    points.push({ name: 'Chez vous', x: CHEZ.x, z: CHEZ.z, y: 9, run: () => this.goMaison() });
    points.push({ name: 'Le château', x: CHATEAU.x, z: CHATEAU.z, y: 13, run: () => this.goCastle() });
    this.marks = points.map((p) => {
      const button = el('<button type="button" class="repere" tabindex="-1"></button>');
      button.textContent = p.name;
      button.addEventListener('click', () => { button.blur(); p.run(); });
      this.landmarks.append(button);
      return { ...p, button };
    });
    menu.append(this.landmarks);

    const settings = $('settings').querySelector('.panel');
    const line = (id, text, label, run) => {
      const node = el(`<div class="line" id="${id}"><span>${text}</span><button type="button" class="chip">${label}</button></div>`);
      node.querySelector('button').addEventListener('click', () => { this.game.closeSettings(); run(); });
      settings.querySelector('#open-comfort').closest('.line').before(node);
      return node;
    };
    line('line-compte', 'Sauvegarde, avis, nouveautés, parents', 'Ma partie', () => this.compte.home());
    line('line-autrement', 'Hasard, tournoi, cache-cache, trésor, handicaps', 'Jouer autrement', () => this.jouerAutrement());
    line('line-direct', 'Manèges, voyages, stands et lieux', 'Y aller', () => this.direct());
    this.spectateLine = line('line-spectate', 'Regarder l’autre joueur sans jouer', 'Spectateur', () => this.spectate());
    this.spectateLine.hidden = true;
  }

  // Les repères suivent la vue qui tourne ; ils s'effacent quand ils passeraient sur le titre ou les billets.
  placeLandmarks() {
    const { camera, app } = this.game;
    const shown = app.mode === 'menu' && window.innerWidth >= 760 && window.innerHeight >= 620 && !this.game.fete().busy;
    this.landmarks.hidden = !shown;
    if (!shown) return;
    // Ce qu'il ne faut pas recouvrir : le titre, les boutons et les billets.
    const busy = [...$('menu').querySelectorAll('header h1, header p, .marquee .row .chip, .marquee .seg, .ticket')]
      .map((n) => n.getBoundingClientRect()).filter((r) => r.width);
    const taken = [];
    for (const m of this.marks) {
      at.set(m.x, m.y ?? 6, m.z).project(camera);
      const x = (at.x * 0.5 + 0.5) * window.innerWidth, y = (-at.y * 0.5 + 0.5) * window.innerHeight;
      const free = at.z < 1 && y > 24 && y < window.innerHeight - 24 && x > 70 && x < window.innerWidth - 70
        && !busy.some((r) => x + 66 > r.left && x - 66 < r.right && y + 16 > r.top && y - 16 < r.bottom)
        && !taken.some(([px, py]) => Math.abs(px - x) < 130 && Math.abs(py - y) < 30);
      m.button.style.visibility = free ? 'visible' : 'hidden';
      if (!free) continue;
      taken.push([x, y]);
      m.button.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`;
    }
  }

  // ---------- 42 à 49 : « Jouer autrement », chargé au premier clic ----------
  async jouerAutrement(quoi = 'home') {
    if (!this.autrement) { const { Autrement } = await import('./autrement/index.js'); this.autrement ??= new Autrement(this); }
    if (quoi) this.autrement[quoi]();
    return this.autrement;
  }

  // ---------- 270. Tout atteindre depuis un seul écran ----------
  show(title, text, items) { this.game.fete().show({ title, text, items, keep: true }); }
  close() { this.game.fete().screen.close(); }

  direct() {
    const { park } = this.game;
    const back = { label: 'Retour', run: () => this.direct() };
    const list = (title, entries) => () => this.show(title, '', [back, ...entries]);
    const rides = park.allRides.filter((r) => r.spot);
    this.show('Tout le parc en un clic', 'Choisissez un genre, puis une destination.', [
      { label: 'Jouer autrement', sub: 'Hasard, défi du jour, tournoi, cache-cache, trésor', run: () => this.jouerAutrement() },
      { label: 'Les manèges du parc', sub: `${rides.length + 1} manèges`, run: list('Les manèges du parc', [...rides.map((r) => ({ label: r.name, run: () => this.goRide(r) })), { label: 'La luge', sub: 'au Parc des neiges', run: () => this.goSnow(true) }]) },
      { label: 'Les activités de neige', sub: `${SNOW_ACTIVITIES.length} jeux`, run: list('Les activités de neige', SNOW_ACTIVITIES.map(([name, spot]) => ({ label: name, run: () => this.goSnow(false, spot) }))) },
      { label: 'Le château des Tourbillon', sub: `${CHATEAU_JEUX.length} attractions`, run: list('Le château des Tourbillon', [{ label: 'La cour du château', run: () => this.goCastle() }, ...CHATEAU_JEUX.map(([name, spot]) => ({ label: name, run: () => this.goCastle(spot) }))]) },
      { label: 'La baie du Phare', sub: `${BAIE_JEUX.length} activités`, run: list('La baie du Phare', [{ label: 'La plage de la baie', run: () => this.goBaie() }, ...BAIE_JEUX.map(([name, spot]) => ({ label: name, run: () => this.goBaie(spot) }))]) },
      { label: 'Chez vous', sub: 'Maison, animal, dressing, danse, journal, parcours', run: list('Chez vous', [{ label: 'Le jardin', run: () => this.goMaison() }, ...CHEZ_VOUS.map(([name, spot]) => ({ label: name, run: () => this.goMaison(spot) })), { label: 'Lire mon journal', run: () => { this.close(); this.journal?.ouvrir(); } }]) },
      { label: 'Les grands voyages', sub: `${RIDES.length} voyages`, run: list('Les grands voyages', RIDES.map((r, i) => ({ label: r.name, run: () => { this.close(); this.game.openVoyage(i); } }))) },
      { label: 'Les balades en bateau', sub: `${RIVERS.length} balades`, run: list('Les balades en bateau', RIVERS.map((r, i) => ({ label: r.name, run: () => { this.close(); this.game.openRiver(i); } }))) },
      { label: 'Les stands', sub: `${GAMES.length} jeux`, run: list('Les stands', GAMES.map((g, i) => ({ label: g.name, run: () => this.goStand(i) }))) },
      { label: 'Les lieux', sub: 'Parcs, pistes, excursions', run: list('Les lieux', this.places()) },
    ]);
  }
  places() {
    const { park, courses } = this.game;
    return [
      { label: 'La fête foraine', run: () => this.goPlace(0, -66, 'La Fête foraine') },
      { label: 'Le Parc des neiges', sub: 'Douze activités et la luge', run: () => this.goSnow() },
      { label: 'Le parc des pistes', sub: 'Trois boucles', run: () => { this.close(); this.walkMode(); this.game.travelTo(true); } },
      { label: 'Ma piste', sub: 'Celle que vous avez dessinée', run: () => this.creations.drive() },
      ...Object.values(park.excursions.areas).map((a) => ({ label: a.name, run: () => { this.close(); this.walkMode(); this.game.fete().travel(a.id); } })),
      { label: 'L’arène des dominos', run: () => { this.close(); this.game.app.rideFrom = null; this.game.setMode('domino'); } },
    ];
  }
  walkMode() {
    const { app, setMode } = this.game;
    this.spectator = null;
    app.rideFrom = null;
    if (app.mode !== 'walk') setMode('walk');
  }
  // Tout le monde descend et se retrouve dans le parc principal.
  backToPark(x, z, facing = Math.PI) {
    const { players, putAt, courses, walk, park } = this.game;
    this.walkMode();
    const spot = freeSpot(park, walk, x, z, 0.8);
    players.forEach((p, i) => {
      p.guest.leave();
      p.walk.course = null;
      putAt(p.walk, spot.x + i * 1.3, spot.z, facing);
      p.walk.pos.y = 0;
    });
    this.game.snap();
  }
  goPlace(x, z, name) {
    this.close();
    this.backToPark(x, z);
    this.game.show.curtain.show('walk');
    this.game.toast(name);
  }
  goRide(ride) {
    this.close();
    const { players, time } = this.game;
    this.backToPark(ride.spot.x, ride.spot.z);
    for (const p of players) p.guest.board(ride, time());
    this.game.toast(ride.name);
    this.game.carnet()?.note('manèges', ride.name);
  }
  goStand(i) {
    this.close();
    const { app, setMode, stands } = this.game;
    app.rideFrom = null;
    stands.index = i;
    if (app.mode === 'stands') stands.select(i);
    else setMode('stands');
  }

  // ---------- Les lieux à part : le second parc (285) et la piste dessinée (281) ----------
  enterArea(area) {
    const { players, putAt } = this.game;
    this.walkMode();
    players.forEach((p, i) => {
      p.guest.leave();
      const where = area.arrival ? area.arrival(i, players.length) : { x: area.spawn.x + i * 1.4, z: area.spawn.z, facing: area.spawn.facing };
      p.walk.course = area;
      putAt(p.walk, where.x, where.z, where.facing);
      p.walk.pos.y = area.floor(p.walk.pos.x, p.walk.pos.z, 0);
      p.walk.camPitch = 0.34;
      p.walk.yawGoal = p.walk.pitchGoal = p.walk.watch = null;
      p.walk.flight = false;
      p.walk.gateReady = false;
    });
    this.game.snap();
    this.game.show.curtain.show('walk');
  }
  goArea(get, message) {
    this.game.toast(message);
    this.later(0.05, () => {
      const area = get();
      this.enterArea(area);
      if (area.story) this.game.toast(area.story);
    });
  }
  async buildSnow() {
    if (!this.neiges) {
      const { buildNeiges } = await import('./neiges.js');
      const { park, walk, confetti, toast } = this.game;
      this.neiges ??= buildNeiges(park, walk, { say: toast, confetti, leave: () => this.leaveSnow() });
      this.neiges.far = 1000;
      park.rideau = () => this.game.show.curtain.show('walk');
      park.joueurs = () => this.game.players.length;
    }
    return this.neiges;
  }
  async goSnow(sledding = false, activity = null) {
    this.close();
    if (!this.neiges) this.game.toast('Le Parc des neiges se prépare…');
    const area = await this.buildSnow();
    this.enterArea(area);
    this.game.toast(area.story);
    this.game.carnet()?.note('manèges', 'Parc des neiges');
    if (sledding) activity = 'Faire de la luge';
    // Tout droit sur le rond doré de l'activité choisie.
    const to = activity && this.game.park.spots.find((s) => s.label === activity);
    if (to) {
      this.game.players.forEach((p, i) => {
        this.game.putAt(p.walk, to.x + i * 1.2, to.z, Math.PI);
        p.walk.pos.y = area.floor(p.walk.pos.x, p.walk.pos.z, 0);
      });
      this.game.snap();
    }
  }
  // ---------- Le château des Tourbillon : construit à la première visite, lui aussi ----------
  async buildCastle() {
    if (!this.chateau) {
      const { buildChateau } = await import('./chateau/index.js');
      const { park, confetti, toast } = this.game;
      park.rideau ??= () => this.game.show.curtain.show('walk');
      park.joueurs ??= () => this.game.players.length;
      this.chateau ??= buildChateau(park, { say: toast, confetti, leave: () => this.game.fete().home() });
    }
    return this.chateau;
  }
  async goCastle(activity = null) {
    this.close();
    if (!this.chateau) this.game.toast('Le château se prépare…');
    const area = await this.buildCastle();
    this.enterArea(area);
    this.game.toast(area.story);
    this.game.carnet()?.note('manèges', 'Le château des Tourbillon');
    const to = activity && this.game.park.spots.find((s) => s.label === activity);
    if (!to) return;
    this.game.players.forEach((p, i) => this.game.putAt(p.walk, to.x + i * 1.2, to.z, Math.PI));
    this.game.snap();
  }
  passToCastle() {
    this.passing = true;
    sound.star();
    this.game.show.curtain.show('walk');
    this.later(0.05, async () => {
      try {
        const area = await this.buildCastle();
        this.enterArea(area);
        this.game.carnet()?.note('manèges', 'Le château des Tourbillon');
        this.greet();
      } finally { this.passing = false; }
    });
  }
  // Le journal de bord écoute le carnet et les défis.
  noter(dt) {
    const { park, app, players } = this.game, carnet = this.game.carnet(), defis = park.croix?.defis;
    if (!this.journal) {
      if (!carnet || !defis) return;
      this.journal = new Journal({ carnet, defis: () => defis, players });
      carnet.onNote = (kind, name) => { this.journal.note(kind, name); this.amis.vecu(kind, name); };
      carnet.livre = () => this.journal.ouvrir();
      defis.onEnd = (run, win) => { this.journal.defi(run, win); this.amis.vecu(win ? 'gagne' : 'essai', run.def.name); this.autrement?.fini(run, win); };
      park.croix.fleche = (p, way) => this.handicaps.fleche(p, way);
    }
    this.journal.update(dt, app.mode !== 'menu');
  }
  // ---------- La baie du Phare : une plage entière au bout de son portail ----------
  async buildBaie() {
    if (!this.baie) {
      const { buildBaie } = await import('./baie/index.js');
      const { park, confetti, toast } = this.game;
      park.rideau ??= () => this.game.show.curtain.show('walk');
      park.joueurs ??= () => this.game.players.length;
      this.baie ??= buildBaie(park, { say: toast, confetti });
    }
    return this.baie;
  }
  async goBaie(activity = null) {
    this.close();
    if (!this.baie) this.game.toast('La baie se prépare…');
    const area = await this.buildBaie();
    this.enterArea(area);
    this.game.toast(area.story);
    this.game.carnet()?.note('manèges', 'La baie du Phare');
    const to = activity && this.game.park.spots.find((s) => s.label === activity);
    if (!to) return;
    this.game.players.forEach((p, i) => this.game.putAt(p.walk, to.x + i * 1.2, to.z, 0));
    this.game.snap();
  }
  passToBaie() {
    this.passing = true;
    sound.star();
    this.game.show.curtain.show('walk');
    this.later(0.05, async () => {
      try {
        const area = await this.buildBaie(), first = !this.baignade, O = area.center, v = (x, y, z) => [O.x + x, y, O.z + z];
        this.enterArea(area);
        this.game.carnet()?.note('manèges', 'La baie du Phare');
        this.baignade = true;
        if (!first) return void this.game.toast('La baie du Phare');
        parler('Bienvenue à la baie du Phare !', { pitch: 1.1, force: true });
        this.game.fete().cine.play({
          kind: 'baie', tapStops: true, music: 'marins', help: 'Appuyez pour commencer',
          shots: [
            { title: 'La baie du Phare', sub: 'Bienvenue !', from: v(78, 30, 62), to: v(30, 20, 70), at: v(40, 12, 6), at2: v(20, 5, 2), long: 3.8, fov: 54 },
            { title: 'Surf, tuba, pédalos et feu de camp', sub: 'Suivez les ronds dorés', from: v(-44, 11, 36), to: v(-10, 8, 34), at: v(-12, 1, 8), at2: v(8, 1, 0), long: 3.6, fov: 58 },
          ],
          onStop: () => { const a = area.spawn; this.game.confetti.burst(new THREE.Vector3(a.x, 2.6, a.z), 60, 4, 0.5, '#8fe0ff'); this.game.toast(area.story); },
        });
      } finally { this.passing = false; }
    });
  }
  // ---------- « Chez vous » : la maison, l'animal, le dressing, la danse, le journal, le parcours ----------
  async buildMaison() {
    if (!this.maison) {
      const { buildMaison } = await import('./maison/index.js');
      const { park, confetti, toast, envie } = this.game;
      park.rideau ??= () => this.game.show.curtain.show('walk');
      park.joueurs ??= () => this.game.players.length;
      this.maison ??= buildMaison(park, { say: toast, confetti, envie, journal: () => this.journal, suiveurs: () => this.suiveurs });
    }
    return this.maison;
  }
  async goMaison(activity = null) {
    this.close();
    if (!this.maison) this.game.toast('On aère la maison…');
    const area = await this.buildMaison();
    this.enterArea(area);
    this.game.toast(area.story);
    this.game.carnet()?.note('manèges', 'Chez vous');
    const to = activity && this.game.park.spots.find((s) => s.label === activity);
    if (!to) return;
    this.game.players.forEach((p, i) => this.game.putAt(p.walk, to.x + i * 1.2, to.z, 0));
    this.game.snap();
  }
  passToMaison() {
    this.passing = true;
    sound.star();
    this.game.show.curtain.show('walk');
    this.later(0.05, async () => {
      try {
        const area = await this.buildMaison(), first = !this.accueil, O = area.center, v = (x, y, z) => [O.x + x, y, O.z + z];
        this.enterArea(area);
        this.game.carnet()?.note('manèges', 'Chez vous');
        this.accueil = true;
        if (!first) return void this.game.toast('Bon retour chez vous !');
        parler('Bienvenue chez vous !', { pitch: 1.1, force: true });
        this.game.fete().cine.play({
          kind: 'maison', tapStops: true, music: 'feerie', help: 'Appuyez pour commencer',
          shots: [
            { title: 'Chez vous', sub: 'Une maison rien qu’à vous', from: v(-20, 14, -30), to: v(-9, 7, -14), at: v(0, 3, 12), at2: v(0, 3, 14), long: 3.8, fov: 54 },
            { title: 'Un animal, un dressing, un studio, un parcours', sub: 'Suivez les ronds dorés', from: v(-30, 12, -22), to: v(26, 13, -26), at: v(-10, 1, 2), at2: v(30, 1, 6), long: 4, fov: 58 },
          ],
          onStop: () => { const a = area.spawn; this.game.confetti.burst(new THREE.Vector3(a.x, 2.6, a.z), 60, 4, 0.5, '#ff9ac0'); this.game.toast(area.story); },
        });
      } finally { this.passing = false; }
    });
  }
  // L'arrivée au château : on survole les tours, puis l'on redescend devant le pont-levis.
  greet() {
    const { fete, confetti } = this.game, first = !this.greeted, O = this.chateau.center, v = (x, y, z) => [O.x + x, y, O.z + z];
    this.greeted = true;
    [0, 4, 7, 12].forEach((n, k) => sound.note(n, 0.3 + k * 0.05));
    if (!first) return this.game.toast('Le château des Tourbillon');
    parler('Bienvenue au château des Tourbillon !', { pitch: 1.05, force: true });
    fete().cine.play({
      kind: 'chateau', tapStops: true, music: 'feerie', help: 'Appuyez pour commencer',
      shots: [
        { title: 'Le château des Tourbillon', sub: 'Bienvenue !', from: v(74, 34, 86), to: v(34, 27, 84), at: v(0, 10, -8), at2: v(0, 12, -10), long: 3.8, fov: 54 },
        { title: 'Une évasion et quatre attractions', sub: 'Suivez les ronds dorés', from: v(-20, 15, 24), to: v(13, 11, 24), at: v(2, 5, -14), at2: v(0, 7, -16), long: 3.6, fov: 58 },
      ],
      onStop: () => { const a = this.chateau.spawn; confetti.burst(new THREE.Vector3(a.x, 2.6, a.z), 60, 4, 0.5, '#ffd23f'); this.game.toast(this.chateau.story); },
    });
  }

  // Le portail, au pied de la gare d'arrivée du téléphérique : on le traverse à pied, et l'on est aux neiges.
  buildGate() {
    const { park, walk, paving } = this.game;
    this.gate = buildPortal(park.group, { x: PORTAIL.x, z: PORTAIL.z, ry: PORTAIL.ry, title: 'Les Neiges', color: '#2f6fb8', snowy: true });
    walk.solids.push(...this.gate.solids);
    const curve = new THREE.CatmullRomCurve3(PORTAIL.allee.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    mesh(ribbon(curve, 40, -1.9, 1.9, 0.04, 7), paving, { parent: park.group, cast: false });
    // La neige déborde de la porte, de plus en plus fine en s'éloignant.
    const snow = paint('#ffffff', { rough: 0.95 }), drift = group(park.group), r = rng(2027);
    for (let i = 0; i < 46; i++) {
      const u = r() ** 1.5, side = (r() - 0.5) * (9 - u * 4.5), k = (1 - u * 0.75) * (0.5 + r() * 0.9);
      put(drift, ball(1, 12, 6).scale(k * 1.5, 0.05 + k * 0.03, k), snow, ((at) => [at.x, 0.03, at.z])(this.gate.at(0.4 + u * 11, side)), [0, r() * 3, 0]);
    }
    bake(drift, { cast: false });
    applyStyle(drift);
    // Celui du château, entre ses deux tours, au bout d'une allée qui part du chemin.
    this.castleGate = porte(park.group, { x: CHATEAU.x, z: CHATEAU.z, ry: CHATEAU.ry, title: 'Le Château', color: '#c0405a', castle: true });
    walk.solids.push(...this.castleGate.solids);
    mesh(ribbon(new THREE.CatmullRomCurve3(CHATEAU.allee.map(([x, z]) => new THREE.Vector3(x, 0, z))), 12, -2.1, 2.1, 0.04, 4), paving, { parent: park.group, cast: false });
    this.baieGate = portique(park.group, { x: BAIE.x, z: BAIE.z, ry: BAIE.ry, title: 'La Baie', color: '#1c9fc4', baie: true });
    walk.solids.push(...this.baieGate.solids);
    this.maisonGate = portique(park.group, { x: CHEZ.x, z: CHEZ.z, ry: CHEZ.ry, title: 'Chez vous', color: '#8b4fc4', baie: false, maison: true });
    walk.solids.push(...this.maisonGate.solids);
    mesh(ribbon(new THREE.CatmullRomCurve3(CHEZ.allee.map(([x, z]) => new THREE.Vector3(x, 0, z))), 14, -2.3, 2.3, 0.045, 4), paving, { parent: park.group, cast: false });
    mesh(ribbon(new THREE.CatmullRomCurve3(BAIE.allee.map(([x, z]) => new THREE.Vector3(x, 0, z))), 14, -2.3, 2.3, 0.045, 4), paint('#e8cf94', { rough: 1 }), { parent: park.group, cast: false });
  }
  // Chaque passage sous l'un des portails.
  watchGates(time) {
    const { app, players, park } = this.game, snow = this.neiges, castle = this.chateau, baie = this.baie, maison = this.maison;
    this.gate.update(time);
    this.castleGate.update(time);
    snow?.gate.update(time);
    castle?.gate.update(time);
    this.baieGate.update(time);
    baie?.gate.update(time);
    this.maisonGate.update(time);
    maison?.gate.update(time);
    if (app.mode !== 'walk' || this.passing) return;
    for (const p of players) {
      const w = p.walk;
      if (p.guest.riding || w.mate || w.away || park.croix?.defis.runs.has(p)) continue;
      if (!w.course) {
        if (this.gate.crossed(w)) return void this.passToSnow();
        if (this.castleGate.crossed(w)) return void this.passToCastle();
        if (this.baieGate.crossed(w)) return void this.passToBaie();
        if (this.maisonGate.crossed(w)) return void this.passToMaison();
      } else if (w.course === snow && snow.gate.crossed(w)) return void this.passToPark();
      else if (castle && w.course === castle && castle.gate.crossed(w)) return void this.passToPark(this.castleGate);
      else if (baie && w.course === baie && baie.gate.crossed(w)) return void this.passToPark(this.baieGate);
      else if (maison && w.course === maison && maison.gate.crossed(w)) return void this.passToPark(this.maisonGate);
    }
  }
  passToSnow() {
    this.passing = true;
    sound.star();
    this.game.show.curtain.show('walk');
    this.later(0.05, async () => {
      try {
        const area = await this.buildSnow();
        this.enterArea(area);
        this.game.carnet()?.note('manèges', 'Parc des neiges');
        this.welcome();
      } finally { this.passing = false; }
    });
  }
  passToPark(gate = this.gate) {
    const { players, putAt } = this.game;
    sound.star();
    this.walkMode();
    players.forEach((p, i) => {
      p.guest.leave();
      p.walk.course = null;
      const at = gate.at(gate === this.gate ? 10.6 : 10.2, players.length > 1 ? (i ? 1 : -1) : 0);
      putAt(p.walk, at.x, at.z, gate.facing);
      p.walk.pos.y = 0;
    });
    this.game.snap();
    this.game.show.curtain.show('walk');
    this.game.toast('Vous voilà de retour au parc.');
  }
  // L'arrivée : la caméra survole les neiges puis rejoint le promeneur ; une voix souhaite la bienvenue.
  welcome() {
    const { fete, confetti } = this.game, first = !this.welcomed, O = this.neiges.center;
    this.welcomed = true;
    [0, 4, 7, 9, 12].forEach((n, k) => sound.note(n, 0.3 + k * 0.05));
    parler(first ? 'Bienvenue ! Voici le Parc des neiges !' : 'Le Parc des neiges !', { pitch: 1.12, force: true });
    if (!first) return this.game.toast('Le Parc des neiges');
    const at = this.neiges.spawn, v = (x, y, z) => [O.x + x, y, O.z + z];
    fete().cine.play({
      kind: 'neiges', tapStops: true, music: 'flocons', help: 'Appuyez pour commencer',
      shots: [
        { title: 'Le Parc des neiges', sub: 'Bienvenue !', from: v(40, 34, 62), to: v(12, 20, 52), at: v(0, 2, -14), at2: v(0, 3, -10), long: 3.6, fov: 56 },
        { title: 'Luge, ski, patins et boules de neige', sub: 'Suivez les ronds dorés', from: v(-14, 7, 30), to: v(6, 4.2, 26), at: v(4, 3, -6), at2: v(0, 3, -4), long: 3, fov: 54 },
      ],
      onStop: () => {
        confetti.burst(new THREE.Vector3(at.x, 2.6, at.z), 60, 4, 0.5, '#ffffff');
        this.game.toast(this.neiges.story);
      },
    });
  }
  // Le retour se fait aussi dans la cabine, depuis la gare des neiges jusqu'à celle du parc.
  leaveSnow() {
    const { cable } = this.transports;
    const { players, time } = this.game;
    this.backToPark(cable.b.x, cable.b.z);
    cable.ride.returning = true;
    for (const p of players) p.guest.board(cable.ride, time());
    this.game.show.curtain.show('walk');
  }
  arrived(back) {
    if (back) return this.game.toast('Vous voilà de retour au parc.');
    // On descend de la cabine face à l'arche : il ne reste qu'à la traverser à pied.
    this.buildSnow();
    const { players, putAt, toast, snap } = this.game, { cable } = this.transports;
    this.later(0.9, () => {
      const [ride, out] = [cable.ride, cable.exits[1]];
      players.forEach((p, i) => {
        if (p.guest.base !== ride && Math.hypot(p.walk.pos.x - out.x, p.walk.pos.z - out.z) > 12) return;
        if (p.guest.riding) p.guest.leave();
        putAt(p.walk, out.x, out.z + (i ? 1.2 : 0), Math.atan2(PORTAIL.x - out.x, PORTAIL.z - out.z));
      });
      snap();
      toast('Terminus ! Traversez l’arche de glace pour entrer au Parc des neiges.');
    });
  }

  // ---------- 278. Le spectateur ----------
  buildBanner() {
    this.banner = el('<div id="spectateur" hidden><span></span><button type="button" class="chip">Reprendre la main</button></div>');
    this.banner.querySelector('button').addEventListener('click', () => this.stopWatching());
    document.body.append(this.banner);
  }
  spectate(p = this.game.players[0]) {
    if (this.game.players.length < 2) return;
    this.spectator = p;
    this.banner.querySelector('span').textContent = `Spectateur : vous regardez le joueur ${p.n === 1 ? 2 : 1}. B pour reprendre.`;
  }
  stopWatching() {
    if (!this.spectator) return;
    this.spectator = null;
    this.game.toast('À vous de rejouer.');
  }
  watching(p) { return this.spectator === p; }
  // Celui que le spectateur regarde, s'il y en a un.
  get watched() {
    const { players } = this.game;
    return this.spectator && players.length > 1 ? players.find((p) => p !== this.spectator) : null;
  }

  // ---------- 269. L'interface s'efface quand on ne touche à rien ----------
  watchActivity() {
    const wake = () => (this.idle = 0);
    for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) window.addEventListener(type, wake, { passive: true });
  }
  calm(dt) {
    const { app, players, settingsOpen, fete } = this.game;
    for (const p of players) {
      const pad = p.pad;
      if (pad.pressed.size || Math.hypot(pad.lx, pad.ly) > 0.25 || Math.hypot(pad.rx, pad.ry) > 0.25 || pad.rt > 0.2 || pad.lt > 0.2) this.idle = 0;
      if (Math.hypot(p.input.mx, p.input.my) > 0.1) this.idle = 0;
    }
    this.idle += dt;
    const playing = app.mode === 'walk' || app.mode === 'coaster' || app.mode === 'balade';
    document.body.classList.toggle('calme', comfort.discreet !== false && playing && this.idle > 8 && !settingsOpen() && !fete().busy);
  }

  // 264. L'action se mesure à la vitesse de l'image, et aux figures du promeneur.
  excite(dt, camera, mode) {
    this.eye ??= camera.position.clone();
    const step = this.eye.distanceTo(camera.position);
    this.eye.copy(camera.position);
    if (dt <= 0) return;
    const speed = step < 9 ? step / dt : 0; // un saut d'une image à l'autre n'est pas de la vitesse
    const trick = mode === 'walk' && this.game.walk.hero.act ? 0.62 : 0;
    const target = mode === 'menu' ? 0 : Math.max(trick, Math.min(1, (speed - 5.5) / 17));
    const now = music.intensity ?? 0;
    music.intensity = now + (target - now) * Math.min(1, dt * (target > now ? 1.6 : 0.4));
  }

  // Ce qui roule avance avant que la caméra ne se place : sinon elle vise l'image d'avant, et tout
  // le véhicule tremble dès que les images n'arrivent pas à un rythme régulier.
  move(dt, time) {
    this.transports.update(dt, time);
  }

  update(dt, time) {
    for (const timer of this.timers) timer.left -= dt;
    const due = this.timers.filter((t) => t.left <= 0);
    this.timers = this.timers.filter((t) => t.left > 0);
    for (const t of due) t.run();

    const { app, players, show, courses, walk } = this.game;
    const inPark = app.mode === 'walk' || app.mode === 'menu';
    const away = players.some((p) => p.walk.course);
    this.saisons.update(dt, time, walk.pos, { outdoors: inPark && !away, dusk: app.dusk, light: this.light });

    // 263. On écoute depuis le promeneur, tourné comme l'image.
    const { camera } = this.game, right = camera.matrixWorld.elements;
    const ear = app.mode === 'walk' ? walk.pos : camera.position;
    sound.listen(ear.x, ear.z, right[0], right[2]);
    if (inPark && !away) this.ambiance.update(dt, ear);
    this.excite(dt, camera, app.mode);
    const walkers = players.map((p) => ({ ...p.guest.who, y: app.mode === 'walk' ? p.guest.who.y : 99, pos: p.walk.pos }));
    this.objets.update(dt, walkers);
    this.habitants.update(dt, time, walkers, players[0].guest.who, Number(app.dusk));

    this.watchGates(time);
    const snow = this.neiges;
    if (snow) snow.update(dt, time, app.mode === 'walk' ? players.filter((p) => p.walk.course === snow).map((p) => p.walk) : []);
    this.maison?.update(dt, time, app.mode === 'walk' ? players.filter((p) => p.walk.course === this.maison).map((p) => p.walk) : []);
    this.suiveurs.update(dt, time);
    this.amis.update(dt, time, players[0].guest.who);
    this.handicaps.update(dt);
    this.autrement?.update(dt, time);
    this.noter(dt);
    this.baie?.update(dt, time, app.mode === 'walk' ? players.filter((p) => p.walk.course === this.baie).map((p) => p.walk) : []);
    this.chateau?.update(dt, time, app.mode === 'walk' ? players.filter((p) => p.walk.course === this.chateau).map((p) => p.walk) : []);
    const own = this.creations.area;
    if (own) {
      own.group.visible = app.mode === 'walk' && players.some((p) => p.walk.course === own);
      for (const p of players) if (p.walk.course === own && own.update(time, p.walk, app.mode === 'walk' && !p.guest.riding) === 'out') this.game.travelTo(false);
    }

    if (players.length < 2) this.spectator = null;
    this.spectateLine.hidden = players.length < 2 || Boolean(this.spectator);
    this.banner.hidden = !this.spectator;
    this.placeLandmarks();
    this.calm(dt);
    this.compte.update(dt, app.mode !== 'menu');
    if ((this.shareWait -= dt) <= 0) {
      this.shareWait = 600;
      this.compte.share();
    }
  }
}
