// Le raccord des propositions 101 à 150 : les écrans, les jetons et les récompenses, la légende, la
// boutique, les excursions, et ce qui prend la main sur la caméra ou sur les commandes.
import { THREE, mat } from '../core.js';
import { sound } from '../audio.js';
import { parler } from '../voix.js';
import { Screen, el, near, today, ring, put } from './outils.js';
import { Vie, PROGRAMME, SEASONS, clock } from './vie.js';
import { FIGURES, MEDAILLONS, SPECIALITES } from './lieux.js';
import { TALK, LEGEND, HATS, makeHat, MUSTSEE, STORIES } from './histoire.js';
import { Cine } from './cine.js';
import { Souvenir } from './photo.js';
import { Jeux } from './jeux.js';
import { Accueil } from './accueil.js';
import { Telephone } from './telephone.js';
import { drawLogo, drawPoster, POSTERS } from './identite.js';
import { t, Langue } from './langue.js';

const tmp = new THREE.Vector3();

export function createFete(game) {
  return new Fete(game);
}

class Fete {
  constructor(game) {
    this.game = game;
    const { park, store, recall, focus } = game;
    this.ctx = park.fete;
    this.excursions = park.excursions;
    this.screen = new Screen();
    this.screen.onOpen = () => this.focusScreen();
    this.screen.onClose = () => focus.reset();
    this.read = (key, fallback) => {
      try { return JSON.parse(recall(key)) ?? fallback; } catch { return fallback; }
    };
    this.write = (key, value) => store(key, JSON.stringify(value));
    this.hats = [];

    // La vie du parc s'adresse au jeu par ce petit intermédiaire.
    const bridge = {
      park, scene: game.scene, app: game.app, walk: game.walk, recall, store, world: game.world, show: game.show,
      confetti: game.confetti, spray: game.spray, fireworks: game.fireworks,
      hud: { say: (text) => this.say(text) },
      reward: (guest, n, text) => this.reward(n, text),
      prize: (name, value) => this.prize(name, value),
      applaudShow: (guest, act) => this.applaudShow(guest, act),
      addSpot: (s) => {
        park.spots.push(s);
        s.mark = put(park.group, ring(s.r * 0.78, 0.07, 40), mat('#ffc531', { glow: [0.9, 2] }), [s.x, s.y ?? 0.1, s.z]);
      },
      addSolid: (s) => game.walk.solids.push(s),
      openMascot: () => this.mascot(),
    };
    this.ctx.handler = (what, guest, data) => this.handle(what, guest, data);
    this.vie = new Vie(bridge, this.ctx);
    this.cine = new Cine(this);
    this.photo = new Souvenir(this);
    this.jeux = new Jeux(this);
    this.accueil = new Accueil(this);
    this.telephone = new Telephone(this);
    this.langue = new Langue(this);
    this.buildHud();
    this.wearHats();
    this.syncMedals();
    this.watchSteps();
    // 119. Un lien de défi ouvre le parc avec le score à battre.
    const challenge = /defi=(PT-[A-Za-z0-9_-]+)/.exec(location.hash)?.[1];
    if (challenge) game.wait(1500, () => {
      if (!this.photo.accept(challenge)) game.toast('Ce défi n’est pas reconnu.');
      history.replaceState(null, '', location.pathname + location.search);
    });
  }

  // ---------- Les jetons ----------
  get jetons() { return this.read('jetons', 0); }
  set jetons(n) {
    this.write('jetons', Math.max(0, Math.round(n)));
    this.paintJetons();
  }
  reward(n, text) {
    if (n) this.jetons += n;
    sound.star();
    this.game.toast(n ? `${text} + ${n} jetons` : text);
  }
  prize(name, value) {
    this.game.stands.keep();
    this.reward(value, `${name} : une peluche de plus sur votre étagère !`);
  }
  // Une récompense une seule fois par jour : renvoie faux si elle a déjà été prise.
  once(key) {
    const done = this.read('jour', {});
    if (done[key] === today()) return false;
    done[key] = today();
    this.write('jour', done);
    return true;
  }
  say(text) { this.game.plus.hud.say(text); }

