// « Confort et commandes » : niveau, aides, affichage, caméra, touches, volumes et profils de la famille.
import { setCalm } from './core.js';
import { sound } from './audio.js';
import { music } from './music.js';
import { profiles, current, add, choose, remove } from './profil.js';
import { essayer } from './essai-son.js';

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export const comfort = {
  level: 'normal', assist: false, slow: false, oneHand: 'non', symbols: false,
  text: 1, colors: 'non', captions: false, calm: false,
  distance: 1, firstPerson: false, sens: 1, invertX: false, invertY: false,
  music: 1, fx: 1, crowd: 1, voice: 1, actions: 1, keys: {}, tips: true, pause: 45, tint: true,
  quality: 'auto', discreet: true, cries: 'joie',
};

// Les commandes du clavier que l'on peut changer : la touche d'origine sert d'identifiant.
export const BINDINGS = [
  ['KeyW', 'Avancer', 'Z'], ['KeyS', 'Reculer', 'S'], ['KeyA', 'Aller à gauche', 'Q'], ['KeyD', 'Aller à droite', 'D'],
  ['Space', 'Sauter, agir', 'Espace'], ['ShiftLeft', 'Courir, accélérer', 'Maj'], ['KeyV', 'Véhicule suivant', 'V'],
  ['KeyB', 'Roue des véhicules', 'B'], ['KeyH', 'Roue des gestes', 'H'],
  ['KeyE', 'Première action', 'E'], ['KeyR', 'Deuxième action', 'R'], ['KeyT', 'Troisième action', 'T'],
  ['KeyC', 'Confettis', 'C'], ['KeyX', 'Feu d’artifice', 'X'], ['KeyL', 'Ciel', 'L'], ['KeyP', 'Personnage', 'P'],
  ['KeyJ', 'Rejoindre l’autre joueur', 'J'],
  ['KeyG', 'Plan', 'G'], ['KeyM', 'Réglages', 'M'], ['KeyF', 'Grand écran', 'F'], ['KeyK', 'Zoom sur le personnage', 'K'],
];

const YES_NO = [[false, 'Non'], [true, 'Oui']];

