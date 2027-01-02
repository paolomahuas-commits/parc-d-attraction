// L'expérience à bord, commune à tous les manèges (propositions 86 à 96 et 99) : voisins qui réagissent,
// harnais, forain et sa cabine, mini-jeu d'attente, photo et mesure des sensations, spectacle de
// lumière, réglages au choix, invitation d'un visiteur.
import { THREE, mat, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Visitor } from '../park/crowd.js';
import { glow, cloth, cone, ball, ring } from '../park/kit.js';
import { paint, box, cyl, put, group, bake, gold, dark, neighbours, announce, jingle, ease, pick } from './outils.js';
import { sample, frame } from '../track.js';
import { Bord, newWait, stepWait, pressWait } from './bord.js';

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const HARNESS = ['grand', 'faucon', 'pirate', 'chute', 'chaises', 'pieuvre', 'mine', 'catapulte', 'etoiles'];
const INTENSITY = { speed: [0, 0, 1, 3, 4], rate: [0.4, 0.6, 1.1, 2.4, 3.4], size: { pirate: [0, 1, 2, 3, 4], chaises: [0, 1, 2, 4, 5], pieuvre: [0, 1, 2, 3, 4], chute: [0, 0, 2, 4, 5], toboggan: [0, 0, 2, 3, 4] } };
const MUSIC = [['du manège', null], ['carrousel', 'carrousel'], ['valse musette', 'musette'], ['turbo', 'turbo'], ['comptine', 'comptine'], ['envol', 'envol'], ['marins', 'marins']];
const COLOURS = [['d’origine', null], ['arc-en-ciel', 'all'], ['rose', '#ff4f9a'], ['bleu', '#3ee8ff'], ['vert', '#5aff9a'], ['or', '#ffd23f']];
const RAINBOW = ['#ff4f6a', '#ffb02a', '#fff06a', '#5aff9a', '#3ee8ff', '#b07cff'];
const LEVELS = [['arrêt', 0], ['au ralenti', 0.5], ['normale', 1.1], ['rapide', 2.2], ['à fond', 4]];
const HOSTABLE = ['roue', 'fleurs', 'petite', 'lucioles', 'nuages', 'titan', 'carrousel', 'chaises', 'tasses', 'pirate', 'autos', 'chute', 'pieuvre', 'mine', 'grand', 'faucon', 'rafting', 'chenille'];
const RIDE_SIZES = [['mini', 0.55], ['petite', 0.75], ['normale', 1], ['grande', 1.25], ['géante', 1.5]];
// De 5 à 200 mètres, avec la taille d'origine à sa place dans la liste : [nom, facteur].
const metres = (span) => {
  const own = Math.round(span);
  return [...[5, 10, 20, 50, 100, 200].filter((m) => Math.abs(m - own) > own * 0.15), own]
    .sort((a, b) => a - b).map((m) => (m === own ? [`${m} m (normale)`, 1] : [`${m} m`, m / span]));
};
const STAR_STEPS = [10, 25, 50, 100, 200, 400, 800];
const view = new THREE.Vector3(), toStar = new THREE.Vector3();
let skins = null;
function starSkins() {
  return (skins ??= ['#ffe27a', '#ff8ad0'].map((color) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const g = canvas.getContext('2d');
    const halo = g.createRadialGradient(64, 64, 6, 64, 64, 63);
    halo.addColorStop(0, `${color}cc`);
    halo.addColorStop(1, `${color}00`);
    g.fillStyle = halo;
    g.fillRect(0, 0, 128, 128);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 19 : 43;
      g[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    g.closePath();
    g.fillStyle = color;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    g.lineJoin = 'round';
    g.fill();
    g.stroke();
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }));
}
const CALLS = [
  'Attention au départ, accrochez-vous bien !',
  'En voiture ! Les bras en l’air pour les plus braves !',
  'C’est parti mon kiki, et que ça tourne !',
  'Mesdames et messieurs, dernier appel avant le grand frisson !',
  'Tenez vos chapeaux, on démarre !',
];

// Autant de tours que l'on veut, sans repasser par la gare.
const ROUNDS = [1, 2, 3, 5, 10, 1e6];

export class Experience {
  constructor(ctx, rides) {
    this.ctx = ctx;
    this.rides = rides;
    this.aboard = new Map(); // joueur → ce qu'il vit en ce moment
    this.hosting = new Map(); // joueur → manège dont il tient la cabine
    this.booths = new Map();
    this.shows = new Map();
    this.buddy = null;
    this.invites = [];
    this.laughed = 0;
    let stored = {};
    try { stored = JSON.parse(ctx.recall('frissons') ?? '{}'); } catch { stored = {}; }
    this.bord = new Bord(ctx);
    this.records = stored;
    for (const ride of rides) this.addOptions(ride);
  }

