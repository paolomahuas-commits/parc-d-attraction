// 46. La chasse au trésor : une carte codée désigne un lieu ; on y trouve un coffre, un morceau de la carte et
// le message suivant. Le dernier message révèle la croix où creuser.
import { THREE, applyStyle } from '../core.js';
import { box, cyl, ball, put, paint, glow, group, ring } from '../park/kit.js';
import { freeSpot } from '../transport.js';
import { parler } from '../voix.js';
import { sound } from '../audio.js';
import { t as tr } from '../fete/langue.js';

const CLE = 'parc.tresor';
// Le lieu, puis une devinette pour ceux que le code résiste.
const INDICES = {
  neige: { 'Chausser les patins': 'On y tourne en rond sur un miroir gelé.', 'Bâtir un igloo': 'Une maison sans briques, qui craint le soleil.', 'Pêcher sous la glace': 'Un trou, une ligne, et beaucoup de patience.', 'Mener le traîneau à chiens': 'Ici, le moteur aboie.', 'Sauter à ski': 'On y vole quelques secondes, les planches aux pieds.' },
  chateau: { 'Monter sur le dragon': 'Il a des ailes, des cornes, et vous invite sur son dos.', 'S’asseoir au banquet': 'Le roi vous y attend, la serviette autour du cou.', 'Composer votre blason': 'Un écu, un animal, deux couleurs : voilà votre nom.', 'S’occuper de l’œuf': 'Quelqu’un va bientôt casser sa coquille.', 'S’installer dans la catapulte': 'Le chemin le plus court pour passer par-dessus les murs.' },
  baie: { 'Monter au phare': 'Il veille toute la nuit et n’a qu’un seul œil.', 'Ramasser un galet': 'Plat et rond, il rebondit sur l’eau.', 'Regarder un film': 'Un écran, des étoiles, du sable entre les orteils.', 'Allumer le barbecue': 'Ça grésille, ça sent bon, et gare aux mouettes.', 'Prendre un seau': 'À marée basse, les coquillages se cachent ici.' },
  maison: { 'Ouvrir le dressing': 'On y entre soi-même, on en sort astronaute.', 'Inventer une danse': 'Le sol y change de couleur sous vos pas.', 'Retrouver mon animal': 'Quelqu’un vous y attend en remuant la queue.', 'Ouvrir mon journal': 'Toute votre journée y est écrite.' },
};
const CODES = [['Les symboles', 'symboles'], ['Le miroir', 'miroir'], ['L’alphabet décalé', 'cesar'], ['Les voyelles envolées', 'voyelles'], ['Les lettres mélangées', 'melange'], ['À l’envers', 'envers'], ['Un peu de tout', 'tout']];
const LONGUEURS = [['Trois étapes', 3], ['Quatre étapes', 4], ['Cinq étapes', 5], ['Six étapes', 6], ['Huit étapes', 8]];
const SIGNES = '★☾☀♥♣♦♠♪⚑⚓✿❄✈☂☕⚽✂⌂◆●■▲⬟✚☁⚡';
const sansAccent = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toUpperCase();
const d = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const melanger = (l, r = Math.random) => l.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);

