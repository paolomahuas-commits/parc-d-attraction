// « Ma partie » : sauvegarde (273), statistiques avec accord (274, 291), avis (275), nouveautés (276),
// version (277), signalement (288), remise à zéro (289), contrôle parental (290) et diagnostic (299).
import { VERSION, DATE, NEWS } from './version.js';
import { mesures, appareil } from './mesures.js';
import { scope, profiles, currentName } from './profil.js';
import { sound } from './audio.js';

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage fermé */ } };
// Après une remise à zéro ou une reprise, plus rien ne doit réécrire l'ancienne partie avant le rechargement.
const freeze = () => { Storage.prototype.setItem = () => {}; };

// ---------- Le contrôle parental : il vaut pour tout l'appareil, quel que soit le profil ----------
let parental = read('parc.parental') ?? { pin: '', minutes: 0, share: true };
export const sharingAllowed = () => parental.share !== false;

// Les réglages et les souvenirs du profil en cours, sous des noms sans profil : ils se reprennent partout.
function entries() {
  const out = {};
  const others = profiles().map((p) => p.id).filter(Boolean);
  try {
    for (const key of Object.keys(localStorage)) {
      const m = /^parc([.-])(.*)$/.exec(key);
      if (!m || ['profils', 'profil', 'parental', 'temps'].includes(m[2])) continue;
      let name = m[2];
      if (scope) {
        if (!name.startsWith(scope)) continue;
        name = name.slice(scope.length);
      } else if (others.some((id) => name.startsWith(`${id}.`))) continue;
      out[m[1] + name] = localStorage.getItem(key);
    }
  } catch { /* stockage fermé */ }
  return out;
}
const fullKey = (short) => `parc${short[0]}${scope}${short.slice(1)}`;
// Les photos pèsent lourd : elles restent sur l'appareil.
const light = (all) => Object.fromEntries(Object.entries(all).filter(([k, v]) => !k.endsWith('envie-photos') && v.length < 60000));

export class Compte {
  // « api » : { show, close, toast, renderer, journal, download, padScreen, saisons, store, recall, app, lock }
  constructor(api) {
    this.api = api;
    this.cloud = undefined;
    this.today = new Date().toLocaleDateString('fr-CA');
    const t = read('parc.temps');
    this.played = t?.day === this.today ? t.s : 0;
    this.saveWait = 10;
    this.extraMinutes = 0;
    this.buildLock();
    document.body.classList.toggle('no-share', !sharingAllowed());
  }