  buildHud() {
    const row = document.querySelector('#hud .top .row');
    this.purse = el('<button type="button" class="chip" id="jetons" title="Mes jetons"></button>');
    this.purse.addEventListener('click', () => { this.purse.blur(); this.shop(); });
    const park = el(`<button type="button" class="chip" id="fete-open">${t('Au programme')}</button>`);
    park.addEventListener('click', () => { park.blur(); sound.unlock(); this.hub(); });
    row.prepend(this.purse, park);
    this.paintJetons();
    const settings = document.querySelector('#settings .row.center');
    const line = el(`<div class="line"><span>${t('Spectacles, photos et plus')}</span><button type="button" class="chip" id="fete-more">${t('Ouvrir')}</button></div>`);
    settings.before(line);
    line.querySelector('button').addEventListener('click', () => { this.game.closeSettings(); this.hub(); });
  }
  paintJetons() {
    if (this.purse) this.purse.textContent = `${this.jetons} ${t('jetons')}`;
  }

  focusScreen() {
    this.game.focus.reset();
    if (this.game.padActive()) this.game.focus.show();
  }
  show(options) {
    this.screen.open(this.langue.screen(options));
    this.focusScreen();
  }

  // ---------- Le grand sommaire ----------
  hub() {
    const event = this.vie.event;
    this.show({
      title: 'Au programme',
      text: `Aujourd’hui : ${event.name}. ${event.text}`,
      items: [
        { label: 'Les spectacles', sub: 'Parade, concert, clôture et saisons', run: () => this.programme() },
        { label: 'À ne pas manquer', sub: 'Ce que vous n’avez pas encore vu', run: () => this.mustSee() },
        { label: 'Mode photo', sub: 'Pose, cadrage, filtres et carte postale', run: () => { this.screen.close(); this.photo.start(); }, disabled: this.game.app.mode !== 'walk' },
        { label: 'Contemplation', sub: 'Les plus beaux points de vue', run: () => { this.screen.close(); this.cine.contemplate(); } },
        { label: 'Records et défis', sub: 'Classements et lien « Battez mon score »', run: () => this.photo.records() },
        { label: 'La légende', sub: `${this.read('medals', []).length} médaillons sur ${MEDAILLONS.length}`, run: () => this.legend() },
        { label: 'Boutique', sub: `Vous avez ${this.jetons} jetons`, run: () => this.shop() },
        { label: 'Langue', sub: 'Français, English, Español, العربية', run: () => this.langue.pick() },
        { label: 'Téléphone-manette', sub: 'Votre téléphone commande le jeu', run: () => this.telephone.open() },
        { label: 'Bande-annonce', sub: 'Le parc en une minute', run: () => { this.screen.close(); this.cine.trailer(); } },
        { label: 'Présentation du parc', sub: 'Images et vidéo du jeu', run: () => this.accueil.presentation() },
        { label: 'Arriver en montgolfière', sub: 'Revoir l’arrivée', run: () => { this.screen.close(); this.cine.arrive(); } },
      ],
    });
  }

  programme() {
    const { vie } = this;
    const items = PROGRAMME.map((s) => ({
      label: s.name,
      sub: vie.running[s.id] !== undefined ? 'En cours' : `Prochain à ${clock(vie.next[s.id])} · toucher pour lancer maintenant`,
      run: () => {
        if (this.game.app.mode !== 'walk') this.game.setMode('walk');
        this.screen.close();
        vie.start(s.id);
      },
    }));
    const season = SEASONS.find(([id]) => id === vie.choice)?.[1] ?? '';
    items.push({
      label: `Fêtes de saison : ${season}`,
      sub: 'Halloween, Noël, carnaval ou été',
      run: () => {
        const i = SEASONS.findIndex(([id]) => id === vie.choice);
        vie.setSeason(SEASONS[(i + 1) % SEASONS.length][0]);
        this.programme();
      },
    });
    this.show({ title: 'Les spectacles', text: `Aujourd’hui : ${vie.event.name}. Votre ticket de tombola : ${vie.ticket}.`, items });
  }

