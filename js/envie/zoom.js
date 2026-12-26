// Le zoom sur le personnage : un bouton, trois cadrages (normal, proche, gros plan), à pied, en
// véhicule, sur les manèges, en barque et dans les grands voyages.
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { node } from './outils.js';

export const LEVELS = ['Vue normale', 'Vue proche', 'Gros plan'];
const focus = new THREE.Vector3(), away = new THREE.Vector3();
const MODES = ['walk', 'coaster', 'balade'];

export class Zoom {
  constructor(envie) {
    this.envie = envie;
    this.level = [0, 0];
    this.amount = [0, 0];
    this.button = node('button', 'chip');
    this.button.type = 'button';
    this.button.id = 'envie-zoom';
    this.button.hidden = true;
    this.cap = node('b', 'key');
    this.cap.hidden = true;
    this.text = node('span');
    this.button.append(this.cap, this.text);
    this.button.addEventListener('click', () => {
      this.button.blur();
      sound.unlock();
      this.cycle(envie.game.players[0]);
    });
    document.body.append(this.button);
    this.label();
  }

  label() {
    // Le bouton dit le cadrage que l'on voit : celui du joueur regardé, en mode spectateur.
    const text = `Zoom : ${LEVELS[this.level[this.shown ?? 0]].toLowerCase()}`;
    if (this.text.textContent !== text) this.text.textContent = text;
    this.button.setAttribute('aria-label', `${text}. Changer de cadrage.`);
  }

  cycle(p) {
    // En mode spectateur, l'image suit l'autre joueur : c'est son cadrage que l'on règle.
    p = this.envie.game.watched() ?? p;
    const n = (p?.n ?? 1) - 1;
    this.level[n] = (this.level[n] + 1) % LEVELS.length;
    const { app, toast } = this.envie.game;
    const w = p?.walk;
    // En gros plan à pied, on passe devant le personnage pour voir son visage.
    if (app.mode === 'walk' && w && !p.guest.riding) {
      if (this.level[n] === 2) w.camYaw = w.facing;
      else if (this.level[n] === 0) w.recentre();
    }
    sound.note(10 + this.level[n] * 3, 0.1);
    this.label();
    toast(LEVELS[this.level[n]]);
  }

  update(dt) {
    const { app, settingsOpen, fete, zoomKey, watched } = this.envie.game;
    const shown = (watched()?.n ?? 1) - 1;
    if (shown !== (this.shown ?? 0)) (this.shown = shown), this.label();
    // La touche du moment, à la manette comme au clavier ; rien au doigt.
    const key = zoomKey();
    if (this.cap.textContent !== key) {
      this.cap.textContent = key;
      this.cap.hidden = !key;
    }
    this.button.hidden = !MODES.includes(app.mode) || app.loading || settingsOpen() || fete().screen.isOpen;
    for (let i = 0; i < 2; i++) this.amount[i] += (this.level[i] - this.amount[i]) * Math.min(1, dt * 6);
  }

  // Le point à cadrer : la poitrine du promeneur, le passager du manège ou de la barque, le train.
  focusOf(p) {
    const { app, voyages, riders } = this.envie.game;
    if (app.mode === 'walk') {
      if (p.guest.riding?.seat) {
        p.guest.riding.seat.updateWorldMatrix(true, false);
        return focus.set(0, 1.05, 0).applyMatrix4(p.guest.riding.seat.matrixWorld);
      }
      p.walk.hero.rider.neck.getWorldPosition(focus);
      focus.y -= 0.22;
      return focus;
    }
    if (app.mode === 'balade') {
      const g = riders[p.n - 1]?.group;
      if (!g?.parent) return null;
      g.getWorldPosition(focus);
      focus.y += 1.15;
      return focus;
    }
    const car = voyages.world?.train.cars?.[0]?.car;
    if (!car) return null;
    car.getWorldPosition(focus);
    focus.y += 1.1;
    return focus;
  }

  // Appelé après le placement de la caméra : on la rapproche sans changer de côté.
  apply(camera, p, inside) {
    const { app } = this.envie.game;
    const a = this.amount[p.n - 1];
    if (a < 0.02 || !MODES.includes(app.mode)) return;
    if (inside) {
      // Vu par les yeux du personnage : la focale seule resserre l'image.
      camera.fov *= 1 - 0.19 * a;
      camera.updateProjectionMatrix();
      return;
    }
    const at = this.focusOf(p);
    if (!at) return;
    away.subVectors(camera.position, at);
    const d = away.length();
    if (d < 0.01) return;
    const near = Math.min(d, Math.max(3.8, d * 0.5)), close = Math.min(d, app.mode === 'walk' ? 2.3 : 3.2);
    const reach = a <= 1 ? d + (near - d) * a : near + (close - near) * (a - 1);
    // En gros plan, la caméra descend à hauteur de visage.
    away.y *= 1 - 0.55 * Math.max(0, a - 1);
    camera.position.copy(at).addScaledVector(away.normalize(), reach);
    camera.lookAt(at);
  }
}
