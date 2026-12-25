// Les manèges d'origine gagnent de nouveaux jeux : ballon et bonus aux autos (65, 66), anneau du
// carrousel (68), pompom des chaises (70), jumelles, cabines et arrêt au sommet (71 à 74).
import { THREE, mat, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { ATTRACTIONS, CAROUSEL, WHEELS, PLUS, TOWER, OCTOPUS } from '../layout.js';
import { glow, ball, cone, ring, beam } from '../park/kit.js';
import { paint, box, cyl, put, group, bake, gold, white, dark, chrome, wood, COLORS, wrap, clamp } from './outils.js';

const tmp = new THREE.Vector3(), at = new THREE.Vector3();

// « riders » : les joueurs à bord de ce manège.
const aboard = (ctx, ride) => ctx.guests().filter((g) => g.base === ride);
const addOption = (ride, option) => (ride.options ??= []).push({ at: 0, ...option });

// ---------- 71 à 74. Les grandes roues ----------
function wheels(ctx, byId) {
  // Huit canards dorés cachés dans le parc, à repérer depuis les nacelles.
  const HIDDEN = [[PLUS.manoir.x, 9.2, PLUS.manoir.z], [PLUS.glaces.x, 4.6, PLUS.glaces.z + 9.6], [PLUS.chenille.x, 6.4, PLUS.chenille.z], [PLUS.atelier.x, 5.2, PLUS.atelier.z], [TOWER.x, 40.4, TOWER.z], [OCTOPUS.x, 9.6, OCTOPUS.z], [PLUS.soufflerie.x, 15.2, PLUS.soufflerie.z], [CAROUSEL.x, 12.4, CAROUSEL.z]];
  let found = [];
  try { found = JSON.parse(ctx.recall('canards') ?? '[]'); } catch { found = []; }
  const ducks = HIDDEN.map(([x, y, z], i) => {
    const g = group(ctx.moving, x, y, z, i * 1.9);
    const yellow = glow('#ffd23f', 0.5, 1.6);
    put(g, ball(0.5), yellow, [0, 0, 0], null, [1, 0.8, 1.25]);
    put(g, ball(0.32), yellow, [0, 0.5, 0.45]);
    put(g, cone(0.13, 0.34, 8), paint('#ff7a2a'), [0, 0.45, 0.85], [Math.PI / 2, 0, 0]);
    for (const s of [-0.13, 0.13]) put(g, ball(0.06), dark(), [s, 0.58, 0.7]);
    bake(g);
    return { g, at: new THREE.Vector3(x, y + 0.2, z), held: 0 };
  });

  const glass = mat('#cfeaff', { rough: 0.05, metal: 0.2 });
  for (const m of [glass.toon, glass.real]) Object.assign(m, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  // L'habillage de la cabine choisie, fabriqué à la demande.
  const shells = (kind) => {
    const g = new THREE.Group();
    if (kind === 1) {
      for (const s of [-1, 1]) {
        put(g, box(2.5, 1.9, 0.04), glass, [0, -1.75, s * 1.04]).castShadow = false;
        put(g, box(0.04, 1.9, 2.1), glass, [s * 1.24, -1.75, 0]).castShadow = false;
        put(g, box(2.55, 0.08, 0.08), chrome(), [0, -0.8, s * 1.04]);
        put(g, box(0.08, 0.08, 2.15), chrome(), [s * 1.24, -0.8, 0]);
      }
      return g;
    }
    const floor = kind === 2 ? paint('#2fbf6a', { rough: 0.5 }) : paint('#6a1a3a', { rough: 0.4 });
    const edge = kind === 2 ? chrome() : gold();
    put(g, box(2.5, 0.16, 2.1, 0.07), floor, [0, -3.28, 0]);
    for (const s of [-1, 1]) {
      put(g, box(2.2, 0.1, 0.55, 0.04), kind === 2 ? wood() : paint('#c0203a', { rough: 0.95 }), [0, -2.84, s * 0.66]);
      put(g, box(2.2, kind === 2 ? 0.45 : 1.3, 0.1, 0.04), kind === 2 ? wood() : paint('#c0203a', { rough: 0.95 }), [0, kind === 2 ? -2.55 : -2.15, s * 0.96]);
      put(g, box(2.1, 0.32, 0.12), white(), [0, -3.04, s * 0.62]);
      beam(g, [-1.22, -2.55, s * 1.02], [1.22, -2.55, s * 1.02], 0.045, edge, 8);
      beam(g, [s * 1.22, -2.55, -1.02], [s * 1.22, -2.55, 1.02], 0.045, edge, 8);
      for (const t of [-1, 1]) beam(g, [s * 1.2, -3.2, t * 1.0], [s * 1.2, kind === 2 ? -2.5 : -0.75, t * 1.0], 0.05, edge, 8);
      // Les bras qui suspendent la nacelle à la roue.
      beam(g, [s * 1.2, kind === 2 ? -2.55 : -0.75, 0], [0, 0, 0], 0.045, edge, 6);
      if (kind === 2) for (const t of [-1, 1]) beam(g, [s * 1.2, -2.55, t * 1.0], [s * 1.2, -2.55, 0], 0.045, edge, 6);
    }
    if (kind === 3) {
      put(g, cone(1.95, 0.9, 24), gold(), [0, -0.4, 0]);
      put(g, ball(0.16), glow('#fff1a8', 1.6, 3), [0, -1.25, 0]);
      for (let i = 0; i < 6; i++) put(g, ball(0.05), glow('#ffe9a8', 1.4, 3), [Math.cos(i) * 0.35, -1.12, Math.sin(i) * 0.35]);
      for (const s of [-1, 1]) for (const t of [-1, 1]) put(g, box(0.24, 1.7, 0.1, 0.05), paint('#a01838', { rough: 1 }), [s * 1.08, -1.65, t * 0.98]);
    }
    return bake(g);
  };

  WHEELS.forEach((spec, n) => {
    const ride = byId[spec.id];
    const wheel = ctx.world.wheels[n];
    if (!ride) return;
    let dressed = null, shell = null, hidden = [];
    const undress = () => {
      for (const m of hidden) m.visible = true;
      hidden = [];
      shell?.removeFromParent();
      shell = dressed = null;
    };
    const dress = () => {
      const style = ride.options[0].at;
      const cab = wheel.cabins[ride.mine]?.cab;
      if (!cab || !style) return;
      if (style > 1) {
        hidden = cab.children.filter((o) => o.isMesh && o.visible);
        for (const m of hidden) m.visible = false;
      }
      shell = shells(style);
      cab.add(shell);
      applyStyle(shell);
      dressed = `${ride.mine}:${style}`;
    };
    addOption(ride, { id: 'cabine', title: 'Cabine', names: ['classique', 'vitrée', 'ouverte', 'de luxe'], set: () => sound.note(8, 0.12) });
    addOption(ride, { id: 'sommet', title: 'Arrêt au sommet', names: ['non', 'oui'], set: () => sound.note(10, 0.12) });
    addOption(ride, {
      id: 'jumelles', title: 'Jumelles', names: ['rangées', 'sorties'],
      set(i, guest) {
        guest.binoculars = i === 1;
        if (i && guest.view !== 'bord') guest.nextView();
        if (i) ctx.events.say(ride, `Cherchez les canards dorés : ${found.length} trouvés sur ${ducks.length}. Tenez-en un au centre des jumelles.`);
      },
    });
    let stopped = 0, last = 0;
    ride.tip = 'Les options de la nacelle : cabine, arrêt au sommet et jumelles.';
    ctx.updaters.push((dt, time, on) => {
      // Une roue tenue par un forain tourne sans passager : aucune nacelle n'est « la nôtre ».
      const mine = on.has(ride) && !on.get(ride).host;
      if (!mine) {
        if (dressed) undress();
        if (stopped) (stopped = 0), ctx.mood(null);
        ride.options[1].at = 0;
        ride.options[2].at = 0;
        for (const g of ctx.guests()) if (g.binoculars && !g.riding) g.binoculars = false;
        return;
      }
      const wanted = ride.options[0].at ? `${ride.mine}:${ride.options[0].at}` : null;
      if (wanted !== dressed) undress(), dress();
      // L'arrêt au sommet : la roue s'immobilise quand la nacelle y passe.
      const d = wrap(wheel.cabins[ride.mine].a + wheel.angle - Math.PI / 2);
      if (ride.options[1].at && !stopped && last < 0 && d >= 0 && d < 0.3) {
        stopped = 0.001;
        ctx.mood({ hour: 0.575, music: 'balade' });
        ctx.events.say(ride, 'Au sommet : le soleil se couche sur le parc.');
      }
      last = d;
      if (stopped) {
        stopped += dt;
        wheel.rate = 0;
        if (!ride.options[1].at || stopped > 45) {
          stopped = 0;
          ride.options[1].at = 0;
          ctx.mood(null);
        }
      }
    });
  });

  // Les canards se trouvent quand on les tient au centre des jumelles.
  ctx.updaters.push((dt, time) => {
    for (const d of ducks) d.g.rotation.y += dt * 0.7;
    for (const guest of ctx.guests()) {
      if (!guest.binoculars || !guest.riding || guest.view !== 'bord' || !guest.aim) continue;
      const dir = tmp.copy(guest.aim.target).sub(guest.aim.pos).normalize();
      ducks.forEach((d, i) => {
        if (found.includes(i)) return;
        const to = at.copy(d.at).sub(guest.aim.pos);
        const far = to.length(), off = to.normalize().angleTo(dir);
        d.held = off < Math.max(0.035, 1.4 / far) ? d.held + dt : 0;
        if (d.held > 0.6) {
          found.push(i);
          ctx.store('canards', JSON.stringify(found));
          guest.walk.score += 200;
          sound.star();
          ctx.effects.confetti.burst(d.at, 60, 3, 0.6, '#ffd23f', 2);
          ctx.events.say(guest.base, found.length === ducks.length ? 'Les huit canards dorés sont trouvés. Bravo !' : `Canard trouvé ! ${found.length} sur ${ducks.length}.`);
        }
      });
    }
  });
}

// ---------- 68. L'anneau d'or du carrousel ----------
function carousel(ctx, byId) {
  const ride = byId.carrousel;
  if (!ride) return;
  ride.photoFrom = [2.4, 1.6, 1.5]; // de côté : de face, la tête du cheval cache le cavalier
  const post = group(ctx.moving);
  const arm = group(post);
  let hoop = null, golden = true, cool = 0, caught = 0, radius = 0, height = 0, near = false;
  const bell = ride.act;
  const ringPairs = [paint('#d5dae4', { rough: 0.2, metal: 0.85 }), glow('#ffd23f', 0.9, 2.2)];
  const build = (seatAtWorld) => {
    radius = Math.hypot(seatAtWorld.x - CAROUSEL.x, seatAtWorld.z - CAROUSEL.z);
    height = seatAtWorld.y + 1.15;
    const a = Math.atan2(-CAROUSEL.x, -CAROUSEL.z) + 1.2;
    const out = radius + 1.9;
    post.position.set(CAROUSEL.x + Math.sin(a) * out, 0, CAROUSEL.z + Math.cos(a) * out);
    post.rotation.y = a + Math.PI;
    put(post, cyl(0.11, 0.15, height + 0.5, 10), dark(), [0, (height + 0.5) / 2, 0]);
    beam(arm, [0, height + 0.4, 0], [0, height + 0.4, 1.35], 0.06, chrome(), 8);
    beam(arm, [0, height + 0.4, 1.35], [0, height + 0.15, 1.35], 0.02, chrome(), 6);
    hoop = put(arm, new THREE.TorusGeometry(0.2, 0.045, 8, 24), ringPairs[1], [0, height - 0.05, 1.35]);
  };
  const setRing = (gilded) => {
    golden = gilded;
    hoop.userData.pair = ringPairs[gilded ? 1 : 0];
    applyStyle(hoop);
  };
  Object.defineProperty(ride, 'actName', { configurable: true, get: () => (near ? 'Attraper l’anneau !' : 'Sonner la cloche') });
  ride.act = function (rider, guest) {
    if (near && cool <= 0 && hoop?.visible) {
      cool = 2.5;
      hoop.visible = false;
      rider.wave();
      if (golden) {
        caught++;
        guest.walk.score += 300;
        sound.star();
        ctx.effects.confetti.burst(tmp.setFromMatrixPosition(guest.riding.seat.matrixWorld).setY(height + 1), 120, 5, 0.7, '#ffd23f', 3);
        ctx.events.say(ride, 'L’anneau d’or ! Vous gagnez un tour gratuit et 300 points.');
      } else {
        sound.note(9, 0.15);
        ctx.events.say(ride, 'Un anneau d’argent : 50 points. L’or reviendra.');
        guest.walk.score += 50;
      }
      return;
    }
    bell.call(this, rider, guest);
  };
  ride.tip = 'Guettez l’anneau : attrapez-le quand votre cheval passe à côté.';
  ride.hud = () => `Anneaux d’or attrapés : ${caught}`;
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    cool -= dt;
    arm.visible = post.visible = mine;
    near = false;
    if (!mine) return;
    const guest = aboard(ctx, ride)[0];
    if (!guest) return;
    guest.riding.seat.getWorldPosition(at);
    if (!hoop || Math.abs(Math.hypot(at.x - CAROUSEL.x, at.z - CAROUSEL.z) - radius) > 0.8) {
      post.clear();
      arm.clear();
      post.add(arm);
      build(at);
      applyStyle(post);
    }
    if (!hoop.visible && cool <= 0) (hoop.visible = true), setRing(Math.random() < 0.34);
    hoop.getWorldPosition(tmp);
    near = Math.hypot(at.x - tmp.x, at.z - tmp.z) < 2.4;
    hoop.rotation.y = time * 2;
  });
}

