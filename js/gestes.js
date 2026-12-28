// Ce que le promeneur fait de ses mains et de son humeur : roue des gestes, objets à saisir et à lancer,
// rocher à grimper, plage, ami que l'on prend par la main, discussions, tournis, réactions et figures.
import { THREE, mat, mesh, signTexture } from './core.js';
import { PLAGE_LAGON, ROCHER } from './layout.js';
import { sound } from './audio.js';
import { Humanoid } from './humanoid.js';
import { Roue } from './roue.js';
import { actPose, cadence, gait, stance } from './vehicles.js';
import { DuoGestes } from './duo-gestes.js';
import { passerby } from './passants.js';
import { Passenger } from './boats/passenger.js';
import { DANCES } from './moves.js';

const UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const hand = new THREE.Vector3(), other = new THREE.Vector3(), tmp = new THREE.Vector3();
const NAMES = ['Camille', 'Sacha', 'Noa', 'Charlie', 'Alix', 'Sam', 'Lou', 'Andrea'];
const YES = ['Avec plaisir !', 'Oh oui, je viens !', 'D’accord, je vous suis !'];
const WHEELED = new Set(['rollers', 'skate', 'trott', 'velo', 'scooter']);
// Les manèges qui donnent le tournis, et ceux qui donnent le fou rire.
const SPINNY = new Set(['tasses', 'chaises', 'pirate', 'pieuvre', 'carrousel', 'chenille']);
const LAUGH = new Set(['tasses', 'chenille', 'autos', 'toboggan', 'rafting', 'aquagliss']);
// Les manèges paisibles : on contemple, on ne crie pas.
const CALM = new Set(['roue', 'fleurs', 'petite', 'lucioles', 'nuages', 'titan', 'etoiles', 'atelier', 'cibles']);

// Les deux façons de grimper : à l'ouest l'échelle, au sud les prises de couleur.
const ROUTES = [
  { x: ROCHER.x - ROCHER.r - 0.42, z: ROCHER.z, facing: Math.PI / 2, name: 'à l’échelle' },
  { x: ROCHER.x, z: ROCHER.z - ROCHER.r - 0.42, facing: 0, name: 'aux prises' },
];

const BALLS = [
  [6, 14, 0.26, '#e2475f'], [-7, 12, 0.3, '#3f9bd8'], [13, -3, 0.24, '#ffc531'], [-13, -5, 0.26, '#22b39a'], [3, -49, 0.24, '#7c5cd6'],
  [49, -28.5, 0.42, '#ff7a45'], [52.5, -34.5, 0.42, '#ff7ab8'], [20, 22, 0.28, '#f4f1ea'], [-18, 20, 0.26, '#8fc43a'],
];

const HELLOS = ['Bonjour ! Belle journée pour la fête, non ?', 'Oh, salut ! Vous avez vu la grande roue ?', 'Bienvenue ! Vous cherchez quelque chose ?', 'Coucou ! J’adore cet endroit.'];
const TOPICS = [
  { label: 'Un conseil ?', say: 'Que me conseillez-vous ?', replies: ['Les tasses ! On en sort en riant.', 'Grimpez au rocher près du lagon, la vue est superbe.', 'Allez nager à la petite plage, au sud-ouest du lagon.', 'Essayez la tyrolienne, on traverse la moitié du parc.', 'La barque de Venise, au calme.'] },
  { label: 'Une blague', say: 'Pourquoi les montagnes russes ne sont jamais fatiguées ?', replies: ['Parce qu’elles ont des hauts et des bas, mais elles repartent ! Ha ha !', 'Ha ha, je la note celle-là !', 'Oh non… mais j’ai ri quand même.'] },
  { label: 'Un compliment', say: 'J’adore votre style !', replies: ['Merci, c’est gentil !', 'Oh, vous me faites rougir.', 'Et le vôtre aussi !'] },
  { label: 'La fête', say: 'Vous venez souvent ?', replies: ['Tous les étés depuis l’enfance.', 'Première fois, et je reviendrai !', 'Le soir surtout, pour les feux d’artifice.'] },
];

export class Gestes {
  // « api » : { park, players, app, toast, label, fete, applyStyle, beside, fireworks }
  constructor(api) {
    this.api = api;
    this.group = new THREE.Group();
    api.park.group.add(this.group);
    this.balls = [];
    this.companions = []; // ceux qui vous accompagnent : un par joueur
    api.park.yieldSeat = (ride) => { for (const f of this.companions) if (f.aboard?.base === ride) this.alight(f); };
    this.clock = 0;
    this.wheels = [new Roue(1), new Roue(2)];
    this.gauges = [1, 2].map((n) => {
      const d = document.createElement('div');
      d.className = 'jauge';
      d.dataset.p = n;
      d.hidden = true;
      d.innerHTML = '<i></i><span>Équilibre</span>';
      document.body.append(d);
      return d;
    });
    this.build();
    api.applyStyle(this.group);
    this.duo = new DuoGestes(this);
  }

  get park() { return this.api.park; }
  get walkers() { return this.api.players; }

