// Parc Tourbillon : assemblage, boucle d'animation, commandes et interface.
import { everyone } from './park/crowd.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { THREE, settings, applyStyle, isTouch, reducedMotion } from './core.js';
import { Voyages, RIDES, durationOf } from './rides/index.js';
import { rideCanvas } from './rides/art.js';
import { Hub } from './hub.js';
import { Courses } from './park/courses.js';
import { pistesPlace } from './envie/pistes-lieu.js';
import { boatPlace } from './boats/lieu.js';
import { TRAVELS } from './vehicles.js';
import { createEnvie } from './envie/index.js';
import { Focus } from './focus.js';
import { Atmosphere } from './sky.js';
import { World, waterUniforms } from './world.js';
import { Balade, riverCurve } from './balade.js';
import { Cruises, RIVERS, riverCanvas } from './boats/index.js';
import { LIEUX, vue, dessin, precharge } from './passage.js';
import { Passenger } from './boats/passenger.js';
import { Gestes } from './gestes.js';
import { scope } from './profil.js';
import { Confort, comfort } from './confort.js';
import { Guide } from './guide.js';
import { Carnet } from './carnet.js';
import { Walk, TOTAL_STARS, SWIMS, LEAP, WADE_ACTS } from './promenade.js';
import { Confetti, Particles, Fireworks, Petals } from './effects.js';
import { Wardrobe } from './wardrobe.js';
import { sound } from './audio.js';
import { music } from './music.js';
import { WHEELS, LAGOON, TOWER, OCTOPUS, COASTER, SKATE, FETE, ILE } from './layout.js';
import { inPlaine } from './park/plaine.js';
import { Water } from './fx/eau.js';
import { Arena } from './arena.js';
import { SHOWS } from './shows.js';
import { DomPanel } from './dompanel.js';
import { Gamepads } from './gamepad.js';
import { PadScreen } from './padscreen.js';
import { Stands, GAMES } from './stands/index.js';
import { Park } from './park/park.js';
import { DuoScreen, DuoHud, makeParty, sharedPose, marker } from './duo.js';
import { Show } from './fx/index.js';
import { createLiaison } from './plus/liaison.js';
import { Croix } from './plus/croix.js';
import { createFete } from './fete/index.js';
import { TravelBars } from './barre-voyage.js';
import { Aboard } from './boats/aboard.js';
import { GROUND_TRACKS } from './plus/traces.js';
import { Ensemble } from './ensemble.js';
import * as mesure from './mesures.js';
import { CARTES, compose } from './fete/comptoir.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// Sans cette vérification, la carte graphique prépare ses programmes en parallèle : le parc s'ouvre plus vite.
renderer.debug.checkShaderErrors = false;
const BASE_RATIO = Math.min(devicePixelRatio || 1, 1.5);
let pixelRatio = BASE_RATIO;
renderer.setPixelRatio(pixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 2000);

const atmosphere = new Atmosphere(renderer, scene);
const confetti = new Confetti(scene, 8000);
const spray = new Particles(scene, { capacity: 1600, size: 0.55, opacity: 0.8, gravity: 11, drag: 0.5, floor: 0 });
const fireworks = new Fireworks(scene, () => sound.boom(), () => sound.rocket(), 12000);
const petals = new Petals(scene, isTouch ? 260 : 520);
const water = new Water(scene);
const effects = { confetti, spray, water };

// Les panneaux sont dessinés avec la police du jeu : on lui laisse le temps d'arriver.
await Promise.race([document.fonts.load('700 40px Figtree'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});

const river = riverCurve();
const world = new World(scene, GROUND_TRACKS(), river);
const hub = new Hub(scene, RIDES);
world.clearAround(hub.footprints, 7);
const voyages = new Voyages(renderer, {
  arrive: () => toast(app.chain ? 'Terminus. Le voyage suivant part dans quelques secondes.' : 'Terminus. Nouveau départ dans quelques secondes.'),
  restart: () => { if (app.chain) openRide(app.ride + 1); },
});
const balade = new Balade(scene, river);
const cruises = new Cruises(renderer);
const rider = new Passenger();
let pendingMode = null;
const players = []; // un ou deux joueurs : voir plus bas
// Ce que chaque promeneur signale au jeu ; « who » retrouve le joueur concerné.
const walkEvents = (who) => ({
  toast: (text) => tellFrom(who(), text),
  change: updateCounters,
  enter: (mode) => enter(who(), { mode }),
  firework: (center) => celebrate(who(), 'fire', center),
  trick: (...args) => {
    carnet?.trick(args[1], args[2]);
    showTrick(who(), ...args);
  },
  fall: (text) => tellFrom(who(), text),
});
const walk = new Walk(scene, effects, fireworks, walkEvents(() => players[0]));
const park = new Park(scene, world, walk, effects, GAMES, {
  height: (guest, name) => tellFrom(players.find((o) => o.guest === guest), name === 'au sol' ? 'Le manège redescend au sol.' : `Hauteur : ${name}.`),
  bump: (hits, points, guest) => {
    const p = players.find((o) => o.guest === guest);
    showTrick(p, 'Tamponnage', hits, points, (p.walk.score += points));
  },
  photo: () => {
    // L'éclair de l'appareil.
    const flash = document.createElement('div');
    flash.className = 'flash';
    document.body.append(flash);
    setTimeout(() => flash.remove(), 700);
    sound.click(0.7);
    show.director.photo();
    toast('Photo souvenir !');
  },
});
const me = park.guests[0]; // le premier joueur, dans le parc
const courses = new Courses(scene);
walk.solids.push(...courses.entrySolids, ...balade.solids, ...hub.solids);
const arena = new Arena(renderer, {
  change: showArena,
  done: () => {
    music.fanfare();
    carnet?.note('dominos', arena.show.name);
    toast(arena.show.id === 'finale' ? 'Bravo, quelle finale !' : `${arena.show.name} : tout est tombé !`);
  },
});

const stands = new Stands(renderer, { store, recall, toast });
stands.index = Math.max(0, GAMES.findIndex((g) => g.id === recall('stand')));

// ---------- Rendu avec halo lumineux (soir et feux d'artifice) ----------
const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.45, 1.05);
// Un reflet de soleil hors limites (infini) ou un pixel indéfini, une fois flouté par le halo, noircissait
// de grands pans d'écran pendant les feux d'artifice : on borne l'image avant le flou.
bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(
  /vec4 texel = texture2D\( tDiffuse, vUv \);/,
  '$&\n\tif ( ! ( texel.r + texel.g + texel.b >= 0.0 ) ) texel = vec4( 0.0, 0.0, 0.0, 1.0 );\n\ttexel = clamp( texel, 0.0, 40.0 );',
);
composer.addPass(bloom);
const output = new OutputPass();
// L'image finale est toujours opaque : sinon les bords des feuillages laissent voir le bleu de la page.
output.material.fragmentShader = output.material.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a = 1.0;\n}');
composer.addPass(output);
// La profondeur de l'image sert au flou des portraits.
composer.renderTarget1.depthTexture = new THREE.DepthTexture();
composer.renderTarget2.depthTexture = new THREE.DepthTexture();
const show = new Show({ renderer, scene, world, park, walk, spray, confetti, fireworks, balade, store, recall, reducedMotion });
show.curtain.detail = passageDe;
// Les vues des lieux d'un seul tenant arrivent d'avance, une fois le parc ouvert.
setTimeout(() => Object.values(LIEUX).forEach(([key]) => precharge(key)), 6000);
composer.insertPass(show.retouch.depthReader, 1);
composer.addPass(show.retouch);
let bloomAllowed = true;
let lightness = 0, slow = 0, frames = 0, warm = 0; // l'allègement automatique
// 252. La qualité choisie à la main : [finesse, halo, ombres, petits détails].
const QUALITIES = {
  auto: [BASE_RATIO, true, 1, true], haute: [Math.min(devicePixelRatio || 1, 2), true, 1, true],
  moyenne: [Math.min(BASE_RATIO, 1), true, 0.5, true], legere: [Math.min(BASE_RATIO, 1) * 0.75, false, 0.5, false],
};
let quality = 'auto';
let layoutKey = '';

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  layoutKey = ''; // le découpage sera refait à la prochaine image
}
window.addEventListener('resize', resize);
resize();

// ---------- État ----------
const VIEWS = ['bord', 'suivi', 'cinema', 'panorama'];
const app = { mode: 'menu', river: 0, ride: 0, coasterView: 'bord', baladeView: 'barque', evening: false, dusk: 0, paint: false, rideSpeed: 1, chain: false, boatChain: false, loading: false, rideFrom: null };
let time = 0;
const look = { yaw: 0, pitch: 0, idle: 0, zoom: 0 };
const camState = { pos: new THREE.Vector3(60, 45, 90), target: new THREE.Vector3(0, 8, 0), up: new THREE.Vector3(0, 1, 0), fov: 55, snap: true };
const pose = { pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fov: 60, stiff: 5, cut: false };

function store(key, value) {
  try { localStorage.setItem(`parc.${scope}${key}`, value); } catch { /* navigation privée */ }
}
function recall(key) {
  try { return localStorage.getItem(`parc.${scope}${key}`); } catch { return null; }
}

let travelBars = null; // vitesse, caméra et choix du parcours
let boatPlay = null; // la barre et les actions à bord d'une barque
let boatLieu = null; // ce que la croix propose à bord
function press(groupId, value) {
  for (const b of document.querySelectorAll(`#${groupId} button`)) b.setAttribute('aria-pressed', String(b.dataset.value === value));
  travelBars?.refresh();
}

function setStyle(style) {
  // L'aquarelle se peint par-dessus le dessin animé.
  app.paint = style === 'paint';
  settings.style = app.paint ? 'toon' : style;
  applyStyle(scene);
  walk2 && applyStyle(walk2.hero.group);
  applyStyle(arena.scene);
  applyStyle(stands.scene);
  voyages.cache.forEach((w) => applyStyle(w.scene));
  cruises.cache.forEach((w) => applyStyle(w.scene));
  atmosphere.key = '';
  press('style-hud', style);
  store('style2', style);
}

// 279. Entre la fête, les stands et les pistes, l'ancienne image se fond dans la nouvelle : ni rideau, ni coupure.
const ghost = document.createElement('canvas');
ghost.id = 'fondu';
ghost.setAttribute('aria-hidden', 'true');
canvas.after(ghost);
function dissolve() {
  if (show.curtain.calm || !views?.length) return;
  render(); // la toile ne garde pas son image : on la redessine juste avant de la recopier
  ghost.width = canvas.width;
  ghost.height = canvas.height;
  ghost.getContext('2d').drawImage(canvas, 0, 0);
  ghost.classList.remove('run');
  void ghost.offsetWidth;
  ghost.classList.add('run');
}

function setMode(mode) {
  const from = app.mode;
  if (from !== mode) saveSpot();
  const smooth = from !== mode && ['walk', 'stands'].includes(from) && ['walk', 'stands'].includes(mode);
  if (smooth) dissolve();
  app.mode = mode;
  if (from !== mode) {
    if (!smooth) show.curtain.show(mode);
    show.director.stop();
    if (mode !== 'walk') setModel(false);
  }
  document.body.dataset.mode = mode;
  look.yaw = look.pitch = look.zoom = 0;
  camState.snap = true;
  focus.reset();
  settingsEl.hidden = true;
  hintTimer = 9;
  if (from === 'coaster' && mode !== 'coaster') {
    voyages.leave();
    plus?.leaveVoyage();
    app.loading = false;
    $('loading').hidden = true;
    $('fade').style.opacity = '0';
  }
  if (from === 'balade' && mode !== 'balade') {
    app.loading = false;
    $('loading').hidden = true;
  }
  if (mode === 'domino') arena.enter();
  else panel?.toggle(false);
  if (mode !== 'walk') {
    wardrobe?.toggle(false);
    for (const g of park.guests) g.leave();
  }
  meet = null;
  turn = 0;
  rounds.clear();
  if (mode === 'stands') {
    stands.select(stands.index);
    if (!padActive) toast(isTouch ? 'Glissez le doigt pour viser, relâchez pour lancer.' : 'Visez avec la souris et cliquez, ou avec ZQSD et Espace.');
  }
  atmosphere.key = ''; // chaque lieu a son propre réglage d'exposition
  document.body.classList.toggle('falling', mode === 'domino' && arena.state === 'falling');
  $('toast').classList.remove('show');
  $('zone').classList.remove('show');
  app.zone = '';
  updateCounters();
  if (mode === 'menu' && from !== 'menu') menuPick = document.querySelector(`.ticket[data-go="${from === 'walk' && walk.course === courses ? 'pistes' : from}"]`) ?? menuPick;
  for (const b of document.querySelectorAll('#hud .top > [data-go]')) b.textContent = (mode === 'coaster' || mode === 'stands') && app.rideFrom === 'walk' ? 'Retour à la promenade' : 'Retour à l’entrée';
  if (mode === 'coaster') openRide(app.ride);
  if (mode === 'balade') openRiver(app.river);
  if (mode === 'domino') {
    showArena();
  }
  if (mode === 'walk') {
    if (!walk.course) toast('La fête est devant vous, le parc des pistes un peu à droite, les grands voyages et les sept merveilles derrière. La carte est en haut à droite.');
  }
  fete?.modeChanged(mode, from);
  if (mode === 'menu') showResume();
}

// Fête foraine : jouer à un stand, monter dans un manège ou prendre une friandise.
function useSpot(p = players[0]) {
  const g = p.guest, s = g.spot;
  if (!s) return false;
  if (s.kind === 'stand') {
    carnet?.note('stands', s.label.replace(/^Jouer : /, ''));
    enter(p, { mode: 'stands', spot: s });
  } else if (s.kind === 'ride') {
    g.board(s.ride, time);
    carnet?.note('manèges', s.ride.name);
    if (g.waiting) toast('Le manège attend l’autre joueur. Appuyez sur A pour partir tout de suite.');
    else if (g.heightName) {
      const how = p.n === 2 || padActive ? 'Croix vers le haut' : isTouch ? 'Bouton « Hauteur »' : 'Touche L';
      tellFrom(p, `${how} : faites monter le manège beaucoup plus haut.`);
    } else if (s.ride.drives) tellFrom(p, 'Foncez dans les autres autos !');
  } else if (s.kind === 'use') s.use(g);
  else if (s.kind === 'bench') g.sit(s.bench);
  else {
    carnet?.note('goûters', s.label.replace(/^Goûter (une |un |des )?/, ''));
    // Chez la plupart des marchands, on compose d'abord sa commande.
    if (CARTES[s.snack]) compose(park, g, s.snack);
    else g.take(s.snack);
  }
  return true;
}
const playOrLeave = () => (me.riding ? me.leave() : carAction(players[0]) || gestes.action(players[0]) || useSpot());

// ---------- À deux sur le même véhicule : passager, puis volant ----------
const SHARED = { auto: 'à côté', velo: 'en tandem' };
// Le conducteur à côté de qui « p » peut monter, s'il y en a un à portée.
function seatFor(p) {
  if (players.length < 2 || p.walk.mate || p.guest.riding || p.walk.hero.fall) return null;
  const o = players[2 - p.n], w = o.walk;
  // « place » ne suffit pas : un visiteur invité libère sa place au second joueur.
  if (!SHARED[w.hero.id] || w.mate || players.some((x) => x.walk.mate === w) || o.guest.riding || w.hero.fall) return null;
  return Math.hypot(w.pos.x - p.walk.pos.x, w.pos.z - p.walk.pos.z) < 2.8 && Math.abs(w.pos.y - p.walk.pos.y) < 1 && Math.abs(w.speed) < 3 ? o : null;
}
function hopIn(p, driver) {
  const w = p.walk;
  w.before = w.hero.id;
  w.mate = driver.walk;
  w.hero.set(driver.walk.hero.id);
  w.shared = w.hero.id;
  w.hero.act = w.hero.fall = null;
  w.hero.place = 'passenger';
  driver.walk.hero.place = 'driver';
  applyStyle(w.hero.group);
  applyStyle(driver.walk.hero.group);
  sound.star();
  toast(`Le joueur ${p.n} monte ${SHARED[w.hero.id]}. ${label(p, 'a')} : prendre le volant.`);
}
function swapSeats(p) {
  const w = p.walk, m = w.mate, old = players.find((o) => o.walk === m);
  if (!old) return;
  w.mate = null;
  w.pos.copy(m.pos);
  w.vel.copy(m.vel);
  Object.assign(w, { vy: m.vy, speed: m.speed, facing: m.facing, camYaw: m.camYaw });
  m.mate = w;
  m.shared = m.hero.id;
  m.before ??= 'walk';
  w.hero.act = m.hero.act = null;
  w.hero.place = 'driver';
  m.hero.place = 'passenger';
  sound.note(9, 0.14);
  toast(`Le joueur ${p.n} prend le volant.`);
}
function hopOut(q) {
  const w = q.walk, m = w.mate;
  if (!m) return;
  w.mate = null;
  w.hero.place = m.hero.place = null;
  // On reprend ce que l'on avait en montant, sauf si l'on vient d'en choisir un autre.
  if (w.hero.id === w.shared) w.hero.set(w.before ?? 'walk');
  w.before = m.before = null;
  applyStyle(w.hero.group);
  w.pos.set(m.pos.x - Math.cos(m.facing) * 1.4, m.pos.y, m.pos.z + Math.sin(m.facing) * 1.4);
  w.vel.set(0, 0, 0);
  w.speed = w.vy = 0;
  w.obstacles.resolve(w.pos, w.hero.travel.radius, w.pos.y);
}
// Le bouton principal quand un véhicule à deux est en jeu.
function carAction(p) {
  if (p.walk.mate) return swapSeats(p), true;
  const driver = seatFor(p);
  return driver ? (hopIn(p, driver), true) : false;
}
// Le trajet à deux prend fin si le conducteur change de véhicule, ou monte dans un manège.
function checkCarpool() {
  const q = players.find((p) => p.walk.mate);
  if (!q) return;
  const driver = players.find((o) => o.walk === q.walk.mate);
  if (!driver || driver.walk.hero.id !== q.walk.hero.id || driver.guest.riding || q.guest.riding) hopOut(q);
}
$('play').addEventListener('click', (e) => { sound.unlock(); useSpot(); e.currentTarget.blur(); });

const VERBS = { stand: 'Jouer', ride: 'Monter', snack: 'Goûter', bench: 'S’asseoir' };
let deckShown = '';
// Dans l'eau : ce que font Y, X et B, et la nage en cours (changée par LB et RB).
const WATER_ACTS = ['Éclabousser', 'Faire la planche', 'Vrille'];
const strokeName = (w) => `Nage : ${(SWIMS.find((s) => s.id === w.stance?.style) ?? SWIMS[0]).name}`;
function showDeck() {
  const ride = me.riding, spot = me.spot, landing = !ride && walk.landing;
  const car = !ride && !walk.mate && seatFor(players[0]);
  const gesture = !ride && !car && gestes?.label(players[0]);
  const swimming = !ride && walk.stance?.kind === 'swim';
  const wading = !ride && walk.wading && walk.sunk > 0.3;
  // Ce que l'endroit propose : la croix, RB, RT, les figures.
  const cross = croix.actions(players[0]);
  const labels = !ride && walk.stance?.kind === 'vendor' ? [...walk.stance.labels, walk.stance.a]
    : ride
    ? [me.view === 'bord' ? 'Vue de dehors' : 'Vue à bord', `Vitesse : ${me.speedName}`, ride.rest ? 'Se lever' : croix.verb(players[0]) ? 'Arrêter' : 'Descendre', me.actName]
    : walk.mate ? [...walk.hero.actions.map((a) => a.name), 'Descendre', 'Prendre le volant']
      : swimming ? [...WATER_ACTS, spot ? spot.verb ?? VERBS[spot.kind] : LEAP]
        : [...(wading ? WADE_ACTS : walk.trampolining ? cross?.tricks ?? walk.hero.actions.map((a) => a.name) : walk.hero.actions.map((a) => a.name)), landing ? 'Réception !' : car ? 'Monter à deux' : gesture || (spot ? spot.verb ?? VERBS[spot.kind] : walk.tether ? (walk.tether.shoulders ? 'Descendre' : 'Lâcher la main') : walk.stance?.kind === 'climb' ? walk.stance.a ?? 'Lâcher' : walk.stance?.kind === 'pony' ? 'Descendre' : walk.stance?.kind === 'golf' ? (walk.stance.ready ? 'Frapper' : 'Jauge') : walk.stance?.kind === 'transat' ? 'Se lever' : walk.stance?.kind === 'buried' || walk.stance?.kind === 'balls' ? 'Sortir' : walk.stance?.kind === 'vendor' ? walk.stance.a : walk.hero.id === 'auto' ? 'Frein à main' : 'Sauter')];
  const run = ride ? 'Plus vite' : cross?.rt ? cross.rt.label : swimming ? 'Nager vite' : walk.hero.id === 'walk' ? 'Courir' : 'Accélérer';
  if (!ride && !walk.mate) ['y', 'x', 'b'].forEach((key, i) => cross?.[key] && (labels[i] = cross[key].label));
  // La croix vers le haut : la hauteur sur un manège, sinon les boutons du haut à la manette, le ciel au clavier.
  const above = cross?.up?.label ?? (me.heightName ? `Hauteur\u00a0: ${me.heightName.replaceAll(' ', '\u00a0')}` : padActive ? 'Haut de l’écran' : walk.lookingUp ? 'Baisser' : 'Ciel');
  const ways = [cross?.left?.label ?? 'Confettis', cross?.right?.label ?? 'Personnage', cross?.down?.label ?? 'Feu d\'artifice'];
  if (!ride && croix.verb(players[0])) labels[3] = croix.verb(players[0]);
  const moves = !ride && croix.moves(players[0]);
  // Pendant un défi à pied, B fait le geste prévu ou arrête le jeu.
  if (!ride && croix.verb(players[0])) labels[2] = moves?.b ?? (croix.preps.has(players[0]) ? 'Retour' : 'Arrêter');
  if (moves) [labels[0], labels[1]] = [moves.y ?? '—', moves.x ?? '—'];
  else if (!ride && croix.verb(players[0])) labels[0] = labels[1] = '—';
  // Pendant un jeu qui mène le personnage, seuls les gestes du jeu sont annoncés.
  if (!ride && (croix.defis.holds(players[0]) || croix.defis.free(players[0]))) [labels[0], labels[1], labels[3]] = [moves?.y ?? '—', moves?.x ?? '—', moves?.a ?? labels[3]];
  document.body.classList.toggle('defi-chips', !ride && Boolean(croix.verb(players[0])));
  const bar = croix.barLabel(players[0]), swapText = ride ? null : croix.swapLabel(players[0]);
  const key = `${labels.join('|')}|${bar}|${swapText}|${swimming && strokeName(walk)}|${run}|${spot?.label}|${ride?.id}|${landing}|${me.sizeName}|${above}|${cross?.rb?.label}|${ways.join('|')}`;
  if (key === deckShown) return;
  deckShown = key;
  $('look-up').querySelector('span').textContent = above;
  ['party-confetti', 'dress', 'party-fire'].forEach((id, i) => ($(id).querySelector('span').textContent = ways[i]));
  ['act-0', 'act-1', 'act-2', 'do'].forEach((id, i) => ($(id).querySelector('span').textContent = labels[i]));
  // Un bouton sans rôle n'occupe pas l'écran pendant une partie.
  for (const id of ['act-0', 'act-1', 'act-2', 'party-confetti', 'dress', 'party-fire', 'look-up']) $(id).classList.toggle('vide', $(id).querySelector('span').textContent === '—');
  $('run').querySelector('span').textContent = run;
  $('run').hidden = (Boolean(ride) && !ride.boost) || Boolean(walk.mate);
  $('act-1').hidden = Boolean(ride?.noSpeed);
  $('deck').classList.toggle('simple', comfort.level === 'enfant' && !ride && !walk.mate);
  $('do').classList.toggle('land', Boolean(landing));
  $('do').classList.remove('wait');
  document.body.classList.toggle('sizing', Boolean(ride?.size));
  $('travel-name').textContent = bar ?? me.sizeName ?? (!ride && swapText ? swapText : !ride && cross?.rb ? cross.rb.label : swimming ? strokeName(walk) : TRAVELS.find((t) => t.id === walk.hero.id).name);
  $('travel-prev').setAttribute('aria-label', ride ? 'Réglage précédent' : swimming ? 'Nage précédente' : 'Moyen de transport précédent');
  $('travel-next').setAttribute('aria-label', ride ? 'Réglage suivant' : swimming ? 'Nage suivante' : 'Moyen de transport suivant');
  // Pendant une partie, l'invitation à la lancer n'a plus lieu d'être.
  $('play').hidden = Boolean(ride) || !spot || Boolean(croix.verb(players[0]));
  $('play').querySelector('span').textContent = spot?.label ?? '';
  document.body.classList.toggle('riding', Boolean(ride));
  document.body.classList.toggle('driving', Boolean(ride?.drives));
}

