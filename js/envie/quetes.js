// Les quêtes du parc : la chasse au trésor (175), l'enquête sur la mascotte (176), les services à
// rendre (177), les amitiés (178) et le stand que l'on tient soi-même (179).
import { THREE, mat, applyStyle } from '../core.js';
import { paint, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { actor, poses, stall, today } from '../fete/outils.js';
import { plush } from '../stands/kit.js';
import { sound } from '../audio.js';
import { TREASURE, WITNESSES, HIDEOUT, FRIENDS, FRIEND_GIFTS, SERVICES, DISHES, CUSTOMERS } from './catalogue.js';
import { freeSpot, addSpot, showSpot, context, solid, node, gauge } from './outils.js';

export class Aventures {
  constructor(envie) {
    this.envie = envie;
    this.park = envie.game.park;
    this.walk = envie.game.walk;
    this.root = new THREE.Group();
    envie.game.scene.add(this.root);
    this.people = [];
    this.shop = null;
    this.buildTreasure();
    this.buildInquiry();
    this.buildFriends();
    this.buildServices();
    this.buildShop();
    this.sync();
    applyStyle(this.root);
  }

  get data() { return this.envie.data; }
  get state() { return (this.data.quests ??= { treasure: -1, inquiry: -1, services: {}, friends: {} }); }

  person(x, z, name, color) {
    const body = actor(this.root, x, z, Math.atan2(-x, 7 - z), 1.02);
    const plate = board(name, color, Math.min(3.6, 1.2 + name.length * 0.16), 0.5);
    plate.position.set(0, 2.45, 0);
    body.group.add(plate);
    solid(this.walk, x, z, 0.45);
    const who = { body, plate, x, z, pose: poses.stand };
    this.people.push(who);
    return who;
  }

  say(who, text, ms = 6000) {
    this.envie.game.toast(`${who} : ${text}`);
  }

  // ---------- 175. La chasse au trésor ----------
  buildTreasure() {
    const [hx, hz] = freeSpot(this.park, -5, 26, 0.9);
    const host = this.person(hx, hz, 'La cartographe', '#2f9a7a');
    host.pose = poses.wave;
    const [sx, sz] = freeSpot(this.park, hx + 1.8, hz, 0.8, 8);
    addSpot(this.park, sx, sz, 'Parler à la cartographe', 'Parler', () => this.treasureTalk(), 1.5);
    this.papers = TREASURE.map((step, i) => {
      const [x, z] = freeSpot(this.park, step.at[0], step.at[1], 0.8, step.r + 8);
      const g = group(this.root, x, 0, z);
      if (i < TREASURE.length - 1) {
        put(g, box(0.55, 0.04, 0.4, 0.01), paint('#f7ecd0'), [0, 0.75, 0], [0.35, 0.5, 0]);
        put(g, cyl(0.04, 0.04, 0.7, 6), paint('#9a6a3c'), [0, 0.35, 0]);
      } else {
        put(g, box(1, 0.6, 0.7, 0.08), paint('#8a5630'), [0, 0.3, 0]);
        put(g, cyl(0.35, 0.35, 1, 16), paint('#9a6a3c'), [0, 0.6, 0], [0, 0, Math.PI / 2]);
        for (const s of [-0.3, 0.3]) put(g, box(0.08, 0.66, 0.74, 0.02), paint('#ffc531', { rough: 0.3, metal: 0.7 }), [s, 0.34, 0]);
        solid(this.walk, x, z, 0.55);
      }
      const last = i === TREASURE.length - 1;
      const spot = addSpot(this.park, x, last ? z + 1.4 : z, last ? 'Ouvrir le trésor' : 'Lire le papier', last ? 'Ouvrir' : 'Lire', () => this.paper(i), 1.4);
      return { g, spot };
    });
  }

  treasureTalk() {
    const s = this.state;
    // Une carte par jour : la chasse recommence le lendemain.
    if (s.treasure >= TREASURE.length && s.treasureDate !== today()) s.treasure = -1;
    if (s.treasure < 0) {
      s.treasure = 0;
      this.envie.touch();
      this.sync();
      return this.say('La cartographe', `Cinq papiers, un trésor. ${TREASURE[0].clue}`);
    }
    if (s.treasure >= TREASURE.length) return this.say('La cartographe', 'Le trésor est à vous. Revenez demain, j’aurai une nouvelle carte.');
    this.say('La cartographe', TREASURE[s.treasure].clue);
  }

  paper(i) {
    const s = this.state;
    if (s.treasure !== i) return;
    s.treasure++;
    this.envie.touch();
    this.sync();
    sound.star();
    if (s.treasure < TREASURE.length) return this.envie.announce(`Indice ${s.treasure + 1} : ${TREASURE[s.treasure].clue}`);
    s.treasureDate = today();
    this.envie.add('trésors');
    this.envie.add('quêtes');
    this.envie.rarePlush('Au fond du coffre');
    this.envie.game.confetti.burst(new THREE.Vector3(this.papers[i].g.position.x, 2, this.papers[i].g.position.z), 180, 6, 0.8);
  }

  // ---------- 176. L'enquête ----------
  buildInquiry() {
    this.witnesses = WITNESSES.map((w, i) => {
      const [x, z] = freeSpot(this.park, w.at[0], w.at[1], 0.9);
      const who = this.person(x, z, w.name, '#35457e');
      const [sx, sz] = freeSpot(this.park, x + 1.6, z + 0.4, 0.8, 8);
      who.spot = addSpot(this.park, sx, sz, `Interroger : ${w.name}`, 'Interroger', () => this.question(i), 1.5);
      return who;
    });
    const [x, z] = freeSpot(this.park, HIDEOUT[0], HIDEOUT[1], 1.4);
    const g = group(this.root, x, 0, z);
    for (const [px, pz, h] of [[-0.8, 0, 0.8], [0.8, -0.2, 0.6], [0, -0.8, 1]]) put(g, box(0.7, h, 0.7, 0.05), paint('#b98a52', { rough: 0.95 }), [px, h / 2, pz]);
    const mascot = plush('renard', '#ff9a3c', 1.1);
    mascot.position.set(0, 0, 0.1);
    g.add(mascot);
    for (const [px, pz] of [[0, -0.8], [-0.8, 0], [0.8, -0.2]]) solid(this.walk, x + px, z + pz, 0.45);
    this.hideout = { g, mascot, spot: addSpot(this.park, x, z + 1.2, 'Regarder derrière les caisses', 'Regarder', () => this.found(), 1.4) };
  }

  startInquiry() {
    this.state.inquiry = 0;
    this.envie.touch();
    this.sync();
    this.envie.close();
    this.envie.announce('La mascotte Tourbi a disparu ! Interrogez la vendeuse de ballons, près de la place.', true);
  }

  question(i) {
    const s = this.state, w = WITNESSES[i];
    if (s.inquiry < 0) return this.say(w.name, 'Belle journée, n’est-ce pas ?');
    if (i > s.inquiry) return this.say(w.name, 'Moi ? Voyez d’abord les autres témoins.');
    this.say(w.name, w.says);
    if (i === s.inquiry) {
      s.inquiry++;
      this.envie.touch();
      this.sync();
      sound.note(9, 0.2);
    }
  }

  found() {
    const s = this.state;
    if (s.inquiry !== WITNESSES.length) return;
    s.inquiry++;
    this.envie.touch();
    this.sync();
    sound.cheer();
    this.envie.add('enquêtes');
    this.envie.add('quêtes');
    this.envie.rarePlush('Tourbi vous remercie');
    this.envie.announce('Vous avez retrouvé Tourbi ! Elle dormait, roulée dans la couverture.', true);
  }

  // ---------- 178. Les amitiés ----------
  buildFriends() {
    this.friends = FRIENDS.map((f) => {
      const [x, z] = freeSpot(this.park, f.at[0], f.at[1], 0.9);
      const who = this.person(x, z, f.name, '#e2475f');
      who.pose = f.id === 'nina' ? poses.clap : f.id === 'paco' ? poses.hold : poses.wave;
      const [sx, sz] = freeSpot(this.park, x - 1.6, z + 0.5, 0.8, 8);
      addSpot(this.park, sx, sz, `Saluer ${f.name}, ${f.job}`, 'Saluer', () => this.visit(f), 1.5);
      return who;
    });
  }

  hearts(id) { return this.state.friends[id]?.hearts ?? 0; }

  visit(f) {
    const entry = (this.state.friends[f.id] ??= { hearts: 0, day: null, today: 0 });
    const date = today();
    if (entry.day !== date) Object.assign(entry, { day: date, today: 0 });
    // Deux visites par jour comptent : une amitié se construit avec le temps.
    if (entry.today < 2 && entry.hearts < 5) {
      entry.today++;
      entry.hearts++;
      this.envie.touch();
      this.envie.add('amitiés');
      const gift = FRIEND_GIFTS[entry.hearts];
      if (entry.hearts === 5) this.envie.rarePlush(`${f.name} vous offre son porte-bonheur`);
      else if (gift) this.envie.give(gift);
      this.envie.announce(`${f.name} : ${'♥'.repeat(entry.hearts)}${'♡'.repeat(5 - entry.hearts)}`);
    }
    this.say(f.name, f.lines[Math.max(0, Math.min(4, entry.hearts - 1))]);
    this.walk.events?.friend?.();
  }

  // ---------- 177. Les services ----------
  buildServices() {
    this.services = SERVICES.map((def) => {
      const [x, z] = freeSpot(this.park, def.at[0], def.at[1], 0.9);
      const who = this.person(x, z, def.who, '#7c4fc0');
      const [sx, sz] = freeSpot(this.park, x + 1.5, z + 0.8, 0.8, 8);
      const spot = addSpot(this.park, sx, sz, `Aider ${def.who}`, 'Aider', () => this.serve(def), 1.5);
      let item = null;
      if (def.item) {
        const [ix, iz] = freeSpot(this.park, def.from[0], def.from[1], 0.8);
        const g = group(this.root, ix, 0, iz);
        if (def.id === 'ballon') {
          put(g, ball(0.34, 18, 14), paint('#e2475f', { rough: 0.3 }), [0, 1.9, 0], undefined, [1, 1.2, 1]);
          put(g, cyl(0.008, 0.008, 1.3, 4), paint('#33294a'), [0, 0.9, 0]);
        } else if (def.id === 'doudou') {
          const toy = plush('ours', '#b97a4a', 0.55);
          g.add(toy);
        } else if (def.id === 'clés') {
          put(g, ring(0.14, 0.025, 18), paint('#ffc531', { rough: 0.3, metal: 0.8 }), [0, 0.35, 0], [Math.PI / 2.6, 0, 0]);
          for (const s of [-0.08, 0.08]) put(g, box(0.05, 0.22, 0.02, 0.008), paint('#cfd6e0', { rough: 0.3, metal: 0.8 }), [s, 0.2, 0]);
        } else {
          put(g, cyl(0.42, 0.42, 0.04, 22), paint('#f4d35e'), [0, 0.3, 0], [0.2, 0, 0.1]);
          put(g, cyl(0.2, 0.24, 0.22, 18), paint('#f4d35e'), [0, 0.42, 0]);
          put(g, ball(0.08, 8, 6), paint('#e2475f'), [0.2, 0.4, 0.14]);
        }
        item = { g, spot: addSpot(this.park, ix, iz, `Ramasser ${def.item}`, 'Ramasser', () => this.pick(def), 1.3) };
      }
      return { def, who, spot, item };
    });
  }

  service(id) {
    const entry = (this.state.services[id] ??= { step: 0, day: null });
    // Chaque service revient le lendemain.
    if (entry.step === 2 && entry.day !== today()) entry.step = 0;
    return entry;
  }

  serve(def) {
    const s = this.service(def.id);
    if (s.step === 2) return this.say(def.who, def.thanks);
    if (!def.item) {
      this.envie.game.fete().photo.want = true;
      this.done(def, s);
      return;
    }
    if (s.step === 0) {
      s.asked = today();
      this.envie.touch();
      this.sync();
      return this.say(def.who, def.ask);
    }
    this.done(def, s);
  }

  pick(def) {
    const s = this.service(def.id);
    if (s.step !== 0 || s.asked !== today()) return;
    s.step = 1;
    this.envie.touch();
    this.sync();
    sound.star();
    this.envie.announce(`Vous avez trouvé ${def.item}. Rapportez-le à ${def.who}.`);
  }

  done(def, s) {
    s.step = 2;
    s.day = today();
    this.envie.touch();
    this.sync();
    this.say(def.who, def.thanks);
    this.envie.add('services');
    sound.cheer();
    this.envie.announce(`Service rendu à ${def.who} !`, true);
  }

  // Seuls les ronds utiles sont allumés.
  sync() {
    const s = this.state;
    const step = s.treasure;
    this.papers.forEach((p, i) => {
      const on = step === i;
      // Le coffre reste en place : on ne se cogne jamais à un objet invisible.
      p.g.visible = on || i === TREASURE.length - 1;
      showSpot(p.spot, on);
    });
    const at = s.inquiry;
    this.hideout.mascot.visible = at >= WITNESSES.length;
    showSpot(this.hideout.spot, at === WITNESSES.length);
    for (const sv of this.services) {
      const entry = this.service(sv.def.id);
      if (!sv.item) continue;
      const wanted = entry.step === 0 && entry.asked === today();
      sv.item.g.visible = wanted;
      showSpot(sv.item.spot, wanted);
    }
  }

  // ---------- 179. Votre stand ----------
  buildShop() {
    const [x, z] = freeSpot(this.park, -12, -20, 3, 60);
    const ry = Math.atan2(-x, -z), ctx = context(this.root);
    const front = stall(ctx, x, z, ry, { name: 'Votre stand', color: '#e2475f', width: 3.4, keeper: false });
    this.walk.solids.push(...ctx.solids);
    const g = ctx.still;
    for (let i = 0; i < 5; i++) {
      const gx = x + Math.cos(ry) * (i - 2) * 0.55 + Math.sin(ry) * 0.75, gz = z - Math.sin(ry) * (i - 2) * 0.55 + Math.cos(ry) * 0.75;
      put(g, ball(0.16, 12, 9), paint(['#ff9ac0', '#e2475f', '#f2b42c', '#8fd8ff', '#8fd14f'][i]), [gx, 1.36, gz]);
      put(g, cyl(0.03, 0.02, 0.22, 6), paint('#f7ecd0'), [gx, 1.2, gz]);
    }
    addSpot(this.park, front.x, front.z, 'Tenir votre stand', 'Servir', () => this.openShop(), 1.5);
    this.customer = actor(this.root, front.x, front.z, ry + Math.PI, 0.98);
    this.customer.group.visible = false;
    this.front = front;
    this.ry = ry;
  }

  order() {
    const shop = this.shop;
    shop.want = DISHES[Math.floor(Math.random() * DISHES.length)];
    shop.who = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    // 188. Plus on sert bien, plus les clients sont pressés.
    shop.patience = shop.limit = Math.max(5, 11 - (this.data.shopBest ?? 0) * 0.3 - shop.served * 0.4);
  }

  openShop() {
    this.shop = { served: 0, missed: 0, tips: 0, total: 8, left: 8 };
    this.order();
    this.drawShop();
  }

  drawShop() {
    const shop = this.shop, fete = this.envie.game.fete();
    // Le même écran d'un client à l'autre : la manette garde le bouton qu'elle tenait.
    const open = fete.screen.isOpen && this.shopBox?.isConnected;
    const box = open ? this.shopBox : (this.shopBox = node('div', 'envie-liste'));
    const bar = node('span', 'envie-barre');
    this.fill = node('i');
    this.fill.style.width = '100%';
    bar.append(this.fill);
    box.replaceChildren(node('p', 'recit', `${shop.who} demande : ${shop.want}.`), bar, node('p', 'note', `Clients servis : ${shop.served}. Partis : ${shop.missed}. Pourboires : ${shop.tips} jetons.`));
    if (open) return;
    fete.show({
      title: 'Votre stand', text: 'Donnez à chaque client ce qu’il demande avant qu’il ne s’impatiente.', keep: true, extra: box, kind: 'echoppe',
      items: DISHES.map((dish) => ({ label: dish, run: () => this.give(dish) })),
      closed: () => this.closeShop(),
    });
  }

  give(dish) {
    const shop = this.shop;
    if (!shop) return;
    if (dish !== shop.want) {
      shop.patience -= 2.5;
      sound.tone(220, 0.18, { type: 'square', gain: 0.08 });
      return this.envie.game.toast('Ce n’est pas cela.');
    }
    const tip = Math.max(1, Math.round((shop.patience / shop.limit) * 4));
    shop.tips += tip;
    shop.served++;
    this.envie.give(tip);
    this.envie.add('clients');
    sound.note(12 + shop.served, 0.16);
    this.nextCustomer();
  }

  nextCustomer() {
    const shop = this.shop;
    if (--shop.left > 0) {
      this.order();
      return this.drawShop();
    }
    if (shop.served > (this.data.shopBest ?? 0)) {
      this.data.shopBest = shop.served;
      this.envie.touch();
    }
    const summary = `${shop.served} clients servis sur ${shop.total}, ${shop.tips} jetons de pourboires.`;
    this.shop = null;
    sound.cheer();
    this.envie.show('Fin du service', summary, [
      { label: 'Ouvrir à nouveau', sub: 'Huit autres clients', run: () => this.openShop() },
      { label: 'Fermer le stand', sub: 'Retourner à la fête', run: () => this.envie.close() },
    ]);
  }

  closeShop() {
    this.shop = null;
    this.customer.group.visible = false;
  }

  // ---------- Chaque image ----------
  update(dt, time) {
    if (this.shop) {
      if (!this.envie.game.fete().screen.isOpen) return this.closeShop();
      this.shop.patience -= dt;
      this.fill.style.width = `${Math.max(0, (this.shop.patience / this.shop.limit) * 100)}%`;
      this.customer.group.visible = true;
      poses.wave(this.customer, time);
      if (this.shop.patience <= 0) {
        this.shop.missed++;
        sound.tone(200, 0.3, { type: 'sawtooth', gain: 0.06, to: 120 });
        this.nextCustomer();
      }
    } else this.customer.group.visible = false;
    if (this.envie.game.app.mode !== 'walk') return;
    const at = this.walk.pos;
    for (const p of this.people) {
      if (Math.hypot(p.x - at.x, p.z - at.z) > 70) continue;
      p.body.group.position.y = 0;
      p.pose(p.body, time);
      if (Math.hypot(p.x - at.x, p.z - at.z) < 7) p.body.group.rotation.y = Math.atan2(at.x - p.x, at.z - p.z);
    }
  }

  pad() { return false; }

  // ---------- L'écran ----------
  home() {
    const s = this.state;
    const box = node('div', 'envie-liste');
    box.append(gauge('Chasse au trésor', Math.max(0, Math.min(TREASURE.length, s.treasure)), TREASURE.length));
    if (s.treasure >= 0 && s.treasure < TREASURE.length) box.append(node('p', 'note', TREASURE[s.treasure].clue));
    box.append(gauge('La mascotte disparue', Math.max(0, Math.min(WITNESSES.length + 1, s.inquiry)), WITNESSES.length + 1));
    box.append(gauge('Services rendus aujourd’hui', SERVICES.filter((d) => this.service(d.id).step === 2).length, SERVICES.length));
    for (const f of FRIENDS) box.append(gauge(`${f.name}, ${f.job}`, this.hearts(f.id), 5));
    const again = s.treasure >= TREASURE.length && s.treasureDate !== today();
    this.envie.show('Quêtes et amis', 'Chaque nom est écrit au-dessus de la personne, dans le parc.', [
      s.treasure < 0 || again
        ? { label: 'Partir à la chasse au trésor', sub: 'Cinq indices', run: () => { this.state.treasure = -1; this.treasureTalk(); this.envie.close(); } }
        : { label: 'Relire mon indice', sub: s.treasure >= TREASURE.length ? 'Trésor trouvé' : 'La chasse continue', run: () => { this.envie.close(); this.treasureTalk(); } },
      s.inquiry < 0
        ? { label: 'Enquêter sur la mascotte', sub: 'Quatre témoins', run: () => this.startInquiry() }
        : { label: 'Où en est l’enquête ?', sub: s.inquiry > WITNESSES.length ? 'Résolue' : `Témoin suivant : ${WITNESSES[s.inquiry]?.name ?? 'la cachette'}`, run: () => { this.envie.close(); this.envie.game.toast(s.inquiry < WITNESSES.length ? `Allez voir : ${WITNESSES[s.inquiry].name}.` : s.inquiry === WITNESSES.length ? 'Cherchez la cachette du côté de la forêt, au sud-ouest.' : 'Tourbi est rentrée à la maison.'); } },
      { label: 'Courses et chronos', sub: 'Le parc des pistes', run: () => this.envie.pistes.home() },
      this.envie.back(),
    ], box);
  }
}
