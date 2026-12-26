// La roue de sélection : on vise avec le manche, on valide avec A (ou en relâchant le bouton).
import { sound } from './audio.js';

export class Roue {
  constructor(player) {
    this.player = player; // 1 ou 2 : de quel côté de l'écran la roue s'ouvre
    this.items = [];
    this.at = -1;
    this.trail = []; // les roues précédentes, pour revenir en arrière
    this.node = document.createElement('div');
    this.node.className = 'roue';
    this.node.dataset.p = player;
    this.node.hidden = true;
    this.node.setAttribute('role', 'menu');
    document.body.append(this.node);
  }

  get isOpen() { return !this.node.hidden; }

  open(title, items, help) {
    this.trail = [];
    this.help = help;
    this.show(title, items);
    this.node.hidden = false;
    sound.click(1.2);
  }

  show(title, items) {
    this.title = title;
    this.items = items;
    this.at = -1;
    this.node.textContent = '';
    const head = document.createElement('p');
    head.className = 'roue-titre';
    head.textContent = title;
    this.node.append(head);
    this.buttons = items.map((item, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitem');
      const a = (i / items.length) * Math.PI * 2;
      b.style.setProperty('--x', Math.sin(a).toFixed(3));
      b.style.setProperty('--y', (-Math.cos(a)).toFixed(3));
      const label = document.createElement('span');
      label.textContent = item.label;
      b.append(label);
      if (item.sub) {
        const small = document.createElement('small');
        small.textContent = item.sub;
        b.append(small);
      }
      b.disabled = Boolean(item.disabled);
      b.addEventListener('click', () => { this.pick(i); this.confirm(); });
      b.addEventListener('pointerenter', () => this.pick(i));
      this.node.append(b);
      return b;
    });
    const foot = document.createElement('p');
    foot.className = 'roue-aide';
    foot.textContent = this.help ?? '';
    this.node.append(foot);
  }

  pick(i) {
    if (i === this.at || !this.buttons[i] || this.items[i].disabled) return;
    this.at = i;
    this.buttons.forEach((b, k) => b.classList.toggle('vise', k === i));
    sound.click(0.9);
  }

  // « x, y » : le manche, haut vers les y négatifs.
  aim(x, y) {
    if (Math.hypot(x, y) < 0.55) return;
    const n = this.items.length;
    this.pick((Math.round((Math.atan2(x, -y) / (Math.PI * 2)) * n) + n) % n);
  }

  move(step) {
    const n = this.items.length;
    let i = this.at;
    for (let k = 0; k < n; k++) {
      i = (i + step + n) % n;
      if (!this.items[i].disabled) return this.pick(i);
    }
  }

  confirm() {
    const item = this.items[this.at];
    if (!item) return this.close();
    if (item.items) {
      this.trail.push([this.title, this.items]);
      this.show(item.label, item.items);
      sound.click(1.4);
      return;
    }
    this.close();
    item.run?.();
  }

  back() {
    const before = this.trail.pop();
    if (before) this.show(...before);
    else this.close();
  }

  close() {
    this.node.hidden = true;
  }
}