// Retour : on revient là d'où l'on est parti.
function goBack() {
  if (app.mode === 'stands' && app.rideFrom === 'walk') {
    const s = app.standSpot;
    putAt(walk, s.x, s.z, s.x > 0 ? Math.PI / 2 : -Math.PI / 2);
    return backToWalk();
  }
  if (app.mode === 'coaster' && app.rideFrom === 'walk') {
    const spot = hub.landing(app.ride);
    putAt(walk, spot.x, spot.z, Math.atan2(-spot.x, -spot.z));
    return backToWalk();
  }
  setMode('menu');
}
function putAt(who, x, z, facing) {
  who.pos.set(x, 0, z);
  who.vel.set(0, 0, 0);
  who.speed = who.vy = 0;
  who.facing = facing;
  who.camYaw = facing + Math.PI;
}
// Le second joueur apparaît à côté du premier, sans le chevaucher.
function beside(who, other) {
  const x = other.pos.x + Math.cos(other.facing) * 1.4, z = other.pos.z - Math.sin(other.facing) * 1.4;
  putAt(who, x, z, other.facing);
  who.camYaw = other.camYaw;
  who.course = other.course;
  who.obstacles.resolve(who.pos, who.hero.travel.radius, 0);
}
const farApart = () => players.length > 1 && app.mode === 'walk' && Math.hypot(players[0].walk.pos.x - players[1].walk.pos.x, players[0].walk.pos.z - players[1].walk.pos.z) > 12;
function rejoin(p) {
  const other = players[2 - p.n];
  if (!other || app.mode !== 'walk') return;
  if (other.guest.riding) return toast('L’autre joueur est sur un manège : montez le rejoindre à la porte.');
  if (p.guest.riding) p.guest.leave();
  gestes.hide();
  p.walk.letGo?.();
  p.walk.stance = null;
  beside(p.walk, other.walk);
  camState.snap = cam2.snap = true;
  sound.star();
  toast(`Joueur ${p.n} a rejoint le joueur ${other.n}.`);
}
function backToWalk() {
  app.rideFrom = null;
  if (players[1]) beside(players[1].walk, walk);
  setMode('walk');
}

// ---------- Les grands voyages ----------
const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const durations = RIDES.map(durationOf);
const rideButtons = RIDES.map((def, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.value = String(i);
  const art = rideCanvas(def.id, 200, 112);
  art.setAttribute('aria-hidden', 'true');
  const name = document.createElement('strong');
  name.textContent = def.name;
  const small = document.createElement('small');
  b.append(art, name, small);
  b.addEventListener('click', () => { sound.unlock(); openRide(i); b.blur(); });
  $('ride-pick').append(b);
  return b;
});

const rideDuration = (i) => durations[i] / app.rideSpeed;
function showRide() {
  press('ride-pick', String(app.ride));
  rideButtons.forEach((b, i) => {
    const s = Math.round(rideDuration(i));
    b.querySelector('small').textContent = `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`;
  });
  const bar = $('ride-pick'), current = rideButtons[app.ride];
  bar.scrollLeft = current.offsetLeft - bar.offsetLeft - (bar.clientWidth - current.clientWidth) / 2;
  $('ride-about').textContent = RIDES[app.ride].about;
}

// ---------- Les balades en bateau ----------
const riverButtons = RIVERS.map((def, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.value = String(i);
  const art = riverCanvas(def.id, 200, 112);
  art.setAttribute('aria-hidden', 'true');
  const name = document.createElement('strong');
  name.textContent = def.name;
  b.append(art, name);
  b.addEventListener('click', () => { sound.unlock(); openRiver(i); b.blur(); });
  $('river-pick').append(b);
  return b;
});

const sail = () => (app.river ? cruises.world : balade);
const nightly = () => (app.river ? (app.evening ? ((RIVERS[app.river].look.glow ?? 0) >= 0.8 ? 0.4 : 0.85) : 0) : 1);

function showRiver() {
  press('river-pick', String(app.river));
  const bar = $('river-pick'), current = riverButtons[app.river];
  bar.scrollLeft = current.offsetLeft - bar.offsetLeft - (bar.clientWidth - current.clientWidth) / 2;
  $('river-about').textContent = RIVERS[app.river].about;
}

// L'image et le nom du lieu d'arrivée : le voyage ou la balade choisis ont leur propre vue.
function passageDe(place) {
  if (place === 'coaster') return [RIDES[app.ride].id, RIDES[app.ride].name, 'train'];
  if (place === 'balade') return [`r-${RIVERS[app.river].id}`, RIVERS[app.river].name, 'bateau'];
  return LIEUX[place];
}

// Un décor à construire : on affiche sa vue, et l'on attend qu'elle soit là pour commencer.
function patienter(place, text, go) {
  const [key, name, kind] = passageDe(place);
  app.loading = true;
  $('loading-title').textContent = name;
  $('loading-text').textContent = text;
  $('loading-art').innerHTML = dessin(kind);
  $('loading').style.setProperty('--vue', `url("${vue(key)}")`);
  $('loading').hidden = false;
  Promise.race([precharge(key), new Promise((done) => setTimeout(done, 900))])
    .then(() => requestAnimationFrame(() => setTimeout(go, 40)));
}

function openRiver(index) {
  if (app.loading) return;
  const n = RIVERS.length;
  app.river = ((index % n) + n) % n;
  store('river', app.river);
  showRiver();
  const go = () => {
    app.loading = false;
    $('loading').hidden = true;
    if (app.mode !== 'balade') return;
    if (app.river) cruises.select(app.river).speed = balade.speed;
    else balade.start();
    if (resumeAt?.river === app.river && app.river && resumeAt.u) cruises.world.u = resumeAt.u;
    resumeAt = null;
    boardBoat();
    carnet?.note('balades', RIVERS[app.river].name);
    app.dusk = nightly();
    camState.snap = true;
    look.yaw = look.pitch = 0;
    app.zone = '';
    hintTimer = 9;
    atmosphere.key = '';
    show.curtain.show('balade');
  };
  if (!app.river || cruises.cache.has(app.river) || manual) go();
  else patienter('balade', 'Préparation de la balade…', go);
}

// Un monde se construit au premier départ : on affiche alors un court écran d'attente.
let hintTimer = 0;
function openRide(index) {
  if (app.loading) return;
  const n = RIDES.length;
  app.ride = ((index % n) + n) % n;
  showRide();
  const go = () => {
    app.loading = false;
    $('loading').hidden = true;
    if (app.mode !== 'coaster') return;
    const w = voyages.select(app.ride);
    voyages.setSpeed(app.rideSpeed);
    plus.onWorld(w);
    if (resumeAt?.ride === app.ride) {
      w.s = resumeAt.s;
      w.wait = 1;
      resumeAt = null;
    }
    w.onRoar = () => sound.roar();
    w.onSplash = () => sound.splash();
    w.onEruption = () => sound.boom();
    w.onFirework = () => sound.boom();
    w.onWhistle = () => sound.trainWhistle();
    if (lightness >= 2 && !w.sun.userData.light) {
      w.sun.userData.light = true;
      w.sun.shadow.mapSize.set(1024, 1024);
    }
    camState.snap = true;
    look.yaw = look.pitch = 0;
    app.zone = '';
    hintTimer = 9;
    show.curtain.show('coaster');
  };
  if (voyages.cache.has(app.ride) || manual) go();
  else patienter('coaster', 'Préparation du voyage…', go);
}

function setRide(i) {
  if (app.mode === 'coaster') openRide(i);
  else {
    app.ride = ((i % RIDES.length) + RIDES.length) % RIDES.length;
    showRide();
  }
}

function setCoasterView(view) {
  app.coasterView = VIEWS.includes(view) ? view : 'bord';
  press('view-pick', app.coasterView);
  camState.snap = true;
  look.yaw = look.pitch = 0;
  if (voyages.world) voyages.world.orbit = 0;
}

// Pendant un grand voyage, RT (ou la flèche du haut) maintenu pousse le train tant qu'on appuie.
const TURBO_AFTER = 0.3;
const turbo = { k: 0, key: 0 };
const ridePace = () => app.rideSpeed + 2 * turbo.k;
function turboStep(dt) {
  if (app.mode !== 'coaster') return void (turbo.k = turbo.key = 0);
  if (turbo.key) turbo.key += dt;
  const want = !settingsOpen() && (turbo.key > TURBO_AFTER || players.some((p) => p.rtTime > TURBO_AFTER && p.pad.held.has('rt')));
  if (!want && !turbo.k) return;
  if (want && !turbo.k) sound.hiss(0.7, { freq: 1500, gain: 0.3 });
  turbo.k = want ? Math.min(1, turbo.k + dt * 3) : Math.max(0, turbo.k - dt * 2);
  voyages.setSpeed(ridePace());
  $('speed').parentElement.classList.toggle('turbo', turbo.k > 0.2);
}

function setRideSpeed(speed) {
  app.rideSpeed = Number(speed) || 1;
  voyages.setSpeed(app.rideSpeed);
  press('ride-speed', String(app.rideSpeed));
  showRide();
  store('rideSpeed', app.rideSpeed);
}

function setBoatSpeed(speed) {
  balade.speed = Number(speed) || 1;
  cruises.setSpeed(balade.speed);
  press('boat-speed', String(balade.speed));
  store('boatSpeed', balade.speed);
}

function setTravel(id) {
  walk.setTravel(id);
  $('travel-name').textContent = TRAVELS.find((t) => t.id === walk.hero.id).name;
  store('travel', walk.hero.id);
}
// Les véhicules rares n'apparaissent qu'une fois obtenus à la boutique.
const myTravels = (p) => TRAVELS.filter((t) => !t.rare || t.id === p.walk.hero.id || envie?.owns(`véhicule:${t.id}`));
function cycleTravel(side, p = players[0]) {
  // Dans l'eau, LB et RB changent de nage.
  if (p.walk.stance?.kind === 'swim' && !p.walk.mate) return p.walk.swimStyle(side);
  if (croix.step(p, side)) return void (deckShown = '');
  const list = myTravels(p);
  const now = p.walk.ashore ?? p.walk.hero.id;
  pickTravel(p, list[(list.findIndex((t) => t.id === now) + side + list.length) % list.length].id);
}
function pickTravel(p, id) {
  p.parked = null;
  // Dans l'eau, on ne prend pas de monture : elle attendra la sortie.
  if (p.walk.stance?.kind === 'swim') {
    p.walk.ashore = id === 'walk' ? null : id;
    store(p.n === 1 ? 'travel' : 'travel2', id);
    return tellFrom(p, id === 'walk' ? 'Vous continuez à la nage.' : `À la sortie de l’eau : ${TRAVELS.find((t) => t.id === id).name}.`);
  }
  if (p.n === 1) return setTravel(id);
  p.walk.setTravel(id);
  store('travel2', p.walk.hero.id);
}

function setChain(on) {
  app.chain = on;
  $('chain').setAttribute('aria-pressed', String(on));
}

function setClean(on) {
  document.body.classList.toggle('clean', on);
  for (const id of ['ride-hide', 'domino-hide']) $(id).textContent = on ? 'Afficher le panneau' : 'Masquer le panneau';
}

let toastTimer = 0;
let envie = null;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  toastTimer = 3.4;
}

function updateCounters() {
  $('stars').textContent = `${walk?.stars ?? 0} / ${walk?.starList.length ?? TOTAL_STARS}`;
  $('popped').textContent = String(walk?.popped ?? 0);
}

// ---------- Arène des dominos ----------
arena.word = recall('word') || arena.word;
$('word').value = arena.word;
const panel = new DomPanel(arena, {
  store,
  recall,
  unlock: () => sound.unlock(),
  toppleNow,
  changed: (id) => {
    if (id === 'view') look.yaw = look.pitch = look.zoom = 0;
  },
});

const number = (n) => n.toLocaleString('fr-FR');
function showArena() {
  // Avant la fin de sa construction, le pupitre n'existe pas encore.
  panel?.refresh(app.mode === 'domino');
}

function setDominoView(view) {
  panel.set('view', view);
}
function setDominoSpeed(speed) {
  panel.set('speed', String(speed));
}
function setWord() {
  arena.setWord($('word').value);
  $('word').value = arena.word;
  store('word', arena.word);
}
function stopShow() {
  if (arena.state === 'ready') return;
  arena.chain = false;
  arena.raise();
  showArena();
}
function toppleNow() {
  if (arena.show.word && $('word').value.trim().toUpperCase() !== arena.word.toUpperCase()) setWord();
  arena.act();
}

// ---------- Grand écran : le jeu s'agrandit, tous les boutons restent ----------
const fullElement = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
function toggleBig() {
  if (fullElement()) {
    Promise.resolve((document.exitFullscreen ?? document.webkitExitFullscreen).call(document)).catch(() => {});
    return;
  }
  const root = document.documentElement;
  // Un bouton de manette ne compte pas comme un clic : le navigateur peut alors refuser.
  const refused = () => toast(navigator.userActivation?.isActive === false
    ? 'Pour agrandir, cliquez sur « Grand écran » ou appuyez sur la touche F.'
    : 'Le grand écran est refusé ici. Essayez la touche F11.');
  const request = root.requestFullscreen ?? root.webkitRequestFullscreen;
  if (!request) refused();
  else Promise.resolve(request.call(root)).catch(refused);
}
function showBig() {
  const on = Boolean(fullElement());
  for (const b of document.querySelectorAll('[data-big]')) {
    b.textContent = on ? 'Quitter le grand écran' : 'Grand écran';
    b.setAttribute('aria-pressed', String(on));
  }
  resize();
}
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, showBig);
window.addEventListener('pointerdown', () => sound.unlock());
document.addEventListener('visibilitychange', () => {
  if (!sound.ctx) return;
  if (document.hidden) sound.ctx.suspend().catch(() => {});
  else sound.ctx.resume().catch(() => {});
});

function setMusic(on) {
  music.setOn(on);
  for (const b of document.querySelectorAll('[data-music]')) {
    b.textContent = on ? 'Musique activée' : 'Musique coupée';
    b.setAttribute('aria-pressed', String(on));
  }
  store('music', on ? 'on' : 'off');
}

// ---------- Manette ----------
const gamepad = new Gamepads();
let padActive = false;
let rumbleTimer = 0;
let menuPick = document.querySelector('.ticket[data-go="coaster"]');
const padScreen = new PadScreen(gamepad);

// La croix choisit parmi les boutons visibles ; à l'entrée, le choix reste toujours affiché.
const wardrobe = new Wardrobe(walk, { store, recall, unlock: () => sound.unlock() });

const openWardrobe = (p = players[0]) => {
  dresser = p;
  wardrobe.toggle(true, { walk: p.walk, key: p.n === 1 ? 'look' : 'look2' });
};

const settingsEl = $('settings');
const settingsOpen = () => !settingsEl.hidden || Boolean(confort?.isOpen) || Boolean(carnet?.isOpen);
let plus = null; // la carte, les panneaux et les jeux à bord : reliés une fois les joueurs créés
let fete = null; // les spectacles, les lieux et les écrans des propositions 101 à 150
let ensemble = null; // transports, saisons, second parc, créations et « Ma partie » (251 à 300)
let gestes = null; // la roue des gestes, les balles, le rocher, la plage et l'ami
let confort = null, guide = null; // les réglages de confort, le tutoriel et les astuces
let carnet = null; // le journal, le relais de la manette et le rappel de pause
const focus = new Focus(
  () => (ensemble?.locked ? '#verrou button' : carnet?.isOpen ? carnet.selector : confort?.isOpen ? '#confort button, #confort input[type=range]' : settingsOpen() ? '#settings button' : fete?.busy ? fete.selector : app.mode === 'menu' ? '#menu button' : plus?.busy ? plus.selector : wardrobe.open ? '#wardrobe button' : topBar.p ? '#hud .top button, #carte, #envie-zoom' : '#domino-settings button'),
  // En haut de l'écran, on propose d'abord le plan.
  (items) => (app.mode === 'menu' && !settingsOpen() && !fete?.busy ? (items.includes(menuPick) ? menuPick : items.at(-6))
    // Jamais « Retour à l'entrée » d'office : un appui distrait quitterait la promenade.
    : (topBar.p && (items.find((el) => el.id === 'carte') ?? items.find((el) => el.id === 'open-settings'))) || items[0]),
);

// La croix vers le haut mène aux boutons du haut de l'écran et au plan : on choisit, A valide, B revient.
const topBar = { p: null, idle: 0 };
function openTop(p) {
  topBar.p = p;
  topBar.idle = 0;
  // Le plan reste à l'écran, même pendant qu'on lève les yeux sur un feu d'artifice.
  document.body.classList.add('haut');
  focus.reset();
  focus.show();
  sound.note(7, 0.1);
}
function leaveTop() {
  if (!topBar.p) return;
  // Le stick encore poussé ne fait pas partir le promeneur.
  topBar.p.stickLock = true;
  topBar.p = null;
  document.body.classList.remove('haut');
  focus.reset();
}
// Vrai tant que la manette est en haut de l'écran.
function topPad(p, dt, dir, on) {
  if (app.mode !== 'walk' || settingsOpen() || wardrobe.open || plus.blocks(p) || fete.busy || confort?.isOpen || carnet?.isOpen) return leaveTop(), false;
  // Le bouton « Affichage » garde son rôle : il ouvre le plan.
  if (on('view')) return leaveTop(), false;
  if (!focus.active) focus.show();
  else if (dir) (focus.move(dir), (topBar.idle = 0));
  focus.idle = 0;
  topBar.idle += dt;
  if (on('a')) {
    const el = focus.el;
    focus.click();
    topBar.idle = 0;
    // Le bouton de zoom se presse plusieurs fois de suite ; les autres ouvrent quelque chose.
    if (el?.id !== 'envie-zoom') leaveTop();
  } else if (on('menu')) (leaveTop(), openSettings());
  else if (on('b') || topBar.idle > 10) leaveTop();
  return true;
}

