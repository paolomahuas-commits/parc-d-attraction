// Le tutoriel d'une minute (que l'on peut passer) et les astuces, qui disparaissent une fois la commande acquise.
import { sound } from './audio.js';
import { comfort } from './confort.js';

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const MASTERED = 3; // à la troisième fois, l'astuce ne revient plus

export class Guide {
  // « api » : { player, device, label, free, wheel, mapOpen, store, recall }
  constructor(api) {
    this.api = api;
    this.step = -1;
    this.offering = false;
    this.wait = 1.5;
    this.tipWait = 20;
    this.tip = null;
    this.holding = 0;
    try { this.mastery = JSON.parse(api.recall('maitrise')) ?? {}; } catch { this.mastery = {}; }
    this.before = null;

    this.card = el('div');
    this.card.id = 'guide';
    this.card.hidden = true;
    this.card.setAttribute('role', 'status');
    this.title = el('strong');
    this.text = el('p');
    this.hint = el('small');
    const row = el('div', 'row center');
    this.yes = el('button', 'chip', 'Commencer');
    this.no = el('button', 'chip', 'Non merci');
    this.yes.type = this.no.type = 'button';
    this.yes.addEventListener('click', () => (this.offering ? this.start() : this.next()));
    this.no.addEventListener('click', () => this.stop());
    row.append(this.yes, this.no);
    this.card.append(this.title, this.text, this.hint, row);
    this.bubble = el('p');
    this.bubble.id = 'astuce';
    this.bubble.hidden = true;
    document.body.append(this.card, this.bubble);
  }

  get active() { return this.step >= 0; }

  // La formulation suit la commande réellement utilisée.
  say(pad, keys, touch) {
    const device = this.api.device();
    return device === 'pad' ? pad : device === 'touch' ? touch : keys;
  }

  steps() {
    const L = (name) => this.api.label(name);
    return [
      {
        id: 'move', title: 'Marchez un peu',
        text: () => this.say(comfort.oneHand === 'droite' ? 'Poussez le stick droit.' : 'Poussez le stick gauche.', 'Utilisez Z, Q, S, D ou les flèches.', 'Posez le pouce en bas à gauche et poussez.'),
        done: (s) => s.dist >= 6,
      },
      {
        id: 'look', title: 'Regardez autour de vous',
        text: () => this.say(comfort.oneHand !== 'non' ? 'La vue suit votre marche : avancez en tournant.' : 'Tournez la vue avec le stick droit.', 'Faites glisser la souris sur le décor.', 'Faites glisser le pouce à droite de l’écran.'),
        done: (s) => s.turn >= 1.2,
      },
      {
        id: 'run', title: 'Courez',
        text: () => this.say(`Maintenez ${L('rt')} en avançant.`, `Maintenez ${L('rt')} en avançant.`, 'Poussez au-delà du cercle, ou maintenez « Courir ».'),
        done: (s) => s.run >= 0.8,
      },
      {
        id: 'jump', title: 'Sautez',
        text: () => this.say(`Appuyez sur ${L('a')}.`, `Appuyez sur ${L('a')}.`, 'Touchez « Sauter ».'),
        done: (s) => s.jumps >= 1,
      },
      {
        id: 'vehicle', title: 'Changez de véhicule',
        text: () => this.say(`Un appui court sur ${L('rb')}.`, `Appuyez sur ${L('rb')}.`, 'Touchez les flèches à côté de « À pied ».'),
        done: (s) => s.changed,
      },
      {
        id: 'wheel', title: 'Ouvrez la roue des gestes',
        text: () => this.say(`Maintenez ${L('rb')}, visez avec le stick, puis relâchez.`, 'Appuyez sur H.', 'Touchez « Gestes » au centre de la croix.'),
        done: (s) => s.wheel,
      },
      {
        id: 'map', title: 'Consultez la carte',
        text: () => this.say(`Appuyez sur ${L('view')}.`, `Appuyez sur ${L('view')}.`, 'Touchez la petite carte.'),
        done: (s) => s.map,
      },
    ];
  }

