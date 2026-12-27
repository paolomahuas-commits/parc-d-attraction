import { reducedMotion } from '../core.js';
// Le raccord entre les nouveautés 51 à 100 et le jeu : la carte et le plan, le tableau de bord des
// manèges, les jeux à bord des grands voyages, les photos, le film et la visite guidée.
import { sound } from '../audio.js';
import { CYCLEWAY, PLUS, SKATE } from '../layout.js';
import { Carte } from './carte.js';
import { VoyagePlus } from './voyage.js';
import { Hud } from './ui.js';
import { Souvenirs } from './souvenirs.js';

// Le dessin de chaque manège sur la carte.
const ICONS = {
  roue: 'roue', fleurs: 'roue', petite: 'roue', lucioles: 'roue', nuages: 'roue', titan: 'roue',
  carrousel: 'carrousel', chaises: 'carrousel', tasses: 'tasse', pirate: 'eau', toboggan: 'toboggan', autos: 'auto',
  chute: 'tour', pieuvre: 'pieuvre', mine: 'huit', grand: 'huit', faucon: 'huit', atelier: 'huit',
  rafting: 'eau', aquagliss: 'toboggan', fantome: 'fantome', cibles: 'cible', tyrolienne: 'cable',
  elastique: 'saut', catapulte: 'saut', soufflerie: 'vent', chenille: 'huit', karts: 'auto', etoiles: 'etoile',
};
// La visite guidée : cinq manèges très différents, dans l'ordre où l'on tourne autour de la place.
const TOUR = ['fantome', 'roue', 'grand', 'carrousel', 'chute'];
const near = (a, b, d) => Math.hypot(a.x - b.x, a.z - b.z) < d;