const SYMBOLS = { Croix: '✕', Rond: '○', 'Carré': '□', Triangle: '△' };
const ARROWS = { up: '▲\uFE0E', down: '▼\uFE0E', left: '◀\uFE0E', right: '▶\uFE0E' };
const KEYBOARD = { rs: 'J', wheel: 'H', a: 'Espace', b: 'T', x: 'R', y: 'E', lb: '', rb: 'V', rt: 'Maj', up: 'L', down: 'X', left: 'C', right: 'P', menu: 'M', view: 'G', enter: 'Entrée' };
// Les touches de la barre des trajets : à la manette, puis au clavier.
const TRIP_KEYS = { slower: ['lt', '↓'], faster: ['rt', '↑'], camprev: ['lb', '←'], camnext: ['rb', '→'], choose: ['y', 'V'], options: ['x', 'O'], bell: ['up', '1'], ducks: ['left', '2'], fish: ['down', '3'], snap: ['right', '4'], grab: ['a', 'Espace'] };
const KEY_CODES = {
  rs: 'KeyJ', wheel: 'KeyH', a: 'Space', b: 'KeyT', x: 'KeyR', y: 'KeyE', rb: 'KeyV', rt: 'ShiftLeft', up: 'KeyL', down: 'KeyX', left: 'KeyC', right: 'KeyP', menu: 'KeyM', view: 'KeyG',
};
const keyboardName = (key) => (comfort.keys[KEY_CODES[key]] ? comfort.keys[KEY_CODES[key]].label : KEYBOARD[key] ?? '');
function keyName(key) {
  if (TRIP_KEYS[key]) return padActive ? keyName(TRIP_KEYS[key][0]) : TRIP_KEYS[key][1];
  if (!padActive) return keyboardName(key);
  if (ARROWS[key]) return ARROWS[key];
  const name = gamepad.labels[key === 'enter' ? 'a' : key === 'wheel' ? 'rb' : key];
  return SYMBOLS[name] ?? name ?? '';
}
// Pour chaque lieu : à la manette, puis au clavier.
const HINTS = {
  coaster: [
    [[['a'], 'Attraper, turbo'], [['up', 'down'], 'Zoom'], [['Sticks'], 'Regarder'], [['b'], 'Retour'], [['menu'], 'Réglages']],
    [[['Espace'], 'Attraper, turbo'], [['F'], 'Grand écran'], [['M'], 'Réglages'], [['Échap'], 'Retour']],
  ],
  balade: [
    [[['Stick gauche'], 'Tenir la barre'], [['Stick droit'], 'Regarder'], [['b'], 'Retour'], [['menu'], 'Réglages']],
    [[['← →'], 'Tenir la barre'], [['F'], 'Grand écran'], [['M'], 'Réglages'], [['Échap'], 'Retour']],
  ],
  domino: [
    [[['lb', 'rb'], 'Famille'], [['Stick gauche'], 'Spectacle'], [['x'], 'Vitesse'], [['lt', 'rt'], 'Zoom'], [['b'], 'Retour'], [['menu'], 'Réglages']],
    [[['← →'], 'Spectacle'], [['↑ ↓'], 'Famille'], [['Espace'], 'Faire tomber'], [['C'], 'Caméra'], [['R'], 'Réglages du spectacle'], [['M'], 'Réglages']],
  ],
  stands: [
    [[['Sticks'], 'Viser'], [['a'], 'Lancer'], [['left'], 'Personnaliser'], [['right'], 'Défi'], [['up', 'down'], 'Stand'], [['lb', 'rb'], 'Lots'], [['lt', 'rt'], 'Zoom'], [['y'], 'Recommencer'], [['b'], 'Retour']],
    [[['ZQSD'], 'Viser'], [['Espace'], 'Lancer'], [['P'], 'Personnaliser'], [['L'], 'Lots'], [['+', '-'], 'Zoom'], [['M'], 'Réglages'], [['Échap'], 'Retour']],
  ],
};
// Les stands dont la manette se joue autrement le disent dans la barre d'aide.
const STALL_HINTS = {
  basket: [[['Stick'], 'Bas, puis haut : lancer']],
  marteau: [[['a'], 'Marteler']],
  bowling: [[['a'], 'Lancer'], [['Stick'], 'Effet']],
  carabine: [[['a'], 'Tirer'], [['x'], 'Retenir son souffle']],
  flechettes: [[['a'], 'Lancer'], [['x'], 'Retenir son souffle']],
  pince: [[['Stick droit'], 'Tourner la machine'], [['a'], 'Descendre']],
};
function hintsFor(name) {
  const list = HINTS[name][padActive ? 0 : 1];
  const own = name === 'stands' && padActive ? STALL_HINTS[stands.def.id] : null;
  return own ? [list[0], ...own, ...list.slice(2)] : list;
}
function writeHelp() {
  for (const b of document.querySelectorAll('[data-key]')) b.textContent = keyName(b.dataset.key);
  $('stand-custom').querySelector('b').textContent = padActive ? keyName('left') : 'P';
  $('gestes').querySelector('span').textContent = padActive ? 'Tenir : gestes' : 'Gestes';
  for (const bar of document.querySelectorAll('[data-hints]')) {
    bar.replaceChildren(...hintsFor(bar.dataset.hints).map(([names, text]) => {
      const chip = document.createElement('span');
      for (const name of names) {
        const cap = document.createElement('b');
        const known = padActive && (ARROWS[name] || gamepad.labels[name]);
        cap.className = `key${known && 'abxy'.includes(name) ? ` k-${name}` : ''}`;
        cap.textContent = known ? keyName(name) : name;
        chip.append(cap);
      }
      chip.append(text);
      return chip;
    }));
  }
}

stands.onSelect = () => padActive && writeHelp();
stands.frozen = () => settingsOpen() || Boolean(fete?.screen.isOpen); // menu ouvert : la partie attend
function setPadActive(on) {
  padActive = on;
  document.body.classList.toggle('pad', on);
  writeHelp();
  if (!on) (leaveTop(), focus.hide());
}

// ---------- Réglages ----------
function openSettings() {
  if (app.loading || settingsOpen()) return;
  wardrobe.toggle(false);
  panel.toggle(false);
  focus.reset();
  $('line-evening').hidden = app.mode === 'domino';
  const outdoors = app.mode === 'menu' || app.mode === 'walk' || (app.mode === 'balade' && !app.river);
  $('line-cycle').hidden = $('line-weather').hidden = !outdoors;
  $('line-model').hidden = $('line-map').hidden = app.mode !== 'walk';
  $('line-album').hidden = app.mode !== 'walk' && app.mode !== 'menu';
  $('settings-home').hidden = app.mode === 'menu';
  $('settings-home').textContent = app.rideFrom === 'walk' && (app.mode === 'coaster' || app.mode === 'stands') ? 'Retour à la promenade' : 'Retour à l’entrée';
  settingsEl.hidden = false;
  if (padActive) focus.show();
}
function closeSettings() {
  if (confort?.isOpen) return confort.close();
  if (carnet?.isOpen) return carnet.close();
  settingsEl.hidden = true;
  focus.reset();
}
$('open-comfort').addEventListener('click', () => { closeSettings(); confort.open(); });
$('open-volumes').addEventListener('click', () => { closeSettings(); sound.unlock(); confort.open('son'); });
$('open-journal').addEventListener('click', () => { closeSettings(); carnet.open(); });
$('hand-over').addEventListener('click', () => { closeSettings(); carnet.handOver(); });
$('open-settings').addEventListener('click', (e) => { sound.unlock(); openSettings(); e.currentTarget.blur(); });
$('settings-close').addEventListener('click', closeSettings);
$('settings-home').addEventListener('click', () => { closeSettings(); goBack(); });
settingsEl.addEventListener('pointerdown', (e) => { if (e.target === settingsEl) closeSettings(); });
$('falls').addEventListener('click', (e) => {
  store('falls', walk.falls ? 'off' : 'on');
  applyComfort();
});
// Le niveau décide des chutes ; au niveau normal, c'est le bouton « Chutes ».
const PLAYER_COLORS = ['#ff4f8b', '#0c9a8f']; // les mêmes que leurs flèches sur la carte
function applyComfort() {
  const falls = comfort.level === 'enfant' ? false : comfort.level === 'expert' ? true : recall('falls') !== 'off';
  $('falls').textContent = falls ? 'Activées' : 'Désactivées';
  $('falls').setAttribute('aria-pressed', String(falls));
  $('falls').disabled = comfort.level !== 'normal';
  for (const w of [walk, walk2]) {
    if (!w) continue;
    Object.assign(w, {
      falls, level: comfort.level, assist: comfort.assist || comfort.level === 'enfant', slow: comfort.slow,
      sens: comfort.sens, invertX: comfort.invertX, invertY: comfort.invertY, firstPerson: comfort.firstPerson, zoomPref: comfort.distance,
    });
  }
  gamepad.oneHand = gamepad2.oneHand = comfort.oneHand;
  gamepad.symbols = gamepad2.symbols = comfort.symbols;
  const duo = players.length > 1 && comfort.tint;
  if (walk.hero.paint(duo ? PLAYER_COLORS[0] : null)) applyStyle(walk.hero.group);
  if (walk2?.hero.paint(duo ? PLAYER_COLORS[1] : null)) applyStyle(walk2.hero.group);
  applyQuality();
  show.director.calm = show.curtain.calm = reducedMotion;
  camState.snap = cam2.snap = true;
  deckShown = '';
  writeHelp();
}

// Passe au choix suivant d'une rangée de boutons (vitesse, famille de spectacles…).
function stepChoice(groupId, side, wrap = false) {
  const items = [...document.querySelectorAll(`#${groupId} button`)];
  const at = items.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  const next = wrap ? (at + side + items.length) % items.length : Math.max(0, Math.min(items.length - 1, at + side));
  if (next !== at) items[next]?.click();
}

// Les vibrations suivent les sons ; en montagnes russes, seulement à bord.
// « feeler » : quand un son vient d'un joueur précis, seule sa manette vibre.
let feeler = null;
sound.feel = (strong, weak, ms) => {
  if (!padActive || (app.mode === 'coaster' && app.coasterView !== 'bord')) return;
  for (const p of players) if (!feeler || feeler === p) p.pad.rumble(strong, weak, ms);
};

const BOAT_VIEWS = ['barque', 'proue', 'cinema', 'ciel'];
const nextView = () => BOAT_VIEWS[(BOAT_VIEWS.indexOf(app.baladeView) + 1) % BOAT_VIEWS.length];
function setBoatView(view) {
  app.baladeView = view;
  press('boat-pick', view);
  camState.snap = true;
  look.yaw = look.pitch = 0;
}

// Plus on insiste, plus il y en a : chaque appui rapproché monte d'un cran, et garder le bouton enfoncé aussi.
const PARTY_MAX = 10;
const party = makeParty();
const spot = new THREE.Vector3();
const around = (r) => (Math.random() - 0.5) * 2 * r;

function confettiShower(w, level) {
  const p = w.pos, ahead = w.camYaw + Math.PI;
  confetti.burst(spot.set(p.x, p.y + 2.6, p.z), 90 + 45 * level, 8 + level * 0.8, 1.05 + level * 0.025);
  // À partir du deuxième appui : des canons en éventail devant le promeneur, puis une pluie venue du ciel.
  const cannons = Math.floor(level / 2);
  for (let i = 0; i < cannons; i++) {
    const a = ahead + (i - (cannons - 1) / 2) * 0.75, r = 5 + level * 0.3;
    confetti.burst(spot.set(p.x + Math.sin(a) * r, 0.3, p.z + Math.cos(a) * r), 80 + 9 * level, 6 + level * 0.3, 1.2, null, 11 + level);
  }
  for (let i = 0; i < level - 5; i++) confetti.burst(spot.set(p.x + around(9), 8 + around(2), p.z + around(9)), 90, 8, 1.25);
  sound.pop();
  if (level > 1) sound.marimba(level + 2, 0.12);
}

const signature = (who) => (players.length > 1 ? `Joueur ${who.n} : ` : '');

function celebrate(who, kind, ground = null) {
  const p = who.party[kind], w = who.walk;
  p.level = p.left > 0 ? Math.min(PARTY_MAX, p.level + 1) : 1;
  p.left = ground ? 4 : 1.7;
  p.repeat = 0.4;
  if (kind === 'confetti') {
    confettiShower(w, p.level);
    if (app.mode === 'walk') show.shoulders.shower(w.hero, 12);
  }
  else if (ground && !fireworks.active) fireworks.show(ground); // le grand spectacle du bouton doré
  else {
    // Devant le regard, là où l'on est en train de viser.
    const a = w.camYaw + Math.PI;
    fireworks.volley(ground ? spot.set(ground.x, 0, ground.z - 14) : spot.set(w.pos.x + Math.sin(a) * 22, 0, w.pos.z + Math.cos(a) * 22), 1 + Math.round(p.level * 1.5));
  }
  if (p.level > 1) {
    $('combo-text').textContent = `${signature(who)}${p.label} × ${p.level}${p.level === PARTY_MAX ? ' : maximum !' : ''}`;
    $('combo').dataset.kind = kind;
    $('combo').dataset.n = who.n;
    $('combo').hidden = false;
  }
}

// Le nom de la figure et ses points, plus gros à mesure qu'on enchaîne.
function showTrick(who, name, combo, won, total) {
  if (combo > 1 || won >= 200) fete?.applause(who.walk.pos);
  who.party.trick.left = 1.7;
  $('combo-text').textContent = `${signature(who)}${name}${combo > 1 ? ` × ${combo}` : ''} : ${won} points`;
  $('combo').dataset.kind = 'trick';
  $('combo').dataset.n = who.n;
  $('combo').hidden = false;
  if (who.n === 1) $('points').textContent = number(total);
  sound.marimba(combo + 3, 0.14);
  if (combo > 2) confetti.burst(who.walk.pos.clone().setY(who.walk.pos.y + 2.8), combo * 14, 6, 1);
}

function partyStep(dt) {
  const walking = app.mode === 'walk' && !padScreen.open;
  const quiet = wardrobe.open || settingsOpen();
  for (const who of players) {
    const keyboard = who.n === 1, pad = (keyboard ? padActive : true) && !quiet;
    const busy = walking && croix.actions(who);
    const held = {
      confetti: !busy && ((keyboard && keys.has('KeyC')) || (pad && who.pad.held.has('left'))),
      fire: !busy && ((keyboard && keys.has('KeyX')) || (pad && who.pad.held.has('down'))),
    };
    for (const [kind, p] of Object.entries(who.party)) {
      p.left = Math.max(0, p.left - dt);
      if (walking && (held[kind] || p.pointer)) {
        p.repeat -= dt;
        if (p.repeat <= 0) {
          celebrate(who, kind);
          p.repeat = 0.28;
        }
      }
    }
  }
  const combo = $('combo');
  if (combo.hidden) return;
  const p = players[(combo.dataset.n ?? 1) - 1]?.party[combo.dataset.kind];
  if (!walking || !p || p.left <= 0) combo.hidden = true;
  else $('combo-gauge').style.width = `${Math.min(100, (p.left / 1.7) * 100).toFixed(0)}%`;
}

function padStep(dt) {
  // Dès qu'une deuxième manette est là, la première reste au premier joueur.
  if (padActive && !players[1] && gamepad.lock === null && gamepad.list().length > 1) gamepad.lock = gamepad.index;
  const had = gamepad.current, had2 = gamepad2.current;
  const used = gamepad.poll();
  // La manette s'est débranchée en pleine partie : on met en pause, rien n'est perdu.
  if (had && !gamepad.current && padActive && app.mode !== 'menu') carnet?.handOver(true);
  if (gamepad.blocked) Object.assign($('pad-menu'), { hidden: false, textContent: 'Cette fenêtre n’autorise pas la manette. Essayez sur un ordinateur, dans Chrome ou Edge.' });
  if (!padActive && used) {
    // Le premier appui sert seulement à réveiller la manette.
    setPadActive(true);
    toast('Manette détectée');
    padScreen.update(dt, false);
    return;
  }
  // La seconde manette : A ou Menu pour entrer dans la partie.
  const other = players[1];
  if (padActive && (other || gamepad.lock !== null)) {
    gamepad2.skip = gamepad.lock ?? gamepad.index;
    if (other) gamepad.skip = gamepad2.lock ?? gamepad2.index;
    gamepad2.poll();
    if (other && had2 && !gamepad2.current && app.mode !== 'menu') carnet?.handOver(true);
    if (!other && !app.loading && !padScreen.open && ['a', 'menu'].some((n) => gamepad2.pressed.has(n) && !gamepad.held.has(n))) {
      joinSecond();
      return;
    }
  }
  if (padActive && gamepad.pressed.size) gamepad.rumble(0.25, 0.45, 90);
  if (players[1] && gamepad2.pressed.size) gamepad2.rumble(0.25, 0.45, 90);
  if (padScreen.open) {
    padScreen.update(dt, padActive);
    return;
  }
  if (app.loading) return;
  const before = app.mode;
  for (const p of players) {
    if (p.n === 1 && !padActive) continue;
    // Si l'un des deux change de lieu, l'autre attend l'image suivante.
    if (app.mode !== before) break;
    feeler = p;
    playerPad(p, dt);
    feeler = null;
  }
}

// Les gâchettes hautes : un appui change de véhicule, un appui tenu ouvre une roue.
const HOLD_WHEEL = 0.28;
function wheelPad(p, dt, cross, on) {
  const pad = p.pad, wheel = gestes.wheelOf(p);
  if (wheel.isOpen) {
    const left = Math.hypot(pad.lx, pad.ly), right = Math.hypot(pad.rx, pad.ry);
    if (right > left) wheel.aim(pad.rx, pad.ry);
    else wheel.aim(pad.lx, pad.ly);
    if (cross === 'left' || cross === 'up') wheel.move(-1);
    else if (cross === 'right' || cross === 'down') wheel.move(1);
    if (on('a')) wheel.confirm();
    else if (on('b')) wheel.back();
    else if (on('menu') || on('view')) wheel.close();
    else if (p.holding && !pad.held.has(p.holding)) {
      // On relâche en visant : c'est choisi ; sans viser, la roue reste ouverte.
      p.holding = null;
      if (wheel.at >= 0) wheel.confirm();
    }
    // Après la roue, le stick doit revenir au repos avant de faire marcher.
    if (!wheel.isOpen) p.stickLock = true;
    return true;
  }
  // Pendant qu'on personnalise un lieu ou qu'on prépare une partie, LB et RB changent la valeur et B referme.
  if (croix.panels.has(p) || croix.preparing(p)) {
    if (on('rb')) croix.bumper(p, 1);
    if (on('lb')) croix.bumper(p, -1);
    if (on('b')) return croix.back(p);
    p.pressing = null;
    return false;
  }
  // Certains lieux prennent RB et RT pour leurs réglages (taille, profondeur, hauteur…).
  const place = p.walk.mate ? null : croix.actions(p);
  if (place?.rb && on('rb')) place.rb.run();
  if (place?.rt && on('rt')) place.rt.run();
  const key = pad.held.has('rb') && !place?.rb ? 'rb' : pad.held.has('lb') ? 'lb' : null;
  if (p.pressing && key !== p.pressing) {
    // Relâché tout de suite : on passe simplement au véhicule suivant ou précédent.
    if (p.pressed < HOLD_WHEEL && !p.walk.mate) cycleTravel(p.pressing === 'rb' ? 1 : -1, p);
    p.pressing = null;
  }
  if (key && on(key)) (p.pressing = key), (p.pressed = 0);
  if (p.pressing) {
    p.pressed += dt;
    if (p.pressed >= HOLD_WHEEL) {
      p.holding = p.pressing;
      p.pressing = null;
      if (p.holding === 'rb') gestes.openWheel(p);
      else if (!p.walk.mate) vehicleWheel(p);
    }
  }
  return false;
}
function vehicleWheel(p) {
  const swap = croix.swap(p);
  if (swap) return gestes.wheelOf(p).open(swap.title, swap.names.map((name, i) => ({ label: name, sub: i === swap.at(p) ? 'en cours' : null, run: () => swap.set(p, i) })), wheelHelp(p));
  gestes.wheelOf(p).open('Véhicules', myTravels(p).map((t) => ({
    label: t.name, sub: t.id === (p.walk.ashore ?? p.walk.hero.id) ? 'en cours' : null, run: () => pickTravel(p, t.id),
  })), wheelHelp(p));
}
// La gâchette gauche, à pied : six distances, du plus près au plus loin, aussi pendant les jeux.
const DISTANCES = [[4.6, 'tout près'], [6.8, 'proche'], [9.5, 'normale'], [13, 'large'], [18, 'éloignée'], [26, 'très éloignée']];
function nextDistance(p, turner) {
  const at = DISTANCES.reduce((best, [d], i) => (Math.abs(d - turner.camDist) < Math.abs(DISTANCES[best][0] - turner.camDist) ? i : best), 0);
  const next = (at + 1) % DISTANCES.length;
  turner.camDist = DISTANCES[next][0];
  sound.note(8 + next * 2, 0.1);
  tellFrom(p, `Vue ${DISTANCES[next][1]} (${next + 1} sur ${DISTANCES.length}).`);
}
// À l'entrée d'un lieu où l'on va à pied, la monture attend dehors ; on la retrouve en sortant.
function parkMounts() {
  for (const p of players) {
    const w = p.walk, on = Boolean(croix.swap(p));
    if (w.mate || w.away || p.guest.riding || w.stance) continue;
    if (on && w.hero.id !== 'walk') {
      if (!p.told) tellFrom(p, `Ici, on va à pied : ${TRAVELS.find((t) => t.id === w.hero.id).name.toLowerCase()} à retrouver en sortant.`);
      p.told = true;
      p.parked = w.hero.id;
      w.setTravel('walk');
      deckShown = '';
    } else if (!on && p.parked) {
      if (w.hero.id === 'walk') w.setTravel(p.parked);
      p.parked = null;
      deckShown = '';
    }
  }
}
const wheelHelp = (p) => p.n === 1 && !padActive ? 'Souris ou flèches, puis Entrée · Échap pour fermer' : `Visez avec le stick · ${label(p, 'a')} valider · ${label(p, 'b')} retour`;

