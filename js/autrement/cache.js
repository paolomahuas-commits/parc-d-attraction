// 45. Cache-cache dans le parc : à deux, chacun se cache puis cherche ; seul, Milo et ses déguisements se cachent.
import { THREE, applyStyle } from '../core.js';
import { box, cyl, ball, cone, ring, put, paint, group } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { freeSpot } from '../transport.js';
import { parler } from '../voix.js';
import { sound } from '../audio.js';
import { t as tr } from '../fete/langue.js';

const ZONES = [['La Place', 0, 0, 34], ['La Fête foraine', 0, -66, 44], ['Le Village des Frissons', -66, -10, 40], ['Le Lagon', 95, -14, 48], ['Les Sensations', 90, 58, 40], ['Le Far West', 98, 120, 56], ['La Glisse', -14, 104, 40], ['Tout le parc', 0, 20, 400]];
const CACHER = [['20 secondes', 20], ['30 secondes', 30], ['45 secondes', 45], ['Une minute', 60], ['Une minute et demie', 90]];
const CHERCHER = [['Une minute', 60], ['Une minute et demie', 90], ['Deux minutes', 120], ['Trois minutes', 180], ['Cinq minutes', 300]];
const INDICES = [['Chaud ou froid', 'chaud'], ['Un sifflet toutes les 15 secondes', 'sifflet'], ['Une flèche par moments', 'fleche'], ['Tous les indices', 'tout'], ['Aucun indice', 'rien']];
const MANCHES = [['Une manche', 1], ['Deux manches', 2], ['Trois manches', 3], ['Quatre manches', 4], ['Six manches', 6]];
const feuille = ['#3f8f46', '#57a84e', '#2f7a3c'];
const DEGUISEMENTS = [
  ['Sans déguisement', null],
  ['Un buisson', (g) => { for (let i = 0; i < 11; i++) put(g, ball(0.5, 12, 9), paint(feuille[i % 3], { rough: 1 }), [Math.sin(i * 2.4) * 0.5, 0.45 + (i % 4) * 0.28, Math.cos(i * 2.4) * 0.5]); for (let i = 0; i < 7; i++) put(g, ball(0.09), paint('#ff8ab8'), [Math.sin(i * 1.9) * 0.9, 0.6 + (i % 3) * 0.35, Math.cos(i * 1.9) * 0.9]); }],
  ['Un tonneau', (g) => { put(g, new THREE.LatheGeometry([[0.01, 0], [0.48, 0], [0.62, 0.65], [0.48, 1.3], [0.01, 1.3]].map(([x, y]) => new THREE.Vector2(x, y)), 26), paint('#9a6234', { rough: 0.9 })); for (const y of [0.25, 0.65, 1.05]) put(g, ring(y === 0.65 ? 0.62 : 0.56, 0.035, 30), paint('#5b5d6a', { metal: 0.6, rough: 0.4 }), [0, y, 0]); }],
  ['Un cadeau', (g) => { put(g, box(1.2, 1, 1.2, 0.05), paint('#e2475f'), [0, 0.5, 0]); put(g, box(1.28, 0.2, 1.28, 0.04), paint('#c8364e'), [0, 1.05, 0]); for (const r of [0, Math.PI / 2]) put(g, box(0.2, 1.18, 1.3, 0.02), paint('#ffd35a'), [0, 0.59, 0], [0, r, 0]); for (const k of [-1, 1]) put(g, new THREE.TorusGeometry(0.22, 0.07, 9, 20), paint('#ffd35a'), [k * 0.22, 1.32, 0], [0, 0.4 * k, 0]); }],
  ['Un bonhomme de neige', (g) => { const n = paint('#ffffff', { rough: 0.9 }); put(g, ball(0.55, 20, 14), n, [0, 0.5, 0]); put(g, ball(0.4, 18, 12), n, [0, 1.15, 0]); put(g, ball(0.28, 16, 12), n, [0, 1.65, 0]); put(g, cone(0.06, 0.34, 9), paint('#ff8a2a'), [0, 1.65, 0.4], [1.57, 0, 0]); for (const k of [-1, 1]) put(g, ball(0.045), paint('#1e1b2a'), [k * 0.1, 1.74, 0.25]); put(g, cyl(0.24, 0.24, 0.3, 18), paint('#26223a'), [0, 2, 0]); put(g, cyl(0.38, 0.38, 0.05, 20), paint('#26223a'), [0, 1.86, 0]); }],
  ['Un champignon', (g) => { put(g, cyl(0.24, 0.34, 0.9, 18), paint('#fff4e2'), [0, 0.45, 0]); put(g, new THREE.SphereGeometry(0.85, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), paint('#d8364a'), [0, 0.85, 0], null, [1, 0.8, 1]); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = i % 2 ? 0.66 : 0.34; put(g, ball(0.11, 10, 7), paint('#ffffff'), [Math.sin(a) * r, 0.85 + Math.sqrt(Math.max(0, 0.72 - r * r)) * 0.8, Math.cos(a) * r], null, [1, 0.45, 1]); } }],
  ['Une botte de foin', (g) => { put(g, cyl(0.7, 0.7, 1.2, 26), paint('#e3bb55', { rough: 1 }), [0, 0.7, 0], [0, 0, Math.PI / 2]); for (const x of [-0.35, 0.35]) put(g, new THREE.TorusGeometry(0.71, 0.03, 7, 30), paint('#a8742a'), [x, 0.7, 0], [0, Math.PI / 2, 0]); }],
  ['Un canard géant', (g) => { const j = paint('#ffd23f', { rough: 0.4 }); put(g, ball(0.7, 22, 16), j, [0, 0.6, 0], null, [1, 0.8, 1.2]); put(g, ball(0.42, 20, 14), j, [0, 1.35, 0.35]); put(g, ball(0.16, 12, 8), paint('#ff8a2a'), [0, 1.28, 0.8], null, [1.3, 0.5, 1.2]); for (const k of [-1, 1]) { put(g, ball(0.06), paint('#1e1b2a'), [k * 0.18, 1.48, 0.68]); put(g, ball(0.34, 14, 10), j, [k * 0.62, 0.66, -0.05], null, [0.4, 0.7, 1.2]); } }],
];
const d = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

