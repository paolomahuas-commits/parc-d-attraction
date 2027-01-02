// Ce que les nouveautés posent à l'écran : les annonces, le tableau de bord d'un manège, le mini-jeu
// d'attente, la photo souvenir et la visite guidée. Rien ici ne touche au monde en 3D.

import { showWait } from './bord.js';

const el = (html) => {
  const box = document.createElement('template');
  box.innerHTML = html.trim();
  return box.content.firstElementChild;
};
const comma = (n) => n.toFixed(1).replace('.', ',');

export class Hud {
  constructor({ onTourStop, onSavePhoto }) {
    // La colonne des messages, en haut au milieu : la visite, puis la voix du moment.
    this.notes = el(`<div id="notes">
      <div id="tour" hidden><span></span><button type="button" class="chip">Arrêter la visite</button></div>
      <p id="say" role="status" hidden></p>
      <p id="catch" hidden></p>
    </div>`);
    // Pendant un manège, seul le score d’un jeu à bord s’affiche, en pastille.
    this.ride = el('<aside id="ride-panel" hidden aria-label="Score du manège"><p class="hud"></p></aside>');
    this.game = el(`<div id="ride-game" hidden><p>Avant le départ : arrêtez le curseur dans le vert <b class="key k-a" data-key="a"></b></p><div class="bar"><i class="near"></i><i class="zone"></i><u></u></div></div>`);
    this.card = el(`<aside id="souvenir" hidden aria-label="Photo souvenir">
      <img alt="Votre photo pendant le manège">
      <h3></h3><p class="stars"></p><p class="detail"></p>
      <div class="actions"><button type="button" class="chip" data-do="photo">Enregistrer la photo</button><button type="button" class="chip" data-do="close">Fermer</button></div>
    </aside>`);
    this.albumBox = el(`<div id="album" hidden role="dialog" aria-label="Mes photos"><div class="feuille">
      <header><h2>Mes photos</h2><button type="button" class="chip" data-do="close">Fermer</button></header>
      <p class="aide"></p><div class="grid"></div>
    </div></div>`);
    document.body.append(this.notes, this.ride, this.game, this.card, this.albumBox);
    this.albumBox.querySelector('[data-do="close"]').addEventListener('click', () => this.closeAlbum());

    const q = (root, s) => root.querySelector(s);
    this.tourText = q(this.notes, '#tour span');
    q(this.notes, '#tour button').addEventListener('click', (e) => { e.currentTarget.blur(); onTourStop(); });
    this.card.addEventListener('click', (e) => {
      const what = e.target.closest('button')?.dataset.do;
      if (what === 'photo') onSavePhoto(this.shown);
      if (what === 'close') this.closeCard();
    });
    this.sayLeft = 0;
    this.cardLeft = 0;
    this.who = null;
    this.shown = null;
    this.canSave = false;
  }

  // ---------- Les messages ----------
  say(text) {
    const p = this.notes.querySelector('#say');
    p.textContent = text;
    p.hidden = false;
    this.sayLeft = Math.min(7, 2.6 + text.length / 28);
  }
  hush() {
    this.sayLeft = 0;
    this.notes.querySelector('#say').hidden = true;
  }
  catch_(text) {
    const p = this.notes.querySelector('#catch');
    p.hidden = !text;
    if (text && p.textContent !== text) p.textContent = text;
  }
  tour(text) {
    const box = this.notes.querySelector('#tour');
    box.hidden = !text;
    if (text && this.tourText.textContent !== text) this.tourText.textContent = text;
  }

  // À deux sur un écran partagé, le panneau et la photo restent sur la moitié de leur joueur.
  anchor(el, rect, side) {
    const s = el.style;
    if (!rect) return void (s.left = s.right = s.top = s.maxHeight = '');
    s.left = side === 'left' ? `${rect.x + 14}px` : 'auto';
    s.right = side === 'right' ? `${window.innerWidth - rect.x - rect.w + 14}px` : 'auto';
    s.top = `${rect.y + (rect.y ? 12 : 66)}px`;
    s.maxHeight = side === 'right' ? `${Math.max(150, rect.h - 180)}px` : '';
  }