  // ---------- 147. À ne pas manquer ----------
  mustSee() {
    const seen = this.read('vus', []);
    const list = [...MUSTSEE].sort((a, b) => seen.includes(a.id) - seen.includes(b.id));
    this.show({
      title: 'À ne pas manquer',
      text: `Vous avez découvert ${seen.length} expériences sur ${MUSTSEE.length}. Touchez-en une : Tourbi vous y conduit.`,
      items: list.map((m) => ({ label: `${seen.includes(m.id) ? '✓ ' : ''}${m.name}`, sub: m.tip, run: () => this.lead(m) })),
    });
  }
  lead(m) {
    const at = this.ctx.points[m.point];
    this.screen.close();
    if (!at) return;
    const { walk, app } = this.game;
    if (app.mode !== 'walk') this.game.setMode('walk');
    if (walk.course) this.home();
    this.vie.guide({ name: m.name, x: at.x, z: at.z });
    this.game.plus.carte.guide?.({ id: m.id, name: m.name, x: at.x, z: at.z });
  }
  saw(id) {
    const seen = this.read('vus', []);
    if (seen.includes(id)) return;
    seen.push(id);
    this.write('vus', seen);
    if (seen.length === MUSTSEE.length) this.reward(100, 'Vous avez tout vu au Parc Tourbillon !');
  }
  // Ce qui compte comme « vu » : s'en être approché.
  watchSteps() {
    this.seenWait = 0;
  }
  look(dt) {
    this.seenWait -= dt;
    if (this.seenWait > 0 || this.game.app.mode !== 'walk') return;
    this.seenWait = 1;
    for (const p of this.game.players) {
      const walk = p.walk;
      if (walk.course && walk.course !== this.game.courses) { this.saw('excursions'); continue; }
      if (walk.course || p.guest.riding) continue;
      for (const m of MUSTSEE) {
        if (['excursions', 'parade', 'cloture', 'ile'].includes(m.id)) continue;
        const at = this.ctx.points[m.point];
        if (at && near(walk.pos, at, m.id === 'ile' || m.id === 'grotte' ? 2.5 : 7)) this.saw(m.id);
      }
    }
    if (this.vie.running.parade !== undefined && this.vie.paradeHead && this.game.players.some((p) => near(p.walk.pos, this.vie.paradeHead, 25))) this.saw('parade');
    if (this.vie.running.cloture !== undefined) this.saw('cloture');
  }

  mascot() {
    parler('Bonjour ! Que cherchez-vous ?', { pitch: 1.6, force: true });
    this.show({
      title: 'Tourbi, à votre service',
      text: 'Bonjour ! Que cherchez-vous ?',
      items: [
        { label: 'Que dois-je faire ?', sub: 'À ne pas manquer', run: () => this.mustSee() },
        { label: 'Qu’y a-t-il à voir ?', sub: 'Le programme des spectacles', run: () => this.programme() },
        { label: 'Faites-moi visiter', sub: 'Visite guidée de cinq manèges', run: () => { this.screen.close(); this.game.plus.startTour(); } },
        { label: 'Où est la boutique ?', sub: 'Tourbi prend les devants', run: () => this.lead(MUSTSEE.find((m) => m.id === 'boutique')) },
        { label: 'Comment jouer ?', sub: 'Les commandes essentielles', run: () => this.say(`Stick gauche pour marcher, ${this.game.actionName()} dans un rond doré pour agir, la carte est en haut à droite.`) },
      ],
    });
  }

  // ---------- La légende ----------
  syncMedals() {
    const have = this.read('medals', []);
    for (const id of MEDAILLONS) {
      const m = this.ctx.medals[id];
      if (!have.includes(id)) continue;
      m.coin.visible = false;
      m.spot.r = 0;
      if (m.spot.mark) m.spot.mark.visible = false;
    }
  }
  legend() {
    const have = this.read('medals', []);
    const lines = LEGEND.slice(0, have.length);
    const box = el('<div class="histoire"></div>');
    for (const line of lines.length ? lines : ['Sept médaillons dorés sont cachés dans le parc. Chacun rend une page de l’histoire d’Augustine Tourbillon.']) {
      const p = document.createElement('p');
      p.textContent = line;
      box.append(p);
    }
    this.show({ title: `La légende · ${have.length}/${MEDAILLONS.length}`, extra: box, items: Object.entries(FIGURES).map(([id, f]) => ({ label: f.name, sub: `Aller trouver ${f.role}`, run: () => this.lead({ id, name: f.name, point: id }) })) });
  }