  // ---------- Les réglages communs, rangés dans le panneau du manège ----------
  addOptions(ride) {
    const own = (ride.options ??= []);
    const ctx = this.ctx;
    // La taille, la longueur et la hauteur, pour les manèges qui s'y prêtent.
    if (ride.resize) {
      // Un manège entier se choisit en mètres, de 5 à 200 ; des wagons ou une bouée, du petit au géant.
      const sizes = ride.span ? metres(ride.span) : ride.sizes ?? RIDE_SIZES;
      const usual = sizes.findIndex((s) => s[1] === 1);
      own.push({ id: 'taille', title: ride.sizeTitle ?? 'Taille du manège', names: sizes.map((s) => s[0]), at: usual, usual, set: (i, guest) => this.resize(guest.base, sizes[i][1]) });
    }
    if (ride.courses) own.push({ id: 'parcours', title: 'Taille du parcours', names: ride.courses, at: 0, usual: 0, set: (i, guest) => {
      guest.base.lengthen(i + 1);
      if (i && ride.figures) ctx.events.say(ride, `${i} figure${i > 1 ? 's' : ''} de plus, et une montée bien plus haute !`);
    } });
    if (ride.figures) own.push({ id: 'figures', title: 'Figures en plus', names: ride.figures, at: 0, usual: 0, set: (i, guest) => {
      guest.base.figure(i);
      // Sur le petit parcours, il n'y a pas de figure en plus : on l'agrandit d'un cran.
      const size = own.find((o) => o.id === 'parcours');
      if (i && !size.at) size.set((size.at = 1), guest);
    } });
    if (ride.rounds) own.push({ id: 'tours', title: ride.roundTitle ?? 'Nombre de tours', names: ROUNDS.map((n) => (n > 99 ? 'sans fin' : `${n} ${(ride.roundWord ?? 'tour') + (n > 1 ? 's' : '')}`)), at: 0, usual: 0, set: (i, guest) => {
      guest.base.rounds(ROUNDS[i]);
      ctx.events.say(ride, ROUNDS[i] > 99 ? 'Sans fin : descendez quand vous voulez.' : ROUNDS[i] > 1 ? `${ROUNDS[i]} à la suite, sans s’arrêter.` : 'Un seul, puis on s’arrête.');
    } });
    if (ride.stretch) {
      const P = ride.track.P, floor = P[0].y;
      const tall = P.reduce((top, p) => Math.max(top, p.y), floor) - floor;
      const heights = metres(Math.max(1, tall)), usual = heights.findIndex((h) => h[1] === 1);
      own.push({ id: 'relief', title: 'Hauteur du circuit', names: heights.map((h) => h[0]), at: usual, usual, set: (i, guest) => guest.base.stretch(heights[i][1]) });
    }
    if (!ride.noStars) own.push({ id: 'etoiles', title: 'Étoiles à attraper', names: ['oui', 'non', 'en pluie', 'géantes', 'arc-en-ciel'], at: 0, set() {} });
    own.push({
      id: 'intensite', title: 'Intensité', names: ['tranquille', 'famille', 'sensations', 'extrême', 'vertigineuse'], at: 2,
      set: (i, guest) => {
        const base = guest.base;
        base.speedAt = INTENSITY.speed[i];
        base.rate = INTENSITY.rate[i];
        const sizes = INTENSITY.size[base.id];
        if (sizes && base.size) {
          base.size.at = sizes[i];
          base.size.set?.(sizes[i]);
          applyStyle(ctx.root.parent);
        }
        ctx.events.say(base, ['Tout doucement : on admire le paysage.', 'Tout en douceur, pour toute la famille.', 'Voilà des sensations !', 'Extrême : accrochez-vous !', 'Vertigineux : bonne chance !'][i]);
      },
    });
    own.push(...this.bord.options(ride));
    own.push({ id: 'musique', title: 'Musique', names: MUSIC.map((m) => m[0]), at: 0, set: (i, guest) => (guest.base.music = MUSIC[i][1]) });
    own.push({ id: 'couleur', title: 'Couleur des lumières', names: COLOURS.map((c) => c[0]), at: 0, set: (i, guest) => this.light(guest.base, { colour: COLOURS[i][1] }) });
    own.push({ id: 'spectacle', title: 'Spectacle de nuit', names: ['non', 'faisceaux', 'feux d’artifice', 'lucioles', 'grand spectacle'], at: 0, set: (i, guest) => this.light(guest.base, { night: i > 0, style: i }) });
  }

  resize(ride, k) {
    if ((ride.scale ?? 1) === k) return;
    ride.resize(k);
    ride.scale = k;
    for (const g of this.guests) {
      if (g.base !== ride) continue;
      g.cut = true; // la caméra saute avec le manège, sans traverser le pays
      if (g.rider.own) g.rider.group.scale.setScalar(g.rider.own / k);
    }
    applyStyle(this.ctx.root.parent);
  }

