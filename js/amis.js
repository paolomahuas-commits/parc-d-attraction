// 41. Six passants qui ont un prénom et de la mémoire : ils vous reconnaissent, rappellent ce que vous avez
// fait ensemble, et viennent avec vous dans tous les lieux quand vous les invitez.
import { THREE } from './core.js';
import { board, glow, group, put, ring } from './park/kit.js';
import { Visitor } from './park/crowd.js';
import { route } from './habitants.js';
import { parler } from './voix.js';
import { sound } from './audio.js';
import { t as tr } from './fete/langue.js';

const CLE = 'parc.amis';
const QUI = [['Léa', '#ff5d8f', 1.3], ['Hugo', '#2f7de0', 0.85], ['Nour', '#8b4fc4', 1.2], ['Sacha', '#1f9a6a', 1], ['Inès', '#e0762a', 1.35], ['Milo', '#c8394a', 1.5]];
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) ?? {}; } catch { return {}; } };
const un = (l) => l[Math.floor(Math.random() * l.length)];
const DIT = {
  premier: (n) => [`Bonjour, moi, c’est ${n} ! On joue ensemble ?`, `Salut ! Je m’appelle ${n}. Vous m’emmenez ?`],
  revu: ['Vous revoilà ! Je vous ai reconnu de loin.', 'Ah, je vous cherchais !', 'Encore vous ? Quelle chance !'],
  gagne: (x) => [`Il paraît que vous avez gagné « ${x} ». Bravo !`, `Tout le parc parle de votre victoire : « ${x} » !`],
  perdu: (x) => [`« ${x} », ce sera pour la prochaine fois !`, `On s’entraîne ensemble pour « ${x} » ?`],
  vu: (x) => [`Je vous ai vu tout à l’heure : « ${x} » !`, `Alors, c’était bien, « ${x} » ?`],
  nous: (x) => [`Vous vous souvenez ? « ${x} », c’était avec moi !`, `On recommence « ${x} » ensemble ?`, `J’ai encore ri de notre « ${x} ».`],
  nousGagne: (x) => [`Notre victoire à « ${x} », je m’en souviens encore !`, `Avec vous, on a gagné « ${x} » !`],
};