const TABS = [
  ['jeu', 'Jeu', [
    { id: 'level', label: 'Niveau', options: [['enfant', 'Enfant'], ['normal', 'Normal'], ['expert', 'Expert']], note: 'Enfant : aucune chute, allure douce, moins de boutons. Expert : figures exigeantes, élan conservé, points augmentés.' },
    { id: 'assist', label: 'Réception assistée', options: YES_NO, note: 'Les figures se rattrapent toutes seules.' },
    { id: 'slow', label: 'Vitesse réduite', options: YES_NO },
    { id: 'oneHand', label: 'Jouer d’une seule main', options: [['non', 'Non'], ['gauche', 'Main gauche'], ['droite', 'Main droite']], note: 'Gauche : stick gauche, LB agit, LT court. Droite : stick droit, RB agit, RT court. Le clic du stick ouvre les gestes. À la souris ou au doigt, touchez le sol pour y aller.' },
    { id: 'symbols', label: 'Boutons affichés à la manette', options: [[false, 'A B X Y'], [true, 'Ceux de la manette']], note: 'A B X Y : les mêmes lettres sur toutes les manettes. Ceux de la manette : ✕ ○ □ △ sur une manette PlayStation.' },
    { action: 'rescue', label: 'Bloqué quelque part ?', button: 'Me replacer' },
    { action: 'tutorial', label: 'Découvrir les commandes', button: 'Tutoriel d’une minute' },
    { id: 'pause', label: 'Rappel de pause', options: [[0, 'Jamais'], [30, '30 min'], [45, '45 min'], [60, '1 h']] },
    { id: 'tint', label: 'À deux : un haut par couleur', options: YES_NO, note: 'Rose pour le joueur 1, turquoise pour le joueur 2.' },
    { id: 'tips', label: 'Astuces à l’écran', options: YES_NO, note: 'Une astuce disparaît dès que la commande est acquise.' },
  ]],
  ['image', 'Affichage', [
    { id: 'quality', label: 'Qualité de l’image', options: [['auto', 'Automatique'], ['haute', 'Haute'], ['moyenne', 'Moyenne'], ['legere', 'Légère']], note: 'Automatique : l’image s’allège seulement si l’appareil peine. Légère : pour un téléphone ou un ordinateur modeste.' },
    { id: 'discreet', label: 'Interface discrète', options: YES_NO, note: 'Les commandes s’effacent après quelques secondes sans geste, et reviennent au moindre geste.' },
    { id: 'text', label: 'Taille des textes', options: [[1, 'Normale'], [1.15, 'Grande'], [1.3, 'Très grande']] },
    { id: 'colors', label: 'Daltonisme', options: [['non', 'Aucun'], ['deuter', 'Vert'], ['protan', 'Rouge'], ['tritan', 'Bleu']], note: 'Choisissez la couleur que vous distinguez mal : l’image est corrigée.' },
    { id: 'captions', label: 'Sons affichés à l’écran', options: YES_NO },
    { id: 'calm', label: 'Mal des transports', options: [[false, 'Image normale'], [true, 'Image calme']], note: 'Image calme : ni secousses, ni roulis, ni effets de vitesse.' },
  ]],
  ['camera', 'Caméra', [
    { id: 'firstPerson', label: 'Point de vue', options: [[false, 'Derrière'], [true, 'Par mes yeux']] },
    { id: 'distance', label: 'Distance', options: [[0.7, 'Proche'], [1, 'Normale'], [1.55, 'Loin']] },
    { id: 'sens', label: 'Sensibilité', options: [[0.6, 'Douce'], [1, 'Normale'], [1.5, 'Vive'], [2.1, 'Très vive']] },
    { id: 'invertY', label: 'Inverser haut et bas', options: YES_NO },
    { id: 'invertX', label: 'Inverser gauche et droite', options: YES_NO },
  ]],
  ['touches', 'Commandes', [
    { action: 'pad', label: 'Boutons de la manette', button: 'Régler la manette' },
    { keys: true },
  ]],
  ['son', 'Son', [
    { id: 'cries', label: 'Cris dans les attractions', options: [['aucun', 'Aucun'], ['joie', 'Seulement de joie'], ['tous', 'Tous']], note: 'Aucun : ni cri, ni « youhou ». Seulement de joie : les cris de peur sont remplacés par un souffle de vent.' },
    { id: 'voice', label: 'Phrases parlées', slider: 100 },
    { id: 'actions', label: 'Klaxons, sifflets, cloches, cheval', slider: 150 },
    { id: 'fx', label: 'Autres bruitages', slider: 150 },
    { id: 'music', label: 'Musique', slider: 150 },
    { id: 'crowd', label: 'Foule et nature', slider: 150 },
    { note: 'Glissez un curseur, ou utilisez la croix gauche et droite : un essai se répète à la force choisie.' },
  ]],
  ['famille', 'Famille', [{ profiles: true }]],
];

export class Confort {
  // « api » : { store, recall, focus, padActive, apply, rescue, tutorial, padScreen, toast, closeSettings, save }
  constructor(api) {
    this.api = api;
    this.tab = 'jeu';
    this.waiting = null; // la commande dont on attend la nouvelle touche
    try { Object.assign(comfort, JSON.parse(api.recall('confort')) ?? {}); } catch { /* rien d'enregistré */ }
    // Ancien réglage « Voix : Non ».
    if (comfort.voices === false) comfort.voice = 0;
    delete comfort.voices;
    this.build();
    this.captions = el('div');
    this.captions.id = 'captions';
    this.captions.setAttribute('aria-live', 'polite');
    document.body.append(this.captions);
    this.lastCue = new Map();
    sound.cue = (name) => this.cue(name);
    sound.onDuck = (k) => music.duck(k);
    // La prochaine touche enfoncée devient la nouvelle commande.
    window.addEventListener('keydown', (e) => this.capture(e), true);
    this.apply();
  }

  get isOpen() { return !this.node.hidden; }

  // Les gâchettes hautes de la manette passent d'un onglet à l'autre.
  step(side) {
    const ids = TABS.map(([id]) => id);
    this.tab = ids[(ids.indexOf(this.tab) + side + ids.length) % ids.length];
    this.waiting = null;
    this.render();
    this.api.focus.set(this.node.querySelector(`[data-tab="${this.tab}"]`));
  }