export class CacheCache {
  constructor(a) {
    Object.assign(this, { a, game: a.game, jeu: null, regles: { zone: 0, cacher: 1, chercher: 2, indices: 0, manches: 1 } });
    try { Object.assign(this.regles, JSON.parse(localStorage.getItem('parc.cache-cache')) ?? {}); } catch { /* réglages illisibles */ }
    // Les quatre flèches, pendant la partie : elles passent avant celles du quartier.
    this.game.park.fete.zones.unshift((p) => this.fleches(p));
  }
  static LISTES = { zone: ['Où jouer', ZONES], cacher: ['Le temps pour se cacher', CACHER], chercher: ['Le temps pour chercher', CHERCHER], indices: ['Les indices', INDICES], manches: ['Le nombre de manches', MANCHES] };
  get(k) { const l = CacheCache.LISTES[k][1]; return l[this.regles[k] % l.length]; }
  menu() {
    this.a.show('Cache-cache', this.a.solo ? 'Milo se cache et se déguise : retrouvez-le ! Avec un ami, chacun se cache à son tour.' : 'Le joueur 1 se cache d’abord. Une moitié d’écran se couvre : pas de triche !', [
      { label: 'Commencer', sub: this.a.solo ? 'Milo compte sur vous' : 'Fermez les yeux…', run: () => this.ouvrir() },
      ...Object.entries(CacheCache.LISTES).map(([k, [titre, l]]) => ({ label: titre, sub: l[this.regles[k] % l.length][0], run: () => { this.regles[k] = (this.regles[k] + 1) % l.length; localStorage.setItem('parc.cache-cache', JSON.stringify(this.regles)); sound.note(6 + this.regles[k], 0.1); this.menu(); } })),
      ...(this.a.solo ? [{ label: 'Jouer à deux', sub: 'Le joueur 2 rejoint la partie', run: () => { this.game.joinSecond?.(); this.menu(); } }] : []),
      { label: 'Retour', run: () => this.a.home() }]);
  }
  fige(p) { const J = this.jeu; return Boolean(J && J.cache && (J.phase === 'cacher' ? J.cherche === p : J.phase === 'chercher' && J.cache === p)); }