export class Amis {
  constructor(game, habitants) {
    Object.assign(this, { game, habitants }); this.memoire = lire(); this.group = group(game.scene);
    this.tous = QUI.map(([nom, couleur, ton], i) => {
      const node = habitants.nodes[(i * 53 + 11) % habitants.nodes.length], v = new Visitor(this.group, { scale: i === 5 ? 0.84 : 1.12 });
      v.at = new THREE.Vector2(node.x, node.z); v.mood = 'watch';
      const nomme = board(nom, couleur, 1.25, 0.36); nomme.position.y = 2.2; v.group.add(nomme);
      const ami = { nom, ton, v, nomme, wait: i * 1.5, parle: 6, suit: null, depuis: 0, last: node, coince: 0, spot: null };
      ami.spot = { kind: 'use', verb: 'Inviter', label: `Inviter ${nom}`, x: node.x, z: node.z, r: 2, mark: put(v.group, ring(0.62, 0.045, 32), glow(couleur, 0.9, 2), [0, 0.07, 0]), use: (g) => this.inviter(ami, g) };
      game.park.spots.push(ami.spot);
      return ami;
    });
  }
  garder() { try { localStorage.setItem(CLE, JSON.stringify(this.memoire)); } catch { /* mémoire pleine */ } }
  fiche(a) { return (this.memoire[a.nom] ??= { vus: 0, quand: 0, nous: [] }); }
  avec(p) { return this.tous.filter((a) => a.suit === p); }
  dire(a, text, long = 3.6) {
    if (!a.v.group.visible) return;
    a.v.head.copy(a.v.group.position); this.game.park.folk.shout({ at: a.v.head, h: a.v.group.scale.x }, tr(text), long); parler(text, { pitch: a.ton });
  }
  inviter(a, g) {
    const p = this.game.players.find((q) => q.guest === g); if (!p) return;
    if (a.suit) { this.dire(a, un(['À bientôt ! C’était super.', 'Je file, mais je n’oublierai pas !'])); a.suit = null; a.wait = 3; }
    else { for (const b of this.avec(p)) b.suit = null; a.suit = p; a.depuis = 0; a.v.route = null; this.dire(a, un(['Avec plaisir, je vous suis !', 'Youpi ! On commence par quoi ?', 'D’accord ! Je suis prêt à tout.'])); sound.star(); }
  }
  // Ce que l'on vient de faire : celui qui vous accompagne s'en souviendra.
  vecu(genre, nom) {
    for (const a of this.tous) {
      if (!a.suit) continue;
      const f = this.fiche(a); f.nous = f.nous.filter((x) => x.n !== nom); f.nous.push({ n: nom, g: genre }); f.nous = f.nous.slice(-12); this.garder();
      a.apres = { t: 1.2, text: genre === 'gagne' ? un(['On a gagné !', 'Quelle équipe !', 'Vous êtes imbattable !']) : genre === 'essai' ? un(['Ce n’est rien, on recommence !', 'On y était presque !']) : un(['Ça, je m’en souviendrai !', 'Encore, encore !', 'J’adore venir avec vous.']) };
    }
  }
  souvenir(a) {
    const f = this.fiche(a), jours = f.quand ? Math.floor((Date.now() - f.quand) / 864e5) : 0, pages = this.game.journal?.()?.souvenirs ?? [];
    if (!f.vus) return un(DIT.premier(a.nom));
    if (jours > 0) return jours === 1 ? 'Vous êtes revenu ! Cela fait un jour, déjà.' : `Cela faisait ${jours} jours ! Vous m’avez manqué.`;
    if (f.nous.length && Math.random() < 0.65) { const x = un(f.nous); return un(x.g === 'gagne' ? DIT.nousGagne(x.n) : DIT.nous(x.n)); }
    const p = pages[Math.floor(Math.random() * Math.min(6, pages.length))];
    return p ? un(p.g === 'gagne' ? DIT.gagne(p.n) : p.g === 'essai' ? DIT.perdu(p.n) : DIT.vu(p.n)) : un(DIT.revu);
  }
  update(dt, time, who) {
    const { players, app, park } = this.game, jeu = app.mode === 'walk';
    for (const a of this.tous) {
      const { v } = a, s = a.spot;
      a.parle -= dt;
      if (a.suit && !players.includes(a.suit)) a.suit = null;
      if (a.suit) this.suivre(a, dt, time, jeu);
      else {
        if (v.group.position.x > 900 || Math.abs(v.at.x) > 400 || Math.abs(v.at.y) > 400) v.at.set(a.last.x, a.last.z);
        if (!v.route && (a.wait -= dt) <= 0) { const but = un(this.habitants.nodes); v.trip(route(this.habitants.nodes, { x: v.at.x, z: v.at.y }, but), 1.15, () => { a.wait = 4 + Math.random() * 6; v.mood = un(['watch', 'cheer']); }); a.coince = 0; }
        if (v.route && (a.coince += dt) > 4) { if (Math.hypot(v.at.x - a.last.x, v.at.y - a.last.z) < 0.6 && v.next < v.route.length - 1) v.next++; a.coince = 0; a.last = { x: v.at.x, z: v.at.y }; }
        const p = jeu && a.parle <= 0 && players.find((q) => !q.walk.course && !q.guest.riding && q.walk.pos.y < 1.5 && Math.hypot(q.walk.pos.x - v.at.x, q.walk.pos.z - v.at.y) < 6);
        if (p) { const f = this.fiche(a), text = this.souvenir(a); f.vus++; f.quand = Date.now(); this.garder(); a.parle = 45; v.route = null; a.wait = 6; v.mood = 'salute'; v.group.rotation.y = Math.atan2(p.walk.pos.x - v.at.x, p.walk.pos.z - v.at.y); this.dire(a, text, 4.4); }
        v.update(dt, time, who, park.crowd);
      }
      if (a.apres && (a.apres.t -= dt) <= 0) { v.mood = 'cheer'; this.dire(a, a.apres.text); a.apres = null; }
      a.nomme.rotation.y = (players[0].walk.camYaw ?? 0) - v.group.rotation.y;
      s.verb = a.suit ? 'Se quitter' : 'Inviter'; s.label = a.suit ? `Dire au revoir à ${a.nom}` : `Inviter ${a.nom}`;
      // Celui qui vous suit ne doit pas vous voler le bouton d'une activité : il faut s'arrêter et se tourner vers lui.
      const loin = a.suit && (a.suit.guest.riding || a.suit.walk.speed > 0.4 || a.immobile < 2.5);
      s.x = loin ? 9999 : v.group.position.x; s.z = loin ? 9999 : v.group.position.z;
    }
  }
  suivre(a, dt, time, jeu) {
    const { v } = a, w = a.suit.walk, g = v.group, cible = a.suit.guest.riding?.base?.spot ?? w.pos, sin = Math.sin(w.facing), cos = Math.cos(w.facing);
    g.visible = jeu; if (!jeu) return; v.detail(false);
    a.immobile = w.speed > 0.4 ? 0 : (a.immobile ?? 0) + dt;
    const gx = cible.x - sin * 1.1 - cos * 1.5, gz = cible.z - cos * 1.1 + sin * 1.5, dx = gx - v.at.x, dz = gz - v.at.y, d = Math.hypot(dx, dz); let pas = 0;
    if (d > 26) v.at.set(gx, gz); else if (d > 0.5) { pas = Math.min(d, Math.min(d * 2.6, 15) * dt); v.at.x += (dx / d) * pas; v.at.y += (dz / d) * pas; const turn = Math.atan2(dx, dz) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 8); }
    const vite = pas / Math.max(dt, 1e-3), sol = w.floorAt(v.at.x, v.at.y); v.phase += dt * (vite > 0.2 ? 4 + vite * 0.9 : 0);
    const k = vite > 0.2 ? Math.min(0.95, 0.35 + vite * 0.07) : 0, sw = Math.sin(v.phase) * k; g.position.set(v.at.x, sol + Math.abs(Math.sin(v.phase)) * k * 0.08, v.at.y);
    v.legs[0].rotation.x = sw; v.legs[1].rotation.x = -sw; v.arms[0].rotation.set(-sw * 0.8, 0, -0.08); v.arms[1].rotation.set(sw * 0.8, 0, 0.08); v.body.rotation.set(0, k ? 0 : Math.sin(time * 0.55) * 0.18, 0);
    // Pendant une épreuve ou un manège, on vous encourage.
    const joue = a.suit.guest.riding || this.game.park.croix?.defis.state(a.suit) === 'jeu';
    if (joue && !k) { const up = Math.max(0, Math.sin(time * 1.1)) ** 0.4; v.arms.forEach((arm, i) => arm.rotation.set(-2.7 * up, 0, (i ? 1 : -1) * (0.1 + Math.sin(time * 9) * 0.15 * up))); if (!a.suit.guest.riding) g.rotation.y = Math.atan2(w.pos.x - v.at.x, w.pos.z - v.at.y); if (a.parle <= 0) { a.parle = 14; this.dire(a, un(['Allez, allez !', 'Vous y êtes presque !', 'Bravo, continuez !', 'Je suis avec vous !'])); } }
  }
}