function playerPad(p, dt) {
  const gamepad = p.pad, walk = p.walk, guest = p.guest;
  const on = (name) => gamepad.pressed.has(name);
  const mode = app.mode;
  const cross = gamepad.cross(dt);
  const stickDir = gamepad.step(dt);
  const { lx, ly, rx, ry } = gamepad;
  const clamp = THREE.MathUtils.clamp;
  // 290. Le temps de jeu est écoulé : la manette ne sert plus qu'à saisir le code d'un adulte.
  if (ensemble.locked) {
    if (!focus.active) focus.show();
    else if (cross || stickDir) focus.move(cross || stickDir);
    focus.idle = 0;
    if (on('a')) focus.click();
    return;
  }
  // 278. Le spectateur regarde : seuls Menu, A et B répondent.
  if (ensemble.watching(p) && !settingsOpen()) {
    if (on('a') || on('b')) ensemble.stopWatching();
    else if (on('menu')) openSettings();
    return;
  }
  if (p.n === 1 && mode === 'walk' && !settingsOpen() && guide?.pad(gamepad, dt)) return;
  // Une scène (photo, points de vue, borne d'arcade) prend la manette pour elle.
  if (!settingsOpen() && fete.pad(p, gamepad, dt, cross, stickDir)) return;
  if (topBar.p === p && topPad(p, dt, cross || stickDir, on)) return;
  if (mode === 'walk' && !settingsOpen() && !wardrobe.open && !guest.riding && !plus.blocks(p) && !fete.busy && wheelPad(p, dt, cross, on)) return;
  if (on('menu')) {
    if (settingsOpen()) closeSettings();
    else openSettings();
    return;
  }

  // Les écrans où l'on choisit : réglages, entrée, personnage, plan, atelier et réglages des dominos.
  const dressing = mode === 'walk' && wardrobe.open;
  const tuning = mode === 'domino' && panel.open;
  const featured = fete.screen.isOpen || fete.accueil.open;
  const choosing = plus.blocks(p) || featured;
  if (dressing && dresser !== p && !settingsOpen()) return; // l'autre se change : on patiente
  if (settingsOpen() || dressing || tuning || choosing || mode === 'menu') {
    if (featured && !settingsOpen() && envie?.pad(p, gamepad)) return;
    if (!settingsOpen()) plus.mapPad(gamepad, dt, on);
    if (confort?.isOpen && (on('lb') || on('rb'))) confort.step(on('rb') ? 1 : -1);
    const dir = cross || (dressing ? '' : stickDir);
    if (!focus.active) focus.show();
    else if (dir) focus.move(dir);
    focus.idle = 0;
    if (mode === 'menu' && focus.el?.classList.contains('ticket')) menuPick = focus.el;
    if (on('a')) {
      focus.click();
      if (!focus.el?.getClientRects().length) focus.reset();
    } else if (on('b') || (on('view') && (tuning || choosing))) {
      if (choosing && on('b') && plus.back()) return;
      if (settingsOpen()) closeSettings();
      else if (featured) fete.closeTop();
      else if (choosing) plus.closeTop();
      else if (dressing) wardrobe.toggle(false);
      else if (tuning) panel.toggle(false);
      focus.reset();
    }
    if (dressing) walk.facing += (rx + lx) * 2.6 * dt; // le stick fait tourner le personnage
    return;
  }

  // Quelqu'un attend devant une porte ou un stand.
  if (mode === 'walk' && meet) {
    if (meet.by === p) {
      if (on('a')) return go();
      if (on('b')) return cancelMeet();
    } else {
      meet.held = gamepad.held.has('y') ? meet.held + dt : 0;
      if (meet.held > 0.8) return go();
    }
  }

  const zoom = gamepad.lt - gamepad.rt;
  const bumper = (on('rb') ? 1 : 0) - (on('lb') ? 1 : 0);
  const side = (on('right') ? 1 : 0) - (on('left') ? 1 : 0);
  const rise = (on('up') ? 1 : 0) - (on('down') ? 1 : 0);
  // En vue commune, les deux sticks dirigent la même caméra.
  const turner = together() ? players[0].walk : walk;
  const lookOf = isSplit() ? p.look : look;

  if (mode === 'walk' && !guest.riding && croix.verb(p)) {
    // Un défi à pied : A, B et la croix lui appartiennent.
    const way = ['up', 'down', 'left', 'right'].find(on) || (croix.freezes(p) ? stickDir : '');
    if (way) croix.press(p, way);
    if (on('a')) croix.confirm(p);
    for (const key of ['x', 'y']) if (on(key)) croix.button(p, key);
    if (on('b') && !croix.button(p, 'b')) croix.back(p);
    if (on('lt') && !croix.preparing(p)) nextDistance(p, turner);
    if (rx || ry) turner.turn(-rx * 2.6 * dt, ry * 1.7 * dt);
    return;
  }

  if (mode === 'walk') {
    if (on('view')) return void plus.view(p);
    if (show.director.model) {
      // Sur la maquette, le stick droit fait tourner ; A ou B reviennent au promeneur.
      if (on('a') || on('b')) setModel(false);
      show.director.turn -= (rx + lx) * 1.6 * dt;
      return;
    }
    if (guest.riding) {
      if (on('b') && !croix.back(p)) guest.leave();
      if (on('a')) guest.act();
      if (bumper && !croix.bumper(p, bumper)) guest.cycleSize(bumper);
      if (on('y')) (guest.nextView(), (lead = p));
      if (on('x')) guest.cycleSpeed(1);
      if (on('rt')) guest.cycleSpeed(1, true);
      if (on('lt')) guest.cycleSpeed(-1, true);
      if (on('up') && !croix.press(p, 'up') && !guest.cycleHeight()) openTop(p);
      if (on('right')) croix.press(p, 'right');
      if (on('rs')) envie.zoom.cycle(p);
    } else {
      // B range d'abord la photo souvenir.
      if (on('b') && plus.hud.cardOpen) return plus.hud.closeCard();
      // A joue, monte ou goûte quand on est dans un rond ; ailleurs il saisit, grimpe, saute ou rattrape la figure.
      if (on('a') && !carAction(p) && !gestes.action(p) && !walk.land() && !useSpot(p)) p.padJump = true;
      if (app.mode !== mode) return;
      // Certains lieux prennent Y pour leur geste (le fanion du labyrinthe).
      if (on('y')) {
        const own = croix.actions(p)?.y;
        if (own) own.run();
        else p.queuedAct = 0;
      }
      // … de même pour X et B (les bouées et les ballons de la mer).
      if (on('x')) {
        const own = croix.actions(p)?.x;
        if (own) own.run();
        else p.queuedAct = 1;
      }
      if (on('b')) {
        const own = !walk.mate && croix.actions(p)?.b;
        if (walk.mate) hopOut(p);
        else if (own) own.run();
        else p.queuedAct = 2;
      }
      // (Pour lever les yeux : le stick droit.)
      if (on('up') && !croix.press(p, 'up')) openTop(p);
      if (on('right') && !croix.press(p, 'right') && !wardrobe.open) openWardrobe(p);
      // À pied, la gâchette gauche change le recul de la caméra ; en véhicule, elle freine.
      if (on('lt') && walk.hero.id === 'walk') nextDistance(p, turner);
      if (on('rs')) farApart() ? rejoin(p) : envie.zoom.cycle(p);
    }
    if (on('left') && !croix.press(p, 'left')) celebrate(p, 'confetti');
    if (on('down') && !croix.press(p, 'down')) celebrate(p, 'fire');
    // En l'air sur des roues, les deux sticks ensemble composent une figure.
    if (!guest.riding && Math.hypot(lx, ly) > 0.75 && Math.hypot(rx, ry) > 0.75 && gestes.compose(p, { x: lx, y: ly }, { x: rx, y: ry })) return;
    if (rx || ry) turner.turn(-rx * 2.6 * dt, ry * 1.7 * dt);
    return;
  }

  if (on('b')) {
    if (mode === 'balade' && croix.back(p)) return;
    if (mode === 'stands' && (stands.stopReplay() || stands.panel.close())) return;
    return goBack();
  }

  if (mode === 'stands') {
    if (on('view')) return void plus.view(p);
    // Le panneau « Personnaliser » : la croix choisit la ligne, LB et RB changent la valeur.
    if (stands.panel.open) {
      if (cross === 'right') stands.panel.close();
      else if (cross || stickDir === 'up' || stickDir === 'down') stands.panel.move(cross === 'up' || stickDir === 'up' ? -1 : 1);
      if (bumper) stands.panel.step(bumper);
      if (on('a')) stands.panel.close();
      return;
    }
    if (cross === 'left') return void stands.panel.show();
    if (cross === 'right') return void (stands.stopReplay(), envie.defis.home());
    if (cross === 'up' || cross === 'down') return void stands.select(stands.index + (cross === 'up' ? -1 : 1));
    if (stands.tape.playing) {
      // Pendant le ralenti : LB plus lent, RB plus vite, X tous les essais ou les réussites.
      if (bumper) stands.replaySpeed(bumper);
      if (on('x')) stands.replayFilter();
      if (on('y')) stands.stopReplay();
      return;
    }
    if (bumper) stands.cycleLots(bumper);
    // La partie est finie : n'importe qui rejoue avec A, revoit avec Y.
    if (stands.game.over) {
      if (on('a') && stands.ready) stands.again();
      if (on('y')) stands.replay();
    } else {
      // Chacun son tour : seul celui qui joue lance.
      if (on('a') && (players.length === 1 || p === players[stands.current?.game.together ? 0 : turn])) standPress = true;
      if (on('y')) stands.again();
    }
    return;
  }

  if (mode === 'domino') {
    // LB et RB : la famille ; le stick gauche : le spectacle ; la croix : les commandes. Tout répond aussi pendant la chute.
    const step = stickDir === 'left' ? -1 : stickDir === 'right' ? 1 : 0;
    if (step) panel.stepShow(step);
    if (bumper) panel.stepFamily(bumper);
    if (on('up')) arena.surprise();
    if (on('left') || on('y')) stopShow();
    if (on('right')) arena.setChain(!arena.chain);
    if (on('down')) panel.cycle('view', 1);
    if (on('a')) toppleNow();
    if (on('x')) panel.cycle('speed', 1);
    if (on('view')) panel.toggle(true);
    look.zoom = clamp(look.zoom + zoom * 0.6 * dt, -0.45, 0.3);
    if (on('rs')) look.yaw = look.pitch = look.zoom = 0;
    if (rx || ry) {
      look.yaw -= rx * 2 * dt * lookX();
      look.pitch = clamp(look.pitch + ry * 1.5 * dt, -0.6, 0.8);
      look.idle = 0;
    }
    return;
  }

  if (on('view')) return void plus.view(p);
  if (on('rs')) {
    lookOf.yaw = lookOf.pitch = lookOf.zoom = 0;
    envie.zoom.cycle(p);
  }
  // En barque, le stick gauche tient la barre : seul le droit regarde.
  const boat = mode === 'balade';
  const sx = clamp(rx + (boat ? 0 : lx), -1, 1), sy = clamp(ry + (boat ? 0 : ly), -1, 1);
  if (sx || sy) {
    lookOf.yaw -= sx * 2 * dt * lookX();
    lookOf.pitch = clamp(lookOf.pitch - sy * 1.5 * dt, ...headRange(p));
    lookOf.idle = 0;
    if (mode === 'coaster' && viewOf(p) === 'panorama' && voyages.world) voyages.world.orbit -= sx * 1.5 * dt;
  }
  // Les mêmes boutons en voyage et en barque : gâchettes pour la vitesse, tranches pour la caméra,
  // Y pour choisir le parcours, X pour les options. La croix ne change jamais de parcours.
  if (boat) {
    if (on('rt')) stepChoice('boat-speed', 1);
  } else if (on('rt')) p.rtTime = 1e-6;
  else if (p.rtTime && gamepad.held.has('rt')) p.rtTime += dt;
  else if (p.rtTime) {
    // Relâché tout de suite : on monte d'un cran. Maintenu, c'était le turbo.
    if (p.rtTime < TURBO_AFTER) stepChoice('ride-speed', 1);
    p.rtTime = 0;
  }
  if (on('lt')) stepChoice(boat ? 'boat-speed' : 'ride-speed', -1);
  // Le choix de la barque ouvert : LB et RB le changent au lieu de changer de vue.
  const choosingBoat = boat && croix.panels.has(p);
  if (bumper) choosingBoat ? croix.bumper(p, bumper) : stepView(bumper, p);
  if (on('y')) return travelBars.choose(mode);
  if (on('x')) return travelBars.options(mode);
  if (boat) {
    const way = ['up', 'down', 'left', 'right'].find(on) || (croix.freezes(p) ? stickDir : '');
    if (way) croix.press(p, way);
    if (on('a')) croix.defis.state(p) ? croix.confirm(p) : boatPlay.catch(p);
    if (!croix.freezes(p)) boatPlay.steer(lx);
  } else {
    if (on('a')) plus.catch(p);
    if (on('right')) envie.escales.shoot();
    if (rise) lookOf.zoom = clamp(lookOf.zoom - rise * 0.15, -0.45, 0.3);
  }
}

// La caméra suivante ou précédente, pour ce joueur.
function stepView(side, p = players[0]) {
  const list = app.mode === 'balade' ? BOAT_VIEWS : VIEWS;
  changeView(p, list[(list.indexOf(viewOf(p)) + side + list.length) % list.length]);
  travelBars.refresh();
}

// Ce que proposent les options d'un trajet, sous forme de cases à cocher.
function tripOptions(mode) {
  const boat = mode === 'balade';
  const toggle = (label, sub, pressed, run) => ({ label, sub: `${sub}. ${pressed ? 'Activé' : 'Désactivé'}.`, pressed, run });
  return [
    boat
      ? toggle('Enchaîner les balades', 'La suivante commence au bout du parcours', app.boatChain, () => boatPlay.setChain(!app.boatChain))
      : toggle('Enchaîner les voyages', 'Le suivant part dès l’arrivée', app.chain, () => $('chain').click()),
    boat
      ? toggle('Course de deux bateaux', 'Un rival descend la rivière à côté de vous', Boolean(boatPlay.rival), () => boatPlay.setRace(!boatPlay.rival))
      : toggle('Course de deux trains', 'Un second train part avec vous', app.race, () => $('race').click()),
    toggle('Masquer le panneau', 'Il ne reste que le paysage', document.body.classList.contains('clean'), () => setClean(!document.body.classList.contains('clean'))),
    { label: 'Grand écran', sub: 'Le jeu occupe tout l’écran', run: () => { fete.screen.close(); toggleBig(); } },
    { label: 'Réglages', sub: 'Son, image et commandes', run: () => { fete.screen.close(); openSettings(); } },
  ];
}

function headRange(p = players[0]) {
  const ownEyes = (app.mode === 'coaster' && viewOf(p) === 'bord') || (app.mode === 'balade' && (viewOf(p) === 'barque' || viewOf(p) === 'proue'));
  return ownEyes ? [-0.9, 1.3] : [-0.6, 0.8];
}

window.addEventListener('gamepaddisconnected', () => {
  if (padActive && !gamepad.list().length) {
    setPadActive(false);
    toast('Manette débranchée');
  } else if (players[1] && gamepad.list().length < 2) toast('Une manette est débranchée. Rebranchez-la pour continuer à deux.');
});
window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') setPadActive(false); });

// ---------- Commandes ----------
const lookX = () => comfort.sens * (comfort.invertX ? -1 : 1);
const lookY = () => comfort.sens * (comfort.invertY ? -1 : 1);
const keys = new Set();
// Les touches réellement enfoncées : « keys » oublie celles qu'un jeu a déjà prises.
const down = new Set();
const HOLDS = { a: ['Space', 'Enter'], x: ['KeyR', 'KeyX'], y: ['KeyE', 'KeyY'] };
// Ce joueur garde-t-il A, X ou Y enfoncé (clavier, écran ou manette) ?
const holding = (p, key) => p.touched.has(key) || (p.n === 1 && HOLDS[key].some((c) => down.has(c))) || ((p.n === 2 || padActive) && p.pad.held.has(key));
const input = { mx: 0, my: 0, jump: false, held: false, run: false, act: null };
let jumpQueued = false;
let runHeld = false; // « courir » ou « accélérer » maintenu à l'écran
let standPress = false; // « lancer », demandé aux stands
let standHeld = false; // bouton, souris ou doigt maintenu : pour prendre de la force

function standInput() {
  const has = (...codes) => codes.some((c) => keys.has(c));
  // À deux, seule la manette de celui qui joue vise et lance.
  const owner = players[1] && !stands.current?.game.together ? players[turn] : players[0];
  const gamepad = owner.pad;
  const pad = (owner.n === 2 || padActive) && !padScreen.open;
  const axis = (v) => THREE.MathUtils.clamp(v, -1, 1);
  const free = !stands.panel.open;
  const out = {
    x: axis((has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0) + (pad ? gamepad.lx : 0)),
    y: axis((has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0) - (pad ? gamepad.ly : 0)),
    // Le stick droit : tourner la machine à pince, ou viser comme le gauche.
    rx: pad && free ? gamepad.rx : 0,
    ry: pad && free ? -gamepad.ry : 0,
    // Les gâchettes du fond règlent le zoom : RT rapproche, LT éloigne.
    zoom: axis((has('NumpadSubtract', 'Minus') ? 1 : 0) - (has('NumpadAdd', 'Equal') ? 1 : 0) + (pad ? gamepad.lt - gamepad.rt : 0)),
    press: standPress,
    held: standHeld || keys.has('Space') || keys.has('Enter') || (pad && gamepad.held.has('a')),
    // Les gestes propres à la manette : élan au stick gauche, X pour retenir son souffle.
    pad, sy: pad ? -gamepad.ly : 0,
    breath: keys.has('ShiftLeft') || (pad && gamepad.held.has('x')),
  };
  standPress = false;
  return out;
}
// La souris vise en se promenant ; au doigt, on glisse pour viser et on relâche pour lancer.
const aimAt = (e) => stands.point(camera, (e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
const stick = { x: 0, y: 0, id: null };
let touchJump = false;

// H : la roue des gestes. B : la roue des véhicules.
function wheelKey(e) {
  const p = players[0], wheel = gestes?.wheelOf(p);
  if (!wheel) return false;
  if (wheel.isOpen) {
    e.preventDefault();
    if (e.repeat && !e.code.startsWith('Arrow')) return true;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') wheel.move(-1);
    else if (e.code === 'ArrowRight' || e.code === 'ArrowDown') wheel.move(1);
    else if (e.code === 'Enter' || e.code === 'Space') wheel.confirm();
    else if (e.code === 'Backspace') wheel.back();
    else if (e.code === 'Escape' || e.code === 'KeyH' || e.code === 'KeyB') wheel.close();
    return true;
  }
  if ((e.code !== 'KeyH' && e.code !== 'KeyB') || e.repeat || me.riding || wardrobe.open || plus.blocks(p) || fete?.busy) return false;
  keys.clear();
  if (e.code === 'KeyH') gestes.openWheel(p);
  else if (!walk.mate) vehicleWheel(p);
  return true;
}

window.addEventListener('keydown', (raw) => {
  sound.unlock();
  const code = confort?.code(raw.code) ?? raw.code;
  down.add(code);
  const e = code === raw.code ? raw : {
    code, key: raw.key, repeat: raw.repeat, target: raw.target, ctrlKey: raw.ctrlKey, metaKey: raw.metaKey, shiftKey: raw.shiftKey,
    preventDefault: () => raw.preventDefault(), stopPropagation: () => raw.stopPropagation(),
  };
  if (e.target === $('first-name')) {
    if (e.code === 'Enter' || e.code === 'Escape') e.target.blur();
    return;
  }
  if (e.target === $('word')) {
    if (e.code === 'Enter') { toppleNow(); e.target.blur(); }
    else if (e.code === 'Escape') e.target.blur();
    return;
  }
  if (fete && !settingsOpen() && fete.key(e)) return;
  if (app.mode === 'walk' && !settingsOpen() && wheelKey(e)) return;
  if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey) toggleBig();
  if (e.code === 'KeyM' && !e.repeat) {
    if (settingsOpen()) closeSettings();
    else openSettings();
    return;
  }
  if (e.code === 'KeyG' && !e.repeat) {
    if (settingsOpen()) return;
    if (plus.busy) plus.closeTop();
    else if (app.mode === 'coaster') $('race').click();
    else plus.view(players[0]);
    return;
  }
  if (e.code === 'Escape') {
    if (confort?.isOpen) confort.close();
    else if (carnet?.isOpen) carnet.close();
    else if (padScreen.open) padScreen.hide();
    else if (settingsOpen()) closeSettings();
    else if (fete?.closeTop()) return;
    else if (plus.closeTop()) return;
    else if (show.director.model) setModel(false);
    else if (wardrobe.open) wardrobe.toggle(false);
    else if (meet) cancelMeet();
    else if ((app.mode === 'walk' || app.mode === 'balade') && croix.back(players[0])) return;
    else if (fullElement()) toggleBig();
    else if (me.riding) me.leave();
    else goBack();
  }
  // Sur le plan, à l'atelier ou dans les réglages d'un manège, le clavier sert à l'écran ouvert.
  if (plus.blocks(players[0]) || fete?.blocks()) return;
  // Un défi prend les flèches (quand il s'en sert), Entrée et la barre d'espace.
  if (app.mode === 'walk' && croix.verb(players[0])) {
    const way = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.code];
    if (way && croix.freezes(players[0])) {
      e.preventDefault();
      keys.delete(e.code);
      return void croix.press(players[0], way);
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      keys.delete(e.code);
      return void (e.repeat || croix.confirm(players[0]));
    }
    // Les épreuves à plusieurs gestes : R et E, comme les boutons bleu et jaune affichés (ou X et Y).
    // En marchant librement, X reste la flèche du bas affichée à l'écran.
    const extra = (croix.defis.free(players[0]) ? { KeyR: 'x', KeyE: 'y' } : { KeyR: 'x', KeyE: 'y', KeyX: 'x', KeyY: 'y', KeyT: 'b' })[e.code];
    // Une touche tenue ne répète pas le geste.
    if (extra && (e.repeat ? croix.moves(players[0])?.[extra] : croix.button(players[0], extra))) {
      e.preventDefault();
      keys.delete(e.code);
      return;
    }
  }
  if (app.mode === 'walk' && !e.repeat) {
    // Sur un bouton sélectionné au clavier, Entrée active déjà ce bouton.
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !(e.target instanceof HTMLButtonElement)) (meet?.by === players[0] ? go() : playOrLeave());
    if (e.code === 'KeyV') me.riding ? (me.nextView(), (lead = players[0])) : croix.press(players[0], 'rb') || cycleTravel(1);
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !me.riding) croix.press(players[0], 'rt');
    if (e.code === 'KeyJ') rejoin(players[0]);
    if (e.code === 'KeyK') envie.zoom.cycle(players[0]);
    if (me.riding && (e.code === 'BracketLeft' || e.code === 'BracketRight' || e.code === 'PageUp' || e.code === 'PageDown')) (croix.bumper(players[0], e.code === 'BracketLeft' || e.code === 'PageDown' ? -1 : 1) || me.cycleSize(e.code === 'BracketLeft' || e.code === 'PageDown' ? -1 : 1));
    if (e.code === 'KeyC' && !croix.press(players[0], 'left')) celebrate(players[0], 'confetti');
    if (e.code === 'KeyX' && !croix.press(players[0], 'down')) celebrate(players[0], 'fire');
    if (e.code === 'KeyL' && !croix.press(players[0], 'up')) me.cycleHeight() || walk.lookUp();
    if (e.code === 'KeyP' && !croix.press(players[0], 'right')) wardrobe.open ? wardrobe.toggle(false) : openWardrobe();
    const slot = ['KeyE', 'KeyR', 'KeyT'].indexOf(e.code);
    const digit = ['1', '2', '3'].indexOf(e.key);
    if (slot >= 0 || digit >= 0) deckPress(Math.max(slot, digit));
  }
  // Un défi ou un choix ouvert en barque prend les flèches et la validation.
  if (app.mode === 'balade' && (croix.defis.state(players[0]) || croix.panels.has(players[0]))) {
    const way = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.code];
    if (way && (croix.freezes(players[0]) || croix.panels.has(players[0]))) {
      e.preventDefault();
      keys.delete(e.code);
      return void croix.press(players[0], way);
    }
    if (croix.defis.state(players[0]) && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      keys.delete(e.code);
      return void (e.repeat || croix.confirm(players[0]));
    }
    if (croix.panels.has(players[0]) && (e.code === 'BracketLeft' || e.code === 'BracketRight')) return void croix.bumper(players[0], e.code === 'BracketLeft' ? -1 : 1);
  }
  if ((app.mode === 'coaster' || app.mode === 'balade') && !e.repeat) {
    const boat = app.mode === 'balade';
    const speed = e.code === 'ArrowUp' ? 1 : e.code === 'ArrowDown' ? -1 : 0;
    if (speed) {
      e.preventDefault();
      if (speed > 0 && !boat) turbo.key = 1e-6; // bref : un cran ; maintenu : turbo
      else stepChoice(boat ? 'boat-speed' : 'ride-speed', speed);
    }
    if (!boat && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) stepView(e.code === 'ArrowLeft' ? -1 : 1);
    if (boat && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) e.preventDefault();
    if (e.code === 'KeyC') stepView(1);
    if (e.code === 'KeyV') travelBars.choose(app.mode);
    if (e.code === 'KeyK') envie.zoom.cycle(players[0]);
    if (!boat && e.code === 'Digit4') envie.escales.shoot();
    if (e.code === 'KeyO') travelBars.options(app.mode);
    if (e.code === 'Space') { e.preventDefault(); (boat ? boatPlay : plus).catch(players[0]); }
    const act = boat && { Digit1: 'greet', Digit2: 'customise', Digit3: 'dabble', Digit4: 'challenge' }[e.code];
    if (act) boatPlay[act](players[0]);
  }
  if (app.mode === 'domino' && !e.repeat) {
    const side = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0;
    const family = e.code === 'ArrowUp' ? -1 : e.code === 'ArrowDown' ? 1 : 0;
    if (side) (e.preventDefault(), panel.stepShow(side));
    if (family) (e.preventDefault(), panel.stepFamily(family));
    if (e.code === 'Space') { e.preventDefault(); toppleNow(); }
    if (e.code === 'KeyC') panel.cycle('view', 1);
    if (e.code === 'KeyR') panel.toggle();
  }
  if (app.mode === 'stands') {
    if (['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'].includes(e.code)) e.preventDefault();
    const way = { ArrowUp: -1, ArrowDown: 1 }[e.code], side = { ArrowLeft: -1, ArrowRight: 1 }[e.code];
    if (e.code === 'KeyP' && !e.repeat) stands.panel.toggle();
    else if (stands.panel.open) {
      if (way) stands.panel.move(way);
      if (side) stands.panel.step(side);
      if (e.code === 'Enter' && !e.repeat) stands.panel.close();
    } else {
      if (e.code === 'KeyN' && !e.repeat) stands.cycleLevel(1);
      if (e.code === 'KeyL' && !e.repeat) stands.cycleLots(1);
      if ((e.code === 'PageUp' || e.code === 'PageDown') && !e.repeat) stands.select(stands.index + (e.code === 'PageUp' ? -1 : 1));
      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) stands.game.over ? stands.ready && stands.again() : (standPress = true);
      if (e.code === 'KeyE' && !e.repeat) stands.stopReplay() || stands.replay();
      if (stands.tape.playing && !e.repeat) {
        if (e.code === 'Minus' || e.code === 'NumpadSubtract') stands.replaySpeed(-1);
        if (e.code === 'Equal' || e.code === 'NumpadAdd') stands.replaySpeed(1);
        if (e.code === 'KeyT') stands.replayFilter();
      }
    }
  }
  if (app.mode === 'walk' && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space' && !e.repeat) {
    if (app.mode === 'walk' && me.riding) me.act();
    else if (!(app.mode === 'walk' && walk.land())) jumpQueued = true;
  }
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => {
  const code = confort?.code(e.code) ?? e.code;
  keys.delete(code);
  down.delete(code);
  if (code !== 'ArrowUp' || !turbo.key) return;
  if (turbo.key < TURBO_AFTER && app.mode === 'coaster') stepChoice('ride-speed', 1);
  turbo.key = 0;
});
window.addEventListener('blur', () => {
  keys.clear();
  down.clear();
  for (const p of players) p.touched.clear();
  turbo.key = 0;
  runHeld = touchJump = standHeld = false;
  releaseStick();
});