  // ---------- Une partie ----------
  ouvrir() {
    this.a.arreter(); this.a.fermer(); const { players, app } = this.game;
    this.jeu = { n: 0, total: this.get('manches')[1] * (players.length > 1 ? 2 : 1), temps: [0, 0], trouves: 0, phase: 'attente', zone: this.get('zone'), bande: d('div', 'cache-bande') };
    document.body.append(this.jeu.bande); app.cachette = true; this.a.partie = { genre: 'cache' }; this.manche();
  }
  manche() {
    const J = this.jeu, { players } = this.game, [nom, x, z] = J.zone; this.ranger();
    if (J.n >= J.total) return this.bilan();
    this.a.ensemble.goPlace(x, z, `Cache-cache : ${nom}`);
    for (const p of players) { p.walk.setTravel?.('walk'); p.walk.cache = false; }
    J.siffle = 15; J.bonus = 0; J.deg = 0; J.faux = 0; J.fleche = 0;
    if (players.length > 1) {
      J.cache = players[J.n % 2]; J.cherche = players[1 - (J.n % 2)]; J.phase = 'cacher'; J.reste = this.get('cacher')[1]; J.cache.walk.cache = true;
      this.rideau(J.cherche, 'Fermez les yeux !', 'L’autre joueur se cache. Le compte à rebours vous préviendra.'); this.deguiser(1 + Math.floor(Math.random() * (DEGUISEMENTS.length - 1)));
      parler('Un, deux, trois… je compte !', { force: true });
    } else {
      J.cache = null; J.cherche = players[0]; J.phase = 'chercher'; J.reste = this.get('chercher')[1]; this.poserMilo(); parler('Je suis caché ! Trouvez-moi !', { pitch: 1.5, force: true });
    }
    J.n++;
  }
  poserMilo() {
    const J = this.jeu, { park, walk } = this.game, [, x, z, r] = J.zone, w = J.cherche.walk.pos; let s = null;
    for (let i = 0; i < 60; i++) { const a = Math.random() * 7, k = (0.35 + Math.random() * 0.65) * Math.min(r, 130); s = freeSpot(park, walk, x + Math.sin(a) * k, z + Math.cos(a) * k, 0.9); if (s && Math.hypot(s.x - w.x, s.z - w.z) > 16 && Math.hypot(s.x - x, s.z - z) < Math.min(r, 130) + 6) break; }
    J.deg = Math.floor(Math.random() * DEGUISEMENTS.length); J.milo = group(this.game.scene, s.x, 0, s.z, Math.random() * 6);
    if (J.deg) DEGUISEMENTS[J.deg][1](J.milo); else { const v = new Visitor(J.milo, { scale: 0.84 }); v.stand(0, 0, 0); J.visiteur = v; } applyStyle(J.milo);
  }
  deguiser(i) {
    const J = this.jeu, n = DEGUISEMENTS.length; J.deg = (i + n) % n; J.objet?.removeFromParent(); J.objet = null; J.cache.walk.deguise = Boolean(J.deg);
    if (J.deg) { J.objet = group(this.game.scene); DEGUISEMENTS[J.deg][1](J.objet); applyStyle(J.objet); } sound.pop?.();
  }
  get cible() { const J = this.jeu; return J.milo?.position ?? J.cache?.walk.pos; }
  fleches(p) {
    const J = this.jeu; if (!J || p.guest.riding || J.phase === 'attente') return null; const rien = { label: '—' };
    if (p === J.cache) return J.phase === 'cacher' ? { left: { label: 'Autre déguisement', run: () => this.deguiser(J.deg - 1) }, right: { label: 'Déguisement', run: () => this.deguiser(J.deg + 1) }, up: { label: 'Je suis prêt !', run: () => { J.reste = Math.min(J.reste, 0.01); } }, down: rien }
      : { left: rien, right: rien, down: rien, up: { label: 'Siffler (5 s de bonus)', run: () => this.siffler(true) } };
    return J.phase === 'chercher' ? { left: rien, right: rien, up: { label: 'Je te vois !', run: () => this.accuser() }, down: { label: 'Abandonner', run: () => this.trouve(false) } } : { left: rien, right: rien, up: rien, down: rien };
  }
  siffler(voulu = false) {
    const J = this.jeu, c = this.cible; if (!c || (voulu && J.repos > 0)) return; if (voulu) { J.bonus += 5; J.repos = 8; }
    sound.at ? sound.at(c.x, c.z, () => { sound.tone(1500, 0.16, { gain: 0.3, to: 2100 }); setTimeout(() => sound.tone(1900, 0.22, { gain: 0.3, to: 1400 }), 190); }, 90) : sound.tone(1500, 0.3); this.game.toast('Un sifflement… vous l’avez entendu ?');
  }
  accuser() {
    const J = this.jeu, c = this.cible, w = J.cherche.walk.pos; if (Math.hypot(c.x - w.x, c.z - w.z) < 3.6) return this.trouve(true);
    J.reste -= 5; J.faux++; sound.boing(); this.game.toast('Raté : cinq secondes de perdues !');
  }
  trouve(ok) {
    const J = this.jeu; if (J.phase !== 'chercher') return; const duree = Math.round(this.get('chercher')[1] - Math.max(0, J.reste)) + J.bonus; J.phase = 'attente'; this.lever();
    if (J.cache) { J.temps[J.cache.n - 1] += duree; J.cache.walk.cache = false; } else { J.trouves += ok ? 1 : 0; J.temps[0] += ok ? duree : 0; }
    const c = this.cible, text = ok ? run3(['Trouvé !', 'Je t’ai vu !', 'Gagné !']) : 'Le temps est écoulé : bien caché !'; this.game.confetti.burst(new THREE.Vector3(c.x, 2, c.z), ok ? 90 : 30, 5, 0.5, '#ffc531'); ok ? sound.star() : sound.boing(); parler(text, { force: true }); this.game.toast(tr(text));
    J.pause = 3.2; if (J.cache) { J.cache.walk.deguise = false; }
  }
  rideau(p, titre, sous) { const J = this.jeu; this.lever(); J.voile = d('div', 'cache-rideau'); J.voile.append(d('strong', '', titre), d('span', '', sous), d('b')); J.pour = p; document.body.append(J.voile); }
  lever() { const J = this.jeu; J?.voile?.remove(); if (J) J.voile = J.pour = null; }
  ranger() { const J = this.jeu; this.lever(); J.milo?.removeFromParent(); J.objet?.removeFromParent(); J.milo = J.objet = J.visiteur = null; for (const p of this.game.players) { p.walk.deguise = false; p.walk.cache = false; } }
  bilan() {
    const J = this.jeu, [a, b] = J.temps, solo = !J.cache; this.finir(true);
    this.a.show('Cache-cache', solo ? `Milo retrouvé ${J.trouves} fois sur ${J.total}, en ${a} secondes de recherche.` : a === b ? `Égalité parfaite : ${a} secondes chacun !` : `Le joueur ${a > b ? 1 : 2} est le mieux caché : ${Math.max(a, b)} secondes contre ${Math.min(a, b)}.`, [
      { label: 'Rejouer', run: () => this.ouvrir() }, { label: 'Changer les règles', run: () => this.menu() }, { label: 'Fermer', run: () => this.a.fermer() }]);
    sound.cheer?.();
  }
  finir(propre) { const J = this.jeu; if (!J) return; this.ranger(); J.bande.remove(); this.jeu = null; this.game.app.cachette = false; if (propre) this.a.partie = null; }

