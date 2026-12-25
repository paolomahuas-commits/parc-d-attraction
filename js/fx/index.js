// Le chef d'orchestre des cinquante retouches visuelles : une seule porte d'entrée pour le jeu.
import { U } from './common.js';
import { applyStyle, settings } from '../core.js';
import { Weather, WEATHER_CHOICES } from './weather.js';
import { Ground } from './ground.js';
import { Night } from './night.js';
import { People } from './people.js';
import { Life } from './life.js';
import { Fair } from './fair.js';
import { Director, Retouch } from './camera.js';
import { litter, Shoulders, Curtain } from './keepsakes.js';
import { everyone } from '../park/crowd.js';
import { TRACKS } from '../music.js';

export class Show {
  constructor({ renderer, scene, world, park, walk, spray, confetti, fireworks, balade, store, recall, reducedMotion }) {
    Object.assign(this, { park, walk, fireworks, store, recall, renderer });
    this.weather = new Weather(scene, { store, recall });
    this.ground = new Ground({ renderer, scene, world, park, walk, spray, balade });
    this.night = new Night({ scene, world, park, walk, fireworks, balade });
    this.people = new People({ scene, world, park, walk, everyone });
    this.life = new Life({ scene, world, walk });
    this.fair = new Fair({ scene, world, park, walk, fireworks, renderer });
    this.director = new Director({ reducedMotion });
    this.retouch = new Retouch();
    this.curtain = new Curtain({ reducedMotion });
    this.shoulders = new Shoulders();
    litter(scene, confetti);
    this.ridden = new WeakMap();
    this.name = recall('firstName') ?? '';
    this.setName(this.name);
    this.clock = 0;
    applyStyle(scene);
  }

  setName(name) {
    this.name = (name ?? '').trim().slice(0, 9).toUpperCase();
    this.store('firstName', this.name);
    this.night.setName(this.name);
  }
  setCycle(on) { this.weather.setCycle(on); }
  setWeather(choice) { if (WEATHER_CHOICES.includes(choice)) this.weather.setWeather(choice); }
  setModel(on) {
    this.director.model = on;
    this.director.stop();
    this.weather.clouds.mesh.visible = !on;
    if (on) this.weather.clear();
  }

  // Au début de chaque image : l'heure, le temps qu'il fait et la mesure de la musique.
  tick(dt, time, evening, music) {
    U.time.value = time;
    const track = music.ctx && music.name ? TRACKS[music.name] : null;
    let beat;
    if (track && music.on && music.ctx.state === 'running') {
      beat = music.barIndex * track.beats - (music.nextBar - music.ctx.currentTime) / (60 / track.bpm);
    } else beat = (this.clock += dt * 1.8);
    U.beat.value = ((beat % 1) + 1) % 1;
    U.step.value = Math.max(0, Math.floor(beat * 2));
    this.weather.update(dt, evening);
  }

  // Ce qui vit dans le parc, quand c'est lui qu'on regarde.
  park_(dt, { time, dusk, night, walkers, style, camera }) {
    this.ground.update(dt, { walkers, dusk, style, live: true, camera });
    this.people.update(dt, { time, walkers, weather: this.weather.air, night });
    this.life.update(dt, { time, walkers });
    this.fair.update(dt, { time, walkers, name: this.name || 'PARC' });
  }

  update(dt, { time, dusk, night, mode, walkers, camera, river, wardrobe }) {
    U.dusk.value = dusk;
    U.night.value = night;
    this.director.update(dt, wardrobe);
    // Monter dans un manège, en descendre : l'appareil fait son petit tour.
    for (const guest of this.park.guests) {
      const riding = guest.riding ?? null, before = this.ridden.get(guest) ?? null;
      if (riding !== before) {
        this.ridden.set(guest, riding);
        if (mode === 'walk' && !this.director.model) this.director.start(guest, riding ? 'in' : 'out');
      }
    }
    const inPark = mode === 'walk' || mode === 'menu' || (mode === 'balade' && !river);
    // À l'entrée, les banderoles passeraient derrière le titre.
    for (const p of this.weather.planes) p.root.visible = mode !== 'menu';
    if (inPark) {
      this.weather.animate(dt, time, this.name ? `Bonne fête, ${this.name} !` : `Aujourd’hui : ${this.weather.name}`);
      this.park_(dt, { time, dusk, night, walkers, style: settings.style, camera });
      const speed = walkers.length ? Math.max(...walkers.map((w) => w.speed)) : 0;
      this.shoulders.update(dt, speed);
    }
    this.night.update(dt, { time, dusk, river: mode === 'balade' ? river : null });
  }

  // Juste avant de dessiner une image du parc, pour la caméra donnée.
  before(camera, height, live) {
    this.weather.before(camera, height);
    if (this.director.model) this.weather.clear();
    this.ground.before(camera);
    this.night.before(camera, height);
    this.life.before(camera, height);
    this.fair.before(camera, height, live);
  }
  away() { this.weather.clear(); }

  // La caméra, une fois posée par le jeu.
  frame(view, dt, context) { this.director.frame(view, dt, context); }

  // La retouche d'image de cette vue : aquarelle, flou de portrait, maquette.
  dress(camera, target, { paint, mode, light }) {
    const want = this.director.wants({ paint, mode, focusDistance: camera.position.distanceTo(target) });
    if (!light) want.dof = want.tilt = 0;
    this.retouch.set(want, camera);
    return this.retouch.enabled;
  }
}
