// Ceux qui vous suivent : la peluche sur l'épaule dans les manèges (163), l'animal qui apprend des
// tours (198) et la traînée achetée à la boutique.
import { THREE, mat, mesh, applyStyle } from '../core.js';
import { paint, box, cyl, ball, cone, put, group } from '../park/kit.js';
import { plush, PLUSH_NAMES } from '../stands/kit.js';
import { sound } from '../audio.js';
import { EFFECTS, TRICKS, PET_PRICE, COMPANION_PRICE } from './catalogue.js';
import { node, gauge } from './outils.js';

const PETS = { chien: ['Le chien Pompon', '#c98d66', '#6b4a2a'], chat: ['La chatte Praline', '#d8d2c8', '#8a7a6a'], renard: ['Le renard Grenadine', '#e8702a', '#fff4e4'] };
const DURATION = { assis: 2.4, saut: 1, tour: 1.4, roulade: 1.6 };

function animal(kind) {
  const [, coat, mark] = PETS[kind];
  const g = new THREE.Group();
  const body = group(g);
  const skin = paint(coat, { rough: 0.95 }), trim = paint(mark, { rough: 0.95 }), dark = paint('#1d1a22', { rough: 0.4 });
  put(body, new THREE.CapsuleGeometry(0.16, 0.34, 6, 14), skin, [0, 0.34, 0], [Math.PI / 2, 0, 0]);
  const head = group(body, 0, 0.52, 0.3);
  put(head, ball(0.15, 16, 12), skin, [0, 0, 0]);
  put(head, ball(0.08, 10, 8), trim, [0, -0.04, 0.13], undefined, [1, 0.85, 1.2]);
  put(head, ball(0.03, 8, 6), dark, [0, -0.01, 0.23]);
  for (const s of [-1, 1]) {
    put(head, ball(0.022, 8, 6), dark, [s * 0.06, 0.05, 0.13]);
    if (kind === 'chien') put(head, new THREE.CapsuleGeometry(0.04, 0.1, 4, 8), trim, [s * 0.14, -0.01, 0], [0, 0, s * 0.35]);
    else put(head, cone(0.05, 0.14, 8), skin, [s * 0.08, 0.17, -0.01], [0, 0, -s * 0.25]);
  }
  const legs = [[-0.09, 0.18], [0.09, 0.18], [-0.09, -0.18], [0.09, -0.18]].map(([x, z]) => {
    const leg = group(body, x, 0.28, z);
    put(leg, new THREE.CapsuleGeometry(0.045, 0.16, 4, 8), skin, [0, -0.13, 0]);
    return leg;
  });
  const tail = group(body, 0, 0.42, -0.32);
  put(tail, new THREE.CapsuleGeometry(kind === 'renard' ? 0.085 : 0.04, 0.22, 4, 10), skin, [0, 0.1, -0.08], [-0.7, 0, 0]);
  if (kind === 'renard') put(tail, ball(0.085, 10, 8), trim, [0, 0.2, -0.18]);
  g.scale.setScalar(1.15);
  return { g, body, head, legs, tail };
}

export class Compagnons {
  constructor(envie) {
    this.envie = envie;
    this.toys = [];
    this.pet = null;
    this.trick = null;
    this.spark = 0;
    this.refresh();
  }

  get data() { return this.envie.data; }

  // Pose la peluche sur les épaules et fait entrer l'animal, selon les choix enregistrés.
  refresh() {
    const { players, riders, scene } = this.envie.game;
    for (const toy of this.toys) toy.removeFromParent();
    this.toys = [];
    const toy = this.data.equip.peluche;
    if (toy && this.envie.owns('compagnon:peluche')) {
      // À pied, sur les manèges du parc et dans la barque, ce n'est pas le même personnage.
      const { hero } = players[0].walk;
      for (const spine of [hero.rider.spine, players[0].guest.rider.body.spine, riders[0].body.spine]) {
        const p = plush(toy.kind, toy.color, 0.34);
        p.position.set(0.21, 0.44, -0.03);
        p.userData.guest = true;
        applyStyle(p);
        spine.add(p);
        this.toys.push(p);
      }
    }
    const kind = this.data.equip.animal;
    if (this.pet && this.pet.kind !== kind) {
      this.pet.g.removeFromParent();
      this.pet = null;
    }
    if (kind && !this.pet && this.envie.owns('animal')) {
      this.pet = { kind, ...animal(kind) };
      const at = players[0].walk.pos;
      this.pet.g.position.set(at.x - 1.4, 0, at.z - 1);
      this.pet.g.userData.guest = true;
      applyStyle(this.pet.g);
      scene.add(this.pet.g);
    }
  }

