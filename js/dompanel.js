// Le pupitre des dominos : spectacles rangés par famille, avec vignettes, et panneau de réglages.
import { SHOWS, CATEGORIES } from './shows.js';
import { DECORS } from './decors.js';
import { PALETTES, MATTERS } from './dominoes.js';
import { CAMERAS } from './arena.js';

const $ = (id) => document.getElementById(id);
// Le texte d'un bouton, sans effacer la pastille de la manette qui le précède.
const write = (id, text) => ($(id).querySelector('span') ?? $(id)).textContent = text;
const number = (n) => n.toLocaleString('fr-FR');

// Tous les réglages tiennent dans ce tableau : en ajouter un tient en une ligne.
const SETTINGS = [
  { id: 'decor', label: 'Décor', options: DECORS.map((d) => [d.id, d.name]), initial: 'salle', apply: (a, v) => a.setDecor(v) },
  { id: 'palette', label: 'Couleurs', options: PALETTES, initial: 'origine', apply: (a, v) => a.setPalette(v) },
  { id: 'matter', label: 'Matière', options: MATTERS, initial: 'laque', apply: (a, v) => a.setMatter(v) },
  { id: 'trails', label: 'Traînées de lumière', options: [['0', 'Aucune'], ['1', 'Douces'], ['2', 'Vives'], ['3', 'Éblouissantes'], ['4', 'Persistantes']], initial: '1', apply: (a, v) => (a.trails = Number(v)) },
  { id: 'view', label: 'Caméra', options: CAMERAS, initial: 'auto', apply: (a, v) => (a.view = v) },
  { id: 'speed', label: 'Vitesse', options: [['0.2', 'Très lente'], ['0.4', 'Ralenti'], ['1', 'Normale'], ['2.5', 'Rapide'], ['5', 'Éclair']], initial: '1', apply: (a, v) => (a.speed = Number(v)) },
  { id: 'audience', label: 'Public', options: [['1', 'Présent'], ['0', 'Absent'], ['few', 'Clairsemé'], ['party', 'En liesse'], ['giant', 'Géant']], initial: '1', apply: (a, v) => a.setAudience(v) },
];

function button(value, text, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.value = value;
  if (text) b.textContent = text;
  b.addEventListener('click', () => { onClick(); b.blur(); });
  return b;
}
const pressed = (group, value) => {
  for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.value === value));
};

// Vignette : le plan du spectacle vu du dessus, dans ses vraies couleurs.
function drawPlan(canvas, layout) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  g.fillStyle = '#14122e';
  g.fillRect(0, 0, W, H);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const d of layout.d) {
    x0 = Math.min(x0, d.x); x1 = Math.max(x1, d.x);
    z0 = Math.min(z0, d.z); z1 = Math.max(z1, d.z);
  }
  // Les plans tout en longueur sont couchés pour remplir la vignette.
  const turned = z1 - z0 > (x1 - x0) * 1.3;
  const wide = turned ? z1 - z0 : x1 - x0, deep = turned ? x1 - x0 : z1 - z0;
  const k = Math.min((W - 16) / Math.max(1, wide), (H - 16) / Math.max(1, deep));
  g.translate(W / 2, H / 2);
  if (turned) g.rotate(-Math.PI / 2);
  for (const d of layout.d) {
    g.fillStyle = d.color;
    const size = Math.max(2.6, 0.55 * d.h * k);
    g.fillRect((d.x - (x0 + x1) / 2) * k - size / 2, (d.z - (z0 + z1) / 2) * k - size / 2, size, size);
  }
}

export class DomPanel {
  constructor(arena, { store, recall, unlock, changed, toppleNow }) {
    this.arena = arena;
    this.store = store;
    this.changed = changed;
    this.values = {};
    this.open = false;
    this.category = arena.show.cat;
    this.lastIndex = -1;
    this.drawn = new Map(); // vignettes déjà calculées
    this.queue = [];
    this.tabs = $('show-cats');
    for (const c of CATEGORIES) this.tabs.append(button(c.id, c.name, () => { unlock(); this.showCategory(c.id); }));

    this.cards = SHOWS.map((show, i) => {
      const b = button(String(i), '', () => { unlock(); arena.choose(i); });
      const canvas = document.createElement('canvas');
      canvas.width = 228;
      canvas.height = 100;
      const name = document.createElement('strong');
      name.textContent = show.name;
      const count = document.createElement('small');
      b.append(canvas, name, count);
      $('show-pick').append(b);
      return { b, canvas, count, show, i };
    });

    const panel = $('domino-settings');
    this.groups = {};
    for (const s of SETTINGS) {
      const row = document.createElement('div');
      row.className = 'set';
      const label = document.createElement('span');
      label.textContent = s.label;
      const group = document.createElement('div');
      group.className = 'seg';
      group.id = `set-${s.id}`;
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', s.label);
      for (const [value, text] of s.options) group.append(button(value, text, () => { unlock(); this.set(s.id, value); }));
      row.append(label, group);
      panel.append(row);
      this.groups[s.id] = group;
    }
    const reset = button('reset', 'Revenir aux réglages d’origine', () => { for (const s of SETTINGS) this.set(s.id, s.initial); });
    reset.className = 'chip';
    panel.append(reset);

    $('topple').addEventListener('click', (e) => { unlock(); toppleNow(); e.currentTarget.blur(); });
    $('surprise').addEventListener('click', (e) => { unlock(); arena.surprise(); e.currentTarget.blur(); });
    $('domino-chain').addEventListener('click', (e) => { unlock(); arena.setChain(!arena.chain); e.currentTarget.blur(); });
    $('domino-tune').addEventListener('click', (e) => { unlock(); this.toggle(); e.currentTarget.blur(); });
    $('domino-camera').addEventListener('click', (e) => { unlock(); this.cycle('view', 1); e.currentTarget.blur(); });

    for (const s of SETTINGS) {
      const saved = recall(`dom.${s.id}`);
      this.set(s.id, s.options.some(([v]) => v === saved) ? saved : s.initial, false);
    }
    this.showCategory(this.category);
  }

