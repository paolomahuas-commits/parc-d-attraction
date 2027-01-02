// 48. Les handicaps amusants : ils changent la façon de bouger, à pied comme dans les épreuves.
// Ils ne sont jamais enregistrés : au prochain lancement, tout redevient normal.
import { sound } from './audio.js';

export const HANDICAPS = [
  ['Sans handicap', null, 'Tout est normal'], ['Pieds glissants', 'glisse', 'Comme sur une savonnette'], ['Géant', 'geant', 'Plus haut que les kiosques'], ['Minuscule', 'mini', 'Pas plus haut qu’une fleur'],
  ['À l’envers', 'envers', 'Gauche devient droite, haut devient bas'], ['Sur ressorts', 'ressort', 'Impossible de rester au sol'], ['La tête qui tourne', 'tournis', 'On ne marche plus droit'], ['Au ralenti', 'lent', 'Comme dans du miel'],
  ['Trop pressé', 'presse', 'On va presque trop vite'], ['Grosse tête', 'tete', 'Un ballon sur les épaules'], ['Surprise', 'surprise', 'Il change toutes les vingt secondes'],
];
const VRAIS = HANDICAPS.filter((h) => h[1] && h[1] !== 'surprise'), OPPOSE = { left: 'right', right: 'left', up: 'down', down: 'up' };
const TAILLE = { geant: 2.7, mini: 0.34 };

export class Handicaps {
  constructor(game) { this.game = game; this.choix = new Map(); this.time = 0; }
  choisi(p) { return this.choix.get(p)?.i ?? 0; }
  actif(p) { const c = this.choix.get(p); return c && (c.id === 'surprise' ? c.tire : c.id); }
  mettre(p, i) {
    const [nom, id] = HANDICAPS[i];
    if (!id) this.choix.delete(p); else { const c = { i, id, reste: 0, x: 0, y: 0, saut: 0, tire: null }; if (id === 'surprise') this.tirer(p, c, false); this.choix.set(p, c); }
    sound.note(6 + i, 0.14); return nom;
  }
  tirer(p, c, dire = true) {
    const v = VRAIS.filter((h) => h[1] !== c.tire)[Math.floor(Math.random() * (VRAIS.length - (c.tire ? 1 : 0)))];
    c.tire = v[1]; c.reste = 20; if (dire) this.game.toast(`Nouveau handicap : ${v[0].toLowerCase()} !`);
  }
  // Ce que le joueur demande, déformé avant d'atteindre le personnage ou l'épreuve.
  stick(p, input, dt) {
    const c = this.choix.get(p), id = c && this.actif(p);
    if (!id) return;
    if (id === 'envers') { input.mx = -input.mx; input.my = -input.my; }
    if (id === 'glisse') { const k = Math.min(1, dt * 1.7); c.x += (input.mx - c.x) * k; c.y += (input.my - c.y) * k; input.mx = Math.abs(c.x) < 0.03 ? 0 : c.x; input.my = Math.abs(c.y) < 0.03 ? 0 : c.y; }
    if (id === 'tournis' && Math.hypot(input.mx, input.my) > 0.1) { const a = Math.sin(this.time * 1.1) * 0.85, { mx, my } = input; input.mx = mx * Math.cos(a) - my * Math.sin(a); input.my = mx * Math.sin(a) + my * Math.cos(a); }
    if (id === 'lent') { input.mx *= 0.55; input.my *= 0.55; input.run = false; }
    if (id === 'presse' && Math.hypot(input.mx, input.my) > 0.15) { const l = Math.hypot(input.mx, input.my); input.mx /= l; input.my /= l; input.run = true; }
    if (id === 'ressort') { c.saut -= dt; if (c.saut <= 0 && p.walk.onGround && !p.guest.riding && this.game.app.mode === 'walk') { c.saut = 0.85; input.jump = true; } }
  }
  fleche(p, way) { return this.actif(p) === 'envers' ? OPPOSE[way] ?? way : way; }
  update(dt) {
    this.time += dt;
    for (const p of this.choix.keys()) if (!this.game.players.includes(p)) this.choix.delete(p);
    for (const p of this.game.players) {
      const c = this.choix.get(p), w = p.walk;
      if (c?.id === 'surprise' && (c.reste -= dt) <= 0) this.tirer(p, c);
      const id = this.actif(p), but = TAILLE[id] ?? 1, now = w.taille ?? 1;
      w.taille = Math.abs(but - now) < 0.005 ? but : now + (but - now) * Math.min(1, dt * 4);
      w.patine = id === 'glisse';
      const hero = w.hero, base = (hero.echelle ??= hero.group.scale.x);
      if (w.taille !== 1 || hero.agrandi) { hero.group.scale.setScalar(base * w.taille); hero.agrandi = w.taille !== 1; }
      for (const body of [hero.rider, p.guest.rider?.body]) { const tete = body?.head ?? body?.neck; if (tete && (id === 'tete' || tete.userData.gonfle)) { tete.userData.gonfle = id === 'tete'; tete.scale.setScalar(id === 'tete' ? 2.1 : 1); } }
    }
  }
}
