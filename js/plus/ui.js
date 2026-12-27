// Ce que les nouveautés posent à l'écran : les annonces, le tableau de bord d'un manège, le mini-jeu
// d'attente, la photo souvenir et la visite guidée. Rien ici ne touche au monde en 3D.

const el = (html) => {
  const box = document.createElement('template');
  box.innerHTML = html.trim();
  return box.content.firstElementChild;
};
const comma = (n) => n.toFixed(1).replace('.', ',');

export class Hud {
  constructor({ onOption, onFilm, onTourStop, onSavePhoto, onSaveFilm }) {
    Object.assign(this, { onOption });
    // La colonne des messages, en haut au milieu : la visite, puis la voix du moment.
    this.notes = el(`<div id="notes">
      <div id="tour" hidden><span></span><button type="button" class="chip">Arrêter la visite</button></div>
      <p id="say" role="status" hidden></p>
      <p id="catch" hidden></p>
    </div>`);
    // Le tableau de bord du manège, à droite.
    this.ride = el(`<aside id="ride-panel" hidden aria-label="Manège en cours">
      <h3></h3>
      <div class="stats"><span><b data-v="speed">0</b><small>km/h</small></span><span><b data-v="g">1,0</b><small>g</small></span><span><b data-v="h">0</b><small>m de haut</small></span></div>
      <p class="hud" hidden></p>
      <p class="tip" hidden></p>
      <div class="actions">
        <button type="button" class="chip" data-do="options" aria-pressed="false"><b class="key" data-key="view"></b><span>Réglages du manège</span></button>
        <button type="button" class="chip" data-do="film" aria-pressed="false">Filmer le tour</button>
      </div>
      <div class="options" hidden></div>
    </aside>`);
    this.game = el(`<div id="ride-game" hidden><p>Avant le départ : arrêtez le curseur dans le vert <b class="key k-a" data-key="a"></b></p><div class="bar"><i class="near"></i><i class="zone"></i><u></u></div></div>`);
    this.card = el(`<aside id="souvenir" hidden aria-label="Photo souvenir">
      <img alt="Votre photo pendant le manège">
      <h3></h3><p class="stars"></p><p class="detail"></p>
      <div class="actions"><button type="button" class="chip" data-do="photo">Enregistrer la photo</button><button type="button" class="chip" data-do="film">Enregistrer le film</button><button type="button" class="chip" data-do="close">Fermer</button></div>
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
    this.optionsBox = q(this.ride, '.options');
    this.optionsButton = q(this.ride, '[data-do="options"]');
    this.filmButton = q(this.ride, '[data-do="film"]');
    this.optionsButton.addEventListener('click', (e) => { e.currentTarget.blur(); this.toggleOptions(); });
    this.filmButton.addEventListener('click', (e) => { e.currentTarget.blur(); onFilm(); });
    this.card.addEventListener('click', (e) => {
      const what = e.target.closest('button')?.dataset.do;
      if (what === 'photo') onSavePhoto(this.shown);
      if (what === 'film') onSaveFilm();
      if (what === 'close') this.closeCard();
    });
    this.sayLeft = 0;
    this.cardLeft = 0;
    this.open = false;
    this.who = null;
    this.key = '';
    this.shown = null;
    this.canSave = false;
    this.film = false; // un film attend d'être enregistré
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
  // « state » : { guest, state (mesures), filming }, ou rien quand personne n'est à bord.
  showRide(info) {
    this.ride.hidden = !info;
    if (!info) {
      this.who = null;
      this.open = false;
      this.optionsBox.hidden = true;
      this.key = '';
      return;
    }
    const { guest, stats, filming, canFilm } = info;
    const base = guest.base;
    this.who = guest;
    this.ride.querySelector('h3').textContent = guest.riding.name ?? base.name;
    const set = (name, value) => {
      const b = this.ride.querySelector(`[data-v="${name}"]`);
      if (b.textContent !== value) b.textContent = value;
    };
    this.ride.querySelector('.stats').hidden = !stats;
    if (stats) {
      set('speed', String(Math.round(stats.speed * 3.6)));
      set('g', comma(stats.g));
      set('h', String(Math.round(stats.h)));
    }
    const line = (cls, text) => {
      const p = this.ride.querySelector(cls);
      p.hidden = !text;
      if (text && p.textContent !== text) p.textContent = text;
    };
    line('.hud', base.hud?.() ?? '');
    // Le conseil ne reste que les premières secondes.
    const stars = stats?.sky && base.options?.find((o) => o.id === 'etoiles')?.at === 0;
    line('.tip', !stats || stats.t < 12 ? base.tip ?? (stars ? 'Des étoiles flottent autour de vous : gardez-en une au centre de l’écran.' : '') : stars && stats.sky.caught ? `Étoiles attrapées : ${stats.sky.caught}` : '');
    this.filmButton.hidden = !canFilm || Boolean(base.rest);
    this.filmButton.textContent = filming ? 'Arrêter le film' : 'Filmer le tour';
    this.filmButton.setAttribute('aria-pressed', String(Boolean(filming)));
    this.optionsButton.hidden = !this.list(guest).length && !canFilm;
    this.ride.classList.toggle('filming', Boolean(filming));
    this.drawOptions();
  }

  // Les réglages du manège, avec sa taille s'il en a une.
  list(guest) {
    const size = guest.riding?.size;
    const rows = size ? [{ title: size.title, names: size.names, at: size.at, size: true }] : [];
    return [...rows, ...(guest.base.rest ? [] : guest.base.options ?? [])];
  }

  toggleOptions(on = !this.open) {
    this.open = Boolean(on) && Boolean(this.who);
    this.key = '';
    this.optionsBox.hidden = !this.open;
    this.optionsButton.setAttribute('aria-pressed', String(this.open));
    this.drawOptions();
  }

  drawOptions() {
    if (!this.open || !this.who) return;
    const rows = this.list(this.who);
    const key = `${this.who.base.id}|${rows.map((o) => `${o.id ?? 'size'}:${o.at}`).join()}`;
    if (key === this.key) return;
    this.key = key;
    // On garde les mêmes boutons d'une valeur à l'autre : la surbrillance ne saute pas.
    while (this.optionsBox.children.length > rows.length) this.optionsBox.lastChild.remove();
    rows.forEach((option, i) => {
      let b = this.optionsBox.children[i];
      if (!b) {
        b = el('<button type="button" class="option"><small></small><span></span></button>');
        b.addEventListener('click', () => {
          b.blur();
          const now = this.list(this.who)[i];
          if (now) this.onOption(this.who, now);
        });
        this.optionsBox.append(b);
      }
      b.querySelector('small').textContent = option.title;
      b.querySelector('span').textContent = option.names[option.at];
    });
  }

  // ---------- Le mini-jeu d'attente ----------
  showGame(game) {
    this.game.hidden = !game;
    if (!game) return;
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
    this.card.querySelector('[data-do="film"]').hidden = !this.film || !this.canSave;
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