  // ---------- Le manège ----------
  showRide(info) {
    this.who = info?.guest ?? null;
    const text = info?.guest.base.hud?.() ?? '';
    this.ride.hidden = !text;
    const p = this.ride.querySelector('.hud');
    if (text && p.textContent !== text) p.textContent = text;
  }

  // ---------- Le mini-jeu d'attente ----------
  showGame(game) {
    this.game.hidden = !game;
    if (!game) return;
    showWait(this.game, game);
    if (game.kind === 'marteau') return void (this.game.querySelector('.zone').style.cssText = `left:0;width:${game.pos * 100}%`, this.game.querySelector('.near').style.width = '0', this.game.querySelector('u').style.left = `${game.pos * 100}%`);
    const zone = this.game.querySelector('.zone'), near = this.game.querySelector('.near');
    zone.style.left = `${(game.zone - game.width / 2) * 100}%`;
    zone.style.width = `${game.width * 100}%`;
    near.style.left = `${(game.zone - game.width) * 100}%`;
    near.style.width = `${game.width * 200}%`;
    this.game.querySelector('u').style.left = `${game.pos * 100}%`;
  }

  // ---------- La photo souvenir ----------
  souvenir(data) {
    this.shown = data;
    const img = this.card.querySelector('img');
    img.hidden = !data.photo?.url;
    if (data.photo?.url) img.src = data.photo.url;
    this.card.querySelector('h3').textContent = data.name;
    this.card.querySelector('.stars').textContent = data.stars ? `${'★'.repeat(data.stars)}${'☆'.repeat(5 - data.stars)}  ${data.score} / 100${data.record ? ' · record !' : ''}` : '';
    this.card.querySelector('.detail').textContent = data.speed === undefined ? '' : `${data.speed} km/h · ${comma(data.g)} g · ${data.height} m`;
    this.card.querySelector('[data-do="photo"]').hidden = !data.photo?.url || !this.canSave;
    this.card.hidden = false;
    this.cardLeft = 12;
  }
  closeCard() {
    this.card.hidden = true;
    this.cardLeft = 0;
  }
  get cardOpen() { return !this.card.hidden; }

  // ---------- L'album ----------
  get albumOpen() { return !this.albumBox.hidden; }
  openAlbum(souvenirs, tell) {
    const grid = this.albumBox.querySelector('.grid');
    grid.textContent = '';
    this.albumBox.querySelector('.aide').textContent = souvenirs.album.length
      ? `Vos ${souvenirs.album.length} dernières photos, gardées sur cet appareil.`
      : 'Faites un tour de manège : votre photo arrivera ici.';
    for (const photo of souvenirs.album) {
      const item = el('<figure><img alt=""><figcaption><strong></strong><span></span></figcaption><button type="button" class="chip">Enregistrer</button></figure>');
      item.querySelector('img').src = photo.url;
      item.querySelector('img').alt = `Photo : ${photo.name}`;
      item.querySelector('strong').textContent = photo.name;
      item.querySelector('span').textContent = `${photo.stars ? `${'★'.repeat(photo.stars)} ` : ''}${photo.date}`;
      const save = item.querySelector('button');
      save.hidden = !this.canSave;
      save.addEventListener('click', () => { save.blur(); souvenirs.download(`photo-${photo.name}`, 'jpg', photo.url).then(tell); });
      grid.append(item);
    }
    this.albumBox.hidden = false;
  }
  closeAlbum() {
    this.albumBox.hidden = true;
    this.onAlbumClose?.();
  }

  update(dt) {
    if (this.sayLeft > 0 && (this.sayLeft -= dt) <= 0) this.notes.querySelector('#say').hidden = true;
    // La carte reste tant qu'on la survole.
    if (this.cardLeft > 0 && !this.card.matches(':hover') && (this.cardLeft -= dt) <= 0) this.card.hidden = true;
  }
}