export class Tresor {
  constructor(a) {
    this.a = a; this.game = a.game; this.regles = { code: 6, long: 1 }; this.coffre = null; this.chasse = null;
    try { const s = JSON.parse(localStorage.getItem(CLE)); if (s?.regles) Object.assign(this.regles, s.regles); if (s?.chasse?.liste) this.chasse = s.chasse; } catch { /* partie illisible */ }
    this.bouton = d('button', 'chip carte-tresor', 'Ma carte au trésor'); this.bouton.type = 'button'; this.bouton.hidden = true; this.bouton.addEventListener('click', () => { this.bouton.blur(); this.carte(); }); document.body.append(this.bouton);
    // Là où les flèches ne servent à rien d'autre, celle du bas ouvre la carte.
    this.game.park.plus.ctx.zones.push((p) => (this.actif && !p.guest.riding ? { down: { label: 'Ma carte', run: () => this.carte() } } : null));
  }
  get actif() { return Boolean(this.chasse); }
  garder() { try { localStorage.setItem(CLE, JSON.stringify({ regles: this.regles, chasse: this.chasse })); } catch { /* mémoire pleine */ } }
  menu() {
    if (this.actif) return this.carte();
    this.a.show('La chasse au trésor', 'Déchiffrez la carte, trouvez le lieu, ouvrez le coffre : chaque coffre cache un morceau de la carte.', [
      { label: 'Partir à l’aventure', sub: 'Un nouveau trésor, tiré au hasard', run: () => this.ouvrir() },
      { label: 'Le code secret', sub: CODES[this.regles.code][0], run: () => { this.regles.code = (this.regles.code + 1) % CODES.length; this.garder(); this.menu(); } },
      { label: 'La longueur', sub: LONGUEURS[this.regles.long][0], run: () => { this.regles.long = (this.regles.long + 1) % LONGUEURS.length; this.garder(); this.menu(); } },
      { label: 'Retour', run: () => this.a.home() }]);
  }
  ouvrir() {
    const n = LONGUEURS[this.regles.long][1], genres = Object.keys(INDICES), liste = [], codes = CODES.slice(0, 6).map((c) => c[1]);
    for (let i = 0; liste.length < n; i++) { const genre = genres[(i + (this.decale ??= Math.floor(Math.random() * 4))) % 4], libres = Object.keys(INDICES[genre]).filter((s) => !liste.some((q) => q.spot === s)); if (!libres.length) continue; const choix = CODES[this.regles.code][1]; liste.push({ genre, spot: libres[Math.floor(Math.random() * libres.length)], code: choix === 'tout' ? codes[Math.floor(Math.random() * 6)] : choix, cle: 1 + Math.floor(Math.random() * 5) }); }
    // La croix tombe sur une pelouse ou une allée bien dégagée, loin des rails.
    const { park, walk } = this.game; let ici = { x: 0, z: 24 };
    for (let k = 0; k < 40; k++) { const a = Math.random() * 6.28, r = 24 + Math.random() * 70, s = freeSpot(park, walk, Math.sin(a) * r, Math.cos(a) * r, 4); if (s && Math.hypot(s.x, s.z) > 18 && !park.allRides.some((q) => q.spot && Math.hypot(q.spot.x - s.x, q.spot.z - s.z) < 9)) { ici = s; break; } }
    this.chasse = { liste: melanger(liste), i: 0, aides: 0, debut: Date.now(), signes: melanger([...SIGNES]).join(''), croix: { x: Math.round(ici.x), z: Math.round(ici.z) } };
    this.garder(); this.a.arreter(); sound.star(); this.carte();
  }
  nom(q) { const l = this.a.lieux.find((x) => x.genre === q.genre && x.spot === q.spot); return l ? tr(l.name) : q.spot; }
  coder(text, q) {
    const T = sansAccent(text), S = [...this.chasse.signes];
    if (q.code === 'symboles') return T.replace(/[A-Z]/g, (c) => `${S[c.charCodeAt(0) - 65]}\uFE0E`);
    if (q.code === 'cesar') return T.replace(/[A-Z]/g, (c) => String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + q.cle) % 26)));
    if (q.code === 'voyelles') return T.replace(/[AEIOUY]/g, '•');
    if (q.code === 'envers') return [...T].reverse().join('');
    if (q.code === 'melange') { let k = q.cle; return T.split(' ').map((m) => (m.length < 4 ? m : m[0] + melanger([...m.slice(1)], () => ((k = (k * 73 + 41) % 997) / 997)).join(''))).join(' '); }
    return T; // le miroir se dessine retourné
  }
  // ---------- La carte ----------
  dessin() {
    const C = this.chasse, n = C.liste.length, q = C.liste[C.i], c = d('canvas', 'parchemin'), g = c.getContext('2d'); c.width = 760; c.height = 430;
    g.fillStyle = '#ecd6a4'; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, e = 1 + Math.sin(i * 5.3) * 0.012, x = 380 + Math.sign(Math.cos(a)) * Math.min(366, Math.abs(Math.cos(a)) * 560) * e, y = 215 + Math.sign(Math.sin(a)) * Math.min(203, Math.abs(Math.sin(a)) * 330) * e; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.fill(); g.save(); g.clip();
    for (let i = 0; i < 22; i++) { g.globalAlpha = 0.06; g.fillStyle = '#7a4a18'; g.beginPath(); g.ellipse((i * 131) % 760, (i * 211) % 430, 60 + (i % 4) * 20, 30 + (i % 3) * 16, i, 0, 7); g.fill(); } g.globalAlpha = 1;
    // Les morceaux trouvés dessinent peu à peu le plan du parc.
    const M = { x: 560, y: 215, k: 0.95 }, parts = Math.round((C.i / n) * 12); g.strokeStyle = '#6b4320'; g.lineWidth = 2; g.strokeRect(M.x - 168, M.y - 168, 336, 336);
    for (let i = 0; i < 12; i++) { const x = M.x - 168 + (i % 4) * 84, y = M.y - 168 + Math.floor(i / 4) * 112; if ((i * 5) % 12 < parts) continue; g.fillStyle = '#d9bd84'; g.fillRect(x, y, 84, 112); g.strokeStyle = 'rgba(107,67,32,.5)'; g.strokeRect(x, y, 84, 112); g.fillStyle = 'rgba(107,67,32,.45)'; g.font = '700 30px system-ui'; g.textAlign = 'center'; g.fillText('?', x + 42, y + 66); }
    g.save(); g.beginPath(); for (let i = 0; i < 12; i++) if ((i * 5) % 12 < parts) g.rect(M.x - 168 + (i % 4) * 84, M.y - 168 + Math.floor(i / 4) * 112, 84, 112); g.clip();
    const P = (x, z) => [M.x + x * M.k, M.y + z * M.k]; g.strokeStyle = '#8a5a2a'; g.fillStyle = '#8a5a2a'; g.lineWidth = 4; g.setLineDash([9, 8]); g.beginPath(); g.arc(...P(0, 0), 19, 0, 7); g.moveTo(...P(0, 150)); g.lineTo(...P(0, -130)); g.moveTo(...P(-150, 0)); g.lineTo(...P(150, 0)); g.stroke(); g.setLineDash([]); g.font = '600 15px Georgia,serif'; g.textAlign = 'center';
    for (const r of this.game.park.allRides) if (r.spot && Math.abs(r.spot.x) < 165 && Math.abs(r.spot.z) < 165) { const [x, y] = P(r.spot.x, r.spot.z); g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 6, y + 5); g.lineTo(x - 6, y + 5); g.closePath(); g.fill(); } g.fillText(tr('La Place'), ...P(0, 5));
    if (C.i >= n) { const [x, y] = P(C.croix.x, C.croix.z); g.strokeStyle = '#d8263a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 13, y - 13); g.lineTo(x + 13, y + 13); g.moveTo(x + 13, y - 13); g.lineTo(x - 13, y + 13); g.stroke(); } g.restore();
    // Le message codé, à gauche.
    g.fillStyle = '#4a2a10'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 22px Georgia,serif'; g.fillText(C.i < n ? `${tr('Message')} ${C.i + 1} / ${n}` : tr('La croix est révélée !'), 205, 52);
    const ecrire = (text, y, font, max = 330, pas = 40) => { g.font = font; let l = ''; for (const m of text.split(' ')) { if (l && g.measureText(`${l} ${m}`).width > max) { g.fillText(l, 205, y); y += pas; l = m; } else l = l ? `${l} ${m}` : m; } g.fillText(l, 205, y); return y + pas; };
    if (q) {
      g.save(); if (q.code === 'miroir') { g.translate(410, 0); g.scale(-1, 1); } const y = ecrire(this.coder(this.nom(q), q), 120, '700 31px Georgia,"Segoe UI Symbol",serif'); g.restore();
      // La clé du code : toujours de quoi commencer.
      const lettres = [...new Set(sansAccent(this.nom(q)).replace(/[^A-Z]/g, ''))]; let cle = { miroir: 'Regardez-le dans une glace.', voyelles: 'Le vent a emporté A, E, I, O, U et Y.', envers: 'Lisez en commençant par la fin.', melange: 'Seule la première lettre est à sa place.' }[q.code];
      if (q.code === 'cesar') cle = `A = ${String.fromCharCode(65 + q.cle)}, B = ${String.fromCharCode(66 + q.cle)}, C = ${String.fromCharCode(67 + q.cle)}…`; if (q.code === 'symboles') cle = lettres.slice(0, Math.ceil(lettres.length * 0.6)).map((l) => `${[...C.signes][l.charCodeAt(0) - 65]}\uFE0E = ${l}`).join('   ');
      g.globalAlpha = 0.8; const y2 = ecrire(tr(cle), Math.max(y + 20, 236), 'italic 600 20px Georgia,"Segoe UI Symbol",serif', 330, 28); g.globalAlpha = 1; if (q.aide) ecrire(tr(INDICES[q.genre][q.spot]), Math.max(y2 + 16, 318), '600 20px Georgia,serif', 330, 27);
    } else ecrire(tr('Rendez-vous sur la croix, dans le grand parc, et creusez !'), 130, 'italic 600 24px Georgia,serif', 320, 34);
    g.restore(); return c;
  }
  carte() {
    const C = this.chasse, q = C.liste[C.i], fin = !q;
    this.a.show('Ma carte au trésor', fin ? 'Tous les morceaux sont réunis.' : 'Quel lieu se cache derrière ce message ? Un coffre vous y attend.', [
      { label: 'Je pars chercher', sub: fin ? 'Dans le grand parc' : 'À pied, ou par « Tout le parc en un clic »', run: () => { this.a.fermer(); this.a.ensemble.walkMode(); } },
      ...(fin ? [{ label: 'Aller sur la Place', run: () => this.a.ensemble.goPlace(0, 20, 'La Place') }] : [
        { label: 'Choisir le lieu', sub: 'Répondre, et y aller si c’est juste', run: () => this.repondre() },
        { label: q.aide ? 'La devinette est sur la carte' : 'Une devinette', disabled: Boolean(q.aide), sub: q.aide ? '' : 'Pour vous mettre sur la voie', run: () => { q.aide = true; C.aides++; this.garder(); this.carte(); } }]),
      { label: 'Abandonner la chasse', run: () => { this.chasse = null; this.ranger(); this.garder(); this.a.fermer(); } }], this.dessin());
  }
  repondre() {
    const C = this.chasse, q = C.liste[C.i], autres = melanger(this.a.lieux.filter((l) => l.genre !== 'manege' && l.spot !== q.spot)).slice(0, 5), bon = this.a.lieux.find((l) => l.genre === q.genre && l.spot === q.spot);
    this.a.show('Ma carte au trésor', 'Quel lieu faut-il comprendre ?', [{ label: 'Relire la carte', run: () => this.carte() }, ...melanger([bon, ...autres]).map((l) => ({ label: l.name, run: () => {
      if (l !== bon) { C.aides++; this.garder(); sound.boing(); this.game.toast('Le message dit autre chose…'); return void this.carte(); }
      sound.star(); this.a.fermer(); const E = this.a.ensemble; ({ neige: () => E.goSnow(false, q.spot), chateau: () => E.goCastle(q.spot), baie: () => E.goBaie(q.spot), maison: () => E.goMaison(q.spot) })[q.genre]();
    } }))], this.dessin());
  }
  // ---------- Le coffre ----------
  poser(x, y, z, final) {
    const g = group(this.game.scene, x, y, z), bois = paint('#8a5228', { rough: 0.8 }), or = paint('#ffc531', { rough: 0.25, metal: 0.7 }), k = final ? 1.5 : 1; g.scale.setScalar(k);
    put(g, box(1, 0.5, 0.66, 0.04), bois, [0, 0.27, 0]); for (const s of [-0.38, 0.38]) put(g, box(0.1, 0.52, 0.7, 0.02), or, [s, 0.27, 0]); const c = group(g, 0, 0.52, -0.33); put(c, cyl(0.33, 0.33, 0.98, 22).rotateZ(Math.PI / 2), bois, [0, 0, 0.33], null, [1, 0.8, 1]); for (const s of [-0.38, 0.38]) put(c, cyl(0.345, 0.345, 0.1, 22).rotateZ(Math.PI / 2), or, [s, 0, 0.33], null, [1, 0.8, 1]); put(c, box(0.18, 0.2, 0.08, 0.02), or, [0, 0, 0.68]);
    for (let i = 0; i < 12; i++) put(g, ball(0.1, 9, 6), i % 3 ? or : paint(['#ff5d8f', '#3fb8ff', '#5fd08a'][i % 3] ?? '#ff5d8f'), [Math.sin(i * 2.1) * 0.32, 0.48, Math.cos(i * 2.1) * 0.18], null, [1, 0.5, 1]);
    const rayon = put(g, cyl(0.03, 0.12, 26, 12), glow('#ffe58a', 0.9, 2.2), [0, 13, 0]); put(g, ring(1.3, 0.07, 36), glow('#ffd23f', 1, 2.4), [0, 0.07, 0]); rayon.castShadow = false; applyStyle(g); this.coffre = { g, c, rayon, t: 0, ouvert: 0, final }; if (final) g.position.y = y - 1.2;
  }
  ranger() { this.coffre?.g.removeFromParent(); this.coffre = null; }
  update(dt) {
    const C = this.chasse, { app, players, park, walk } = this.game; this.bouton.hidden = !C || app.mode !== 'walk' || Boolean(this.a.partie) || park.croix.defis.runs.size > 0; if (!C) return;
    const q = C.liste[C.i];
    if (!this.coffre) {
      if (q) { const s = park.spots.find((o) => o.label === q.spot); if (!s || !players.some((p) => Math.hypot(p.walk.pos.x - s.x, p.walk.pos.z - s.z) < 90)) return; const w = players[0].walk; if (w.away) return; const x = s.x + 3.2, z = s.z - 1.6; this.poser(x, w.floorAt(x, z), z, false); } else if (!players[0].walk.course) { const s = freeSpot(park, walk, C.croix.x, C.croix.z, 1.6) ?? C.croix; this.poser(s.x, 0, s.z, true); }
      return;
    }
    const K = this.coffre, at = K.g.position; K.t += dt; K.rayon.rotation.y += dt; K.rayon.scale.x = K.rayon.scale.z = 1 + Math.sin(K.t * 3) * 0.15;
    if (K.ouvert) { K.ouvert += dt; if (K.final) at.y += (0 - at.y) * Math.min(1, dt * 2.4); K.c.rotation.x = -Math.min(1.9, Math.max(0, K.ouvert - (K.final ? 1.2 : 0)) * 3); if (K.ouvert > (K.final ? 5 : 2.2)) { const fin = K.final; this.ranger(); fin ? this.gagne() : this.carte(); } return; }
    if (players.some((p) => !p.guest.riding && !p.walk.away && Math.hypot(p.walk.pos.x - at.x, p.walk.pos.z - at.z) < 2)) {
      K.ouvert = 0.01; sound.star(); this.game.confetti.burst(new THREE.Vector3(at.x, at.y + (K.final ? 2.6 : 1.4), at.z), K.final ? 160 : 70, 5, 0.5, '#ffc531'); C.i++; if (C.i > C.liste.length) C.i = C.liste.length; this.garder();
      const text = K.final ? 'Le trésor est à vous !' : 'Un morceau de la carte !'; parler(text, { force: true }); this.game.toast(text);
    } else if (!players.some((p) => Math.hypot(p.walk.pos.x - at.x, p.walk.pos.z - at.z) < 400)) this.ranger();
  }
  gagne() {
    const C = this.chasse, min = Math.max(1, Math.round((Date.now() - C.debut) / 60000)), prix = Math.max(30, 20 + C.liste.length * 15 - C.aides * 5); this.chasse = null; this.garder(); this.game.envie?.()?.give(prix); sound.cheer?.();
    this.a.show('Le trésor est à vous !', `${C.liste.length} messages déchiffrés en ${min} minute${min > 1 ? 's' : ''}, ${C.aides} aide${C.aides > 1 ? 's' : ''}. Vous gagnez ${prix} jetons.`, [{ label: 'Une autre chasse', run: () => this.menu() }, { label: 'Fermer', run: () => this.a.fermer() }]);
  }
}
