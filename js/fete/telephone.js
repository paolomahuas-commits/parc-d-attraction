// Le téléphone comme manette (123). Le même jeu, ouvert sur le téléphone avec le même compte, envoie ses
// touches à l'écran principal par la présence partagée de la page. Seuls les appareils de la personne
// elle-même sont écoutés, et les valeurs reçues sont bornées avant d'être utilisées.
import { virtualPads } from '../gamepad.js';
import { el, clamp } from './outils.js';
import { t } from './langue.js';

const BUTTONS = 16;
const INDEX = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, view: 8, menu: 9, ls: 10, rs: 11, up: 12, down: 13, left: 14, right: 15 };

const virtual = (n) => ({
  index: 90 + n, id: 'Téléphone (Parc Tourbillon)', virtual: true, connected: true, mapping: 'standard',
  buttons: Array.from({ length: BUTTONS }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0],
});

export class Telephone {
  constructor(fete) {
    this.fete = fete;
    this.room = null;
    this.pads = new Map(); // appareil -> manette virtuelle
    this.games = 0;
    this.sending = false;
    this.state = { b: 0, a: [0, 0, 0, 0] };
    this.sticky = new Map();
    this.box = el(`<div id="telephone" hidden>
      <header><p class="etat" aria-live="polite"></p><button type="button" class="chip" data-quit>${t('Quitter')}</button></header>
      <div class="plateau">
        <div class="cote">
          <div class="rangee"><button type="button" data-b="lb">LB</button><button type="button" data-b="lt">LT</button></div>
          <div class="manche" data-stick="0" aria-label="Manche gauche"><i></i></div>
          <div class="croix"><button type="button" data-b="up">▲</button><button type="button" data-b="left">◀</button><button type="button" data-b="right">▶</button><button type="button" data-b="down">▼</button></div>
        </div>
        <div class="centre"><button type="button" data-b="view">▣</button><button type="button" data-b="menu">☰</button></div>
        <div class="cote">
          <div class="rangee"><button type="button" data-b="rt">RT</button><button type="button" data-b="rb">RB</button></div>
          <div class="abxy"><button type="button" data-b="y">Y</button><button type="button" data-b="x">X</button><button type="button" data-b="b">B</button><button type="button" data-b="a">A</button></div>
          <div class="manche" data-stick="2" aria-label="Manche droit"><i></i></div>
        </div>
      </div>
    </div>`);
    document.body.append(this.box);
    this.box.querySelector('[data-quit]').addEventListener('click', () => this.stop());
    for (const button of this.box.querySelectorAll('[data-b]')) this.bindButton(button);
    for (const stick of this.box.querySelectorAll('[data-stick]')) this.bindStick(stick);
    this.ready = this.connect();
  }
  get isOpen() { return this.sending; }

  async connect() {
    if (!window.claude?.use) return null;
    const room = await window.claude.use('room').catch(() => null);
    if (!room) return null;
    this.room = room;
    room.onPeers(({ peers }) => this.hear(peers), () => this.drop());
    return room;
  }
  // Côté écran principal : les téléphones de la personne deviennent des manettes.
  hear(peers) {
    const here = new Set();
    this.games = 0;
    for (const peer of peers) {
      if (!peer.isMe || peer.sameTab) continue;
      const { pad, game } = peer.presence ?? {};
      if (game === true) this.games++;
      if (!pad || this.sending) continue;
      here.add(peer.peer);
      let v = this.pads.get(peer.peer);
      if (!v) {
        v = virtual(this.pads.size);
        this.pads.set(peer.peer, v);
        virtualPads.push(v);
        this.fete.game.toast('Téléphone connecté : appuyez sur A pour jouer avec.');
      }
      const bits = Number.isInteger(pad.b) ? pad.b : 0;
      v.buttons.forEach((button, i) => {
        button.pressed = Boolean(bits & (1 << i));
        button.value = button.pressed ? 1 : 0;
      });
      for (let i = 0; i < 4; i++) v.axes[i] = clamp(Number(pad.a?.[i]) || 0, -1, 1);
    }
    for (const [id, v] of this.pads) {
      if (here.has(id)) continue;
      this.pads.delete(id);
      virtualPads.splice(virtualPads.indexOf(v), 1);
    }
    if (this.sending) this.status();
  }
  drop() {
    virtualPads.length = 0;
    this.pads.clear();
    this.room = null;
  }