// ---------- 70. Le pompom des chaises volantes ----------
function swings(ctx, byId) {
  const ride = byId.chaises;
  if (!ride) return;
  const { x, z } = ATTRACTIONS.chaises;
  const pom = group(ctx.moving);
  const fluff = group(pom);
  for (let i = 0; i < 40; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(0.24);
    put(fluff, ball(0.14), paint(i % 2 ? '#ff4f8b' : '#fff1a8', { rough: 1 }), v.toArray());
  }
  bake(fluff);
  const string = put(pom, cyl(0.015, 0.015, 1, 4).translate(0, 0.5, 0), white(), [0, 0, 0]);
  const pole = put(ctx.moving, cyl(0.14, 0.18, 1, 10).translate(0, 0.5, 0), paint('#7c5cd6'), [0, 0, 0]);
  const armBar = put(ctx.moving, cyl(0.07, 0.07, 1, 8).rotateZ(Math.PI / 2), gold(), [0, 0, 0]);
  const spot = Math.atan2(-z, -x) + 0.9;
  let near = false, cool = 0, caught = 0, r = 9, h = 3;
  const cheer = ride.act;
  Object.defineProperty(ride, 'actName', { configurable: true, get: () => (near ? 'Attraper le pompom !' : 'Lever les bras') });
  ride.act = function (rider, guest) {
    if (near && cool <= 0) {
      cool = 6;
      caught++;
      rider.wave();
      guest.walk.score += 300;
      sound.star();
      ctx.effects.confetti.burst(pom.position, 100, 5, 0.6, '#ff8ac0', 2);
      ctx.events.say(ride, 'Le pompom est à vous : un tour gratuit et 300 points !');
      return;
    }
    cheer.call(this, rider, guest);
  };
  ride.tip = 'Attrapez le pompom au passage : la hauteur se règle avec la croix.';
  ride.hud = () => `Pompons attrapés : ${caught}`;
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride);
    cool -= dt;
    pom.visible = pole.visible = armBar.visible = mine && cool <= 0;
    near = false;
    if (!mine) return;
    const guest = aboard(ctx, ride)[0];
    if (!guest) return;
    guest.riding.seat.getWorldPosition(at);
    const k = Math.min(1, dt * 0.8);
    r += (Math.hypot(at.x - x, at.z - z) - r) * k;
    h += (at.y + 0.7 - h) * k;
    const px = x + Math.cos(spot) * (r + 0.5), pz = z + Math.sin(spot) * (r + 0.5);
    pom.position.set(px, h + Math.sin(time * 1.3) * 1.3, pz);
    const outer = r + 2.4, ox = x + Math.cos(spot) * outer, oz = z + Math.sin(spot) * outer;
    pole.position.set(ox, 0, oz);
    pole.scale.y = h + 3.2;
    armBar.position.set((ox + px) / 2, h + 3.1, (oz + pz) / 2);
    armBar.scale.x = outer - r - 0.5;
    armBar.rotation.y = -spot;
    string.position.set(0, 0, 0);
    string.scale.y = h + 3.1 - pom.position.y;
    near = cool <= 0 && at.distanceTo(pom.position) < 2.5;
  });
}