  // La base en ligne n'existe que dans Claude, pour une personne connectée.
  async online() {
    if (this.cloud !== undefined) return this.cloud;
    this.cloud = null;
    if (!window.claude?.use) return null;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && user ? await user.id() : null;
      if (id) this.cloud = { db, id };
    } catch { /* pas de sauvegarde en ligne ici */ }
    return this.cloud;
  }

  show(title, text, items = [], extra = null) {
    this.api.show({ title, text, items, extra, keep: true });
  }
  back(label = 'Retour', run = () => this.home()) { return { label, run }; }

  // ---------- Le sommaire ----------
  home() {
    this.show('Ma partie', `Parc Tourbillon, version ${VERSION} du ${DATE}. Profil : ${currentName()}.`, [
      { label: 'Sauvegarde', sub: 'Retrouver sa partie ailleurs', run: () => this.backup() },
      { label: 'Donner mon avis', sub: 'Dire ce qui plaît ou déplaît', run: () => this.feedback() },
      { label: 'Signaler un problème', sub: 'Avec la situation de jeu', run: () => this.report() },
      { label: 'Les boutons', sub: 'Les mêmes dans tous les modes', run: () => this.buttons() },
      { label: 'Nouveautés', sub: `Version ${VERSION}`, run: () => this.news(true) },
      { label: 'Saisons', sub: this.api.saisons.title(), run: () => this.seasons() },
      { label: 'Confidentialité', sub: 'Vos données et vos statistiques', run: () => this.privacy() },
      { label: 'Contrôle parental', sub: parental.pin ? 'Activé' : 'Durée de jeu et partage', run: () => this.parents() },
      { label: 'Diagnostic', sub: 'Fluidité, chargement, blocages', run: () => this.diagnostic() },
      { label: 'Effacer ma partie', sub: 'Repartir de zéro', run: () => this.reset() },
    ]);
  }

  // 268. La même intention, le même bouton, quel que soit le jeu.
  buttons() {
    const list = el('dl', 'nouveautes');
    for (const [name, use] of [
      ['A (ou Croix)', 'Faire : valider, sauter, monter, lancer, attraper.'],
      ['B (ou Rond)', 'Revenir : fermer un écran, descendre d’un manège, quitter un jeu.'],
      ['Menu', 'Les réglages, partout.'],
      ['Affichage (View)', 'Les réglages de ce que l’on est en train de faire.'],
      ['Gâchettes', 'La vitesse : manèges, voyages et barques. À pied ou en véhicule, courir et freiner.'],
      ['Tranches (LB et RB)', 'Passer au suivant : caméra, stand, taille du manège. RB maintenu à pied : les gestes.'],
      ['Stick droit', 'Regarder autour de soi.'],
    ]) list.append(el('dt', '', name), el('dd', '', use));
    this.show('Les boutons', 'Au clavier, la touche de chaque action est écrite à côté.', [this.back()], list);
  }

  // ---------- 276. Les nouveautés ----------
  news(fromMenu = false) {
    const list = el('dl', 'nouveautes');
    for (const [name, text] of NEWS) list.append(el('dt', '', name), el('dd', '', text));
    this.show(`Nouveautés de la version ${VERSION}`, '', [fromMenu ? this.back() : { label: 'C’est parti', run: () => this.api.close() }], list);
  }
  // Au démarrage : seulement pour qui a déjà joué à une version précédente.
  announce() {
    const seen = read('parc.version');
    write('parc.version', VERSION);
    if (seen !== VERSION && (this.api.journal()?.time ?? 0) > 60) this.news();
  }

  // ---------- 286. Les saisons ----------
  seasons() {
    const s = this.api.saisons;
    const list = el('dl', 'nouveautes');
    for (const item of s.calendar()) list.append(el('dt', '', `${item.name} · ${item.when}`), el('dd', '', item.text));
    this.show('Les saisons du parc', s.announce(), [
      ...s.choices().map(([id, name]) => ({ label: name, pressed: s.wanted === id, run: () => { s.set(id); this.seasons(); } })),
      this.back(),
    ], list);
  }

  // ---------- 273. La sauvegarde ----------
  async backup() {
    const items = [
      { label: 'Télécharger un fichier', sub: 'Vos réglages et vos records', run: () => this.toFile() },
      { label: 'Reprendre un fichier', sub: 'Remplace la partie en cours', run: () => this.fromFile() },
      this.back(),
    ];
    const open = (text) => this.show('Sauvegarde', text, items);
    if (!sharingAllowed()) return this.show('Sauvegarde', 'Le contrôle parental a désactivé le partage et la sauvegarde hors de l’appareil.', [this.back()]);
    open('Les photos restent sur l’appareil. Recherche d’une sauvegarde en ligne…');
    const cloud = await this.online();
    if (!cloud) return open('Les photos restent sur l’appareil. La sauvegarde en ligne n’est pas disponible ici : utilisez un fichier.');
    const doc = cloud.db.doc(`data/users/${cloud.id}/partie`);
    let saved = null;
    try {
      const snap = await doc.get();
      saved = snap.exists ? snap.data() : null;
    } catch { return open('La sauvegarde en ligne ne répond pas. Vous pouvez utiliser un fichier.'); }
    items.unshift(
      {
        label: 'Sauvegarder en ligne', sub: 'Visible de vous seul', run: async () => {
          try {
            await doc.set({ date: new Date().toISOString(), version: VERSION, cles: light(entries()) });
            this.api.toast('Partie sauvegardée en ligne.');
            this.backup();
          } catch { this.api.toast('La sauvegarde n’a pas pu être écrite.'); }
        },
      },
      ...(saved ? [{ label: 'Reprendre la sauvegarde', sub: `du ${new Date(saved.date).toLocaleString('fr-FR')}`, run: () => this.confirmRestore(saved.cles) }] : []),
    );
    open(saved ? 'Une sauvegarde en ligne existe. Elle n’est lue et remplacée qu’à votre demande.' : 'Aucune sauvegarde en ligne pour le moment. Rien n’est envoyé sans votre accord.');
  }
  toFile() {
    const blob = new Blob([JSON.stringify({ jeu: 'parc-tourbillon', version: VERSION, cles: light(entries()) })], { type: 'application/json' });
    this.api.download('sauvegarde-parc-tourbillon', 'json', blob).then((text) => this.api.toast(text));
  }
  fromFile() {
    const input = el('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', async () => {
      try {
        const data = JSON.parse(await input.files[0].text());
        if (data.jeu !== 'parc-tourbillon' || typeof data.cles !== 'object') throw new Error('autre fichier');
        this.confirmRestore(data.cles);
      } catch { this.api.toast('Ce fichier n’est pas une sauvegarde du parc.'); }
    });
    input.click();
  }
  confirmRestore(keys) {
    this.show('Reprendre cette sauvegarde ?', `La partie de « ${currentName()} » sur cet appareil sera remplacée, puis le parc se rouvrira.`, [
      this.back('Annuler', () => this.backup()),
      {
        label: 'Oui, reprendre', run: () => {
          try {
            for (const [short, value] of Object.entries(keys)) if (/^[.-]/.test(short) && typeof value === 'string') localStorage.setItem(fullKey(short), value);
          } catch { return this.api.toast('Le stockage de cet appareil refuse l’écriture.'); }
          freeze();
          location.reload();
        },
      },
    ]);
  }

  // ---------- 275 et 288. L'avis et le signalement ----------
  feedback() {
    const box = el('div', 'avis'), stars = el('div', 'seg'), area = el('textarea');
    let note = 0;
    stars.setAttribute('role', 'group');
    stars.setAttribute('aria-label', 'Votre note');
    ['Pas du tout', 'Un peu', 'Bien', 'Beaucoup', 'J’adore'].forEach((name, i) => {
      const b = el('button', '', name);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        note = i + 1;
        for (const other of stars.children) other.setAttribute('aria-pressed', String(other === b));
      });
      stars.append(b);
    });
    this.field(area, 'Ce qui vous plaît, ce qui vous gêne…');
    box.append(stars, area);
    this.send('Donner mon avis', 'avis', () => ({ note, texte: area.value.trim() }), box, () => Boolean(note || area.value.trim()));
  }
  situation() {
    const { app, players } = this.api;
    const p = players[0].walk.pos;
    return {
      version: VERSION, lieu: app.mode, voyage: app.mode === 'coaster' ? app.ride : undefined, balade: app.mode === 'balade' ? app.river : undefined,
      place: app.mode === 'walk' ? [Math.round(p.x), Math.round(p.z)] : undefined, joueurs: players.length,
      images: mesures.images, chargement: mesures.chargement, erreurs: mesures.erreurs.slice(-5), appareil: appareil(this.api.renderer),
    };
  }
  report() {
    const box = el('div', 'avis'), area = el('textarea'), joint = el('pre', 'joint');
    const state = this.situation();
    this.field(area, 'Ce qui s’est passé…');
    joint.textContent = JSON.stringify(state, null, 1);
    box.append(area, el('p', 'note', 'Voici la situation de jeu qui sera jointe :'), joint);
    this.send('Signaler un problème', 'problème', () => ({ texte: area.value.trim(), situation: state }), box, () => Boolean(area.value.trim()));
  }
  field(area, placeholder) {
    area.rows = 4;
    area.maxLength = 1000;
    area.placeholder = placeholder;
    area.setAttribute('aria-label', placeholder);
    area.addEventListener('keydown', (e) => e.stopPropagation());
  }
  async send(title, kind, content, box, filled) {
    const text = () => JSON.stringify({ type: kind, version: VERSION, ...content() }, null, 1);
    const copy = {
      label: 'Copier le texte', sub: 'Pour l’envoyer vous-même', run: () => {
        if (!filled()) return this.api.toast('Écrivez d’abord quelques mots.');
        this.copy(text());
      },
    };
    const open = (intro, items) => this.show(title, intro, [...items, copy, this.back()], box);
    if (!sharingAllowed()) return this.show(title, 'Le contrôle parental a désactivé les envois.', [this.back()]);
    open('Rien n’est envoyé sans que vous le demandiez.', []);
    const cloud = await this.online();
    if (!cloud || !box.isConnected) return;
    open('« Envoyer » transmet ce message à la personne qui publie ce parc. Aucun nom n’est joint.', [{
      label: 'Envoyer', run: async () => {
        if (!filled()) return this.api.toast('Écrivez d’abord quelques mots.');
        try {
          await cloud.db.doc(`retours/${cloud.id}/messages/m${Date.now()}`).set({ type: kind, version: VERSION, date: new Date().toISOString(), ...content() });
          this.api.toast('Merci, votre message est parti.');
          this.home();
        } catch { this.api.toast('L’envoi n’a pas marché. Vous pouvez copier le texte.'); }
      },
    }]);
  }
  copy(text) {
    const byHand = () => {
      const area = el('textarea');
      area.readOnly = true;
      area.value = text;
      area.rows = 8;
      this.show('Copiez ce texte', 'Sélectionnez-le, puis copiez-le.', [this.back()], area);
      area.select();
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => this.api.toast('Texte copié.'), byHand);
    else byHand();
  }

  // ---------- 274 et 291. Les statistiques, avec accord ----------
  summary() {
    const d = this.api.journal() ?? {};
    const top = (map = {}) => Object.fromEntries(Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6));
    return {
      minutes: Math.round((d.time ?? 0) / 60), mètres: Math.round(d.walked ?? 0), figures: d.tricks ?? 0,
      voyages: top(d.voyages), balades: top(d.balades), manèges: top(d.manèges), stands: top(d.stands), dominos: top(d.dominos),
    };
  }
  get consent() { return this.api.recall('partage-stats') === 'oui'; }
  async share() {
    if (!this.consent || !sharingAllowed()) return;
    const cloud = await this.online();
    if (cloud) await cloud.db.doc(`retours/${cloud.id}`).set({ version: VERSION, date: this.today, statistiques: this.summary() }).catch(() => {});
  }
  async privacy() {
    const s = this.summary();
    const list = el('dl', 'nouveautes');
    const line = (map) => Object.entries(map).map(([k, v]) => `${k} (${v})`).join(', ') || 'rien pour le moment';
    for (const [name, value] of [['Temps joué', `${s.minutes} min`], ['Distance', `${s.mètres} m`], ['Manèges', line(s.manèges)], ['Voyages', line(s.voyages)], ['Balades', line(s.balades)], ['Stands', line(s.stands)]]) {
      list.append(el('dt', '', name), el('dd', '', value));
    }
    const text = 'Le jeu ne collecte rien sans votre accord : réglages, records et statistiques restent sur cet appareil. Le partage des statistiques est coupé tant que vous ne l’activez pas.';
    this.show('Confidentialité', text, [
      {
        label: 'Partager mes statistiques', sub: this.consent ? 'Activé : appuyez pour couper' : 'Coupé', pressed: this.consent, disabled: !sharingAllowed(),
        run: async () => {
          this.api.store('partage-stats', this.consent ? 'non' : 'oui');
          if (this.consent && !(await this.online())) this.api.toast('Ici, rien ne peut être envoyé : utilisez « Copier ».');
          else if (this.consent) this.share();
          this.privacy();
        },
      },
      { label: 'Copier le résumé', run: () => this.copy(JSON.stringify(s, null, 1)) },
      this.back(),
    ], list);
  }

  // ---------- 290. Le contrôle parental ----------
  pinPad(done) {
    const box = el('div', 'code'), shown = el('output'), keys = el('div', 'touchesCode');
    let value = '';
    const paint = () => (shown.textContent = '●'.repeat(value.length).padEnd(4, '○'));
    for (const n of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0']) {
      const b = el('button', 'chip', n);
      b.type = 'button';
      b.setAttribute('aria-label', n === '⌫' ? 'Effacer un chiffre' : n);
      b.addEventListener('click', () => {
        sound.unlock();
        value = n === '⌫' ? value.slice(0, -1) : (value + n).slice(0, 4);
        paint();
        if (value.length === 4) {
          const code = value;
          value = '';
          setTimeout(() => { paint(); done(code); }, 150);
        }
      });
      keys.append(b);
    }
    paint();
    box.append(shown, keys);
    return box;
  }
  parents(unlocked = false) {
    if (parental.pin && !unlocked) {
      return this.show('Contrôle parental', 'Saisissez le code à quatre chiffres.', [this.back()], this.pinPad((code) => {
        if (code === parental.pin) this.parents(true);
        else this.api.toast('Code incorrect.');
      }));
    }
    if (!parental.pin) {
      return this.show('Contrôle parental', 'Choisissez un code à quatre chiffres. Il protège la durée de jeu et le partage. Ce contrôle reste simple : effacer les données du navigateur le supprime.', [this.back()], this.pinPad((code) => {
        parental.pin = code;
        write('parc.parental', parental);
        this.parents(true);
      }));
    }
    const set = (change) => {
      Object.assign(parental, change);
      write('parc.parental', parental);
      document.body.classList.toggle('no-share', !sharingAllowed());
      this.parents(true);
    };
    this.show('Contrôle parental', `Temps joué aujourd’hui : ${Math.round(this.played / 60)} minutes.`, [
      ...[0, 30, 60, 90, 120].map((m) => ({ label: m ? `${m} minutes par jour` : 'Sans limite de durée', pressed: parental.minutes === m, run: () => set({ minutes: m }) })),
      { label: parental.share ? 'Partage autorisé' : 'Partage désactivé', sub: 'Photos, envois, sauvegarde en ligne', pressed: parental.share, run: () => set({ share: !parental.share }) },
      { label: 'Retirer le code', run: () => { set({ pin: '', minutes: 0, share: true }); this.home(); } },
      this.back(),
    ]);
  }
  buildLock() {
    this.lock = el('div', 'voile');
    this.lock.id = 'verrou';
    this.lock.hidden = true;
    this.lock.setAttribute('role', 'dialog');
    this.lock.setAttribute('aria-modal', 'true');
    this.lock.setAttribute('aria-label', 'Temps de jeu terminé');
    const panel = el('div', 'panel');
    panel.append(el('h2', '', 'C’est fini pour aujourd’hui'), el('p', 'note', 'Le temps de jeu choisi est écoulé. Un adulte peut ajouter quinze minutes avec son code.'),
      this.pinPad((code) => {
        if (code !== parental.pin) return this.api.toast('Code incorrect.');
        // Quinze minutes à partir de maintenant, même si la limite a été abaissée après une longue partie.
        this.extraMinutes = Math.max(this.extraMinutes, this.played / 60 - parental.minutes) + 15;
        this.lock.hidden = true;
        this.api.lock(false);
      }));
    this.lock.append(panel);
    document.body.append(this.lock);
  }
  get locked() { return !this.lock.hidden; }

  // À chaque image : on compte le temps de jeu du jour.
  update(dt, playing) {
    if (playing && !document.hidden) this.played += dt;
    if ((this.saveWait -= dt) <= 0) {
      this.saveWait = 10;
      write('parc.temps', { day: this.today, s: Math.round(this.played) });
    }
    if (playing && parental.minutes && !this.locked && this.played >= (parental.minutes + this.extraMinutes) * 60) {
      write('parc.temps', { day: this.today, s: Math.round(this.played) });
      this.lock.hidden = false;
      this.api.lock(true);
    }
  }

  // ---------- 255, 256 et 299. Le diagnostic ----------
  diagnostic() {
    const d = appareil(this.api.renderer);
    const list = el('dl', 'nouveautes');
    const where = mesures.blocages.slice(-6).map((b) => `${b.x} ; ${b.z} (${b.allure})`).join(' · ') || 'aucun';
    const rows = [
      ['Fluidité', `${mesures.images || '…'} images par seconde (au plus bas : ${Number.isFinite(mesures.pire) ? mesures.pire : '…'})`],
      ['Temps de chargement', `${mesures.chargement ?? '…'} s`],
      ['Blocages de cette séance', `${mesures.blocages.length} : ${where}`],
      ['Écran', d.écran], ['Carte graphique', d.carte], ['Écran tactile', d.tactile], ['Manettes', d.manettes.join(' · ') || 'aucune'],
    ];
    for (const [name, value] of rows) list.append(el('dt', '', name), el('dd', '', value));
    this.show('Diagnostic', 'À joindre lorsqu’un essai sur un appareil se passe mal.', [
      { label: 'Copier', run: () => this.copy(JSON.stringify({ version: VERSION, mesures: { ...mesures, pire: Number.isFinite(mesures.pire) ? mesures.pire : null }, appareil: d }, null, 1)) },
      { label: 'Essayer la manette', run: () => { this.api.close(); this.api.padScreen.show(); } },
      this.back(),
    ], list);
  }

  // ---------- 289. Repartir de zéro ----------
  reset() {
    this.show('Effacer ma partie ?', `Les records, les jetons, le journal et les réglages de « ${currentName()} » seront effacés de cet appareil. Les autres profils sont conservés. Cette action ne s’annule pas.`, [
      this.back('Non, garder'),
      {
        label: 'Oui, tout effacer', run: () => {
          try { for (const short of Object.keys(entries())) localStorage.removeItem(fullKey(short)); } catch { /* stockage fermé */ }
          freeze();
          location.reload();
        },
      },
    ]);
  }
}