let drag = null;
let floating = null; // le manche né sous le pouce
let tap = null;
const ground = new THREE.Raycaster(), floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spot3 = new THREE.Vector3();
function walkTo(e) {
  if (views.length !== 1 || me.riding) return;
  ground.setFromCamera({ x: (e.clientX / window.innerWidth) * 2 - 1, y: -(e.clientY / window.innerHeight) * 2 + 1 }, camera);
  floorPlane.constant = -walk.pos.y;
  if (ground.ray.intersectPlane(floorPlane, spot3) && spot3.distanceTo(walk.pos) < 70) walk.goal = { x: spot3.x, z: spot3.z, left: 1.5 };
}
function floatStick(e) {
  let x = (e.clientX - floating.x) / 58, y = (e.clientY - floating.y) / 58;
  const l = Math.hypot(x, y);
  floating.far = l > 1.5; // poussé au-delà du cercle : on court
  if (l > 1) { x /= l; y /= l; }
  stick.x = x;
  stick.y = y;
  knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
}
function dropStick() {
  floating = null;
  $('stick').style.cssText = '';
  releaseStick();
}
canvas.addEventListener('wheel', (e) => {
  if (app.mode !== 'stands') return;
  e.preventDefault();
  stands.choose('zoom', THREE.MathUtils.clamp(stands.zoom * Math.exp(Math.sign(e.deltaY) * 0.12), 0.55, 2.3));
}, { passive: false });
canvas.addEventListener('pointerdown', (e) => {
  tap = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
  if (app.mode === 'walk' && e.pointerType === 'touch' && !floating && stick.id === null && comfort.oneHand === 'non' && !wardrobe.open && !settingsOpen()
    && players.length === 1 && !me.riding && e.clientX < window.innerWidth * 0.45 && e.clientY > window.innerHeight * 0.4) {
    floating = { id: e.pointerId, x: e.clientX, y: e.clientY };
    Object.assign($('stick').style, { left: `${e.clientX - 59}px`, top: `${e.clientY - 59}px`, bottom: 'auto' });
    sound.unlock();
    return;
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
  sound.unlock();
  if (app.mode === 'stands') {
    aimAt(e);
    if (e.pointerType === 'mouse' && e.button === 0) standPress = standHeld = true;
    // Au doigt, on lance en relâchant, sauf quand il faut d'abord prendre de la force.
    else if (e.pointerType !== 'mouse') {
      standHeld = true;
      if (stands.game.charge) standPress = true;
    }
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (floating?.id === e.pointerId) return floatStick(e);
  if (app.mode === 'stands') {
    if (e.pointerType === 'mouse' || drag?.id === e.pointerId) aimAt(e);
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (app.mode === 'walk' && wardrobe.open) walk.facing += dx * 0.012;
  else if (app.mode === 'walk') {
    walk.turn(-dx * 0.006, dy * 0.005);
  } else {
    look.yaw -= dx * 0.005 * lookX();
    look.pitch = THREE.MathUtils.clamp(look.pitch - dy * 0.004 * lookY(), ...headRange());
    look.idle = 0;
    if (app.mode === 'coaster' && app.coasterView === 'panorama' && voyages.world) voyages.world.orbit -= dx * 0.006;
  }
});
const endDrag = (e) => { if (drag?.id === e.pointerId) drag = null; };
canvas.addEventListener('pointerup', (e) => {
  if (app.mode === 'stands' && e.pointerType !== 'mouse' && drag?.id === e.pointerId && !stands.game.charge) standPress = true;
});
for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => (standHeld = false));
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => {
  if (floating?.id === e.pointerId) dropStick();
});
canvas.addEventListener('pointerup', (e) => {
  if (tap?.id === e.pointerId && comfort.oneHand !== 'non' && app.mode === 'walk' && performance.now() - tap.at < 450 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 10) walkTo(e);
  tap = null;
});
canvas.addEventListener('wheel', (e) => {
  if (app.mode === 'walk') walk.camDist = THREE.MathUtils.clamp(walk.camDist + e.deltaY * 0.01, 6, 26);
  else if (app.mode !== 'menu') look.zoom = THREE.MathUtils.clamp(look.zoom + e.deltaY * 0.0006, -0.45, 0.3);
}, { passive: true });

const pad = $('stick');
const knob = $('knob');
function moveStick(e) {
  const r = pad.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
  let y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  stick.x = x;
  stick.y = y;
  knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
}
pad.addEventListener('pointerdown', (e) => {
  stick.id = e.pointerId;
  try { pad.setPointerCapture(e.pointerId); } catch { /* idem */ }
  moveStick(e);
  sound.unlock();
});
pad.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) moveStick(e); });
const releaseStick = () => {
  stick.id = null;
  stick.x = stick.y = 0;
  knob.style.transform = '';
};
pad.addEventListener('pointerup', releaseStick);
pad.addEventListener('pointercancel', releaseStick);
pad.addEventListener('lostpointercapture', releaseStick);

function readInput(p) {
  const first = p.n === 1, gamepad = p.pad, input = p.input;
  const has = (...codes) => first && codes.some((c) => keys.has(c));
  const walking = (!first || padActive) && app.mode === 'walk' && !padScreen.open && !wardrobe.open;
  input.mx = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0) + (first ? stick.x : 0) + (walking ? gamepad.lx : 0);
  // En véhicule, les gâchettes servent d'accélérateur et de frein.
  const pedals = walking && p.walk.hero.id !== 'walk' ? gamepad.rt - gamepad.lt : 0;
  input.my = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0) - (first ? stick.y : 0) - (walking ? gamepad.ly : 0) + pedals;
  input.jump = (first && jumpQueued) || p.padJump;
  input.held = has('Space') || (first && touchJump) || (walking && gamepad.held.has('a'));
  input.run = (first && (runHeld || Boolean(floating?.far))) || has('ShiftLeft', 'ShiftRight') || (walking && gamepad.rt > 0.35 && !croix.actions(p)?.rt);
  if (p.stickLock) {
    if (!walking || Math.hypot(gamepad.lx, gamepad.ly) < 0.25) p.stickLock = false;
    else input.mx = input.my = 0;
  }
  input.act = p.queuedAct;
  p.queuedAct = null;
  p.padJump = false;
  if (first) jumpQueued = false;
  // Un handicap choisi (48) déforme la commande avant tout le reste.
  ensemble?.handicaps.stick(p, input, Math.min(0.1, app.pas ?? 0.016));
  // Ce que le joueur demande, même quand un jeu lui retient les jambes.
  p.steer = { x: input.mx, y: input.my, run: input.run };
  // Pendant qu'on choisit, rien ne bouge.
  if (settingsOpen() || topBar.p === p || (wardrobe.open && dresser !== p) || plus.blocks(p) || fete?.blocks() || ensemble?.watching(p) || ensemble?.autrement?.fige(p) || gestes?.wheelOf(p).isOpen || croix.freezes(p) || croix.defis.holds(p)) Object.assign(input, { mx: 0, my: 0, jump: false, held: false, run: false, act: null });
}