  // ---------- Couleurs et spectacle ----------
  light(ride, change) {
    let show = this.shows.get(ride);
    if (!show) {
      const centre = new THREE.Vector3();
      if (ride.centre) centre.copy(ride.centre);
      else ride.seat.getWorldPosition(centre);
      const root = group(this.ctx.moving, centre.x, 0, centre.z);
      const radius = Math.min(14, (ride.distance ?? 9) * 0.85);
      const beamGeo = new THREE.ConeGeometry(1.7, 24, 18, 1, true).rotateX(Math.PI).translate(0, 12, 0);
      const beams = Array.from({ length: 6 }, (_, i) => {
        const pivot = group(root, Math.cos((i / 6) * Math.PI * 2) * radius, 0.3, Math.sin((i / 6) * Math.PI * 2) * radius);
        const material = new THREE.MeshBasicMaterial({ color: RAINBOW[i], transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
        const cone_ = new THREE.Mesh(beamGeo, material);
        pivot.add(cone_);
        return { pivot, material };
      });
      const sparkGeo = new THREE.SphereGeometry(0.16, 8, 6);
      const sparks = Array.from({ length: 48 }, (_, i) => {
        const material = new THREE.MeshBasicMaterial({ color: RAINBOW[i % 6], toneMapped: false });
        const m = new THREE.Mesh(sparkGeo, material);
        root.add(m);
        return { m, material, k: i / 48 };
      });
      show = { root, beams, sparks, radius, colour: null, night: false };
      this.shows.set(ride, show);
    }
    Object.assign(show, change);
    const paintOf = (i) => (!show.colour || show.colour === 'all' ? RAINBOW[i % 6] : i % 3 === 2 ? '#ffffff' : show.colour);
    show.beams.forEach((b, i) => b.material.color.set(paintOf(i)));
    show.sparks.forEach((s, i) => s.material.color.set(paintOf(i)));
  }

  // ---------- La cabine du forain ----------
  buildBooths(known = []) {
    const ctx = this.ctx;
    const spots = [...known, ...ctx.spots, ...this.rides.map((r) => ({ x: r.spot.x, z: r.spot.z }))];
    // Les passages des wagonnets à hauteur de cabine.
    const rails = [], at = frame();
    for (const ride of this.rides) {
      const track = ride.track;
      if (!track?.length) continue;
      for (let s = 0; s <= track.length; s += 0.7) {
        sample(track, s, at);
        if (at.p.y < 4) rails.push({ x: at.p.x, z: at.p.z });
      }
    }
    for (const ride of this.rides) {
      const { x, z } = ride.spot;
      const c = ride.centre ?? tmp.set(0, 0, 0);
      const out = Math.atan2(x - c.x, z - c.z);
      let place = null;
      for (const [turn, far] of [[1.57, 3.4], [-1.57, 3.4], [1.2, 4.4], [-1.2, 4.4], [2.2, 4], [-2.2, 4], [0.6, 5], [-0.6, 5], [1.57, 5.6], [-1.57, 5.6], [2.6, 5], [-2.6, 5], [0, 5.5], [3.14, 5.5]]) {
        const px = x + Math.sin(out + turn) * far, pz = z + Math.cos(out + turn) * far;
        // Jamais sur une voie : on ne traverse pas la cabine en manège.
        if (ctx.free(px, pz, 1.1) && !spots.some((s) => Math.hypot(s.x - px, s.z - pz) < 2.6) && !rails.some((p) => Math.hypot(p.x - px, p.z - pz) < 2.2)) {
          place = [px, pz];
          break;
        }
      }
      if (!place) continue;
      const [px, pz] = place;
      const facing = Math.atan2(x - px, z - pz);
      const g = group(ctx.still, px, 0, pz, facing);
      put(g, box(1.5, 1.05, 1.1, 0.06), cloth('#e2475f', '#fff4e4', 8), [0, 0.53, 0.1]);
      put(g, box(1.7, 0.1, 1.3, 0.03), gold(), [0, 1.1, 0.1]);
      for (const sx of [-0.72, 0.72]) for (const sz of [-0.45, 0.65]) put(g, cyl(0.045, 0.045, 1.5, 8), dark(), [sx, 1.85, sz]);
      put(g, new THREE.ConeGeometry(1.35, 0.8, 8), cloth('#7c5cd6', '#fff4e4', 8), [0, 3, 0.1]);
      put(g, ball(0.14), glow('#ffd23f', 1.4, 2.8), [0, 3.5, 0.1]);
      // Le micro sur le comptoir.
      put(g, cyl(0.02, 0.02, 0.35, 6), dark(), [0.35, 1.32, 0.55], [0.4, 0, 0]);
      put(g, ball(0.07), dark(), [0.35, 1.5, 0.62]);
      const keeper = new Visitor(ctx.moving, { scale: 1.02 });
      keeper.group.position.set(px - Math.sin(facing) * 0.15, 0.22, pz - Math.cos(facing) * 0.15);
      keeper.group.rotation.y = facing;
      this.booths.set(ride, { x: px, z: pz, facing, keeper, wave: 0, head: new THREE.Vector3(px, 2.7, pz) });
      ctx.solids.push({ x: px, z: pz, r: 0.95, tall: 3.4 });
      if (HOSTABLE.includes(ride.id)) {
        const behind = { x: px - Math.sin(facing) * 1.7, z: pz - Math.cos(facing) * 1.7 };
        const spot = {
          kind: 'use', verb: 'Tenir la cabine', label: `Forain : ${ride.name}`, x: behind.x, z: behind.z, r: 1.1,
          use: (who) => this.host(who, ride, spot),
        };
        if (ctx.free(behind.x, behind.z, 0.4)) ctx.spots.push(spot);
      }
    }
  }

  call(ride, text) {
    const booth = this.booths.get(ride);
    if (booth) booth.wave = 3;
    jingle();
    const spoken = announce(text);
    this.ctx.events.say(booth ? { at: booth.head, h: 0 } : ride, text, spoken);
  }

  // Tenir la cabine : chaque appui sur A change l'allure du manège, pour les autres.
  host(guest, ride, spot) {
    if (this.guests.some((g) => g.base === ride)) return;
    let job = this.hosting.get(guest);
    if (!job || job.ride !== ride) {
      job = { ride, spot, level: 2 };
      this.hosting.set(guest, job);
      this.call(ride, `Vous voilà forain ! ${ride.name} : appuyez encore sur A pour changer l’allure.`);
    } else {
      job.level = (job.level + 1) % LEVELS.length;
      const [name, rate] = LEVELS[job.level];
      sound.tone(200 + rate * 160, 0.3, { type: 'square', gain: 0.07 });
      this.call(ride, job.level ? `Allure ${name} !` : 'On freine, tout le monde descend !');
    }
    spot.label = `Allure : ${LEVELS[job.level][0]}`;
    spot.verb = 'Changer l’allure';
  }

  get guests() { return this.ctx.guests(); }

  // Les manèges tenus par un forain tournent comme s'ils étaient occupés.
  occupy(on) {
    for (const [guest, job] of this.hosting) {
      const { x, z } = job.spot;
      if (guest.riding || Math.hypot(guest.walk.pos.x - x, guest.walk.pos.z - z) > 5 || !this.guests.includes(guest)) {
        this.hosting.delete(guest);
        job.spot.label = `Forain : ${job.ride.name}`;
        job.spot.verb = 'Tenir la cabine';
        job.ride.speedAt = 1;
        job.ride.rate = 1;
        continue;
      }
      if (on.has(job.ride)) continue;
      job.ride.rate = LEVELS[job.level][1];
      on.set(job.ride, { main: null, duo: null, boost: false, host: true });
    }
  }

  // ---------- Inviter un visiteur ----------
  buildInvites(park) {
    this.park = park;
    for (let i = 0; i < 2; i++) {
      const spot = { kind: 'use', verb: 'Inviter', label: 'Proposer à ce visiteur de vous accompagner', x: 0, z: -9999, r: 0, last: true, use: (guest) => this.invite(guest) };
      this.invites.push(spot);
      this.ctx.spots.push(spot);
    }
  }

  invite(guest) {
    if (this.buddy) return;
    const friend = new Visitor(this.ctx.moving, { scale: 1.02 });
    friend.group.position.set(guest.walk.pos.x + 1, 0, guest.walk.pos.z + 1);
    this.buddy = { friend, guest, rode: false, hidden: null, car: null, t: 0 };
    sound.star();
    this.ctx.events.toast('Ce visiteur vous suit. Montez sur un manège ou prenez la voiture : il s’assoit à côté de vous.');
    this.ctx.events.say({ at: friend.group.position, h: 2.2 }, pick(['Avec plaisir !', 'Oh oui, je viens !', 'D’accord, je vous suis !']));
  }

  followBuddy(dt, time) {
    const b = this.buddy;
    if (!b) return;
    const { friend, guest } = b;
    const walk = guest.walk;
    const g = friend.group;
    if (!this.guests.includes(guest)) return this.dismiss();
    // En voiture : il monte à la place du passager, sauf si le second joueur la prend.
    const taken = this.guests.some((o) => o.walk.mate === walk);
    const drives = !guest.riding && walk.hero.id === 'auto' && !walk.mate && !taken;
    if (drives) {
      if (!b.car) {
        b.car = walk;
        walk.hero.group.add(g);
        g.position.set(-0.27, -0.1, -0.32);
        g.rotation.set(0, 0, 0);
        friend.legs.forEach((leg) => (leg.rotation.x = -1.45));
        friend.arms.forEach((arm) => (arm.rotation.x = -0.5));
        this.ctx.events.say({ at: walk.pos, h: 2.4 }, 'En voiture ! C’est parti.');
      }
      // La caisse s'élargit : le conducteur à gauche, l'invité à droite.
      walk.hero.place = 'driver';
      b.t = 0;
      return;
    }
    if (b.car) this.stepOut(b);
    if (guest.riding) {
      if (!b.rode) {
        b.rode = true;
        // Il prend la place du voisin s'il y en a un, sinon juste à côté.
        const seat = guest.riding.seat;
        seat.updateWorldMatrix(true, false);
        seat.getWorldPosition(tmp);
        const near = neighbours.find((v) => v.group.visible && v.group.getWorldPosition(tmp2).distanceTo(tmp) < 1.3);
        if (near) {
          near.group.visible = false;
          b.hidden = near;
          near.group.parent.add(g);
          g.position.copy(near.group.position);
          g.rotation.copy(near.group.rotation);
        } else {
          seat.add(g);
          g.position.set(0.62, -0.26, 0);
          g.rotation.set(0, 0, 0);
        }
        friend.legs.forEach((leg) => (leg.rotation.x = -1.45));
      }
      return;
    }
    if (b.rode) {
      this.ctx.events.say({ at: walk.pos, h: 2.4 }, 'C’était génial, merci ! À bientôt.');
      return this.dismiss();
    }
    b.t += dt;
    const tx = walk.pos.x - Math.sin(walk.facing) * 1.15, tz = walk.pos.z - Math.cos(walk.facing) * 1.15;
    const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
    const step = Math.min(d, Math.max(0, d - 0.15) * 3 * dt + (d > 6 ? d : 0));
    if (d > 0.001) (g.position.x += (dx / d) * step), (g.position.z += (dz / d) * step);
    g.position.y = walk.pos.y;
    if (d > 0.4) g.rotation.y = Math.atan2(dx, dz);
    const swing = d > 0.3 ? Math.sin(time * 9) * 0.6 : 0;
    friend.legs.forEach((leg, i) => (leg.rotation.x = i ? swing : -swing));
    if (b.t > 180) this.dismiss();
  }

  // Il descend de voiture et reprend sa marche à côté.
  stepOut(b) {
    const walk = b.car, { friend } = b;
    b.car = null;
    if (!this.guests.some((o) => o.walk.mate === walk) && walk.hero.place === 'driver') walk.hero.place = null;
    this.ctx.moving.add(friend.group);
    friend.group.position.set(walk.pos.x + Math.cos(walk.facing) * 1.4, walk.pos.y, walk.pos.z - Math.sin(walk.facing) * 1.4);
    friend.legs.forEach((leg) => (leg.rotation.x = 0));
    friend.arms.forEach((arm) => (arm.rotation.x = 0));
  }

  dismiss() {
    const b = this.buddy;
    if (!b) return;
    if (b.car) this.stepOut(b);
    b.friend.group.removeFromParent();
    if (b.hidden) b.hidden.group.visible = true;
    this.buddy = null;
  }

  // ---------- Le harnais ----------
  harness(seat) {
    const g = new THREE.Group();
    g.position.set(0, 1.3, -0.25);
    const pad = paint('#ffc531', { rough: 0.6 });
    for (const x of [-0.2, 0.2]) {
      const curve = new THREE.CatmullRomCurve3([[x, 0, 0], [x, -0.08, 0.27], [x, -0.34, 0.45], [x * 0.7, -0.62, 0.48]].map((p) => new THREE.Vector3(...p)));
      put(g, new THREE.TubeGeometry(curve, 24, 0.055, 8), pad, [0, 0, 0]);
    }
    put(g, box(0.34, 0.12, 0.1, 0.04), dark(), [0, -0.62, 0.49]);
    g.rotation.x = -2.1;
    seat.add(g);
    applyStyle(g);
    return g;
  }

  // ---------- Le début et la fin d'un tour ----------
  start(guest) {
    const ride = guest.riding, base = guest.base;
    const state = { ride, base, t: 0, maxSpeed: 0, maxG: 1, maxH: 0, air: 0, best: 0, shot: 0, photo: null, speed: 0, g: 1, h: 0, last: null, vel: new THREE.Vector3(), harness: null, closing: 0, game: null };
    this.aboard.set(guest, state);
    if (base.rest) return;
    if (HARNESS.includes(base.id)) state.harness = this.harness(ride.seat);
    const together = this.guests.some((g) => g !== guest && g.base === base);
    if (!together) {
      this.call(base, `${base.name}. ${pick(CALLS)}`);
      // Un petit jeu d'adresse en attendant le départ.
      if (base.starts && !base.waiting) {
        state.game = newWait(base);
        base.waiting = Boolean(state.game);
      }
    }
    for (const option of base.options ?? []) if (option.id === 'intensite') option.at = 2;
  }

  end(guest, state) {
    this.aboard.delete(guest);
    this.bord.close(guest);
    state.harness?.removeFromParent();
    const base = state.base;
    if (base.rest) return;
    if (state.game) base.waiting = false;
    for (const star of state.sky?.stars ?? []) star.sprite.removeFromParent();
    // Le dernier passager descendu, le manège reprend sa taille et son tracé d'origine.
    if (!this.guests.some((g) => g.base === base)) {
      for (const option of base.options ?? []) {
        if (option.usual === undefined || option.at === option.usual) continue;
        option.at = option.usual;
        option.set(option.usual, { base });
      }
    }
    const show = this.shows.get(base);
    if (show && !this.guests.some((g) => g.base === base)) {
      for (const option of base.options) if (option.id === 'spectacle' || option.id === 'couleur') option.at = 0;
      this.light(base, { colour: null, night: false });
      this.ctx.mood(null);
    }
    if (this.buddy?.hidden && this.buddy.guest === guest) {
      this.buddy.hidden.group.visible = true;
      this.buddy.hidden = null;
    }
    this.bord.farewell(guest);
    if (state.t < 9) return;
    const score = Math.round(Math.min(100, state.maxSpeed * 1.7 + (state.maxG - 1) * 15 + Math.min(42, state.maxH * 0.5) + Math.min(12, state.air * 4) + 6));
    const stars = Math.max(1, Math.min(5, Math.ceil(score / 20)));
    // 16. Le carnet de sensations : le meilleur de chaque mesure, et le nombre de tours.
    const old = this.records[base.id] ?? {}, before = old.score ?? 0;
    const top = (key, value) => Math.max(old[key] ?? 0, value);
    this.records[base.id] = {
      name: base.name, score: Math.max(before, score), speed: top('speed', Math.round(state.maxSpeed * 3.6)), height: top('height', Math.round(state.maxH)),
      g: top('g', Math.round(state.maxG * 10) / 10), tours: (old.tours ?? 0) + 1,
    };
    this.ctx.store('frissons', JSON.stringify(this.records));
    for (const shot of state.shots ?? []) if (shot !== state.photo) this.ctx.events.keep({ name: base.name, photo: shot, stars });
    this.ctx.events.souvenir(guest, {
      name: base.name, photo: state.photo, score, stars, record: score > before && before > 0,
      speed: Math.round(state.maxSpeed * 3.6), g: state.maxG, height: Math.round(state.maxH), time: state.t,
    });
  }

  // Le classement personnel, du plus frissonnant au plus sage.
  carnet() {
    return this.rides.filter((r) => !r.rest).map((r) => ({ id: r.id, tours: 0, ...this.records[r.id], name: r.name }));
  }
  ranking() {
    return Object.values(this.records).sort((a, b) => b.score - a.score).map((r) => ({ name: r.name, note: `${'★'.repeat(Math.max(1, Math.ceil(r.score / 20)))}  ${r.score}` }));
  }

  // Le bouton A pendant le mini-jeu : on arrête le curseur, puis on part.
  press(guest) {
    if (this.bord.holding(guest)) return this.bord.shutter(guest);
    const state = this.aboard.get(guest);
    const game = state?.game;
    if (!game) return false;
    const done = pressWait(game);
    if (!done) return true;
    this.settle(guest, state, done);
    return true;
  }

  // Le jeu d'attente est fini : les points, le mot du forain, et l'on part.
  settle(guest, state, { points, text }) {
    guest.walk.score += points;
    if (points) sound.star();
    else if (text) sound.boing();
    if (text) this.ctx.events.say(state.base, text);
    state.game = null;
    state.base.waiting = false;
  }

  // Des étoiles flottent autour du passager : on en garde une au centre de la vue pour l'attraper.
  catchStars(dt, time, guest, state, seatAt) {
    const off = state.base.noStars || state.base.options?.find((o) => o.id === 'etoiles')?.at === 1;
    if (!state.sky) {
      const maps = starSkins();
      state.sky = {
        caught: 0,
        stars: [0, 1, 2, 3, 4].map((n) => {
          const material = new THREE.SpriteMaterial({ map: maps[0], transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
          const sprite = new THREE.Sprite(material);
          sprite.renderOrder = 30;
          sprite.visible = false;
          this.ctx.moving.add(sprite);
          return { sprite, offset: new THREE.Vector3(), wait: 3 + n * 1.3, age: 0, dwell: 0, gold: false };
        }),
      };
    }
    const aim = guest.aim;
    const mode = state.base.options?.find((o) => o.id === 'etoiles')?.at ?? 0;
    const count = [2, 0, 5, 1, 3][mode];
    for (const [n, star] of state.sky.stars.entries()) {
      const { sprite } = star;
      if (off || state.game || !aim || n >= count) {
        sprite.visible = false;
        continue;
      }
      view.subVectors(aim.target, aim.pos).normalize();
      if (!sprite.visible) {
        if ((star.wait -= dt) > 0) continue;
        // Jamais droit devant : il faut tourner un peu la tête pour la trouver.
        const yaw = Math.atan2(view.x, view.z) + (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 1.1);
        const far = 4.5 + Math.random() * 3.5;
        star.offset.set(Math.sin(yaw) * far, 0.4 + Math.random() * 2.6, Math.cos(yaw) * far);
        star.gold = mode === 3 || Math.random() < 0.14;
        sprite.material.map = starSkins()[star.gold ? 1 : 0];
        star.age = star.dwell = 0;
        sprite.visible = true;
      }
      star.age += dt;
      sprite.position.copy(seatAt).add(star.offset);
      sprite.position.y += Math.sin(time * 2.4 + star.offset.x) * 0.18;
      const aimed = view.angleTo(toStar.subVectors(sprite.position, aim.pos)) < 0.13;
      star.dwell = aimed ? star.dwell + dt : Math.max(0, star.dwell - dt * 2);
      sprite.scale.setScalar((star.gold ? 1.35 : 1) * (mode === 3 ? 1.8 : 1) * (1.05 + Math.sin(time * 6) * 0.08 + star.dwell * 1.4));
      if (mode === 4) sprite.material.color.setHSL((time * 0.4 + n * 0.33) % 1, 0.85, 0.68);
      else sprite.material.color.setRGB(1, 1, 1);
      sprite.material.rotation = Math.sin(time * 1.7 + star.offset.z) * 0.25 + star.dwell * 5;
      sprite.material.opacity = Math.min(1, star.age * 3, (14 - star.age) * 2);
      if (star.dwell > 0.45) {
        sprite.visible = false;
        star.wait = (1.5 + Math.random() * 2) * (mode === 2 ? 0.3 : 1);
        this.gather(guest, state, star);
      } else if (star.age > 14) {
        sprite.visible = false;
        star.wait = 1;
      }
    }
  }

  gather(guest, state, star) {
    const worth = star.gold ? 5 : 1;
    const before = Number(this.ctx.recall('etoiles-bord') ?? 0);
    const total = before + worth;
    state.sky.caught += worth;
    this.ctx.store('etoiles-bord', String(total));
    guest.walk.score += worth * 50;
    sound.note(12 + (state.sky.caught % 10), 0.16);
    this.ctx.effects.confetti.burst(star.sprite.position, star.gold ? 90 : 36, 3.5, 0.3, star.gold ? '#ff8ad0' : '#ffe27a', 1);
    const step = STAR_STEPS.find((s) => before < s && total >= s);
    if (step) {
      sound.star();
      guest.walk.score += step * 20;
      this.ctx.events.say(state.base, `Palier atteint : ${step} étoiles attrapées à bord !`);
    } else if (star.gold) this.ctx.events.say(state.base, 'Étoile rose : elle en vaut cinq !');
  }

  stats(guest) {
    const s = this.aboard.get(guest);
    return s && !s.base.rest ? s : null;
  }

  // ---------- Chaque image ----------
  update(dt, time) {
    for (const guest of this.guests) {
      const state = this.aboard.get(guest);
      if (state && state.ride !== guest.riding) this.end(guest, state);
      if (guest.riding && !this.aboard.has(guest)) this.start(guest);
    }
    for (const [guest, state] of this.aboard) {
      if (!this.guests.includes(guest)) {
        this.end(guest, state);
        continue;
      }
      this.feel(dt, time, guest, state);
    }

    // Les forains font signe quand ils annoncent.
    for (const booth of this.booths.values()) {
      booth.wave = Math.max(0, booth.wave - dt);
      const arm = booth.keeper.arms[1];
      arm.rotation.set(booth.wave ? -2.7 : -0.2, 0, booth.wave ? 0.3 + Math.sin(time * 9) * 0.3 : 0.1);
    }

    // Les spectacles de lumière.
    let night = false;
    for (const [ride, show] of this.shows) {
      const busy = this.guests.some((g) => g.base === ride);
      show.root.visible = busy && (show.night || Boolean(show.colour));
      if (!show.root.visible) continue;
      night ||= show.night;
      const style = show.style ?? 4;
      show.beams.forEach((b, i) => {
        b.pivot.visible = show.night && (style === 1 || style === 4);
        b.pivot.rotation.set(Math.sin(time * 0.9 + i) * 0.45, 0, Math.cos(time * 0.7 + i * 2) * 0.45);
      });
      show.sparks.forEach((s) => {
        const a = s.k * Math.PI * 2 + time * 0.5;
        const flies = show.night && style === 3; // les lucioles flânent tout autour, à toutes les hauteurs
        const high = !show.night ? 0.5 : flies ? 1 + (s.k * 13 % 1) * 11 + Math.sin(time * 0.8 + s.k * 40) * 1.2 : 1.5 + Math.sin(time * 2 + s.k * 31) * 1.4 + (s.k * 7 % 1) * 6;
        const wide = show.radius * (flies ? 0.55 + (s.k * 5 % 1) * 0.8 + Math.sin(time * 0.6 + s.k * 23) * 0.15 : 1);
        s.m.position.set(Math.cos(a) * wide, high, Math.sin(a) * wide);
        s.m.visible = !(show.night && style === 2);
        s.m.scale.setScalar((0.7 + Math.abs(Math.sin(time * 5 + s.k * 50)) * 0.8) * (flies ? 0.8 : 1));
      });
      if (show.night && (style === 2 || style === 4) && Math.random() < dt * (style === 2 ? 3.2 : 1.4)) this.ctx.effects.confetti.burst(tmp.set(show.root.position.x + (Math.random() - 0.5) * 14, 16 + Math.random() * 8, show.root.position.z + (Math.random() - 0.5) * 14), 90, 7, 0.9, pick(RAINBOW), 0);
    }
    if (night !== this.night) {
      this.night = night;
      this.ctx.mood(night ? { hour: 0.82 } : null);
    }

    // L'invitation suit le groupe de visiteurs près duquel on s'arrête.
    this.invites.forEach((spot, i) => {
      const guest = this.guests[i];
      let scene = null;
      if (guest && !guest.riding && !this.buddy && guest.walk.speed < 0.3 && this.park.folk) {
        const { x, z } = guest.walk.pos;
        scene = this.park.folk.scenes.find((s) => !s.route && Math.hypot(s.x - x, s.z - z) < s.def.r + 0.9);
      }
      spot.r = scene ? 1.2 : 0;
      if (scene) (spot.x = guest.walk.pos.x), (spot.z = guest.walk.pos.z);
      if (spot.mark) spot.mark.visible = false;
    });
    this.followBuddy(dt, time);
    this.bord.line(dt, time, this.guests, this.rides);
  }

  feel(dt, time, guest, state) {
    if (state.base.rest || !state.ride.seat.parent) return;
    state.t += dt;
    const seat = state.ride.seat;
    seat.updateWorldMatrix(true, false);
    seat.getWorldPosition(tmp);
    if (state.last && dt > 0) {
      const vel = tmp2.copy(tmp).sub(state.last).divideScalar(dt);
      // Les sauts d'un bout à l'autre d'un circuit ne comptent pas.
      if (vel.length() < 75) {
        const k = Math.min(1, dt * 5);
        const before = state.vel.clone();
        state.vel.lerp(vel, k);
        const a = before.sub(state.vel).divideScalar(-dt);
        const felt = Math.hypot(a.x, a.y + 9.81, a.z) / 9.81;
        state.g += (Math.min(5, felt) - state.g) * Math.min(1, dt * 4);
        state.speed = state.vel.length();
      }
    }
    (state.last ??= new THREE.Vector3()).copy(tmp);
    state.h = Math.max(0, tmp.y);
    const settled = state.t > 2;
    if (settled) {
      state.maxSpeed = Math.max(state.maxSpeed, state.speed);
      state.maxG = Math.max(state.maxG, state.g);
      state.maxH = Math.max(state.maxH, state.h);
      if (state.g < 0.6) state.air += dt;
    }

    // Le harnais se referme au départ.
    if (state.harness && state.closing < 1 && state.t > 0.5) {
      state.closing = Math.min(1, state.closing + dt * 0.9);
      state.harness.rotation.x = -2.1 * (1 - state.closing ** 2);
      if (state.closing === 1) sound.clack();
    }

    // Le mini-jeu : un curseur qui va et vient.
    const game = state.game;
    if (game) {
      const done = stepWait(game, dt);
      if (done) this.settle(guest, state, done);
    }

    if (settled) this.catchStars(dt, time, guest, state, state.last);

    // La photo du moment le plus fort.
    state.shot -= dt;
    const strength = Math.abs(state.g - 1) * 3 + state.speed / 6 + state.h / 25;
    const framed = settled && this.bord.aim(dt, guest, state, strength);
    this.bord.talk(dt, guest, state);
    if (!framed && settled && !game && state.t > 3.5 && state.shot <= 0 && strength > state.best * 1.12 + 0.15) {
      state.best = strength;
      state.shot = 2.5;
      state.photo = this.ctx.events.photo(guest) ?? state.photo;
    }

    // Les voisins s'accrochent, lèvent les bras et rient.
    const wild = settled && (state.g > 1.45 || state.g < 0.65 || state.speed > 11);
    this.laughed -= dt;
    let close = false;
    for (const v of neighbours) {
      if (!v.group.visible || v.group.getWorldPosition(tmp2).distanceTo(tmp) > 3.4) continue;
      close = true;
      v.arms.forEach((arm, i) => {
        arm.rotation.x = ease(arm.rotation.x, wild ? -2.85 + Math.sin(time * 10 + i * 3) * 0.2 : -1.1, dt, 6);
        arm.rotation.z = ease(arm.rotation.z, (i ? 1 : -1) * (wild ? 0.4 : 0.12), dt, 6);
      });
      v.body.position.y = wild ? Math.abs(Math.sin(time * 8 + v.phase)) * 0.05 : 0;
    }
    if (close && wild && this.laughed <= 0) {
      this.laughed = 4 + Math.random() * 3;
      for (let i = 0; i < 4; i++) sound.tone(520 + Math.random() * 160, 0.09, { type: 'triangle', gain: 0.06, delay: i * 0.11 });
      this.ctx.events.say(state.base, pick(['Ha ha ha !', 'Waouh !', 'Accrochez-vous !', 'Encore !']));
    }
  }
}
