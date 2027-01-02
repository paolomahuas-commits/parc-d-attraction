// « Jouer autrement » : tout au hasard (42), défi du jour (43), tournoi (44), cache-cache (45), chasse au
// trésor (46), handicaps (48) et visite guidée (49). Chargé au premier clic.
import { THREE, applyStyle } from '../core.js';
import { board, box, cyl, ball, ring, put, paint, group, lamps } from '../park/kit.js';
import { SNOW_ACTIVITIES } from '../hiver/lieu.js';
import { CHATEAU_JEUX } from '../chateau/lieu.js';
import { BAIE_JEUX } from '../baie/lieu.js';
import { CHEZ_VOUS } from '../maison/lieu.js';
import { dayRandom, today } from '../fete/outils.js';
import { HANDICAPS } from '../handicaps.js';
import { parler } from '../voix.js';
import { sound } from '../audio.js';
import { CacheCache } from './cache.js';
import { Tresor } from './tresor.js';

const lire = (cle, sinon) => { try { return JSON.parse(localStorage.getItem(cle)) ?? sinon; } catch { return sinon; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* mémoire pleine */ } };
const d = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const GENRES = { neige: 'Parc des neiges', chateau: 'Château des Tourbillon', baie: 'Baie du Phare', maison: 'Chez vous', manege: 'Manège du parc' };
const VISITE = [
  ['maison', 'Retrouver mon animal', 'Voici votre animal. Guidez-le par-dessus les haies !', 0],
  ['maison', 'Inventer une danse', 'Au studio, chaque flèche est un pas de danse.', 0],
  ['maison', 'Créer un parcours', 'Ce parcours, c’est vous qui le construisez. Essayez-le !', 0],
  ['baie', 'Piloter les drones', 'À la baie, des drones dessinent dans le ciel.', 0],
  ['baie', 'Entrer dans la mousse', 'La soirée mousse : suivez le rythme !', 0],
  ['chateau', 'Entrer en lice', 'Au château, les joutes vous attendent. Visez bien !', 0],
  ['neige', 'Fuir devant l’avalanche', 'Et au Parc des neiges, courez : l’avalanche arrive !', 0],
];

export class Autrement {
  constructor(ensemble) {
    this.ensemble = ensemble; this.game = ensemble.game; this.attente = null; this.partie = null; this.recents = []; this.epreuve = null;
    this.cache = new CacheCache(this); this.tresor = new Tresor(this);
    this.lieux = [
      ...SNOW_ACTIVITIES.map(([name, spot]) => ({ genre: 'neige', name, spot })), ...CHATEAU_JEUX.map(([name, spot]) => ({ genre: 'chateau', name, spot })),
      ...BAIE_JEUX.map(([name, spot]) => ({ genre: 'baie', name, spot })), ...CHEZ_VOUS.map(([name, spot]) => ({ genre: 'maison', name, spot })),
      ...this.game.park.allRides.filter((r) => r.spot).map((ride) => ({ genre: 'manege', name: ride.name, ride })),
    ];
    this.croix.defis.suite = (run) => this.suite(run);
  }
  get croix() { return this.game.park.croix; }
  get solo() { return this.game.players.length < 2; }
  show(title, text, items, extra = null) { this.game.fete().show({ title, text, items, extra, keep: true }); }
  fermer() { this.ensemble.close(); }
  fige(p) { return Boolean(this.attente) || this.cache.fige(p); }