  // ---------- Les écrans ----------
  home() {
    const owns = this.envie.owns.bind(this.envie);
    const toy = this.data.equip.peluche;
    const items = [
      owns('compagnon:peluche')
        ? { label: 'Ma peluche de manège', sub: toy ? `${PLUSH_NAMES[toy.kind]} : changer ou retirer` : 'La choisir', run: () => this.pick() }
        : { label: 'Une peluche qui m’accompagne', sub: `${COMPANION_PRICE} jetons`, disabled: this.envie.jetons < COMPANION_PRICE, run: () => this.envie.boutique.buy('compagnon:peluche', 'Une peluche de manège', COMPANION_PRICE, () => this.pick()) },
      owns('animal')
        ? { label: 'Mon animal', sub: 'Son nom et ses tours', run: () => this.train() }
        : { label: 'Adopter un animal', sub: `${PET_PRICE} jetons`, disabled: this.envie.jetons < PET_PRICE, run: () => this.envie.boutique.buy('animal', 'Un animal de compagnie', PET_PRICE, () => this.adopt()) },
      this.envie.back(() => this.envie.boutique.home()),
    ];
    this.envie.show('Compagnons', 'Ils vous suivent dans le parc et jusque dans les manèges.', items, this.envie.boutique.header());
  }

  pick() {
    const list = [...(this.data.rare ?? []), ...this.envie.game.stands.prizes];
    const seen = new Map(list.map((p) => [`${p.kind}${p.color}`, p]));
    const toys = [...seen.values()].slice(-7);
    if (!toys.length) toys.push({ kind: 'ours', color: '#c98d66' });
    this.envie.show('Choisir ma peluche', 'Elle s’installe sur votre épaule.', [
      ...toys.map((p) => ({ label: PLUSH_NAMES[p.kind], sub: p.shade ?? 'De votre collection', run: () => { this.envie.equip('peluche', { kind: p.kind, color: p.color }); this.home(); } })),
      { label: 'Aucune', sub: 'La laisser se reposer', run: () => { this.envie.equip('peluche', null); this.home(); } },
      this.envie.back(() => this.home()),
    ]);
  }

  adopt() {
    this.envie.show('Qui voulez-vous adopter ?', '', Object.entries(PETS).map(([kind, [name]]) => ({ label: name, sub: 'Vous suit partout dans le parc', run: () => { this.envie.equip('animal', kind); this.train(); } })));
  }

  train() {
    const tricks = (this.data.tricks ??= {});
    const kind = this.data.equip.animal ?? 'chien';
    const box = node('div', 'envie-liste');
    for (const t of TRICKS) box.append(gauge(t.name, tricks[t.id] ?? 0, 3));
    box.append(node('p', 'note', 'Trois séances réussies suffisent pour apprendre un tour. Saluez, et il vous en montre un.'));
    this.envie.show(PETS[kind][0], '', [
      ...TRICKS.map((t) => ((tricks[t.id] ?? 0) >= 3
        ? { label: `Faire « ${t.name} »`, sub: 'Appris', run: () => { this.envie.close(); this.perform(t.id); } }
        : { label: `Apprendre « ${t.name} »`, sub: 'Une séance', run: () => this.lesson(t) })),
      { label: 'Changer d’animal', sub: 'Chien, chatte ou renard', run: () => this.adopt() },
      { label: this.data.equip.animal ? 'Le laisser au panier' : 'L’appeler', sub: '', run: () => { this.envie.equip('animal', this.data.equip.animal ? null : kind); this.home(); } },
      this.envie.back(() => this.home()),
    ], box);
  }

  // Une séance : l'animal essaie ; il réussit plus souvent à mesure qu'il apprend.
  lesson(t) {
    const tricks = this.data.tricks;
    const done = tricks[t.id] ?? 0;
    const ok = Math.random() < 0.6 + done * 0.15;
    this.perform(ok ? t.id : 'assis');
    if (ok) {
      tricks[t.id] = done + 1;
      this.envie.touch();
      if (tricks[t.id] >= 3) {
        this.envie.announce(`Tour appris : ${t.name} !`, true);
        this.envie.add('dressage');
      } else this.envie.game.toast('Bravo, c’est presque ça !');
    } else this.envie.game.toast('Il s’assied et vous regarde. Encore une fois ?');
    this.train();
  }

  perform(id) {
    if (!this.pet) return;
    this.trick = { id, t: 0 };
    sound.tone(560, 0.12, { type: 'square', gain: 0.05, to: 780 });
    sound.tone(560, 0.12, { type: 'square', gain: 0.05, to: 780, delay: 0.22 });
  }

  // ---------- Chaque image ----------
  update(dt, time) {
    const { app, players, spray } = this.envie.game;
    const me = players[0], walk = me.walk;
    this.trail(dt, walk, spray);
    if (this.pet) this.follow(dt, time, app, me);
    // Saluer fait faire un tour à l'animal.
    const waving = walk.hero.act?.id === 'wave';
    if (waving && !this.waved && this.pet) {
      const known = Object.entries(this.data.tricks ?? {}).filter(([, n]) => n >= 3);
      if (known.length) this.perform(known[Math.floor(Math.random() * known.length)][0]);
    }
    this.waved = waving;
    if (app.mode === 'coaster') this.aboard(this.envie.game.voyages.world?.train);
  }