  offer() {
    this.offering = true;
    this.age = 0;
    this.card.hidden = false;
    this.title.textContent = 'Découvrir les commandes ?';
    this.text.textContent = 'Une minute, à votre rythme. Vous pouvez passer chaque étape.';
    this.hint.textContent = this.say(`${this.api.label('view')} : commencer · maintenir : non merci`, '', '');
    this.yes.textContent = 'Commencer';
    this.no.textContent = 'Non merci';
    this.hidden = false;
  }

  start() {
    this.offering = false;
    this.api.store('tutoriel', 'vu');
    this.step = 0;
    this.enter();
  }

  enter() {
    this.state = { dist: 0, turn: 0, run: 0, jumps: 0, changed: false, wheel: false, map: false, won: 0 };
    this.before = null;
    this.list = this.steps();
    const step = this.list[this.step];
    this.card.hidden = false;
    this.card.classList.remove('won');
    this.title.textContent = `${this.step + 1}/${this.list.length} · ${step.title}`;
    this.text.textContent = step.text();
    this.hint.textContent = this.say(`${this.api.label('view')} : passer · maintenir : terminer`, '', '');
    this.yes.textContent = 'Passer';
    this.no.textContent = 'Terminer';
  }

  next() {
    if (++this.step >= this.list.length) {
      this.step = this.list.length - 1;
      this.stop();
      this.api.toast('Le parc est à vous. Bonne promenade !');
      return;
    }
    this.enter();
  }

  stop() {
    this.step = -1;
    this.offering = false;
    this.card.hidden = true;
    this.api.store('tutoriel', 'vu');
  }

  // La manette : « Affichage » passe l'étape ; maintenu, il termine. Renvoie vrai si l'appui est pris.
  pad(gamepad, dt) {
    if (!this.offering && !this.active) return false;
    const mapStep = this.active && this.list[this.step].id === 'map';
    if (mapStep || this.card.hidden) return false;
    if (gamepad.held.has('view')) {
      this.holding += dt;
      if (this.holding > 0.9) {
        this.holding = 0;
        this.stop();
        return true;
      }
      return gamepad.pressed.delete('view');
    }
    if (this.holding > 0) this.offering ? this.start() : this.next();
    this.holding = 0;
    return false;
  }

  // Ce que le joueur est en train de faire, pour le tutoriel comme pour les astuces.
  watch(dt) {
    const p = this.api.player(), w = p.walk;
    const now = { x: w.pos.x, z: w.pos.z, yaw: w.camYaw, travel: w.hero.id, ground: w.onGround, act: Boolean(w.hero.act) };
    const was = this.before ?? now;
    this.before = now;
    const moved = Math.hypot(now.x - was.x, now.z - was.z);
    return {
      moved: moved < 2 ? moved : 0, // un déplacement immédiat ne compte pas
      turned: now.travel === 'walk' || w.dragged > 0 ? Math.abs(Math.atan2(Math.sin(now.yaw - was.yaw), Math.cos(now.yaw - was.yaw))) : 0,
      running: p.input.run && moved > dt * 1.5,
      jumped: was.ground && !now.ground && w.vy > 0,
      changed: now.travel !== was.travel,
      tricked: now.act && !was.act,
      wheel: this.api.wheel(),
      map: this.api.mapOpen(),
      drifted: w.drifting > 0.5,
      sat: w.stance?.kind === 'sit',
    };
  }