document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
  sound.unlock();
  b.blur();
  if (b.dataset.go === 'menu') return goBack();
  app.rideFrom = null;
  // Le parc des pistes est une promenade ailleurs ; « Promenade » ramène à la fête.
  const tracks = b.dataset.go === 'pistes', go = tracks ? 'walk' : b.dataset.go;
  setMode(go);
  if (go === 'walk' && (tracks || walk.course === courses)) travelTo(tracks);
  else if (go === 'walk' && aside()) ensemble.backToPark(0, 7);
}));
// Le Parc des neiges et la piste dessinée sont à part : avant de revenir à la fête, on les quitte.
function aside() { return !!walk.course && walk.course !== courses; }
function choices(groupId, fn) {
  document.querySelectorAll(`#${groupId} button`).forEach((b) => b.addEventListener('click', () => { sound.unlock(); fn(b.dataset.value); b.blur(); }));
}
for (const [id, kind] of [['party-confetti', 'confetti'], ['party-fire', 'fire']]) {
  const button = $(id);
  const way = kind === 'confetti' ? 'left' : 'down';
  button.addEventListener('pointerdown', () => { sound.unlock(); if (croix.press(players[0], way)) return; celebrate(players[0], kind); party[kind].pointer = true; });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) button.addEventListener(type, () => (party[kind].pointer = false));
  button.addEventListener('click', (e) => { if (e.detail === 0) { sound.unlock(); croix.press(players[0], way) || celebrate(players[0], kind); } else button.blur(); });
  button.addEventListener('contextmenu', (e) => e.preventDefault());
}
// Un bouton tenu : la souris, le doigt, ou Entrée sur le bouton.
function hold(button, down, up) {
  button.addEventListener('pointerdown', (e) => { e.preventDefault(); sound.unlock(); button.classList.add('pressed'); down(); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) button.addEventListener(type, () => { button.classList.remove('pressed'); up?.(); });
  button.addEventListener('click', (e) => { if (e.detail === 0) { sound.unlock(); down(); up?.(); } });
  button.addEventListener('contextmenu', (e) => e.preventDefault());
}
function deckPress(slot) {
  // Pendant un défi, les boutons cliqués font ce que fait la manette.
  if (app.mode === 'walk' && croix.button(players[0], 'yxb'[slot])) return;
  if (slot === 2 && app.mode === 'walk' && croix.back(players[0])) return;
  const own = !me.riding && !walk.mate && app.mode === 'walk' ? croix.actions(players[0])?.['yxb'[slot]] : null;
  if (own) own.run();
  else if (!me.riding) walk.mate && slot === 2 ? hopOut(players[0]) : (players[0].queuedAct = slot);
  else if (slot === 0) (me.nextView(), (lead = players[0]));
  else if (slot === 1) me.cycleSpeed(1);
  else me.leave();
}
[0, 1, 2].forEach((slot) => hold($(`act-${slot}`), () => (players[0].touched.add('yxb'[slot]), deckPress(slot)), () => players[0].touched.delete('yxb'[slot])));
hold($('do'), () => {
  players[0].touched.add('a');
  if (me.riding) me.act();
  else if (croix.confirm(players[0])) return;
  else if (!carAction(players[0]) && !gestes.action(players[0]) && !walk.land() && !useSpot()) jumpQueued = touchJump = true;
}, () => (players[0].touched.delete('a'), (touchJump = false)));
hold($('run'), () => (croix.press(players[0], 'rt') || (runHeld = true)), () => (runHeld = false));
$('travel-prev').addEventListener('click', (e) => { sound.unlock(); (me.riding || croix.panels.has(players[0]) ? croix.bumper(players[0], -1) || me.cycleSize(-1) : cycleTravel(-1)); e.currentTarget.blur(); });
$('travel-next').addEventListener('click', (e) => { sound.unlock(); (me.riding ? croix.bumper(players[0], 1) || me.cycleSize(1) : croix.press(players[0], 'rb') || cycleTravel(1)); e.currentTarget.blur(); });
$('gestes').addEventListener('click', (e) => { sound.unlock(); e.currentTarget.blur(); if (!me.riding) gestes.openWheel(players[0]); });
$('travel-name').addEventListener('click', () => { sound.unlock(); if (!me.riding && !walk.mate) vehicleWheel(players[0]); });
$('stand-watch').addEventListener('click', (e) => { sound.unlock(); stands.stopReplay() || stands.replay(); e.currentTarget.blur(); });
$('stand-slower').addEventListener('click', (e) => { stands.replaySpeed(-1); e.currentTarget.blur(); });
$('stand-faster').addEventListener('click', (e) => { stands.replaySpeed(1); e.currentTarget.blur(); });
$('stand-filter').addEventListener('click', (e) => { stands.replayFilter(); e.currentTarget.blur(); });
$('stand-quit').addEventListener('click', (e) => { e.currentTarget.blur(); goBack(); });
$('stand-level').addEventListener('click', (e) => { sound.unlock(); stands.cycleLevel(1); e.currentTarget.blur(); });
$('stand-custom').addEventListener('click', (e) => { sound.unlock(); stands.panel.toggle(); e.currentTarget.blur(); });
hold($('stand-action'), () => (standPress = standHeld = true), () => (standHeld = false));
$('dress').addEventListener('click', (e) => { sound.unlock(); if (!croix.press(players[0], 'right')) wardrobe.open ? wardrobe.toggle(false) : openWardrobe(); if (e.detail) e.currentTarget.blur(); });
$('look-up').addEventListener('click', (e) => { if (!croix.press(players[0], 'up')) me.cycleHeight() || walk.lookUp(); if (e.detail) e.currentTarget.blur(); });
choices('style-hud', setStyle);
choices('ride-speed', setRideSpeed);
choices('boat-speed', setBoatSpeed);
$('chain').addEventListener('click', (e) => { setChain(!app.chain); e.currentTarget.blur(); });
$('ride-hide').addEventListener('click', (e) => { setClean(!document.body.classList.contains('clean')); e.currentTarget.blur(); });
choices('view-pick', setCoasterView);
choices('boat-pick', (v) => setBoatView(v));
choices('split-mode', (v) => { screen2.setMode(v); press('split-mode', v); });
choices('split-way', (v) => { screen2.setWay(v); press('split-way', v); layoutKey = ''; });
$('p2-toggle').addEventListener('click', (e) => {
  sound.unlock();
  e.currentTarget.blur();
  if (players[1]) leaveSecond();
  else toast('Branchez une seconde manette, puis appuyez sur son bouton A.');
});
$('stop').addEventListener('click', (e) => { stopShow(); e.currentTarget.blur(); });
$('domino-hide').addEventListener('click', (e) => { setClean(!document.body.classList.contains('clean')); e.currentTarget.blur(); });
$('word').addEventListener('change', setWord);
document.querySelectorAll('[data-music]').forEach((b) => b.addEventListener('click', () => { sound.unlock(); setMusic(!music.on); b.blur(); }));
document.querySelectorAll('[data-big]').forEach((b) => b.addEventListener('click', () => { sound.unlock(); toggleBig(); b.blur(); }));
document.querySelectorAll('[data-pad]').forEach((b) => b.addEventListener('click', () => { sound.unlock(); padScreen.show(); b.blur(); }));
$('evening').addEventListener('click', (e) => {
  app.evening = !app.evening;
  e.currentTarget.textContent = app.evening ? 'Oui' : 'Non';
  e.currentTarget.setAttribute('aria-pressed', String(app.evening));
});
// La vue maquette : tout le parc d'en haut, le promeneur attend.
function setModel(on) {
  if (show.director.model === on) return;
  show.setModel(on);
  document.body.classList.toggle('model', on);
  $('model-exit').hidden = !on;
  camState.snap = cam2.snap = true;
}
$('model').addEventListener('click', () => { closeSettings(); setModel(true); });
$('model-exit').addEventListener('click', () => setModel(false));
choices('weather-pick', (v) => { show.setWeather(v); press('weather-pick', v); });
press('weather-pick', show.weather.choice);
function showCycle() {
  $('cycle').textContent = show.weather.cycling ? 'Oui' : 'Non';
  $('cycle').setAttribute('aria-pressed', String(show.weather.cycling));
}
$('cycle').addEventListener('click', () => { show.setCycle(!show.weather.cycling); showCycle(); });
showCycle();
$('first-name').value = show.name;
$('first-name').addEventListener('input', (e) => show.setName(e.target.value));
$('mute').addEventListener('click', (e) => {
  sound.unlock();
  sound.setMuted(!sound.muted);
  e.currentTarget.textContent = sound.muted ? 'Son coupé' : 'Son activé';
  e.currentTarget.setAttribute('aria-pressed', String(!sound.muted));
});

// ---------- Les joueurs ----------
const newPose = () => ({ pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fov: 60, stiff: 5, cut: false });
const newPlayer = (n, pad, who, guest, extra) => ({
  n, pad, walk: who, guest, party: makeParty(), queuedAct: null, padJump: false, touched: new Set(), holds(key) { return holding(this, key); },
  coasterView: 'bord', boatView: 'barque', look: { yaw: 0, pitch: 0, idle: 0, zoom: 0 }, ...extra,
});
players.push(newPlayer(1, gamepad, walk, me, { camera, cam: camState, pose, input, party, look }));

// Les lieux où l'on part directement, hors du parc à pied.
const goRide = (i) => {
  app.rideFrom = null;
  if (app.mode === 'coaster') return openRide(i);
  app.ride = i;
  setMode('coaster');
};
const goRiver = (i) => {
  app.rideFrom = null;
  if (app.mode === 'balade') return openRiver(i);
  app.river = i;
  setMode('balade');
};
const directs = [
  { name: 'Les grands voyages', color: '#3f7fd8', items: RIDES.map((r, i) => ({ id: `voyage-${i}`, name: r.name, run: () => goRide(i) })) },
  { name: 'Les balades en bateau', color: '#0c9a8f', items: RIVERS.map((r, i) => ({ id: `balade-${i}`, name: r.name, run: () => goRiver(i) })) },
  { name: 'Les grands jeux', color: '#e2475f', items: [['dominos', 'Les spectacles de dominos', 'domino'], ['jeux', 'La fête foraine : treize jeux', 'stands']].map(([id, name, mode]) => ({ id, name, run: () => { app.rideFrom = null; setMode(mode); } })) },
];

ensemble = new Ensemble({
  renderer, scene, camera, park, walk, routes: world.routes, paving: world.paving, players, app, show, courses, stands, fireworks, confetti, padScreen, store, recall, toast,
  setMode: (mode) => setMode(mode), putAt, travelTo: (on) => travelTo(on), openVoyage: goRide, openRiver: goRiver,
  snap: () => (camState.snap = cam2.snap = true), time: () => time,
  fete: () => fete, carnet: () => carnet, envie: () => envie, joinSecond: () => joinSecond(), souvenirs: () => plus.souvenirs,
  settingsOpen: () => settingsOpen(), closeSettings: () => closeSettings(),
});

plus = createLiaison({
  app, park, players, scene, renderer, world, hub, courses, show, walk, focus, wardrobe, toast, store, recall, reducedMotion,
  directs, setMode: (mode) => setMode(mode),
  setModel: (on) => setModel(on), closeSettings: () => closeSettings(), putAt, beside,
  padActive: () => padActive, time: () => time,
  padNames: () => [gamepad.labels.x, gamepad.labels.y],
  actionName: () => keyName('a'),
  rectOf: (guest) => (views.length > 1 ? views.find((v) => v.p?.guest === guest)?.rect ?? null : null),
  snap: () => (camState.snap = cam2.snap = true),
});
// La croix selon l'endroit : défi, chasse et photo sur les manèges, soins aux animaux à la ferme.
// Le parc des pistes a ses réglages, ses gestes et ses défis, comme les autres lieux.
const pistesLieu = pistesPlace({ scene, courses, travels: myTravels, pistes: () => envie.pistes, players });
const croix = new Croix({
  scene, toast, store, recall, effects, players,
  rectOf: (p) => (views.length > 1 ? views.find((v) => v.p === p)?.rect : null) ?? { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight },
  zone: (p) => (app.mode === 'balade' ? boatLieu?.zone() ?? null : [...park.fete.zones, ...park.plus.ctx.zones, pistesLieu.zone].reduce((found, zone) => found ?? zone(p), null)),
});
// Pendant un défi sur un manège, le bouton A du personnage joue l'épreuve.
const playerOf = (guest) => players.find((p) => p.guest === guest);
park.defiVerb = (guest) => playerOf(guest) && croix.verb(playerOf(guest));
park.defiBusy = (guest) => Boolean(playerOf(guest) && croix.defis.state(playerOf(guest)));
park.defiAct = (guest) => Boolean(playerOf(guest)) && croix.confirm(playerOf(guest));
park.croix = croix;
croix.defis.keyName = (p, key) => label(p, key);
// Les ronds dorés du volley et des concours de sable lancent la partie tout de suite.
park.fete.playPlace = (guest) => {
  const p = playerOf(guest), place = p && croix.here(p);
  // Les réglages d'abord, la partie ensuite.
  if (place?.defis?.length) croix.prepare(p, place.defis[0]);
};
fete = createFete({
  app, park, players, scene, camera, renderer, world, hub, courses, show, walk, focus, wardrobe, stands, arena, plus, toast, store, recall,
  confetti, spray, water, effects, fireworks, canvas: renderer.domElement, rides: RIDES, rivers: RIVERS,
  setMode: (mode) => setMode(mode), putAt, beside, closeSettings: () => closeSettings(), settingsOpen: () => settingsOpen(),
  padActive: () => padActive, actionName: () => keyName('a'), snap: () => (camState.snap = cam2.snap = true),
  wait: (ms, fn) => setTimeout(fn, ms),
  envie: () => envie,
});

gestes = new Gestes({
  app, park, walk, players, toast, fete, label: (p, key) => label(p, key), applyStyle: (group) => applyStyle(group),
  wheelHelp: (p) => wheelHelp(p), select: (el) => { if (padActive && el) focus.set(el); },
  wheelItems: (p, items) => {
    if (players.length > 1) items.push({ label: 'Rejoindre', sub: `le joueur ${3 - p.n}`, run: () => rejoin(p) });
    items.push({ label: 'Me replacer', sub: 'si vous êtes bloqué', run: () => rescue(p) });
    items.push({ label: 'Passer la manette', sub: 'à un ami', run: () => carnet.handOver() });
  },
  onFriend: () => carnet?.friend(),
});
croix.capture = (p, way) => gestes.duo.press(p, way);

// 228. « Me replacer » : retour à la dernière place sûre.
function rescue(p = players[0]) {
  if (app.mode !== 'walk') return toast('Seule la promenade permet de se replacer.');
  if (p.guest.riding) return toast('Descendez d’abord du manège.');
  const passenger = players.find((q) => q.walk.mate);
  if (passenger) hopOut(passenger);
  gestes.hide();
  p.walk.rescue();
  camState.snap = cam2.snap = true;
  toast('Vous voilà sur un terrain dégagé.');
}

boatPlay = new Aboard({
  app, balade, cruises, players, toast, openRiver,
  block: document.querySelector('.mode.balade'),
  reward: (n, text) => fete.reward(n, text),
  photo: () => (fete.photo.want = true),
  fished: (name, color) => envie?.escales.fished(name, color),
  gesture: (p, way) => croix.press(p, way),
});
// La barque a ses réglages, ses gestes et ses défis, comme les lieux à pied.
boatLieu = boatPlace({ app, aboard: () => boatPlay, photo: () => boatPlay.snap(), wave: (p) => (p.n === 1 ? rider : rider2).wave() });
travelBars = new TravelBars({
  step: (group, side) => stepChoice(group, side),
  view: (side) => stepView(side),
  current: (mode) => (mode === 'balade' ? app.river : app.ride),
  pick: (mode, i) => {
    fete.screen.close();
    (mode === 'balade' ? openRiver : openRide)(i);
  },
  options: (mode) => tripOptions(mode).map((item, at) => (item.pressed === undefined ? item : { ...item, run: () => { item.run(); travelBars.options(mode, at); } })),
  open: (screen, at) => {
    fete.show(screen);
    if (padActive) focus.set(fete.screen.grid.children[at]);
  },
});
choices('map-style', (v) => { plus.carte.setStyle(v); press('map-style', v); });
press('map-style', plus.carte.style);

const screen2 = new DuoScreen(store, recall);
press('split-mode', screen2.mode);
press('split-way', screen2.way);
const hud2 = new DuoHud();
const marks = [marker(1), marker(2)];
for (const m of marks) (m.visible = false), scene.add(m);
const gamepad2 = new Gamepads();
const camera2 = new THREE.PerspectiveCamera(60, 1, 0.3, 2000);
const cam2 = { pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fov: 55, snap: true };
const rider2 = new Passenger();
// Celui qui vous accompagne monte aussi à bord, quand la seconde place est libre.
const companion = new Passenger();
let walk2 = null;
let dresser = players[0]; // celui qui choisit son personnage
let lead = players[0]; // le dernier à avoir changé de vue
let turn = 0; // aux stands : à qui de jouer
let meet = null; // l'un attend l'autre devant une porte ou un stand
let views = [{ p: null, rect: { x: 0, y: 0, w: 1, h: 1 }, camera, cam: camState }];

let resumeAt = null, spotWait = 5;

// Les réglages de confort et le guide : une fois les deux manettes et les caméras en place.
confort = new Confort({
  store, recall, focus, toast, padScreen, closeSettings,
  padActive: () => padActive,
  bumpers: () => [gamepad.labels.lb, gamepad.labels.rb],
  apply: () => applyComfort(),
  rescue: () => rescue(),
  tutorial: () => { if (app.mode !== 'walk') setMode('walk'); guide.forget(); guide.start(); },
  save: () => saveSpot(),
});
carnet = new Carnet({ store, recall, focus, players, toast, padActive: () => padActive });
$('rejoindre').addEventListener('click', () => rejoin(players[0]));
guide = new Guide({
  store, recall, toast,
  player: () => players[0],
  device: () => (padActive ? 'pad' : document.body.classList.contains('touch') ? 'touch' : 'keys'),
  label: (name) => label(players[0], name),
  free: () => app.mode === 'walk' && !app.loading && !settingsOpen() && !fete.busy && !plus.busy && !wardrobe.open && !me.riding && fete.cine.kind !== 'arrivee',
  wheel: () => Boolean(gestes.wheelOf(players[0]).isOpen),
  mapOpen: () => Boolean(plus.busy),
});


// 151 à 200 : missions, jetons, histoire, boutique, défis et zoom.
envie = createEnvie({
  autrement: () => ensemble.jouerAutrement(),
  THREE, app, park, walk, players, scene, camera, renderer, world, stands, arena, courses, voyages, wardrobe, spray, confetti, fireworks, show,
  riders: [rider, rider2], toast, store, recall, updateCounters, pickTravel, putAt,
  goPlace: (x, z, name) => ensemble.goPlace(x, z, name),
  setMode: (mode) => setMode(mode), travelTo: (on) => travelTo(on), closeSettings: () => closeSettings(), settingsOpen: () => settingsOpen(),
  snap: () => (camState.snap = cam2.snap = true), label: (p, key) => label(p, key), wait: (ms, fn) => setTimeout(fn, ms),
  fete: () => fete, carnet: () => carnet,
  zoomKey: () => (padActive ? keyName('rs') : isTouch ? '' : comfort.keys.KeyK?.label ?? 'K'),
  watched: () => ensemble?.watched,
});

// Aux stands, chacun son tour : on annonce à qui c'est et l'on compare les scores du même jeu.
const rounds = new Map();
stands.prefix = () => (players.length > 1 ? `Au tour du joueur ${turn + 1}. ` : '');
stands.onRound = () => {
  if (players.length > 1 && !stands.current?.game.together) turn = 1 - turn;
};
// Aux jeux à deux en même temps, le second vise avec sa propre manette.
stands.second = () => {
  const pad = players[1]?.pad;
  if (!pad) return null;
  return { x: pad.lx + pad.rx, y: -(pad.ly + pad.ry), press: pad.pressed.has('a') || pad.pressed.has('rt') };
};
stands.verdict = (game) => {
  if (players.length < 2) return '';
  const scores = rounds.get(game.id) ?? [null, null];
  scores[turn] = game.score;
  rounds.set(game.id, scores);
  const next = players[1 - turn];
  const both = scores.includes(null) ? '' : ` Joueur 1 : ${number(scores[0])}, joueur 2 : ${number(scores[1])}.`;
  return `${both} Au tour du joueur ${next.n} : appuyez sur ${label(next, 'a') || '« Rejouer »'}.`;
};

const isSplit = () => views.length > 1;
const together = () => players.length > 1 && !isSplit();
// La vue choisie en voyage ou en bateau : commune quand l'écran l'est.
function viewOf(p) {
  if (app.mode === 'coaster') return p.n === 2 && isSplit() ? p.coasterView : app.coasterView;
  return p.n === 2 && isSplit() ? p.boatView : app.baladeView;
}
function changeView(p, view) {
  lead = p;
  const coaster = app.mode === 'coaster';
  if (p.n === 2) p[coaster ? 'coasterView' : 'boatView'] = view;
  if (p.n === 1 || !isSplit()) (coaster ? setCoasterView : setBoatView)(view);
  if (!isSplit()) players[1] && (players[1][coaster ? 'coasterView' : 'boatView'] = view);
  p.n === 2 && (cam2.snap = true);
  p.look.yaw = p.look.pitch = 0;
}

function tellFrom(p, text) {
  toast(`${p && players.length > 1 ? `Joueur ${p.n} : ` : ''}${text}`);
}

function joinSecond() {
  if (players[1]) return;
  walk2 ??= new Walk(scene, effects, fireworks, walkEvents(() => players[1]), walk);
  walk.join(walk2);
  const p = newPlayer(2, gamepad2, walk2, park.addGuest(walk2), { camera: camera2, cam: cam2, pose: newPose(), input: { mx: 0, my: 0, jump: false, held: false, run: false, act: null } });
  players.push(p);
  gamepad.lock = gamepad.index;
  gamepad2.lock = gamepad2.index;
  walk2.hero.restyle(wardrobe.saved('look2', 1));
  walk2.setTravel(recall('travel2') ?? 'walk');
  applyComfort();
  applyStyle(walk2.hero.group);
  beside(walk2, walk);
  p.coasterView = app.coasterView;
  p.boatView = app.baladeView;
  cam2.snap = true;
  dresser = lead = players[0];
  turn = 0;
  document.body.classList.add('duo');
  $('p2-toggle').textContent = 'Retirer le joueur 2';
  if (app.mode === 'balade') boardBoat();
  if (app.mode === 'stands') stands.again();
  layoutKey = '';
  sound.star();
  toast('Le joueur 2 rejoint la partie.');
}

function leaveSecond() {
  const p = players[1];
  if (!p) return;
  const carried = players.find((o) => o.walk.mate);
  if (carried) hopOut(carried);
  if (wardrobe.open && dresser === p) wardrobe.toggle(false);
  park.removeGuest(p.guest);
  walk.part(p.walk);
  players.length = 1;
  gamepad.skip = null;
  gamepad2.lock = null;
  rider2.group.removeFromParent();
  meet = null;
  turn = 0;
  rounds.clear();
  dresser = lead = players[0];
  for (const m of marks) m.visible = false;
  applyComfort();
  document.body.classList.remove('duo', 'split');
  $('p2-toggle').textContent = 'Appuyez sur A avec la 2e manette';
  $('combo').hidden = true;
  layoutKey = '';
  if (app.mode === 'stands') stands.again();
  toast('Le joueur 2 quitte la partie.');
}

// Chacun sa place dans la barque.
function boardBoat() {
  const rig = app.river ? cruises.world?.boat : balade.rig;
  if (!rig) return;
  const duo = Boolean(players[1]);
  const mate = !duo && gestes.mateOf(players[0]);
  rider.board(rig, walk.hero.rider.look);
  rider.group.position.x += duo || mate ? 0.3 : 0;
  companion.group.removeFromParent();
  if (mate) {
    companion.board(rig, mate.look);
    companion.group.position.x -= 0.3;
    applyStyle(companion.group);
  }
  if (!duo) return;
  rider2.board(rig, players[1].walk.hero.rider.look);
  rider2.group.position.x -= 0.3;
  applyStyle(rider2.group);
}

// ---------- Le rendez-vous ----------
const PLACES = { domino: 'l’arène aux dominos', tracks: 'le portique « Parc des pistes »', park: 'le portique « Retour à la fête »' };
// D'un parc à l'autre : les deux joueurs passent ensemble.
function travelTo(toCourses) {
  if (app.mode === 'walk') dissolve();
  players.forEach((p, i) => {
    const at = toCourses ? courses.arrival(i, players.length) : courses.back(i, players.length);
    p.walk.course = toCourses ? courses : null;
    putAt(p.walk, at.x, at.z, at.facing);
    p.walk.camPitch = 0.36;
    p.walk.yawGoal = p.walk.pitchGoal = p.walk.watch = null;
    p.walk.flight = false;
    p.walk.gateReady = false;
  });
  camState.snap = cam2.snap = true;
  app.zone = '';
  $('zone').classList.remove('show');
  sound.star();
  toast(toCourses ? 'Parc des pistes : suivez les chevrons. Le portique du retour est derrière vous.' : 'De retour à la fête foraine.');
}
// Une activité à part se fait à deux : le premier arrivé attend l'autre.
function enter(p, what) {
  const run = () => {
    meet = null;
    if (what.mode === 'tracks' || what.mode === 'park') travelTo(what.mode === 'tracks');
    else if (what.mode === 'domino') pendingMode = 'domino';
    else if (what.mode === 'coaster') {
      app.ride = what.door;
      app.rideFrom = 'walk';
      pendingMode = 'coaster';
    } else {
      app.rideFrom = 'walk';
      app.standSpot = what.spot;
      stands.index = what.spot.game;
      setMode('stands');
    }
  };
  // Dans le même véhicule, on part forcément ensemble.
  if (players.length === 1 || players.some((o) => o.walk.mate)) return run();
  const key = what.mode === 'coaster' ? `coaster:${what.door}` : what.mode === 'stands' ? `stand:${what.spot.game}` : what.mode;
  if (meet?.key === key) {
    if (meet.by !== p) go();
    return;
  }
  const where = what.mode === 'coaster' ? `la porte « ${RIDES[what.door].name} »` : what.mode === 'stands' ? `le stand « ${GAMES[what.spot.game].name} »` : PLACES[what.mode];
  meet = { key, by: p, where, run, held: 0, x: p.walk.pos.x, z: p.walk.pos.z };
  sound.note(9, 0.14);
}
function go() { meet?.run(); }
function cancelMeet() {
  meet = null;
  sound.click(0.3);
}

// ---------- Boucle ----------
// Part du bas de l'écran cachée par les boutons de l'arène : l'image est remontée d'autant.
let covered = 0;
function liftView(dt, snap) {
  // En promenade, l'image ne remonte que lorsqu'on lève les yeux : la tête reste au-dessus des boutons.
  const rising = app.mode === 'walk' && !park.riding ? THREE.MathUtils.clamp(-walk.camPitch / 0.4, 0, 1) : 0;
  const panel = app.mode === 'domino' || app.mode === 'coaster' || app.mode === 'balade' || app.mode === 'stands' || rising ? document.querySelector(`.mode.${app.mode}`).offsetHeight * (rising || 1) : 0;
  const share = panel / Math.max(1, window.innerHeight);
  const wanted = app.mode === 'domino' ? Math.min(0.42, share * 0.85) : Math.min(0.24, share * 0.5);
  covered += (wanted - covered) * (snap ? 1 : Math.min(1, dt * 3));
  if (covered > 0.005) camera.setViewOffset(window.innerWidth, window.innerHeight, 0, (window.innerHeight * covered) / 2, window.innerWidth, window.innerHeight);
  else if (camera.view?.enabled) camera.clearViewOffset();
}

// ---------- Une image ou deux ----------
// Où se trouve un joueur : sur son siège quand il est monté, sinon au sol.
const spots = [new THREE.Vector3(), new THREE.Vector3()];
const abeam = new THREE.Vector3(); // de travers, dans la barque
function focusOf(p, out) {
  if (p.guest.riding) return p.guest.rider.group.getWorldPosition(out);
  return out.copy(p.walk.pos);
}
const attraction = (g) => (g.riding && !g.riding.rest ? g.base : null);

function decideViews() {
  const full = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
  const one = (who) => [{ p: who, rect: full, camera, cam: camState }];
  // 278. En mode spectateur, toute l'image suit celui qui joue.
  const watched = ensemble?.watched;
  if (watched) return one(watched);
  const [a, b] = players;
  if (!b || (app.mode !== 'walk' && app.mode !== 'coaster' && app.mode !== 'balade')) return one(b ? null : a);
  let distance = 0, forced = false;
  if (app.mode === 'walk') {
    if (wardrobe.open) return one(dresser);
    distance = focusOf(a, spots[0]).distanceTo(focusOf(b, spots[1]));
    // L'un sur un manège et pas l'autre, ou un regard depuis son siège : chacun sa vue.
    forced = attraction(a.guest) !== attraction(b.guest) || players.some((p) => p.guest.riding && p.guest.view === 'bord');
  }
  // Pendant un défi à deux ou un cache-cache, chacun a sa moitié d'écran.
  if (!croix.defis.duel && !app.cachette && !screen2.split(distance, forced)) {
    if (screen2.mode !== 'one' || app.mode !== 'walk') return one(null);
    // « Une seule vue » : celui qui demande la vue à bord prend tout l'écran.
    return one(lead.guest.riding && lead.guest.view === 'bord' ? lead : null);
  }
  const [left, right] = screen2.halves(full.w, full.h);
  return [{ p: a, rect: left, camera, cam: camState }, { p: b, rect: right, camera: camera2, cam: cam2 }];
}

// La découpe change : la toile et le rendu avec halo suivent.
function applyLayout() {
  const w = window.innerWidth, h = window.innerHeight;
  const key = views.map((v) => `${v.rect.x},${v.rect.y},${v.rect.w},${v.rect.h}`).join('|') + `@${pixelRatio}`;
  if (key === layoutKey) return;
  layoutKey = key;
  const ratio = views.length > 1 ? Math.min(pixelRatio, 1) : pixelRatio;
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(ratio);
  composer.setSize(views[0].rect.w, views[0].rect.h);
}

function relayout() {
  const before = views.length;
  views = decideViews();
  if (views.length !== before) {
    // La seconde image naît à l'endroit de la première, puis rejoint sa place.
    if (views.length === 2) {
      cam2.pos.copy(camState.pos);
      cam2.target.copy(camState.target);
      cam2.up.copy(camState.up);
      cam2.fov = camState.fov;
      const [a, b] = players;
      // Sortant de la vue commune, chacun part du regard qu'ils avaient ensemble.
      if (app.mode === 'walk' && !b.guest.riding) (b.walk.camYaw = a.walk.camYaw), (b.walk.camPitch = a.walk.camPitch);
      Object.assign(b.look, look);
      b.coasterView = app.coasterView;
      b.boatView = app.baladeView;
    }
    document.body.classList.toggle('split', views.length > 1);
  }
  applyLayout();
}

// La promenade vue par un joueur, ou par les deux ensemble.
function walkPose(v, out) {
  const p = v.p, aspect = v.rect.w / v.rect.h;
  for (const o of players) o.walk.aspect = aspect;
  // Éliminé d'un défi à deux : on tourne autour de celui qui joue encore.
  const seen = p && croix.defis.watched(p);
  if (seen) {
    const at = focusOf(seen, spots[1]), turn = time * 0.22;
    out.pos.set(at.x + Math.sin(turn) * 6.5, at.y + 6.2, at.z + Math.cos(turn) * 6.5);
    out.target.set(at.x, at.y + 1.1, at.z);
    out.up.set(0, 1, 0);
    out.fov = 58;
    out.stiff = 6;
    return;
  }
  if (p) {
    if (p.guest.riding) p.guest.cameraPose(out);
    else {
      out.cut = false;
      p.walk.cameraPose(out);
      out.cut ||= p.guest.cut;
      p.guest.cut = false;
    }
    return;
  }
  const [a, b] = players, chooser = players.find((o) => o.walk.vitrine && !o.walk.vitrine.own);
  if (chooser) return void chooser.walk.cameraPose(out);
  // En équipe dans une même salle : la vue imposée par le jeu sert aux deux.
  if (a.walk.vitrine?.own && b.walk.vitrine?.own && a.walk.vitrine.target.distanceTo(b.walk.vitrine.target) < 3) return void a.walk.cameraPose(out);
  const A = focusOf(a, spots[0]), B = focusOf(b, spots[1]);
  if (a.guest.riding && b.guest.riding && a.guest.base === b.guest.base) {
    // Ensemble sur le même manège : on recule juste assez pour les tenir tous les deux.
    a.guest.cameraPose(out);
    const spread = A.distanceTo(B), middle = aim.addVectors(A, B).multiplyScalar(0.5);
    const away = abeam.subVectors(out.pos, out.target);
    const reach = away.length() + spread * 0.8;
    out.target.copy(middle);
    out.pos.copy(middle).addScaledVector(away.normalize(), reach);
  } else {
    sharedPose(out, A, B, a.walk, aspect);
    if (a.walk.course) a.walk.fitView(out.pos, Math.min(A.y, B.y));
    out.cut = a.guest.cut || b.guest.cut;
  }
  a.guest.cut = b.guest.cut = false;
  a.walk.lens.copy(out.pos);
  b.walk.lens.copy(out.pos);
}

function poseFor(v, i, dt, out) {
  const p = v.p, camera = v.camera;
  out.cut = out.staged = false;
  out.climb = 0;
  out.carry = null;
  if (fete?.cameraPose(out, dt)) return void (out.staged = true);
  if (app.mode === 'menu') {
    const a = reducedMotion ? 0.12 : 0.12 + Math.sin(time * 0.07) * 0.42;
    out.pos.set(12 + Math.sin(a) * 128, 58, Math.cos(a) * 128);
    out.target.set(14, -12, -10);
    out.up.set(0, 1, 0);
    out.fov = 54;
    out.stiff = 3;
  } else if (app.mode === 'domino') arena.cameraPose(out, look, camera.aspect, time, dt, 1 - covered);
  else if (app.mode === 'walk') walkPose(v, out);
  else if (app.mode === 'stands') stands.cameraPose(out, camera.aspect);
  else if (app.mode === 'balade') {
    const who = p ?? players[0], view = viewOf(who), eyes = p ? p.look : look;
    sail().cameraPose(view, out, eyes);
    // À deux dans la barque, on recule un peu pour voir son voisin, et chacun garde son côté.
    if (view === 'barque' && players.length > 1) {
      const boat = app.river ? cruises.world.boat.group : balade.boat;
      const used = (app.river ? cruises.world.boat.back : null) ?? 1.5;
      const extra = 2.3 - rider.group.position.z - used;
      const shift = aim.set(0, 0, 1).applyQuaternion(boat.quaternion).multiplyScalar(-extra);
      if (p) shift.add(abeam.set(p.n === 1 ? 0.3 : -0.3, 0, 0).applyQuaternion(boat.quaternion));
      out.pos.add(shift);
      out.pos.y += 0.2;
      out.target.add(shift);
      out.target.y -= 1.2; // le regard plonge un peu sur les deux passagers
    }
  } else {
    const who = p ?? players[0], view = viewOf(who), eyes = p ? p.look : look;
    const seat = players.length === 1 ? 0 : p ? p.n - 1 : -1;
    // Le réalisateur de la vue cinéma n'avance qu'une fois par image.
    const told = i === 1 && viewOf(players[0]) === 'cinema';
    voyages.world.cameraPose(view, out, time, told ? 0 : dt, eyes, seat);
    if (view === 'bord') {
      // Regarder autour de soi pendant le tour.
      const dir = out.target.clone().sub(out.pos);
      dir.applyAxisAngle(out.up, eyes.yaw);
      const right = dir.clone().cross(out.up).normalize();
      dir.applyAxisAngle(right, eyes.pitch);
      out.target.copy(out.pos).add(dir);
    }
  }
}

function updateCamera(dt) {
  relayout();
  if (views.length === 1) liftView(dt, camState.snap);
  else for (const v of views) v.camera.view?.enabled && v.camera.clearViewOffset();
  views.forEach((v, i) => aimCamera(v, i, dt));
}

function aimCamera(v, i, dt) {
  const camera = v.camera, camState = v.cam, out = v.p ? v.p.pose : pose;
  const aspect = v.rect.w / v.rect.h;
  if (Math.abs(camera.aspect - aspect) > 0.001) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  poseFor(v, i, dt, out);
  const eyes = v.p && isSplit() ? v.p.look : look;
  const snap = camState.snap || out.cut;
  const k = snap ? 1 : 1 - Math.exp(-out.stiff * dt);
  const onboard = app.mode === 'coaster' && viewOf(v.p ?? players[0]) === 'bord';
  v.onboard = onboard;
  camState.pos.y += out.climb;
  camState.target.y += out.climb;
  // Emportée avec le train ou la cabine : le lissage ne joue que sur le regard, pas sur la route.
  if (out.carry && !snap) {
    camState.pos.add(out.carry);
    camState.target.add(out.carry);
  }
  camState.pos.lerp(out.pos, onboard ? 1 : k);
  camState.target.lerp(out.target, onboard ? 1 : k);
  camState.up.lerp(out.up, onboard ? 1 : k).normalize();
  camState.fov += (out.fov - camState.fov) * (snap ? 1 : Math.min(1, dt * 5));
  camState.snap = false;
  camera.position.copy(camState.pos);
  if (onboard && !reducedMotion) {
    const shake = Math.max(0, voyages.world.speed - 14) * 0.0022;
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake;
  }
  camera.up.copy(camState.up);
  camera.lookAt(camState.target);
  // Le tournis : l'image tangue un moment.
  const dizzy = app.mode === 'walk' && !reducedMotion ? Math.min(1, (v.p ?? players[0]).walk.dizzySpin) : 0;
  if (dizzy > 0) camera.rotateZ(Math.sin(time * 2.7) * 0.075 * dizzy);
  // La pesanteur et les turbos se sentent dans l'image, à bord seulement.
  const kick = (onboard && !reducedMotion ? plus.voyage.feel(camera, camState.up) : 0) + (app.mode === 'coaster' && !reducedMotion ? turbo.k * 9 : 0);
  const zoomed = camState.fov * (1 + (app.mode === 'walk' || app.mode === 'menu' ? 0 : eyes.zoom)) + kick;
  const fov = camera.aspect < 1 ? Math.min(92, zoomed * 1.22) : zoomed;
  if (Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  // Le zoom sur le personnage, sauf quand une scène ou l'essayage tient déjà la caméra.
  if (envie && !out.staged && !(app.mode === 'walk' && wardrobe.open) && (players.length === 1 || v.p || app.mode !== 'walk')) {
    const who = v.p ?? players[0];
    const inside = onboard
      || (app.mode === 'balade' && viewOf(who) === 'barque')
      || (app.mode === 'walk' && (who.guest.riding ? who.guest.view === 'bord' : who.walk.firstPerson));
    envie.zoom.apply(camera, who, inside);
  }
  show.frame(v, dt, { camera, state: camState, who: v.p?.guest ?? null, mode: app.mode });
}

const aim = new THREE.Vector3();

// Le parc : chacun marche, joue et monte dans les manèges.
function walkStep(dt) {
  const free = app.mode === 'walk' && !wardrobe.open && !show.director.model;
  const [a, b] = players;
  // Vue commune : « devant » désigne la même direction pour les deux.
  const shared = b && together() && !a.guest.riding && !b.guest.riding;
  if (shared) (b.walk.camYaw = a.walk.camYaw), (b.walk.camPitch = a.walk.camPitch);
  checkCarpool();
  for (const p of [...players].sort((x, y) => Boolean(x.walk.mate) - Boolean(y.walk.mate))) {
    feeler = p;
    p.walk.update(dt, time, p.input, free && !p.guest.riding);
    // 257 et 299. Pousser le manche sans avancer est un blocage : on le note.
    if (free && !p.guest.riding) mesure.watch(p, dt, Math.hypot(p.input.mx, p.input.my) > 0.6, p.walk.course?.id ?? 'parc');
  }
  feeler = null;
  if (b && free) bumpPlayers(a, b);
  if (shared) (b.walk.camYaw = a.walk.camYaw), (b.walk.camPitch = a.walk.camPitch);
  park.cameras = views.map((v) => v.camera);
  park.update(dt, time, players.map((p) => ({
    active: free, x: p.input.mx, y: p.input.my, boost: p.input.run || p.input.held,
    // La croix maintenue : monter et descendre sur certains manèges.
    v: (p.pad?.held.has('up') || (p.n === 1 && keys.has('KeyI')) ? 1 : 0) - (p.pad?.held.has('down') || (p.n === 1 && keys.has('KeyU')) ? 1 : 0),
  })));
  if (app.mode === 'walk') showDeck();
  if (app.mode === 'walk') parkMounts();
  croix.update(dt, camera, players, (app.mode === 'walk' || app.mode === 'balade') && !settingsOpen() && !plus.busy && !fete?.busy);
  pistesLieu.update(dt);
  boatLieu?.update(time, dt);
  for (const p of players) {
    const door = hub.update(time, p.walk, app.mode === 'walk' && !p.guest.riding);
    if (door !== null) enter(p, { mode: 'coaster', door });
    const away = p.walk.course && p.walk.course !== courses; // en excursion, pas de portique
    const gate = away ? null : courses.update(time, p.walk, app.mode === 'walk' && !p.guest.riding);
    if (gate) enter(p, { mode: gate === 'in' ? 'tracks' : 'park' });
  }
  courses.group.visible = players.some((p) => p.walk.course === courses);
  announceTrack(dt);
  // Celui qui attendait s'en va : le rendez-vous est oublié.
  if (meet && Math.hypot(meet.by.walk.pos.x - meet.x, meet.by.walk.pos.z - meet.z) > 8 && !meet.by.guest.riding) cancelMeet();
}

// Le nom de la piste s'affiche quand on arrive sur elle.
let trackZone = '', trackTimer = 0, trackWait = 0;
function announceTrack(dt) {
  trackTimer -= dt;
  trackWait -= dt;
  if (walk.course && trackWait <= 0) {
    trackWait = 0.5;
    const { name } = walk.course.place(walk.pos);
    if (name !== trackZone) {
      trackZone = name;
      trackTimer = 4;
      $('zone').textContent = name;
    }
  }
  if (!walk.course) trackZone = '';
  if (app.mode === 'walk') $('zone').classList.toggle('show', Boolean(walk.course) && trackTimer > 0);
}

// Les deux promeneurs ne se traversent pas non plus.
let bumpRest = 0;
function bumpPlayers(a, b) {
  if (a.guest.riding || b.guest.riding || a.walk.mate || b.walk.mate) return;
  // « fast » est celui qui arrive sur l'autre : il est retenu, et l'autre fait un pas de côté.
  const [fast, slow] = Math.abs(a.walk.speed) + a.walk.vel.length() >= Math.abs(b.walk.speed) + b.walk.vel.length() ? [a.walk, b.walk] : [b.walk, a.walk];
  const dx = slow.pos.x - fast.pos.x, dz = slow.pos.z - fast.pos.z, d = Math.hypot(dx, dz);
  const room = a.walk.hero.travel.radius + b.walk.hero.travel.radius;
  if (d >= room || Math.abs(fast.pos.y - slow.pos.y) > 1) return;
  const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, overlap = room - d;
  const pace = Math.hypot(fast.vel.x, fast.vel.z);
  const moving = pace > 0.5;
  const back = moving ? 0.8 : 0.5;
  fast.pos.x -= nx * overlap * back;
  fast.pos.z -= nz * overlap * back;
  slow.pos.x += nx * overlap * (1 - back);
  slow.pos.z += nz * overlap * (1 - back);
  if (moving) {
    const px = -fast.vel.z / pace, pz = fast.vel.x / pace;
    const side = Math.sign(nx * px + nz * pz) || 1;
    slow.pos.x += px * side * overlap;
    slow.pos.z += pz * side * overlap;
  }
  for (const w of [fast, slow]) w.obstacles.resolve(w.pos, w.hero.travel.radius, w.pos.y);
  const closing = (fast.vel.x - slow.vel.x) * nx + (fast.vel.z - slow.vel.z) * nz;
  if (closing > 3 && time > bumpRest) {
    bumpRest = time + 0.7;
    fast.speed *= 0.5;
    slow.speed *= 0.5;
    park.folk.shout({ at: slow.pos, h: 1.8 }, 'Hé !', 1.1);
    sound.boing();
  }
}

// Le ciel et le soleil suivent celui dont on dessine l'image.
const aloft = new THREE.Vector3();
function sky(v) {
  if (app.mode === 'walk') {
    // Sur un manège, les ombres suivent le siège, même tout là-haut.
    if (v.p) focusOf(v.p, aim);
    else aim.addVectors(focusOf(players[0], aim), focusOf(players[players.length - 1], aloft)).multiplyScalar(0.5);
  } else if (app.mode === 'balade') aim.copy(balade.boat.position);
  else aim.set(0, 0, 0);
  atmosphere.update(settings.style, app.dusk, aim, time, v.camera, app.night, show.weather.sky);
}

// Repères au-dessus des têtes, panneaux de chacun.
const seatSpot = new THREE.Vector3();
function duoStep() {
  const inPark = app.mode === 'walk';
  players.forEach((p, i) => {
    const mark = marks[i];
    mark.visible = inPark && !wardrobe.open && !app.cachette;
    if (!mark.visible) return;
    if (p.guest.riding) mark.position.copy(p.guest.rider.group.getWorldPosition(seatSpot)).y += 2.1;
    else mark.position.copy(p.walk.pos).y += p.walk.hero.id === 'horse' ? 3.1 : 2.45;
  });
  if (!inPark) return;
  const full = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
  const halves = isSplit() ? views.map((v) => v.rect) : [{ ...full, w: Math.ceil(full.w / 2) }, { ...full, x: Math.ceil(full.w / 2), w: Math.floor(full.w / 2) }];
  hud2.place(halves, isSplit(), `${isSplit()}${halves.map((r) => `${r.x},${r.y},${r.w},${r.h}`).join('|')}`);
  players.forEach((p, i) => hud2.show(i, card(p)));
}

function label(p, key) {
  if (p.n === 1 && !padActive) return keyboardName(key);
  if (ARROWS[key]) return ARROWS[key];
  const name = p.pad.labels[key];
  return SYMBOLS[name] ?? name ?? '';
}
function card(p) {
  const g = p.guest, w = p.walk, ride = g.riding, spot = g.spot, other = players[2 - p.n];
  const chip = (key, text, letter = '') => [label(p, key), letter, text];
  // Ce que l'endroit propose à pied : la croix, RB, RT, les figures.
  const place = ride || w.mate ? null : croix.actions(p);
  // Pendant un défi à pied, seuls les gestes du jeu sont annoncés.
  const playing = !ride && !w.mate && Boolean(croix.verb(p));
  let actions = ride
    ? [
      chip('y', g.view === 'bord' ? 'Vue de dehors' : 'Vue à bord', 'y'),
      ...(ride.noSpeed ? [] : [chip('x', `Vitesse : ${g.speedName}`, 'x')]),
      chip('b', ride.rest ? 'Se lever' : 'Descendre', 'b'),
      chip('a', g.actName, 'a'),
      ...(g.heightName ? [chip('up', `Hauteur : ${g.heightName}`)] : []),
      ...(ride.size && !(g.base.lift && g.base.lift.level === undefined) ? [chip('rb', g.sizeName)] : []),
    ]
    : w.mate
      ? [
        ...w.hero.actions.map((a, i) => chip('yx'[i], a.name, 'yx'[i])),
        chip('b', 'Descendre', 'b'),
        chip('a', 'Prendre le volant', 'a'),
      ]
      : w.stance?.kind === 'swim'
        ? [
          ...WATER_ACTS.map((name, i) => chip('yxb'[i], name, 'yxb'[i])),
          chip('a', w.stance.hit ? 'Remonter !' : spot ? spot.verb ?? VERBS[spot.kind] : LEAP, 'a'),
          chip('rt', 'Nager vite'),
          chip('rb', strokeName(w)),
        ]
      : [
        ...(comfort.level === 'enfant' ? [] : (w.wading && w.sunk > 0.3 ? WADE_ACTS.map((name) => ({ name })) : w.trampolining && place?.tricks ? place.tricks.map((name) => ({ name })) : w.hero.actions).map((a, i) => chip('yxb'[i], a.name, 'yxb'[i]))),
        chip('a', w.landing ? 'Réception !' : seatFor(p) ? 'Monter à deux' : gestes?.label(p) ?? (spot ? spot.verb ?? VERBS[spot.kind] : w.tether ? (w.tether.shoulders ? 'Descendre' : 'Lâcher la main') : w.hero.id === 'auto' ? 'Frein à main' : 'Sauter'), 'a'),
        chip('rt', place?.rt?.label ?? (w.hero.id === 'walk' ? 'Courir' : 'Accélérer')),
        ...(w.hero.id === 'walk' ? [chip('lt', 'Vue')] : []),
        chip('rb', place?.rb?.label ?? croix.swapLabel(p) ?? 'Véhicule · tenir : gestes'),
      ];
  if (playing) {
    const moves = croix.moves(p);
    actions = Object.entries(moves ?? { a: croix.verb(p) }).map(([key, text]) => chip(key, text, key));
    // On peut toujours courir (sauf si le jeu mène le personnage), ou tout arrêter.
    if (!moves?.b) actions.push(chip('b', croix.preps.has(p) ? 'Retour' : 'Arrêter', 'b'));
    if (!croix.defis.holds(p) || croix.defis.sprints(p)) actions.push(chip('rt', 'Courir'));
    if (!croix.preparing(p)) actions.push(chip('lt', 'Vue'));
    const swap = croix.preps.has(p) ? null : croix.swapLabel(p);
    if (swap) actions.push(chip('rb', swap));
  }
  if (!ride && !w.mate && !playing) {
    // Les gestes de l'endroit remplacent les figures sur la même touche.
    for (const key of ['y', 'x', 'b']) {
      if (!place?.[key]) continue;
      const at = actions.findIndex((c) => c[1] === key);
      actions.splice(at < 0 ? 0 : at, at < 0 ? 0 : 1, chip(key, place[key].label, key));
    }
  }
  // La croix, quand elle sert à autre chose qu'à la fête.
  for (const way of ['left', 'up', 'right', 'down']) if (place?.[way] && place[way].label !== '—') actions.push(chip(way, place[way].label));
  let hint = '';
  const a = label(p, 'a'), b = label(p, 'b'), y = label(p, 'y');
  if (meet) {
    hint = meet.by === p
      ? `En attente du joueur ${other.n} devant ${meet.where}. ${a} : y aller maintenant. ${b} : annuler.`
      : `Le joueur ${other.n} vous attend devant ${meet.where}. Rejoignez-le, ou maintenez ${y} pour y aller.`;
  } else if (w.mate) hint = `${b} : descendre. ${a} : prendre le volant.`;
  else if (other.walk.mate) hint = `Le joueur ${other.n} est à bord : vous conduisez pour deux.`;
  else if (seatFor(p)) hint = `${a} : monter ${SHARED[other.walk.hero.id]}.`;
  else if (g.waiting) hint = `Le manège attend le joueur ${other.n}. ${a} : partir sans attendre.`;
  else if (!ride && other.guest.waiting) hint = `Le joueur ${other.n} vous attend : ${other.guest.riding.name}.`;
  else if (spot && !ride && !croix.verb(p)) hint = `${a} : ${spot.label}`;
  return { title: ride ? ride.name : w.mate ? 'Passager' : w.stance?.kind === 'swim' ? 'À la nage' : TRAVELS.find((t) => t.id === w.hero.id).name, points: `${number(w.score)} pts`, actions, hint };
}

const AMBIENT = { nuages: 'montagnes', ocean: 'abysses', espace: 'cosmos', dinos: 'jungle', neige: 'flocons', canyon: 'western', ville: 'neon', foret: 'feerie', volcan: 'western', bonbons: 'comptine', corps: 'cosmos',
  muraille: 'dragon', petra: 'desert', christ: 'bossa', machu: 'andes', chichen: 'maya', colisee: 'rome', taj: 'raga' };
// Chaque manège a son air.
const RIDE_MUSIC = { roue: 'azur', fleurs: 'azur', petite: 'azur', lucioles: 'azur', nuages: 'azur', titan: 'azur', chute: 'envol', pieuvre: 'marins', mine: 'turbo', carrousel: 'carrousel', chaises: 'envol', tasses: 'tasses', pirate: 'marins', toboggan: 'glissade', autos: 'turbo',
  grand: 'turbo', faucon: 'envol', rafting: 'lagon', aquagliss: 'glissade', fantome: 'feerie', cibles: 'western', tyrolienne: 'envol', elastique: 'envol', catapulte: 'turbo', soufflerie: 'azur', chenille: 'kermesse', karts: 'turbo', etoiles: 'comptine', atelier: 'turbo', surprise: 'carrousel', double: 'musette', plongeon: 'lagon', cinema: 'envol' };
// Chaque coin du parc aussi : on ne quitte l'air d'un lieu qu'après s'en être un peu éloigné.
const PLACE_MUSIC = [
  ...WHEELS.map((w) => ({ track: { roue: 'gourmand', fleurs: 'musette', petite: 'comptine', lucioles: 'comptine', titan: 'musette' }[w.id] ?? 'gourmand', x: w.x, z: w.z, r: w.deck + 3 })),
  // 145. Chaque nouveau quartier a sa couleur sonore.
  ...Object.entries({ grotte: 'feerie', ferme: 'musette', plage: 'marins', marche: 'gourmand', boutique: 'carrousel', station: 'azur', branches: 'jungle', labyrinthe: 'feerie', balles: 'comptine', trampolines: 'glissade', escalade: 'turbo', arcade: 'arcade', travaux: 'western', concert: 'kermesse' })
    .map(([id, track]) => ({ track, x: FETE[id].x, z: FETE[id].z, r: id === 'plage' ? 40 : Math.max(9, (FETE[id].r ?? Math.max(FETE[id].w, FETE[id].d) / 2) + 3) })),
  { track: 'marins', x: ILE.x, z: ILE.z, r: ILE.r + 2 },
  { track: 'turbo', x: SKATE.x, z: SKATE.z, r: 32 },
  { track: 'kermesse', x: COASTER.x, z: COASTER.z, r: 42 },
  { track: 'lagon', x: OCTOPUS.x, z: OCTOPUS.z, r: 22 },
  { track: 'foire', x: TOWER.x, z: TOWER.z, r: 20 },
  { track: 'lagon', x: LAGOON.x, z: LAGOON.z, r: LAGOON.r + 12 },
  { track: 'foire', x: 0, z: -68, r: 40 },
];
let place = null;
function placeMusic({ x, z }) {
  const from = (p) => Math.hypot(x - p.x, z - p.z) - p.r;
  if (!place || from(place) > 5) place = PLACE_MUSIC.find((p) => from(p) < 0) ?? null;
  return place?.track ?? 'promenade';
}
function update(dt) {
  hintTimer -= dt;
  document.body.classList.toggle('hints', hintTimer > 0);
  time += dt;
  show.tick(dt, time, app.evening, music);
  padStep(dt);
  if (carnet?.paused || ensemble?.locked) return;
  if (pendingMode) {
    const next = pendingMode;
    pendingMode = null;
    // Au retour, on ne repasse pas aussitôt la porte.
    if (next === 'domino') for (const p of players) p.walk.pos.z += 2.6;
    setMode(next);
  }
  for (const p of players) readInput(p);
  look.idle += dt;
  if (players[1]) players[1].look.idle += dt;
  for (const l of players.map((p) => p.look)) {
    if (!drag && l.idle > 5) {
      l.yaw *= Math.exp(-2 * dt);
      l.pitch *= Math.exp(-2 * dt);
    }
  }
  for (const p of players) p.walk.dragged -= dt;
  partyStep(dt);

  const riding = app.mode === 'coaster';
  ensemble?.move(dt, time);
  if (app.mode === 'domino') {
    arena.update(dt, time, true);
    updateCamera(dt);
    arena.prepare(camState.target, camera.position, settings.style);
    sound.wind(0);
  } else if (app.mode === 'stands') {
    updateCamera(dt);
    stands.update(dt, time, standInput(), camera, app.evening ? 1 : 0);
    if (stands.shake > 0) {
      stands.shake -= dt;
      if (!reducedMotion) camera.position.y += Math.sin(time * 70) * Math.max(0, stands.shake) * 0.06;
    }
    sound.wind(0);
  } else {
    // Le jour avance tout seul dans le parc ; les voyages gardent leur propre ciel.
    const hour = riding ? 0 : show.weather.dusk;
    // Un lieu peut demander son propre ciel le temps d'un jeu (« park.ciel » : soir et nuit).
    const wanted = app.mode === 'balade' ? nightly() : !riding && park.ciel ? park.ciel.dusk : app.evening ? 1 : !riding && fireworks.active ? Math.max(0.85, hour) : hour;
    app.dusk += Math.sign(wanted - app.dusk) * Math.min(Math.abs(wanted - app.dusk), dt * 0.9);
    const sparkling = riding || app.mode === 'balade' ? 0 : park.ciel ? park.ciel.night : Math.max(fireworks.active ? 1 : 0, show.weather.night);
    app.night = (app.night ?? 0) + Math.sign(sparkling - (app.night ?? 0)) * Math.min(Math.abs(sparkling - (app.night ?? 0)), dt * 0.8);

    if (app.mode !== 'balade') boatPlay.leave();
    if (riding) {
      if (!app.loading) {
        turboStep(dt);
        voyages.update(dt, time, app.dusk);
        const steer = players[0].pad.lx + (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
        plus.voyageStep(dt, time, THREE.MathUtils.clamp(steer, -1, 1));
        updateCamera(dt);
        voyages.world.follow(camera, dt, time);
      }
    } else if (app.mode === 'balade' && app.river) {
      if (!app.loading) {
        rider.update(time);
        if (players[1]) rider2.update(time);
        else if (companion.group.parent) companion.update(time);
        boatPlay.steer((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0));
        boatPlay.update(dt, time);
        cruises.update(dt, time, app.dusk);
        cruises.world.confetti.update(dt);
        updateCamera(dt);
        cruises.world.follow(camera, dt, time);
      }
      sound.wind(0);
    } else {
      world.update(dt, time, app.dusk);
      if (app.mode === 'balade') {
        boatPlay.steer((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0));
        boatPlay.update(dt, time);
      }
      balade.update(dt, time, spray, app.dusk);
      if (app.mode === 'balade') {
        rider.update(time);
        if (players[1]) rider2.update(time);
        else if (companion.group.parent) companion.update(time);
      } else rider.group.visible = rider2.group.visible = companion.group.visible = false;
      walkStep(dt);
      confetti.update(dt);
      spray.update(dt);
    water.update(dt);
      fireworks.update(dt);
      updateCamera(dt);

      const boatZone = app.mode === 'balade' && balade.nearCherries;
      petals.update(dt, time, boatZone ? balade.boat.position : null);
      sky(views[0]);
      sound.wind(app.mode === 'walk' ? Math.max(...players.map((p) => p.walk.wind)) : 0);
    }
  }
  show.update(dt, {
    time, dusk: app.dusk, night: app.night ?? 0, mode: app.mode, camera, wardrobe: wardrobe.open,
    walkers: app.mode === 'walk' ? players.map((p) => p.walk) : [],
    river: app.mode === 'balade' && app.river && !app.loading ? cruises.world : null,
  });
  if (players[1]) duoStep();
  if (riding && !app.loading) rideFrame(dt);
  plus.update(dt, time);
  fete?.update(dt, time);
  ensemble?.update(dt, time);
  guide?.update(dt);
  carnet?.update(dt, { playing: app.mode !== 'menu', walking: app.mode === 'walk' });
  envie?.update(dt, time);
  if (app.mode === 'coaster' && voyages.world && !app.loading) {
    const w = voyages.world;
    if (!w.arrived) w.noted = false;
    else if (!w.noted) {
      w.noted = true;
      carnet?.note('voyages', RIDES[app.ride].name);
    }
  }
  $('rejoindre').hidden = !farApart() || settingsOpen() || plus.busy;
  if ((spotWait -= dt) <= 0) {
    spotWait = 5;
    saveSpot();
  }
  if (app.mode === 'walk' && !app.loading) {
    const beat = music.beat;
    for (const p of players) p.walk.beat = beat;
    gestes.update(dt, time);
  } else gestes.hide();
  updateMusic(dt);

  // Interface
  $('sound-hint').hidden = sound.ctx?.state === 'running';
  if (app.mode === 'walk' && walk.lookingUp !== app.lookingUp) {
    app.lookingUp = walk.lookingUp;
    document.body.classList.toggle('sky', app.lookingUp);
    $('look-up').setAttribute('aria-pressed', String(app.lookingUp));
  }
  if (app.mode === 'domino') {
    $('fallen').textContent = number(arena.fallen);
    $('progress').style.width = `${(arena.progress * 100).toFixed(1)}%`;
    $('clock').textContent = clockText(arena.state === 'ready' ? 0 : arena.elapsed);
  }
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) $('toast').classList.remove('show');
  }
  if (app.mode === 'balade' && !app.loading && sail().zone !== app.zone) {
    app.zone = sail().zone;
    $('zone').classList.toggle('show', Boolean(app.zone));
    if (app.zone) $('zone').textContent = app.zone;
  }
}

let zoneTimer = 0; // durée d’affichage du nom du lieu traversé
// Compteurs, nom du lieu traversé, fondu au départ, vent et vibrations pendant un voyage.
function rideFrame(dt) {
  const w = voyages.world, y = w.at(w.s).p.y;
  $('speed').textContent = String(Math.round(w.speed * 3.6 * ridePace()));
  $('height').textContent = String(Math.max(0, Math.round(Math.abs(y))));
  $('height-label').textContent = y < -0.5 ? 'm de profondeur' : 'm de haut';
  $('ride-clock').textContent = clockText(Math.min(w.elapsed, w.duration) / app.rideSpeed);
  $('ride-total').textContent = clockText(w.duration / app.rideSpeed);
  $('ride-progress').style.width = `${(w.progress * 100).toFixed(1)}%`;
  $('fade').style.opacity = w.fade.toFixed(3);
  if (w.zone !== app.zone) {
    app.zone = w.zone;
    $('ride-zone').textContent = app.zone;
    zoneTimer = 4.5;
  }
  zoneTimer -= dt;
  // Les explications restent au départ, puis laissent la place au paysage.
  $('ride-zone').classList.toggle('show', zoneTimer > 0 && Boolean(app.zone));
  const underwater = w.def.id === 'ocean' && y < -1;
  const aboardNow = players.some((p) => viewOf(p) === 'bord');
  sound.wind(app.coasterView === 'panorama' || underwater ? 0 : w.speed * ridePace() * (aboardNow ? 1 : 0.5));
  if (padActive) {
    rumbleTimer -= dt;
    const k = Math.max(turbo.k * 0.7, (w.speed - 12) / 16, 0);
    if (rumbleTimer <= 0 && k > 0) {
      rumbleTimer = 0.12;
      for (const p of players) if (viewOf(p) === 'bord') p.pad.rumble(Math.min(0.5, k * 0.4), Math.min(0.35, k * 0.25), 140);
    }
  }
}

// Chaque lieu a son morceau et son ambiance.
function updateMusic(dt) {
  if (!sound.ctx) return;
  music.attach(sound.ctx, sound.master, sound.noise);
  const mode = app.mode;
  // Une parade, un concert, une borne d'arcade : leur musique passe avant celle du lieu.
  if (fete?.music) return void music.update(dt, { track: fete.music, whee: true, dusk: app.dusk });
  if (mode === 'coaster') {
    const w = voyages.world;
    if (!w || app.loading) return;
    const p = w.at(w.s).p, view = app.coasterView, amb = w.def.ambience ?? {};
    const speed = THREE.MathUtils.clamp((w.speed - 4) / 22, 0, 1);
    const underwater = w.def.id === 'ocean' && p.y < -1;
    music.update(dt, {
      track: AMBIENT[w.def.id], energy: speed, dusk: app.dusk, rumble: view === 'panorama' ? 0 : speed * (view === 'bord' ? 1 : 0.5),
      water: underwater ? 0.14 : 0, birds: amb.birds && !underwater, bells: amb.bells,
    });
  } else if (mode === 'domino') {
    music.update(dt, { track: 'dominos', falling: arena.state === 'falling', progress: arena.progress });
  } else if (mode === 'balade') {
    const { music: track, ambience } = RIVERS[app.river];
    music.update(dt, { track, energy: 0, water: ambience.water, birds: ambience.birds, bells: ambience.bells, dusk: app.dusk });
  }
  else if (mode === 'stands') music.update(dt, { track: 'kermesse', birds: false, whee: true });
  else if (mode === 'walk') {
    const aboardGuest = park.guests.find((g) => g.riding), ride = aboardGuest?.riding;
    if (ride) music.update(dt, { track: plus.music ?? aboardGuest.base.music ?? RIDE_MUSIC[aboardGuest.base.id] ?? 'carrousel', whee: false, dusk: app.dusk });
    else {
      const track = walk.course ? walk.course.place(walk.pos).music : placeMusic(walk.pos), fair = track === 'foire' || track === 'gourmand';
      music.update(dt, { track, birds: !fair, whee: true, water: track === 'lagon' ? 0.07 : 0, dusk: app.dusk });
    }
  }
  else music.update(dt, { track: 'foire', birds: true, whee: true, dusk: app.dusk });
}

function render() {
  plus.beforeRender();
  if (views.length === 1) {
    draw(views[0], 0);
    fete?.photo.afterRender(renderer.domElement);
    envie?.escales.afterRender(renderer.domElement);
    ensemble?.journal?.afterRender(renderer.domElement);
    return;
  }
  renderer.setScissorTest(true);
  const h = window.innerHeight;
  views.forEach((v, i) => {
    const r = v.rect;
    renderer.setViewport(r.x, h - r.y - r.h, r.w, r.h);
    renderer.setScissor(r.x, h - r.y - r.h, r.w, r.h);
    draw(v, i);
  });
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, window.innerWidth, h);
  fete?.photo.afterRender(renderer.domElement);
  envie?.escales.afterRender(renderer.domElement);
  ensemble?.journal?.afterRender(renderer.domElement);
}