  // ---------- Le menu ----------
  home() {
    const j = lire('parc.jour', {}), fait = j.date === today();
    this.show('Jouer autrement', 'Sept façons de redécouvrir tout le parc, seul ou à deux.', [
      { label: 'Tout au hasard', sub: 'Un lieu, des réglages et un défi tirés au sort', run: () => this.hasard() },
      { label: 'Le défi du jour', sub: fait ? `Joué aujourd’hui · série de ${j.serie} jour${j.serie > 1 ? 's' : ''}` : 'Le même pour tout le monde, jusqu’à minuit', run: () => this.jour() },
      { label: 'Le tournoi', sub: 'Cinq épreuves surprises et une coupe', run: () => this.tournoi() },
      { label: 'Cache-cache', sub: 'Dans tout le parc, avec des déguisements', run: () => this.cache.menu() },
      { label: 'La chasse au trésor', sub: this.tresor.actif ? 'Reprendre : votre carte vous attend' : 'Une carte codée, des indices dans plusieurs lieux', run: () => this.tresor.menu() },
      { label: 'Les handicaps amusants', sub: this.game.players.map((p) => HANDICAPS[this.ensemble.handicaps.choisi(p)][0]).join(' · '), run: () => this.handicaps() },
      { label: 'La visite guidée', sub: 'Les nouveautés en trois minutes, en jouant', run: () => this.visite() },
      { label: 'Fermer', run: () => this.fermer() },
    ]);
  }
  handicaps(n = 0) {
    const H = this.ensemble.handicaps, { players } = this.game, p = players[Math.min(n, players.length - 1)];
    const qui = players.length > 1 ? players.map((q, i) => ({ label: `Joueur ${i + 1}`, sub: HANDICAPS[H.choisi(q)][0], pressed: q === p, run: () => this.handicaps(i) })) : [];
    this.show('Les handicaps amusants', 'À pied comme dans les épreuves. Tout redevient normal quand vous le voulez.', [{ label: 'Retour', run: () => this.home() }, ...qui,
      ...HANDICAPS.map(([label, id, sub], i) => ({ label, sub, pressed: H.choisi(p) === i, run: () => { this.game.toast(id ? `${H.mettre(p, i)} ! ${sub}.` : (H.mettre(p, 0), 'Vous voilà de nouveau comme avant.')); this.handicaps(players.indexOf(p)); } })),
      { label: 'Essayer', sub: 'Fermer et marcher un peu', run: () => { this.fermer(); this.ensemble.walkMode(); } }]);
  }

  // ---------- Se rendre quelque part, régler, lancer ----------
  // « lieu » ; « rand » : le hasard à suivre ; « regler » : tirer aussi les réglages ; « choix » : le défi imposé.
  lancer(lieu, { rand = Math.random, graine = null, regler = true, choix = null, niveau, duel = false, rouleaux = false, pret = null, echec = null } = {}) {
    for (const p of this.game.players) { this.croix.defis.close(p); this.croix.unprepare(p); this.croix.shut(p); }
    this.attente = { lieu, rand, graine, regler, choix, niveau, duel, pret, echec, t: 0, sur: 0, rouleaux: rouleaux ? this.rouler(lieu) : null };
    const E = this.ensemble;
    const partir = { neige: () => E.goSnow(false, lieu.spot), chateau: () => E.goCastle(lieu.spot), baie: () => E.goBaie(lieu.spot), maison: () => E.goMaison(lieu.spot), manege: () => E.goRide(lieu.ride) }[lieu.genre];
    if (rouleaux) this.attente.partir = partir; else partir();
  }
  // Le joueur est-il au bon endroit, et ses défis sont-ils là ?
  hote(p, lieu) {
    if (lieu.genre === 'manege') return p.guest.riding && p.guest.base === lieu.ride || p.guest.base?.id === lieu.ride.id && p.guest.riding ? this.croix.host(p) : null;
    const s = this.game.park.spots.find((o) => o.label === lieu.spot), place = this.croix.here(p);
    return s && place?.defis?.length && Math.hypot(p.walk.pos.x - s.x, p.walk.pos.z - s.z) < 6 ? this.croix.placeHost(p, place) : null;
  }
  tirer(a) {
    const { lieu, rand } = a, p = this.game.players[0], dit = [];
    const options = lieu.genre === 'manege' ? p.guest.base.options ?? [] : this.croix.here(p).settings ?? [];
    // Votre maison, votre danse ou votre blason ne se laissent pas bousculer.
    const sacre = lieu.genre === 'maison' || /blason|costume/.test(this.croix.here(p)?.id ?? '');
    if (a.regler) for (const o of options) {
      const i = Math.floor(rand() * o.names.length); if (sacre) continue;
      o.at = i; if (lieu.genre === 'manege') o.set?.(i, p.guest); else for (const q of this.game.players) o.set(i, q);
      dit.push([o.title, String(o.names[i])]);
    }
    if (lieu.genre === 'manege') applyStyle(this.game.scene);
    const host = this.hote(p, lieu), liste = host.list.filter((q) => !a.duel || !q.team), choisir = liste.length ? liste : host.list;
    a.def = a.choix !== null ? host.list[a.choix % host.list.length] : choisir[Math.floor(rand() * choisir.length)]; a.dit = dit;
  }
  commencer(a) {
    const p = this.game.players[0], host = this.hote(p, a.lieu), D = this.croix.defis;
    this.attente = null; a.rouleaux?.remove();
    if (!host) return void this.rate(a);
    // Au tournoi, on s'affronte : un lieu qui n'a que des épreuves en équipe laisse sa place.
    if (a.duel && a.echec && a.def.team) return void this.rate(a);
    D.graine = a.graine; if (a.niveau !== undefined) D.niveau = a.niveau;
    D.play(p, host, a.def); D.graine = null;
    this.epreuve = { lieu: a.lieu, def: a.def, index: host.list.indexOf(a.def), runs: this.game.players.map((q) => D.runs.get(q)).filter(Boolean), finis: [] };
    a.pret?.(this.epreuve);
  }
  rate(a) { this.attente = null; a.rouleaux?.remove(); this.croix.defis.niveau = undefined; if (a.echec) a.echec(); else this.game.toast('Ce lieu se repose : un autre tirage ?'); }