  open() {
    this.fete.show({
      title: 'Téléphone-manette',
      text: 'Ouvrez ce jeu sur votre téléphone avec le même compte Claude, puis choisissez « Ce téléphone devient la manette ». L’écran principal le reconnaît seul.',
      items: [
        { label: 'Ce téléphone devient la manette', sub: 'À choisir sur le téléphone', run: () => this.start() },
      ],
    });
  }
  async start() {
    const room = this.room ?? (await this.ready);
    if (!room) return this.fete.game.toast('La manette par téléphone a besoin du jeu ouvert dans Claude, avec votre compte.');
    this.fete.screen.close();
    this.sending = true;
    this.box.hidden = false;
    this.send();
    this.status();
  }
  stop() {
    this.sending = false;
    this.box.hidden = true;
    this.state = { b: 0, a: [0, 0, 0, 0] };
    this.room?.presence({ pad: null }).catch(() => {});
  }
  status() {
    this.box.querySelector('.etat').textContent = t(this.games ? 'Écran de jeu trouvé : à vous de jouer.' : 'En attente de l’écran principal… ouvrez-y le jeu avec le même compte.');
  }
  send() {
    if (this.sending) this.room?.presence({ pad: { b: this.state.b, a: this.state.a } }).catch(() => {});
  }
  press(name, down) {
    const bit = 1 << INDEX[name];
    clearTimeout(this.sticky.get(name));
    if (down) {
      this.state.b |= bit;
      this.since = { ...this.since, [name]: performance.now() };
      navigator.vibrate?.(12);
    } else {
      // Un appui très bref doit rester assez longtemps pour arriver à l'écran.
      const wait = 90 - (performance.now() - (this.since?.[name] ?? 0));
      if (wait > 0) return void this.sticky.set(name, setTimeout(() => this.press(name, false), wait));
      this.state.b &= ~bit;
    }
    this.send();
  }
  bindButton(button) {
    const name = button.dataset.b;
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { button.setPointerCapture(e.pointerId); } catch { /* sans capture */ }
      this.press(name, true);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => { if (this.state.b & (1 << INDEX[name])) this.press(name, false); });
  }
  bindStick(stick) {
    const axis = Number(stick.dataset.stick), knob = stick.querySelector('i');
    let id = null;
    const move = (e) => {
      const r = stick.getBoundingClientRect(), k = r.width / 2;
      let x = (e.clientX - r.left - k) / (k * 0.75), y = (e.clientY - r.top - k) / (k * 0.75);
      const m = Math.hypot(x, y);
      if (m > 1) (x /= m), (y /= m);
      this.state.a[axis] = Math.round(x * 100) / 100;
      this.state.a[axis + 1] = Math.round(y * 100) / 100;
      knob.style.transform = `translate(${x * k * 0.6}px, ${y * k * 0.6}px)`;
      this.send();
    };
    const release = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      this.state.a[axis] = this.state.a[axis + 1] = 0;
      knob.style.transform = '';
      this.send();
    };
    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      id = e.pointerId;
      try { stick.setPointerCapture(id); } catch { /* idem */ }
      move(e);
    });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(type, release);
  }
  update(dt) {
    // L'écran principal dit qu'il est là, pour que le téléphone le sache.
    if (this.room && !this.sending && !this.told) {
      this.told = true;
      this.room.presence({ game: true }).catch(() => {});
    }
    if (this.sending) {
      this.told = false;
      if ((this.beat = (this.beat ?? 0) - dt) <= 0) { this.beat = 1; this.room?.presence({ game: null }).catch(() => {}); this.send(); }
    }
  }
}