  update(dt) {
    const J = this.jeu; if (!J) return; const { app, players } = this.game;
    if (app.mode !== 'walk' || (J.cache && !players.includes(J.cache)) || (J.cherche && !players.includes(J.cherche)) || players.some((p) => p.walk.course)) return void this.finir(true);
    for (const p of players) if (p.guest.riding) p.guest.leave();
    J.repos = Math.max(0, (J.repos ?? 0) - dt);
    if (J.phase === 'attente') { if ((J.pause -= dt) <= 0) this.manche(); return; }
    J.reste -= dt; const s = Math.max(0, Math.ceil(J.reste)), c = this.cible, w = J.cherche.walk, loin = Math.hypot(c.x - w.pos.x, c.z - w.pos.z), ind = this.get('indices')[1];
    if (J.objet) { const q = J.cache.walk; J.objet.position.copy(q.pos); J.objet.position.y += q.speed > 0.3 ? Math.abs(Math.sin(q.phase)) * 0.14 : 0; J.objet.rotation.y = q.facing; J.objet.rotation.z = q.speed > 0.3 ? Math.sin(q.phase) * 0.06 : 0; }
    if (J.milo) { J.milo.position.y = Math.max(0, Math.sin(app.cacheT = (app.cacheT ?? 0) + dt * 1.3) - 0.97) * 3; J.visiteur && (J.visiteur.body.rotation.y = Math.sin(app.cacheT) * 0.3); } // de temps en temps, il gigote
    // On reste dans la zone choisie.
    const [, zx, zz, zr] = J.zone; for (const p of players) { const q = p.walk.pos, e = Math.hypot(q.x - zx, q.z - zz); if (zr < 300 && e > zr) { q.x = zx + ((q.x - zx) / e) * zr; q.z = zz + ((q.z - zz) / e) * zr; } }
    if (J.phase === 'cacher') {
      if (J.reste <= 0) { J.phase = 'chercher'; J.reste = this.get('chercher')[1]; this.rideau(J.cache, 'Chut… vous êtes caché !', 'Sifflez pour gagner du temps, si vous l’osez.'); parler('J’arrive !', { force: true }); sound.star(); }
    } else {
      if ((ind === 'sifflet' || ind === 'tout') && (J.siffle -= dt) <= 0) { J.siffle = 15; this.siffler(); }
      if (J.reste <= 0) return void this.trouve(false); if (loin < 1.5) return void this.trouve(true);
    }
    const chaud = loin < 6 ? 'Vous brûlez !' : loin < 13 ? 'C’est chaud' : loin < 24 ? 'C’est tiède' : loin < 45 ? 'C’est froid' : 'C’est glacial', a = Math.atan2(c.x - w.pos.x, c.z - w.pos.z) - w.camYaw - Math.PI;
    const fleche = (ind === 'fleche' || ind === 'tout') && Math.floor(J.reste) % 12 < 3 ? ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8] : '';
    const text = J.phase === 'cacher' ? `${tr('Cachez-vous !')} ${s} s · ${tr(DEGUISEMENTS[J.deg][0])}` : `${tr('Cherchez !')} ${s} s${ind === 'chaud' || ind === 'tout' ? ` · ${tr(chaud)}` : ''} ${fleche}`;
    if (J.bande.textContent !== text) J.bande.textContent = text;
    if (J.voile) { const r = this.game.park.croix.rectOf(J.pour); Object.assign(J.voile.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` }); const b = J.voile.querySelector('b'); if (b.textContent !== `${s}`) b.textContent = `${s}`; J.voile.style.setProperty('--coeur', `${Math.max(0.35, Math.min(1.6, loin / 16)).toFixed(2)}s`); }
  }
}
const run3 = (l) => l[Math.floor(Math.random() * l.length)];