  // Les trois rouleaux : le lieu s'arrête le premier, puis les réglages et le défi.
  rouler(lieu) {
    const box2 = d('div', 'tirage'), f = d('div', 'feuille'); f.append(d('h3', '', 'Tout au hasard'));
    for (const t of ['Le lieu', 'Les réglages', 'Le défi']) { const r = d('p', 'rouleau tourne'); r.append(d('small', '', t), d('strong', '', '…')); f.append(r); }
    box2.append(f); document.body.append(box2); box2.lieu = lieu; return box2;
  }
  tourner(a, dt) {
    const r = a.rouleaux, lignes = r.querySelectorAll('.rouleau'), mot = (i, text, fini) => { const s = lignes[i].querySelector('strong'); if (s.textContent !== text) s.textContent = text; if (fini && lignes[i].classList.contains('tourne')) { lignes[i].classList.remove('tourne'); sound.star(); } };
    a.tic = (a.tic ?? 0) - dt; const tic = a.tic <= 0; if (tic) { a.tic = 0.07; sound.click(1); }
    const hasard = (l) => l[Math.floor(Math.random() * l.length)];
    if (a.t < 1.5) { if (tic) mot(0, hasard(this.lieux).name); } else { mot(0, `${a.lieu.name} · ${GENRES[a.lieu.genre]}`, true); if (a.partir) { a.partir(); a.partir = null; } }
    if (!a.def) { if (tic) { mot(1, hasard(['Petit', 'Immense', 'La nuit', 'En hiver', 'Très rapide', 'Arc-en-ciel', 'Au ralenti', 'Doré'])); mot(2, hasard(['Course', 'Mémoire', 'Adresse', 'Rythme', 'Duel', 'Vitesse'])); } return; }
    if (a.pretA === undefined) a.pretA = a.t;
    const u = a.t - a.pretA; if (u > 0.5) mot(1, a.dit.length ? a.dit.slice(0, 3).map(([t, v]) => `${t} : ${v.toLowerCase()}`).join(', ') : 'Les vôtres, tels quels', true); else if (tic) mot(1, hasard(['Petit', 'Immense', 'La nuit']));
    if (u > 1.3) mot(2, a.def.name, true); else if (tic) mot(2, hasard(['Course', 'Mémoire', 'Adresse', 'Rythme']));
    if (u > 2.8) this.commencer(a);
  }

