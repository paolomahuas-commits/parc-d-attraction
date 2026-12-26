// L'accueil : le logo animé et son jingle (105), les billets qui s'animent (128), le billet surprise (129),
// la bande-annonce quand personne ne joue (102), la première arrivée (101) et la présentation du parc (150).
import { reducedMotion } from '../core.js';
import { sound } from '../audio.js';
import { el, pick } from './outils.js';
import { logoSvg } from './identite.js';
import { t } from './langue.js';

const IDLE = 60; // secondes sans rien toucher avant la bande-annonce

// Un petit dessin animé par billet : il ne bouge que sous le doigt, la souris ou la manette.
const ICONS = {
  coaster: '<path d="M2 30 C14 30 14 6 26 6 S38 30 50 22 S60 10 62 12" class="trait"/><g class="wagon"><rect x="-7" y="-9" width="14" height="8" rx="3" fill="#ff4f8b"/><circle cx="-4" r="2.4"/><circle cx="4" r="2.4"/></g>',
  balade: '<g class="bateau"><path d="M14 22 H50 L44 31 H20 Z" fill="#8a5a2a"/><path d="M32 4 V22 M32 6 L46 18 H32" fill="#fff7ef" stroke="#1d2150" stroke-width="1.6"/></g><path d="M2 33 q8 -5 16 0 t16 0 t16 0 t16 0" class="trait vague"/>',
  walk: '<g class="marcheur"><circle cx="32" cy="7" r="5" fill="#f2b98f"/><path d="M32 12 V24" class="trait"/><path d="M32 24 L25 34" class="trait jambe a"/><path d="M32 24 L39 34" class="trait jambe b"/><path d="M24 17 L32 14 L40 19" class="trait"/></g>',
  pistes: '<path d="M2 32 Q14 14 24 30 T44 26 T62 30" class="trait"/><g class="planche"><circle cx="0" cy="-12" r="4" fill="#ff4f8b"/><rect x="-8" y="-5" width="16" height="3" rx="1.5"/></g>',
  stands: '<circle cx="46" cy="18" r="13" fill="#fff7ef" stroke="#e2475f" stroke-width="5"/><circle cx="46" cy="18" r="4" fill="#e2475f"/><circle class="balle" cx="8" cy="30" r="5" fill="#ffc531"/>',
  domino: [0, 1, 2, 3, 4].map((i) => `<rect class="domino" style="--i:${i}" x="${8 + i * 11}" y="10" width="5" height="24" rx="1.5" fill="${['#e2475f', '#ffb52e', '#2fbf6a', '#3f7fd8', '#8b4fc4'][i]}"/>`).join(''),
};

const PICTURES = [
  ['01', 'La fête au bord de la place'], ['02', 'Les grandes roues'], ['03', 'Le lagon et son île'],
  ['04', 'La parade'], ['05', 'Les lieux secrets'], ['06', 'Le spectacle de clôture'],
];

export class Accueil {
  constructor(fete) {
    this.fete = fete;
    this.idle = 0;
    this.open = false;
    const header = document.querySelector('#menu .marquee header');
    if (header) {
      const logo = el(`<div class="logo">${logoSvg(64)}</div>`);
      header.querySelector('h1').before(logo);
    }
    for (const ticket of document.querySelectorAll('#menu .ticket')) {
      const art = ICONS[ticket.dataset.go];
      if (art) ticket.querySelector('.main').append(el(`<svg class="vignette" data-art="${ticket.dataset.go}" viewBox="0 0 64 36" aria-hidden="true">${art}</svg>`));
    }
    const row = document.querySelector('#menu .marquee .row');
    const surprise = el('<button type="button" class="chip surprise">Billet surprise</button>');
    surprise.addEventListener('click', () => { surprise.blur(); sound.unlock(); this.surprise(); });
    const more = el('<button type="button" class="chip">Au programme</button>');
    more.addEventListener('click', () => { more.blur(); sound.unlock(); this.fete.hub(); });
    row?.append(surprise, more);

    const wake = () => {
      this.idle = 0;
      if (!this.rang && fete.game.app.mode === 'menu') {
        this.rang = true;
        sound.unlock();
        this.jingle();
      }
    };
    for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, wake, true);
    for (const type of ['pointermove', 'wheel', 'touchstart']) window.addEventListener(type, () => (this.idle = 0), { passive: true, capture: true });

