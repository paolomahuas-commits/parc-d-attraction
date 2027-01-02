// L'envie de jouer (151 à 200) : ce qui relie les compteurs, les jetons, les missions, les trophées,
// l'histoire et les écrans. Chaque famille d'activités a son module à côté de celui-ci.
import { sound } from '../audio.js';
import { parler } from '../voix.js';
import { today, dayRandom } from '../fete/outils.js';
import { PLUSH_KINDS, PLUSH_NAMES } from '../stands/kit.js';
import { GAINS, KINDS, RANKS, MISSIONS, DAILY, DAILY_PRIZE, TROPHIES, SECRETS, FIRSTS, BADGES, LEVELS_OF_BADGE, CHAPTERS, OUTFITS } from './catalogue.js';
import { Boutique } from './boutique.js';
import { Compagnons } from './compagnons.js';
import { Pistes } from './pistes.js';
import { DefisStands } from './stands.js';
import { Monde } from './monde.js';
import { Aventures } from './quetes.js';
import { Escales } from './escales.js';
import { Ateliers } from './dominos.js';
import { Zoom } from './zoom.js';
import { node, gauge } from './outils.js';

const EMPTY = {
  xp: 0, n: {}, missions: [], missionAt: 3, daily: null, trophies: {}, secrets: {}, firsts: {}, badges: {},
  owned: [], equip: {}, chapter: 1, base: {}, stars: [], popped: 0, score: 0, lastDay: null,
};

export function createEnvie(game) {
  return new Envie(game);
}