// Une image, vue par la caméra donnée.
function draw(v, i) {
  const owner = app.mode === 'walk' && comfort.firstPerson && players.length >= 1 ? (v.p ?? players[0]) : null;
  const head = owner && !owner.guest.riding && !owner.walk.posing ? owner.walk.hero.rider.neck : null;
  if (head) head.visible = false;
  drawView(v, i);
  if (head) head.visible = true;
}
function drawView(v, i) {
  const camera = v.camera;
  // Sur les pistes, la fête est trop loin pour être dessinée.
  const far = app.mode === 'walk' && (walk.course === courses || walk.course?.far) ? 1000 : 2000;
  if (camera.far !== far) {
    camera.far = far;
    camera.updateProjectionMatrix();
  }
  renderPass.camera = camera;
  // Les objets d'un défi à deux sont sur le calque de leur joueur : chacun voit les siens, le spectateur ceux qu'il suit.
  const eye = v.p ? croix.defis.watched(v.p) ?? v.p : null;
  for (const n of [1, 2]) !eye || eye.n === n ? camera.layers.enable(n) : camera.layers.disable(n);
  if (app.mode !== 'walk' && app.mode !== 'menu' && !(app.mode === 'balade' && !app.river)) show.away();
  if (app.mode === 'balade' && app.river) {
    const w = cruises.world;
    if (!w || app.loading) return;
    const L = w.def.look, real = settings.style === 'real';
    aboard(v);
    if (views.length > 1) w.follow(camera, 0, time);
    renderer.toneMapping = real ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = real ? (L.exposure ?? 1) : 1;
    present(v, w.scene, (L.bloom ?? 0.4) * 0.55 + app.dusk * 0.2);
    return;
  }
  if (app.mode === 'coaster') {
    const w = voyages.world;
    if (!w || app.loading) return;
    const L = w.def.look, real = settings.style === 'real';
    if (players.length > 1) w.train.reveal(v.p ? v.p.n - 1 : -1);
    if (views.length > 1) w.follow(camera, 0, time);
    renderer.toneMapping = real ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = real ? (L.exposure ?? 1) : 1;
    present(v, w.scene, (L.bloom ?? 0.4) * 0.55 + app.dusk * 0.2);
    return;
  }
  if (app.mode === 'domino') {
    renderer.toneMapping = THREE.NeutralToneMapping; // garde les couleurs franches
    renderer.toneMappingExposure = 1;
    present(v, arena.scene, arena.trails >= 2 ? 0.5 : 0.3);
    return;
  }
  if (app.mode === 'stands') {
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    present(v, stands.scene, app.evening ? 0.22 : 0);
    return;
  }
  aboard(v);
  if (players.length > 1) {
    if (app.mode === 'walk') {
      park.prepareView(v.p?.guest ?? null);
      // Pendant qu'on se change, l'autre ne se met pas devant le miroir.
      for (const o of players) o.walk.hero.group.visible = !o.guest.riding && !o.walk.away && !o.walk.deguise && !(wardrobe.open && o !== dresser) && !fete?.cine.aloft;
    }
    // Sa propre pastille ne sert à rien sur sa propre image.
    marks.forEach((mark, n) => (mark.visible = app.mode === 'walk' && !wardrobe.open && !app.cachette && !(views.length > 1 && (v.p?.n === n + 1 || croix.defis.alone(players[n])))));
    if (views.length > 1) sky(v);
  } else if (app.mode === 'walk') {
    // Seul aussi : à bord, on ne voit pas son propre corps (la caméra serait dans sa tête).
    park.prepareView(park.guests[0]);
  }
  waterUniforms.dusk.value = app.dusk;
  show.before(camera, v.rect.h * pixelRatio, i === 0);
  const halo = 0.14 + app.dusk * 0.3 - (app.night ?? 0) * 0.14; // les bouquets restent nets
  // Dans les maisons qui font peur, le jour s'éteint pour celui qui y est, et les éclairs le rallument.
  const dark = app.mode === 'walk' ? park.gloom(v.p?.guest ?? park.guests[0]) : 0;
  // La pénombre est gardée par la caméra : les vues, elles, sont refaites à chaque image.
  const gloom = (v.cam.gloom = (v.cam.gloom ?? 0) + (dark - (v.cam.gloom ?? 0)) * 0.14);
  const lit = gloom > 0.02 ? atmosphere.darken(gloom * (1 - 0.7 * park.lightning)) : null;
  // Il ne neige ni ne pleut à l'intérieur, et pas davantage entre les étoiles.
  const falling = lit ? [ensemble?.saisons.points, show.weather.rain.object, show.weather.flakes.object].filter((o) => o?.visible) : [];
  for (const o of falling) o.visible = false;
  present(v, scene, lit ? 0.4 : app.dusk > 0.3 || fireworks.active ? halo : 0);
  for (const o of falling) o.visible = true;
  lit?.();
}