  // Dans les grands voyages, on ne se voit pas : la peluche se perche à l'avant du wagon, sur un petit mât.
  aboard(train) {
    if (!train) return;
    const toy = this.envie.owns('compagnon:peluche') ? this.data.equip.peluche : null;
    const key = toy ? `${toy.kind}${toy.color}` : '';
    if ((train.toyKey ?? '') === key) return;
    train.toy?.removeFromParent();
    train.toy = null;
    train.toyKey = key;
    if (!toy) return;
    train.toy = new THREE.Group();
    train.toy.position.set(0.7, 0, 1.2);
    put(train.toy, cyl(0.025, 0.025, 0.66, 8), paint('#ffc531', { rough: 0.3, metal: 0.7 }), [0, 1.02, 0]);
    const perched = plush(toy.kind, toy.color, 0.27);
    perched.position.y = 1.36;
    perched.rotation.y = Math.PI;
    train.toy.add(perched);
    applyStyle(train.toy);
    train.cars[0].car.add(train.toy);
  }

  trail(dt, walk, spray) {
    const effect = EFFECTS[this.data.equip.effet];
    if (!effect || !this.envie.owns(`effet:${this.data.equip.effet}`) || this.envie.game.app.mode !== 'walk') return;
    if (Math.hypot(walk.vel.x, walk.vel.z) < 1.5 || (this.spark -= dt) > 0) return;
    this.spark = 0.05;
    this.tone = ((this.tone ?? 0) + 1) % effect.colors.length;
    const p = new THREE.Vector3(walk.pos.x + (Math.random() - 0.5) * 0.5, walk.pos.y + 0.3 + Math.random() * 0.9, walk.pos.z + (Math.random() - 0.5) * 0.5);
    spray.emit(p, new THREE.Vector3((Math.random() - 0.5) * 0.6, this.data.equip.effet === 'bulles' ? 1.6 : 0.8, (Math.random() - 0.5) * 0.6), effect.colors[this.tone], 0.6);
  }

  follow(dt, time, app, me) {
    const pet = this.pet, walk = me.walk;
    pet.g.visible = app.mode === 'walk' && !me.guest.riding;
    if (!pet.g.visible) return;
    const at = pet.g.position;
    // Un pas derrière, un pas à côté.
    const goal = new THREE.Vector3(walk.pos.x - Math.sin(walk.facing) * 1.3 + Math.cos(walk.facing) * 0.8, walk.pos.y, walk.pos.z - Math.cos(walk.facing) * 1.3 - Math.sin(walk.facing) * 0.8);
    const dx = goal.x - at.x, dz = goal.z - at.z, d = Math.hypot(dx, dz);
    if (d > 22) at.copy(goal);
    let speed = 0;
    if (d > 0.35 && !this.trick) {
      speed = Math.min(d * 3, 16);
      const step = Math.min(d, speed * dt);
      at.x += (dx / d) * step;
      at.z += (dz / d) * step;
      walk.obstacles.resolve(at, 0.25, walk.pos.y);
      pet.g.rotation.y = Math.atan2(dx, dz);
    } else {
      const face = Math.atan2(walk.pos.x - at.x, walk.pos.z - at.z);
      pet.g.rotation.y += Math.atan2(Math.sin(face - pet.g.rotation.y), Math.cos(face - pet.g.rotation.y)) * Math.min(1, dt * 5);
    }
    at.y += (walk.floorAt(at.x, at.z) - at.y) * Math.min(1, dt * 10);
    const pace = Math.min(1, speed / 4);
    pet.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(time * 11 + (i % 3 ? Math.PI : 0)) * 0.8 * pace));
    pet.tail.rotation.z = Math.sin(time * (speed ? 9 : 4)) * 0.5;
    pet.head.rotation.x = Math.sin(time * 1.7) * 0.08;
    pet.body.position.y = Math.abs(Math.sin(time * 11)) * 0.05 * pace;
    pet.body.rotation.set(0, 0, 0);
    const t = this.trick;
    if (!t) return;
    t.t += dt;
    const k = Math.min(1, t.t / DURATION[t.id]);
    if (t.id === 'assis') {
      pet.body.rotation.x = -0.5 * Math.sin(Math.min(1, k * 3) * (Math.PI / 2)) * (k > 0.85 ? (1 - k) / 0.15 : 1);
      pet.body.position.y = -0.05 * Math.min(1, k * 3);
    } else if (t.id === 'saut') pet.body.position.y = Math.sin(k * Math.PI) * 0.9;
    else if (t.id === 'tour') pet.body.rotation.y = k * Math.PI * 4;
    else {
      pet.body.rotation.z = k * Math.PI * 2;
      pet.body.position.y = Math.sin(k * Math.PI) * 0.45;
    }
    if (k >= 1) this.trick = null;
  }
}
