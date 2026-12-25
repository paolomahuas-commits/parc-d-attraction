// Écran « Manette » : montre ce que le jeu reçoit, teste les vibrations, réattribue les boutons.
import { STICKS } from './gamepad.js';

const $ = (id) => document.getElementById(id);

const NAMES = {
  a: 'Valider et sauter (bouton du bas)', b: 'Retour (bouton de droite)', x: 'Soirée (bouton de gauche)', y: 'Changer de style (bouton du haut)',
  lb: 'Gâchette haute gauche', rb: 'Gâchette haute droite', lt: 'Gâchette basse gauche', rt: 'Gâchette basse droite',
  view: 'Couper le son (petit bouton de gauche)', menu: 'Menu (petit bouton de droite)', ls: 'Clic du stick gauche', rs: 'Clic du stick droit',
  up: 'Croix : haut', down: 'Croix : bas', left: 'Croix : gauche', right: 'Croix : droite',
  lx: 'Poussez le stick gauche vers la droite', ly: 'Poussez le stick gauche vers le bas',
  rx: 'Poussez le stick droit vers la droite', ry: 'Poussez le stick droit vers le bas',
};
const ORDER = ['a', 'b', 'x', 'y', 'lx', 'ly', 'rx', 'ry', 'up', 'down', 'left', 'right', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs'];
const WAIT = 6; // secondes avant de passer au bouton suivant

export class PadScreen {
  constructor(gamepad) {
    this.pad = gamepad;
    this.root = $('padscreen');
    this.open = false;
    this.wizard = null;
    this.focus = 0;
    this.shown = '';
    $('ps-map').addEventListener('click', () => this.startWizard());
    $('ps-skip').addEventListener('click', () => this.next(null));
    $('ps-rumble').addEventListener('click', () => this.testRumble());
    $('ps-reset').addEventListener('click', () => {
      this.pad.reset();
      this.wizard = null;
      this.say('Les réglages d’origine sont rétablis.');
      this.buttons();
    });
    $('ps-close').addEventListener('click', () => this.hide());
  }

  show() {
    this.open = true;
    this.root.hidden = false;
    this.wizard = null;
    this.focus = 0;
    this.shown = '';
    this.say('');
    this.buttons();
  }

  hide() {
    this.open = false;
    this.wizard = null;
    this.root.hidden = true;
  }

  say(text) { $('ps-step').textContent = text; }

  buttons() {
    $('ps-skip').hidden = !this.wizard;
    $('ps-map').hidden = Boolean(this.wizard);
  }

  visible() { return [...this.root.querySelectorAll('button')].filter((b) => !b.hidden); }

  highlight(on) {
    const list = this.visible();
    this.focus = (this.focus + list.length) % list.length;
    this.root.querySelectorAll('button').forEach((b) => b.classList.remove('pad-focus'));
    if (on) list[this.focus].classList.add('pad-focus');
  }

  testRumble() {
    if (!this.pad.current) this.say('Aucune manette détectée : appuyez d’abord sur un de ses boutons.');
    else if (!this.pad.canRumble) this.say('Ce navigateur n’offre pas les vibrations pour cette manette. Essayez Chrome ou Edge.');
    else {
      this.pad.rumble(1, 1, 500);
      this.say('Vibration envoyée. Si rien ne bouge, la manette ou le système la bloque.');
    }
  }

  startWizard() {
    const g = this.pad.current;
    if (!g) {
      this.say('Aucune manette détectée : appuyez d’abord sur un de ses boutons.');
      return;
    }
    this.wizard = { i: 0, map: {}, time: WAIT, armed: false, rest: [...g.axes] };
    this.buttons();
  }

  next(bind) {
    const w = this.wizard;
    if (!w) return;
    if (bind) w.map[ORDER[w.i]] = bind;
    w.i++;
    w.time = WAIT;
    w.armed = false;
    if (w.i >= ORDER.length) {
      this.pad.save(w.map);
      this.wizard = null;
      this.say('Vos boutons sont enregistrés sur cet appareil.');
      this.buttons();
    }
  }

  // Cherche ce que le joueur vient d'actionner, quel que soit le modèle.
  read(g, w) {
    const name = ORDER[w.i];
    const stick = STICKS.includes(name); // « x » et « y » seuls sont des boutons
    if (!stick) {
      const b = g.buttons.findIndex((button) => button.pressed || button.value > 0.6);
      if (b >= 0) return { b };
    }
    const a = g.axes.findIndex((v, i) => Math.abs(v - w.rest[i]) > (stick ? 0.6 : 0.5));
    if (a < 0) return null;
    const v = g.axes[a];
    if (stick || name === 'lt' || name === 'rt') return { a, s: Math.sign(v - w.rest[a]), rest: stick ? 0 : w.rest[a] };
    return { a, v };
  }

  idle(g, w) {
    return !g.buttons.some((b) => b.pressed || b.value > 0.4) && g.axes.every((v, i) => Math.abs(v - w.rest[i]) < 0.3);
  }

  update(dt, padActive) {
    if (!this.open) return;
    const pad = this.pad;
    const g = pad.current;
    $('ps-name').textContent = g ? g.id : 'Aucune manette détectée. Branchez-la, puis appuyez sur un de ses boutons.';
    $('ps-info').textContent = g
      ? `Disposition ${g.mapping === 'standard' ? 'standard' : 'non standard'}${pad.custom ? ', boutons personnalisés' : ''}. Vibrations ${pad.canRumble ? 'disponibles' : 'non disponibles dans ce navigateur'}.`
      : '';
    const live = g
      ? `${g.buttons.map((b, i) => `<i class="${b.pressed || b.value > 0.5 ? 'on' : ''}">${i}</i>`).join('')}<span>${g.axes.map((v, i) => `Axe ${i} : ${v.toFixed(1)}`).join('  ·  ')}</span>`
      : '';
    if (live !== this.shown) {
      this.shown = live;
      $('ps-live').innerHTML = live;
    }
    const w = this.wizard;
    if (w && g) {
      w.time -= dt;
      if (!w.armed) w.armed = this.idle(g, w);
      this.say(`${w.i + 1} sur ${ORDER.length}. ${NAMES[ORDER[w.i]]}. Passage automatique dans ${Math.ceil(w.time)} s.`);
      const found = w.armed ? this.read(g, w) : null;
      if (found) this.next(found);
      else if (w.time <= 0) this.next(null);
      return;
    }
    $('ps-held').textContent = pad.held.size ? `Commande reconnue : ${[...pad.held].map((k) => NAMES[k] ?? k).join(', ')}` : '';
    if (!padActive) {
      this.highlight(false);
      return;
    }
    const dir = pad.step(dt);
    if (dir === 'left' || dir === 'up') this.focus--;
    if (dir === 'right' || dir === 'down') this.focus++;
    this.highlight(true);
    if (pad.pressed.has('a')) this.visible()[this.focus].click();
    if (pad.pressed.has('b')) this.hide();
  }
}


