// L'animal choisi chez soi accompagne son joueur partout : au parc, aux neiges, au château, à la baie, et
// jusque sur les manèges, perché sur l'épaule.
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { garde } from './lieu.js';
import { bete, animer, faire, crier, ESPECES, PELAGES, COIFFES, HABITS, TAILLES } from './bete.js';

export const OU = [['À la maison', 'maison'], ['Derrière vous', 'derriere'], ['Devant vous', 'devant'], ['À vos côtés', 'cote'], ['Sur votre épaule', 'epaule'], ['Il vole au-dessus', 'vole']];
const PAR_DEFAUT = { espece: 0, pelage: 0, coiffe: 0, habit: 0, taille: 2, ou: 0 }, fiches = new Map();
export function fiche(n) {
  if (!fiches.has(n)) { const f = { ...PAR_DEFAUT, espece: n > 1 ? 1 : 0, ...garde(`animal.${n}`) }; for (const [k, l] of [['espece', ESPECES], ['pelage', PELAGES], ['coiffe', COIFFES], ['habit', HABITS], ['taille', TAILLES], ['ou', OU]]) f[k] = (Number(f[k]) || 0) % l.length; fiches.set(n, f); }
  return fiches.get(n);
}
export const garderFiche = (n) => garde(`animal.${n}`, fiche(n));
export const dessine = (n, taille) => { const f = fiche(n); return bete({ espece: ESPECES[f.espece][1], pelage: PELAGES[f.pelage][1], coiffe: COIFFES[f.coiffe][1], habit: HABITS[f.habit][1], taille: taille ?? TAILLES[f.taille][1] }); };

export class Suiveurs {
  constructor(game) { this.game = game; this.pets = new Map(); this.goal = new THREE.Vector3(); }
  refaire(n) { const s = this.pets.get(n); s?.p.g.removeFromParent(); this.pets.delete(n); }
  appeler(n, tour = null) { const s = this.pets.get(n); if (!s) return; faire(s.p, tour ?? ['saut', 'tour', 'roulade', 'assis'][Math.floor(Math.random() * 4)]); crier(sound, s.p.espece); }
  update(dt, time) {
    const { players, app, scene } = this.game;
    players.forEach((pl, i) => {
      const n = i + 1, ou = OU[fiche(n).ou][1];
      if (ou === 'maison') return void (this.pets.has(n) && this.refaire(n));
      const w = pl.walk, riding = Boolean(pl.guest.riding), perche = riding || ou === 'epaule';
      let s = this.pets.get(n);
      if (!s) { s = { p: dessine(n), ou: null }; s.p.g.userData.guest = true; this.pets.set(n, s); s.p.g.position.copy(w.pos); }
      const g = s.p.g, want = perche ? (riding ? pl.guest.rider.body.spine : w.hero.rider.spine) : scene;
      if (g.parent !== want) { want.add(g); if (perche) { g.position.set(-0.23, 0.4, -0.03); g.rotation.set(0, 0, 0); g.scale.setScalar(0.42 + (s.p.taille - 0.6) * 0.1); } else { g.scale.setScalar(s.p.taille); g.position.copy(w.pos); } }
      g.visible = app.mode === 'walk' && (riding || !w.away) && !(perche && w.hero.travel?.fly);
      if (!g.visible) return;
      if (perche) return void animer(s.p, dt, time, 0);
      const vole = ou === 'vole', cote = ou === 'cote', av = ou === 'devant' ? 2.1 : cote ? 0 : -1.5, lat = cote ? 1.25 + s.p.taille * 0.2 : 0.7, at = g.position, sin = Math.sin(w.facing), cos = Math.cos(w.facing);
      this.goal.set(w.pos.x + sin * av + cos * lat, w.pos.y, w.pos.z + cos * av - sin * lat);
      const dx = this.goal.x - at.x, dz = this.goal.z - at.z, d = Math.hypot(dx, dz);
      let v = 0;
      if (d > 22) at.copy(this.goal);
      else if (d > 0.3 && !s.p.tour) { v = Math.min(d * 3.2, 17); const step = Math.min(d, v * dt); at.x += (dx / d) * step; at.z += (dz / d) * step; if (!vole) w.obstacles?.resolve?.(at, 0.25, w.pos.y); g.rotation.y = Math.atan2(dx, dz); } else { const f = Math.atan2(w.pos.x - at.x, w.pos.z - at.z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(f), Math.cos(f)) * Math.min(1, dt * 5); }
      const sol = w.floorAt(at.x, at.z), haut = vole ? Math.max(sol, w.pos.y) + 2.5 + Math.sin(time * 2) * 0.16 : sol;
      at.y += (haut - at.y) * Math.min(1, dt * (vole ? 4 : 10));
      animer(s.p, dt, time, v, vole);
      // Saluer lui fait faire un tour.
      const salut = w.hero.act?.id === 'wave'; if (salut && !s.salut) this.appeler(n); s.salut = salut;
    });
  }
}