  // ---------- 42. Tout au hasard ----------
  hasard() {
    this.fermer(); this.arreter();
    const libres = this.lieux.filter((l) => !this.recents.includes(l)), lieu = libres[Math.floor(Math.random() * libres.length)];
    this.recents = [...this.recents.slice(-11), lieu]; this.partie = { genre: 'hasard' };
    this.lancer(lieu, { rouleaux: true });
  }

  // ---------- 43. Le défi du jour ----------
  duJour() {
    const r = dayRandom(43), lieu = this.lieux[Math.floor(r() * this.lieux.length)];
    return { lieu, graine: 1 + Math.floor(r() * 1e9), rand: dayRandom(44) };
  }
  jour() {
    const q = this.duJour(), j = lire('parc.jour', {}), ici = j.date === today() ? j : null, tete = d('div', 'jour');
    tete.append(d('p', 'grand', q.lieu.name), d('p', 'note', GENRES[q.lieu.genre]));
    if (ici) for (const [n, v] of Object.entries(ici.scores ?? {})) tete.append(d('p', 'note', `Joueur ${n} : ${v.win ? 'réussi' : 'à retenter'} · ${v.texte}`));
    this.show('Le défi du jour', 'Mêmes réglages, même tirage, même difficulté pour les deux joueurs. Il change à minuit.', [
      { label: ici ? 'Retenter le défi' : 'Relever le défi', sub: ici ? 'Votre meilleur résultat est gardé' : '30 jetons à la première réussite', run: () => this.joueJour(q) },
      { label: 'Retour', run: () => this.home() }], tete);
  }
  joueJour(q = this.duJour()) { this.fermer(); this.arreter(); this.partie = { genre: 'jour' }; this.lancer(q.lieu, { rand: q.rand, graine: q.graine, niveau: 2 }); }
  noteJour(run, win) {
    const t = today(), vieux = lire('parc.jour', {}), hier = today(new Date(Date.now() - 864e5));
    const j = vieux.date === t ? vieux : { date: t, scores: {}, serie: vieux.date === hier ? (vieux.serie ?? 0) + 1 : 1 };
    const format = run.def.result ?? run.kind.result ?? ((r) => `Score : ${r.score}`), low = run.def.low ?? run.kind.low, avant = j.scores[run.p.n];
    const mieux = !avant || (win && !avant.win) || (win === avant.win && (low ? run.score < avant.score : run.score > avant.score));
    if (mieux) j.scores[run.p.n] = { win, score: run.score, texte: format(run) };
    if (win && !j.prime) { j.prime = true; this.game.envie?.()?.give(30); this.game.toast('Défi du jour réussi : 30 jetons !'); }
    ecrire('parc.jour', j);
  }