  // ---------- La boutique ----------
  shop() {
    const owned = this.read('chapeaux', []), worn = this.read('chapeau', null);
    const items = Object.entries(HATS).map(([id, hat]) => {
      const has = owned.includes(id);
      return {
        label: hat.name,
        sub: has ? (worn === id ? 'Porté · toucher pour ranger' : 'À vous · toucher pour porter') : `${hat.price} jetons`,
        pressed: worn === id,
        disabled: !has && this.jetons < hat.price,
        run: () => {
          if (!has) {
            this.jetons -= hat.price;
            owned.push(id);
            this.write('chapeaux', owned);
          }
          this.write('chapeau', worn === id ? null : id);
          sound.star();
          this.wearHats();
          this.shop();
        },
      };
    });
    items.push({
      label: 'Une grande peluche',
      sub: '100 jetons · elle rejoint l’étagère des stands',
      disabled: this.jetons < 100,
      run: () => { this.jetons -= 100; this.game.stands.keep(); sound.cheer(); this.game.toast('La peluche vous attend à la fête foraine.'); this.shop(); },
    });
    items.push({ label: 'Les affiches du parc', sub: 'Gratuites, à emporter', run: () => this.posters() });
    this.show({ title: 'Boutique de souvenirs', text: `Vous avez ${this.jetons} jetons. Ils se gagnent aux stands, aux bornes, dans les coffres et aux spectacles.`, items });
  }
  posters() {
    this.show({
      title: 'Les affiches du parc',
      text: 'Choisissez une affiche à enregistrer.',
      items: POSTERS.map((p) => ({
        label: p.title ?? p.name ?? 'Affiche',
        run: () => {
          const c = document.createElement('canvas');
          c.width = 600;
          c.height = 900;
          drawPoster(c.getContext('2d'), 600, 900, p);
          this.game.plus.souvenirs.download(`affiche-${p.title ?? 'parc'}`, 'png', c.toDataURL('image/png')).then(this.game.toast);
        },
      })),
    });
  }
  wearHats() {
    const kind = this.read('chapeau', null);
    for (const hat of this.hats) hat.removeFromParent();
    this.hats = [];
    if (!kind || !HATS[kind]) return;
    for (const p of this.game.players) {
      const hat = makeHat(kind);
      p.walk.hero.rider.neck.add(hat);
      this.hats.push(hat);
      const rider = makeHat(kind);
      p.guest.rider.body.neck.add(rider);
      this.hats.push(rider);
    }
  }

  // ---------- Les lieux à part ----------
  travel(id) {
    const a = this.excursions.areas[id];
    const { players, putAt, show } = this.game;
    this.screen.close();
    players.forEach((p, i) => {
      p.guest.leave();
      p.walk.course = a;
      putAt(p.walk, a.spawn.x + i * 1.2, a.spawn.z, a.spawn.facing);
      p.walk.pos.y = a.floor(p.walk.pos.x, p.walk.pos.z);
      p.walk.camPitch = 0.3;
    });
    show.curtain.show('walk');
    this.game.snap();
    sound.whistle();
    this.say(a.story);
    this.saw('excursions');
  }
  home() {
    const { players, putAt, show } = this.game;
    const at = this.ctx.points.station;
    players.forEach((p, i) => {
      p.walk.course = null;
      putAt(p.walk, at.x + i * 1.2, at.z + 1.4, 0);
    });
    show.curtain.show('walk');
    this.game.snap();
    sound.whistle();
  }

  // ---------- Applaudissements (113) ----------
  applaudShow(guest, act) {
    sound.cheer();
    this.game.confetti.burst(tmp.set(act.x, 2.6, act.z), 30, 4, 0.6);
    this.game.walk.hero.perform?.(0);
    this.reward(this.once(`rue-${act.kind}`) ? 10 : 0, 'L’artiste vous salue bien bas.');
  }
  // Vos exploits sont applaudis par les passants les plus proches.
  applause(at) {
    const folk = this.game.park.folk;
    folk.react?.('bravo', at.x, at.z);
    sound.cheer();
  }