// Directement à l'écran si rien n'est à ajouter ; sinon par la chaîne : halo puis retouche d'image.
function present(v, what, halo) {
  const retouched = show.dress(v.camera, v.cam.target, { paint: app.paint, mode: app.mode, light: lightness === 0 });
  bloom.enabled = bloomAllowed && halo > 0;
  renderPass.scene = what;
  if (bloom.enabled || retouched) {
    if (bloom.enabled) bloom.strength = halo;
    composer.render();
  } else renderer.render(what, v.camera);
}

// En bateau, dans la vue « Dans le bateau », on ne dessine pas celui qui regarde.
function aboard(v) {
  if (app.mode !== 'balade') return;
  // À la proue, on est devant tout le monde : il n'y a personne à cacher.
  const inside = viewOf(v.p ?? players[0]) === 'barque';
  // À deux, on ne cache que soi, et seulement quand l'image est la sienne.
  const own = (n) => inside && (players.length === 1 || v.p?.n === n);
  rider.group.visible = !own(1);
  rider2.group.visible = Boolean(players[1]) && !own(2);
  companion.group.visible = true;
}

function setDetail(on) {
  scene.traverse((o) => { if (o.userData.detail) o.visible = on; });
}
function arenaShadows(size) {
  if (!arena.sun || arena.sun.shadow.mapSize.x === size) return;
  arena.sun.shadow.mapSize.set(size, size);
  arena.sun.shadow.map?.dispose();
  arena.sun.shadow.map = null;
}
function lighten() {
  if (pixelRatio > 1) pixelRatio = 1;
  else if (lightness === 0) bloomAllowed = false, lightness = 1;
  else if (lightness === 1) {
    atmosphere.shadows(0.5);
    lightness = 2;
  } else if (lightness === 2) {
    setDetail(false);
    arenaShadows(1024);
    lightness = 3;
  } else if (lightness === 3) pixelRatio = 0.75, lightness = 4;
  if (ensemble) ensemble.light = lightness >= 3;
  resize();
}

function applyQuality() {
  const wanted = QUALITIES[comfort.quality] ? comfort.quality : 'auto';
  if (wanted === quality) return;
  quality = wanted;
  const [ratio, halo, shadow, detail] = QUALITIES[wanted];
  pixelRatio = ratio;
  bloomAllowed = halo;
  atmosphere.shadows(shadow);
  arenaShadows(shadow < 1 ? 1024 : 2048);
  setDetail(detail);
  lightness = wanted === 'legere' ? 3 : 0;
  slow = frames = 0;
  if (ensemble) ensemble.light = lightness >= 3;
  resize();
}

let last = performance.now();
let manual = false;
function loop(now) {
  requestAnimationFrame(loop);
  if (manual) return;
  // Après un rechargement, le navigateur peut dater une image d'avant la précédente : jamais de temps négatif.
  const raw = Math.max(0, (now - last) / 1000);
  last = now;
  const dt = Math.min(raw, 0.05);
  update(dt);
  render();
  // Si l'appareil peine, on allège l'image plutôt que de laisser saccader.
  mesure.frame(raw);
  warm += raw;
  if (warm > 4 && raw < 0.5) {
    frames++;
    slow += raw;
    if (frames === 90) {
      if (slow / frames > 1 / 34 && quality === 'auto') lighten();
      frames = 0;
      slow = 0;
    }
  }
}

// ---------- 240. Reprendre à l'endroit exact où l'on s'est arrêté ----------
function saveSpot() {
  const mode = app.mode;
  if (mode === 'menu' || app.loading || !confort) return;
  const data = { mode };
  if (mode === 'walk') {
    // Sur un manège, en pleine figure ou en excursion, on garde la dernière place sûre.
    if (me.riding || walk.stance || walk.hero.fall || walk.tether || walk.mate || fete.cine.kind || inPlaine(walk.pos) || (walk.course && walk.course !== courses)) return;
    const round = (v) => Math.round(v * 100) / 100;
    data.walk = { x: round(walk.pos.x), y: round(walk.pos.y), z: round(walk.pos.z), facing: round(walk.facing), yaw: round(walk.camYaw), pitch: round(walk.camPitch), travel: walk.ashore ?? walk.hero.id, course: walk.course === courses };
  } else if (mode === 'coaster') {
    if (!voyages.world) return;
    data.ride = app.ride;
    data.s = Math.round(voyages.world.s);
  } else if (mode === 'balade') {
    data.river = app.river;
    if (app.river && cruises.world) data.u = cruises.world.u;
  } else if (mode === 'domino') data.show = arena.index;
  else if (mode === 'stands') data.stand = stands.index;
  store('reprise', JSON.stringify(data));
}
function readSpot() {
  try { return JSON.parse(recall('reprise')); } catch { return null; }
}
function showResume() {
  const d = readSpot(), button = $('resume');
  button.hidden = !d;
  if (!d) return;
  const names = {
    walk: () => (d.walk.course ? 'le parc des pistes' : 'la promenade'),
    coaster: () => RIDES[d.ride]?.name,
    balade: () => RIVERS[d.river]?.name ?? 'la balade',
    domino: () => 'les dominos',
    stands: () => 'la fête foraine',
  };
  button.textContent = `Reprendre : ${names[d.mode]?.() ?? 'où vous étiez'}`;
  menuPick = button; // 272 : d’une seule pression, on reprend où l’on en était
}
function resume() {
  const d = readSpot();
  if (!d) return;
  sound.unlock();
  app.rideFrom = null;
  if (d.mode === 'coaster') {
    resumeAt = { ride: d.ride, s: d.s };
    app.ride = d.ride;
  } else if (d.mode === 'balade') {
    resumeAt = { river: d.river, u: d.u };
    app.river = d.river;
  } else if (d.mode === 'domino') arena.index = d.show;
  else if (d.mode === 'stands') stands.index = d.stand;
  setMode(d.mode);
  if (d.mode !== 'walk') return;
  if (aside()) ensemble.backToPark(0, 7);
  const at = d.walk;
  if (at.course !== (walk.course === courses)) travelTo(at.course);
  setTravel(at.travel);
  walk.pos.set(at.x, at.y, at.z);
  walk.vel.set(0, 0, 0);
  walk.speed = walk.vy = 0;
  walk.facing = at.facing;
  walk.camYaw = at.yaw;
  walk.camPitch = at.pitch;
  camState.snap = true;
}
$('resume').addEventListener('click', resume);
window.addEventListener('pagehide', () => saveSpot());
document.addEventListener('visibilitychange', () => { if (document.hidden) saveSpot(); });

// ---------- Démarrage (et reprise après une mise à jour de la page) ----------
function start(data = {}) {
  setStyle(data.style ?? recall('style2') ?? 'real');
  // Les étoiles et les ballons reviennent déjà avec la sauvegarde des aventures : on ne les efface pas.
  walk.popped = Math.max(walk.popped, data.popped ?? 0);
  updateCounters();
  if (data.evening) $('evening').click();
  writeHelp();
  if (sound.muted !== Boolean(data.muted)) $('mute').click();
  setMusic(data.music ?? recall('music') !== 'off');
  if (data.word) {
    arena.word = data.word;
    $('word').value = data.word;
  }
  arena.index = data.show ?? 0;
  setRide(data.ride ?? 0);
  setCoasterView(data.view ?? 'bord');
  setRideSpeed(data.rideSpeed ?? recall('rideSpeed') ?? 1);
  setBoatSpeed(recall('boatSpeed') ?? 1);
  app.river = Math.min(RIVERS.length - 1, Math.max(0, Math.floor(Number(recall('river')) || 0)));
  setTravel(data.travel ?? recall('travel') ?? 'walk');
  setChain(Boolean(data.chain));
  press('boat-pick', app.baladeView);
  setMode(data.mode ?? 'menu');
  showResume();
  updateCounters();
  update(0.016);
  render();
  $('loading').hidden = true;
  mesure.loaded();
  requestAnimationFrame(loop);
  // 276. Qui a déjà joué découvre ce qui a changé ; 274. les statistiques ne partent qu'avec son accord.
  ensemble.compte.announce();
}
window.claude?.hot?.snapshot?.(() => ({ mode: app.mode, style: app.paint ? 'paint' : settings.style, ride: app.ride, view: app.coasterView, rideSpeed: app.rideSpeed, chain: app.chain, travel: walk.ashore ?? walk.hero.id, evening: app.evening, muted: sound.muted, popped: walk.popped, music: music.on, show: arena.index, word: arena.word }));

// Accès pour les essais automatiques et les captures.
window.__parc = {
  show, setModel, world, app, walk, park, everyone, useSpot, players, joinSecond, leaveSecond, screen2, gamepad2, camera2,
  get envie() { return envie; },
  get plus() { return plus; },
  get ensemble() { return ensemble; },
  get fete() { return fete; },
  get gestes() { return gestes; },
  get confort() { return confort; }, get guide() { return guide; }, get carnet() { return carnet; }, rejoin, saveSpot, reprendre: resume,
  get views() { return views; }, get meet() { return meet; }, get turn() { return turn; },
  voyages, hub, courses, travelTo, focus, balade, cruises, rider, openRiver, setBoatView, stands, wardrobe, fireworks, renderer, scene, camera, gamepad, padScreen, arena, panel, music, sound, fov: () => camera.fov, setMode, setStyle, setRide, setCoasterView, setRideSpeed, setBoatSpeed, setTravel, toggleBig, setDominoView, setDominoSpeed, goBack,
  // Les essais construisent les voyages sans attendre l'image suivante.
  set immediate(on) { manual = on; },
  advance(seconds, step = 1 / 30) {
    manual = true;
    for (let t = 0; t < seconds; t += step) update(step);
  },
  shot() { camState.snap = true; update(0.001); render(); },
  resume() { manual = false; last = performance.now(); },
};

if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