  // ---------- 44. Le tournoi ----------
  tournoi() {
    const c = lire('parc.coupes', { 1: 0, 2: 0 }), tete = d('div', 'jour'); tete.append(d('p', 'note', `Coupes gagnées : joueur 1, ${c[1] ?? 0} · joueur 2, ${c[2] ?? 0}`));
    this.show('Le tournoi', this.solo ? 'Cinq épreuves tirées au hasard contre Tourbi, un rival imaginaire dont les points sont tirés au sort. Invitez un ami pour un vrai duel !' : 'Cinq épreuves tirées au hasard. Trois points au vainqueur, un point chacun en cas d’égalité.', [
      { label: 'Commencer le tournoi', sub: 'Cinq lieux surprises', run: () => this.ouvrirTournoi() },
      ...(this.solo ? [{ label: 'Jouer à deux', sub: 'Le joueur 2 rejoint la partie', run: () => { this.game.joinSecond?.(); this.tournoi(); } }] : []),
      { label: 'Retour', run: () => this.home() }], tete);
  }
  ouvrirTournoi() {
    this.arreter(); const l = [...this.lieux], liste = [];
    // Un lieu de chaque genre, si possible : le tournoi fait voyager.
    for (const genre of ['manege', 'neige', 'chateau', 'baie', 'maison'].sort(() => Math.random() - 0.5)) { const g = l.filter((x) => x.genre === genre); liste.push(g[Math.floor(Math.random() * g.length)]); }
    this.partie = { genre: 'tournoi', liste, i: 0, points: [0, 0], detail: [] }; this.tableau();
  }
  tableau() {
    const T = this.partie, noms = this.solo ? ['Vous', 'Tourbi'] : ['Joueur 1', 'Joueur 2'], t = d('div', 'tournoi'), fini = T.i >= 5;
    noms.forEach((n, k) => { const s = d('p', T.points[k] > T.points[1 - k] ? 'tete' : ''); s.append(d('b', '', n), d('strong', '', String(T.points[k]))); t.append(s); });
    const ol = d('ol'); for (let i = 0; i < 5; i++) { const li = d('li', i < T.i ? 'fait' : i === T.i ? 'ici' : ''), q = T.detail[i]; li.append(d('span', '', q ? q.nom : i === T.i ? T.liste[i].name : 'Épreuve surprise'), d('b', '', q ? `${q.pts[0]} – ${q.pts[1]}` : i === T.i ? 'À suivre' : '?')); ol.append(li); } t.append(ol);
    this.show('Le tournoi', `Épreuve ${Math.min(5, T.i + 1)} sur 5`, fini ? [{ label: 'La remise de la coupe', run: () => this.coupe() }] : [
      { label: T.i ? 'Épreuve suivante' : 'Première épreuve', sub: T.liste[T.i].name, run: () => this.manche() }, { label: 'Abandonner le tournoi', run: () => { this.arreter(); this.fermer(); } }], t);
  }
  manche() {
    const T = this.partie; this.fermer();
    this.lancer(T.liste[T.i], { duel: !this.solo, regler: true, echec: () => { const g = this.lieux.filter((x) => x.genre !== 'manege' && !T.liste.includes(x)); T.liste[T.i] = g[Math.floor(Math.random() * g.length)]; this.manche(); } });
  }
  finManche() {
    const T = this.partie, E = this.epreuve, [a, b] = E.finis; let pts;
    if (this.solo || E.runs.length < 2) { const win = a.over.win; pts = [win ? 3 : a.score > 0 ? 1 : 0, [0, 1, 1, 3, 3][Math.floor(Math.random() * 5)]]; }
    else if (!b || E.def.team) pts = [1, 1];
    else { const best = this.croix.defis.winner(a, b); pts = !best ? [1, 1] : best.p.n === 1 ? [3, 0] : [0, 3]; }
    T.points[0] += pts[0]; T.points[1] += pts[1]; T.detail[T.i] = { nom: `${E.lieu.name} : ${E.def.name}`, pts }; T.i++;
  }
  coupe() {
    const T = this.partie, [a, b] = T.points, gagnant = a === b ? 0 : a > b ? 1 : 2, { game } = this, c = lire('parc.coupes', { 1: 0, 2: 0 });
    this.fermer(); this.partie = null; if (gagnant && !(gagnant === 2 && this.solo)) { c[gagnant] = (c[gagnant] ?? 0) + 1; ecrire('parc.coupes', c); game.envie?.()?.give(40); }
    this.ensemble.goPlace(0, 9, 'La remise de la coupe');
    // Au centre de la Place, bien dégagée, les joueurs et la caméra tournés vers le podium.
    game.players.forEach((p, i) => { p.walk.pos.set(i * 1.4 - (game.players.length - 1) * 0.7, 0, 9); p.walk.facing = Math.PI; p.walk.camYaw = 0; });
    const w = game.players[0].walk, g = group(game.scene, w.pos.x + Math.sin(w.facing) * 6, 0, w.pos.z + Math.cos(w.facing) * 6, w.facing + Math.PI), or = paint('#ffc531', { rough: 0.16, metal: 0.85 }), titre = gagnant ? (this.solo ? (gagnant === 1 ? 'Vous gagnez la coupe !' : 'Tourbi garde la coupe !') : `Joueur ${gagnant} gagne la coupe !`) : 'Égalité : la coupe se partage !';
    [[0, 1.1, '#e2475f', '1'], [-1.9, 0.75, '#3f7fd8', '2'], [1.9, 0.5, '#2fa85f', '3']].forEach(([x, h, k, n]) => { put(g, box(1.8, h, 1.6, 0.06), paint(k), [x, h / 2, 0]); const s = board(n, k, 0.8, 0.5); s.position.set(x, h * 0.55, 0.83); g.add(s); });
    const C = group(g, 0, 1.1, 0); put(C, box(0.9, 0.3, 0.9, 0.05), paint('#2b2440'), [0, 0.15, 0]); put(C, cyl(0.16, 0.4, 0.55, 24), or, [0, 0.57, 0]); put(C, ball(0.16, 18, 12), or, [0, 0.9, 0]);
    put(C, new THREE.LatheGeometry([[0.05, 0], [0.38, 0.1], [0.6, 0.45], [0.7, 1], [0.76, 1.05], [0.66, 1.03], [0.52, 0.5], [0.05, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 36), or, [0, 0.98, 0]);
    for (const k of [-1, 1]) put(C, new THREE.TorusGeometry(0.36, 0.06, 10, 24, Math.PI), or, [k * 0.64, 1.6, 0], [0, 0, k * -Math.PI / 2]); put(C, ring(0.78, 0.05, 36), or, [0, 2.03, 0]);
    const s = board(titre, '#8b4fc4', 5.4, 0.9); s.position.set(0, 4.5, 0); g.add(s); lamps(g, Array.from({ length: 12 }, (_, i) => [-2.6 + i * 0.47, 3.9 + Math.sin(i * 1.1) * 0.08, 0])); applyStyle(g);
    this.ceremonie?.g.removeFromParent(); this.ceremonie = { g, C, t: 0, tir: 0 }; sound.cheer?.(); sound.star(); parler(titre, { force: true }); game.toast(`${titre} ${Math.max(a, b)} à ${Math.min(a, b)}.`);
    game.players.forEach((p) => { if (!gagnant || p.n === gagnant) p.walk.perform?.(0); });
  }

  // ---------- 49. La visite guidée ----------
  visite() { this.fermer(); this.arreter(); this.partie = { genre: 'visite', i: -1, temps: 180, barre: this.barre() }; this.etape(); }
  barre() {
    const b = d('div', 'visite'), t = d('p'), s = d('small'); b.append(t, s);
    for (const [label, run] of [['Étape suivante', () => this.etape()], ['Arrêter la visite', () => { this.arreter(); this.game.toast('La visite s’arrête ici. Revenez quand vous voulez !'); }]]) { const q = d('button', 'chip', label); q.type = 'button'; q.addEventListener('click', () => { q.blur(); run(); }); b.append(q); }
    document.body.append(b); b.t = t; b.s = s; return b;
  }
  etape() {
    const V = this.partie; if (V?.genre !== 'visite' || this.attente) return;
    if (++V.i >= VISITE.length) { this.arreter(); parler('Merci de votre visite !', { force: true }); return void this.show('La visite est terminée', 'Sept nouveautés en trois minutes. Laquelle avez-vous préférée ?', [...VISITE.map(([genre, spot]) => { const l = this.lieux.find((x) => x.genre === genre && x.spot === spot); return { label: l.name, sub: 'Y retourner', run: () => { this.fermer(); this.lancer(l, { regler: false }); } }; }), { label: 'Fermer', run: () => this.fermer() }]); }
    const [genre, spot, dit, choix] = VISITE[V.i], lieu = this.lieux.find((x) => x.genre === genre && x.spot === spot);
    V.reste = null; V.barre.t.textContent = lieu.name; V.barre.s.textContent = `Étape ${V.i + 1} sur ${VISITE.length}`;
    this.lancer(lieu, { regler: false, choix, niveau: 1, pret: () => { V.reste = 21; parler(dit, { force: true }); this.game.toast(dit); }, echec: () => this.etape() });
  }

  // ---------- La suite d'une épreuve ----------
  // Appelé quand une épreuve se termine, pour chaque joueur.
  fini(run) {
    const E = this.epreuve; if (!E?.runs.includes(run) || E.finis.includes(run)) return;
    E.finis.push(run); const G = this.partie?.genre;
    if (G === 'jour') this.noteJour(run, run.over.win);
    if (E.finis.length >= E.runs.length || E.def.team) { E.clos = true; this.croix.defis.niveau = undefined; if (G === 'tournoi') { this.finManche(); E.attend = 6; } if (G === 'visite') E.attend = 2.5; }
  }
  // « Suite » sur la carte du résultat : vrai si l'on s'en occupe ici.
  suite(run) {
    const E = this.epreuve, G = this.partie?.genre; if (!E?.clos || !(E.runs.includes(run) || E.runs.includes(run.lead)) || !G) return false;
    if (G === 'visite') { this.epreuve = null; this.etape(); return true; }
    this.epreuve = null; for (const p of this.game.players) this.croix.defis.close(p);
    if (G === 'tournoi') this.tableau();
    if (G === 'jour') { this.partie = null; this.jour(); }
    if (G === 'hasard') { const r = run.over; this.show('Tout au hasard', r.win ? 'Gagné ! Et si l’on recommençait ailleurs ?' : 'Le hasard fera mieux la prochaine fois.', [{ label: 'Encore un tirage', sub: 'Un autre lieu, d’autres réglages', run: () => this.hasard() }, { label: 'Rejouer cette épreuve', sub: E.def.name, run: () => { this.fermer(); this.lancer(E.lieu, { regler: false, choix: E.index }); } }, { label: 'Rester ici', run: () => { this.partie = null; this.fermer(); } }]); }
    return true;
  }
  arreter() {
    if (this.partie?.barre) this.partie.barre.remove(); this.attente?.rouleaux?.remove(); this.attente = null; this.partie = null; this.epreuve = null; this.croix.defis.niveau = undefined; this.cache.finir(false);
    for (const p of this.game.players) this.croix.defis.close(p);
  }

  update(dt, time) {
    const a = this.attente, { app } = this.game;
    if (a) {
      a.t += dt; const tous = this.game.players.every((p) => this.hote(p, a.lieu)), un = this.hote(this.game.players[0], a.lieu);
      if (!a.partir && !a.def && a.t > 0.5 && (tous || (un && a.t > 6))) { a.sur += dt; if (a.sur > 0.35) this.tirer(a); }
      if (a.rouleaux) this.tourner(a, dt); else if (a.def) this.commencer(a);
      if (this.attente === a && a.t > 40) this.rate(a);
      return;
    }
    const E = this.epreuve, V = this.partie;
    // Une partie quittée avant la fin : le tournoi et la visite continuent, le reste s'arrête.
    if (E && !E.clos && E.runs.every((r) => this.croix.defis.runs.get(r.p) !== r)) { this.epreuve = null; this.croix.defis.niveau = undefined; if (V?.genre === 'visite') return void this.etape(); if (V?.genre === 'tournoi') { V.detail[V.i] = { nom: `${E.lieu.name} : abandon`, pts: [0, 0] }; V.i++; return void this.tableau(); } this.partie = null; }
    else if (E?.clos && E.attend !== undefined && (E.attend -= dt) <= 0) this.suite(E.finis[0]);
    if (V?.genre === 'visite' && V.reste !== null && V.reste !== undefined) {
      V.temps -= dt; V.reste -= dt; V.barre.hidden = app.mode !== 'walk'; const s = `Étape ${V.i + 1} sur ${VISITE.length} · ${Math.max(0, Math.ceil(V.reste))} s`; if (V.barre.s.textContent !== s) V.barre.s.textContent = s;
      if (V.reste <= 0) { this.epreuve = null; V.reste = null; this.etape(); }
    }
    const C = this.ceremonie;
    if (C) { C.t += dt; C.C.rotation.y = C.t * 0.9; if ((C.tir -= dt) <= 0) { C.tir = 1.1; this.game.confetti.burst(new THREE.Vector3(C.g.position.x + Math.random() * 4 - 2, 3.4, C.g.position.z), 60, 5, 0.5, ['#ffc531', '#ff5d97', '#3fb8ff'][Math.floor(Math.random() * 3)]); } if (C.t > 22) { C.g.removeFromParent(); this.ceremonie = null; } }
    this.cache.update(dt, time); this.tresor.update(dt, time);
  }
}