class Envie {
  // « game » : THREE, app, park, walk, players, scene, camera, renderer, world, stands, arena, courses,
  // voyages, wardrobe, riders, show, toast, store, recall, confetti, spray, fireworks, fete(), carnet(),
  // settingsOpen(), closeSettings(), setMode, travelTo, pickTravel, putAt, snap, label(p, key), wait, updateCounters.
  constructor(game) {
    this.game = game;
    let saved = null;
    try { saved = JSON.parse(game.recall('envie')); } catch { /* aventure neuve */ }
    this.data = { ...structuredClone(EMPTY), ...saved };
    this.visit = { kinds: new Set(), earned: 0, trophies: [], started: Date.now(), activities: 0, chest: false };
    this.queue = [];
    this.showing = 0;
    this.dirty = false;
    this.saveWait = 4;
    this.fallen = new WeakMap();
    this.ribbons = [];

    this.banner = node('div');
    this.banner.id = 'envie-annonce';
    this.banner.hidden = true;
    this.banner.setAttribute('role', 'status');
    document.body.append(this.banner);

    this.ensureMissions();
    this.ensureDaily();
    this.monde = new Monde(this);
    this.boutique = new Boutique(this);
    this.compagnons = new Compagnons(this);
    this.pistes = new Pistes(this);
    this.defis = new DefisStands(this);
    this.quetes = new Aventures(this);
    this.escales = new Escales(this);
    this.ateliers = new Ateliers(this);
    this.zoom = new Zoom(this);
    this.restore();
    this.buildAccess();
    this.watchCarnet();
    this.welcomeBack();
    window.addEventListener('pagehide', () => this.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
  }

  // ---------- La mémoire ----------
  save() {
    this.game.store('envie', JSON.stringify(this.data));
    this.dirty = false;
  }
  touch() { this.dirty = true; }
  // Les photos et les fantômes pèsent lourd : chacun sa clé, pour que la sauvegarde (273) garde toujours la progression.
  read(key) { try { return JSON.parse(this.game.recall(key)); } catch { return null; } }
  write(key, value) { this.game.store(key, JSON.stringify(value)); }
  count(key) { return this.data.n[key] ?? 0; }

  // 158. Les étoiles, les ballons et les points se retrouvent d'une visite à l'autre.
  restore() {
    const { walk } = this.game;
    for (const i of this.data.stars) {
      const star = walk.starList[i];
      if (star && !star.got) {
        star.got = true;
        star.m.visible = false;
        walk.stars++;
      }
    }
    walk.popped = this.data.popped;
    walk.score = this.data.score;
    this.game.updateCounters();
  }

  // ---------- Les jetons, monnaie du parc (153) ----------
  get jetons() { return this.game.fete().jetons; }
  give(n) {
    if (!n) return;
    this.game.fete().jetons += n;
    if (n > 0) this.visit.earned += n;
  }
  spend(n) {
    if (this.jetons < n) return false;
    this.game.fete().jetons -= n;
    return true;
  }
  // 169. Plus la visite est variée, plus chaque activité rapporte.
  get multiplier() { return Math.min(2, 1 + 0.2 * Math.max(0, this.visit.kinds.size - 1)); }

  // ---------- Tout ce qui se passe passe par ici ----------
  add(key, amount = 1) {
    if (!amount) return;
    this.data.n[key] = this.count(key) + amount;
    this.touch();
    if (KINDS.includes(key)) {
      this.visit.kinds.add(key);
      if (this.visit.kinds.size >= 6 && !this.count('variété')) this.add('variété');
    }
    const gain = GAINS[key];
    if (gain) {
      this.visit.activities++;
      this.give(Math.round(gain[0] * amount * this.multiplier));
      this.earn(Math.round(gain[1] * amount));
    }
    this.checkFirst(key);
    this.checkMissions();
    this.checkTrophies();
    this.checkBadges();
    this.checkStory();
  }
  // Garder la plus grande valeur vue (hauteur, amitié).
  reach(key, value) {
    if (value > this.count(key)) this.add(key, value - this.count(key));
  }

  earn(xp) {
    const before = this.rank;
    this.data.xp += xp;
    this.touch();
    if (this.rank > before) {
      this.announce(`Nouveau rang : ${RANKS[this.rank].name} !`, true);
      // Plusieurs rangs franchis d'un coup : chacun ouvre sa zone.
      for (let r = before + 1; r <= this.rank; r++) this.monde.unlock(r, true);
    }
  }
  get rank() {
    let i = 0;
    while (i + 1 < RANKS.length && this.data.xp >= RANKS[i + 1].xp) i++;
    return i;
  }

  // ---------- Les annonces, une à la fois ----------
  announce(text, feast = false) {
    this.queue.push({ text, feast });
    if (this.queue.length > 5) this.queue.splice(0, this.queue.length - 5);
  }
  stepBanner(dt) {
    if (this.showing > 0 && (this.showing -= dt) > 0) return;
    const next = this.queue.shift();
    this.banner.hidden = !next;
    if (!next) return;
    this.showing = next.feast ? 3.6 : 2.6;
    // Avec les autres messages quand leur colonne est à l'écran, seul ailleurs.
    const notes = document.getElementById('notes');
    const host = notes && ['walk', 'coaster', 'balade'].includes(this.game.app.mode) ? notes : document.body;
    if (this.banner.parentNode !== host) host.prepend(this.banner);
    this.banner.textContent = next.text;
    this.banner.classList.toggle('fete', next.feast);
    if (next.feast) {
      sound.star();
      const p = this.game.walk.pos;
      if (this.game.app.mode === 'walk') this.game.confetti.burst(new this.game.THREE.Vector3(p.x, p.y + 3, p.z), 70, 5, 0.7);
    } else sound.note(12, 0.08);
  }
  // 187. Les records sont annoncés au haut-parleur.
  record(text) {
    this.announce(`Au haut-parleur : ${text}`, true);
    for (const [f, delay] of [[659, 0], [880, 0.18]]) sound.tone(f, 0.35, { type: 'triangle', gain: 0.12, delay });
    parler(text);
  }

  // ---------- 182. Les premières fois ----------
  checkFirst(key) {
    if (!FIRSTS[key] || this.data.firsts[key] || !this.count(key)) return;
    this.data.firsts[key] = today();
    this.announce(`${FIRSTS[key]} : un ruban pour votre chambre des trophées.`, true);
    this.give(10);
    this.monde.refreshRoom();
  }

  // ---------- 151. Le carnet : trois missions ----------
  ensureMissions() {
    while (this.data.missions.length < 3) {
      const id = MISSIONS[this.data.missions.length].id;
      this.data.missions.push({ id, base: this.count(MISSIONS[this.data.missions.length].key) });
    }
  }
  missionList() {
    return this.data.missions.map((m) => {
      const def = MISSIONS.find((d) => d.id === m.id) ?? MISSIONS[0];
      return { ...def, progress: Math.floor(Math.min(def.goal, this.count(def.key) - m.base)) };
    });
  }
  checkMissions() {
    for (let i = 0; i < this.data.missions.length; i++) {
      const m = this.data.missions[i], def = MISSIONS.find((d) => d.id === m.id);
      if (!def || this.count(def.key) - m.base < def.goal) continue;
      // La suivante dans la liste, sans doublon avec les deux autres.
      let next;
      do next = MISSIONS[this.data.missionAt++ % MISSIONS.length]; while (this.data.missions.some((o) => o.id === next.id));
      this.data.missions[i] = { id: next.id, base: this.count(next.key) };
      this.data.n.missions = this.count('missions') + 1;
      this.give(def.prize);
      this.earn(30);
      this.announce(`Mission accomplie : ${def.text}. + ${def.prize} jetons`, true);
    }
    const d = this.data.daily;
    if (d && !d.done && this.count(DAILY[d.i].key) - d.base >= DAILY[d.i].goal) {
      d.done = true;
      this.give(DAILY_PRIZE);
      this.earn(50);
      this.announce(`Défi du jour réussi ! + ${DAILY_PRIZE} jetons`, true);
    }
  }
  // 152. Le défi change chaque jour, et reste le même toute la journée.
  ensureDaily() {
    const date = today();
    if (this.data.daily?.date === date) return;
    const i = Math.floor(dayRandom(1)() * DAILY.length);
    this.data.daily = { date, i, base: this.count(DAILY[i].key), done: false };
    this.touch();
  }

  // ---------- 157 et 181. Trophées et secrets ----------
  checkTrophies() {
    for (const t of TROPHIES) {
      if (this.data.trophies[t.id] || this.count(t.key) < t.goal) continue;
      this.data.trophies[t.id] = today();
      this.visit.trophies.push(t.name);
      this.announce(`Trophée : ${t.name} !`, true);
      this.give(25);
      if (t.outfit) this.own(`tenue:${t.outfit}`, `Un exploit vous offre : ${OUTFITS[t.outfit].name}.`);
      this.monde.refreshRoom();
    }
    for (const s of SECRETS) {
      if (this.data.secrets[s.id] || this.count(s.key) < s.goal) continue;
      this.data.secrets[s.id] = today();
      this.visit.trophies.push(s.name);
      this.announce(`Objectif secret découvert : ${s.name} ! + 40 jetons`, true);
      this.give(40);
      this.monde.refreshRoom();
    }
  }
  checkBadges() {
    for (const [key, name, levels] of BADGES) {
      const level = levels.filter((n) => this.count(key) >= n).length;
      if (level <= (this.data.badges[key] ?? 0)) continue;
      this.data.badges[key] = level;
      this.announce(`Nouveau badge : ${name}, ${LEVELS_OF_BADGE[level - 1]}.`);
      this.monde.refreshRoom();
    }
  }

  // ---------- 199 et 200. L'histoire et les lumières ----------
  get chapter() { return CHAPTERS[this.data.chapter - 1] ?? null; }
  taskProgress(task) {
    if (task.key === 'étoiles' && this.count('étoiles') >= this.game.walk.starList.length) return task.goal;
    return Math.min(task.goal, this.count(task.key) - (this.data.base[task.key] ?? 0));
  }
  checkStory() {
    const chapter = this.chapter;
    if (!chapter || this.story || chapter.tasks.some((task) => this.taskProgress(task) < task.goal)) return;
    this.story = true; // pas de réentrée pendant la récompense
    this.data.chapter++;
    this.data.base = { ...this.data.n };
    this.give(50);
    this.earn(60);
    this.announce(this.chapter ? `Chapitre ${chapter.id} terminé : ${chapter.light} se rallume !` : 'Le Grand Phare brille : toute la fête est rallumée !', true);
    this.monde.light(this.data.chapter - 1, true);
    this.story = false;
    this.add('lumières');
  }

  // ---------- 160 à 163. Ce que l'on possède ----------
  owns(item) { return this.data.owned.includes(item); }
  own(item, message) {
    if (this.owns(item)) return false;
    this.data.owned.push(item);
    this.touch();
    if (message) this.announce(message, true);
    this.monde.refreshRoom();
    return true;
  }
  equip(slot, value) {
    this.data.equip[slot] = value;
    this.touch();
    this.compagnons.refresh();
  }
  // Une peluche rare, tirée au hasard.
  rarePlush(reason) {
    const colors = [['dorée', '#ffd23f'], ['nacrée', '#eef6ff'], ['galaxie', '#6a4cc0'], ['corail', '#ff7a7a']];
    const kind = PLUSH_KINDS[Math.floor(Math.random() * PLUSH_KINDS.length)];
    const [shade, color] = colors[Math.floor(Math.random() * colors.length)];
    this.game.stands.keep(kind, color, false);
    (this.data.rare ??= []).push({ kind, color, shade });
    if (this.data.rare.length > 40) this.data.rare.shift();
    this.touch();
    this.announce(`${reason} : une peluche rare, ${PLUSH_NAMES[kind]} ${shade} !`, true);
    this.monde.refreshRoom();
  }

  // ---------- Suivre le jeu ----------
  watchCarnet() {
    const carnet = this.game.carnet();
    if (!carnet) return;
    const note = carnet.note.bind(carnet), trick = carnet.trick.bind(carnet), friend = carnet.friend.bind(carnet);
    carnet.note = (kind, name) => {
      note(kind, name);
      if (!name) return;
      // Aux stands, ce sont les manches terminées qui comptent.
      if (kind !== 'stands') this.add(kind);
      if (kind === 'manèges' && /Titan/.test(name)) this.add('titan');
      if (kind === 'dominos') this.add('pièces', this.game.arena.dominoes?.count ?? 0);
    };
    carnet.trick = (combo, won) => {
      trick(combo, won);
      this.add('figures');
    };
    carnet.friend = () => {
      friend();
      this.add('amis');
    };
  }

  welcomeBack() {
    const date = today();
    // 184. Un bonus quand on revient un autre jour ; rien n'est retiré à qui s'absente.
    if (this.data.lastDay && this.data.lastDay !== date) {
      this.game.wait(4000, () => {
        this.give(25);
        this.announce('Content de vous revoir ! Bonus de retour : 25 jetons.', true);
      });
    }
    this.data.lastDay = date;
    this.touch();
  }

  // ---------- Chaque image ----------
  update(dt, time) {
    const { app, walk, players } = this.game;
    this.stepBanner(dt);
    if (app.mode === 'walk') {
      let stars = false;
      walk.starList.forEach((s, i) => {
        if (!s.got || this.data.stars.includes(i)) return;
        this.data.stars.push(i);
        stars = true;
        this.add('étoiles');
      });
      if (stars) this.save();
      if (walk.popped > this.data.popped) {
        const more = walk.popped - this.data.popped;
        this.data.popped = walk.popped;
        this.add('ballons', more);
      }
      for (const p of players) {
        const w = p.walk, was = this.fallen.get(w) ?? {};
        const falling = Boolean(w.hero.fall);
        if (falling && !was.fall) this.add('chutes');
        if (was.x !== undefined && !p.guest.riding) {
          const moved = Math.hypot(w.pos.x - was.x, w.pos.z - was.z);
          if (moved < 1.5) {
            this.data.n.marche = this.count('marche') + moved;
            this.stepped = (this.stepped ?? 0) + moved;
          }
        }
        this.fallen.set(w, { fall: falling, x: w.pos.x, z: w.pos.z });
        if (w.hero.travel.fly && w.pos.y > 15 && !this.count('envol')) this.add('envol');
      }
      // La marche ne passe par « add » que de temps en temps.
      if ((this.stepped ?? 0) > 20) {
        this.stepped = 0;
        this.checkMissions();
        this.touch();
      }
      if (app.evening && !this.count('soirées')) this.add('soirées');
    }
    if (walk.score !== this.data.score) {
      this.data.score = walk.score;
      this.touch();
    }
    this.monde.update(dt, time);
    this.compagnons.update(dt, time);
    this.pistes.update(dt, time);
    this.quetes.update(dt, time);
    this.escales.update(dt, time);
    this.ateliers.update(dt, time);
    this.zoom.update(dt);
    if (this.dirty && (this.saveWait -= dt) <= 0) {
      this.saveWait = 4;
      this.save();
    }
  }

  // Une manette devant une scène des aventures (échoppe, course) : vrai si elle est prise.
  pad(p, gamepad) { return this.quetes.pad(p, gamepad) || this.pistes.pad(p, gamepad) || this.ateliers.pad(p, gamepad); }

  // ---------- Les accès ----------
  buildAccess() {
    const row = document.querySelector('#hud .top .row');
    const chip = node('button', 'chip', 'Aventures');
    chip.type = 'button';
    chip.id = 'aventures-open';
    chip.addEventListener('click', () => { chip.blur(); sound.unlock(); this.home(); });
    row.prepend(chip);
    const line = node('div', 'line');
    line.append(node('span', '', 'Missions, histoire, boutique et trophées'));
    const open = node('button', 'chip', 'Aventures');
    open.type = 'button';
    open.addEventListener('click', () => { this.game.closeSettings(); this.home(); });
    line.append(open);
    const anchor = document.querySelector('#settings #open-comfort').closest('.line');
    anchor.before(line);
    const menu = document.querySelector('#menu-plus');
    const big = node('button', 'chip', 'Aventures');
    big.type = 'button';
    big.id = 'open-aventures';
    big.addEventListener('click', () => { big.blur(); sound.unlock(); this.home(); });
    menu?.prepend(big);
  }

  // ---------- Les écrans ----------
  show(title, text, items, extra = null) {
    this.game.fete().show({ title, text, items, extra, keep: true });
  }
  back(run = () => this.home()) { return { label: 'Retour', sub: 'Revenir à l’écran précédent', run }; }
  close() { this.game.fete().screen.close(); }

  home() {
    this.ensureDaily();
    const next = RANKS[this.rank + 1];
    const head = node('div', 'envie-tete');
    head.append(node('p', 'rang', `${RANKS[this.rank].name} · ${this.jetons} jetons`));
    if (next) head.append(gauge(`Vers ${next.name}`, this.data.xp - RANKS[this.rank].xp, next.xp - RANKS[this.rank].xp));
    const chapter = this.chapter;
    const goal = chapter ? `Grand objectif : rallumer les lumières de la fête (${this.data.chapter - 1} sur 7).` : 'La fête est entièrement rallumée. Bravo !';
    this.show('Aventures', goal, [
      { label: 'Jouer autrement', sub: 'Hasard, défi du jour, tournoi, cache-cache, trésor, handicaps', run: () => this.game.autrement() },
      { label: 'Mes missions', sub: 'Trois objectifs et le défi du jour', run: () => this.missions() },
      { label: 'Mon histoire', sub: chapter ? `Chapitre ${chapter.id} : ${chapter.title}` : 'Toute la fête brille', run: () => this.story_() },
      { label: 'Quêtes et amis', sub: 'Trésor, enquête, services, courses, votre stand', run: () => this.quetes.home() },
      { label: 'Défis des stands', sub: 'Médailles, tournoi et duels', run: () => this.defis.home() },
      { label: 'Boutique', sub: 'Tenues, véhicules, effets, parc', run: () => this.boutique.home() },
      { label: 'Trophées et collections', sub: 'Trophées, badges, peluches, album', run: () => this.trophies() },
      { label: 'Carte des découvertes', sub: 'Ce qu’il reste à explorer', run: () => this.monde.map() },
      { label: 'Ateliers de dominos', sub: 'Vos parcours, énigmes et machine', run: () => this.ateliers.home() },
      { label: 'Terminer la visite', sub: 'Bilan, coffre surprise et feu d’artifice', run: () => this.summary() },
    ], head);
  }

  missions() {
    this.ensureDaily();
    const box = node('div', 'envie-liste');
    for (const m of this.missionList()) box.append(gauge(`${m.text} · ${m.prize} jetons`, m.progress, m.goal));
    const d = this.data.daily, def = DAILY[d.i];
    box.append(node('h3', '', `Défi du jour · ${DAILY_PRIZE} jetons`));
    box.append(gauge(def.text, d.done ? def.goal : Math.floor(Math.max(0, this.count(def.key) - d.base)), def.goal));
    box.append(node('p', 'note', `Variété de la visite : ${this.visit.kinds.size} activités, jetons multipliés par ${this.multiplier.toFixed(1).replace('.', ',')}.`));
    this.show('Mes missions', 'Une mission terminée est aussitôt remplacée.', [this.back()], box);
  }

  story_() {
    const box = node('div', 'envie-liste');
    const chapter = this.chapter;
    if (chapter) {
      box.append(node('p', 'recit', chapter.story));
      for (const task of chapter.tasks) box.append(gauge(task.text, Math.max(0, Math.floor(this.taskProgress(task))), task.goal));
    } else box.append(node('p', 'recit', 'Le Grand Phare tourne de nouveau, et chaque quartier brille. La fête se souvient de ce que vous avez fait pour elle.'));
    const done = CHAPTERS.slice(0, this.data.chapter - 1).map((c) => c.light);
    if (done.length) box.append(node('p', 'note', `Déjà rallumés : ${done.join(', ')}.`));
    this.show(chapter ? `Chapitre ${chapter.id} · ${chapter.title}` : 'La fête rallumée', '', [this.back()], box);
  }

  trophies() {
    const box = node('div', 'envie-liste');
    box.append(node('h3', '', `Trophées : ${Object.keys(this.data.trophies).length} sur ${TROPHIES.length}`));
    for (const t of TROPHIES) {
      const got = this.data.trophies[t.id];
      box.append(gauge(`${got ? '★' : '☆'} ${t.name} : ${t.what}`, got ? t.goal : Math.floor(this.count(t.key)), t.goal));
    }
    box.append(node('h3', '', `Objectifs secrets : ${Object.keys(this.data.secrets).length} sur ${SECRETS.length}`));
    for (const s of SECRETS) box.append(node('p', 'note', this.data.secrets[s.id] ? `★ ${s.name} : ${s.what}` : '☆ Secret à découvrir'));
    box.append(node('h3', '', 'Badges'));
    for (const [key, name, levels] of BADGES) {
      const level = this.data.badges[key] ?? 0;
      box.append(gauge(`${name}${level ? ` · ${LEVELS_OF_BADGE[level - 1]}` : ''}`, this.count(key), levels[Math.min(level, 2)]));
    }
    this.show('Trophées et collections', '', [
      { label: 'Chambre des trophées', sub: 'La visiter et la décorer', run: () => this.monde.room() },
      { label: 'Album des créatures', sub: 'Vos photos prises en voyage', run: () => this.escales.album() },
      { label: 'Aquarium', sub: 'Les poissons pêchés depuis la barque', run: () => this.escales.aquarium() },
      this.back(),
    ], box);
  }

  // ---------- 183 et 195. La fin de la visite ----------
  summary() {
    const minutes = Math.max(1, Math.round((Date.now() - this.visit.started) / 60000));
    const box = node('div', 'envie-liste');
    const line = (label, value) => {
      const row = node('div', 'line');
      row.append(node('span', '', label), node('b', '', String(value)));
      box.append(row);
    };
    line('Durée de la visite', `${minutes} min`);
    line('Jetons gagnés', this.visit.earned);
    line('Activités différentes', this.visit.kinds.size);
    line('Actions récompensées', this.visit.activities);
    if (this.visit.trophies.length) box.append(node('p', 'note', `Gagnés aujourd’hui : ${this.visit.trophies.join(', ')}.`));
    const chest = !this.visit.chest && this.visit.activities > 0;
    this.show('Bilan de la visite', 'Merci de votre passage. Rien n’est perdu : vous retrouverez tout à votre prochaine visite.', [
      { label: 'Ouvrir le coffre surprise', sub: chest ? 'Un cadeau, sans achat' : this.visit.chest ? 'Déjà ouvert' : 'Faites d’abord une activité', disabled: !chest, run: () => this.openChest() },
      { label: 'Mon feu d’artifice', sub: 'Saluer la visite', run: () => this.farewell() },
      this.back(),
    ], box);
    this.save();
  }
  openChest() {
    if (this.visit.chest) return;
    this.visit.chest = true;
    sound.cheer();
    const draw = Math.random();
    if (draw < 0.3) this.rarePlush('Dans le coffre');
    else if (draw < 0.45 && this.own(`effet:${['étoiles', 'bulles'][Math.floor(Math.random() * 2)]}`, 'Dans le coffre : une traînée à activer dans la boutique !')) { /* effet offert */ }
    else {
      const n = 20 + Math.floor(Math.random() * 7) * 5;
      this.give(n);
      this.announce(`Dans le coffre : ${n} jetons !`, true);
    }
    this.summary();
  }
  // Un bouquet aux couleurs de votre tenue.
  farewell() {
    this.close();
    const { walk, show, fireworks, app, setMode, THREE } = this.game;
    if (app.mode !== 'walk') setMode('walk');
    const look = walk.hero.base ?? walk.hero.rider.look;
    const colors = [look.shirt, look.capColor, look.shoes, '#fff4d8'].filter(Boolean);
    const at = walk.pos;
    for (let i = 0; i < 14; i++) {
      this.game.wait(i * 330, () => {
        const p = new THREE.Vector3(at.x + (Math.random() - 0.5) * 30, 0, at.z - 18 - Math.random() * 16);
        fireworks.shell(p, new THREE.Vector3(p.x, 16 + Math.random() * 12, p.z), colors[i % colors.length], i % 4 === 0 ? 'star' : i % 3 === 0 ? 'heart' : 'sphere');
      });
    }
    walk.watchFireworks?.();
    this.announce(show.name ? `Bravo ${show.name}, et à bientôt !` : 'Bravo, et à bientôt !', true);
  }
}