  // ---------- Le décor : balles, rocher, plage ----------
  build() {
    const g = this.group;
    const put = (geo, color, pos, o = {}) => mesh(geo, mat(color, { realColor: color, rough: o.rough ?? 0.8 }), { parent: g, pos, ...o });
    for (const [x, z, r, color] of BALLS) {
      const node = new THREE.Group();
      mesh(new THREE.SphereGeometry(r, 20, 14), mat(color, { realColor: color, rough: 0.35 }), { parent: node, outline: 0.012 });
      mesh(new THREE.TorusGeometry(r * 0.99, r * 0.09, 6, 28), mat('#ffffff', { rough: 0.4 }), { parent: node });
      g.add(node);
      const pos = new THREE.Vector3(x, r, z);
      this.balls.push({ node, r, pos, vel: new THREE.Vector3(), holder: null, thrown: null, awake: true });
      node.position.copy(pos);
    }
    // Le rocher : un noyau, des blocs autour, une terrasse d'herbe et sa rambarde.
    const { x, z, r, h } = ROCHER;
    put(new THREE.CylinderGeometry(r * 0.9, r * 1.02, h - 0.1, 11), '#9d93b8', [x, (h - 0.1) / 2, z]);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 * 3 + i, y = (i % 5) * 0.66 + 0.25;
      // Les deux faces que l'on grimpe restent lisses.
      const nx = Math.cos(a), nz = Math.sin(a);
      if (nx < -0.82 || nz < -0.82) continue;
      put(new THREE.IcosahedronGeometry(0.42 + (i % 3) * 0.14, 0), i % 2 ? '#b4a9cc' : '#8b81a8', [x + nx * r * 0.86, Math.min(y, h - 0.4), z + nz * r * 0.86]);
    }
    put(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.14, 24), '#6fae55', [x, h - 0.07, z]);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, px = x + Math.cos(a) * (r - 0.12), pz = z + Math.sin(a) * (r - 0.12);
      if ((Math.cos(a) < -0.9) || (Math.sin(a) < -0.9)) continue; // les deux arrivées
      put(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8), '#8a5a34', [px, h + 0.37, pz]);
    }
    put(new THREE.TorusGeometry(r - 0.12, 0.03, 6, 48).rotateX(Math.PI / 2), '#e8d2a0', [x, h + 0.72, z]);
    put(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), '#e6e2f0', [x + 0.9, h + 0.9, z + 0.9]);
    put(new THREE.ConeGeometry(0.22, 0.75, 3).rotateX(-Math.PI / 2).scale(0.12, 1, 1), '#ff4f8b', [x + 0.9, h + 1.55, z + 0.52]);
    // L'échelle, à l'ouest.
    const lx = x - r - 0.14;
    for (const dz of [-0.34, 0.34]) put(new THREE.BoxGeometry(0.09, h + 0.7, 0.09), '#a9713c', [lx, (h + 0.7) / 2, z + dz]);
    for (let y = 0.3; y < h; y += 0.3) put(new THREE.BoxGeometry(0.07, 0.07, 0.72), '#c98a50', [lx, y, z]);
    // Les prises de couleur, au sud.
    const colors = ['#e2475f', '#ffc531', '#3f9bd8', '#22b39a', '#ff7ab8', '#7c5cd6'];
    for (let i = 0; i < 22; i++) {
      const y = 0.3 + i * 0.16, dx = ((i * 7) % 11) / 11 - 0.5;
      put(new THREE.IcosahedronGeometry(0.1, 0), colors[i % colors.length], [x + dx * 0.95, y, z - r - 0.06], { rough: 0.4 });
    }
    // La plage : sable, serviettes, parasol, seau et panneau.
    const p = PLAGE_LAGON;
    put(new THREE.CircleGeometry(p.r - 0.6, 40).rotateX(-Math.PI / 2), '#ffe3a3', [p.x, 0.075, p.z], { cast: false });
    for (const [dx, dz, color] of [[-2.2, -2, '#e2475f'], [-2.8, 1.8, '#3f9bd8']]) {
      put(new THREE.BoxGeometry(1.9, 0.03, 0.95), color, [p.x + dx, 0.1, p.z + dz]);
      for (const k of [-0.5, 0.5]) put(new THREE.BoxGeometry(0.22, 0.032, 0.95), '#fff8f0', [p.x + dx + k, 0.102, p.z + dz]);
    }
    put(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8), '#f4f1ea', [p.x - 3.6, 1.25, p.z - 0.2]);
    for (let i = 0; i < 8; i++) put(new THREE.ConeGeometry(1.5, 0.6, 3, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4), i % 2 ? '#ffc531' : '#fff8f0', [p.x - 3.6, 2.6, p.z - 0.2]);
    put(new THREE.CylinderGeometry(0.19, 0.14, 0.32, 14), '#ff7ab8', [p.x - 1.2, 0.24, p.z + 2.6]);
    put(new THREE.ConeGeometry(0.55, 0.6, 8), '#f2cf7a', [p.x + 0.2, 0.36, p.z + 3]);
    const sign = mat('#ffffff', { map: signTexture('Baignade', '#127f8f'), realColor: '#d8d4cc', rough: 0.8 });
    mesh(new THREE.BoxGeometry(2.2, 0.66, 0.08), sign, { parent: g, pos: [p.x - 4.6, 1.5, p.z + 2], rot: [0, -Math.PI / 2 - 0.35, 0] });
    for (const dz of [-0.9, 0.9]) put(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 8), '#8a5a34', [p.x - 4.6 + dz * 0.34, 0.65, p.z + 2 + dz]);
    // Le rocher et le mât de la plage ne se traversent pas.
    this.api.walk.solids.push({ x: p.x - 3.6, z: p.z - 0.2, r: 0.15 });
  }

  // ---------- Ce que A fait ici ----------
  nearBall(p) {
    const w = p.walk;
    let best = null, near = 1.35;
    for (const b of this.balls) {
      if (b.holder) continue;
      const d = Math.hypot(b.pos.x - w.pos.x, b.pos.z - w.pos.z);
      // Une balle qui vole peut être attrapée d'un peu plus loin.
      if (d < (b.vel.lengthSq() > 4 ? 2.1 : near) && Math.abs(b.pos.y - w.pos.y - 0.9) < 1.5) (best = b), (near = d);
    }
    return best;
  }
  held(p) { return this.balls.find((b) => b.holder === p.walk); }
  nearRoute(p) {
    const w = p.walk;
    return ROUTES.find((r) => Math.hypot(w.pos.x - r.x, w.pos.z - r.z) < 1.25) ?? null;
  }
  free(p) {
    const w = p.walk;
    return w.hero.id === 'walk' && !p.guest.riding && !w.mate && !w.tether && !w.hero.fall && !w.course;
  }

  // Le nom de l'action proposée sur le bouton principal, ou rien.
  label(p) {
    if (!this.free(p)) return null;
    const w = p.walk, kind = w.stance?.kind;
    if (kind === 'climb' || kind === 'swim') return null;
    if (this.held(p)) return 'Lancer';
    if (kind === 'top') return this.nearRoute(p) ? 'Descendre' : null;
    if (kind === 'sit') return 'Se lever';
    if (this.nearBall(p)) return 'Prendre le ballon';
    if (w.pos.y < 0.5 && this.nearRoute(p)) return 'Grimper';
    return null;
  }

  action(p) {
    const what = this.label(p);
    if (!what) return false;
    const w = p.walk;
    if (what === 'Lancer') this.throw(p);
    else if (what === 'Se lever') w.stance = null;
    else if (what === 'Prendre le ballon') this.take(p, this.nearBall(p));
    else {
      const r = this.nearRoute(p), down = what === 'Descendre';
      w.hero.act = null;
      w.stance = { kind: 'climb', x: r.x, z: r.z, facing: r.facing, y: down ? ROCHER.h - 0.05 : 0.02 };
      this.api.toast(`Haut et bas avec le manche pour grimper ${r.name}. ${this.api.label(p, 'a')} : lâcher.`);
    }
    return true;
  }

  take(p, b) {
    if (!b) return;
    const flying = b.vel.lengthSq() > 4 && b.thrown && b.thrown !== p.walk;
    b.holder = p.walk;
    b.thrown = null;
    p.walk.hero.act = null;
    p.walk.stance = { kind: 'carry', wide: clamp(b.r / 1.2, 0.13, 0.34) };
    sound.note(8, 0.12);
    if (flying) {
      p.walk.reward('Belle réception', 80);
      p.walk.hero.say('youpi');
    }
  }

  drop(b) {
    const w = b.holder;
    if (!w) return;
    b.holder = null;
    if (w.stance?.kind === 'carry') w.stance = null;
    b.vel.set(0, 0, 0);
    b.awake = true;
  }

  throw(p) {
    const b = this.held(p), w = p.walk;
    if (!b || b.leaving) return;
    w.stance = null;
    if (w.hero.emote({ id: 'lancer', name: 'Lancer', time: 0.6, points: 0 })) b.leaving = 0.25;
    else b.leaving = 0.01;
  }

  release(b) {
    const w = b.holder;
    b.holder = null;
    b.leaving = 0;
    const run = Math.hypot(w.vel.x, w.vel.z);
    const power = 8.5 + run * 0.7;
    b.pos.set(w.pos.x + Math.sin(w.facing) * 0.7, w.pos.y + 1.9, w.pos.z + Math.cos(w.facing) * 0.7);
    b.vel.set(Math.sin(w.facing) * power, 5.2 + Math.max(0, -w.camPitch) * 6, Math.cos(w.facing) * power);
    b.thrown = w;
    b.from = w.pos.clone();
    b.awake = true;
    sound.hiss(0.22, { freq: 700, q: 1, gain: 0.3, to: 1800 });
    w.hero.say('hop');
  }

  stepBalls(dt) {
    for (const b of this.balls) {
      const w = b.holder;
      if (w) {
        if (w.hero.id !== 'walk' || w.mate || w.tether || this.walkers.some((p) => p.walk === w && p.guest.riding) || !this.walkers.some((p) => p.walk === w)) {
          this.drop(b);
          continue;
        }
        const arms = w.hero.rider.arms;
        arms[0].lower.localToWorld(hand.set(0, -0.3, 0));
        arms[1].lower.localToWorld(other.set(0, -0.3, 0));
        b.pos.lerpVectors(hand, other, 0.5);
        b.pos.x += Math.sin(w.facing) * b.r * 0.25;
        b.pos.z += Math.cos(w.facing) * b.r * 0.25;
        b.node.position.copy(b.pos);
        if (b.leaving && (b.leaving -= dt) <= 0) this.release(b);
        continue;
      }
      // Un coup de pied en passant.
      for (const p of this.walkers) {
        const who = p.walk, speed = Math.hypot(who.vel.x, who.vel.z);
        if (p.guest.riding || speed < 1.5 || who === b.thrown && b.vel.lengthSq() > 4) continue;
        const dx = b.pos.x - who.pos.x, dz = b.pos.z - who.pos.z, d = Math.hypot(dx, dz);
        if (d > b.r + 0.42 || Math.abs(b.pos.y - who.pos.y - b.r) > 0.8) continue;
        b.vel.set(who.vel.x * 1.15 + (dx / (d || 1)) * 2, 2.2 + speed * 0.12, who.vel.z * 1.15 + (dz / (d || 1)) * 2);
        b.awake = true;
        sound.tone(190, 0.1, { gain: 0.12, to: 110 });
      }
      if (!b.awake) continue;
      const walk = this.api.walk;
      b.vel.y -= 15 * dt;
      const steps = Math.min(5, Math.max(1, Math.ceil((b.vel.length() * dt) / 0.3)));
      for (let i = 0; i < steps; i++) {
        b.pos.addScaledVector(b.vel, dt / steps);
        walk.solids && walk.grid.resolve(b.pos, b.r, b.pos.y - b.r, (nx, nz) => {
          const into = b.vel.x * nx + b.vel.z * nz;
          if (into < 0) (b.vel.x -= 1.7 * into * nx), (b.vel.z -= 1.7 * into * nz);
        });
      }
      tmp.copy(b.pos);
      const wet = Math.hypot(b.pos.x - 95, b.pos.z + 14) < 45.2 && b.pos.y < 0.6;
      const floor = (wet ? 0.03 - b.r * 0.35 : walk.floorAt(b.pos.x, b.pos.z, b.pos.y)) + b.r;
      if (b.pos.y <= floor) {
        b.pos.y = floor;
        if (b.vel.y < -1.4) {
          sound.tone(wet ? 140 : 210, 0.09, { gain: 0.1, to: 90 });
          if (wet) sound.hiss(0.3, { freq: 1600, q: 1, gain: 0.25, to: 400 });
          b.vel.y *= wet ? -0.2 : -0.62;
        } else b.vel.y = 0;
        const drag = Math.exp((wet ? -2.6 : -1.3) * dt);
        b.vel.x *= drag;
        b.vel.z *= drag;
        // La balle s'arrête : on mesure le lancer.
        if (Math.hypot(b.vel.x, b.vel.z) < 0.25 && !b.vel.y) {
          b.vel.set(0, 0, 0);
          b.awake = false;
          if (b.thrown && b.from) {
            const far = Math.hypot(b.pos.x - b.from.x, b.pos.z - b.from.z);
            if (far > 11) b.thrown.reward(`Lancer de ${Math.round(far)} mètres`, Math.round(far * 5));
            b.thrown = null;
          }
        }
      }
      b.node.position.copy(b.pos);
      b.node.rotation.x += (b.vel.z * dt) / b.r;
      b.node.rotation.z -= (b.vel.x * dt) / b.r;
    }
  }

  // ---------- La roue des gestes ----------
  wheelOf(p) { return this.wheels[p.n - 1]; }
  get anyOpen() { return this.wheels.some((w) => w.isOpen); }

  passerbyNear(p) { return passerby(this.park, p.walk.pos); }
  mateOf(p) { return this.companions.find((f) => f.to === p.walk && !f.leaving); }

  partner(p) {
    const o = this.walkers[2 - p.n];
    if (!o || o === p || !this.free(o)) return null;
    return Math.hypot(o.walk.pos.x - p.walk.pos.x, o.walk.pos.z - p.walk.pos.z) < 2.6 ? o : null;
  }

  openWheel(p) {
    const w = p.walk, onFoot = this.free(p), partner = this.partner(p);
    const emote = (id, label, sub) => ({ label, sub, run: () => w.emote(id), disabled: !onFoot && !['rire', 'surprise', 'joie', 'peur'].includes(id) });
    const f = this.mateOf(p), near = this.passerbyNear(p);
    const held = w.tether || this.walkers.some((o) => o.walk.tether?.walk === w) || f?.holding === w;
    const nobody = 'approchez-vous de quelqu’un';
    const friend = [
      partner
        ? { label: 'Prendre la main', sub: `du joueur ${partner.n}`, run: () => this.holdPartner(p, partner) }
        : { label: held ? 'Lâcher la main' : 'Donner la main', sub: f ? `à ${f.name}` : near ? 'au passant' : nobody, disabled: !held && !((f || near) && onFoot), run: () => this.toggleHand(p) },
      { label: 'Inviter le passant', sub: near ? 'pour vous accompagner' : nobody, disabled: !near || !onFoot, run: () => this.recruit(p, this.passerbyNear(p) ?? near) },
      f ? { label: 'Dire au revoir', sub: `à ${f.name}`, run: () => this.sendFriend(p) }
        : { label: 'Appeler un ami', sub: 'il vous accompagne', run: () => this.callFriend(p) },
      { label: 'Discuter', sub: near ? 'avec le passant' : f ? `avec ${f.name}` : nobody, disabled: !near && !f, run: () => this.talk(p) },
    ];
    const items = [
      { label: 'Expressions', sub: 'rire, joie…', items: [emote('rire', 'Rire'), emote('surprise', 'Surprise'), emote('joie', 'Joie'), emote('peur', 'Peur')] },
      { label: 'Danses', sub: 'en mesure', disabled: !onFoot, items: [emote('parc', 'Du parc'), emote('twist', 'Twist'), emote('disco', 'Disco'), emote('valse', 'Valse'), emote('robot', 'Robot')] },
      { label: w.stance?.kind === 'sit' ? 'Se lever' : 'S’asseoir', sub: 'n’importe où', disabled: !onFoot || ['swim', 'climb', 'top'].includes(w.stance?.kind), run: () => this.sit(p) },
      { label: 'Amitié', sub: near ? 'un passant est là' : 'main, discussion', items: friend },
      // Saluer et le salto ont leurs boutons : la roue laisse la place aux gestes à deux.
      ...this.duo.items(p),
    ];
    if (this.held(p)) items.push({ label: 'Poser le ballon', run: () => this.drop(this.held(p)) });
    else if (this.nearBall(p)) items.push({ label: 'Prendre le ballon', run: () => this.take(p, this.nearBall(p)), disabled: !onFoot });
    this.api.wheelItems?.(p, items);
    this.wheelOf(p).open('Gestes', items, this.api.wheelHelp(p));
  }

  // ---------- S'asseoir n'importe où ----------
  sit(p) {
    const w = p.walk;
    if (w.stance?.kind === 'sit') return (w.stance = null);
    if (this.held(p)) this.drop(this.held(p));
    w.hero.act = null;
    // Près de la fontaine, on s'assoit sur la margelle.
    const dx = w.pos.x, dz = w.pos.z + 55.75, d = Math.hypot(dx, dz);
    if (d < 4.6) {
      w.pos.x = (dx / d) * 3.4;
      w.pos.z = -55.75 + (dz / d) * 3.4;
      w.facing = Math.atan2(dx, dz);
      w.stance = { kind: 'sit', seat: 0.52 };
    } else w.stance = { kind: 'sit', seat: 0 };
    w.vel.set(0, 0, 0);
    w.speed = 0;
  }

  // ---------- L'ami, le passant et la main ----------
  callFriend(p) {
    if (this.mateOf(p)) return;
    const looks = [
      { hairStyle: 'long', hair: '#8a2f1a', shirt: '#22b39a', pants: '#35456b', skin: '#e9b48c' },
      { hairStyle: 'boucles', hair: '#1c1412', shirt: '#ff7a45', pants: '#4f7a3a', skin: '#a66e48' },
      { hairStyle: 'queue', hair: '#e3b454', shirt: '#7c5cd6', pants: '#2b2b33', skin: '#f2c6a0' },
      { hairStyle: 'court', hair: '#4a2a18', shirt: '#e2475f', pants: '#2a6f86', skin: '#c98d66', glasses: 'rondes' },
    ];
    const f = this.addMate(p, pick(looks), this.freshName());
    this.api.onFriend?.();
    this.api.toast(`${f.name} vous rejoint ! Ouvrez la roue des gestes pour lui donner la main.`);
    this.bubble(f.body.group.position, `Salut, c’est ${f.name} !`);
    p.walk.hero.say('salut');
    sound.star();
  }

  freshName() {
    const free = NAMES.filter((n) => !this.companions.some((f) => f.name === n));
    return pick(free.length ? free : NAMES);
  }

  // Un passant quitte sa place pour faire un bout de chemin avec vous.
  recruit(p, near = this.passerbyNear(p)) {
    if (!near) return null;
    if (this.mateOf(p)) this.sendFriend(p);
    const taken = near.take();
    const f = this.addMate(p, taken.look, this.freshName(), taken.restore, near.at);
    this.api.onFriend?.();
    this.api.toast(`${f.name} vous accompagne. Dans la roue : main, discussion, câlins, jeux et danses.`);
    this.bubble(f.body.group.position, pick(YES));
    sound.star();
    return f;
  }

  addMate(p, look, name, restore = null, from = null) {
    const w = p.walk;
    const full = { age: w.hero.rider.look.age === 'enfant' ? 'enfant' : 'adulte', ...look };
    const body = new Humanoid({ outline: 0.009, ...full });
    body.group.scale.setScalar(1.25);
    this.group.add(body.group);
    this.api.applyStyle(body.group);
    if (from) body.group.position.set(from.x, w.pos.y, from.z);
    else body.group.position.set(w.pos.x - Math.sin(w.facing) * 1.6, w.pos.y, w.pos.z - Math.cos(w.facing) * 1.6);
    const f = { body, look: full, name, restore, to: w, phase: 0, facing: w.facing, holding: null };
    this.companions.push(f);
    return f;
  }

  // Au revoir : il s'éloigne en saluant.
  sendFriend(p) {
    this.part(this.mateOf(p), p.walk.pos);
  }

  part(f, from) {
    if (!f) return;
    this.duo.drop(f);
    if (f.perch) f.perch.stance = null;
    f.perch = null;
    this.releaseHand(f);
    this.alight(f);
    const at = f.body.group.position;
    f.leaving = 2.6;
    f.away = Math.atan2(at.x - from.x, at.z - from.z);
    f.body.group.visible = true;
    this.bubble(at, 'À bientôt !');
    this.api.toast(f.restore ? `${f.name} reprend sa promenade.` : `${f.name} vous salue et s’en va.`);
  }

  walkAway(f, dt, time) {
    const at = f.body.group.position, host = this.walkers[0].walk;
    at.x += Math.sin(f.away) * 1.3 * dt;
    at.z += Math.cos(f.away) * 1.3 * dt;
    host.obstacles.resolve(at, 0.32, at.y);
    at.y = host.floorAt(at.x, at.z, at.y);
    f.phase += dt * cadence(1.3);
    f.body.group.rotation.y = f.away;
    f.body.walk(f.phase, gait(1.3), time);
    if (f.leaving > 1.2) f.body.hand(1, 0.45, 1.72 + Math.sin(time * 11) * 0.06, 0.12);
    f.body.blink(time, 0.8);
    if ((f.leaving -= dt) > 0) return;
    this.group.remove(f.body.group);
    f.restore?.(); // le passant retrouve sa place dans le parc
    this.companions.splice(this.companions.indexOf(f), 1);
  }

  // ---------- Sur les manèges, avec vous ----------
  aboard(f, player, time) {
    const guest = player.guest, base = guest.base;
    f.body.group.visible = false;
    f.perch = f.duo = f.tag = null;
    this.releaseHand(f);
    // La seconde place s'il n'y a que vous et qu'elle est voisine ; sinon, serré contre vous.
    const shared = guest.mates.some((g) => g.base === base) || this.companions.some((o) => o !== f && o.aboard?.base === base);
    const wanted = !shared && base.second && guest.riding === base ? 'second' : 'beside';
    if (f.aboard?.base !== base || f.aboard.wanted !== wanted) {
      this.alight(f);
      const rider = (f.rider ??= new Passenger());
      rider.own ??= rider.group.scale.x;
      let seat = guest.riding.seat, free = null, how = 'beside';
      if (wanted === 'second') {
        const other = base.second();
        other.board?.(time);
        // Une autre nacelle, à plusieurs mètres : on reste ensemble dans la vôtre.
        if (other.seat.getWorldPosition(hand).distanceTo(guest.riding.seat.getWorldPosition(tmp)) < 4.5) {
          seat = other.seat;
          how = 'second';
          free = () => other.leave?.();
        } else other.leave?.();
      }
      rider.sitOn(seat, f.look, base.pose);
      rider.group.scale.setScalar(rider.own / (base.scale ?? 1));
      this.api.applyStyle(rider.group);
      f.aboard = { base, wanted, how, free, guest };
    }
    if (f.aboard.how === 'beside') {
      // À cheval ou suspendu, on se met l'un derrière l'autre ; assis, côte à côte.
      const behind = ['straddle', 'hang', 'fly', 'slide'].includes(base.pose);
      if (!f.rider.motion) f.rider.group.position.set(behind ? 0 : 0.34, 0, behind ? -0.46 : 0);
      if (!behind && !guest.rider.motion) guest.rider.group.position.x = -0.3;
    }
    f.rider.update(time);
  }

  alight(f) {
    if (!f.aboard) return;
    const { guest, how, free } = f.aboard;
    if (how === 'beside' && guest.riding) guest.rider.group.position.x = 0;
    f.rider.group.removeFromParent();
    free?.();
    f.aboard = null;
    f.landed = true;
  }

  releaseHand(f) {
    if (f?.holding?.stance?.kind === 'hand') f.holding.stance = null;
    if (f) f.holding = null;
  }

  toggleHand(p) {
    const w = p.walk;
    if (w.tether) return w.letGo();
    const follower = this.walkers.find((o) => o.walk.tether?.walk === w);
    if (follower) return follower.walk.letGo();
    let f = this.mateOf(p);
    if (f?.holding === w) return this.releaseHand(f);
    // Personne avec vous : on tend la main au passant.
    f ??= this.recruit(p);
    if (!f) return;
    if (this.held(p)) this.drop(this.held(p));
    f.to = w;
    f.holding = w;
    w.stance = { kind: 'hand', arm: 0 }; // l'ami marche à droite
    w.hero.act = null;
    sound.note(9, 0.12);
    this.api.toast(`Main dans la main avec ${f.name}.`);
  }

  holdPartner(p, partner) {
    const a = p.walk, b = partner.walk;
    if (this.held(p)) this.drop(this.held(p));
    if (this.held(partner)) this.drop(this.held(partner));
    // Celui qui le demande mène ; l'autre suit, du côté où il se trouve.
    const side = (b.pos.x - a.pos.x) * -Math.cos(a.facing) + (b.pos.z - a.pos.z) * Math.sin(a.facing) >= 0 ? 1 : -1;
    b.tether = { walk: a, side };
    a.stance = { kind: 'hand', arm: side > 0 ? 0 : 1 };
    a.hero.act = b.hero.act = null;
    sound.note(9, 0.12);
    this.api.toast(`Le joueur ${p.n} mène la promenade. Joueur ${partner.n} : ${this.api.label(partner, 'a')} pour lâcher la main.`);
  }

  highFive(p) {
    const w = p.walk, partner = this.partner(p);
    w.emote('tape');
    const meet = () => {
      sound.hiss(0.08, { freq: 1700, q: 1.4, gain: 0.7 });
      this.park.effects.confetti.burst(tmp.copy(w.pos).setY(w.pos.y + 2.1), 24, 2.4, 0.3);
    };
    if (partner) {
      partner.walk.facing = Math.atan2(w.pos.x - partner.walk.pos.x, w.pos.z - partner.walk.pos.z);
      w.facing = partner.walk.facing + Math.PI;
      partner.walk.emote('tape');
      // Les deux mains se joignent au milieu : le partenaire fait le pas qui manque.
      for (const o of [w, partner.walk]) if (o.hero.act?.id === 'tape') o.hero.act.meet = true;
      this.step = { o: partner.walk, x: w.pos.x + Math.sin(w.facing) * 0.78, z: w.pos.z + Math.cos(w.facing) * 0.78, left: 0.4 };
      setTimeout(meet, 500);
      w.reward('Tape là !', 40);
      return;
    }
    const f = this.mateOf(p);
    if (f) {
      f.five = 1.3;
      setTimeout(meet, 500);
      return;
    }
    const near = this.passerbyNear(p);
    if (near) {
      near.hello(w.pos.x, w.pos.z);
      setTimeout(meet, 500);
    } else this.api.toast('Personne à portée de main. Appelez un ami ou approchez-vous d’un passant.');
  }

  // 245. Une valse à deux : face à face, sur la même mesure.
  danceTogether(p, partner) {
    const w = p.walk, f = this.mateOf(p);
    this.releaseHand(f);
    if (partner) {
      const o = partner.walk;
      o.facing = Math.atan2(w.pos.x - o.pos.x, w.pos.z - o.pos.z);
      w.facing = o.facing + Math.PI;
      w.stance = o.stance = null;
      o.tether = null;
      // S'il est un peu loin, le partenaire fait le pas qui manque.
      this.step = { o, x: w.pos.x + Math.sin(w.facing) * 1.1, z: w.pos.z + Math.cos(w.facing) * 1.1, left: 0.5 };
      o.emote('valse');
      w.emote('valse');
      w.reward('Danse à deux', 120);
      o.reward('Danse à deux', 120);
    } else if (f) {
      f.dancing = true;
      w.stance = null;
      w.emote('valse');
      w.reward('Danse à deux', 120);
    }
    sound.star();
  }

  stepFriend(dt, time) {
    for (const f of [...this.companions]) this.stepMate(f, dt, time);
  }

  stepMate(f, dt, time) {
    if (f.leaving !== undefined) return this.walkAway(f, dt, time);
    const player = this.walkers.find((p) => p.walk === f.to);
    // Le joueur est parti : son compagnon aussi.
    if (!player) return this.part(f, this.walkers[0].walk.pos);
    if (player.guest.riding) return this.aboard(f, player, time);
    this.alight(f);
    const w = player.walk, body = f.body, at = body.group.position;
    body.group.visible = !w.course;
    if (f.landed) {
      // Descendu du manège : le voilà à côté de vous.
      f.landed = false;
      at.set(w.pos.x - Math.cos(w.facing) * 1.1, w.pos.y, w.pos.z + Math.sin(w.facing) * 1.1);
    }
    if (f.holding && (w.hero.id !== 'walk' || w.stance?.kind !== 'hand')) this.releaseHand(f);
    if (f.perch && (f.perch !== w || w.hero.id !== 'walk' || w.stance?.kind !== 'porter')) {
      // Descendu : à côté du porteur.
      at.set(f.perch.pos.x - Math.cos(f.perch.facing) * 0.9, f.perch.pos.y, f.perch.pos.z + Math.sin(f.perch.facing) * 0.9);
      f.perch = null;
    }
    if (f.perch) {
      at.set(w.pos.x - Math.sin(w.facing) * 0.05, w.pos.y + 0.72, w.pos.z - Math.cos(w.facing) * 0.05);
      body.group.rotation.y = f.facing = w.facing;
      body.walk(0, 0, time);
      stance(body, { stance: { kind: 'epaules' }, time });
      return body.blink(time, 0.5);
    }
    if (f.duo) {
      // Un geste à deux : il reste face à vous et fait sa part.
      at.y = w.floorAt(at.x, at.z, w.pos.y);
      body.walk(0, 0, time);
      const d = f.duo, s = { move: { dy: 0, ry: 0 }, beat: w.beat };
      d.t = Math.min(d.time, d.t + dt);
      actPose(body, s, { id: 'duo', t: d.t, k: d.t / d.time, duo: d.duo });
      body.group.position.y += s.move.dy;
      body.group.rotation.y = f.facing + s.move.ry;
      return body.blink(time, 0.6);
    }
    if (f.tag) {
      const { heading, speed: run } = f.tag;
      at.y = w.floorAt(at.x, at.z, w.pos.y) + (f.hop ?? 0);
      f.facing = heading;
      if (run > 0.3) f.phase += dt * cadence(run);
      body.group.rotation.y = heading;
      body.walk(f.phase, gait(run), time, f.hop > 0.05 ? 1 : 0);
      return body.blink(time, 0);
    }
    const holding = f.holding === w;
    const dance = w.hero.act && DANCES.has(w.hero.act.id) ? w.hero.act : null;
    if (!dance) f.dancing = false;
    const side = f.dancing ? 0 : holding ? 0.72 : 1.1, behind = f.dancing ? -1.3 : holding ? 0 : 1.2; // en dansant : face à vous
    const goal = tmp.set(w.pos.x - Math.cos(w.facing) * side - Math.sin(w.facing) * behind, w.pos.y, w.pos.z + Math.sin(w.facing) * side - Math.cos(w.facing) * behind);
    const far = Math.hypot(goal.x - at.x, goal.z - at.z);
    if (far > 14) at.copy(goal);
    const pace = holding ? far * 12 : Math.min(9, far * 2.6);
    const move = far > (holding ? 0.01 : 0.25) ? Math.min(far, pace * dt) : 0;
    if (move) {
      const dir = Math.atan2(goal.x - at.x, goal.z - at.z);
      at.x += Math.sin(dir) * move;
      at.z += Math.cos(dir) * move;
      if (!holding) f.facing = dir;
    }
    if (holding || !move) f.facing = holding ? w.facing : Math.atan2(w.pos.x - at.x, w.pos.z - at.z);
    if (!holding) w.grid.resolve(at, 0.32, at.y);
    at.y = w.floorAt(at.x, at.z, w.pos.y);
    const speed = holding ? Math.hypot(w.vel.x, w.vel.z) : move / Math.max(dt, 1e-3);
    if (speed > 0.3) f.phase = holding ? w.phase : f.phase + dt * cadence(speed);
    body.group.rotation.y += Math.atan2(Math.sin(f.facing - body.group.rotation.y), Math.cos(f.facing - body.group.rotation.y)) * Math.min(1, dt * 10);
    body.walk(f.phase, gait(speed), time);
    if (holding) body.hand(1, 0.41, 0.9, 0.03);
    // Vous dansez à côté de lui : il danse aussi.
    if (dance && !move && far < 4) {
      const s = { move: { dy: 0, ry: 0 }, beat: w.beat };
      actPose(body, s, { id: dance.id, t: dance.t, k: Math.min(1, dance.t / dance.time) });
      body.group.position.y += s.move.dy;
      body.group.rotation.y = f.facing + s.move.ry;
    }
    if (f.five > 0) {
      f.five -= dt;
      body.hand(1, 0.24, 1.72, 0.36);
    }
    body.blink(time, w.hero.act ? 0.6 : 0);
  }

  // ---------- Discuter avec un passant ----------
  bubble(at, text) { this.park.folk.shout({ at: at.clone(), h: 1.25 }, text, 3); }

  talk(p) {
    const w = p.walk, f = this.mateOf(p);
    // La personne devant vous, sinon celle qui vous accompagne.
    const who = this.passerbyNear(p) ?? (f ? { at: f.body.group.position, h: 1.25, hello: () => {}, name: f.name } : null);
    if (!who) return;
    w.facing = Math.atan2(who.at.x - w.pos.x, who.at.z - w.pos.z);
    who.hello(w.pos.x, w.pos.z);
    const speaker = who.person ?? who;
    const hello = pick(HELLOS);
    this.park.folk.shout(speaker, hello, 3.2);
    w.hero.say('salut');
    const answer = (topic) => {
      this.api.fete.screen.close();
      p.guest.tell(topic.say);
      setTimeout(() => {
        const reply = pick(topic.replies);
        this.park.folk.shout(speaker, reply, 4);
        who.hello(w.pos.x, w.pos.z, topic.label === 'Une blague' ? 'bravo' : 'salut');
        this.api.toast(reply);
        if (topic.label === 'Une blague') w.emote('rire');
      }, 1500);
    };
    this.api.fete.show({
      kind: 'discussion',
      title: who.name ? `Discuter avec ${who.name}` : 'Discuter',
      text: `« ${hello} »`,
      items: [
        ...TOPICS.map((topic) => ({ label: topic.label, sub: topic.say, run: () => answer(topic) })),
        { label: 'Au revoir', sub: 'Bonne fête !', run: () => { this.api.fete.screen.close(); p.guest.tell('Bonne fête !'); w.emote('wave'); } },
      ],
    });
    // À la manette, la première réplique est déjà choisie.
    this.api.select(document.querySelector('#fete-screen .grid button'));
  }

  // ---------- Regard, tournis, réactions, figures ----------
  attention(p, time) {
    const w = p.walk;
    let look = null;
    const near = (at, far) => Math.hypot(at.x - w.pos.x, at.z - w.pos.z) < far;
    const flying = this.balls.find((b) => b.awake && !b.holder && b.vel.lengthSq() > 3 && near(b.pos, 16));
    const busy = this.walkers.find((o) => o !== p && (o.walk.hero.act || o.walk.hero.fall) && near(o.walk.pos, 11));
    if (flying) look = flying.pos;
    else if (busy) look = tmp.copy(busy.walk.pos).setY(busy.walk.pos.y + 1.6);
    else if (this.mateOf(p) && !w.tether && near(this.mateOf(p).body.group.position, 2.2) && Math.sin(time * 0.6) > 0.3) look = tmp.copy(this.mateOf(p).body.group.position).setY(w.pos.y + 1.6);
    else {
      const talker = this.park.folk.requests.find((r) => near(r.p.at, 8));
      if (talker) look = tmp.copy(talker.p.at).setY(talker.p.at.y + 1.5 * (talker.p.h ?? 1));
    }
    w.interest = look ? (w.lookAt ??= new THREE.Vector3()).copy(look) : null;
  }

  rides(p, dt) {
    const g = p.guest, riding = g.riding, s = (p.thrill ??= { ride: null, time: 0, wait: 3, y: 0, vy: 0 });
    if (!riding) {
      // 207. En descendant d'un manège qui tourne, la tête tourne encore.
      if (s.ride && SPINNY.has(s.ride) && s.time > 6 && p.walk.comfort !== true) {
        p.walk.dizzySpin = 3.6;
        this.api.toast('La tête vous tourne un peu…');
      }
      s.ride = null;
      s.time = 0;
      return;
    }
    const id = g.base.id;
    riding.seat.getWorldPosition(tmp);
    const vy = s.ride === id ? (tmp.y - s.y) / Math.max(dt, 1e-3) : 0;
    s.ride = id;
    s.y = tmp.y;
    s.time += dt;
    s.wait -= dt;
    s.scream = (s.scream ?? 0) - dt;
    // 206. La chute fait crier, même si l'on riait l'instant d'avant ; les tasses donnent le fou rire.
    if (vy < -4.5 && s.scream <= 0) {
      s.scream = 4;
      return this.react(p, 'peur', 4);
    }
    if (s.wait > 0) return;
    if (vy > 5 && s.time > 3) this.react(p, 'joie', 6);
    else if (LAUGH.has(id) && s.time > 4) this.react(p, 'rire', 7);
    else if (!CALM.has(id) && s.time > 7) this.react(p, 'joie', 14);
  }

  // Des étoiles tournent autour de la tête tant que le tournis dure.
  stars(p, dt, time) {
    const w = p.walk;
    if (w.dizzySpin <= 0 || p.guest.riding) return;
    p.spark = (p.spark ?? 0) - dt;
    if (p.spark > 0) return;
    p.spark = 0.09;
    const a = time * 6.5;
    this.park.effects.spray.emit(tmp.set(w.pos.x + Math.cos(a) * 0.42, w.pos.y + 2.45, w.pos.z + Math.sin(a) * 0.42), other.set(0, 1.1, 0), '#ffd23f', 0.17);
  }

  react(p, kind, wait = 5) {
    if (p.thrill) p.thrill.wait = wait;
    p.guest.rider.react(kind);
    // Sur un manège, le visage réagit sans un son : on ne crie que sur sa touche.
    if (!p.guest.riding) p.walk.hero.say({ peur: 'peur', joie: 'youpi', rire: 'rire', surprise: 'oh' }[kind]);
  }

  // 217. Les deux manches ensemble, en l'air : la figure se compose.
  compose(p, left, right) {
    const w = p.walk, hero = w.hero;
    if (!WHEELED.has(hero.id) || hero.fall || (hero.act && hero.act.id !== 'combo') || w.pos.y < w.floorAt(w.pos.x, w.pos.z) + 0.12) return false;
    if (hero.act) return true; // une seule à la fois
    // Un petit élan de plus, pour avoir le temps de la finir.
    w.vy = Math.max(w.vy, 4.8);
    const side = (v) => (Math.abs(v.x) > Math.abs(v.y) ? (v.x < 0 ? 'left' : 'right') : v.y < 0 ? 'up' : 'down');
    const a = side(left), b = side(right), TAU = Math.PI * 2;
    const [name1, turn1, nose] = { left: ['Frontside', TAU, 0], right: ['Backside', -TAU, 0], up: ['Nose', 0, 0.5], down: ['Tail', 0, -0.5] }[a];
    const [name2, flip, turn2, roll] = { up: ['grab', 0, 0, 0.7], down: ['flip', TAU, 0, 0], left: ['360', 0, TAU, 0], right: ['vrille', 0, -TAU, 0.55] }[b];
    const name = `${name1} ${name2}`;
    hero.act = { id: 'combo', name, time: 0.42, t: 0, points: 220 + (turn1 && (flip || turn2) ? 90 : 0), spin: [flip, turn1 + turn2, roll, nose] };
    sound.hiss(0.3, { freq: 600, q: 1, gain: 0.25, to: 2200 });
    return true;
  }

  paintGauges() {
    for (const [i, d] of this.gauges.entries()) {
      const p = this.walkers[i], b = this.api.app.mode === 'walk' ? p?.walk.balance : null;
      d.hidden = !b;
      if (!b) continue;
      d.firstChild.style.left = `${50 + b.x * 46}%`;
      d.classList.toggle('bord', Math.abs(b.x) > 0.65);
    }
  }

  // À chaque image de la promenade.
  update(dt, time) {
    this.clock += dt;
    this.stepBalls(dt);
    this.duo.update(dt);
    this.stepFriend(dt, time);
    if (this.step) this.approach(dt);
    for (const p of this.walkers) {
      this.rides(p, dt);
      if (this.clock > 0.25) this.attention(p, time);
      this.stars(p, dt, time);
    }
    if (this.clock > 0.25) this.clock = 0;
    this.paintGauges();
  }

  // Le petit pas d'un joueur vers l'autre, en douceur.
  approach(dt) {
    const { o, x, z, left } = this.step, k = Math.min(1, dt / left);
    o.pos.x += (x - o.pos.x) * k;
    o.pos.z += (z - o.pos.z) * k;
    o.obstacles.resolve(o.pos, o.hero.travel.radius, o.pos.y);
    if ((this.step.left -= dt) <= 0) this.step = null;
  }

  // Hors de la promenade : plus de roue ni de jauge à l'écran.
  hide() {
    for (const w of this.wheels) if (w.isOpen) w.close();
    for (const d of this.gauges) d.hidden = true;
    this.duo.clear();
  }
}