  tips() {
    const L = (name) => this.api.label(name);
    const onFoot = (w) => w.hero.id === 'walk';
    return [
      { id: 'run', when: onFoot, got: (s) => s.running, text: () => this.say(`Maintenez ${L('rt')} pour courir.`, `Maintenez ${L('rt')} pour courir.`, 'Poussez au-delà du cercle pour courir.') },
      { id: 'vehicle', when: onFoot, got: (s) => s.changed, text: () => this.say(`Un appui court sur ${L('rb')} change de véhicule.`, `${L('rb')} change de véhicule.`, 'Les flèches en bas changent de véhicule.') },
      { id: 'wheel', when: () => true, got: (s) => s.wheel, text: () => this.say(`Maintenez ${L('rb')} : la roue des gestes s’ouvre.`, 'H ouvre la roue des gestes, B celle des véhicules.', '« Gestes », au centre de la croix : expressions, danses, amitié.') },
      { id: 'drift', when: (w) => w.hero.id === 'auto', got: (s) => s.drifted, text: () => this.say(`En virage, maintenez ${L('a')} : frein à main et dérapage.`, `En virage, maintenez ${L('a')} : frein à main et dérapage.`, 'En virage, maintenez « Frein à main » pour déraper.') },
      { id: 'trick', when: (w) => !onFoot(w) && w.hero.id !== 'auto', got: (s) => s.tricked, text: () => this.say(`${L('y')}, ${L('x')} et ${L('b')} : les figures.`, `${L('y')}, ${L('x')} et ${L('b')} : les figures.`, 'Les boutons de droite font les figures.') },
      { id: 'map', when: () => true, got: (s) => s.map, text: () => this.say(`${L('view')} ouvre la carte : on peut s’y rendre d’un geste.`, `${L('view')} ouvre la carte : on peut s’y rendre d’un clic.`, 'Touchez la petite carte pour voyager dans le parc.') },
      { id: 'sit', when: onFoot, got: (s) => s.sat, text: () => 'Près d’un banc ou de la fontaine, on peut s’asseoir.' },
    ];
  }

  update(dt) {
    const free = this.api.free();
    // La proposition, à la première promenade.
    if (!this.offering && !this.active && !this.api.recall('tutoriel') && free) {
      if ((this.wait -= dt) <= 0) this.offer();
    }
    this.card.classList.toggle('away', !free && !(this.active && (this.api.wheel() || this.api.mapOpen())));
    if (!free && !this.api.wheel() && !this.api.mapOpen()) return this.hideTip();
    const state = this.watch(dt);
    this.learn(state, dt);
    if (this.offering) {
      if ((this.age += dt) > 25) this.stop();
      return this.hideTip();
    }
    if (!this.active) return this.nextTip(dt);
    this.hideTip();
    const s = this.state;
    s.dist += state.moved;
    s.turn += state.turned;
    if (state.running) s.run += dt;
    if (state.jumped) s.jumps++;
    s.changed ||= state.changed;
    s.wheel ||= state.wheel;
    s.map ||= state.map;
    if (s.won > 0) {
      if ((s.won -= dt) <= 0) this.next();
    } else if (this.list[this.step].done(s)) {
      s.won = 0.9;
      this.card.classList.add('won');
      this.title.textContent = 'Réussi !';
      sound.note(7, 0.14);
      sound.note(12, 0.12);
    }
  }

  // Une commande utilisée assez souvent est acquise.
  learn(state, dt) {
    this.used ??= {};
    let changed = false;
    for (const tip of this.tips()) {
      const got = Boolean(tip.got(state));
      if (got && !this.used[tip.id] && (this.mastery[tip.id] ?? 0) < MASTERED) {
        this.mastery[tip.id] = (this.mastery[tip.id] ?? 0) + 1;
        changed = true;
        if (this.tip?.id === tip.id) this.hideTip();
      }
      this.used[tip.id] = got;
    }
    if (changed) this.api.store('maitrise', JSON.stringify(this.mastery));
  }

  nextTip(dt) {
    if (comfort.tips === false) return this.hideTip();
    if (this.tip) {
      if ((this.tip.left -= dt) <= 0) this.hideTip();
      return;
    }
    if ((this.tipWait -= dt) > 0) return;
    this.tipWait = 35;
    const walk = this.api.player().walk;
    const left = this.tips().filter((t) => (this.mastery[t.id] ?? 0) < MASTERED && t.when(walk));
    if (!left.length) return;
    this.turn = ((this.turn ?? -1) + 1) % left.length;
    const tip = left[this.turn];
    this.tip = { id: tip.id, left: 8 };
    this.bubble.textContent = tip.text();
    this.bubble.hidden = false;
  }

  hideTip() {
    this.tip = null;
    this.bubble.hidden = true;
  }

  // Tout réapprendre.
  forget() {
    this.mastery = {};
    this.api.store('maitrise', '{}');
  }

  hide() {
    this.card.classList.add('away');
    this.hideTip();
  }
}
