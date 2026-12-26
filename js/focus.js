// Choix des boutons à la croix : on se déplace dans l'écran comme sur un clavier de télévision.

export class Focus {
  // « scope » renvoie le sélecteur des boutons à l'écran ; « preferred » celui à proposer en premier.
  constructor(scope, preferred) {
    this.scope = scope;
    this.preferred = preferred;
    this.el = null;
    this.on = false;
    this.idle = 0;
  }

  items() {
    return [...document.querySelectorAll(this.scope())].filter((el) => el.getClientRects().length && !el.disabled);
  }

  // La surbrillance est-elle à l'écran ?
  get active() {
    return this.on && this.el?.getClientRects().length > 0;
  }

  set(el) {
    this.el?.classList.remove('pad-focus');
    this.el = el;
    if (!el) return;
    el.classList.toggle('pad-focus', this.on);
    if (this.on) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  show() {
    this.on = true;
    this.idle = 0;
    const items = this.items();
    const keep = this.el && items.includes(this.el);
    this.set(keep ? this.el : (this.preferred(items) ?? items[0] ?? null));
  }

  hide() {
    this.on = false;
    this.el?.classList.remove('pad-focus');
  }

  reset() {
    this.hide();
    this.el = null;
  }

  // Le premier appui montre la surbrillance, les suivants la déplacent.
  move(dir) {
    if (!this.active) {
      this.show();
      return;
    }
    this.idle = 0;
    // Sur un curseur, gauche et droite règlent sa valeur.
    if (this.el.type === 'range' && (dir === 'left' || dir === 'right')) {
      const before = this.el.value;
      this.el[dir === 'right' ? 'stepUp' : 'stepDown']();
      // En butée, on fait tout de même entendre l'essai.
      this.el.dispatchEvent(new Event('input', { bubbles: true }));
      return before !== this.el.value;
    }
    const from = this.el.getBoundingClientRect();
    const cx = from.left + from.width / 2, cy = from.top + from.height / 2;
    const flat = dir === 'left' || dir === 'right';
    const sign = dir === 'left' || dir === 'up' ? -1 : 1;
    let best = null, score = Infinity;
    for (const el of this.items()) {
      if (el === this.el) continue;
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      const ahead = (flat ? dx : dy) * sign;
      // Gauche et droite restent sur la rangée ; haut et bas changent réellement de rangée.
      if (flat ? ahead <= 2 || r.top >= from.bottom - 4 || r.bottom <= from.top + 4 : ahead <= Math.min(from.height, r.height) * 0.6) continue;
      const overlap = r.left < from.right - 4 && r.right > from.left + 4;
      const value = flat ? ahead : ahead * 4 + Math.abs(dx) * (overlap ? 0.2 : 1);
      if (value < score) (score = value), (best = el);
    }
    if (best) this.set(best);
  }

  click() {
    this.idle = 0;
    const el = this.el;
    if (!el) return;
    el.click();
    // Le bouton reste en surbrillance, sauf s'il a disparu avec l'écran ou si un autre écran a pris le choix.
    if (this.el === el && el.getClientRects().length) el.classList.add('pad-focus');
  }

  // S'efface après quelques secondes pour laisser le bouton A à son rôle habituel.
  update(dt, keep) {
    if (!this.on || keep) return;
    this.idle += dt;
    if (this.idle > 6) this.hide();
  }
}