// ---------- 65 et 66. Les autos : le ballon en équipes, et les bonus ----------
function bumpers(ctx, byId) {
  const ride = byId.autos;
  if (!ride) return;
  const { x, z, w, d } = ATTRACTIONS.autos;
  const HW = w / 2 - 1.2, HD = d / 2 - 1.2;
  const cars = ride.cars;
  const teams = [glow('#3f9bff', 0.9, 2.2), glow('#ff4a4a', 0.9, 2.2)];
  const flags = cars.map((c, i) => {
    const m = put(c.g, ball(0.34), teams[i % 2], [0, 4.75, -0.92]);
    m.visible = false;
    return m;
  });
  const field = group(ctx.moving);
  const puck = group(field, x, 0.9, z);
  put(puck, ball(0.85, 24, 18), white(), [0, 0, 0]);
  for (let i = 0; i < 6; i++) put(puck, ring(0.86, 0.05, 32), paint(COLORS[i], { rough: 0.3 }), [0, 0, 0], [i * 0.52, i, 0]);
  const goals = [-1, 1].map((s, i) => {
    const g = group(field, x + s * (HW + 0.35), 0, z);
    for (const dz of [-3, 3]) put(g, cyl(0.16, 0.16, 2.2, 10), teams[i], [0, 1.1, dz]);
    beam(g, [0, 2.2, -3], [0, 2.2, 3], 0.12, teams[i], 8);
    return g;
  });
  const vel = new THREE.Vector2();
  let score = [0, 0], pause = 0;
  addOption(ride, {
    id: 'jeu', title: 'Jeu', names: ['tamponnage libre', 'ballon en équipes'],
    set(i) {
      score = [0, 0];
      puck.position.set(x, 0.9, z);
      vel.set(0, 0);
      if (i) ctx.events.say(ride, 'Vous jouez dans l’équipe bleue : poussez le ballon dans le but rouge, à droite.');
    },
  });
  // Les bonus flottent au-dessus de la piste.
  const KINDS = [['turbo', '#ffd23f', 'Turbo !'], ['bouclier', '#5fd0ff', 'Bouclier !'], ['toupie', '#ff6fd0', 'Toupie !']];
  const bonuses = KINDS.map(([kind, color, label], i) => {
    const g = group(ctx.moving, x + (i - 1) * 6, 1.1, z);
    if (i === 0) {
      const bolt = new THREE.Shape([[0.1, 0.6], [-0.35, -0.05], [-0.02, -0.05], [-0.15, -0.6], [0.35, 0.12], [0.02, 0.12]].map(([px, py]) => new THREE.Vector2(px, py)));
      put(g, new THREE.ExtrudeGeometry(bolt, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.08), glow(color, 1.2, 2.6), [0, 0, 0]);
    } else if (i === 1) put(g, new THREE.OctahedronGeometry(0.45, 1), glow(color, 1, 2.4), [0, 0, 0]);
    else put(g, cone(0.45, 0.8, 16), glow(color, 1, 2.4), [0, 0, 0], [Math.PI, 0, 0]);
    put(g, ring(0.65, 0.04, 24), white(), [0, -0.55, 0]);
    return { g, kind, label, wait: i * 2 };
  });
  const bubble = mat('#8fe0ff', { rough: 0.05, metal: 0.3 });
  for (const m of [bubble.toon, bubble.real]) Object.assign(m, { transparent: true, opacity: 0.25, depthWrite: false });
  const domes = [0, 1].map(() => {
    const m = put(ctx.moving, new THREE.SphereGeometry(1.45, 24, 16), bubble, [x, 1, z]);
    m.visible = false;
    m.castShadow = false;
    return m;
  });
  ride.hud = () => (ride.options[0].at ? `Bleus ${score[0]}  –  ${score[1]} Rouges` : 'Attrapez les bonus : turbo, bouclier, toupie.');
  ride.tip = 'Ballon en équipes : à choisir dans les options du manège.';
  ctx.updaters.push((dt, time, on) => {
    const mine = on.has(ride), game = mine && ride.options[0].at === 1;
    field.visible = game;
    flags.forEach((m) => (m.visible = game));
    const lift = ride.lift?.y ?? 0;
    field.position.y = lift;
    // Les autos tenues par un joueur portent le siège.
    const held = cars.map((c) => mine && c.g.children.some((o) => o.children?.some((k) => k.userData.guest)));
    for (const b of bonuses) {
      b.wait -= dt;
      b.g.visible = mine && b.wait <= 0;
      if (!b.g.visible) continue;
      b.g.rotation.y = time * 2.4;
      b.g.position.y = 1.1 + lift + Math.sin(time * 3 + b.wait) * 0.12;
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        if (Math.hypot(c.g.position.x - b.g.position.x, c.g.position.z - b.g.position.z) > c.size + 0.6) continue;
        b.wait = 9 + Math.random() * 6;
        if (b.kind === 'turbo') c.turbo = 5;
        else if (b.kind === 'bouclier') c.shield = 7;
        else for (const o of cars) if (o !== c && !o.shield && Math.hypot(o.g.position.x - c.g.position.x, o.g.position.z - c.g.position.z) < 7) o.spin = 1.4;
        if (held[i]) {
          sound.tone(b.kind === 'turbo' ? 300 : 520, 0.6, { type: 'square', gain: 0.09, to: 1200 });
          ctx.events.say(ride, b.label);
        }
        b.g.position.set(x + (Math.random() - 0.5) * HW * 1.7, b.g.position.y, z + (Math.random() - 0.5) * HD * 1.7);
        break;
      }
    }
    let dome = 0;
    cars.forEach((c, i) => {
      if (c.shield > 0) c.shield = Math.max(0, c.shield - dt);
      if (c.turbo > 0) {
        c.turbo -= dt;
        // Le turbo allonge chaque mètre.
        c.g.position.x = clamp(c.g.position.x + c.v.x * dt * 0.8, x - HW, x + HW);
        c.g.position.z = clamp(c.g.position.z + c.v.y * dt * 0.8, z - HD, z + HD);
        if (mine && Math.random() < dt * 20) ctx.effects.spray.emit(tmp.set(c.g.position.x, 0.5 + lift, c.g.position.z), at.set(-c.v.x * 0.2, 1, -c.v.y * 0.2), '#ffd23f', 0.35, 1);
      }
      if (c.shield && dome < domes.length) {
        const m = domes[dome++];
        m.visible = true;
        m.position.set(c.g.position.x, 0.9 + lift, c.g.position.z);
        m.scale.setScalar(c.size);
      }
    });
    for (; dome < domes.length; dome++) domes[dome].visible = false;
    if (!game) return;
    // Les autos des autres visent le ballon, chacune vers son but.
    cars.forEach((c, i) => {
      if (held[i]) return;
      const side = i % 2 ? -1 : 1;
      const bx = puck.position.x - x, bz = puck.position.z - z;
      const gx = side * (HW + 1) - bx, gz = -bz, len = Math.hypot(gx, gz) || 1;
      const behind = i < 4 ? 1.8 : 4.5;
      c.goal.set(clamp(bx - (gx / len) * behind, -HW, HW), clamp(bz - (gz / len) * behind, -HD, HD));
      if (Math.hypot(c.g.position.x - x - c.goal.x, c.g.position.z - z - c.goal.y) < 1.8) c.goal.set(bx, bz);
      c.wait = 1;
    });
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0) (puck.position.set(x, 0.9, z), vel.set(0, 0));
      return;
    }
    puck.position.x += vel.x * dt;
    puck.position.z += vel.y * dt;
    vel.multiplyScalar(Math.exp(-0.7 * dt));
    puck.rotation.x += vel.y * dt;
    puck.rotation.z -= vel.x * dt;
    for (const c of cars) {
      const dx = puck.position.x - c.g.position.x, dz = puck.position.z - c.g.position.z, dist = Math.hypot(dx, dz) || 0.01;
      const reach = 0.85 + c.size * 0.95;
      if (dist >= reach) continue;
      const nx = dx / dist, nz = dz / dist;
      puck.position.x = c.g.position.x + nx * reach;
      puck.position.z = c.g.position.z + nz * reach;
      const push = Math.max(2.5, (c.v.x * nx + c.v.y * nz) * 1.5);
      vel.x = nx * push + c.v.x * 0.3;
      vel.y = nz * push + c.v.y * 0.3;
    }
    const inGoal = Math.abs(puck.position.z - z) < 2.8;
    for (const [axis, limit, centre, key] of [['x', HW - 0.4, x, 'x'], ['z', HD - 0.4, z, 'y']]) {
      const off = puck.position[axis] - centre;
      if (Math.abs(off) <= limit) continue;
      if (axis === 'x' && inGoal) {
        const team = off > 0 ? 0 : 1;
        score[team]++;
        pause = 2.2;
        sound.star();
        ctx.effects.confetti.burst(tmp.copy(puck.position).setY(2.4 + lift), 130, 6, 0.8, team ? '#ff5a5a' : '#5fa8ff', 3);
        ctx.events.say(ride, team ? `But des rouges. ${score[0]} – ${score[1]}.` : `But ! ${score[0]} – ${score[1]}.`);
        break;
      }
      puck.position[axis] = centre + Math.sign(off) * limit;
      vel[key] *= -0.8;
    }
  });
}

// ---------- 75 et 76. La tour et la pieuvre ----------
function thrills(ctx, byId) {
  const { chute, pieuvre } = byId;
  if (chute) addOption(chute, { id: 'largage', title: 'Largage', names: ['annoncé', 'surprise'], set: (i) => (chute.surprise = i === 1) });
  if (pieuvre) {
    addOption(pieuvre, { id: 'bras', title: 'Mon bras', names: ['automatique', 'au manche'], set: (i) => (pieuvre.manual = i === 1) });
    pieuvre.tip = 'Options : prenez votre bras en main, haut, bas et toupie au manche.';
  }
}

export function enrich(ctx, rides) {
  const byId = Object.fromEntries(rides.map((r) => [r.id, r]));
  wheels(ctx, byId);
  carousel(ctx, byId);
  swings(ctx, byId);
  bumpers(ctx, byId);
  thrills(ctx, byId);
}
