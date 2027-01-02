// Le journal de ce que l'on a accompli (249), le rappel discret de pause (250) et le relais de la manette (247).
import { sound } from './audio.js';
import { quartierAt, QUARTIERS } from './layout.js';
import { profiles, currentName } from './profil.js';
import { comfort } from './confort.js';

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const chip = (text, run, className = 'chip') => {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', () => { sound.unlock(); run(); });
  return b;
};
const dialog = (id, label) => {
  const node = el('div', 'voile');
  node.id = id;
  node.hidden = true;
  node.setAttribute('role', 'dialog');
  node.setAttribute('aria-modal', 'true');
  node.setAttribute('aria-label', label);
  const panel = el('div', 'panel');
  node.append(panel);
  document.body.append(node);
  return { node, panel };
};

const EMPTY = { time: 0, walked: 0, tricks: 0, best: 0, combo: 0, voyages: {}, balades: {}, dominos: {}, manèges: {}, stands: {}, goûters: {}, quartiers: {}, véhicules: {}, amis: 0, since: null };

export class Carnet {
  // « api » : { store, recall, focus, padActive, players, name (du véhicule), toast }
  constructor(api) {
    this.api = api;
    let saved = null;
    try { saved = JSON.parse(api.recall('journal')); } catch { /* journal vierge */ }
    this.data = { ...structuredClone(EMPTY), ...saved };
    this.data.since ??= new Date().toISOString().slice(0, 10);
    this.session = 0; // secondes jouées depuis la dernière pause
    this.asked = 0;
    this.away = null;
    this.saveWait = 10;
    this.last = new Map();
    Object.assign(this, { view: dialog('journal', 'Journal'), relay: dialog('relais', 'Passer la manette') });
    this.holder = currentName();
    this.turns = {}; // points marqués par chacun, pendant cette séance
    this.mark = 0;

    this.pause = el('div');
    this.pause.id = 'pause-rappel';
    this.pause.hidden = true;
    this.pause.setAttribute('role', 'status');
    this.pauseText = el('span');
    this.pause.append(this.pauseText, chip('D’accord', () => (this.pause.hidden = true)));
    document.body.append(this.pause);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.away = Date.now();
        this.save();
      } else if (this.away && Date.now() - this.away > 5 * 60000) {
        // Cinq minutes ailleurs : la pause est faite.
        this.session = this.asked = 0;
        this.pause.hidden = true;
      }
    });
    window.addEventListener('pagehide', () => this.save());
  }

  save() { this.api.store('journal', JSON.stringify(this.data)); }

  // « manèges », « Le Carrousel » : une fois de plus.
  note(kind, name) {
    if (!name) return;
    this.data[kind][name] = (this.data[kind][name] ?? 0) + 1;
    this.onNote?.(kind, name);
    this.save();
  }

  friend() {
    this.data.amis++;
    this.save();
  }

  trick(combo, won) {
    this.data.tricks++;
    this.data.best = Math.max(this.data.best, won);
    this.data.combo = Math.max(this.data.combo, combo);
  }

  // À chaque image : le temps, la distance, les quartiers visités.
  update(dt, { playing, walking }) {
    if (playing && !document.hidden) {
      this.data.time += dt;
      this.session += dt;
    }
    if (walking) {
      for (const p of this.api.players) {
        const w = p.walk, was = this.last.get(p), moved = was ? Math.hypot(w.pos.x - was.x, w.pos.z - was.z) : 0;
        this.last.set(p, { x: w.pos.x, z: w.pos.z });
        if (!moved || moved > 1.5 || p.guest.riding || w.course) continue;
        this.data.walked += moved;
        this.data.véhicules[w.hero.id] = 1;
        const q = quartierAt(w.pos.x, w.pos.z);
        if (q) this.data.quartiers[q.id] = 1;
      }
    }
    if ((this.saveWait -= dt) <= 0) {
      this.saveWait = 10;
      this.save();
    }
    const minutes = comfort.level === 'enfant' && comfort.pause ? Math.min(30, comfort.pause) : comfort.pause;
    if (minutes && this.session >= minutes * 60 * (this.asked + 1)) {
      this.asked++;
      this.pauseText.textContent = `Vous jouez depuis ${Math.round(this.session / 60)} minutes. Une petite pause ?`;
      this.pause.hidden = false;
      this.shown = 0;
    }
    if (!this.pause.hidden && (this.shown += dt) > 20) this.pause.hidden = true;
  }

  // ---------- Le journal ----------
  get isOpen() { return !this.view.node.hidden || !this.relay.node.hidden; }
  get paused() { return !this.relay.node.hidden; }
  get selector() { return this.relay.node.hidden ? '#journal button' : '#relais button'; }

  focusOpen() {
    this.api.focus.reset();
    if (this.api.padActive()) this.api.focus.show();
  }

  open() {
    const { node, panel } = this.view, d = this.data;
    panel.textContent = '';
    panel.append(el('h2', '', 'Votre journal'));
    const line = (label, value) => {
      const row = el('div', 'line');
      row.append(el('span', '', label), el('b', '', value));
      panel.append(row);
    };
    const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const list = (title, o, none) => {
      const names = Object.entries(o).sort((a, b) => b[1] - a[1]);
      line(title, String(total(o)));
      panel.append(el('p', 'note', names.length ? names.map(([n, k]) => (k > 1 ? `${n} (${k})` : n)).join(' · ') : none));
    };
    const h = Math.floor(d.time / 3600), m = Math.floor((d.time % 3600) / 60);
    line('Temps passé au parc', h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`);
    line('Distance parcourue', d.walked >= 1000 ? `${(d.walked / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(d.walked)} m`);
    line('Quartiers visités', `${Object.keys(d.quartiers).length} / ${QUARTIERS.length}`);
    line('Véhicules essayés', `${Object.keys(d.véhicules).length} / 10`);
    line('Figures et exploits', String(d.tricks));
    line('Meilleur coup', `${d.best} points (série de ${d.combo})`);
    list('Grands voyages terminés', d.voyages, 'Aucun voyage terminé pour le moment.');
    list('Balades en bateau', d.balades, 'Aucune balade pour le moment.');
    list('Tours de manège', d.manèges, 'Aucun manège pour le moment.');
    list('Parties aux stands', d.stands, 'Aucun stand pour le moment.');
    list('Friandises goûtées', d.goûters, 'Aucune friandise pour le moment.');
    list('Spectacles de dominos', d.dominos, 'Aucun spectacle pour le moment.');
    line('Amis appelés', String(d.amis));
    const turns = Object.entries(this.scores());
    if (turns.length > 1) panel.append(el('p', 'note', `Relais de cette séance : ${turns.map(([n, s]) => `${n}, ${s} points`).join(' · ')}`));
    panel.append(el('p', 'note', `Journal tenu depuis le ${d.since.split('-').reverse().join('/')}.`));
    const row = el('div', 'row center');
    if (this.livre) row.append(chip('Lire mon journal en images', () => this.livre(), 'chip big'));
    row.append(chip('Fermer', () => this.close(), 'chip big'));
    panel.append(row);
    node.hidden = false;
    panel.scrollTop = 0;
    this.focusOpen();
  }

  close() {
    this.view.node.hidden = true;
    if (this.paused) return this.resume(this.holder);
    this.api.focus.reset();
  }

  // ---------- Le relais : la partie attend, rien n'est perdu ----------
  get points() { return this.api.players[0].walk.score; }

  scores() {
    const all = { ...this.turns };
    const gained = this.points - this.mark;
    if (gained || Object.keys(all).length) all[this.holder] = (all[this.holder] ?? 0) + gained;
    return all;
  }

  handOver(lost = false) {
    const { node, panel } = this.relay;
    panel.textContent = '';
    panel.append(el('h2', '', lost ? 'Manette déconnectée' : 'Passez la manette'));
    panel.append(el('p', 'note', lost
      ? 'La partie est en pause, rien n’est perdu. Rebranchez la manette, ou prenez-en une autre, puis appuyez sur son bouton principal.'
      : 'La partie est en pause, rien n’est perdu. Qui joue maintenant ?'));
    const names = [...new Set([...profiles().map((p) => p.name), 'Un ami', this.holder])];
    const row = el('div', 'row center wrap');
    for (const name of names) row.append(chip(name, () => this.resume(name), name === this.holder ? 'chip on' : 'chip'));
    panel.append(row);
    node.hidden = false;
    this.focusOpen();
  }

  resume(name) {
    const gained = this.points - this.mark;
    this.turns[this.holder] = (this.turns[this.holder] ?? 0) + gained;
    this.mark = this.points;
    const changed = name !== this.holder;
    this.holder = name;
    this.relay.node.hidden = true;
    this.api.focus.reset();
    if (changed) this.api.toast(`Au tour de : ${name}. La partie continue là où elle en était.`);
  }
}