export function createLiaison(game) {
  const { app, park, players, scene, renderer, show, toast, walk, focus } = game;
  const me = () => players[0];
  const experience = park.plus.experience;
  const workshop = park.plus.workshop;
  const souvenirs = new Souvenirs(game);
  const voyage = new VoyagePlus({ say: toast, recall: game.recall, store: game.store });
  let tour = null;

  const hud = new Hud({
    onOption: (guest, option) => {
      if (option.size) return guest.cycleSize(1);
      option.at = (option.at + 1) % option.names.length;
      option.set?.(option.at, guest);
      sound.note(5 + option.at * 2, 0.12);
    },
    onFilm: () => toggleFilm(),
    onTourStop: () => stopTour(),
    onSavePhoto: (data) => data?.photo?.url && souvenirs.download(`photo-${data.name}`, 'jpg', data.photo.url).then(toast),
    onSaveFilm: () => souvenirs.saveFilm().then(toast),
  });
  souvenirs.ready.then(() => (hud.canSave = Boolean(souvenirs.save)));

  const carte = new Carte(scene, {
    routes: game.world.routes, cycle: CYCLEWAY, players, recall: game.recall, store: game.store,
    onTravel: (place) => travel(place),
    onTour: () => startTour(),
    ranking: () => experience.ranking(),
  });

  // ---------- Les lieux de la carte ----------
  const rides = park.plus.all.map((ride) => ({ id: ride.id, name: ride.name, x: ride.spot.x, z: ride.spot.z, icon: ICONS[ride.id] ?? 'etoile', ride }));
  const stands = park.spots.filter((s) => s.kind === 'stand').map((s, i) => ({ id: `stand-${i}`, name: s.label.replace(/^Jouer : /, ''), x: s.x, z: s.z, icon: 'stand', quartier: 'fete', stand: s }));
  // La galerie des sept merveilles occupe le milieu de la gare ; les autres arches l'encadrent.
  const door = game.hub.landing(2);
  const gallery = game.hub.landing(14);
  const gate = game.courses.back(0, 1);
  const others = [
    { id: 'voyages', name: 'Les grands voyages', x: door.x, z: door.z, icon: 'huit', quartier: 'place' },
    { id: 'merveilles', name: 'Les sept merveilles', x: gallery.x, z: gallery.z, icon: 'etoile', quartier: 'place' },
    { id: 'pistes', name: 'Le parc des pistes', x: gate.x, z: gate.z, icon: 'skate', quartier: 'place' },
    { id: 'manoir', name: 'La Maison Hantée', x: PLUS.manoir.x + PLUS.manoir.w / 2 + 3, z: PLUS.manoir.z, icon: 'maison', quartier: 'frissons' },
    { id: 'glaces', name: 'Le Palais des Glaces', x: PLUS.glaces.x, z: PLUS.glaces.z + PLUS.glaces.d / 2 + 2.5, icon: 'miroir', quartier: 'frissons' },
    { id: 'skate', name: 'Le skatepark', x: SKATE.x, z: SKATE.z, icon: 'skate', quartier: 'glisse' },
  ];
  // Les lieux des propositions 101 à 150. La grotte et l'île restent secrètes : elles n'y figurent pas.
  const NEW = [
    ['ticket', 'Le guichet de l’entrée', 'etoile', 'glisse'], ['boutique', 'La boutique de souvenirs', 'ballon', 'glisse'], ['station', 'Le petit train des excursions', 'huit', 'glisse'],
    ['ferme', 'La ferme', 'maison', 'portes'], ['travaux', 'Le chantier', 'vent', 'portes'], ['plage', 'La plage', 'eau', 'plage'], ['marche', 'Le Marché Gourmand', 'tasse', 'lagon'], ['golf', 'Le mini-golf', 'cible', 'plage'],
    ['branches', 'L’accrobranche', 'saut', 'farwest'], ['labyrinthe', 'Le labyrinthe végétal', 'cible', 'farwest'], ['balles', 'La piscine à balles', 'ballon', 'farwest'],
    ['escalade', 'Le mur d’escalade', 'tour', 'glisse'], ['trampolines', 'Les trampolines', 'saut', 'circuit'], ['concert', 'La Scène des Lucioles', 'etoile', 'circuit'], ['arcade', 'La salle d’arcade', 'cible', 'frissons'],
  ];
  for (const [id, name, icon, quartier] of NEW) {
    const at = park.fete?.points[id];
    if (at) others.push({ id, name, x: at.x, z: at.z, icon, quartier });
  }
  carte.setPlaces([...others, ...rides, ...stands]);
  carte.setDirects(game.directs);
  let planMode = app.mode; // le lieu à l'image précédente

  const screenOpened = () => {
    focus.reset();
    if (game.padActive()) focus.show();
  };
  carte.onOpen = () => {
    screenOpened();
    const [x, y] = game.padNames();
    carte.plan.querySelector('.manette').textContent = `Gâchettes : zoomer. Stick droit : viser un lieu. ${x} : le choisir. ${y} : me situer.`;
  };
  // À la manette, un lieu choisi amène aussitôt sur « M’y emmener ».
  carte.onChoose = () => {
    if (!game.padActive()) return;
    focus.on = true;
    focus.set(document.getElementById('plan-go'));
  };
  carte.onClose = () => focus.reset();
  workshop.onOpen = screenOpened;
  workshop.onClose = () => focus.reset();
  carte.onGuide = (place) => {
    toWalk();
    toast(`Suivez les flèches roses : ${place.name}.`);
  };
  carte.onArrive = (place) => {
    sound.star();
    if (!tour) toast(`Vous y êtes : ${place.name}.`);
  };

  // Se poser devant un lieu, tourné vers lui.
  // 241 et 242. La carte s'ouvre de partout : on rejoint d'abord la promenade.
  const toWalk = () => {
    if (app.mode === 'walk') return;
    app.rideFrom = null;
    game.setMode('walk');
  };
  function travel(place) {
    if (place.run) return place.run();
    toWalk();
    game.setModel(false);
    game.wardrobe.toggle(false);
    carte.target = null;
    for (const p of players) p.guest.leave();
    show.curtain.show('walk');
    walk.course = null;
    let tx = 0, tz = 0;
    if (place.ride?.centre) (tx = place.ride.centre.x), (tz = place.ride.centre.z);
    else if (place.ride) ({ x: tx, z: tz } = place.ride.seat.getWorldPosition(walk.pos.clone()));
    else if (place.stand) tx = place.x * 2;
    else if (place.id === 'pistes') (tx = 8), (tz = -13.5);
    else if (place.id === 'voyages' || place.id === 'merveilles') (tx = place.x * 2), (tz = place.z * 2);
    else if (PLUS[place.id]) ({ x: tx, z: tz } = PLUS[place.id]);
    if (place.stand) tz = place.z;
    game.putAt(walk, place.x, place.z, Math.atan2(tx - place.x, tz - place.z) || 0);
    walk.obstacles.resolve(walk.pos, walk.hero.travel.radius, 0);
    frame(walk.facing);
    if (players[1]) game.beside(players[1].walk, walk);
    game.snap();
    toast(place.name);
  }

  // Tourné vers le lieu si rien ne gêne la vue ; sinon d'un quart de tour, là où la caméra a la place.
  function frame(wanted) {
    const pitch = 0.42, flat = Math.cos(pitch) * walk.camDist, high = 1.7 + Math.sin(pitch) * walk.camDist;
    let best = wanted, room = -1;
    for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.5, -2.5, Math.PI]) {
      const yaw = wanted + turn + Math.PI;
      const free = walk.clearance(Math.sin(yaw), Math.cos(yaw), flat, high);
      if (free > room + 0.5) (room = free), (best = wanted + turn);
      if (free >= flat * 0.9) break;
    }
    walk.facing = best;
    walk.camYaw = best + Math.PI;
    walk.camPitch = pitch;
  }

  // ---------- La visite guidée ----------
  function startTour() {
    const list = TOUR.map((id) => carte.places.find((p) => p.id === id)).filter(Boolean);
    tour = { list, i: 0, aboard: false };
    carte.guide(list[0]);
  }
  function stopTour() {
    tour = null;
    carte.target = null;
    hud.tour(null);
  }
  function followTour() {
    if (!tour || app.mode !== 'walk') return hud.tour(null);
    const place = tour.list[tour.i], guest = me().guest, head = `Visite guidée ${tour.i + 1}/${tour.list.length} · ${place.name}`;
    if (guest.riding && guest.base === place.ride) {
      tour.aboard = true;
      carte.target = null;
      hud.tour(`${head} : profitez du tour !`);
    } else if (tour.aboard) {
      tour.aboard = false;
      tour.i++;
      if (tour.i >= tour.list.length) {
        stopTour();
        sound.star();
        toast('Visite terminée : bravo ! À vous de choisir la suite.');
      } else carte.guide(tour.list[tour.i]);
    } else {
      const close = near(me().walk.pos, place, 8);
      if (!close && !carte.target && !guest.riding) carte.target = place;
      hud.tour(close ? `${head} : entrez dans le cercle et appuyez sur ${game.actionName()} pour monter.` : `${head} : suivez les flèches.`);
    }
  }

  // ---------- Le film ----------
  function toggleFilm() {
    if (souvenirs.filming) return souvenirs.stopFilm();
    const guest = players.find((p) => p.guest.riding)?.guest;
    if (!guest) return;
    hud.film = false;
    const started = souvenirs.startFilm(renderer.domElement, guest.base.name, (clip) => {
      if (!clip) return toast('Le film n’a pas pu être gardé.');
      hud.film = true;
      hud.souvenir(hud.cardOpen ? hud.shown : { name: `Film : ${clip.name}`, photo: null });
    });
    toast(started ? 'Ça tourne ! Le film s’arrête à la descente.' : 'Cet appareil ne sait pas filmer le jeu.');
  }

  // ---------- Ce que les manèges demandent au jeu ----------
  Object.assign(park.plus.hooks, {
    say(seen, text) {
      if (app.mode !== 'walk') return;
      // Une voix trop lointaine ne s'entend pas.
      if (seen && !seen.guest && seen.at && !players.some((p) => near(seen.at, p.walk.pos, 45))) return;
      hud.say(text);
    },
    board: (who, ride) => (who ?? me().guest).board(ride, game.time()),
    // Un sursaut : la manette tremble dans les mains de ceux qui l'ont vécu.
    // (« who » : un visiteur, ou un manège pour tous ceux qui sont à bord)
    fright: (who) => players.filter((p) => p.guest && (p.guest === who || p.guest.base === who)).forEach((p) => p.pad?.rumble(0.8, 0.9, 320)),
    toast: (text) => toast(text),
    photo: (guest) => souvenirs.shoot(guest),
    souvenir(guest, data) {
      souvenirs.keep(data);
      hud.cardOf = guest;
      hud.souvenir(data);
    },
    mood(mood) {
      show.weather.force = mood?.hour ?? null;
      api.music = mood?.music ?? null;
    },
  });

  // La course de deux trains.
  const raceButton = document.getElementById('race');
  const setRace = (on) => {
    voyage.setRace(on);
    raceButton.setAttribute('aria-pressed', String(on));
  };
  raceButton.addEventListener('click', (e) => {
    sound.unlock();
    setRace(!voyage.racing);
    if (voyage.racing) toast('Course ! Lancez vos turbos sous les portiques pour passer devant.');
    e.currentTarget.blur();
  });
  document.getElementById('open-plan').addEventListener('click', () => { game.closeSettings(); carte.open(); });
  document.getElementById('open-album').addEventListener('click', () => { game.closeSettings(); hud.openAlbum(souvenirs, toast); screenOpened(); });
  hud.onAlbumClose = () => focus.reset();

  const api = {
    carte, hud, souvenirs, voyage, stopTour, startTour, travel, toggleFilm,
    openAlbum: () => { hud.openAlbum(souvenirs, toast); screenOpened(); },
    music: null, // une musique imposée par le moment vécu (le sommet de la roue)
    get tour() { return tour; },

    // Sur le grand plan : gâchettes pour zoomer, stick droit pour viser, X pour choisir, Y pour se situer.
    mapPad(pad, dt, on) {
      if (!carte.isOpen) return;
      const step = (on('rt') || on('rb') ? 1 : 0) - (on('lt') || on('lb') ? 1 : 0);
      if (step) carte.zoomStep(step);
      if (Math.hypot(pad.rx, pad.ry) > 0.2) carte.viser(pad.rx * dt, pad.ry * dt);
      const aimed = on('x') && carte.hovered;
      if (aimed) {
        carte.choose(aimed);
        carte.list.querySelector(`[data-id="${aimed.id}"]`)?.scrollIntoView({ block: 'nearest' });
      }
      if (on('y')) carte.locate();
    },

    // B, sur le plan : revenir d'abord à la liste des lieux, fermer ensuite.
    back() {
      if (!carte.isOpen || !carte.chosen || !focus.el?.closest('#plan footer')) return false;
      const item = carte.list.querySelector(`[data-id="${carte.chosen.id}"]`);
      if (item) focus.set(item);
      return Boolean(item);
    },

    // Un écran de choix est-il ouvert ? Le promeneur attend pendant ce temps.
    get busy() { return carte.isOpen || workshop.isOpen || hud.albumOpen || hud.open; },
    // Les réglages d'un manège n'arrêtent que celui qui est dedans.
    blocks: (p) => carte.isOpen || workshop.isOpen || hud.albumOpen || (hud.open && hud.who === p.guest),
    get selector() { return carte.isOpen ? '#plan button' : workshop.isOpen ? '#atelier button' : hud.albumOpen ? '#album button' : '#ride-panel button'; },
    closeTop() {
      if (hud.albumOpen) hud.closeAlbum();
      else if (carte.isOpen) carte.close();
      else if (workshop.isOpen) workshop.close();
      else if (hud.open) hud.toggleOptions(false);
      else return false;
      focus.reset();
      return true;
    },

    // Le bouton « Affichage » : le plan à pied, les réglages du manège à bord.
    view(p) {
      if (app.mode !== 'walk') return carte.open(), true;
      if (p.guest.riding && !p.guest.riding.rest) {
        hud.who = p.guest;
        hud.toggleOptions();
        screenOpened();
      } else carte.open();
      return true;
    },

    // Le bouton A dans un grand voyage : attraper l'étoile ou lancer le turbo.
    catch(p) { return voyage.press(p.n - 1); },

    onWorld(world) { voyage.attach(world); },
    leaveVoyage() {
      voyage.clear();
      hud.catch_(null);
    },

    voyageStep(dt, time, steer) {
      voyage.update(dt, time, { steer, players: players.length, onboard: app.coasterView === 'bord', reduced: reducedMotion });
    },

    // Avant le dessin : la photo demandée, sans rien changer à ce qui est montré ensuite.
    beforeRender() {
      if (!souvenirs.queue.length) return;
      if (app.mode !== 'walk') return void (souvenirs.queue.length = 0);
      const parts = park.guests.flatMap((g) => [g.rider.group, g.riding?.front]).filter(Boolean);
      const seen = parts.map((o) => o.visible);
      souvenirs.develop(renderer, scene, () => park.prepareView(null));
      parts.forEach((o, i) => (o.visible = seen[i]));
    },

    update(dt, time) {
      const walking = app.mode === 'walk';
      // La carte reste ouverte partout (241) ; elle se ferme quand on change de lieu.
      if (carte.isOpen && app.mode !== planMode) carte.close();
      planMode = app.mode;
      if (!walking && workshop.isOpen) workshop.close();
      const seated = (p) => p.guest.riding && !p.guest.riding.rest;
      const rider = walking ? players.find((p) => hud.open && p.guest === hud.who && seated(p)) ?? players.find(seated) : null;
      const stats = rider ? experience.stats(rider.guest) : null;
      hud.showRide(rider ? { guest: rider.guest, stats, filming: souvenirs.filming, canFilm: souvenirs.canFilm && Boolean(souvenirs.save) } : null);
      hud.showGame(stats?.game);
      if (souvenirs.filming && !souvenirs.onFoot && !rider) souvenirs.stopFilm();
      // Un nouveau tour range la photo du précédent.
      for (const p of players) {
        const now = seated(p) ? p.guest.base : null;
        if (now && p.aboard !== now && hud.cardOpen && hud.cardOf === p.guest) hud.closeCard();
        p.aboard = now;
      }
      if (rider) hud.anchor(hud.ride, game.rectOf(rider.guest), 'right');
      if (hud.cardOpen) hud.anchor(hud.card, game.rectOf(hud.cardOf), 'left');

      // Dans un grand voyage : ce qui est à portée, les étoiles, la pesanteur.
      const riding = app.mode === 'coaster' && !app.loading;
      const reach = riding ? voyage.near() : null;
      hud.catch_(reach ? reach.hint.replace('A :', `${game.actionName()} :`) : null);
      const extra = document.getElementById('ride-extra'), line = riding ? voyage.readout : '';
      if (extra.textContent !== line) extra.textContent = line;

      carte.update(dt, time, { walking: walking && !players.some(seated) && !game.wardrobe.open, inside: walking && !walk.course, duo: players.length > 1 });
      followTour();
      hud.update(dt);
      if (!walking && app.mode !== 'coaster') hud.hush();
    },
  };
  return api;
}