  // ---------- Ce que demandent les lieux ----------
  handle(what, guest, data) {
    const { walk } = guest, pos = walk.pos, event = this.vie.event.id;
    // Les demandes communes à tous les lieux : un choix, un message, une récompense.
    if (what === 'menu') return this.show({ ...data, items: data.items.map((item) => ({ ...item, run: () => { this.screen.close(); item.run(); } })) });
    if (what === 'toast') return this.game.toast(data);
    if (what === 'reward') return this.reward(data.n, data.text);
    if (what === 'ticket') return this.ticket();
    if (what === 'chest') {
      if (!this.once(`coffre-${data}`)) return this.game.toast('Le coffre est vide. Revenez demain.');
      this.game.confetti.burst(tmp.set(pos.x, 2.2, pos.z), 80, 5, 0.6);
      this.saw(data);
      return this.reward(event === 'tresor' ? 90 : 30, 'Un trésor !');
    }
    if (what === 'splash') { sound.splash(); this.saw('grotte'); return this.game.toast('Splash ! Vous avez traversé la cascade.'); }
    if (what === 'animal') {
      const cries = { chevre: [520, 430], mouton: [300, 260], cochon: [190, 150], poule: [700, 920], ane: [330, 190], vache: [150, 110] };
      const [a, b] = cries[data] ?? [400, 330];
      sound.tone(a, 0.45, { type: 'sawtooth', gain: 0.07, to: b });
      return this.once(`animal-${data}`) ? this.reward(3, 'Une caresse qui fait plaisir.') : null;
    }
    if (what === 'care') {
      const { kind } = data;
      const who = { vache: 'la vache', mouton: 'le mouton', poule: 'la poule' }[kind] ?? 'l’animal';
      if (data.what === 'pet' || data.what === 'call') this.handle('animal', guest, kind);
      else if (data.what === 'food') sound.hiss(0.25, { freq: 2200, gain: 0.14 });
      else sound.hiss(0.6, { freq: 4200, gain: 0.12 });
      const text = { food: `Vous donnez à manger à ${who}.`, brush: `Vous brossez ${who}.`, pet: `Vous caressez ${who}.`, call: `Vous appelez ${who}.` }[data.what];
      return this.game.toast(text);
    }
    if (what === 'polo') {
      sound.cheer();
      this.game.confetti.burst(tmp.set(pos.x, 1.6, pos.z), 40, 4, 0.5);
      return this.game.toast(`But ! ${data[0]} à ${data[1]}.`);
    }
    if (what === 'sand') {
      this.saw('plage');
      return this.game.toast(`${data.name} posé. ${data.total} œuvres sur la plage.`);
    }
    if (what === 'taste') {
      const tasted = this.read('gouts', []);
      const name = SPECIALITES.find(([kind]) => kind === data)?.[1] ?? data;
      sound.pop();
      if (!tasted.includes(data)) tasted.push(data);
      this.write('gouts', tasted);
      this.saw('marche');
      if (tasted.length >= SPECIALITES.length && this.once('dix-gouts')) return this.reward(100, 'Les dix spécialités goûtées : quel appétit !');
      return this.reward(event === 'gourmand' ? 10 : 0, `${name} : un délice. (${tasted.length} sur ${SPECIALITES.length})`);
    }
    if (what === 'shop') { this.saw('boutique'); return this.shop(); }
    if (what === 'excursions') {
      return this.show({
        title: 'Le petit train des excursions',
        text: 'Trois destinations, visibles depuis le parc. Où allons-nous ?',
        items: Object.values(this.excursions.areas).map((a) => ({ label: a.name, sub: a.story, run: () => this.travel(a.id) })),
      });
    }
    if (what === 'home') return this.home();
    if (what === 'throne') {
      this.game.confetti.burst(tmp.set(pos.x, pos.y + 4, pos.z), 140, 5, 0.7);
      sound.cheer();
      return this.reward(this.once('trone') ? 25 : 0, STORIES.throne);
    }
    if (what === 'telescope') { this.say(STORIES.telescope); return this.cine.telescope(); }
    if (what === 'bell') {
      sound.action(() => { for (let i = 0; i < 4; i++) sound.tone(392, 1.4, { type: 'sine', gain: 0.12, delay: i * 0.75 }); });
      return this.say(STORIES.bell);
    }
    if (what === 'climbed') {
      this.saw('branches');
      this.applause(pos);
      const first = this.once(`branches-${data.name}`);
      return this.reward(first ? data.n : 5, `La cloche ! Parcours ${data.name.toLowerCase()} en ${data.time} secondes.`);
    }
    if (what === 'maze') {
      if (data.start) return this.say('Le labyrinthe : trouvez la sortie rouge. Le temps est compté !');
      const s = Math.round(data.time * 10) / 10;
      const best = this.photo.score('labyrinthe', s) || data.record;
      this.saw('labyrinthe');
      this.applause(pos);
      return this.reward(this.once('labyrinthe') ? 30 : 5, `Sorti en ${s.toLocaleString('fr-FR')} s${best ? ', un record !' : '.'}`);
    }
    if (what === 'rustle') return sound.hiss(0.18, { freq: 2400, gain: 0.12 });
    if (what === 'wall') {
      this.saw('escalade');
      this.applause(pos);
      // Le record affiché est celui de la voie difficile.
      const best = data.hard && this.photo.score('escalade', data.time);
      return this.reward(this.once(`escalade-${data.route}`) ? data.n : 5, `Au sommet en ${data.time} secondes !${best ? ' Nouveau record !' : ''}`);
    }
    if (what === 'arcade') { this.saw('arcade'); return this.jeux.arcade(data); }
    if (what === 'stage') {
      this.saw('concert');
      return this.show({
        title: 'La Scène des Lucioles',
        text: `Votre ticket de tombola porte le numéro ${this.vie.ticket}.`,
        items: ['concert', 'tombola'].map((id) => {
          const s = PROGRAMME.find((x) => x.id === id);
          return { label: s.name, sub: this.vie.running[id] !== undefined ? 'En cours' : `À ${clock(this.vie.next[id])} · toucher pour lancer`, run: () => { this.screen.close(); this.vie.start(id); } };
        }),
      });
    }
    if (what === 'worksite') {
      this.saw('travaux');
      return this.show({
        title: 'Bientôt : la Grande Spirale',
        text: 'Monsieur Boulon assemble la Grande Spirale, pièce après pièce. La date d’ouverture n’est pas encore fixée.',
        items: [{ label: 'Donner un coup de main', sub: 'Une fois par jour', run: () => { this.screen.close(); sound.clack(); this.reward(this.once('boulon') ? 10 : 0, 'Un boulon de plus, bien serré.'); } }],
      });
    }
    if (what === 'talk') return this.talk(data);
    if (what === 'medal') {
      const have = this.read('medals', []);
      if (have.includes(data)) return;
      have.push(data);
      this.write('medals', have);
      this.syncMedals();
      this.game.confetti.burst(tmp.set(pos.x, pos.y + 2.4, pos.z), 60, 4, 0.5);
      this.say(LEGEND[have.length - 1]);
      if (have.length === MEDAILLONS.length) {
        const owned = this.read('chapeaux', []);
        if (!owned.includes('couronne')) owned.push('couronne');
        this.write('chapeaux', owned);
        this.write('chapeau', 'couronne');
        this.wearHats();
        return this.reward(150, 'La légende est complète : la couronne est à vous !');
      }
      return this.reward(20, `Médaillon ${have.length} sur ${MEDAILLONS.length}.`);
    }
  }