  set(id, value, save = true) {
    const s = SETTINGS.find((x) => x.id === id);
    this.values[id] = value;
    s.apply(this.arena, value);
    pressed(this.groups[id], value);
    if (id === 'view') write('domino-camera', `Caméra : ${s.options.find(([v]) => v === value)[1]}`);
    if (save) {
      this.store(`dom.${id}`, value);
      this.changed(id);
    }
  }

  cycle(id, step) {
    const s = SETTINGS.find((x) => x.id === id);
    const values = s.options.map(([v]) => v);
    this.set(id, values[(values.indexOf(this.values[id]) + step + values.length) % values.length]);
  }

  toggle(open = !this.open) {
    this.open = open;
    document.body.classList.toggle('tuning', open);
    $('domino-tune').setAttribute('aria-pressed', String(open));
    write('domino-tune', open ? 'Fermer les réglages' : 'Réglages');
  }

  // Le bouton d'un réglage à proposer en premier à la manette.
  first() {
    return this.groups.decor.querySelector('[aria-pressed="true"]');
  }

  // La famille voisine : son premier spectacle s'affiche aussitôt.
  stepFamily(step) {
    const n = CATEGORIES.length, at = CATEGORIES.findIndex((c) => c.id === this.category);
    const id = CATEGORIES[(at + step + n) % n].id;
    this.showCategory(id);
    const first = this.cards.find((c) => c.show.cat === id);
    if (first) this.arena.choose(first.i);
    this.reveal();
  }

  // Le spectacle voisin, sans sortir de la famille affichée.
  stepShow(step) {
    const list = this.cards.filter((c) => c.show.cat === this.category);
    const at = list.findIndex((c) => c.i === this.arena.index);
    const next = at < 0 ? list[step > 0 ? 0 : list.length - 1] : list[(at + step + list.length) % list.length];
    if (!next) return;
    this.arena.choose(next.i);
    this.reveal();
  }

  // La vignette choisie reste en vue.
  reveal() {
    const card = this.cards[this.arena.index].b, bar = $('show-pick');
    bar.scrollLeft = card.offsetLeft - bar.offsetLeft - (bar.clientWidth - card.clientWidth) / 2;
  }

  showCategory(id) {
    this.category = id;
    pressed(this.tabs, id);
    for (const card of this.cards) card.b.hidden = card.show.cat !== id;
    this.queue = this.cards.filter((c) => c.show.cat === id);
    this.paintNext();
  }

  // Les vignettes se calculent une par une, pour ne pas figer l'image.
  paintNext() {
    if (this.painting) return;
    this.painting = true;
    const work = () => {
      let card;
      while ((card = this.queue.shift())) {
        const { show } = card;
        const key = show.random ? this.arena.seed : show.word ? this.arena.word : '';
        if (this.drawn.get(show.id) === key) continue;
        const layout = show.build(this.arena.word, this.arena.seed);
        drawPlan(card.canvas, layout);
        card.count.textContent = `${number(layout.d.length)} dominos`;
        this.drawn.set(show.id, key);
        setTimeout(work, 0);
        return;
      }
      this.painting = false;
    };
    setTimeout(work, 0);
  }

  // Met le pupitre à jour quand le spectacle ou son état changent.
  refresh(visible) {
    const arena = this.arena, state = arena.state;
    if (arena.index !== this.lastIndex) {
      this.lastIndex = arena.index;
      if (arena.show.cat !== this.category) this.showCategory(arena.show.cat);
      else this.showCategory(this.category);
      const card = this.cards[arena.index].b, bar = $('show-pick');
      bar.scrollLeft = card.offsetLeft - bar.offsetLeft - (bar.clientWidth - card.clientWidth) / 2;
    } else if (arena.show.random || arena.show.word) this.showCategory(this.category);
    for (const card of this.cards) card.b.setAttribute('aria-pressed', String(card.i === arena.index && !arena.custom));
    $('show-info').textContent = `${arena.show.info} ${number(arena.total)} dominos.`;
    $('total').textContent = number(arena.total);
    $('word').hidden = !arena.show.word || state === 'falling';
    write('topple', state === 'done' ? 'Relever les dominos' : state === 'rising' ? 'Relevage…' : 'Faire tomber');
    $('topple').hidden = state === 'falling';
    $('topple').disabled = state === 'rising';
    $('stop').hidden = state !== 'falling';
    $('domino-chain').setAttribute('aria-pressed', String(arena.chain));
    write('domino-chain', arena.chain ? 'Enchaînement activé' : 'Enchaîner les spectacles');
    document.body.classList.toggle('falling', visible && state === 'falling');
  }
}