    this.box = el(`<div id="presentation" hidden role="dialog" aria-modal="true"><div class="feuille">
      <header><h2>Parc Tourbillon</h2><button type="button" class="chip" data-close>Fermer</button></header>
      <p>Un parc d’attractions à parcourir à pied, en manège ou en bateau, seul ou à deux, à la manette, au clavier ou au doigt.</p>
      <div class="corps"></div>
    </div></div>`);
    document.body.append(this.box);
    this.box.querySelector('[data-close]').addEventListener('click', () => this.close());
  }

  // Cinq notes et un roulement : la signature sonore du parc.
  jingle() {
    [0, 4, 7, 9, 12].forEach((n, i) => sound.note(n, i === 4 ? 0.16 : 0.1, 0.05 + i * 0.13 + (i === 4 ? 0.08 : 0)));
  }

  modeChanged(mode, from) {
    this.idle = 0;
    const { game } = this.fete;
    if (mode === 'walk' && from === 'menu' && !game.recall('arrivee') && !game.walk.course && !reducedMotion) {
      game.store('arrivee', '1');
      game.wait(60, () => { if (game.app.mode === 'walk' && !game.walk.course) this.fete.cine.arrive(); });
    }
  }

  surprise() {
    const { game } = this.fete;
    const activities = [
      () => { const i = Math.floor(Math.random() * game.rides.length); game.app.ride = i; game.setMode('coaster'); game.toast(`Billet surprise : ${game.rides[i].name} !`); },
      () => { const i = Math.floor(Math.random() * game.rivers.length); game.app.river = i; game.setMode('balade'); game.toast(`Billet surprise : une balade en bateau, « ${game.rivers[i].name} » !`); },
      () => { game.stands.index = Math.floor(Math.random() * 10); game.setMode('stands'); game.toast('Billet surprise : un stand de la fête !'); },
      () => { game.setMode('domino'); game.arena.choose(Math.floor(Math.random() * 10)); game.toast('Billet surprise : les dominos !'); },
    ];
    const rides = () => {
      const places = game.plus.carte.places.filter((p) => p.ride);
      const place = pick(places);
      game.setMode('walk');
      game.plus.travel(place);
      game.toast(`Billet surprise : ${place.name}. Entrez dans le rond doré !`);
    };
    sound.star();
    pick([...activities, rides, rides, rides])();
  }

  presentation() {
    this.fete.screen.close();
    const body = this.box.querySelector('.corps');
    if (!body.childElementCount) {
      const video = el('<video controls muted playsinline preload="metadata" poster="presentation/01.jpg" src="presentation/bande.webm" aria-label="Vidéo du jeu"></video>');
      video.addEventListener('error', () => video.remove());
      body.append(video);
      for (const [file, caption] of PICTURES) {
        const figure = el('<figure><img alt="" loading="lazy"><figcaption></figcaption></figure>');
        const img = figure.querySelector('img');
        img.src = `presentation/${file}.jpg`;
        img.alt = caption;
        img.addEventListener('error', () => figure.remove());
        figure.querySelector('figcaption').textContent = t(caption);
        body.append(figure);
      }
    }
    this.box.hidden = false;
    this.open = true;
    this.fete.focusScreen();
  }
  close() {
    this.box.hidden = true;
    this.open = false;
    this.box.querySelector('video')?.pause();
    this.fete.game.focus.reset();
  }

  update(dt) {
    const { game, cine } = this.fete;
    if (game.app.mode !== 'menu' || this.fete.busy || game.settingsOpen() || reducedMotion || document.hidden) {
      this.idle = 0;
      return;
    }
    this.idle += dt;
    if (this.idle > IDLE) {
      this.idle = 0;
      cine.trailer();
    }
  }
}