  talk(id) {
    const lines = TALK[id], f = FIGURES[id];
    const step = this.read(`parle-${id}`, 0);
    this.write(`parle-${id}`, step + 1);
    sound.note(6 + (step % 4) * 2, 0.12);
    this.show({
      title: `${f.name}, ${f.role}`,
      text: lines[step % lines.length],
      items: [
        { label: 'Continuez…', run: () => this.talk(id) },
        { label: 'Au revoir', run: () => this.screen.close() },
      ],
    });
  }

  // ---------- 104. Le ticket poinçonné ----------
  ticket() {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = '#fff8f0';
    g.fillRect(0, 0, 720, 320);
    g.strokeStyle = '#1d2150';
    g.lineWidth = 10;
    g.strokeRect(14, 14, 692, 292);
    g.setLineDash([12, 12]);
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(540, 20);
    g.lineTo(540, 300);
    g.stroke();
    g.setLineDash([]);
    g.save();
    g.translate(40, 30);
    drawLogo(g, 470, 190, {});
    g.restore();
    g.fillStyle = '#1d2150';
    g.font = '800 26px Figtree, sans-serif';
    g.textAlign = 'center';
    g.fillText(`Entrée valable le ${new Date().toLocaleDateString('fr-FR')}`, 275, 262);
    g.font = '800 60px Figtree, sans-serif';
    g.fillText(String(this.vie.ticket), 622, 180);
    g.font = '800 20px Figtree, sans-serif';
    g.fillText('TOMBOLA', 622, 120);
    // Le poinçon : une étoile découpée.
    const star = (x, y, r) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
        g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      g.closePath();
      g.fillStyle = '#1d2150';
      g.fill();
    };
    star(622, 232, 26);
    c.className = 'ticket-image';
    const first = this.once('ticket');
    sound.clack();
    this.show({
      title: 'Votre ticket est poinçonné',
      text: first ? 'Bienvenue ! Vingt jetons vous sont offerts avec l’entrée du jour.' : 'Bon retour parmi nous.',
      extra: c,
      items: [
        { label: 'Enregistrer mon ticket', run: () => this.game.plus.souvenirs.download('ticket-parc-tourbillon', 'png', c.toDataURL('image/png')).then(this.game.toast) },
        { label: 'Au programme', sub: 'Les spectacles du jour', run: () => this.programme() },
        { label: 'Billet surprise', sub: 'Une attraction au hasard', run: () => { this.screen.close(); this.accueil.surprise(); } },
      ],
    });
    if (first) this.reward(20, 'Entrée du jour :');
  }

  // ---------- Les commandes ----------
  get busy() { return this.screen.isOpen || this.cine.active || this.jeux.active || this.accueil.open || this.telephone.isOpen; }
  blocks() { return this.screen.isOpen || this.cine.modal || this.jeux.active || this.accueil.open; }
  get selector() {
    if (this.accueil.open) return '#presentation button';
    if (this.jeux.active) return '#jeu button';
    if (this.cine.active && !this.screen.isOpen) return '#cine button';
    return '#fete-screen button';
  }
  closeTop() {
    if (this.screen.isOpen) this.screen.close();
    else if (this.jeux.active) this.jeux.close();
    else if (this.accueil.open) this.accueil.close();
    else if (this.cine.active) this.cine.stop();
    else return false;
    this.game.focus.reset();
    return true;
  }
  // La manette, quand un écran ou une scène a la main : renvoie vrai si elle est prise en charge.
  pad(p, gamepad, dt, cross, stickDir) {
    if (this.jeux.active && !this.screen.isOpen) return this.jeux.pad(gamepad, dt, cross || stickDir);
    if (this.cine.active && !this.screen.isOpen) return this.cine.pad(gamepad, dt, cross);
    return false;
  }
  key(e) {
    if (this.jeux.active && !this.screen.isOpen) return this.jeux.key(e);
    if (this.cine.active && !this.screen.isOpen) return this.cine.key(e);
    return false;
  }

  // La caméra prise par une scène (arrivée, bande-annonce, photo, contemplation).
  cameraPose(out, dt) { return this.cine.active ? this.cine.pose(out, dt) : false; }

  get music() { return this.jeux.active ? this.jeux.music : this.cine.music ?? (this.game.app.mode === 'walk' ? this.vie.music : null); }

  // Changement de lieu du jeu : les scènes s'arrêtent, l'arrivée se joue la première fois.
  modeChanged(mode, from) {
    if (this.screen.isOpen) this.screen.close();
    if (this.jeux.active) this.jeux.close();
    if (this.cine.active) this.cine.stop();
    this.accueil.modeChanged(mode, from);
    if (mode === 'stands') this.saw('stands');
  }

  // Les stands rapportent des jetons, deux fois plus le jour des champions.
  stand(prize) {
    const bonus = (prize ? 25 : 8) * (this.vie.event.id === 'stands' ? 2 : 1);
    this.jetons += bonus;
  }
  popped(n) {
    if (this.vie.event.id === 'ballons') this.jetons += n * 2;
  }

  update(dt, time) {
    const { app, players, courses } = this.game;
    this.vie.update(dt, time);
    this.look(dt);
    const away = players.some((p) => p.walk.course && p.walk.course !== courses);
    this.excursions.update(dt, time, app.mode === 'walk' && away);
    for (const hat of this.hats) if (hat.userData.spin) hat.userData.spin.rotation.y = time * 6;
    const walked = this.game.walk.popped ?? 0;
    if (this.lastPopped !== undefined && walked > this.lastPopped) this.popped(walked - this.lastPopped);
    this.lastPopped = walked;
    if (app.mode === 'walk') for (const p of players) this.photo.lap(p.walk, dt);
    this.cine.update(dt, time);
    this.jeux.update(dt, time);
    this.accueil.update(dt, time);
    this.telephone.update(dt);
  }
}