  build() {
    this.node = el('div');
    this.node.id = 'confort';
    this.node.hidden = true;
    this.node.setAttribute('role', 'dialog');
    this.node.setAttribute('aria-modal', 'true');
    this.node.setAttribute('aria-label', 'Confort et commandes');
    const panel = el('div', 'panel');
    panel.append(el('h2', '', 'Confort et commandes'));
    const tabs = el('div', 'seg tabs');
    tabs.setAttribute('role', 'tablist');
    for (const [id, name] of TABS) {
      const b = el('button', '', name);
      b.type = 'button';
      b.dataset.tab = id;
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => { this.tab = id; this.waiting = null; this.render(); });
      tabs.append(b);
    }
    // À la manette, on voit quels boutons changent d'onglet.
    this.bumpers = [el('span', 'bumper'), el('span', 'bumper')];
    const strip = el('div', 'onglets');
    strip.append(this.bumpers[0], tabs, this.bumpers[1]);
    this.body = el('div', 'contenu');
    const close = el('button', 'chip big', 'Fermer');
    close.type = 'button';
    close.addEventListener('click', () => this.close());
    const row = el('div', 'row center');
    row.append(close);
    panel.append(strip, this.body, row);
    this.node.append(panel);
    this.node.addEventListener('pointerdown', (e) => { if (e.target === this.node) this.close(); });
    document.body.append(this.node);
  }

  open(tab = this.tab) {
    this.tab = tab;
    this.node.hidden = false;
    this.render();
    this.api.focus.reset();
    if (this.api.padActive()) this.api.focus.show();
  }

  close() {
    this.node.hidden = true;
    this.waiting = null;
    this.api.focus.reset();
  }

  line(label, control, note) {
    const line = el('div', 'line');
    line.append(el('span', '', label), control);
    this.body.append(line);
    if (note) this.body.append(el('p', 'note', note));
  }

  chip(text, run) {
    const b = el('button', 'chip', text);
    b.type = 'button';
    b.addEventListener('click', () => { sound.unlock(); run(); });
    return b;
  }

  render() {
    for (const b of this.node.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', String(b.dataset.tab === this.tab));
    const names = this.api.bumpers?.() ?? ['LB', 'RB'];
    this.bumpers.forEach((b, i) => (b.textContent = names[i]));
    // On retrouve le même bouton après la mise à jour de l'écran.
    const keep = this.api.focus.el?.dataset.choice;
    this.body.textContent = '';
    for (const item of TABS.find(([id]) => id === this.tab)[2]) {
      if (item.keys) this.renderKeys();
      else if (item.profiles) this.renderProfiles();
      else if (item.slider) this.renderSlider(item);
      else if (item.note && !item.label) this.body.append(el('p', 'note', item.note));
      else if (item.action) {
        const b = this.chip(item.button, () => this.run(item.action));
        b.dataset.choice = item.action;
        this.line(item.label, b);
      } else {
        const group = el('div', 'seg');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', item.label);
        for (const [value, text] of item.options) {
          const b = el('button', '', text);
          b.type = 'button';
          b.dataset.choice = `${item.id}:${value}`;
          b.setAttribute('aria-pressed', String(comfort[item.id] === value));
          b.addEventListener('click', () => { sound.unlock(); this.set(item.id, value); });
          group.append(b);
        }
        this.line(item.label, group, item.note);
      }
    }
    if (keep && this.api.focus.on) {
      const again = this.node.querySelector(`[data-choice="${keep}"]`);
      if (again) this.api.focus.set(again);
    }
  }

  // Un curseur de volume : on entend l'essai tant qu'on le déplace.
  renderSlider({ id, label, slider }) {
    const box = el('div', 'volume');
    const input = el('input');
    input.type = 'range';
    input.min = 0;
    input.max = slider;
    input.step = 10;
    input.value = Math.round(comfort[id] * 100);
    input.dataset.choice = `vol:${id}`;
    input.setAttribute('aria-label', label);
    const value = el('b');
    const show = () => {
      value.textContent = Number(input.value) ? `${input.value} %` : 'Coupé';
      input.style.setProperty('--part', `${(input.value / slider) * 100}%`);
    };
    show();
    input.addEventListener('input', () => {
      sound.unlock();
      comfort[id] = input.value / 100;
      show();
      this.save();
      this.applySound();
      essayer(id);
    });
    // Les flèches déplacent le curseur, pas le personnage.
    input.addEventListener('keydown', (e) => { if (e.code !== 'Escape') e.stopPropagation(); });
    box.append(input, value);
    this.line(label, box);
  }

  applySound() {
    sound.setLevel(comfort.fx);
    sound.cries = music.cries = comfort.cries;
    sound.setActions(comfort.actions);
    music.setLevels(comfort.music, comfort.crowd);
  }

  renderKeys() {
    this.body.append(el('p', 'note', 'Clavier : « Changer », puis appuyez sur la nouvelle touche. Échap annule.'));
    const list = el('div', 'touches');
    for (const [code, name] of BINDINGS) {
      const row = el('div', 'line');
      const b = this.chip(this.waiting === code ? 'Appuyez…' : 'Changer', () => { this.waiting = code; this.render(); });
      b.dataset.choice = `bind:${code}`;
      row.append(el('span', '', name), el('b', 'key', this.keyLabel(code)), b);
      list.append(row);
    }
    const reset = this.chip('Touches d’origine', () => { comfort.keys = {}; this.save(); this.render(); });
    reset.dataset.choice = 'reset';
    this.body.append(list, reset);
  }

  renderProfiles() {
    this.body.append(el('p', 'note', 'Chaque profil garde ses réglages, son personnage, ses jetons et ses records. Changer de profil recharge le parc.'));
    for (const p of profiles()) {
      const row = el('div', 'line');
      const box = el('div', 'row');
      const pick = this.chip(p.id === current ? 'En cours' : 'Choisir', () => this.switchTo(p.id));
      pick.disabled = p.id === current;
      pick.dataset.choice = `profil:${p.id}`;
      box.append(pick);
      if (p.id && p.id !== current) {
        const del = this.chip(this.doomed === p.id ? 'Confirmer' : 'Supprimer', () => {
          // Deux appuis : on n'efface pas un profil par mégarde.
          if (this.doomed === p.id) { remove(p.id); this.doomed = null; }
          else this.doomed = p.id;
          this.render();
        });
        del.dataset.choice = `suppr:${p.id}`;
        box.append(del);
      }
      row.append(el('span', '', p.name), box);
      this.body.append(row);
    }
    if (profiles().length >= 6) return;
    const row = el('div', 'line');
    const input = el('input');
    input.type = 'text';
    input.maxLength = 12;
    input.placeholder = 'Prénom';
    input.setAttribute('aria-label', 'Prénom du nouveau profil');
    const create = this.chip('Nouveau profil', () => this.switchTo(add(input.value)));
    create.dataset.choice = 'nouveau';
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') create.click(); });
    row.append(input, create);
    this.body.append(row);
  }

  switchTo(id) {
    this.api.save();
    choose(id);
    location.reload();
  }

  run(action) {
    this.close();
    this.api.closeSettings();
    if (action === 'rescue') this.api.rescue();
    else if (action === 'tutorial') this.api.tutorial();
    else this.api.padScreen.show();
  }

  set(id, value) {
    comfort[id] = value;
    this.save();
    this.apply();
    this.render();
  }

  save() { this.api.store('confort', JSON.stringify(comfort)); }

  apply() {
    document.documentElement.style.fontSize = comfort.text === 1 ? '' : `${16 * comfort.text}px`;
    document.body.dataset.colors = comfort.colors;
    document.body.classList.toggle('one-hand', comfort.oneHand !== 'non');
    document.body.classList.toggle('child', comfort.level === 'enfant');
    if (!comfort.captions) this.captions.textContent = '';
    setCalm(comfort.calm);
    this.applySound();
    this.api.apply();
  }

  // ---------- Les touches du clavier ----------
  keyLabel(code) {
    const bound = comfort.keys[code];
    return bound ? bound.label : BINDINGS.find(([c]) => c === code)?.[2] ?? '';
  }

  // Traduit la touche enfoncée dans la commande d'origine qu'elle représente désormais.
  code(physical) {
    const entries = Object.entries(comfort.keys);
    if (!entries.length) return physical;
    const hit = entries.find(([, b]) => b.code === physical);
    if (hit) return hit[0];
    // Une touche d'origine libérée ne fait plus rien.
    return comfort.keys[physical] ? '' : physical;
  }

  capture(e) {
    if (!this.waiting) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const action = this.waiting;
    this.waiting = null;
    if (e.code !== 'Escape') {
      const origin = BINDINGS.find(([c]) => c === action);
      // La touche ne sert qu'à une commande : les autres reprennent la leur.
      for (const [other, b] of Object.entries(comfort.keys)) if (b.code === e.code) delete comfort.keys[other];
      const label = e.code === 'Space' ? 'Espace' : e.code.startsWith('Shift') ? 'Maj' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
      if (e.code === origin[0]) delete comfort.keys[action];
      else comfort.keys[action] = { code: e.code, label };
      this.save();
      this.apply();
    }
    this.render();
  }

  // ---------- Les sons importants, écrits ----------
  cue(name) {
    if (!comfort.captions) return;
    const now = performance.now();
    if (now - (this.lastCue.get(name) ?? -1e9) < 2500) return;
    this.lastCue.set(name, now);
    const line = el('p', '', name);
    this.captions.append(line);
    while (this.captions.children.length > 3) this.captions.firstChild.remove();
    setTimeout(() => line.remove(), 2600);
  }
}
